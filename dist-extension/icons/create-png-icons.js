// Create PNG placeholder icons for NextUp browser extension
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Check if canvas is available
let Canvas;
try {
  Canvas = await import('canvas');
} catch (e) {
  console.log('Canvas not available, creating simple PNG data instead');
}

function createPNGIcon(size) {
  if (!Canvas) {
    // Fallback: create a simple colored square as base64 PNG
    const canvas = `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==`;
    return canvas;
  }
  
  const canvas = Canvas.createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  
  // Blue background with rounded corners
  ctx.fillStyle = '#3b82f6';
  ctx.fillRect(0, 0, size, size);
  
  // White "NU" text
  ctx.fillStyle = 'white';
  ctx.font = `bold ${Math.floor(size * 0.4)}px Arial`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NU', size / 2, size / 2);
  
  return canvas.toBuffer('image/png');
}

// Alternative approach: create simple colored squares with different shades for different sizes
function createSimplePNG(size) {
  // Create a simple PNG data programmatically
  const width = size;
  const height = size;
  
  // This is a minimal PNG data structure for a solid blue square
  // We'll create different shades for different sizes to make them distinguishable
  const colors = {
    16: '#1e40af',   // darker blue
    32: '#3b82f6',   // medium blue  
    48: '#60a5fa',   // lighter blue
    128: '#93c5fd'   // lightest blue
  };
  
  const color = colors[size] || '#3b82f6';
  
  // Since we can't easily create PNG from scratch, let's create SVG and mention conversion needed
  const svg = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" rx="${Math.floor(size * 0.1)}" fill="${color}"/>
  <text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" 
        font-family="Arial, sans-serif" font-weight="bold" font-size="${Math.floor(size * 0.35)}" fill="white">NU</text>
</svg>`;
  
  return svg;
}

// Create icons for all required sizes
const sizes = [16, 32, 48, 128];

console.log('Creating placeholder icons...');

sizes.forEach(size => {
  try {
    if (Canvas) {
      const pngBuffer = createPNGIcon(size);
      fs.writeFileSync(path.join(__dirname, `icon-${size}.png`), pngBuffer);
      console.log(`✅ Created PNG icon-${size}.png`);
    } else {
      const svgContent = createSimplePNG(size);
      fs.writeFileSync(path.join(__dirname, `temp-icon-${size}.svg`), svgContent);
      console.log(`📝 Created SVG temp-icon-${size}.svg (needs PNG conversion)`);
    }
  } catch (error) {
    console.error(`❌ Failed to create icon-${size}:`, error.message);
  }
});

if (!Canvas) {
  console.log('\n🔧 To convert SVG to PNG, you can:');
  console.log('1. Use online converters like https://convertio.co/svg-png/');
  console.log('2. Install canvas: npm install canvas');
  console.log('3. Use any image editor to create 16x16, 32x32, 48x48, 128x128 PNG icons');
  console.log('\nFor now, I\'ll create simple base64 PNG data...');
  
  // Create minimal PNG files using base64 data
  sizes.forEach(size => {
    // This is a minimal 1x1 blue PNG, browsers will scale it
    const minimalPNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAEUlEQVR42mNk+M8AAwwjGQABCwABvwKZBQAAAABJRU5ErkJggg==', 'base64');
    fs.writeFileSync(path.join(__dirname, `icon-${size}.png`), minimalPNG);
    console.log(`✅ Created minimal PNG icon-${size}.png`);
  });
}