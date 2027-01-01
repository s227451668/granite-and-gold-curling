// The Gold skip: reads the house, picks draw, guard or take-out, and
// throws with human error so hammer and last stone really matter.
import { PHYSICS, SHEET, speedToPower } from './config.js';
import { distanceToTee, inHouse } from './physics.js';

function speedToReach(x) {
  const d = Math.max(4, x - SHEET.hackX);
  return Math.sqrt(2 * PHYSICS.friction * d);
}
function aimAt(tx, ty, spin) {
  // Allow for the curl: start the stone wide of the target, opposite the bend.
  const base = Math.atan2(ty, tx - SHEET.hackX);
  return base - spin * 0.028;
}

/**
 * Choose the CPU shot. Returns { angle, power, spin, call } where call is
 * the skip's shouted plan, shown on screen while Gold delivers.
 */
export function chooseAiShot(stones, stonesLeft, hasHammer, rng) {
  const mine = stones.filter((s) => s.inPlay && s.team === 1 && inHouse(s));
  const theirs = stones.filter((s) => s.inPlay && s.team === 0 && inHouse(s));
  const bestMine = mine.sort((a, b) => distanceToTee(a) - distanceToTee(b))[0];
  const bestTheirs = theirs.sort((a, b) => distanceToTee(a) - distanceToTee(b))[0];
  const spin = rng() < 0.5 ? -1 : 1;
  const err = () => (rng() - 0.5) * 2;
  let shot;
  if (bestTheirs && (!bestMine || distanceToTee(bestTheirs) < distanceToTee(bestMine))) {
    // Sitting second: hit it. Firmer when it is buried near the button.
    const firm = distanceToTee(bestTheirs) < 4 ? 1.34 : 1.22;
    shot = { angle: aimAt(bestTheirs.x, bestTheirs.y, spin), power: speedToPower(speedToReach(bestTheirs.x) * firm), spin, call: 'TAKE-OUT — clear the house!' };
  } else if (bestMine && stonesLeft > 2 && rng() < 0.55) {
    // Sitting shot: guard it, centre line, short of the house.
    const gx = SHEET.teeX - 15 - rng() * 3;
    shot = { angle: aimAt(gx, bestMine.y * 0.55, spin), power: speedToPower(speedToReach(gx)), spin, call: 'GUARD — protect the shot stone' };
  } else if (hasHammer && stonesLeft === 1) {
    shot = { angle: aimAt(SHEET.teeX, 0, spin), power: speedToPower(speedToReach(SHEET.teeX)), spin, call: 'HAMMER DRAW — for the end!' };
  } else {
    // Draw to the button, or split the house when it is crowded.
    const ty = theirs.length + mine.length > 4 ? (rng() < 0.5 ? -5 : 5) : err() * 1.6;
    shot = { angle: aimAt(SHEET.teeX, ty, spin), power: speedToPower(speedToReach(SHEET.teeX + err() * 1.2)), spin, call: 'DRAW — come to the button' };
  }
  shot.angle += err() * 0.0038;
  shot.power = Math.min(0.98, Math.max(0.08, shot.power + err() * 0.018));
  return shot;
}
