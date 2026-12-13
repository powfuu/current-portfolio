#!/usr/bin/env bash
# Frames project screenshots (browser / phone mockups) and converts to WebP (+ -sm variant).
# Usage: scripts/images/build-project-images.sh [--dry-run] [--only name]
set -euo pipefail
cd "$(dirname "$0")/../.."

DIR=src/assets/projects
# PHONE shots already contain a device bezel (transparent PNG): no second bezel, only upscale + shadow.
PHONE=(aicalories aichat aidecisions aidriver quickweather frameprompt5)
# CARD: opaque multi-device render -> rounded corners + shadow.
CARD=(weight-tracker)
NOFRAME=(ngx-ever-components)
# ALPHA: source is already a transparent mockup composite -> keep alpha, trim, fit, shadow; no browser frame.
ALPHA=(bash_routing besigninvest evercode evercode_services fasfu inwork luck)
# SRC: where originals are read from (defaults to DIR); output always goes to DIR.
SRC=$DIR
DRY=0; ONLY=""
while [[ $# -gt 0 ]]; do
  case $1 in --dry-run) DRY=1;; --only) ONLY=$2; shift;; --src) SRC=$2; shift;; esac; shift
done
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT

in_list() { local n=$1; shift; for x in "$@"; do [[ $x == "$n" ]] && return 0; done; return 1; }

# cwebp wrapper: src.png dst.webp quality maxKB
enc() {
  cwebp -quiet -q "$3" -alpha_q 90 -m 6 "$1" -o "$2"
  if (( $(stat -f%z "$2") > $4 * 1024 )); then cwebp -quiet -q $(( $3 - 10 )) -alpha_q 90 -m 6 "$1" -o "$2"; fi
}

SHADOW='( +clone -background black -shadow 40x24+0+16 ) +swap -background none -layers merge +repage'

browser() { # src out
  local src=$1 out=$2
  magick "$src" -filter Lanczos -resize 1600x -alpha off "$TMP/shot.png"
  local h; h=$(magick identify -format %h "$TMP/shot.png")
  magick -size 1600x56 xc:'#1f2937' -fill '#ff5f57' -draw 'circle 28,28 35,28' \
    -fill '#febc2e' -draw 'circle 52,28 59,28' -fill '#28c840' -draw 'circle 76,28 83,28' \
    -fill '#111827' -draw 'roundrectangle 120,14 1480,42 14,14' "$TMP/bar.png"
  magick "$TMP/bar.png" "$TMP/shot.png" -append "$TMP/stack.png"
  local H=$((h + 56))
  magick -size 1600x${H} xc:none -fill white -draw "roundrectangle 0,0 1599,$((H-1)) 18,18" "$TMP/mask.png"
  magick "$TMP/stack.png" -alpha set "$TMP/mask.png" -compose DstIn -composite -compose Over \
    \( -size 1600x${H} xc:none -fill none -stroke 'rgba(55,65,81,0.9)' -strokewidth 1 -draw "roundrectangle 1,1 1598,$((H-2)) 18,18" \) -compose Over -composite \
    -background none -gravity center -extent $((1600+120))x$((H+120)) $SHADOW "$out"
}

phone() { # src out  (source already has a device bezel)
  magick "$1" -filter Lanczos -resize x1100 -alpha set -background none -gravity center \
    -extent "$(magick "$1" -filter Lanczos -resize x1100 -format '%[fx:w+120]' info:)x1220" $SHADOW "$2"
}

alpha() { # src out  (transparent composite: trim, fit 1600x1000, soft shadow, keep alpha)
  magick "$1" -trim +repage -filter Lanczos -resize 1600x1000 -background none -gravity center \
    -extent "$(magick "$1" -trim +repage -filter Lanczos -resize 1600x1000 -format '%[fx:w+120]x%[fx:h+120]' info:)" $SHADOW "$2"
}

card() { # src out
  magick "$1" -filter Lanczos -resize x1000 -alpha opaque "$TMP/shot.png"
  local w h; w=$(magick identify -format %w "$TMP/shot.png"); h=$(magick identify -format %h "$TMP/shot.png")
  magick -size ${w}x${h} xc:none -fill white -draw "roundrectangle 0,0 $((w-1)),$((h-1)) 36,36" "$TMP/mask.png"
  magick "$TMP/shot.png" -alpha set "$TMP/mask.png" -compose DstIn -composite -compose Over \
    -background none -gravity center -extent $((w+120))x$((h+120)) $SHADOW "$2"
}

for f in "$SRC"/*.png "$SRC"/*.jpeg "$SRC"/*.jpg; do
  [[ -f $f ]] || continue
  name=$(basename "${f%.*}")
  [[ -n $ONLY && $ONLY != "$name" ]] && continue
  if in_list "$name" "${NOFRAME[@]}"; then kind=noframe; smw=; elif in_list "$name" "${ALPHA[@]}"; then kind=alpha; smw=800; elif in_list "$name" "${PHONE[@]}"; then kind=phone; smw=400; elif in_list "$name" "${CARD[@]}"; then kind=card; smw=400; else kind=browser; smw=800; fi
  echo "$name -> $kind"; (( DRY )) && continue
  case $kind in
    noframe) magick "$f" "$TMP/full.png"; enc "$TMP/full.png" "$DIR/$name.webp" 80 400
             magick "$TMP/full.png" "$TMP/sm.png"; enc "$TMP/sm.png" "$DIR/$name-sm.webp" 75 120; continue;;
    browser) browser "$f" "$TMP/full.png";;
    card)    card "$f" "$TMP/full.png";;
    alpha)   alpha "$f" "$TMP/full.png";;
    phone)   phone "$f" "$TMP/full.png";;
  esac
  enc "$TMP/full.png" "$DIR/$name.webp" 80 400
  magick "$TMP/full.png" -resize ${smw}x "$TMP/sm.png"; enc "$TMP/sm.png" "$DIR/$name-sm.webp" 75 120
done
