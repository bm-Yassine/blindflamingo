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
  | 'war'       // rock-paper-scissors duel vs the warheads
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
  start: string;
  islands: IslandDef[];
  edges: EdgeDef[];
}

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

export interface ItemDef {
  id: string;
  name: string;
  description: string;
  price: number;
  /** items with charm are little easter eggs */
  emoji: string;
}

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
