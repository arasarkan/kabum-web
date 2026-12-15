// Toy-box sounds, all synthesised.
let ctx, muted = false;
export const isMuted = () => muted;
export const setMuted = (v) => { muted = v; };

export function audio() {
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, length, { type = 'triangle', gain = 0.2, slide = 1 } = {}) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + start, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(freq * slide, t + length);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + length);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + length);
}

function crash(length, gain) {
  if (!ctx || muted) return;
  const n = Math.ceil(ctx.sampleRate * length), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = buf;
  f.type = 'lowpass';
  f.frequency.setValueAtTime(3000, ctx.currentTime);
  f.frequency.exponentialRampToValueAtTime(80, ctx.currentTime + length);
  g.gain.value = gain;
  s.connect(f).connect(g).connect(ctx.destination);
  s.start();
}

export const play = {
  tick: (odd) => tone(odd ? 880 : 660, 0, 0.06, { type: 'square', gain: 0.05 }),
  tap: () => tone(520, 0, 0.07, { gain: 0.15, slide: 1.5 }),
  good: () => [660, 880, 1320].forEach((f, i) => tone(f, i * 0.07, 0.16)),
  bad: () => tone(190, 0, 0.3, { type: 'sawtooth', gain: 0.14, slide: 0.6 }),
  boom: () => { crash(1.4, 0.9); tone(110, 0, 0.9, { type: 'sine', gain: 0.6, slide: 0.3 }); },
  note: (i) => tone([523, 659, 784, 1047][i], 0, 0.3, { gain: 0.18 }),
  win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.28)),
};
