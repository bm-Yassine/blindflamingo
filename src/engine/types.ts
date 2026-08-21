// Core shared types for BlindFlamingo.

export type Dir = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

export const ALL_DIRS: Dir[] = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

export const OPPOSITE: Record<Dir, Dir> = {
  N: 'S', S: 'N', E: 'W', W: 'E',
  NE: 'SW', SW: 'NE', NW: 'SE', SE: 'NW',
};

export const DIR_LABEL: Record<Dir, string> = {
  N: 'North', NE: 'North-East', E: 'East', SE: 'South-East',
  S: 'South', SW: 'South-West', W: 'West', NW: 'North-West',
};

export type IslandType =
  | 'home'      // where the flamingo must be brought
  | 'simple'    // nothing but flavor (and sometimes lies)
  | 'village'   // good wheel
  | 'desert'    // bad wheel
  | 'harbour'   // shop
  | 'war'       // duel vs the warheads
  | 'teleport'  // next move goes somewhere random
  | 'shadow'    // shadow realm, shadow wheel
  | 'penguin'   // they were penguins after all
  | 'flamingo'; // the hidden goal (disguised as simple)

export interface IslandDef {
  id: string;
  type: IslandType;
  name: string;
  blurb: string;
  /** seed for the procedural island art */
  seed: number;
  /**
   * Part of a pocket of the map you cannot sail out of — the Shadow Realm and
   * its docks. This is deliberate, not a broken graph: you leave by riding a
   * one-way current backwards (Storm Step, Green Potion), by buying passage
   * from the shadow fishermen, or by spinning until the dark lets go of you.
   */
  sealed?: boolean;
}

export interface EdgeDef {
  from: string;
  dir: Dir;
  to: string;
  /** one-way current: no edge back */
  oneWay?: boolean;
}

export interface MapDef {
  id: string;
  name: string;
  tagline: string;
  tricks: string[];
  /** islands the flamingo can hide on — one is picked at game start */
  flamingoCandidates: string[];
  /** spawn players on random simple islands instead of home */
  randomSpawn?: boolean;
  /**
   * The island with something living hidden in its artwork. Look closely at the
   * scenery, click the animal, keep the animal.
   */
  secretIsland: string;
  start: string;
  islands: IslandDef[];
  edges: EdgeDef[];
}

/**
 * How a voyage is allowed to end.
 *  find — the moment somebody picks the Flamingo up, it's over
 *  home — you still have to carry it back, and everyone else gets a say
 */
export type EndMode = 'find' | 'home';

export interface EndModeDef {
  id: EndMode;
  name: string;
  blurb: string;
  detail: string;
}

export const END_MODES: EndModeDef[] = [
  {
    id: 'home',
    name: 'Carry it home',
    blurb: 'The full voyage.',
    detail:
      'Finding the bird is only half of it. Every other compass turns pink and points at you, and you still have to get back to the home island with it.',
  },
  {
    id: 'find',
    name: 'First to find it',
    blurb: 'Short and sharp.',
    detail:
      'Whoever puts a hand on the Flamingo wins on the spot. Good for one quick round, or for players who do not want to be hunted across the sea.',
  },
];

export type AbilityKind = 'grip' | 'sense' | 'stormstep' | 'coin';

export interface CharacterDef {
  id: string;
  name: string;
  species: string;
  epithet: string;
  story: string;
  look: string; // one-line visual description, used on the card
  ability: {
    name: string;
    description: string;
    kind: AbilityKind;
    cooldown: number; // in own turns
  };
  colors: { main: string; accent: string };
}

// ------------------------------------------------------------------ items

export type ItemKind =
  | 'consumable' // used from the bag, then gone
  | 'placeable'  // left behind on an island for the next visitor
  | 'companion'  // permanent, sits on your boat and does something every turn
  | 'cosmetic'   // permanent, does nothing but look expensive
  | 'lore';      // found, never sold

export type CosmeticSlot = 'hat' | 'face';

export interface ItemDef {
  id: string;
  name: string;
  description: string;
  /** harbour price in gold — 0 means it is never for sale */
  price: number;
  emoji: string;
  kind: ItemKind;
  /** which harbour shelf it can be stocked on (0 = never stocked) */
  tier: 0 | 1 | 2 | 3;
  /** cosmetics only: where it is worn */
  slot?: CosmeticSlot;
}

// ------------------------------------------------------------------ wheels

export interface WheelSegment {
  id: string;
  label: string;
  color: string;
  weight: number;
}

export type WheelId = 'good' | 'bad' | 'shadow';

export interface WheelDef {
  id: WheelId;
  name: string;
  segments: WheelSegment[];
}

// ------------------------------------------------------------------ duels

/** the three ways captains settle an argument at sea */
export type DuelGameId = 'rps' | 'tide' | 'dive';

export type Rps = 'rock' | 'paper' | 'scissors';

export type DuelMove =
  | { kind: 'rps'; value: Rps }
  | { kind: 'number'; value: number };

export interface DuelGameDef {
  id: DuelGameId;
  name: string;
  /** what the challenger is told before choosing */
  brief: string;
  /** short reminder shown under the choices */
  hint: string;
}

export const DUEL_GAMES: Record<DuelGameId, DuelGameDef> = {
  rps: {
    id: 'rps',
    name: 'Rock, Paper, Scissors',
    brief: 'Old rules. Throw on three.',
    hint: 'rock crushes scissors · scissors cut paper · paper wraps rock',
  },
  tide: {
    id: 'tide',
    name: 'Read the Tide',
    brief: 'The sea has already picked a number between 1 and 20. Guess closest.',
    hint: 'closest guess wins — an exact tie leaves you both soaked',
  },
  dive: {
    id: 'dive',
    name: 'Dive for It',
    brief: 'Say how deep you will dive, 1 to 10. Nobody knows where the reef starts.',
    hint: 'deeper wins — but dive past the reef and you surface with nothing',
  },
};
