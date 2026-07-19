import { Rng } from './rng';
import type { Dir, IslandDef, MapDef, WheelId } from './types';
import { OPPOSITE, DIR_LABEL } from './types';
import type { GameState, PlayerState } from './state';
import { saveGame } from './state';
import { mapById } from '../data/maps';
import { characterById } from '../data/characters';
import { itemById, SHOP_POOL, WHEEL_GIFT_POOL, LETTERS } from '../data/items';
import { WHEELS, REPEAT_PENALTY } from '../data/wheels';

// ---------------------------------------------------------------------------
// Outcome types — the engine applies all state changes synchronously and hands
// the UI a "script" describing what happened, so the UI can animate it.
// ---------------------------------------------------------------------------

export interface SpinRecord {
  wheel: WheelId;
  segmentId: string;
  label: string;
  /** narration lines produced by this spin's effect */
  notes: string[];
  /** snapshot for the Lucky Coin undo */
  undo: UndoRecord;
}

interface UndoRecord {
  gold: number;
  items: string[];
  islandId: string;
  hasFlamingo: boolean;
}

export interface DuelSetup {
  kind: 'war' | 'steal';
  /** player id of the defender, or null when fighting the island warheads */
  defender: number | null;
  stakes: number;
  intro: string;
}

export interface Arrival {
  island: IslandDef;
  /** narration lines to show before anything else */
  notes: string[];
  /** wheel spins to animate, in order */
  spins: SpinRecord[];
  /** a duel needs player input before the turn can continue */
  duel: DuelSetup | null;
  /** harbour stock (item ids), null when not shopping */
  shop: string[] | null;
  flamingoSeized: boolean;
  won: boolean;
}

export interface Reveal {
  dir: Dir;
  name: string;
  vibe: string;
}

export type Rps = 'rock' | 'paper' | 'scissors';

export interface DuelResult {
  yours: Rps;
  theirs: Rps;
  outcome: 'win' | 'lose' | 'draw';
  notes: string[];
  flamingoStolen: boolean;
  won: boolean; // grabbed flamingo home via steal on home island (edge case)
}

const VIBES: Record<string, string> = {
  home: 'it feels like home',
  simple: 'it looks quiet',
  village: 'it sounds lively',
  desert: 'it looks harsh',
  harbour: 'it smells of fish',
  war: 'you hear drums',
  teleport: 'the water spirals',
  shadow: 'it is unnaturally dark',
  penguin: 'you hear tiny happy honks',
  flamingo: 'it looks quiet', // the flamingo island lies
};

const MAX_CHAINED_SPINS = 4;

export class Game {
  state: GameState;
  private rng: Rng;
  private map: MapDef;

  constructor(state: GameState) {
    this.state = state;
    this.rng = new Rng(0);
    this.rng.state = state.rngState;
    this.map = mapById(state.mapId);
    // a game saved mid-duel or mid-shop can't restore that overlay —
    // recover to the end-of-turn phase instead of locking up
    if (state.phase === 'event') state.phase = 'after';
  }

  // ------------------------------------------------------------- setup

  static newGame(
    mapId: string,
    players: { name: string; characterId: string }[],
  ): Game {
    const seed = Date.now() % 2147483647;
    const rng = new Rng(seed);
    const map = mapById(mapId);

    const flamingoAt = rng.pick(map.flamingoCandidates);

    const spawnPool = map.randomSpawn
      ? map.islands.filter((i) => i.type === 'simple' && i.id !== flamingoAt)
      : null;

    const mkWheelHits = () => ({ good: {}, bad: {}, shadow: {} });

    const playerStates: PlayerState[] = players.map((p, idx) => ({
      id: idx,
      name: p.name,
      characterId: p.characterId,
      gold: 10,
      items: [],
      islandId: spawnPool ? rng.pick(spawnPool).id : map.start,
      abilityCooldown: 0,
      gripArmed: false,
      stormstepArmed: false,
      teleportNext: false,
      hasFlamingo: false,
      penguinFriend: false,
      wheelHits: mkWheelHits(),
    }));

    const state: GameState = {
      screen: 'game',
      mapId,
      flamingoAt,
      flamingoSeized: false,
      players: playerStates,
      current: 0,
      round: 1,
      phase: 'review',
      traps: {},
      extraTurns: 0,
      rngState: rng.state,
      seed,
      winner: null,
      log: ['The voyage begins. Somewhere out there, the Flamingo is waiting.'],
    };

    const game = new Game(state);
    game.persist();
    return game;
  }

  // ------------------------------------------------------------- helpers

  get player(): PlayerState {
    return this.state.players[this.state.current];
  }

  island(id: string): IslandDef {
    const island = this.map.islands.find((i) => i.id === id);
    if (!island) throw new Error(`Unknown island: ${id}`);
    return island;
  }

  get currentIsland(): IslandDef {
    return this.island(this.player.islandId);
  }

  get mapDef(): MapDef {
    return this.map;
  }

  private log(line: string): void {
    this.state.log.push(line);
    if (this.state.log.length > 60) this.state.log.shift();
  }

  private persist(): void {
    this.state.rngState = this.rng.state;
    saveGame(this.state);
  }

  /** outgoing edges from an island, honoring one-ways (and Storm Step) */
  exits(islandId: string, reverseOneWays = false): { dir: Dir; to: string }[] {
    const out: { dir: Dir; to: string }[] = [];
    for (const e of this.map.edges) {
      if (e.from === islandId) out.push({ dir: e.dir, to: e.to });
      if (e.to === islandId && !e.oneWay) out.push({ dir: OPPOSITE[e.dir], to: e.from });
      if (e.to === islandId && e.oneWay && reverseOneWays)
        out.push({ dir: OPPOSITE[e.dir], to: e.from });
    }
    return out;
  }

  availableDirs(): Dir[] {
    return this.exits(this.player.islandId, this.player.stormstepArmed).map((e) => e.dir);
  }

  // ------------------------------------------------------------- moving

  move(dir: Dir): Arrival {
    const p = this.player;
    let destination: string;

    if (p.teleportNext) {
      // the whirlpool decides
      const pool = this.map.islands.filter((i) => i.id !== p.islandId && i.type !== 'teleport');
      destination = this.rng.pick(pool).id;
      p.teleportNext = false;
    } else {
      const exit = this.exits(p.islandId, p.stormstepArmed).find((e) => e.dir === dir);
      if (!exit) throw new Error(`No exit ${dir} from ${p.islandId}`);
      destination = exit.to;
    }

    p.stormstepArmed = false;
    this.state.phase = 'event';
    return this.arriveAt(destination);
  }

  /** everything that happens when the current player lands somewhere */
  private arriveAt(islandId: string): Arrival {
    const p = this.player;
    p.islandId = islandId;
    const island = this.island(islandId);

    const arrival: Arrival = {
      island,
      notes: [],
      spins: [],
      duel: null,
      shop: null,
      flamingoSeized: false,
      won: false,
    };

    this.log(`${p.name} sails to ${island.name}.`);

    // trap set by someone else?
    const trapOwner = this.state.traps[islandId];
    if (trapOwner !== undefined && trapOwner !== p.id) {
      delete this.state.traps[islandId];
      const owner = this.state.players[trapOwner];
      const stolen = Math.min(5, p.gold);
      p.gold -= stolen;
      owner.gold += stolen;
      arrival.notes.push(
        `A trap snaps shut! ${owner.name}'s trap eats your island event and ${stolen} gold.`,
      );
      this.log(`${p.name} stepped into ${owner.name}'s trap.`);
      this.afterArrival(arrival);
      return arrival;
    }

    // the flamingo?
    if (!this.state.flamingoSeized && islandId === this.state.flamingoAt) {
      this.state.flamingoSeized = true;
      p.hasFlamingo = true;
      arrival.flamingoSeized = true;
      arrival.notes.push(
        'The reeds part. A tall pink silhouette turns its head. THE FLAMINGO OF DAWN.',
        `It studies ${p.name} for a long moment… and follows. Carry it home — if the others let you.`,
      );
      this.log(`${p.name} FOUND THE FLAMINGO at ${island.name}!`);
      this.afterArrival(arrival);
      return arrival;
    }

    // stealing duel: landing where the carrier stands (or carrying it into an ambush)
    const here = this.state.players.filter((q) => q.id !== p.id && q.islandId === islandId);
    const carrierHere = here.find((q) => q.hasFlamingo);
    if (p.hasFlamingo && here.length > 0) {
      const challenger = this.rng.pick(here);
      arrival.duel = {
        kind: 'steal',
        defender: challenger.id,
        stakes: 5,
        intro: `${challenger.name} was waiting for you. The Flamingo watches, unimpressed. Duel!`,
      };
      this.persist();
      return arrival;
    }
    if (carrierHere) {
      arrival.duel = {
        kind: 'steal',
        defender: carrierHere.id,
        stakes: 5,
        intro: `You caught up with ${carrierHere.name} — and the Flamingo. Duel for it!`,
      };
      this.persist();
      return arrival;
    }

    // home with the bird?
    if (island.type === 'home' && p.hasFlamingo) {
      this.state.winner = p.id;
      this.state.screen = 'gameover';
      arrival.won = true;
      arrival.notes.push('The nest is ready. The Flamingo is home. The dawn is yours.');
      this.log(`${p.name} carried the Flamingo home. The isles remember.`);
      this.persist();
      return arrival;
    }

    // island events by type
    switch (island.type) {
      case 'village':
        arrival.notes.push(island.blurb);
        this.runSpins(arrival, 'good');
        this.postSpinCheck(arrival);
        break;
      case 'desert':
        arrival.notes.push(island.blurb);
        this.runSpins(arrival, 'bad');
        this.postSpinCheck(arrival);
        break;
      case 'shadow':
        arrival.notes.push(island.blurb);
        this.runSpins(arrival, 'shadow');
        this.postSpinCheck(arrival);
        break;
      case 'harbour':
        arrival.notes.push(island.blurb);
        arrival.shop = this.shopStock();
        break;
      case 'war': {
        arrival.notes.push(island.blurb);
        arrival.duel = {
          kind: 'war',
          defender: null,
          stakes: 10,
          intro: 'The warheads circle you, fists out. Rock, paper, scissors — 10 gold on the line.',
        };
        break;
      }
      case 'teleport':
        arrival.notes.push(island.blurb);
        p.teleportNext = true;
        break;
      case 'penguin': {
        arrival.notes.push(island.blurb);
        if (!p.penguinFriend) {
          p.penguinFriend = true;
          arrival.notes.push(
            'One small penguin looks at your boat. Looks at you. Waddles aboard. You have a penguin now — no refunds.',
          );
          this.log(`${p.name} was adopted by a penguin.`);
        } else {
          const g = 5 + this.rng.int(6);
          p.gold += g;
          arrival.notes.push(
            `The colony recognizes your penguin. A parade breaks out. They gift you ${g} gold, fish-scented.`,
          );
          this.log(`${p.name} received a penguin parade.`);
        }
        break;
      }
      default:
        arrival.notes.push(island.blurb);
        break;
    }

    this.afterArrival(arrival);
    return arrival;
  }

  /** move on to the "after" phase unless input is still needed */
  private afterArrival(arrival: Arrival): void {
    if (!arrival.duel && !arrival.won) {
      this.state.phase = 'after';
    }
    this.persist();
  }

  // ------------------------------------------------------------- wheels

  /** spin a wheel (with chains) and apply everything; records go to arrival.spins */
  private runSpins(arrival: Arrival, first: WheelId): void {
    let wheel: WheelId | null = first;
    let chained = 0;

    while (wheel && chained < MAX_CHAINED_SPINS) {
      chained++;
      const record = this.spinOnce(wheel);
      arrival.spins.push(record);
      wheel = this.chainTarget(record.segmentId);
    }

    if (wheel) {
      // the wheel got dizzy
      this.player.gold += 5;
      arrival.notes.push('The wheel wobbles to a stop, dizzy. The villagers hand you 5 gold as an apology.');
    }
  }

  private chainTarget(segmentId: string): WheelId | null {
    if (segmentId === 'spinGood') return 'good';
    if (segmentId === 'spinBad') return 'bad';
    // getting pulled into the shadow realm spins its wheel too, like the original
    if (segmentId === 'shadow' && this.map.islands.some((i) => i.type === 'shadow'))
      return 'shadow';
    return null;
  }

  /** wheel relocations can drop you somewhere eventful */
  private postSpinCheck(arrival: Arrival): void {
    const p = this.player;
    const island = this.currentIsland;
    arrival.island = island;

    if (island.type === 'home' && p.hasFlamingo) {
      this.state.winner = p.id;
      this.state.screen = 'gameover';
      arrival.won = true;
      arrival.notes.push('Of all the currents… this one carried the Flamingo home. You win. Somehow.');
      this.log(`${p.name} was washed home WITH the Flamingo. The isles will sing about this.`);
      return;
    }

    if (island.type === 'war' && !arrival.duel) {
      arrival.duel = {
        kind: 'war',
        defender: null,
        stakes: 10,
        intro: 'The warheads circle you, fists out. Rock, paper, scissors — 10 gold on the line.',
      };
    }
  }

  private spinOnce(wheelId: WheelId): SpinRecord {
    const p = this.player;
    const wheel = WHEELS[wheelId];
    const hits = p.wheelHits[wheelId];

    const weights = wheel.segments.map((s) =>
      Math.max(1, s.weight - (hits[s.id] ?? 0) * REPEAT_PENALTY),
    );
    const idx = this.rng.weighted(weights);
    const segment = wheel.segments[idx];
    hits[segment.id] = (hits[segment.id] ?? 0) + 1;

    const undo: UndoRecord = {
      gold: p.gold,
      items: [...p.items],
      islandId: p.islandId,
      hasFlamingo: p.hasFlamingo,
    };

    const notes = this.applySegment(wheelId, segment.id);
    this.persist();
    return { wheel: wheelId, segmentId: segment.id, label: segment.label, notes, undo };
  }

  private applySegment(wheel: WheelId, segmentId: string): string[] {
    const p = this.player;
    const notes: string[] = [];
    const gain = (n: number) => {
      p.gold += n;
      notes.push(`+${n} gold.`);
    };
    const lose = (n: number) => {
      const real = Math.min(n, p.gold);
      p.gold -= real;
      notes.push(real > 0 ? `−${real} gold.` : 'Your pockets were already empty.');
    };

    switch (segmentId) {
      case 'gold20': gain(20); break;
      case 'gold30': gain(30); break;
      case 'gold50': gain(50); break;
      case 'goldHalf': gain(Math.floor(p.gold / 2)); break;
      case 'pity': gain(1); notes.push('The wheel feels sorry for you.'); break;
      case 'lose10': lose(10); break;
      case 'lose20': lose(20); break;
      case 'lose30': lose(30); break;
      case 'lose50': lose(50); break;
      case 'loseHalf': lose(Math.floor(p.gold / 2)); break;
      case 'gift': {
        const id = this.rng.pick(WHEEL_GIFT_POOL);
        p.items.push(id);
        notes.push(`You receive a ${itemById(id).name}!`);
        break;
      }
      case 'dropItem': {
        if (p.items.length === 0) {
          notes.push('You have nothing to drop. The desert is disappointed.');
        } else {
          const idx = this.rng.int(p.items.length);
          const [dropped] = p.items.splice(idx, 1);
          notes.push(`The heat wins. You drop your ${itemById(dropped).name}.`);
        }
        break;
      }
      case 'shadow': {
        const shadow = this.map.islands.find((i) => i.type === 'shadow');
        if (shadow) {
          p.islandId = shadow.id;
          notes.push('The light drains away. You are in the Shadow Realm.');
          this.log(`${p.name} was pulled into the Shadow Realm.`);
        } else {
          lose(10);
          notes.push('A cold mist passes through you.');
        }
        break;
      }
      case 'warp': {
        const wars = this.map.islands.filter((i) => i.type === 'war');
        if (wars.length > 0) {
          p.islandId = this.rng.pick(wars).id;
          notes.push('The wheel spits you out at a War Island. Drums start.');
          this.log(`${p.name} was dragged to a War Island.`);
        }
        break;
      }
      case 'home': {
        p.islandId = this.map.start;
        notes.push('The current drags your boat all the way back home.');
        this.log(`${p.name} washed up back at the start.`);
        break;
      }
      case 'nothing': notes.push('Nothing happens. Probably.'); break;
      case 'spinGood': notes.push('The wheel points at… another wheel.'); break;
      case 'spinBad': notes.push('The wheel points at… another wheel.'); break;
      default: break;
    }
    void wheel;
    return notes;
  }

  /** Myrrhan's Lucky Coin: undo the last spin chain and spin that wheel again */
  respinLast(lastSpins: SpinRecord[]): Arrival | null {
    const p = this.player;
    if (p.abilityCooldown > 0 || lastSpins.length === 0) return null;

    // rewind every spin of the chain, newest first
    for (let i = lastSpins.length - 1; i >= 0; i--) {
      const u = lastSpins[i].undo;
      p.gold = u.gold;
      p.items = [...u.items];
      p.islandId = u.islandId;
      p.hasFlamingo = u.hasFlamingo;
    }

    p.abilityCooldown = characterById(p.characterId).ability.cooldown;
    this.log(`${p.name} flips the Lucky Coin — fate renegotiated.`);

    const arrivalLike: Arrival = {
      island: this.currentIsland,
      notes: [],
      spins: [],
      duel: null,
      shop: null,
      flamingoSeized: false,
      won: false,
    };
    this.runSpins(arrivalLike, lastSpins[0].wheel);
    this.postSpinCheck(arrivalLike);
    if (arrivalLike.duel) this.state.phase = 'event';
    this.persist();
    return arrivalLike;
  }

  // ------------------------------------------------------------- duels

  resolveDuel(setup: DuelSetup, choice: Rps): DuelResult {
    const p = this.player;
    const options: Rps[] = ['rock', 'paper', 'scissors'];
    const theirs = this.rng.pick(options);

    let outcome: 'win' | 'lose' | 'draw';
    if (p.gripArmed) {
      outcome = 'win';
      p.gripArmed = false;
    } else if (choice === theirs) {
      outcome = 'draw';
    } else if (
      (choice === 'rock' && theirs === 'scissors') ||
      (choice === 'paper' && theirs === 'rock') ||
      (choice === 'scissors' && theirs === 'paper')
    ) {
      outcome = 'win';
    } else {
      outcome = 'lose';
    }

    const result: DuelResult = {
      yours: choice,
      theirs,
      outcome,
      notes: [],
      flamingoStolen: false,
      won: false,
    };

    if (setup.kind === 'war') {
      if (outcome === 'win') {
        p.gold += setup.stakes;
        result.notes.push(`The warheads grumble and pay up. +${setup.stakes} gold.`);
      } else if (outcome === 'lose') {
        const real = Math.min(setup.stakes, p.gold);
        p.gold -= real;
        result.notes.push(`The warheads cheer and shake you down. −${real} gold.`);
      } else {
        result.notes.push('A draw. The warheads respect that, oddly.');
      }
      this.log(`${p.name} ${outcome === 'win' ? 'won' : outcome === 'lose' ? 'lost' : 'drew'} a duel with the warheads.`);
    } else {
      // steal duel vs another player
      const other = this.state.players[setup.defender!];
      if (outcome === 'win') {
        const stolenGold = Math.min(setup.stakes, other.gold);
        other.gold -= stolenGold;
        p.gold += stolenGold;
        result.notes.push(`You win! +${stolenGold} gold from ${other.name}.`);
        if (other.hasFlamingo) {
          other.hasFlamingo = false;
          p.hasFlamingo = true;
          result.flamingoStolen = true;
          result.notes.push('The Flamingo tilts its head… and walks over to YOUR boat.');
          this.log(`${p.name} STOLE the Flamingo from ${other.name}!`);
        } else {
          this.log(`${p.name} beat ${other.name} in a duel.`);
        }
      } else if (outcome === 'lose') {
        const lostGold = Math.min(setup.stakes, p.gold);
        p.gold -= lostGold;
        other.gold += lostGold;
        result.notes.push(`You lose. −${lostGold} gold to ${other.name}.`);
        if (p.hasFlamingo) {
          p.hasFlamingo = false;
          other.hasFlamingo = true;
          result.notes.push(`The Flamingo sighs and follows ${other.name} instead.`);
          this.log(`${other.name} took the Flamingo from ${p.name}!`);
        } else {
          this.log(`${p.name} lost a duel to ${other.name}.`);
        }
      } else {
        result.notes.push('A draw. You both pretend that was intentional.');
        this.log(`${p.name} and ${other.name} drew their duel.`);
      }
    }

    // both duelists stand on the same island — if it's home, whoever holds
    // the bird now has carried (or wrestled) it home
    if (this.currentIsland.type === 'home') {
      const holder = this.state.players.find(
        (q) => q.hasFlamingo && q.islandId === p.islandId,
      );
      if (holder) {
        this.state.winner = holder.id;
        this.state.screen = 'gameover';
        result.won = true;
        result.notes.push(
          holder.id === p.id
            ? 'And you are standing on home ground. The nest is right there.'
            : `${holder.name} snatches the bird — on home ground. The nest was right there.`,
        );
        this.log(`${holder.name} carried the Flamingo home. The isles remember.`);
      }
    }

    this.state.phase = 'after';
    this.persist();
    return result;
  }

  // ------------------------------------------------------------- shop

  private shopStock(): string[] {
    // three distinct items per visit
    const pool = [...SHOP_POOL];
    const stock: string[] = [];
    while (stock.length < 3 && pool.length > 0) {
      const idx = this.rng.int(pool.length);
      stock.push(pool.splice(idx, 1)[0]);
    }
    return stock;
  }

  buy(itemId: string): string | null {
    const p = this.player;
    const item = itemById(itemId);
    if (p.gold < item.price) return null;
    p.gold -= item.price;
    p.items.push(itemId);
    this.log(`${p.name} bought a ${item.name}.`);
    this.persist();
    return `${item.name} added to your bag.`;
  }

  // ------------------------------------------------------------- items & abilities

  /** what's around — for the Red Potion and the Whisper of Leaves */
  senseSurroundings(): Reveal[] {
    const p = this.player;
    return this.exits(p.islandId).map((e) => {
      const island = this.island(e.to);
      return { dir: e.dir, name: island.name, vibe: VIBES[island.type] };
    });
  }

  useItem(itemId: string): { notes: string[]; reveals: Reveal[] } {
    const p = this.player;
    const idx = p.items.indexOf(itemId);
    if (idx === -1) return { notes: ['You do not have that.'], reveals: [] };

    const notes: string[] = [];
    let reveals: Reveal[] = [];

    switch (itemId) {
      case 'redPotion':
        reveals = this.senseSurroundings();
        notes.push('The potion fizzes. For a heartbeat, you can see past the mist — write it down!');
        break;
      case 'bluePotion':
        this.state.extraTurns++;
        notes.push('Cold and electric. You feel like sailing twice today.');
        break;
      case 'trap': {
        this.state.traps[p.islandId] = p.id;
        notes.push(`You hide a trap on ${this.currentIsland.name}. The next visitor will regret it.`);
        break;
      }
      case 'compassFeather': {
        const target = this.state.flamingoSeized
          ? this.state.players.find((q) => q.hasFlamingo)?.islandId
          : this.state.flamingoAt;
        const dir = target ? this.directionToward(p.islandId, target) : null;
        if (!target || p.islandId === target) {
          notes.push('The feather spins in place, confused. It is HERE?');
        } else if (dir) {
          notes.push(`The feather trembles and points ${DIR_LABEL[dir]}.`);
        } else {
          notes.push('The feather droops. No path from here, it seems.');
        }
        break;
      }
      case 'letter': {
        notes.push(this.rng.pick(LETTERS));
        const tucked = 2 + this.rng.int(3);
        p.gold += tucked;
        notes.push(`${tucked} gold was tucked between the pages. History pays.`);
        break;
      }
      case 'penguinWhistle': {
        const roll = this.rng.next();
        if (roll < 0.4) {
          const g = 6 + this.rng.int(7);
          p.gold += g;
          notes.push(`A penguin waddles up and gifts you a shiny pile: +${g} gold.`);
        } else if (roll < 0.7) {
          const g = 1 + this.rng.int(3);
          p.gold += g;
          notes.push(`A penguin appears, drops ${g} gold, and leaves without comment.`);
        } else if (roll < 0.9) {
          p.penguinFriend = true;
          notes.push('A penguin hops onto your boat and refuses to leave. You have a penguin now.');
        } else {
          const stolen = Math.min(3, p.gold);
          p.gold -= stolen;
          notes.push(`The penguin grabs ${stolen} gold and waddles away at incredible speed.`);
        }
        break;
      }
      default:
        notes.push('Nothing happens.');
        break;
    }

    p.items.splice(idx, 1);
    this.log(`${p.name} used a ${itemById(itemId).name}.`);
    this.persist();
    return { notes, reveals };
  }

  /** shortest-path first step from a to b (BFS over two-way graph) */
  private directionToward(from: string, to: string): Dir | null {
    if (from === to) return null;
    const queue: string[] = [from];
    const cameFrom = new Map<string, { prev: string; dir: Dir }>();
    cameFrom.set(from, { prev: '', dir: 'N' });
    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur === to) break;
      for (const e of this.exits(cur)) {
        if (!cameFrom.has(e.to)) {
          cameFrom.set(e.to, { prev: cur, dir: e.dir });
          queue.push(e.to);
        }
      }
    }
    if (!cameFrom.has(to)) return null;
    let cur = to;
    let dir: Dir = 'N';
    while (cameFrom.get(cur)!.prev !== from) {
      const step = cameFrom.get(cur)!;
      if (step.prev === '') return null;
      cur = step.prev;
    }
    dir = cameFrom.get(cur)!.dir;
    return dir;
  }

  /** use the character ability (except Myrrhan's coin, which is respinLast) */
  useAbility(): { notes: string[]; reveals: Reveal[] } {
    const p = this.player;
    const character = characterById(p.characterId);
    if (p.abilityCooldown > 0) return { notes: ['Not ready yet.'], reveals: [] };

    const notes: string[] = [];
    let reveals: Reveal[] = [];

    switch (character.ability.kind) {
      case 'sense':
        reveals = this.senseSurroundings();
        notes.push('Lysander closes his eyes. The leaves whisper back — write it down!');
        break;
      case 'grip':
        p.gripArmed = true;
        notes.push('Kaelen’s arm pulses pink. The next duel is already won.');
        break;
      case 'stormstep':
        p.stormstepArmed = true;
        notes.push('Dravos calls the storm. This turn, the currents obey HIM.');
        break;
      case 'coin':
        return { notes: ['Flip the coin right after a wheel spin to renegotiate fate.'], reveals: [] };
    }

    p.abilityCooldown = character.ability.cooldown;
    this.log(`${p.name} used ${character.ability.name}.`);
    this.persist();
    return { notes, reveals };
  }

  // ------------------------------------------------------------- turn flow

  endTurn(): void {
    const p = this.player;
    if (p.abilityCooldown > 0) p.abilityCooldown--;

    if (this.state.extraTurns > 0) {
      this.state.extraTurns--;
      this.log(`${p.name} sails again! (blue potion)`);
    } else {
      this.state.current = (this.state.current + 1) % this.state.players.length;
      if (this.state.current === 0) this.state.round++;
    }
    this.state.phase = 'review';
    this.persist();
  }
}
