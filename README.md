# BlindFlamingo 🦩

A chill turn-based island crawler for 1–4 players on one screen — couch game, or over a call with someone sharing the window.

Somewhere in the Shattered Isles stands the **Flamingo of Dawn**. Find it, seize it, and carry it home. There is just one problem: **you cannot see the map.** Ever. Every captain opens a whiteboard on their phone (the menu shows a QR to tldraw.com) and draws their own map as they sail — wrong turns, one-way currents, penguin sightings and all.

Once someone grabs the Flamingo, **every other compass in the archipelago burns pink** and points the shortest way to them. Catch them and duel — rock–paper–scissors, a guess at the tide, or a dive for the reef, chosen in secret by both captains. The winner keeps the bird; the loser gets shoved onto a neighbouring island. The journey is shared. The ending is claimed alone.

## Running it

```bash
npm install
npm run dev
```

One person runs the game and shares/points the screen; the game is fully offline and hot-seat — pass the helm between turns. Games auto-save, so you can close the tab and continue later.


## Install it as an app

Open the URL and:
- **iPhone/iPad (Safari):** Share → *Add to Home Screen*.
- **Android (Chrome):** menu → *Install app* (or the install prompt).
- **Desktop (Chrome/Edge):** the install icon in the address bar.

## What's inside

- **2 maps** — *The Drift* (small, friendly) and *The Shattered Isles* (30 islands, one-way currents, dead-end pockets and one-way funnels — ported from the original C++ version of this game)
- **4 captains** — Kaelen, Lysandra, Dravos and Myrrha (you don't type a name; you *become* one of them), each with a unique ability and their own reason for chasing the bird
- **3 fortune wheels** (good / bad / shadow) with diminishing repeat-probabilities, so fate doesn't stutter — and the reward only lands once you've watched the wheel stop and taken it
- **3 duel games** — rock–paper–scissors, closest-guess-the-tide, and a push-your-luck dive — played hot-seat, both captains choosing behind a curtain
- **Meet a rival and choose**: challenge them (loser pays gold, or an item if they're broke — nobody moves) or offer a **pact**, where every item either of you uses works for both, neither can be caught in the other's traps, and gold changes hands freely. Only one of you can carry the bird home, though
- **A tight gold economy**: harbours stock three shelves (everyday crates, one expensive thing behind the counter, and a curio stall of hats), and almost nothing is an impulse buy
- Potions, a spyglass, a compass feather, bear traps, decoy flamingos, a barnacle shield, and **companions** — a penguin that fishes for you, a parrot that names your neighbours, a crab that halves your losses, a cat that eats traps
- Whirlpools, penguin colonies and old letters — and a **shadow realm you cannot sail out of**, escapable only by riding a current backwards, buying passage from the shadow fishermen, or spinning until the dark lets go
- **The bird is visible where it stands** — land on its island and you see it in the shallows; click it to take it. Quiet islands whisper hints toward it, and a Dawn Compass lights your compass for a turn
- **Companions are found, not bought** — one island on every map hides an animal in its artwork; spot it, click it, keep it
- **Two ways to end a voyage**, chosen at setup: carry the bird home, or win the moment you touch it
- **An ending that remembers the voyage** — titles handed out for duels, islands walked, pacts kept and traps sprung, including one signature title per captain that only they can earn; and the hat you were wearing when you got home changes the final scene
- Every island is drawn from its own seed, so no two villages, wastes or quiet isles look alike; sailing between them is an animated crossing, and the sky changes color with every landfall

Full lore, characters, items and rules: **[GUIDE.md](GUIDE.md)** (also in-game under 📖 Almanac).

## History

BlindFlamingo started as my C++ OOP class project at university (SFML version lives in my Polsl-Projects). The idea comes from wanting a game where the *players* do the mapping — inspired by MagicTheNoah's "I Made A Game, But The Players Are Blind" and my own DND one-shot, *Shattered Isles and the Flamingo of Dawn*, where these four characters were born.

This is the rebuilt, actually-playable version: TypeScript + Vite, no framework, every sound synthesized in WebAudio. No servers, no accounts. The whole installable app is under 250 KB.

**Art:** the islands, the captains, the flamingo and the companions are hand-written SVG, generated from each island's own seed. Item and interface glyphs come from Kenney's [Board Game Icons](https://kenney.nl/assets/board-game-icons) (CC0), inlined and recoloured to fit the palette. **Sound:** there is no audio file at all. The soundtrack is a synthesized shoreline — layered wave washes, wind, the occasional gull and a sparse pentatonic marimba that wanders in and out — generated live in the browser, so it never loops and costs nothing to download.

## Roadmap / ideas
- custom islands file (the C++ version had one!)
- more maps, more captains, more penguins
- online rooms so remote friends don't need a shared screen
- sharing your hand-drawn map at the end of a game — gallery of everyone's wrong maps
