# Bridgewright

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/mfahmiq/physics-sandbox/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/mfahmiq/physics-sandbox/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Entry for the make.fun bounty **"Best Physics Sandbox Game"**
(`best-physics-sandbox-game-20261129-0300`, $100). Bridgewright is a
2D physics sandbox: build beam bridges out of wood, steel and cable
across a ravine, then drive a flatbed truck across them — and, when the
bridge inevitably snaps, knock over a tower of crates with TNT in the
free sandbox yard. Everything runs in the browser from static files;
no network, no assets, no build step.

## The game

Two modes, one physics world:

1. **Bridge mode — 3 challenge levels.** Each level is a chasm of a
   different width with its own budget, truck weight and wind:
   - **Level 1, First Span** — 220 px gap, $1200 budget, light truck,
     no wind. Span it in wood.
   - **Level 2, Long Haul** — 360 px gap, $1500 budget, heavier truck,
     gentle wind. Steel earns its keep.
   - **Level 3, The Gorge** — 480 px gap, $2200 budget, heavy truck,
     strong wind. Only a real truss gets across.
2. **Sandbox mode — a free-build yard.** Spawn crates, balls, planks,
   wheels and TNT, stack them, and knock them over. A ready-made
   tower (12 crates + plank + ball, TNT crate at its foot) is the
   opening scene.

Drag from a brass anchor bolt on a cliff face (or from an existing
joint) to lay a beam; beams snap to a 20 px grid. Beams cost money
per pixel of length, and a crossing is scored on unspent budget, time
and how much of the bridge is still standing. Overstressed beams snap
— wood is cheap and snaps early, steel is dear and holds, cable only
ever pulls, so it is for hanging decks, not holding them up.

## How it works

Hand-written verlet physics, plain JavaScript, no libraries:

- **Physics** (`game/src/physics.js`) — verlet point-mass particles
  with distance constraints, solved with 25 constraint iterations per
  step so a loaded deck sags instead of stretching apart. Beams break
  when stretched past their material's break strain; cable constraints
  go slack instead of pushing.
- **Materials** (`game/src/materials.js`) — wood ($0.55/px, snaps at
  ~5.5% stretch), steel ($1.90/px, snaps at ~2.8%), cable ($0.35/px,
  snaps at ~10%, tension only).
- **Truck** (`game/src/truck.js`) — a flatbed built from verlet
  particles and beams, with wheels that grip the deck. A crossing only
  counts when the truck is grounded on the far cliff.
- **Levels** (`game/src/levels.js`) — gap widths, budgets, truck mass
  and wind per level; scoring is unspent budget + time bonus +
  integrity bonus.
- **Sandbox** (`game/src/sandbox.js`) — crates (square frames with
  both diagonals), balls, wheels, planks and TNT. A blast shoves every
  particle away from the detonation point and snaps breakable beams
  caught inside the radius.
- **Rendering** (`game/src/render.js`) — canvas 2D with textured
  materials, stress colouring on loaded beams, dust and debris
  effects; **audio** (`game/src/audio.js`) is procedural WebAudio SFX
  (creaks, snaps, thuds, blasts) — no audio files.

## How to run

Serve `game/` with any static server and open it in desktop Chrome:

```sh
cd game
python3 -m http.server 8123
# open http://localhost:8123/ in Chrome
```

No build step, no dependencies, no network requests — every resource
is local.

## Controls

- **Mouse drag** — lay a beam from an anchor bolt or a joint (bridge
  mode); click to drop a prop, or click a TNT crate to detonate it
  (sandbox mode). Right-click erases.
- **1 / 2 / 3** — pick wood / steel / cable. **E** — eraser.
- **Space** — drive the truck. **A / D** or **arrow keys** — reverse /
  drive. **R** — reset the test.

## Screenshots

| file | shows |
| --- | --- |
| `screenshots/1-cover.jpg` | Wood truss on Level 2, truck on the far cliff, "CROSSING COMPLETE! +637 • $160 unspent • 95% bridge standing" |
| `screenshots/2-tower.jpg` | Sandbox tower mid-collapse after a TNT blast: crates and ball tumbling |
| `screenshots/3-flight.jpg` | Truck mid-crossing on a sagging cheap wood deck over the ravine |
| `screenshots/4-win.jpg` | Level 1 wood truss within budget, truck parked on the far cliff, "Score +734 • $244 unspent • 100% bridge standing" |

## Files

- `game/` — the game: `index.html` plus `src/` (14 plain-JS modules,
  no libraries, no build step).
- `main.ts` — the make.fun entry program (copies `game/` +
  `screenshots/` and writes `dossier.json`).
- `screenshots/` — the four entry screenshots (1280×800 JPEG).
- `shots.json` — documents each screenshot's scene.
- `BUILD-REPORT.md` — how the entry was built and verified (real
  browser play test, zero console errors, zero external requests).
- `README.md` — this file.
- `LICENSE` — MIT.

## Links

- Bounty: https://make.fun/bounty/best-physics-sandbox-game-20261129-0300
- make.fun: https://make.fun
