# BlindFlamingo 🦩

A chill turn-based island crawler for 1–4 players on one screen — couch game, or over a call with someone sharing the window.

Somewhere in the Shattered Isles hides the **Flamingo of Dawn**. Find it, seize it, and carry it home. There is just one problem: **you cannot see the map.** Ever. Every captain opens a whiteboard on their phone (the menu shows a QR to tldraw.com) and draws their own map as they sail — wrong turns, one-way currents, penguin sightings and all.

Once someone grabs the Flamingo, everyone can see them glow. Catch them on their island and duel (rock–paper–scissors) to steal the bird. The journey is shared. The ending is claimed alone.

## Running it

```bash
npm install
npm run dev
```

One person runs the game and shares/points the screen; the game is fully offline and hot-seat — pass the helm between turns. Games auto-save, so you can close the tab and continue later.

## Deploy it on the web

It's a static site (no server, no database), so any static host works. On **Vercel**:

1. Push this folder to GitHub.
2. On vercel.com → **Add New → Project → Import** the repo. Vercel auto-detects Vite (a `vercel.json` is included so build = `npm run build`, output = `dist`). Hit **Deploy**.
3. Every `git push` to `main` redeploys automatically — edit the code, push, and your live game updates.

## Install it as an app

The site is a **PWA**, so it doubles as an installable app on phones and desktops — no app store, no extra cost. Open the deployed URL and:

- **iPhone/iPad (Safari):** Share → *Add to Home Screen*.
- **Android (Chrome):** menu → *Install app* (or the install prompt).
- **Desktop (Chrome/Edge):** the install icon in the address bar.

Once installed it launches full-screen with its own icon and runs completely offline — the whole game, sounds and music are cached on first visit.

## What's inside

- **2 maps** — *The Drift* (small, friendly) and *The Shattered Isles* (29 islands, one-way currents, random spawns — ported from the original C++ version of this game)
- **4 captains** — Kaelen, Lysandra, Dravos and Myrrha (you don't type a name; you *become* one of them), each with a unique ability and their own reason for chasing the bird
- **3 fortune wheels** (good / bad / shadow) with diminishing repeat-probabilities, so fate doesn't stutter
- Harbour shops, war-island duels, whirlpools, a shadow realm, penguin colonies, traps, old letters, a compass feather, and a penguin whistle that summons exactly what it says
- The sky changes color with every island you land on

Full lore, characters, items and rules: **[GUIDE.md](GUIDE.md)** (also in-game under 📖 Almanac).

## History

BlindFlamingo started as my C++ OOP class project at university (SFML version lives in my Polsl-Projects). The idea comes from wanting a game where the *players* do the mapping — inspired by MagicTheNoah's "I Made A Game, But The Players Are Blind" and my own DND one-shot, *Shattered Isles and the Flamingo of Dawn*, where these four characters were born.

This is the rebuilt, actually-playable version: TypeScript + Vite, no framework, all art procedural SVG, all sound effects synthesized WebAudio. No servers, no accounts. The only asset is the music: "Moonlit Lullaby for the Lost" (CC0) from opengameart.org.

## Roadmap / ideas

- custom islands file (the C++ version had one!)
- more maps, more captains, more penguins
- online rooms so remote friends don't need a shared screen
- sharing your hand-drawn map at the end of a game — gallery of everyone's wrong maps
