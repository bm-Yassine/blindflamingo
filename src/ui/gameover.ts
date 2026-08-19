import { el, $, esc } from './dom';
import { portraitSVG, flamingoFigure } from './art';
import { characterById } from '../data/characters';
import { itemById } from '../data/items';
import { itemIcon } from './icons';
import { earnedBy } from '../data/achievements';
import type { Achievement } from '../data/achievements';
import type { GameState, PlayerState } from '../engine/state';

const EPILOGUES: Record<string, string> = {
  kaelen:
    'At dawn, the cracks in Kaelen’s arm fade to pale pink scars — the curse dissolving like salt in the tide. He keeps the armor. Old habits. But for the first time in years, the dawn doesn’t hurt.',
  lysandra:
    'Lysandra never makes the wish. She opens her hands, and the Flamingo simply stays — because home, it turns out, was never a place on a map. The isles bloom. The wind stops whispering and starts humming.',
  dravos:
    'Dravos wishes the sky whole again. The broken stars knit back together, and somewhere in the drowned academy, ten thousand wet books sigh in relief. He files his burned chart under "fiction", where it belonged.',
  myrrha:
    'Myrrha wishes her debts away, then immediately bets the goodwill on one last flip. The coin lands wrong for the first time ever. She laughs so hard the Flamingo joins in. Some fortunes aren’t gold.',
};

/**
 * What the winner was wearing changes how the dawn arrives. The bird puts the
 * hat on herself; the scene behind her does the rest.
 */
const COSMETIC_SCENES: Record<string, { cls: string; line: string }> = {
  dawnCrown: {
    cls: 'scene-crown',
    line: 'The crown catches the first light and throws it across the whole archipelago. Subtle was never the plan.',
  },
  tricorn: {
    cls: 'scene-tricorn',
    line: 'The Flamingo tries the tricorn on. It suits her far better than it ever suited you.',
  },
  flowerWreath: {
    cls: 'scene-wreath',
    line: 'The villagers who wove that wreath never expected it back. Petals come down over the nest for a week.',
  },
  seaShades: {
    cls: 'scene-shades',
    line: 'Neither of you takes the shades off for the entire ceremony. Nobody dares mention it.',
  },
};

function sceneFor(winner: PlayerState): { cls: string; lines: string[]; petals: boolean } {
  const scenes = winner.cosmetics.map((id) => COSMETIC_SCENES[id]).filter(Boolean);
  return {
    cls: scenes.map((s) => s.cls).join(' '),
    lines: scenes.map((s) => s.line),
    petals: winner.cosmetics.includes('flowerWreath'),
  };
}

function badges(list: Achievement[]): string {
  if (list.length === 0) return '';
  return `<div class="badges">
    ${list
      .map(
        (a) => `<div class="badge ${a.rare ? 'rare' : ''} ${a.characterId ? 'signature' : ''}"
          title="${esc(a.description)}">
          <b>${esc(a.name)}</b><small>${esc(a.description)}</small>
        </div>`,
      )
      .join('')}
  </div>`;
}

export function gameoverScreen(
  state: GameState,
  onAgain: () => void,
  onMenu: () => void,
): HTMLElement {
  const winner = state.players[state.winner ?? 0];
  const c = characterById(winner.characterId);
  const scene = sceneFor(winner);

  const crew = winner.companions.map((id) => `${itemIcon(id, 20)} ${esc(itemById(id).name)}`);
  const wardrobe = winner.cosmetics.map((id) => `${itemIcon(id, 20)} ${esc(itemById(id).name)}`);
  const winnerBadges = earnedBy(winner, state);

  // everyone else gets a line too — half the fun is arguing about it
  const others = state.players
    .filter((p) => p.id !== winner.id)
    .map((p) => ({ player: p, list: earnedBy(p, state) }))
    .filter((entry) => entry.list.length > 0);

  const root = el(`
    <div class="screen gameover-screen ${scene.cls}">
      <div class="go-card">
        <div class="go-scene">
          <div class="go-rays"></div>
          ${scene.petals ? '<div class="go-petals">' + Array.from({ length: 9 }, (_, i) => `<span style="--i:${i}"></span>`).join('') + '</div>' : ''}
          <svg viewBox="0 0 200 170" class="party-flamingo">${flamingoFigure(88, 162, 1.6, winner.cosmetics)}</svg>
        </div>
        <h1>The Flamingo is home</h1>
        <div class="go-winner">
          ${portraitSVG(c, 84, winner.cosmetics)}
          <div><b>${esc(winner.name)}</b> <small>${esc(c.epithet)}</small></div>
        </div>
        <p class="epilogue">${esc(EPILOGUES[winner.characterId] ?? 'The isles remember.')}</p>
        ${scene.lines.map((l) => `<p class="epilogue cosmetic-line">${esc(l)}</p>`).join('')}
        <p class="go-stats">${state.round} rounds · ${winner.gold} gold in the pocket${
          winner.stats.duelsWon > 0
            ? ` · ${winner.stats.duelsWon} duel${winner.stats.duelsWon === 1 ? '' : 's'} won`
            : ' · not a single duel won'
        } · ${winner.stats.islandsSeen.length} islands walked</p>
        ${crew.length > 0 ? `<p class="go-stats">crew: ${crew.join(' · ')}</p>` : ''}
        ${wardrobe.length > 0 ? `<p class="go-stats">and wearing: ${wardrobe.join(' · ')}</p>` : ''}

        ${winnerBadges.length > 0 ? `<h3 class="badges-title">Titles earned</h3>${badges(winnerBadges)}` : ''}

        ${
          others.length > 0
            ? `<div class="go-others">
                <h3 class="badges-title">And the rest of the crew</h3>
                ${others
                  .map(
                    (entry) => `<div class="go-other">
                      ${portraitSVG(characterById(entry.player.characterId), 44, entry.player.cosmetics)}
                      <div>
                        <b>${esc(entry.player.name)}</b>
                        <span class="other-titles">${entry.list
                          .map((a) => `<span class="mini-badge ${a.rare ? 'rare' : ''}" title="${esc(a.description)}">${esc(a.name)}</span>`)
                          .join('')}</span>
                      </div>
                    </div>`,
                  )
                  .join('')}
              </div>`
            : ''
        }

        <div class="menu-buttons">
          <button class="btn big" data-act="again">Sail Again</button>
          <button class="btn ghost" data-act="menu">Back to Menu</button>
        </div>
      </div>
    </div>
  `);

  $(root, '[data-act="again"]').addEventListener('click', onAgain);
  $(root, '[data-act="menu"]').addEventListener('click', onMenu);
  return root;
}
