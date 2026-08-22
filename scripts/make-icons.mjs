// Generates the PWA / app icons from an inline flamingo scene, matching the
// in-game art style. Run with:  node scripts/make-icons.mjs
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';

// the flamingo, feet at (x, y), scaled by s — same silhouette as in the game
function flamingo(x, y, s) {
  return `<g transform="translate(${x},${y}) scale(${s})">
    <path d="M0 0 L0 -26 M8 0 L8 -26" stroke="#e88aa0" stroke-width="2.5"/>
    <ellipse cx="4" cy="-38" rx="16" ry="12" fill="#ff8fb3"/>
    <path d="M16 -44 Q 30 -58 24 -70" stroke="#ff8fb3" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="24" cy="-72" r="7" fill="#ff8fb3"/>
    <path d="M29 -71 Q 38 -70 36 -64 L 28 -67 Z" fill="#3a314d"/>
    <circle cx="24" cy="-74" r="1.6" fill="#3a314d"/>
    <path d="M-6 -40 Q -14 -34 -8 -30" stroke="#f2a0bc" stroke-width="4" fill="none"/>
  </g>`;
}

// How big the bird sits in the frame.
//
// The whole canvas is background, edge to edge and then some: the sky rect is
// drawn well outside the viewBox so that however a platform crops, rounds or
// resamples the icon, every last pixel it lands on is sky. Nothing can reveal
// a transparent or white sliver at an edge.
//
// The bird is then centred and pushed close to the ceiling. Corner rounding
// only eats the corners, and the corners here are pure sky, so the bird can
// safely fill nearly the whole height.
const CONTENT_SCALE = 5.85;
const MASKABLE_SCALE = 3.8;

/** the bird's own extents, in the units the flamingo path is drawn in */
const BIRD_ABOVE_FEET = 81; // head top to feet
const BIRD_LEFT = 14; // wing tip, left of the feet
const BIRD_RIGHT = 38; // beak tip, right of the feet
const POND = 20; // the little pool under the feet, in px, scale-independent

function scene(scale) {
  const birdPx = BIRD_ABOVE_FEET * scale;
  const top = (512 - (birdPx + POND)) / 2;
  const feetY = top + birdPx;
  // centre the bird's own bounding box, not its feet
  const x = 256 - ((BIRD_RIGHT - BIRD_LEFT) / 2) * scale;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
    <defs>
      <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffd9a0"/><stop offset="1" stop-color="#ffb0c8"/>
      </linearGradient>
    </defs>
    <rect x="-96" y="-96" width="704" height="704" fill="url(#sky)"/>
    <circle cx="88" cy="80" r="44" fill="#ffedb8" opacity="0.9"/>
    <ellipse cx="256" cy="${(feetY + 6).toFixed(1)}" rx="${(70 * scale / 3.6).toFixed(1)}" ry="14" fill="#7fb3d5" opacity="0.55"/>
    ${flamingo(x.toFixed(1), feetY.toFixed(1), scale)}
  </svg>`;
}

const outDir = new URL('../public/', import.meta.url);
await mkdir(outDir, { recursive: true });

const content = Buffer.from(scene(CONTENT_SCALE));
const maskable = Buffer.from(scene(MASKABLE_SCALE)); // extra safe-zone padding for circular masks

async function png(svg, size, name) {
  const buf = await sharp(svg).resize(size, size).png().toBuffer();
  await writeFile(new URL(name, outDir), buf);
  console.log(`  wrote public/${name}  (${size}x${size})`);
}

await png(content, 192, 'pwa-192x192.png');
await png(content, 512, 'pwa-512x512.png');
// Android needs a maskable icon at the density it actually wants. With only a
// 512 available it falls back to the "any" icon and draws it shrunk on a white
// plate — that is the white border round the installed app icon.
await png(maskable, 192, 'pwa-maskable-192x192.png');
await png(maskable, 512, 'pwa-maskable-512x512.png');
// iOS picks the apple-touch-icon whose size matches the device. Give it a
// single unsized one and it scales that down and mats it on a white tile —
// which is the white edge, and why the artwork's square corners show through
// instead of iOS's own rounded mask.
for (const size of [120, 152, 167, 180]) {
  await png(content, size, `apple-touch-icon-${size}.png`);
}

// a crisp SVG favicon too
await writeFile(new URL('favicon.svg', outDir), scene(CONTENT_SCALE));
console.log('  wrote public/favicon.svg');
console.log('icons done.');
