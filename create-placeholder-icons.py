#!/usr/bin/env python3
"""Create simple placeholder PNG icons"""

from PIL import Image, ImageDraw, ImageFont
import os

def create_icon(size, filename):
    # Create image with gradient-like purple background
    img = Image.new('RGB', (size, size), '#667eea')

    # Add sparkle emoji or star
    draw = ImageDraw.Draw(img)

    # Draw a simple star shape
    center = size // 2
    if size >= 128:
        # Draw star for larger icons
        points = []
        outer_radius = size // 3
        inner_radius = size // 6
        for i in range(10):
            angle = (i * 36 - 90) * 3.14159 / 180
            r = outer_radius if i % 2 == 0 else inner_radius
            x = center + r * 0.95 * (1 if i % 2 == 0 else 0.5) * (i % 5 - 2) / 2
            y = center + r * 0.95 * (1 if i % 2 == 0 else 0.5) * ((i // 5 * 2 - 1))
            points.append((x, y))

        # Simple circle for small icons
        draw.ellipse([center - size//3, center - size//3,
                      center + size//3, center + size//3],
                     fill='#ffffff')
    else:
        # For small icons, just a white circle
        r = size // 3
        draw.ellipse([center - r, center - r, center + r, center + r],
                     fill='#ffffff')

    img.save(filename)
    print(f"Created {filename}")

# Create icons directory
os.makedirs('icons', exist_ok=True)

# Create icons
create_icon(16, 'icons/icon16.png')
create_icon(48, 'icons/icon48.png')
create_icon(128, 'icons/icon128.png')

print("Placeholder icons created successfully!")
