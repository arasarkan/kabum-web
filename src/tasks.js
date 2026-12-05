// The little jobs; their titles and hints are in strings.js. Each start(area, api) builds its own toy in `area` and may return a cleanup.
// api: done(), oops() (costs fuse time), every(fn) (called ~60×/s with dt), meter(0..1)
import { loudness, sensors } from './sensors.js';
import { COLORS, bomb, character } from './art.js';
import { play } from './sound.js';
import { t } from './strings.js';
import { isRound } from './shapes.js';

const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** A cheerful teapot over a tulip glass on its saucer. The pot turns around its middle (95, 70). */
const TEA_SCENE = `<svg class="tea" viewBox="0 0 260 320" aria-hidden="true">
  <defs><clipPath id="tulip"><path d="M126 140C126 175 140 185 140 205C140 228 130 245 132 275L188 275C190 245 180 228 180 205C180 185 194 175 194 140Z"/></clipPath></defs>
  <g stroke="#2a1840" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="160" cy="292" rx="70" ry="13" fill="#2a1840"/>
    <ellipse cx="160" cy="284" rx="70" ry="14" fill="#fff8ea"/>
    <ellipse cx="160" cy="284" rx="44" ry="7" fill="none" stroke="#ff3f5f" stroke-width="4"/>
    <g class="stream" style="opacity:0">
      <line x1="159" y1="96" x2="159" y2="275" stroke-width="12"/>
      <line x1="159" y1="96" x2="159" y2="275" stroke="#b8380f" stroke-width="5"/>
    </g>
    <path d="M126 140C126 175 140 185 140 205C140 228 130 245 132 275L188 275C190 245 180 228 180 205C180 185 194 175 194 140Z" fill="#e6f6ff" stroke="none"/>
    <rect class="tea-fill" x="118" y="275" width="84" height="10" fill="#b8380f" stroke="none" clip-path="url(#tulip)"/>
    <path d="M126 140C126 175 140 185 140 205C140 228 130 245 132 275L188 275C190 245 180 228 180 205C180 185 194 175 194 140Z" fill="none"/>
    <path d="M137 152c0 14 6 22 9 30" fill="none" stroke="#fff" stroke-width="5" opacity=".9"/>
    <g class="steam" style="opacity:0" fill="none" stroke="#fff8ea" stroke-width="5">
      <path d="M150 128c-8-8 8-14 0-24"/><path d="M170 124c-8-8 8-14 0-24"/>
    </g>
    <g class="pot">
      <path d="M126 76c14-2 24-12 34-28" fill="none" stroke-width="15"/>
      <path d="M126 76c14-2 24-12 34-28" fill="none" stroke="#ff3f5f" stroke-width="6"/>
      <path d="M58 56c-24 0-26 34-2 34" fill="none" stroke-width="13"/>
      <path d="M58 56c-24 0-26 34-2 34" fill="none" stroke="#ffd21f" stroke-width="5"/>
      <path d="M95 36c26 0 40 18 40 42s-16 34-40 34-40-10-40-34 14-42 40-42z" fill="#ff3f5f"/>
      <path d="M70 40q25-14 50 0" fill="#ffd21f"/>
      <circle cx="95" cy="28" r="7" fill="#ffd21f"/>
      <circle cx="74" cy="62" r="5" fill="#fff8ea" stroke="none"/><circle cx="116" cy="92" r="4" fill="#fff8ea" stroke="none"/><circle cx="72" cy="94" r="3.5" fill="#fff8ea" stroke="none"/>
      <circle cx="86" cy="76" r="4" fill="#2a1840" stroke="none"/><circle cx="104" cy="76" r="4" fill="#2a1840" stroke="none"/>
      <path d="M88 86q7 7 14 0" fill="none" stroke-width="4"/>
      <circle cx="80" cy="84" r="4" fill="#ff9fb0" stroke="none"/><circle cx="110" cy="84" r="4" fill="#ff9fb0" stroke="none"/>
    </g>
  </g>
</svg>`;
const shuffle = (list) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const button = (cls, html) => {
  const b = document.createElement('button');
  b.className = cls;
  b.innerHTML = html;
  return b;
};
const onTap = (el, fn) => el.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(e); });

const motion = () => sensors.hasMotion;
const tilt = () => sensors.hasTilt;
const mic = () => sensors.hasMic;

/** Fills while `ok()` holds, drains otherwise; finished after `seconds`. */
function keep(api, seconds, ok, drain = 1) {
  let kept = 0;
  api.every((dt) => {
    kept = Math.max(0, kept + (ok() ? dt : -dt * drain));
    api.meter(kept / seconds);
    if (kept >= seconds) api.done();
  });
}

/** A job the table judges: shows a prompt, the button wakes up after a moment. */
function tableJob(area, api, text, long = false) {
  const sign = document.createElement('p');
  sign.className = long ? 'sign long' : 'sign small';
  sign.textContent = text;
  const b = button('big', t.approved);
  b.disabled = true;
  const timer = setTimeout(() => { b.disabled = false; }, 1800);
  b.addEventListener('click', api.done);
  area.append(sign, b);
  return () => clearTimeout(timer);
}

/** A shiny party balloon; its colour comes from the button's --c. */
const BALLOON = `<svg class="air" viewBox="0 0 64 110" aria-hidden="true">
  <path d="M32 74c2 8-5 12-1 19s-4 10 0 16" fill="none" stroke="#2a1840" stroke-width="2.5" stroke-linecap="round"/>
  <path d="M27 77h10l-2-6h-6z" fill="var(--c)" stroke="#2a1840" stroke-width="3.5" stroke-linejoin="round"/>
  <path d="M32 72C14 70 4 52 4 34 4 16 16 4 32 4s28 12 28 30c0 18-10 36-28 38z" fill="var(--c)" stroke="#2a1840" stroke-width="4"/>
  <path d="M48 20c6 8 7 22 1 34-4 7-10 11-16 12 9-6 15-15 16-26 1-8 0-14-1-20z" fill="#2a1840" opacity=".16"/>
  <ellipse cx="20" cy="22" rx="6" ry="10" transform="rotate(28 20 22)" fill="#fff" opacity=".7"/>
  <circle cx="16" cy="37" r="2.6" fill="#fff" opacity=".7"/></svg>
  <svg class="bang" viewBox="-50 -50 100 100" aria-hidden="true"><path d="M0-46 9-18 36-30 20-6 46 6 17 13 26 40 0 22-26 40-17 13-46 6-20-6-36-30-9-18z" fill="var(--c)" stroke="#2a1840" stroke-width="4" stroke-linejoin="round"/></svg>`;

const BALLOONS = ['#ff3f5f', '#3fc1f7', '#ffd21f', '#7fd65a', '#b58cff', '#ff8fc0', '#ffb52e'];

const WIRE_COLORS = ['#ff3f5f', '#2d8cff', '#ffd21f', '#3fb950']; // same order as t.wires

export const TASKS = [
  {
    id: 'tap', kind: 'touch',
    start(area, api) {
      let n = 15;
      const b = button('dome', n);
      onTap(b, () => {
        play.tap();
        b.textContent = --n;
        api.meter(1 - n / 15);
        if (n <= 0) api.done();
      });
      area.append(b);
    },
  },
  {
    id: 'wires', kind: 'touch',
    start(area, api) {
      const wires = WIRE_COLORS.map((color, i) => ({ color, name: t.wires[i] }));
      const word = pick(wires), ink = pick(wires.filter((w) => w !== word));
      const sign = document.createElement('p');
      sign.className = 'sign';
      sign.style.color = ink.color;
      sign.textContent = word.name;
      const row = document.createElement('div');
      row.className = 'wires';
      for (const w of shuffle(wires)) {
        const b = button('wire', '');
        b.style.setProperty('--wire', w.color);
        b.ariaLabel = w.name;
        onTap(b, () => {
          if (b.classList.contains('cut')) return;
          b.classList.add('cut');
          if (w === ink) api.done(); else api.oops();
        });
        row.append(b);
      }
      area.append(sign, row);
    },
  },
  {
    id: 'hold', kind: 'touch',
    start(area, api) {
      const b = button('dome', t.press);
      let held = 0, from = 0, down = false;
      onTap(b, () => { down = true; from = performance.now(); });
      const up = () => {
        if (!down) return;
        down = false;
        held = (performance.now() - from) / 1000;
        if (Math.abs(held - 3) < 0.45) { api.done(); return; }
        b.textContent = held < 3 ? t.early(held.toFixed(1)) : t.late(held.toFixed(1));
        play.bad();
      };
      for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, up);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      api.every(() => {
        if (!down) return;
        held = (performance.now() - from) / 1000;
        b.textContent = held < 1.2 ? held.toFixed(1) : '?';
      });
      area.append(b);
    },
  },
  {
    id: 'code', kind: 'touch',
    start(area, api) {
      const code = Array.from({ length: 4 }, () => Math.floor(Math.random() * 10)).join('');
      let typed = '';
      const sign = document.createElement('p');
      sign.className = 'sign';
      const pad = document.createElement('div');
      pad.className = 'pad';
      const show = () => { sign.textContent = typed.padEnd(4, '·'); };
      for (const d of '1234567890') {
        const b = button('key', d);
        onTap(b, () => {
          play.tap();
          typed += d;
          show();
          if (typed.length < 4) return;
          if (typed === code) { api.done(); return; }
          typed = '';
          play.bad();
          sign.textContent = code; // one more look
          pad.classList.add('off');
          timer = setTimeout(hide, 1300);
        });
        pad.append(b);
      }
      const hide = () => { pad.classList.remove('off'); show(); };
      sign.textContent = code;
      pad.classList.add('off');
      let timer = setTimeout(hide, 1600);
      area.append(sign, pad);
      return () => clearTimeout(timer);
    },
  },
  {
    id: 'order', kind: 'touch',
    start(area, api) {
      const box = document.createElement('div');
      box.className = 'scatter';
      const numbers = shuffle(Array.from({ length: 30 }, (_, i) => i + 1)).slice(0, 6);
      const sorted = [...numbers].sort((a, b) => a - b);
      numbers.forEach((n, i) => {
        const b = button('chip', n);
        b.style.setProperty('--r', `${((i * 37) % 24) - 12}deg`);
        onTap(b, () => {
          if (n !== sorted[0]) { api.oops(); return; }
          play.tap();
          sorted.shift();
          b.classList.add('gone');
          if (!sorted.length) api.done();
        });
        box.append(b);
      });
      area.append(box);
    },
  },
  {
    id: 'odd', kind: 'touch',
    start(area, api) {
      const box = document.createElement('div');
      box.className = 'crowd';
      const id = pick(Object.keys(COLORS)), odd = Math.floor(Math.random() * 16);
      for (let i = 0; i < 16; i++) {
        const b = button('face', character(id, i === odd ? 'worried' : 'happy'));
        b.ariaLabel = String(i + 1);
        onTap(b, () => (i === odd ? api.done() : api.oops()));
        box.append(b);
      }
      area.append(box);
    },
  },
  {
    id: 'wipe', kind: 'touch',
    start(area, api) {
      const box = document.createElement('div');
      box.className = 'soot';
      for (let i = 0; i < 35; i++) box.append(document.createElement('i'));
      let left = 35;
      const rub = (e) => {
        const el = document.elementFromPoint(e.clientX, e.clientY);
        if (el?.parentElement !== box || el.className) return;
        el.className = 'clean';
        left--;
        api.meter(1 - left / 35);
        if (left <= 0) api.done();
      };
      box.addEventListener('pointerdown', (e) => { box.setPointerCapture(e.pointerId); rub(e); });
      box.addEventListener('pointermove', rub);
      area.append(box);
    },
  },
  {
    id: 'say', kind: 'table',
    start: (area, api) => tableJob(area, api, t.three(pick(t.lists))),
  },
  {
    id: 'twister', kind: 'table',
    start: (area, api) => tableJob(area, api, pick(t.twisters), true),
  },
  {
    id: 'pop', kind: 'touch',
    start(area, api) {
      const sky = document.createElement('div');
      sky.className = 'sky';
      const total = 7;
      let left = total;
      for (let i = 0; i < total; i++) {
        const b = button('balloon', BALLOON);
        b.ariaLabel = String(i + 1);
        b.style.cssText = `--x:${4 + ((i * 3) % total) * 11.5}%;--c:${BALLOONS[i]};--t:${2.6 + (i % 3) * 0.7}s;--d:${-i * 0.9}s;--w:${1.4 + (i % 4) * 0.25}s`;
        onTap(b, () => {
          if (b.classList.contains('popped')) return;
          play.tap();
          b.classList.add('popped');
          api.meter(1 - --left / total);
          if (!left) api.done();
        });
        sky.append(b);
      }
      area.append(sky);
    },
  },
  {
    id: 'count', kind: 'touch',
    start(area, api) {
      const ids = Object.keys(COLORS), target = pick(ids);
      let timer;
      const round = () => {
        area.replaceChildren();
        const n = 2 + Math.floor(Math.random() * 5);
        const others = ids.filter((id) => id !== target);
        const faces = shuffle([...Array(n).fill(target), ...Array.from({ length: 9 - n }, () => pick(others))]);
        const box = document.createElement('div');
        box.className = 'crowd peek';
        box.innerHTML = faces.map((id) => `<span class="face">${character(id)}</span>`).join('');
        area.append(box);
        timer = setTimeout(() => {
          area.replaceChildren();
          const sign = document.createElement('p');
          sign.className = 'sign small';
          sign.textContent = t.howMany(t.characters[target][0]);
          const row = document.createElement('div');
          row.className = 'scatter answers';
          for (const k of shuffle([n, n + 1, n - 1, n + 2].filter((k) => k > 0))) {
            const b = button('chip', k);
            onTap(b, () => {
              if (k === n) api.done();
              else { api.oops(); round(); }
            });
            row.append(b);
          }
          area.append(sign, row);
        }, 1700);
      };
      round();
      return () => clearTimeout(timer);
    },
  },
  {
    id: 'pairs', kind: 'touch',
    start(area, api) {
      const box = document.createElement('div');
      box.className = 'cards';
      const ids = shuffle(Object.keys(COLORS)).slice(0, 3);
      let open = [], found = 0, timer;
      for (const id of shuffle([...ids, ...ids])) {
        const b = button('card', `<span>${character(id)}</span>`);
        b.style.setProperty('--c', COLORS[id]);
        onTap(b, () => {
          if (open.length === 2 || b.classList.contains('up')) return;
          play.tap();
          b.classList.add('up');
          open.push([b, id]);
          if (open.length < 2) return;
          const [[b1, a], [b2, c]] = open;
          if (a === c) {
            open = [];
            api.meter(++found / 3);
            if (found === 3) api.done();
          } else {
            timer = setTimeout(() => { b1.classList.remove('up'); b2.classList.remove('up'); open = []; }, 650);
          }
        });
        box.append(b);
      }
      area.append(box);
      return () => clearTimeout(timer);
    },
  },
  {
    id: 'math', kind: 'touch',
    start(area, api) {
      const ask = () => {
        area.replaceChildren();
        const times = Math.random() < 0.4;
        const a = 2 + Math.floor(Math.random() * (times ? 8 : 15)), b = 2 + Math.floor(Math.random() * (times ? 8 : 15));
        const answer = times ? a * b : a + b;
        const sign = document.createElement('p');
        sign.className = 'sign';
        sign.textContent = `${a} ${times ? '×' : '+'} ${b}`;
        const row = document.createElement('div');
        row.className = 'scatter';
        for (const k of shuffle([answer, answer + (times ? a : 1), answer - (times ? b : 2)])) {
          const btn = button('chip', k);
          onTap(btn, () => (k === answer ? api.done() : (api.oops(), ask())));
          row.append(btn);
        }
        area.append(sign, row);
      };
      ask();
    },
  },
  {
    id: 'circle', kind: 'touch',
    start(area, api) {
      const canvas = document.createElement('canvas');
      canvas.className = 'board';
      area.append(canvas);
      const size = canvas.getBoundingClientRect().width || 280;
      canvas.width = canvas.height = size * devicePixelRatio;
      const g = canvas.getContext('2d');
      g.scale(devicePixelRatio, devicePixelRatio);
      g.lineWidth = 9;
      g.lineCap = g.lineJoin = 'round';
      g.strokeStyle = '#2a1840';
      let points = [];
      const at = (e) => {
        const r = canvas.getBoundingClientRect();
        return { x: ((e.clientX - r.left) / r.width) * size, y: ((e.clientY - r.top) / r.height) * size };
      };
      canvas.addEventListener('pointerdown', (e) => {
        canvas.setPointerCapture(e.pointerId);
        g.clearRect(0, 0, size, size);
        points = [at(e)];
      });
      canvas.addEventListener('pointermove', (e) => {
        if (!points.length) return;
        const p = at(e), q = points.at(-1);
        g.beginPath();
        g.moveTo(q.x, q.y);
        g.lineTo(p.x, p.y);
        g.stroke();
        points.push(p);
      });
      canvas.addEventListener('pointerup', () => {
        if (isRound(points, size)) api.done();
        else if (points.length > 3) { play.bad(); canvas.classList.remove('nope'); void canvas.offsetWidth; canvas.classList.add('nope'); }
        points = [];
      });
    },
  },
  {
    id: 'needle', kind: 'touch',
    start(area, api) {
      const gauge = document.createElement('div');
      gauge.className = 'gauge';
      gauge.innerHTML = '<b></b><i></i>';
      const stop = button('dome small', t.stop);
      area.append(gauge, stop);
      const [zone, needle] = gauge.children;
      let from = 0.15 + Math.random() * 0.65, pos = 0, dir = 1, speed = 0.9;
      zone.style.cssText = `left:${from * 100}%;width:17%`;
      api.every((dt) => {
        pos += dir * speed * dt;
        if (pos > 1 || pos < 0) { dir = -dir; pos = Math.max(0, Math.min(1, pos)); }
        needle.style.left = `${pos * 100}%`;
      });
      onTap(stop, () => {
        if (pos >= from && pos <= from + 0.17) api.done();
        else { api.oops(); speed *= 1.15; }
      });
    },
  },
  {
    id: 'mash', kind: 'touch',
    start(area, api) {
      const row = document.createElement('div');
      row.className = 'feet';
      const sides = [button('dome small', t.left), button('dome small', t.right)];
      let next = 0, steps = 0;
      sides.forEach((b, side) => {
        onTap(b, () => {
          if (side !== next) return;
          play.tap();
          next = 1 - next;
          sides.forEach((s, i) => s.classList.toggle('dim', i !== next));
          api.meter(++steps / 20);
          if (steps >= 20) api.done();
        });
        row.append(b);
      });
      sides[1].classList.add('dim');
      area.append(row);
    },
  },
  {
    id: 'shake', kind: 'motion', needs: motion,
    start(area, api) {
      let sum = 0;
      api.every((dt) => {
        if (sensors.shake > 5) sum += dt;
        api.meter(sum / 1.6);
        if (sum >= 1.6) api.done();
      });
    },
  },
  {
    id: 'still', kind: 'motion', needs: motion,
    start(area, api) { keep(api, 3, () => sensors.shake < 0.6 && sensors.turn < 14, 2); },
  },
  {
    id: 'flip', kind: 'motion', needs: tilt,
    start(area, api) {
      keep(api, 1.2, () => {
        const { beta, gamma } = sensors.tilt, r = Math.PI / 180;
        return Math.cos(beta * r) * Math.cos(gamma * r) < -0.7;
      });
    },
  },
  {
    id: 'level', kind: 'motion', needs: tilt,
    start(area, api) {
      const plate = document.createElement('div');
      plate.className = 'plate';
      plate.innerHTML = '<b></b><i></i>';
      area.append(plate);
      const olive = plate.lastChild;
      // Balance around how the phone is being held right now, plus a nudge.
      const start = { ...sensors.tilt }, offX = (Math.random() < 0.5 ? -1 : 1) * 14, offY = 12;
      let x = 0, y = 0;
      keep(api, 2, () => {
        x += (Math.max(-1, Math.min(1, (sensors.tilt.gamma - start.gamma + offX) / 25)) - x) * 0.2;
        y += (Math.max(-1, Math.min(1, (sensors.tilt.beta - start.beta + offY) / 25)) - y) * 0.2;
        olive.style.transform = `translate(${x * 85}px, ${y * 85}px)`;
        return Math.hypot(x, y) < 0.28;
      });
    },
  },
  {
    id: 'spin', kind: 'motion', needs: tilt,
    start(area, api) {
      let last = sensors.tilt.alpha, total = 0;
      api.every(() => {
        const a = sensors.tilt.alpha;
        total += ((a - last + 540) % 360) - 180;
        last = a;
        api.meter(Math.abs(total) / 330);
        if (Math.abs(total) >= 330) api.done();
      });
    },
  },
  {
    id: 'pour', kind: 'motion', needs: tilt,
    start(area, api) {
      area.insertAdjacentHTML('beforeend', TEA_SCENE);
      const $ = (s) => area.querySelector(s);
      const [pot, tea, stream, steam] = ['.pot', '.tea-fill', '.stream', '.steam'].map($);
      let full = 0;
      api.every((dt) => {
        const lean = Math.min(1, Math.abs(sensors.tilt.gamma) / 50); // the pot leans as far as the phone does
        pot.setAttribute('transform', `rotate(${lean * 40} 95 70)`);
        const pouring = lean >= 1;
        if (pouring) full = Math.min(1, full + dt / 1.5);
        const top = 275 - full * 125;
        tea.setAttribute('y', top);
        tea.setAttribute('height', 285 - top);
        stream.style.opacity = pouring ? 1 : 0;
        for (const line of stream.children) line.setAttribute('y2', top);
        api.meter(full);
        if (full >= 1) {
          steam.style.opacity = 1;
          api.done();
        }
      });
    },
  },
  {
    id: 'whack', kind: 'touch',
    start(area, api) {
      const GOAL = 8;
      const field = document.createElement('div');
      field.className = 'field';
      const ids = Object.keys(COLORS);
      const holes = Array.from({ length: 9 }, (_, i) => {
        const hole = document.createElement('div');
        hole.className = 'hole';
        const head = button('head', '');
        head.ariaLabel = String(i + 1);
        hole.append(head);
        field.append(hole);
        const state = { head, up: false, left: 0, bomb: false, hit: false };
        onTap(head, () => {
          if (!state.up || state.hit) return;
          state.hit = true;
          if (state.bomb) {
            api.oops();
            state.left = 0;
            return;
          }
          play.tap();
          head.innerHTML = character(state.id, 'boom');
          state.left = 0.25;
          api.meter(++hits / GOAL);
          if (hits >= GOAL) api.done();
        });
        return state;
      });
      area.append(field);
      let hits = 0, wait = 0.3;
      api.every((dt) => {
        for (const h of holes) {
          if (h.up && (h.left -= dt) <= 0) {
            h.up = false;
            h.head.classList.remove('up');
          }
        }
        if ((wait -= dt) > 0) return;
        wait = 0.4 + Math.random() * 0.3;
        const free = holes.filter((h) => !h.up && !h.head.classList.contains('up'));
        if (!free.length) return;
        const h = pick(free);
        Object.assign(h, { up: true, hit: false, bomb: Math.random() < 0.2, id: pick(ids), left: 0.75 + Math.random() * 0.35 });
        h.head.innerHTML = h.bomb ? bomb('nervous') : character(h.id);
        h.head.classList.add('up');
      });
    },
  },
  {
    id: 'candles', kind: 'sound', needs: mic,
    start(area, api) {
      const cake = document.createElement('div');
      cake.className = 'cake';
      cake.innerHTML = '<b></b><b></b><b></b>';
      area.append(cake);
      const flames = [...cake.children];
      let blown = 0;
      api.every((dt) => {
        blown = Math.max(0, blown + (loudness() > 0.06 ? dt : -dt * 0.3));
        flames.forEach((f, i) => f.classList.toggle('out', blown > (i + 1) * 0.4));
        api.meter(blown / 1.2);
        if (blown >= 1.2) api.done();
      });
    },
  },
  {
    id: 'shout', kind: 'sound', needs: mic,
    start(area, api) { keep(api, 1.1, () => loudness() > 0.12, 0.4); },
  },
  {
    id: 'hush', kind: 'sound', needs: mic,
    start(area, api) { keep(api, 3, () => loudness() < 0.035, 2); },
  },
];

