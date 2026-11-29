// main.js — Bridgewright's game loop and state: which mode the player is
// in, which level, whether the truck is driving, and what happens when a
// beam snaps or a crossing completes. It wires input, physics, rendering
// and sound together and nothing else; each of those lives in its own file.

import { World } from './physics.js';
import { Bridge } from './bridge.js';
import { Truck } from './truck.js';
import { Sandbox } from './sandbox.js';
import { Effects } from './effects.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { makeView, drawScene } from './render.js';
import { buildToolbar } from './ui.js';
import { LEVELS, DECK_Y, WORLD_W, WORLD_H, KILL_Y, groundSegments, anchorPoints, scoreCrossing } from './levels.js';
import { MATERIALS, snap } from './materials.js';
import { shotScene } from './shots.js';

const canvas = document.getElementById('game');
const view = makeView(canvas);
view.resize();
window.addEventListener('resize', () => view.resize());

const world = new World();
const bridge = new Bridge(world);
const truck = new Truck(world);
const sandbox = new Sandbox(world);
const effects = new Effects();
const sounds = new SoundBank();

const game = {
  mode: 'bridge',
  level: LEVELS[0],
  bridge, truck, sandbox, effects, world,
  score: 0,
  beamsBuilt: 0, // beams laid in the current attempt, for the integrity score
  driving: false,
  driveTime: 0,
  banner: null,
  hint: 'Drag from a brass bolt to lay a beam — triangles hold!',
  hintUntil: 0,
  drag: null,
  plan: null,
  elapsed: 0,
  clouds: [],
  over: false,
};
for (let i = 0; i < 5; i++) {
  game.clouds.push({ x: 80 + i * 260 + Math.random() * 80, y: 60 + Math.random() * 140, v: 4 + Math.random() * 6 });
}
window.__game = game;

function setHint(text, seconds = 4) {
  game.hint = text;
  game.hintUntil = game.elapsed + seconds;
}

function setBanner(title, sub, color) {
  game.banner = { title, sub, color };
}

function loadLevel(id) {
  const level = LEVELS.find((l) => l.id === id) || LEVELS[0];
  game.level = level;
  game.over = false;
  game.banner = null;
  game.driving = false;
  game.driveTime = 0;
  game.beamsBuilt = 0;
  bridge.clear();
  sandbox.clear();
  world.setGround(groundSegments(level));
  bridge.placeAnchors(anchorPoints(level));
  truck.reset(level.gapStart - 170, DECK_Y);
  toolbar.setDriveLabel(false);
  setHint(level.brief + ' ' + level.tip, 6);
}

function setMode(mode) {
  game.mode = mode;
  game.over = false;
  game.banner = null;
  game.driving = false;
  game.driveTime = 0;
  toolbar.setDriveLabel(false);
  if (mode === 'sandbox') {
    bridge.clear();
    truck.destroy();
    world.setGround([{ x1: -40, y1: DECK_Y, x2: WORLD_W + 40, y2: DECK_Y }]);
    sandbox.buildTower(640, DECK_Y);
    setHint('Click to drop props. Click a TNT crate to blow it up. Right-click removes a prop.', 6);
  } else {
    sandbox.clear();
    loadLevel(game.level.id);
  }
}

function startDrive() {
  if (game.mode !== 'bridge' || game.over) return;
  truck.reset(game.level.gapStart - 170, DECK_Y);
  game.driving = true;
  game.driveTime = 0;
  game.over = false;
  game.banner = null;
  toolbar.setDriveLabel(true);
  sounds.click();
}

function stopDrive() {
  game.driving = false;
  toolbar.setDriveLabel(false);
}

game.setLevel = (id) => { loadLevel(id); toolbar.setLevel(id); };
game.setMode = setMode;
game.startDrive = startDrive;
game.snapBeamsNearTruck = (n) => {
  game.snapBeamsNear(truck.centerX, truck.centerY, n);
};
game.snapBeamsNear = (x, y, n) => {
  const near = [...bridge.beams]
    .sort((a, b) => {
      const da = Math.hypot((a.a.x + a.b.x) / 2 - x, (a.a.y + a.b.y) / 2 - y);
      const db = Math.hypot((b.a.x + b.b.x) / 2 - x, (b.a.y + b.b.y) / 2 - y);
      return da - db;
    })
    .slice(0, n);
  for (const b of near) {
    const mx = (b.a.x + b.b.x) / 2, my = (b.a.y + b.b.y) / 2;
    bridge.removeBeam(b);
    effects.splinters(mx, my, MATERIALS[b.material].color);
    effects.dust(mx, my, 8);
    sounds.snap();
  }
  effects.addShake(8);
};
game.detonateAt = (x, y) => {
  const blast = sandbox.detonate(x, y);
  effects.explosion(blast.x, blast.y);
  sounds.boom();
  // The TNT crate itself is consumed by its own blast.
  const prop = sandbox.propAt(x, y);
  if (prop && prop.type === 'tnt') sandbox.removeProp(prop);
};

// ---- input wiring -------------------------------------------------------

const input = new Input(canvas, view);
const toolbar = buildToolbar({
  onMode: (mode) => { setMode(mode); sounds.click(); },
  onTool: () => sounds.click(),
  onProp: () => sounds.click(),
  onLevel: (id) => { loadLevel(id); sounds.click(); },
  onDrive: () => { if (game.driving) stopDrive(); else startDrive(); },
  onReset: () => {
    if (game.mode === 'sandbox') { sandbox.clear(); sandbox.buildTower(640, DECK_Y); }
    else loadLevel(game.level.id);
    sounds.click();
  },
  onSound: (on) => { sounds.enabled = on; },
});

input.on('down', (x, y) => {
  sounds.ensure();
  if (game.mode === 'sandbox') {
    const prop = sandbox.propAt(x, y);
    if (prop && prop.type === 'tnt') { game.detonateAt(prop ? sandbox.centerOf(prop).x : x, prop ? sandbox.centerOf(prop).y : y); return; }
    sandbox.spawn(toolbar.state.prop, x, y);
    sounds.place();
    return;
  }
  if (toolbar.state.tool === 'eraser') {
    if (bridge.eraseAt(x, y)) { sounds.click(); }
    return;
  }
  // A beam must start on a bolt or a joint: that is what keeps a bridge
  // attached to the world instead of floating in the air.
  const node = bridge.nodeAt(snap(x), snap(y), 18);
  if (!node) {
    setHint('Start the beam on a brass bolt or an existing joint.', 3);
    input.dragStart = null;
    return;
  }
  input.dragStart = { x: node.p.x, y: node.p.y };
});

input.on('drag', (start, cur) => {
  if (game.mode !== 'bridge' || toolbar.state.tool === 'eraser') return;
  const len = Math.hypot(cur.x - start.x, cur.y - start.y);
  const mat = toolbar.state.tool;
  game.drag = { start, cur, material: mat, ok: len >= 20 };
});

input.on('up', (start, end) => {
  game.drag = null;
  if (game.mode !== 'bridge' || toolbar.state.tool === 'eraser') return;
  const mat = toolbar.state.tool;
  const result = bridge.buildBeam(start.x, start.y, end.x, end.y, mat, game.level.budget - bridge.totalCost());
  if (result && result.beam) {
    game.beamsBuilt++;
    sounds.place();
    effects.dust(end.x, end.y, 3);
  } else if (result && result.error === 'over-budget') {
    setHint(`That beam costs $${result.cost} — only $${game.level.budget - bridge.totalCost()} left. Erase something or use wood.`, 4);
    sounds.lose();
  } else if (result && result.error === 'duplicate') {
    setHint('There is already a beam between those joints.', 3);
  }
});

input.on('rightclick', (x, y) => {
  if (game.mode === 'sandbox') {
    const prop = sandbox.propAt(x, y);
    if (prop) sandbox.removeProp(prop);
  } else {
    bridge.eraseAt(x, y);
  }
});

input.on('key', (k) => {
  if (k === 'r') {
    if (game.mode === 'sandbox') { sandbox.clear(); sandbox.buildTower(640, DECK_Y); }
    else loadLevel(game.level.id);
  }
  if (k === '1') toolbar.setTool('wood');
  if (k === '2') toolbar.setTool('steel');
  if (k === '3') toolbar.setTool('cable');
  if (k === 'e') toolbar.setTool('eraser');
  if (k === ' ') { if (game.driving) stopDrive(); else startDrive(); }
});

// ---- the loop -----------------------------------------------------------

let last = performance.now();
function frame(now) {
  const dt = Math.min(1 / 30, Math.max(0.001, (now - last) / 1000));
  last = now;
  game.elapsed += dt;
  if (game.elapsed > game.hintUntil) game.hint = '';

  // Wind pushes loose parts sideways, a little harder on the wide gaps.
  const wind = game.mode === 'bridge' ? game.level.wind : 0;
  if (wind) {
    for (const p of world.particles) {
      if (p.invMass > 0) p.px -= wind * dt * dt;
    }
  }

  // The scripted screenshot moment, if one is armed.
  if (game.plan && game.elapsed >= game.plan.at) {
    const plan = game.plan;
    game.plan = null;
    plan.run();
  }

  // Drive input: keys, or the Drive button's auto-throttle.
  truck.throttle = game.driving ? (input.driving !== 0 ? input.driving : 1) : 0;

  const snapped = world.step(dt);
  for (const b of snapped) {
    const mx = (b.a.x + b.b.x) / 2, my = (b.a.y + b.b.y) / 2;
    effects.splinters(mx, my, MATERIALS[b.material].color);
    effects.dust(mx, my, 5);
    effects.addShake(5);
    sounds.snap();
  }
  if (game.mode === 'bridge' && truck.parts) {
    truck.update(dt, game.level.gapEnd, KILL_Y);
    if (game.driving) game.driveTime += dt;
    if (truck.crossed && !game.over) {
      game.over = true;
      // Stop the truck dead on the far cliff so the win shot shows it there.
      for (const p of truck.parts) { p.px = p.x; p.py = p.y; }
      const res = scoreCrossing(game.level, bridge.totalCost(), game.driveTime, bridge.beams.length, Math.max(bridge.beams.length, game.beamsBuilt));
      game.score += res.total;
      setBanner('CROSSING COMPLETE!', `Score +${res.total}  •  $${res.saved} unspent  •  ${res.integrity}% bridge standing`, '#9fe08a');
      effects.floatText(truck.centerX, truck.centerY - 60, `+${res.total}`, '#ffd23d');
      sounds.win();
      stopDrive();
    } else if (truck.wrecked && !game.over) {
      game.over = true;
      setBanner('INTO THE RAVINE!', 'The bridge gave way. Rebuild it stronger — or cheaper.', '#ff6a5a');
      effects.addShake(10);
      sounds.lose();
      stopDrive();
    }
  }
  sandbox.update();
  effects.update(dt);
  for (const c of game.clouds) {
    c.x += c.v * dt;
    if (c.x > WORLD_W + 120) c.x = -120;
  }

  drawScene(view, game);
  requestAnimationFrame(frame);
}

// ---- start ---------------------------------------------------------------

loadLevel(1);
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  const scene = shotScene(shot);
  if (scene) {
    scene.setup(game);
    document.title = `Bridgewright — shot ${shot}`;
  }
}
requestAnimationFrame(frame);
