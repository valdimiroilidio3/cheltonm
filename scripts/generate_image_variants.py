from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src" / "assets" / "responsive"
OUT.mkdir(parents=True, exist_ok=True)

sources = {
    "hero-desktop": ROOT / "src" / "assets" / "hero-desktop.jpg",
    "hero-mobile": ROOT / "src" / "assets" / "hero-mobile.jpg",
}
widths = (480, 768, 1024)

for name, source in sources.items():
    if not source.exists():
        raise SystemExit(f"Missing source: {source}")
    with Image.open(source) as original:
        original = original.convert("RGB")
        for width in widths:
            target_width = min(width, original.width)
            height = round(original.height * target_width / original.width)
            image = original.resize((target_width, height), Image.Resampling.LANCZOS)
            for extension, options in (
                ("webp", {"format": "WEBP", "quality": 82, "method": 6}),
                ("avif", {"format": "AVIF", "quality": 55}),
            ):
                destination = OUT / f"{name}-{target_width}w.{extension}"
                try:
                    image.save(destination, **options)
                except (KeyError, ValueError, OSError):
                    if extension == "avif":
                        print("AVIF encoder unavailable; skipped", destination.name)
                    else:
                        raise
        placeholder = original.resize((32, max(1, round(32 * original.height / original.width))), Image.Resampling.LANCZOS)
        placeholder.save(OUT / f"{name}-lqip.webp", format="WEBP", quality=35, method=6)
