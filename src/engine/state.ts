import type { EndMode, WheelId } from './types';
import { CHARACTERS } from '../data/characters';
import { mapById } from '../data/maps';

// Everything the game needs to remember, in one serializable object.
// Saved to localStorage after every action so a game can be resumed.

/**
 * Everything worth bragging about afterwards. Counted as it happens so the
 * ending can hand out titles without re-deriving the whole voyage.
 */
export interface PlayerStats {
  duelsWon: number;
  duelsLost: number;
  /** duels the cursed arm decided */
  gripWins: number;
  /** islands seen through potions, spyglasses and whispering leaves */
  islandsRevealed: number;
  /** one-way currents sailed the wrong way on purpose */
  currentsBroken: number;
  /** wheels re-spun with the Lucky Coin */
  respins: number;
  abilityUses: number;
  itemsUsed: number;
  itemsBought: number;
  goldEarned: number;
  goldLost: number;
  goldGiven: number;
  spins: number;
  pactsMade: number;
  /** your traps and decoys that actually caught somebody */
  hazardsSprung: number;
  /** times the Flamingo came to you (found or taken) */
  flamingoGrabs: number;
  /** times it walked off with somebody else */
  flamingoLosses: number;
  /** every distinct island this captain has stood on */
  islandsSeen: string[];
}

export function emptyStats(): PlayerStats {
  return {
    duelsWon: 0,
    duelsLost: 0,
    gripWins: 0,
    islandsRevealed: 0,
    currentsBroken: 0,
    respins: 0,
    abilityUses: 0,
    itemsUsed: 0,
    itemsBought: 0,
    goldEarned: 0,
    goldLost: 0,
    goldGiven: 0,
    spins: 0,
    pactsMade: 0,
    hazardsSprung: 0,
    flamingoGrabs: 0,
    flamingoLosses: 0,
    islandsSeen: [],
  };
}

export interface PlayerState {
  id: number;
  name: string;
  characterId: string;
  gold: number;
  /** consumables, placeables and letters */
  items: string[];
  /** permanent creatures on your boat (penguin, parrot, crab, cat) */
  companions: string[];
  /** permanent, purely decorative */
  cosmetics: string[];
  /** player ids this captain has a pact with (always symmetric) */
  allies: number[];
  /** turns banked by blue potions — yours, or an ally's */
  extraTurns: number;
  islandId: string;
  /** own-turns until the character ability is ready (0 = ready) */
  abilityCooldown: number;
  /** kaelen: auto-win the next duel */
  gripArmed: boolean;
  /** dravos / green potion: may sail one-way currents backwards this turn */
  stormstepArmed: boolean;
  /** the whirlpool grabbed the boat: next sail goes somewhere random */
  teleportNext: boolean;
  /** the Dawn Compass is awake: your compass points at the bird this turn */
  compassArmed: boolean;
  /** consecutive spins taken in the dark — the way out gets likelier each time */
  shadowSpins: number;
  hasFlamingo: boolean;
  /** everything worth bragging about on the end screen */
  stats: PlayerStats;
  /** per-wheel, per-segment landed counts (diminishing weights) */
  wheelHits: Record<WheelId, Record<string, number>>;
}

export type Screen = 'menu' | 'setup' | 'game' | 'gameover';

export type TurnPhase =
  | 'review' // start of turn: inventory shown, pick a direction / use things
  | 'event'  // arrived, event animating or waiting for duel/shop input
  | 'after'; // event done: use item, respin with the coin, end turn

export type HazardKind = 'trap' | 'decoy';

export interface Hazard {
  kind: HazardKind;
  /** player id who left it there */
  owner: number;
}

/** the animal hidden in one island's artwork, and who spotted it */
export interface SecretPet {
  islandId: string;
  companionId: string;
  foundBy: number | null;
}

export interface GameState {
  screen: Screen;
  mapId: string;
  /** whether finding the bird ends it, or carrying it home does */
  endMode: EndMode;
  /** the companion hiding in the scenery somewhere */
  secretPet: SecretPet;
  /** which island the flamingo hides on (picked at game start) */
  flamingoAt: string;
  flamingoSeized: boolean;
  players: PlayerState[];
  /** index into players */
  current: number;
  round: number;
  phase: TurnPhase;
  /** the current player's start-of-turn perks have already been handed out */
  turnStarted: boolean;
  /** islandId -> what someone left lying there */
  hazards: Record<string, Hazard>;
  rngState: number;
  seed: number;
  winner: number | null;
  /** last few things that happened, for the captain's log */
  log: string[];
}

// bumped whenever the shape changes — old saves are dropped rather than migrated
const SAVE_KEY = 'blindflamingo-save-v6';
const LEGACY_KEYS = [
  'blindflamingo-save',
  'blindflamingo-save-v2',
  'blindflamingo-save-v3',
  'blindflamingo-save-v4',
  'blindflamingo-save-v5',
];

export function saveGame(state: GameState): void {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // storage full or unavailable — the game just won't persist
  }
}

export function loadGame(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const state = JSON.parse(raw) as GameState;
    if (state.screen !== 'game') return null;
    // saves from older versions may reference characters or maps that no
    // longer exist — better a fresh voyage than a crash
    mapById(state.mapId);
    for (const p of state.players) {
      if (!CHARACTERS.some((c) => c.id === p.characterId)) return null;
      if (!Array.isArray(p.companions) || !Array.isArray(p.cosmetics)) return null;
      if (!Array.isArray(p.allies)) return null;
      if (!p.stats || !Array.isArray(p.stats.islandsSeen)) return null;
    }
    if (!state.hazards || !state.secretPet || !state.endMode) return null;
    return state;
  } catch {
    return null;
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
    for (const key of LEGACY_KEYS) localStorage.removeItem(key);
  } catch {
    // fine
  }
}
