// Motion and microphone. Tasks that need a sensor are only offered once it has really reported.
export const sensors = {
  hasMotion: false, hasTilt: false, hasMic: false,
  shake: 0, // current strength above gravity, m/s²
  turn: 0, // rotation speed, deg/s
  tilt: { beta: 0, gamma: 0, alpha: 0 },
};

let listening = false;

addEventListener('devicemotion', (e) => {
  const a = e.accelerationIncludingGravity;
  if (a?.x == null) return;
  sensors.hasMotion = true;
  sensors.shake = Math.abs(Math.hypot(a.x, a.y, a.z) - 9.81);
  const r = e.rotationRate;
  sensors.turn = r?.alpha == null ? 0 : Math.hypot(r.alpha, r.beta, r.gamma);
});
addEventListener('deviceorientation', (e) => {
  if (e.beta == null) return;
  sensors.hasTilt = true;
  sensors.tilt = { alpha: e.alpha ?? 0, beta: e.beta, gamma: e.gamma };
});

/** iPhones ask before sharing motion; must be called from a tap. */
export async function askMotion() {
  for (const E of [globalThis.DeviceMotionEvent, globalThis.DeviceOrientationEvent]) {
    try { await E?.requestPermission?.(); } catch { /* refused: motion tasks stay out */ }
  }
}

/** Resolves even if the permission prompt is ignored, so nobody gets stuck on the start screen. */
export function askMic(ctx) {
  return Promise.race([openMic(ctx), new Promise((done) => { setTimeout(done, 15000); })]);
}

let stream, analyser, samples;
async function openMic(ctx) {
  if (listening) return;
  try {
    // No echo cancellation: on Android it switches the phone into call mode, which turns the game's
    // sound down and hands the volume buttons to the call volume. The sound jobs keep the game quiet anyway.
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    analyser = ctx.createAnalyser();
    analyser.fftSize = 1024;
    samples = new Float32Array(analyser.fftSize);
    ctx.createMediaStreamSource(stream).connect(analyser); // measured only, never recorded or played
    listening = sensors.hasMic = true;
  } catch { sensors.hasMic = false; }
}

export function stopMic() {
  stream?.getTracks().forEach((t) => t.stop());
  listening = sensors.hasMic = false;
}

/** Loudness right now, about 0..0.5. */
export function loudness() {
  if (!listening) return 0;
  analyser.getFloatTimeDomainData(samples);
  let sum = 0;
  for (const s of samples) sum += s * s;
  return Math.sqrt(sum / samples.length);
}
