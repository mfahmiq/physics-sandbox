// materials.js — what a bridge (or a sandbox prop) can be built from.
// Cost and strength are the whole game: wood is cheap and snaps early, steel
// is dear and holds, cable only ever pulls. The numbers are tuned so the
// first gap is passable in wood, the third gap needs steel or a smart truss.

export const MATERIALS = {
  wood: {
    label: 'Wood',
    costPerPx: 0.55,          // $ per pixel of beam length
    breakStrain: 0.055,       // snaps at ~5.5% stretch
    stiffness: 1.0,
    color: '#b07a3e',
    dark: '#7d5426',
    light: '#d9a05b',
    width: 7,
    desc: 'Cheap, light, snaps under load',
  },
  steel: {
    label: 'Steel',
    costPerPx: 1.9,
    breakStrain: 0.028,
    stiffness: 1.0,
    color: '#5f7d95',
    dark: '#3a5064',
    light: '#9db8cc',
    width: 6,
    desc: 'Strong and stiff, costs a fortune',
  },
  cable: {
    label: 'Cable',
    costPerPx: 0.35,
    breakStrain: 0.10,
    stiffness: 1.0,
    color: '#3c3c46',
    dark: '#232329',
    light: '#6a6a78',
    width: 2.5,
    desc: 'Tension only — great for hanging decks',
  },
};

export const GRID = 20; // build snapping, in pixels

export function snap(v) {
  return Math.round(v / GRID) * GRID;
}

export function beamCost(material, lengthPx) {
  return Math.round(MATERIALS[material].costPerPx * lengthPx);
}
