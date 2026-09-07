import { Rng } from './rng';
import type {
  Dir,
  DuelGameId,
  DuelMove,
  EndMode,
  IslandDef,
  MapDef,
  Rps,
  WheelId,
} from './types';
import { OPPOSITE, DIR_LABEL } from './types';
import type { GameState, PlayerState } from './state';
import { emptyStats, saveGame } from './state';
import { mapById } from '../data/maps';
import { characterById } from '../data/characters';
import {
  itemById,
  SHOP_CRATES,
  SHOP_CURIOS,
  SHOP_DEEP_SHELF,
  SHADOW_SHOP,
  WHEEL_GIFT_POOL,
  LETTERS,
} from '../data/items';
import { WHEELS, REPEAT_PENALTY, SHADOW_ESCAPE_STEP } from '../data/wheels';

export type { Rps, DuelMove, DuelGameId } from './types';

// ---------------------------------------------------------------------------
// Outcome types — the engine applies all state changes synchronously and hands
// the UI a "script" describing what happened, so the UI can animate it.
//
// Every spin carries a before AND an after snapshot: "before" powers Myrrha's
// Lucky Coin undo, "after" lets the UI hold the reward back until the wheel has
// actually stopped and been dismissed.
// ---------------------------------------------------------------------------

export interface PlayerSnapshot {
  gold: number;
  items: string[];
  companions: string[];
  islandId: string;
  hasFlamingo: boolean;
  /** whether the bird had been claimed at all when this was taken */
  flamingoSeized: boolean;
}

export interface SpinRecord {
  wheel: WheelId;
  segmentId: string;
  label: string;
  /** narration lines produced by this spin's effect */
  notes: string[];
  /** state before the spin — the Lucky Coin rewinds to this */
  before: PlayerSnapshot;
  /** state after the spin — the UI applies this when the wheel closes */
  after: PlayerSnapshot;
}

export interface DuelSetup {
  /**
   * war   — the island warheads, gold only
   * steal — the Flamingo is on the line: winner takes the bird, loser is pushed away
   * brawl — two captains who simply met: gold (or an item) changes hands, nobody moves
   */
  kind: 'war' | 'steal' | 'brawl';
  gameId: DuelGameId;
  /** player id who forced the duel — always the captain whose turn it is */
  challenger: number;
  /** player id of the defender, or null when fighting the island warheads */
  defender: number | null;
  stakes: number;
  intro: string;
  /** the sea's secret: the target number (tide) or the reef depth (dive) */
  secret: number;
}

export interface DuelResult {
  gameId: DuelGameId;
  challengerMove: DuelMove;
  defenderMove: DuelMove;
  secret: number;
  /** from the challenger's point of view */
  outcome: 'win' | 'lose' | 'draw';
  notes: string[];
  flamingoMoved: boolean;
  /** who got shoved off the island, and where the current spat them out */
  pushed: { playerId: number; name: string; islandId: string } | null;
  won: boolean;
}

/**
 * Two captains on one island and no Flamingo between them. The arriving captain
 * decides whether that is a fight or an opportunity.
 */
export interface Encounter {
  otherId: number;
  otherName: string;
  /** they already have a pact — the offer becomes "share" or "break it" */
  allied: boolean;
  intro: string;
}

export interface ShopStock {
  /** the shadow fishermen, who sell passage and nothing else */
  shadow?: boolean;
  /** everyday gear on the pier */
  crates: string[];
  /** the one expensive thing behind the counter (not always there) */
  deepShelf: string | null;
  /** the curio stall next door */
  curios: string[];
}

export interface Travel {
  from: string;
  to: string;
  /** null when the whirlpool picked for you */
  dir: Dir | null;
}

export interface Arrival {
  island: IslandDef;
  travel: Travel | null;
  /** narration lines to show before anything else */
  notes: string[];
  /**
   * Lines produced by whatever the wheels did to you. Kept separate from
   * `notes` because the engine resolves the whole arrival up front — feeding
   * these early would spoil the spin before it happens.
   */
  postNotes: string[];
  /** wheel spins to animate, in order */
  spins: SpinRecord[];
  /** a duel needs player input before the turn can continue */
  duel: DuelSetup | null;
  /** you bumped into another captain: fight them, or don't */
  encounter: Encounter | null;
  /** harbour stock, null when not shopping */
  shop: ShopStock | null;
  /**
   * The Flamingo is standing right here, in plain sight, and has not been
   * picked up yet. The player has to actually reach out and take it.
   */
  flamingoHere: boolean;
  /** something is hiding in this island's artwork, and nobody has spotted it */
  petHere: boolean;
  /** you are in the dark and may spin again instead of sailing */
  canShadowSpin: boolean;
  /** somebody's painted driftwood got you */
  decoy: boolean;
  won: boolean;
}

export interface Reveal {
  dir: Dir;
  name: string;
  vibe: string;
  /** 1 = next door, 2 = one island further along the same heading */
  depth: number;
}

/** what an ally saw when your potion went off on their boat too */
export interface SharedSight {
  name: string;
  reveals: Reveal[];
}

export interface ItemUse {
  notes: string[];
  reveals: Reveal[];
  /** allies who got a look at their own surroundings out of it */
  shared: SharedSight[];
}

export interface TurnStart {
  notes: string[];
  reveals: Reveal[];
  gold: number;
}

export interface FlamingoHint {
  active: boolean;
  /** the shortest headings toward the carrier */
  dirs: Dir[];
  /** the carrier is standing right here */
  here: boolean;
  carrierName: string;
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

// Nobody wants to read "−10 gold." forty times in an evening. Especially not
// when the joke writes itself: you had nothing to lose in the first place.

const GAIN_QUIPS = [
  'You count it twice, just to be sure.',
  'You do not ask where it came from.',
  'It goes straight into the boot. That is where it lives now.',
  'Somewhere, a fisherman feels vaguely poorer and cannot say why.',
  'You try to look like this happens to you all the time.',
];

const LOSS_QUIPS = [
  'You take it well. Outwardly.',
  'You explain, at length, that this was part of the plan.',
  'The wheel does not apologise. The wheel never apologises.',
  'You hear coins land somewhere behind you and decide not to look.',
  'That was going to be a hat.',
];

const SCRAPED_QUIPS = [
  'That was everything. Every last coin. The wheel scrapes the bottom of the purse and looks disappointed.',
  'It takes the lot and turns the purse inside out to check.',
  'Gone. All of it. You shake the purse and one moth comes out.',
];

const BROKE_QUIPS = [
  'The wheel reaches into your purse, finds nothing, and looks genuinely offended.',
  'You have no gold. The wheel pauses, recalculates, and takes nothing from nothing.',
  'It tries to rob you. You show it the empty purse. There is an awkward silence.',
  'Nothing happens, because you own nothing. Being broke has, for one moment, paid off.',
  'You cannot lose what you never had. Small mercies, mostly small.',
];

const NOTHING_TO_DROP_QUIPS = [
  'The heat tries to shake something out of your bag. Your bag is empty. The desert is disappointed in both of you.',
  'You brace for the loss. Nothing falls out. You own literally nothing. The dunes seem embarrassed.',
  'The wind rifles through your belongings, finds a boot and some lint, and puts them back.',
];

/** companions that can be found hiding in an island's artwork */
const HIDEABLE_COMPANIONS = ['chartParrot', 'luckyCrab', 'shipCat'];

const MAX_CHAINED_SPINS = 4;
const DUEL_GAME_IDS: DuelGameId[] = ['rps', 'tide', 'dive'];
const STARTING_GOLD = 12;

/** what the island warheads will put up */
export const WAR_STAKES = 8;
/** what changes hands when two captains settle it themselves */
export const BRAWL_STAKES = 10;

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
    endMode: EndMode = 'home',
  ): Game {
    const seed = Date.now() % 2147483647;
    const rng = new Rng(seed);
    const map = mapById(mapId);

    const flamingoAt = rng.pick(map.flamingoCandidates);
    // one island is hiding an animal in its scenery; which animal is a surprise
    const hidden = rng.pick(HIDEABLE_COMPANIONS);

    const spawnPool = map.randomSpawn
      ? map.islands.filter((i) => i.type === 'simple' && i.id !== flamingoAt)
      : null;

    const mkWheelHits = () => ({ good: {}, bad: {}, shadow: {} });

    const playerStates: PlayerState[] = players.map((p, idx) => ({
      id: idx,
      name: p.name,
      characterId: p.characterId,
      gold: STARTING_GOLD,
      items: [],
      companions: [],
      cosmetics: [],
      allies: [],
      extraTurns: 0,
      islandId: spawnPool ? rng.pick(spawnPool).id : map.start,
      abilityCooldown: 0,
      gripArmed: false,
      stormstepArmed: false,
      teleportNext: false,
      compassArmed: false,
      shadowSpins: 0,
      hasFlamingo: false,
      stats: emptyStats(),
      wheelHits: mkWheelHits(),
    }));

    const state: GameState = {
      screen: 'game',
      mapId,
      endMode,
      secretPet: { islandId: map.secretIsland, companionId: hidden, foundBy: null },
      flamingoAt,
      flamingoSeized: false,
      players: playerStates,
      current: 0,
      round: 1,
      phase: 'review',
      turnStarted: false,
      hazards: {},
      rngState: rng.state,
      seed,
      winner: null,
      log: ['The voyage begins. Somewhere out there, the Flamingo is waiting.'],
    };

    const game = new Game(state);
    for (const p of state.players) p.stats.islandsSeen.push(p.islandId);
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

  private snapshot(p: PlayerState): PlayerSnapshot {
    return {
      gold: p.gold,
      items: [...p.items],
      companions: [...p.companions],
      islandId: p.islandId,
      hasFlamingo: p.hasFlamingo,
      flamingoSeized: this.state.flamingoSeized,
    };
  }

  /** every gold loss in the game funnels through here, so the crab always counts */
  private takeGold(p: PlayerState, amount: number): number {
    let wanted = amount;
    if (p.companions.includes('luckyCrab')) wanted = Math.floor(wanted / 2);
    const real = Math.max(0, Math.min(wanted, p.gold));
    p.gold -= real;
    p.stats.goldLost += real;
    return real;
  }

  /** …and every gain funnels through here, so the ending can total it up */
  private giveGold(p: PlayerState, amount: number): number {
    const real = Math.max(0, Math.floor(amount));
    p.gold += real;
    p.stats.goldEarned += real;
    return real;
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
    const from = p.islandId;
    let destination: string;
    let realDir: Dir | null = dir;

    if (p.teleportNext) {
      // the whirlpool decides
      const pool = this.map.islands.filter((i) => i.id !== p.islandId && i.type !== 'teleport');
      destination = this.rng.pick(pool).id;
      p.teleportNext = false;
      realDir = null;
    } else {
      const exit = this.exits(p.islandId, p.stormstepArmed).find((e) => e.dir === dir);
      if (!exit) throw new Error(`No exit ${dir} from ${p.islandId}`);
      destination = exit.to;
      // sailing this way is only legal because the storm (or a green potion)
      // is currently holding the current open
      const againstTheTide =
        p.stormstepArmed &&
        !this.exits(p.islandId).some((e) => e.dir === dir && e.to === destination);
      if (againstTheTide) p.stats.currentsBroken++;
    }

    p.stormstepArmed = false;
    this.state.phase = 'event';
    const arrival = this.arriveAt(destination);
    arrival.travel = { from, to: destination, dir: realDir };
    return arrival;
  }

  /** everything that happens when the current player lands somewhere */
  private arriveAt(islandId: string): Arrival {
    const p = this.player;
    p.islandId = islandId;
    if (!p.stats.islandsSeen.includes(islandId)) p.stats.islandsSeen.push(islandId);
    const island = this.island(islandId);
    // out of the dark and back into the world: the tally starts again if you
    // are ever unlucky enough to be dragged down here twice
    if (!island.sealed) p.shadowSpins = 0;

    const arrival: Arrival = {
      island,
      travel: null,
      notes: [],
      postNotes: [],
      spins: [],
      duel: null,
      encounter: null,
      shop: null,
      flamingoHere: false,
      petHere: false,
      canShadowSpin: false,
      decoy: false,
      won: false,
    };

    this.log(`${p.name} sails to ${island.name}.`);

    // something somebody left lying around?
    const hazard = this.state.hazards[islandId];
    if (hazard && hazard.owner !== p.id) {
      const owner = this.state.players[hazard.owner];
      if (p.allies.includes(owner.id)) {
        delete this.state.hazards[islandId];
        arrival.notes.push(
          `${owner.name} left ${hazard.kind === 'trap' ? 'a trap' : 'a painted bird'} here — and then remembered the pact. They wave you around it.`,
        );
      } else if (p.companions.includes('shipCat')) {
        delete this.state.hazards[islandId];
        arrival.notes.push(
          hazard.kind === 'trap'
            ? `Your ship cat stalks ashore first, springs ${owner.name}'s trap with one paw, and eats the bait.`
            : `Your ship cat sniffs the "Flamingo", declares it driftwood, and knocks ${owner.name}'s decoy into the sea.`,
        );
        this.log(`${p.name}'s ship cat found ${owner.name}'s ${hazard.kind}.`);
      } else if (hazard.kind === 'trap') {
        delete this.state.hazards[islandId];
        const stolen = this.takeGold(p, 8);
        this.giveGold(owner, stolen);
        owner.stats.hazardsSprung++;
        arrival.notes.push(
          stolen === 0
            ? `A trap snaps shut! It is ${owner.name}'s. It goes through your purse, finds nothing, and holds onto your ankle out of spite. You lose the island event and nothing else.`
            : `A trap snaps shut! ${owner.name}'s trap eats your island event and ${stolen} gold.`,
        );
        this.log(`${p.name} stepped into ${owner.name}'s trap.`);
        this.afterArrival(arrival);
        return arrival;
      } else {
        delete this.state.hazards[islandId];
        const cost = this.takeGold(p, 5);
        owner.stats.hazardsSprung++;
        arrival.decoy = true;
        arrival.notes.push(
          'Painted driftwood. A beak nailed on crooked. Somewhere, someone is laughing at you.',
          cost === 0
            ? 'You would pay good money for nobody to have seen that. You do not have good money. You have no money at all.'
            : `You lose your island event and ${cost} gold pretending that never happened.`,
        );
        this.log(`${p.name} fell for ${owner.name}'s decoy flamingo.`);
        this.afterArrival(arrival);
        return arrival;
      }
    }

    // the flamingo — visible, unbothered, and entirely unwilling to come to you
    if (!this.state.flamingoSeized && islandId === this.state.flamingoAt) {
      arrival.flamingoHere = true;
      arrival.notes.push(
        'The reeds part. Standing in the shallows, ankle-deep and completely unbothered:',
        'THE FLAMINGO OF DAWN.',
        'It looks at you the way a cat looks at a closed door. It is not going to come to you.',
      );
      this.log(`${p.name} has found the Flamingo at ${island.name}!`);
    }

    // something alive in the scenery, if nobody has spotted it yet
    if (this.state.secretPet.islandId === islandId && this.state.secretPet.foundBy === null) {
      arrival.petHere = true;
    }

    // meeting the carrier (either way round) means a fight — no pact survives the bird
    const here = this.state.players.filter((q) => q.id !== p.id && q.islandId === islandId);
    const carrierHere = here.find((q) => q.hasFlamingo);

    // ...except at home. Everyone casts off from here, and the old rule of the
    // isles is that nobody draws on anybody within sight of the nest.
    if (island.type === 'home' && here.length > 0) {
      arrival.notes.push(
        here.length === 1
          ? `${here[0].name} is here too. Nobody starts anything within sight of the nest — that is the one rule everybody keeps.`
          : 'The others are here too. Nobody starts anything within sight of the nest.',
      );
    }

    // everything below is off the table on neutral ground
    if (island.type !== 'home') {
      if (p.hasFlamingo && here.length > 0) {
        const challenger = this.rng.pick(here);
        arrival.notes.push(...this.dissolvePact(p, challenger, true));
        arrival.duel = this.makeDuel(
          'steal',
          challenger.id,
          `${challenger.name} was waiting for you. The Flamingo watches, unimpressed.`,
        );
        this.persist();
        return arrival;
      }
      if (carrierHere) {
        arrival.notes.push(...this.dissolvePact(p, carrierHere, true));
        arrival.duel = this.makeDuel(
          'steal',
          carrierHere.id,
          `You caught up with ${carrierHere.name} — and the Flamingo.`,
        );
        this.persist();
        return arrival;
      }

      // Just two captains and an island. Sort each other out first; the island
      // itself waits its turn and is resolved by resumeArrival().
      //
      // Unless the bird is standing right there unclaimed — then nobody is in
      // the mood for diplomacy. Whoever's turn it is reaches for it, and the
      // other captain gets their answer next turn, as a duel.
      if (here.length > 0 && !arrival.flamingoHere) {
        const other = this.rng.pick(here);
        const allied = p.allies.includes(other.id);
        arrival.encounter = {
          otherId: other.id,
          otherName: other.name,
          allied,
          intro: allied
            ? `${other.name} is already ashore, and waves you in. You have a pact.`
            : `${other.name} is already ashore. Their hand is somewhere near their belt.`,
        };
        this.log(`${p.name} ran into ${other.name} on ${island.name}.`);
        this.persist();
        return arrival;
      }
    }


    // home with the bird?
    if (island.type === 'home' && p.hasFlamingo) {
      this.declareWinner(p, arrival, 'The nest is ready. The Flamingo is home. The dawn is yours.');
      this.persist();
      return arrival;
    }

    this.runIslandEvent(arrival);
    this.afterArrival(arrival);
    return arrival;
  }

  /**
   * The island's own reaction to you. Split out because an encounter puts it on
   * hold: you deal with the other captain first, then the island gets its turn
   * (see resumeArrival).
   */
  private runIslandEvent(arrival: Arrival): void {
    const p = this.player;
    const island = arrival.island;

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
      case 'war':
        arrival.notes.push(island.blurb);
        arrival.duel = this.makeDuel('war', null, 'The warheads circle you, fists out.');
        break;
      case 'teleport':
        arrival.notes.push(island.blurb);
        p.teleportNext = true;
        break;
      case 'simple': {
        arrival.notes.push(island.blurb);
        const hint = this.quietIslandHint();
        if (hint) arrival.notes.push(hint);
        break;
      }
      case 'penguin': {
        arrival.notes.push(island.blurb);
        if (!p.companions.includes('penguin')) {
          p.companions.push('penguin');
          arrival.notes.push(
            'One small penguin looks at your boat. Looks at you. Waddles aboard. You have a penguin now — no refunds.',
            'It fishes while you sail: +1 gold at the start of every turn.',
          );
          this.log(`${p.name} was adopted by a penguin.`);
        } else {
          const g = 3 + this.rng.int(4);
          this.giveGold(p, g);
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
  }

  /**
   * Whatever the island wanted to do before you bumped into another captain.
   * Called by the UI once the meeting is over — nobody loses their harbour or
   * their fortune wheel just because a rival happened to be standing there.
   */
  resumeArrival(): Arrival {
    const arrival: Arrival = {
      island: this.currentIsland,
      travel: null,
      notes: [],
      postNotes: [],
      spins: [],
      duel: null,
      encounter: null,
      shop: null,
      flamingoHere: false,
      petHere: false,
      canShadowSpin: false,
      decoy: false,
      won: false,
    };
    this.runIslandEvent(arrival);
    this.afterArrival(arrival);
    return arrival;
  }

  /**
   * The quiet islands are otherwise dead air, so they whisper. Sometimes a
   * heading, sometimes only how warm the trail is, sometimes pure nonsense.
   */
  private quietIslandHint(): string | null {
    const p = this.player;
    const target = this.state.flamingoSeized
      ? this.state.players.find((q) => q.hasFlamingo)?.islandId
      : this.state.flamingoAt;
    if (!target || target === p.islandId) return null;

    const roll = this.rng.next();
    if (roll < 0.45) {
      const heading = this.directionToward(p.islandId, target);
      if (heading) {
        return this.rng.pick([
          `Every gull on the rock is facing ${DIR_LABEL[heading]}. That is probably nothing.`,
          `The reeds all lean ${DIR_LABEL[heading]}, and there is no wind.`,
          `A single pink feather is caught in the grass, pointing ${DIR_LABEL[heading]}.`,
          `The sand is scuffed with long thin footprints, heading ${DIR_LABEL[heading]}.`,
        ]);
      }
    }
    if (roll < 0.8) {
      const hops = this.distance(p.islandId, target);
      if (!Number.isFinite(hops)) return 'The air here smells of absolutely nothing. Not even salt.';
      if (hops <= 1) return 'The whole island smells of dawn. You are extremely close. Suspiciously close.';
      if (hops <= 2) return 'Something pink has been through here recently. The air still feels warm.';
      if (hops <= 4) return 'You catch the faintest smell of dawn on the wind. Faint, but there.';
      return 'Nothing but cold salt out here. Whatever you are looking for, it is a long way off.';
    }
    return this.rng.pick([
      'A crab watches you cross the whole beach and offers no help whatsoever.',
      'Someone has stacked forty stones into a tower here. There is no note.',
      'You find a boot. One boot. You put it back exactly where it was.',
      'The wind makes a noise here that sounds almost like a word. Almost.',
      'Nothing happens on this island. It is very good at that.',
    ]);
  }

  /** move on to the "after" phase unless input is still needed */
  private afterArrival(arrival: Arrival): void {
    arrival.canShadowSpin = this.currentIsland.type === 'shadow' && this.state.winner === null;
    if (!arrival.duel && !arrival.won) {
      this.state.phase = 'after';
    }
    this.persist();
  }

  private declareWinner(p: PlayerState, arrival: Arrival, note: string, late = false): void {
    this.state.winner = p.id;
    this.state.screen = 'gameover';
    arrival.won = true;
    (late ? arrival.postNotes : arrival.notes).push(note);
    this.log(`${p.name} carried the Flamingo home. The isles remember.`);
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
      this.giveGold(this.player, 3);
      arrival.postNotes.push(
        'The wheel wobbles to a stop, dizzy. The villagers hand you 3 gold as an apology.',
      );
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
      this.declareWinner(
        p,
        arrival,
        'Of all the currents… this one carried the Flamingo home. You win. Somehow.',
        true,
      );
      return;
    }

    if (island.type === 'war' && !arrival.duel) {
      arrival.duel = this.makeDuel('war', null, 'The warheads circle you, fists out.');
    }

    // the currents can also dump you straight onto the bird
    if (!this.state.flamingoSeized && p.islandId === this.state.flamingoAt) {
      arrival.flamingoHere = true;
      arrival.postNotes.push(
        'The water spits you out somewhere pink and very quiet. Something tall is standing in the shallows,',
        'looking at you as though you are late.',
      );
    }
  }

  private spinOnce(wheelId: WheelId): SpinRecord {
    const p = this.player;
    const wheel = WHEELS[wheelId];
    const hits = p.wheelHits[wheelId];

    const weights = wheel.segments.map((s) => {
      // The dark is a pocket of the map with no current out of it, so the
      // Shadow Wheel is the escape hatch: every spin you take down here makes
      // the door likelier to open. Sooner or later it gets bored of you.
      if (s.id === 'escape') return s.weight + p.shadowSpins * SHADOW_ESCAPE_STEP;
      return Math.max(1, s.weight - (hits[s.id] ?? 0) * REPEAT_PENALTY);
    });
    const idx = this.rng.weighted(weights);
    const segment = wheel.segments[idx];
    hits[segment.id] = (hits[segment.id] ?? 0) + 1;

    p.stats.spins++;
    if (wheelId === 'shadow') p.shadowSpins++;
    const before = this.snapshot(p);
    const notes = this.applySegment(segment.id);
    const after = this.snapshot(p);
    this.persist();

    return { wheel: wheelId, segmentId: segment.id, label: segment.label, notes, before, after };
  }

  private applySegment(segmentId: string): string[] {
    const p = this.player;
    const notes: string[] = [];
    const gain = (n: number) => {
      this.giveGold(p, n);
      notes.push(`+${n} gold. ${this.rng.pick(GAIN_QUIPS)}`);
    };
    const lose = (n: number) => {
      const had = p.gold;
      const real = this.takeGold(p, n);
      if (real === 0) {
        notes.push(this.rng.pick(BROKE_QUIPS));
      } else if (real < n && p.gold === 0) {
        notes.push(`−${real} gold. ${this.rng.pick(SCRAPED_QUIPS)}`);
      } else if (p.companions.includes('luckyCrab') && real < n) {
        notes.push(`−${real} gold. The crab clamps down on the rest and refuses to discuss it.`);
      } else {
        notes.push(`−${real} gold. ${this.rng.pick(LOSS_QUIPS)}`);
      }
      void had;
    };

    switch (segmentId) {
      case 'gold6': gain(6); break;
      case 'gold10': gain(10); break;
      case 'gold18': gain(18); break;
      case 'goldHalf': gain(Math.floor(p.gold / 2)); break;
      case 'pity': gain(1); notes.push('The wheel feels sorry for you.'); break;
      case 'lose4': lose(4); break;
      case 'lose6': lose(6); break;
      case 'lose8': lose(8); break;
      case 'lose10': lose(10); break;
      case 'lose12': lose(12); break;
      case 'lose18': lose(18); break;
      case 'loseHalf': lose(Math.floor(p.gold / 2)); break;
      case 'gift': {
        const id = this.rng.pick(WHEEL_GIFT_POOL);
        p.items.push(id);
        notes.push(`You receive a ${itemById(id).name}!`);
        break;
      }
      case 'dropItem': {
        if (p.items.length === 0) {
          notes.push(this.rng.pick(NOTHING_TO_DROP_QUIPS));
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
          lose(6);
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
      case 'escape': {
        const pool = this.map.islands.filter((i) => !i.sealed && i.type !== 'teleport');
        if (pool.length > 0) {
          p.islandId = this.rng.pick(pool).id;
          p.shadowSpins = 0;
          notes.push(
            'Something in the dark loses interest in you. A seam of grey light opens, the water tilts,',
            'and you are somewhere else entirely. You do not look back.',
          );
          this.log(`${p.name} slipped out of the Shadow Realm.`);
        }
        break;
      }
      case 'shadowCoin': {
        this.giveGold(p, 6);
        notes.push(
          '+6 gold. Something cold presses coins into your hand and does not explain why.',
          'The shadow fishermen take coins. That is the only reason this is happening.',
        );
        break;
      }
      case 'nothing': notes.push('Nothing happens. Probably.'); break;
      case 'spinGood': notes.push('The wheel points at… another wheel.'); break;
      case 'spinBad': notes.push('The wheel points at… another wheel.'); break;
      default: break;
    }
    return notes;
  }

  /**
   * Myrrha's Lucky Coin: re-spin the LAST wheel only.
   *
   * A wheel can hand you to another wheel, so one turn may be a whole chain.
   * The coin argues with the wheel that actually landed on you — the one whose
   * result you are looking at — and leaves the rest of the chain standing.
   */
  respinLast(lastSpins: SpinRecord[]): Arrival | null {
    const p = this.player;
    if (p.abilityCooldown > 0 || lastSpins.length === 0) return null;

    const last = lastSpins[lastSpins.length - 1];

    // The coin renegotiates what the WHEEL did, not what you did. If the bird
    // has been picked up since the spin — a current can drop you straight onto
    // it — rewinding would un-find the Flamingo and leave it claimed by nobody.
    // Fate does not get to take that back.
    if (this.state.flamingoSeized !== last.before.flamingoSeized) return null;

    // rewind only that last spin, not the whole chain that led to it
    const start = last.before;
    p.gold = start.gold;
    p.items = [...start.items];
    p.companions = [...start.companions];
    p.islandId = start.islandId;
    p.hasFlamingo = start.hasFlamingo;

    p.abilityCooldown = characterById(p.characterId).ability.cooldown;
    p.stats.respins++;
    this.log(`${p.name} flips the Lucky Coin — fate renegotiated.`);

    const arrivalLike: Arrival = {
      island: this.currentIsland,
      travel: null,
      notes: [],
      postNotes: [],
      spins: [],
      duel: null,
      encounter: null,
      shop: null,
      flamingoHere: false,
      petHere: false,
      canShadowSpin: false,
      decoy: false,
      won: false,
    };
    this.runSpins(arrivalLike, last.wheel);
    this.postSpinCheck(arrivalLike);
    if (arrivalLike.duel) this.state.phase = 'event';
    this.persist();
    return arrivalLike;
  }

  // ------------------------------------------------------------- duels

  private makeDuel(
    kind: 'war' | 'steal' | 'brawl',
    defender: number | null,
    intro: string,
  ): DuelSetup {
    const gameId = this.rng.pick(DUEL_GAME_IDS);
    const secret =
      gameId === 'tide' ? 1 + this.rng.int(20) : gameId === 'dive' ? 3 + this.rng.int(8) : 0;
    return {
      kind,
      gameId,
      challenger: this.state.current,
      defender,
      stakes: kind === 'war' ? WAR_STAKES : BRAWL_STAKES,
      intro,
      secret,
    };
  }

  /** what the warheads throw — they are not clever, but they are enthusiastic */
  npcMove(setup: DuelSetup): DuelMove {
    switch (setup.gameId) {
      case 'rps':
        return { kind: 'rps', value: this.rng.pick<Rps>(['rock', 'paper', 'scissors']) };
      case 'tide':
        return { kind: 'number', value: 1 + this.rng.int(20) };
      case 'dive':
      default:
        return { kind: 'number', value: 2 + this.rng.int(8) };
    }
  }

  /** who won the little game itself, before abilities and stakes get involved */
  private judge(setup: DuelSetup, a: DuelMove, b: DuelMove): 'a' | 'b' | 'draw' {
    if (setup.gameId === 'rps') {
      const x = a.kind === 'rps' ? a.value : 'rock';
      const y = b.kind === 'rps' ? b.value : 'rock';
      if (x === y) return 'draw';
      const beats: Record<Rps, Rps> = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
      return beats[x] === y ? 'a' : 'b';
    }

    const x = a.kind === 'number' ? a.value : 0;
    const y = b.kind === 'number' ? b.value : 0;

    if (setup.gameId === 'tide') {
      const da = Math.abs(x - setup.secret);
      const db = Math.abs(y - setup.secret);
      if (da === db) return 'draw';
      return da < db ? 'a' : 'b';
    }

    // dive: past the reef and you surface with nothing
    const aBust = x > setup.secret;
    const bBust = y > setup.secret;
    if (aBust && bBust) return 'draw';
    if (aBust) return 'b';
    if (bBust) return 'a';
    if (x === y) return 'draw';
    return x > y ? 'a' : 'b';
  }

  /**
   * Settle a duel. `defenderMove` is omitted for war islands (the warheads
   * throw for themselves); steal duels are hot-seat, so both captains have
   * already chosen in secret by the time this is called.
   */
  resolveDuel(setup: DuelSetup, challengerMove: DuelMove, defenderMove?: DuelMove): DuelResult {
    const p = this.state.players[setup.challenger];
    const other = setup.defender !== null ? this.state.players[setup.defender] : null;
    const theirs = defenderMove ?? this.npcMove(setup);

    let outcome = ((): 'win' | 'lose' | 'draw' => {
      const verdict = this.judge(setup, challengerMove, theirs);
      return verdict === 'a' ? 'win' : verdict === 'b' ? 'lose' : 'draw';
    })();

    const result: DuelResult = {
      gameId: setup.gameId,
      challengerMove,
      defenderMove: theirs,
      secret: setup.secret,
      outcome,
      notes: [],
      flamingoMoved: false,
      pushed: null,
      won: false,
    };

    // the cursed arm does not care what anybody threw
    if (p.gripArmed) {
      p.gripArmed = false;
      p.stats.gripWins++;
      if (outcome !== 'win') {
        outcome = 'win';
        result.notes.push('Kaelen’s arm flares pink and simply rewrites the result.');
      } else {
        result.notes.push('The cursed arm relaxes. You had that one anyway.');
      }
    } else if (other?.gripArmed) {
      other.gripArmed = false;
      other.stats.gripWins++;
      if (outcome !== 'lose') {
        outcome = 'lose';
        result.notes.push(`${other.name}’s cursed arm flares pink and rewrites the result.`);
      }
    }
    result.outcome = outcome;

    if (setup.kind === 'war') {
      if (outcome === 'win') {
        this.giveGold(p, setup.stakes);
        p.stats.duelsWon++;
        result.notes.push(`The warheads grumble and pay up. +${setup.stakes} gold.`);
      } else if (outcome === 'lose') {
        p.stats.duelsLost++;
        const real = this.takeGold(p, setup.stakes);
        result.notes.push(
          real === 0
            ? 'The warheads cheer, turn you upside down, and shake. Nothing falls out. They lose interest immediately.'
            : `The warheads cheer and shake you down. −${real} gold.`,
        );
      } else {
        result.notes.push('A draw. The warheads respect that, oddly.');
      }
      this.log(
        `${p.name} ${outcome === 'win' ? 'won' : outcome === 'lose' ? 'lost' : 'drew'} a duel with the warheads.`,
      );
    } else if (setup.kind === 'brawl' && other) {
      // no bird, no shoving — just pride and pocket money
      const winner = outcome === 'win' ? p : outcome === 'lose' ? other : null;
      const loser = outcome === 'win' ? other : outcome === 'lose' ? p : null;

      if (winner && loser) {
        winner.stats.duelsWon++;
        loser.stats.duelsLost++;
        if (loser.gold > 0) {
          const moved = this.takeGold(loser, setup.stakes);
          this.giveGold(winner, moved);
          result.notes.push(
            winner.id === p.id
              ? `You win the scuffle. +${moved} gold from ${other.name}.`
              : `You lose the scuffle. −${moved} gold to ${other.name}.`,
          );
        } else if (loser.items.length > 0) {
          const idx = this.rng.int(loser.items.length);
          const [taken] = loser.items.splice(idx, 1);
          winner.items.push(taken);
          result.notes.push(
            `${loser.name} has no gold left, so the ${itemById(taken).name} changes hands instead.`,
          );
          this.log(`${winner.name} took ${loser.name}'s ${itemById(taken).name}.`);
        } else {
          result.notes.push(
            `${loser.name} has nothing at all to take. ${winner.name} settles for the moral victory.`,
          );
        }
        result.notes.push('Nobody goes anywhere. You just have to share the island now.');
        this.log(`${winner.name} beat ${loser.name} in a scuffle.`);
      } else {
        result.notes.push('A draw. You both look at the sand and agree it never happened.');
        this.log(`${p.name} and ${other.name} scuffled to a draw.`);
      }
    } else if (other) {
      const winner = outcome === 'win' ? p : outcome === 'lose' ? other : null;
      const loser = outcome === 'win' ? other : outcome === 'lose' ? p : null;

      if (winner && loser) {
        const moved = this.takeGold(loser, setup.stakes);
        this.giveGold(winner, moved);
        result.notes.push(
          winner.id === p.id
            ? `You win! +${moved} gold from ${other.name}.`
            : `You lose. −${moved} gold to ${other.name}.`,
        );
        winner.stats.duelsWon++;
        loser.stats.duelsLost++;

        const shieldIdx = loser.items.indexOf('barnacleShield');
        if (shieldIdx !== -1) {
          loser.items.splice(shieldIdx, 1);
          result.notes.push(
            `${loser.name} braces behind the Barnacle Shield — nothing else moves. The shield does not survive it.`,
          );
          this.log(`${loser.name}'s Barnacle Shield absorbed the duel.`);
        } else {
          if (loser.hasFlamingo) {
            loser.hasFlamingo = false;
            winner.hasFlamingo = true;
            winner.stats.flamingoGrabs++;
            loser.stats.flamingoLosses++;
            result.flamingoMoved = true;
            result.notes.push(
              winner.id === p.id
                ? 'The Flamingo tilts its head… and walks over to YOUR boat.'
                : `The Flamingo sighs and follows ${other.name} instead.`,
            );
            this.log(`${winner.name} took the Flamingo from ${loser.name}!`);
          }
          const pushedTo = this.pushToNeighbour(loser);
          if (pushedTo) {
            result.pushed = {
              playerId: loser.id,
              name: loser.name,
              islandId: pushedTo,
            };
            result.notes.push(
              `${loser.id === p.id ? 'You are' : `${loser.name} is`} shoved back into the boat and the current does the rest — ${this.island(pushedTo).name}.`,
            );
            this.log(`${loser.name} was pushed to ${this.island(pushedTo).name}.`);
          } else {
            result.notes.push(`${loser.name} has nowhere to be pushed. Awkward for everyone.`);
          }
        }
        this.log(`${winner.name} beat ${loser.name} in a duel.`);
      } else {
        result.notes.push('A draw. You both pretend that was intentional, and nobody moves.');
        this.log(`${p.name} and ${other.name} drew their duel.`);
      }
    }

    // whoever holds the bird may now be standing on home ground
    const holder = this.state.players.find(
      (q) => q.hasFlamingo && this.island(q.islandId).type === 'home',
    );
    if (holder && this.state.winner === null) {
      this.state.winner = holder.id;
      this.state.screen = 'gameover';
      result.won = true;
      result.notes.push(
        holder.id === p.id
          ? 'And you are standing on home ground. The nest is right there.'
          : `${holder.name} lands on home ground holding the bird. The nest was right there.`,
      );
      this.log(`${holder.name} carried the Flamingo home. The isles remember.`);
    }

    this.state.phase = 'after';
    this.persist();
    return result;
  }

  // ------------------------------------------------------------- picking things up

  /** is the bird standing on this island, still unclaimed? */
  flamingoIsHere(): boolean {
    return !this.state.flamingoSeized && this.player.islandId === this.state.flamingoAt;
  }

  /** the hidden animal on this island, if nobody has spotted it yet */
  hiddenPetHere(): string | null {
    const s = this.state.secretPet;
    if (s.foundBy !== null) return null;
    return s.islandId === this.player.islandId ? s.companionId : null;
  }

  /**
   * Actually take the bird. Deliberately a player action rather than something
   * that happens on arrival — the whole point is that you have to spot it.
   */
  takeFlamingo(): { notes: string[]; won: boolean } {
    if (!this.flamingoIsHere()) return { notes: [], won: false };
    const p = this.player;
    this.state.flamingoSeized = true;
    p.hasFlamingo = true;
    p.stats.flamingoGrabs++;

    const notes = [
      `It studies ${p.name} for a long moment… and then walks over and stands beside your boat.`,
    ];
    this.log(`${p.name} SEIZED THE FLAMINGO at ${this.currentIsland.name}!`);

    let won = false;
    if (this.state.endMode === 'find') {
      this.state.winner = p.id;
      this.state.screen = 'gameover';
      won = true;
      notes.push('And that is that. The Flamingo of Dawn has chosen, and the voyage is over.');
      this.log(`${p.name} found the Flamingo first. The voyage ends there.`);
    } else {
      notes.push(
        'Every other compass in the archipelago swings pink. They all know where you are now.',
        'Carry it home. Watch your back.',
      );
      this.log('Every other compass now burns pink. The hunt is on.');
    }
    this.persist();
    return { notes, won };
  }

  /** you spotted something alive in the scenery and it is yours now */
  adoptHiddenPet(): string[] {
    const id = this.hiddenPetHere();
    if (!id) return [];
    const p = this.player;
    this.state.secretPet.foundBy = p.id;
    if (p.companions.includes(id)) {
      const g = this.giveGold(p, 12);
      this.log(`${p.name} found the hidden ${itemById(id).name} — and already had one.`);
      this.persist();
      return [
        `You already have one of these. The two of them stare at each other in silence.`,
        `It leaves you ${g} gold out of sheer embarrassment and waddles off.`,
      ];
    }
    p.companions.push(id);
    this.log(`${p.name} found the hidden ${itemById(id).name}!`);
    this.persist();
    return [
      `Something moves in the scenery. It has been watching you this whole time.`,
      `A ${itemById(id).name} climbs aboard as though this was always the arrangement.`,
      itemById(id).description.replace(/^Companion\. /, ''),
    ];
  }

  /** in the dark you may spin again instead of sailing anywhere */
  shadowSpin(): Arrival {
    const arrival: Arrival = {
      island: this.currentIsland,
      travel: null,
      notes: ['You stay exactly where you are and let the dark deal again.'],
      postNotes: [],
      spins: [],
      duel: null,
      encounter: null,
      shop: null,
      flamingoHere: false,
      petHere: false,
      canShadowSpin: false,
      decoy: false,
      won: false,
    };
    this.state.phase = 'event';
    this.runSpins(arrival, 'shadow');
    this.postSpinCheck(arrival);
    this.afterArrival(arrival);
    return arrival;
  }

  // ------------------------------------------------------------- pacts

  allies(p: PlayerState): PlayerState[] {
    return p.allies
      .map((id) => this.state.players[id])
      .filter((q): q is PlayerState => q !== undefined);
  }

  /** both captains agreed: shared item effects, safe traps, an open purse */
  formPact(otherId: number): string[] {
    const p = this.player;
    const other = this.state.players[otherId];
    if (!other || other.id === p.id || p.allies.includes(otherId)) return [];

    p.allies.push(otherId);
    other.allies.push(p.id);
    p.stats.pactsMade++;
    other.stats.pactsMade++;
    this.log(`${p.name} and ${other.name} made a pact.`);
    this.persist();
    return [
      `${p.name} and ${other.name} shake on it.`,
      'From now on: every item either of you uses works for both, neither can be caught by the other\'s traps, and gold can change hands whenever you meet.',
      'One of you still has to carry the bird home alone. Nobody mentions that part.',
    ];
  }

  /** pacts end when someone wants them to, or the moment the Flamingo is between you */
  private dissolvePact(a: PlayerState, b: PlayerState, birdAtStake = false): string[] {
    if (!a.allies.includes(b.id)) return [];
    a.allies = a.allies.filter((id) => id !== b.id);
    b.allies = b.allies.filter((id) => id !== a.id);
    this.log(`The pact between ${a.name} and ${b.name} is over.`);
    return [
      birdAtStake
        ? `The pact between ${a.name} and ${b.name} lasted exactly as long as the Flamingo was somewhere else.`
        : `${a.name} and ${b.name} are no longer allies.`,
    ];
  }

  breakPact(otherId: number): string[] {
    const other = this.state.players[otherId];
    if (!other) return [];
    const notes = this.dissolvePact(this.player, other);
    this.persist();
    return notes;
  }

  /** hand gold to an ally, because they need a Chart Parrot more than you do */
  shareGold(otherId: number, amount: number): string[] {
    const p = this.player;
    const other = this.state.players[otherId];
    if (!other || !p.allies.includes(otherId)) return [];
    const real = Math.max(0, Math.min(Math.floor(amount), p.gold));
    if (real === 0) return ['You turn out your pockets. Moths.'];
    p.gold -= real;
    p.stats.goldGiven += real;
    this.giveGold(other, real);
    this.log(`${p.name} gave ${real} gold to ${other.name}.`);
    this.persist();
    return [`You hand ${real} gold to ${other.name}. They pretend not to count it.`];
  }

  /** a captain who met another captain and decided against diplomacy */
  challenge(otherId: number): DuelSetup {
    const p = this.player;
    const other = this.state.players[otherId];
    const broken = this.dissolvePact(p, other);
    const setup = this.makeDuel(
      'brawl',
      otherId,
      broken.length > 0
        ? `You break the pact with ${other.name} right there on the sand.`
        : `You and ${other.name} size each other up.`,
    );
    this.persist();
    return setup;
  }

  /** the loser of a duel gets dumped on any island the currents allow */
  private pushToNeighbour(p: PlayerState): string | null {
    const options = this.exits(p.islandId).filter((e) => e.to !== p.islandId);
    if (options.length === 0) return null;
    const dest = this.rng.pick(options).to;
    p.islandId = dest;
    return dest;
  }

  // ------------------------------------------------------------- the hunt

  /**
   * Once the bird is out there, every other compass points at it. Returns the
   * shortest headings toward the carrier — ties included, because the sea is
   * not going to do all the work for you.
   */
  flamingoHint(): FlamingoHint {
    const idle: FlamingoHint = { active: false, dirs: [], here: false, carrierName: '' };
    if (this.state.winner !== null) return idle;

    const p = this.player;
    if (p.hasFlamingo) return idle;

    // before the bird is found only the Dawn Compass can see it; afterwards
    // the carrier glows for everybody, whether they like it or not
    let targetIsland: string;
    let carrierName: string;
    if (this.state.flamingoSeized) {
      const carrier = this.state.players.find((q) => q.hasFlamingo);
      if (!carrier) return idle;
      targetIsland = carrier.islandId;
      carrierName = carrier.name;
    } else {
      if (!p.compassArmed) return idle;
      targetIsland = this.state.flamingoAt;
      carrierName = '';
    }

    if (targetIsland === p.islandId) {
      return { active: true, dirs: [], here: true, carrierName };
    }

    const scored = this.exits(p.islandId, p.stormstepArmed).map((e) => ({
      dir: e.dir,
      dist: this.distance(e.to, targetIsland),
    }));
    const best = Math.min(...scored.map((s) => s.dist));
    if (!Number.isFinite(best)) {
      return { active: true, dirs: [], here: false, carrierName };
    }

    const dirs = [...new Set(scored.filter((s) => s.dist === best).map((s) => s.dir))];
    return { active: true, dirs, here: false, carrierName };
  }

  /** hops from a to b following the currents, or Infinity if the sea says no */
  private distance(from: string, to: string): number {
    if (from === to) return 0;
    const seen = new Set<string>([from]);
    let frontier = [from];
    let steps = 0;
    while (frontier.length > 0) {
      steps++;
      const next: string[] = [];
      for (const id of frontier) {
        for (const e of this.exits(id)) {
          if (seen.has(e.to)) continue;
          if (e.to === to) return steps;
          seen.add(e.to);
          next.push(e.to);
        }
      }
      frontier = next;
    }
    return Infinity;
  }

  /** first step of the shortest path from a to b */
  private directionToward(from: string, to: string): Dir | null {
    if (from === to) return null;
    let best: { dir: Dir; dist: number } | null = null;
    for (const e of this.exits(from)) {
      const dist = this.distance(e.to, to);
      if (!Number.isFinite(dist)) continue;
      if (!best || dist < best.dist) best = { dir: e.dir, dist };
    }
    return best ? best.dir : null;
  }

  // ------------------------------------------------------------- shop

  private shopStock(): ShopStock {
    // no current sails out of the dark, so the shadow fishermen sell the only
    // two things worth having down here: a ride, or the nerve to ride a one-way
    // current backwards under your own sail
    if (this.currentIsland.sealed) {
      return { shadow: true, crates: [...SHADOW_SHOP], deepShelf: null, curios: [] };
    }
    const pool = [...SHOP_CRATES];
    const crates: string[] = [];
    while (crates.length < 3 && pool.length > 0) {
      crates.push(pool.splice(this.rng.int(pool.length), 1)[0]);
    }

    // the good stuff is only in port about half the time
    const deepShelf = this.rng.next() < 0.55 ? this.rng.pick(SHOP_DEEP_SHELF) : null;

    const curioPool = [...SHOP_CURIOS];
    const curios: string[] = [];
    while (curios.length < 2 && curioPool.length > 0) {
      curios.push(curioPool.splice(this.rng.int(curioPool.length), 1)[0]);
    }

    return { crates, deepShelf, curios };
  }

  buy(itemId: string): string | null {
    const p = this.player;
    const item = itemById(itemId);
    if (item.price <= 0) return null;
    if (p.gold < item.price) return null;

    if (item.kind === 'companion' && p.companions.includes(itemId)) return null;
    if (item.kind === 'cosmetic' && p.cosmetics.includes(itemId)) return null;

    p.gold -= item.price;
    p.stats.itemsBought++;
    if (item.kind === 'companion') {
      p.companions.push(itemId);
      this.log(`${p.name} took on a ${item.name}.`);
      return `${item.name} climbs aboard.`;
    }
    if (item.kind === 'cosmetic') {
      p.cosmetics.push(itemId);
      this.log(`${p.name} bought a ${item.name}. Purely practical, obviously.`);
      return `${item.name} — on, and staying on.`;
    }
    p.items.push(itemId);
    this.log(`${p.name} bought a ${item.name}.`);
    return `${item.name} added to your bag.`;
  }

  // ------------------------------------------------------------- items & abilities

  /** what's around — for the Red Potion and the Whisper of Leaves */
  senseSurroundings(): Reveal[] {
    const p = this.player;
    return this.exits(p.islandId).map((e) => {
      const island = this.island(e.to);
      return { dir: e.dir, name: island.name, vibe: VIBES[island.type], depth: 1 };
    });
  }

  /** the spyglass: one heading, two islands deep */
  peekAlong(dir: Dir): Reveal[] {
    const out: Reveal[] = [];
    let at = this.player.islandId;
    for (let depth = 1; depth <= 2; depth++) {
      const exit = this.exits(at).find((e) => e.dir === dir);
      if (!exit) break;
      const island = this.island(exit.to);
      out.push({ dir, name: island.name, vibe: VIBES[island.type], depth });
      at = exit.to;
    }
    return out;
  }

  /** items that need the player to choose a heading before they do anything */
  static needsDirection(itemId: string): boolean {
    return itemId === 'spyglass';
  }

  useItem(itemId: string, dir?: Dir): ItemUse {
    const p = this.player;
    const idx = p.items.indexOf(itemId);
    if (idx === -1) return { notes: ['You do not have that.'], reveals: [], shared: [] };

    const notes: string[] = [];
    let reveals: Reveal[] = [];
    const shared: SharedSight[] = [];

    switch (itemId) {
      case 'redPotion':
        reveals = this.senseSurroundings();
        notes.push('The potion fizzes. For a heartbeat, you can see past the mist — write it down!');
        break;
      case 'bluePotion':
        p.extraTurns++;
        notes.push('Cold and electric. You feel like sailing twice today.');
        break;
      case 'ferryToken': {
        const pool = this.map.islands.filter((i) => !i.sealed && i.type !== 'teleport');
        if (pool.length === 0) {
          notes.push('Nobody comes. You are holding a coin in the dark.');
          break;
        }
        p.islandId = this.rng.pick(pool).id;
        p.shadowSpins = 0;
        notes.push(
          'A long boat comes out of the murk without a sound. Nobody on it looks at you.',
          'You hand over the token, and some time later the water is a normal colour again.',
        );
        this.log(`${p.name} bought passage out of the dark.`);
        break;
      }
      case 'compass': {
        p.compassArmed = true;
        const target = this.state.flamingoSeized
          ? this.state.players.find((q) => q.hasFlamingo)?.islandId
          : this.state.flamingoAt;
        notes.push(
          target === p.islandId
            ? 'The needle spins twice, stops dead, and points at your own boots. Oh.'
            : 'The old needle shudders awake. For this turn, your compass knows exactly where to look.',
        );
        break;
      }
      case 'greenPotion':
        p.stormstepArmed = true;
        notes.push('Bitter, herbal, faintly rude. The currents stop insisting they only go one way.');
        break;
      case 'spyglass': {
        if (!dir) return { notes: ['Point it somewhere first.'], reveals: [], shared: [] };
        reveals = this.peekAlong(dir);
        notes.push(
          reveals.length === 0
            ? `You squint ${DIR_LABEL[dir]} and see open water. There is nothing that way.`
            : `You brace the glass and look ${DIR_LABEL[dir]} — write it down!`,
        );
        break;
      }
      case 'trap': {
        this.state.hazards[p.islandId] = { kind: 'trap', owner: p.id };
        notes.push(`You hide a trap on ${this.currentIsland.name}. The next visitor will regret it.`);
        break;
      }
      case 'decoy': {
        this.state.hazards[p.islandId] = { kind: 'decoy', owner: p.id };
        notes.push(
          `You prop the painted bird up in the reeds of ${this.currentIsland.name} and back away, delighted with yourself.`,
        );
        break;
      }
      case 'barnacleShield': {
        // the shield is spent by losing a duel, not by being used
        return {
          notes: ['You strap it on and leave it on. It will decide when it is needed.'],
          reveals: [],
          shared: [],
        };
      }
      case 'compassFeather': {
        const target = this.state.flamingoSeized
          ? this.state.players.find((q) => q.hasFlamingo)?.islandId
          : this.state.flamingoAt;
        const heading = target ? this.directionToward(p.islandId, target) : null;
        if (!target || p.islandId === target) {
          notes.push('The feather spins in place, confused. It is HERE?');
        } else if (heading) {
          notes.push(`The feather trembles and points ${DIR_LABEL[heading]}.`);
        } else {
          notes.push('The feather droops. No path from here, it seems.');
        }
        break;
      }
      case 'letter': {
        notes.push(this.rng.pick(LETTERS));
        const tucked = 1 + this.rng.int(3);
        this.giveGold(p, tucked);
        notes.push(`${tucked} gold was tucked between the pages. History pays, badly.`);
        break;
      }
      case 'penguinWhistle': {
        const roll = this.rng.next();
        if (roll < 0.35) {
          const g = 4 + this.rng.int(5);
          this.giveGold(p, g);
          notes.push(`A penguin waddles up and gifts you a shiny pile: +${g} gold.`);
        } else if (roll < 0.65) {
          const g = 1 + this.rng.int(3);
          this.giveGold(p, g);
          notes.push(`A penguin appears, drops ${g} gold, and leaves without comment.`);
        } else if (roll < 0.9) {
          if (p.companions.includes('penguin')) {
            const g = 2 + this.rng.int(4);
            this.giveGold(p, g);
            notes.push(`A penguin arrives, sees your penguin, salutes, and leaves ${g} gold as tribute.`);
          } else {
            p.companions.push('penguin');
            notes.push('A penguin hops onto your boat and refuses to leave. You have a penguin now.');
          }
        } else {
          const stolen = this.takeGold(p, 3);
          notes.push(
            stolen === 0
              ? 'The penguin goes through your pockets with alarming expertise, finds nothing, and gives you a look of profound pity.'
              : `The penguin grabs ${stolen} gold and waddles away at incredible speed.`,
          );
        }
        break;
      }
      default:
        notes.push('Nothing happens.');
        break;
    }

    // a pact means one bottle serves two boats
    for (const ally of this.allies(p)) {
      const echo = this.shareItemEffect(itemId, ally, dir);
      notes.push(...echo.notes);
      if (echo.reveals.length > 0) shared.push({ name: ally.name, reveals: echo.reveals });
    }

    p.items.splice(idx, 1);
    p.stats.itemsUsed++;
    p.stats.islandsRevealed += reveals.length;
    this.log(`${p.name} used a ${itemById(itemId).name}.`);
    this.persist();
    return { notes, reveals, shared };
  }

  /**
   * The ally's half of a shared item. Effects are applied where the ally
   * actually is, not where you are — a potion that showed them your own
   * neighbours would be worth nothing to them.
   */
  private shareItemEffect(
    itemId: string,
    ally: PlayerState,
    dir?: Dir,
  ): { notes: string[]; reveals: Reveal[] } {
    const notes: string[] = [];
    const reveals: Reveal[] = [];

    switch (itemId) {
      case 'redPotion': {
        for (const e of this.exits(ally.islandId)) {
          const island = this.island(e.to);
          reveals.push({ dir: e.dir, name: island.name, vibe: VIBES[island.type], depth: 1 });
        }
        notes.push(`The same mist thins around ${ally.name}'s boat — the pact holds.`);
        break;
      }
      case 'bluePotion':
        ally.extraTurns++;
        notes.push(`${ally.name} feels the same cold jolt and banks an extra turn.`);
        break;
      case 'greenPotion':
        ally.stormstepArmed = true;
        notes.push(`${ally.name}'s currents go quiet too — they can cross one-ways on their turn.`);
        break;
      case 'spyglass': {
        if (!dir) break;
        let at = ally.islandId;
        for (let depth = 1; depth <= 2; depth++) {
          const exit = this.exits(at).find((e) => e.dir === dir);
          if (!exit) break;
          const island = this.island(exit.to);
          reveals.push({ dir, name: island.name, vibe: VIBES[island.type], depth });
          at = exit.to;
        }
        notes.push(
          reveals.length > 0
            ? `${ally.name} looks ${DIR_LABEL[dir]} from where they are standing, and sees it too.`
            : `${ally.name} looks ${DIR_LABEL[dir]} and finds only open water.`,
        );
        break;
      }
      case 'compassFeather': {
        const target = this.state.flamingoSeized
          ? this.state.players.find((q) => q.hasFlamingo)?.islandId
          : this.state.flamingoAt;
        if (!target || ally.islandId === target) {
          notes.push(`${ally.name}'s copy of the feeling says: it is right where they stand.`);
          break;
        }
        const heading = this.directionToward(ally.islandId, target);
        notes.push(
          heading
            ? `${ally.name} feels the same tug — from where they are, it points ${DIR_LABEL[heading]}.`
            : `${ally.name} feels nothing. No path from where they are.`,
        );
        break;
      }
      case 'letter': {
        const share = 1 + this.rng.int(2);
        this.giveGold(ally, share);
        notes.push(`You read it out to ${ally.name} over the water. They find ${share} gold in it too.`);
        break;
      }
      case 'penguinWhistle': {
        const share = 1 + this.rng.int(3);
        this.giveGold(ally, share);
        notes.push(`A second penguin hears the whistle and leaves ${share} gold on ${ally.name}'s deck.`);
        break;
      }
      default:
        break;
    }

    return { notes, reveals };
  }

  /** use the character ability (except Myrrha's coin, which is respinLast) */
  useAbility(): { notes: string[]; reveals: Reveal[] } {
    const p = this.player;
    const character = characterById(p.characterId);
    if (p.abilityCooldown > 0) return { notes: ['Not ready yet.'], reveals: [] };

    const notes: string[] = [];
    let reveals: Reveal[] = [];

    switch (character.ability.kind) {
      case 'sense':
        reveals = this.senseSurroundings();
        notes.push('Lysandra closes her eyes. The leaves whisper back — write it down!');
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
    p.stats.abilityUses++;
    p.stats.islandsRevealed += reveals.length;
    this.log(`${p.name} used ${character.ability.name}.`);
    this.persist();
    return { notes, reveals };
  }

  // ------------------------------------------------------------- turn flow

  /** companion perks, handed out once at the start of each captain's turn */
  turnStart(): TurnStart {
    const out: TurnStart = { notes: [], reveals: [], gold: 0 };
    if (this.state.turnStarted || this.state.winner !== null) return out;
    this.state.turnStarted = true;

    const p = this.player;

    if (p.companions.includes('penguin')) {
      this.giveGold(p, 1);
      out.gold += 1;
      out.notes.push('Your penguin drops a fish on the deck and looks proud. +1 gold.');
    }

    if (p.companions.includes('chartParrot')) {
      const around = this.senseSurroundings();
      if (around.length > 0) {
        const pick = this.rng.pick(around);
        out.reveals.push(pick);
        out.notes.push(`The parrot squawks: "${pick.name}! ${DIR_LABEL[pick.dir]}! ${pick.name}!"`);
      } else {
        out.notes.push('The parrot looks around, finds nothing worth squawking about, and sulks.');
      }
    }

    if (out.notes.length > 0) this.persist();
    return out;
  }

  endTurn(): void {
    const p = this.player;
    if (p.abilityCooldown > 0) p.abilityCooldown--;
    p.stormstepArmed = false;
    p.compassArmed = false;

    if (p.extraTurns > 0) {
      p.extraTurns--;
      this.log(`${p.name} sails again! (blue potion)`);
    } else {
      this.state.current = (this.state.current + 1) % this.state.players.length;
      if (this.state.current === 0) this.state.round++;
    }
    this.state.turnStarted = false;
    this.state.phase = 'review';
    this.persist();
  }
}
