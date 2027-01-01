// Stone physics: slide, curl, sweeping and granite collisions.
import { PHYSICS, SHEET } from './config.js';

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: 0, inPlay: true, delivered: false, trail: [], brush: [] };
}
export function stoneSpeed(s) { return Math.hypot(s.vx, s.vy); }
export function distanceToTee(s) { return Math.hypot(s.x - SHEET.teeX, s.y); }
export function inHouse(s) { return distanceToTee(s) <= SHEET.houseRings[0] + SHEET.stoneRadius; }

/**
 * Advance every stone dt seconds. `sweep` is -1, 0 or 1 for the delivered
 * stone: sweeping lowers friction, straightens curl, and bends the line
 * toward the swept side, leaving a brush trail behind the brushes.
 */
export function stepStones(stones, delivered, sweep, dt, onHit) {
  for (const s of stones) {
    if (!s.inPlay) continue;
    const speed = stoneSpeed(s);
    if (speed <= 0) continue;
    const ux = s.vx / speed, uy = s.vy / speed;
    const sweeping = s === delivered && sweep !== 0;
    const friction = sweeping ? PHYSICS.sweptFriction : PHYSICS.friction;
    // Curl: lateral acceleration, stronger late in the slide as pace dies.
    const curl = s.spin * PHYSICS.curlStrength * (14 / (speed + 9)) * (sweeping ? 0.35 : 1);
    // Sweeping one side bends the line that way on top of the curl.
    const bend = sweeping ? sweep * PHYSICS.sweepBend * (10 / (speed + 10)) : 0;
    const lat = curl + bend;
    s.vx += (-uy * lat - ux * friction) * dt;
    s.vy += (ux * lat - uy * friction) * dt;
    if (stoneSpeed(s) < PHYSICS.stopSpeed || (s.vx * ux + s.vy * uy) <= 0) { s.vx = 0; s.vy = 0; }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.angle += s.spin * dt * 1.4;
    if (s === delivered && stoneSpeed(s) > 0) {
      s.trail.push({ x: s.x, y: s.y, sweep });
      if (s.trail.length > 420) s.trail.shift();
      if (sweeping) s.brush.push({ x: s.x + ux * 2.2, y: s.y + uy * 2.2, side: sweep, life: 1 });
    }
    if (Math.abs(s.y) > SHEET.halfWidth + 1 || s.x > SHEET.backX + 2.5) s.inPlay = false;
  }
  for (const s of stones) for (const b of s.brush) b.life -= dt * 0.35;
  collideStones(stones, onHit);
}

/** Equal-mass elastic collisions with a whisper of spin transfer. */
export function collideStones(stones, onHit) {
  const r = SHEET.stoneRadius;
  for (let i = 0; i < stones.length; i++) for (let j = i + 1; j < stones.length; j++) {
    const a = stones[i], b = stones[j];
    if (!a.inPlay || !b.inPlay) continue;
    const dx = b.x - a.x, dy = b.y - a.y;
    const dist = Math.hypot(dx, dy);
    if (dist === 0 || dist >= r * 2) continue;
    const nx = dx / dist, ny = dy / dist, overlap = (r * 2 - dist) / 2;
    a.x -= nx * overlap; a.y -= ny * overlap;
    b.x += nx * overlap; b.y += ny * overlap;
    const rel = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (rel >= 0) continue;
    const impulse = -(1 + PHYSICS.restitution) * rel / 2;
    a.vx -= impulse * nx; a.vy -= impulse * ny;
    b.vx += impulse * nx; b.vy += impulse * ny;
    const spinKick = impulse * 0.04;
    a.spin += spinKick; b.spin -= spinKick;
    if (onHit) onHit(Math.abs(rel));
  }
}

export function allStopped(stones) {
  return stones.every((s) => !s.inPlay || stoneSpeed(s) === 0);
}

/** Remove stones that never crossed the hog line or left the sheet. */
export function retireDeadStones(stones) {
  for (const s of stones) {
    if (s.inPlay && stoneSpeed(s) === 0 && s.x < SHEET.hogX - 1) s.inPlay = false;
  }
}

/** Predict the delivered stone's resting point for the aim guide (no collisions). */
export function predictRest(angle, speed, spin) {
  const ghost = makeStone(0, SHEET.hackX, 0);
  ghost.vx = Math.cos(angle) * speed;
  ghost.vy = Math.sin(angle) * speed;
  ghost.spin = spin;
  const path = [];
  for (let t = 0; t < 14 && stoneSpeed(ghost) > 0; t += 1 / 60) {
    stepStones([ghost], null, 0, 1 / 60, null);
    if (path.length === 0 || Math.hypot(ghost.x - path[path.length - 1].x, ghost.y - path[path.length - 1].y) > 2.4) {
      path.push({ x: ghost.x, y: ghost.y });
    }
    if (!ghost.inPlay) break;
  }
  return { path, rest: { x: ghost.x, y: ghost.y } };
}
