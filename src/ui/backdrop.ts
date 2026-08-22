// The sky behind everything.
//
// The shape we want: dawn at the top of the first screen, sea at the bottom of
// it, and the whole thing reversing over and over as you scroll.
//
// The hard part is not the gradient, it is the strips of canvas *outside* the
// document. Phones rubber-band past both ends and paint those strips with
// `background-color` — a single colour, used at the top and the bottom alike.
// So whatever we do, the page has to begin and end on the same colour, or one
// of the two edges will show a hard line. The top one is the worse of the two:
// it sits behind the clock and the battery and is on screen the whole time.
//
// So the gradient is fitted to the document rather than tiled blindly: a whole
// number of dawn-to-sea-to-dawn cycles, sized so that one half-cycle is about
// one screen. The page then starts on dawn and ends on dawn, and a single
// background-color matches both edges.
//
// The one exception is a page too short to scroll — the menu. There is no
// scrolling to reverse, so it gets a single half-cycle (dawn straight down to
// sea) and keeps the look it is supposed to have.

const CYCLE = ['--dawn-1', '--dawn-2', '--sea', '--dawn-2'] as const;

function readVar(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function documentHeight(): number {
  return Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
}

/**
 * How many full dawn->sea->dawn cycles to lay over the page.
 *
 * A half-cycle should read as roughly one screenful, so the first thing you see
 * is dawn overhead and sea at your feet. Rounding to a whole number is what
 * makes the page end on dawn, the same colour it starts on.
 */
function cyclesFor(docHeight: number, viewport: number): number {
  if (docHeight <= viewport + 4) return 0.5; // does not scroll: dawn down to sea
  return Math.max(1, Math.round(docHeight / (viewport * 2)));
}

/** the gradient itself, as a css value */
function skyGradient(cycles: number): string {
  const steps = Math.round(cycles * 4);
  const stops: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const pct = (i / steps) * 100;
    stops.push(`${readVar(CYCLE[i % CYCLE.length])} ${pct.toFixed(3)}%`);
  }
  return `linear-gradient(180deg, ${stops.join(', ')})`;
}

let pending = 0;

/**
 * Re-fit the sky to whatever the page is now.
 *
 * Deliberately a timer and not requestAnimationFrame: rAF is paused outright in
 * a background tab, so a page opened in one would sit on the fallback colours
 * until you happened to look at it.
 */
export function syncBackdrop(): void {
  clearTimeout(pending);
  pending = window.setTimeout(() => {
    const app = document.getElementById('app');
    if (!app) return;

    const viewport = window.innerHeight;
    const cycles = cyclesFor(documentHeight(), viewport);
    app.style.backgroundImage = skyGradient(cycles);
    app.style.backgroundSize = '100% 100%';
    app.style.backgroundRepeat = 'no-repeat';

    // The strips above and below the document. The game screen paints its own
    // sky — whatever island you are standing on — so that wins there; anywhere
    // else the page starts and ends on dawn, so dawn is what belongs outside it.
    const screen = document.querySelector('#app > .screen');
    const own = screen ? getComputedStyle(screen).backgroundColor : '';
    const opaque = own && own !== 'rgba(0, 0, 0, 0)' && own !== 'transparent';
    document.body.style.backgroundColor = opaque ? own : readVar('--dawn-1');
  }, 0);
}

/** keep it in step with anything that changes the page height */
export function watchBackdrop(root: HTMLElement): void {
  syncBackdrop();
  window.addEventListener('resize', syncBackdrop);
  window.addEventListener('orientationchange', syncBackdrop);
  if ('ResizeObserver' in window) {
    new ResizeObserver(syncBackdrop).observe(root);
  }
}
