// All drawing: the sheet from above, house rings, granite stones, brush
// trails and sweepers, plus the scoreboard, hammer and shot HUD.
import { MATCH, SHEET, TEAMS, weightName } from './config.js';
import { distanceToTee, inHouse, predictRest, stoneSpeed } from './physics.js';
import { powerToSpeed } from './config.js';

export const VIEW = { w: 1280, h: 720, sheetX: 28, sheetY: 196, sheetW: 918, sheetH: 312 };
const sx = (x) => VIEW.sheetX + (x / 100) * VIEW.sheetW;
const sy = (y) => VIEW.sheetY + VIEW.sheetH / 2 + (y / (SHEET.halfWidth * 2 + 4)) * VIEW.sheetH;
const unit = VIEW.sheetW / 100;

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
}
function text(g, str, x, y, size, color, align = 'left', weight = 700) {
  g.fillStyle = color; g.font = `${weight} ${size}px "Trebuchet MS", Verdana, sans-serif`;
  g.textAlign = align; g.textBaseline = 'middle'; g.fillText(str, x, y);
}

export function drawBackdrop(g, time) {
  const grad = g.createLinearGradient(0, 0, 0, VIEW.h);
  grad.addColorStop(0, '#0d2233'); grad.addColorStop(0.55, '#123a52'); grad.addColorStop(1, '#0a1a28');
  g.fillStyle = grad; g.fillRect(0, 0, VIEW.w, VIEW.h);
  // Arena boards and a soft crowd glow behind the sheet.
  g.fillStyle = 'rgba(255,255,255,0.05)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 137.5) % VIEW.w, y = 14 + ((i * 53) % 46);
    g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill();
  }
  text(g, 'GRANITE  &  GOLD', 30, 40, 30, '#f4f8fb', 'left', 900);
  text(g, 'a curling duel on one sheet of ice', 32, 68, 14, '#9fc6dd', 'left', 400);
  text(g, 'END', 560, 34, 13, '#9fc6dd', 'center');
  // Neighbouring sheets in the rink, dimmed so ours is the stage.
  for (const yy of [104, 548]) {
    roundRect(g, 28, yy, 918, 64, 10);
    g.fillStyle = 'rgba(210,235,248,0.16)'; g.fill();
    g.strokeStyle = 'rgba(159,198,221,0.25)'; g.stroke();
    g.beginPath(); g.arc(28 + 82 / 100 * 918, yy + 32, 26, 0, 7);
    g.strokeStyle = 'rgba(120,170,210,0.35)'; g.stroke();
    g.beginPath(); g.arc(28 + 82 / 100 * 918, yy + 32, 13, 0, 7); g.stroke();
  }
  text(g, 'sheet 3', 44, 124, 11, 'rgba(159,198,221,0.6)');
  text(g, 'sheet 5', 44, 568, 11, 'rgba(159,198,221,0.6)');
  void time;
}

export function drawSheet(g) {
  const { sheetX: x, sheetY: y, sheetW: w, sheetH: h } = VIEW;
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 26; g.shadowOffsetY = 10;
  roundRect(g, x - 8, y - 8, w + 16, h + 16, 18);
  g.fillStyle = '#7d1f2d'; g.fill(); // rink boards
  g.restore();
  const ice = g.createLinearGradient(x, y, x + w, y + h);
  ice.addColorStop(0, '#eef7fb'); ice.addColorStop(0.5, '#dceef7'); ice.addColorStop(1, '#cfe6f2');
  roundRect(g, x, y, w, h, 12); g.fillStyle = ice; g.fill();
  g.save(); roundRect(g, x, y, w, h, 12); g.clip();
  // Pebbled ice texture, deterministic so every frame matches.
  for (let i = 0; i < 2600; i++) {
    const px = x + ((i * 7919) % 1000) / 1000 * w, py = y + ((i * 104729) % 1000) / 1000 * h;
    g.fillStyle = i % 3 ? 'rgba(255,255,255,0.5)' : 'rgba(140,180,205,0.35)';
    g.fillRect(px, py, 2, 2);
  }
  // Sweep sheen down the middle of the sheet.
  const sheen = g.createLinearGradient(0, y, 0, y + h);
  sheen.addColorStop(0.42, 'rgba(255,255,255,0)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0.35)');
  sheen.addColorStop(0.58, 'rgba(255,255,255,0)');
  g.fillStyle = sheen; g.fillRect(x, y, w, h);
  drawHouse(g);
  drawSheetLines(g);
  g.restore();
  roundRect(g, x, y, w, h, 12);
  g.strokeStyle = 'rgba(30,70,100,0.5)'; g.lineWidth = 2; g.stroke();
}

function drawHouse(g) {
  const cx = sx(SHEET.teeX), cy = sy(0);
  const fills = ['#2e6fb7', '#f7fbfd', '#d93a3a', '#f7fbfd'];
  SHEET.houseRings.forEach((r, i) => {
    g.beginPath(); g.arc(cx, cy, r * unit, 0, 7);
    g.fillStyle = fills[i]; g.fill();
    g.strokeStyle = 'rgba(20,50,80,0.35)'; g.lineWidth = 1.5; g.stroke();
  });
  g.beginPath(); g.arc(cx, cy, 3.2, 0, 7); g.fillStyle = '#123a52'; g.fill();
}

function drawSheetLines(g) {
  const top = sy(-SHEET.halfWidth), bottom = sy(SHEET.halfWidth);
  g.lineWidth = 2;
  const vline = (x, color, width = 2) => {
    g.strokeStyle = color; g.lineWidth = width;
    g.beginPath(); g.moveTo(sx(x), top); g.lineTo(sx(x), bottom); g.stroke();
  };
  vline(SHEET.hogX, '#d93a3a', 5);            // hog line
  vline(SHEET.teeX, 'rgba(18,58,82,0.55)');   // tee line
  vline(SHEET.backX, 'rgba(18,58,82,0.55)');  // back line
  g.strokeStyle = 'rgba(18,58,82,0.4)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(sx(0), sy(0)); g.lineTo(sx(100), sy(0)); g.stroke(); // centre line
  // Hack: two footholds the delivery pushes from.
  g.fillStyle = '#33424f';
  roundRect(g, sx(SHEET.hackX) - 16, sy(0) - 15, 22, 9, 3); g.fill();
  roundRect(g, sx(SHEET.hackX) - 16, sy(0) + 6, 22, 9, 3); g.fill();
  text(g, 'HOG LINE', sx(SHEET.hogX), top + 16, 11, '#8a2432', 'center');
  text(g, 'THE HOUSE', sx(SHEET.teeX), top + 16, 11, '#174a73', 'center');
}

export function drawBrushTrail(g, stones) {
  for (const s of stones.slice(-2)) {
    // The delivered stone's path, brighter where the brushes worked.
    for (let i = 1; i < s.trail.length; i++) {
      const a = s.trail[i - 1], b = s.trail[i];
      g.strokeStyle = b.sweep !== 0 ? 'rgba(255,255,255,0.55)' : 'rgba(90,140,175,0.30)';
      g.lineWidth = b.sweep !== 0 ? 5 : 2.5;
      g.lineCap = 'round';
      g.beginPath(); g.moveTo(sx(a.x), sy(a.y)); g.lineTo(sx(b.x), sy(b.y)); g.stroke();
    }
    // Brush strokes fanning ahead of the stone, fading as the ice refreezes.
    for (const b of s.brush) {
      if (b.life <= 0) continue;
      g.strokeStyle = `rgba(255,255,255,${0.75 * b.life})`;
      g.lineWidth = 3;
      for (let k = -2; k <= 2; k++) {
        g.beginPath();
        g.moveTo(sx(b.x), sy(b.y) + k * 4);
        g.lineTo(sx(b.x) + 9, sy(b.y) + k * 3 + b.side * 4);
        g.stroke();
      }
    }
  }
}

export function drawStone(g, s, isShot) {
  if (!s.inPlay) return;
  const x = sx(s.x), y = sy(s.y), r = SHEET.stoneRadius * unit;
  const team = TEAMS[s.team];
  g.beginPath(); g.ellipse(x + 3, y + 5, r, r * 0.92, 0, 0, 7);
  g.fillStyle = 'rgba(20,50,80,0.30)'; g.fill();
  const granite = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.15, x, y, r);
  granite.addColorStop(0, '#9fb2bd'); granite.addColorStop(0.65, '#5d707c'); granite.addColorStop(1, '#39474f');
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = granite; g.fill();
  g.strokeStyle = isShot ? '#ffffff' : 'rgba(15,35,50,0.65)';
  g.lineWidth = isShot ? 3 : 1.6; g.stroke();
  g.beginPath(); g.arc(x, y, r * 0.72, 0, 7);
  g.strokeStyle = 'rgba(255,255,255,0.28)'; g.lineWidth = 2; g.stroke();
  // Handle: coloured grip turning with the stone's rotation.
  g.save(); g.translate(x, y); g.rotate(s.angle);
  g.fillStyle = team.dark;
  roundRect(g, -r * 0.55, -r * 0.30, r * 1.1, r * 0.6, r * 0.3); g.fill();
  g.fillStyle = team.handle;
  roundRect(g, -r * 0.55, -r * 0.30, r * 1.1, r * 0.38, r * 0.19); g.fill();
  g.fillStyle = team.light;
  g.beginPath(); g.arc(r * 0.34, -r * 0.11, r * 0.13, 0, 7); g.fill();
  g.restore();
}

export function drawSweepers(g, state) {
  const s = state.delivered;
  if (!s || !s.inPlay || stoneSpeed(s) === 0 || state.sweep === 0) return;
  const speed = stoneSpeed(s), ux = s.vx / speed, uy = s.vy / speed;
  for (const side of [-1, 1]) {
    if (state.sweep !== 2 && side !== state.sweep) continue;
    const bx = sx(s.x + ux * 2.6 - uy * side * 1.7);
    const by = sy(s.y + uy * 2.6 + ux * side * 1.7);
    const wag = Math.sin(state.time * 26 + side) * 7;
    g.strokeStyle = '#7a4a21'; g.lineWidth = 4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(bx - 20, by - 22); g.lineTo(bx + wag, by); g.stroke();
    g.fillStyle = TEAMS[s.team].handle;
    roundRect(g, bx + wag - 17, by - 5, 34, 11, 5); g.fill();
    g.beginPath(); g.arc(bx - 26, by - 30, 10, 0, 7);
    g.fillStyle = '#f2c79b'; g.fill();
    g.beginPath(); g.arc(bx - 26, by - 33, 10, Math.PI, 0);
    g.fillStyle = TEAMS[s.team].dark; g.fill();
  }
  text(g, 'SWEEP! HARD!', sx(s.x), sy(s.y) - 44, 17, '#0d5c8a', 'center', 900);
}

export function drawAimGuide(g, state) {
  if (state.phase !== 'aim') return;
  const { path, rest } = predictRest(state.aimAngle, powerToSpeed(state.power), state.spin);
  g.fillStyle = 'rgba(13,92,138,0.75)';
  for (const p of path) { g.beginPath(); g.arc(sx(p.x), sy(p.y), 3.4, 0, 7); g.fill(); }
  g.beginPath(); g.arc(sx(rest.x), sy(rest.y), SHEET.stoneRadius * unit, 0, 7);
  g.strokeStyle = '#0d5c8a'; g.lineWidth = 2.5; g.setLineDash([6, 5]); g.stroke(); g.setLineDash([]);
  text(g, 'predicted rest', sx(rest.x), sy(rest.y) - 36, 12, '#0d5c8a', 'center');
  // Broom target the skip holds up.
  const tx = sx(SHEET.teeX), ty = sy(state.broomY);
  g.strokeStyle = '#7a4a21'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(tx, ty - 30); g.lineTo(tx, ty + 6); g.stroke();
  g.fillStyle = TEAMS[0].handle; roundRect(g, tx - 14, ty + 4, 28, 10, 4); g.fill();
}

export function drawScoreboard(g, state) {
  const x = 972, y = 96, w = 280;
  roundRect(g, x, y, w, 512, 16);
  g.fillStyle = 'rgba(8,28,42,0.88)'; g.fill();
  g.strokeStyle = 'rgba(159,198,221,0.45)'; g.lineWidth = 1.5; g.stroke();
  text(g, 'SCOREBOARD', x + w / 2, y + 30, 17, '#f4f8fb', 'center', 900);
  text(g, `END ${Math.min(state.end, MATCH.ends)} of ${MATCH.ends}`, x + w / 2, y + 58, 14, '#ffd94d', 'center', 900);
  // End-by-end grid, in the sport's own spirit.
  const colW = 30, gridX = x + 112, gridY = y + 92;
  text(g, 'TEAM', x + 18, gridY, 11, '#9fc6dd');
  for (let e = 0; e < MATCH.ends; e++) text(g, String(e + 1), gridX + e * colW, gridY, 12, '#9fc6dd', 'center');
  text(g, 'TOT', gridX + MATCH.ends * colW + 8, gridY, 11, '#ffd94d', 'center');
  TEAMS.forEach((team, t) => {
    const ry = gridY + 34 + t * 40;
    g.beginPath(); g.arc(x + 24, ry, 9, 0, 7); g.fillStyle = team.handle; g.fill();
    text(g, team.name, x + 40, ry, 15, '#f4f8fb');
    for (let e = 0; e < MATCH.ends; e++) {
      const v = state.endScores[e] ? state.endScores[e][t] : null;
      const isNow = e === state.end - 1 && !state.endScores[e];
      roundRect(g, gridX + e * colW - 14, ry - 14, 28, 28, 6);
      g.fillStyle = isNow ? 'rgba(255,217,77,0.22)' : 'rgba(255,255,255,0.07)'; g.fill();
      text(g, v === null ? '·' : String(v), gridX + e * colW, ry, 15, '#f4f8fb', 'center');
    }
    text(g, String(state.total[t]), gridX + MATCH.ends * colW + 8, ry, 19, '#ffd94d', 'center', 900);
    // Hammer: last stone of the end, drawn as a hammer badge.
    if (state.hammer === t) {
      const hx = x + 84, hy = ry;
      g.save(); g.translate(hx, hy); g.rotate(-0.6);
      g.fillStyle = '#c98d4b'; g.fillRect(-3, -4, 6, 22);
      g.fillStyle = '#d7e3ea'; roundRect(g, -13, -14, 26, 11, 3); g.fill();
      g.restore();
      text(g, 'HAMMER', hx, hy + 22, 8, '#ffd94d', 'center');
    }
  });
  // Stones still to throw this end.
  text(g, 'STONES LEFT', x + 18, y + 226, 11, '#9fc6dd');
  TEAMS.forEach((team, t) => {
    const ry = y + 252 + t * 30;
    text(g, team.name, x + 18, ry, 13, '#f4f8fb');
    for (let i = 0; i < MATCH.stonesPerTeam; i++) {
      g.beginPath(); g.arc(x + 82 + i * 22, ry, 8, 0, 7);
      g.fillStyle = i < state.stonesLeft[t] ? team.handle : 'rgba(255,255,255,0.14)';
      g.fill();
    }
  });
  // Who is sitting shot right now.
  const live = state.stones.filter((s) => s.inPlay && inHouse(s))
    .sort((a, b) => distanceToTee(a) - distanceToTee(b));
  const shot = live[0];
  roundRect(g, x + 16, y + 330, w - 32, 62, 10);
  g.fillStyle = 'rgba(255,255,255,0.07)'; g.fill();
  if (shot) {
    const counting = live.filter((s) => s.team === shot.team &&
      (live.find((o) => o.team !== shot.team) === undefined ||
        distanceToTee(s) < distanceToTee(live.find((o) => o.team !== shot.team)))).length;
    text(g, `${TEAMS[shot.team].name} sitting ${counting}`, x + w / 2, y + 352, 17, TEAMS[shot.team].light, 'center', 900);
    text(g, 'closest stone counts the end', x + w / 2, y + 376, 12, '#9fc6dd', 'center', 400);
  } else {
    text(g, 'House is empty', x + w / 2, y + 352, 16, '#f4f8fb', 'center');
    text(g, 'first stone in sets the end', x + w / 2, y + 376, 12, '#9fc6dd', 'center', 400);
  }
  text(g, state.call || '', x + w / 2, y + 430, 14, '#ffd94d', 'center', 900);
  text(g, 'Plan the end: guard early,', x + w / 2, y + 466, 12, '#9fc6dd', 'center', 400);
  text(g, 'save the hammer for last.', x + w / 2, y + 486, 12, '#9fc6dd', 'center', 400);
}

export function drawShotHud(g, state) {
  const y = 632;
  roundRect(g, 28, y, 918, 72, 14);
  g.fillStyle = 'rgba(8,28,42,0.88)'; g.fill();
  g.strokeStyle = 'rgba(159,198,221,0.4)'; g.stroke();
  if (state.phase === 'aim') {
    text(g, 'YOUR SHOT', 52, y + 22, 15, '#ff7a6b', 'left', 900);
    text(g, weightName(state.power), 52, y + 48, 14, '#f4f8fb');
    // Power bar with weight zones.
    const bx = 230, bw = 430;
    const zones = [[0, 0.30, '#7fb069'], [0.30, 0.52, '#2e9e6b'], [0.52, 0.68, '#e0a100'], [0.68, 0.86, '#e06c00'], [0.86, 1, '#d93a3a']];
    for (const [a, b, c] of zones) { g.fillStyle = c; g.fillRect(bx + a * bw, y + 30, (b - a) * bw, 16); }
    g.fillStyle = '#ffffff';
    g.fillRect(bx + state.power * bw - 3, y + 24, 6, 28);
    text(g, 'GUARD', bx + 0.15 * bw, y + 60, 10, '#9fc6dd', 'center');
    text(g, 'DRAW', bx + 0.41 * bw, y + 60, 10, '#9fc6dd', 'center');
    text(g, 'HACK', bx + 0.60 * bw, y + 60, 10, '#9fc6dd', 'center');
    text(g, 'TAKE-OUT', bx + 0.77 * bw, y + 60, 10, '#9fc6dd', 'center');
    text(g, 'PEEL', bx + 0.93 * bw, y + 60, 10, '#9fc6dd', 'center');
    text(g, `CURL ${state.spin < 0 ? '◀ in-turn' : state.spin > 0 ? 'out-turn ▶' : 'straight'}`, 812, y + 24, 14, '#ffd94d', 'center', 900);
    text(g, 'Mouse aim · W/S weight · Q/E curl · Click throw', 812, y + 50, 12, '#c8dde9', 'center', 400);
  } else if (state.phase === 'sliding') {
    const mine = state.delivered && state.delivered.team === 0;
    text(g, mine ? 'SWEEP IT HOME!' : 'GOLD IS SLIDING…', 52, y + 24, 16, mine ? '#7fe0a8' : '#ffd94d', 'left', 900);
    text(g, mine ? 'Hold A sweep left · D sweep right · SPACE both — sweeping bends the line and carries it farther'
      : 'Watch the curl — plan your reply while it settles', 52, y + 50, 13, '#c8dde9', 'left', 400);
  } else {
    text(g, state.message || '', 52, y + 36, 16, '#f4f8fb', 'left', 900);
  }
}

export function drawBanner(g, title, lines, accent) {
  g.fillStyle = 'rgba(5,18,28,0.62)'; g.fillRect(0, 0, VIEW.w, VIEW.h);
  roundRect(g, 290, 196, 700, 300, 22);
  g.fillStyle = 'rgba(10,34,50,0.96)'; g.fill();
  g.strokeStyle = accent; g.lineWidth = 3; g.stroke();
  text(g, title, VIEW.w / 2, 262, 44, '#f4f8fb', 'center', 900);
  lines.forEach((line, i) => text(g, line, VIEW.w / 2, 326 + i * 36, 19, '#c8dde9', 'center', 400));
}

export function render(g, state) {
  drawBackdrop(g, state.time);
  text(g, String(Math.min(state.end, MATCH.ends)), 560, 58, 26, '#ffd94d', 'center', 900);
  text(g, `YOU ${state.total[0]} — ${state.total[1]} CPU`, 760, 46, 20, '#f4f8fb', 'center', 900);
  text(g, state.hammer === 0 ? 'hammer: YOU' : 'hammer: CPU', 760, 70, 13, '#9fc6dd', 'center');
  drawSheet(g);
  drawAimGuide(g, state);
  drawBrushTrail(g, state.stones);
  const live = state.stones.filter((s) => s.inPlay && inHouse(s))
    .sort((a, b) => distanceToTee(a) - distanceToTee(b));
  for (const s of state.stones) drawStone(g, s, live[0] === s);
  if (state.phase === 'aim') {
    drawStone(g, { team: 0, x: SHEET.hackX, y: 0, angle: 0, inPlay: true }, false);
  }
  drawSweepers(g, state);
  drawScoreboard(g, state);
  drawShotHud(g, state);
  if (state.phase === 'title') {
    drawBanner(g, 'GRANITE & GOLD', [
      'Four ends. Eight stones a side. Closest to the button counts.',
      'Aim with the mouse, set weight with W/S, curl with Q/E, click to throw.',
      'Then sweep: A and D bend the line, SPACE carries it home.',
      'Click or press ENTER to take the ice.',
    ], '#ffd94d');
  } else if (state.phase === 'endScore') {
    drawBanner(g, state.message, [
      `Score:  YOU ${state.total[0]} — ${state.total[1]} CPU`,
      state.hammer === 0 ? 'You hold the hammer next end.' : 'Gold holds the hammer next end.',
      'Click to start the next end.',
    ], '#7fe0a8');
  } else if (state.phase === 'matchEnd') {
    drawBanner(g, state.message, [
      `Final:  YOU ${state.total[0]} — ${state.total[1]} CPU`,
      'Click or press R for a rematch.',
    ], '#ffd94d');
  }
}
