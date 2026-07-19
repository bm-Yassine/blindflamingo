import type { CharacterDef, IslandDef, WheelDef } from '../engine/types';
import { Rng } from '../engine/rng';

// All art is generated SVG — wobbly, pastel, hand-drawn-ish on purpose.

// ------------------------------------------------------------ islands

const SKY: Record<string, [string, string]> = {
  default: ['#ffd9a0', '#ffb0c8'], // dawn
  shadow: ['#3a314d', '#6b5b95'],
  desert: ['#ffe3b3', '#ffc98a'],
  home: ['#ffe9c9', '#ffc9de'],
  penguin: ['#d8ecff', '#b0d0e8'],
};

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

function palm(x: number, y: number, s = 1): string {
  return `<g transform="translate(${x},${y}) scale(${s})">
    <path d="M0 0 Q 3 -18 1 -30" stroke="#8a6d4b" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M1 -30 Q -14 -36 -22 -30 Q -12 -28 1 -30" fill="#4a9d6d"/>
    <path d="M1 -30 Q 16 -36 24 -30 Q 14 -28 1 -30" fill="#4a9d6d"/>
    <path d="M1 -30 Q -6 -44 -14 -44 Q -4 -36 1 -30" fill="#5cb37f"/>
    <path d="M1 -30 Q 8 -44 16 -44 Q 6 -36 1 -30" fill="#5cb37f"/>
  </g>`;
}

function house(x: number, y: number, color: string): string {
  return `<g transform="translate(${x},${y})">
    <rect x="-10" y="-12" width="20" height="12" rx="1.5" fill="${color}"/>
    <path d="M-13 -12 L0 -24 L13 -12 Z" fill="#c9564a"/>
    <rect x="-3" y="-8" width="6" height="8" rx="1" fill="#6d4a3a"/>
  </g>`;
}

function penguinFigure(x: number, y: number, s = 1, waddleClass = 'waddle'): string {
  return `<g transform="translate(${x},${y}) scale(${s})" class="${waddleClass}">
    <ellipse cx="0" cy="-10" rx="8" ry="11" fill="#3a314d"/>
    <ellipse cx="0" cy="-8" rx="5" ry="8" fill="#fff8ec"/>
    <circle cx="0" cy="-19" r="5.5" fill="#3a314d"/>
    <circle cx="-1.8" cy="-20" r="1" fill="#fff8ec"/><circle cx="1.8" cy="-20" r="1" fill="#fff8ec"/>
    <path d="M-1.5 -17.5 L1.5 -17.5 L0 -15 Z" fill="#f2a65a"/>
    <path d="M-4 0 L-6 2 M4 0 L6 2" stroke="#f2a65a" stroke-width="2" stroke-linecap="round"/>
  </g>`;
}

function decorations(type: IslandDef['type'], rng: Rng): string {
  switch (type) {
    case 'village':
      return house(120, 132, '#f2e3c9') + house(155, 140, '#e3d3f2') + house(190, 130, '#f2d3c9') +
        `<circle cx="230" cy="112" r="10" fill="#f7c873" stroke="#e8871e" stroke-width="3"/>` + // the wheel
        palm(85, 140, 0.9);
    case 'desert':
      return `<g transform="translate(140,135)">
          <path d="M0 0 L0 -22" stroke="#4a9d6d" stroke-width="6" stroke-linecap="round"/>
          <path d="M-8 -12 L-8 -20 L0 -14" stroke="#4a9d6d" stroke-width="5" fill="none" stroke-linecap="round"/>
          <path d="M8 -8 L8 -18 L0 -10" stroke="#4a9d6d" stroke-width="5" fill="none" stroke-linecap="round"/>
        </g>
        <ellipse cx="200" cy="138" rx="14" ry="4" fill="#e8d9b0"/>
        <circle cx="228" cy="128" r="5" fill="#fff8e8"/><circle cx="236" cy="128" r="4" fill="#fff8e8"/>`;
    case 'harbour':
      return `<g transform="translate(150,138)">
          <rect x="0" y="-4" width="70" height="6" rx="2" fill="#8a6d4b"/>
          <rect x="8" y="-4" width="4" height="14" fill="#6d543a"/><rect x="34" y="-4" width="4" height="14" fill="#6d543a"/><rect x="60" y="-4" width="4" height="14" fill="#6d543a"/>
        </g>
        <g transform="translate(238,146)">
          <path d="M-16 0 Q 0 10 16 0 L 12 -4 L -12 -4 Z" fill="#c9564a"/>
          <path d="M0 -4 L0 -24 L12 -8 Z" fill="#f2e3c9"/>
        </g>` + palm(100, 140, 0.8);
    case 'war':
      return `<g transform="translate(150,120)">
          <path d="M-20 20 L-20 -14" stroke="#6d543a" stroke-width="3"/>
          <path d="M-20 -14 L-2 -8 L-20 -2 Z" fill="#c9564a"/>
          <path d="M20 20 L20 -14" stroke="#6d543a" stroke-width="3"/>
          <path d="M20 -14 L38 -8 L20 -2 Z" fill="#5c7a9d"/>
        </g>
        <circle cx="210" cy="132" r="9" fill="#b0885c" stroke="#8a6d4b" stroke-width="3"/>`;
    case 'teleport':
      return `<g transform="translate(160,120)" opacity="0.9">
          <path d="M0 0 m-26 0 a26 26 0 1 1 52 0 a26 26 0 1 1 -52 0" fill="none" stroke="#7fb3d5" stroke-width="5" stroke-dasharray="10 7"/>
          <path d="M0 0 m-14 0 a14 14 0 1 1 28 0 a14 14 0 1 1 -28 0" fill="none" stroke="#a0c8e8" stroke-width="4" stroke-dasharray="6 5"/>
        </g>`;
    case 'shadow':
      return `<g fill="#f7c873">
          <circle cx="130" cy="118" r="3.5"/><circle cx="144" cy="118" r="3.5"/>
          <circle cx="205" cy="128" r="3"/><circle cx="216" cy="128" r="3"/>
        </g>
        <path d="M100 100 Q 170 70 250 100" stroke="#2f2840" stroke-width="10" fill="none" opacity="0.5" stroke-linecap="round"/>`;
    case 'home':
      return `<g transform="translate(150,132)">
          <path d="M-24 0 Q 0 14 24 0" stroke="#8a6d4b" stroke-width="3" fill="none"/>
          <path d="M-24 0 L-28 -18 M24 0 L28 -18" stroke="#8a6d4b" stroke-width="4" stroke-linecap="round"/>
        </g>
        <g transform="translate(215,138)">
          <path d="M-16 0 Q 0 -12 16 0 Q 0 8 -16 0" fill="#c9a86d"/>
          <path d="M-10 -2 Q 0 -8 10 -2" stroke="#8a6d4b" stroke-width="2" fill="none"/>
        </g>` + palm(105, 142, 1);
    case 'penguin':
      return penguinFigure(130, 140, 1) +
        penguinFigure(165, 144, 0.8, 'waddle waddle-2') +
        penguinFigure(195, 138, 0.65, 'waddle waddle-3') +
        `<circle cx="235" cy="132" r="6" fill="#d8ecff" stroke="#b0d0e8" stroke-width="2"/>
         <circle cx="248" cy="136" r="4" fill="#d8ecff" stroke="#b0d0e8" stroke-width="2"/>`;
    case 'flamingo':
      return flamingoFigure(170, 140, 1);
    default: {
      const extra = rng.next() > 0.5 ? palm(200, 138, 0.85) : `<circle cx="205" cy="130" r="8" fill="#a8b8a0"/>`;
      return palm(140, 142, 1) + extra;
    }
  }
}

export function flamingoFigure(x: number, y: number, s = 1): string {
  return `<g transform="translate(${x},${y}) scale(${s})" class="flamingo-fig">
    <path d="M0 0 L0 -26 M8 0 L8 -26" stroke="#e88aa0" stroke-width="2.5"/>
    <ellipse cx="4" cy="-38" rx="16" ry="12" fill="#ff8fb3"/>
    <path d="M16 -44 Q 30 -58 24 -70" stroke="#ff8fb3" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="24" cy="-72" r="7" fill="#ff8fb3"/>
    <path d="M29 -71 Q 38 -70 36 -64 L 28 -67 Z" fill="#3a314d"/>
    <circle cx="24" cy="-74" r="1.6" fill="#3a314d"/>
    <path d="M-6 -40 Q -14 -34 -8 -30" stroke="#f2a0bc" stroke-width="4" fill="none"/>
  </g>`;
}

export function islandSVG(island: IslandDef, revealed: boolean): string {
  const rng = new Rng(island.seed * 7919 + 13);
  const type = revealed && island.type === 'flamingo' ? 'flamingo' : island.type;
  const [skyTop, skyBottom] = SKY[type] ?? SKY.default;
  const sandColor = type === 'shadow' ? '#4e4266' : type === 'desert' ? '#f2d9a0' : type === 'penguin' ? '#e8f0f8' : '#e8cf9d';
  const grassColor = type === 'shadow' ? '#3a314d' : type === 'desert' ? '#e8c98a' : type === 'penguin' ? '#d0e4f2' : '#8fbf8f';
  const seaColor = type === 'shadow' ? '#2f2840' : '#7fb3d5';
  const sun = type === 'shadow'
    ? `<circle cx="290" cy="46" r="16" fill="#e8e3f2" opacity="0.9"/>`
    : `<circle cx="290" cy="50" r="22" fill="#ffedb8" opacity="0.95"/>`;

  return `<svg viewBox="0 0 340 200" class="island-art" role="img" aria-label="island">
    <defs>
      <linearGradient id="sky-${island.id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${skyTop}"/><stop offset="1" stop-color="${skyBottom}"/>
      </linearGradient>
    </defs>
    <rect width="340" height="200" fill="url(#sky-${island.id})"/>
    ${sun}
    <rect y="150" width="340" height="50" fill="${seaColor}"/>
    <path class="wave" d="M0 152 Q 20 148 40 152 T 80 152 T 120 152 T 160 152 T 200 152 T 240 152 T 280 152 T 320 152 T 360 152 V 200 H 0 Z" fill="${seaColor}" opacity="0.7"/>
    <path d="${blobPath(rng, 170, 150, 105, 26)}" fill="${sandColor}"/>
    <path d="${blobPath(rng, 170, 140, 88, 18)}" fill="${grassColor}" opacity="0.9"/>
    ${decorations(type, rng)}
  </svg>`;
}

// ------------------------------------------------------------ characters

export function portraitSVG(c: CharacterDef, size = 96): string {
  // drawn behind the face
  const hair: Record<string, string> = {
    lysandra: `
      <path d="M-24 -14 Q -30 20 -22 34 L -14 30 Q -22 8 -18 -12 Z" fill="#dcd3b8"/>
      <path d="M24 -14 Q 30 20 22 34 L 14 30 Q 22 8 18 -12 Z" fill="#dcd3b8"/>
      <path d="M0 -30 Q -26 -28 -26 -6 Q -12 -20 0 -20 Q 12 -20 26 -6 Q 26 -28 0 -30 Z" fill="#dcd3b8"/>`,
    myrrha: `
      <path d="M-22 -16 Q -32 6 -24 26 Q -16 18 -18 0 Z" fill="#3f2b4f"/>
      <path d="M22 -16 Q 32 6 24 26 Q 16 18 18 0 Z" fill="#3f2b4f"/>
      <path d="M0 -30 Q -24 -30 -24 -8 Q -10 -22 0 -22 Q 10 -22 24 -8 Q 24 -30 0 -30 Z" fill="#3f2b4f"/>`,
  };

  const props: Record<string, string> = {
    kaelen: `
      <path d="M-14 10 L-14 2 M-9 12 L-9 4" stroke="#f2ead9" stroke-width="4" stroke-linecap="round"/>
      <g stroke="${'#ff4fa3'}" stroke-width="2.5" stroke-linecap="round">
        <path d="M18 6 L30 14"/><path d="M22 2 L32 4"/><path d="M20 12 L28 24"/>
      </g>`,
    lysandra: `
      <path d="M-24 -6 L-34 -14" stroke="#e8d9c9" stroke-width="7" stroke-linecap="round"/>
      <path d="M24 -6 L34 -14" stroke="#e8d9c9" stroke-width="7" stroke-linecap="round"/>
      <g fill="#c9d8a0">
        <ellipse cx="-30" cy="16" rx="5" ry="3" transform="rotate(-30 -30 16)"/>
        <ellipse cx="32" cy="8" rx="5" ry="3" transform="rotate(40 32 8)"/>
        <ellipse cx="26" cy="24" rx="4" ry="2.5" transform="rotate(10 26 24)"/>
      </g>`,
    dravos: `
      <path d="M-16 -22 L-24 -38 M16 -22 L24 -38" stroke="#c9a86d" stroke-width="7" stroke-linecap="round"/>
      <g stroke="#7fd4ff" stroke-width="2.5" fill="none" stroke-linecap="round">
        <path d="M-24 -36 l-4 6 l6 0 l-4 6"/><path d="M24 -36 l4 6 l-6 0 l4 6"/>
      </g>
      <path d="M-12 8 Q 0 16 12 8" stroke="#c9a86d" stroke-width="3" fill="none"/>`,
    myrrha: `
      <path d="M-14 -24 Q -22 -34 -14 -42 M14 -24 Q 22 -34 14 -42" stroke="#8a5ca0" stroke-width="6" fill="none" stroke-linecap="round"/>
      <circle cx="30" cy="18" r="9" fill="#ffd97a" stroke="#e8b84a" stroke-width="2"/>
      <text x="30" y="22" text-anchor="middle" font-size="11" fill="#8a6d3b">?</text>`,
  };

  const skins: Record<string, string> = {
    kaelen: '#7da075',
    lysandra: '#f0dfc9',
    dravos: '#c99d5f',
    myrrha: '#a583b8',
  };

  const lashes = c.id === 'lysandra' || c.id === 'myrrha'
    ? `<path d="M-11 -9 L-6 -9 M6 -9 L11 -9" stroke="#3a314d" stroke-width="1.6" stroke-linecap="round"/>`
    : '';

  return `<svg viewBox="-48 -52 96 104" width="${size}" height="${Math.round(size * 1.08)}" class="portrait" role="img" aria-label="${c.name}">
    <circle cx="0" cy="0" r="46" fill="${c.colors.main}" opacity="0.35"/>
    ${hair[c.id] ?? ''}
    <circle cx="0" cy="34" r="26" fill="${c.colors.main}"/>
    <circle cx="0" cy="-4" r="24" fill="${skins[c.id] ?? '#e8c9a0'}"/>
    <circle cx="-8" cy="-6" r="2.6" fill="#3a314d"/><circle cx="8" cy="-6" r="2.6" fill="#3a314d"/>
    ${lashes}
    <path d="M-6 4 Q 0 8 6 4" stroke="#3a314d" stroke-width="2" fill="none" stroke-linecap="round"/>
    ${props[c.id] ?? ''}
  </svg>`;
}

// ------------------------------------------------------------ compass

import { ALL_DIRS } from '../engine/types';
import type { Dir } from '../engine/types';

const DIR_ANGLE: Record<Dir, number> = {
  N: -90, NE: -45, E: 0, SE: 45, S: 90, SW: 135, W: 180, NW: -135,
};

export function compassHTML(available: Dir[], mystery: boolean): string {
  const buttons = ALL_DIRS.map((dir) => {
    const angle = (DIR_ANGLE[dir] * Math.PI) / 180;
    const x = 50 + Math.cos(angle) * 38;
    const y = 50 + Math.sin(angle) * 38;
    const enabled = available.includes(dir);
    return `<button class="compass-dir ${enabled ? '' : 'off'}" data-dir="${dir}"
      style="left:${x}%;top:${y}%" ${enabled ? '' : 'disabled'}
      title="${mystery ? 'the whirlpool decides…' : dir}">${mystery && enabled ? '?' : dir}</button>`;
  }).join('');
  return `<div class="compass">
    <div class="compass-ring"></div>
    <div class="compass-center">${mystery ? '🌀' : '⛵'}</div>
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
      const mid = ((i + 0.5) * seg - 90) * (Math.PI / 180);
      const tx = cx + Math.cos(mid) * r * 0.62;
      const ty = cy + Math.sin(mid) * r * 0.62;
      const rot = (i + 0.5) * seg;
      return `
        <path d="M${cx} ${cy} L${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z"
          fill="${s.color}" stroke="#fff8ec" stroke-width="2"/>
        <text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" transform="rotate(${rot + (rot > 90 && rot < 270 ? 180 : 0)} ${tx.toFixed(1)} ${ty.toFixed(1)})"
          text-anchor="middle" dominant-baseline="middle" class="wheel-label">${s.label}</text>`;
    })
    .join('');

  return `<div class="wheel-holder">
    <div class="wheel-pointer">▼</div>
    <svg viewBox="0 0 260 260" class="wheel-svg" id="${uid}">
      <g class="wheel-rotor" style="transform-origin: ${cx}px ${cy}px">
        <circle cx="${cx}" cy="${cy}" r="${r + 4}" fill="#fff8ec"/>
        ${slices}
        <circle cx="${cx}" cy="${cy}" r="16" fill="#fff8ec" stroke="#e8b84a" stroke-width="3"/>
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
