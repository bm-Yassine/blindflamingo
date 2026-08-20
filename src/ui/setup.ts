import { el, $, $$, esc } from './dom';
import { portraitSVG } from './art';
import { CHARACTERS } from '../data/characters';
import { MAPS } from '../data/maps';
import { END_MODES } from '../engine/types';
import type { EndMode } from '../engine/types';
import { sfx } from './sound';

export interface SetupResult {
  mapId: string;
  endMode: EndMode;
  players: { name: string; characterId: string }[];
}

// No name-typing: you pick a captain and you ARE that captain.

export function setupScreen(onStart: (r: SetupResult) => void, onBack: () => void): HTMLElement {
  let step = 0; // 0 player count, 1 map, 2 captains
  let playerCount = 2;
  let mapId = MAPS[0].id;
  let endMode: EndMode = 'home';
  let picks: string[] = []; // characterId per player, in picking order

  const root = el(`<div class="screen setup-screen"><div class="setup-inner"></div></div>`);
  const inner = $(root, '.setup-inner');

  function renderStep(): void {
    if (step === 0) renderPlayers();
    else if (step === 1) renderMaps();
    else renderCharacters();
  }

  function nav(label: string): string {
    return `<div class="setup-nav">
      <button class="btn ghost" data-act="back">‹ Back</button>
      <h2>${label}</h2>
      <span></span>
    </div>`;
  }

  // ---------------------------------------------------------- step 0

  function renderPlayers(): void {
    inner.innerHTML = `
      ${nav('How many captains?')}
      <div class="count-row">
        ${[1, 2, 3, 4]
          .map(
            (n) =>
              `<button class="count-btn ${n === playerCount ? 'sel' : ''}" data-n="${n}">${n}</button>`,
          )
          .join('')}
      </div>
      <p class="soft center">everyone plays as their captain — pick wisely, become legend</p>
      <button class="btn big" data-act="next">Choose the Waters ›</button>
    `;

    $$(inner, '[data-n]').forEach((b) =>
      b.addEventListener('click', () => {
        playerCount = Number(b.dataset.n);
        renderPlayers();
      }),
    );
    $(inner, '[data-act="next"]').addEventListener('click', () => {
      step = 1;
      sfx.sail();
      renderStep();
    });
    $(inner, '[data-act="back"]').addEventListener('click', onBack);
  }

  // ---------------------------------------------------------- step 1

  function renderMaps(): void {
    inner.innerHTML = `
      ${nav('Choose the waters')}
      <div class="map-cards">
        ${MAPS.map(
          (m) => `
          <button class="map-card ${m.id === mapId ? 'sel' : ''}" data-map="${m.id}">
            <h3>${esc(m.name)}</h3>
            <p class="tagline">${esc(m.tagline)}</p>
            <ul>${m.tricks.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
            <span class="map-size">${m.islands.length} islands (you'll never see them)</span>
          </button>`,
        ).join('')}
      </div>
      <h3 class="center end-mode-title">…and how it ends</h3>
      <div class="end-modes">
        ${END_MODES.map(
          (m) => `
          <button class="end-mode ${m.id === endMode ? 'sel' : ''}" data-mode="${m.id}">
            <b>${esc(m.name)}</b> <small>${esc(m.blurb)}</small>
            <p>${esc(m.detail)}</p>
          </button>`,
        ).join('')}
      </div>
      <button class="btn big" data-act="next">Choose your Captains ›</button>
    `;

    $$(inner, '[data-mode]').forEach((b) =>
      b.addEventListener('click', () => {
        endMode = b.dataset.mode as EndMode;
        sfx.tick();
        renderMaps();
      }),
    );
    $$(inner, '[data-map]').forEach((b) =>
      b.addEventListener('click', () => {
        mapId = b.dataset.map!;
        renderMaps();
      }),
    );
    $(inner, '[data-act="next"]').addEventListener('click', () => {
      step = 2;
      picks = [];
      sfx.sail();
      renderStep();
    });
    $(inner, '[data-act="back"]').addEventListener('click', () => {
      step = 0;
      renderStep();
    });
  }

  // ---------------------------------------------------------- step 2

  function renderCharacters(): void {
    const done = picks.length === playerCount;
    inner.innerHTML = `
      <div class="setup-nav">
        <button class="btn ghost" data-act="back">‹ Back</button>
        <h2>${done ? 'The party is ready' : `Player ${picks.length + 1} — pick your captain`}</h2>
        ${done ? '<button class="btn glow" data-act="start">Set Sail 🦩</button>' : '<span></span>'}
      </div>
      <div class="char-cards">
        ${CHARACTERS.map((c) => {
          const takenBy = picks.indexOf(c.id);
          const taken = takenBy !== -1;
          return `
          <button class="char-card ${taken ? 'taken' : ''}" data-char="${c.id}" ${taken || done ? 'disabled' : ''}>
            ${portraitSVG(c, 84)}
            <h3>${esc(c.name)} <small>${esc(c.species)}</small></h3>
            <p class="epithet">${esc(c.epithet)}</p>
            <p class="ability"><b>${esc(c.ability.name)}</b> — ${esc(c.ability.description)}
              <span class="cd">every ${c.ability.cooldown} turns</span></p>
            <p class="story">${esc(c.story)}</p>
            ${taken ? `<span class="taken-by">⛵ Player ${takenBy + 1}</span>` : ''}
          </button>`;
        }).join('')}
      </div>
      ${
        done
          ? `<button class="btn big glow" data-act="start">Set Sail 🦩</button>`
          : `<p class="soft center">each captain sails once — no sharing</p>`
      }
    `;

    $$(inner, '[data-char]').forEach((b) =>
      b.addEventListener('click', () => {
        picks.push(b.dataset.char!);
        sfx.coin();
        renderCharacters();
      }),
    );
    inner.querySelectorAll('[data-act="start"]').forEach((start) =>
      start.addEventListener('click', () => {
        onStart({
          mapId,
          endMode,
          players: picks.map((characterId) => {
            const c = CHARACTERS.find((c) => c.id === characterId)!;
            return { name: c.name, characterId };
          }),
        });
      }),
    );
    $(inner, '[data-act="back"]').addEventListener('click', () => {
      step = 1;
      renderStep();
    });
  }

  renderStep();
  return root;
}
