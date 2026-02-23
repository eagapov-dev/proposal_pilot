#!/bin/bash
# Simple script to generate placeholder icons using ImageMagick
# Install: brew install imagemagick

# Create a gradient purple icon with text
convert -size 512x512 \
  -define gradient:angle=135 \
  gradient:'#667eea'-'#764ba2' \
  -gravity center \
  -pointsize 200 \
  -fill white \
  -annotate +0+0 '✨' \
  icon512.png

# Resize to different sizes
convert icon512.png -resize 128x128 icon128.png
convert icon512.png -resize 48x48 icon48.png
convert icon512.png -resize 16x16 icon16.png

echo "Icons generated!"
