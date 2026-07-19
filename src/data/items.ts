import type { ItemDef } from '../engine/types';

export const ITEMS: Record<string, ItemDef> = {
  redPotion: {
    id: 'redPotion',
    name: 'Red Potion',
    description: 'Reveal the islands around you.',
    price: 3,
    emoji: '\u{1F9EA}',
  },
  bluePotion: {
    id: 'bluePotion',
    name: 'Blue Potion',
    description: 'Play one more turn.',
    price: 4,
    emoji: '\u{1F4A7}',
  },
  trap: {
    id: 'trap',
    name: 'Trap',
    description: 'Leave it on this island. The next visitor loses their island event and 5 gold.',
    price: 15,
    emoji: '\u{1FAA4}',
  },
  compassFeather: {
    id: 'compassFeather',
    name: 'Compass Feather',
    description: 'A pink feather that points, roughly, toward the Flamingo.',
    price: 12,
    emoji: '\u{1FAB6}',
  },
  penguinWhistle: {
    id: 'penguinWhistle',
    name: 'Penguin Whistle',
    description: 'Summons a penguin. The penguin decides the rest.',
    price: 5,
    emoji: '\u{1F427}',
  },
  letter: {
    id: 'letter',
    name: 'Old Letter',
    description: 'Salt-stained paper from before the Shattering. Reading it can only help.',
    price: 0, // not for sale — the wheels decide who finds one
    emoji: '\u{1F4DC}',
  },
};

// fragments of the world from before the Shattering — found inside Old Letters
export const LETTERS: string[] = [
  '"…the bird walked the shore at dawn again. The fishermen bowed. It ignored them, magnificently."',
  '"…do not chart the quiet islands. The quiet islands chart YOU."',
  '"…my love, the sorcerer-kings promise the cage will hold. I have started packing."',
  '"…the penguins knew first. They always know first. Follow the honks."',
  '"…if you read this, the current took the third bottle too. The map is wrong. It was always wrong."',
  '"…the shadow fishermen pay double for memories. Do not sell them the good ones."',
];

/** items that can appear in harbour shops */
export const SHOP_POOL = ['redPotion', 'bluePotion', 'trap', 'compassFeather', 'penguinWhistle'];

/** items the good wheel can gift (letters are found, never sold) */
export const WHEEL_GIFT_POOL = ['redPotion', 'bluePotion', 'compassFeather', 'penguinWhistle', 'letter'];

export function itemById(id: string): ItemDef {
  const item = ITEMS[id];
  if (!item) throw new Error(`Unknown item: ${id}`);
  return item;
}
