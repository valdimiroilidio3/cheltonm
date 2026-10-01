from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ASSETS = [
    ROOT / "src" / "assets" / "hero-desktop.jpg",
    ROOT / "src" / "assets" / "hero-mobile.jpg",
    ROOT / "src" / "assets" / "hero.jpg",
]

for source in ASSETS:
    if not source.exists():
        continue
    destination = source.with_suffix(".webp")
    with Image.open(source) as image:
        image.save(destination, "WEBP", quality=82, method=6)
        print(f"{source.name}: {source.stat().st_size} -> {destination.name}: {destination.stat().st_size}")

social = ROOT / "public" / "og-image.webp"
source = ROOT / "src" / "assets" / "hero-desktop.jpg"
if source.exists():
    social.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(source) as image:
        image.save(social, "WEBP", quality=82, method=6)
        print(f"og-image.webp: {social.stat().st_size} bytes")
