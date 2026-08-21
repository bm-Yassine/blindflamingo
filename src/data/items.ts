import type { ItemDef } from '../engine/types';

// The bag, the boat and the wardrobe.
//
// Gold is meant to be scarce: a good wheel pays around 10, so a tier-1 potion is
// "one lucky village", a tier-2 tool is "a good afternoon", and the tier-3
// shelf is something you save for. Cosmetics exist purely to eat the gold of
// captains who got greedy instead of getting the bird.

export const ITEMS: Record<string, ItemDef> = {
  // ---------------------------------------------------------- potions (tier 1)
  redPotion: {
    id: 'redPotion',
    name: 'Red Potion',
    description: 'Reveal every island around you — names, directions and vibes.',
    price: 9,
    emoji: '\u{1F9EA}',
    kind: 'consumable',
    tier: 1,
  },
  bluePotion: {
    id: 'bluePotion',
    name: 'Blue Potion',
    description: 'Sail twice: you get one more turn after this one.',
    price: 14,
    emoji: '\u{1F4A7}',
    kind: 'consumable',
    tier: 1,
  },
  greenPotion: {
    id: 'greenPotion',
    name: 'Green Potion',
    description: 'The currents forget their manners — sail one-way currents backwards this turn.',
    price: 11,
    emoji: '\u{1F9C9}',
    kind: 'consumable',
    tier: 1,
  },
  penguinWhistle: {
    id: 'penguinWhistle',
    name: 'Penguin Whistle',
    description: 'Summons a penguin. The penguin decides the rest.',
    price: 7,
    emoji: '\u{1F427}',
    kind: 'consumable',
    tier: 1,
  },

  // ---------------------------------------------------------- tools (tier 2)
  compassFeather: {
    id: 'compassFeather',
    name: 'Compass Feather',
    description: 'A pink feather that points, roughly, toward the Flamingo.',
    price: 24,
    emoji: '\u{1FAB6}',
    kind: 'consumable',
    tier: 2,
  },
  compass: {
    id: 'compass',
    name: 'Dawn Compass',
    description: 'Wakes up for one turn: your compass glows toward the Flamingo while it lasts.',
    price: 21,
    emoji: '\u{1F9ED}',
    kind: 'consumable',
    tier: 2,
  },
  spyglass: {
    id: 'spyglass',
    name: 'Salt-Pitted Spyglass',
    description: 'Pick a direction and see two islands deep along it.',
    price: 19,
    emoji: '\u{1F52D}',
    kind: 'consumable',
    tier: 2,
  },
  trap: {
    id: 'trap',
    name: 'Bear Trap',
    description: 'Left on this island. The next visitor loses their island event and 8 gold to you.',
    price: 20,
    emoji: '\u{1FAA4}',
    kind: 'placeable',
    tier: 2,
  },
  decoy: {
    id: 'decoy',
    name: 'Decoy Flamingo',
    description: 'Painted driftwood. The next visitor "finds the Flamingo" — for about four seconds.',
    price: 26,
    emoji: '\u{1F3AF}',
    kind: 'placeable',
    tier: 2,
  },

  // ---------------------------------------------------------- the deep shelf (tier 3)
  barnacleShield: {
    id: 'barnacleShield',
    name: 'Barnacle Shield',
    description: 'Crusted and stubborn. Absorbs one lost duel: you keep the Flamingo and your footing.',
    price: 34,
    emoji: '\u{1F6E1}️',
    kind: 'consumable',
    tier: 3,
  },
  // ------------------------------------------- sold only in the dark
  ferryToken: {
    id: 'ferryToken',
    name: "Ferryman's Token",
    description: 'The shadow fishermen will row you out of the dark. They will not say where to.',
    price: 14,
    emoji: '\u{1FA99}',
    kind: 'consumable',
    tier: 0,
  },

  // ------------------------------------------- companions: found, never sold
  chartParrot: {
    id: 'chartParrot',
    name: 'Chart Parrot',
    description: 'Companion. Every turn it squawks the name of one island next to you.',
    price: 0,
    emoji: '\u{1F99C}',
    kind: 'companion',
    tier: 0,
  },
  luckyCrab: {
    id: 'luckyCrab',
    name: 'Lucky Crab',
    description: 'Companion. Pinches the purse shut: every gold loss you take is halved.',
    price: 0,
    emoji: '\u{1F980}',
    kind: 'companion',
    tier: 0,
  },
  shipCat: {
    id: 'shipCat',
    name: 'Ship Cat',
    description: 'Companion. Finds every trap and decoy before you do, and eats the bait.',
    price: 0,
    emoji: '\u{1F408}',
    kind: 'companion',
    tier: 0,
  },

  // ---------------------------------------------------------- cosmetics (curio stall)
  tricorn: {
    id: 'tricorn',
    name: "Captain's Tricorn",
    description: 'Useless at sea. The Flamingo, however, will want to try it on at the end.',
    price: 22,
    emoji: '\u{1FA96}',
    kind: 'cosmetic',
    tier: 2,
    slot: 'hat',
  },
  flowerWreath: {
    id: 'flowerWreath',
    name: 'Flower Wreath',
    description: 'Woven by villagers who assumed you would not make it back. Bring it home and they throw petals.',
    price: 15,
    emoji: '\u{1F33A}',
    kind: 'cosmetic',
    tier: 1,
    slot: 'hat',
  },
  dawnCrown: {
    id: 'dawnCrown',
    name: 'Crown of Dawn',
    description: 'Gold, ridiculous, visible from three islands away — and from orbit, if you actually win.',
    price: 48,
    emoji: '\u{1F451}',
    kind: 'cosmetic',
    tier: 3,
    slot: 'hat',
  },
  seaShades: {
    id: 'seaShades',
    name: 'Sea Shades',
    description: 'Smoked glass. Nobody can tell which way you are looking — including you, including at the ceremony.',
    price: 18,
    emoji: '\u{1F576}️',
    kind: 'cosmetic',
    tier: 2,
    slot: 'face',
  },

  // ---------------------------------------------------------- found, never sold
  penguin: {
    id: 'penguin',
    name: 'Penguin',
    description: 'Companion. Fishes while you sail: +1 gold at the start of each of your turns.',
    price: 0,
    emoji: '\u{1F427}',
    kind: 'companion',
    tier: 0,
  },
  letter: {
    id: 'letter',
    name: 'Old Letter',
    description: 'Salt-stained paper from before the Shattering. Reading it can only help.',
    price: 0,
    emoji: '\u{1F4DC}',
    kind: 'lore',
    tier: 0,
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
  '"…whoever carries the bird glows. That is not a blessing, that is a target."',
];

const byTier = (tier: number, kinds: ItemDef['kind'][]): string[] =>
  Object.values(ITEMS)
    .filter((i) => i.tier === tier && kinds.includes(i.kind))
    .map((i) => i.id);

/** the crates on the pier: everyday gear, mostly tier 1 with a tier-2 tool mixed in */
export const SHOP_CRATES = [
  ...byTier(1, ['consumable', 'placeable']),
  ...byTier(2, ['consumable', 'placeable']),
];

/**
 * The shelf behind the counter: one expensive thing, and not always there.
 * Companions are deliberately absent — you find those, you don't buy them.
 */
export const SHOP_DEEP_SHELF = byTier(3, ['consumable']);

/**
 * The Shadow Docks stock exactly one thing: a way out. No current sails out of
 * the dark, so the fishermen sell passage — the token rows you somewhere, and
 * the green potion lets you ride a one-way current backwards under your own
 * sail. Everything else they have, you cannot afford and would not want.
 */
export const SHADOW_SHOP = ['ferryToken', 'greenPotion'];

/** the curio stall next door: hats for captains with more gold than sense */
export const SHOP_CURIOS = Object.values(ITEMS)
  .filter((i) => i.kind === 'cosmetic')
  .map((i) => i.id);

/**
 * Items the good wheel can gift. Deliberately cheap: free tier-3 gear would
 * make the harbours pointless.
 */
export const WHEEL_GIFT_POOL = [
  'redPotion',
  'bluePotion',
  'greenPotion',
  'penguinWhistle',
  'letter',
  'letter',
];

export function itemById(id: string): ItemDef {
  const item = ITEMS[id];
  if (!item) throw new Error(`Unknown item: ${id}`);
  return item;
}
