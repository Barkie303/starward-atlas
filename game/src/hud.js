// hud.js — resource figures, discovery log, Star Atlas minimap and panels.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, PALETTE, FONT, BUTTONS, LAYOUT, RULES, UPGRADES } from './config.js';
import { fmtTime, dist } from './random.js';
import { chartedCount, fuelEstimate, hintFor } from './world.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 10);
  ctx.fill(); ctx.stroke();
}

function bar(ctx, x, y, w, frac, colour) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath(); ctx.roundRect(x, y, w, 13, 6); ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, w * Math.min(1, frac)), 13, 6);
  ctx.fill();
}

function stat(ctx, x, y, label, value, colour) {
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = FONT.tiny;
  ctx.fillText(label, x, y);
  ctx.fillStyle = colour;
  ctx.font = FONT.big;
  ctx.fillText(value, x, y + 27);
}

export function drawHud(ctx, world, screen) {
  drawTopBar(ctx, world);
  drawLog(ctx, world);
  drawMinimap(ctx, world);
  drawTargetCard(ctx, world);
  drawButtons(ctx, world);
  drawHint(ctx, world);
  if (world.card) drawDiscoveryCard(ctx, world);
  if (world.strandedT > 0.4) drawStrandedWarning(ctx, world);
  if (screen === 'title') drawTitle(ctx, world);
  if (screen === 'paused') drawPaused(ctx);
  if (screen === 'docked') drawDocked(ctx, world);
  if (screen === 'victory') drawVictory(ctx, world);
  if (screen === 'gameover') drawGameOver(ctx, world);
}

function drawTopBar(ctx, world) {
  const s = world.ship;
  panel(ctx, 10, 8, VIEW_W - 20, LAYOUT.topBarH - 6);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = FONT.tiny;
  ctx.fillText('FUEL', 24, 24);
  bar(ctx, 24, 29, 170, s.fuel / s.maxFuel,
    s.fuel < 22 && Math.sin(world.time * 6) > 0 ? PALETTE.bad : PALETTE.fuel);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = FONT.big;
  ctx.fillText(String(Math.ceil(s.fuel)), 202, 44);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = FONT.tiny;
  ctx.fillText('HULL', 268, 24);
  bar(ctx, 268, 29, 130, s.hull / 100, s.hull < 30 ? PALETTE.bad : PALETTE.hull);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = FONT.big;
  ctx.fillText(String(Math.ceil(s.hull)), 406, 44);
  stat(ctx, 468, 24, 'CRYSTALS [C]', String(world.cargo.crystals), PALETTE.crystal);
  stat(ctx, 592, 24, 'STARFRUIT', String(world.cargo.fruit), PALETTE.fruit);
  stat(ctx, 692, 24, 'RELIC SHARDS', String(world.cargo.shards), PALETTE.shard);
  stat(ctx, 812, 24, 'ATLAS PAGES', world.cargo.pages + '/' + RULES.pageGoal, PALETTE.page);
  stat(ctx, 922, 24, 'CHARTED', chartedCount(world) + '/' + RULES.chartGoal, PALETTE.good);
  stat(ctx, 1014, 24, 'SOL ' + (Math.floor(world.time / 60) + 1), fmtTime(world.time), PALETTE.ink);
  stat(ctx, 1118, 24, 'SCORE', String(world.score), PALETTE.accent);
}

const ICONS = { star: '★', page: '▤', gem: '◆', home: '⌂' };

function drawLog(ctx, world) {
  panel(ctx, LAYOUT.panelX, LAYOUT.logY, LAYOUT.panelW, LAYOUT.logH);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = FONT.mid;
  ctx.fillText('Discovery Log', LAYOUT.panelX + 12, LAYOUT.logY + 24);
  ctx.font = FONT.tiny;
  const rows = world.log.slice(0, 6);
  if (rows.length === 0) {
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText('Nothing charted yet.', LAYOUT.panelX + 12, LAYOUT.logY + 52);
    ctx.fillText('The sky is full of secrets.', LAYOUT.panelX + 12, LAYOUT.logY + 70);
  }
  rows.forEach((entry, i) => {
    const y = LAYOUT.logY + 50 + i * 27;
    if (i === 0) {
      ctx.fillStyle = 'rgba(255,209,102,0.14)';
      ctx.beginPath();
      ctx.roundRect(LAYOUT.panelX + 6, y - 14, LAYOUT.panelW - 12, 22, 6);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText(ICONS[entry.icon] || '★', LAYOUT.panelX + 12, y);
    ctx.fillStyle = i === 0 ? PALETTE.ink : PALETTE.dim;
    const text = entry.text.length > 34 ? entry.text.slice(0, 33) + '…' : entry.text;
    ctx.fillText(text, LAYOUT.panelX + 30, y);
  });
}

function drawMinimap(ctx, world) {
  const x = LAYOUT.panelX, y = LAYOUT.mapY, w = LAYOUT.panelW, h = LAYOUT.mapH;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = FONT.mid;
  ctx.fillText('Star Atlas', x + 12, y + 22);
  const mx = x + 10, my = y + 30, mw = w - 20, mh = h - 40;
  ctx.fillStyle = 'rgba(6,12,30,0.9)';
  ctx.fillRect(mx, my, mw, mh);
  const px = (wx) => mx + (wx / WORLD_W) * mw;
  const py = (wy) => my + (wy / WORLD_H) * mh;
  ctx.strokeStyle = 'rgba(110,231,255,0.35)';
  ctx.lineWidth = 3;
  for (const c of world.currents) {
    ctx.beginPath(); ctx.moveTo(px(c.x1), py(c.y1)); ctx.lineTo(px(c.x2), py(c.y2)); ctx.stroke();
  }
  ctx.fillStyle = '#b48cff';
  ctx.beginPath(); ctx.arc(px(world.blackHole.x), py(world.blackHole.y), 4, 0, Math.PI * 2); ctx.fill();
  if (world.selectedId >= 0) {
    const p = world.planets[world.selectedId];
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(px(world.ship.x), py(world.ship.y));
    ctx.lineTo(px(p.x), py(p.y));
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const p of world.planets) {
    if (p.scanned) {
      ctx.fillStyle = p.base;
      ctx.beginPath(); ctx.arc(px(p.x), py(p.y), 4.4, 0, Math.PI * 2); ctx.fill();
      if (p.isRuin && !p.pageTaken) {
        ctx.strokeStyle = PALETTE.page;
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(px(p.x), py(p.y), 7, 0, Math.PI * 2); ctx.stroke();
      }
    } else {
      ctx.fillStyle = '#7d8aa5';
      ctx.font = '700 10px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('?', px(p.x), py(p.y) + 3);
    }
  }
  for (const st of world.stations) {
    ctx.fillStyle = st.kind === 'home' ? PALETTE.good : PALETTE.hull;
    ctx.font = '700 12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⌂', px(st.x), py(st.y) + 4);
  }
  const blink = Math.sin(world.time * 5) > -0.2;
  if (blink) {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(px(world.ship.x), py(world.ship.y), 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = PALETTE.accent;
    ctx.beginPath(); ctx.arc(px(world.ship.x), py(world.ship.y), 6, 0, Math.PI * 2); ctx.stroke();
  }
}

function wrap(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function drawTargetCard(ctx, world) {
  if (world.selectedId < 0) return;
  const p = world.planets[world.selectedId];
  const s = world.ship;
  const x = LAYOUT.cardX, y = LAYOUT.cardY, w = LAYOUT.cardW, h = LAYOUT.cardH;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  const d = Math.round(dist(s.x, s.y, p.x, p.y));
  const est = fuelEstimate(world, p);
  const reachable = est <= s.fuel;
  ctx.fillStyle = p.scanned ? p.lite : PALETTE.dim;
  ctx.font = FONT.mid;
  ctx.fillText(p.scanned ? p.name : 'Uncharted world', x + 14, y + 26);
  ctx.font = FONT.small;
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText('Distance: ' + d + ' px', x + 14, y + 50);
  ctx.fillStyle = reachable ? PALETTE.good : PALETTE.bad;
  ctx.fillText('Fuel to reach: ~' + Math.ceil(est) + '  (' +
    (reachable ? 'reachable' : 'RISKY — refuel first') + ')', x + 14, y + 72);
  ctx.fillStyle = PALETTE.dim;
  if (p.scanned) {
    const yields = [];
    if (p.yields.crystals) yields.push(p.yields.crystals + ' crystals');
    if (p.yields.fruit) yields.push(p.yields.fruit + ' starfruit');
    if (p.yields.shards) yields.push(p.yields.shards + ' shards');
    ctx.fillText('Yields: ' + (yields.join(', ') || 'quiet orbit'), x + 14, y + 94);
    ctx.fillText('Chart value: ' + p.chart + ' pts', x + 14, y + 114);
    const lines = wrap(ctx, 'Hazard: ' + p.hazard, w - 28);
    lines.slice(0, 1).forEach((line, i) => ctx.fillText(line, x + 14, y + 134 + i * 16));
  } else {
    ctx.fillText('Scan it to learn its name and yields.', x + 14, y + 94);
    ctx.fillText('Unknown worlds hide the best stories.', x + 14, y + 114);
  }
}

function drawButtons(ctx, world) {
  for (const [name, b] of Object.entries(BUTTONS)) {
    const active = (name === 'scan' && world.scan) || (name === 'harvest' && world.harvest);
    ctx.fillStyle = active ? 'rgba(123,224,163,0.3)' : 'rgba(20,36,70,0.88)';
    ctx.strokeStyle = active ? PALETTE.good : PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PALETTE.ink;
    ctx.font = FONT.mid;
    ctx.textAlign = 'center';
    ctx.fillText(b.label, b.x + b.w / 2, b.y + 31);
  }
}

function drawHint(ctx, world) {
  ctx.textAlign = 'center';
  ctx.font = FONT.small;
  const text = hintFor(world);
  const w = ctx.measureText(text).width + 36;
  ctx.fillStyle = 'rgba(6,12,30,0.75)';
  ctx.beginPath();
  ctx.roundRect(VIEW_W / 2 - w / 2, LAYOUT.hintY - 18, w, 24, 8);
  ctx.fill();
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(text, VIEW_W / 2, LAYOUT.hintY);
}

function drawDiscoveryCard(ctx, world) {
  const card = world.card;
  const p = card.planet;
  const slide = Math.min(1, card.t * 3);
  const fade = card.t > 4.6 ? Math.max(0, (5.5 - card.t) / 0.9) : 1;
  const w = 420, h = 132;
  const x = VIEW_W / 2 - w / 2;
  const y = 84 - (1 - slide) * 60;
  ctx.save();
  ctx.globalAlpha = fade;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = p.base;
  ctx.beginPath(); ctx.arc(x + 52, y + 52, 30, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = p.lite;
  ctx.beginPath(); ctx.arc(x + 42, y + 42, 12, 0, Math.PI * 2); ctx.fill();
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = FONT.tiny;
  ctx.fillText(p.isRuin ? 'ATLAS PAGE RECOVERED' : 'NEW WORLD CHARTED', x + 96, y + 28);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = FONT.mid;
  ctx.fillText(p.name + '  +' + p.chart + ' pts', x + 96, y + 52);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = FONT.small;
  wrap(ctx, p.note, w - 112).slice(0, 2).forEach((line, i) => {
    ctx.fillText(line, x + 96, y + 74 + i * 17);
  });
  const yields = [];
  if (p.yields.crystals) yields.push(p.yields.crystals + ' crystals');
  if (p.yields.fruit) yields.push(p.yields.fruit + ' starfruit');
  if (p.yields.shards) yields.push(p.yields.shards + ' shards');
  ctx.fillStyle = PALETTE.good;
  ctx.fillText('Harvest: ' + (yields.join(', ') || 'a quiet orbit'), x + 96, y + 112);
  ctx.restore();
}

function drawStrandedWarning(ctx, world) {
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.bad;
  ctx.font = FONT.mid;
  ctx.fillText('DRIFTING WITHOUT FUEL — burn a crystal [C] or ride a current!',
    VIEW_W / 2, 110);
}

function dimScreen(ctx, alpha) {
  ctx.fillStyle = 'rgba(3,6,18,' + alpha + ')';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

function drawTitle(ctx, world) {
  dimScreen(ctx, 0.55);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = FONT.title;
  ctx.fillText('STARWARD ATLAS', VIEW_W / 2, 170);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = FONT.mid;
  ctx.fillText('Pippa the cartographer and her scout ship Biscuit', VIEW_W / 2, 208);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = FONT.small;
  const lines = [
    'Chart 8 worlds. Recover 3 Atlas Pages from ancient ruins.',
    'Bring the finished map home to the Home Beacon.',
    '',
    'Fly: W thrust · A/D turn · S brake · drift is real, plan your stops',
    'E scan · Space harvest in the orbit ring · C burn a Fuel Crystal',
    'Click a planet to set course · slow down near a station to dock',
    'P pause · M mute · ride solar winds and slingshot gravity for free speed',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 258 + i * 24));
  drawTitleShip(ctx, world);
  ctx.fillStyle = Math.sin(world.time * 3) > 0 ? PALETTE.good : PALETTE.dim;
  ctx.font = FONT.mid;
  ctx.fillText('Press Space or click to launch', VIEW_W / 2, 560);
}

function drawTitleShip(ctx, world) {
  ctx.save();
  ctx.translate(VIEW_W / 2, 470);
  ctx.rotate(Math.sin(world.time * 0.8) * 0.08);
  ctx.scale(2.6, 2.6);
  ctx.fillStyle = '#e8554d';
  ctx.beginPath(); ctx.moveTo(-8, -4); ctx.lineTo(-18, -13); ctx.lineTo(-16, -2); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-8, 4); ctx.lineTo(-18, 13); ctx.lineTo(-16, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#eef3ff';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.quadraticCurveTo(8, -9, -8, -8);
  ctx.lineTo(-14, -4); ctx.lineTo(-14, 4); ctx.lineTo(-8, 8);
  ctx.quadraticCurveTo(8, 9, 20, 0);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-3, -8, 5, 16);
  ctx.fillStyle = '#3a6ea8';
  ctx.beginPath(); ctx.ellipse(7, 0, 6, 4.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPaused(ctx) {
  dimScreen(ctx, 0.6);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = FONT.title;
  ctx.fillText('PAUSED', VIEW_W / 2, 330);
  ctx.font = FONT.mid;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('The Biscuit idles. Press P to fly on.', VIEW_W / 2, 375);
}

function drawDocked(ctx, world) {
  dimScreen(ctx, 0.45);
  const st = world.dockedAt;
  const w = 560, h = 380;
  const x = VIEW_W / 2 - w / 2, y = VIEW_H / 2 - h / 2;
  panel(ctx, x, y, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = FONT.big;
  ctx.fillText('Docked — ' + (st ? st.name : ''), VIEW_W / 2, y + 46);
  ctx.font = FONT.small;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText(st && st.kind === 'home'
    ? 'Fuel and hull restored, free of charge. The kettle is on.'
    : 'The Teacup trades fairly and pours strong tea.', VIEW_W / 2, y + 72);
  ctx.textAlign = 'left';
  ctx.font = FONT.mid;
  UPGRADES.forEach((up, i) => {
    const yy = y + 116 + i * 56;
    const afford = world.cargo.shards >= up.cost;
    ctx.fillStyle = afford ? PALETTE.ink : PALETTE.faint;
    ctx.fillText('[' + (i + 1) + '] ' + up.name + ' — ' + up.cost + ' shards' +
      (world.upgrades[up.key] ? '  (lvl ' + world.upgrades[up.key] + ')' : ''), x + 40, yy);
    ctx.font = FONT.small;
    ctx.fillStyle = PALETTE.dim;
    ctx.fillText(up.blurb, x + 66, yy + 20);
    ctx.font = FONT.mid;
  });
  ctx.fillStyle = PALETTE.ink;
  if (st && st.kind === 'way') {
    ctx.fillText('[T] Trade ' + RULES.tradeShards + ' shards → +' + RULES.tradeFuel + ' fuel', x + 40, y + 296);
  }
  ctx.font = FONT.small;
  ctx.fillStyle = PALETTE.dim;
  ctx.fillText('Shards aboard: ' + world.cargo.shards + '    Fuel: ' +
    Math.ceil(world.ship.fuel) + '/' + world.ship.maxFuel, x + 40, y + 326);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.good;
  ctx.font = FONT.mid;
  ctx.fillText('Press Space or click to undock', VIEW_W / 2, y + 356);
}

function drawVictory(ctx, world) {
  dimScreen(ctx, 0.74);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.accent;
  ctx.font = '800 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('THE ATLAS IS COMPLETE', VIEW_W / 2 - 60, 140);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = FONT.mid;
  ctx.fillText('Pippa brings the map home. The Home Beacon rings its little bell.', VIEW_W / 2, 178);
  const charted = world.planets.filter((p) => p.scanned);
  const chartPts = charted.reduce((sum, p) => sum + p.chart, 0);
  ctx.font = FONT.small;
  ctx.fillStyle = PALETTE.dim;
  const rows = [
    'Worlds charted: ' + charted.length + '  (' + chartPts + ' pts)',
    'Atlas Pages: ' + world.cargo.pages + '  (' + world.cargo.pages * 150 + ' pts)',
    'Cargo: ' + world.cargo.crystals + ' crystals · ' + world.cargo.fruit +
      ' starfruit · ' + world.cargo.shards + ' shards',
    'Voyage time: ' + fmtTime(world.time) + '  ·  Hull left: ' + Math.ceil(world.ship.hull),
  ];
  rows.forEach((row, i) => ctx.fillText(row, VIEW_W / 2, 216 + i * 22));
  ctx.fillStyle = PALETTE.accent;
  ctx.font = FONT.big;
  ctx.fillText('FINAL SCORE  ' + world.score, VIEW_W / 2, 330);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = FONT.mid;
  ctx.fillText('The completed atlas:', VIEW_W / 2, 372);
  ctx.font = FONT.small;
  ctx.fillStyle = PALETTE.dim;
  charted.forEach((p, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    ctx.textAlign = col === 0 ? 'right' : 'left';
    ctx.fillText((p.isRuin ? '▤ ' : '★ ') + p.name,
      VIEW_W / 2 + (col === 0 ? -24 : 24), 398 + row * 20);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.good;
  ctx.font = FONT.mid;
  ctx.fillText('Press Space or R to chart a new sky', VIEW_W / 2, 640);
}

function drawGameOver(ctx, world) {
  dimScreen(ctx, 0.66);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.bad;
  ctx.font = FONT.title;
  ctx.fillText('VOYAGE LOST', VIEW_W / 2, 250);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = FONT.mid;
  ctx.fillText(world.over || 'The map ends here.', VIEW_W / 2, 300);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = FONT.small;
  ctx.fillText('Charted ' + chartedCount(world) + ' worlds · ' + world.cargo.pages +
    ' Atlas Pages · Score ' + world.score, VIEW_W / 2, 336);
  ctx.fillStyle = PALETTE.good;
  ctx.font = FONT.mid;
  ctx.fillText('Press Space or R to try again', VIEW_W / 2, 400);
}
