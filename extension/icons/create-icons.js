// Simple script to create placeholder icons for NextUp browser extension
const fs = require('fs');
const path = require('path');

// Create SVG icon with "NU" text
function createSVGIcon(size) {
  const fontSize = Math.floor(size * 0.4);
  const svg = `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${size}" height="${size}" rx="${size * 0.15}" fill="#3b82f6"/>
  <text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" 
        font-family="Arial, sans-serif" font-weight="bold" font-size="${fontSize}" fill="white">NU</text>
</svg>`;
  return svg;
}

// Create icons for all required sizes
const sizes = [16, 32, 48, 128];

sizes.forEach(size => {
  const svg = createSVGIcon(size);
  fs.writeFileSync(path.join(__dirname, `icon-${size}.svg`), svg);
  console.log(`Created icon-${size}.svg`);
});

console.log('Placeholder icons created! Now convert them to PNG using convert-icons.html');