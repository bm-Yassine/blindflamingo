import { el, $, $$, esc, sleep } from './dom';
import {
  boatSVG,
  compassHTML,
  flamingoFigure,
  islandSVG,
  portraitSVG,
  wheelSVG,
  wheelTargetRotation,
} from './art';
import { sfx } from './sound';
import { Game, ORACLE_COST } from '../engine/game';
import type {
  Arrival,
  DuelResult,
  DuelSetup,
  Encounter,
  PlayerSnapshot,
  Reveal,
  SharedSight,
  ShopStock,
  SpinRecord,
} from '../engine/game';
import { characterById } from '../data/characters';
import { itemById } from '../data/items';
import { itemIcon, uiIcon } from './icons';
import { WHEELS } from '../data/wheels';
import type { Dir, DuelMove, Rps } from '../engine/types';
import { DIR_LABEL, DUEL_GAMES } from '../engine/types';

export interface GameScreenActions {
  onMenu(): void;
  onGameOver(): void;
}

/**
 * What the player is currently allowed to SEE. It deliberately lags behind the
 * engine: the engine resolves a whole arrival the moment you pick a direction,
 * but gold, items and your position only catch up as each wheel finishes
 * spinning and its overlay is dismissed.
 */
interface ViewPlayer {
  gold: number;
  items: string[];
  companions: string[];
  cosmetics: string[];
  allies: number[];
  hasFlamingo: boolean;
}

const RPS_FACE: Record<Rps, string> = { rock: '✊', paper: '✋', scissors: '✌️' };

const DIR_SHIFT: Record<Dir, [number, number]> = {
  N: [0, -70], NE: [96, -52], E: [130, 0], SE: [96, 52],
  S: [0, 70], SW: [-96, 52], W: [-130, 0], NW: [-96, -52],
};

export function gameScreen(game: Game, actions: GameScreenActions): HTMLElement {
  const root = el(`
    <div class="screen game-screen">
      <header class="topbar">
        <button class="btn tiny" data-act="menu">☰</button>
        <div class="player-chips"></div>
        <div class="round-tag"></div>
      </header>
      <div class="hunt-banner hidden"></div>
      <main class="board">
        <section class="col col-island">
          <div class="island-panel">
            <div class="island-stage">
              <div class="island-layers"></div>
              <div class="sail-boat">${boatSVG()}</div>
            </div>
            <div class="island-name"></div>
            <div class="event-feed"></div>
          </div>
          <div class="who"></div>
        </section>
        <section class="col col-mid">
          <div class="bag"></div>
          <div class="compass-holder"></div>
          <div class="turn-actions"></div>
        </section>
        <section class="col col-log">
          <div class="log-card">
            <div class="log-title">📜 Captain's log</div>
            <div class="log-list"></div>
          </div>
        </section>
      </main>
      <div class="overlay hidden"></div>
    </div>
  `);

  const overlay = $(root, '.overlay');
  const layers = $(root, '.island-layers');
  const stage = $(root, '.island-stage');

  let view: ViewPlayer[] = [];
  let shownIslandId = '';
  let lastSpins: SpinRecord[] = [];
  let busy = false;

  // ------------------------------------------------------------ view state

  function syncView(): void {
    view = game.state.players.map((p) => ({
      gold: p.gold,
      items: [...p.items],
      companions: [...p.companions],
      cosmetics: [...p.cosmetics],
      allies: [...p.allies],
      hasFlamingo: p.hasFlamingo,
    }));
  }

  /** let one wheel's result through, now that its overlay has closed */
  async function applySnapshot(snap: PlayerSnapshot): Promise<void> {
    const v = view[game.state.current];
    v.gold = snap.gold;
    v.items = [...snap.items];
    v.companions = [...snap.companions];
    v.hasFlamingo = snap.hasFlamingo;
    update();
    if (snap.islandId !== shownIslandId) {
      await showIsland(snap.islandId, null);
      update(); // the sky has to follow the island you were just dumped on
    }
  }

  // ------------------------------------------------------------ island art

  async function showIsland(islandId: string, dir: Dir | null): Promise<void> {
    const island = game.island(islandId);
    // the bird and the hidden animal are only drawn where they actually are,
    // and only while nobody has claimed them
    const flamingo = islandId === game.state.flamingoAt && !game.state.flamingoSeized;
    const pet =
      game.state.secretPet.islandId === islandId && game.state.secretPet.foundBy === null
        ? game.state.secretPet.companionId
        : null;
    const fresh = el(`<div class="island-layer">${islandSVG(island, { flamingo, pet })}</div>`);
    const old = layers.querySelector('.island-layer') as HTMLElement | null;

    shownIslandId = islandId;

    if (!old) {
      layers.appendChild(fresh);
      updateIslandName();
      wireIslandPickups();
      return;
    }

    const [dx, dy] = dir ? DIR_SHIFT[dir] : [0, 0];
    const spin = dir ? '' : ' rotate(-8deg)';

    fresh.style.transform = `translate(${dx}px, ${dy}px) scale(0.9)${spin}`;
    fresh.style.opacity = '0';
    layers.appendChild(fresh);
    updateIslandName();

    // force a reflow so the browser animates from the offset position
    void fresh.offsetWidth;

    const ease = 'transform 760ms cubic-bezier(0.22, 0.72, 0.2, 1), opacity 560ms ease';
    fresh.style.transition = ease;
    fresh.style.transform = 'none';
    fresh.style.opacity = '1';

    old.style.transition = ease;
    old.style.transform = `translate(${-dx}px, ${-dy}px) scale(0.9)${dir ? '' : ' rotate(8deg)'}`;
    old.style.opacity = '0';

    await sleep(780);
    old.remove();
    wireIslandPickups();
  }

  function updateIslandName(): void {
    if (!shownIslandId) return;
    const island = game.island(shownIslandId);
    const carrying = view[game.state.current]?.hasFlamingo;
    $(root, '.island-name').innerHTML =
      `<b>${esc(island.name)}</b>${carrying ? ' <span class="glow-tag">🦩 the Flamingo is with you</span>' : ''}`;
  }

  /** the boat crossing the panel, before the islands swap */
  async function playSailOff(): Promise<void> {
    stage.classList.add('sailing');
    await sleep(520);
    stage.classList.remove('sailing');
  }

  // ------------------------------------------------------------ rendering

  function update(): void {
    const s = game.state;
    const p = game.player;
    const v = view[s.current];
    const c = characterById(p.characterId);
    const hint = game.flamingoHint();

    // the whole screen tints to match where you are
    const shownType = shownIslandId ? game.island(shownIslandId).type : 'simple';
    root.className = `screen game-screen bg-${shownType}${v.hasFlamingo ? ' carrying' : ''}`;

    $(root, '.round-tag').textContent = `Round ${s.round}`;

    $(root, '.player-chips').innerHTML = s.players
      .map((q) => {
        const qc = characterById(q.characterId);
        const qv = view[q.id];
        const pact = q.id !== s.current && v.allies.includes(q.id);
        return `<div class="chip ${q.id === s.current ? 'active' : ''} ${qv.hasFlamingo ? 'carrier' : ''} ${pact ? 'allied' : ''}"
          ${pact ? `title="you have a pact with ${esc(q.name)}"` : ''}>
          <span class="chip-dot" style="background:${qc.colors.main}"></span>
          ${esc(q.name)} <b>${qv.gold}g</b>${pact ? ' 🤝' : ''}${qv.hasFlamingo ? ' 🦩' : ''}${qv.companions
            .map((id) => itemIcon(id, 16))
            .join('')}
        </div>`;
      })
      .join('');

    // the hunt banner
    const banner = $(root, '.hunt-banner');
    if (hint.active) {
      banner.classList.remove('hidden');
      banner.innerHTML = hint.here
        ? `🦩 <b>${esc(hint.carrierName)}</b> is standing right here with the Flamingo.`
        : hint.dirs.length > 0
          ? `🦩 <b>${esc(hint.carrierName)}</b> carries the Flamingo — your compass burns pink toward <b>${hint.dirs
              .map((d) => DIR_LABEL[d])
              .join(' / ')}</b>.`
          : `🦩 <b>${esc(hint.carrierName)}</b> carries the Flamingo — but no current from here reaches them.`;
    } else if (s.flamingoSeized && v.hasFlamingo) {
      banner.classList.remove('hidden');
      banner.innerHTML =
        `🦩 You are carrying the Flamingo. Everyone can see you. ` +
        `<b>Carry it to ${esc(game.island(p.homeId).name)}.</b>`;
    } else {
      banner.classList.add('hidden');
      banner.innerHTML = '';
    }

    updateIslandName();

    $(root, '.who').innerHTML = `
      ${portraitSVG(c, 64, v.cosmetics)}
      <div class="who-info">
        <b>${esc(p.name)}</b> <small>${esc(c.epithet)}</small>
        <div class="gold">${uiIcon('gold', 18)} ${v.gold} gold</div>
        <div class="home-note" title="This is where you must bring the Flamingo. Every captain has their own.">
          🏠 home: <b>${esc(game.island(p.homeId).name)}</b>${
            p.islandId === p.homeId ? ' <small>— you are standing in it</small>' : ''
          }</div>
        ${
          v.companions.length > 0 || v.allies.length > 0
            ? `<div class="companions">${v.companions
                .map(
                  (id) =>
                    `<span class="companion" title="${esc(itemById(id).description)}">${itemIcon(id, 22)}</span>`,
                )
                .join('')}${v.allies
                .map((id) => {
                  const ally = s.players[id];
                  const ac = characterById(ally.characterId);
                  return `<span class="companion pact" style="border-color:${ac.colors.main}"
                    title="pact with ${esc(ally.name)}">🤝</span>`;
                })
                .join('')}</div>`
            : ''
        }
      </div>
      <button class="btn small ability ${p.abilityCooldown > 0 ? 'off' : ''}" data-act="ability"
        title="${esc(c.ability.description)}">
        ${esc(c.ability.name)}${p.abilityCooldown > 0 ? ` (${p.abilityCooldown})` : ''}
      </button>`;

    $(root, '.bag').innerHTML =
      `<div class="bag-title">Bag</div>` +
      (v.items.length === 0
        ? '<p class="soft">empty… the harbours sell nice things</p>'
        : v.items
            .map((id, idx) => {
              const item = itemById(id);
              return `<button class="item-btn" data-item="${idx}" title="${esc(item.description)}">
                ${itemIcon(id, 20)} ${esc(item.name)}</button>`;
            })
            .join(''));

    const canMove = s.phase === 'review' && !busy;
    $(root, '.compass-holder').innerHTML = canMove
      ? compassHTML({
          available: game.availableDirs(),
          mystery: p.teleportNext,
          hint: hint.dirs,
          hintHere: hint.here,
        })
      : '';

    const here = game.island(p.islandId);
    const onShownIsland = shownIslandId === p.islandId;
    const inTheDark = onShownIsland && (here.type === 'shadow' || here.type === 'vent');
    const doors = onShownIsland ? game.doorsHere() : [];
    const dockers = onShownIsland ? game.passageDownCost() : null;
    const canSail = game.availableDirs().length > 0;

    const doorBtns = doors
      .map(
        (d, i) =>
          `<button class="btn small door" data-door="${i}" title="${esc(d.hint)}">
             🚪 ${esc(d.label)}</button>`,
      )
      .join('');
    const dockerBtn =
      dockers !== null
        ? `<button class="btn small docker ${p.gold < dockers ? 'off' : ''}" data-act="buy-down"
             title="The ash dockers will tell you which of the three shafts goes down.">
             🕯️ Ask the dockers which shaft goes down — ${dockers}g</button>`
        : '';
    const oracleBtn =
      onShownIsland && here.type === 'oracle'
        ? `<button class="btn small oracle ${p.gold < ORACLE_COST ? 'off' : ''}" data-act="smoke"
             title="A distance. Not a direction.">
             💨 Pay the smoke — ${ORACLE_COST}g</button>`
        : '';

    $(root, '.turn-actions').innerHTML = `
      ${
        s.phase === 'after' && !busy
          ? `${myrrhanRespinBtn()}<button class="btn big glow" data-act="end">End Turn</button>`
          : s.phase === 'review' && !busy
            ? `<p class="soft center">${
                canSail
                  ? 'pick a direction to sail ⛵'
                  : doors.length > 0
                    ? 'no current leaves this place — but there are doors'
                    : 'no current leaves this place'
              }</p>${doorBtns}${dockerBtn}${oracleBtn}${
                inTheDark
                  ? `<button class="btn small dark-spin" data-act="shadow-spin">🌑 Stay, and let the dark deal again</button>`
                  : ''
              }`
            : ''
      }`;

    $(root, '.log-list').innerHTML = s.log
      .slice()
      .reverse()
      .map((l) => `<div>${esc(l)}</div>`)
      .join('');

    wire();
  }

  function myrrhanRespinBtn(): string {
    const p = game.player;
    const c = characterById(p.characterId);
    if (c.ability.kind !== 'coin' || p.abilityCooldown > 0 || lastSpins.length === 0) return '';
    return `<button class="btn small coin" data-act="respin">🪙 Flip the Lucky Coin (re-spin)</button>`;
  }

  function wireIslandPickups(): void {
    $$(root, '[data-pickup]').forEach((g) => {
      const kind = g.dataset.pickup;
      const go = (): void => {
        if (kind === 'flamingo') void handleTakeFlamingo();
        else void handleAdoptPet();
      };
      g.addEventListener('click', go);
      g.addEventListener('keydown', (ev) => {
        const k = (ev as KeyboardEvent).key;
        if (k === 'Enter' || k === ' ') { ev.preventDefault(); go(); }
      });
    });
  }

  function wire(): void {
    $$(root, '.compass-dir:not(.off)').forEach((b) =>
      b.addEventListener('click', () => void handleMove(b.dataset.dir as Dir)),
    );
    $$(root, '[data-item]').forEach((b) =>
      b.addEventListener('click', () => void handleItem(Number(b.dataset.item))),
    );
    const ability = root.querySelector('[data-act="ability"]:not(.off)');
    if (ability) ability.addEventListener('click', () => void handleAbility());
    const end = root.querySelector('[data-act="end"]');
    if (end) end.addEventListener('click', () => void handleEndTurn());
    const respin = root.querySelector('[data-act="respin"]');
    if (respin) respin.addEventListener('click', () => void handleRespin());
    const dark = root.querySelector('[data-act="shadow-spin"]');
    if (dark) dark.addEventListener('click', () => void handleShadowSpin());
    $$(root, '[data-door]').forEach((b) =>
      b.addEventListener('click', () => void handleDoor(Number(b.dataset.door))),
    );
    const down = root.querySelector('[data-act="buy-down"]:not(.off)');
    if (down) down.addEventListener('click', () => void handleBuyDown());
    const smoke = root.querySelector('[data-act="smoke"]:not(.off)');
    if (smoke) smoke.addEventListener('click', () => void handleSmoke());
    wireIslandPickups();
  }

  // ------------------------------------------------------------ event feed

  function clearFeed(): void {
    $(root, '.event-feed').innerHTML = '';
  }

  async function feed(text: string, cls = ''): Promise<void> {
    const line = el(`<p class="feed-line ${cls}">${esc(text)}</p>`);
    $(root, '.event-feed').appendChild(line);
    await sleep(60);
    line.classList.add('shown');
    await sleep(620);
  }

  // ------------------------------------------------------------ overlays

  function showOverlay(html: string, cls = ''): HTMLElement {
    overlay.innerHTML = `<div class="overlay-card ${cls}">${html}</div>`;
    overlay.classList.remove('hidden');
    return $(overlay, '.overlay-card');
  }

  function hideOverlay(): void {
    overlay.classList.add('hidden');
    overlay.innerHTML = '';
  }

  function waitForClick(card: HTMLElement, selector: string): Promise<void> {
    return new Promise<void>((resolve) => {
      $(card, selector).addEventListener('click', () => resolve());
    });
  }

  /**
   * The wheel. Nothing the wheel did is visible anywhere else on screen until
   * this resolves — the reward lands when the wheel is dismissed, not before.
   */
  async function playSpin(record: SpinRecord): Promise<void> {
    const wheel = WHEELS[record.wheel];
    const card = showOverlay(`
      <h3 class="wheel-title">${esc(wheel.name)}</h3>
      ${wheelSVG(wheel, `wheel-${Date.now()}`)}
      <p class="wheel-result"></p>
      <button class="btn wheel-take hidden" data-act="take">Take it</button>
    `);
    await sleep(320);

    const rotor = $(card, '.wheel-rotor');
    const target = wheelTargetRotation(wheel, record.segmentId);
    const duration = 3200;
    rotor.style.transition = `transform ${duration}ms cubic-bezier(0.12, 0.82, 0.16, 1)`;
    rotor.style.transform = `rotate(${target}deg)`;

    // ticks that slow down with the wheel
    const start = performance.now();
    const tickLoop = (): void => {
      const t = (performance.now() - start) / duration;
      if (t >= 1) return;
      sfx.tick();
      setTimeout(tickLoop, 40 + t * t * 260);
    };
    tickLoop();

    await sleep(duration + 180);
    // dim everything except the slice that actually landed
    card.querySelectorAll('.wheel-slice, .wheel-label').forEach((n) => {
      n.classList.add((n as SVGElement).dataset.seg === record.segmentId ? 'landed' : 'dimmed');
    });
    $(card, '.wheel-result').textContent = record.label;
    const isGood = /\+|gift|dawn|pity/i.test(record.label);
    (isGood ? sfx.good : sfx.bad)();

    const take = $(card, '[data-act="take"]');
    take.classList.remove('hidden');
    await waitForClick(card, '[data-act="take"]');
    hideOverlay();

    // only now does the world find out what the wheel did
    await applySnapshot(record.after);
    for (const note of record.notes) await feed(note, 'note');
  }

  async function playReveals(reveals: Reveal[], title: string): Promise<void> {
    const card = showOverlay(`
      <h3>${esc(title)}</h3>
      <div class="reveal-list">
        ${reveals
          .map(
            (r) => `<div class="reveal-row"><b>${DIR_LABEL[r.dir]}</b>${
              r.depth > 1 ? ` <span class="depth">·${r.depth} islands out</span>` : ''
            } — ${esc(r.name)}
              <small>${esc(r.vibe)}</small></div>`,
          )
          .join('')}
      </div>
      <p class="soft">✍️ write it down before it fades!</p>
      <button class="btn" data-act="ok">Noted</button>
    `);
    await waitForClick(card, '[data-act="ok"]');
    hideOverlay();
  }

  // ------------------------------------------------------------ duels

  function moveControls(setup: DuelSetup): string {
    if (setup.gameId === 'rps') {
      return `<div class="rps-row">
        <button class="rps-btn" data-rps="rock">✊<span>rock</span></button>
        <button class="rps-btn" data-rps="paper">✋<span>paper</span></button>
        <button class="rps-btn" data-rps="scissors">✌️<span>scissors</span></button>
      </div>`;
    }
    const max = setup.gameId === 'tide' ? 20 : 10;
    const cls = setup.gameId === 'dive' ? 'dive-grid' : 'tide-grid';
    return `<div class="num-grid ${cls}">
      ${Array.from({ length: max }, (_, i) => i + 1)
        .map((n) => `<button class="num-btn" data-num="${n}">${n}</button>`)
        .join('')}
    </div>`;
  }

  /** ask whoever is at the helm right now for a secret move */
  async function askMove(setup: DuelSetup, who: string, sub: string): Promise<DuelMove> {
    const def = DUEL_GAMES[setup.gameId];
    const card = showOverlay(`
      <h3>⚔️ ${esc(def.name)}</h3>
      <p class="duel-who">${esc(who)}</p>
      <p>${esc(sub)}</p>
      ${moveControls(setup)}
      <p class="soft">${esc(def.hint)}</p>
    `, 'duel-card');

    return new Promise<DuelMove>((resolve) => {
      $$(card, '[data-rps]').forEach((b) =>
        b.addEventListener('click', () => {
          sfx.tick();
          resolve({ kind: 'rps', value: b.dataset.rps as Rps });
        }),
      );
      $$(card, '[data-num]').forEach((b) =>
        b.addEventListener('click', () => {
          sfx.tick();
          resolve({ kind: 'number', value: Number(b.dataset.num) });
        }),
      );
    });
  }

  /** a full-card curtain so the next captain doesn't see the last one's pick */
  async function passDevice(name: string, line: string): Promise<void> {
    const card = showOverlay(`
      <div class="pass-helm">
        <div class="pass-eyes">🙈</div>
        <h3>Pass the device to ${esc(name)}</h3>
        <p class="soft">${esc(line)}</p>
        <button class="btn big" data-act="ready">I'm looking away — go</button>
      </div>
    `, 'pass-card');
    await waitForClick(card, '[data-act="ready"]');
  }

  function describeMove(move: DuelMove): string {
    if (move.kind === 'rps') return RPS_FACE[move.value];
    return String(move.value);
  }

  function duelSummary(setup: DuelSetup, result: DuelResult): string {
    if (setup.gameId === 'tide') {
      const a = result.challengerMove.kind === 'number' ? result.challengerMove.value : 0;
      const b = result.defenderMove.kind === 'number' ? result.defenderMove.value : 0;
      return `The tide was <b>${result.secret}</b> · you were off by ${Math.abs(a - result.secret)}, they were off by ${Math.abs(b - result.secret)}`;
    }
    if (setup.gameId === 'dive') {
      const a = result.challengerMove.kind === 'number' ? result.challengerMove.value : 0;
      const b = result.defenderMove.kind === 'number' ? result.defenderMove.value : 0;
      const tag = (n: number): string => (n > result.secret ? ' <i>bust!</i>' : '');
      return `The reef started at <b>${result.secret}</b> · you dove ${a}${tag(a)}, they dove ${b}${tag(b)}`;
    }
    return '';
  }

  async function playDuel(setup: DuelSetup): Promise<void> {
    sfx.duel();
    const def = DUEL_GAMES[setup.gameId];
    const p = game.player;
    const defender = setup.defender !== null ? game.state.players[setup.defender] : null;

    // the brief
    const intro = showOverlay(`
      <h3>⚔️ Duel!</h3>
      <p>${esc(setup.intro)}</p>
      <div class="duel-game-card">
        <b>${esc(def.name)}</b>
        <p>${esc(def.brief)}</p>
      </div>
      ${p.gripArmed ? '<p class="grip-note">Your cursed arm pulses. This one is already won.</p>' : ''}
      ${defender ? `<p class="soft">Winner keeps the Flamingo. Loser gets shoved onto a neighbouring island.</p>` : `<p class="soft">${setup.stakes} gold on the line.</p>`}
      <button class="btn big" data-act="go">${defender ? `${esc(p.name)}, choose first` : 'Throw'}</button>
    `, 'duel-card');
    await waitForClick(intro, '[data-act="go"]');

    const mine = await askMove(setup, `${p.name}, pick in secret`, def.brief);

    let theirs: DuelMove | undefined;
    if (defender) {
      await passDevice(defender.name, `${p.name} has chosen. No peeking.`);
      theirs = await askMove(setup, `${defender.name}, pick in secret`, def.brief);
      await passDevice(p.name, 'Both captains have chosen.');
    }

    const result = game.resolveDuel(setup, mine, theirs);

    const card = showOverlay(`
      <h3>⚔️ ${esc(def.name)}</h3>
      <div class="duel-reveal">
        <div class="side"><small>${esc(p.name)}</small><span class="throw">${describeMove(result.challengerMove)}</span></div>
        <b class="vs">vs</b>
        <div class="side"><small>${esc(defender ? defender.name : 'the warheads')}</small><span class="throw shake">${describeMove(result.defenderMove)}</span></div>
      </div>
      <p class="duel-detail">${duelSummary(setup, result)}</p>
      <p class="duel-outcome ${result.outcome}">${
        result.outcome === 'win' ? 'You win!' : result.outcome === 'lose' ? 'You lose…' : 'Draw.'
      }</p>
      <button class="btn" data-act="ok">Continue</button>
    `, 'duel-card');
    (result.outcome === 'win' ? sfx.good : result.outcome === 'lose' ? sfx.bad : sfx.tick)();

    await waitForClick(card, '[data-act="ok"]');
    hideOverlay();

    syncView();
    update();
    for (const note of result.notes) await feed(note, 'note');

    if (result.flamingoMoved) {
      await celebrateFlamingo(
        view[game.state.current].hasFlamingo
          ? 'The Flamingo is YOURS!'
          : 'The Flamingo changes hands!',
      );
    }
    if (result.pushed) {
      sfx.sail();
      await showIsland(game.player.islandId, null);
    }
    if (result.won) return finishGame();
    update();
  }

  // ------------------------------------------------------------ encounters

  /** offer gold to an ally — the whole point of having one */
  async function playShareGold(otherId: number): Promise<void> {
    const other = game.state.players[otherId];
    const render = (): string => {
      const purse = game.player.gold;
      const steps = [5, 10, 25].filter((n) => n <= purse);
      return `
        <h3>🤝 ${esc(game.player.name)} &amp; ${esc(other.name)}</h3>
        <p class="soft">You have ${purse} gold. ${esc(other.name)} has ${other.gold}.</p>
        <div class="share-row">
          ${steps.map((n) => `<button class="btn small" data-give="${n}">give ${n}g</button>`).join('')}
          ${purse > 0 ? `<button class="btn small" data-give="${purse}">give all ${purse}g</button>` : ''}
        </div>
        ${purse === 0 ? '<p class="soft">Nothing to give. Awkward.</p>' : ''}
        <button class="btn" data-act="done">Back to the boats</button>`;
    };

    const card = showOverlay(render(), 'encounter-card');
    await new Promise<void>((resolve) => {
      const rewire = (): void => {
        $$(card, '[data-give]').forEach((b) =>
          b.addEventListener('click', () => {
            const notes = game.shareGold(otherId, Number(b.dataset.give));
            sfx.coin();
            syncView();
            update();
            card.innerHTML = render() + `<p class="share-note">${esc(notes[0] ?? '')}</p>`;
            rewire();
          }),
        );
        $(card, '[data-act="done"]').addEventListener('click', () => resolve());
      };
      rewire();
    });
    hideOverlay();
  }

  async function playEncounter(enc: Encounter): Promise<void> {
    const p = game.player;
    const other = game.state.players[enc.otherId];
    const pc = characterById(p.characterId);
    const oc = characterById(other.characterId);

    const card = showOverlay(`
      <h3>🏝️ Two captains, one island</h3>
      <div class="encounter-faces">
        ${portraitSVG(pc, 72, p.cosmetics)}
        <span class="enc-vs">${enc.allied ? '🤝' : '…'}</span>
        ${portraitSVG(oc, 72, other.cosmetics)}
      </div>
      <p>${esc(enc.intro)}</p>
      <div class="encounter-choices">
        <button class="btn big enc-fight" data-act="fight">⚔️ Challenge them</button>
        <button class="btn big enc-peace" data-act="peace">${enc.allied ? '🤝 Keep the pact' : '🕊️ Come in peace'}</button>
      </div>
      <p class="soft">${
        enc.allied
          ? 'Challenging an ally breaks the pact on the spot.'
          : 'A challenge costs the loser gold — or an item, if their pockets are empty. Nobody gets moved.'
      }</p>
    `, 'encounter-card');

    const choice = await new Promise<'fight' | 'peace'>((resolve) => {
      $(card, '[data-act="fight"]').addEventListener('click', () => resolve('fight'));
      $(card, '[data-act="peace"]').addEventListener('click', () => resolve('peace'));
    });

    if (choice === 'fight') {
      const setup = game.challenge(enc.otherId);
      hideOverlay();
      syncView();
      update();
      await playDuel(setup);
      await resumeIsland();
      return;
    }

    // peace: a pact needs both captains to want it
    let allied = enc.allied;
    if (!allied) {
      hideOverlay();
      await passDevice(other.name, `${p.name} is offering a pact, not a fist.`);
      const ask = showOverlay(`
        <h3>🤝 ${esc(p.name)} offers a pact</h3>
        <p>Share every item either of you uses. Walk safely past each other's traps.
        Hand gold over whenever you meet.</p>
        <p class="soft">Only one of you can carry the bird home. That part does not change.</p>
        <div class="encounter-choices">
          <button class="btn big" data-act="yes">🤝 Shake on it</button>
          <button class="btn big ghost" data-act="no">🙅 Not a chance</button>
        </div>
      `, 'encounter-card');
      const accepted = await new Promise<boolean>((resolve) => {
        $(ask, '[data-act="yes"]').addEventListener('click', () => resolve(true));
        $(ask, '[data-act="no"]').addEventListener('click', () => resolve(false));
      });
      hideOverlay();
      await passDevice(p.name, `${other.name} has made up their mind.`);

      if (accepted) {
        sfx.good();
        const notes = game.formPact(enc.otherId);
        hideOverlay();
        syncView();
        update();
        for (const note of notes) await feed(note, 'note');
        allied = true;
      } else {
        sfx.tick();
        hideOverlay();
        await feed(
          `${other.name} looks at your outstretched hand, then at the horizon, and keeps their distance.`,
          'note',
        );
      }
    } else {
      hideOverlay();
    }

    if (allied) await playShareGold(enc.otherId);

    await resumeIsland();
  }

  /** the island finally gets its turn, once the other captain is dealt with */
  async function resumeIsland(): Promise<void> {
    if (game.state.winner !== null) return;
    syncView();
    update();
    await playArrival(game.resumeArrival());
  }

  // ------------------------------------------------------------ shop

  async function playShop(stock: ShopStock): Promise<void> {
    const sold = new Set<string>();

    const shelf = (title: string, ids: string[], note: string): string => {
      const rows = ids
        .filter((id) => !sold.has(id))
        .map((id) => {
          const item = itemById(id);
          const owned =
            (item.kind === 'companion' && game.player.companions.includes(id)) ||
            (item.kind === 'cosmetic' && game.player.cosmetics.includes(id));
          const afford = game.player.gold >= item.price && !owned;
          return `<button class="shop-item ${afford ? '' : 'off'}" data-buy="${id}" ${afford ? '' : 'disabled'}>
            <span class="shop-emoji">${itemIcon(id, 34)}</span>
            <span class="shop-name">${esc(item.name)} <small>${esc(item.description)}</small></span>
            <span class="shop-price">${owned ? 'owned' : `${item.price}g`}</span>
          </button>`;
        })
        .join('');
      if (!rows) return '';
      return `<div class="shop-shelf"><div class="shelf-title">${title} <small>${esc(note)}</small></div>${rows}</div>`;
    };

    const render = (): string => `
      <h3>${stock.shadow ? '🌑 Shadow Docks' : '🐟 Harbour'}</h3>
      <p class="soft">${esc(game.island(shownIslandId).blurb)}</p>
      ${
        stock.shadow
          ? shelf('Passage out', stock.crates, 'no current sails out of here — this is the only way')
          : shelf('Crates on the pier', stock.crates, 'everyday gear')
      }
      ${stock.deepShelf ? shelf('Behind the counter', [stock.deepShelf], 'they only unlock this for serious captains') : ''}
      ${shelf('Curio stall', stock.curios, 'no use whatsoever')}
      <p class="gold-line">${uiIcon('gold', 18)} you have ${game.player.gold} gold</p>
      <button class="btn" data-act="leave">${stock.shadow ? 'Back into the dark' : 'Leave the harbour'}</button>
    `;

    const card = showOverlay(render(), 'shop-card');
    await new Promise<void>((resolve) => {
      const rewire = (): void => {
        $$(card, '[data-buy]').forEach((b) =>
          b.addEventListener('click', () => {
            const id = b.dataset.buy!;
            const msg = game.buy(id);
            if (msg) {
              sfx.coin();
              const item = itemById(id);
              if (item.kind !== 'companion' && item.kind !== 'cosmetic') sold.add(id);
              syncView();
              update();
              card.innerHTML = render();
              rewire();
            }
          }),
        );
        $(card, '[data-act="leave"]').addEventListener('click', () => resolve());
      };
      rewire();
    });
    hideOverlay();
    syncView();
    update();
  }

  // ------------------------------------------------------------ celebrations

  async function celebrateFlamingo(headline: string, endsIt = false): Promise<void> {
    sfx.flamingo();
    const card = showOverlay(`
      <div class="flamingo-party">
        <svg viewBox="0 0 200 170" class="party-flamingo">${flamingoFigure(88, 162, 1.55)}</svg>
        <h2>${esc(headline)}</h2>
        <p>${
          endsIt
            ? 'That was the whole race. The dawn belongs to you.'
            : 'Carry it home. Watch your back — every other compass is pointing at you now.'
        }</p>
        <button class="btn glow" data-act="ok">🦩</button>
      </div>
    `);
    await waitForClick(card, '[data-act="ok"]');
    hideOverlay();
  }

  /** somebody's painted driftwood, and the four seconds of joy it buys */
  async function playDecoy(): Promise<void> {
    sfx.flamingo();
    const card = showOverlay(`
      <div class="flamingo-party decoy">
        <svg viewBox="0 0 200 170" class="party-flamingo">${flamingoFigure(88, 162, 1.55)}</svg>
        <h2>You found the Flamingo of Dawn!</h2>
        <p>It stands perfectly still in the reeds. Perfectly, perfectly still.</p>
      </div>
    `);
    await sleep(2200);
    sfx.bad();
    card.classList.add('revealed');
    card.innerHTML = `
      <div class="flamingo-party decoy-out">
        <div class="decoy-mark">🎯</div>
        <h2>…it is painted driftwood.</h2>
        <p>A beak nailed on crooked. Somewhere, someone is laughing at you.</p>
        <button class="btn" data-act="ok">Pretend that never happened</button>
      </div>`;
    await waitForClick(card, '[data-act="ok"]');
    hideOverlay();
  }

  // ------------------------------------------------------------ handlers

  async function handleMove(dir: Dir): Promise<void> {
    if (busy) return;
    busy = true;
    clearFeed();
    sfx.sail();
    update();

    await playSailOff();

    const arrival: Arrival = game.move(dir);
    lastSpins = [];

    await showIsland(arrival.travel?.to ?? game.player.islandId, arrival.travel?.dir ?? null);
    update();

    await playArrival(arrival);
    busy = false;
    update();
  }

  async function playArrival(arrival: Arrival): Promise<void> {
    if (arrival.decoy) {
      await playDecoy();
      syncView();
      update();
      for (const note of arrival.notes) await feed(note, 'note');
      return;
    }

    for (const note of arrival.notes) await feed(note);

    if (arrival.won) {
      syncView();
      return finishGame();
    }

    for (const spin of arrival.spins) await playSpin(spin);
    lastSpins = arrival.spins;
    syncView();
    update();
    for (const note of arrival.postNotes) await feed(note, 'note');

    if (arrival.duel) await playDuel(arrival.duel);
    if (arrival.encounter) await playEncounter(arrival.encounter);
    if (game.state.winner !== null) return finishGame();
    if (arrival.shop) await playShop(arrival.shop);

    syncView();
    update();
  }

  /** the spyglass needs to know where you are pointing it */
  async function askDirection(title: string): Promise<Dir | null> {
    const dirs = game.availableDirs();
    const card = showOverlay(`
      <h3>${esc(title)}</h3>
      <div class="dir-pick">
        ${dirs
          .map((d) => `<button class="btn small" data-dir="${d}">${DIR_LABEL[d]}</button>`)
          .join('')}
      </div>
      <button class="btn ghost" data-act="cancel">Never mind</button>
    `);
    return new Promise<Dir | null>((resolve) => {
      $$(card, '[data-dir]').forEach((b) =>
        b.addEventListener('click', () => resolve(b.dataset.dir as Dir)),
      );
      $(card, '[data-act="cancel"]').addEventListener('click', () => resolve(null));
    }).then((r) => {
      hideOverlay();
      return r;
    });
  }

  async function handleItem(index: number): Promise<void> {
    if (busy || game.state.phase === 'event') return;
    const itemId = view[game.state.current].items[index];
    if (!itemId) return;
    busy = true;
    update();

    let dir: Dir | undefined;
    if (itemId === 'spyglass') {
      const picked = await askDirection('Point the spyglass…');
      if (!picked) {
        busy = false;
        update();
        return;
      }
      dir = picked;
    }

    const { notes, reveals, shared } = game.useItem(itemId, dir);
    syncView();
    update();
    // some items move you — the ferryman's token rows you clean out of the dark
    if (game.player.islandId !== shownIslandId) {
      sfx.sail();
      await showIsland(game.player.islandId, null);
      update();
    }
    if (reveals.length > 0) await playReveals(reveals, 'The mist thins…');
    await playSharedSights(shared);
    for (const note of notes) await feed(note, 'note');
    busy = false;
    update();
  }

  /** what your ally saw from where THEY are standing — free map, both of you */
  async function playSharedSights(shared: SharedSight[]): Promise<void> {
    for (const sight of shared) {
      if (sight.reveals.length === 0) continue;
      await playReveals(sight.reveals, `🤝 …and around ${sight.name}`);
    }
  }

  async function handleAbility(): Promise<void> {
    if (busy || game.state.phase === 'event') return;
    const p = game.player;
    const c = characterById(p.characterId);

    // dead reckoning is a bearing, so it has to be asked for before anything
    // is spent — and cancelling must not burn the cooldown
    let dir: Dir | undefined;
    if (Game.abilityNeedsDirection(c.ability.kind) && p.abilityCooldown === 0) {
      busy = true;
      update();
      const picked = await askDirection('Run the numbers which way?');
      busy = false;
      update();
      if (!picked) return;
      dir = picked;
    }

    busy = true;
    const { notes, reveals } = game.useAbility(dir);
    syncView();
    update();
    if (reveals.length > 0) {
      await playReveals(
        reveals,
        c.ability.kind === 'reckon' ? 'Speed, heading, time…' : 'The leaves whisper…',
      );
    }
    for (const note of notes) await feed(note, 'note');
    busy = false;
    update();
  }

  /**
   * Step through a glass chamber, a shaft, or the thing under the Vent.
   *
   * This has to do everything sailing does — the sail-off, then swap the island
   * art BEFORE playing the arrival. Skipping that leaves the old island on
   * screen, which is not merely cosmetic: the Flamingo and the hidden animal are
   * drawn by showIsland, so without it a captain who takes a door onto the bird
   * can see it in the narration and has nothing to click.
   */
  async function handleDoor(index: number): Promise<void> {
    if (busy || game.state.phase !== 'review') return;
    const door = game.doorsHere()[index];
    if (!door) return;
    busy = true;
    clearFeed();
    sfx.sail();
    update();

    await playSailOff();

    const arrival = game.stepThrough(door.kind, door.slot);
    lastSpins = [];

    await showIsland(arrival.travel?.to ?? game.player.islandId, null);
    update();

    await playArrival(arrival);
    busy = false;
    update();
  }

  /** buy the one useful fact the ash dockers have */
  async function handleBuyDown(): Promise<void> {
    if (busy || game.state.phase !== 'review') return;
    const notes = game.buyPassageDown();
    if (!notes) return;
    busy = true;
    sfx.coin();
    syncView();
    update();
    for (const note of notes) await feed(note, 'note');
    busy = false;
    update();
  }

  /** pay the smoke for a distance, and only a distance */
  async function handleSmoke(): Promise<void> {
    if (busy || game.state.phase !== 'review') return;
    const notes = game.readTheSmoke();
    if (!notes) return;
    busy = true;
    sfx.coin();
    syncView();
    update();
    for (const note of notes) await feed(note, 'note');
    busy = false;
    update();
  }

  async function handleRespin(): Promise<void> {
    if (busy) return;
    busy = true;
    sfx.coin();
    const redo = game.respinLast(lastSpins);
    if (redo) {
      clearFeed();
      // rewind only as far as the wheel being re-spun, then re-run the reveal
      const start = lastSpins[lastSpins.length - 1].before;
      await applySnapshot(start);
      await feed('The coin spins… fate blinks.', 'note');
      for (const spin of redo.spins) await playSpin(spin);
      lastSpins = redo.spins;
      syncView();
      update();
      for (const note of [...redo.notes, ...redo.postNotes]) await feed(note, 'note');
      if (redo.duel) await playDuel(redo.duel);
      if (game.state.winner !== null) return finishGame();
    }
    busy = false;
    update();
  }

  /** the bird is right there and somebody finally reached out */
  async function handleTakeFlamingo(): Promise<void> {
    if (busy || !game.flamingoIsHere()) return;
    busy = true;
    update();

    const { notes, won } = game.takeFlamingo();
    syncView();
    // redraw without the bird standing on the shore any more
    await showIsland(game.player.islandId, null);
    update();

    await celebrateFlamingo(
      won
        ? `${game.player.name} reaches the Flamingo first!`
        : `${game.player.name} has the Flamingo of Dawn!`,
      won,
    );
    for (const note of notes) await feed(note, 'note');

    if (won) return finishGame();
    busy = false;
    update();
  }

  /** something was hiding in the scenery and somebody looked properly */
  async function handleAdoptPet(): Promise<void> {
    if (busy || !game.hiddenPetHere()) return;
    busy = true;
    update();

    const id = game.hiddenPetHere()!;
    const notes = game.adoptHiddenPet();
    sfx.honk();
    syncView();
    await showIsland(game.player.islandId, null);
    update();

    const card = showOverlay(`
      <div class="pet-found">
        <div class="pet-art">${itemIcon(id, 120)}</div>
        <h2>You found something</h2>
        <p><b>${esc(itemById(id).name)}</b></p>
        <p class="soft">${esc(itemById(id).description.replace(/^Companion\. /, ''))}</p>
        <button class="btn glow" data-act="ok">Welcome aboard</button>
      </div>
    `);
    await waitForClick(card, '[data-act="ok"]');
    hideOverlay();

    for (const note of notes) await feed(note, 'note');
    busy = false;
    update();
  }

  /** stay in the dark and spin again instead of sailing */
  async function handleShadowSpin(): Promise<void> {
    if (busy || game.state.phase !== 'review') return;
    busy = true;
    clearFeed();
    update();
    await playArrival(game.shadowSpin());
    busy = false;
    update();
  }

  async function handleEndTurn(): Promise<void> {
    if (busy) return;
    busy = true;
    const before = game.state.current;
    game.endTurn();
    lastSpins = [];
    clearFeed();
    syncView();

    if (game.state.players.length > 1 && game.state.current !== before) {
      const next = game.player;
      const nc = characterById(next.characterId);
      const card = showOverlay(`
        <div class="pass-helm">
          ${portraitSVG(nc, 84, next.cosmetics)}
          <h3>Pass the helm to ${esc(next.name)}</h3>
          <p class="soft">round ${game.state.round} — the isles are waiting</p>
          <button class="btn big" data-act="ready">I'm at the helm</button>
        </div>
      `);
      await waitForClick(card, '[data-act="ready"]');
      hideOverlay();
    }

    await showIsland(game.player.islandId, null);
    update();
    await runTurnStart();

    busy = false;
    update();
  }

  /** companion perks for whoever just took the helm */
  async function runTurnStart(): Promise<void> {
    const start = game.turnStart();
    if (start.notes.length === 0) return;
    if (start.gold > 0) sfx.coin();
    syncView();
    update();
    for (const note of start.notes) await feed(note, 'note');
  }

  function finishGame(): void {
    busy = false;
    hideOverlay();
    actions.onGameOver();
  }

  $(root, '[data-act="menu"]').addEventListener('click', actions.onMenu);

  // ------------------------------------------------------------ boot

  syncView();
  void showIsland(game.player.islandId, null).then(() => {
    update();
    void runTurnStart().then(() => update());
  });
  update();
  return root;
}
