// render.js — draws deep space, the fourteen worlds and the little Biscuit.
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, RULES, PALETTE } from './config.js';
import { makeRng, clamp } from './random.js';

const starLayers = [];
const nebulae = [];
(function seedSky() {
  const rng = makeRng(777001);
  for (let layer = 0; layer < 3; layer++) {
    const stars = [];
    for (let i = 0; i < 130; i++) {
      stars.push({
        x: rng.range(0, WORLD_W), y: rng.range(0, WORLD_H),
        r: rng.range(0.6, 1.8) + layer * 0.5, tw: rng.range(0, 6.28),
      });
    }
    starLayers.push({ factor: 0.25 + layer * 0.22, stars });
  }
  const tints = ['#2b3a7a', '#4a2a6e', '#14505e', '#5e2a4a', '#24406e'];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: rng.range(0, WORLD_W), y: rng.range(0, WORLD_H),
      r: rng.range(240, 520), tint: tints[i % tints.length],
    });
  }
})();

export function cameraFor(world) {
  const s = world.ship;
  const shakeX = world.shake > 0 ? (Math.random() - 0.5) * 14 * world.shake : 0;
  const shakeY = world.shake > 0 ? (Math.random() - 0.5) * 14 * world.shake : 0;
  return {
    x: clamp(s.x - VIEW_W / 2 + shakeX, 0, WORLD_W - VIEW_W),
    y: clamp(s.y - VIEW_H / 2 + shakeY, 0, WORLD_H - VIEW_H),
  };
}

export function drawWorld(ctx, world) {
  const cam = cameraFor(world);
  drawSpace(ctx, world, cam);
  drawCurrents(ctx, world, cam);
  drawBlackHole(ctx, world, cam);
  drawStorms(ctx, world, cam);
  for (const p of world.planets) drawPlanet(ctx, world, p, cam);
  drawRoute(ctx, world, cam);
  for (const st of world.stations) drawStation(ctx, world, st, cam);
  drawBelts(ctx, world, cam);
  drawTrailAndParticles(ctx, world, cam);
  drawShip(ctx, world, cam);
  drawScanRing(ctx, world, cam);
  if (world.staticT > 0) drawStatic(ctx);
  return cam;
}

function onScreen(x, y, cam, pad) {
  return x > cam.x - pad && x < cam.x + VIEW_W + pad &&
         y > cam.y - pad && y < cam.y + VIEW_H + pad;
}

function drawSpace(ctx, world, cam) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, '#060b1f');
  grad.addColorStop(0.55, '#0a1230');
  grad.addColorStop(1, '#05081a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const n of nebulae) {
    const x = n.x - cam.x * 0.45, y = n.y - cam.y * 0.45;
    const g = ctx.createRadialGradient(x, y, 0, x, y, n.r);
    g.addColorStop(0, n.tint + '55');
    g.addColorStop(1, n.tint + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const layer of starLayers) {
    for (const star of layer.stars) {
      const x = star.x - cam.x * layer.factor;
      const y = star.y - cam.y * layer.factor;
      if (x < -4 || x > VIEW_W + 4 || y < -4 || y > VIEW_H + 4) continue;
      const tw = 0.55 + 0.45 * Math.sin(world.time * 1.7 + star.tw);
      ctx.fillStyle = 'rgba(230,238,255,' + (0.35 + 0.6 * tw).toFixed(2) + ')';
      ctx.beginPath();
      ctx.arc(x, y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(120,150,220,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(-cam.x, -cam.y, WORLD_W, WORLD_H);
}

function drawCurrents(ctx, world, cam) {
  ctx.save();
  for (const c of world.currents) {
    const x1 = c.x1 - cam.x, y1 = c.y1 - cam.y;
    const x2 = c.x2 - cam.x, y2 = c.y2 - cam.y;
    ctx.strokeStyle = 'rgba(110,231,255,0.13)';
    ctx.lineWidth = c.width * 1.4;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.fillStyle = 'rgba(160,240,255,0.75)';
    for (let i = 0; i < 26; i++) {
      const t = ((i / 26) + world.time * 0.03) % 1;
      const wob = Math.sin(i * 2.4 + world.time) * c.width * 0.3;
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.hypot(dx, dy) || 1;
      const px = x1 + dx * t + (-dy / len) * wob;
      const py = y1 + dy * t + (dx / len) * wob;
      ctx.beginPath(); ctx.arc(px, py, 2.6, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

function drawBlackHole(ctx, world, cam) {
  const bh = world.blackHole;
  if (!onScreen(bh.x, bh.y, cam, 700)) return;
  const x = bh.x - cam.x, y = bh.y - cam.y;
  ctx.strokeStyle = 'rgba(180,120,255,0.16)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 10]);
  ctx.beginPath(); ctx.arc(x, y, bh.pullRadius, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  for (let ring = 3; ring >= 1; ring--) {
    ctx.strokeStyle = 'rgba(255,' + (170 - ring * 25) + ',90,' + (0.25 + ring * 0.12) + ')';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, bh.radius + ring * 16, world.time * (0.6 + ring * 0.2),
      world.time * (0.6 + ring * 0.2) + Math.PI * 1.5);
    ctx.stroke();
  }
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.arc(x, y, bh.radius, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#e8d5ff';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '600 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('The Quiet Maw', x, y + bh.radius + 66);
}

function drawStorms(ctx, world, cam) {
  for (const st of world.storms) {
    if (!onScreen(st.x, st.y, cam, st.r + 60)) continue;
    const x = st.x - cam.x, y = st.y - cam.y;
    const g = ctx.createRadialGradient(x, y, 0, x, y, st.r);
    g.addColorStop(0, 'rgba(255,230,120,0.20)');
    g.addColorStop(1, 'rgba(255,230,120,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, st.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,230,120,0.5)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) {
      const a = world.time * 1.4 + st.phase + i * 1.26;
      const r0 = st.r * (0.25 + 0.13 * i);
      ctx.beginPath();
      ctx.arc(x, y, r0, a, a + 1.1);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,240,170,0.8)';
    ctx.font = '600 12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('ION STORM', x, y - st.r - 8);
  }
}

function drawPlanet(ctx, world, p, cam) {
  if (!onScreen(p.x, p.y, cam, p.pullRadius + 80)) return;
  const x = p.x - cam.x, y = p.y - cam.y;
  const pulse = 1 + Math.sin(p.pulse) * 0.03;
  ctx.strokeStyle = 'rgba(150,180,240,0.10)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y, p.pullRadius, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = world.harvest && world.harvest.planetId === p.id
    ? 'rgba(123,224,163,0.95)' : 'rgba(255,209,102,0.4)';
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.arc(x, y, p.radius + RULES.orbitPad + RULES.orbitWidth / 2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  const glow = ctx.createRadialGradient(x, y, p.radius * 0.4, x, y, p.radius * 2.1);
  glow.addColorStop(0, (p.scanned ? p.base : '#5a6c8f') + '44');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, p.radius * 2.1, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  if (!p.scanned) {
    drawUnknown(ctx, p);
  } else {
    drawKnown(ctx, p, world.time);
  }
  ctx.restore();
  ctx.textAlign = 'center';
  if (p.scanned) {
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 15px "Trebuchet MS", sans-serif';
    ctx.fillText(p.name, x, y + p.radius + 24);
    if (p.isRuin && !p.pageTaken) {
      ctx.fillStyle = PALETTE.page;
      ctx.font = '700 12px "Trebuchet MS", sans-serif';
      ctx.fillText('ATLAS PAGE', x, y + p.radius + 41);
    }
  } else {
    ctx.fillStyle = PALETTE.faint;
    ctx.font = '700 13px "Trebuchet MS", sans-serif';
    ctx.fillText('uncharted', x, y + p.radius + 24);
  }
  if (world.selectedId === p.id) {
    ctx.strokeStyle = PALETTE.accent;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y, p.radius + 14, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawUnknown(ctx, p) {
  ctx.fillStyle = '#2c3a58';
  ctx.beginPath(); ctx.arc(0, 0, p.radius, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6f87b8';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#aebfe0';
  ctx.font = '800 ' + Math.round(p.radius * 0.9) + 'px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 0, 2);
  ctx.textBaseline = 'alphabetic';
}

function drawKnown(ctx, p, time) {
  const r = p.radius;
  const g = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r * 1.05);
  g.addColorStop(0, p.lite);
  g.addColorStop(0.55, p.base);
  g.addColorStop(1, p.dark);
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.clip();
  drawFeatures(ctx, p, time);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
  if (p.kind === 'gasgiant') {
    ctx.strokeStyle = '#ffd9a8';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(0, 4, r * 1.55, r * 0.42, -0.18, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,217,168,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 4, r * 1.8, r * 0.5, -0.18, 0, Math.PI * 2); ctx.stroke();
  }
  if (p.kind === 'ruin') {
    const blink = (Math.sin(time * 3) + 1) / 2;
    ctx.fillStyle = 'rgba(255,243,196,' + (0.35 + blink * 0.6).toFixed(2) + ')';
    ctx.beginPath(); ctx.arc(0, -r - 10, 4.5, 0, Math.PI * 2); ctx.fill();
  }
}

function blob(ctx, x, y, r, colour) {
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}

function drawFeatures(ctx, p, time) {
  const r = p.radius;
  switch (p.kind) {
    case 'verdant':
      blob(ctx, -r * 0.3, -r * 0.15, r * 0.42, p.dark);
      blob(ctx, r * 0.32, r * 0.22, r * 0.34, p.dark);
      blob(ctx, r * 0.05, -r * 0.45, r * 0.2, p.lite);
      break;
    case 'ocean':
      ctx.strokeStyle = p.lite; ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(0, i * r * 0.3, r * 0.75, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
      blob(ctx, r * 0.3, -r * 0.3, r * 0.18, '#e8d5a8');
      break;
    case 'desert':
      ctx.strokeStyle = p.dark; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(-r * 0.2, -r * 0.3 + i * r * 0.32, r * 0.55, 0.3, Math.PI * 0.9);
        ctx.stroke();
      }
      break;
    case 'frost':
      blob(ctx, 0, -r * 0.78, r * 0.4, '#ffffff');
      blob(ctx, -r * 0.4, r * 0.35, r * 0.22, p.lite);
      blob(ctx, r * 0.45, r * 0.1, r * 0.16, '#ffffff');
      break;
    default:
      drawFeaturesB(ctx, p, time);
  }
}

function drawFeaturesB(ctx, p, time) {
  const r = p.radius;
  switch (p.kind) {
    case 'ember':
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-r * 0.6, r * 0.2); ctx.lineTo(-r * 0.2, -r * 0.05);
      ctx.lineTo(r * 0.15, r * 0.3); ctx.lineTo(r * 0.55, -r * 0.1);
      ctx.stroke();
      blob(ctx, r * 0.25, -r * 0.4, r * 0.14, '#ffe98a');
      break;
    case 'crystal':
      ctx.fillStyle = p.lite;
      for (const [cx, cy, s] of [[-0.35, 0.1, 0.3], [0.05, -0.25, 0.42], [0.4, 0.3, 0.26]]) {
        ctx.beginPath();
        ctx.moveTo(cx * r, cy * r - s * r);
        ctx.lineTo(cx * r + s * r * 0.5, cy * r + s * r);
        ctx.lineTo(cx * r - s * r * 0.5, cy * r + s * r);
        ctx.closePath(); ctx.fill();
      }
      break;
    case 'mushroom':
      for (const [cx, cy, s] of [[-0.35, -0.1, 0.3], [0.2, -0.35, 0.38], [0.35, 0.3, 0.24]]) {
        ctx.fillStyle = '#fff0f6';
        ctx.fillRect(cx * r - 3, cy * r, 6, s * r);
        blob(ctx, cx * r, cy * r, s * r * 0.55, p.dark);
        blob(ctx, cx * r - s * r * 0.2, cy * r - s * r * 0.15, 3, '#fff');
      }
      break;
    case 'gasgiant':
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      for (let i = -2; i <= 2; i++) ctx.fillRect(-r, i * r * 0.3 - 4, r * 2, 8);
      blob(ctx, r * 0.25, r * 0.1, r * 0.16, '#c7502e');
      break;
    case 'ruin':
      ctx.fillStyle = p.lite;
      for (let i = -1; i <= 1; i++) ctx.fillRect(i * r * 0.34 - 4, -r * 0.3, 8, r * 0.55);
      ctx.fillRect(-r * 0.55, -r * 0.38, r * 1.1, 7);
      blob(ctx, 0, r * 0.35, r * 0.12, '#ffd166');
      break;
    case 'leviathan': {
      const blink = Math.sin(time * 0.4) > 0.92 ? 0.15 : 1;
      ctx.fillStyle = '#12332c';
      ctx.beginPath();
      ctx.ellipse(-r * 0.2, -r * 0.1, r * 0.16, r * 0.16 * blink, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = p.dark; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(r * 0.15, r * 0.15, r * 0.4, 0.2, 1.4); ctx.stroke();
      break;
    }
    case 'reef':
      ctx.strokeStyle = '#fff3a8'; ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(-r * 0.3 + i * r * 0.3, r * 0.25, r * 0.22, Math.PI, 0);
        ctx.stroke();
      }
      break;
    case 'clockwork':
      ctx.strokeStyle = p.dark; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + time * 0.2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45);
        ctx.lineTo(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62);
        ctx.stroke();
      }
      break;
    default:
      blob(ctx, 0, 0, r * 0.3, p.dark);
  }
}

function drawRoute(ctx, world, cam) {
  if (world.selectedId < 0) return;
  const p = world.planets[world.selectedId];
  const s = world.ship;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,209,102,0.75)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.lineDashOffset = -world.time * 30;
  ctx.beginPath();
  ctx.moveTo(s.x - cam.x, s.y - cam.y);
  ctx.lineTo(p.x - cam.x, p.y - cam.y);
  ctx.stroke();
  ctx.restore();
}

function drawStation(ctx, world, st, cam) {
  if (!onScreen(st.x, st.y, cam, 200)) return;
  const x = st.x - cam.x, y = st.y - cam.y;
  ctx.strokeStyle = st.kind === 'home' ? 'rgba(123,224,163,0.5)' : 'rgba(110,231,255,0.5)';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, RULES.dockRange, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(world.time * 0.25);
  ctx.fillStyle = st.kind === 'home' ? '#7be0a3' : '#6ee7ff';
  ctx.fillRect(-26, -5, 52, 10);
  ctx.fillRect(-5, -26, 10, 52);
  ctx.restore();
  ctx.fillStyle = '#eef3ff';
  ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = st.kind === 'home' ? '#1d6b3f' : '#174a80';
  ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
  const pulse = 0.5 + 0.5 * Math.sin(world.time * 2.4);
  ctx.strokeStyle = 'rgba(255,255,255,' + (0.2 + pulse * 0.4).toFixed(2) + ')';
  ctx.beginPath(); ctx.arc(x, y, 18 + pulse * 8, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '700 14px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(st.name, x, y + 44);
}

function drawBelts(ctx, world, cam) {
  for (const belt of world.belts) {
    if (!onScreen(belt.x, belt.y, cam, belt.r + 120)) continue;
    for (const rock of belt.rocks) {
      const x = rock.x - cam.x, y = rock.y - cam.y;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rock.rot);
      ctx.fillStyle = '#6b5a49';
      ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const rr = rock.r * (0.75 + ((i * 37) % 10) / 22);
        if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a7560';
      ctx.beginPath(); ctx.arc(-rock.r * 0.25, -rock.r * 0.2, rock.r * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }
}

function drawTrailAndParticles(ctx, world, cam) {
  for (const t of world.trail) {
    ctx.fillStyle = 'rgba(150,190,255,' + (t.life * 0.35).toFixed(2) + ')';
    ctx.beginPath();
    ctx.arc(t.x - cam.x, t.y - cam.y, 3 + t.life * 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of world.particles) {
    ctx.fillStyle = p.colour;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, world, cam) {
  const s = world.ship;
  const x = s.x - cam.x, y = s.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(s.angle + s.tilt);
  if (s.thrusting) {
    const flick = 14 + Math.random() * 12;
    const g = ctx.createLinearGradient(-14, 0, -14 - flick - 16, 0);
    g.addColorStop(0, 'rgba(255,230,150,0.95)');
    g.addColorStop(0.5, 'rgba(255,150,60,0.75)');
    g.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-13, -5);
    ctx.lineTo(-16 - flick, 0);
    ctx.lineTo(-13, 5);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#e8554d';
  ctx.beginPath();
  ctx.moveTo(-8, -4); ctx.lineTo(-18, -13); ctx.lineTo(-16, -2);
  ctx.closePath(); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8, 4); ctx.lineTo(-18, 13); ctx.lineTo(-16, 2);
  ctx.closePath(); ctx.fill();
  const body = ctx.createLinearGradient(0, -9, 0, 9);
  body.addColorStop(0, '#f5f8ff');
  body.addColorStop(0.55, '#c9d8f2');
  body.addColorStop(1, '#8fa8cc');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.quadraticCurveTo(8, -9, -8, -8);
  ctx.lineTo(-14, -4);
  ctx.lineTo(-14, 4);
  ctx.lineTo(-8, 8);
  ctx.quadraticCurveTo(8, 9, 20, 0);
  ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-3, -8, 5, 16);
  ctx.fillStyle = '#3a6ea8';
  ctx.beginPath(); ctx.ellipse(7, 0, 6, 4.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.ellipse(9, -1.4, 2.2, 1.4, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  if (s.fuel < 22 && Math.sin(world.time * 6) > 0) {
    ctx.fillStyle = PALETTE.bad;
    ctx.font = '800 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LOW FUEL', x, y - 30);
  }
}

function drawScanRing(ctx, world, cam) {
  if (world.scan) {
    const p = world.planets[world.scan.planetId];
    const t = world.scan.t / RULES.scanTime;
    const x = world.ship.x - cam.x, y = world.ship.y - cam.y;
    ctx.strokeStyle = 'rgba(110,231,255,' + (0.9 - t * 0.4).toFixed(2) + ')';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 20 + t * 330, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(110,231,255,0.35)';
    ctx.beginPath(); ctx.arc(x, y, 20 + t * 220, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(p.x - cam.x, p.y - cam.y);
    ctx.stroke();
  }
  if (world.harvest) {
    const p = world.planets[world.harvest.planetId];
    const t = world.harvest.t / RULES.harvestTime;
    const x = p.x - cam.x, y = p.y - cam.y;
    ctx.strokeStyle = 'rgba(123,224,163,0.9)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(x, y, p.radius + RULES.orbitPad + RULES.orbitWidth / 2,
      -Math.PI / 2, -Math.PI / 2 + t * Math.PI * 2);
    ctx.stroke();
  }
}

function drawStatic(ctx) {
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 90; i++) {
    ctx.fillRect(Math.random() * VIEW_W, Math.random() * VIEW_H,
      2 + Math.random() * 22, 1.6);
  }
}
