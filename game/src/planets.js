// planets.js — the fourteen worlds of the Atlas, their art and their yields.
import { makeRng } from './random.js';
import { WORLD_W, WORLD_H } from './config.js';

// kind drives the drawing in render.js; yields are {crystals, fruit, shards}.
export const PLANET_KINDS = [
  { kind: 'verdant', name: 'Mosslight', ring: 0,
    base: '#3fae6a', lite: '#8fe3a8', dark: '#1d6b3f',
    yields: { crystals: 0, fruit: 3, shards: 0 }, chart: 60,
    hazard: 'Pollen squalls tickle the sensors',
    note: 'The moss hums in B-flat. Pippa hummed back.' },
  { kind: 'ocean', name: 'Brinetail', ring: 0,
    base: '#2f7fd0', lite: '#7cc7ff', dark: '#174a80',
    yields: { crystals: 1, fruit: 2, shards: 0 }, chart: 65,
    hazard: 'Tidal swells nudge the hull',
    note: 'One endless ocean. The waves applauded politely.' },
  { kind: 'desert', name: 'Dunefable', ring: 0,
    base: '#e0a458', lite: '#ffd9a0', dark: '#9c6a2e',
    yields: { crystals: 1, fruit: 0, shards: 1 }, chart: 60,
    hazard: 'Sand glare hides the horizon',
    note: 'Every dune is a story. Most end with "...and then, more sand."' },
  { kind: 'frost', name: 'Pale Kettle', ring: 1,
    base: '#bfe6f5', lite: '#ffffff', dark: '#6fa8c4',
    yields: { crystals: 2, fruit: 0, shards: 0 }, chart: 80,
    hazard: 'Ice vents fog the canopy',
    note: 'It whistles when the wind boils. Tea is not served.' },
  { kind: 'ember', name: 'Cinderpost', ring: 1,
    base: '#c7502e', lite: '#ff9a5c', dark: '#6e2413',
    yields: { crystals: 3, fruit: 0, shards: 1 }, chart: 90,
    hazard: 'Lava plumes scorch careless hulls',
    note: 'The volcanoes post letters of fire. None are addressed to us.' },
];

PLANET_KINDS.push(
  { kind: 'crystal', name: 'Glass Orchard', ring: 1,
    base: '#8f7fe0', lite: '#d9c8ff', dark: '#4c3a94',
    yields: { crystals: 4, fruit: 0, shards: 1 }, chart: 95,
    hazard: 'Crystal shards glitter like warning lights',
    note: 'The trees ring when touched. Pippa now owns a tiny orchestra.' },
  { kind: 'mushroom', name: 'Sporehaven', ring: 1,
    base: '#c65f8e', lite: '#ffb3d1', dark: '#7a2f52',
    yields: { crystals: 0, fruit: 4, shards: 1 }, chart: 85,
    hazard: 'Spore clouds make the compass sneeze',
    note: 'A forest of umbrellas. It never rains. The umbrellas persist.' },
  { kind: 'gasgiant', name: 'Hula Prime', ring: 2,
    base: '#d98a4b', lite: '#ffd9a8', dark: '#8a4f22',
    yields: { crystals: 2, fruit: 1, shards: 2 }, chart: 120,
    hazard: 'Its gravity well grabs and will not let go',
    note: 'The rings hula-hoop forever. The planet pretends not to notice.' },
  { kind: 'ruin', name: 'The Inkwell Ruins', ring: 2,
    base: '#7d8aa5', lite: '#c9d4e8', dark: '#3c465c',
    yields: { crystals: 0, fruit: 0, shards: 3 }, chart: 130,
    hazard: 'Old statues judge your parking',
    note: 'Someone charted this sky long ago, then spilled the ink.' },
);

PLANET_KINDS.push(
  { kind: 'leviathan', name: 'Old Nap', ring: 2,
    base: '#4f9d8f', lite: '#a8e6d5', dark: '#26594f',
    yields: { crystals: 1, fruit: 3, shards: 2 }, chart: 125,
    hazard: 'The world breathes. Slowly. Stay polite',
    note: 'A sleeping leviathan the size of a moon. We charted quietly.' },
  { kind: 'reef', name: 'Gilded Reef', ring: 2,
    base: '#d9b23c', lite: '#ffe98a', dark: '#8a6d1c',
    yields: { crystals: 3, fruit: 2, shards: 2 }, chart: 135,
    hazard: 'Golden shoals flash like false beacons',
    note: 'Reefs of solid sunlight. The fish here wear sunglasses.' },
  { kind: 'clockwork', name: 'Ticktock Relic', ring: 3,
    base: '#a08b5a', lite: '#e8d5a8', dark: '#5c4c2a',
    yields: { crystals: 2, fruit: 0, shards: 4 }, chart: 150,
    hazard: 'Loose gears drift like slow shrapnel',
    note: 'A derelict world-clock, still ticking. It is five minutes fast.' },
  { kind: 'ruin', name: 'Sunken Observatory', ring: 3,
    base: '#6f87a8', lite: '#bcd2ee', dark: '#35465e',
    yields: { crystals: 1, fruit: 0, shards: 3 }, chart: 155,
    hazard: 'Its telescope still tracks passing ships',
    note: 'The astronomers left in a hurry. Their tea is still warm. Somehow.' },
  { kind: 'ruin', name: 'Paper Moon Archive', ring: 3,
    base: '#b8a888', lite: '#f0e6cc', dark: '#6b5f45',
    yields: { crystals: 0, fruit: 1, shards: 4 }, chart: 165,
    hazard: 'Paper storms shuffle the landing markers',
    note: 'A moon of folded maps. Unfolding it would take a lifetime.' },
);

// Worlds sit in rings around the Home Beacon: gentle near, rich at the rim.
export const HOME = { x: 620, y: 1600 };
const RING_RADIUS = [640, 1150, 1750, 2350];

export function makePlanets(seed) {
  const rng = makeRng(seed ^ 0x9e3779b9);
  const planets = [];
  const usedAngles = [];
  for (let i = 0; i < PLANET_KINDS.length; i++) {
    const def = PLANET_KINDS[i];
    let angle = rng.range(0, Math.PI * 2);
    for (let tries = 0; tries < 40; tries++) {
      const clash = usedAngles.some((u) => Math.abs(u.ring - def.ring) < 1 &&
        Math.abs(((u.angle - angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.55);
      if (!clash) break;
      angle = rng.range(0, Math.PI * 2);
    }
    usedAngles.push({ ring: def.ring, angle });
    const distC = RING_RADIUS[def.ring] + rng.range(-140, 140);
    const place = (a) => {
      let px = HOME.x + Math.cos(a) * distC;
      let py = HOME.y + Math.sin(a) * distC * 0.62;
      if (px < 280 || px > WORLD_W - 280) { a = Math.PI - a; px = HOME.x + Math.cos(a) * distC; }
      if (py < 260 || py > WORLD_H - 260) { a = -a; py = HOME.y + Math.sin(a) * distC * 0.62; px = HOME.x + Math.cos(a) * distC; }
      return {
        x: Math.min(WORLD_W - 280, Math.max(280, px)),
        y: Math.min(WORLD_H - 260, Math.max(260, py)),
      };
    };
    let spot = place(angle);
    for (let tries = 0; tries < 24; tries++) {
      const crowded = planets.some((q) => Math.hypot(q.x - spot.x, q.y - spot.y) < 330);
      if (!crowded) break;
      angle += 0.45;
      spot = place(angle);
    }
    const x = spot.x;
    const y = spot.y;
    const radius = def.kind === 'gasgiant' ? 96 : rng.int(46, 72);
    planets.push({
      id: i, kind: def.kind, name: def.name, x, y, radius,
      pullRadius: radius * (def.kind === 'gasgiant' ? 5.2 : 3.4),
      pullStrength: def.kind === 'gasgiant' ? 300 : 150,
      base: def.base, lite: def.lite, dark: def.dark,
      yields: { ...def.yields }, chart: def.chart,
      hazard: def.hazard, note: def.note,
      isRuin: def.kind === 'ruin',
      scanned: false, harvests: 0, pageTaken: false,
      pulse: rng.range(0, Math.PI * 2),
    });
  }
  return planets;
}
