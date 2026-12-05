#!/usr/bin/env bash
# Draws the home-screen icons (the logo's scrambled 3x3 face on the dark
# background) and writes them as PNGs. Needs ImageMagick 7 (`magick`).
#
#   src/app/apple-icon.png            180x180  iPhone / iPad home screen
#   public/icons/icon-192.png         192x192  Android, web app manifest
#   public/icons/icon-512.png         512x512  Android, web app manifest
#   public/icons/icon-maskable-512.png         Android adaptive icon: the face
#                                              sits inside the circle Android may crop to
#
# Run from the repo root: scripts/app-icons.sh
set -euo pipefail

# Logo colours, as in src/components/Header.tsx (globals.css tokens).
FACE=("#ff4545" "#eceef1" "#2fd16b" "#3d8bff" "#ff8a1f" "#ffd21f" "#eceef1" "#ff4545" "#3d8bff")

# svg <grid size> : a 1024x1024 full-bleed square (the phone rounds the corners itself)
svg() {
  local grid=$1
  local gap=$((grid / 20))
  local cell=$(((grid - 2 * gap) / 3))
  local start=$(((1024 - grid) / 2))
  local radius=$((cell / 5))
  printf '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">'
  printf '<defs><linearGradient id="glow" x1="0" y1="0" x2="0" y2="1">'
  printf '<stop offset="0" stop-color="#181c23"/><stop offset="1" stop-color="#0a0b0d"/></linearGradient></defs>'
  printf '<rect width="1024" height="1024" fill="url(#glow)"/>'
  for i in "${!FACE[@]}"; do
    local x=$((start + (i % 3) * (cell + gap)))
    local y=$((start + (i / 3) * (cell + gap)))
    printf '<rect x="%d" y="%d" width="%d" height="%d" rx="%d" fill="%s"/>' "$x" "$y" "$cell" "$cell" "$radius" "${FACE[$i]}"
  done
  printf '</svg>'
}

render() { # render <svg> <size> <out>
  printf '%s' "$1" | magick -density 288 -background none svg:- -resize "$2x$2" -strip "PNG32:$3"
}

mkdir -p public/icons
regular=$(svg 600)
maskable=$(svg 500)
render "$regular" 180 src/app/apple-icon.png
render "$regular" 192 public/icons/icon-192.png
render "$regular" 512 public/icons/icon-512.png
render "$maskable" 512 public/icons/icon-maskable-512.png
echo "Icons written."
