import { el, $, esc } from './dom';
import { flamingoFigure } from './art';
import { isMuted, toggleMute, sfx } from './sound';
import { loadGame } from '../engine/state';
import QRCode from 'qrcode';

// The whiteboard the players open on their phones to draw their maps.
// Deliberately an external site, disconnected from the game.
export const WHITEBOARD_URL = 'https://www.tldraw.com';
export const WHITEBOARD_NAME = 'tldraw.com';

export interface MenuActions {
  onNew(): void;
  onContinue(): void;
  onGuide(): void;
}

const HOW_TO_PLAY = `
  <h3>How to play</h3>
  <p>Somewhere in the archipelago hides the <b>Flamingo of Dawn</b>. Find it, seize it,
  and carry it home — if your friends let you.</p>
  <ul>
    <li><b>You cannot see the map.</b> Ever. That's the game. Each player should open
      <b>${esc(WHITEBOARD_NAME)}</b> on their phone and draw their own map as they sail.</li>
    <li>On your turn: check your bag, maybe use an item or your ability, then pick a
      compass direction and sail.</li>
    <li>Every island does something — fortune wheels, shops, duels, whirlpools,
      a shadow realm. Some currents only flow one way.</li>
    <li>Gold is tight. Harbours sell potions, traps, companions and very silly hats,
      and none of it is cheap.</li>
    <li>Land where another captain is standing and you pick: <b>challenge</b> them
      (the loser pays gold, or an item, and nobody moves) or <b>come in peace</b> and
      offer a <b>pact</b> — shared item effects, safe traps, an open purse.</li>
    <li>The moment someone finds the Flamingo, <b>every other compass burns pink</b>
      toward them. Catch them and duel — the winner keeps the bird, the loser is
      shoved onto a neighbouring island.</li>
    <li>Carry the Flamingo to the <b>home island</b> to win.</li>
  </ul>
  <p class="soft">1 player works too — it's just you, the isles, and a very judgmental bird.</p>
`;

export function menuScreen(actions: MenuActions): HTMLElement {
  const hasSave = loadGame() !== null;

  const root = el(`
    <div class="screen menu-screen">
      <div class="menu-sky">
        <div class="menu-sun"></div>
        <svg viewBox="0 0 200 160" class="menu-flamingo">${flamingoFigure(90, 150, 1.6)}</svg>
        <div class="menu-waves"><div class="w w1"></div><div class="w w2"></div><div class="w w3"></div></div>
      </div>
      <h1 class="title">Blind<span>Flamingo</span></h1>
      <p class="tagline">The isles are shattered. The map is in your head.</p>
      <div class="menu-buttons">
        <button class="btn big" data-act="new">New Voyage</button>
        ${hasSave ? '<button class="btn big ghost" data-act="continue">Continue Voyage</button>' : ''}
        <button class="btn ghost" data-act="how">How to Play</button>
        <button class="btn ghost" data-act="guide">📖 Almanac</button>
      </div>
      <div class="phones-card">
        <div class="qr-box"><canvas id="qr"></canvas></div>
        <div>
          <b>Captains, grab your phones</b>
          <p>Scan to open your whiteboard on <b>${esc(WHITEBOARD_NAME)}</b> —
          draw your map, note what the isles did to you. The game will never show you the map.</p>
        </div>
      </div>
      <button class="btn tiny mute" data-act="mute">${isMuted() ? '🔇' : '🔊'}</button>
      <div class="modal hidden" data-modal="how">
        <div class="modal-card">${HOW_TO_PLAY}<button class="btn" data-act="close">Got it</button></div>
      </div>
    </div>
  `);

  QRCode.toCanvas($(root, '#qr') as HTMLCanvasElement, WHITEBOARD_URL, {
    width: 110,
    margin: 1,
    color: { dark: '#3a314d', light: '#fff8ec' },
  }).catch(() => {
    $(root, '.qr-box').innerHTML = `<b>${esc(WHITEBOARD_NAME)}</b>`;
  });

  root.addEventListener('click', (e) => {
    const btn = (e.target as HTMLElement).closest('[data-act]') as HTMLElement | null;
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'new') actions.onNew();
    if (act === 'continue') actions.onContinue();
    if (act === 'guide') actions.onGuide();
    if (act === 'how') $(root, '[data-modal="how"]').classList.remove('hidden');
    if (act === 'close') $(root, '[data-modal="how"]').classList.add('hidden');
    if (act === 'mute') btn.textContent = toggleMute() ? '🔇' : '🔊';
  });

  // she honks if you bother her. bother her five times and see.
  let honks = 0;
  const sky = $(root, '.menu-sky');
  sky.style.cursor = 'pointer';
  sky.addEventListener('click', () => {
    honks++;
    sfx.honk();
    sky.classList.remove('honking');
    void sky.offsetWidth; // restart the animation
    sky.classList.add('honking');
    if (honks % 5 === 0) {
      for (let i = 0; i < 14; i++) {
        const f = el(
          `<div class="feather" style="left:${5 + Math.random() * 90}%; animation-delay:${Math.random() * 0.8}s; font-size:${14 + Math.random() * 14}px">🪶</div>`,
        );
        root.appendChild(f);
        setTimeout(() => f.remove(), 4000);
      }
    }
  });

  return root;
}
