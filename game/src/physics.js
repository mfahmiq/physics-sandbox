// physics.js — the verlet point-mass engine everything in Bridgewright stands on.
// Particles carry position, previous position and mass; beams are distance
// constraints between two particles that snap when stretched past their limit.
// Nothing here knows about bridges, trucks or levels: it only moves points,
// holds them apart at their rest length, and keeps them out of the ground.

export const GRAVITY = 1400; // px / s^2, tuned so a 60px beam span sags visibly

export function makeParticle(x, y, mass = 1, fixed = false) {
  return { x, y, px: x, py: y, mass, invMass: fixed ? 0 : 1 / mass, fixed, r: 4 };
}

export function makeBeam(a, b, opts = {}) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const rest = Math.hypot(dx, dy);
  return {
    a, b, rest,
    material: opts.material || 'wood',
    // strain at which the beam snaps: stretch beyond rest * (1 + breakStrain)
    breakStrain: opts.breakStrain ?? 0.06,
    // compression is stiffer than tension for wood; steel is near-rigid both ways
    stiffness: opts.stiffness ?? 1,
    broken: false,
    id: opts.id ?? 0,
  };
}

export class World {
  constructor() {
    this.particles = [];
    this.beams = [];
    // Ground is a list of static segments {x1,y1,x2,y2}; the gap between the
    // cliffs is simply the absence of a segment there.
    this.ground = [];
    this.time = 0;
  }

  addParticle(p) { this.particles.push(p); return p; }
  addBeam(b) { this.beams.push(b); return b; }
  setGround(segments) { this.ground = segments; }

  removeBeam(b) {
    const i = this.beams.indexOf(b);
    if (i >= 0) this.beams.splice(i, 1);
    b.broken = true;
  }

  removeParticle(p) {
    const i = this.particles.indexOf(p);
    if (i >= 0) this.particles.splice(i, 1);
  }

  step(dt) {
    // Three substeps keep long beams from stretching under a heavy truck.
    const sub = 3;
    const h = dt / sub;
    for (let s = 0; s < sub; s++) {
      this.integrate(h);
      // A long span under a heavy truck needs many relaxation passes or
      // the middle sags away from under the wheels; 25 is the sweet spot
      // between a stiff deck and a smooth frame rate.
      for (let it = 0; it < 25; it++) this.satisfyConstraints();
      this.collideGround();
      this.collideParticles();
    }
    this.time += dt;
    return this.breakOverstressed();
  }

  integrate(h) {
    const damp = 0.999;
    for (const p of this.particles) {
      if (p.invMass === 0) continue;
      const vx = (p.x - p.px) * damp;
      const vy = (p.y - p.py) * damp;
      p.px = p.x; p.py = p.y;
      p.x += vx;
      p.y += vy + GRAVITY * h * h;
    }
  }

  satisfyConstraints() {
    for (const b of this.beams) {
      if (b.broken) continue;
      const a = b.a, c = b.b;
      let dx = c.x - a.x;
      let dy = c.y - a.y;
      const d = Math.hypot(dx, dy) || 0.0001;
      const diff = (d - b.rest) / d;
      // Cables only pull: they go slack instead of pushing apart.
      if (b.material === 'cable' && diff < 0) continue;
      const w = a.invMass + c.invMass;
      if (w === 0) continue;
      const k = b.stiffness;
      const offx = dx * diff * k;
      const offy = dy * diff * k;
      a.x += offx * (a.invMass / w);
      a.y += offy * (a.invMass / w);
      c.x -= offx * (c.invMass / w);
      c.y -= offy * (c.invMass / w);
    }
  }

  // Push every particle out of every ground segment, as a circle of radius r.
  collideGround() {
    for (const p of this.particles) {
      if (p.invMass === 0) continue;
      for (const g of this.ground) {
        const cx = closestPointOnSegment(p.x, p.y, g);
        const dx = p.x - cx.x;
        const dy = p.y - cx.y;
        const d2 = dx * dx + dy * dy;
        const r = p.r;
        if (d2 < r * r && d2 > 0.000001) {
          const d = Math.sqrt(d2);
          const push = (r - d) / d;
          p.x += dx * push;
          p.y += dy * push;
          // Kill the into-ground velocity so bodies rest instead of jittering.
          const vx = p.x - p.px;
          const vy = p.y - p.py;
          const nx = dx / d, ny = dy / d;
          const vn = vx * nx + vy * ny;
          if (vn < 0) {
            p.px = p.x - (vx - vn * nx);
            p.py = p.y - (vy - vn * ny);
          }
        } else if (d2 <= 0.000001) {
          p.y = g.y1 - r;
          p.py = p.y;
        }
      }
    }
  }

  // Push overlapping particles apart so crates stack instead of sinking
  // through each other. Only dynamic particles take part; anchors never move.
  collideParticles() {
    const ps = this.particles;
    for (let i = 0; i < ps.length; i++) {
      const a = ps[i];
      if (a.invMass === 0 || a.noCollide) continue;
      for (let j = i + 1; j < ps.length; j++) {
        const b = ps[j];
        if (b.noCollide) continue;
        const rr = a.r + b.r;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        if (d2 >= rr * rr || d2 < 0.000001) continue;
        const d = Math.sqrt(d2);
        const overlap = (rr - d) / d;
        const w = a.invMass + b.invMass;
        if (w === 0) continue;
        const wa = a.invMass / w, wb = b.invMass / w;
        a.x -= dx * overlap * wa;
        a.y -= dy * overlap * wa;
        b.x += dx * overlap * wb;
        b.y += dy * overlap * wb;
        // Friction at the contact: blend the two velocities toward their
        // mean, so a stack of crates stands instead of sliding apart.
        const vax = a.x - a.px, vay = a.y - a.py;
        const vbx = b.x - b.px, vby = b.y - b.py;
        const mvx = (vax * a.invMass + vbx * b.invMass) / w;
        const mvy = (vay * a.invMass + vby * b.invMass) / w;
        const f = 0.35;
        a.px = a.x - (vax + (mvx - vax) * f);
        a.py = a.y - (vay + (mvy - vay) * f);
        b.px = b.x - (vbx + (mvx - vbx) * f);
        b.py = b.y - (vby + (mvy - vby) * f);
      }
    }
  }

  // A circle (wheel, ball, crate corner) against every beam segment, so the
  // truck can roll on the bridge deck and crates can rest on planks.
  collideCircle(cx, cy, r, restitution = 0.2) {
    let hit = null;
    for (const b of this.beams) {
      if (b.broken) continue;
      if (b.material === 'cable') continue; // thin cables never block a wheel
      const a = b.a, c = b.b;
      const px = closestPointOnSegment(cx, cy, { x1: a.x, y1: a.y, x2: c.x, y2: c.y });
      const dx = cx - px.x, dy = cy - px.y;
      const d2 = dx * dx + dy * dy;
      const rr = r + 3; // beam half-thickness
      // A wheel resting exactly on a beam still counts as touching it.
      if (d2 < (rr + 1) * (rr + 1) && d2 > 0.000001) {
        const d = Math.sqrt(d2);
        hit = { nx: dx / d, ny: dy / d, depth: Math.max(0, rr - d), beam: b };
      }
    }
    return hit;
  }

  breakOverstressed() {
    const snapped = [];
    for (const b of [...this.beams]) {
      if (b.broken) continue;
      const dx = b.b.x - b.a.x;
      const dy = b.b.y - b.a.y;
      const d = Math.hypot(dx, dy);
      const strain = Math.abs(d - b.rest) / b.rest;
      if (strain > b.breakStrain) {
        this.removeBeam(b);
        snapped.push(b);
      }
    }
    return snapped;
  }
}

export function closestPointOnSegment(px, py, seg) {
  const dx = seg.x2 - seg.x1;
  const dy = seg.y2 - seg.y1;
  const len2 = dx * dx + dy * dy || 0.0001;
  let t = ((px - seg.x1) * dx + (py - seg.y1) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  return { x: seg.x1 + dx * t, y: seg.y1 + dy * t };
}

// Signed distance from a point to the ground; negative means below the surface.
// Used by the truck to know when a wheel is touching and can drive.
export function groundHeightAt(world, x) {
  for (const g of world.ground) {
    const minx = Math.min(g.x1, g.x2);
    const maxx = Math.max(g.x1, g.x2);
    if (x >= minx && x <= maxx) {
      const t = (x - g.x1) / (g.x2 - g.x1 || 1);
      return g.y1 + (g.y2 - g.y1) * t;
    }
  }
  return Infinity;
}
