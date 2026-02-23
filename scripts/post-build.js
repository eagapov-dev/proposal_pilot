#!/usr/bin/env node
// Post-build script to copy necessary files to dist

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const rootDir = path.resolve(__dirname, '..');
const distDir = path.resolve(rootDir, 'dist');

console.log('📦 Post-build: Copying files to dist...');

// Create dist directory if it doesn't exist
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

// Copy manifest.json
console.log('  → Copying manifest.json');
fs.copyFileSync(
  path.resolve(rootDir, 'manifest.json'),
  path.resolve(distDir, 'manifest.json')
);

// Copy icons directory
console.log('  → Copying icons/');
const iconsDir = path.resolve(rootDir, 'icons');
const distIconsDir = path.resolve(distDir, 'icons');

if (!fs.existsSync(distIconsDir)) {
  fs.mkdirSync(distIconsDir, { recursive: true });
}

const iconFiles = fs.readdirSync(iconsDir);
iconFiles.forEach(file => {
  if (file.endsWith('.png')) {
    fs.copyFileSync(
      path.resolve(iconsDir, file),
      path.resolve(distIconsDir, file)
    );
  }
});

// Copy content.css
console.log('  → Copying content.css');
const contentCssPath = path.resolve(rootDir, 'content/content.css');
const distContentDir = path.resolve(distDir, 'content');

if (!fs.existsSync(distContentDir)) {
  fs.mkdirSync(distContentDir, { recursive: true });
}

if (fs.existsSync(contentCssPath)) {
  fs.copyFileSync(
    contentCssPath,
    path.resolve(distContentDir, 'content.css')
  );
} else {
  // Create empty content.css if it doesn't exist
  fs.writeFileSync(path.resolve(distContentDir, 'content.css'), '/* Content styles */\n');
  console.log('    (created empty content.css)');
}

console.log('✅ Post-build complete!');
console.log('');
console.log('📂 Extension ready in: dist/');
console.log('');
console.log('🚀 Next steps:');
console.log('   1. Open chrome://extensions/');
console.log('   2. Enable "Developer mode"');
console.log('   3. Click "Load unpacked"');
console.log('   4. Select the dist/ folder');
console.log('');
