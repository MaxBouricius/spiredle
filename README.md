# Spiredle

A "-dle" style trainer for Slay the Spire 2 enemy patterns.

- **Predict** (main mode): see an enemy and its current intent, predict its next turns. Random branches show their odds; a pick that was a real option but lost the roll counts as right. Drill one enemy or play random ones.
- **Guess the enemy**: see only the intents and name the enemy, Loldle-style hints per guess.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # pattern, intent and round tests
npm run build        # static site in dist/ (deploy anywhere: GitHub Pages, Netlify, Vercel)
npm run build:single # one self-contained file in dist-single/index.html
```

## How it works

- `src/data/enemies.js`: 88 enemies (normal, elite, boss) across Overgrowth, Underdocks, Hive and Glory, from
  [slaythespire.wiki.gg](https://slaythespire.wiki.gg/) (`Module:Enemies/StS2 data` plus each enemy's Pattern section).
  Each enemy has HP, A8 HP, moves (intent icons, damage, hits, block, strength, A8/A9 values) and a move pattern.
- `src/lib/pattern.js`: turns a pattern (cycle, weighted pick with no-repeat rules, or explicit graph) into a move graph
  and walks it. The same graph is drawn after each round as the "intent graph".
- `src/lib/intents.js`: turns moves into on-screen intents: strength gained from buffs, ritual, vigor, and ascension
  values.
- `src/lib/game.js`: rounds are built only from `(seed, settings)` via `createRound`, so a Daily mode can pass a
  date-based seed (for example `daily-2026-12-05`) and every player gets the same enemy and intents.

## Simplifications

Fights are simulated as if the player never damages the enemy, so HP-triggered phases (Ceremonial Beast's Plow stun,
Terror Eel's Shriek, Queen after the Amalgam dies, Frog Knight's Beetle Charge, Tunneler's emerge) don't show up.
Kin Follower, minions, event-only enemies and the deprecated Doormaker are left out of the pool.

Enemy art is loaded from the wiki at runtime; intent icons are drawn in SVG.
Fan-made; Slay the Spire 2 belongs to Mega Crit.
