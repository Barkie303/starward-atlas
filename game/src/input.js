// input.js — keyboard and mouse, translated into plain ship orders.
import { BUTTONS, VIEW_W, VIEW_H } from './config.js';

export function makeInput(canvas, onFirstInput) {
  const keys = new Set();
  const pressed = new Set();
  const input = {
    left: false, right: false, thrust: false, brake: false,
    mouseX: 0, mouseY: 0, clicks: [],
    consume(code) {
      if (pressed.has(code)) { pressed.delete(code); return true; }
      return false;
    },
    wasPressed(code) { return pressed.has(code); },
    endFrame() { pressed.clear(); },
  };
  let started = false;
  function first() {
    if (!started) { started = true; onFirstInput(); }
  }
  window.addEventListener('keydown', (e) => {
    first();
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    if (!keys.has(e.code)) pressed.add(e.code);
    keys.add(e.code);
    sync();
  });
  window.addEventListener('keyup', (e) => { keys.delete(e.code); sync(); });
  function sync() {
    input.left = keys.has('KeyA') || keys.has('ArrowLeft');
    input.right = keys.has('KeyD') || keys.has('ArrowRight');
    input.thrust = keys.has('KeyW') || keys.has('ArrowUp');
    input.brake = keys.has('KeyS') || keys.has('ArrowDown');
  }
  function toView(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * VIEW_W,
      y: ((e.clientY - rect.top) / rect.height) * VIEW_H,
    };
  }
  canvas.addEventListener('mousemove', (e) => {
    const p = toView(e);
    input.mouseX = p.x; input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    first();
    const p = toView(e);
    input.clicks.push(p);
  });
  return input;
}

export function buttonAt(x, y) {
  for (const [name, b] of Object.entries(BUTTONS)) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) return name;
  }
  return null;
}
