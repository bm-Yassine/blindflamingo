import type { CharacterDef } from '../engine/types';

// The party from "Shattered Isles and the Flamingo of Dawn".
// Two men, two women, four very different ways to cheat fate — each equally
// powerful, each with their own reason not to hand the bird over once found.
// Players don't pick names: you ARE your captain.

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
];

export function characterById(id: string): CharacterDef {
  const c = CHARACTERS.find((c) => c.id === id);
  if (!c) throw new Error(`Unknown character: ${id}`);
  return c;
}
