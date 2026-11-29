// effects.js — dust, sparks, smoke and floating score text, plus the
// screen shake that sells a collapse. All particles are drawn in render.js;
// this file only owns their motion and lifetime.

export class Effects {
  constructor() {
    this.particles = []; // {x,y,vx,vy,life,maxLife,size,color,grav}
    this.texts = [];     // {x,y,life,text,color}
    this.shake = 0;
  }

  burst(x, y, n, opts = {}) {
    const colors = opts.colors || ['#c9b18a', '#a98a5f', '#8a6f4d'];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = (opts.speed || 120) * (0.3 + Math.random() * 0.9);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opts.up || 40),
        life: 0, maxLife: 0.5 + Math.random() * (opts.life || 0.7),
        size: 2 + Math.random() * (opts.size || 4),
        color: colors[(Math.random() * colors.length) | 0],
        grav: opts.grav ?? 500,
      });
    }
  }

  dust(x, y, n = 6) {
    this.burst(x, y, n, { speed: 60, up: 10, size: 5, life: 0.9, grav: -30,
      colors: ['#b7a586', '#9c8a6d', '#cbbd9f'] });
  }

  explosion(x, y) {
    this.burst(x, y, 26, { speed: 320, up: 90, size: 6, life: 0.8, grav: 300,
      colors: ['#ff9a3d', '#ff5a2a', '#ffd23d', '#5a5a5a'] });
    this.burst(x, y, 14, { speed: 90, up: 140, size: 9, life: 1.4, grav: -60,
      colors: ['#777', '#999', '#555'] });
    this.shake = Math.max(this.shake, 14);
  }

  splinters(x, y, color) {
    this.burst(x, y, 8, { speed: 160, up: 60, size: 3, life: 0.6, grav: 900, colors: [color, '#e8c88f'] });
  }

  floatText(x, y, text, color = '#fff') {
    this.texts.push({ x, y, life: 0, maxLife: 1.6, text, color });
  }

  addShake(amount) { this.shake = Math.max(this.shake, amount); }

  update(dt) {
    for (const p of this.particles) {
      p.life += dt;
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.99;
    }
    this.particles = this.particles.filter((p) => p.life < p.maxLife);
    for (const t of this.texts) { t.life += dt; t.y -= 30 * dt; }
    this.texts = this.texts.filter((t) => t.life < t.maxLife);
    this.shake = Math.max(0, this.shake - dt * 30);
  }

  get shakeOffset() {
    if (this.shake <= 0.1) return { x: 0, y: 0 };
    return {
      x: (Math.random() - 0.5) * this.shake,
      y: (Math.random() - 0.5) * this.shake,
    };
  }
}
