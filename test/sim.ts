// Headless fuzz test: plays thousands of random games straight against the
// engine and screams if anything breaks an invariant.
//
// Run with: npx tsx test/sim.ts   (or esbuild-bundle + node)

import { Game } from '../src/engine/game';
import type { Arrival, Rps } from '../src/engine/game';
import { MAPS } from '../src/data/maps';
import { CHARACTERS } from '../src/data/characters';
import { characterById } from '../src/data/characters';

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

function assertInvariants(game: Game, label: string): void {
  for (const p of game.state.players) {
    check(p.gold >= 0, `${label}: negative gold (${p.gold}) for ${p.name}`);
    check(
      game.mapDef.islands.some((i) => i.id === p.islandId),
      `${label}: player on unknown island ${p.islandId}`,
    );
  }
  const carriers = game.state.players.filter((p) => p.hasFlamingo).length;
  check(carriers <= 1, `${label}: ${carriers} flamingo carriers`);
  if (game.state.flamingoSeized && game.state.winner === null) {
    check(carriers === 1, `${label}: flamingo seized but no carrier`);
  }
}

function playArrival(game: Game, arrival: Arrival, depth = 0): void {
  if (arrival.won) return;
  if (arrival.duel) {
    const result = game.resolveDuel(arrival.duel, RPS[rnd(3)]);
    if (result.won) return;
  }
  if (arrival.shop) {
    // sometimes buy something affordable
    for (const id of arrival.shop) {
      if (Math.random() < 0.3) game.buy(id);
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

function playGame(mapId: string, playerCount: number, maxTurns: number): { won: boolean; turns: number } {
  const chars = [...CHARACTERS].sort(() => Math.random() - 0.5).slice(0, playerCount);
  const game = Game.newGame(
    mapId,
    chars.map((c, i) => ({ name: `P${i + 1}`, characterId: c.id })),
  );

  let turns = 0;
  while (game.state.winner === null && turns < maxTurns) {
    turns++;
    const p = game.player;

    // sometimes use an ability
    if (p.abilityCooldown === 0 && Math.random() < 0.25) {
      const kind = characterById(p.characterId).ability.kind;
      if (kind !== 'coin') game.useAbility();
    }
    // sometimes use a random item
    if (p.items.length > 0 && Math.random() < 0.3) {
      game.useItem(p.items[rnd(p.items.length)]);
    }

    const dirs = game.availableDirs();
    check(dirs.length > 0, `no exits from ${p.islandId} on ${mapId}`);
    if (dirs.length === 0) break;

    const arrival = game.move(dirs[rnd(dirs.length)]);
    playArrival(game, arrival);
    assertInvariants(game, `${mapId} turn ${turns}`);

    if (game.state.winner !== null) break;
    game.endTurn();

    // save/load roundtrip must not lose anything
    const json = JSON.stringify(game.state);
    check(JSON.parse(json).players.length === playerCount, 'state not serializable');
  }

  return { won: game.state.winner !== null, turns };
}

// ---------------------------------------------------------------- run

for (const map of MAPS) {
  for (const players of [1, 2, 3, 4]) {
    let wins = 0;
    let totalTurns = 0;
    const games = 250;
    for (let g = 0; g < games; g++) {
      const cap = map.id === 'drift' ? 400 : 1500;
      const res = playGame(map.id, players, cap);
      if (res.won) {
        wins++;
        totalTurns += res.turns;
      }
    }
    const avg = wins > 0 ? Math.round(totalTurns / wins) : 0;
    console.log(
      `${map.id} / ${players}p: ${wins}/${games} games finished, avg ${avg} turns (~${Math.round(avg / players)} rounds) when won`,
    );
    check(wins > games * 0.9, `${map.id}/${players}p: too many unfinished games (${wins}/${games})`);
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

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} FAILURES`);
process.exit(failures === 0 ? 0 : 1);
