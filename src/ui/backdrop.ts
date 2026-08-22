// The sky behind everything.
//
// The gradient itself is CSS (see body in style.css): a palindrome tile two
// screens tall, so the first screenful reads dawn-at-the-top, sea-at-the-bottom
// and it reverses every screen as you scroll.
//
// What CSS cannot do is the very bottom of the page. Phones rubber-band past
// the end of the document and paint that strip with `background-color`, and a
// document ends wherever its content happens to end — almost never on a tile
// boundary. Pick any fixed colour for it and you get a hard line: the page
// finishes on, say, deep sea blue and the strip below it is dawn orange.
//
// So we measure. Work out how far through the tile the document actually ends,
// sample the gradient at exactly that point, and paint the overscroll strip
// that colour. The seam stops existing because both sides are the same colour.

/** the palindrome, as stop position (0-1) and colour, matching style.css */
const STOPS: [number, string][] = [
  [0, '--dawn-1'],
  [0.3, '--dawn-2'],
  [0.5, '--sea'],
  [0.7, '--dawn-2'],
  [1, '--dawn-1'],
];

type Rgb = [number, number, number];

function readVar(name: string): Rgb {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const hex = raw.replace('#', '');
  const full = hex.length === 3 ? hex.replace(/./g, (c) => c + c) : hex;
  return [
    parseInt(full.slice(0, 2), 16),
    parseInt(full.slice(2, 4), 16),
    parseInt(full.slice(4, 6), 16),
  ];
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [
    Math.round(a[0] + (b[0] - a[0]) * t),
    Math.round(a[1] + (b[1] - a[1]) * t),
    Math.round(a[2] + (b[2] - a[2]) * t),
  ];
}

/** the sky colour at a given fraction through one tile */
function skyAt(fraction: number): Rgb {
  const f = ((fraction % 1) + 1) % 1;
  for (let i = 0; i < STOPS.length - 1; i++) {
    const [p0, c0] = STOPS[i];
    const [p1, c1] = STOPS[i + 1];
    if (f >= p0 && f <= p1) {
      const t = p1 === p0 ? 0 : (f - p0) / (p1 - p0);
      return mix(readVar(c0), readVar(c1), t);
    }
  }
  return readVar('--dawn-1');
}

/**
 * The tile is `200vh`. Read it back from the browser rather than guessing, so
 * this always agrees with the stylesheet even on phones, where a vh is not the
 * same thing as the visible viewport.
 */
function tileHeight(): number {
  const size = getComputedStyle(document.body).backgroundSize.split(' ')[1];
  const px = parseFloat(size);
  return Number.isFinite(px) && px > 0 ? px : window.innerHeight * 2;
}

let pending = 0;

/**
 * Match the overscroll strip to wherever the page actually ends.
 *
 * Deliberately a timer and not requestAnimationFrame: rAF is paused entirely
 * in a background tab, so a page opened in one would sit on the fallback
 * colour until you looked at it.
 */
export function syncBackdrop(): void {
  clearTimeout(pending);
  pending = window.setTimeout(() => {
    document.body.style.backgroundColor = overscrollColour();
  }, 0);
}

/**
 * What the strip past the end of the page should be painted.
 *
 * The game screen paints its own colour — the sky over whatever island you are
 * standing on — so it wins: overscrolling there should look like more of that
 * island, not like the menu's sunrise. Everywhere else the sky gradient shows
 * through, so we sample it at whatever point the document happens to stop.
 */
function overscrollColour(): string {
  const screen = document.querySelector('#app > .screen');
  if (screen) {
    const own = getComputedStyle(screen).backgroundColor;
    const transparent = own === 'rgba(0, 0, 0, 0)' || own === 'transparent';
    if (!transparent) return own;
  }
  const docHeight = Math.max(
    document.documentElement.scrollHeight,
    document.body.scrollHeight,
  );
  const [r, g, b] = skyAt(docHeight / tileHeight());
  return `rgb(${r}, ${g}, ${b})`;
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
