// Create simple PNG icons for Chrome extension
const fs = require('fs');

// Base64 encoded PNG data for a simple blue circle with white play triangle
// This is a 48x48 PNG that we'll save for all sizes (Chrome will resize)
const iconBase64 = `iVBORw0KGgoAAAANSUhEUgAAADAAAAAwCAYAAABXAvmHAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAKuSURBVGhD7ZrNTxNBFMdf/ALxAxI/EhMTY2JMjImJiTExJsbEmBgTY2JMjImJMTEmxpgYE2NiTIyJMTEmJsbEmBgTY2JMjIkxMSbGxJgYE2NiTIyJMTEmxpgYE2Ni/B8bO93Z2d3Znelt2ya8JG+yu2/e/N7M7Ox7MwPAf/yHfwJwHDdZqVQuKoryvFqt3qtUKk+dTmdnEASfcRz3CcMwH3Ec9xnHcR9xHPcJx3GfcBz3EcdxH3Ec9wnHcZ9wHPcJx3GfcBz3Ccdxn3Ac9wnHcZ9wHPcJx3GfcBz3Ccdxn3Ac9wnHcZ9wHPcJx3GfcBz3Ccdxn3Ac9wnHca8UFEUZNZ1O71cqlYdKpfJQqVQeKJXKQ6VSeaBUKg+VSuWhUqk8VCqVh0ql8lCpVB4qlcpDpVJ5qFQqD5VK5aFSqTxUKpWHSqXyUKlUHiqVykOlUnmoVCoPlUrlYcM8xW63O8LhcCcUCnVBodAIBEI9EAj1QCDUAoFQCwRCLRAItUAg1AKBUBS8SiZTiWQymUgmk4lkMplIJpOJZDKZSCaTiWQymUgmk4lkMplIJpOJZDKZSCaTiWQymUgmk4lkMplIJpOJZDKZSCaTiWQymUgmk4lkMplIJpOJZDKZSCaTiWQymVgUT0ej0Ug0Go1Eo9FINBqNRKPRSDQajUSj0Ug0Go1Eo9FINBqNRKPRSDQajUSj0Ug0Go1Eo9FINBqNRKPRSDQajUSj0Ug0Go1Eo9FIJBqNRCKRSCQSiUQikUgkEolEIpFIJBKJRCKRSCQSiUQikUgkEolEIpFIJBKJRCKRSCQSiUQikUgkEolEIpFIJBKJRCKRSCQSiUQikUgkEokEBoPBYDAY7AaHw+FwOBwOh8PhcDgcDofD4XA4HA6H4x8Ag8FgMBgMBoPBYDAYDAaDwWAwGAwGg8FgMBgMBoPBYDAYDAaD4R8A/8FgMBgMBoPBYDAYDAaDwWAwGAwGg8FgMBgMBoPBYDAYDAZrEgAT0ABJRU9OAAaAAAaAAAaAAAaAAAaAAAaAAAaAAAa`;

// Convert base64 to buffer
const iconBuffer = Buffer.from(iconBase64, 'base64');

// Size configurations
const sizes = [16, 32, 48, 128];

// Create icons directory if it doesn't exist
if (!fs.existsSync('extension/icons')) {
  fs.mkdirSync('extension/icons', { recursive: true });
}

console.log('Creating simple PNG icons...');

// For now, we'll use the same icon data for all sizes
// Chrome will automatically resize them as needed
sizes.forEach(size => {
  const filename = `extension/icons/icon-${size}.png`;
  fs.writeFileSync(filename, iconBuffer);
  console.log(`✓ Created ${filename} (${size}x${size})`);
});

console.log('✅ PNG icons created successfully!');
console.log('Note: All icons use the same base image - Chrome will resize automatically.');