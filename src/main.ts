import './style.css';
import { inject } from '@vercel/analytics';
import { Game } from './engine/game';
import { loadGame, clearSave } from './engine/state';
import { menuScreen } from './ui/menu';
import { setupScreen } from './ui/setup';
import { gameScreen } from './ui/gameScreen';
import { gameoverScreen } from './ui/gameover';
import { guideScreen } from './ui/guide';
import { startMusic } from './ui/sound';
import { syncBackdrop, watchBackdrop } from './ui/backdrop';

inject(); // page views; does nothing when the game is played offline

const app = document.getElementById('app')!;

// music can only start from a user gesture
document.addEventListener('pointerdown', () => startMusic(), { once: true });
let game: Game | null = null;

function show(node: HTMLElement): void {
  app.innerHTML = '';
  app.appendChild(node);
  // every screen is a different height, so the sky's overscroll colour has to
  // be recomputed for the new page length
  syncBackdrop();
}

function toMenu(): void {
  show(
    menuScreen({
      onNew: toSetup,
      onContinue: () => {
        const saved = loadGame();
        if (saved) {
          game = new Game(saved);
          toGame();
        } else {
          toSetup();
        }
      },
      onGuide: () => show(guideScreen(toMenu)),
    }),
  );
}

function toSetup(): void {
  show(
    setupScreen((result) => {
      game = Game.newGame(result.mapId, result.players, result.endMode);
      toGame();
    }, toMenu),
  );
}

function toGame(): void {
  if (!game) return toMenu();
  show(
    gameScreen(game, {
      onMenu: toMenu,
      onGameOver: toGameOver,
    }),
  );
}

function toGameOver(): void {
  if (!game) return toMenu();
  const state = game.state;
  clearSave();
  show(
    gameoverScreen(state, toSetup, toMenu),
  );
}

watchBackdrop(app);
toMenu();
