// Sector generation: the home port, the sites worth reaching, the starfield.

import { WORLD_W, WORLD_H, SITE_KINDS, SITE_NAMES, FINDS, SITE_COUNT } from './config.js';
import { makeRng, range, pick, shuffled } from './random.js';

export function makeSector(seed) {
  const rng = makeRng(seed * 7919 + 13);
  const home = { x: WORLD_W * 0.16, y: WORLD_H * 0.55, name: 'Port Lumen' };
  const names = shuffled(rng, SITE_NAMES);
  const sites = [];
  let guard = 0;
  while (sites.length < SITE_COUNT && guard < 4000) {
    guard++;
    const x = range(rng, 180, WORLD_W - 180);
    const y = range(rng, 160, WORLD_H - 160);
    if (dist(x, y, home.x, home.y) < 340) continue;
    let clear = true;
    for (const s of sites) {
      if (dist(x, y, s.x, s.y) < 300) { clear = false; break; }
    }
    if (!clear) continue;
    const kind = pick(rng, SITE_KINDS);
    const far = dist(x, y, home.x, home.y) / Math.hypot(WORLD_W, WORLD_H);
    sites.push({
      id: sites.length,
      name: names[sites.length % names.length],
      kind: kind.kind,
      label: kind.label,
      body: kind.body,
      band: kind.band,
      r: kind.r,
      x, y,
      far,
      find: pickFind(rng, far),
      scanned: false,
      logged: false,
      scanPulse: 0,
      spin: range(rng, 0, Math.PI * 2),
    });
  }
  const stars = [];
  for (let i = 0; i < 340; i++) {
    stars.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, s: rng() * 1.8 + 0.4, tw: rng() * Math.PI * 2 });
  }
  const nebulae = [];
  for (let i = 0; i < 7; i++) {
    nebulae.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, r: range(rng, 180, 420), hue: pick(rng, ['#123a5e', '#2a1e4f', '#0d3d3a', '#3d2436']) });
  }
  return { home, sites, stars, nebulae, seed };
}

// Richer finds sit further out, so the map rewards going further.
function pickFind(rng, far) {
  const pool = [];
  for (const f of FINDS) {
    let w = 2;
    if (f.cargo >= 24) w = 1 + far * 5;
    if (f.id === 'empty') w = 3 - far * 2;
    if (f.id === 'hazard') w = 1 + far * 2;
    pool.push({ f, w: Math.max(0.4, w) });
  }
  let total = 0;
  for (const p of pool) total += p.w;
  let roll = rng() * total;
  for (const p of pool) {
    roll -= p.w;
    if (roll <= 0) return p.f;
  }
  return pool[0].f;
}

export function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
