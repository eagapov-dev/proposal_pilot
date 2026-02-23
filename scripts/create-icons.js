// Simple Node.js script to create PNG icons from SVG
// Requires: npm install sharp
// Run: node scripts/create-icons.js

const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const svgPath = path.join(__dirname, '../public/icon.svg');
const iconsDir = path.join(__dirname, '../icons');

if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir);
}

const sizes = [16, 48, 128];

async function createIcons() {
  const svgBuffer = fs.readFileSync(svgPath);

  for (const size of sizes) {
    await sharp(svgBuffer)
      .resize(size, size)
      .png()
      .toFile(path.join(iconsDir, `icon${size}.png`));

    console.log(`Created icon${size}.png`);
  }

  console.log('All icons created successfully!');
}

createIcons().catch(console.error);
