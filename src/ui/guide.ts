import { el, $, esc } from './dom';
import { portraitSVG } from './art';
import { CHARACTERS } from '../data/characters';
import { ITEMS } from '../data/items';
import { MAPS } from '../data/maps';
import { WHEELS } from '../data/wheels';
import { WHITEBOARD_NAME } from './menu';

// The Almanac: everything a captain may read before (or instead of) sailing.
// Rendered from the live game data, so it can't drift out of date.

const MAP_STORIES: Record<string, string> = {
  drift:
    'When the seas rose, a handful of islands huddled together and simply… drifted. The currents here are young and mostly polite. Old sailors use the Drift to teach their kids the two rules of the archipelago: draw everything, and trust nothing that looks quiet.',
  shattered:
    'The heart of the old realm — whatever the Shattering didn’t swallow. Twenty-nine islands, currents that flow one way out of spite, harbours run by fishermen with suspicious accents, arenas, wastes, and a corner of the sea where the light simply gives up. The Flamingo of Dawn was last seen here. So was everyone who went looking for it.',
};

const ISLAND_TYPES: [string, string, string][] = [
  ['🏠 Home', 'home', 'Where the voyage starts and where the Flamingo must be brought. Bring the bird here and the game — and the age of shadows — ends.'],
  ['🌴 Quiet isles', 'simple', 'Nothing here but flavor, ferns, and the occasional lie. The Flamingo hides on one of them.'],
  ['🎡 Villages', 'village', 'The villagers welcome you with their fortune wheel. Usually generous. Usually.'],
  ['🏜️ Wastes', 'desert', 'Harsh places with a crueler wheel. The heat has been known to shake items out of bags.'],
  ['⚓ Harbours', 'harbour', 'Fishermen sell potions, traps, feathers and whistles for gold. Prices non-negotiable, fish smell free.'],
  ['⚔️ War islands', 'war', 'The warheads challenge every visitor to rock–paper–scissors, 10 gold on the line. They take it very seriously.'],
  ['🌀 Whirlpools', 'teleport', 'The current grabs your boat: your next sail goes somewhere random, compass be damned.'],
  ['🌑 The Shadow Realm', 'shadow', 'The wheel here only knows how to take. Getting pulled in is easy; leaving requires finding the exits in the dark.'],
  ['🐧 Penguin colonies', 'penguin', 'They were penguins after all. Visit once and one adopts you. Come back with your penguin and the colony throws a parade.'],
];

export function guideScreen(onBack: () => void): HTMLElement {
  const root = el(`
    <div class="screen guide-screen">
      <div class="guide-inner">
        <div class="setup-nav">
          <button class="btn ghost" data-act="back">‹ Menu</button>
          <h2>📖 The Captain's Almanac</h2>
          <span></span>
        </div>

        <section class="guide-card">
          <h3>The legend</h3>
          <p>Long ago the archipelago was whole, watched over by the <b>Flamingo of Dawn</b> — a guardian
          spirit that walked between worlds at daybreak, keeping shadow and light in balance. Then the
          sorcerer-kings tried to cage it. The guardian vanished, the seas rose, and the land shattered
          into drifting isles.</p>
          <p>Once every few centuries, the Flamingo reappears on a hidden isle. Whoever seizes it and
          carries it <b>home</b> is granted a wish beyond imagination. But the legend is clear: <i>the
          Flamingo follows one champion only.</i> The journey is shared. The ending is claimed alone.</p>
        </section>

        <section class="guide-card">
          <h3>How to play</h3>
          <ul>
            <li><b>You cannot see the map. Ever.</b> That is the whole game. Open
              <b>${esc(WHITEBOARD_NAME)}</b> on your phone (QR on the main menu) and draw your own map
              as you sail — islands, directions, one-way currents, grudges.</li>
            <li>On your turn: check your bag, use an item or your captain's ability if you like,
              then pick a compass direction and sail.</li>
            <li>Every island does something when you arrive. Wheels spin, fishermen sell, warheads duel,
              whirlpools grab, shadows stare, penguins honk.</li>
            <li>Watch other captains' turns — what happens to them is free information for your map.</li>
            <li>One computer runs the game; pass the helm between turns. The game saves itself, so you
              can stop and continue another evening.</li>
          </ul>
        </section>

        <section class="guide-card">
          <h3>How to win</h3>
          <ul>
            <li>Somewhere out there is the Flamingo, disguised as a quiet island. Find it and it follows you — <b>everyone can see you glow.</b></li>
            <li>Carry it to the <b>home island</b> to win.</li>
            <li>Anyone who lands on the carrier's island forces a <b>steal duel</b> — rock–paper–scissors,
              the bird follows the winner. The carrier who blunders into an ambush gets dueled too.</li>
            <li>Playing solo? It's you, the isles, and a very judgmental bird. Race your own round count.</li>
          </ul>
        </section>

        <section class="guide-card">
          <h3>The captains</h3>
          <p class="soft">You don't name your hero — you become one of them.</p>
          <div class="guide-chars">
            ${CHARACTERS.map(
              (c) => `
              <div class="guide-char">
                ${portraitSVG(c, 72)}
                <div>
                  <b>${esc(c.name)}</b> <small>${esc(c.species)}, ${esc(c.epithet)}</small>
                  <p class="ability"><b>${esc(c.ability.name)}</b> — ${esc(c.ability.description)}
                    <span class="cd">ready every ${c.ability.cooldown} turns</span></p>
                  <p class="story">${esc(c.story)}</p>
                </div>
              </div>`,
            ).join('')}
          </div>
        </section>

        <section class="guide-card">
          <h3>The waters</h3>
          ${MAPS.map(
            (m) => `
            <div class="guide-map">
              <b>${esc(m.name)}</b> <small>${m.islands.length} islands</small>
              <p class="story">${esc(MAP_STORIES[m.id] ?? m.tagline)}</p>
              <ul>${m.tricks.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
            </div>`,
          ).join('')}
        </section>

        <section class="guide-card">
          <h3>The isles</h3>
          <ul class="guide-isles">
            ${ISLAND_TYPES.map(([title, , text]) => `<li><b>${title}</b> — ${esc(text)}</li>`).join('')}
          </ul>
          <p class="soft">Sensing an island's direction tells you its vibe — "it sounds lively",
          "you hear drums" — but the isles are allowed to lie about being quiet.</p>
        </section>

        <section class="guide-card">
          <h3>The bag</h3>
          <ul>
            ${Object.values(ITEMS)
              .map(
                (i) =>
                  `<li>${i.emoji} <b>${esc(i.name)}</b> — ${esc(i.description)} ${
                    i.price > 0 ? `<small>(${i.price}g at harbours)</small>` : '<small>(found, never sold)</small>'
                  }</li>`,
              )
              .join('')}
          </ul>
        </section>

        <section class="guide-card">
          <h3>The wheels</h3>
          <p>${esc(WHEELS.good.name)} spins in villages, ${esc(WHEELS.bad.name)} in the wastes, and the
          ${esc(WHEELS.shadow.name)} in the dark. Wheels can pay you, rob you, gift you items, drag you
          to war islands, throw you back home, or hand you to another wheel entirely.</p>
          <p class="soft">Small mercy: every time a segment lands on you, it becomes less likely to land
          on you again. Fate doesn't stutter here.</p>
        </section>

        <p class="center soft">Music: “Moonlit Lullaby for the Lost” (CC0, opengameart.org). Everything else: drawn and synthesized by the game itself.</p>
      </div>
    </div>
  `);

  $(root, '[data-act="back"]').addEventListener('click', onBack);
  return root;
}
