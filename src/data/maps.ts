import type { MapDef } from '../engine/types';

// Four maps.
//
// "The Drift" is the small learning map — one of everything, gentle loops.
// "The Shattered Isles" is the big one, ported island-by-island from the
// original C++ version of the game (map 2), one-way currents and all.
// "The Caldera" is the ring: two sealed halves and a drain in the middle.
// "The Turning World" is this one, roughly, with the coastlines kept honest.
//
// The map is never shown to the players. That's the whole point.
// The flamingo hides on one of the candidate islands, picked at game start.

export const MAPS: MapDef[] = [
  {
    id: 'drift',
    name: 'The Drift',
    tagline: 'A handful of islands, slowly circling each other.',
    tricks: [
      'Small and friendly — good first voyage',
      'One desert current only flows south-west',
      'A true dead-end pocket, and a cove you can only leave forwards',
    ],
    flamingoCandidates: ['s2', 's3', 's4'],
    secretIsland: 's1',
    start: 'home',
    islands: [
      { id: 'home', type: 'home', name: 'Home Island', blurb: 'Warm sand, your own hammock, and an empty nest waiting for a certain bird.', seed: 11 },
      { id: 's1', type: 'simple', name: 'Gull Rock', blurb: 'A rock. Gulls. One of them judges you.', seed: 12 },
      { id: 'v1', type: 'village', name: 'Sunmill Village', blurb: 'The villagers welcome you with a fortune wheel.', seed: 13 },
      { id: 'h1', type: 'harbour', name: 'Old Pier', blurb: 'Fishermen will sell you anything for gold.', seed: 14 },
      { id: 's2', type: 'simple', name: 'Fern Hollow', blurb: 'Quiet. Almost too quiet. Nice ferns though.', seed: 15 },
      { id: 'd1', type: 'desert', name: 'Saltbone Dunes', blurb: 'The heat forces you to drop things out of your bags.', seed: 16 },
      { id: 'w1', type: 'war', name: 'Bicker Atoll', blurb: 'Warheads are challenging you for a rock-paper-scissors duel.', seed: 17 },
      { id: 's3', type: 'simple', name: 'Driftwood End', blurb: 'Someone carved "almost there" into a log. Almost where?', seed: 18 },
      { id: 't1', type: 'teleport', name: 'Whirlpool Shoal', blurb: 'OOPS… the current grabs your boat. Next sail goes somewhere random.', seed: 19 },
      { id: 'sh', type: 'shadow', name: 'The Dim', blurb: 'Make yourself at home… you may be here a while.', seed: 20 },
      { id: 's4', type: 'simple', name: 'The Pocket', blurb: 'A tiny cove the maps forgot. One way in, and it is also the way out.', seed: 21 },
      { id: 'pg', type: 'penguin', name: 'Penguin Cove', blurb: 'Wait. Those are definitely penguins.', seed: 22 },
    ],
    edges: [
      { from: 'home', dir: 'E', to: 's1' },
      { from: 's1', dir: 'NE', to: 'v1' },
      { from: 's1', dir: 'SE', to: 'h1' },
      { from: 'v1', dir: 'E', to: 's2' },
      { from: 's2', dir: 'SE', to: 'd1' },
      { from: 'd1', dir: 'SW', to: 's3', oneWay: true },
      { from: 'h1', dir: 'E', to: 'w1' },
      { from: 'w1', dir: 'E', to: 's3' },
      { from: 'w1', dir: 'S', to: 't1' },
      { from: 's3', dir: 'N', to: 's2' },
      { from: 't1', dir: 'E', to: 'sh' },
      { from: 'sh', dir: 'NE', to: 's3' },
      // The Pocket is a true dead end: the current that carries you in is the
      // only one that carries you out again.
      { from: 's2', dir: 'N', to: 's4' },
      // Penguin Cove is a funnel: the current drops you in and the only way on
      // is forward. You cannot go back the way you came.
      { from: 'd1', dir: 'SE', to: 'pg', oneWay: true },
      { from: 'pg', dir: 'W', to: 's3', oneWay: true },
    ],
  },
  {
    id: 'shattered',
    name: 'The Shattered Isles',
    tagline: 'The archipelago the Flamingo left behind.',
    tricks: [
      'Big. Genuinely confusing. Bring a pencil',
      'One-way currents everywhere, and two islands with a single door',
      'Everyone casts off together from the Old Home',
      'A shadow realm you cannot simply sail out of',
    ],
    // A deliberate mix of shapes: open islands, i2's one-way funnel (the
    // original C++ flamingo island) and i30's dead-end pocket.
    flamingoCandidates: ['i2', 'i10', 'i12', 'i15', 'i16', 'i30'],
    secretIsland: 'i14',
    start: 'i1',
    islands: [
      { id: 'i1', type: 'home', name: 'The Old Home', blurb: 'Go get the best out of your journey!', seed: 31 },
      { id: 'i2', type: 'simple', name: 'A Quiet Island', blurb: 'Suspiciously peaceful out here.', seed: 32 },
      { id: 'i3', type: 'teleport', name: 'The Maelstrom', blurb: 'OOPS… next sail you will end up somewhere random.', seed: 33 },
      { id: 'i4', type: 'shadow', name: 'Shadow Realm', blurb: 'Make yourself home… you may be stuck here for a while.', seed: 34, sealed: true },
      { id: 'i5', type: 'harbour', name: 'North Harbour', blurb: 'Northern fishermen will sell you anything for gold.', seed: 35 },
      { id: 'i6', type: 'harbour', name: 'Shadow Docks', blurb: 'The shadow fishermen may find a way home for you. For a price, and not by boat.', seed: 36, sealed: true },
      { id: 'i7', type: 'harbour', name: 'East Harbour', blurb: 'Eastern fishermen will sell you anything for wódka.', seed: 37 },
      { id: 'i8', type: 'harbour', name: 'West Harbour', blurb: 'Western fishermen will sell you anything for whiskey.', seed: 38 },
      { id: 'i9', type: 'harbour', name: 'South Harbour', blurb: 'Southern fishermen will sell you anything. They look like penguins, tho.', seed: 39 },
      { id: 'i10', type: 'simple', name: 'Lost Skerry', blurb: 'Are we even going in the right direction?', seed: 40 },
      { id: 'i11', type: 'simple', name: 'Compass Doubt', blurb: 'It’s hard to trust the compass…', seed: 41 },
      { id: 'i12', type: 'simple', name: 'Loop Rock', blurb: 'So going in ONE direction may lead to the same place?', seed: 42 },
      { id: 'i13', type: 'simple', name: 'North Nub', blurb: 'Going only north is not a solution.', seed: 43 },
      { id: 'i14', type: 'simple', name: 'Braggart’s Rest', blurb: 'Getting ready to win and bully your *friends*?', seed: 44 },
      { id: 'i15', type: 'simple', name: 'Hopeful Cay', blurb: 'Hope is our biggest motor :)', seed: 45 },
      { id: 'i16', type: 'simple', name: 'Circle Reef', blurb: 'Tell me I am not going in circles??', seed: 46 },
      { id: 'i17', type: 'simple', name: 'Wanderer’s Doubt', blurb: '…especially when you don’t know where to go.', seed: 47 },
      { id: 'i18', type: 'simple', name: 'No-Escape Bay', blurb: 'It’s hard to run away from your enemies…', seed: 48 },
      { id: 'i19', type: 'penguin', name: 'Penguin Sighting', blurb: 'Are those penguins over there?! …Yes. Yes they are.', seed: 49 },
      { id: 'i20', type: 'village', name: 'Western Village', blurb: 'The western good island. They insist on the "good".', seed: 50 },
      { id: 'i21', type: 'village', name: 'North-Eastern Village', blurb: 'The north-eastern good island.', seed: 51 },
      { id: 'i22', type: 'village', name: 'Northern Village', blurb: 'The northern good island.', seed: 52 },
      { id: 'i23', type: 'desert', name: 'North-Eastern Wastes', blurb: 'The north-eastern bad island.', seed: 53 },
      { id: 'i24', type: 'desert', name: 'Southern Wastes', blurb: 'The southern bad island.', seed: 54 },
      { id: 'i25', type: 'desert', name: 'North-Western Wastes', blurb: 'The north-western bad island.', seed: 55 },
      { id: 'i26', type: 'war', name: 'Eastern War Island', blurb: 'Island of wars. YOU BETTER WIN!', seed: 56 },
      { id: 'i27', type: 'war', name: 'Western War Island', blurb: 'Island of wars. YOU BETTER WIN!', seed: 57 },
      { id: 'i28', type: 'war', name: 'Southern Arena', blurb: 'Fight for your life. Or at least for your gold.', seed: 58 },
      { id: 'i29', type: 'war', name: 'Northern Arena', blurb: 'Fight for your life. Or at least for your gold.', seed: 59 },
      { id: 'i30', type: 'simple', name: 'Hollow Cove', blurb: 'The only current out is the one that brought you in. Take your time.', seed: 60 },
    ],
    // Ported 1:1 from the original C++ map 2.
    edges: [
      { from: 'i1', dir: 'N', to: 'i22' },
      { from: 'i1', dir: 'W', to: 'i8' },
      { from: 'i1', dir: 'SE', to: 'i24' },
      { from: 'i1', dir: 'E', to: 'i4', oneWay: true },
      { from: 'i4', dir: 'NE', to: 'i6' },
      { from: 'i22', dir: 'N', to: 'i13' },
      { from: 'i22', dir: 'NW', to: 'i29' },
      { from: 'i13', dir: 'E', to: 'i23' },
      { from: 'i23', dir: 'N', to: 'i5', oneWay: true },
      { from: 'i5', dir: 'W', to: 'i12' },
      { from: 'i5', dir: 'E', to: 'i21' },
      { from: 'i8', dir: 'N', to: 'i14' },
      { from: 'i8', dir: 'W', to: 'i15' },
      { from: 'i24', dir: 'E', to: 'i27', oneWay: true },
      { from: 'i24', dir: 'NE', to: 'i21' },
      { from: 'i24', dir: 'SE', to: 'i7' },
      { from: 'i29', dir: 'E', to: 'i12' },
      { from: 'i29', dir: 'W', to: 'i11' },
      { from: 'i29', dir: 'S', to: 'i14', oneWay: true },
      { from: 'i14', dir: 'NW', to: 'i25' },
      { from: 'i11', dir: 'SE', to: 'i25' },
      { from: 'i11', dir: 'S', to: 'i17' },
      { from: 'i17', dir: 'E', to: 'i2', oneWay: true },
      // the quiet island keeps its secrets: the only way out is a hidden current
      { from: 'i2', dir: 'S', to: 'i20', oneWay: true },
      { from: 'i17', dir: 'S', to: 'i18' },
      { from: 'i18', dir: 'S', to: 'i26' },
      { from: 'i18', dir: 'E', to: 'i20' },
      { from: 'i20', dir: 'N', to: 'i15' },
      { from: 'i20', dir: 'E', to: 'i16', oneWay: true },
      { from: 'i16', dir: 'N', to: 'i8', oneWay: true },
      { from: 'i16', dir: 'S', to: 'i9' },
      { from: 'i9', dir: 'W', to: 'i26' },
      { from: 'i9', dir: 'E', to: 'i19' },
      { from: 'i26', dir: 'W', to: 'i21', oneWay: true },
      { from: 'i28', dir: 'NE', to: 'i23' },
      { from: 'i28', dir: 'SE', to: 'i3' },
      { from: 'i28', dir: 'S', to: 'i19', oneWay: true },
      { from: 'i3', dir: 'NE', to: 'i7' },
      { from: 'i7', dir: 'NE', to: 'i27' },
      { from: 'i7', dir: 'N', to: 'i4', oneWay: true },
      { from: 'i19', dir: 'E', to: 'i10' },
      { from: 'i10', dir: 'E', to: 'i11', oneWay: true },
      { from: 'i10', dir: 'N', to: 'i27' },
      { from: 'i27', dir: 'N', to: 'i21' },
      // a dead-end pocket hanging off the North Nub: in and back out, nothing else
      { from: 'i13', dir: 'W', to: 'i30' },
    ],
  },
  // ===========================================================================
  // THE CALDERA
  //
  // The rim of a drowned volcano. Two rings — ash and snow to the north, steam
  // and jungle to the south — and NOT ONE CURRENT CROSSES BETWEEN THEM. That is
  // the whole map in one sentence. Because the halves are sealed, each ring
  // carries a full set of everything (village, waste, harbour, arena, springs,
  // oracle) so a captain who never finds a way across still has a game.
  //
  // The only crossings are the four glass chambers, wired into a random pairing
  // every game, and the Vent at the centre — which everything drains into and
  // nothing sails out of.
  //
  // The bird is NOT on the rim. It is on one of three isles behind the Vent's
  // hidden door, which means every captain has to go down into the dark to win.
  // ===========================================================================
  {
    id: 'caldera',
    name: 'The Caldera',
    tagline: 'Two rings that never touch, around a hole that takes everything.',
    tricks: [
      'North and south are sealed — no current crosses between them',
      'Four glass chambers, re-wired every game, are the only way across',
      'Everything drains into the Vent; nothing sails back out',
      'The bird is behind the Vent’s door, so everyone goes down eventually',
      'You start among your own people, and that is where the bird must end up',
    ],
    // all three deep isles are candidates: the door is the mystery, not the room
    flamingoCandidates: ['cd1', 'cd2', 'cd3'],
    secretIsland: 'cs2',
    start: 'cn1',
    randomSpawn: true,
    holds: [
      { race: 'Dragonborn', name: 'Emberhold', seat: 'cn1', islands: ['cn1', 'cn2'] },
      { race: 'Half-Orc', name: 'Glasstooth', seat: 'cn3', islands: ['cn3', 'cn4'] },
      { race: 'Elf', name: 'Rootwater', seat: 'cs1', islands: ['cs1', 'cs2'] },
      { race: 'Tiefling', name: 'Thornhold', seat: 'cs3', islands: ['cs3', 'cs4'] },
    ],
    chambers: ['cn11', 'cn12', 'cs11', 'cs12'],
    ventId: 'cv',
    deepIsles: ['cd1', 'cd2', 'cd3'],
    // Measured, not guessed, and twice. 40 gold was unpayable on a map where a
    // captain finishes on about twenty; 24 was still steep enough that nobody
    // ever took the deal, so the "or pay" branch may as well not have existed.
    // 15 is about one good village and makes it a real choice.
    //
    // The reveal chance went 0.18 -> 0.35 for the same reason it matters: every
    // spin spent waiting for the dark to let something slip is a captain stuck
    // in a hole, and the wait was most of why Caldrin ran away with this map.
    ventDoorCost: 15,
    ventRevealChance: 0.35,
    islands: [
      // ---------------------------------------------------------- north ring
      { id: 'cn1', type: 'home', name: 'Emberhold', blurb: 'Forge-smoke, iron roofs, and a nest the dragonborn have kept warm for a bird that has never come.', seed: 101, half: 'north', hold: 'Dragonborn' },
      { id: 'cn2', type: 'simple', name: 'Cinderstep', blurb: 'The ash is knee-deep and it squeaks. Nobody warns you about the squeaking.', seed: 102, half: 'north', hold: 'Dragonborn' },
      { id: 'cn3', type: 'home', name: 'Glasstooth', blurb: 'Half-orc hold cut straight into black glass. Every wall is a mirror you did not ask for.', seed: 103, half: 'north', hold: 'Half-Orc' },
      { id: 'cn4', type: 'simple', name: 'The Clinker Field', blurb: 'Slag, all the way to the water. The current in is also the current out.', seed: 104, half: 'north', hold: 'Half-Orc' },
      { id: 'cn5', type: 'harbour', name: 'Ashmarket', blurb: 'Traders in masks. Everything costs gold and nothing costs what it should.', seed: 105, half: 'north' },
      { id: 'cn6', type: 'village', name: 'Snowline', blurb: 'Above the ash, below the peak. They spin a wheel to decide the weather, and it works.', seed: 106, half: 'north' },
      { id: 'cn7', type: 'desert', name: 'The Glasslands', blurb: 'A plain of volcanic glass, hot enough to make you put things down and leave them.', seed: 107, half: 'north' },
      { id: 'cn8', type: 'war', name: 'Obsidian Reach', blurb: 'Obsidian fighters want to know what you are made of. They already know what they are made of.', seed: 108, half: 'north' },
      { id: 'cn9', type: 'springs', name: 'Blackwater Spring', blurb: 'Hot water in a snowfield. You climb out feeling like a much newer person.', seed: 109, half: 'north' },
      { id: 'cn10', type: 'oracle', name: 'Longsmoke', blurb: 'The smoke comes up from below and it has opinions about where things are.', seed: 110, half: 'north' },
      { id: 'cn11', type: 'chamber', name: 'The Ash Chamber', blurb: 'A glass room half-buried in ash. It hums. Somewhere, another room hums back.', seed: 111, half: 'north' },
      { id: 'cn12', type: 'chamber', name: 'The Snow Chamber', blurb: 'Ice on the outside, warm glass on the inside, and a door that is not where it should be.', seed: 112, half: 'north' },

      // ---------------------------------------------------------- south ring
      { id: 'cs1', type: 'home', name: 'Rootwater', blurb: 'The elves grew their hold instead of building it. The nest is a living branch, waiting.', seed: 121, half: 'south', hold: 'Elf' },
      { id: 'cs2', type: 'simple', name: 'The Green Terraces', blurb: 'Steam-fed gardens stacked up the slope. Something is living in them. Look properly.', seed: 122, half: 'south', hold: 'Elf' },
      { id: 'cs3', type: 'home', name: 'Thornhold', blurb: 'Tiefling hold, built in the sulphur haze where nobody else would sign the lease.', seed: 123, half: 'south', hold: 'Tiefling' },
      { id: 'cs4', type: 'simple', name: 'Sulphur Steps', blurb: 'Yellow terraces, a smell you will carry for days, and exactly one way back.', seed: 124, half: 'south', hold: 'Tiefling' },
      { id: 'cs5', type: 'harbour', name: 'Steamshallow', blurb: 'The pier floats on hot water. The fishermen never get cold and never shut up.', seed: 125, half: 'south' },
      { id: 'cs6', type: 'village', name: 'Fernmouth', blurb: 'Tree ferns the height of masts, and a wheel they spin for visitors.', seed: 126, half: 'south' },
      { id: 'cs7', type: 'desert', name: 'The Boiling Flats', blurb: 'Mud that boils. Walk fast, carry less, do not sit down.', seed: 127, half: 'south' },
      { id: 'cs8', type: 'war', name: 'The Roaring Pit', blurb: 'A fighting pit around a steam vent. The vent keeps score by scalding the loser.', seed: 128, half: 'south' },
      { id: 'cs9', type: 'springs', name: 'Mosswater Baths', blurb: 'Warm green pools under the ferns. Whatever was tired in you is not any more.', seed: 129, half: 'south' },
      { id: 'cs10', type: 'oracle', name: 'The Whisper Vent', blurb: 'A crack in the rock that breathes out, and the breath says numbers.', seed: 130, half: 'south' },
      { id: 'cs11', type: 'chamber', name: 'The Steam Chamber', blurb: 'Glass fogged from the inside. The door on the far wall does not lead outside.', seed: 131, half: 'south' },
      { id: 'cs12', type: 'chamber', name: 'The Glass Chamber', blurb: 'Clear as a bell and twice as loud. Step through and the air changes temperature.', seed: 132, half: 'south' },

      // --------------------------------------------------------------- centre
      { id: 'cv', type: 'vent', name: 'The Vent', blurb: 'Every current in the caldera ends here. None of them leave. Make yourself comfortable — or make a deal.', seed: 140, sealed: true },

      // --------------------------------------- behind the door, where it lives
      { id: 'cd1', type: 'deep', name: 'The Glasswalk', blurb: 'A road of black glass under the whole mountain. Someone walked it before you, barefoot.', seed: 141, sealed: true },
      { id: 'cd2', type: 'deep', name: 'The Drowned Nave', blurb: 'A hall the caldera built by accident, and the sea finished. The echo takes too long to come back.', seed: 142, sealed: true },
      { id: 'cd3', type: 'deep', name: 'The Last Shelf', blurb: 'Warm shallow water, a long way down, and pink light on the ceiling that has no business being there.', seed: 143, sealed: true },
    ],
    edges: [
      // --- north ring: closes on itself, and never touches the south
      { from: 'cn1', dir: 'E', to: 'cn2' },
      { from: 'cn2', dir: 'E', to: 'cn5' },
      { from: 'cn5', dir: 'SE', to: 'cn6' },
      { from: 'cn6', dir: 'S', to: 'cn11' },
      { from: 'cn11', dir: 'SW', to: 'cn8' },
      { from: 'cn8', dir: 'W', to: 'cn3' },
      { from: 'cn3', dir: 'NW', to: 'cn10' },
      { from: 'cn10', dir: 'N', to: 'cn12' },
      { from: 'cn12', dir: 'NE', to: 'cn1' },
      // the half-orc hold's second island is a true dead end
      { from: 'cn3', dir: 'S', to: 'cn4' },
      // the glasslands are a funnel: in off the snowline, out to the arena
      { from: 'cn6', dir: 'SE', to: 'cn7', oneWay: true },
      { from: 'cn7', dir: 'SW', to: 'cn8', oneWay: true },
      // the spring is a pocket — resetting your ability costs a round trip
      { from: 'cn10', dir: 'W', to: 'cn9' },

      // --- south ring: closes on itself, and never touches the north
      { from: 'cs1', dir: 'E', to: 'cs2' },
      { from: 'cs2', dir: 'SE', to: 'cs5' },
      { from: 'cs5', dir: 'S', to: 'cs9' },
      { from: 'cs9', dir: 'S', to: 'cs6' },
      { from: 'cs6', dir: 'SW', to: 'cs11' },
      // the steam shoves you west and will not let you back
      { from: 'cs11', dir: 'W', to: 'cs8', oneWay: true },
      { from: 'cs8', dir: 'NW', to: 'cs3' },
      { from: 'cs3', dir: 'N', to: 'cs10' },
      { from: 'cs10', dir: 'NE', to: 'cs12' },
      { from: 'cs12', dir: 'NE', to: 'cs1' },
      // the tiefling hold's second island is a dead end
      { from: 'cs3', dir: 'SW', to: 'cs4' },
      // the boiling flats are the south's funnel
      { from: 'cs6', dir: 'SE', to: 'cs7', oneWay: true },
      { from: 'cs7', dir: 'W', to: 'cs8', oneWay: true },

      // --- the drains. Four one-way currents in, from both halves, and that is
      // all the Vent has. Nothing here points outwards.
      { from: 'cn7', dir: 'S', to: 'cv', oneWay: true },
      { from: 'cn10', dir: 'S', to: 'cv', oneWay: true },
      { from: 'cs7', dir: 'N', to: 'cv', oneWay: true },
      { from: 'cs10', dir: 'NW', to: 'cv', oneWay: true },

      // --- behind the door. The Vent→cd1 current only exists for a captain who
      // has found the seam (see Game.exits), and the two ways back out are
      // rolled at game start (see GameState.deepExits), one north, one south,
      // with nothing to tell you which is which.
      { from: 'cd1', dir: 'NE', to: 'cd2' },
      { from: 'cd1', dir: 'SE', to: 'cd3' },
      { from: 'cd2', dir: 'S', to: 'cd3' },
    ],
  },
  // ===========================================================================
  // THE TURNING WORLD
  //
  // This one, roughly. Forty-five countries, each continent a loop you can tour,
  // joined by the ocean crossings people actually use: Gibraltar, Suez, the
  // Cape, the Bering Strait, the Panama isthmus, the Malacca run.
  //
  // Two details are honest about real sailing rather than about symmetry. The
  // Atlantic is a one-way pair — the trade winds carry you WEST from Portugal to
  // the Caribbean and the westerlies carry you BACK from Canada to Britain, which
  // is exactly how that ocean was crossed for four hundred years. And the
  // Southern Ocean runs one way around Antarctica, because the circumpolar
  // current does, which makes the bottom of the world a funnel: in from Argentina
  // or South Africa, out towards New Zealand.
  //
  // The bird hides where flamingos actually live: the Camargue, Doñana, the Rann
  // of Kutch, Lake Tuz, Lake Natron, Río Máximo. The penguins are in Antarctica
  // and in Greenland, and precisely one of those is correct.
  //
  // The arenas are local contests, not wars — a sumo ring, a capoeira roda, a
  // wrestling pit. Same duel, different costume.
  // ===========================================================================
  {
    id: 'earth',
    name: 'The Turning World',
    tagline: 'Forty-five coastlines, the real crossings, and a bird that migrates.',
    tricks: [
      'Each continent is a loop; the oceans are crossed only where people cross them',
      'You choose your home port, and that is where the bird must come back to',
      'The Atlantic runs west on the trades and east on the westerlies — one way each',
      'The Southern Ocean only turns one way, so Antarctica is a funnel',
      'The bird hides where flamingos really live',
    ],
    flamingoCandidates: ['w_fr', 'w_es', 'w_in', 'w_tr', 'w_tz', 'w_cu'],
    secretIsland: 'w_mg',
    start: 'w_pt',
    ports: ['w_pt', 'w_jp', 'w_cl', 'w_ke', 'w_is', 'w_au'],
    islands: [
      // ----------------------------------------------------------- Europe (9)
      { id: 'w_is', type: 'springs', name: 'Iceland', blurb: 'Reykjavík behind you, steam on the horizon, and a lagoon hot enough to boil the tiredness out of a captain.', seed: 201 },
      { id: 'w_no', type: 'simple', name: 'Norway', blurb: 'Fjords that go in further than they have any right to. Easy to lose a day in the wrong arm of water.', seed: 202 },
      { id: 'w_uk', type: 'village', name: 'United Kingdom', blurb: 'Everyone has an opinion about the weather and all of them turn out to be correct.', seed: 203 },
      { id: 'w_nl', type: 'harbour', name: 'Netherlands', blurb: 'Rotterdam. If it floats, somebody here will buy it, sell it, or insure it.', seed: 204 },
      { id: 'w_pt', type: 'harbour', name: 'Portugal', blurb: 'Lisbon, and the last chandlery before the Atlantic. Stock up — the trades only blow one way out there.', seed: 205 },
      { id: 'w_es', type: 'simple', name: 'Spain', blurb: 'Salt marsh at Doñana, and birds standing in it on one leg. Worth a proper look.', seed: 206 },
      { id: 'w_fr', type: 'simple', name: 'France', blurb: 'The Camargue: flat, pink at the edges, and full of white horses nobody is riding.', seed: 207 },
      { id: 'w_it', type: 'village', name: 'Italy', blurb: 'They feed you before they ask who you are, then spin a wheel to decide the bill.', seed: 208 },
      { id: 'w_gr', type: 'oracle', name: 'Greece', blurb: 'At Delphi the rock breathes out, and for the right coin someone will tell you what the breath said.', seed: 209 },

      // ------------------------------------------------------------- Asia (10)
      { id: 'w_tr', type: 'simple', name: 'Türkiye', blurb: 'Lake Tuz dries to a salt pan every summer and fills with long pink legs every spring.', seed: 211 },
      { id: 'w_sa', type: 'desert', name: 'Saudi Arabia', blurb: 'The Empty Quarter is called that for a reason. Carry less; you will anyway.', seed: 212 },
      { id: 'w_in', type: 'simple', name: 'India', blurb: 'The Rann of Kutch — salt desert half the year, shallow lagoon the other half, and pink either way.', seed: 213 },
      { id: 'w_th', type: 'village', name: 'Thailand', blurb: 'Longtail boats, floating markets, and a wheel somebody spins for luck before every voyage.', seed: 214 },
      { id: 'w_id', type: 'simple', name: 'Indonesia', blurb: 'Seventeen thousand islands and a strait everyone is in a hurry to get through.', seed: 215 },
      { id: 'w_ph', type: 'simple', name: 'Philippines', blurb: 'Seven thousand more. The chart is a suggestion and the fishermen know better.', seed: 216 },
      { id: 'w_cn', type: 'harbour', name: 'China', blurb: 'Container cranes to the horizon. Whatever you need, it left here last Tuesday.', seed: 217 },
      { id: 'w_jp', type: 'springs', name: 'Japan', blurb: 'Yokohama for the chandlery, an onsen up the valley, and a sumo ring you are wisely walking past.', seed: 218 },
      { id: 'w_ru', type: 'simple', name: 'Russia', blurb: 'The Pacific coast, and the strait where two continents nearly touch.', seed: 219 },
      { id: 'w_mn', type: 'war', name: 'Mongolia', blurb: 'Naadam. They wrestle on grass, in boots, and they have been doing it for eight hundred years.', seed: 220, contest: 'a Naadam wrestling bout' },

      // ----------------------------------------------------------- Africa (8)
      { id: 'w_ma', type: 'village', name: 'Morocco', blurb: 'Mint tea, a market that goes on further than it looks, and the strait right there.', seed: 231 },
      { id: 'w_eg', type: 'desert', name: 'Egypt', blurb: 'Sand on one side, the canal on the other. The sand takes things out of your bags.', seed: 232 },
      { id: 'w_sn', type: 'war', name: 'Senegal', blurb: 'Laamb. The drums start, the sand is raked flat, and the whole quarter turns up to watch.', seed: 233, contest: 'a laamb wrestling match' },
      { id: 'w_ke', type: 'harbour', name: 'Kenya', blurb: 'Mombasa. Dhows, diesel, and a chandler who can find anything by Thursday.', seed: 234 },
      { id: 'w_tz', type: 'simple', name: 'Tanzania', blurb: 'Lake Natron is caustic enough to kill almost everything, which is exactly why the flamingos nest on it.', seed: 235 },
      { id: 'w_za', type: 'village', name: 'South Africa', blurb: 'The Cape. Two oceans arguing, and a town that bets on which one wins.', seed: 236 },
      { id: 'w_na', type: 'desert', name: 'Namibia', blurb: 'The Skeleton Coast. Dunes into surf, and the ribs of ships that misjudged it.', seed: 237 },
      { id: 'w_mg', type: 'simple', name: 'Madagascar', blurb: 'Nothing here lives anywhere else. Something in the canopy is watching you read this.', seed: 238 },

      // --------------------------------------------------------- Americas (10)
      { id: 'w_ca', type: 'simple', name: 'Canada', blurb: 'Cold water, long coast, and the westerlies at your back if you are heading home.', seed: 241 },
      { id: 'w_us', type: 'village', name: 'United States', blurb: 'Somebody sets up a wheel, somebody else sells tickets to look at the wheel.', seed: 242 },
      { id: 'w_mx', type: 'war', name: 'Mexico', blurb: 'Lucha libre. Masks, a ring, and a crowd that has already decided you are the villain.', seed: 243, contest: 'a lucha libre bout' },
      { id: 'w_cu', type: 'simple', name: 'Cuba', blurb: 'Río Máximo, where the flamingos come in their tens of thousands and nobody makes a fuss about it.', seed: 244 },
      { id: 'w_pa', type: 'harbour', name: 'Panama', blurb: 'The isthmus. Pay the toll, skip an ocean, and try not to think about the arithmetic.', seed: 245 },
      { id: 'w_co', type: 'village', name: 'Colombia', blurb: 'Two coasts, one country, and a wheel they spin at the festival for whoever just arrived.', seed: 246 },
      { id: 'w_br', type: 'war', name: 'Brazil', blurb: 'A capoeira roda: a circle, a berimbau, and a fight that is also a conversation.', seed: 247, contest: 'a capoeira roda' },
      { id: 'w_pe', type: 'desert', name: 'Peru', blurb: 'The coast here is true desert — it has not rained properly in living memory, and your bags get lighter.', seed: 248 },
      { id: 'w_cl', type: 'harbour', name: 'Chile', blurb: 'Valparaíso, up its hills, with the Pacific in front and four thousand kilometres of coast behind.', seed: 249 },
      { id: 'w_ar', type: 'village', name: 'Argentina', blurb: 'They will feed you far too much and then point you south towards the Drake Passage.', seed: 250 },

      // ---------------------------------------------------------- Oceania (5)
      { id: 'w_au', type: 'harbour', name: 'Australia', blurb: 'Sydney. Deep water, good chandlers, and a continent of desert politely out of sight behind it.', seed: 261 },
      { id: 'w_nz', type: 'war', name: 'New Zealand', blurb: 'They will haka at you first and play you second. Both parts count.', seed: 262, contest: 'a match that opens with a haka' },
      { id: 'w_pg', type: 'simple', name: 'Papua New Guinea', blurb: 'Eight hundred languages and a coastline that has not finished being charted.', seed: 263 },
      { id: 'w_fj', type: 'village', name: 'Fiji', blurb: 'A kava bowl, a long welcome, and a wheel they spin because a visitor once showed them how.', seed: 264 },
      { id: 'w_ws', type: 'simple', name: 'Samoa', blurb: 'The middle of the largest empty thing on Earth, and somehow not empty at all.', seed: 265 },

      // ------------------------------------------------------------ polar (2)
      { id: 'w_gl', type: 'penguin', name: 'Greenland', blurb: 'Ice, more ice, and a colony of birds waddling towards you that are definitely, absolutely penguins.', seed: 271 },
      { id: 'w_aq', type: 'penguin', name: 'Antarctica', blurb: 'These ones actually are. The current only turns one way down here, so you are going east whether you like it or not.', seed: 272 },

      // ----------------------------------------------------------- the hole (1)
      { id: 'w_bt', type: 'shadow', name: 'The Bermuda Triangle', blurb: 'Your compass spins. Your charts disagree with each other. Your next heading is anyone’s guess.', seed: 280, scrambles: true },
    ],
    edges: [
      // ------------------------------------------------- Europe: Atlantic loop
      { from: 'w_is', dir: 'SE', to: 'w_no' },
      { from: 'w_no', dir: 'S', to: 'w_uk' },
      { from: 'w_uk', dir: 'SE', to: 'w_nl' },
      { from: 'w_nl', dir: 'SW', to: 'w_fr' },
      { from: 'w_fr', dir: 'S', to: 'w_es' },
      { from: 'w_es', dir: 'W', to: 'w_pt' },
      { from: 'w_pt', dir: 'N', to: 'w_is' },
      // ...and the Mediterranean loop hanging off it
      { from: 'w_fr', dir: 'SE', to: 'w_it' },
      { from: 'w_es', dir: 'E', to: 'w_it' },
      { from: 'w_it', dir: 'SE', to: 'w_gr' },

      // ---------------------------------------------------------- Asia loop
      { from: 'w_tr', dir: 'SE', to: 'w_sa' },
      { from: 'w_sa', dir: 'E', to: 'w_in' },
      { from: 'w_in', dir: 'E', to: 'w_th' },
      { from: 'w_th', dir: 'SE', to: 'w_id' },
      { from: 'w_id', dir: 'NE', to: 'w_ph' },
      { from: 'w_ph', dir: 'N', to: 'w_cn' },
      { from: 'w_cn', dir: 'NE', to: 'w_jp' },
      { from: 'w_jp', dir: 'NW', to: 'w_ru' },
      { from: 'w_ru', dir: 'W', to: 'w_mn' },
      { from: 'w_mn', dir: 'SW', to: 'w_tr' },
      { from: 'w_cn', dir: 'NW', to: 'w_mn' },

      // -------------------------------------------------------- Africa loop
      { from: 'w_ma', dir: 'S', to: 'w_sn' },
      { from: 'w_sn', dir: 'SE', to: 'w_na' },
      { from: 'w_na', dir: 'SE', to: 'w_za' },
      { from: 'w_za', dir: 'E', to: 'w_mg' },
      { from: 'w_mg', dir: 'N', to: 'w_tz' },
      { from: 'w_tz', dir: 'N', to: 'w_ke' },
      { from: 'w_ke', dir: 'N', to: 'w_eg' },
      { from: 'w_eg', dir: 'W', to: 'w_ma' },

      // ------------------------------------------------------ Americas loops
      { from: 'w_ca', dir: 'S', to: 'w_us' },
      { from: 'w_us', dir: 'S', to: 'w_mx' },
      { from: 'w_mx', dir: 'SE', to: 'w_pa' },
      { from: 'w_pa', dir: 'SE', to: 'w_co' },
      { from: 'w_co', dir: 'SE', to: 'w_br' },
      { from: 'w_br', dir: 'S', to: 'w_ar' },
      { from: 'w_ar', dir: 'W', to: 'w_cl' },
      { from: 'w_cl', dir: 'N', to: 'w_pe' },
      { from: 'w_pe', dir: 'N', to: 'w_co' },
      { from: 'w_mx', dir: 'E', to: 'w_cu' },
      { from: 'w_cu', dir: 'NW', to: 'w_us' },

      // -------------------------------------------------------- Oceania loop
      { from: 'w_au', dir: 'E', to: 'w_nz' },
      { from: 'w_nz', dir: 'NE', to: 'w_fj' },
      { from: 'w_fj', dir: 'NE', to: 'w_ws' },
      { from: 'w_ws', dir: 'NW', to: 'w_pg' },
      { from: 'w_pg', dir: 'SW', to: 'w_au' },

      // ------------------------------------------------- the real crossings
      { from: 'w_es', dir: 'S', to: 'w_ma' },        // Gibraltar
      { from: 'w_gr', dir: 'S', to: 'w_eg' },        // the eastern Mediterranean
      { from: 'w_gr', dir: 'E', to: 'w_tr' },        // the Aegean
      { from: 'w_eg', dir: 'E', to: 'w_sa' },        // Suez and the Red Sea
      { from: 'w_za', dir: 'NE', to: 'w_in' },       // the Cape route
      { from: 'w_ru', dir: 'E', to: 'w_us' },        // the Bering Strait
      { from: 'w_id', dir: 'SE', to: 'w_au' },       // the Timor Sea
      { from: 'w_cl', dir: 'W', to: 'w_nz' },        // the South Pacific
      { from: 'w_pe', dir: 'W', to: 'w_fj' },        // the tropical Pacific
      { from: 'w_br', dir: 'E', to: 'w_sn' },        // the narrows of the Atlantic
      { from: 'w_pa', dir: 'N', to: 'w_cu' },        // the Caribbean

      // --- the Atlantic, honestly: one way out on the trades, one way back on
      // the westerlies. You cannot beat back east from Cuba and you cannot sail
      // west out of Britain, which is why the whole triangle existed.
      { from: 'w_pt', dir: 'W', to: 'w_cu', oneWay: true },
      { from: 'w_ca', dir: 'E', to: 'w_uk', oneWay: true },

      // ------------------------------------------------------------- the poles
      { from: 'w_ca', dir: 'NE', to: 'w_gl' },
      // the Denmark Strait: the East Greenland Current runs one way through it,
      // so you ride it to Iceland and you do not ride it back
      { from: 'w_gl', dir: 'E', to: 'w_is', oneWay: true },
      // the Antarctic Circumpolar Current turns one way and does not negotiate
      { from: 'w_ar', dir: 'S', to: 'w_aq', oneWay: true },
      { from: 'w_za', dir: 'S', to: 'w_aq', oneWay: true },
      { from: 'w_aq', dir: 'E', to: 'w_nz', oneWay: true },

      // ------------------------------------------------------------- the hole
      { from: 'w_cu', dir: 'NE', to: 'w_bt' },
      { from: 'w_bt', dir: 'W', to: 'w_us' },
    ],
  },
];

export function mapById(id: string): MapDef {
  const m = MAPS.find((m) => m.id === id);
  if (!m) throw new Error(`Unknown map: ${id}`);
  return m;
}
