// Headless fuzz test: plays thousands of random games straight against the
// engine and screams if anything breaks an invariant.
//
// Run with: npx tsx test/sim.ts   (or esbuild-bundle + node)

import { Game } from '../src/engine/game';
import type { Arrival, DuelSetup } from '../src/engine/game';
import type { DuelMove, Rps } from '../src/engine/types';
import { MAPS } from '../src/data/maps';
import { CHARACTERS } from '../src/data/characters';
import { characterById } from '../src/data/characters';
import { ITEMS } from '../src/data/items';
import { ACHIEVEMENTS, earnedBy } from '../src/data/achievements';
import { SHADOW_SHOP } from '../src/data/items';
import { WHEELS, SHADOW_ESCAPE_STEP } from '../src/data/wheels';

let failures = 0;

function check(cond: boolean, msg: string): void {
  if (!cond) {
    failures++;
    console.error(`FAIL: ${msg}`);
  }
}

const RPS: Rps[] = ['rock', 'paper', 'scissors'];

function rnd(n: number): number {
  return Math.floor(Math.random() * n);
}

function randomMove(setup: DuelSetup): DuelMove {
  if (setup.gameId === 'rps') return { kind: 'rps', value: RPS[rnd(3)] };
  return { kind: 'number', value: 1 + rnd(setup.gameId === 'tide' ? 20 : 10) };
}

function assertInvariants(game: Game, label: string): void {
  for (const p of game.state.players) {
    check(p.gold >= 0, `${label}: negative gold (${p.gold}) for ${p.name}`);
    check(
      game.mapDef.islands.some((i) => i.id === p.islandId),
      `${label}: player on unknown island ${p.islandId}`,
    );
    for (const id of [...p.items, ...p.companions, ...p.cosmetics]) {
      check(ITEMS[id] !== undefined, `${label}: unknown item id "${id}"`);
    }
    check(
      new Set(p.companions).size === p.companions.length,
      `${label}: duplicate companion for ${p.name}`,
    );
    check(
      new Set(p.cosmetics).size === p.cosmetics.length,
      `${label}: duplicate cosmetic for ${p.name}`,
    );
  }
  // pacts must always be mutual, and nobody allies with themselves
  for (const p of game.state.players) {
    for (const id of p.allies) {
      check(id !== p.id, `${label}: ${p.name} has a pact with themselves`);
      check(
        game.state.players[id]?.allies.includes(p.id) === true,
        `${label}: one-sided pact between ${p.name} and player ${id}`,
      );
    }
    check(new Set(p.allies).size === p.allies.length, `${label}: duplicate pact for ${p.name}`);
  }

  const carriers = game.state.players.filter((p) => p.hasFlamingo).length;
  check(carriers <= 1, `${label}: ${carriers} flamingo carriers`);
  if (game.state.flamingoSeized && game.state.winner === null) {
    check(carriers === 1, `${label}: flamingo seized but no carrier`);
  }

  // the pink compass must only ever point at somebody who exists
  const hint = game.flamingoHint();
  if (hint.active) {
    check(
      game.state.flamingoSeized || game.player.compassArmed,
      `${label}: hint active before the bird was found and with no compass lit`,
    );
    check(!game.player.hasFlamingo, `${label}: the carrier is being pointed at themselves`);
    const legal = new Set(game.availableDirs());
    for (const d of hint.dirs) check(legal.has(d), `${label}: hint points at illegal exit ${d}`);
  }
}

function settleDuel(game: Game, setup: DuelSetup): boolean {
  const before = game.state.players.map((p) => p.islandId);
  const result = game.resolveDuel(
    setup,
    randomMove(setup),
    setup.defender !== null ? randomMove(setup) : undefined,
  );
  if (setup.kind === 'steal' && result.outcome !== 'draw') {
    check(
      result.pushed !== null || result.notes.some((n) => /Shield|nowhere/.test(n)),
      'decisive steal duel neither pushed the loser nor explained why',
    );
  }
  if (setup.kind === 'brawl') {
    // a scuffle must never relocate anybody
    check(result.pushed === null, 'a brawl pushed somebody off the island');
    game.state.players.forEach((p, i) =>
      check(p.islandId === before[i], `a brawl moved ${p.name}`),
    );
    check(!result.flamingoMoved, 'a brawl moved the Flamingo');
  }
  return result.won;
}

function playArrival(game: Game, arrival: Arrival, depth = 0): void {
  if (arrival.won) return;
  if (arrival.petHere) {
    // the wheels must never be able to whisk you away before you can reach for
    // it — that is why the hidden animal lives on a quiet island
    check(game.hiddenPetHere() !== null, 'petHere but the pet is already out of reach');
    game.adoptHiddenPet();
    check(game.hiddenPetHere() === null, 'the hidden pet was still on offer after adopting it');
  }
  if (arrival.flamingoHere) {
    check(game.flamingoIsHere(), 'flamingoHere but the engine disagrees');
    const { won } = game.takeFlamingo();
    check(game.player.hasFlamingo, 'took the flamingo but do not have it');
    if (won) return;
  }
  if (arrival.duel) {
    if (settleDuel(game, arrival.duel)) return;
  }
  if (arrival.encounter) {
    const enc = arrival.encounter;
    const other = game.state.players[enc.otherId];
    check(!other.hasFlamingo && !game.player.hasFlamingo, 'encounter offered with the bird in play');
    let fought = false;
    if (Math.random() < 0.5) {
      fought = true;
      if (settleDuel(game, game.challenge(enc.otherId))) return;
      check(
        !game.player.allies.includes(enc.otherId),
        'challenging did not break the pact',
      );
    } else {
      if (!enc.allied && Math.random() < 0.7) {
        game.formPact(enc.otherId);
        check(
          game.player.allies.includes(enc.otherId) && other.allies.includes(game.player.id),
          'pact is not symmetric',
        );
      }
      if (game.player.allies.includes(enc.otherId) && Math.random() < 0.5) {
        const mine = game.player.gold;
        const theirs = other.gold;
        game.shareGold(enc.otherId, rnd(mine + 1));
        check(game.player.gold + other.gold === mine + theirs, 'sharing gold minted gold');
      }
    }
    void fought;
    // the island still gets its turn once the meeting is over
    playArrival(game, game.resumeArrival(), depth);
    return;
  }
  if (arrival.shop) {
    const forSale = [
      ...arrival.shop.crates,
      ...(arrival.shop.deepShelf ? [arrival.shop.deepShelf] : []),
      ...arrival.shop.curios,
    ];
    for (const id of forSale) {
      if (Math.random() < 0.4) game.buy(id);
    }
  }
  // myrrhan sometimes flips the coin
  const p = game.player;
  if (
    arrival.spins.length > 0 &&
    characterById(p.characterId).ability.kind === 'coin' &&
    p.abilityCooldown === 0 &&
    Math.random() < 0.5 &&
    depth < 2
  ) {
    const redo = game.respinLast(arrival.spins);
    if (redo) playArrival(game, redo, depth + 1);
  }
}

interface Result {
  won: boolean;
  turns: number;
  goldSpent: number;
  finalGold: number;
  purchases: number;
}

function playGame(mapId: string, playerCount: number, maxTurns: number): Result {
  const chars = [...CHARACTERS].sort(() => Math.random() - 0.5).slice(0, playerCount);
  const game = Game.newGame(
    mapId,
    chars.map((c, i) => ({ name: `P${i + 1}`, characterId: c.id })),
  );

  let turns = 0;
  let purchases = 0;
  let goldSpent = 0;

  while (game.state.winner === null && turns < maxTurns) {
    turns++;
    game.turnStart();
    const p = game.player;
    const before = { gold: p.gold, owned: p.items.length + p.companions.length + p.cosmetics.length };

    // sometimes use an ability
    if (p.abilityCooldown === 0 && Math.random() < 0.25) {
      const kind = characterById(p.characterId).ability.kind;
      if (kind !== 'coin') game.useAbility();
    }
    // sometimes use a random item
    if (p.items.length > 0 && Math.random() < 0.3) {
      const id = p.items[rnd(p.items.length)];
      game.useItem(id, Game.needsDirection(id) ? game.availableDirs()[0] : undefined);
    }

    const dirs = game.availableDirs();
    check(dirs.length > 0, `no exits from ${p.islandId} on ${mapId}`);
    if (dirs.length === 0) break;

    const arrival = game.move(dirs[rnd(dirs.length)]);
    playArrival(game, arrival);
    // the UI draws the bird whenever it is on this island, no matter how you
    // got here — including when a wheel threw you at it
    if (game.flamingoIsHere()) game.takeFlamingo();
    assertInvariants(game, `${mapId} turn ${turns}`);

    const owned = p.items.length + p.companions.length + p.cosmetics.length;
    if (owned > before.owned && p.gold < before.gold) {
      purchases += owned - before.owned;
      goldSpent += before.gold - p.gold;
    }

    if (game.state.winner !== null) break;
    game.endTurn();

    // save/load roundtrip must not lose anything
    const json = JSON.stringify(game.state);
    check(JSON.parse(json).players.length === playerCount, 'state not serializable');
  }

  const winner = game.state.winner !== null ? game.state.players[game.state.winner] : game.player;
  return {
    won: game.state.winner !== null,
    turns,
    goldSpent,
    finalGold: winner.gold,
    purchases,
  };
}

// ---------------------------------------------------------------- run

for (const map of MAPS) {
  for (const players of [1, 2, 3, 4]) {
    let wins = 0;
    let totalTurns = 0;
    let totalGold = 0;
    let totalBought = 0;
    const games = 250;
    for (let g = 0; g < games; g++) {
      const cap = map.id === 'drift' ? 400 : 1500;
      const res = playGame(map.id, players, cap);
      totalGold += res.finalGold;
      totalBought += res.purchases;
      if (res.won) {
        wins++;
        totalTurns += res.turns;
      }
    }
    const avg = wins > 0 ? Math.round(totalTurns / wins) : 0;
    console.log(
      `${map.id} / ${players}p: ${wins}/${games} finished, avg ${avg} turns (~${Math.round(avg / players)} rounds), ` +
        `winner ends on ${Math.round(totalGold / games)}g, ${(totalBought / games).toFixed(1)} items bought/game`,
    );
    // This used to need a relaxed floor for the big map. It doesn't any more:
    // once the sealed shadow pair was opened up, every map finishes ~100% even
    // under completely random play. Keep the bar high so it stays that way.
    check(
      wins > games * 0.9,
      `${map.id}/${players}p: too many unfinished games (${wins}/${games})`,
    );
  }
}

// achievements must evaluate cleanly, and the set must actually be reachable
{
  const seen = new Map<string, number>();
  const games = 400;
  for (let g = 0; g < games; g++) {
    const chars = [...CHARACTERS].sort(() => Math.random() - 0.5).slice(0, 3);
    const game = Game.newGame(
      g % 2 === 0 ? 'drift' : 'shattered',
      chars.map((c, i) => ({ name: `P${i + 1}`, characterId: c.id })),
    );
    let turns = 0;
    while (game.state.winner === null && turns < 600) {
      turns++;
      game.turnStart();
      const p = game.player;
      if (p.abilityCooldown === 0 && Math.random() < 0.5) {
        if (characterById(p.characterId).ability.kind !== 'coin') game.useAbility();
      }
      if (p.items.length > 0 && Math.random() < 0.5) {
        const id = p.items[rnd(p.items.length)];
        game.useItem(id, Game.needsDirection(id) ? game.availableDirs()[0] : undefined);
      }
      const dirs = game.availableDirs();
      if (dirs.length === 0) break;
      playArrival(game, game.move(dirs[rnd(dirs.length)]));
      if (game.state.winner !== null) break;
      game.endTurn();
    }
    for (const p of game.state.players) {
      for (const a of earnedBy(p, game.state)) {
        check(
          !a.characterId || a.characterId === p.characterId,
          `${a.id} awarded to the wrong captain (${p.characterId})`,
        );
        seen.set(a.id, (seen.get(a.id) ?? 0) + 1);
      }
    }
  }
  // Deliberate stretch goals random play will not stumble into: they need a
  // player who saves gold on purpose. Proven reachable by construction below.
  const STRETCH = new Set(['fullCrew']);
  const never = ACHIEVEMENTS.filter((a) => !seen.has(a.id) && !STRETCH.has(a.id)).map((a) => a.id);
  console.log(
    `achievements earned at least once: ${seen.size}/${ACHIEVEMENTS.length}` +
      (never.length > 0 ? ` — never seen: ${never.join(', ')}` : ''),
  );
  check(never.length === 0, `unreachable achievements: ${never.join(', ')}`);
}

// the stretch goals have to be actually possible, not just theoretically
{
  const game = Game.newGame('drift', [{ name: 'Collector', characterId: 'kaelen' }]);
  const p = game.player;
  const companions = Object.values(ITEMS).filter((i) => i.kind === 'companion');
  for (const c of companions) check(game.buy(c.id) === null, `${c.id} should not be purchasable`);
  p.companions = companions.slice(0, 3).map((c) => c.id);
  check(
    earnedBy(p, game.state).some((a) => a.id === 'fullCrew'),
    'Full Crew unreachable even with three companions',
  );
  console.log(`Full Crew reachable: ${companions.length} companions exist, none for sale`);
}

// ---------------------------------------------------------------- map shape
//
// Dead ends and one-way funnels are deliberate, and so is the sealed Shadow
// Realm: no current sails out of it. That is the point of the place. What must
// hold is that "sealed" never means "stuck forever" — the dark has to stay
// escapable by riding a one-way current backwards, by buying passage, and by
// spinning until it lets go. Everything NOT flagged sealed must still be able
// to sail home normally.
{
  for (const map of MAPS) {
    const probe = Game.newGame(map.id, [{ name: 'S', characterId: 'kaelen' }]);
    const reach = (from: string, reverseOneWays = false): Set<string> => {
      const seen = new Set([from]);
      const q = [from];
      while (q.length > 0) {
        for (const e of probe.exits(q.shift()!, reverseOneWays)) {
          if (!seen.has(e.to)) {
            seen.add(e.to);
            q.push(e.to);
          }
        }
      }
      return seen;
    };

    const fromStart = reach(map.start);
    const sealed = map.islands.filter((i) => i.sealed);

    for (const isle of map.islands) {
      check(probe.exits(isle.id).length > 0, `${map.id}: ${isle.id} has no way out at all`);
      check(fromStart.has(isle.id), `${map.id}: ${isle.id} is unreachable from the start`);
      if (!isle.sealed) {
        check(
          reach(isle.id).has(map.start),
          `${map.id}: ${isle.id} is stranded — you can never sail home from there`,
        );
      }
    }

    // the dark: sealed to ordinary sailing, but never a dead end
    for (const isle of sealed) {
      check(
        !reach(isle.id).has(map.start),
        `${map.id}: ${isle.id} is flagged sealed but you can just sail out of it`,
      );
      check(
        reach(isle.id, true).has(map.start),
        `${map.id}: ${isle.id} is sealed with NO way out — Storm Step cannot even break it`,
      );
    }

    if (sealed.length > 0) {
      // the wheel has to be able to throw you out, and the odds must climb
      const escape = WHEELS.shadow.segments.find((s) => s.id === 'escape');
      check(escape !== undefined, `${map.id}: the Shadow Wheel has no escape segment`);
      check(SHADOW_ESCAPE_STEP > 0, 'the escape odds do not climb with repeated spins');
      // and the fishermen have to sell a way out
      const sells = SHADOW_SHOP.filter((id) => ITEMS[id] !== undefined);
      check(sells.length > 0, `${map.id}: the shadow docks sell nothing`);
      check(
        SHADOW_SHOP.includes('ferryToken') || SHADOW_SHOP.includes('greenPotion'),
        `${map.id}: the shadow docks sell no way out`,
      );
    }

    for (const c of map.flamingoCandidates) {
      check(fromStart.has(c), `${map.id}: flamingo candidate ${c} is unreachable`);
      check(reach(c).has(map.start), `${map.id}: cannot carry the bird home from ${c}`);
      check(!map.islands.find((i) => i.id === c)!.sealed, `${map.id}: the bird is sealed in the dark at ${c}`);
    }

    console.log(
      `${map.id}: ${map.islands.length} islands · ${sealed.length} sealed (escapable, not stranded)` +
        ` · candidates: ${map.flamingoCandidates.join(', ')}`,
    );
  }
}

// the dark must actually let go: a stranded captain who keeps spinning gets out
{
  const trials = 400;
  let escaped = 0;
  let totalSpins = 0;
  for (let i = 0; i < trials; i++) {
    const game = Game.newGame('shattered', [{ name: 'Lost', characterId: 'lysandra' }]);
    const dark = game.mapDef.islands.find((isle) => isle.sealed && isle.type === 'shadow')!;
    game.player.islandId = dark.id;
    let spins = 0;
    while (spins < 40) {
      spins++;
      game.shadowSpin();
      if (!game.island(game.player.islandId).sealed) { escaped++; totalSpins += spins; break; }
    }
  }
  console.log(
    `the dark lets go: ${escaped}/${trials} escaped by spinning, average ${(totalSpins / Math.max(1, escaped)).toFixed(1)} spins`,
  );
  check(escaped === trials, `${trials - escaped} captains were still stuck in the dark after 40 spins`);
}

// The Lucky Coin argues with the last wheel only. A wheel can hand you along to
// another wheel, so one turn can be a whole chain; re-spinning the first one
// would undo results the player has already watched land.
{
  const game = Game.newGame('drift', [{ name: 'M', characterId: 'myrrha' }]);
  const p = game.player;
  p.abilityCooldown = 0;
  p.gold = 999;

  const snap = (gold: number) => ({
    gold,
    items: [] as string[],
    companions: [] as string[],
    islandId: p.islandId,
    hasFlamingo: false,
    flamingoSeized: game.state.flamingoSeized,
  });

  // a two-link chain: the good wheel sent them to the bad wheel
  const chain = [
    { wheel: 'good' as const, segmentId: 'spinBad', label: 'Other wheel', notes: [], before: snap(100), after: snap(100) },
    { wheel: 'bad' as const, segmentId: 'lose18', label: '−18 gold', notes: [], before: snap(50), after: snap(32) },
  ];

  const redo = game.respinLast(chain);
  check(redo !== null, 'the coin refused a perfectly good chain');
  if (redo) {
    check(
      redo.spins[0].wheel === 'bad',
      `the coin re-spun the ${redo.spins[0].wheel} wheel; it should argue with the last one (bad)`,
    );
    check(
      redo.spins[0].before.gold === 50,
      `the coin rewound to ${redo.spins[0].before.gold} gold; it should rewind only to the last spin (50), not the top of the chain (100)`,
    );
    console.log(
      `Lucky Coin re-spins the last wheel only: rewound to ${redo.spins[0].before.gold}g and re-spun the ${redo.spins[0].wheel} wheel`,
    );
  }
}

// directionToward sanity: feather from home on drift should point E (only exit)
{
  const game = Game.newGame('drift', [{ name: 'T', characterId: 'kaelen' }]);
  game.player.items.push('compassFeather');
  const { notes } = game.useItem('compassFeather');
  check(notes.length > 0, 'feather said nothing');
  console.log(`feather from start: "${notes[0]}"`);
}

// the pink compass must actually shorten the distance to the carrier
{
  const game = Game.newGame('shattered', [
    { name: 'A', characterId: 'kaelen' },
    { name: 'B', characterId: 'lysandra' },
  ]);
  const [a, b] = game.state.players;
  a.hasFlamingo = true;
  game.state.flamingoSeized = true;
  game.state.current = 1;

  let checked = 0;
  for (const island of game.mapDef.islands) {
    b.islandId = island.id;
    if (island.id === a.islandId) continue;
    const hint = game.flamingoHint();
    if (hint.dirs.length === 0) continue;
    checked++;
    const exits = game.exits(island.id);
    const dists = exits.map((e) => ({ dir: e.dir, d: hopsBetween(game, e.to, a.islandId) }));
    const best = Math.min(...dists.map((d) => d.d));
    for (const dir of hint.dirs) {
      const got = dists.find((d) => d.dir === dir)!;
      check(got.d === best, `hint ${dir} from ${island.id} is not the shortest way to the carrier`);
    }
  }
  console.log(`pink compass verified from ${checked} islands`);
}

function hopsBetween(game: Game, from: string, to: string): number {
  if (from === to) return 0;
  const seen = new Set([from]);
  let frontier = [from];
  let steps = 0;
  while (frontier.length > 0) {
    steps++;
    const next: string[] = [];
    for (const id of frontier) {
      for (const e of game.exits(id)) {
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

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
