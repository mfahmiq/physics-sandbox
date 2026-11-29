// render.js — everything the player sees, drawn on one canvas. The world is
// a fixed 1280x720 stage scaled to the window; materials are drawn with
// grain, rivets and bolts so wood reads as wood and steel as steel, and the
// ravine, hills and sky make the scene look built, not dumped.

import { MATERIALS } from './materials.js';
import { DECK_Y, WORLD_W, WORLD_H } from './levels.js';
import { PROP_DEFS } from './sandbox.js';
import { TRUCK } from './truck.js';

export function makeView(canvas) {
  const view = {
    canvas, ctx: canvas.getContext('2d'),
    scale: 1, ox: 0, oy: 0,
    resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      // The canvas is the window minus the toolbar strip at the bottom.
      // Size it explicitly from the window: a canvas's own width/height
      // attributes feed its intrinsic ratio back into CSS layout, so
      // measuring the element itself would shrink it every resize.
      const w = window.innerWidth;
      const h = window.innerHeight - 76;
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
      this.scale = Math.min(w / WORLD_W, h / WORLD_H) * dpr;
      this.ox = (canvas.width - WORLD_W * this.scale) / 2;
      this.oy = (canvas.height - WORLD_H * this.scale) / 2;
    },
    toWorld(sx, sy) {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      return {
        x: ((sx - r.left) * dpr - this.ox) / this.scale,
        y: ((sy - r.top) * dpr - this.oy) / this.scale,
      };
    },
  };
  return view;
}

export function drawScene(view, s) {
  const { ctx } = view;
  const sh = s.effects.shakeOffset;
  ctx.save();
  ctx.translate(view.ox + sh.x * view.scale, view.oy + sh.y * view.scale);
  ctx.scale(view.scale, view.scale);
  drawSky(ctx, s);
  drawHills(ctx);
  if (s.mode === 'sandbox') drawFlatGround(ctx);
  else {
    drawCliffs(ctx, s.level);
    drawRavine(ctx, s.level);
  }
  drawBridge(ctx, s);
  drawTruck(ctx, s);
  drawProps(ctx, s);
  drawEffects(ctx, s);
  drawDragPreview(ctx, s);
  drawHud(ctx, s);
  ctx.restore();
}

function drawSky(ctx, s) {
  const g = ctx.createLinearGradient(0, 0, 0, WORLD_H);
  g.addColorStop(0, '#7fb2e5');
  g.addColorStop(0.55, '#bcd9f2');
  g.addColorStop(0.8, '#f6d9a0');
  g.addColorStop(1, '#e8b478');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  // Sun with a soft halo.
  const sun = ctx.createRadialGradient(1050, 110, 10, 1050, 110, 130);
  sun.addColorStop(0, 'rgba(255,244,200,0.95)');
  sun.addColorStop(0.35, 'rgba(255,226,150,0.55)');
  sun.addColorStop(1, 'rgba(255,226,150,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(900, -20, 320, 280);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(1050, 110, 34, 0, Math.PI * 2); ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const c of s.clouds) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, 70, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x + 40, c.y + 8, 46, 15, 0, 0, Math.PI * 2);
    ctx.ellipse(c.x - 42, c.y + 9, 40, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHills(ctx) {
  ctx.fillStyle = '#8fae7e';
  ctx.beginPath();
  ctx.moveTo(0, DECK_Y);
  ctx.quadraticCurveTo(220, 300, 460, DECK_Y);
  ctx.quadraticCurveTo(700, 340, 900, DECK_Y);
  ctx.quadraticCurveTo(1100, 310, WORLD_W, DECK_Y);
  ctx.lineTo(WORLD_W, WORLD_H); ctx.lineTo(0, WORLD_H); ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a9c6c';
  ctx.beginPath();
  ctx.moveTo(0, DECK_Y);
  ctx.quadraticCurveTo(300, 360, 640, DECK_Y);
  ctx.quadraticCurveTo(980, 380, WORLD_W, DECK_Y);
  ctx.lineTo(WORLD_W, WORLD_H); ctx.lineTo(0, WORLD_H); ctx.closePath();
  ctx.fill();
}

function drawFlatGround(ctx) {
  // The sandbox yard: one flat dirt floor with a grass cap, wall to wall.
  const g = ctx.createLinearGradient(0, DECK_Y, 0, WORLD_H);
  g.addColorStop(0, '#8d7a5f');
  g.addColorStop(1, '#4a3f30');
  ctx.fillStyle = g;
  ctx.fillRect(0, DECK_Y, WORLD_W, WORLD_H - DECK_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let y = DECK_Y + 40; y < WORLD_H; y += 46) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WORLD_W, y + 8); ctx.stroke();
  }
  ctx.fillStyle = '#5d8a48';
  ctx.fillRect(0, DECK_Y - 8, WORLD_W, 10);
  ctx.fillStyle = '#6fa055';
  ctx.fillRect(0, DECK_Y - 8, WORLD_W, 4);
}

function drawCliffs(ctx, level) {
  const rock = (x0, x1) => {
    const g = ctx.createLinearGradient(x0, DECK_Y, x0, WORLD_H);
    g.addColorStop(0, '#8d7a5f');
    g.addColorStop(0.25, '#6f5f4a');
    g.addColorStop(1, '#4a3f30');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x0, DECK_Y);
    ctx.lineTo(x1, DECK_Y);
    ctx.lineTo(x1 + (x1 > 640 ? 26 : -26), WORLD_H);
    ctx.lineTo(x0 - (x1 > 640 ? -26 : 26), WORLD_H);
    ctx.closePath(); ctx.fill();
    // strata lines + speckles
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let y = DECK_Y + 40; y < WORLD_H; y += 46) {
      ctx.beginPath();
      ctx.moveTo(x0 + 6, y);
      ctx.lineTo(x1 - 6, y + 8);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    for (let i = 0; i < 40; i++) {
      const rx = x0 + Math.random() * (x1 - x0);
      const ry = DECK_Y + 20 + Math.random() * (WORLD_H - DECK_Y - 30);
      ctx.fillRect(rx, ry, 3, 3);
    }
    // grass cap
    ctx.fillStyle = '#5d8a48';
    ctx.fillRect(Math.min(x0, x1), DECK_Y - 8, Math.abs(x1 - x0), 10);
    ctx.fillStyle = '#6fa055';
    ctx.fillRect(Math.min(x0, x1), DECK_Y - 8, Math.abs(x1 - x0), 4);
  };
  rock(-40, level.gapStart);
  rock(level.gapEnd, WORLD_W + 40);
}

function drawRavine(ctx, level) {
  // The dark drop between the cliffs, with drifting mist.
  const g = ctx.createLinearGradient(0, DECK_Y, 0, WORLD_H);
  g.addColorStop(0, 'rgba(40,32,24,0.55)');
  g.addColorStop(1, 'rgba(20,16,12,0.95)');
  ctx.fillStyle = g;
  ctx.fillRect(level.gapStart, DECK_Y, level.gapEnd - level.gapStart, WORLD_H - DECK_Y);
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  ctx.beginPath();
  ctx.ellipse((level.gapStart + level.gapEnd) / 2, 640, 150, 26, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawBridge(ctx, s) {
  for (const b of s.bridge.beams) {
    const mat = MATERIALS[b.material];
    const ax = b.a.x, ay = b.a.y, bx = b.b.x, by = b.b.y;
    if (b.material === 'cable') {
      // Cables sag: draw a slight curve under the straight line.
      const mx = (ax + bx) / 2, my = (ay + by) / 2 + 6;
      ctx.strokeStyle = mat.color;
      ctx.lineWidth = mat.width;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.quadraticCurveTo(mx, my, bx, by);
      ctx.stroke();
      continue;
    }
    const ang = Math.atan2(by - ay, bx - ax);
    const len = Math.hypot(bx - ax, by - ay);
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(ang);
    const grad = ctx.createLinearGradient(0, -mat.width / 2, 0, mat.width / 2);
    grad.addColorStop(0, mat.light);
    grad.addColorStop(0.5, mat.color);
    grad.addColorStop(1, mat.dark);
    ctx.fillStyle = grad;
    ctx.fillRect(0, -mat.width / 2, len, mat.width);
    if (b.material === 'wood') {
      // grain streaks along the beam
      ctx.strokeStyle = 'rgba(90,55,20,0.5)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(4, -1.5); ctx.lineTo(len - 4, -1.5);
      ctx.moveTo(4, 1.5); ctx.lineTo(len - 4, 1.5);
      ctx.stroke();
    } else {
      // steel rivets
      ctx.fillStyle = mat.light;
      for (let d = 8; d < len - 4; d += 18) {
        ctx.beginPath(); ctx.arc(d, 0, 1.6, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }
  // Joint bolts: anchors are brass, free nodes are dark steel. A high
  // anchor stands on a wooden cable-tower post so it is not floating.
  for (const n of s.bridge.nodes) {
    if (n.anchor && n.p.y < DECK_Y - 10) {
      ctx.fillStyle = '#6b4a26';
      ctx.fillRect(n.p.x - 5, n.p.y, 10, DECK_Y - n.p.y);
      ctx.fillStyle = '#8a6234';
      ctx.fillRect(n.p.x - 5, n.p.y, 4, DECK_Y - n.p.y);
    }
    ctx.beginPath();
    ctx.arc(n.p.x, n.p.y, n.anchor ? 7 : 5, 0, Math.PI * 2);
    ctx.fillStyle = n.anchor ? '#d8a93c' : '#2e2e36';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function drawTruck(ctx, s) {
  const t = s.truck;
  if (!t.parts) return;
  // Wheels with spokes; rotation follows distance travelled.
  const wheelAngle = (t.centerX * 0.05) % (Math.PI * 2);
  for (const w of [t.rear, t.front]) {
    ctx.save();
    ctx.translate(w.x, w.y);
    ctx.rotate(wheelAngle);
    ctx.fillStyle = '#22222a';
    ctx.beginPath(); ctx.arc(0, 0, TRUCK.wheelRadius, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#c8c8d0';
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(0, 0, TRUCK.wheelRadius - 3, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#8a8a96';
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 4, Math.sin(a) * 4);
      ctx.lineTo(Math.cos(a) * (TRUCK.wheelRadius - 4), Math.sin(a) * (TRUCK.wheelRadius - 4));
      ctx.stroke();
    }
    ctx.fillStyle = '#d8a93c';
    ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // Chassis + cab + flatbed load, rotated with the body.
  const cx = (t.chassisRear.x + t.chassisFront.x) / 2;
  const cy = (t.chassisRear.y + t.chassisFront.y) / 2;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(t.angle);
  // Suspension struts from the body down to each wheel.
  ctx.strokeStyle = '#3a3a44';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-TRUCK.wheelBase / 2, 0);
  ctx.lineTo(-TRUCK.wheelBase / 2, TRUCK.chassisHeight - 4);
  ctx.moveTo(TRUCK.wheelBase / 2, 0);
  ctx.lineTo(TRUCK.wheelBase / 2, TRUCK.chassisHeight - 4);
  ctx.stroke();
  ctx.fillStyle = '#c94f3d';
  roundRect(ctx, -52, -30, 104, 30, 5);
  ctx.fill();
  ctx.fillStyle = '#a83a2c';
  ctx.fillRect(-52, -8, 104, 4);
  // cab
  ctx.fillStyle = '#e06a4d';
  roundRect(ctx, 22, -44, 30, 22, 4);
  ctx.fill();
  ctx.fillStyle = '#bfe3f2';
  ctx.fillRect(28, -40, 18, 12);
  // load crate on the flatbed
  ctx.fillStyle = '#a4713a';
  ctx.fillRect(-44, -46, 34, 20);
  ctx.strokeStyle = '#7d5426';
  ctx.lineWidth = 2;
  ctx.strokeRect(-44, -46, 34, 20);
  ctx.beginPath(); ctx.moveTo(-44, -46); ctx.lineTo(-10, -26); ctx.moveTo(-10, -46); ctx.lineTo(-44, -26); ctx.stroke();
  ctx.restore();
}

function drawProps(ctx, s) {
  for (const prop of s.sandbox.props) {
    const c = s.sandbox.centerOf(prop);
    const def = PROP_DEFS[prop.type];
    ctx.save();
    ctx.translate(c.x, c.y);
    if (prop.type === 'ball') {
      const p = prop.particles[0];
      ctx.fillStyle = def.color;
      ctx.beginPath(); ctx.arc(0, 0, prop.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(-6, -7, 6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7d2f24';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, prop.r, 0, Math.PI * 2); ctx.stroke();
    } else if (prop.type === 'wheel') {
      ctx.fillStyle = '#2c2c34';
      ctx.beginPath(); ctx.arc(0, 0, prop.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#9a9aa6';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, prop.r - 3, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#d8a93c';
      ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    } else if (prop.type === 'plank') {
      const a = prop.particles[0], b = prop.particles[1];
      const ang = Math.atan2(b.y - a.y, b.x - a.x);
      ctx.rotate(ang);
      ctx.fillStyle = def.color;
      ctx.fillRect(-prop.r, -5, prop.r * 2, 10);
      ctx.strokeStyle = '#7d5426';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-prop.r, -5, prop.r * 2, 10);
    } else if (prop.type === 'tnt') {
      const p = prop.particles;
      const ang = Math.atan2(p[2].y - p[0].y, p[2].x - p[0].x) - Math.PI / 4;
      ctx.rotate(ang);
      const size = PROP_DEFS.tnt.size;
      ctx.fillStyle = '#b02020';
      ctx.fillRect(-size / 2, -size / 2, size, size);
      ctx.strokeStyle = '#6d1010';
      ctx.lineWidth = 2;
      ctx.strokeRect(-size / 2, -size / 2, size, size);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('TNT', 0, 1);
    } else { // crate
      const p = prop.particles;
      const ang = Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x);
      ctx.rotate(ang);
      const size = PROP_DEFS.crate.size;
      ctx.fillStyle = def.color;
      ctx.fillRect(-size / 2, -size / 2, size, size);
      ctx.strokeStyle = '#7d5426';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(-size / 2, -size / 2, size, size);
      ctx.beginPath();
      ctx.moveTo(-size / 2, -size / 2); ctx.lineTo(size / 2, size / 2);
      ctx.moveTo(size / 2, -size / 2); ctx.lineTo(-size / 2, size / 2);
      ctx.stroke();
    }
    ctx.restore();
    void c;
  }
}

function drawEffects(ctx, s) {
  for (const p of s.effects.particles) {
    const a = 1 - p.life / p.maxLife;
    ctx.globalAlpha = a;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const t of s.effects.texts) {
    ctx.globalAlpha = 1 - t.life / t.maxLife;
    ctx.fillStyle = t.color;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

function drawDragPreview(ctx, s) {
  if (!s.drag || !s.drag.start) return;
  const { start, cur, material, ok } = s.drag;
  const mat = MATERIALS[material];
  ctx.save();
  ctx.strokeStyle = ok ? mat.light : '#ff4d4d';
  ctx.lineWidth = mat.width;
  ctx.setLineDash([8, 5]);
  ctx.beginPath();
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(cur.x, cur.y);
  ctx.stroke();
  ctx.setLineDash([]);
  // ghost node at the snapped cursor
  ctx.fillStyle = ok ? mat.light : '#ff4d4d';
  ctx.beginPath(); ctx.arc(cur.x, cur.y, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawHud(ctx, s) {
  // Top bar: title, level, budget, score — big enough to read when shrunk.
  ctx.fillStyle = 'rgba(20,24,32,0.72)';
  roundRect(ctx, 12, 10, WORLD_W - 24, 46, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('BRIDGEWRIGHT', 26, 34);
  ctx.fillStyle = '#fff';
  ctx.font = '16px sans-serif';
  const modeText = s.mode === 'sandbox' ? 'Free Sandbox' : `Level ${s.level.id}: ${s.level.name}`;
  ctx.fillText(modeText, 250, 34);
  ctx.textAlign = 'right';
  if (s.mode === 'bridge') {
    const spent = s.bridge.totalCost();
    ctx.fillStyle = spent > s.level.budget ? '#ff6a5a' : '#9fe08a';
    ctx.fillText(`Budget $${spent} / $${s.level.budget}`, 900, 34);
    ctx.fillStyle = '#fff';
    ctx.fillText(`Score ${s.score}`, 1254, 34);
  } else {
    ctx.fillStyle = '#fff';
    ctx.fillText(`Props ${s.sandbox.props.length}   •   Click TNT to boom`, 1254, 34);
  }
  // Status banner (win / lose / hint) in the middle of the stage.
  if (s.banner) {
    ctx.fillStyle = 'rgba(20,24,32,0.78)';
    const w = 560, h = 92;
    roundRect(ctx, (WORLD_W - w) / 2, 150, w, h, 12);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.fillStyle = s.banner.color || '#ffd23d';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(s.banner.title, WORLD_W / 2, 188);
    ctx.fillStyle = '#fff';
    ctx.font = '17px sans-serif';
    ctx.fillText(s.banner.sub, WORLD_W / 2, 220);
  }
  // Small hint line above the toolbar.
  if (s.hint) {
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '15px sans-serif';
    ctx.fillText(s.hint, WORLD_W / 2, WORLD_H - 78);
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
