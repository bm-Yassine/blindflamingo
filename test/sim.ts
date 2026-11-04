// Headless fuzz test: plays thousands of random games straight against the
// engine and screams if anything breaks an invariant.
//
// Run with: npx tsx test/sim.ts   (or esbuild-bundle + node)

import { Game } from '../src/engine/game';
import type { Arrival, DuelSetup } from '../src/engine/game';
import type { DuelMove, Rps } from '../src/engine/types';
import { MAPS } from '../src/data/maps';
import { CHARACTERS, charactersForMap } from '../src/data/characters';
import { characterById } from '../src/data/characters';
import { ITEMS } from '../src/data/items';
import { ACHIEVEMENTS, earnedBy } from '../src/data/achievements';
import { SHADOW_SHOP } from '../src/data/items';
import { WHEELS, SHADOW_ESCAPE_STEP } from '../src/data/wheels';
import { ORACLE_COST } from '../src/engine/game';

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
  const pool = charactersForMap(mapId);
  const chars = [...pool].sort(() => Math.random() - 0.5).slice(0, playerCount);
  const ports = MAPS.find((m) => m.id === mapId)?.ports;
  const game = Game.newGame(
    mapId,
    chars.map((c, i) => ({
      name: `P${i + 1}`,
      characterId: c.id,
      portId: ports ? ports[rnd(ports.length)] : undefined,
    })),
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
      if (kind !== 'coin') {
        game.useAbility(
          Game.abilityNeedsDirection(kind) ? game.availableDirs()[0] : undefined,
        );
      }
    }
    // sometimes use a random item
    if (p.items.length > 0 && Math.random() < 0.3) {
      const id = p.items[rnd(p.items.length)];
      game.useItem(id, Game.needsDirection(id) ? game.availableDirs()[0] : undefined);
    }

    // down at the Vent the ash dockers will sell the passage; up at an oracle
    // the smoke will sell a distance. Both are just gold changing hands.
    if (game.passageDownCost() !== null && Math.random() < 0.5) {
      const before = p.gold;
      const bought = game.buyPassageDown();
      if (bought) {
        check(p.deepDoorOpen, 'bought the way down but still do not know which shaft it is');
        check(p.gold < before, 'the dockers gave it away for nothing');
      }
    }
    if (game.currentIsland.type === 'oracle' && Math.random() < 0.5) game.readTheSmoke();

    // An action is a current, a door, or — in the dark — letting the wheel
    // deal again. The Vent has no currents out at all, which is the point of
    // it, so a bot that only knows headings would sit there forever.
    const dirs = game.availableDirs();
    const doors = game.doorsHere();
    const inTheDark = game.currentIsland.type === 'shadow' || game.currentIsland.type === 'vent';
    check(
      dirs.length + doors.length > 0 || inTheDark,
      `nothing to do at all on ${p.islandId} (${game.currentIsland.type}) on ${mapId}`,
    );
    if (dirs.length + doors.length === 0 && !inTheDark) break;

    const choices = dirs.length + doors.length;
    const pick = rnd(choices + (inTheDark ? 1 : 0));
    let arrival: Arrival;
    if (pick < dirs.length) {
      arrival = game.move(dirs[pick]);
    } else if (pick < choices) {
      const door = doors[pick - dirs.length];
      arrival = game.stepThrough(door.kind, door.slot);
    } else {
      arrival = game.shadowSpin();
    }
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
    const mapId = ['drift', 'shattered', 'caldera', 'earth'][g % 4];
    const pool = charactersForMap(mapId);
    const chars = [...pool].sort(() => Math.random() - 0.5).slice(0, 3);
    const ports = MAPS.find((m) => m.id === mapId)?.ports;
    const game = Game.newGame(
      mapId,
      chars.map((c, i) => ({
        name: `P${i + 1}`,
        characterId: c.id,
        portId: ports ? ports[rnd(ports.length)] : undefined,
      })),
    );
    let turns = 0;
    while (game.state.winner === null && turns < 900) {
      turns++;
      game.turnStart();
      const p = game.player;
      if (p.abilityCooldown === 0 && Math.random() < 0.5) {
        const kind = characterById(p.characterId).ability.kind;
        if (kind !== 'coin') {
          // a bearing-based power is useless without a bearing, and the three
          // newest signature titles are exactly those powers being used
          game.useAbility(
            Game.abilityNeedsDirection(kind) ? game.availableDirs()[rnd(Math.max(1, game.availableDirs().length))] : undefined,
          );
        }
      }
      if (p.items.length > 0 && Math.random() < 0.5) {
        const id = p.items[rnd(p.items.length)];
        game.useItem(id, Game.needsDirection(id) ? game.availableDirs()[0] : undefined);
      }
      if (game.passageDownCost() !== null && Math.random() < 0.6) game.buyPassageDown();

      // doors and dark-sitting, same as the main loop: without them the Vent is
      // a wall and half the Caldera is unreachable
      const dirs = game.availableDirs();
      const doors = game.doorsHere();
      const inTheDark = game.currentIsland.type === 'shadow' || game.currentIsland.type === 'vent';
      const total = dirs.length + doors.length;
      if (total === 0 && !inTheDark) break;
      const pick = rnd(total + (inTheDark ? 1 : 0));
      if (pick < dirs.length) {
        playArrival(game, game.move(dirs[pick]));
      } else if (pick < total) {
        const door = doors[pick - dirs.length];
        playArrival(game, game.stepThrough(door.kind, door.slot));
      } else {
        playArrival(game, game.shadowSpin());
      }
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
  // Deliberate stretch goals random play will not stumble into — one needs a
  // player who saves gold on purpose, the other a player who actually steers
  // for a pole. Both are proven reachable by construction below.
  const STRETCH = new Set(['fullCrew', 'whereItHolds', 'readTheDrain']);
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

// Caldrin's title needs a captain who stands in the Vent and reads it, which a
// random walker only does by accident (median 4 deliberate, and the sweep rarely
// has him there with the power ready). Prove it by construction.
{
  const game = Game.newGame('caldera', [{ name: 'Caldrin', characterId: 'caldrin' }]);
  const p = game.player;
  p.islandId = game.mapDef.ventId!;

  // away from the Vent there are no tubes, so it must not fire or cost anything
  p.islandId = game.mapDef.holds![0].seat;
  const away = game.useAbility();
  check(p.stats.shaftsRead === 0, 'Walk the Tubes fired on an island with no tubes under it');
  check(p.abilityCooldown === 0, 'a power that did nothing still went on cooldown');
  check(away.notes.join(' ').includes('no tubes'), 'Caldrin was not told why nothing happened');

  p.islandId = game.mapDef.ventId!;
  for (let i = 0; i < 5; i++) {
    p.abilityCooldown = 0;
    game.useAbility();
  }
  check(p.stats.shaftsRead === 5, `five readings should count, got ${p.stats.shaftsRead}`);
  check(p.deepDoorOpen, 'reading the shafts did not tell him which goes down');
  check(
    earnedBy(p, game.state).some((a) => a.id === 'readTheDrain'),
    'Read the Drain unreachable even after five readings',
  );
  console.log(`Read the Drain reachable: ${p.stats.shaftsRead} readings, and none wasted off-map`);
}

// Sila's title needs a captain who steers for a pole on purpose, which a random
// walker never does (median 0 crossings random, 2 deliberate). So prove it by
// construction: the Denmark Strait runs one way, and the ice-reader works it
// backwards. Four round trips out of Iceland is the whole title.
{
  const game = Game.newGame('earth', [{ name: 'Sila', characterId: 'sila', portId: 'w_is' }]);
  const p = game.player;
  check(p.islandId === 'w_is', 'Sila did not start at the port she chose');

  // the strait is genuinely one-way: nobody sails Iceland -> Greenland normally
  check(
    !game.exits('w_is').some((e) => e.to === 'w_gl'),
    'Iceland -> Greenland is not one-way, so there is nothing for the ice to open',
  );

  for (let trip = 0; trip < 4; trip++) {
    p.abilityCooldown = 0;
    game.useAbility();
    check(p.floeArmed, 'Follow the Floe did not arm');
    const back = game.availableDirs().find(
      (d) => game.exits(p.islandId, false, true).find((e) => e.dir === d)?.to === 'w_gl',
    );
    check(back !== undefined, `the ice did not open the strait on trip ${trip + 1}`);
    if (!back) break;
    game.move(back);
    check(p.islandId === 'w_gl', 'the ice opened the strait but did not lead to Greenland');
    // and ride the current back down it the way everyone else does
    const out = game.exits('w_gl').find((e) => e.to === 'w_is');
    check(out !== undefined, 'the strait does not run to Iceland after all');
    if (out) game.move(out.dir);
  }

  check(
    p.stats.polarCrossings >= 4,
    `four deliberate polar crossings should count, got ${p.stats.polarCrossings}`,
  );
  check(
    earnedBy(p, game.state).some((a) => a.id === 'whereItHolds'),
    'Where It Holds unreachable even after four polar crossings against the current',
  );
  check(
    !earnedBy(p, game.state).some((a) => a.id === 'againstTheTide'),
    'Sila earned Dravos’s title — the two counters are bleeding into each other',
  );
  console.log(
    `Where It Holds reachable: ${p.stats.polarCrossings} polar crossings, ${p.stats.currentsBroken} currents broken`,
  );
}

// ---------------------------------------------------------------- map shape
//
// Dead ends and one-way funnels are deliberate, and so are the sealed places:
// no current sails out of the Shadow Realm, and none sails out of the Caldera's
// Vent either. That is the point of both. What must hold is that "sealed" never
// means "stuck forever".
//
// Two of the four maps cannot be checked by following currents alone:
//   - the Caldera's halves are sealed from EACH OTHER on purpose, so its south
//     ring is genuinely unreachable from its northern start by sail. The glass
//     chambers are the crossing, and they are doors, not headings.
//   - its deep isles hang behind the Vent's seam, which is also a door.
// So reachability is measured over currents AND doors, the way a player
// experiences it, and the pure-current graph is checked separately for the one
// thing it is still responsible for: that nothing is stranded inside its half.
{
  for (const map of MAPS) {
    const probe = Game.newGame(map.id, [{ name: 'S', characterId: 'kaelen' }]);

    /** doors out of an island: chamber partners, the Vent's seam, the shafts up */
    const doorsFrom = (id: string): string[] => {
      const out: string[] = [];
      const partner = probe.state.chamberPairs[id];
      if (partner) out.push(partner);
      const shaft = probe.state.deepExits[id];
      if (shaft) out.push(shaft);
      if (map.ventId === id && map.deepIsles?.length) out.push(map.deepIsles[0]);
      return out;
    };

    const reach = (from: string, reverseOneWays = false, withDoors = true): Set<string> => {
      const seen = new Set([from]);
      const q = [from];
      while (q.length > 0) {
        const cur = q.shift()!;
        const next = [
          ...probe.exits(cur, reverseOneWays).map((e) => e.to),
          ...(withDoors ? doorsFrom(cur) : []),
        ];
        for (const to of next) {
          if (!seen.has(to)) {
            seen.add(to);
            q.push(to);
          }
        }
      }
      return seen;
    };

    const fromStart = reach(map.start);
    const sealed = map.islands.filter((i) => i.sealed);
    // where the bird actually has to end up — one island on the old maps, one
    // per hold on the Caldera, one per choosable port on the Turning World
    const finishes = map.ports ?? (map.holds ? map.holds.map((h) => h.seat) : [map.start]);

    for (const isle of map.islands) {
      const ways = probe.exits(isle.id).length + doorsFrom(isle.id).length;
      check(ways > 0 || isle.sealed, `${map.id}: ${isle.id} has no way out at all`);
      check(fromStart.has(isle.id), `${map.id}: ${isle.id} is unreachable from the start`);
      if (!isle.sealed) {
        for (const f of finishes) {
          check(
            reach(isle.id).has(f),
            `${map.id}: ${isle.id} is stranded — it can never reach the finish at ${f}`,
          );
        }
      }
    }

    // the dark: sealed to ordinary sailing, but never a dead end. Every sealed
    // island must be escapable one of the honest ways — riding a one-way
    // current backwards, taking a door, or spinning until it lets go.
    for (const isle of sealed) {
      check(
        !reach(isle.id, false, false).has(finishes[0]),
        `${map.id}: ${isle.id} is flagged sealed but you can just sail out of it`,
      );
      const byStorm = reach(isle.id, true, false).size > 1;
      const byDoor = reach(isle.id, false, true).size > 1;
      check(
        byStorm || byDoor,
        `${map.id}: ${isle.id} is sealed with NO way out — neither Storm Step nor a door`,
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
      for (const f of finishes) {
        check(reach(c).has(f), `${map.id}: cannot carry the bird from ${c} to the finish at ${f}`);
      }
    }

    // ------------------------------------------------- the Caldera's own rules
    if (map.holds || map.chambers) {
      const halfOf = new Map(map.islands.map((i) => [i.id, i.half]));

      // THE rule of the map: not one current crosses between the halves
      for (const e of map.edges) {
        const a = halfOf.get(e.from);
        const b = halfOf.get(e.to);
        check(
          !(a && b && a !== b),
          `${map.id}: the current ${e.from}->${e.to} crosses between the halves`,
        );
      }

      // a chamber must always land you in the OTHER half, or it is not a crossing
      for (const [from, to] of Object.entries(probe.state.chamberPairs)) {
        check(
          halfOf.get(from) !== halfOf.get(to),
          `${map.id}: chamber ${from} is wired to ${to} in its own half`,
        );
        check(
          probe.state.chamberPairs[to] === from,
          `${map.id}: chamber wiring is not symmetric (${from}->${to})`,
        );
      }

      // the shafts out of the deep: one surfaces north, one south
      const landings = Object.values(probe.state.deepExits).map((id) => halfOf.get(id));
      check(
        landings.length === 2,
        `${map.id}: expected 2 shafts out of the deep, got ${landings.length}`,
      );
      check(
        new Set(landings).size === 2,
        `${map.id}: both shafts out of the deep surface in the same half (${landings.join(',')})`,
      );

      // each sealed half has to carry a full set, because a captain may never
      // find a way across and still has to have a game
      for (const h of ['north', 'south'] as const) {
        const arc = map.islands.filter((i) => i.half === h);
        for (const t of ['village', 'desert', 'harbour', 'war', 'springs', 'oracle'] as const) {
          check(
            arc.some((i) => i.type === t),
            `${map.id}: the ${h} half has no ${t} — a sealed half needs one of everything`,
          );
        }
      }

      // every hold seat must be reachable from anywhere in its own half without
      // ever needing a crossing: a captain who is already home can get home
      for (const h of map.holds ?? []) {
        const seatHalf = halfOf.get(h.seat);
        for (const i of map.islands.filter((x) => x.half === seatHalf)) {
          check(
            reach(i.id, false, false).has(h.seat),
            `${map.id}: ${h.name}'s seat is unreachable from ${i.id} inside its own half`,
          );
        }
      }
    }

    // captains locked to one map must never be offerable on another
    for (const c of CHARACTERS) {
      const offered = charactersForMap(map.id).includes(c);
      check(
        offered === (!c.maps || c.maps.includes(map.id)),
        `${map.id}: ${c.id} is offered incorrectly`,
      );
    }

    const doorCount = map.islands.reduce((a, i) => a + doorsFrom(i.id).length, 0);
    console.log(
      `${map.id}: ${map.islands.length} islands · ${sealed.length} sealed (escapable, not stranded)` +
        ` · ${doorCount} doors · ${finishes.length} finish line(s)` +
        ` · candidates: ${map.flamingoCandidates.join(', ')}`,
    );
  }
}

// Ports: picking one at setup must make it BOTH where you start and where the
// bird has to come back to. Four captains, four finish lines.
{
  const picks = ['w_jp', 'w_cl', 'w_ke', 'w_is'];
  const game = Game.newGame(
    'earth',
    picks.map((portId, i) => ({ name: `P${i + 1}`, characterId: CHARACTERS[i].id, portId })),
  );
  game.state.players.forEach((p, i) => {
    check(p.islandId === picks[i], `${p.name} did not start at the port they chose`);
    check(p.homeId === picks[i], `${p.name}'s finish line is not the port they chose`);
  });
  check(
    new Set(game.state.players.map((p) => p.homeId)).size === picks.length,
    'four captains should have four different finish lines',
  );
  // a port nobody offered must be refused rather than silently honoured
  const bogus = Game.newGame('earth', [{ name: 'X', characterId: 'kaelen', portId: 'w_bt' }]);
  const ports = MAPS.find((m) => m.id === 'earth')!.ports!;
  check(ports.includes(bogus.player.homeId), 'an off-list port was accepted as a home');
  console.log(`ports: ${picks.length} captains, ${picks.length} finish lines, off-list ports refused`);
}

// Holds: a captain of the hold's race always gets theirs; everybody else takes
// a leftover. Caldrin is from the Vent and has no hold, so he is always a guest.
{
  const cal = MAPS.find((m) => m.id === 'caldera')!;
  const game = Game.newGame('caldera', [
    { name: 'D', characterId: 'dravos' },   // Dragonborn
    { name: 'L', characterId: 'lysandra' }, // Elf
    { name: 'C', characterId: 'caldrin' },  // Salamandrin — no hold exists
  ]);
  const holdOf = (seat: string) => cal.holds!.find((h) => h.seat === seat)!;
  check(holdOf(game.state.players[0].homeId).race === 'Dragonborn', 'Dravos was not sent to Emberhold');
  check(holdOf(game.state.players[1].homeId).race === 'Elf', 'Lysandra was not sent to Rootwater');
  const guest = holdOf(game.state.players[2].homeId);
  check(guest.race !== 'Dragonborn' && guest.race !== 'Elf', 'Caldrin took a hold already spoken for');
  // and everyone starts INSIDE their own hold, not merely near it
  game.state.players.forEach((p) => {
    check(
      holdOf(p.homeId).islands.includes(p.islandId),
      `${p.name} started outside their own hold`,
    );
  });
  check(
    new Set(game.state.players.map((p) => p.homeId)).size === 3,
    'two captains were handed the same hold',
  );
  console.log(
    `holds: race-matched first, leftovers after — ${game.state.players.map((p) => holdOf(p.homeId).name).join(', ')}`,
  );
}

// The Vent, end to end. It has to behave exactly like the Shadow Realm until a
// captain knows which shaft goes down, and like a junction afterwards.
{
  const game = Game.newGame('caldera', [{ name: 'V', characterId: 'kaelen' }]);
  const cal = game.mapDef;
  const p = game.player;
  p.islandId = cal.ventId!;

  check(game.exits(p.islandId).length === 0, 'the Vent has a current leading out of it');
  check(!p.deepDoorOpen, 'a captain starts out already knowing the way down');
  check(game.doorsHere().length === 0, 'the Vent showed its shafts before anyone knew of them');

  // paying is one of the two ways to learn it
  const cost = game.passageDownCost();
  check(cost === cal.ventDoorCost, `the dockers quoted ${cost}, not ${cal.ventDoorCost}`);
  check(game.buyPassageDown() === null, 'the dockers sold the way down to a captain who could not pay');
  p.gold = 100;
  check(game.buyPassageDown() !== null, 'the dockers refused a captain who could pay');
  check(p.deepDoorOpen, 'paying the dockers taught nothing');
  check(p.gold === 100 - cal.ventDoorCost!, 'the dockers charged the wrong amount');
  check(game.passageDownCost() === null, 'the dockers are still selling what you already know');

  // now it is a junction: three shafts, exactly one of which goes down
  const doors = game.doorsHere();
  check(doors.length === 3, `the Vent offered ${doors.length} shafts, not 3`);
  check(
    doors.every((d) => d.kind === 'ventShaft' && typeof d.slot === 'number'),
    'a Vent shaft came through without a slot',
  );
  const deepSlot = game.state.ventDeepSlot;
  check(deepSlot >= 0 && deepSlot < 3, `the deep shaft is slot ${deepSlot}`);

  // the one that goes down is FIXED for the whole game; the other two are not
  const sides = new Set<string>();
  for (let i = 0; i < 40; i++) {
    game.shadowSpin();
    p.islandId = cal.ventId!; // the wheel may have thrown us out; climb back in
    check(game.state.ventDeepSlot === deepSlot, 'the deep shaft moved between visits');
    sides.add(game.state.ventShuffle.join(','));
  }
  check(sides.size === 2, 'the Vent’s two up-shafts never swapped sides');

  // and taking the deep one actually goes down
  const down = game.doorsHere().find((d) => d.slot === deepSlot)!;
  const arrival = game.stepThrough(down.kind, down.slot);
  check(arrival.island.type === 'deep', `the deep shaft led to a ${arrival.island.type}`);
  check(cal.deepIsles!.includes(p.islandId), 'the deep shaft did not land in the deep');
  console.log(
    `the Vent: sealed until known · ${cal.ventDoorCost}g from the dockers · shaft ${deepSlot} goes down, always`,
  );
}

// Climbing back out of the deep: two shafts, and they do not both go the same way.
{
  const game = Game.newGame('caldera', [{ name: 'U', characterId: 'kaelen' }]);
  const shafts = Object.keys(game.state.deepExits);
  check(shafts.length === 2, `the deep has ${shafts.length} shafts up, not 2`);
  const halves = shafts.map((id) => game.island(game.state.deepExits[id]).half);
  check(new Set(halves).size === 2, `both shafts out of the deep surface ${halves[0]}`);
  for (const id of shafts) {
    game.player.islandId = id;
    const door = game.doorsHere().find((d) => d.kind === 'shaft');
    check(door !== undefined, `${id} offered no shaft up`);
    if (!door) continue;
    const arrival = game.stepThrough(door.kind, door.slot);
    check(arrival.island.half !== undefined, 'a shaft up surfaced somewhere with no half');
    check(arrival.island.type !== 'chamber', 'a shaft up handed out a free second crossing');
  }
  console.log(`out of the deep: 2 shafts, one ${halves[0]}, one ${halves[1]}`);
}

// Chambers always cross, and using one teaches you both of its ends.
{
  const game = Game.newGame('caldera', [{ name: 'C', characterId: 'kaelen' }]);
  const chambers = game.mapDef.chambers!;
  for (const id of chambers) {
    const p = game.player;
    p.islandId = id;
    p.knownChambers = [];
    const door = game.doorsHere().find((d) => d.kind === 'chamber');
    check(door !== undefined, `${id} offered no way through the glass`);
    if (!door) continue;
    check(/never been through/.test(door.hint), 'an unused chamber claimed to be familiar');
    const from = game.island(id).half;
    const arrival = game.stepThrough('chamber');
    check(arrival.island.half !== from, `chamber ${id} did not cross between halves`);
    check(
      p.knownChambers.includes(id) && p.knownChambers.includes(arrival.island.id),
      'stepping through a chamber taught neither end',
    );
    // and now it names its partner
    p.islandId = id;
    const again = game.doorsHere().find((d) => d.kind === 'chamber')!;
    check(/comes out at/.test(again.hint), 'a used chamber still will not say where it goes');
  }
  console.log(`chambers: all ${chambers.length} cross halves, and using one maps both ends`);
}

// The hot springs and the oracle: one gives a cooldown back, one sells a number.
{
  const game = Game.newGame('caldera', [{ name: 'S', characterId: 'lysandra' }]);
  const cal = game.mapDef;
  const p = game.player;

  const spring = cal.islands.find((i) => i.type === 'springs')!;
  p.abilityCooldown = 3;
  p.islandId = spring.id;
  game.state.phase = 'review';
  // arrive the way a captain does, by sailing in from a neighbour
  const approach = game.exits(spring.id)[0];
  p.islandId = approach.to;
  const back = game.exits(p.islandId).find((e) => e.to === spring.id)!;
  game.move(back.dir);
  check(p.abilityCooldown === 0, `the spring left ${p.abilityCooldown} turns on the cooldown`);

  const oracle = cal.islands.find((i) => i.type === 'oracle')!;
  p.islandId = oracle.id;
  p.gold = 0;
  check(game.readTheSmoke() === null, 'the smoke talked to a captain with no money');
  p.gold = ORACLE_COST + 5;
  const told = game.readTheSmoke();
  check(told !== null, 'the smoke refused a captain who paid');
  check(p.gold === 5, `the smoke charged ${ORACLE_COST + 5 - p.gold}, not ${ORACLE_COST}`);
  check(
    told !== null && told.some((line) => /sail/.test(line)),
    'the smoke was paid and said nothing about distance',
  );
  // it must never leak a heading
  check(
    told !== null && !told.some((l) => /north|south|east|west/i.test(l)),
    'the smoke gave away a direction, which is the one thing it must not do',
  );
  console.log(`springs reset the cooldown · the smoke sells a distance for ${ORACLE_COST}g and no heading`);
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
