// Granite & Gold: match flow — turns, ends, hammer and scoring.
// You throw Ruby; the Gold skip answers. Closest stone counts the end.
import { MATCH, SHEET, TEAMS, powerToSpeed } from './config.js';
import { allStopped, distanceToTee, inHouse, makeStone, retireDeadStones, stepStones } from './physics.js';
import { chooseAiShot } from './ai.js';
import { render, VIEW } from './render.js';
import { stageShot } from './shots.js';
import { endChime, stoneClick, sweepSwish } from './audio.js';

const canvas = document.getElementById('game');
const g = canvas.getContext('2d');
canvas.width = VIEW.w; canvas.height = VIEW.h;

let seed = 20261228;
const rng = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };

export const state = {
  phase: 'title', time: 0, stones: [], delivered: null, sweep: 0,
  end: 1, hammer: 0, turnTeam: 0, thrown: [0, 0],
  stonesLeft: [MATCH.stonesPerTeam, MATCH.stonesPerTeam],
  endScores: [], total: [0, 0],
  aimAngle: 0, power: 0.42, spin: 1, broomY: 0,
  call: '', message: '', aiTimer: 0, settleTimer: 0, sweepSoundAt: 0,
};
const keys = new Set();
let mouse = { x: VIEW.w / 2, y: VIEW.h / 2 };

function resetEnd() {
  state.stones = []; state.delivered = null; state.thrown = [0, 0];
  state.stonesLeft = [MATCH.stonesPerTeam, MATCH.stonesPerTeam];
  state.turnTeam = 1 - state.hammer; // hammer throws last
  state.call = state.hammer === 0 ? 'You hold the hammer' : 'Gold holds the hammer';
  beginTurn();
}
function beginTurn() {
  state.sweep = 0;
  if (state.turnTeam === 0) {
    state.phase = 'aim';
    state.aimAngle = -state.spin * 0.028;
    state.message = '';
  } else {
    state.phase = 'aiThink';
    state.aiTimer = 1.1;
    const shot = chooseAiShot(state.stones, state.stonesLeft[1], state.hammer === 1, rng);
    state.pendingAi = shot;
    state.call = `Gold skip: “${shot.call}”`;
  }
}
function throwStone(team, angle, power, spin) {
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
  state.phase = 'sliding';
  state.settleTimer = 0;
}
export function scoreEnd(stones) {
  const live = stones.filter((s) => s.inPlay && inHouse(s))
    .sort((a, b) => distanceToTee(a) - distanceToTee(b));
  if (!live.length) return [0, 0];
  const winner = live[0].team;
  const bestOther = live.find((s) => s.team !== winner);
  const count = live.filter((s) => s.team === winner &&
    (!bestOther || distanceToTee(s) < distanceToTee(bestOther))).length;
  return winner === 0 ? [count, 0] : [0, count];
}
function finishEnd() {
  const [a, b] = scoreEnd(state.stones);
  state.endScores[state.end - 1] = [a, b];
  state.total[0] += a; state.total[1] += b;
  // Scoring team gives up the hammer; a blank end keeps it where it was.
  if (a > 0) state.hammer = 1; else if (b > 0) state.hammer = 0;
  endChime();
  if (state.end >= MATCH.ends) {
    state.phase = 'matchEnd';
    state.message = state.total[0] > state.total[1] ? 'YOU WIN THE BONSPIEL!'
      : state.total[0] < state.total[1] ? 'GOLD TAKES THE BONSPIEL' : 'A TIED BONSPIEL';
  } else {
    state.phase = 'endScore';
    state.message = a > 0 ? `END ${state.end}: YOU SCORE ${a}`
      : b > 0 ? `END ${state.end}: GOLD SCORES ${b}` : `END ${state.end}: BLANK END`;
  }
}
function nextAfterStone() {
  retireDeadStones(state.stones);
  const totalThrown = state.thrown[0] + state.thrown[1];
  if (totalThrown >= MATCH.stonesPerTeam * 2) { finishEnd(); return; }
  state.turnTeam = 1 - state.turnTeam;
  beginTurn();
}
function update(dt) {
  state.time += dt;
  if (state.phase === 'aim') {
    if (keys.has('w') || keys.has('arrowup')) state.power = Math.min(1, state.power + dt * 0.45);
    if (keys.has('s') || keys.has('arrowdown')) state.power = Math.max(0.02, state.power - dt * 0.45);
    if (keys.has('a') || keys.has('arrowleft')) state.aimAngle -= dt * 0.05;
    if (keys.has('d') || keys.has('arrowright')) state.aimAngle += dt * 0.05;
  }
  if (state.phase === 'aiThink') {
    state.aiTimer -= dt;
    if (state.aiTimer <= 0) {
      const s = state.pendingAi;
      throwStone(1, s.angle, s.power, s.spin);
    }
  }
  if (state.phase === 'sliding') {
    const mine = state.delivered.team === 0;
    state.sweep = mine
      ? (keys.has(' ') ? 2 : keys.has('a') ? -1 : keys.has('d') ? 1 : 0)
      : (rng() < 0.012 ? (state.delivered.spin > 0 ? -1 : 1) : state.sweep);
    if (state.sweep !== 0 && state.time - state.sweepSoundAt > 0.22) {
      state.sweepSoundAt = state.time; sweepSwish();
    }
    const sweepForce = state.sweep === 2 ? 0 : state.sweep;
    // Both brushes (SPACE) carry without bending: model as swept, no side.
    stepStones(state.stones, state.delivered, state.sweep === 2 ? 0.0001 : sweepForce, dt,
      (hit) => stoneClick(hit));
    if (allStopped(state.stones)) {
      state.settleTimer += dt;
      if (state.settleTimer > 0.55) nextAfterStone();
    }
  }
}

// --- input: mouse aim, keyboard weight/curl, click to throw, sweep keys ---
function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) * VIEW.w / rect.width, y: (event.clientY - rect.top) * VIEW.h / rect.height };
}
canvas.addEventListener('mousemove', (event) => {
  mouse = canvasPoint(event);
  if (state.phase !== 'aim') return;
  const hackPx = { x: VIEW.sheetX + SHEET.hackX / 100 * VIEW.sheetW, y: VIEW.sheetY + VIEW.sheetH / 2 };
  const dx = (mouse.x - hackPx.x) / (VIEW.sheetW / 100);
  const dy = (mouse.y - hackPx.y) / (VIEW.sheetH / (SHEET.halfWidth * 2 + 4));
  if (dx > 4) state.aimAngle = Math.max(-0.16, Math.min(0.16, Math.atan2(dy, dx)));
  state.broomY = Math.max(-8, Math.min(8, dy * (SHEET.teeX / Math.max(dx, 1)) * 0.12));
});
canvas.addEventListener('wheel', (event) => {
  if (state.phase === 'aim') state.power = Math.max(0.02, Math.min(1, state.power - Math.sign(event.deltaY) * 0.02));
}, { passive: true });
function primaryAction() {
  if (state.phase === 'title') { state.end = 1; state.hammer = 0; state.total = [0, 0]; state.endScores = []; resetEnd(); }
  else if (state.phase === 'aim') throwStone(0, state.aimAngle, state.power, state.spin);
  else if (state.phase === 'endScore') { state.end++; resetEnd(); }
  else if (state.phase === 'matchEnd') { state.phase = 'title'; }
}
canvas.addEventListener('click', primaryAction);
window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  keys.add(key);
  if (key === 'q' && state.phase === 'aim') state.spin = state.spin === -1 ? 0 : -1;
  if (key === 'e' && state.phase === 'aim') state.spin = state.spin === 1 ? 0 : 1;
  if (key === 'a' && state.phase === 'aim' && event.repeat === false && keys.has('shift')) state.spin = -1;
  if (key === 'enter' || (key === ' ' && state.phase !== 'sliding')) { event.preventDefault(); primaryAction(); }
  if (key === 'r' && state.phase === 'matchEnd') state.phase = 'title';
  if (key === ' ') event.preventDefault();
});
window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

// Screenshot scenes (?shot=cover|aim|sweep|score) stage real game states.
const shotName = new URLSearchParams(location.search).get('shot');
if (shotName) stageShot(shotName, state, { throwStone, resetEnd, finishEnd, scoreEnd });

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!shotName) update(dt);
  render(g, state);
  document.getElementById('status').textContent =
    `End ${state.end}, You ${state.total[0]}, CPU ${state.total[1]}, hammer ${TEAMS[state.hammer].name}`;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
