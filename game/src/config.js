// config.js — every tuning number and colour for Starward Atlas lives here.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 4600;
export const WORLD_H = 3200;
export const SEED = 20261204;

export const SHIP = {
  radius: 14,
  turnRate: 2.7,          // radians per second
  thrustAccel: 270,       // px per second squared
  reverseAccel: 120,
  brakeDamp: 1.6,         // velocity damping while braking
  driftDamp: 0.06,        // gentle space drag so drift stays visible
  maxSpeed: 460,
  fuelBurn: 5.2,          // fuel per second of thrust
  reverseBurn: 2.4,
  startFuel: 100,
  startHull: 100,
};

export const RULES = {
  scanRange: 350,
  scanTime: 1.2,
  harvestTime: 2.0,
  orbitPad: 46,           // harvest ring starts this far past the surface
  orbitWidth: 110,        // and is this wide
  dockRange: 120,
  dockSpeed: 55,
  crystalFuel: 26,        // fuel restored by one Fuel Crystal
  tradeShards: 2,         // Waystation trade: shards in...
  tradeFuel: 38,          // ...fuel out
  asteroidDamage: 8,
  asteroidCooldown: 0.8,
  strandedGrace: 3.0,
  fuelPerPixel: 0.0155,   // route estimate: fuel per pixel of distance
  chartGoal: 8,
  pageGoal: 3,
};

export const UPGRADES = [
  { key: 'tank',     name: 'Bigger Tank',      cost: 3, blurb: '+40 max fuel, filled free' },
  { key: 'scanner',  name: 'Longer Scanner',   cost: 2, blurb: '+130 scan range' },
  { key: 'thruster', name: 'Stronger Thrusters', cost: 3, blurb: '+28% thrust power' },
];

export const PALETTE = {
  ink: '#eef3ff',
  dim: '#9fb2d8',
  faint: '#5f74a3',
  panel: 'rgba(10, 18, 38, 0.82)',
  panelEdge: '#3d5a8f',
  accent: '#ffd166',
  good: '#7be0a3',
  bad: '#ff7b7b',
  fuel: '#ffb703',
  hull: '#6ee7ff',
  crystal: '#c39bff',
  fruit: '#ff9ecb',
  shard: '#ffe9a8',
  page: '#fff3c4',
};

export const FONT = {
  big: '700 30px "Trebuchet MS", Verdana, sans-serif',
  title: '800 64px "Trebuchet MS", Verdana, sans-serif',
  mid: '700 19px "Trebuchet MS", Verdana, sans-serif',
  small: '600 14px "Trebuchet MS", Verdana, sans-serif',
  tiny: '600 12px "Trebuchet MS", Verdana, sans-serif',
};

// On-screen buttons: hud.js draws them, input.js hit-tests them.
export const BUTTONS = {
  scan:    { x: 24,  y: 648, w: 132, h: 50, label: 'SCAN  [E]' },
  harvest: { x: 168, y: 648, w: 200, h: 50, label: 'HARVEST  [Space]' },
};

export const LAYOUT = {
  topBarH: 66,
  panelX: 1024,
  panelW: 240,
  logY: 78,
  logH: 216,
  mapY: 306,
  mapH: 176,
  cardX: 24,
  cardY: 478,
  cardW: 330,
  cardH: 156,
  hintY: 712,
};
