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
  | 'war'       // duel vs the warheads (or a local contest, see IslandDef.contest)
  | 'teleport'  // next move goes somewhere random
  | 'shadow'    // shadow realm, shadow wheel
  | 'penguin'   // they were penguins after all
  | 'springs'   // hot water: your ability cooldown drops to nothing
  | 'oracle'    // pay, and the smoke tells you how far the bird is
  | 'vent'      // the Caldera's heart: everything drains in, nothing sails out
  | 'chamber'   // a glass chamber wired to another one, somewhere across the map
  | 'deep'      // behind the Vent's hidden door, where the bird actually is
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
  /**
   * A `war` island that is really a local contest. The duel engine is the same;
   * this is what the island calls it, so Japan gets a sumo ring and Senegal a
   * wrestling pit instead of two generic warheads.
   */
  contest?: string;
  /** landing here scrambles your next sail, the way a whirlpool does */
  scrambles?: boolean;
  /** which hold owns this island — spawn pool and win condition both use it */
  hold?: string;
  /** which half of a split map this island sits on */
  half?: 'north' | 'south';
}

export interface EdgeDef {
  from: string;
  dir: Dir;
  to: string;
  /** one-way current: no edge back */
  oneWay?: boolean;
}

/** one race's corner of a map: where they start, and where they must end up */
export interface HoldDef {
  /** CharacterDef.species of the race that calls this home */
  race: string;
  name: string;
  /** the island the bird has to reach for this hold's captain to win */
  seat: string;
  /** every island of the hold — you spawn on a random one of these */
  islands: string[];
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
   * Holds: a race-flavoured cluster of islands. A captain of that race always
   * starts in theirs; everyone else is handed a leftover. You spawn on a random
   * island of your hold and you must bring the bird back to its seat, so four
   * captains have four different finish lines.
   */
  holds?: HoldDef[];
  /**
   * Islands the captains choose between at setup. Picking one makes it both
   * your starting island and the island you must carry the bird back to.
   */
  ports?: string[];
  /**
   * Glass chambers, wired into a random pairing at game start. Stepping into
   * one puts you out at its partner — and on a map whose halves are sealed,
   * that is the only way across.
   */
  chambers?: string[];
  /** the one-way drain at the middle of the map, if it has one */
  ventId?: string;
  /**
   * Islands hidden behind the Vent's door. The bird is on one of them, and the
   * only way in is down.
   */
  deepIsles?: string[];
  /**
   * What the ash dockers charge to tell you which shaft goes down, and the
   * chance each spin in the Vent gives the thing away by itself. Until a
   * captain knows, the Vent has no exits at all and the wheel is the only way
   * out of it — which is exactly how the Shadow Realm works.
   */
  ventDoorCost?: number;
  ventRevealChance?: number;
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
      'Finding the bird is only half of it. Every other compass turns pink and points at you, and you still have to carry it back to your own home — which on some maps is a different island for every captain.',
  },
  {
    id: 'find',
    name: 'First to find it',
    blurb: 'Short and sharp.',
    detail:
      'Whoever puts a hand on the Flamingo wins on the spot. Good for a shorter evening, or for players who would rather not be hunted across the sea.',
  },
];

export type AbilityKind =
  | 'grip'       // kaelen: win the next duel outright
  | 'sense'      // lysandra: read the islands around you
  | 'stormstep'  // dravos: sail one-way currents backwards
  | 'coin'       // myrrha: re-spin the wheel that just landed
  | 'ashwalk'    // the ashwalker: leave the Vent under your own sail
  | 'reckon'     // the dead reckoner: learn what lies one direction away
  | 'floe';      // the ice-reader: the poles are a road, not a wall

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
  /**
   * Map ids this captain may sail. Undefined means anywhere. The Ashwalker was
   * born in the Vent and the two Earth captains are from a world with charts —
   * none of them make sense on the others' maps.
   */
  maps?: string[];
  /**
   * Purse at the start of the voyage, when it is not the usual one. A balance
   * lever for a captain whose power saves them money: Caldrin never has to buy
   * the way down, so he does not get the money to buy it with.
   */
  startingGold?: number;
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
