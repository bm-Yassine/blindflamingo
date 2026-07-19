import type { WheelDef } from '../engine/types';

// The three wheels, carried over from the original C++ version — including the
// diminishing-repeat trick: every time a segment lands for a player, its weight
// shrinks for them, so nobody gets the same fate five times in a row.

export const REPEAT_PENALTY = 4;

export const WHEELS: Record<string, WheelDef> = {
  good: {
    id: 'good',
    name: 'Wheel of Fortune',
    segments: [
      { id: 'gold20', label: '+20 gold', color: '#f7c873', weight: 13 },
      { id: 'gold30', label: '+30 gold', color: '#f2a65a', weight: 11 },
      { id: 'gold50', label: '+50 gold', color: '#e8871e', weight: 12 },
      { id: 'goldHalf', label: '+half your gold', color: '#ffdf91', weight: 12 },
      { id: 'gift', label: 'Mystery gift', color: '#a0d8b3', weight: 12 },
      { id: 'shadow', label: 'Shadow Realm…', color: '#6b5b95', weight: 12 },
      { id: 'warp', label: 'War Island!', color: '#d96c6c', weight: 12 },
      { id: 'spinBad', label: 'Spin the other wheel', color: '#9e9e9e', weight: 16 },
    ],
  },
  bad: {
    id: 'bad',
    name: 'Wheel of Misfortune',
    segments: [
      { id: 'pity', label: '+1 gold (pity)', color: '#f7c873', weight: 4 },
      { id: 'lose20', label: '−20 gold', color: '#c94f4f', weight: 9 },
      { id: 'lose30', label: '−30 gold', color: '#b23a3a', weight: 12 },
      { id: 'lose50', label: '−50 gold', color: '#8f2d2d', weight: 12 },
      { id: 'loseHalf', label: '−half your gold', color: '#d96c6c', weight: 12 },
      { id: 'dropItem', label: 'Drop an item', color: '#a67c52', weight: 12 },
      { id: 'shadow', label: 'Shadow Realm…', color: '#6b5b95', weight: 16 },
      { id: 'warp', label: 'War Island!', color: '#e09b9b', weight: 8 },
      { id: 'home', label: 'Back to start', color: '#7fb3d5', weight: 12 },
      { id: 'spinGood', label: 'Spin the good wheel', color: '#a0d8b3', weight: 3 },
    ],
  },
  shadow: {
    id: 'shadow',
    name: 'Shadow Wheel',
    segments: [
      { id: 'lose20', label: '−20 gold', color: '#4e4266', weight: 13 },
      { id: 'lose30', label: '−30 gold', color: '#443a59', weight: 13 },
      { id: 'lose50', label: '−50 gold', color: '#3a314d', weight: 13 },
      { id: 'loseHalf', label: '−half your gold', color: '#574a73', weight: 13 },
      { id: 'nothing', label: 'The shadows stare', color: '#2f2840', weight: 13 },
      { id: 'spinBad', label: 'Spin misfortune', color: '#6b5b95', weight: 18 },
      { id: 'spinGood', label: 'A ray of dawn', color: '#f7c873', weight: 8 },
      { id: 'lose10', label: '−10 gold', color: '#605380', weight: 9 },
    ],
  },
};
