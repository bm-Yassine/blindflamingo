import type { GameState, PlayerState } from '../engine/state';

// Titles handed out on the ending screen — a reason to read the last card
// together instead of closing the tab.
//
// The seven signature titles are deliberately tuned against each other rather
// than picked by feel: measured over 300 solo games each, with the captain
// using their ability every time it came off cooldown. They used to range from
// 33% (Dravos) to 94% (Lysandra, whose median was three times her own bar);
// the thresholds now sit near each distribution's upper third, so every one of
// them is a stretch and roughly the same size of stretch.
//
// Four of them had to be measured under a DELIBERATE policy rather than a
// random walk, because the ability picks a direction and a random walker never
// uses it on purpose: Dravos (22% random vs 51% deliberate at his old bar),
// Sila, Caldrin and Ines. Measured properly they all land between 33% and 42%.
//
// Two kinds: anyone can earn the general ones, while each captain has a single
// signature title that only they can get, tied to the thing their ability is
// actually for. Kaelen has to let the arm decide a fight; Dravos has to sail
// where the sea said no.

export interface Achievement {
  id: string;
  name: string;
  description: string;
  /** only this character can earn it */
  characterId?: string;
  /** shown a little louder */
  rare?: boolean;
  earned(p: PlayerState, state: GameState): boolean;
}

const islandsOf = (state: GameState): number =>
  new Set(state.players.flatMap((p) => p.stats.islandsSeen)).size;

export const ACHIEVEMENTS: Achievement[] = [
  // ----------------------------------------------------- signature titles
  {
    id: 'armRemembers',
    name: 'The Arm Remembers',
    description: 'Let the curse decide nine duels.',
    characterId: 'kaelen',
    rare: true,
    // 6 -> 9. The curse no longer settles duels for the Flamingo, which changed
    // the shape of this: his gold duels now come round often enough that six
    // was reached in 59% of voyages. Nine is 42%, back in line with the others.
    earned: (p) => p.stats.gripWins >= 9,
  },
  {
    id: 'everyLeaf',
    name: 'Every Leaf Listened',
    description: 'Have the isles whispered to you sixty times over.',
    characterId: 'lysandra',
    rare: true,
    earned: (p) => p.stats.islandsRevealed >= 60,
  },
  {
    id: 'againstTheTide',
    name: 'Against the Tide',
    description: 'Sail five one-way currents the wrong way.',
    characterId: 'dravos',
    rare: true,
    earned: (p) => p.stats.currentsBroken >= 5,
  },
  {
    id: 'renegotiated',
    name: 'Renegotiated',
    description: 'Talk fate out of nine decisions.',
    characterId: 'myrrha',
    rare: true,
    earned: (p) => p.stats.respins >= 9,
  },

  {
    id: 'readTheDrain',
    name: 'Read the Drain',
    description: 'Name the Vent’s three shafts five times over.',
    characterId: 'caldrin',
    rare: true,
    earned: (p) => p.stats.shaftsRead >= 5,
  },
  {
    id: 'byTheNumbers',
    name: 'By the Numbers',
    description: 'Work out thirty-five bearings without sailing one of them.',
    characterId: 'ines',
    rare: true,
    earned: (p) => p.stats.reckonings >= 35,
  },
  {
    id: 'whereItHolds',
    name: 'Where It Holds',
    description: 'Cross four polar currents the way they do not run.',
    characterId: 'sila',
    rare: true,
    earned: (p) => p.stats.polarCrossings >= 4,
  },

  // ----------------------------------------------------- for anyone
  {
    id: 'cartographer',
    name: 'Cartographer',
    description: 'Stand on more islands than anyone else did.',
    earned: (p, s) =>
      s.players.length > 1 &&
      p.stats.islandsSeen.length >= 6 &&
      s.players.every((q) => q.id === p.id || q.stats.islandsSeen.length < p.stats.islandsSeen.length),
  },
  {
    id: 'wellTravelled',
    name: 'Well Travelled',
    description: 'Set foot on eight different islands.',
    earned: (p) => p.stats.islandsSeen.length >= 8,
  },
  {
    id: 'undefeated',
    name: 'Undefeated',
    description: 'Win three duels without losing one.',
    rare: true,
    earned: (p) => p.stats.duelsWon >= 3 && p.stats.duelsLost === 0,
  },
  {
    id: 'thiefOfDawn',
    name: 'Thief of Dawn',
    description: 'Take the Flamingo out of somebody else’s hands.',
    earned: (p) => p.stats.flamingoGrabs >= 2,
  },
  {
    id: 'theLongWay',
    name: 'The Long Way Round',
    description: 'Lose the Flamingo, and get it back anyway.',
    rare: true,
    earned: (p) => p.stats.flamingoLosses >= 1 && p.hasFlamingo,
  },
  {
    id: 'betterTogether',
    name: 'Better Together',
    description: 'Shake on a pact instead of throwing a punch.',
    earned: (p) => p.stats.pactsMade >= 1,
  },
  {
    id: 'generous',
    name: 'Open Purse',
    description: 'Hand twenty gold to an ally.',
    earned: (p) => p.stats.goldGiven >= 20,
  },
  {
    id: 'baitAndSwitch',
    name: 'Bait and Switch',
    description: 'Have something you left behind catch someone.',
    earned: (p) => p.stats.hazardsSprung >= 1,
  },
  {
    id: 'wellProvisioned',
    name: 'Well Provisioned',
    description: 'Buy five things across the voyage.',
    earned: (p) => p.stats.itemsBought >= 5,
  },
  {
    id: 'fullCrew',
    name: 'Full Crew',
    description: 'Sail with three companions aboard.',
    rare: true,
    earned: (p) => p.companions.length >= 3,
  },
  {
    id: 'dressedForIt',
    name: 'Dressed For It',
    description: 'Reach the end wearing something useless and expensive.',
    earned: (p) => p.cosmetics.length >= 1,
  },
  {
    id: 'spinDoctor',
    name: 'Spin Doctor',
    description: 'Let the wheels decide fifteen times.',
    earned: (p) => p.stats.spins >= 15,
  },
  {
    id: 'hoarder',
    name: 'Deep Pockets',
    description: 'Finish holding sixty gold.',
    earned: (p) => p.gold >= 60,
  },
  {
    id: 'brokeButHappy',
    name: 'Broke But Happy',
    description: 'Win the whole thing without a coin to your name.',
    rare: true,
    earned: (p, s) => p.gold === 0 && s.winner === p.id,
  },
  {
    id: 'scenicRoute',
    name: 'The Scenic Route',
    description: 'Watch the archipelago give up half its islands.',
    earned: (_p, s) => islandsOf(s) >= 12,
  },
];

/** every title this captain earned, signature ones first */
export function earnedBy(p: PlayerState, state: GameState): Achievement[] {
  return ACHIEVEMENTS.filter(
    (a) => (!a.characterId || a.characterId === p.characterId) && a.earned(p, state),
  ).sort((a, b) => Number(!!b.characterId) - Number(!!a.characterId));
}
