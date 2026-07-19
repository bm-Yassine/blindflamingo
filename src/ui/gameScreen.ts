import { el, $, $$, esc, sleep } from './dom';
import { islandSVG, portraitSVG, compassHTML, wheelSVG, wheelTargetRotation, flamingoFigure } from './art';
import { sfx } from './sound';
import type { Game, Arrival, SpinRecord, DuelSetup, Reveal, Rps } from '../engine/game';
import { characterById } from '../data/characters';
import { itemById } from '../data/items';
import { WHEELS } from '../data/wheels';
import type { Dir } from '../engine/types';
import { DIR_LABEL } from '../engine/types';

export interface GameScreenActions {
  onMenu(): void;
  onGameOver(): void;
}

export function gameScreen(game: Game, actions: GameScreenActions): HTMLElement {
  const root = el(`
    <div class="screen game-screen">
      <header class="topbar">
        <button class="btn tiny" data-act="menu">☰</button>
        <div class="player-chips"></div>
        <div class="round-tag"></div>
      </header>
      <main class="board">
        <section class="col col-island">
          <div class="island-panel">
            <div class="island-art-holder"></div>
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
  let lastSpins: SpinRecord[] = [];
  let pendingDuel: DuelSetup | null = null;
  let busy = false;

  // ------------------------------------------------------------ rendering

  function update(): void {
    const s = game.state;
    const p = game.player;
    const c = characterById(p.characterId);

    // the whole screen tints to match where you are
    root.className = `screen game-screen bg-${game.currentIsland.type}${p.hasFlamingo ? ' carrying' : ''}`;

    $(root, '.round-tag').textContent = `Round ${s.round}`;

    $(root, '.player-chips').innerHTML = s.players
      .map((q) => {
        const qc = characterById(q.characterId);
        return `<div class="chip ${q.id === s.current ? 'active' : ''} ${q.hasFlamingo ? 'carrier' : ''}">
          <span class="chip-dot" style="background:${qc.colors.main}"></span>
          ${esc(q.name)} <b>${q.gold}g</b>${q.hasFlamingo ? ' 🦩' : ''}${q.penguinFriend ? ' 🐧' : ''}
        </div>`;
      })
      .join('');

    const island = game.currentIsland;
    $(root, '.island-art-holder').innerHTML = islandSVG(island, false);
    $(root, '.island-name').innerHTML =
      `<b>${esc(island.name)}</b>${p.hasFlamingo ? ' <span class="glow-tag">🦩 the Flamingo is with you</span>' : ''}`;

    $(root, '.who').innerHTML = `
      ${portraitSVG(c, 64)}
      <div>
        <b>${esc(p.name)}</b> <small>${esc(c.epithet)}</small>
        <div class="gold">🪙 ${p.gold} gold</div>
      </div>
      <button class="btn small ability ${p.abilityCooldown > 0 ? 'off' : ''}" data-act="ability"
        title="${esc(c.ability.description)}">
        ${esc(c.ability.name)}${p.abilityCooldown > 0 ? ` (${p.abilityCooldown})` : ''}
      </button>`;

    $(root, '.bag').innerHTML =
      `<div class="bag-title">Bag</div>` +
      (p.items.length === 0
        ? '<p class="soft">empty… the harbours sell nice things</p>'
        : p.items
            .map((id, idx) => {
              const item = itemById(id);
              return `<button class="item-btn" data-item="${idx}" title="${esc(item.description)}">
                ${item.emoji} ${esc(item.name)}</button>`;
            })
            .join(''));

    const canMove = s.phase === 'review' && !busy;
    $(root, '.compass-holder').innerHTML = canMove
      ? compassHTML(game.availableDirs(), p.teleportNext)
      : '';

    $(root, '.turn-actions').innerHTML = `
      ${
        s.phase === 'after' && !busy
          ? `${myrrhanRespinBtn()}<button class="btn big glow" data-act="end">End Turn</button>`
          : s.phase === 'review'
            ? '<p class="soft center">pick a direction to sail ⛵</p>'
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
    await sleep(650);
  }

  // ------------------------------------------------------------ overlays

  function showOverlay(html: string): HTMLElement {
    overlay.innerHTML = `<div class="overlay-card">${html}</div>`;
    overlay.classList.remove('hidden');
    return $(overlay, '.overlay-card');
  }

  function hideOverlay(): void {
    overlay.classList.add('hidden');
    overlay.innerHTML = '';
  }

  async function playSpin(record: SpinRecord): Promise<void> {
    const wheel = WHEELS[record.wheel];
    const card = showOverlay(`
      <h3 class="wheel-title">${esc(wheel.name)}</h3>
      ${wheelSVG(wheel, `wheel-${Date.now()}`)}
      <p class="wheel-result"></p>
    `);
    await sleep(350);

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

    await sleep(duration + 200);
    $(card, '.wheel-result').textContent = record.label;
    const isGood = /\+|gift|dawn|pity/i.test(record.label);
    (isGood ? sfx.good : sfx.bad)();
    await sleep(1100);
    hideOverlay();

    for (const note of record.notes) await feed(note, 'note');
  }

  async function playReveals(reveals: Reveal[], title: string): Promise<void> {
    const card = showOverlay(`
      <h3>${esc(title)}</h3>
      <div class="reveal-list">
        ${reveals
          .map(
            (r) => `<div class="reveal-row"><b>${DIR_LABEL[r.dir]}</b> — ${esc(r.name)}
              <small>${esc(r.vibe)}</small></div>`,
          )
          .join('')}
      </div>
      <p class="soft">✍️ write it down before it fades!</p>
      <button class="btn" data-act="ok">Noted</button>
    `);
    await new Promise<void>((resolve) => {
      $(card, '[data-act="ok"]').addEventListener('click', () => resolve());
    });
    hideOverlay();
  }

  async function playDuel(setup: DuelSetup): Promise<void> {
    pendingDuel = setup;
    sfx.duel();
    const p = game.player;
    const grip = p.gripArmed ? '<p class="grip-note">Your cursed arm pulses. This one is already won.</p>' : '';
    const card = showOverlay(`
      <h3>⚔️ Duel!</h3>
      <p>${esc(setup.intro)}</p>
      ${grip}
      <div class="rps-row">
        <button class="rps-btn" data-rps="rock">✊<span>rock</span></button>
        <button class="rps-btn" data-rps="paper">✋<span>paper</span></button>
        <button class="rps-btn" data-rps="scissors">✌️<span>scissors</span></button>
      </div>
    `);

    const choice = await new Promise<Rps>((resolve) => {
      $$(card, '[data-rps]').forEach((b) =>
        b.addEventListener('click', () => resolve(b.dataset.rps as Rps)),
      );
    });

    const result = game.resolveDuel(setup, choice);
    pendingDuel = null;

    const face: Record<Rps, string> = { rock: '✊', paper: '✋', scissors: '✌️' };
    $(card, '.rps-row').innerHTML = `
      <div class="rps-reveal">
        <span class="you">${face[result.yours]}</span>
        <b class="vs">vs</b>
        <span class="them shake">${face[result.theirs]}</span>
      </div>
      <p class="duel-outcome ${result.outcome}">${
        result.outcome === 'win' ? 'You win!' : result.outcome === 'lose' ? 'You lose…' : 'Draw.'
      }</p>`;
    (result.outcome === 'win' ? sfx.good : result.outcome === 'lose' ? sfx.bad : sfx.tick)();
    await sleep(1400);
    hideOverlay();

    for (const note of result.notes) await feed(note, 'note');
    if (result.flamingoStolen) await celebrateFlamingo('The Flamingo changes hands!');
    if (result.won) return finishGame();
    update();
  }

  async function playShop(stock: string[]): Promise<void> {
    const render = (): string => `
      <h3>🐟 Harbour shop</h3>
      <p class="soft">${esc(game.currentIsland.blurb)}</p>
      <div class="shop-list">
        ${stock
          .map((id) => {
            const item = itemById(id);
            const afford = game.player.gold >= item.price;
            return `<button class="shop-item ${afford ? '' : 'off'}" data-buy="${id}" ${afford ? '' : 'disabled'}>
              <span class="shop-emoji">${item.emoji}</span>
              <span class="shop-name">${esc(item.name)} <small>${esc(item.description)}</small></span>
              <span class="shop-price">${item.price}g</span>
            </button>`;
          })
          .join('')}
      </div>
      <p class="gold-line">🪙 you have ${game.player.gold} gold</p>
      <button class="btn" data-act="leave">Leave the harbour</button>
    `;

    const card = showOverlay(render());
    await new Promise<void>((resolve) => {
      const rewire = (): void => {
        $$(card, '[data-buy]').forEach((b) =>
          b.addEventListener('click', () => {
            const msg = game.buy(b.dataset.buy!);
            if (msg) {
              sfx.coin();
              stock.splice(stock.indexOf(b.dataset.buy!), 1);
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
  }

  async function celebrateFlamingo(headline: string): Promise<void> {
    sfx.flamingo();
    const card = showOverlay(`
      <div class="flamingo-party">
        <svg viewBox="0 0 200 170" class="party-flamingo">${flamingoFigure(90, 160, 1.7)}</svg>
        <h2>${esc(headline)}</h2>
        <p>Carry it home. Watch your back.</p>
        <button class="btn glow" data-act="ok">🦩</button>
      </div>
    `);
    await new Promise<void>((resolve) => {
      $(card, '[data-act="ok"]').addEventListener('click', () => resolve());
    });
    hideOverlay();
  }

  // ------------------------------------------------------------ handlers

  async function handleMove(dir: Dir): Promise<void> {
    if (busy) return;
    busy = true;
    clearFeed();
    sfx.sail();

    const holder = $(root, '.island-art-holder');
    holder.classList.add('sailing');
    await sleep(700);
    holder.classList.remove('sailing');

    const arrival: Arrival = game.move(dir);
    lastSpins = [];
    update();

    await playArrival(arrival);
    busy = false;
    update();
  }

  async function playArrival(arrival: Arrival): Promise<void> {
    for (const note of arrival.notes) await feed(note);

    if (arrival.flamingoSeized) {
      await celebrateFlamingo(`${game.player.name} found the Flamingo of Dawn!`);
      update();
      return;
    }
    if (arrival.won) return finishGame();

    for (const spin of arrival.spins) await playSpin(spin);
    lastSpins = arrival.spins;
    update();

    if (arrival.won) return finishGame();
    if (arrival.duel) await playDuel(arrival.duel);
    if (arrival.shop) await playShop(arrival.shop);
    update();
  }

  async function handleItem(index: number): Promise<void> {
    if (busy || game.state.phase === 'event') return;
    const itemId = game.player.items[index];
    if (!itemId) return;
    busy = true;
    const { notes, reveals } = game.useItem(itemId);
    if (reveals.length > 0) await playReveals(reveals, 'The mist thins…');
    for (const note of notes) await feed(note, 'note');
    busy = false;
    update();
  }

  async function handleAbility(): Promise<void> {
    if (busy || game.state.phase === 'event') return;
    busy = true;
    const { notes, reveals } = game.useAbility();
    if (reveals.length > 0) await playReveals(reveals, 'The leaves whisper…');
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
      await feed('The coin spins… fate blinks.', 'note');
      for (const spin of redo.spins) await playSpin(spin);
      lastSpins = redo.spins;
      for (const note of redo.notes) await feed(note, 'note');
      if (redo.won) return finishGame();
      if (redo.duel) await playDuel(redo.duel);
    }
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

    if (game.state.players.length > 1 && game.state.current !== before) {
      const next = game.player;
      const nc = characterById(next.characterId);
      const card = showOverlay(`
        <div class="pass-helm">
          ${portraitSVG(nc, 84)}
          <h3>Pass the helm to ${esc(next.name)}</h3>
          <p class="soft">round ${game.state.round} — the isles are waiting</p>
          <button class="btn big" data-act="ready">I'm at the helm</button>
        </div>
      `);
      await new Promise<void>((resolve) => {
        $(card, '[data-act="ready"]').addEventListener('click', () => resolve());
      });
      hideOverlay();
    }

    busy = false;
    update();
  }

  function finishGame(): void {
    busy = false;
    hideOverlay();
    actions.onGameOver();
  }

  $(root, '[data-act="menu"]').addEventListener('click', actions.onMenu);

  void pendingDuel; // (kept for future: resuming mid-duel)

  update();
  return root;
}
