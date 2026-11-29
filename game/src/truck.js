// truck.js — the little flatbed that tests every bridge. Two chassis points
// on suspension springs over two rolling wheels; the wheels are particles
// with a real radius, so they roll over the deck, bump over joints, and fall
// through when a beam snaps. Drive is a force on a grounded wheel, so the
// truck only moves when its tyres actually touch something.

import { makeParticle, makeBeam, closestPointOnSegment, groundHeightAt } from './physics.js';

export const TRUCK = {
  wheelRadius: 17,
  wheelBase: 74,   // distance between the wheel particles
  chassisHeight: 30,
  mass: 2.2,
};

export class Truck {
  constructor(world) {
    this.world = world;
    this.reset(0, 0);
    this.throttle = 0; // -1 reverse, 0 coast, 1 drive
    this.crossed = false;
    this.wrecked = false;
    this.grounded = false;
  }

  reset(x, deckY) {
    this.destroy();
    const w = this.world;
    const r = TRUCK.wheelRadius;
    this.rear = makeParticle(x, deckY - r, TRUCK.mass);
    this.front = makeParticle(x + TRUCK.wheelBase, deckY - r, TRUCK.mass);
    this.rear.r = r; this.front.r = r;
    this.chassisRear = makeParticle(x, deckY - r - TRUCK.chassisHeight, TRUCK.mass);
    this.chassisFront = makeParticle(x + TRUCK.wheelBase, deckY - r - TRUCK.chassisHeight, TRUCK.mass);
    for (const p of [this.rear, this.front, this.chassisRear, this.chassisFront]) w.addParticle(p);
    this.parts = [this.rear, this.front, this.chassisRear, this.chassisFront];
    // Rigid frame + soft suspension: the body leans and bounces on the springs.
    this.links = [
      makeBeam(this.chassisRear, this.chassisFront, { material: 'steel', breakStrain: 1e9, stiffness: 1 }),
      makeBeam(this.rear, this.front, { material: 'steel', breakStrain: 1e9, stiffness: 1 }),
      makeBeam(this.chassisRear, this.rear, { material: 'steel', breakStrain: 0.35, stiffness: 0.55 }),
      makeBeam(this.chassisFront, this.front, { material: 'steel', breakStrain: 0.35, stiffness: 0.55 }),
      makeBeam(this.chassisRear, this.front, { material: 'steel', breakStrain: 0.35, stiffness: 0.55 }),
      makeBeam(this.chassisFront, this.rear, { material: 'steel', breakStrain: 0.35, stiffness: 0.55 }),
    ];
    for (const l of this.links) w.addBeam(l);
    this.crossed = false;
    this.wrecked = false;
    this.grounded = false;
    this.angle = 0;
  }

  destroy() {
    if (!this.parts) return;
    for (const l of this.links) this.world.removeBeam(l);
    for (const p of this.parts) this.world.removeParticle(p);
    this.parts = null;
  }

  get centerX() { return (this.rear.x + this.front.x) / 2; }
  get centerY() { return (this.chassisRear.y + this.chassisFront.y) / 2; }

  // Resolve wheel contact against ground segments and bridge beams, then
  // drive. Called once per rendered frame, after the world steps.
  update(dt, gapEndX, killY) {
    this.grounded = false;
    for (const wheel of [this.rear, this.front]) {
      // Ground segments.
      for (const g of this.world.ground) {
        const c = closestPointOnSegment(wheel.x, wheel.y, g);
        const dx = wheel.x - c.x, dy = wheel.y - c.y;
        const d = Math.hypot(dx, dy);
        const r = TRUCK.wheelRadius;
        if (d < r + 1 && d > 0.0001) {
          const push = (r - d) / d;
          wheel.x += dx * push; wheel.y += dy * push;
          this.grounded = true;
        }
      }
      // Bridge beams.
      const hit = this.world.collideCircle(wheel.x, wheel.y, TRUCK.wheelRadius);
      if (hit) {
        wheel.x += hit.nx * hit.depth;
        wheel.y += hit.ny * hit.depth;
        this.grounded = true;
      }
    }
    // Drive: push grounded wheels forward. In verlet, adding velocity means
    // shifting the previous position back by the velocity step.
    if (this.throttle !== 0 && this.grounded) {
      const accel = 520 * this.throttle; // px/s^2 at the wheels
      for (const wheel of [this.rear, this.front]) {
        wheel.px -= accel * dt * dt;
      }
      // A little push on the chassis too, so the body follows the wheels.
      this.chassisRear.px -= accel * 0.4 * dt * dt;
      this.chassisFront.px -= accel * 0.4 * dt * dt;
    }
    // Rolling resistance + air drag so it coasts to a stop instead of forever.
    for (const p of this.parts) {
      const vx = p.x - p.px;
      p.px += vx * 0.0015;
    }
    this.angle = Math.atan2(
      this.chassisFront.y - this.chassisRear.y,
      this.chassisFront.x - this.chassisRear.x,
    );
    // Gentle self-levelling: push the high end down and the low end up,
    // so a bump cannot pitch the truck onto its nose or its tail.
    if (Math.abs(this.angle) > 0.05) {
      const k = Math.max(-1.2, Math.min(1.2, -this.angle * 0.8));
      this.chassisFront.py -= k;
      this.chassisRear.py += k;
    }
    // A crossing only counts when the truck is actually standing on the
    // far side, not while it is falling past it through the air.
    if (!this.crossed && this.centerX > gapEndX + 30 && this.centerY < killY - 120 && this.grounded) {
      this.crossed = true;
    }
    if (!this.wrecked && this.parts.some((p) => p.y > killY)) {
      this.wrecked = true;
    }
    void groundHeightAt;
  }
}
