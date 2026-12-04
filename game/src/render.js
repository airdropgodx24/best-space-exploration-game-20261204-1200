// Canvas rendering: starfield, planets as places, the skiff, scan rings.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, COLORS, SCAN_RANGE } from './config.js';
import { fuelToReach } from './ship.js';

export function cameraFor(ship) {
  const x = Math.max(0, Math.min(WORLD_W - VIEW_W, ship.x - VIEW_W / 2));
  const y = Math.max(0, Math.min(WORLD_H - VIEW_H, ship.y - VIEW_H / 2));
  return { x, y };
}

export function drawWorld(ctx, state, t) {
  const { sector, ship } = state;
  const cam = cameraFor(ship);
  ctx.fillStyle = COLORS.space;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  for (const n of sector.nebulae) {
    const x = n.x - cam.x;
    const y = n.y - cam.y;
    if (x < -n.r || y < -n.r || x > VIEW_W + n.r || y > VIEW_H + n.r) continue;
    const g = ctx.createRadialGradient(x, y, 0, x, y, n.r);
    g.addColorStop(0, n.hue);
    g.addColorStop(1, 'rgba(3,6,15,0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, n.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  for (const s of sector.stars) {
    const x = s.x - cam.x * 0.92;
    const y = s.y - cam.y * 0.92;
    if (x < -4 || y < -4 || x > VIEW_W + 4 || y > VIEW_H + 4) continue;
    ctx.globalAlpha = 0.45 + 0.4 * Math.sin(t * 1.7 + s.tw);
    ctx.fillStyle = COLORS.star;
    ctx.fillRect(x, y, s.s, s.s);
  }
  ctx.globalAlpha = 1;
  drawChartGrid(ctx, cam);
  drawHome(ctx, sector.home, cam, t);
  for (const site of sector.sites) drawSite(ctx, site, cam, t, state);
  drawRoute(ctx, state, cam);
  drawScanRing(ctx, state, cam, t);
  drawExhaust(ctx, ship, cam);
  drawShip(ctx, ship, cam);
  drawVelocity(ctx, ship, cam);
  return cam;
}

function drawChartGrid(ctx, cam) {
  ctx.strokeStyle = 'rgba(63,217,192,0.07)';
  ctx.lineWidth = 1;
  const step = 260;
  const x0 = Math.floor(cam.x / step) * step;
  const y0 = Math.floor(cam.y / step) * step;
  for (let x = x0; x < cam.x + VIEW_W + step; x += step) {
    ctx.beginPath(); ctx.moveTo(x - cam.x, 0); ctx.lineTo(x - cam.x, VIEW_H); ctx.stroke();
  }
  for (let y = y0; y < cam.y + VIEW_H + step; y += step) {
    ctx.beginPath(); ctx.moveTo(0, y - cam.y); ctx.lineTo(VIEW_W, y - cam.y); ctx.stroke();
  }
}

function drawHome(ctx, home, cam, t) {
  const x = home.x - cam.x;
  const y = home.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = COLORS.brass;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 20, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = t * 0.3 + (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * 20, Math.sin(a) * 20);
    ctx.lineTo(Math.cos(a) * 44, Math.sin(a) * 44);
    ctx.stroke();
  }
  ctx.fillStyle = COLORS.brass;
  ctx.beginPath(); ctx.arc(0, 0, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  label(ctx, home.name + ' · HOME', x, y - 52, COLORS.brass, 15);
}

function drawSite(ctx, site, cam, t, state) {
  const x = site.x - cam.x;
  const y = site.y - cam.y;
  if (x < -120 || y < -120 || x > VIEW_W + 120 || y > VIEW_H + 120) return;
  const r = site.r;
  ctx.save();
  ctx.translate(x, y);
  if (site.kind === 'ringed') {
    ctx.strokeStyle = site.band;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.ellipse(0, 0, r * 1.9, r * 0.55, -0.35, 0, Math.PI * 2); ctx.stroke();
  }
  if (site.kind === 'comet') {
    const g = ctx.createLinearGradient(0, 0, -r * 4, -r * 1.4);
    g.addColorStop(0, 'rgba(191,233,255,0.75)');
    g.addColorStop(1, 'rgba(191,233,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.7); ctx.lineTo(-r * 4, -r * 1.6); ctx.lineTo(-r * 4, -r * 0.2); ctx.lineTo(0, r * 0.7);
    ctx.closePath(); ctx.fill();
  }
  const grad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
  grad.addColorStop(0, site.band);
  grad.addColorStop(1, site.body);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  if (site.kind === 'gas-giant') {
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = site.band;
    for (const off of [-0.45, -0.1, 0.3]) ctx.fillRect(-r, off * r, r * 2, r * 0.18);
    ctx.globalAlpha = 1;
  }
  if (site.kind === 'crater-moon') {
    ctx.fillStyle = 'rgba(60,75,100,0.55)';
    for (const c of [[-0.3, -0.2, 0.22], [0.25, 0.15, 0.3], [0.05, -0.45, 0.16]]) {
      ctx.beginPath(); ctx.arc(c[0] * r, c[1] * r, c[2] * r, 0, Math.PI * 2); ctx.fill();
    }
  }
  if (site.kind === 'crystal') {
    ctx.fillStyle = 'rgba(238,220,255,0.9)';
    for (const c of [[-0.4, 0.2], [0, -0.35], [0.4, 0.25]]) {
      ctx.beginPath();
      ctx.moveTo(c[0] * r, c[1] * r - r * 0.55);
      ctx.lineTo(c[0] * r + r * 0.22, c[1] * r + r * 0.3);
      ctx.lineTo(c[0] * r - r * 0.22, c[1] * r + r * 0.3);
      ctx.closePath(); ctx.fill();
    }
  }
  if (site.kind === 'derelict' || site.kind === 'relay') {
    ctx.strokeStyle = 'rgba(20,24,32,0.7)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-r * 0.7, r * 0.4); ctx.lineTo(r * 0.7, -r * 0.4); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-r * 0.5, -r * 0.5); ctx.lineTo(r * 0.2, r * 0.6); ctx.stroke();
  }
  if (site.kind === 'ice-vent') {
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + site.spin;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3);
      ctx.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15);
      ctx.stroke();
    }
  }
  ctx.restore();
  const tag = site.logged ? '✓ ' + site.name : site.scanned ? site.name + ' · ' + site.find.label : site.name + ' · unscanned';
  label(ctx, tag, x, y - r - 14, site.logged ? COLORS.good : site.scanned ? COLORS.teal : COLORS.muted, 14);
  if (state.selected === site) {
    ctx.strokeStyle = COLORS.brass;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(x, y, r + 12 + Math.sin(t * 4) * 2, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawRoute(ctx, state, cam) {
  const sel = state.selected;
  if (!sel || sel.logged) return;
  const sx = state.ship.x - cam.x;
  const sy = state.ship.y - cam.y;
  const tx = sel.x - cam.x;
  const ty = sel.y - cam.y;
  const cost = fuelToReach(state.ship.x, state.ship.y, sel.x, sel.y);
  const homeCost = fuelToReach(sel.x, sel.y, state.sector.home.x, state.sector.home.y);
  const canReturn = state.fuel - cost >= homeCost;
  ctx.strokeStyle = canReturn ? 'rgba(217,164,65,0.85)' : 'rgba(255,107,94,0.9)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 7]);
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.setLineDash([]);
  const mx = (sx + tx) / 2;
  const my = (sy + ty) / 2;
  label(ctx, 'route ≈ ' + cost.toFixed(0) + ' fuel' + (canReturn ? '' : ' · NO RETURN'), mx, my - 10, canReturn ? COLORS.brass : COLORS.danger, 14);
}

function drawScanRing(ctx, state, cam, t) {
  if (!state.scanTarget) return;
  const x = state.ship.x - cam.x;
  const y = state.ship.y - cam.y;
  const prog = state.scanProgress;
  ctx.strokeStyle = 'rgba(63,217,192,0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x, y, SCAN_RANGE, 0, Math.PI * 2); ctx.stroke();
  if (prog > 0) {
    ctx.strokeStyle = COLORS.teal;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 30 + prog * (SCAN_RANGE - 30), 0, Math.PI * 2); ctx.stroke();
    const tx = state.scanTarget.x - cam.x;
    const ty = state.scanTarget.y - cam.y;
    ctx.strokeStyle = 'rgba(63,217,192,0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty); ctx.stroke();
    label(ctx, 'SCANNING ' + state.scanTarget.name + ' ' + Math.round(prog * 100) + '%', x, y - 56, COLORS.teal, 16);
  } else {
    label(ctx, 'HOLD E TO SCAN ' + state.scanTarget.name, x, y - 56, COLORS.teal, 15);
  }
}

function drawExhaust(ctx, ship, cam) {
  for (const p of ship.exhaust) {
    ctx.globalAlpha = Math.max(0, p.life * 1.6);
    ctx.fillStyle = '#ffb84d';
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Arrow-with-sail silhouette: a survey skiff with a chart sail.
function drawShip(ctx, ship, cam) {
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flame = 16 + Math.random() * 10;
    const g = ctx.createLinearGradient(-14, 0, -14 - flame, 0);
    g.addColorStop(0, '#ffe9a8');
    g.addColorStop(1, 'rgba(255,120,40,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-14, -5); ctx.lineTo(-14 - flame, 0); ctx.lineTo(-14, 5);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#e8f1ff';
  ctx.beginPath();
  ctx.moveTo(22, 0); ctx.lineTo(-12, -11); ctx.lineTo(-7, 0); ctx.lineTo(-12, 11);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = COLORS.teal;
  ctx.beginPath();
  ctx.moveTo(2, -3); ctx.lineTo(-16, -20); ctx.lineTo(-8, -2);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = COLORS.brass;
  ctx.beginPath(); ctx.arc(4, 0, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#24344d';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(22, 0); ctx.lineTo(-12, -11); ctx.lineTo(-7, 0); ctx.lineTo(-12, 11);
  ctx.closePath(); ctx.stroke();
  ctx.restore();
}

function drawVelocity(ctx, ship, cam) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed < 12) return;
  const x = ship.x - cam.x;
  const y = ship.y - cam.y;
  ctx.strokeStyle = 'rgba(234,243,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + ship.vx * 0.45, y + ship.vy * 0.45);
  ctx.stroke();
}

export function label(ctx, text, x, y, color, size) {
  ctx.font = '600 ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(3,6,15,0.72)';
  const w = ctx.measureText(text).width;
  ctx.fillRect(x - w / 2 - 5, y - size - 3, w + 10, size + 8);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.textAlign = 'left';
}
