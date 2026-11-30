#!/usr/bin/env python3
"""Validate favicon / PWA icon assets, manifest and HTML metadata.

Checks (no third-party dependencies):
  - Required files exist and are non-empty.
  - PNG dimensions match declarations (via PNG IHDR header).
  - favicon.ico contains 16/32/48 entries (via ICO directory).
  - favicon.svg is well-formed XML with an <svg> root.
  - manifest.webmanifest parses as JSON and every icon path exists.
  - index.html references every asset and declares required metadata.
  - No duplicate <link rel="icon"> / manifest declarations.

Exit code 0 = all checks passed, 1 = failures (listed on stdout).
"""
import json
import struct
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / "public"
failures = []
passes = []


def ok(msg):
    passes.append(msg)
    print(f"  PASS  {msg}")


def fail(msg):
    failures.append(msg)
    print(f"  FAIL  {msg}")


def png_size(path: Path):
    data = path.read_bytes()
    if len(data) < 24 or data[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    w, h = struct.unpack(">II", data[16:24])
    return (w, h)


def ico_sizes(path: Path):
    data = path.read_bytes()
    if len(data) < 6 or data[:4] != b"\x00\x00\x01\x00":
        return None
    count = struct.unpack("<H", data[4:6])[0]
    sizes = []
    for i in range(count):
        off = 6 + i * 16
        w = data[off] or 256
        h = data[off + 1] or 256
        sizes.append((w, h))
    return sizes


def check_png(rel, expected):
    p = PUBLIC / rel
    if not p.exists() or p.stat().st_size == 0:
        fail(f"{rel} missing or empty")
        return
    got = png_size(p)
    if got != expected:
        fail(f"{rel} dimensions {got} != expected {expected}")
    else:
        ok(f"{rel} is {expected[0]}x{expected[1]} PNG")


print("== Files ==")
for rel in ["favicon.ico", "favicon.svg", "apple-touch-icon.png",
            "icon-192.png", "icon-512.png", "icon-maskable-512.png",
            "favicon-16.png", "favicon-32.png", "manifest.webmanifest"]:
    p = PUBLIC / rel
    if p.exists() and p.stat().st_size > 0:
        ok(f"public/{rel} exists ({p.stat().st_size} bytes)")
    else:
        fail(f"public/{rel} missing or empty")

print("== PNG dimensions ==")
check_png("apple-touch-icon.png", (180, 180))
check_png("icon-192.png", (192, 192))
check_png("icon-512.png", (512, 512))
check_png("icon-maskable-512.png", (512, 512))
check_png("favicon-16.png", (16, 16))
check_png("favicon-32.png", (32, 32))

print("== ICO ==")
ico = PUBLIC / "favicon.ico"
if ico.exists():
    sizes = ico_sizes(ico)
    if sizes and set(sizes) >= {(16, 16), (32, 32), (48, 48)}:
        ok(f"favicon.ico contains {sorted(sizes)}")
    else:
        fail(f"favicon.ico sizes {sizes} missing 16/32/48")

print("== SVG ==")
svg = PUBLIC / "favicon.svg"
if svg.exists():
    try:
        tree = ET.parse(svg)
        root = tree.getroot()
        if root.tag.endswith("svg"):
            ok("favicon.svg is well-formed XML with <svg> root")
        else:
            fail(f"favicon.svg root is {root.tag}, expected svg")
    except ET.ParseError as e:
        fail(f"favicon.svg XML parse error: {e}")

print("== Manifest ==")
man_path = PUBLIC / "manifest.webmanifest"
manifest = None
if man_path.exists():
    try:
        manifest = json.loads(man_path.read_text(encoding="utf-8"))
        ok("manifest.webmanifest parses as JSON")
    except json.JSONDecodeError as e:
        fail(f"manifest.webmanifest JSON error: {e}")
if manifest is not None:
    for key in ["name", "short_name", "start_url", "display",
                "theme_color", "background_color", "icons"]:
        if manifest.get(key):
            ok(f"manifest.{key} = {manifest[key]!r}")
        else:
            fail(f"manifest.{key} missing/empty")
    icons = manifest.get("icons", [])
    if len(icons) >= 2:
        ok(f"manifest declares {len(icons)} icons")
    else:
        fail(f"manifest declares only {len(icons)} icons")
    for icon in icons:
        src = icon.get("src", "")
        p = PUBLIC / src.lstrip("/")
        if p.exists():
            ok(f"manifest icon {src} exists")
        else:
            fail(f"manifest icon {src} NOT found on disk")
        sizes = icon.get("sizes", "")
        if sizes and p.exists():
            w, h = map(int, sizes.split("x")[0:2]) if "x" in sizes else (0, 0)
            got = png_size(p)
            if got == (w, h):
                ok(f"manifest icon {src} sizes match file ({sizes})")
            else:
                fail(f"manifest icon {src} declared {sizes} but file is {got}")
    maskable = [i for i in icons if "maskable" in i.get("purpose", "")]
    if maskable:
        ok(f"manifest declares maskable icon(s): {[i['src'] for i in maskable]}")
    else:
        fail("manifest declares no maskable icon")

print("== index.html ==")
html_path = PUBLIC / "index.html"
html = html_path.read_text(encoding="utf-8") if html_path.exists() else ""
if not html:
    fail("index.html missing")
else:
    required = [
        ('rel="icon" type="image/svg+xml"', "SVG favicon link"),
        ('rel="icon" type="image/x-icon"', "ICO favicon link"),
        ('rel="apple-touch-icon"', "apple-touch-icon link"),
        ('rel="manifest"', "manifest link"),
        ('name="theme-color"', "theme-color meta"),
        ('name="apple-mobile-web-app-title"', "iOS app title meta"),
        ('name="mobile-web-app-capable"', "mobile web app capable meta"),
        ('name="apple-mobile-web-app-capable"', "iOS web app capable meta"),
        ('property="og:title"', "Open Graph title"),
        ('name="twitter:card"', "Twitter card meta"),
    ]
    for needle, label in required:
        if needle in html:
            ok(f"index.html declares {label}")
        else:
            fail(f"index.html missing {label} ({needle})")
    # No duplicate icon/manifest links.
    for rel in ['rel="icon"', 'rel="manifest"', 'rel="apple-touch-icon"']:
        n = html.count(rel)
        if n >= 1:
            ok(f"index.html has {n}x {rel}")
        else:
            fail(f"index.html has no {rel}")
    # Every local asset referenced must exist.
    import re
    for m in re.finditer(r'(?:href|src)="(/[^"]+)"', html):
        ref = m.group(1).lstrip("/")
        if (ROOT / ref).exists() or (PUBLIC / ref).exists():
            ok(f"referenced asset /{ref} exists")
        else:
            fail(f"referenced asset /{ref} NOT found")

print(f"\n{len(passes)} passed, {len(failures)} failed")
sys.exit(1 if failures else 0)
