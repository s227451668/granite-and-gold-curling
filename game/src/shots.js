// Screenshot scenes: each stages a real mid-match state by throwing real
// stones through the same physics, so the frame is the game itself.
import { MATCH, SHEET, powerToSpeed } from './config.js';
import { allStopped, makeStone, stepStones } from './physics.js';

function throwAndSettle(state, team, angle, power, spin, sweepAt) {
  const stone = makeStone(team, SHEET.hackX, 0);
  const speed = powerToSpeed(power);
  stone.vx = Math.cos(angle) * speed;
  stone.vy = Math.sin(angle) * speed;
  stone.spin = spin;
  stone.delivered = true;
  state.stones.push(stone);
  state.delivered = stone;
  state.thrown[team]++;
  state.stonesLeft[team]--;
  let t = 0;
  while (!allStopped(state.stones) && t < 20) {
    const sweep = sweepAt && t > sweepAt[0] && t < sweepAt[1] ? sweepAt[2] : 0;
    stepStones(state.stones, stone, sweep, 1 / 60, null);
    t += 1 / 60;
  }
  return stone;
}

function seedEnd(state) {
  state.end = 3;
  state.hammer = 0;
  state.total = [3, 2];
  state.endScores = [[2, 0], [1, 2]];
  state.stones = [];
  state.thrown = [0, 0];
  state.stonesLeft = [MATCH.stonesPerTeam, MATCH.stonesPerTeam];
  // A real exchange: guard, draw, take-out, split house — all simulated.
  throwAndSettle(state, 1, -0.02, 0.27, 1, [3.2, 5.4, -1]);   // Gold centre guard, swept
  throwAndSettle(state, 0, -0.05, 0.40, 1, [4.0, 6.2, 1]);    // Ruby draw, curling in
  throwAndSettle(state, 1, 0.05, 0.41, -1, null);             // Gold draw, other side
  throwAndSettle(state, 0, 0.005, 0.66, 1, null);             // Ruby take-out
  throwAndSettle(state, 1, 0.06, 0.40, -1, [3.6, 5.8, 1]);    // Gold split-house draw
  throwAndSettle(state, 0, -0.055, 0.41, 1, [4.2, 6.4, -1]);  // Ruby freeze attempt
}

export function stageShot(name, state, api) {
  seedEnd(state);
  if (name === 'aim') {
    state.phase = 'aim';
    state.turnTeam = 0;
    state.power = 0.42;
    state.spin = 1;
    state.aimAngle = -0.038;
    state.broomY = -2;
    state.call = 'Draw around the guard';
  } else if (name === 'sweep') {
    // Freeze mid-slide: brushes down, trail behind, line bending.
    const stone = makeStone(0, 63, -2.4);
    stone.vx = 11.5; stone.vy = 0.9; stone.spin = 1; stone.delivered = true;
    for (let i = 0; i < 46; i++) {
      const x = 40 + i * 0.52;
      stone.trail.push({ x, y: -0.4 - Math.sin(i / 9) * 1.6 - i * 0.028, sweep: i > 22 ? -1 : 0 });
      if (i > 24) stone.brush.push({ x: x + 2.2, y: -0.6 - i * 0.028, side: -1, life: 0.45 + i / 80 });
    }
    state.stones.push(stone);
    state.delivered = stone;
    state.thrown[0]++; state.stonesLeft[0]--;
    state.phase = 'sliding';
    state.sweep = -1;
    state.call = 'Sweep it home!';
  } else if (name === 'score') {
    throwAndSettle(state, 1, -0.01, 0.42, -1, null);
    throwAndSettle(state, 0, -0.02, 0.405, 1, [4.0, 6.0, 1]);
    state.phase = 'aim';
    state.turnTeam = 0;
    state.power = 0.42; state.spin = -1; state.aimAngle = 0.03; state.broomY = 1.5;
    state.call = 'Hammer stone — win the end';
  } else {
    // Cover: full house, both teams, brush trail, hammer and score on screen.
    state.phase = 'aim';
    state.turnTeam = 0;
    state.power = 0.43; state.spin = 1; state.aimAngle = -0.03; state.broomY = -1;
    state.call = 'Your hammer — last stone';
  }
  void api;
}
