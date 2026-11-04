import type { CharacterDef, Dir, IslandDef, IslandType, WheelDef } from '../engine/types';
import { ALL_DIRS } from '../engine/types';
import { ITEMS } from '../data/items';
import { creatureArt } from './icons';
import { Rng } from '../engine/rng';

// All art is generated SVG — wobbly, pastel, hand-drawn-ish on purpose.
//
// Two islands of the same type must never look the same: every shape here is
// fed by the island's own seed, so Gull Rock and Fern Hollow grow different
// palms, different rocks and a different number of judgemental birds.

// Several island drawings can be on screen at once (the sail transition keeps
// the old one alive while the new one slides in), so gradient ids have to be
// unique per render, not per island.
let uidCounter = 0;
const nextUid = (): string => `bf${++uidCounter}`;

// ------------------------------------------------------------ palettes

interface Palette {
  sky: [string, string];
  sun: string;
  sea: string;
  seaDeep: string;
  foam: string;
  sand: string;
  grass: string;
  rock: string;
  far: string;
}

const BASE: Palette = {
  sky: ['#ffd9a0', '#ffb0c8'],
  sun: '#ffedb8',
  sea: '#7fb3d5',
  seaDeep: '#5f97bd',
  foam: '#fff8ec',
  sand: '#e8cf9d',
  grass: '#8fbf8f',
  rock: '#b0a48f',
  far: '#c7a3bd',
};

const PALETTES: Record<IslandType, Partial<Palette>> = {
  home: { sky: ['#ffe9c9', '#ffc9de'], sand: '#f0dcae', grass: '#93c98f', far: '#d0a8c0' },
  simple: {},
  village: { sky: ['#ffe8b8', '#ffcfa8'], grass: '#9fd08a', far: '#c2ab8f' },
  desert: { sky: ['#ffe3b3', '#ffc98a'], sand: '#f2d9a0', grass: '#e2c184', rock: '#c9a86d', far: '#d9b58c' },
  harbour: { sky: ['#cfe6ff', '#a8cfe8'], sea: '#5f9bc7', seaDeep: '#4a80a8', grass: '#8ab89a', far: '#8fa8c0' },
  war: { sky: ['#ffcfc0', '#e89a9a'], grass: '#b9ac82', rock: '#9d8f7d', far: '#b98f8f' },
  teleport: { sky: ['#c9f0ea', '#8fd8cf'], sea: '#4fa8a0', seaDeep: '#3d8b85', grass: '#88c9ac', far: '#8fbdc0' },
  shadow: {
    sky: ['#3a314d', '#6b5b95'],
    sun: '#e8e3f2',
    sea: '#2f2840',
    seaDeep: '#241f33',
    foam: '#6b5b95',
    sand: '#4e4266',
    grass: '#3a314d',
    rock: '#2f2840',
    far: '#2a2340',
  },
  penguin: {
    sky: ['#d8ecff', '#b0d0e8'],
    sea: '#6fa8cf',
    seaDeep: '#578fb8',
    sand: '#eef5fb',
    grass: '#d6e8f5',
    rock: '#b9cfe0',
    far: '#a8c4d9',
  },
  springs: {
    sky: ['#e8f2ee', '#c2dcd6'],
    sun: '#f7fbf9',
    sea: '#6fb3b0',
    seaDeep: '#58938f',
    foam: '#f7fbf9',
    sand: '#dcd2bd',
    grass: '#7fb894',
    rock: '#9d9d93',
    far: '#a8c4bd',
  },
  oracle: {
    sky: ['#e8dcc9', '#c9b8a0'],
    sun: '#f7f0dc',
    sea: '#7fa8b3',
    seaDeep: '#628693',
    sand: '#d9c9a8',
    grass: '#9db88f',
    rock: '#a89d8a',
    far: '#b3a893',
  },
  vent: {
    sky: ['#231c22', '#4a333a'],
    sun: '#ff9d5c',
    sea: '#1c1620',
    seaDeep: '#140f18',
    foam: '#5c3d3a',
    sand: '#33282c',
    grass: '#2a2126',
    rock: '#1f1a1f',
    far: '#1a1419',
  },
  chamber: {
    sky: ['#dcd9f0', '#b3b0d9'],
    sun: '#f2f0ff',
    sea: '#7f8fc2',
    seaDeep: '#6472a3',
    foam: '#f0eeff',
    sand: '#c9c6dc',
    grass: '#9d9dc2',
    rock: '#8f8caa',
    far: '#a8a5c9',
  },
  deep: {
    sky: ['#2a2033', '#4a3348'],
    sun: '#ffb0c8',
    sea: '#1f1a2a',
    seaDeep: '#171324',
    foam: '#6b4a60',
    sand: '#3a2d3d',
    grass: '#2f2638',
    rock: '#241e2d',
    far: '#201a28',
  },
  flamingo: { sky: ['#ffd6e6', '#ffb0c8'], grass: '#8fd0a0', sand: '#f0dcae', far: '#d99fbd' },
};

function paletteFor(type: IslandType): Palette {
  return { ...BASE, ...PALETTES[type] };
}

// ------------------------------------------------------------ per-island tint

function hexToHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return [h * 360, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  h = ((h % 360) + 360) % 360;
  s = Math.min(1, Math.max(0, s));
  l = Math.min(1, Math.max(0, l));
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const seg = Math.floor(h / 60) % 6;
  const rgb = [
    [c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x],
  ][seg];
  const to = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${to(rgb[0])}${to(rgb[1])}${to(rgb[2])}`;
}

/** nudge a colour's hue and lightness, keeping it inside the pastel family */
function shift(hex: string, dh: number, dl: number, ds = 0): string {
  const [h, s, l] = hexToHsl(hex);
  return hslToHex(h + dh, s + ds, l + dl);
}

/**
 * Two villages should never look like the same village. Every island nudges its
 * own palette by a fixed amount derived from its seed, so the type still reads
 * at a glance ("that's a waste") while the place itself is recognisable
 * ("that's the *pink* waste, I've been here").
 */
function tintPalette(pal: Palette, rng: Rng, dark: boolean): Palette {
  const dh = (rng.next() - 0.5) * 44;         // hue swing
  const dl = (rng.next() - 0.5) * (dark ? 0.06 : 0.1);
  const seaShift = (rng.next() - 0.5) * 30;
  return {
    ...pal,
    sky: [shift(pal.sky[0], dh, dl * 0.6), shift(pal.sky[1], dh * 0.8, dl * 0.4)],
    sea: shift(pal.sea, seaShift, dl * 0.3),
    seaDeep: shift(pal.seaDeep, seaShift, dl * 0.3),
    sand: shift(pal.sand, dh * 0.5, dl * 0.5),
    grass: shift(pal.grass, dh * 0.7, dl * 0.6),
    rock: shift(pal.rock, dh * 0.4, dl * 0.4),
    far: shift(pal.far, dh, dl * 0.3),
  };
}

// ------------------------------------------------------------ shape helpers

function blobPath(rng: Rng, cx: number, cy: number, rx: number, ry: number): string {
  // a wobbly ellipse-ish closed path
  const points: [number, number][] = [];
  const n = 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const wob = 0.82 + rng.next() * 0.36;
    points.push([cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob]);
  }
  let d = `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`;
  for (let i = 1; i <= n; i++) {
    const [x, y] = points[i % n];
    const [px, py] = points[(i - 1) % n];
    const mx = (px + x) / 2;
    const my = (py + y) / 2;
    d += ` Q ${px.toFixed(1)} ${py.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
  }
  return d + ' Z';
}

function palm(x: number, y: number, s = 1, lean = 0): string {
  return `<g transform="translate(${x},${y}) scale(${s}) rotate(${lean})" class="sway">
    <path d="M0 0 Q ${3 + lean * 0.4} -18 1 -30" stroke="#8a6d4b" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M0 -6 l4 2 M0 -14 l4 2 M0 -22 l4 2" stroke="#6d543a" stroke-width="1.2" stroke-linecap="round"/>
    <path d="M1 -30 Q -14 -36 -22 -30 Q -12 -28 1 -30" fill="#4a9d6d"/>
    <path d="M1 -30 Q 16 -36 24 -30 Q 14 -28 1 -30" fill="#4a9d6d"/>
    <path d="M1 -30 Q -6 -44 -14 -44 Q -4 -36 1 -30" fill="#5cb37f"/>
    <path d="M1 -30 Q 8 -44 16 -44 Q 6 -36 1 -30" fill="#5cb37f"/>
    <circle cx="0" cy="-30" r="2.5" fill="#8a6d4b"/>
    <circle cx="4" cy="-27" r="2" fill="#c9762f"/><circle cx="-3" cy="-27" r="2" fill="#c9762f"/>
  </g>`;
}

function pine(x: number, y: number, s = 1, color = '#3f7d5c'): string {
  return `<g transform="translate(${x},${y}) scale(${s})">
    <path d="M-1.5 0 L-1.5 -8 L1.5 -8 L1.5 0 Z" fill="#6d543a"/>
    <path d="M0 -30 L-9 -14 L-4 -14 L-11 -4 L11 -4 L4 -14 L9 -14 Z" fill="${color}"/>
  </g>`;
}

function rockShape(x: number, y: number, s: number, color: string): string {
  return `<g transform="translate(${x},${y}) scale(${s})">
    <path d="M-12 0 Q -14 -8 -6 -12 Q 0 -16 6 -11 Q 14 -8 12 0 Z" fill="${color}"/>
    <path d="M-6 -12 Q 0 -9 6 -11" stroke="rgba(255,255,255,0.35)" stroke-width="1.5" fill="none"/>
  </g>`;
}

function house(x: number, y: number, wall: string, roof: string, smoke = false, uid = ''): string {
  return `<g transform="translate(${x},${y})">
    ${smoke ? `<g class="smoke"><circle cx="7" cy="-30" r="3" fill="#fff8ec" opacity="0.75"/><circle cx="9" cy="-38" r="4" fill="#fff8ec" opacity="0.5"/><circle cx="6" cy="-46" r="5" fill="#fff8ec" opacity="0.28"/></g>` : ''}
    <rect x="-11" y="-13" width="22" height="13" rx="1.5" fill="${wall}"/>
    <path d="M-14 -13 L0 -26 L14 -13 Z" fill="${roof}"/>
    <rect x="5" y="-27" width="4" height="8" fill="${roof}"/>
    <rect x="-3.5" y="-9" width="7" height="9" rx="1" fill="#6d4a3a"/>
    <rect x="-9" y="-10" width="4" height="4" fill="#ffedb8" stroke="#6d4a3a" stroke-width="0.8"/>
    <path d="M-14 -13 L14 -13" stroke="#6d4a3a" stroke-width="1" opacity="0.4"/>
    ${uid ? '' : ''}
  </g>`;
}

function tinyFigure(x: number, y: number, s: number, color: string): string {
  return `<g transform="translate(${x},${y}) scale(${s})" class="waddle">
    <circle cx="0" cy="-10" r="2.6" fill="#e8c9a0"/>
    <path d="M0 -8 L0 -3 M0 -3 L-2.5 0 M0 -3 L2.5 0 M-3 -6 L3 -6" stroke="${color}" stroke-width="2" stroke-linecap="round"/>
  </g>`;
}

function gull(x: number, y: number, s: number, cls = ''): string {
  return `<path transform="translate(${x},${y}) scale(${s})" class="${cls}"
    d="M-7 0 Q -3.5 -4 0 0 Q 3.5 -4 7 0" stroke="#fff8ec" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;
}

function penguinFigure(x: number, y: number, s = 1, waddleClass = 'waddle'): string {
  return `<g transform="translate(${x},${y}) scale(${s})" class="${waddleClass}">
    <ellipse cx="0" cy="1" rx="9" ry="2" fill="rgba(58,49,77,0.18)"/>
    <ellipse cx="0" cy="-10" rx="8" ry="11" fill="#3a314d"/>
    <ellipse cx="0" cy="-8" rx="5" ry="8.5" fill="#fff8ec"/>
    <ellipse cx="-7" cy="-10" rx="2.4" ry="6" fill="#2f2840" class="flipper"/>
    <ellipse cx="7" cy="-10" rx="2.4" ry="6" fill="#2f2840"/>
    <circle cx="0" cy="-19" r="5.5" fill="#3a314d"/>
    <circle cx="-1.8" cy="-20" r="1.3" fill="#fff8ec"/><circle cx="1.8" cy="-20" r="1.3" fill="#fff8ec"/>
    <circle cx="-1.6" cy="-20" r="0.6" fill="#2f2840"/><circle cx="2" cy="-20" r="0.6" fill="#2f2840"/>
    <path d="M-1.8 -17.5 L1.8 -17.5 L0 -14.8 Z" fill="#f2a65a"/>
    <path d="M-4 0 L-6.5 2 M4 0 L6.5 2" stroke="#f2a65a" stroke-width="2.2" stroke-linecap="round"/>
  </g>`;
}

// ------------------------------------------------------------ the bird

/**
 * The Flamingo of Dawn, exactly as she was drawn on day one. A fancier,
 * more anatomical version was tried and rejected — this shape is the game's
 * face, on the menu, on the hidden island, and on every ending.
 *
 * `cosmetics` lets the victory screen dress her in whatever the winning
 * captain was wearing; everywhere else she is left alone.
 */
export function flamingoFigure(x: number, y: number, s = 1, cosmetics: string[] = []): string {
  return `<g transform="translate(${x},${y}) scale(${s})" class="flamingo-fig">
    <path d="M0 0 L0 -26 M8 0 L8 -26" stroke="#e88aa0" stroke-width="2.5"/>
    <ellipse cx="4" cy="-38" rx="16" ry="12" fill="#ff8fb3"/>
    <path d="M16 -44 Q 30 -58 24 -70" stroke="#ff8fb3" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="24" cy="-72" r="7" fill="#ff8fb3"/>
    <path d="M29 -71 Q 38 -70 36 -64 L 28 -67 Z" fill="#3a314d"/>
    <circle cx="24" cy="-74" r="1.6" fill="#3a314d"/>
    <path d="M-6 -40 Q -14 -34 -8 -30" stroke="#f2a0bc" stroke-width="4" fill="none"/>
    ${flamingoCosmetics(cosmetics)}
  </g>`;
}

/** the winner's hat, ending up on the bird — scaled to her 7px head */
function flamingoCosmetics(ids: string[]): string {
  const has = (id: string): boolean => ids.includes(id);
  let out = '';

  if (has('dawnCrown')) {
    out += `<g transform="translate(24,-79)">
      <path d="M-8 3 L-8 -4 L-4 0 L0 -6 L4 0 L8 -4 L8 3 Z" fill="#f7c873"
        stroke="#c99a3d" stroke-width="1.1" stroke-linejoin="round"/>
      <circle cx="0" cy="0" r="1.4" fill="#ff8fb3"/>
    </g>`;
  } else if (has('tricorn')) {
    out += `<g transform="translate(24,-79) rotate(-8)">
      <path d="M-10 2 Q 0 -2 10 2 Q 10 4 0 4 Q -10 4 -10 2 Z" fill="#3a314d"/>
      <path d="M-7 2 Q -5 -6 0 -7 Q 5 -6 7 2 Z" fill="#4a4064"/>
      <circle cx="0" cy="-1" r="1.5" fill="#f7c873"/>
    </g>`;
  } else if (has('flowerWreath')) {
    out += `<g transform="translate(24,-78)">
      <path d="M-8 2 Q 0 -5 8 2" stroke="#5cb37f" stroke-width="2" fill="none" stroke-linecap="round"/>
      <circle cx="-6" cy="0" r="1.8" fill="#ff8fb3"/><circle cx="-2" cy="-3" r="1.8" fill="#ffd9a0"/>
      <circle cx="2" cy="-3.4" r="1.8" fill="#fff8ec"/><circle cx="6" cy="0" r="1.8" fill="#ff8fb3"/>
    </g>`;
  }

  if (has('seaShades')) {
    out += `<g transform="translate(24,-74)">
      <rect x="-6" y="-2.2" width="5.4" height="4.4" rx="1.4" fill="#2f2840"/>
      <rect x="0.6" y="-2.2" width="5.4" height="4.4" rx="1.4" fill="#2f2840"/>
      <path d="M-0.6 -0.4 L0.6 -0.4" stroke="#2f2840" stroke-width="1.2"/>
      <path d="M-6 -0.6 L-8.5 -1.6" stroke="#2f2840" stroke-width="1" stroke-linecap="round"/>
      <path d="M-5 -1.4 l1.6 -0.6 M1.6 -1.4 l1.6 -0.6" stroke="#fff8ec" stroke-width="0.9" opacity="0.7"/>
    </g>`;
  }

  return out;
}

// ------------------------------------------------------------ decorations

function decorations(type: IslandType, rng: Rng, pal: Palette): string {
  switch (type) {
    // ----------------------------------------------------------- home
    case 'home':
      return (
        palm(96, 146, 1.05, -4) +
        palm(148, 148, 0.95, 5) +
        // hammock strung between them
        `<path d="M100 122 Q 124 140 144 124" stroke="#f2e3c9" stroke-width="3" fill="none" class="hammock"/>
         <path d="M100 122 Q 124 136 144 124" stroke="#e8cfa8" stroke-width="6" fill="none" opacity="0.6" class="hammock"/>` +
        house(206, 142, '#f7ecd9', '#c9564a', true) +
        // the empty nest, waiting
        `<g transform="translate(258,144)">
          <path d="M-15 0 Q -17 -10 0 -11 Q 17 -10 15 0 Z" fill="#c9a86d"/>
          <path d="M-13 -4 Q 0 -9 13 -4" stroke="#8a6d4b" stroke-width="1.6" fill="none"/>
          <ellipse cx="-4" cy="-6" rx="4" ry="3" fill="#ffd9e4"/>
          <ellipse cx="4" cy="-6" rx="4" ry="3" fill="#ffd9e4"/>
        </g>
        <g transform="translate(180,146)">
          <rect x="-1.5" y="-20" width="3" height="20" fill="#8a6d4b"/>
          <circle cx="0" cy="-24" r="5" fill="#ffedb8" class="lantern"/>
        </g>` +
        gull(250, 62, 1, 'fly-slow') +
        gull(276, 76, 0.8, 'fly-slower')
      );

    // ----------------------------------------------------------- simple
    case 'simple': {
      // four different quiet islands, so no two look alike
      const flavour = rng.int(4);
      const base =
        flavour === 0
          ? palm(140, 146, 1.05, -3) + palm(178, 148, 0.8, 6) + rockShape(216, 146, 1, pal.rock)
          : flavour === 1
            ? `<g transform="translate(150,146)">
                 <path d="M0 0 Q -14 -6 -18 -18" stroke="#4a9d6d" stroke-width="3" fill="none" stroke-linecap="round"/>
                 <path d="M0 0 Q -4 -12 -2 -24" stroke="#5cb37f" stroke-width="3" fill="none" stroke-linecap="round"/>
                 <path d="M0 0 Q 12 -8 16 -19" stroke="#4a9d6d" stroke-width="3" fill="none" stroke-linecap="round"/>
                 <path d="M0 0 Q 8 -14 6 -26" stroke="#5cb37f" stroke-width="3" fill="none" stroke-linecap="round"/>
               </g>` +
              rockShape(200, 148, 1.3, pal.rock) +
              rockShape(226, 145, 0.8, pal.rock)
            : flavour === 2
              ? `<g transform="translate(170,144)">
                   <rect x="-30" y="-5" width="60" height="7" rx="3.5" fill="#c9b08a" transform="rotate(-3)"/>
                   <path d="M-24 -5 l6 -6 M-6 -6 l5 -7 M14 -5 l7 -6" stroke="#b09a76" stroke-width="2.5" stroke-linecap="round"/>
                 </g>` +
                penguinFigure(214, 146, 0.42, 'waddle waddle-3') +
                palm(120, 147, 0.75, -8)
              : pine(140, 147, 1, '#5f9d78') +
                pine(166, 149, 0.75, '#4f8d68') +
                `<ellipse cx="214" cy="142" rx="20" ry="7" fill="#a8cfe0" opacity="0.75"/>
                 <ellipse cx="214" cy="141" rx="12" ry="4" fill="#c9e4f0" opacity="0.8"/>`;
      const birds = rng.next() > 0.45 ? gull(96, 70, 0.9, 'fly-slow') + gull(268, 58, 0.7, 'fly-slower') : gull(240, 66, 1, 'fly-slow');
      return base + birds;
    }

    // ----------------------------------------------------------- village
    case 'village': {
      const uid = nextUid();
      return (
        `<path d="M92 108 Q 150 96 208 108" stroke="#c9a86d" stroke-width="1.5" fill="none"/>
         <g class="bunting">
           ${[0, 1, 2, 3, 4, 5]
             .map((i) => {
               const x = 100 + i * 21;
               const y = 106 + Math.sin(i) * 3;
               const c = ['#ff8fb3', '#f7c873', '#a0d8b3', '#7fb3d5'][i % 4];
               return `<path d="M${x} ${y} l6 0 l-3 8 Z" fill="${c}"/>`;
             })
             .join('')}
         </g>` +
        house(112, 144, '#f7ecd9', '#c9564a', true, uid) +
        house(152, 150, '#e8dcf2', '#a8564a', false, uid) +
        house(196, 142, '#f7e0d0', '#c98a4a', true, uid) +
        // the fortune wheel itself, turning slowly
        `<g transform="translate(252,124)">
           <g class="spin-slow" style="transform-origin:0 0">
             <circle r="15" fill="#fff8ec" stroke="#e8871e" stroke-width="2.5"/>
             ${[0, 1, 2, 3, 4, 5, 6, 7]
               .map((i) => {
                 const a0 = (i * 45 * Math.PI) / 180;
                 const a1 = ((i + 1) * 45 * Math.PI) / 180;
                 const c = ['#f7c873', '#f2a65a', '#a0d8b3', '#d96c6c'][i % 4];
                 return `<path d="M0 0 L${(Math.cos(a0) * 15).toFixed(1)} ${(Math.sin(a0) * 15).toFixed(1)} A15 15 0 0 1 ${(Math.cos(a1) * 15).toFixed(1)} ${(Math.sin(a1) * 15).toFixed(1)} Z" fill="${c}"/>`;
               })
               .join('')}
             <circle r="3" fill="#fff8ec"/>
           </g>
           <path d="M0 -19 l-3.5 -6 l7 0 Z" fill="#c9564a"/>
           <rect x="-2" y="14" width="4" height="10" fill="#8a6d4b"/>
         </g>` +
        tinyFigure(174, 150, 1, '#5c7a9d') +
        tinyFigure(226, 148, 0.9, '#9d5c7a') +
        palm(84, 148, 0.85, -6)
      );
    }

    // ----------------------------------------------------------- desert
    case 'desert':
      return (
        `<path d="M78 150 Q 120 132 168 148" fill="${pal.rock}" opacity="0.45"/>
         <path d="M186 150 Q 226 134 264 149" fill="${pal.rock}" opacity="0.35"/>
         <g transform="translate(132,146)">
           <path d="M0 0 L0 -26" stroke="#4a9d6d" stroke-width="7" stroke-linecap="round"/>
           <path d="M-9 -14 L-9 -22 L0 -16" stroke="#4a9d6d" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
           <path d="M9 -9 L9 -19 L0 -12" stroke="#4a9d6d" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
           <circle cx="0" cy="-27" r="2.2" fill="#ff8fb3"/>
         </g>
         <g transform="translate(178,148)">
           <path d="M0 0 L-2 -22 M-2 -22 L-11 -30 M-2 -22 L8 -29 M-2 -14 L-9 -19" stroke="#a68a63" stroke-width="3" fill="none" stroke-linecap="round"/>
         </g>
         <g transform="translate(224,146)">
           <ellipse cx="0" cy="-4" rx="9" ry="7" fill="#f2ead9"/>
           <path d="M-9 -4 Q -11 4 -4 4 L4 4 Q 11 4 9 -4 Z" fill="#f2ead9"/>
           <circle cx="-3.5" cy="-5" r="2.2" fill="#8a7a5c"/><circle cx="3.5" cy="-5" r="2.2" fill="#8a7a5c"/>
           <path d="M-4 1 l1.6 3 M0 1 l0 3 M4 1 l-1.6 3" stroke="#c9bda0" stroke-width="1.2"/>
         </g>
         <g class="shimmer" stroke="#fff8ec" stroke-width="1.4" opacity="0.5" fill="none">
           <path d="M100 132 q 8 -4 16 0"/><path d="M198 128 q 8 -4 16 0"/><path d="M248 134 q 8 -4 16 0"/>
         </g>
         <circle cx="258" cy="139" r="4" fill="${pal.rock}"/><circle cx="266" cy="142" r="3" fill="${pal.rock}"/>` +
        gull(112, 62, 0.9, 'fly-slower')
      );

    // ----------------------------------------------------------- harbour
    case 'harbour':
      return (
        // lighthouse with a slow beam
        `<g transform="translate(96,144)">
           <path d="M-9 0 L-6 -34 L6 -34 L9 0 Z" fill="#f7ecd9"/>
           <path d="M-8.2 -8 L8.2 -8 M-7.2 -18 L7.2 -18" stroke="#c9564a" stroke-width="5"/>
           <rect x="-7" y="-42" width="14" height="8" rx="1.5" fill="#5c7a9d"/>
           <circle cx="0" cy="-38" r="3.2" fill="#ffedb8" class="lantern"/>
           <path d="M-9 -42 L9 -42 L6 -46 L-6 -46 Z" fill="#c9564a"/>
           <path d="M2 -38 L46 -52 L46 -24 Z" fill="#ffedb8" opacity="0.32" class="beam"/>
         </g>
         <g transform="translate(152,142)">
           <rect x="0" y="-4" width="86" height="6" rx="2" fill="#a8865c"/>
           <rect x="0" y="-4" width="86" height="2" fill="#c2a077"/>
           <rect x="8" y="-4" width="4" height="16" fill="#6d543a"/>
           <rect x="38" y="-4" width="4" height="16" fill="#6d543a"/>
           <rect x="70" y="-4" width="4" height="16" fill="#6d543a"/>
           <rect x="16" y="-14" width="12" height="10" rx="1.5" fill="#c9a86d" stroke="#8a6d4b" stroke-width="1.2"/>
           <rect x="30" y="-12" width="9" height="8" rx="1.5" fill="#b98f5c" stroke="#8a6d4b" stroke-width="1.2"/>
           <ellipse cx="52" cy="-9" rx="5" ry="6" fill="#a8865c" stroke="#8a6d4b" stroke-width="1.2"/>
           <path d="M62 -6 l4 -4 l4 4 l-4 4 Z" fill="#a8cfe0"/>
         </g>
         <g transform="translate(250,150)" class="moored">
           <path d="M-20 0 Q 0 12 20 0 L 15 -5 L -15 -5 Z" fill="#c9564a"/>
           <path d="M-15 -5 L15 -5" stroke="#8a3d35" stroke-width="1.5"/>
           <rect x="-1" y="-34" width="2.5" height="30" fill="#8a6d4b"/>
           <path d="M1 -32 L14 -10 L1 -10 Z" fill="#f7ecd9"/>
           <path d="M-1 -30 L-12 -12 L-1 -12 Z" fill="#e8dcc9"/>
         </g>` +
        gull(122, 64, 1, 'fly-slow') +
        gull(196, 54, 0.8, 'fly-slower') +
        gull(280, 72, 0.7, 'fly-slow')
      );

    // ----------------------------------------------------------- war
    case 'war':
      return (
        // palisade
        `<g>
           ${[0, 1, 2, 3, 4, 5, 6, 7]
             .map((i) => {
               const x = 106 + i * 13;
               const h = 20 + ((i * 7) % 9);
               return `<path d="M${x} 146 L${x} ${146 - h} L${x + 5} ${146 - h - 4} L${x + 10} ${146 - h} L${x + 10} 146 Z" fill="#8a6d4b"/>`;
             })
             .join('')}
         </g>
         <g transform="translate(112,120)">
           <path d="M0 26 L0 -18" stroke="#6d543a" stroke-width="3.5"/>
           <path d="M0 -18 Q 12 -14 20 -18 Q 12 -8 20 -6 L0 -4 Z" fill="#c9564a" class="flag-wave"/>
         </g>
         <g transform="translate(232,116)">
           <path d="M0 30 L0 -18" stroke="#6d543a" stroke-width="3.5"/>
           <path d="M0 -18 Q -12 -14 -20 -18 Q -12 -8 -20 -6 L0 -4 Z" fill="#5c7a9d" class="flag-wave flag-wave-2"/>
         </g>
         <g transform="translate(172,138)">
           <circle r="12" fill="#b0885c" stroke="#8a6d4b" stroke-width="3"/>
           <ellipse cy="-1" rx="9" ry="8" fill="#e8d9b0"/>
           <path d="M-9 -1 L9 -1" stroke="#8a6d4b" stroke-width="1.2" opacity="0.5"/>
           <path d="M-16 -12 l6 -6 M16 -12 l-6 -6" stroke="#6d543a" stroke-width="3" stroke-linecap="round" class="drumstick"/>
         </g>
         <g transform="translate(206,142)">
           <path d="M0 0 L0 -18 L-7 -14 L0 -22 L7 -14 L0 -18" fill="none" stroke="#9d9d9d" stroke-width="2.5" stroke-linejoin="round"/>
           <path d="M-6 -6 L6 -6" stroke="#8a6d4b" stroke-width="3"/>
         </g>
         <g transform="translate(142,144)">
           <path d="M0 0 L0 -20" stroke="#6d543a" stroke-width="3"/>
           <ellipse cx="0" cy="-24" rx="4" ry="6" fill="#f2a65a" class="torch"/>
           <ellipse cx="0" cy="-26" rx="2" ry="3.5" fill="#ffedb8" class="torch"/>
         </g>`
      );

    // ----------------------------------------------------------- teleport
    case 'teleport':
      return (
        `<g transform="translate(170,120)" opacity="0.95">
           <g class="spin-med" style="transform-origin:0 0">
             <path d="M0 0 m-30 0 a30 30 0 1 1 60 0 a30 30 0 1 1 -60 0" fill="none" stroke="#a8e8dc" stroke-width="5" stroke-dasharray="12 8" stroke-linecap="round"/>
           </g>
           <g class="spin-fast" style="transform-origin:0 0">
             <path d="M0 0 m-18 0 a18 18 0 1 1 36 0 a18 18 0 1 1 -36 0" fill="none" stroke="#d0f5ee" stroke-width="4" stroke-dasharray="7 6" stroke-linecap="round"/>
           </g>
           <g class="spin-slow-rev" style="transform-origin:0 0">
             <path d="M0 0 m-8 0 a8 8 0 1 1 16 0 a8 8 0 1 1 -16 0" fill="none" stroke="#fff8ec" stroke-width="3" stroke-dasharray="4 4"/>
           </g>
         </g>
         <g transform="translate(112,142)">
           <path d="M0 0 L0 -22" stroke="#8a6d4b" stroke-width="3"/>
           <g class="spin-sign" style="transform-origin:0 -20px">
             <path d="M-14 -24 L10 -24 L16 -20 L10 -16 L-14 -16 Z" fill="#c9a86d"/>
             <path d="M-5 -22 l4 0 M-5 -19 l7 0" stroke="#6d543a" stroke-width="1.4"/>
           </g>
         </g>
         <path d="M232 140 q 6 -6 12 0 q 6 6 12 0" stroke="#a8e8dc" stroke-width="2.5" fill="none" class="shimmer"/>
         <ellipse cx="248" cy="147" rx="10" ry="3" fill="#8ad0c4" opacity="0.6"/>` +
        palm(252, 144, 0.7, 12)
      );

    // ----------------------------------------------------------- shadow
    case 'shadow':
      return (
        `<g stroke="#241f33" stroke-width="3.5" fill="none" stroke-linecap="round">
           <path d="M118 148 L116 118 M116 128 L104 118 M116 122 L128 112"/>
           <path d="M226 150 L230 122 M230 132 L242 122 M230 128 L219 118"/>
         </g>
         <path d="M154 150 L152 116 L166 108 L166 150 Z" fill="#241f33"/>
         <path d="M152 116 L166 108" stroke="#4e4266" stroke-width="2"/>
         <g class="blink" fill="#f7c873">
           <ellipse cx="134" cy="126" rx="3.6" ry="3"/><ellipse cx="147" cy="126" rx="3.6" ry="3"/>
         </g>
         <g class="blink blink-2" fill="#ff8fb3">
           <ellipse cx="202" cy="134" rx="3" ry="2.6"/><ellipse cx="212" cy="134" rx="3" ry="2.6"/>
         </g>
         <g class="wisp">
           <circle cx="186" cy="118" r="4" fill="#a89fd0" opacity="0.7"/>
           <circle cx="186" cy="118" r="9" fill="#a89fd0" opacity="0.18"/>
         </g>
         <g class="wisp wisp-2">
           <circle cx="252" cy="128" r="3" fill="#c9bde8" opacity="0.6"/>
           <circle cx="252" cy="128" r="7" fill="#c9bde8" opacity="0.15"/>
         </g>
         <path d="M84 104 Q 170 76 262 104" stroke="#241f33" stroke-width="12" fill="none" opacity="0.45" stroke-linecap="round"/>
         <path d="M70 150 Q 170 138 280 150" stroke="#241f33" stroke-width="10" fill="none" opacity="0.3"/>`
      );

    // ----------------------------------------------------------- penguin
    case 'penguin':
      return (
        // igloo
        `<g transform="translate(232,144)">
           <path d="M-24 0 Q -24 -22 0 -22 Q 24 -22 24 0 Z" fill="#f7fbff" stroke="#c2d9e8" stroke-width="1.6"/>
           <path d="M-24 -8 L24 -8 M-16 -16 L16 -16" stroke="#d8e8f2" stroke-width="1.4"/>
           <path d="M-8 0 Q -8 -11 0 -11 Q 8 -11 8 0 Z" fill="#b9cfe0"/>
         </g>
         <path d="M100 132 Q 118 118 138 132 Z" fill="#f7fbff" stroke="#c2d9e8" stroke-width="1.5"/>` +
        penguinFigure(126, 146, 1.05) +
        penguinFigure(160, 149, 0.82, 'waddle waddle-2') +
        penguinFigure(190, 143, 0.66, 'waddle waddle-3') +
        penguinFigure(206, 150, 0.5, 'waddle waddle-2') +
        `<g transform="translate(146,150)">
           <path d="M-7 0 Q 0 -8 7 0 Z" fill="#a8865c"/>
           <path d="M-4 -3 q 4 -3 8 0" stroke="#7fb3d5" stroke-width="2" fill="none"/>
         </g>
         <ellipse cx="286" cy="168" rx="22" ry="6" fill="#f7fbff" opacity="0.9"/>
         <ellipse cx="66" cy="176" rx="18" ry="5" fill="#f7fbff" opacity="0.8"/>` +
        gull(96, 60, 0.8, 'fly-slower')
      );

    // ------------------------------------------------------------ springs
    case 'springs': {
      // steaming pools in a stone rim, with the steam actually going up
      const pools = [
        { x: 136, y: 148, r: 24 },
        { x: 188, y: 144, r: 17 },
        { x: 224, y: 150, r: 13 },
      ];
      return (
        pools
          .map(
            (q) =>
              `<ellipse cx="${q.x}" cy="${q.y}" rx="${q.r}" ry="${q.r * 0.36}" fill="#8a8a80" opacity="0.5"/>
               <ellipse cx="${q.x}" cy="${q.y - 1}" rx="${q.r - 3}" ry="${(q.r - 3) * 0.34}" fill="#7fc9c2"/>
               <ellipse cx="${q.x}" cy="${q.y - 2}" rx="${(q.r - 3) * 0.55}" ry="${(q.r - 3) * 0.2}" fill="#b3e4de" opacity="0.8"/>`,
          )
          .join('') +
        `<g stroke="#f7fbf9" stroke-width="3" fill="none" stroke-linecap="round" opacity="0.5" class="sway">
           <path d="M132 138 q -7 -14 2 -26 q 7 -11 1 -21"/>
           <path d="M144 140 q 6 -12 -1 -23"/>
           <path d="M188 134 q -6 -12 2 -22"/>
           <path d="M224 142 q 5 -10 -1 -18"/>
         </g>` +
        rockShape(100, 150, 1.1, pal.rock) +
        rockShape(258, 148, 0.85, pal.rock) +
        pine(272, 146, 0.7, '#5f8d78') +
        gull(252, 64, 0.8, 'fly-slower')
      );
    }

    // ------------------------------------------------------------- oracle
    case 'oracle': {
      // a cleft in the rock, breathing out, and somebody paid to listen to it
      const uid = nextUid();
      return (
        `<defs>
           <linearGradient id="${uid}v" x1="0" y1="1" x2="0" y2="0">
             <stop offset="0" stop-color="#f7f0dc" stop-opacity="0.8"/>
             <stop offset="1" stop-color="#f7f0dc" stop-opacity="0"/>
           </linearGradient>
         </defs>
         <path d="M110 150 L150 92 L176 150 Z" fill="${pal.rock}" stroke="#8f8471" stroke-width="1.6"/>
         <path d="M168 150 L206 104 L238 150 Z" fill="${shift(pal.rock, 0, -0.06)}" stroke="#8f8471" stroke-width="1.6"/>
         <path d="M176 150 Q 180 128 186 150 Z" fill="#2f2822" opacity="0.7"/>
         <path d="M170 146 Q 158 110 184 78 Q 200 56 188 30 L204 30 Q 214 58 196 82 Q 176 112 192 146 Z" fill="url(#${uid}v)" class="sway"/>
         <g transform="translate(246,150)">
           <path d="M-9 0 L-3 -16 M9 0 L3 -16 M0 0 L0 -16" stroke="#8a7d5c" stroke-width="2.2" stroke-linecap="round"/>
           <ellipse cx="0" cy="-18" rx="10" ry="4" fill="#b39d6b"/>
           <path d="M-4 -22 q 4 -8 8 -2" stroke="#f7f0dc" stroke-width="2" fill="none" opacity="0.7" class="sway"/>
         </g>` +
        tinyFigure(268, 150, 0.9, '#6b5b45') +
        gull(96, 58, 0.7, 'fly-slower')
      );
    }

    // --------------------------------------------------------------- vent
    case 'vent': {
      // everything slopes inward and the light comes from underneath
      const uid = nextUid();
      return (
        `<defs>
           <radialGradient id="${uid}g" cx="0.5" cy="0.5" r="0.5">
             <stop offset="0" stop-color="#ffb06b" stop-opacity="0.95"/>
             <stop offset="0.45" stop-color="#e8622f" stop-opacity="0.55"/>
             <stop offset="1" stop-color="#e8622f" stop-opacity="0"/>
           </radialGradient>
         </defs>
         <path d="M40 150 L120 104 L240 104 L320 150 Z" fill="#1a1419"/>
         <path d="M120 104 L150 120 L210 120 L240 104 Z" fill="#120e14"/>
         <ellipse cx="180" cy="122" rx="42" ry="13" fill="#0d0a10"/>
         <ellipse cx="180" cy="122" rx="52" ry="22" fill="url(#${uid}g)" class="pulse"/>
         <ellipse cx="180" cy="122" rx="24" ry="7" fill="#ff8a3d" opacity="0.8" class="pulse"/>
         <g stroke="#ff7a3d" stroke-width="2" fill="none" opacity="0.45">
           <path d="M150 128 L132 150 M172 130 L166 150 M196 130 L202 150 M214 127 L232 150"/>
         </g>
         <g stroke="#3a2f33" stroke-width="2.4" fill="none" stroke-linecap="round">
           <path d="M64 148 L84 128 M300 148 L278 130"/>
         </g>
         <g stroke="#2a2126" stroke-width="7" fill="none" opacity="0.7">
           <path d="M30 162 Q 110 150 180 150 Q 250 150 330 162"/>
         </g>
         <g stroke="#6b4a3a" stroke-width="2.6" fill="none" opacity="0.6" class="sway">
           <path d="M150 104 q -8 -22 4 -40"/>
           <path d="M212 104 q 7 -18 -2 -34"/>
         </g>`
      );
    }

    // ------------------------------------------------------------ chamber
    case 'chamber': {
      // a glass room that is humming, and a door on the far wall that does not
      // open onto this island
      const uid = nextUid();
      return (
        `<defs>
           <linearGradient id="${uid}c" x1="0" y1="0" x2="0" y2="1">
             <stop offset="0" stop-color="#f2f0ff" stop-opacity="0.85"/>
             <stop offset="1" stop-color="#9d9dc2" stop-opacity="0.45"/>
           </linearGradient>
         </defs>
         <path d="M132 150 L132 98 Q 180 76 228 98 L228 150 Z" fill="url(#${uid}c)" stroke="#8f8caa" stroke-width="1.8"/>
         <path d="M132 112 L228 112 M132 130 L228 130 M158 98 L158 150 M202 98 L202 150" stroke="#b3b0d9" stroke-width="1.2" opacity="0.8"/>
         <path d="M168 150 L168 118 Q 180 112 192 118 L192 150 Z" fill="#3a3850" opacity="0.75"/>
         <g class="pulse" stroke="#dcd9f0" stroke-width="2" fill="none" opacity="0.7">
           <ellipse cx="180" cy="134" rx="22" ry="8"/>
           <ellipse cx="180" cy="134" rx="34" ry="13" opacity="0.5"/>
           <ellipse cx="180" cy="134" rx="46" ry="18" opacity="0.3"/>
         </g>
         <path d="M104 150 L120 126 L136 150 Z" fill="${pal.rock}"/>
         <path d="M224 150 L242 130 L258 150 Z" fill="${shift(pal.rock, 0, -0.05)}"/>` +
        rockShape(276, 149, 0.8, pal.rock) +
        gull(88, 62, 0.7, 'fly-slower')
      );
    }

    // --------------------------------------------------------------- deep
    case 'deep': {
      // a low ceiling a long way underground, still water, and pink light that
      // has absolutely no business being down here
      const uid = nextUid();
      return (
        `<defs>
           <radialGradient id="${uid}d" cx="0.5" cy="0" r="0.8">
             <stop offset="0" stop-color="#ffb0c8" stop-opacity="0.5"/>
             <stop offset="1" stop-color="#ffb0c8" stop-opacity="0"/>
           </radialGradient>
         </defs>
         <path d="M20 40 L340 40 L340 86 Q 260 74 180 80 Q 100 86 20 72 Z" fill="#171324"/>
         <g fill="#201a28">
           <path d="M70 72 L78 100 L86 74 Z"/>
           <path d="M130 78 L136 104 L143 79 Z"/>
           <path d="M226 78 L232 98 L239 77 Z"/>
           <path d="M286 70 L293 96 L300 72 Z"/>
         </g>
         <ellipse cx="180" cy="96" rx="130" ry="56" fill="url(#${uid}d)" class="pulse"/>
         <path d="M40 150 Q 110 136 180 138 Q 250 140 320 150 Z" fill="#2f2638"/>
         <ellipse cx="180" cy="146" rx="84" ry="13" fill="#3a2d4a" opacity="0.8"/>
         <ellipse cx="180" cy="145" rx="58" ry="8" fill="#4a3a5c" opacity="0.7"/>
         <g stroke="#6b4a60" stroke-width="1.4" fill="none" opacity="0.6">
           <path d="M120 148 q 60 -6 120 0"/>
         </g>` +
        rockShape(84, 150, 1.1, '#241e2d') +
        rockShape(272, 148, 0.9, '#241e2d')
      );
    }

    // ----------------------------------------------------------- flamingo
    case 'flamingo':
      return (
        `<ellipse cx="180" cy="146" rx="62" ry="12" fill="#a8d8e0" opacity="0.65"/>
         <ellipse cx="180" cy="145" rx="46" ry="8" fill="#c9ecf2" opacity="0.7"/>
         <g stroke="#5cb37f" stroke-width="2.6" stroke-linecap="round" fill="none" class="sway">
           <path d="M110 148 L106 118"/><path d="M118 148 L120 120"/><path d="M126 148 L122 126"/>
           <path d="M240 148 L244 120"/><path d="M248 148 L246 124"/><path d="M232 149 L230 126"/>
         </g>
         <ellipse cx="150" cy="147" rx="9" ry="3" fill="#7fc99a"/>
         <ellipse cx="214" cy="149" rx="7" ry="2.5" fill="#7fc99a"/>` +
        flamingoFigure(176, 143, 0.92) +
        `<g class="sparkle" fill="#fff8ec">
           <circle cx="140" cy="106" r="2"/><circle cx="222" cy="98" r="1.6"/><circle cx="196" cy="86" r="1.8"/>
         </g>` +
        palm(272, 148, 0.8, 8)
      );

    default:
      return palm(150, 146, 1) + rockShape(206, 146, 1, pal.rock);
  }
}

// ------------------------------------------------------------ islands

function clouds(rng: Rng, tint: string): string {
  const n = 2 + rng.int(2);
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = 20 + rng.next() * 280;
    const y = 20 + rng.next() * 44;
    const s = 0.6 + rng.next() * 0.7;
    const speed = ['cloud-a', 'cloud-b', 'cloud-c'][i % 3];
    out += `<g transform="translate(${x.toFixed(0)},${y.toFixed(0)}) scale(${s.toFixed(2)})" class="${speed}" opacity="0.75">
      <ellipse cx="0" cy="0" rx="20" ry="10" fill="${tint}"/>
      <ellipse cx="-14" cy="3" rx="12" ry="7" fill="${tint}"/>
      <ellipse cx="15" cy="4" rx="14" ry="7" fill="${tint}"/>
    </g>`;
  }
  return out;
}

function farIsles(rng: Rng, color: string): string {
  const n = 2 + rng.int(3);
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = 10 + rng.next() * 320;
    const w = 22 + rng.next() * 40;
    const h = 8 + rng.next() * 14;
    out += `<path d="M${(x - w / 2).toFixed(0)} 150 Q ${x.toFixed(0)} ${(150 - h).toFixed(0)} ${(x + w / 2).toFixed(0)} 150 Z" fill="${color}" opacity="0.4"/>`;
  }
  return out;
}

export interface IslandArtOptions {
  /** draw the Flamingo standing here, waiting to be picked up */
  flamingo?: boolean;
  /** hide this companion somewhere in the scenery */
  pet?: string | null;
}

export function islandSVG(island: IslandDef, opts: IslandArtOptions = {}): string {
  const rng = new Rng(island.seed * 7919 + 13);
  const type: IslandType = island.type;
  const dark = type === 'shadow';
  const pal = tintPalette(paletteFor(type), rng, dark);
  const uid = nextUid();

  // every island sits differently in its own frame
  const cxIsle = 170 + (rng.next() - 0.5) * 46;
  const wIsle = 0.86 + rng.next() * 0.3;
  const sunX = rng.next() > 0.5 ? 286 : 54;
  const sunY = 38 + rng.next() * 22;

  const sun = dark
    ? `<circle cx="${sunX}" cy="${sunY}" r="17" fill="${pal.sun}" opacity="0.85"/>
       <circle cx="${sunX - 7}" cy="${sunY - 4}" r="15" fill="${shift(pal.sky[1], 0, -0.06)}"/>`
    : `<circle cx="${sunX}" cy="${sunY}" r="24" fill="${pal.sun}" opacity="0.95"/>
       <circle cx="${sunX}" cy="${sunY}" r="34" fill="${pal.sun}" opacity="0.3"/>`;

  const stars = dark
    ? `<g fill="#e8e3f2" class="sparkle">
         <circle cx="60" cy="34" r="1.4"/><circle cx="120" cy="22" r="1.1"/><circle cx="196" cy="40" r="1.3"/>
         <circle cx="248" cy="20" r="1"/><circle cx="96" cy="62" r="1.1"/>
       </g>`
    : '';

  // The bird, standing in the shallows and refusing to come to you. No marker
  // around it on purpose — it is just there, shifting its weight, and noticing
  // it is the whole point.
  const flamingo = opts.flamingo
    ? `<g class="pickup pickup-flamingo" data-pickup="flamingo" tabindex="0" role="button"
         aria-label="Take the Flamingo of Dawn">${flamingoFigure(cxIsle + 40, 150, 0.78)}</g>`
    : '';

  // and something alive tucked into the scenery, for whoever looks properly
  const petBody = opts.pet ? creatureArt(opts.pet) : null;
  const pet = petBody
    ? `<g class="pickup pickup-pet" data-pickup="pet" tabindex="0" role="button"
         aria-label="Something is hiding here"
         transform="translate(${(cxIsle - 62).toFixed(0)},130) scale(0.42)">${petBody}</g>`
    : '';

  return `<svg viewBox="0 0 340 200" class="island-art" role="img" aria-label="${island.name}">
    <defs>
      <linearGradient id="sky-${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${pal.sky[0]}"/><stop offset="1" stop-color="${pal.sky[1]}"/>
      </linearGradient>
      <linearGradient id="sea-${uid}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${pal.sea}"/><stop offset="1" stop-color="${pal.seaDeep}"/>
      </linearGradient>
      <clipPath id="clip-${uid}"><rect width="340" height="200" rx="12"/></clipPath>
    </defs>
    <g clip-path="url(#clip-${uid})">
      <rect width="340" height="200" fill="url(#sky-${uid})"/>
      ${sun}
      ${stars}
      ${clouds(rng, dark ? '#4e4266' : '#fff8ec')}
      ${farIsles(rng, pal.far)}

      <rect y="150" width="340" height="50" fill="url(#sea-${uid})"/>
      <path class="wave wave-back" d="M0 154 Q 22 148 44 154 T 88 154 T 132 154 T 176 154 T 220 154 T 264 154 T 308 154 T 352 154 V 200 H 0 Z" fill="${pal.seaDeep}" opacity="0.55"/>
      <path class="wave" d="M0 160 Q 20 154 40 160 T 80 160 T 120 160 T 160 160 T 200 160 T 240 160 T 280 160 T 320 160 T 360 160 V 200 H 0 Z" fill="${pal.sea}" opacity="0.75"/>
      <path class="wave wave-front" d="M0 174 Q 26 168 52 174 T 104 174 T 156 174 T 208 174 T 260 174 T 312 174 T 364 174 V 200 H 0 Z" fill="${pal.foam}" opacity="0.22"/>

      <g transform="translate(${(cxIsle - 170).toFixed(1)},0)">
        <path d="${blobPath(rng, 170, 152, 108 * wIsle, 27)}" fill="${pal.sand}"/>
        <path d="${blobPath(rng, 170, 149, 104 * wIsle, 24)}" fill="${pal.foam}" opacity="0.35"/>
        <path d="${blobPath(rng, 170, 151, 100 * wIsle, 23)}" fill="${pal.sand}"/>
        <path d="${blobPath(rng, 170, 141, 88 * wIsle, 18)}" fill="${pal.grass}" opacity="0.95"/>
        <path d="${blobPath(rng, 170, 137, 70 * wIsle, 12)}" fill="${pal.grass}"/>
        <path d="${blobPath(rng, 168, 135, 58 * wIsle, 8)}" fill="#fff8ec" opacity="0.12"/>

        ${decorations(type, rng, pal)}
      </g>
      ${pet}
      ${flamingo}
    </g>
  </svg>`;
}

/** the little boat that crosses the panel while you sail */
export function boatSVG(): string {
  return `<svg viewBox="0 0 80 60" class="sail-boat-svg" aria-hidden="true">
    <path d="M8 44 Q 40 58 72 44 L 64 36 L 16 36 Z" fill="#c9564a"/>
    <path d="M16 36 L64 36" stroke="#8a3d35" stroke-width="2"/>
    <rect x="38" y="4" width="3" height="32" fill="#8a6d4b"/>
    <path d="M41 6 L64 32 L41 32 Z" fill="#fff8ec"/>
    <path d="M38 8 L18 32 L38 32 Z" fill="#f2e3c9"/>
    <path d="M0 50 q 10 -5 20 0 t 20 0 t 20 0 t 20 0" stroke="#fff8ec" stroke-width="2" fill="none" opacity="0.7"/>
  </svg>`;
}

// ------------------------------------------------------------ characters

function cosmeticArt(ids: string[]): string {
  const wornIn = (slot: string): string | null => {
    const worn = ids.filter((id) => ITEMS[id]?.kind === 'cosmetic' && ITEMS[id]?.slot === slot);
    return worn.length > 0 ? worn[worn.length - 1] : null;
  };

  const hats: Record<string, string> = {
    tricorn: `<g transform="translate(0,-26)">
        <path d="M-26 2 Q 0 -6 26 2 Q 26 8 0 8 Q -26 8 -26 2 Z" fill="#3a314d"/>
        <path d="M-19 2 Q -14 -16 0 -17 Q 14 -16 19 2 Z" fill="#4a4064"/>
        <circle cx="0" cy="-4" r="3" fill="#f7c873"/>
      </g>`,
    flowerWreath: `<g transform="translate(0,-24)">
        <path d="M-23 2 Q 0 -14 23 2" stroke="#5cb37f" stroke-width="4" fill="none" stroke-linecap="round"/>
        <circle cx="-18" cy="-1" r="3.4" fill="#ff8fb3"/><circle cx="-8" cy="-8" r="3.4" fill="#ffd9a0"/>
        <circle cx="3" cy="-10" r="3.4" fill="#fff8ec"/><circle cx="13" cy="-6" r="3.4" fill="#ff8fb3"/>
        <circle cx="20" cy="0" r="3" fill="#ffd9a0"/>
      </g>`,
    dawnCrown: `<g transform="translate(0,-25)">
        <path d="M-20 4 L-20 -8 L-11 -1 L0 -12 L11 -1 L20 -8 L20 4 Z" fill="#f7c873" stroke="#c99a3d" stroke-width="1.6" stroke-linejoin="round"/>
        <circle cx="0" cy="-1" r="2.4" fill="#ff8fb3"/>
        <circle cx="-13" cy="1" r="1.8" fill="#7fd4ff"/><circle cx="13" cy="1" r="1.8" fill="#7fd4ff"/>
      </g>`,
  };

  const faces: Record<string, string> = {
    seaShades: `<g transform="translate(0,-6)">
        <rect x="-14" y="-4" width="11" height="8" rx="2.5" fill="#2f2840"/>
        <rect x="3" y="-4" width="11" height="8" rx="2.5" fill="#2f2840"/>
        <path d="M-3 -1 L3 -1" stroke="#2f2840" stroke-width="2"/>
        <path d="M-14 -1 L-19 -3 M14 -1 L19 -3" stroke="#2f2840" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M-12 -2 l3 -1 M5 -2 l3 -1" stroke="#fff8ec" stroke-width="1.4" opacity="0.6"/>
      </g>`,
  };

  const hat = wornIn('hat');
  const face = wornIn('face');
  return (hat ? hats[hat] ?? '' : '') + (face ? faces[face] ?? '' : '');
}

/** the four captains, drawn as themselves rather than as recolored circles */
function characterArt(id: string): string {
  switch (id) {
    // ------------------------------------------------------- half-orc
    case 'kaelen':
      return `
        <!-- shoulders + pauldron -->
        <path d="M-30 52 Q -30 22 0 22 Q 30 22 30 52 Z" fill="#5c7a5c"/>
        <path d="M-30 34 Q -34 22 -22 18 Q -12 16 -12 26 Z" fill="#7d9d7d"/>
        <path d="M-30 34 Q -34 22 -22 18" stroke="#48604a" stroke-width="2" fill="none"/>
        <path d="M-8 22 L0 34 L8 22" fill="#48604a"/>
        <!-- head -->
        <path d="M-22 -8 Q -22 -30 0 -30 Q 22 -30 22 -8 Q 22 14 0 18 Q -22 14 -22 -8 Z" fill="#7da075"/>
        <!-- jaw shadow -->
        <path d="M-16 4 Q 0 16 16 4 Q 12 16 0 18 Q -12 16 -16 4 Z" fill="#6d9065" opacity="0.7"/>
        <!-- hair: dark topknot + shaved sides -->
        <path d="M-22 -10 Q -24 -32 0 -32 Q 24 -32 22 -10 Q 14 -24 0 -24 Q -14 -24 -22 -10 Z" fill="#2f2840"/>
        <path d="M-3 -32 Q 0 -46 8 -44 Q 2 -40 3 -32 Z" fill="#2f2840"/>
        <!-- brow, eyes -->
        <path d="M-15 -10 L-5 -8 M15 -10 L5 -8" stroke="#4a5f47" stroke-width="2.6" stroke-linecap="round"/>
        <circle cx="-8" cy="-3" r="2.8" fill="#3a314d"/><circle cx="8" cy="-3" r="2.8" fill="#3a314d"/>
        <circle cx="-7" cy="-4" r="0.9" fill="#fff8ec"/><circle cx="9" cy="-4" r="0.9" fill="#fff8ec"/>
        <!-- scar -->
        <path d="M-14 -14 L-10 2" stroke="#5f8058" stroke-width="1.6" stroke-linecap="round"/>
        <!-- tusks -->
        <path d="M-7 7 L-8 13 L-4.5 8 Z" fill="#f2ead9"/>
        <path d="M7 7 L8 13 L4.5 8 Z" fill="#f2ead9"/>
        <path d="M-5 8 Q 0 11 5 8" stroke="#4a5f47" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <!-- the cursed arm, kept inside the portrait circle -->
        <g class="cursed-arm">
          <path d="M12 22 L23 29 L26 39" stroke="#ff4fa3" stroke-width="14" fill="none"
            stroke-linecap="round" stroke-linejoin="round" opacity="0.22"/>
          <path d="M12 22 L23 29 L26 39" stroke="#7da075" stroke-width="9" fill="none"
            stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="26" cy="39" r="5.5" fill="#7da075"/>
          <g stroke="#ff4fa3" stroke-width="1.9" stroke-linecap="round">
            <path d="M14 23 l5 1"/><path d="M18 25 l3 4"/><path d="M23 30 l-2 4"/>
            <path d="M24 33 l3 2"/><path d="M23 38 l5 1"/>
          </g>
        </g>`;

    // ------------------------------------------------------- elf
    case 'lysandra':
      return `
        <path d="M-30 52 Q -30 22 0 22 Q 30 22 30 52 Z" fill="#4a7d6d"/>
        <path d="M-12 22 Q 0 32 12 22 L 8 52 L -8 52 Z" fill="#5f9d88"/>
        <!-- long hair behind -->
        <path d="M-24 -12 Q -32 20 -24 44 L -12 38 Q -20 14 -18 -10 Z" fill="#e0d8bd"/>
        <path d="M24 -12 Q 32 20 24 44 L 12 38 Q 20 14 18 -10 Z" fill="#e0d8bd"/>
        <!-- ears -->
        <path d="M-19 -4 L-31 -20 Q -27 -2 -18 4 Z" fill="#f0dfc9"/>
        <path d="M19 -4 L31 -20 Q 27 -2 18 4 Z" fill="#f0dfc9"/>
        <!-- head -->
        <path d="M-20 -8 Q -20 -29 0 -29 Q 20 -29 20 -8 Q 20 13 0 18 Q -20 13 -20 -8 Z" fill="#f0dfc9"/>
        <!-- hair front -->
        <path d="M-21 -8 Q -23 -33 0 -33 Q 23 -33 21 -8 Q 16 -22 4 -21 Q -6 -20 -10 -25 Q -16 -20 -21 -8 Z" fill="#ece3c9"/>
        <!-- circlet -->
        <path d="M-16 -17 Q 0 -24 16 -17" stroke="#c9d8a0" stroke-width="2.2" fill="none"/>
        <path d="M0 -21 l3 4 l-3 4 l-3 -4 Z" fill="#a8d8b3"/>
        <!-- face -->
        <path d="M-12 -8 L-5 -7 M12 -8 L5 -7" stroke="#b8a88f" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="-7" cy="-2" r="2.6" fill="#3f6b5c"/><circle cx="7" cy="-2" r="2.6" fill="#3f6b5c"/>
        <circle cx="-6" cy="-3" r="0.9" fill="#fff8ec"/><circle cx="8" cy="-3" r="0.9" fill="#fff8ec"/>
        <path d="M-6 8 Q 0 12 6 8" stroke="#c2907d" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <!-- staff + leaves -->
        <path d="M-26 48 L-34 4" stroke="#a8865c" stroke-width="4" stroke-linecap="round"/>
        <circle cx="-34" cy="0" r="5" fill="#c9d8a0" opacity="0.9"/>
        <circle cx="-34" cy="0" r="9" fill="#c9d8a0" opacity="0.25"/>
        <g fill="#c9d8a0" class="leaf-swirl">
          <ellipse cx="30" cy="6" rx="5" ry="2.6" transform="rotate(40 30 6)"/>
          <ellipse cx="26" cy="24" rx="4" ry="2.2" transform="rotate(10 26 24)"/>
          <ellipse cx="34" cy="-10" rx="4.5" ry="2.4" transform="rotate(-25 34 -10)"/>
        </g>`;

    // ------------------------------------------------------- dragonborn
    case 'dravos':
      return `
        <path d="M-30 52 Q -30 22 0 22 Q 30 22 30 52 Z" fill="#4a4064"/>
        <path d="M-14 22 Q 0 30 14 22 L 10 52 L -10 52 Z" fill="#5f5580"/>
        <!-- head + muzzle -->
        <path d="M-21 -6 Q -21 -28 0 -28 Q 21 -28 21 -6 Q 21 8 12 12 L 12 16 Q 0 22 -12 16 L -12 12 Q -21 8 -21 -6 Z" fill="#c99d5f"/>
        <path d="M-12 4 Q 0 0 12 4 L 13 15 Q 0 21 -13 15 Z" fill="#dbb47a"/>
        <path d="M-4 16 Q 0 18 4 16" stroke="#8a6d3b" stroke-width="1.6" fill="none" stroke-linecap="round"/>
        <circle cx="-4.5" cy="12" r="1.2" fill="#8a6d3b"/><circle cx="4.5" cy="12" r="1.2" fill="#8a6d3b"/>
        <!-- scale texture -->
        <g stroke="#b0854a" stroke-width="1.1" fill="none" opacity="0.8">
          <path d="M-16 -14 q 4 3 8 0 q 4 3 8 0 q 4 3 8 0 q 4 3 8 0"/>
          <path d="M-14 -6 q 4 3 8 0 q 4 3 8 0 q 4 3 8 0"/>
        </g>
        <!-- horns -->
        <path d="M-15 -20 Q -26 -30 -22 -44 Q -14 -34 -10 -24 Z" fill="#c9a86d"/>
        <path d="M15 -20 Q 26 -30 22 -44 Q 14 -34 10 -24 Z" fill="#c9a86d"/>
        <path d="M-22 -44 Q -19 -37 -13 -30" stroke="#a8894f" stroke-width="1.4" fill="none"/>
        <path d="M22 -44 Q 19 -37 13 -30" stroke="#a8894f" stroke-width="1.4" fill="none"/>
        <!-- crest -->
        <path d="M-8 -28 L0 -38 L8 -28 Z" fill="#8a6d3b"/>
        <!-- eyes -->
        <path d="M-15 -10 L-5 -9 M15 -10 L5 -9" stroke="#8a6d3b" stroke-width="2.4" stroke-linecap="round"/>
        <ellipse cx="-8" cy="-4" rx="3" ry="2.6" fill="#7fd4ff"/><ellipse cx="8" cy="-4" rx="3" ry="2.6" fill="#7fd4ff"/>
        <path d="M-8 -6.5 L-8 -1.5 M8 -6.5 L8 -1.5" stroke="#2f2840" stroke-width="1.4"/>
        <!-- lightning between the horns -->
        <g stroke="#7fd4ff" stroke-width="2.2" fill="none" stroke-linecap="round" class="spark">
          <path d="M-20 -42 l5 7 l-6 1 l5 7"/>
          <path d="M20 -42 l-5 7 l6 1 l-5 7"/>
          <path d="M-6 -44 l4 5 l-5 1 l4 5"/>
        </g>`;

    // ------------------------------------------------------- tiefling
    case 'myrrha':
      return `
        <path d="M-30 52 Q -30 22 0 22 Q 30 22 30 52 Z" fill="#6d4a7d"/>
        <path d="M-13 22 Q 0 31 13 22 L 9 52 L -9 52 Z" fill="#8a5ca0"/>
        <!-- hair behind -->
        <path d="M-23 -12 Q -33 14 -25 38 L -13 32 Q -21 12 -18 -10 Z" fill="#3f2b4f"/>
        <path d="M23 -12 Q 33 14 25 38 L 13 32 Q 21 12 18 -10 Z" fill="#3f2b4f"/>
        <!-- head -->
        <path d="M-20 -8 Q -20 -29 0 -29 Q 20 -29 20 -8 Q 20 13 0 18 Q -20 13 -20 -8 Z" fill="#a583b8"/>
        <!-- pointed ears -->
        <path d="M-19 -4 L-28 -16 Q -25 -2 -18 2 Z" fill="#a583b8"/>
        <path d="M19 -4 L28 -16 Q 25 -2 18 2 Z" fill="#a583b8"/>
        <!-- hair front, swept -->
        <path d="M-21 -8 Q -23 -33 0 -33 Q 23 -33 21 -8 Q 18 -20 2 -22 Q -8 -23 -12 -18 Q -18 -18 -21 -8 Z" fill="#3f2b4f"/>
        <!-- horns, curved back -->
        <path d="M-13 -25 Q -22 -38 -13 -46 Q -10 -36 -6 -28 Z" fill="#8a5ca0"/>
        <path d="M13 -25 Q 22 -38 13 -46 Q 10 -36 6 -28 Z" fill="#8a5ca0"/>
        <path d="M-13 -46 Q -16 -40 -12 -32" stroke="#6d4a7d" stroke-width="1.4" fill="none"/>
        <path d="M13 -46 Q 16 -40 12 -32" stroke="#6d4a7d" stroke-width="1.4" fill="none"/>
        <!-- face -->
        <path d="M-12 -9 L-5 -8 M12 -9 L5 -8" stroke="#5c3f6b" stroke-width="1.6" stroke-linecap="round"/>
        <ellipse cx="-7" cy="-2" rx="2.8" ry="2.8" fill="#ffd97a"/><ellipse cx="7" cy="-2" rx="2.8" ry="2.8" fill="#ffd97a"/>
        <circle cx="-6" cy="-3" r="0.9" fill="#fff8ec"/><circle cx="8" cy="-3" r="0.9" fill="#fff8ec"/>
        <path d="M-6 8 Q 0 13 6 8" stroke="#7d4a6b" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <!-- lute neck over the shoulder -->
        <path d="M-24 50 L-36 12" stroke="#a8865c" stroke-width="5" stroke-linecap="round"/>
        <path d="M-36 12 l-4 -4 l4 -3 l3 4 Z" fill="#8a6d4b"/>
        <!-- the coin -->
        <g class="coin-spin">
          <circle cx="31" cy="18" r="9" fill="#ffd97a" stroke="#e8b84a" stroke-width="2"/>
          <text x="31" y="22.5" text-anchor="middle" font-size="11" font-family="Georgia, serif" fill="#8a6d3b">?</text>
        </g>`;

    // ----------------------------------------------------- salamandrin
    case 'caldrin':
      return `
        <!-- shoulders: cooling lava, cracked and lit from inside -->
        <path d="M-30 52 Q -30 22 0 22 Q 30 22 30 52 Z" fill="#3a2f33"/>
        <path d="M-18 52 L-14 30 M4 52 L1 28 M20 50 L15 30" stroke="#ff7a3d" stroke-width="1.6" opacity="0.55" class="pulse"/>
        <!-- crest down the back of the skull -->
        <path d="M0 -34 Q 10 -30 12 -18 Q 6 -26 0 -26 Q -6 -26 -12 -18 Q -10 -30 0 -34 Z" fill="#2a2126"/>
        <!-- head: blunt, wide-jawed, no hair -->
        <path d="M-21 -8 Q -21 -30 0 -30 Q 21 -30 21 -8 Q 21 14 0 19 Q -21 14 -21 -8 Z" fill="#453a3e"/>
        <!-- hide plates, with the glow coming up through the seams -->
        <path d="M-21 -6 Q 0 -12 21 -6 M-19 4 Q 0 -1 19 4" stroke="#ff7a3d" stroke-width="1.1" fill="none" opacity="0.45"/>
        <path d="M-10 -30 L-8 -12 M10 -30 L8 -12" stroke="#2a2126" stroke-width="1.6" opacity="0.8"/>
        <!-- brow ridge -->
        <path d="M-16 -11 Q -9 -15 -4 -10 M16 -11 Q 9 -15 4 -10" stroke="#2a2126" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        <!-- eyes: molten, and the only bright thing in the picture -->
        <ellipse cx="-8" cy="-3" rx="3.2" ry="2.6" fill="#ff9d5c"/>
        <ellipse cx="8" cy="-3" rx="3.2" ry="2.6" fill="#ff9d5c"/>
        <path d="M-10.5 -3 L-5.5 -3 M5.5 -3 L10.5 -3" stroke="#2a1a18" stroke-width="1.5"/>
        <!-- nostril slits and a wide flat mouth -->
        <path d="M-3 4 L-2 6 M3 4 L2 6" stroke="#2a2126" stroke-width="1.4" stroke-linecap="round"/>
        <path d="M-9 11 Q 0 14 9 11" stroke="#2a2126" stroke-width="2" fill="none" stroke-linecap="round"/>
        <!-- he carries no lantern. He has never needed one. -->
        <g class="pulse">
          <circle cx="-33" cy="30" r="3" fill="#ff7a3d" opacity="0.5"/>
          <circle cx="-33" cy="30" r="7" fill="#ff7a3d" opacity="0.18"/>
          <circle cx="33" cy="16" r="2.4" fill="#ff9d5c" opacity="0.45"/>
          <circle cx="33" cy="16" r="6" fill="#ff9d5c" opacity="0.15"/>
        </g>`;

    // ------------------------------------------- human, out of Lisbon
    case 'ines':
      return `
        <!-- salt-stiff coat, collar up -->
        <path d="M-30 52 Q -30 22 0 22 Q 30 22 30 52 Z" fill="#2f4858"/>
        <path d="M-13 22 Q 0 33 13 22 L 9 52 L -9 52 Z" fill="#e8e0cf"/>
        <path d="M-13 22 Q -20 26 -22 38 L -14 36 Z" fill="#24384a"/>
        <path d="M13 22 Q 20 26 22 38 L 14 36 Z" fill="#24384a"/>
        <!-- hair, pinned back out of the wind -->
        <path d="M-21 -10 Q -23 -33 0 -33 Q 23 -33 21 -10 Q 14 -25 0 -24 Q -14 -25 -21 -10 Z" fill="#3a2e28"/>
        <path d="M18 -16 Q 30 -8 27 8 L 20 2 Q 22 -8 18 -14 Z" fill="#3a2e28"/>
        <!-- head -->
        <path d="M-19 -8 Q -19 -28 0 -28 Q 19 -28 19 -8 Q 19 13 0 18 Q -19 13 -19 -8 Z" fill="#e3bd98"/>
        <!-- a weathered squint: she has spent her life looking at horizons -->
        <path d="M-14 -9 L-5 -8 M14 -9 L5 -8" stroke="#a8825f" stroke-width="1.7" stroke-linecap="round"/>
        <circle cx="-7" cy="-2" r="2.6" fill="#3f4a2f"/><circle cx="7" cy="-2" r="2.6" fill="#3f4a2f"/>
        <circle cx="-6" cy="-3" r="0.9" fill="#fff8ec"/><circle cx="8" cy="-3" r="0.9" fill="#fff8ec"/>
        <path d="M-13 -4 q 3 3 1 6 M13 -4 q -3 3 -1 6" stroke="#c79b73" stroke-width="1" fill="none" opacity="0.8"/>
        <path d="M-5 9 Q 0 12 5 9" stroke="#b8806b" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <!-- brass dividers, held the way you hold a tool you trust -->
        <g stroke="#e3b23c" stroke-width="2.4" fill="none" stroke-linecap="round">
          <path d="M-30 46 L-24 20"/>
          <path d="M-30 46 L-36 22"/>
        </g>
        <circle cx="-30" cy="47" r="2.6" fill="#e3b23c"/>
        <!-- a corner of the chart she has corrected herself -->
        <path d="M22 30 L38 26 L40 46 L24 50 Z" fill="#f0e6cf" stroke="#c2b393" stroke-width="1.2"/>
        <path d="M26 36 Q 32 33 37 37 M26 42 Q 31 39 36 43" stroke="#8a7d5c" stroke-width="0.9" fill="none"/>`;

    // ---------------------------------------- human, out of Greenland
    case 'sila':
      return `
        <!-- sealskin parka, hood DOWN: she is reading the water, not hiding from it -->
        <path d="M-30 52 Q -30 22 0 22 Q 30 22 30 52 Z" fill="#5c7d8a"/>
        <path d="M-30 52 Q -32 30 -20 22 Q -26 34 -24 52 Z" fill="#dff1f7" opacity="0.5"/>
        <path d="M30 52 Q 32 30 20 22 Q 26 34 24 52 Z" fill="#dff1f7" opacity="0.5"/>
        <!-- the hood, pushed back behind the shoulders -->
        <path d="M-24 24 Q -30 6 -18 -2 Q -22 12 -16 24 Z" fill="#48646f"/>
        <path d="M24 24 Q 30 6 18 -2 Q 22 12 16 24 Z" fill="#48646f"/>
        <!-- hair, dark and straight, cut at the jaw -->
        <path d="M-21 -10 Q -23 -33 0 -33 Q 23 -33 21 -10 L 21 8 Q 16 -20 0 -23 Q -16 -20 -21 8 Z" fill="#241f28"/>
        <!-- head -->
        <path d="M-19 -8 Q -19 -28 0 -28 Q 19 -28 19 -8 Q 19 13 0 18 Q -19 13 -19 -8 Z" fill="#d9ab86"/>
        <!-- frost in the eyebrows -->
        <path d="M-14 -10 L-5 -9 M14 -10 L5 -9" stroke="#f2f8fb" stroke-width="2.2" stroke-linecap="round"/>
        <circle cx="-7" cy="-2" r="2.6" fill="#2f2820"/><circle cx="7" cy="-2" r="2.6" fill="#2f2820"/>
        <circle cx="-6" cy="-3" r="0.9" fill="#fff8ec"/><circle cx="8" cy="-3" r="0.9" fill="#fff8ec"/>
        <path d="M-5 9 Q 0 12 5 9" stroke="#b07f68" stroke-width="1.8" fill="none" stroke-linecap="round"/>
        <!-- breath, in air that cold -->
        <g class="sway" opacity="0.45">
          <ellipse cx="14" cy="14" rx="5" ry="3" fill="#f2f8fb"/>
          <ellipse cx="22" cy="10" rx="3.4" ry="2.2" fill="#f2f8fb" opacity="0.7"/>
        </g>` +
        // a penguin that has decided she is worth following
        penguinFigure(-31, 50, 0.52, 'waddle waddle-2');

    default:
      return '';
  }
}

export function portraitSVG(c: CharacterDef, size = 96, cosmetics: string[] = []): string {
  const uid = nextUid();
  return `<svg viewBox="-48 -54 96 106" width="${size}" height="${Math.round(size * 1.1)}"
      class="portrait" role="img" aria-label="${c.name}">
    <defs>
      <radialGradient id="halo-${uid}" cx="0.5" cy="0.45" r="0.6">
        <stop offset="0" stop-color="${c.colors.accent}" stop-opacity="0.55"/>
        <stop offset="1" stop-color="${c.colors.main}" stop-opacity="0.15"/>
      </radialGradient>
      <clipPath id="pc-${uid}"><circle cx="0" cy="0" r="46"/></clipPath>
    </defs>
    <circle cx="0" cy="0" r="46" fill="url(#halo-${uid})"/>
    <g clip-path="url(#pc-${uid})">
      ${characterArt(c.id)}
      ${cosmeticArt(cosmetics)}
    </g>
    <circle cx="0" cy="0" r="46" fill="none" stroke="${c.colors.main}" stroke-width="2.5" opacity="0.8"/>
  </svg>`;
}

// ------------------------------------------------------------ compass

const DIR_ANGLE: Record<Dir, number> = {
  N: -90, NE: -45, E: 0, SE: 45, S: 90, SW: 135, W: 180, NW: -135,
};

export interface CompassOptions {
  available: Dir[];
  mystery: boolean;
  /** headings the flamingo's glow is coming from */
  hint?: Dir[];
  /** the carrier is standing on this very island */
  hintHere?: boolean;
}

export function compassHTML(opts: CompassOptions): string {
  const { available, mystery, hint = [], hintHere = false } = opts;
  const buttons = ALL_DIRS.map((dir) => {
    const angle = (DIR_ANGLE[dir] * Math.PI) / 180;
    const x = 50 + Math.cos(angle) * 38;
    const y = 50 + Math.sin(angle) * 38;
    const enabled = available.includes(dir);
    const glows = enabled && hint.includes(dir);
    return `<button class="compass-dir ${enabled ? '' : 'off'} ${glows ? 'hint' : ''}" data-dir="${dir}"
      style="left:${x}%;top:${y}%" ${enabled ? '' : 'disabled'}
      title="${mystery ? 'the whirlpool decides…' : glows ? 'the glow is strongest this way' : dir}">${mystery && enabled ? '?' : dir}</button>`;
  }).join('');

  const center = mystery ? '🌀' : hintHere ? '🦩' : '⛵';
  return `<div class="compass ${hint.length > 0 || hintHere ? 'hunting' : ''}">
    <div class="compass-ring"></div>
    <div class="compass-rose"></div>
    <div class="compass-center">${center}</div>
    ${buttons}
  </div>`;
}

// ------------------------------------------------------------ wheel

export function wheelSVG(wheel: WheelDef, uid: string): string {
  const n = wheel.segments.length;
  const seg = 360 / n;
  const r = 120;
  const cx = 130;
  const cy = 130;

  const slices = wheel.segments
    .map((s, i) => {
      const a0 = ((i * seg - 90) * Math.PI) / 180;
      const a1 = (((i + 1) * seg - 90) * Math.PI) / 180;
      const x0 = cx + Math.cos(a0) * r;
      const y0 = cy + Math.sin(a0) * r;
      const x1 = cx + Math.cos(a1) * r;
      const y1 = cy + Math.sin(a1) * r;
      return `<path class="wheel-slice" data-seg="${s.id}"
          d="M${cx} ${cy} L${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z"
          fill="${s.color}" stroke="#fff8ec" stroke-width="2.5"/>`;
    })
    .join('');

  // Labels sit along their slice's spoke, centred on the middle of the spoke so
  // they can never run off either end and get clipped by the viewBox. They are
  // flipped on the left half so that the segment under the pointer — the one
  // that actually matters when the wheel stops — always reads the right way up.
  const inner = 36;
  const outer = r - 10;
  const midR = (inner + outer) / 2;
  const room = outer - inner;

  const labels = wheel.segments
    .map((s, i) => {
      const mid = (i + 0.5) * seg - 90;
      const flip = mid > 90 || mid < -90;
      const rot = flip ? mid + 180 : mid;
      const rad = (mid * Math.PI) / 180;
      const x = cx + Math.cos(rad) * midR;
      const y = cy + Math.sin(rad) * midR;
      // shrink to fit the spoke rather than spill over the rim
      const size = Math.max(7.5, Math.min(11.5, room / (s.label.length * 0.56)));
      return `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}"
          transform="rotate(${rot.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"
          text-anchor="middle" dominant-baseline="middle" class="wheel-label" data-seg="${s.id}"
          style="font-size:${size.toFixed(1)}px">${s.label}</text>`;
    })
    .join('');

  return `<div class="wheel-holder">
    <div class="wheel-pointer">▼</div>
    <svg viewBox="0 0 260 260" class="wheel-svg" id="${uid}">
      <g class="wheel-rotor" style="transform-origin: ${cx}px ${cy}px">
        <circle cx="${cx}" cy="${cy}" r="${r + 5}" fill="#fff8ec"/>
        <circle cx="${cx}" cy="${cy}" r="${r + 5}" fill="none" stroke="#e8b84a" stroke-width="3"/>
        ${slices}
        ${labels}
        <circle cx="${cx}" cy="${cy}" r="17" fill="#fff8ec" stroke="#e8b84a" stroke-width="3"/>
      </g>
    </svg>
  </div>`;
}

/** rotation (deg) that puts segment index under the top pointer, with drama */
export function wheelTargetRotation(wheel: WheelDef, segmentId: string, extraTurns = 4): number {
  const n = wheel.segments.length;
  const seg = 360 / n;
  const idx = wheel.segments.findIndex((s) => s.id === segmentId);
  // segment i center currently sits at (i+0.5)*seg - 90 degrees; pointer is at -90 (top)
  const center = (idx + 0.5) * seg;
  return extraTurns * 360 + (360 - center);
}
