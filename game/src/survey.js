// Survey rules: scanning a site, logging a discovery, winning and stranding.

import { SCAN_RANGE, SCAN_TIME, DOCK_RANGE, CHART_QUOTA } from './config.js';
import { dist } from './sector.js';

export function nearestSite(sector, ship, onlyUnlogged) {
  let best = null;
  let bestD = Infinity;
  for (const s of sector.sites) {
    if (onlyUnlogged && s.logged) continue;
    const d = dist(ship.x, ship.y, s.x, s.y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return { site: best, distance: bestD };
}

export function stepSurvey(state, dt, input, hooks) {
  const { sector, ship } = state;
  const near = nearestSite(sector, ship, true);
  state.scanTarget = null;
  if (near.site && near.distance <= SCAN_RANGE && !near.site.scanned) {
    state.scanTarget = near.site;
    if (input.scan) {
      state.scanProgress += dt / SCAN_TIME;
      near.site.scanPulse = state.scanProgress;
      if (state.scanProgress >= 1) {
        near.site.scanned = true;
        near.site.scanPulse = 0;
        state.scanProgress = 0;
        state.card = { site: near.site, until: state.clock + 6 };
        pushLog(state, 'Scanned ' + near.site.name + ' — ' + near.site.find.label);
        hooks.onScan(near.site);
      }
    } else {
      state.scanProgress = Math.max(0, state.scanProgress - dt * 0.6);
      near.site.scanPulse = state.scanProgress;
    }
  } else {
    state.scanProgress = 0;
  }
  for (const s of sector.sites) {
    if (s.scanned && !s.logged && dist(ship.x, ship.y, s.x, s.y) <= DOCK_RANGE + s.r) {
      s.logged = true;
      state.charted += 1;
      state.cargo += s.find.cargo;
      state.fuel = Math.max(0, Math.min(100, state.fuel + s.find.fuel));
      state.banner = { text: 'Found: ' + s.find.label + ' at ' + s.name, sub: s.find.note, until: state.clock + 4 };
      state.card = { site: s, until: state.clock + 6 };
      pushLog(state, 'Found: ' + s.find.label + ' — ' + s.name + ' (+' + s.find.cargo + ' cargo)');
      hooks.onFind(s);
    }
  }
  const homeD = dist(ship.x, ship.y, sector.home.x, sector.home.y);
  if (state.charted >= CHART_QUOTA && homeD <= 90) {
    state.phase = 'debrief';
    state.outcome = 'charted';
    hooks.onEnd(true);
  } else if (state.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < 4) {
    state.phase = 'debrief';
    state.outcome = 'stranded';
    hooks.onEnd(false);
  }
}

export function pushLog(state, line) {
  state.log.push({ t: state.clock, line });
  if (state.log.length > 40) state.log.shift();
}

export function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return m + ':' + String(s).padStart(2, '0');
}
