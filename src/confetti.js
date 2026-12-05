// Paper confetti for the winner: ink-outlined scraps, ribbons and stars that flutter as they fall.
const COLORS = ['#ff3f5f', '#3fc1f7', '#7fd65a', '#ffd21f', '#b58cff', '#ff8fc0', '#fff8ea'];
const INK = '#2a1840';
const SHAPES = ['scrap', 'scrap', 'scrap', 'strip', 'dot', 'star', 'star'];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** Puts a confetti layer behind the screen's content. It stops by itself once the screen is replaced. */
export function confetti(host) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.createElement('canvas');
  canvas.className = 'confetti';
  canvas.setAttribute('aria-hidden', 'true');
  host.prepend(canvas);
  const g = canvas.getContext('2d');
  let w = 0, h = 0, last = performance.now(), drizzle = 0, rain = 0;
  const bits = [];

  function fit() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  fit();
  addEventListener('resize', fit);

  function add(x, y, angle, speed, spread) {
    const a = angle + (Math.random() - 0.5) * spread, v = speed * (0.55 + Math.random() * 0.6);
    bits.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      shape: pick(SHAPES), color: pick(COLORS), size: 9 + Math.random() * 9,
      spin: Math.random() * 6.28, spinV: (Math.random() - 0.5) * 14, flip: Math.random() * 6.28, flipV: 6 + Math.random() * 8,
      sway: Math.random() * 6.28, life: 0,
    });
  }

  /** A burst from (x, y) towards angle (radians, 0 = right, -π/2 = up). */
  function burst(x, y, angle = -Math.PI / 2, count = 70, speed = 900, spread = 0.9) {
    if (still) return;
    for (let i = 0; i < count; i++) add(x, y, angle, speed, spread);
  }

  function draw(b) {
    const s = b.size, squash = Math.cos(b.flip);
    g.save();
    g.translate(b.x, b.y);
    g.rotate(b.spin);
    g.scale(1, Math.abs(squash) < 0.12 ? 0.12 : squash);
    g.fillStyle = squash < 0 ? shade(b.color) : b.color;
    g.strokeStyle = INK; g.lineWidth = 2; g.lineJoin = 'round'; g.lineCap = 'round';
    g.beginPath();
    if (b.shape === 'scrap') g.rect(-s / 2, -s * 0.35, s, s * 0.7);
    else if (b.shape === 'dot') g.arc(0, 0, s * 0.4, 0, 6.28);
    else if (b.shape === 'star') for (let i = 0; i < 10; i++) { const r = i % 2 ? s * 0.28 : s * 0.62, a = i * Math.PI / 5 - Math.PI / 2; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    else if (b.shape === 'strip') g.rect(-s * 0.8, -s * 0.16, s * 1.6, s * 0.32);
    g.closePath(); g.fill(); g.stroke();
    g.restore();
  }

  function frame(now) {
    if (!canvas.isConnected) { removeEventListener('resize', fit); return; }
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // after the opening bursts, a gentle shower keeps falling from the top
    drizzle += dt;
    if (!still && drizzle > 1.2) {
      rain += dt * (drizzle < 5 ? 26 : 9);
      for (; rain >= 1; rain--) add(Math.random() * w, -20, Math.PI / 2, 120, 0.6);
    }
    g.clearRect(0, 0, w, h);
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.life += dt;
      b.vy += 1300 * dt;
      const drag = Math.pow(b.shape === 'strip' ? 0.15 : 0.2, dt); // paper slows quickly in the air
      b.vx *= drag; b.vy *= drag;
      b.vy = Math.min(b.vy, b.shape === 'dot' ? 260 : 190);
      b.sway += dt * 3;
      b.x += (b.vx + Math.sin(b.sway) * 40) * dt;
      b.y += b.vy * dt;
      b.spin += b.spinV * dt * 0.3;
      b.flip += b.flipV * dt;
      if (b.y > h + 40) bits.splice(i, 1);
      else draw(b);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  return { burst };
}

/** The back of the paper: a touch darker. */
function shade(hex) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.round(v * 0.78).toString(16).padStart(2, '0');
  return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`;
}
