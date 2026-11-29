// shots.js — scripted scenes for the entry's screenshots, driven by the
// ?shot= query (cover, tower, flight, win). Each scene sets the game up
// exactly as a player would — a real bridge built beam by beam, a real
// truck driving — then lets the physics run and fires one dramatic moment
// (a snap, a blast, a crossing) before the screenshot is taken. Nothing
// here fakes a render: the screenshots are the game running.

import { DECK_Y } from './levels.js';
import { snap } from './materials.js';

// Build a proper truss across the level's gap, beam by beam, the way a
// player would: a deck to drive on, and the truss hung BELOW it, so the
// roadway stays clear and the truck can actually cross.
export function buildTruss(bridge, level, material = 'wood') {
  // Deck nodes sit on the 20px grid, so every beam starts and ends on a
  // real node and the ties into the cliff anchors are real beams, not
  // zero-length accidents (an anchor 10px off the grid used to swallow them).
  const step = 40;
  const xs = [];
  for (let x = snap(level.gapStart); x <= snap(level.gapEnd); x += step) xs.push(x);
  if (xs[xs.length - 1] !== snap(level.gapEnd)) xs.push(snap(level.gapEnd));
  const deckY = DECK_Y;
  const botY = DECK_Y + 80; // bottom chord, under the road
  const budget = 1e9; // shots ignore the wallet; the game itself enforces it
  const lay = (x1, y1, x2, y2, mat = material) => bridge.buildBeam(x1, y1, x2, y2, mat, budget);
  // Deck + bottom chord.
  for (let i = 0; i < xs.length - 1; i++) {
    lay(xs[i], deckY, xs[i + 1], deckY);
    lay(xs[i], botY, xs[i + 1], botY);
  }
  // Verticals and diagonals between them, all below the road.
  for (let i = 0; i < xs.length; i++) {
    lay(xs[i], deckY, xs[i], botY);
    if (i < xs.length - 1) lay(xs[i], deckY, xs[i + 1], botY);
  }
  // Tie the deck ends into the cliff anchors, and hang the ends from the
  // high anchors with cables.
  lay(level.gapStart - 10, deckY, xs[0], deckY);
  lay(level.gapEnd + 10, deckY, xs[xs.length - 1], deckY);
  lay(level.gapStart - 10, deckY - 120, xs[0], deckY, 'cable');
  lay(level.gapEnd + 10, deckY - 120, xs[xs.length - 1], deckY, 'cable');
  return bridge.beams.length;
}

// A cheap flat deck that cannot hold the truck: it snaps mid-crossing.
export function buildWeakDeck(bridge, level) {
  const budget = 1e9;
  const x0 = snap(level.gapStart), x1 = snap(level.gapEnd);
  for (let x = x0; x < x1; x += 40) {
    bridge.buildBeam(x, DECK_Y, x + 40, DECK_Y, 'wood', budget);
  }
  bridge.buildBeam(level.gapStart - 10, DECK_Y, x0, DECK_Y, 'wood', budget);
  bridge.buildBeam(x1, DECK_Y, level.gapEnd + 10, DECK_Y, 'wood', budget);
  return bridge.beams.length;
}

const SCENES = {
  // Cover: a wood truss sagging under the truck mid-span, dust in the air,
  // toolbar along the bottom. The snap fires just before the shot.
  cover: {
    mode: 'bridge', level: 2, waitMs: 2000,
    setup(g) {
      g.setLevel(2);
      buildTruss(g.bridge, g.level, 'wood');
      g.beamsBuilt = g.bridge.beams.length;
      g.startDrive();
      // The entry span gives way behind the truck, before it finishes
      // crossing: the deck sags and sheds dust while the truck is still
      // mid-span on solid road, so the win banner counts the damage.
      g.plan = { at: 0.9, run: () => g.snapBeamsNear(g.level.gapStart + 70, DECK_Y, 2) };
    },
  },
  // A sandbox tower mid-collapse, a second after the TNT goes off.
  tower: {
    mode: 'sandbox', level: 1, waitMs: 1600,
    setup(g) {
      g.setMode('sandbox');
      g.sandbox.buildTower(640, DECK_Y);
      g.plan = { at: 1.0, run: () => g.detonateAt(640 - 46 - 70, DECK_Y - 20) };
    },
  },
  // The truck in the air over the ravine, the weak deck snapping behind it.
  flight: {
    mode: 'bridge', level: 1, waitMs: 2000,
    setup(g) {
      g.setLevel(1);
      buildWeakDeck(g.bridge, g.level);
      g.beamsBuilt = g.bridge.beams.length;
      g.startDrive();
    },
  },
  // A crossing completed: truck safe on the far cliff, banner and score up.
  win: {
    mode: 'bridge', level: 1, waitMs: 5200,
    setup(g) {
      g.setLevel(1);
      buildTruss(g.bridge, g.level, 'wood');
      g.beamsBuilt = g.bridge.beams.length;
      g.startDrive();
    },
  },
};

export function shotScene(name) {
  return SCENES[name] || null;
}
