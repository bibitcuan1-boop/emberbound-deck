// Tiny WebAudio blips, synthesized — no audio assets. Created lazily on
// first user gesture so Chrome's autoplay policy is never tripped.
let ctx = null;
let muted = false;
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }
function tone(freq, dur, type = 'triangle', gain = 0.08, slideTo = null) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur);
  } catch { /* audio is decoration; never break the game for it */ }
}
export const sfx = {
  play:   () => tone(520, 0.12, 'triangle', 0.06, 780),
  hit:    () => tone(160, 0.16, 'sawtooth', 0.07, 70),
  block:  () => tone(300, 0.1, 'square', 0.04, 220),
  hurt:   () => tone(110, 0.25, 'sawtooth', 0.09, 55),
  gold:   () => { tone(880, 0.09, 'sine', 0.06); setTimeout(() => tone(1320, 0.12, 'sine', 0.06), 70); },
  reward: () => [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.07), i * 90)),
  death:  () => tone(220, 0.7, 'triangle', 0.09, 40),
  win:    () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.08), i * 130)),
};
