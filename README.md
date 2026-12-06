# Garden of Europa

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/sukamtiindrawati-dot/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/sukamtiindrawati-dot/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A space exploration game set in the ocean under Europa's ice. You pilot the
submersible **NAIAD** down to hydrothermal vents on the seabed, drill four of
them for samples of alien life, and rise back through the borehole before
your warmth or oxygen runs out.

**The twist:** a vent's warm plume restores your warmth — but slowly cooks
your hull. Warm up, take your sample, and leave. Lingering by the fire is
fatal, and the drifting ice cracks will scrape you on the way.

## How to play

- **Move:** WASD / arrow keys, or click a point and the sub cruises there.
- **Drill:** hold **Space** beside an unsampled vent until the ring fills.
- **Win:** collect 4 life samples, then rise into the borehole ring in the ice.
- **Lose:** warmth, oxygen, or hull reaches zero.
- Every sample is written into the on-screen discovery log.

## Run it

The game is static files under `game/` with no build step and no network
requests. Serve the folder with any static HTTP server and open
`game/index.html`, or open that file directly in a desktop browser.

The entry program `main.ts` (Node 22, standard library only) copies `game/`
and `screenshots/` to the output directory and writes `dossier.json` with
the vendored make.fun library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` + `game/style.css` — page shell
- `game/src/config.js` — world layout and tuning
- `game/src/world.js` — dive state and simulation
- `game/src/input.js` — keyboard and mouse
- `game/src/render.js` — canvas drawing (no images, no web fonts)
- `game/src/main.js` — boot and game loop
- `screenshots/` — real renders of the game in Chromium
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see `LICENSE`.
