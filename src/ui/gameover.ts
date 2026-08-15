import { el, $, esc } from './dom';
import { portraitSVG, flamingoFigure } from './art';
import { characterById } from '../data/characters';
import { itemById } from '../data/items';
import type { GameState } from '../engine/state';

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

export function gameoverScreen(
  state: GameState,
  onAgain: () => void,
  onMenu: () => void,
): HTMLElement {
  const winner = state.players[state.winner ?? 0];
  const c = characterById(winner.characterId);

  const crew = winner.companions.map((id) => `${itemById(id).emoji} ${itemById(id).name}`);
  const wardrobe = winner.cosmetics.map((id) => `${itemById(id).emoji} ${itemById(id).name}`);

  const root = el(`
    <div class="screen gameover-screen">
      <div class="go-card">
        <svg viewBox="0 0 200 170" class="party-flamingo">${flamingoFigure(88, 162, 1.6)}</svg>
        <h1>The Flamingo is home</h1>
        <div class="go-winner">
          ${portraitSVG(c, 84, winner.cosmetics)}
          <div><b>${esc(winner.name)}</b> <small>${esc(c.epithet)}</small></div>
        </div>
        <p class="epilogue">${esc(EPILOGUES[winner.characterId] ?? 'The isles remember.')}</p>
        <p class="go-stats">${state.round} rounds · ${winner.gold} gold in the pocket${
          winner.duelsWon > 0
            ? ` · ${winner.duelsWon} duel${winner.duelsWon === 1 ? '' : 's'} won`
            : ' · not a single duel won'
        }</p>
        ${crew.length > 0 ? `<p class="go-stats">crew: ${esc(crew.join(' · '))}</p>` : ''}
        ${wardrobe.length > 0 ? `<p class="go-stats">and wearing: ${esc(wardrobe.join(' · '))}</p>` : ''}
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
