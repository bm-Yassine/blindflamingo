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

// Browsers that can't read an SVG tab icon ask for /favicon.ico instead. The
// format is a small header followed by embedded PNGs, which sharp can't write.
async function ico(svg, sizes) {
  const pngs = await Promise.all(sizes.map((s) => sharp(svg).resize(s, s).png().toBuffer()));
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2); // 1 = icon
  header.writeUInt16LE(sizes.length, 4);
  let offset = 6 + sizes.length * 16;
  const entries = pngs.map((png, i) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(sizes[i], 0); // width
    entry.writeUInt8(sizes[i], 1); // height
    entry.writeUInt16LE(1, 4); // colour planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...pngs]);
}
await writeFile(new URL('favicon.ico', outDir), await ico(content, [16, 32, 48]));
console.log('  wrote public/favicon.ico  (16/32/48)');

// a crisp SVG favicon too
await writeFile(new URL('favicon.svg', outDir), scene(CONTENT_SCALE));
console.log('  wrote public/favicon.svg');

// The card a chat app or LinkedIn shows when someone pastes the link: the same
// sky, with the bird on the left and the title beside it.
const card = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffd9a0"/><stop offset="1" stop-color="#ffb0c8"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#sky)"/>
  <circle cx="300" cy="250" r="150" fill="#ffedb8" opacity="0.9"/>
  <ellipse cx="290" cy="548" rx="170" ry="20" fill="#7fb3d5" opacity="0.55"/>
  ${flamingo(222, 540, 5.6)}
  <g font-family="Georgia, serif">
    <text x="490" y="312" font-size="80" font-weight="700" fill="#3a314d">Blind<tspan fill="#d9608a">Flamingo</tspan></text>
    <text x="494" y="376" font-size="34" font-style="italic" fill="#6b5a78">The map lives only in your head.</text>
  </g>
</svg>`;
await writeFile(new URL('og.png', outDir), await sharp(Buffer.from(card)).resize(1200, 630).png().toBuffer());
console.log('  wrote public/og.png  (1200x630)');
console.log('icons done.');
