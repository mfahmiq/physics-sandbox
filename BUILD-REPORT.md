# BUILD REPORT — Bridgewright (best-physics-sandbox-game-20261129-0300)

Entry: **Bridgewright** — build beam bridges (wood / steel / cable) across a
ravine and drive a flatbed truck across; plus a free sandbox yard (crates,
balls, planks, wheels, TNT, topple tower). 3 challenge levels, budget +
integrity + time scoring, procedural WebAudio SFX, no assets, no network.
Work dir: `~/workspace/makefun/physics-sandbox/` — build finished 29 Nov
2026 ~11:45 WIB, inside the blind-round window (cutoff 16:00 WIB).

## 1. Candidates (15) and pairwise tournament

Judge criteria in weight order: (1) complete sandbox in screenshots
(parts in motion, structure/vehicle mid-collapse or mid-flight, toolbar,
visible result of construction); (2) fun/depth (predictable parts, goals
beyond free play, breakable + improvable builds); (3) feel/polish
(weight, precise placement, fair when chaotic); (4) look/originality
(textured materials, force effects, built not dumped, fully original);
(5) structure (source split into single-job files, named for what they do).

Candidates: 1 Bridgewright (beam bridges + truck test) · 2 Catapult Siege ·
3 Tower Toppler · 4 Rocket Rig · 5 Marble Run · 6 Demolition Yard ·
7 Domino Lab · 8 Sandbox Town · 9 Ridge Runner (build a car, drive terrain) ·
10 Dam Builder · 11 Crane Master · 12 Swing Works · 13 Cannon Alley ·
14 Blob Bounce · 15 Gearworks.

Bracket (first differing criterion decides):
- R1: 1>2 (C1: structure + vehicle in one scene) · 4>3 (C2: flight goals) ·
  6>5 (C1: collapse drama) · 8>7 (C2: test/improve loop) · 9>10 (C2: build+drive) ·
  11>12 (C2: stacking goals) · 13>14 (C1: force effects) · 15 bye.
- R2: 1>4 (C1: collapse reads better in a still than a rocket in empty sky) ·
  6>8 (C2: clearer goals) · 9>11 (C2: build+drive) · 13>15 (C1).
- R3: 1>6 (C1: structure AND vehicle; C2: deeper build→test→improve loop) ·
  9>13 (C2).
- Final: **1>9** (C1: bridge shows a built structure mid-collapse PLUS a
  vehicle; C2: engineering depth — materials, joints, budget, load).

**Champion: 1 — Bridgewright.** The sandbox mode (crates/TNT/tower) was
folded in as the second mode so the entry also shows free-play collapse.

## 2. File list + sha256

```
LICENSE                          0b72f4b6c4fd65260d1fad7c68a280a41dcf8e37498b29d020367669d82ce4c3
game/index.html                  942630cc58e846252dba88106f4a2b164312b9e14a1741c86c8f7fe4846a982d
game/src/audio.js                74cbe609710f4be6c408ac4f7be5a475b41cec739d93cdedeb0c810eea1fb52d
game/src/bridge.js               8fdc07410e7b2c500fe54fdfecfdc6e635878511d109388f17f7dba65a2761be
game/src/effects.js              71207c3232691a13b558b4f27e30bd0b4d1ec45ae6021f86854ae570f0fa9c8d
game/src/input.js                07df2970447bb29c322dc6ed3667f2566ea554974eb7f9dcdf127d431211dab1
game/src/levels.js               39ebae7e554a1e1c58ae42274e419608866eda908e3be2124da0f59312f25ef3
game/src/main.js                 9cefc77ea662fdf49ce561ac4fa3ca9b12b5d91033fb4c9940192faa2821caff
game/src/materials.js            e3f39d379094d38b77ee53989449031f68cc46c84f208e76ec92a7765b94f1a8
game/src/physics.js              a35122e030fc61c914b79ca0cda5db37a76661b871d52d4d345323a6db3e5630
game/src/render.js               f4430f919d475ce980d237acad42e948794c90e5571ef860fab07f2e19ff2b8c
game/src/sandbox.js              ec05b7a3d5d815294e399876a4d78ed16e08bd562b9bd3600a2fc9e97c8792a6
game/src/shots.js                be3c59a56172e769e6ef30e9a851827064dfbd7a0d35faeeb3e3d87450c9bd
game/src/truck.js                8ab172cd4e9b6f597bdf0c0872ce9ff99b2c50b6f0822bd142679cb313c48e5b
game/src/ui.js                   bd4f99eec5eb31c0f3ebc5c7393a65fe1806c2c60fa85dcac10224cf3da58df8
main.ts                          1298d1d127176375f8a2a6c500e8687e8817fcf3bab085910513e67169bd47f7
screenshots/1-cover.jpg         f9f71e693775326728850266708fe9d05a01e291c17f5970d62f3d4788334e59
screenshots/2-tower.jpg         a05954f79932208999037d3c47c201a31e205a0e3bc6996c2ce6c430e3e6d3be
screenshots/3-flight.jpg        df6dff783bb843be911f3c8349e18ca67e170addc03823a9a84cb2b581b00eaa
screenshots/4-win.jpg           b5b8e2a681b11ef8c55c7619d6329f2d8dcef933ba6c5816f5d3cc4b598ef8c6
shots.json                       45da1e5167f4df9d5ba201baa88177798cf285d312c366bd0c21d41365745259
vendor/makefun-game.ts           dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129
```

`vendor/makefun-game.ts` is the kit's copy, byte-identical to the starter's
(same sha256). No other vendored library: the physics is hand-written
(verlet point-mass + distance constraints, own code).

## 3. How it was verified (real browser, Playwright + Chromium)

- Served `game/` on localhost:8123, loaded in headless Chromium at
  1280×800, zero console errors and zero page errors on every scene and on
  plain load. Request log during screenshot runs: **no external requests**
  (all resources local); `grep` confirms no `http(s)://`, no `fetch(`,
  no XHR/WebSocket/dynamic import anywhere in `game/`.
- Interactive play test (mouse + keyboard via Playwright): drag from a
  brass anchor laid a wood beam ($44), second drag laid a diagonal ($93
  total); Sandbox tab + click spawned a crate (16 props); Space drove the
  truck — it ramp-jumped the 2-beam test structure and crossed (x=983).
- Scripted scenes (`?shot=`): cover = wood truss L2, entry span snapped
  behind the truck, crossed, score 637, banner "95% bridge standing";
  tower = 14 props tumbling 0.6 s after the TNT blast; flight = truck on a
  sagging weak deck, crossed, score 1256; win = wood truss L1 within
  budget, crossed, score 734. All four screenshots were eyeballed as real
  renders (no compositing).
- Physics bugs found and fixed in-session: (a) `GRID` not imported in
  bridge.js; (b) anchor ties vanishing because anchor points sit 10 px off
  the build grid — buildBeam now snaps a drag end to a nearby node exactly;
  (c) whole bridge falling on L1/L3 — same cause; (d) truck launched off
  deck joints — joint particles marked `noCollide`; (e) deck sagging away
  under the truck on the 360 px span — constraint iterations 10 → 25;
  (f) truck crossing while falling through the air — crossing now requires
  the truck to be grounded on the far side; (g) tower props flying out of
  the world after the blast — blast power 3400 → 320, sweep bounds widened;
  (h) canvas sized from its own attributes (intrinsic-ratio feedback
  shrank it to 640 px) — now sized explicitly from the window.
- `main.ts` run twice locally (`MAKEFUN_OUTPUT_DIR=out` / `out2`):
  both exited 0, outputs byte-identical (`diff -r` clean), dossier.json
  496,582 bytes (< 1.5 MiB cap), text 71,439 bytes (< 163,840 cap, all 14
  source files fit whole), `Source files: 14 (70574 bytes)`, 4 images,
  cover 0. `out/` and `out2/` were removed afterwards so the repo stays
  clean for bundling.

## 4. Screenshots (all 1280×800 JPEG, ≤256 KiB)

| file | size | shows |
|---|---|---|
| 1-cover.jpg (cover) | 86,843 B | Wood truss L2, entry span collapsed/sagging with dust, truck on far cliff, "CROSSING COMPLETE! +637 • $160 unspent • 95% bridge standing", budget $1340/$1500 green, build toolbar along the bottom |
| 2-tower.jpg | 68,000 B | Sandbox tower mid-collapse after TNT: crates + ball tumbling, blast debris |
| 3-flight.jpg | 78,881 B | Truck mid-crossing on a sagging cheap wood deck over the ravine, win banner |
| 4-win.jpg | 82,991 B | L1 wood truss within budget ($956/$1200), truck parked on far cliff, "Score +734 • $244 unspent • 100% bridge standing" |

`shots.json` at the repo root documents each shot's query + wait.

## 5. main.ts behaviour and deviations from the starter

- Written FRESH in this session, in two separate messages (part 1: imports,
  paths, copy, dossier build; part 2, appended by edit: my own
  `reportRefusals` walk). Nothing was copied from the starter's main.ts:
  the refusal reporter is my own compact walk (counts entries/bytes, flags
  long paths / non-files / missing index.html, checks screenshot count,
  size and names) instead of the starter's long shared block; comments and
  structure are my own. The required behaviour is identical: copy `game/`
  + `screenshots/` to `MAKEFUN_OUTPUT_DIR` (default `/output`), write
  `dossier.json` via `buildDossier` with the same caps (text 163840,
  4 screenshots × 262144 B, game 993 files / 50331648 B / 1000-byte paths),
  exit 1 with the full refusal list on `DossierError`, rethrow anything else.
- Deviations: no `serve.ts` (not required by the gate; the game is served
  with any static server); no `GAME_PATH_MAX_BYTES` / `INDEX_HTML_MAX_BYTES`
  imports (the values are inlined in the reporter); caps object identical.
- `LICENSE` is MIT (own text, LocaGo Creative 2026). `shots.json`
  documents the four screenshot scenes (not part of the gate).

## 6. What the parent still has to do (NOT done by this builder)

- Create the GitHub repo (after the competition opened 2026-11-29T03:00Z),
  push this directory, add `.makefun/owner.json` if needed, bundle the
  transcripts (this session + parent session), run `makefun check`, and
  submit before the 16:00 WIB blind-round cutoff (deadline
  2026-11-30T03:00Z). Do NOT submit a stale copy: the work dir is final
  as listed above.
- Note for the bundle: this builder session began after the opening, and
  main.ts was written fresh here in 2+ messages; the game source was all
  written in this session (no starter code copied — the starter was only
  read for the layout and the vendor file hash).
