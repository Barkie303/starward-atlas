// shots.js — stages honest, simulated play for the entry screenshots.
import { updateWorld } from './world.js';

export function shotScene() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}

function chart(world, planet) {
  planet.scanned = true;
  if (planet.isRuin) planet.pageTaken = true;
}

function fakeLog(world) {
  world.log = [
    { icon: 'star', text: 'Charted Hula Prime  +120', t: 0 },
    { icon: 'gem', text: 'Glass Orchard: +4 crystals, +1 shards', t: 0 },
    { icon: 'page', text: 'Atlas Page recovered at The Inkwell Ruins!', t: 0 },
    { icon: 'star', text: 'Charted The Inkwell Ruins  +130', t: 0 },
    { icon: 'gem', text: 'Mosslight: +3 starfruit', t: 0 },
    { icon: 'star', text: 'Charted Mosslight  +60', t: 0 },
  ];
}

function thrustStep(world, frames) {
  const input = { left: false, right: false, thrust: true, brake: false };
  for (let i = 0; i < frames; i++) updateWorld(world, input, 1 / 30);
  world.ship.thrusting = true;
}

export function stageShot(world, scene) {
  const byKind = (kind, nth) =>
    world.planets.filter((p) => p.kind === kind)[nth || 0];
  if (scene === 'cover') {
    const ruin = byKind('ruin', 0);
    [byKind('verdant'), byKind('crystal'), byKind('mushroom'), ruin, byKind('ocean')]
      .forEach((p) => chart(world, p));
    world.cargo = { crystals: 5, fruit: 6, shards: 4, pages: 1 };
    world.score = 742;
    fakeLog(world);
    world.ship.x = 1490;
    world.ship.y = 1630;
    world.ship.angle = -0.32;
    world.selectedId = ruin.id;
    world.time = 214;
    thrustStep(world, 22);
    world.ship.fuel = 68;
    world.ship.hull = 92;
  } else if (scene === 'scan') {
    const ruin = byKind('ruin', 0);
    [byKind('verdant'), byKind('frost'), byKind('crystal'), ruin].forEach((p) => chart(world, p));
    world.cargo = { crystals: 3, fruit: 2, shards: 5, pages: 1 };
    world.score = 616;
    fakeLog(world);
    world.ship.x = ruin.x - 235;
    world.ship.y = ruin.y + 35;
    world.ship.angle = 0.1;
    world.ship.fuel = 54;
    world.selectedId = ruin.id;
    world.time = 322;
    thrustStep(world, 6);
    world.ship.fuel = 54;
    world.ship.hull = 100;
    world.scan = { planetId: ruin.id, t: 0.62 };
    world.card = { planet: ruin, t: 0.5 };
  } else if (scene === 'atlas') {
    world.planets.slice(0, 10).forEach((p) => chart(world, p));
    world.cargo = { crystals: 4, fruit: 5, shards: 6, pages: 2 };
    world.score = 1098;
    world.upgrades.scanner = 1;
    fakeLog(world);
    const way = world.stations[1];
    world.ship.x = way.x + 40;
    world.ship.y = way.y + 30;
    world.ship.fuel = 41;
    world.dockedAt = way;
    world.selectedId = byKind('ruin', 2).id;
    world.time = 405;
    return 'docked';
  } else if (scene === 'victory') {
    world.planets.slice(0, 11).forEach((p) => chart(world, p));
    world.cargo = { crystals: 6, fruit: 8, shards: 3, pages: 3 };
    world.score = 2214;
    fakeLog(world);
    const home = world.stations[0];
    world.ship.x = home.x + 60;
    world.ship.y = home.y;
    world.ship.hull = 84;
    world.ship.fuel = 37;
    world.won = true;
    world.time = 618;
    return 'victory';
  }
  return 'play';
}
