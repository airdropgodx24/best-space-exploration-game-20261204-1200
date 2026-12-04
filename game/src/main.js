// Boot, game loop and screens: title, playing, pause, debrief.

import { VIEW_W, VIEW_H, START_FUEL, CHART_QUOTA, COLORS } from './config.js';
import { makeSector, dist } from './sector.js';
import { makeShip, stepShip } from './ship.js';
import { stepSurvey, pushLog, formatClock } from './survey.js';
import { makeInput, clearTransient } from './input.js';
import { makeAudio } from './audio.js';
import { drawWorld, cameraFor } from './render.js';
import { drawHud } from './hud.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const audio = makeAudio();

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7) || 7;
const shot = params.get('shot') || '';

function newGame(seedValue) {
  const sector = makeSector(seedValue);
  const state = {
    phase: 'title',
    outcome: null,
    sector,
    ship: makeShip(sector.home),
    fuel: START_FUEL,
    cargo: 0,
    charted: 0,
    log: [],
    clock: 0,
    selected: null,
    scanTarget: null,
    scanProgress: 0,
    card: null,
    banner: null,
    seed: seedValue,
    lowFuelWarned: 0,
  };
  pushLog(state, 'Left Port Lumen. Chart ' + CHART_QUOTA + ' sites and come home.');
  return state;
}

let state = newGame(seed);
window.__game = state;

const hooks = {
  onScan(site) { audio.scanPing(); setStatus('Scanned ' + site.name + ': ' + site.find.label); },
  onFind(site) { audio.findChime(); setStatus('Found ' + site.find.label + ' at ' + site.name); },
  onEnd(won) { if (won) audio.win(); else audio.lose(); setStatus(won ? 'Chart complete' : 'Stranded'); },
};

function setStatus(text) { statusEl.textContent = text; }

const input = makeInput(canvas, {
  onConfirm() {
    audio.unlock();
    if (state.phase === 'title') startPlay();
    else if (state.phase === 'debrief') restart();
    else if (state.phase === 'paused') state.phase = 'playing';
  },
  onPause() {
    if (state.phase === 'playing') state.phase = 'paused';
    else if (state.phase === 'paused') state.phase = 'playing';
  },
  onRestart() { if (state.phase === 'debrief' || state.phase === 'paused') restart(); },
  onClick(p) {
    audio.unlock();
    if (state.phase === 'title') { startPlay(); return; }
    if (state.phase === 'debrief') { restart(); return; }
    if (state.phase !== 'playing') return;
    const cam = cameraFor(state.ship);
    const wx = p.x + cam.x;
    const wy = p.y + cam.y;
    let best = null;
    let bestD = 90;
    for (const s of state.sector.sites) {
      const d = dist(wx, wy, s.x, s.y);
      if (d < bestD) { bestD = d; best = s; }
    }
    if (best) { state.selected = best; audio.click(); setStatus('Route plotted to ' + best.name); }
  },
});

function startPlay() {
  state.phase = 'playing';
  audio.click();
  setStatus('Charting the sector');
}

function restart() {
  const nextSeed = state.seed + 1;
  state = newGame(nextSeed);
  window.__game = state;
  state.phase = 'playing';
  setStatus('New sector, seed ' + nextSeed);
}

export function stepGame(dt, inputOverride) {
  const inp = inputOverride || input;
  if (!inputOverride && input.mouseDown && state.scanTarget) inp.scan = true;
  state.clock += dt;
  stepShip(state.ship, inp, dt, state);
  stepSurvey(state, dt, inp, hooks);
  if (state.fuel < 22 && state.fuel > 0 && state.clock - state.lowFuelWarned > 8) {
    state.lowFuelWarned = state.clock;
    audio.alarm();
    pushLog(state, 'Low fuel — mind the return reserve.');
  }
}

if (shot) {
  stageShot(state, shot, stepGame, startPlay);
  window.__game = state;
}

let last = performance.now();
let framesAfterStage = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (state.phase === 'playing') stepGame(dt);
  audio.setThrust(state.phase === 'playing' && state.ship.thrusting);
  drawWorld(ctx, state, now / 1000);
  if (state.phase === 'playing' || state.phase === 'paused') drawHud(ctx, state);
  if (state.phase === 'title') drawTitle(ctx);
  if (state.phase === 'paused') drawPaused(ctx);
  if (state.phase === 'debrief') drawDebrief(ctx);
  clearTransient(input);
  if (shot && !window.__shotReady) {
    framesAfterStage++;
    if (framesAfterStage >= 4) window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function overlayBox(w, h) {
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = 'rgba(5,10,24,0.9)';
  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 12);
  ctx.fill();
  ctx.stroke();
  return { x, y };
}

function drawTitle(c) {
  const { x, y } = overlayBox(720, 430);
  c.textAlign = 'center';
  c.fillStyle = COLORS.brass;
  c.font = '700 44px system-ui, sans-serif';
  c.fillText('DRIFTWARD', VIEW_W / 2, y + 78);
  c.fillText('CARTOGRAPHER', VIEW_W / 2, y + 128);
  c.fillStyle = COLORS.ink;
  c.font = '17px system-ui, sans-serif';
  c.fillText('Pilot a survey skiff through an unmapped sector.', VIEW_W / 2, y + 172);
  c.fillText('Thrust and drift between planets. Scan them, log what you find,', VIEW_W / 2, y + 198);
  c.fillText('and bring the chart home before the fuel runs out.', VIEW_W / 2, y + 224);
  c.fillStyle = COLORS.teal;
  c.font = '600 16px system-ui, sans-serif';
  c.fillText('WASD / arrows — thrust    ·    hold E — scan    ·    click a planet — plot route', VIEW_W / 2, y + 272);
  c.fillText('P — pause    ·    drifting is free, thrust burns fuel', VIEW_W / 2, y + 300);
  c.fillStyle = COLORS.muted;
  c.font = '14px system-ui, sans-serif';
  c.fillText('Goal: chart ' + CHART_QUOTA + ' sites, then return to Port Lumen. Watch the return reserve.', VIEW_W / 2, y + 336);
  c.fillStyle = COLORS.good;
  c.font = '700 20px system-ui, sans-serif';
  c.fillText('Press ENTER or click to launch', VIEW_W / 2, y + 384);
  c.textAlign = 'left';
  void x;
}

function drawPaused(c) {
  const { y } = overlayBox(460, 220);
  c.textAlign = 'center';
  c.fillStyle = COLORS.brass;
  c.font = '700 34px system-ui, sans-serif';
  c.fillText('PAUSED', VIEW_W / 2, y + 80);
  c.fillStyle = COLORS.ink;
  c.font = '16px system-ui, sans-serif';
  c.fillText('The chart table waits. Press P or ENTER to fly on.', VIEW_W / 2, y + 122);
  c.fillText('R — abandon this sector and start a new one', VIEW_W / 2, y + 152);
  c.textAlign = 'left';
}

function drawDebrief(c) {
  const won = state.outcome === 'charted';
  const { y } = overlayBox(680, 440);
  c.textAlign = 'center';
  c.fillStyle = won ? COLORS.good : COLORS.danger;
  c.font = '700 38px system-ui, sans-serif';
  c.fillText(won ? 'CHART COMPLETE' : 'STRANDED IN THE DRIFT', VIEW_W / 2, y + 70);
  c.fillStyle = COLORS.ink;
  c.font = '17px system-ui, sans-serif';
  c.fillText(won ? 'You brought the chart home to Port Lumen.' : 'The tanks are dry and the skiff drifts silent.', VIEW_W / 2, y + 108);
  c.font = '16px system-ui, sans-serif';
  c.fillText('Sites charted: ' + state.charted + ' / ' + CHART_QUOTA + '    ·    Cargo: ' + state.cargo + '    ·    Time: ' + formatClock(state.clock), VIEW_W / 2, y + 146);
  c.fillText('Fuel left: ' + Math.round(state.fuel) + '    ·    Sector seed: ' + state.seed, VIEW_W / 2, y + 174);
  c.fillStyle = COLORS.brass;
  c.font = '700 15px system-ui, sans-serif';
  c.fillText('FINAL LOG', VIEW_W / 2, y + 214);
  c.fillStyle = COLORS.muted;
  c.font = '13px system-ui, sans-serif';
  state.log.slice(-6).forEach((entry, i) => {
    c.fillText(formatClock(entry.t) + '  ' + entry.line, VIEW_W / 2, y + 240 + i * 20);
  });
  c.fillStyle = COLORS.good;
  c.font = '700 19px system-ui, sans-serif';
  c.fillText('Press ENTER for a new sector', VIEW_W / 2, y + 404);
  c.textAlign = 'left';
}
