// HUD: the cartographer's chart table — gauges, minimap, discovery log.

import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, COLORS, CHART_QUOTA } from './config.js';
import { fuelToReach, speedOf } from './ship.js';
import { formatClock } from './survey.js';

export function drawHud(ctx, state) {
  drawTopBar(ctx, state);
  drawLogPanel(ctx, state);
  drawMinimap(ctx, state);
  drawCard(ctx, state);
  drawBanner(ctx, state);
  drawControlsHint(ctx, state);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.panel;
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function drawTopBar(ctx, state) {
  panel(ctx, 12, 12, 640, 86);
  ctx.fillStyle = COLORS.brass;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('DRIFTWARD CARTOGRAPHER', 26, 40);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText('Chart ' + CHART_QUOTA + ' sites, then bring the chart home to Port Lumen', 26, 60);
  gauge(ctx, 26, 66, 270, 15, state.fuel / 100, COLORS.fuel, 'FUEL ' + Math.round(state.fuel));
  const reserve = fuelToReach(state.ship.x, state.ship.y, state.sector.home.x, state.sector.home.y);
  const rx = 26 + 270 * Math.min(1, reserve / 100);
  ctx.fillStyle = state.fuel < reserve ? COLORS.danger : COLORS.ink;
  ctx.fillRect(rx - 1, 62, 2, 22);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('▲ return reserve ' + Math.round(reserve), 26, 94);
  panel(ctx, 664, 12, 604, 86);
  stat(ctx, 682, 42, 'CHARTED', state.charted + ' / ' + CHART_QUOTA, COLORS.teal);
  stat(ctx, 822, 42, 'CARGO', String(state.cargo), COLORS.cargo);
  stat(ctx, 942, 42, 'SPEED', Math.round(speedOf(state.ship)) + ' u/s', COLORS.ink);
  stat(ctx, 1072, 42, 'MISSION', formatClock(state.clock), COLORS.ink);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '12px system-ui, sans-serif';
  const sel = state.selected;
  ctx.fillText(sel ? 'Selected: ' + sel.name + ' (' + sel.label + ')' : 'Click a planet to plot a route', 682, 82);
}

function stat(ctx, x, y, name, value, color) {
  ctx.fillStyle = COLORS.muted;
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText(name, x, y - 14);
  ctx.fillStyle = color;
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText(value, x, y + 10);
}

function gauge(ctx, x, y, w, h, frac, color, text) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = frac < 0.22 ? COLORS.danger : color;
  ctx.fillRect(x, y, w * Math.max(0, Math.min(1, frac)), h);
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = COLORS.ink;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText(text, x + 6, y + h - 4);
}

function drawLogPanel(ctx, state) {
  const x = 12;
  const y = VIEW_H - 196;
  panel(ctx, x, y, 430, 184);
  ctx.fillStyle = COLORS.brass;
  ctx.font = '700 14px system-ui, sans-serif';
  ctx.fillText('DISCOVERY LOG', x + 14, y + 24);
  ctx.font = '13px system-ui, sans-serif';
  const lines = state.log.slice(-7);
  lines.forEach((entry, i) => {
    ctx.fillStyle = COLORS.muted;
    ctx.fillText(formatClock(entry.t), x + 14, y + 48 + i * 18);
    ctx.fillStyle = COLORS.ink;
    ctx.fillText(entry.line, x + 62, y + 48 + i * 18);
  });
  if (lines.length === 0) {
    ctx.fillStyle = COLORS.muted;
    ctx.fillText('Nothing charted yet. Fly to a planet and scan it.', x + 14, y + 52);
  }
}

function drawMinimap(ctx, state) {
  const w = 300;
  const h = 196;
  const x = VIEW_W - w - 12;
  const y = VIEW_H - h - 12;
  panel(ctx, x, y, w, h);
  ctx.fillStyle = COLORS.brass;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('SECTOR CHART', x + 12, y + 20);
  const mx = x + 12;
  const my = y + 28;
  const mw = w - 24;
  const mh = h - 40;
  ctx.fillStyle = 'rgba(10,24,48,0.9)';
  ctx.fillRect(mx, my, mw, mh);
  const px = (wx) => mx + (wx / WORLD_W) * mw;
  const py = (wy) => my + (wy / WORLD_H) * mh;
  for (const s of state.sector.sites) {
    ctx.fillStyle = s.logged ? COLORS.good : s.scanned ? COLORS.teal : '#5f7ea8';
    ctx.beginPath();
    ctx.arc(px(s.x), py(s.y), s.logged ? 4 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.brass;
  ctx.beginPath(); ctx.arc(px(state.sector.home.x), py(state.sector.home.y), 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(px(state.ship.x), py(state.ship.y), 4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COLORS.brass;
  ctx.beginPath(); ctx.arc(px(state.ship.x), py(state.ship.y), 7, 0, Math.PI * 2); ctx.stroke();
}

function drawCard(ctx, state) {
  if (!state.card || state.clock > state.card.until) return;
  const s = state.card.site;
  const w = 360;
  const x = VIEW_W - w - 12;
  const y = 110;
  panel(ctx, x, y, w, 118);
  ctx.fillStyle = COLORS.teal;
  ctx.font = '700 18px system-ui, sans-serif';
  ctx.fillText(s.name + ' — ' + s.label, x + 16, y + 30);
  ctx.fillStyle = COLORS.ink;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText('Find: ' + s.find.label, x + 16, y + 56);
  ctx.fillText(s.find.note, x + 16, y + 78);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(s.logged ? 'Logged in the chart ✓' : 'Fly close to log it (+' + s.find.cargo + ' cargo)', x + 16, y + 102);
}

function drawBanner(ctx, state) {
  if (!state.banner || state.clock > state.banner.until) return;
  const w = 560;
  const x = (VIEW_W - w) / 2;
  const y = 118;
  panel(ctx, x, y, w, 64);
  ctx.fillStyle = COLORS.good;
  ctx.font = '700 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(state.banner.text, VIEW_W / 2, y + 28);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '14px system-ui, sans-serif';
  ctx.fillText(state.banner.sub, VIEW_W / 2, y + 50);
  ctx.textAlign = 'left';
}

function drawControlsHint(ctx, state) {
  if (state.phase !== 'playing') return;
  ctx.fillStyle = 'rgba(3,6,15,0.65)';
  ctx.fillRect(452, VIEW_H - 34, 540, 24);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD thrust · hold E scan · click planet = route · P pause · drift is free', 722, VIEW_H - 17);
  ctx.textAlign = 'left';
}
