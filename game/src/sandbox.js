// sandbox.js — the free-build yard: crates, balls, planks, wheels and TNT
// the player can spawn, stack and knock over, plus a ready-made tower to
// topple. Every prop is real verlet bodies, so a stack wobbles, a plank
// seesaws, and a TNT blast throws the whole pile apart.

import { makeParticle, makeBeam } from './physics.js';

export const PROP_DEFS = {
  crate: { label: 'Crate', size: 46, color: '#a4713a' },
  ball: { label: 'Ball', size: 22, color: '#c94f3d' },
  plank: { label: 'Plank', size: 90, color: '#b07a3e' },
  wheel: { label: 'Wheel', size: 26, color: '#3c3c46' },
  tnt: { label: 'TNT', size: 40, color: '#b02020' },
};

export class Sandbox {
  constructor(world) {
    this.world = world;
    this.props = []; // {type, particles, beams, x, y, r, angle, spin}
  }

  clear() {
    for (const prop of [...this.props]) this.removeProp(prop);
  }

  spawn(type, x, y) {
    const def = PROP_DEFS[type];
    const w = this.world;
    if (type === 'ball' || type === 'wheel') {
      const p = makeParticle(x, y, type === 'wheel' ? 2 : 1.4);
      p.r = def.size / 2;
      w.addParticle(p);
      const prop = { type, particles: [p], beams: [], r: def.size / 2, angle: 0, spin: 0 };
      this.props.push(prop);
      return prop;
    }
    if (type === 'plank') {
      const half = def.size / 2;
      const a = makeParticle(x - half, y, 1.6);
      const b = makeParticle(x + half, y, 1.6);
      a.r = 5; b.r = 5;
      w.addParticle(a); w.addParticle(b);
      const beam = makeBeam(a, b, { material: 'steel', breakStrain: 1e9, stiffness: 1 });
      w.addBeam(beam);
      const prop = { type, particles: [a, b], beams: [beam], r: half, angle: 0, spin: 0 };
      this.props.push(prop);
      return prop;
    }
    // crate / tnt: a square with both diagonals, so it holds its shape.
    const h = def.size / 2;
    const pts = [
      makeParticle(x - h, y - h, 1.5), makeParticle(x + h, y - h, 1.5),
      makeParticle(x + h, y + h, 1.5), makeParticle(x - h, y + h, 1.5),
    ];
    for (const p of pts) { p.r = 6; w.addParticle(p); }
    const beams = [];
    const link = (i, j) => {
      const b = makeBeam(pts[i], pts[j], { material: 'steel', breakStrain: type === 'tnt' ? 0.2 : 1e9, stiffness: 1 });
      w.addBeam(b); beams.push(b);
    };
    link(0, 1); link(1, 2); link(2, 3); link(3, 0); link(0, 2); link(1, 3);
    const prop = { type, particles: pts, beams, r: h * 1.42, angle: 0, spin: 0, cx: x, cy: y };
    this.props.push(prop);
    return prop;
  }

  removeProp(prop) {
    for (const b of prop.beams) this.world.removeBeam(b);
    for (const p of prop.particles) this.world.removeParticle(p);
    const i = this.props.indexOf(prop);
    if (i >= 0) this.props.splice(i, 1);
  }

  propAt(x, y) {
    for (let i = this.props.length - 1; i >= 0; i--) {
      const prop = this.props[i];
      const c = this.centerOf(prop);
      if (Math.hypot(x - c.x, y - c.y) < prop.r + 6) return prop;
    }
    return null;
  }

  centerOf(prop) {
    let x = 0, y = 0;
    for (const p of prop.particles) { x += p.x; y += p.y; }
    return { x: x / prop.particles.length, y: y / prop.particles.length };
  }

  // A blast shoves every particle away from (x, y) and snaps beams caught
  // inside the radius, so a TNT crate takes its whole tower down with it.
  detonate(x, y, radius = 180, power = 320) {
    const w = this.world;
    for (const p of w.particles) {
      if (p.invMass === 0) continue;
      const dx = p.x - x, dy = p.y - y;
      const d = Math.hypot(dx, dy);
      if (d < radius && d > 1) {
        const fall = 1 - d / radius;
        const kick = power * fall / 60; // px per frame of extra velocity
        p.px -= (dx / d) * kick;
        p.py -= (dy / d) * kick - kick * 0.5; // blasts lift as well as push
      }
    }
    for (const b of [...w.beams]) {
      const mx = (b.a.x + b.b.x) / 2, my = (b.a.y + b.b.y) / 2;
      if (Math.hypot(mx - x, my - y) < radius * 0.7) {
        // Only breakable beams snap; the truck frame and planks hold.
        if (b.breakStrain < 1) w.removeBeam(b);
      }
    }
    return { x, y, radius };
  }

  // A ready tower of crates and planks with a TNT crate at its foot, built
  // to be knocked over: the sandbox's opening scene and the collapse shot.
  buildTower(baseX, baseY) {
    this.clear();
    const s = PROP_DEFS.crate.size;
    for (let row = 0; row < 4; row++) {
      const y = baseY - s / 2 - row * s;
      this.spawn('crate', baseX - s, y);
      this.spawn('crate', baseX, y);
      this.spawn('crate', baseX + s, y);
    }
    this.spawn('plank', baseX, baseY - s / 2 - 4 * s - 6);
    this.spawn('ball', baseX, baseY - s / 2 - 4 * s - 60);
    this.spawn('tnt', baseX - s - 70, baseY - PROP_DEFS.tnt.size / 2);
    return this.props.length;
  }

  update() {
    // Sweep props that fell out of the world.
    for (const prop of [...this.props]) {
      const c = this.centerOf(prop);
      if (c.y > 1000 || c.x < -400 || c.x > 1700) this.removeProp(prop);
    }
  }
}
