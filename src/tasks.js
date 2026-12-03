// The little jobs; their titles and hints are in strings.js. Each start(area, api) builds its own toy in `area` and may return a cleanup.
// api: done(), oops() (costs fuse time), every(fn) (called ~60×/s with dt), meter(0..1)
import { loudness, sensors } from './sensors.js';
import { COLORS, character } from './art.js';
import { play } from './sound.js';
import { t } from './strings.js';

const pick = (list) => list[Math.floor(Math.random() * list.length)];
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
    start(area, api) {
      const sign = document.createElement('p');
      sign.className = 'sign small';
      sign.textContent = t.three(pick(t.lists));
      const b = button('big', t.approved);
      b.disabled = true;
      const timer = setTimeout(() => { b.disabled = false; }, 1800);
      b.addEventListener('click', api.done);
      area.append(sign, b);
      return () => clearTimeout(timer);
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
    id: 'shout', kind: 'sound', needs: mic,
    start(area, api) { keep(api, 1.1, () => loudness() > 0.12, 0.4); },
  },
  {
    id: 'hush', kind: 'sound', needs: mic,
    start(area, api) { keep(api, 3, () => loudness() < 0.035, 2); },
  },
];
