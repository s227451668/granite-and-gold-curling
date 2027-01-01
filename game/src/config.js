// Sheet geometry and match constants for Granite & Gold, in sheet units.
// x runs hack -> house, y runs across the sheet; the tee is the scoring centre.
export const SHEET = {
  hackX: 6, hogX: 54, teeX: 82, backX: 96, halfWidth: 16,
  houseRings: [13, 9, 4.5, 1.8], stoneRadius: 1.45,
};
export const MATCH = { ends: 4, stonesPerTeam: 8 };
export const TEAMS = [
  { id: 0, name: 'YOU', label: 'Ruby', handle: '#d93a3a', dark: '#8f1d22', light: '#ff7a6b' },
  { id: 1, name: 'CPU', label: 'Gold', handle: '#f2b705', dark: '#9a7200', light: '#ffd94d' },
];
export const PHYSICS = {
  friction: 3.15,          // units/s^2, plain ice
  sweptFriction: 2.25,     // sweeping polishes the path: the stone carries farther
  curlStrength: 0.20,      // lateral bend grows as the stone slows
  sweepBend: 0.55,         // sweeping one side visibly bends the line that way
  restitution: 0.94,       // granite on granite keeps most of its pace
  stopSpeed: 0.12,
};
export const SHOT_WEIGHTS = [
  { upTo: 0.30, name: 'GUARD weight' },
  { upTo: 0.52, name: 'DRAW weight' },
  { upTo: 0.68, name: 'HACK weight' },
  { upTo: 0.86, name: 'TAKE-OUT weight' },
  { upTo: 1.01, name: 'PEEL weight' },
];
export function weightName(power) {
  return SHOT_WEIGHTS.find((w) => power <= w.upTo).name;
}
export function powerToSpeed(power) { return 15 + power * 17; }
export function speedToPower(speed) { return (speed - 15) / 17; }
