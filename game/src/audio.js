// Tiny WebAudio rink sounds: granite click, sliding rumble, brush swish.
// Everything is synthesised; the game ships no audio files.
let ctx = null;
function ensure() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
export function stoneClick(strength) {
  const ac = ensure(); if (!ac) return;
  const t = ac.currentTime, osc = ac.createOscillator(), gain = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(1900 + strength * 120, t);
  osc.frequency.exponentialRampToValueAtTime(700, t + 0.07);
  gain.gain.setValueAtTime(Math.min(0.22, 0.05 + strength * 0.03), t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  osc.connect(gain).connect(ac.destination);
  osc.start(t); osc.stop(t + 0.13);
}
export function sweepSwish() {
  const ac = ensure(); if (!ac) return;
  const t = ac.currentTime, len = ac.sampleRate * 0.18;
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buffer;
  const filter = ac.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 2600;
  const gain = ac.createGain(); gain.gain.value = 0.05;
  src.connect(filter).connect(gain).connect(ac.destination);
  src.start(t);
}
export function endChime() {
  const ac = ensure(); if (!ac) return;
  [523, 659, 784].forEach((freq, i) => {
    const t = ac.currentTime + i * 0.13, osc = ac.createOscillator(), gain = ac.createGain();
    osc.type = 'sine'; osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    osc.connect(gain).connect(ac.destination);
    osc.start(t); osc.stop(t + 0.42);
  });
}
