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
  <p>Somewhere out there stands the <b>Flamingo of Dawn</b>. Find it, take it,
  and carry it home before anyone takes it off you.</p>
  <ul>
    <li><b>You never see the map.</b> That is the whole game — draw your own as you sail.</li>
    <li>On your turn, pick a compass direction and sail. Every island does something
      when you land. Greyed-out directions have no current.</li>
    <li>Land on the Flamingo's island and you will <b>see it standing there</b>.
      <b>Click it</b> to take it.</li>
    <li>Once someone has it, <b>every other compass points at them</b>. Catch them
      and you duel for the bird.</li>
    <li>Meet another captain anywhere else and you choose: <b>fight</b> them, or
      <b>make a pact</b>.</li>
    <li><b>Home is printed on your card</b> — 🏠 under your gold. On two of the maps
      every captain has a different one, so nobody can camp a single island.</li>
    <li>Some places have no current out, only <b>doors</b>. They appear as buttons
      under the compass when there are any.</li>
  </ul>
  <p class="soft">There is no clock and no timer — this is a game for an evening on a
  sofa. Take as long as you like over a heading; the others are drawing their maps anyway.</p>
  <p class="soft">That is enough to start. Everything else — items, wheels, duels,
  the dark — is in the 📖 Almanac, which has a page for whichever map you pick.</p>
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
      <p class="tagline">The isles are shattered. The map is not what you think.</p>
      <p class="tagline-sub">Four waters, seven captains, one bird who will not come when called.</p>
      <div class="menu-buttons">
        <button class="btn big" data-act="new">New Voyage</button>
        ${hasSave ? '<button class="btn big ghost" data-act="continue">Continue Voyage</button>' : ''}
        <button class="btn ghost" data-act="how">How to Play</button>
        <button class="btn ghost" data-act="guide">📖 Almanac</button>
      </div>
      <div class="phones-card">
        <div class="qr-box"><canvas id="qr"></canvas></div>
        <div>
          <b>Captains, grab your phones!</b>
          <p>You are going to draw the map yourself. Scan for a whiteboard on
          <b>${esc(WHITEBOARD_NAME)}</b>, or just use a pen and paper. The game will
          never show you the map.</p>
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
