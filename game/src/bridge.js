// bridge.js — the player's construction: nodes pinned to the cliffs and
// beams between them. A node is a shared particle so beams that meet at a
// joint actually hold each other; anchor nodes are fixed to the rock and
// never move. Deleting a beam frees its orphan nodes.

import { makeParticle, makeBeam } from './physics.js';
import { MATERIALS, GRID, snap, beamCost } from './materials.js';

export class Bridge {
  constructor(world) {
    this.world = world;
    this.nodes = []; // {p: particle, anchor: bool, beams: Set}
    this.beams = [];
    this.nextBeamId = 1;
  }

  clear() {
    for (const b of [...this.beams]) this.world.removeBeam(b);
    for (const n of this.nodes) this.world.removeParticle(n.p);
    this.nodes = [];
    this.beams = [];
  }

  nodeAt(x, y, tol = 12) {
    let best = null, bestD = tol;
    for (const n of this.nodes) {
      const d = Math.hypot(n.p.x - x, n.p.y - y);
      if (d < bestD) { best = n; bestD = d; }
    }
    return best;
  }

  addNode(x, y, anchor = false) {
    const p = makeParticle(x, y, 1, anchor);
    // A joint is a point, not a ball: wheels roll over the deck beams, not
    // over the joints, so joints take no part in particle collisions (their
    // r=4 bumps used to launch the truck off the deck at every joint).
    p.noCollide = true;
    this.world.addParticle(p);
    const node = { p, anchor, beams: new Set() };
    this.nodes.push(node);
    return node;
  }

  findOrAddNode(x, y, anchor = false) {
    return this.nodeAt(x, y) || this.addNode(x, y, anchor);
  }

  // A drag from (x1,y1) to (x2,y2) lays one beam. An end that lands near an
  // existing node — a brass anchor bolt, say — snaps to that node exactly
  // instead of to the grid, so a bridge always ties into its anchors; a
  // free end snaps to the grid. Returns the beam, or null when the drag is
  // too short or already exists, or {error} when it is over budget.
  buildBeam(x1, y1, x2, y2, material, budgetLeft) {
    const n1 = this.nodeAt(x1, y1, 14) || this.addNode(snap(x1), snap(y1));
    const n2 = this.nodeAt(x2, y2, 14) || this.addNode(snap(x2), snap(y2));
    if (n1 === n2) return null;
    const len = Math.hypot(n2.p.x - n1.p.x, n2.p.y - n1.p.y);
    if (len < 10) return null;
    const cost = beamCost(material, len);
    if (cost > budgetLeft) return { error: 'over-budget', cost };
    for (const b of this.beams) {
      if ((b.a === n1.p && b.b === n2.p) || (b.a === n2.p && b.b === n1.p)) {
        return { error: 'duplicate' };
      }
    }
    const mat = MATERIALS[material];
    const beam = makeBeam(n1.p, n2.p, {
      material,
      breakStrain: mat.breakStrain,
      stiffness: mat.stiffness,
      id: this.nextBeamId++,
    });
    this.world.addBeam(beam);
    this.beams.push(beam);
    n1.beams.add(beam);
    n2.beams.add(beam);
    return { beam, cost };
  }

  eraseAt(x, y, tol = 14) {
    // Nearest beam to the point, within tolerance of its segment.
    let best = null, bestD = tol;
    for (const b of this.beams) {
      const d = distToSegment(x, y, b.a.x, b.a.y, b.b.x, b.b.y);
      if (d < bestD) { best = b; bestD = d; }
    }
    if (!best) return false;
    this.removeBeam(best);
    return true;
  }

  removeBeam(beam) {
    this.world.removeBeam(beam);
    const i = this.beams.indexOf(beam);
    if (i >= 0) this.beams.splice(i, 1);
    for (const n of this.nodes) n.beams.delete(beam);
    this.pruneOrphans();
  }

  pruneOrphans() {
    for (const n of [...this.nodes]) {
      if (!n.anchor && n.beams.size === 0) {
        this.world.removeParticle(n.p);
        this.nodes.splice(this.nodes.indexOf(n), 1);
      }
    }
  }

  totalCost() {
    let sum = 0;
    for (const b of this.beams) {
      sum += beamCost(b.material, b.rest);
    }
    return sum;
  }

  // Anchor points the level carves into the cliff faces; the player can only
  // start a bridge from these or from nodes already placed.
  placeAnchors(points) {
    for (const pt of points) this.addNode(pt.x, pt.y, true);
  }
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 0.0001;
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = x1 + dx * t, cy = y1 + dy * t;
  return Math.hypot(px - cx, py - cy);
}
