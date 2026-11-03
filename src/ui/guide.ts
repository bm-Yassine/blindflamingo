import { el, $, esc } from './dom';
import { portraitSVG } from './art';
import { itemIcon } from './icons';
import { CHARACTERS } from '../data/characters';
import { ITEMS } from '../data/items';
import { MAPS } from '../data/maps';
import { WHEELS } from '../data/wheels';
import { DUEL_GAMES } from '../engine/types';
import type { ItemKind } from '../engine/types';
import { BRAWL_STAKES, ORACLE_COST, WAR_STAKES } from '../engine/game';
import { ACHIEVEMENTS } from '../data/achievements';
import { WHITEBOARD_NAME } from './menu';

/**
 * Everything the Almanac says about a specific map is derived from that map's
 * own data, so a new map describes itself the moment it is added — how many
 * islands, where everyone starts, how many currents run one way, whether it
 * has a corner you cannot sail out of.
 */
function mapFacts(m: (typeof MAPS)[number]): string[] {
  const isle = (id: string) => m.islands.find((i) => i.id === id);
  const oneWays = m.edges.filter((e) => e.oneWay).length;
  const sealed = m.islands.filter((i) => i.sealed);

  // islands with a single way in: a pocket you back out of, or a one-way funnel
  const singleDoor = m.islands.filter((i) => {
    const ways = m.edges.filter((e) => e.to === i.id || (e.from === i.id && !e.oneWay));
    return ways.length === 1 && i.id !== m.start;
  });

  const counts = new Map<string, number>();
  for (const i of m.islands) counts.set(i.type, (counts.get(i.type) ?? 0) + 1);
  const named: [string, string][] = [
    ['village', 'village'], ['desert', 'waste'], ['harbour', 'harbour'],
    ['war', 'arena'], ['teleport', 'whirlpool'], ['shadow', 'shadow realm'],
    ['penguin', 'penguin colony'], ['springs', 'hot spring'],
    ['oracle', 'oracle'], ['chamber', 'glass chamber'], ['deep', 'deep isle'],
  ];
  const makeup = named
    .filter(([k]) => counts.get(k))
    .map(([k, label]) => {
      const n = counts.get(k)!;
      return `${n} ${label}${n === 1 ? '' : label.endsWith('y') ? 'y' : 's'}`.replace('colonys', 'colonies');
    })
    .join(', ');

  const facts = [
    `<b>${m.islands.length} islands</b> — ${makeup}`,
    m.ports
      ? `Each captain <b>chooses their own home port</b> from ${m.ports.length} — and that is where ` +
        'their bird has to come back to. Four captains, four finish lines, nothing to camp.'
      : m.holds
        ? 'Each captain starts <b>among their own people</b>, on a random island of their hold, ' +
          'and must bring the bird back to that hold’s seat.'
        : m.randomSpawn
          ? 'Everyone <b>wakes up somewhere different</b>; you do not start together.'
          : `Everyone casts off together from <b>${esc(isle(m.start)?.name ?? 'the start')}</b>.`,
    `<b>${oneWays} one-way currents</b> — sail them and you cannot come back the same way.`,
    `The Flamingo could be standing on any of <b>${m.flamingoCandidates.length}</b> islands.`,
  ];

  // the Caldera's two rules, derived rather than written down twice
  const halves = new Set(m.islands.map((i) => i.half).filter(Boolean));
  if (halves.size === 2) {
    const crossing = m.edges.some((e) => {
      const a = isle(e.from)?.half;
      const b = isle(e.to)?.half;
      return a && b && a !== b;
    });
    facts.push(
      `The map is <b>two rings that never touch</b> — north and south, and ` +
        `${crossing ? 'barely' : '<b>not one current</b>'} crosses between them. ` +
        'Each ring carries a village, a waste, a harbour, an arena, a spring and an oracle, ' +
        'because you may never find a way across.',
    );
  }
  if (m.chambers) {
    facts.push(
      `<b>${m.chambers.length} glass chambers</b> are the only crossing, and they are ` +
        '<b>re-wired every game</b>. Step into one and you come out at its partner, always in the ' +
        'other half. Learning a pair is the most valuable thing on this map.',
    );
  }
  if (m.ventId && m.deepIsles) {
    facts.push(
      `Every current drains into <b>${esc(isle(m.ventId)?.name ?? 'the middle')}</b> and ` +
        '<b>none sails back out</b>. It has three shafts, but you cannot see them until you know ' +
        'which one goes down — and the bird is down there, so everybody comes here in the end. ' +
        `Ask the ash dockers (${m.ventDoorCost ?? '?'}g), or sit in the dark until it slips.`,
      'Of the three, <b>only the one that goes down stays put</b>. The other two swap sides every ' +
        'single time you look at them, so you never get to choose which half you surface in.',
    );
  }

  if (singleDoor.length > 0) {
    facts.push(
      `<b>${singleDoor.length} island${singleDoor.length === 1 ? ' has' : 's have'} a single door</b> — ` +
        singleDoor.map((i) => esc(i.name)).join(', ') +
        '. Either you back out the way you came, or the current only lets you go onward.',
    );
  }
  if (sealed.length > 0) {
    facts.push(
      `<b>${esc(sealed[0].name)}</b> and its docks cannot be sailed out of at all. ` +
        'You leave by riding a current backwards, buying passage, or spinning until the dark lets go.',
    );
  } else if (counts.get('shadow')) {
    facts.push('Its shadow realm is grim, but you <b>can</b> simply sail back out of it.');
  }
  return facts;
}

const ITEM_GROUPS: [string, ItemKind[], string][] = [
  ['🎒 Carried', ['consumable', 'lore'], 'used once, from your bag'],
  ['🪤 Left behind', ['placeable'], 'dropped on an island for whoever comes next'],
  ['🐧 Companions', ['companion'], 'never sold — every map hides one in an island’s artwork'],
  ['🎩 Curios', ['cosmetic'], 'permanent, useless, worth every coin'],
];

// The Almanac: everything a captain may read before (or instead of) sailing.
// Rendered from the live game data, so it can't drift out of date.

const MAP_STORIES: Record<string, string> = {
  caldera:
    'A mountain drowned itself here, a long time ago, and what is left is the rim. Ash and black glass to the north, steam and ferns to the south, and between them nothing at all — no current crosses, and the four peoples of the rim have grown up barely believing in each other. Everything that falls into the caldera ends up in the Vent at the middle, including, eventually, you. The bird is underneath it. The Vent is the only way down and it does not advertise the fact.',
  earth:
    'Not an archipelago at all — a world, with real coasts and the crossings people actually use. Forty-five countries, each continent a loop you can tour, joined at Gibraltar and Suez and Panama and the Bering Strait. The Atlantic still runs west on the trades and east on the westerlies, so it is a one-way street in both directions. The Southern Ocean turns one way only. And somewhere in the Camargue, or Doñana, or the Rann of Kutch, or Lake Tuz, or Natron, or Río Máximo, a bird is standing in shallow water on one leg, doing absolutely nothing about any of this.',
  drift:
    'When the seas rose, a handful of islands huddled together and simply… drifted. The currents here are young and mostly polite. Old sailors use the Drift to teach their kids the two rules of the archipelago: draw everything, and trust nothing that looks quiet.',
  shattered:
    'The heart of the old realm — whatever the Shattering didn’t swallow. Thirty islands, currents that flow one way out of spite, harbours run by fishermen with suspicious accents, arenas, wastes, and a corner of the sea where the light simply gives up. The Flamingo of Dawn was last seen here. So was everyone who went looking for it.',
};

const ISLAND_TYPES: [string, string, string][] = [
  ['🏠 Home', 'home', 'Where the voyage starts and where the Flamingo must be brought. Bring the bird here and the game — and the age of shadows — ends.'],
  ['🌴 Quiet isles', 'simple', 'No event, but never nothing: the quiet isles whisper. Gulls face a heading, reeds lean without wind, the air smells of dawn when you are close. The Flamingo stands on one of them, and one island on every map is hiding an animal in its scenery — look closely and click it.'],
  ['🎡 Villages', 'village', 'The villagers welcome you with their fortune wheel. Usually generous. Usually.'],
  ['🏜️ Wastes', 'desert', 'Harsh places with a crueler wheel. The heat has been known to shake items out of bags.'],
  ['⚓ Harbours', 'harbour', 'Fishermen sell potions, traps, feathers and whistles for gold. Prices non-negotiable, fish smell free.'],
  ['⚔️ War islands', 'war', `The warheads challenge every visitor to a duel, ${WAR_STAKES} gold on the line. They take it very seriously and they are very bad at it.`],
  ['🌀 Whirlpools', 'teleport', 'The current grabs your boat: your next sail goes somewhere random, compass be damned.'],
  ['🌑 The Shadow Realm', 'shadow', 'A wheel that only knows how to take. On some maps you can simply sail back out; on others the Realm and its Docks are sealed and no current runs out at all — check the map. When it is sealed you leave one of three ways: ride a one-way current backwards (Storm Step, or a Green Potion), buy passage from the shadow fishermen at the Docks, or stay put and spin, which gets likelier to throw you out every single time.'],
  ['🐧 Penguin colonies', 'penguin', 'They were penguins after all. Visit once and one adopts you — it fishes for you every turn. Come back with your penguin and the colony throws a parade.'],
  ['♨️ Hot springs', 'springs', 'Get in. Your ability cooldown drops to nothing on the spot, which makes a spring worth routing a whole voyage around — and worth fighting over. If nothing of yours needed mending you float for a while and find a few coins on the bottom instead.'],
  ['💨 Oracles', 'oracle', `Pay ${ORACLE_COST} gold and the vapour tells you exactly how many sails away the bird is. Not which way — how far. Buy two readings from two different islands and you can work out the rest yourself, which is as much help as this game is ever going to give you.`],
  ['🚪 Glass chambers', 'chamber', 'A humming glass room with a door that does not open onto this island. Step through and you come out at its partner, always in the other half of the map — and the pairing is re-wired every single game. A chamber you have used is a shortcut you own.'],
  ['🕳️ The Vent', 'vent', 'The drain at the middle of the Caldera. Everything flows in and nothing sails out, so until you know better it is the Shadow Realm with worse manners: spin, and wait for the dark to lose interest. It has three shafts. You cannot see them until you know which one goes down — the ash dockers sell that, or the dark eventually lets it slip. Two of them go up, and which side of the caldera each comes out on changes every time you look.'],
  ['🦩 The deep', 'deep', 'Three drowned isles under the whole mountain, behind the Vent’s third shaft. This is where the bird actually is, which means every captain on that map goes down into the dark sooner or later. Two unmarked shafts lead back up — one north, one south, and nothing down there tells you which.'],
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
            <li>Where you start, how the islands sit and what each stretch of sea is hiding is
              <b>different on every map</b> — see <i>The waters</i> below before you pick one.</li>
          </ul>
        </section>

        <section class="guide-card">
          <h3>How to win</h3>
          <ul>
            <li>Somewhere out there is the Flamingo, standing on one quiet island. When you land there
              you will <b>see it in the water</b> — <b>click it</b> to take it. It will not come to you.</li>
            <li>The moment it is found, <b>every other captain's compass burns pink</b> along the shortest
              heading to whoever is holding it. You cannot hide. You can only be faster.</li>
            <li>Carry it to the <b>home island</b> to win.</li>
            <li>Meet the carrier — either way round — and you <b>duel</b> for the bird. The winner keeps it;
              the loser is shoved into their boat and dumped on a neighbouring island.</li>
            <li>Playing solo? It's you, the isles, and a very judgmental bird. Race your own round count.</li>
          </ul>
        </section>

        <section class="guide-card">
          <h3>Meeting another captain</h3>
          <p>Land where someone is already standing and you choose how that goes. Either way the
          island itself waits its turn — you still get your wheel, your harbour, your whirlpool
          afterwards.</p>
          <ul>
            <li><b>⚔️ Challenge them</b> — one of the three duel games. The loser hands over
              ${esc(String(BRAWL_STAKES))} gold, or a random item from their bag if their pockets are
              empty. <b>Nobody is moved</b> — you just have to share the island.</li>
            <li><b>🕊️ Come in peace</b> — offer a pact. The other captain decides, in secret,
              whether to take it.</li>
          </ul>
          <p>A <b>pact</b> means: every item either of you uses works for <b>both</b> of you — a Red
          Potion shows each of you your own surroundings, a Blue Potion banks a turn for each, a
          Compass Feather points from wherever each of you is standing. Neither can be caught in the
          other's traps, and you can hand gold over whenever you meet.</p>
          <p class="soft">Challenging an ally breaks the pact on the spot. And the pact ends by
          itself the moment one of you is holding the Flamingo — there is only ever one champion.</p>
        </section>

        <section class="guide-card">
          <h3>Duels</h3>
          <p>Warheads and rival captains settle it with one of three games, picked by the sea. Against
          another captain both of you choose <b>in secret</b> — pass the device, no peeking.</p>
          <ul>
            ${Object.values(DUEL_GAMES)
              .map((g) => `<li><b>${esc(g.name)}</b> — ${esc(g.brief)} <small>${esc(g.hint)}</small></li>`)
              .join('')}
          </ul>
          <p class="soft">Kaelen's Cursed Grip ignores all three and simply wins. A Barnacle Shield lets
          you lose one without losing the bird or your footing.</p>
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
                  ${
                    c.maps
                      ? `<p class="soft map-locked">sails <b>${c.maps
                          .map((id) => esc(MAPS.find((m) => m.id === id)?.name ?? id))
                          .join(' and ')}</b> only</p>`
                      : ''
                  }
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
          <p class="soft">Each map is its own puzzle: a different shape, a different number of
          one-way currents, a different place to cast off from, and its own quirks. Everything below
          is read straight from the map itself.</p>
          ${MAPS.map(
            (m) => `
            <div class="guide-map">
              <b>${esc(m.name)}</b> <small>${esc(m.tagline)}</small>
              <p class="story">${esc(MAP_STORIES[m.id] ?? m.tagline)}</p>
              <ul>${mapFacts(m).map((f) => `<li>${f}</li>`).join('')}</ul>
            </div>`,
          ).join('')}
        </section>

        <section class="guide-card">
          <h3>The isles</h3>
          <ul class="guide-isles">
            ${ISLAND_TYPES.map(([title, , text]) => `<li><b>${title}</b> — ${esc(text)}</li>`).join('')}
          </ul>
          <p>The <b>Shadow Realm</b> is the one place you cannot sail out of at all — that is
          deliberate, and it is why you may stay put and spin instead of sailing. Every spin down
          there makes the way out likelier.</p>
          <p>Not every island is a crossroads. Some have a <b>single door</b>: a
          <b>pocket</b> is reached by one two-way current and has nothing else, so you sail in and
          must back out the way you came — and a <b>funnel</b> is entered by a one-way current with
          no route back, so once you are in, the only way is onward. The Flamingo can be standing on
          either kind. Draw them carefully.</p>
          <p>Two things are worth clicking rather than reading: the <b>Flamingo</b> itself, standing in
          the shallows of its island, and the <b>animal hidden in one island's artwork</b> on every map.
          Companions are never sold — they are found by whoever actually looks at the picture.</p>
          <p class="soft">Sensing an island's direction tells you its vibe — "it sounds lively",
          "you hear drums" — but the isles are allowed to lie about being quiet.</p>
        </section>

        <section class="guide-card">
          <h3>The bag, the boat and the wardrobe</h3>
          <p class="soft">Gold is scarce on purpose — a generous village pays about one cheap potion, so
          the good gear takes several. Harbours stock three shelves and never quite the same ones.</p>
          ${ITEM_GROUPS.map(
            ([title, kinds, note]) => `
            <div class="guide-shelf">
              <b>${title}</b> <small>${esc(note)}</small>
              <ul>
                ${Object.values(ITEMS)
                  .filter((i) => kinds.includes(i.kind))
                  .map(
                    (i) =>
                      `<li><span class="li-icon">${itemIcon(i.id, 22)}</span> <b>${esc(i.name)}</b> — ${esc(i.description)} ${
                        i.price > 0
                          ? `<small>(${i.price}g)</small>`
                          : '<small>(found, never sold)</small>'
                      }</li>`,
                  )
                  .join('')}
              </ul>
            </div>`,
          ).join('')}
        </section>

        <section class="guide-card">
          <h3>The ending</h3>
          <p>Bringing the bird home isn't only a win screen. Every captain is quietly keeping score
          the whole voyage — duels, islands walked, pacts kept, traps sprung, gold given away — and
          the dawn hands out <b>titles</b> for it. Everyone gets read out, not just the winner.</p>
          <p>Each captain also has one <b>signature title</b> only they can earn, for doing the thing
          they were built to do:</p>
          <ul>
            ${ACHIEVEMENTS.filter((a) => a.characterId)
              .map((a) => {
                const who = CHARACTERS.find((c) => c.id === a.characterId);
                return `<li><b>${esc(a.name)}</b> <small>(${esc(who?.name ?? '')})</small> — ${esc(a.description)}</li>`;
              })
              .join('')}
          </ul>
          <p>And whatever you were <b>wearing</b> when you got home changes the ending itself — the
          Flamingo tries your hat on, the crown lights up the whole archipelago, the wreath brings
          petals down over the nest. That is what the curio stall was always for.</p>
        </section>

        <section class="guide-card">
          <h3>The wheels</h3>
          <p>${esc(WHEELS.good.name)} spins in villages, ${esc(WHEELS.bad.name)} in the wastes, and the
          ${esc(WHEELS.shadow.name)} in the dark. Wheels can pay you, rob you, gift you items, drag you
          to war islands, throw you back home, or hand you to another wheel entirely.</p>
          <p class="soft">Small mercy: every time a segment lands on you, it becomes less likely to land
          on you again. Fate doesn't stutter here.</p>
        </section>

        <p class="center soft">Islands, captains and companions: drawn by the game itself. Item icons: Kenney’s “Board Game Icons” (CC0, kenney.nl). Sound synthesized by me.</p>
      </div>
    </div>
  `);

  $(root, '[data-act="back"]').addEventListener('click', onBack);
  return root;
}
