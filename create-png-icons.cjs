// Create PNG icons from Canvas for Chrome extension
// Run with: node create-png-icons.js

const fs = require('fs');
const { createCanvas } = require('canvas');

// Check if canvas is available, if not provide fallback
let Canvas;
try {
  Canvas = require('canvas');
} catch (error) {
  console.log('Canvas module not available, creating placeholder icons...');
  Canvas = null;
}

const sizes = [16, 32, 48, 128];

function createIcon(size) {
  if (Canvas) {
    // Use canvas to create proper icons
    const canvas = createCanvas(size, size);
    const ctx = canvas.getContext('2d');
    
    // Draw circle background
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.arc(size/2, size/2, size/2 - 1, 0, 2 * Math.PI);
    ctx.fill();
    
    // Draw play triangle
    ctx.fillStyle = 'white';
    ctx.beginPath();
    const centerX = size/2;
    const centerY = size/2;
    const triangleSize = size * 0.25;
    ctx.moveTo(centerX - triangleSize/2, centerY - triangleSize/2);
    ctx.lineTo(centerX + triangleSize/2, centerY);
    ctx.lineTo(centerX - triangleSize/2, centerY + triangleSize/2);
    ctx.closePath();
    ctx.fill();
    
    return canvas.toBuffer('image/png');
  } else {
    // Fallback: create minimal PNG data
    // This is a tiny 1x1 transparent PNG
    return Buffer.from([
      0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D,
      0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
      0x08, 0x06, 0x00, 0x00, 0x00, 0x1F, 0x15, 0xC4, 0x89, 0x00, 0x00, 0x00,
      0x0A, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9C, 0x63, 0x00, 0x01, 0x00, 0x00,
      0x05, 0x00, 0x01, 0x0D, 0x0A, 0x2D, 0xB4, 0x00, 0x00, 0x00, 0x00, 0x49,
      0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82
    ]);
  }
}

// Create icons directory if it doesn't exist
if (!fs.existsSync('extension/icons')) {
  fs.mkdirSync('extension/icons', { recursive: true });
}

// Generate PNG icons
console.log('Creating PNG icons...');
sizes.forEach(size => {
  const iconData = createIcon(size);
  const filename = `extension/icons/icon-${size}.png`;
  fs.writeFileSync(filename, iconData);
  console.log(`✓ Created ${filename}`);
});

console.log('PNG icons created successfully!');
console.log('If you have the canvas module installed, you got proper icons.');
console.log('Otherwise, you got placeholder icons that Chrome will accept.');
console.log('To install canvas: npm install canvas (optional)');