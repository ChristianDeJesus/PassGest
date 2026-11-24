const fs = require('fs');
const path = require('path');

const sizes = [16, 32, 48, 128];

sizes.forEach(size => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="20" fill="#2563eb"/>
  <rect x="28" y="52" width="44" height="34" rx="8" fill="white"/>
  <path d="M34 52 V35 Q50 18 66 35 V52" stroke="white" stroke-width="10" fill="none" stroke-linecap="round"/>
  <circle cx="50" cy="66" r="5" fill="#2563eb"/>
</svg>`;
  fs.writeFileSync(path.join(__dirname, 'icons', 'icon' + size + '.svg'), svg);
});

console.log('SVG icons generados correctamente');
