import type { CharacterDef } from '../engine/types';

// The party from "Shattered Isles and the Flamingo of Dawn".
// Two men, two women, four very different ways to cheat fate — each equally
// powerful, each with their own reason not to hand the bird over once found.
// Players don't pick names: you ARE your captain.
//
// Three more joined later, and each belongs to exactly one map (see `maps`).
// Caldrin was born in the Vent and makes no sense anywhere else; Ines and Sila
// come from a world with charts and coastlines, which the Isles do not have.
// The setup screen asks for the map before the captains, so the roster is
// already filtered by the time anyone picks.

export const CHARACTERS: CharacterDef[] = [
  {
    id: 'kaelen',
    name: 'Kaelen',
    species: 'Half-Orc',
    epithet: 'the Cursed Arm',
    look: 'Mercenary armor, one arm glowing with neon-pink cracks.',
    story:
      'A mercenary who once guarded the sorcerer-kings’ vaults. When the empire tried to cage the Flamingo, the backlash burned itself into his sword arm — it glows pink, it aches at dawn, and it is slowly spreading. The wish is his cure. He tells the others he’s just here for the gold. He is not.',
    ability: {
      name: 'Cursed Grip',
      description:
        'The arm remembers how to win. Automatically win your next rock-paper-scissors duel.',
      kind: 'grip',
      cooldown: 5,
    },
    colors: { main: '#5c7a5c', accent: '#ff4fa3' },
  },
  {
    id: 'lysandra',
    name: 'Lysandra',
    species: 'Elf',
    epithet: 'the Leaf-Listener',
    look: 'Green-silver robes, a staff wrapped in living runes, leaves circling her.',
    story:
      'A warden of the drowned forests. The wind still whispers to her in the old tongue, and lately every whisper is the same word: dawn. She seeks the Flamingo not for a wish but to set it free — she believes the isles will mend themselves if the guardian returns home. The others don’t need to know that her home and the Flamingo’s home are not the same place.',
    ability: {
      name: 'Whisper of Leaves',
      description:
        'The wind tells you what your eyes cannot see. Reveal the islands around you.',
      kind: 'sense',
      cooldown: 3,
    },
    colors: { main: '#4a7d6d', accent: '#c9d8a0' },
  },
  {
    id: 'dravos',
    name: 'Dravos',
    species: 'Dragonborn',
    epithet: 'the Storm-Scaled',
    look: 'Bronze scales, lightning crackling between his horns, moonlit robes.',
    story:
      'Last archivist of the sorcerer-kings’ fallen academy. He carries the only surviving chart of the isles — burned, waterlogged, and mostly wrong. Dravos wants the Flamingo’s favor to undo his ancestors’ mistake and restore the archipelago’s broken sky. Storms part around him, which is useful, because he refuses to sail like a normal person.',
    ability: {
      name: 'Storm Step',
      description:
        'Ride the lightning against the tide. This turn you may sail one-way currents backwards.',
      kind: 'stormstep',
      cooldown: 4,
    },
    colors: { main: '#8a6d3b', accent: '#7fd4ff' },
  },
  {
    id: 'myrrha',
    name: 'Myrrha',
    species: 'Tiefling',
    epithet: 'the Coin-Flipper',
    look: 'Silver-accented rogue leathers, a lute on her back, a glowing coin.',
    story:
      'A bard who owes money in every harbour of the Shattered Isles, some of it to people with harpoons. The glowing coin was payment from a stranger for one song — it always lands the way Myrrha needs, except when it matters. She plans to wish her debts away. Or double them. Depends on the flip.',
    ability: {
      name: 'Lucky Coin',
      description:
        'Fate can be renegotiated. Re-spin the last wheel that landed on you — just that one, even if it handed you along a chain — and keep the new result.',
      kind: 'coin',
      cooldown: 4,
    },
    colors: { main: '#6d4a7d', accent: '#ffd97a' },
  },

  // ---------------------------------------------------------------- Caldera

  {
    id: 'caldrin',
    name: 'Caldrin',
    species: 'Salamandrin',
    epithet: 'the Ashwalker',
    look: 'Cracked black hide lit from inside, like cooling lava. No boots.',
    story:
      'Hatched in the glass tubes under the Vent, where his people have always lived and nobody else has ever wanted to. He walks out of the dark because the dark is simply where he is from — a trick the rim-dwellers call miraculous and he calls Tuesday. He has no hold on the rim and no interest in one. He wants the Flamingo because the caldera is going out, slowly, and something has to relight it.',
    ability: {
      name: 'Walk the Tubes',
      description:
        'The drain is a road if you were born at the bottom of it. Sail out of the Vent under your own power, and choose which half of the caldera you surface in.',
      kind: 'ashwalk',
      cooldown: 9,
    },
    colors: { main: '#3a2f33', accent: '#ff7a3d' },
    maps: ['caldera'],
  },

  // ------------------------------------------------------------------ Earth

  {
    id: 'ines',
    name: 'Ines',
    species: 'Human',
    epithet: 'the Dead Reckoner',
    look: 'Salt-stiff coat, brass dividers, a chart she has corrected herself.',
    story:
      'A pilot out of Lisbon who learned the only navigation that works when the instruments lie: speed, heading, time, and the nerve to trust your own arithmetic over the horizon. She has crossed oceans with nothing but a log line and a watch. She does not believe the Flamingo exists. She has, however, read four separate logbooks that mention it, by captains who never met, and that is the kind of coincidence she has built a career on refusing to ignore.',
    ability: {
      name: 'Dead Reckoning',
      description:
        'Name a direction. The arithmetic tells you what sort of place lies that way — a port, a waste, a contest, nothing at all — without your having to go and find out.',
      kind: 'reckon',
      cooldown: 4,
    },
    colors: { main: '#2f4858', accent: '#e3b23c' },
    maps: ['earth'],
  },
  {
    id: 'sila',
    name: 'Sila',
    species: 'Human',
    epithet: 'the Ice-Reader',
    look: 'Sealskin hood down, frost in her eyebrows, reading the water not the sky.',
    story:
      'An ice pilot out of Greenland, from a family that has read the difference between ice you can cross and ice that will kill you for nine generations. Where other captains see the top and bottom of the world as the walls of the map, she sees two more roads. The penguins — and she is perfectly aware of what they are not — have decided she is worth following. She is going south because her grandmother said the bird winters at the other end of the world, and her grandmother has not been wrong yet.',
    ability: {
      name: 'Follow the Floe',
      description:
        'The ice tells you where it will hold. Cross any polar edge this turn, and the colonies pay a captain they trust double.',
      kind: 'floe',
      cooldown: 5,
    },
    colors: { main: '#5c7d8a', accent: '#dff1f7' },
    maps: ['earth'],
  },
];

/**
 * The captains who can sail a given map. Map-locked captains are hidden rather
 * than greyed out: nobody needs to read about a power they cannot pick.
 */
export function charactersForMap(mapId: string): CharacterDef[] {
  return CHARACTERS.filter((c) => !c.maps || c.maps.includes(mapId));
}

export function characterById(id: string): CharacterDef {
  const c = CHARACTERS.find((c) => c.id === id);
  if (!c) throw new Error(`Unknown character: ${id}`);
  return c;
}
