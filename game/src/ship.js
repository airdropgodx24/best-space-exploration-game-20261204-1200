// The survey skiff: thrust, drift, fuel burn and the return-reserve maths.

import { THRUST_ACCEL, THRUST_FUEL_RATE, MAX_SPEED, WORLD_W, WORLD_H } from './config.js';
import { dist } from './sector.js';

export function makeShip(home) {
  return {
    x: home.x + 60, y: home.y,
    vx: 0, vy: 0,
    angle: 0,
    thrusting: false,
    thrustX: 0, thrustY: 0,
    exhaust: [],
  };
}

export function stepShip(ship, input, dt, state) {
  let ax = 0;
  let ay = 0;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  const len = Math.hypot(ax, ay);
  ship.thrusting = len > 0 && state.fuel > 0;
  ship.thrustX = len > 0 ? ax / len : 0;
  ship.thrustY = len > 0 ? ay / len : 0;
  if (ship.thrusting) {
    ship.vx += ship.thrustX * THRUST_ACCEL * dt;
    ship.vy += ship.thrustY * THRUST_ACCEL * dt;
    state.fuel = Math.max(0, state.fuel - THRUST_FUEL_RATE * dt);
    ship.angle = Math.atan2(ship.thrustY, ship.thrustX);
    spawnExhaust(ship, dt);
  } else if (Math.hypot(ship.vx, ship.vy) > 6) {
    ship.angle = Math.atan2(ship.vy, ship.vx);
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(30, Math.min(WORLD_W - 30, ship.x));
  ship.y = Math.max(30, Math.min(WORLD_H - 30, ship.y));
  for (const p of ship.exhaust) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  ship.exhaust = ship.exhaust.filter((p) => p.life > 0);
}

function spawnExhaust(ship, dt) {
  const n = Math.random() < dt * 40 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const back = ship.angle + Math.PI + (Math.random() - 0.5) * 0.5;
    ship.exhaust.push({
      x: ship.x - Math.cos(ship.angle) * 16,
      y: ship.y - Math.sin(ship.angle) * 16,
      vx: Math.cos(back) * (60 + Math.random() * 50) + ship.vx * 0.3,
      vy: Math.sin(back) * (60 + Math.random() * 50) + ship.vy * 0.3,
      life: 0.35 + Math.random() * 0.3,
      size: 2 + Math.random() * 3,
    });
  }
  if (ship.exhaust.length > 90) ship.exhaust.splice(0, ship.exhaust.length - 90);
}

// Rough fuel to reach a point: thrust burns for roughly half the trip
// (accelerate, coast, brake, correct), so price the whole leg that way.
export function fuelToReach(fromX, fromY, toX, toY) {
  const d = dist(fromX, fromY, toX, toY);
  const cruise = 170;
  const tripSeconds = d / cruise + cruise / THRUST_ACCEL;
  return Math.min(100, tripSeconds * THRUST_FUEL_RATE * 0.55);
}

export function speedOf(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
