#!/usr/bin/env bash
# Regenerate all raster icons from the official source asset.
#
# Usage:
#   1. Place the official logo at assets/brand-source.svg (preferred)
#      or assets/brand-source.png (square, transparent or solid).
#   2. Run: bash scripts/generate-icons.sh
#
# If no official asset is present, this script falls back to the
# placeholder monogram defined in public/favicon.svg so the site
# remains valid. The fallback is explicitly NOT a final brand mark.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
PUBLIC="$ROOT/public"
ASSETS="$ROOT/assets"
SRC_SVG="$ASSETS/brand-source.svg"
SRC_PNG="$ASSETS/brand-source.png"
FONT="DejaVu-Sans-Bold"
BG="#111827"

mkdir -p "$PUBLIC" "$ASSETS"

# --- 1. Ensure a vector source exists -------------------------------------
if [ -f "$SRC_SVG" ]; then
  echo "Using official SVG source: $SRC_SVG"
  cp "$SRC_SVG" "$PUBLIC/favicon.svg"
  HAS_SOURCE=1
elif [ -f "$SRC_PNG" ]; then
  echo "Using official PNG source: $SRC_PNG"
  HAS_SOURCE=1
else
  echo "WARNING: no official brand asset found in assets/."
  echo "Falling back to placeholder monogram (public/favicon.svg)."
  HAS_SOURCE=0
fi

# --- 2. Raster generation --------------------------------------------------
# Helper: render a centred mark on a solid background at $1 x $1.
render() {
  local size="$1" out="$2"
  if [ "$HAS_SOURCE" = "1" ] && [ -f "$SRC_SVG" ]; then
    convert -background none -density 288 "$SRC_SVG" -resize "${size}x${size}" "$out"
  elif [ "$HAS_SOURCE" = "1" ] && [ -f "$SRC_PNG" ]; then
    convert "$SRC_PNG" -resize "${size}x${size}" "$out"
  else
    # Placeholder: dark rounded square + bold "C".
    # ImageMagick rounded rectangles are approximated with a filled
    # square; the SVG source carries the rounded corners for browsers
    # that support SVG favicons.
    convert -size "${size}x${size}" "xc:${BG}" \
      -font "$FONT" -pointsize $(( size * 62 / 100 )) \
      -fill white -gravity center -annotate 0 "C" "$out"
  fi
}

# Apple touch icon: 180x180, no rounded mask (iOS applies its own).
render 180 "$PUBLIC/apple-touch-icon.png"
# PWA standard icons.
render 192 "$PUBLIC/icon-192.png"
render 512 "$PUBLIC/icon-512.png"
# Maskable: extra safe-zone padding (mark at ~80% of canvas).
if [ "$HAS_SOURCE" = "1" ] && [ -f "$SRC_SVG" ]; then
  convert -background none -density 288 "$SRC_SVG" -resize 410x410 \
    -background "$BG" -gravity center -extent 512x512 "$PUBLIC/icon-maskable-512.png"
elif [ "$HAS_SOURCE" = "1" ] && [ -f "$SRC_PNG" ]; then
  convert "$SRC_PNG" -resize 410x410 -background "$BG" -gravity center \
    -extent 512x512 "$PUBLIC/icon-maskable-512.png"
else
  convert -size 512x512 "xc:${BG}" -font "$FONT" -pointsize 310 \
    -fill white -gravity center -annotate 0 "C" "$PUBLIC/icon-maskable-512.png"
fi
# Small favicon PNGs.
render 32 "$PUBLIC/favicon-32.png"
render 16 "$PUBLIC/favicon-16.png"

# --- 3. Multi-size ICO -----------------------------------------------------
convert "$PUBLIC/icon-512.png" -define icon:auto-resize=16,32,48 "$PUBLIC/favicon.ico"

echo "Generated:"
ls -l "$PUBLIC"
