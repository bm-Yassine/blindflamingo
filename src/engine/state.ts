import type { WheelId } from './types';
import { CHARACTERS } from '../data/characters';
import { mapById } from '../data/maps';

// Everything the game needs to remember, in one serializable object.
// Saved to localStorage after every action so a game can be resumed.

export interface PlayerState {
  id: number;
  name: string;
  characterId: string;
  gold: number;
  items: string[];
  islandId: string;
  /** own-turns until the character ability is ready (0 = ready) */
  abilityCooldown: number;
  /** kaelen: auto-win the next duel */
  gripArmed: boolean;
  /** dravos: may sail one-way currents backwards this turn */
  stormstepArmed: boolean;
  /** the whirlpool grabbed the boat: next sail goes somewhere random */
  teleportNext: boolean;
  hasFlamingo: boolean;
  /** cosmetic: a penguin decided to live on this player's boat */
  penguinFriend: boolean;
  /** per-wheel, per-segment landed counts (diminishing weights) */
  wheelHits: Record<WheelId, Record<string, number>>;
}

export type Screen = 'menu' | 'setup' | 'game' | 'gameover';

export type TurnPhase =
  | 'review' // start of turn: inventory shown, pick a direction / use things
  | 'event'  // arrived, event animating or waiting for duel/shop input
  | 'after'; // event done: use item, respin with the coin, end turn

export interface GameState {
  screen: Screen;
  mapId: string;
  /** which island the flamingo hides on (picked at game start) */
  flamingoAt: string;
  flamingoSeized: boolean;
  players: PlayerState[];
  /** index into players */
  current: number;
  round: number;
  phase: TurnPhase;
  /** islandId -> playerId who set a trap there */
  traps: Record<string, number>;
  /** pending extra turns for the current player (blue potion) */
  extraTurns: number;
  rngState: number;
  seed: number;
  winner: number | null;
  /** last few things that happened, for the captain's log */
  log: string[];
}

const SAVE_KEY = 'blindflamingo-save';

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
    }
    return state;
  } catch {
    return null;
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // fine
  }
}
