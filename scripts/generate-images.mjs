// Génère des illustrations SVG simples pour chaque produit (placeholders).
// Remplacez-les par de vraies photos dans client/public/images/products/ avant la mise en ligne.
// Usage: node scripts/generate-images.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PRODUCTS } from '../server/src/seed/products.js';

const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../client/public/images/products');
fs.mkdirSync(out, { recursive: true });

const PALETTE = {
  huiles: { bg: '#f3e3c3', body: '#b7791f', cap: '#2f4a3a' },
  'soins-visage': { bg: '#f6e3df', body: '#d9a1a0', cap: '#2f4a3a' },
  'corps-et-bain': { bg: '#e6e8dc', body: '#6b7a58', cap: '#3b2f25' },
  cheveux: { bg: '#efe0d0', body: '#8a5a3c', cap: '#2f4a3a' },
  alimentaire: { bg: '#f5ead2', body: '#c78d2c', cap: '#6b3f1d' },
};
const SHAPE = {
  'huile-argan-cosmetique-pure': 'dropper', 'huile-figue-de-barbarie': 'dropper', 'huile-de-nigelle': 'dropper',
  'serum-visage-argan-rose-musquee': 'dropper', 'eau-de-rose-kelaat-mgouna': 'spray', 'huile-argan-alimentaire': 'dropper',
  'baume-levres-argan-miel': 'tube', 'henne-naturel-maroc': 'bag',
};

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function wrap(text, max = 16) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > max && cur) { lines.push(cur); cur = w; } else cur = (cur + ' ' + w).trim();
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 3);
}

function object(shape, c) {
  switch (shape) {
    case 'dropper':
      return `<rect x="255" y="130" width="90" height="70" rx="10" fill="${c.cap}"/><rect x="285" y="90" width="30" height="50" rx="14" fill="${c.cap}"/>
<rect x="265" y="195" width="70" height="30" fill="#e8e2d3"/><rect x="190" y="225" width="220" height="290" rx="40" fill="${c.body}"/>`;
    case 'spray':
      return `<rect x="270" y="110" width="60" height="40" rx="8" fill="${c.cap}"/><rect x="330" y="118" width="40" height="14" rx="5" fill="${c.cap}"/>
<rect x="278" y="150" width="44" height="60" fill="#e8e2d3"/><rect x="200" y="205" width="200" height="310" rx="36" fill="${c.body}"/>`;
    case 'tube':
      return `<path d="M210 190 L390 190 L370 500 L230 500 Z" fill="${c.body}"/><rect x="250" y="130" width="100" height="60" rx="8" fill="${c.cap}"/><rect x="225" y="500" width="150" height="14" fill="${c.cap}"/>`;
    case 'bag':
      return `<path d="M190 170 H410 L430 510 H170 Z" fill="${c.body}"/><rect x="190" y="150" width="220" height="30" fill="${c.cap}"/>`;
    default: // jar
      return `<rect x="205" y="190" width="190" height="45" rx="10" fill="${c.cap}"/><rect x="190" y="230" width="220" height="280" rx="30" fill="${c.body}"/>`;
  }
}

for (const p of PRODUCTS) {
  const c = PALETTE[p.category];
  const shape = SHAPE[p.slug] || 'jar';
  const lines = wrap(p.name.replace(/ de l’Atlas| du Maroc| de Kelaat M’Gouna/g, ''));
  const labelY = 330;
  const text = lines
    .map((l, i) => `<text x="300" y="${labelY + 34 + i * 30}" text-anchor="middle" font-family="Georgia, serif" font-size="24" fill="#2a2620">${esc(l)}</text>`)
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" role="img" aria-label="${esc(p.name)}">
<rect width="600" height="600" fill="${c.bg}"/>
<ellipse cx="300" cy="530" rx="140" ry="16" fill="#00000018"/>
${object(shape, c)}
<rect x="215" y="${labelY}" width="170" height="${lines.length * 30 + 30}" rx="8" fill="#fbf7ef"/>
${text}
<text x="300" y="${labelY - 10}" text-anchor="middle" font-family="Georgia, serif" font-size="15" letter-spacing="3" fill="#fbf7ef">ARGANIA</text>
</svg>`;
  fs.writeFileSync(path.join(out, `${p.slug}.svg`), svg);
}
console.log(`${PRODUCTS.length} illustrations générées dans ${out}`);
