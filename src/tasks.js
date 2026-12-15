// The little jobs; their titles and hints are in strings.js. Each start(area, api) builds its own toy in `area` and may return a cleanup.
// api: done(), oops() (costs fuse time), every(fn) (called ~60×/s with dt), meter(0..1)
import { loudness, sensors } from './sensors.js';
import { COLORS, bomb, character } from './art.js';
import { play } from './sound.js';
import { t } from './strings.js';
import { isRound } from './shapes.js';

const pick = (list) => list[Math.floor(Math.random() * list.length)];

/** A chunky arrow pointing right; the task turns it. */
const ARROW = `<svg class="arrow" viewBox="-50 -50 100 100" aria-hidden="true"><path d="M-34-13H4V-32L36 0 4 32V13H-34Z" fill="var(--c)" stroke="#2a1840" stroke-width="6" stroke-linejoin="round"/><path d="M-26-5H8" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".55"/></svg>`;
const SWIPES = [[1, 0, 0], [0, 1, 90], [-1, 0, 180], [0, -1, -90]]; // dx, dy, arrow angle

/** A drippy chocolate cake on a plate; three striped candles. */
const CANDLE_X = [70, 120, 170];
const CAKE_SCENE = `<svg class="cake" viewBox="0 0 240 230" aria-hidden="true">
  <g stroke="#2a1840" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="120" cy="212" rx="106" ry="14" fill="#2a1840"/>
    <ellipse cx="120" cy="206" rx="106" ry="14" fill="#fff8ea"/>
    <path d="M30 108V194Q30 204 46 204H194Q210 204 210 194V108Z" fill="#8a4b2a"/>
    <path d="M32 164Q46 156 60 164T90 164T120 164T150 164T180 164T208 164" fill="none" stroke-width="13"/>
    <path d="M32 164Q46 156 60 164T90 164T120 164T150 164T180 164T208 164" fill="none" stroke="#ff8fc0" stroke-width="6"/>
    <path d="M26 108Q26 96 42 96H198Q214 96 214 108V120Q214 128 207 128Q200 128 200 122Q196 140 187 140Q178 140 177 124Q170 126 160 124Q156 150 145 150Q134 150 133 126Q120 128 108 124Q104 138 95 138Q86 138 85 124Q72 126 64 122Q60 144 50 144Q40 144 39 124Q30 124 26 118Z" fill="#fff8ea"/>
    <g stroke="none">${[[48, 108, 30, '#ff3f5f'], [92, 112, -40, '#3fc1f7'], [140, 106, 20, '#7fd65a'], [186, 110, -20, '#b58cff'], [112, 116, 60, '#ffd21f'], [160, 117, -60, '#ff3f5f'], [70, 116, 70, '#ffd21f']]
      .map(([x, y, r, c]) => `<rect x="${x - 5}" y="${y - 2}" width="10" height="4" rx="2" fill="${c}" transform="rotate(${r} ${x} ${y})"/>`).join('')}</g>
    ${CANDLE_X.map((x, i) => `<g class="candle">
      <rect x="${x - 8}" y="42" width="16" height="56" rx="4" fill="${['#3fc1f7', '#7fd65a', '#b58cff'][i]}" stroke="none"/>
      <path d="M${x - 8} 58l16-8M${x - 8} 74l16-8M${x - 8} 90l16-8" fill="none" stroke="#fff8ea" stroke-width="4" stroke-linecap="butt"/>
      <rect x="${x - 8}" y="42" width="16" height="56" rx="4" fill="none"/>
      <path d="M${x} 42v-7" fill="none" stroke-width="3.5"/>
      <g transform="translate(${x} 30)">
        <circle class="halo" r="24" fill="#fff3b0" stroke="none" opacity=".5"/>
        <g class="flame"><path d="M0-26C10-12 12-4 12 2 12 10 6 14 0 14S-12 10-12 2C-12-4-10-12 0-26Z" fill="#ffd21f" stroke-width="3.5"/>
        <path d="M0-8C5-2 6 2 6 5 6 8 3 10 0 10S-6 8-6 5C-6 2-5-2 0-8Z" fill="#ff8a1f" stroke="none"/></g>
        <path class="smoke" d="M0 4c-6-7 6-12 0-19s6-12 0-19" fill="none" stroke="#8d7aa3" stroke-width="4"/>
      </g>
    </g>`).join('')}
  </g>
</svg>`;
/** Pictures for the jobs that have nothing to tap: what to do with the phone, or with your voice. */
const PHONE = `<g class="phone">
    <rect x="52" y="34" width="56" height="112" rx="14" fill="#2a1840"/>
    <rect x="58" y="44" width="44" height="92" rx="8" fill="#fff8ea" stroke="none"/>
    <path d="M74 39h12" stroke="#5b4a7d" stroke-width="3"/>
    <g fill="#2a1840" stroke="none"><circle cx="71" cy="82" r="4.5"/><circle cx="89" cy="82" r="4.5"/></g>
    <circle cx="72.5" cy="80.5" r="1.6" fill="#fff" stroke="none"/><circle cx="90.5" cy="80.5" r="1.6" fill="#fff" stroke="none"/>
    <path class="mouth" d="M73 95q7 7 14 0" fill="none" stroke-width="3.5"/>
  </g>`;
const ILLOS = {
  shake: `${PHONE}<g class="lines" fill="none" stroke-width="5"><path d="M34 64q-8 16 0 32M22 56q-12 24 0 48M126 64q8 16 0 32M138 56q12 24 0 48"/></g>`,
  still: `${PHONE}<g class="zz" fill="#2a1840" stroke="none" font-family="Titan One, sans-serif"><text x="114" y="44" font-size="22">z</text><text x="128" y="26" font-size="16">z</text><text x="138" y="12" font-size="12">z</text></g>`,
  flip: `${PHONE}<g fill="none" stroke-width="5"><path d="M128 60c18 24 14 56-8 76"/><path d="M110 132l10 6 2-12" stroke-linejoin="round"/></g>`,
  spin: `<g fill="none" stroke-width="5"><path d="M30 104a52 52 0 1 0 22-62"/><path d="M42 36l11 6-7 11" stroke-linejoin="round"/></g>${PHONE}`,
};
const illo = (id) => `<svg class="illo ${id}" viewBox="0 0 160 180" aria-hidden="true"><g stroke="#2a1840" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${ILLOS[id]}</g></svg>`;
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

/** An upside-down striped paper cup for the shell game. */
const CUP = `<svg class="mug" viewBox="0 0 100 100" aria-hidden="true"><g stroke="#2a1840" stroke-width="5" stroke-linejoin="round">
  <path d="M24 10h52l14 76H10z" fill="#ff3f5f"/>
  <path d="M30 26h40M27 46h46M23 66h54" fill="none" stroke="#fff8ea" stroke-width="7" stroke-linecap="round"/>
  <rect x="5" y="82" width="90" height="13" rx="5" fill="#ffd21f"/>
  <ellipse cx="50" cy="10" rx="26" ry="4" fill="#c42848"/></g>
  <path d="M33 18 22 74" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".45"/></svg>`;

/** A woven basket for catching falling friends. */
const BASKET = `<svg viewBox="0 0 100 62" aria-hidden="true"><g stroke="#2a1840" stroke-width="5" stroke-linejoin="round">
  <path d="M8 16h84l-10 42H18z" fill="#c77d3a"/>
  <path d="M14 32h72M18 46h64M34 18l4 38M50 18v38M66 18l-4 38" fill="none" stroke="#8a4b2a" stroke-width="4"/>
  <path d="M8 16h84l-10 42H18z" fill="none"/>
  <rect x="3" y="7" width="94" height="12" rx="6" fill="#e9a25a"/></g></svg>`;

const LAMPS = ['#ff3f5f', '#3fc1f7', '#ffd21f', '#7fd65a'];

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
        const b = button('wire', '<i></i><i></i>');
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
      box.innerHTML = bomb('calm');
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
      area.innerHTML = illo('shake');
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
    start(area, api) {
      area.innerHTML = illo('still');
      keep(api, 3, () => sensors.shake < 0.6 && sensors.turn < 14, 2);
    },
  },
  {
    id: 'flip', kind: 'motion', needs: tilt,
    start(area, api) {
      area.innerHTML = illo('flip');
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
        olive.style.transform = `translate(calc(${x * 85} * var(--u)), calc(${y * 85} * var(--u)))`;
        return Math.hypot(x, y) < 0.28;
      });
    },
  },
  {
    id: 'spin', kind: 'motion', needs: tilt,
    start(area, api) {
      area.innerHTML = illo('spin');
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
    id: 'swipe', kind: 'touch',
    start(area, api) {
      const GOAL = 8;
      const pad = document.createElement('div');
      pad.className = 'swipe';
      area.append(pad);
      let done = 0, want = null, from = null, last = -1, timer;
      const next = () => {
        let k;
        do k = Math.floor(Math.random() * 4); while (k === last);
        last = k;
        const flip = done > 0 && Math.random() < 0.4; // red arrows: swipe the other way
        const [dx, dy, angle] = SWIPES[k];
        want = flip ? [-dx, -dy] : [dx, dy];
        pad.innerHTML = `<div class="sw${flip ? ' flip' : ''}" style="--a:${angle}deg;--c:${flip ? '#ff3f5f' : '#7fd65a'}">${ARROW}${flip ? `<b>${t.opposite}</b>` : ''}</div>`;
      };
      const judge = (x, y) => {
        const card = pad.firstChild;
        if (!want || !card) return;
        const horizontal = Math.abs(x) > Math.abs(y);
        const got = horizontal ? [Math.sign(x), 0] : [0, Math.sign(y)];
        if (got[0] !== want[0] || got[1] !== want[1]) {
          api.oops();
          pad.classList.remove('nope');
          void pad.offsetWidth;
          pad.classList.add('nope');
          return;
        }
        play.tap();
        want = null;
        card.style.setProperty('--x', `${got[0] * 140}%`);
        card.style.setProperty('--y', `${got[1] * 140}%`);
        card.classList.add('gone');
        api.meter(++done / GOAL);
        if (done >= GOAL) api.done();
        else timer = setTimeout(next, 160);
      };
      pad.addEventListener('pointerdown', (e) => { pad.setPointerCapture(e.pointerId); from = [e.clientX, e.clientY]; });
      pad.addEventListener('pointermove', (e) => {
        if (!from) return;
        const x = e.clientX - from[0], y = e.clientY - from[1];
        if (Math.hypot(x, y) < pad.clientWidth * 0.12) return; // judged as soon as the finger has clearly moved
        from = null;
        judge(x, y);
      });
      const lift = () => { from = null; };
      pad.addEventListener('pointerup', lift);
      pad.addEventListener('pointercancel', lift);
      next();
      return () => clearTimeout(timer);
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
    id: 'cups', kind: 'touch',
    start(area, api) {
      const table = document.createElement('div');
      table.className = 'cups';
      const slots = [0, 1, 2]; // where each cup stands
      const cups = slots.map((i) => {
        const b = button('cup', `<span class="under">${bomb('calm')}</span>${CUP}`);
        b.ariaLabel = String(i + 1);
        table.append(b);
        return b;
      });
      const place = () => cups.forEach((c, i) => c.style.setProperty('--p', slots[i]));
      let timers = [], ready = false, swaps = 5;
      const later = (ms, fn) => timers.push(setTimeout(fn, ms));
      const round = () => {
        ready = false;
        const under = Math.floor(Math.random() * 3);
        cups.forEach((c, i) => { c.classList.toggle('has', i === under); c.classList.remove('lift'); });
        table.classList.add('show'); // a look at where the bomb is
        later(1100, () => {
          table.classList.remove('show');
          let k = 0;
          const swap = () => {
            if (k++ >= swaps) { ready = true; return; }
            const a = Math.floor(Math.random() * 3), b = (a + 1 + Math.floor(Math.random() * 2)) % 3;
            [slots[a], slots[b]] = [slots[b], slots[a]];
            cups[a].classList.toggle('front', true);
            cups[b].classList.toggle('front', false);
            place();
            later(Math.max(230, 400 - swaps * 15), swap);
          };
          later(450, swap);
        });
      };
      cups.forEach((c) => onTap(c, () => {
        if (!ready) return;
        ready = false;
        c.classList.add('lift');
        if (c.classList.contains('has')) { later(350, api.done); return; }
        api.oops();
        later(450, () => cups.forEach((d) => d.classList.toggle('lift', d.classList.contains('has'))));
        swaps += 1;
        later(1500, round);
      }));
      place();
      area.append(table);
      round();
      return () => timers.forEach(clearTimeout);
    },
  },
  {
    id: 'simon', kind: 'touch',
    start(area, api) {
      const box = document.createElement('div');
      box.className = 'simon wait';
      const pads = LAMPS.map((c, i) => {
        const b = button('lamp', '');
        b.style.setProperty('--c', c);
        b.ariaLabel = String(i + 1);
        box.append(b);
        return b;
      });
      const seq = [];
      while (seq.length < 4) {
        const i = Math.floor(Math.random() * 4);
        if (i !== seq.at(-1)) seq.push(i);
      }
      let at = 0;
      const timers = [];
      const later = (ms, fn) => timers.push(setTimeout(fn, ms));
      const flash = (i, ms = 320) => {
        pads[i].classList.add('lit');
        play.note(i);
        later(ms, () => pads[i].classList.remove('lit'));
      };
      const replay = () => {
        box.classList.add('wait');
        at = 0;
        seq.forEach((i, k) => later(450 + k * 560, () => flash(i)));
        later(450 + seq.length * 560, () => box.classList.remove('wait'));
      };
      pads.forEach((b, i) => onTap(b, () => {
        if (box.classList.contains('wait')) return;
        flash(i, 180);
        if (i !== seq[at]) {
          api.oops();
          box.classList.add('wait');
          later(500, replay);
          return;
        }
        api.meter(++at / seq.length);
        if (at === seq.length) api.done();
      }));
      area.append(box);
      replay();
      return () => timers.forEach(clearTimeout);
    },
  },
  {
    id: 'wait', kind: 'touch',
    start(area, api) {
      const GOAL = 3;
      const b = button('dome', '');
      let hits = 0, left = 0, go = false;
      const arm = () => {
        go = false;
        left = 0.8 + Math.random() * 1.9;
        b.classList.remove('go');
        b.textContent = t.wait;
      };
      api.every((dt) => {
        if (go || (left -= dt) > 0) return;
        go = true;
        b.classList.add('go');
        b.textContent = t.now;
      });
      onTap(b, () => {
        if (!go) { api.oops(); arm(); return; }
        play.tap();
        api.meter(++hits / GOAL);
        if (hits >= GOAL) api.done(); else arm();
      });
      arm();
      area.append(b);
    },
  },
  {
    id: 'dial', kind: 'touch',
    start(area, api) {
      const combo = [];
      while (combo.length < 3) {
        const d = 1 + Math.floor(Math.random() * 9);
        if (d !== combo.at(-1)) combo.push(d);
      }
      const sign = document.createElement('p');
      sign.className = 'sign combo';
      sign.innerHTML = combo.map((d) => `<span>${d}</span>`).join('');
      const marks = [...sign.children];
      marks[0].className = 'now';
      const dial = document.createElement('div');
      dial.className = 'dial';
      const digits = Array.from({ length: 10 }, (_, d) => {
        const a = (d * 36 * Math.PI) / 180;
        return `<text x="${(34 * Math.sin(a)).toFixed(1)}" y="${(-34 * Math.cos(a) + 5).toFixed(1)}">${d}</text>`;
      }).join('');
      const ticks = Array.from({ length: 10 }, (_, d) => `<path d="M0-47v5" transform="rotate(${d * 36 + 18})"/>`).join('');
      dial.innerHTML = `<b></b><svg viewBox="-50 -50 100 100" aria-hidden="true">
        <circle r="47" fill="#43305f" stroke="#2a1840" stroke-width="4"/>
        <g stroke="#fff8ea" stroke-width="2" opacity=".5">${ticks}</g>
        <g fill="#fff8ea" font-family="Titan One, sans-serif" font-size="14" text-anchor="middle">${digits}</g>
        <circle r="20" fill="#d9cbe6" stroke="#2a1840" stroke-width="4"/>
        <path d="M-12-3h24v6h-24z" fill="#8d7aa3" stroke="#2a1840" stroke-width="2.5" stroke-linejoin="round"/>
      </svg>`;
      const face = dial.lastChild;
      let rot = 0, last = null, at = 0, shown = 0;
      const digitNow = () => ((Math.round(-rot / 36) % 10) + 10) % 10;
      const angle = (e) => {
        const r = dial.getBoundingClientRect();
        return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
      };
      dial.addEventListener('pointerdown', (e) => { dial.setPointerCapture(e.pointerId); last = angle(e); });
      dial.addEventListener('pointermove', (e) => {
        if (last === null) return;
        const a = angle(e);
        rot += ((a - last + 540) % 360) - 180;
        last = a;
        face.style.rotate = `${rot}deg`;
        const n = digitNow();
        if (n !== shown) { shown = n; play.tick(n % 2 === 0); }
      });
      const release = () => {
        if (last === null) return;
        last = null;
        rot = Math.round(rot / 36) * 36; // clicks into place
        face.style.rotate = `${rot}deg`;
        if (digitNow() !== combo[at]) return;
        play.tap();
        marks[at].className = 'ok';
        api.meter(++at / combo.length);
        if (at === combo.length) api.done();
        else marks[at].className = 'now';
      };
      dial.addEventListener('pointerup', release);
      dial.addEventListener('pointercancel', release);
      area.append(sign, dial);
    },
  },
  {
    id: 'catch', kind: 'touch',
    start(area, api) {
      const GOAL = 5, ids = Object.keys(COLORS);
      const field = document.createElement('div');
      field.className = 'catch';
      field.innerHTML = `<div class="basket">${BASKET}</div>`;
      const basket = field.firstChild;
      let bx = 50, caught = 0, wait = 0.3;
      const drops = [];
      const move = (e) => {
        const r = field.getBoundingClientRect();
        bx = Math.max(13, Math.min(87, ((e.clientX - r.left) / r.width) * 100));
        basket.style.left = `${bx}%`;
      };
      field.addEventListener('pointerdown', (e) => { field.setPointerCapture(e.pointerId); move(e); });
      field.addEventListener('pointermove', move);
      const drop = (d) => { d.el.remove(); drops.splice(drops.indexOf(d), 1); };
      api.every((dt) => {
        if ((wait -= dt) <= 0) {
          wait = 0.55 + Math.random() * 0.4;
          const bad = caught > 0 && Math.random() < 0.32;
          const el = document.createElement('div');
          el.className = 'drop';
          el.innerHTML = bad ? bomb('nervous') : character(pick(ids));
          const d = { el, bad, x: 10 + Math.random() * 80, y: -10, v: 30 + Math.random() * 18 };
          drops.push(d);
          field.append(el);
        }
        for (const d of [...drops]) {
          d.y += d.v * dt;
          if (d.y >= 78 && d.y <= 92 && Math.abs(d.x - bx) < 14) {
            drop(d);
            if (d.bad) { api.oops(); continue; }
            play.tap();
            basket.classList.remove('got');
            void basket.offsetWidth;
            basket.classList.add('got');
            api.meter(++caught / GOAL);
            if (caught >= GOAL) api.done();
          } else if (d.y > 112) drop(d);
          else d.el.style.cssText = `left:${d.x}%;top:${d.y}%`;
        }
      });
      area.append(field);
    },
  },
  {
    id: 'trace', kind: 'touch',
    start(area, api) {
      // a winding road from the bottom to the top, a new one every time
      const pts = [[30 + Math.random() * 40, 120]];
      let leftSide = Math.random() < 0.5;
      for (let i = 1; i <= 5; i++) {
        pts.push([leftSide ? 14 + Math.random() * 22 : 64 + Math.random() * 22, 120 - i * 21.5]);
        leftSide = !leftSide;
      }
      const samples = [];
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 1.5);
        for (let k = 0; k < n; k++) samples.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
      }
      samples.push(pts.at(-1));
      const line = pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');
      const [ex, ey] = pts.at(-1), [sx, sy] = pts[0];
      area.innerHTML = `<svg class="trace" viewBox="0 0 100 132" aria-hidden="true">
        <g fill="none" stroke-linejoin="round" stroke-linecap="round">
          <polyline points="${line}" stroke="#2a1840" stroke-width="20"/>
          <polyline class="road" points="${line}" stroke="#43305f" stroke-width="14"/>
          <polyline points="${line}" stroke="#fff8ea" stroke-width="1.6" stroke-dasharray="4 4" opacity=".6"/>
          <polyline class="done" points="" stroke="#7fd65a" stroke-width="9"/>
        </g>
        <circle cx="${sx}" cy="${sy}" r="7" fill="#7fd65a" stroke="#2a1840" stroke-width="3"/>
        <g transform="translate(${ex} ${ey})" stroke="#2a1840" stroke-width="3" stroke-linejoin="round">
          <path d="M-1 4V-16" stroke-linecap="round"/><path d="M-1-16h13l-4 5 4 5H-1z" fill="#ff3f5f"/>
        </g>
        <circle class="tip" cx="${sx}" cy="${sy}" r="5" fill="#fff8ea" stroke="#2a1840" stroke-width="2.5"/>
      </svg>`;
      const svg = area.firstChild, done = svg.querySelector('.done'), tip = svg.querySelector('.tip');
      let idx = 0, on = false;
      const at = (e) => {
        const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
        return [p.x, p.y];
      };
      const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
      const draw = () => {
        done.setAttribute('points', samples.slice(0, idx + 1).map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '));
        tip.setAttribute('cx', samples[idx][0]);
        tip.setAttribute('cy', samples[idx][1]);
        api.meter(idx / (samples.length - 1));
      };
      svg.addEventListener('pointerdown', (e) => {
        if (far(at(e), samples[idx]) > 13) return;
        on = true;
        svg.setPointerCapture(e.pointerId);
        svg.classList.remove('nope');
      });
      svg.addEventListener('pointermove', (e) => {
        if (!on) return;
        const p = at(e);
        let best = idx, gap = Infinity;
        for (let j = Math.max(0, idx - 8); j < Math.min(samples.length, idx + 30); j++) {
          const d = far(p, samples[j]);
          if (d < gap) { gap = d; best = j; }
        }
        if (gap > 11) { // off the road: carry on from where you left it
          on = false;
          api.oops();
          svg.classList.remove('nope');
          void svg.getBoundingClientRect();
          svg.classList.add('nope');
          return;
        }
        if (best <= idx) return;
        idx = best;
        draw();
        if (idx >= samples.length - 4) { on = false; api.done(); } // close enough to the flag
      });
      const lift = () => { on = false; };
      svg.addEventListener('pointerup', lift);
      svg.addEventListener('pointercancel', lift);
    },
  },
  {
    id: 'act', kind: 'table',
    start: (area, api) => tableJob(area, api, pick(t.acts), true),
  },
  {
    id: 'candles', kind: 'sound', needs: mic,
    start(area, api) {
      area.insertAdjacentHTML('beforeend', CAKE_SCENE);
      const cake = area.querySelector('.cake');
      const candles = shuffle([...cake.querySelectorAll('.candle')]); // they go out in a different order each time
      const STEP = 0.4;
      let blown = 0, out = 0;
      api.every((dt) => {
        const blowing = loudness() > 0.06;
        cake.classList.toggle('blowing', blowing);
        // a candle that went out stays out; only the one being blown now can flare up again
        blown = Math.max(out * STEP, blown + (blowing ? dt : -dt * 0.3));
        candles.forEach((c, i) => {
          const part = Math.max(0, Math.min(1, (blown - i * STEP) / STEP));
          if (part >= 1 && !c.classList.contains('out')) { c.classList.add('out'); out++; play.tap(); }
          c.style.setProperty('--size', (1 - part * 0.55).toFixed(2));
        });
        api.meter(blown / (STEP * candles.length));
        if (out === candles.length) api.done();
      });
    },
  },
  {
    id: 'shout', kind: 'sound', needs: mic,
    start(area, api) {
      area.innerHTML = `<div class="hushed loud">${bomb('panic')}<b>!!!</b></div>`;
      keep(api, 1.1, () => loudness() > 0.12, 0.4);
    },
  },
  {
    id: 'hush', kind: 'sound', needs: mic,
    start(area, api) {
      area.innerHTML = `<div class="hushed">${bomb('sleep')}<b>shh…</b></div>`;
      keep(api, 3, () => loudness() < 0.035, 2);
    },
  },
];

