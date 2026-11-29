// input.js — mouse and keyboard for the canvas. A drag in bridge mode lays
// a beam from a bolt or a joint; a click in sandbox mode drops a prop (or
// blows a TNT crate); the eraser takes beams out. Keys: A/D or arrows drive,
// R resets the test, 1/2/3 pick wood/steel/cable, E picks the eraser.

import { snap } from './materials.js';

export class Input {
  constructor(canvas, view) {
    this.canvas = canvas;
    this.view = view;
    this.mouse = { x: 0, y: 0, down: false };
    this.dragStart = null; // {x, y} world coords where the drag began
    this.handlers = {};
    this.keys = new Set();
    canvas.addEventListener('mousedown', (e) => this.onDown(e));
    canvas.addEventListener('mousemove', (e) => this.onMove(e));
    window.addEventListener('mouseup', (e) => this.onUp(e));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => this.onKey(e, true));
    window.addEventListener('keyup', (e) => this.onKey(e, false));
  }

  on(name, fn) { this.handlers[name] = fn; }
  emit(name, ...args) { if (this.handlers[name]) this.handlers[name](...args); }

  worldOf(e) {
    return this.view.toWorld(e.clientX, e.clientY);
  }

  onDown(e) {
    const p = this.worldOf(e);
    this.mouse.x = p.x; this.mouse.y = p.y;
    this.mouse.down = true;
    if (e.button === 2) { this.emit('rightclick', p.x, p.y); return; }
    this.emit('down', p.x, p.y);
    this.dragStart = { x: snap(p.x), y: snap(p.y) };
  }

  onMove(e) {
    const p = this.worldOf(e);
    this.mouse.x = p.x; this.mouse.y = p.y;
    if (this.mouse.down && this.dragStart) {
      this.emit('drag', this.dragStart, { x: snap(p.x), y: snap(p.y) });
    }
  }

  onUp(e) {
    const p = this.worldOf(e);
    this.mouse.down = false;
    if (this.dragStart) {
      this.emit('up', this.dragStart, { x: snap(p.x), y: snap(p.y) });
      this.dragStart = null;
    }
  }

  onKey(e, down) {
    const k = e.key.toLowerCase();
    if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) {
      e.preventDefault();
    }
    if (down) this.keys.add(k); else this.keys.delete(k);
    if (down) this.emit('key', k);
  }

  get driving() {
    return (this.keys.has('d') || this.keys.has('arrowright')) ? 1
      : (this.keys.has('a') || this.keys.has('arrowleft')) ? -1 : 0;
  }
}
