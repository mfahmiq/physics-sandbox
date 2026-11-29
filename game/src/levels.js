// levels.js — the three bridge challenges and how a crossing is scored.
// Each level is a chasm of a different width with its own budget, truck
// weight and wind. The deck line is the same height in every level so the
// player learns one horizon and judges spans against it.

export const DECK_Y = 430;   // the road surface on both cliffs
export const WORLD_W = 1280;
export const WORLD_H = 720;
export const KILL_Y = 780;   // below this, a truck is lost to the ravine

export const LEVELS = [
  {
    id: 1,
    name: 'First Span',
    gapStart: 480, gapEnd: 700,   // 220 px chasm
    budget: 1200,
    truckMass: 2.2,
    wind: 0,
    brief: 'Span the gap in wood. Keep $300 in your pocket for a bonus.',
    tip: 'Triangles hold. A flat beam sags and snaps.',
  },
  {
    id: 2,
    name: 'Long Haul',
    gapStart: 430, gapEnd: 790,   // 360 px chasm
    budget: 1500,
    truckMass: 3.0,
    wind: 26,                     // gentle sideways push on loose parts
    brief: 'A heavier truck, a wider gap, and wind. Steel earns its keep.',
    tip: 'Hang the deck from cables above, or truss below it.',
  },
  {
    id: 3,
    name: 'The Gorge',
    gapStart: 380, gapEnd: 860,   // 480 px chasm
    budget: 2200,
    truckMass: 3.8,
    wind: 44,
    brief: 'Half a kilometre of nothing. Only a real truss gets across.',
    tip: 'Anchor high on both cliffs and let the cables carry the deck.',
  },
];

export function groundSegments(level) {
  // Left cliff, right cliff, and the ravine floor far below (out of reach).
  return [
    { x1: -40, y1: DECK_Y, x2: level.gapStart, y2: DECK_Y },
    { x1: level.gapEnd, y1: DECK_Y, x2: WORLD_W + 40, y2: DECK_Y },
  ];
}

export function anchorPoints(level) {
  // Bolt points carved into the cliff faces: two on each side, one high.
  return [
    { x: level.gapStart - 10, y: DECK_Y },
    { x: level.gapStart - 10, y: DECK_Y - 120 },
    { x: level.gapEnd + 10, y: DECK_Y },
    { x: level.gapEnd + 10, y: DECK_Y - 120 },
  ];
}

// Score a finished crossing: what is left of the budget matters most,
// then speed, then how much of the bridge is still standing.
export function scoreCrossing(level, spent, seconds, beamsLeft, beamsTotal) {
  const saved = Math.max(0, level.budget - spent);
  const integrity = beamsTotal > 0 ? beamsLeft / beamsTotal : 1;
  const timeBonus = Math.max(0, 300 - Math.round(seconds * 10));
  const total = saved + timeBonus + Math.round(integrity * 200);
  return { total, saved, timeBonus, integrity: Math.round(integrity * 100) };
}
