#!/bin/bash
# Build script for Chrome extension

echo "Building ProposalPilot extension..."

# Install dependencies if needed
if [ ! -d "node_modules" ]; then
  echo "Installing dependencies..."
  npm install
fi

# Build with Vite
echo "Running Vite build..."
npm run build

# Copy manifest and other files to dist
echo "Copying static files..."
cp manifest.json dist/
cp -r icons dist/ 2>/dev/null || echo "Warning: Icons directory not found"

# Copy public files if they exist
if [ -d "public" ]; then
  cp -r public/* dist/ 2>/dev/null
fi

echo "✓ Build complete! Extension is in the 'dist' folder"
echo ""
echo "To load in Chrome:"
echo "1. Go to chrome://extensions/"
echo "2. Enable 'Developer mode'"
echo "3. Click 'Load unpacked'"
echo "4. Select the 'dist' folder"
