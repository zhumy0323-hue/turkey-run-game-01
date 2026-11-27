# Gobble & Go — The Great Turkey Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/zhumy0323-hue/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/zhumy0323-hue/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

## What it is

Thanksgiving is tomorrow and the farmer has the oven on. **Gobble & Go** is a complete,
original side-scrolling turkey escape game that runs offline in a desktop browser from its
own static files — no build step, no network requests, no libraries.

You are the turkey. Run **1200 metres** from the farmyard, through the barnyard, and into
the kitchen itself — past the oven — to escape becoming Thanksgiving dinner. The farmer
chases you the whole way: every stumble lets him close in, and if he gets his hands on
you, it's dinner time.

- **Title screen** with the story, the controls, and your best escape distance.
- **A run in play** with a HUD of score, distance (metres run of 1200), lives (3 hearts),
  the current stage, and a live "FARMER" proximity bar that fills as he closes in.
- **End screens for both fates**: "CAUGHT FOR DINNER" when the farmer grabs you, and
  "ESCAPED!" when you make all 1200 metres — both with your score, distance, and best,
  and a restart.
- **Jump, slide, and pace**: Space / ↑ / W or click to jump the hay bales, fences,
  rolling pumpkins and the glowing oven; ↓ / S to slide under the hanging carving-knife
  racks; ← / → to ease off or hurry. Corn is +10, golden feathers +50, clean dodges +2.
- **Three stages that get harder**: the farmyard, the barnyard, then the kitchen, where
  ovens appear and the palette turns to firelight. The run speeds up as you go.
- **A farmer with a personality**: he pumps his arms, shouts "HEY! COME BACK HERE!",
  and reaches for you when he gets close. Stumble and the screen flashes "SPOTTED!".
- **Synthesised sound** (Web Audio, no files): gobbles, jump whooshes, corn dings, a
  thud for every stumble, a fanfare for escaping, a sad slide for being caught.
- **Deterministic screenshots**: `?shot=start|play|kitchen|end&seed=N` stages real
  gameplay frames with a seeded autopilot, so the same seed always gives the same frame.

## Why it's good

Most turkey games are a single screen of dodging falling things. This one is an *escape*:
a destination (1200 m), a pursuer you can see gaining on you, and three places to run
through, each with its own hazards and look. The farmer meter turns every stumble into a
visible threat instead of a quiet lost life, and the pace keys give the player a real
choice — hurry and risk the next fence, or ease off and let him catch up. The screenshots
show all of it: the title, a farmyard run, the kitchen at full heat, and the caught
screen. And because the whole course is seeded, every run is fair: the same seed builds
the same farm, so a loss is always your timing, never the dice.

## How to run it

```sh
node serve.ts        # serves game/ on http://localhost:8080
```

Open http://localhost:8080 in desktop Chrome. No build, no install, no network.

Controls: **Space / ↑ / W / click** jump · **↓ / S** slide · **← / →** pace · **P** pause.

## How to hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts`
library, exactly as the kit's starter does. Screenshots live in `screenshots/`, taken
from the game's own code in a browser via `?shot=` scenes.

## Files

- `game/index.html` — the page; `game/src/main.js` boots the loop and screens.
- `game/src/world.js` — the rules: the run, the farmer chase, obstacles, stages, escape.
- `game/src/render.js` — all drawing: parallax farm, turkey, farmer, oven, HUD, panels.
- `game/src/config.js` — every tuning number, stage and colour in one place.
- `game/src/input.js` — keyboard and mouse; `game/src/audio.js` — synthesised sound.
- `game/src/random.js` — seeded RNG; `game/src/shots.js` — the staged screenshot scenes.
- `main.ts` — the entry program; `vendor/makefun-game.ts` — the kit's library, unchanged.
- `serve.ts` — a tiny static server for local play-testing.

## License

MIT — see [LICENSE](LICENSE).
