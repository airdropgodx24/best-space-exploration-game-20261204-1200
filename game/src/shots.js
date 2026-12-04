// Screenshot staging: an autopilot that plays the real rules forward
// (thrust, drift, scan, dock) so ?shot= scenes are genuine game states.

import { dist } from './sector.js';
import { nearestSite } from './survey.js';

const DT = 1 / 30;

function autopilotInput(state, tx, ty, cruise) {
  const ship = state.ship;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const d = Math.hypot(dx, dy) || 1;
  const want = Math.min(cruise || 190, Math.max(30, d * 0.9));
  const dvx = (dx / d) * want - ship.vx;
  const dvy = (dy / d) * want - ship.vy;
  return {
    left: dvx < -14, right: dvx > 14,
    up: dvy < -14, down: dvy > 14,
    scan: false,
  };
}

function flyTo(state, step, tx, ty, arrive, maxSteps) {
  let steps = 0;
  while (dist(state.ship.x, state.ship.y, tx, ty) > arrive && steps < (maxSteps || 6000) && state.phase === 'playing') {
    step(DT, autopilotInput(state, tx, ty));
    steps++;
  }
  // Brake to a gentle drift where we are, not into the target.
  const bx = state.ship.x;
  const by = state.ship.y;
  for (let i = 0; i < 40 && state.phase === 'playing'; i++) {
    step(DT, autopilotInput(state, bx, by, 12));
  }
  return steps;
}

function surveyNearest(state, step) {
  const near = nearestSite(state.sector, state.ship, true);
  if (!near.site) return null;
  flyTo(state, step, near.site.x, near.site.y, 150);
  const scanInput = { left: false, right: false, up: false, down: false, scan: true };
  for (let i = 0; i < 80 && !near.site.scanned && state.phase === 'playing'; i++) step(DT, scanInput);
  flyTo(state, step, near.site.x, near.site.y, 40);
  return near.site;
}

export function stageShot(state, shot, step, startPlay) {
  startPlay();
  if (shot === 'cover') {
    surveyNearest(state, step);
    surveyNearest(state, step);
    const next = nearestSite(state.sector, state.ship, true).site;
    if (next) {
      state.selected = next;
      // Fly part-way under thrust so the cover shows exhaust and drift.
      for (let i = 0; i < 42 && state.phase === 'playing'; i++) step(DT, autopilotInput(state, next.x, next.y));
    }
  } else if (shot === 'scan') {
    surveyNearest(state, step);
    const target = nearestSite(state.sector, state.ship, true).site;
    if (target) {
      state.selected = target;
      flyTo(state, step, target.x, target.y, 170);
      const scanInput = { left: false, right: false, up: false, down: false, scan: true };
      for (let i = 0; i < 22 && state.phase === 'playing'; i++) step(DT, scanInput);
    }
  } else if (shot === 'find') {
    surveyNearest(state, step);
    surveyNearest(state, step);
  } else if (shot === 'end') {
    let guard = 0;
    while (state.charted < 8 && guard < 14 && state.phase === 'playing') {
      surveyNearest(state, step);
      guard++;
    }
    flyTo(state, step, state.sector.home.x, state.sector.home.y, 30, 9000);
  }
}
