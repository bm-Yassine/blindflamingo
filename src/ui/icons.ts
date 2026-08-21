import { ICON_VIEWBOX, KENNEY_ICONS } from '../data/kenneyIcons';

// Item and interface icons.
//
// Two sources, one rule: Kenney's CC0 "Board Game Icons" supply the *objects*
// (flasks, shield, crown, compass, coin pouch), and everything alive or worn is
// drawn here in the same hand-drawn style as the islands and the captains —
// because the pack has no penguins, and this game very much needs penguins.
//
// Both kinds share a 64x64 canvas centred on the origin, so they line up
// wherever they are used.

interface KenneyIcon {
  kind: 'kenney';
  glyph: string;
  color: string;
}

interface DrawnIcon {
  kind: 'drawn';
  body: string;
}

type IconDef = KenneyIcon | DrawnIcon;

const k = (glyph: string, color: string): KenneyIcon => ({ kind: 'kenney', glyph, color });
const drawn = (body: string): DrawnIcon => ({ kind: 'drawn', body });

// ------------------------------------------------------------ drawn creatures

const PENGUIN = `
  <ellipse cx="0" cy="26" rx="15" ry="4" fill="rgba(58,49,77,0.18)"/>
  <ellipse cx="0" cy="4" rx="15" ry="20" fill="#3a314d"/>
  <ellipse cx="0" cy="7" rx="9.5" ry="15" fill="#fff8ec"/>
  <ellipse cx="-13" cy="4" rx="4.5" ry="11" fill="#2f2840"/>
  <ellipse cx="13" cy="4" rx="4.5" ry="11" fill="#2f2840"/>
  <circle cx="0" cy="-13" r="10.5" fill="#3a314d"/>
  <circle cx="-3.6" cy="-15" r="2.6" fill="#fff8ec"/><circle cx="3.6" cy="-15" r="2.6" fill="#fff8ec"/>
  <circle cx="-3.2" cy="-15" r="1.2" fill="#2f2840"/><circle cx="4" cy="-15" r="1.2" fill="#2f2840"/>
  <path d="M-3.4 -9.5 L3.4 -9.5 L0 -4.5 Z" fill="#f2a65a"/>
  <path d="M-7 23 L-12 27 M7 23 L12 27" stroke="#f2a65a" stroke-width="4" stroke-linecap="round"/>`;

const PARROT = `
  <path d="M4 20 Q -14 14 -14 -2 Q -14 -20 2 -22 Q 18 -22 18 -4 Q 18 12 4 20 Z" fill="#4a9d6d"/>
  <path d="M6 -14 Q 20 -10 20 4 Q 20 16 6 20 Q 14 4 6 -14 Z" fill="#3f8560"/>
  <path d="M2 14 Q -6 26 -16 28 Q -8 18 -4 8 Z" fill="#f7c873"/>
  <path d="M0 12 Q -10 24 -20 27 Q -12 16 -6 6 Z" fill="#c94f4f"/>
  <circle cx="6" cy="-14" r="9.5" fill="#c94f4f"/>
  <path d="M13 -17 Q 25 -16 22 -7 Q 15 -9 12 -12 Z" fill="#f2a65a"/>
  <path d="M19 -13 Q 23 -12 22 -8 Q 18 -9 17 -11 Z" fill="#8a6d3b"/>
  <circle cx="4.5" cy="-17" r="2.6" fill="#fff8ec"/>
  <circle cx="5" cy="-17" r="1.3" fill="#2f2840"/>
  <path d="M-8 22 L-8 27 M2 22 L2 27" stroke="#8a6d4b" stroke-width="3" stroke-linecap="round"/>`;

const CRAB = `
  <path d="M-22 8 L-30 0 M-22 14 L-30 12 M22 8 L30 0 M22 14 L30 12"
    stroke="#c94f4f" stroke-width="3.5" stroke-linecap="round"/>
  <ellipse cx="0" cy="6" rx="21" ry="14" fill="#d95f4f"/>
  <path d="M-21 4 Q 0 -6 21 4" stroke="#f2836f" stroke-width="3" fill="none"/>
  <path d="M-26 -10 Q -34 -16 -28 -22 Q -22 -26 -19 -19 Q -22 -16 -20 -12 Z" fill="#c94f4f"/>
  <path d="M26 -10 Q 34 -16 28 -22 Q 22 -26 19 -19 Q 22 -16 20 -12 Z" fill="#c94f4f"/>
  <path d="M-26 -10 Q -20 -8 -16 -3" stroke="#c94f4f" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M26 -10 Q 20 -8 16 -3" stroke="#c94f4f" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M-8 -8 L-8 -16 M8 -8 L8 -16" stroke="#c94f4f" stroke-width="3" stroke-linecap="round"/>
  <circle cx="-8" cy="-18" r="4" fill="#fff8ec"/><circle cx="8" cy="-18" r="4" fill="#fff8ec"/>
  <circle cx="-8" cy="-18" r="2" fill="#2f2840"/><circle cx="8" cy="-18" r="2" fill="#2f2840"/>`;

const CAT = `
  <path d="M14 22 Q 30 20 26 6 Q 24 0 28 -4" stroke="#8a6d4b" stroke-width="5"
    fill="none" stroke-linecap="round"/>
  <path d="M-16 24 Q -18 2 -8 -6 L 10 -6 Q 20 2 18 24 Z" fill="#a8865c"/>
  <path d="M-2 -6 Q 8 2 6 24 L 18 24 Q 20 2 10 -6 Z" fill="#8a6d4b"/>
  <circle cx="0" cy="-14" r="14" fill="#a8865c"/>
  <path d="M-13 -22 L-15 -32 L-5 -25 Z" fill="#a8865c"/>
  <path d="M13 -22 L15 -32 L5 -25 Z" fill="#a8865c"/>
  <path d="M-12 -23 L-13 -29 L-7 -25 Z" fill="#e8a89d"/>
  <path d="M12 -23 L13 -29 L7 -25 Z" fill="#e8a89d"/>
  <ellipse cx="-5.5" cy="-15" rx="2.6" ry="3.4" fill="#3f7d5c"/>
  <ellipse cx="5.5" cy="-15" rx="2.6" ry="3.4" fill="#3f7d5c"/>
  <ellipse cx="-5.5" cy="-15" rx="1" ry="3" fill="#2f2840"/>
  <ellipse cx="5.5" cy="-15" rx="1" ry="3" fill="#2f2840"/>
  <path d="M-2.5 -8 L2.5 -8 L0 -5.5 Z" fill="#e8a89d"/>
  <path d="M0 -5.5 L0 -3 M0 -3 Q -4 -1 -6 -3 M0 -3 Q 4 -1 6 -3" stroke="#6d543a"
    stroke-width="1.4" fill="none" stroke-linecap="round"/>
  <path d="M-9 -9 L-20 -11 M-9 -6 L-20 -5 M9 -9 L20 -11 M9 -6 L20 -5"
    stroke="#fff8ec" stroke-width="1.4" stroke-linecap="round"/>`;

const WHISTLE = `
  <path d="M-26 -2 Q -26 -12 -14 -12 L 14 -12 Q 26 -12 26 -2 Q 26 8 14 8 L -6 8 Q -26 8 -26 -2 Z"
    fill="#c9a86d"/>
  <path d="M-26 -2 Q -26 -8 -18 -9 L 16 -9 Q 24 -8 24 -3" stroke="#e8cf9d" stroke-width="3"
    fill="none" stroke-linecap="round"/>
  <circle cx="10" cy="-2" r="5" fill="#8a6d4b"/>
  <path d="M-24 -6 L-32 -10" stroke="#8a6d4b" stroke-width="4" stroke-linecap="round"/>
  <g stroke="#7fb3d5" stroke-width="2.6" fill="none" stroke-linecap="round">
    <path d="M-4 14 Q 2 20 -2 26"/><path d="M6 14 Q 13 21 8 28"/>
  </g>`;

const COMPASS = `
  <circle cx="0" cy="0" r="26" fill="#c9a86d" stroke="#8a6d3b" stroke-width="3"/>
  <circle cx="0" cy="0" r="20" fill="#f7ecd9"/>
  <g stroke="#8a6d3b" stroke-width="1.6" stroke-linecap="round">
    <path d="M0 -20 L0 -16 M0 20 L0 16 M-20 0 L-16 0 M20 0 L16 0"/>
  </g>
  <path d="M0 -15 L5 3 L0 0 L-5 3 Z" fill="#e8638f"/>
  <path d="M0 15 L5 -3 L0 0 L-5 -3 Z" fill="#fff8ec" stroke="#8a6d3b" stroke-width="0.8"/>
  <circle cx="0" cy="0" r="2.6" fill="#8a6d3b"/>
  <path d="M-8 -30 Q 0 -34 8 -30" stroke="#8a6d3b" stroke-width="3" fill="none" stroke-linecap="round"/>`;

const TRICORN = `
  <path d="M-30 6 Q 0 -6 30 6 Q 30 16 0 16 Q -30 16 -30 6 Z" fill="#3a314d"/>
  <path d="M-22 6 Q -16 -18 0 -20 Q 16 -18 22 6 Z" fill="#4a4064"/>
  <path d="M-22 4 Q 0 -4 22 4" stroke="#2f2840" stroke-width="3" fill="none"/>
  <circle cx="0" cy="-4" r="4.5" fill="#f7c873"/>`;

const WREATH = `
  <circle cx="0" cy="2" r="20" fill="none" stroke="#5cb37f" stroke-width="7"/>
  <circle cx="0" cy="-18" r="6" fill="#ff8fb3"/><circle cx="18" cy="-6" r="5.5" fill="#ffd9a0"/>
  <circle cx="14" cy="16" r="5.5" fill="#fff8ec"/><circle cx="-14" cy="16" r="5.5" fill="#ff8fb3"/>
  <circle cx="-18" cy="-6" r="5.5" fill="#ffd9a0"/>
  <circle cx="0" cy="-18" r="2" fill="#f7c873"/><circle cx="18" cy="-6" r="1.8" fill="#e8871e"/>`;

const SHADES = `
  <path d="M-28 -8 L28 -8 L28 -2 Q 28 4 22 4 L 6 4 Q 2 4 1 -1 L -1 -1 Q -2 4 -6 4 L -22 4 Q -28 4 -28 -2 Z"
    fill="#2f2840"/>
  <rect x="-26" y="-6" width="18" height="8" rx="2.5" fill="#4a4064"/>
  <rect x="8" y="-6" width="18" height="8" rx="2.5" fill="#4a4064"/>
  <path d="M-28 -8 L-32 -14 M28 -8 L32 -14" stroke="#2f2840" stroke-width="4" stroke-linecap="round"/>
  <path d="M-23 -4 l6 -2 M11 -4 l6 -2" stroke="#fff8ec" stroke-width="2" opacity="0.65" stroke-linecap="round"/>`;

// ------------------------------------------------------------ the mapping

const ITEM_ICONS: Record<string, IconDef> = {
  // objects — Kenney, tinted into the palette
  redPotion: k('flask_full', '#c94f4f'),
  bluePotion: k('flask_half', '#5f9bc7'),
  greenPotion: k('flask_empty', '#4a9d6d'),
  compassFeather: k('direction_n', '#e8638f'),
  spyglass: k('cards_seek', '#6d543a'),
  trap: k('skull', '#8f2d2d'),
  decoy: k('flag_triangle', '#e8638f'),
  barnacleShield: k('shield', '#5c7a9d'),
  letter: k('notepad', '#a8865c'),
  dawnCrown: k('crown_a', '#e8b84a'),

  // alive, or worn — drawn here
  penguinWhistle: drawn(WHISTLE),
  compass: drawn(COMPASS),
  ferryToken: k('pouch', '#6b5b95'),
  penguin: drawn(PENGUIN),
  chartParrot: drawn(PARROT),
  luckyCrab: drawn(CRAB),
  shipCat: drawn(CAT),
  tricorn: drawn(TRICORN),
  flowerWreath: drawn(WREATH),
  seaShades: drawn(SHADES),
};

/** interface glyphs that aren't items */
const UI_ICONS: Record<string, KenneyIcon> = {
  gold: k('pouch', '#b8863d'),
  duel: k('sword', '#8f2d2d'),
  award: k('award', '#e8b84a'),
  hand: k('hand', '#3a314d'),
};

function render(def: IconDef, size: number, extraClass: string): string {
  const inner =
    def.kind === 'kenney'
      ? `<path d="${KENNEY_ICONS[def.glyph] ?? ''}" fill="currentColor"/>`
      : def.body;
  const color = def.kind === 'kenney' ? ` style="color:${def.color}"` : '';
  return `<svg viewBox="${ICON_VIEWBOX}" width="${size}" height="${size}" class="icon ${extraClass}"
    role="img" aria-hidden="true" focusable="false"${color}>${inner}</svg>`;
}

export function itemIcon(itemId: string, size = 22): string {
  const def = ITEM_ICONS[itemId];
  if (!def) return '';
  return render(def, size, `icon-${itemId}`);
}

export function uiIcon(name: keyof typeof UI_ICONS, size = 18): string {
  const def = UI_ICONS[name];
  if (!def) return '';
  return render(def, size, `icon-${String(name)}`);
}

export function hasItemIcon(itemId: string): boolean {
  return ITEM_ICONS[itemId] !== undefined;
}

/**
 * The raw drawing for a living thing, so island scenery can hide one in the
 * bushes. Returns null for anything that isn't an animal.
 */
export function creatureArt(id: string): string | null {
  const def = ITEM_ICONS[id];
  return def && def.kind === 'drawn' ? def.body : null;
}
