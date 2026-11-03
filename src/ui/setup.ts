import { el, $, $$, esc } from './dom';
import { portraitSVG } from './art';
import { CHARACTERS, charactersForMap } from '../data/characters';
import { MAPS, mapById } from '../data/maps';
import { END_MODES } from '../engine/types';
import type { EndMode } from '../engine/types';
import { sfx } from './sound';

export interface SetupResult {
  mapId: string;
  endMode: EndMode;
  players: { name: string; characterId: string; portId?: string }[];
}

// No name-typing: you pick a captain and you ARE that captain.

export function setupScreen(onStart: (r: SetupResult) => void, onBack: () => void): HTMLElement {
  let step = 0; // 0 player count, 1 map, 2 captains, 3 home ports (some maps only)
  let playerCount = 2;
  let mapId = MAPS[0].id;
  let endMode: EndMode = 'home';
  let picks: string[] = []; // characterId per player, in picking order
  let portPicks: string[] = []; // islandId per player, same order — only on maps with ports

  /** the captains this map will actually let you sail */
  const roster = (): typeof CHARACTERS => charactersForMap(mapId);
  /** the home ports this map offers, if it offers a choice at all */
  const portsOf = (): string[] => mapById(mapId).ports ?? [];

  const root = el(`<div class="screen setup-screen"><div class="setup-inner"></div></div>`);
  const inner = $(root, '.setup-inner');

  function renderStep(): void {
    if (step === 0) renderPlayers();
    else if (step === 1) renderMaps();
    else if (step === 2) renderCharacters();
    else renderPorts();
  }

  /** hand the finished party over, with whatever ports were chosen */
  function setSail(): void {
    onStart({
      mapId,
      endMode,
      players: picks.map((characterId, i) => {
        const c = CHARACTERS.find((x) => x.id === characterId)!;
        return { name: c.name, characterId, portId: portPicks[i] };
      }),
    });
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
      portPicks = [];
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
        ${done ? `<button class="btn glow" data-act="start">${esc(nextLabel())}</button>` : '<span></span>'}
      </div>
      <div class="char-cards">
        ${roster().map((c) => {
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
          ? `<button class="btn big glow" data-act="start">${esc(nextLabel())}</button>`
          : `<p class="soft center">each captain sails once — no sharing${
              roster().length < CHARACTERS.length
                ? ' · some captains only sail certain waters'
                : ''
            }</p>`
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
        if (portsOf().length > 0) {
          step = 3;
          portPicks = [];
          sfx.sail();
          renderStep();
        } else {
          setSail();
        }
      }),
    );
    $(inner, '[data-act="back"]').addEventListener('click', () => {
      step = 1;
      renderStep();
    });
  }

  /** maps with a choice of home port need one more step before anyone sails */
  function nextLabel(): string {
    return portsOf().length > 0 ? 'Choose your Ports ›' : 'Set Sail 🦩';
  }

  // ---------------------------------------------------------- step 3
  //
  // Only on maps that offer it. The port you pick is both where you cast off
  // AND where the bird has to come back to, so four captains finish in four
  // different corners of the world and nobody can camp a single home island.

  function renderPorts(): void {
    const ports = portsOf();
    const map = mapById(mapId);
    const done = portPicks.length === playerCount;
    const whose = picks[portPicks.length];
    const captain = whose ? CHARACTERS.find((c) => c.id === whose) : undefined;

    inner.innerHTML = `
      <div class="setup-nav">
        <button class="btn ghost" data-act="back">‹ Back</button>
        <h2>${
          done
            ? 'Every captain has a home'
            : `${esc(captain?.name ?? 'Captain')} — where do you sail from?`
        }</h2>
        ${done ? '<button class="btn glow" data-act="start">Set Sail 🦩</button>' : '<span></span>'}
      </div>
      <p class="soft center">this is also where you must bring the Flamingo back to</p>
      <div class="port-cards">
        ${ports
          .map((id) => {
            const isle = map.islands.find((i) => i.id === id)!;
            const takenBy = portPicks.indexOf(id);
            const taken = takenBy !== -1;
            return `
            <button class="port-card ${taken ? 'taken' : ''}" data-port="${id}" ${taken || done ? 'disabled' : ''}>
              <h3>${esc(isle.name)}</h3>
              <p class="story">${esc(isle.blurb)}</p>
              ${taken ? `<span class="taken-by">⛵ ${esc(CHARACTERS.find((c) => c.id === picks[takenBy])?.name ?? `Player ${takenBy + 1}`)}</span>` : ''}
            </button>`;
          })
          .join('')}
      </div>
      ${
        done
          ? `<button class="btn big glow" data-act="start">Set Sail 🦩</button>`
          : `<p class="soft center">one port each — no two captains share a home</p>`
      }
    `;

    $$(inner, '[data-port]').forEach((b) =>
      b.addEventListener('click', () => {
        portPicks.push(b.dataset.port!);
        sfx.coin();
        renderPorts();
      }),
    );
    inner.querySelectorAll('[data-act="start"]').forEach((start) =>
      start.addEventListener('click', () => setSail()),
    );
    $(inner, '[data-act="back"]').addEventListener('click', () => {
      if (portPicks.length > 0) {
        portPicks.pop();
        renderPorts();
      } else {
        step = 2;
        renderStep();
      }
    });
  }

  renderStep();
  return root;
}
