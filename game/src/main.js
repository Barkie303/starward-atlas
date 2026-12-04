// main.js — boots the voyage, runs the loop and minds the screens.
import { SEED, VIEW_W, VIEW_H } from './config.js';
import { dist } from './random.js';
import {
  makeWorld, updateWorld, startScan, startHarvest, burnCrystal,
  tryDock, buyUpgrade, tradeAtWaystation,
} from './world.js';
import { makeInput, buttonAt } from './input.js';
import { makeAudio } from './audio.js';
import { drawWorld } from './render.js';
import { drawHud } from './hud.js';
import { shotScene, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = Math.floor(VIEW_W * scale) + 'px';
  canvas.style.height = Math.floor(VIEW_H * scale) + 'px';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const audio = makeAudio();
let world = makeWorld(SEED);
let screen = 'title';
const scene = shotScene();
if (scene) {
  screen = stageShot(world, scene);
}

const input = makeInput(canvas, () => audio.start());
let dockGrace = 0; // seconds after undocking before the clamps may grab again

function restart() {
  world = makeWorld(SEED);
  screen = 'play';
}

function drainEvents() {
  for (const event of world.events) audio.play(event);
  world.events.length = 0;
}

function handleClicks(cam) {
  for (const click of input.clicks) {
    if (screen === 'title') { screen = 'play'; continue; }
    if (screen === 'docked') { screen = 'play'; world.dockedAt = null; dockGrace = 3; continue; }
    if (screen === 'victory' || screen === 'gameover') { restart(); continue; }
    if (screen !== 'play') continue;
    const button = buttonAt(click.x, click.y);
    if (button === 'scan') { startScan(world); continue; }
    if (button === 'harvest') { startHarvest(world); continue; }
    const wx = click.x + cam.x;
    const wy = click.y + cam.y;
    let best = null, bestD = 1e9;
    for (const p of world.planets) {
      const d = dist(wx, wy, p.x, p.y);
      if (d < p.radius + 26 && d < bestD) { bestD = d; best = p; }
    }
    if (best) {
      world.selectedId = best.id;
      audio.play('ping');
    }
  }
  input.clicks.length = 0;
}

function handleKeys() {
  if (input.consume('KeyM')) audio.toggleMute();
  if (screen === 'title') {
    if (input.consume('Space') || input.consume('Enter')) screen = 'play';
    return;
  }
  if (screen === 'victory' || screen === 'gameover') {
    if (input.consume('Space') || input.consume('KeyR')) restart();
    return;
  }
  if (input.consume('KeyP')) {
    screen = screen === 'paused' ? 'play' : 'paused';
    return;
  }
  if (screen === 'paused') return;
  if (screen === 'docked') {
    if (input.consume('Digit1')) buyUpgrade(world, 0);
    if (input.consume('Digit2')) buyUpgrade(world, 1);
    if (input.consume('Digit3')) buyUpgrade(world, 2);
    if (input.consume('KeyT')) tradeAtWaystation(world);
    if (input.consume('Space')) { screen = 'play'; world.dockedAt = null; dockGrace = 3; }
    drainEvents();
    return;
  }
  if (screen === 'play') {
    if (input.consume('KeyE')) startScan(world);
    if (input.consume('Space')) startHarvest(world);
    if (input.consume('KeyC')) burnCrystal(world);
    if (input.consume('KeyR')) restart();
  }
}

let last = performance.now();
let paints = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  handleKeys();
  const cam = drawWorld(ctx, world);
  handleClicks(cam);
  if (screen === 'play' && !scene) {
    updateWorld(world, input, dt);
    dockGrace = Math.max(0, dockGrace - dt);
    if (!world.won && !world.over && dockGrace <= 0 && tryDock(world)) {
      screen = 'docked';
    }
    if (world.won) screen = 'victory';
    if (world.over) screen = 'gameover';
  }
  audio.setThrust(screen === 'play' && world.ship.thrusting);
  drainEvents();
  drawHud(ctx, world, screen);
  input.endFrame();
  if (scene) {
    paints += 1;
    if (paints >= 2) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
