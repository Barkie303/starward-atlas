// world.js — ship physics, resources, hazards and the win/lose rules.
import { SHIP, RULES, WORLD_W, WORLD_H, UPGRADES } from './config.js';
import { makeRng, clamp, dist } from './random.js';
import { makePlanets, HOME } from './planets.js';

export function makeWorld(seed) {
  const rng = makeRng(seed ^ 0x51ab);
  const world = {
    time: 0, score: 0, events: [],
    ship: {
      x: HOME.x + 150, y: HOME.y, vx: 0, vy: 0, angle: 0,
      fuel: SHIP.startFuel, maxFuel: SHIP.startFuel, hull: SHIP.startHull,
      thrusting: false, reversing: false, tilt: 0, hitCooldown: 0,
    },
    cargo: { crystals: 1, fruit: 0, shards: 0, pages: 0 },
    upgrades: { tank: 0, scanner: 0, thruster: 0 },
    planets: makePlanets(seed),
    selectedId: -1,
    scan: null, harvest: null,
    log: [], card: null, cardT: 0,
    dockedAt: null, shake: 0, strandedT: 0,
    over: null, won: false, staticT: 0,
    particles: [], trail: [],
  };
  world.stations = [
    { id: 'home', name: 'Home Beacon', x: HOME.x, y: HOME.y, kind: 'home' },
    { id: 'way', name: 'Waystation Teacup', x: 3150, y: 1050, kind: 'way' },
  ];
  world.blackHole = { name: 'The Quiet Maw', x: 4180, y: 2620, radius: 54, pullRadius: 620 };
  world.currents = [
    { x1: 900, y1: 2350, x2: 3300, y2: 1900, width: 130, power: 150 },
    { x1: 1500, y1: 500, x2: 3900, y2: 950, width: 120, power: 140 },
  ];
  world.storms = [
    { x: 2350, y: 1500, r: 300, push: 90, phase: rng.range(0, 6) },
    { x: 3650, y: 2250, r: 260, push: 110, phase: rng.range(0, 6) },
  ];
  world.belts = makeBelts(rng);
  return world;
}

function makeBelts(rng) {
  const belts = [];
  const centres = [
    { x: 1900, y: 900, r: 420 }, { x: 2750, y: 2400, r: 480 }, { x: 3800, y: 1400, r: 400 },
  ];
  for (const c of centres) {
    const rocks = [];
    for (let i = 0; i < 16; i++) {
      const a = rng.range(0, Math.PI * 2);
      const d = c.r * rng.range(0.55, 1.05);
      rocks.push({
        x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d,
        r: rng.int(13, 30), spin: rng.range(-0.6, 0.6), rot: rng.range(0, 6),
        drift: rng.range(4, 12), phase: rng.range(0, 6),
      });
    }
    belts.push({ ...c, rocks });
  }
  return belts;
}

export function chartedCount(world) {
  return world.planets.filter((p) => p.scanned).length;
}
export function scanRange(world) {
  return RULES.scanRange + world.upgrades.scanner * 130;
}
export function thrustPower(world) {
  return SHIP.thrustAccel * (1 + world.upgrades.thruster * 0.28);
}
export function nearestPlanet(world, maxDist) {
  const s = world.ship;
  let best = null, bestD = maxDist;
  for (const p of world.planets) {
    const d = dist(s.x, s.y, p.x, p.y) - p.radius;
    if (d < bestD) { bestD = d; best = p; }
  }
  return best ? { planet: best, surfaceDist: bestD } : null;
}
export function fuelEstimate(world, planet) {
  const s = world.ship;
  return dist(s.x, s.y, planet.x, planet.y) * RULES.fuelPerPixel;
}

function emit(world, name) { world.events.push(name); }

function burst(world, x, y, colour, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.9, maxLife: 0.9, colour, size: 2 + Math.random() * 3,
    });
  }
}

function addLog(world, icon, text) {
  world.log.unshift({ icon, text, t: world.time });
  if (world.log.length > 14) world.log.pop();
}

export function startScan(world) {
  if (world.scan) return;
  const near = nearestPlanet(world, scanRange(world));
  if (!near) { emit(world, 'deny'); return; }
  world.scan = { planetId: near.planet.id, t: 0 };
  world.selectedId = near.planet.id;
  emit(world, 'scanStart');
}

function finishScan(world, planet) {
  const firstTime = !planet.scanned;
  planet.scanned = true;
  if (firstTime) {
    world.score += planet.chart;
    addLog(world, planet.isRuin ? 'page' : 'star',
      'Charted ' + planet.name + '  +' + planet.chart);
    world.card = { planet, t: 0 };
    burst(world, planet.x, planet.y, '#ffd166', 26, 130);
    emit(world, 'discovery');
    if (planet.isRuin && !planet.pageTaken) {
      planet.pageTaken = true;
      world.cargo.pages += 1;
      world.score += 150;
      addLog(world, 'page', 'Atlas Page recovered at ' + planet.name + '!');
    }
  } else {
    emit(world, 'ping');
  }
}

export function inOrbitRing(world, planet) {
  const s = world.ship;
  const d = dist(s.x, s.y, planet.x, planet.y);
  return d >= planet.radius + RULES.orbitPad - 14 &&
         d <= planet.radius + RULES.orbitPad + RULES.orbitWidth;
}

export function startHarvest(world) {
  if (world.harvest) return;
  const near = nearestPlanet(world, 400);
  if (!near || !near.planet.scanned || !inOrbitRing(world, near.planet)) {
    emit(world, 'deny');
    return;
  }
  world.harvest = { planetId: near.planet.id, t: 0 };
  world.selectedId = near.planet.id;
  emit(world, 'harvestStart');
}

function finishHarvest(world, planet) {
  const fade = Math.max(0, 2 - planet.harvests);
  const gain = {
    crystals: Math.max(planet.yields.crystals > 0 ? 1 : 0, planet.yields.crystals - planet.harvests),
    fruit: Math.max(planet.yields.fruit > 0 ? 1 : 0, planet.yields.fruit - planet.harvests),
    shards: Math.max(planet.yields.shards > 0 ? 1 : 0, planet.yields.shards - planet.harvests),
  };
  planet.harvests += 1;
  world.cargo.crystals += gain.crystals;
  world.cargo.fruit += gain.fruit;
  world.cargo.shards += gain.shards;
  const pts = (gain.crystals + gain.fruit) * 8 + gain.shards * 14;
  world.score += pts;
  const bits = [];
  if (gain.crystals) bits.push('+' + gain.crystals + ' crystals');
  if (gain.fruit) bits.push('+' + gain.fruit + ' starfruit');
  if (gain.shards) bits.push('+' + gain.shards + ' shards');
  addLog(world, 'gem', planet.name + ': ' + (bits.join(', ') || 'a quiet orbit'));
  burst(world, planet.x, planet.y, '#7be0a3', 18, 100);
  emit(world, 'harvestDone');
  void fade;
}

export function burnCrystal(world) {
  const s = world.ship;
  if (world.cargo.crystals <= 0 || s.fuel >= s.maxFuel - 1) { emit(world, 'deny'); return; }
  world.cargo.crystals -= 1;
  s.fuel = Math.min(s.maxFuel, s.fuel + RULES.crystalFuel);
  addLog(world, 'gem', 'Burned a Fuel Crystal  +' + RULES.crystalFuel + ' fuel');
  emit(world, 'refuel');
}

export function tryDock(world) {
  const s = world.ship;
  const speed = Math.hypot(s.vx, s.vy);
  for (const st of world.stations) {
    if (dist(s.x, s.y, st.x, st.y) < RULES.dockRange && speed < RULES.dockSpeed) {
      world.dockedAt = st;
      s.vx = 0; s.vy = 0;
      if (st.kind === 'home') {
        s.fuel = s.maxFuel; s.hull = SHIP.startHull;
        addLog(world, 'home', 'Home Beacon: tanks full, hull patched');
      }
      emit(world, 'dock');
      return true;
    }
  }
  return false;
}

export function buyUpgrade(world, index) {
  const up = UPGRADES[index];
  if (!up || world.cargo.shards < up.cost) { emit(world, 'deny'); return; }
  world.cargo.shards -= up.cost;
  world.upgrades[up.key] += 1;
  if (up.key === 'tank') {
    world.ship.maxFuel += 40;
    world.ship.fuel = world.ship.maxFuel;
  }
  addLog(world, 'gem', 'Installed: ' + up.name);
  emit(world, 'upgrade');
}

export function tradeAtWaystation(world) {
  if (!world.dockedAt || world.dockedAt.kind !== 'way') return;
  if (world.cargo.shards < RULES.tradeShards) { emit(world, 'deny'); return; }
  world.cargo.shards -= RULES.tradeShards;
  world.ship.fuel = Math.min(world.ship.maxFuel, world.ship.fuel + RULES.tradeFuel);
  addLog(world, 'home', 'Traded shards for +' + RULES.tradeFuel + ' fuel');
  emit(world, 'refuel');
}

function segmentDistance(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1, dy = y2 - y1;
  const len2 = dx * dx + dy * dy || 1;
  let t = ((px - x1) * dx + (py - y1) * dy) / len2;
  t = clamp(t, 0, 1);
  return { d: dist(px, py, x1 + dx * t, y1 + dy * t), t, dx: dx / Math.sqrt(len2), dy: dy / Math.sqrt(len2) };
}

function applyForces(world, dt) {
  const s = world.ship;
  for (const p of world.planets) {
    const d = dist(s.x, s.y, p.x, p.y);
    if (d < p.pullRadius && d > p.radius + 6) {
      const pull = p.pullStrength * (1 - d / p.pullRadius) + 18;
      s.vx += ((p.x - s.x) / d) * pull * dt;
      s.vy += ((p.y - s.y) / d) * pull * dt;
    }
  }
  const bh = world.blackHole;
  const bd = dist(s.x, s.y, bh.x, bh.y);
  if (bd < bh.pullRadius && bd > 4) {
    const pull = 520 * (1 - bd / bh.pullRadius) + 60;
    s.vx += ((bh.x - s.x) / bd) * pull * dt;
    s.vy += ((bh.y - s.y) / bd) * pull * dt;
    if (bd < bh.radius + SHIP.radius) {
      s.hull -= 30 * dt;
      world.shake = Math.max(world.shake, 0.35);
    }
  }
  for (const c of world.currents) {
    const seg = segmentDistance(s.x, s.y, c.x1, c.y1, c.x2, c.y2);
    if (seg.d < c.width) {
      s.vx += seg.dx * c.power * dt;
      s.vy += seg.dy * c.power * dt;
    }
  }
  for (const st of world.storms) {
    const d = dist(s.x, s.y, st.x, st.y);
    if (d < st.r) {
      const a = world.time * 0.7 + st.phase;
      s.vx += Math.cos(a) * st.push * dt;
      s.vy += Math.sin(a) * st.push * dt;
      world.staticT = 0.12;
    }
  }
}

function collide(world, dt) {
  const s = world.ship;
  s.hitCooldown = Math.max(0, s.hitCooldown - dt);
  for (const belt of world.belts) {
    for (const rock of belt.rocks) {
      rock.rot += rock.spin * dt;
      rock.x += Math.cos(world.time * 0.11 + rock.phase) * rock.drift * dt;
      rock.y += Math.sin(world.time * 0.09 + rock.phase) * rock.drift * dt;
      const d = dist(s.x, s.y, rock.x, rock.y);
      if (d < rock.r + SHIP.radius && s.hitCooldown <= 0) {
        const nx = (s.x - rock.x) / (d || 1);
        const ny = (s.y - rock.y) / (d || 1);
        const dot = s.vx * nx + s.vy * ny;
        s.vx -= 1.7 * dot * nx;
        s.vy -= 1.7 * dot * ny;
        s.x = rock.x + nx * (rock.r + SHIP.radius + 2);
        s.y = rock.y + ny * (rock.r + SHIP.radius + 2);
        s.hull -= RULES.asteroidDamage;
        s.hitCooldown = RULES.asteroidCooldown;
        world.shake = 0.5;
        burst(world, s.x, s.y, '#ff9a5c', 12, 110);
        emit(world, 'impact');
      }
    }
  }
  for (const p of world.planets) {
    const d = dist(s.x, s.y, p.x, p.y);
    const minD = p.radius + SHIP.radius;
    if (d < minD) {
      const nx = (s.x - p.x) / (d || 1);
      const ny = (s.y - p.y) / (d || 1);
      s.x = p.x + nx * minD;
      s.y = p.y + ny * minD;
      const dot = s.vx * nx + s.vy * ny;
      if (dot < 0) { s.vx -= 1.4 * dot * nx; s.vy -= 1.4 * dot * ny; }
      if (Math.abs(dot) > 120 && s.hitCooldown <= 0) {
        s.hull -= 5;
        s.hitCooldown = RULES.asteroidCooldown;
        world.shake = 0.4;
        emit(world, 'impact');
      }
    }
  }
}

export function updateWorld(world, input, dt) {
  if (world.over) return;
  world.time += dt;
  const s = world.ship;
  if (input.left) s.angle -= SHIP.turnRate * dt;
  if (input.right) s.angle += SHIP.turnRate * dt;
  s.thrusting = !!(input.thrust && s.fuel > 0);
  s.reversing = !!(input.brake && s.fuel > 0);
  if (s.thrusting) {
    const power = thrustPower(world);
    s.vx += Math.cos(s.angle) * power * dt;
    s.vy += Math.sin(s.angle) * power * dt;
    s.fuel = Math.max(0, s.fuel - SHIP.fuelBurn * dt);
    spawnPlume(world);
  }
  if (input.brake) {
    const damp = Math.exp(-SHIP.brakeDamp * dt);
    s.vx *= damp; s.vy *= damp;
    if (s.fuel > 0) {
      s.vx -= Math.cos(s.angle) * SHIP.reverseAccel * dt;
      s.vy -= Math.sin(s.angle) * SHIP.reverseAccel * dt;
      s.fuel = Math.max(0, s.fuel - SHIP.reverseBurn * dt);
    }
  }
  const drift = Math.exp(-SHIP.driftDamp * dt);
  s.vx *= drift; s.vy *= drift;
  applyForces(world, dt);
  const speed = Math.hypot(s.vx, s.vy);
  if (speed > SHIP.maxSpeed) {
    s.vx *= SHIP.maxSpeed / speed;
    s.vy *= SHIP.maxSpeed / speed;
  }
  s.x = clamp(s.x + s.vx * dt, 30, WORLD_W - 30);
  s.y = clamp(s.y + s.vy * dt, 30, WORLD_H - 30);
  s.tilt += ((input.left ? -0.14 : input.right ? 0.14 : 0) - s.tilt) * Math.min(1, dt * 8);
  world.trail.push({ x: s.x, y: s.y, life: 0.5 });
  if (world.trail.length > 60) world.trail.shift();
  collide(world, dt);
  updateScanHarvest(world, dt);
  updateFx(world, dt);
  checkEnd(world, dt);
}

function spawnPlume(world) {
  const s = world.ship;
  for (let i = 0; i < 3; i++) {
    const back = s.angle + Math.PI + (Math.random() - 0.5) * 0.5;
    world.particles.push({
      x: s.x - Math.cos(s.angle) * 16, y: s.y - Math.sin(s.angle) * 16,
      vx: Math.cos(back) * (90 + Math.random() * 90) + s.vx * 0.3,
      vy: Math.sin(back) * (90 + Math.random() * 90) + s.vy * 0.3,
      life: 0.35 + Math.random() * 0.2, maxLife: 0.55,
      colour: Math.random() < 0.5 ? '#ffb703' : '#ff7b54', size: 3 + Math.random() * 3,
    });
  }
}

function updateScanHarvest(world, dt) {
  if (world.scan) {
    const planet = world.planets[world.scan.planetId];
    const d = dist(world.ship.x, world.ship.y, planet.x, planet.y) - planet.radius;
    if (d > scanRange(world) + 90) {
      world.scan = null;
      addLog(world, 'star', 'Scan lost — drifted out of range');
    } else {
      world.scan.t += dt;
      if (world.scan.t >= RULES.scanTime) {
        world.scan = null;
        finishScan(world, planet);
      }
    }
  }
  if (world.harvest) {
    const planet = world.planets[world.harvest.planetId];
    if (!inOrbitRing(world, planet)) {
      world.harvest = null;
      addLog(world, 'gem', 'Harvest interrupted — stay in the ring');
    } else {
      world.harvest.t += dt;
      if (world.harvest.t >= RULES.harvestTime) {
        world.harvest = null;
        finishHarvest(world, planet);
      }
    }
  }
}

function updateFx(world, dt) {
  world.shake = Math.max(0, world.shake - dt * 1.6);
  world.staticT = Math.max(0, world.staticT - dt);
  if (world.card) {
    world.card.t += dt;
    if (world.card.t > 5.5) world.card = null;
  }
  for (const p of world.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  for (const t of world.trail) t.life -= dt;
  world.trail = world.trail.filter((t) => t.life > 0);
  for (const planet of world.planets) planet.pulse += dt * 1.6;
}

function checkEnd(world, dt) {
  const s = world.ship;
  if (s.hull <= 0) {
    s.hull = 0;
    world.over = 'The Biscuit came apart like a stale cracker.';
    emit(world, 'gameover');
    return;
  }
  const homeDist = dist(s.x, s.y, world.stations[0].x, world.stations[0].y);
  const wayDist = dist(s.x, s.y, world.stations[1].x, world.stations[1].y);
  const speed = Math.hypot(s.vx, s.vy);
  if (s.fuel <= 0 && speed < 10 && Math.min(homeDist, wayDist) > 320) {
    world.strandedT += dt;
    if (world.strandedT >= RULES.strandedGrace) {
      world.over = 'Out of fuel and drifting. The stars keep the map now.';
      emit(world, 'gameover');
      return;
    }
  } else {
    world.strandedT = 0;
  }
  if (chartedCount(world) >= RULES.chartGoal && world.cargo.pages >= RULES.pageGoal &&
      homeDist < RULES.dockRange + 40 && speed < RULES.dockSpeed + 30) {
    world.won = true;
    world.score += 400 + Math.round(s.hull) * 2 + Math.round(s.fuel);
    emit(world, 'victory');
  }
}

export function hintFor(world) {
  const s = world.ship;
  if (world.scan) return 'Scanning… hold position, let the ping do the gossiping.';
  if (world.harvest) return 'Harvesting… stay inside the glowing orbit ring.';
  const near = nearestPlanet(world, scanRange(world));
  if (near && !near.planet.scanned) return 'Uncharted world nearby — press E or SCAN to chart it.';
  if (near && near.planet.scanned && inOrbitRing(world, near.planet)) {
    return 'In the harvest ring — press Space or HARVEST.';
  }
  if (s.fuel < 22 && world.cargo.crystals > 0) return 'Low fuel — press C to burn a Fuel Crystal.';
  if (s.fuel < 22) return 'Low fuel — limp to a station, or ride a solar-wind current.';
  if (world.cargo.pages >= RULES.pageGoal && chartedCount(world) >= RULES.chartGoal) {
    return 'The Atlas is complete — bring it home to the Home Beacon!';
  }
  if (world.selectedId >= 0) return 'Course set. Mind the gravity wells — slingshots are free speed.';
  return 'Click a planet to set course, or fly with W A S D. Chart 8 worlds, find 3 Atlas Pages.';
}
