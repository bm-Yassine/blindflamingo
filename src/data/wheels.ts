import type { WheelDef } from '../engine/types';

// The three wheels, carried over from the original C++ version — including the
// diminishing-repeat trick: every time a segment lands for a player, its weight
// shrinks for them, so nobody gets the same fate five times in a row.
//
// Segment labels are kept short on purpose: they are drawn along the spokes of
// a 260px wheel, so anything past about thirteen characters starts eating into
// the rim. The narration underneath says the rest.
//
// Payouts are deliberately small. A good village pays roughly one cheap potion;
// the interesting gear costs several good villages in a row. Gold you did not
// spend is gold the wastes can still take away from you.

export const REPEAT_PENALTY = 4;

/**
 * How much likelier the Shadow Wheel's escape segment gets with every spin you
 * take in the dark. The dark gets bored of you eventually.
 */
export const SHADOW_ESCAPE_STEP = 12;

export const WHEELS: Record<string, WheelDef> = {
  good: {
    id: 'good',
    name: 'Wheel of Fortune',
    segments: [
      { id: 'gold6', label: '+6 gold', color: '#f7c873', weight: 13 },
      { id: 'gold10', label: '+10 gold', color: '#f2a65a', weight: 12 },
      { id: 'gold18', label: '+18 gold', color: '#e8871e', weight: 9 },
      { id: 'goldHalf', label: '+half gold', color: '#ffdf91', weight: 11 },
      { id: 'gift', label: 'Mystery gift', color: '#a0d8b3', weight: 12 },
      { id: 'shadow', label: 'Shadow Realm…', color: '#6b5b95', weight: 12 },
      { id: 'warp', label: 'War Island!', color: '#d96c6c', weight: 12 },
      { id: 'spinBad', label: 'Other wheel', color: '#9e9e9e', weight: 16 },
    ],
  },
  bad: {
    id: 'bad',
    name: 'Wheel of Misfortune',
    segments: [
      { id: 'pity', label: '+1 (pity)', color: '#f7c873', weight: 4 },
      { id: 'lose6', label: '−6 gold', color: '#c94f4f', weight: 9 },
      { id: 'lose10', label: '−10 gold', color: '#b23a3a', weight: 12 },
      { id: 'lose18', label: '−18 gold', color: '#8f2d2d', weight: 12 },
      { id: 'loseHalf', label: '−half gold', color: '#d96c6c', weight: 12 },
      { id: 'dropItem', label: 'Drop an item', color: '#a67c52', weight: 12 },
      { id: 'shadow', label: 'Shadow Realm…', color: '#6b5b95', weight: 16 },
      { id: 'warp', label: 'War Island!', color: '#e09b9b', weight: 8 },
      { id: 'home', label: 'Back home', color: '#7fb3d5', weight: 12 },
      { id: 'spinGood', label: 'Good wheel', color: '#a0d8b3', weight: 3 },
    ],
  },
  // The Shadow Wheel is the way out of a pocket of the map you cannot sail out
  // of, so it carries two segments the others don't: `escape`, whose weight
  // climbs every time you spin here (see SHADOW_ESCAPE_STEP), and a rare payout
  // so a stranded captain can eventually afford passage from the shadow
  // fishermen. It stays firmly a losing wheel either way.
  shadow: {
    id: 'shadow',
    name: 'Shadow Wheel',
    segments: [
      { id: 'escape', label: 'A door opens', color: '#9d8fd4', weight: 5 },
      { id: 'shadowCoin', label: '+6 gold', color: '#8a7db8', weight: 8 },
      { id: 'lose4', label: '−4 gold', color: '#605380', weight: 9 },
      { id: 'lose8', label: '−8 gold', color: '#4e4266', weight: 13 },
      { id: 'lose12', label: '−12 gold', color: '#443a59', weight: 13 },
      { id: 'lose18', label: '−18 gold', color: '#3a314d', weight: 13 },
      { id: 'loseHalf', label: '−half gold', color: '#574a73', weight: 13 },
      { id: 'nothing', label: 'Shadows stare', color: '#2f2840', weight: 13 },
      { id: 'spinBad', label: 'Misfortune', color: '#6b5b95', weight: 18 },
      { id: 'spinGood', label: 'A ray of dawn', color: '#f7c873', weight: 8 },
    ],
  },
};
