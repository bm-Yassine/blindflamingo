import type { MapDef } from '../engine/types';

// Two maps for v1.
//
// "The Drift" is the small learning map — one of everything, gentle loops.
// "The Shattered Isles" is the big one, ported island-by-island from the
// original C++ version of the game (map 2), one-way currents and all.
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
];

export function mapById(id: string): MapDef {
  const m = MAPS.find((m) => m.id === id);
  if (!m) throw new Error(`Unknown map: ${id}`);
  return m;
}
