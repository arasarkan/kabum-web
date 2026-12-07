// Every drawing in the game. Flat shapes, one thick ink line, slightly off-kilter on purpose.
const INK = '#2a1840';

const FACES = {
  happy: (x, y, s) => `${eyes(x, y, s)}<path d="M${x - 9 * s} ${y + 6 * s}q${9 * s} ${11 * s} ${18 * s} 0" fill="#e8365d"/>`,
  worried: (x, y, s) => `${eyes(x, y, s, 1.35)}<path d="M${x - 15 * s} ${y - 13 * s}l${8 * s} ${-3 * s}M${x + 15 * s} ${y - 13 * s}l${-8 * s} ${-3 * s}M${x - 7 * s} ${y + 12 * s}q${7 * s} ${-9 * s} ${14 * s} 0" fill="none"/>`,
  boom: (x, y, s) => `<path d="M${x - 15 * s} ${y - 7 * s}l${8 * s} ${8 * s}m0 ${-8 * s}l${-8 * s} ${8 * s}M${x + 7 * s} ${y - 7 * s}l${8 * s} ${8 * s}m0 ${-8 * s}l${-8 * s} ${8 * s}" fill="none"/><ellipse cx="${x}" cy="${y + 12 * s}" rx="${5 * s}" ry="${6 * s}" fill="${INK}"/>`,
};

function eyes(x, y, s, k = 1) {
  const r = 4.2 * s * k;
  return [-10, 10].map((d) => `<circle cx="${x + d * s}" cy="${y - 2 * s}" r="${r}" fill="${INK}" stroke="none"/><circle cx="${x + d * s + r * 0.35}" cy="${y - 2 * s - r * 0.4}" r="${r * 0.35}" fill="#fff" stroke="none"/>`).join('');
}

const cheeks = (x, y, c) => `<ellipse cx="${x - 18}" cy="${y + 5}" rx="4.5" ry="3" fill="${c}" stroke="none"/><ellipse cx="${x + 18}" cy="${y + 5}" rx="4.5" ry="3" fill="${c}" stroke="none"/>`;

// screen colour, face position and scale, body
const CHARACTERS = {
  simit: {
    color: '#ffb52e', face: [50, 44, 0.85],
    body: `<path fill-rule="evenodd" d="M50 10c25-2 41 17 40 41-1 24-18 40-41 39C26 89 9 73 10 49 11 27 27 11 50 10zM51 59c-9 0-14 5-13 12 1 6 6 10 13 9 7 0 12-5 11-11-1-6-5-10-11-10z" fill="#e07f2c"/>
      <g fill="#fff3cf" stroke="none">${[[24, 34, 30], [34, 20, 70], [66, 19, -50], [78, 33, 10], [82, 55, -30], [18, 55, 60], [26, 72, 20], [75, 73, 50]].map(([x, y, r]) => `<ellipse cx="${x}" cy="${y}" rx="3.6" ry="2" transform="rotate(${r} ${x} ${y})"/>`).join('')}</g>`,
  },
  tursu: {
    color: '#8fd14a', face: [50, 44, 0.8],
    body: `<path d="M49 6c17-1 25 15 24 34 0 12 3 18 1 31-2 15-11 23-24 23-14 0-23-9-24-24-1-12 2-18 1-30C26 20 33 7 49 6z" fill="#4fa83a"/>
      <g fill="#86cf5c" stroke="none"><circle cx="37" cy="23" r="3"/><circle cx="61" cy="20" r="2.6"/><circle cx="64" cy="68" r="3.2"/><circle cx="38" cy="72" r="2.8"/><circle cx="50" cy="84" r="2.4"/></g>`,
  },
  lokum: {
    color: '#ff8fc0', face: [49, 58, 1],
    body: `<path d="M14 34l20-18 54 4-2 52-19 18-53-4z" fill="#ff5d9e"/><path d="M14 34l53 4 21-18M67 38v52" fill="none"/><path d="M15 34l19-17 53 4-20 17z" fill="#ffc3dd"/>
      <g fill="#fff" stroke="none"><circle cx="39" cy="25" r="2"/><circle cx="55" cy="28" r="2.4"/><circle cx="66" cy="24" r="1.8"/><circle cx="76" cy="62" r="2"/><circle cx="24" cy="80" r="2"/></g>`,
  },
  cay: {
    color: '#ff7a59', face: [50, 55, 0.8],
    body: `<path d="M18 86c10 8 54 8 64 0l-3-5H21z" fill="#fff8ea"/><path d="M28 14c17-4 27-3 44 0-1 17-9 24-8 35 1 12 9 16 7 26-2 9-39 9-42 0-2-9 6-15 7-26 1-12-7-18-8-35z" fill="#fff8ea"/>
      <path d="M31 27c14 3 25 3 38 0-2 9-6 15-5 22 1 12 9 16 7 26-2 9-39 9-42 0-2-9 6-15 7-26 1-8-4-14-5-22z" fill="#d0401f"/><path d="M40 8q-4-4 0-8M58 8q4-4 0-8" fill="none"/>`,
  },
  karpuz: {
    color: '#58c98b', face: [50, 47, 0.85],
    body: `<path d="M6 29c30-8 58-8 88 0 0 34-19 61-45 62C23 90 6 62 6 29z" fill="#2f9d57"/><path d="M15 31c24-6 46-6 70 0-2 27-16 46-36 47-19-1-33-20-34-47z" fill="#ff4d5e"/>
      <g fill="${INK}" stroke="none"><ellipse cx="27" cy="36" rx="2" ry="3.4"/><ellipse cx="73" cy="36" rx="2" ry="3.4"/><ellipse cx="41" cy="68" rx="2" ry="3.2"/><ellipse cx="60" cy="67" rx="2" ry="3.2"/></g>`,
  },
  patlican: {
    color: '#b58cff', face: [50, 60, 1],
    body: `<path d="M50 21c14 0 17 14 22 25 7 14 10 22 6 33-4 10-14 15-28 15s-25-5-29-15c-4-11 0-20 6-33 5-11 9-25 23-25z" fill="#6b3fb5"/><path d="M50 30c-8 5-17 4-21-3 5 0 7-6 13-8 1-6 2-9 7-14 5 3 6 7 6 13 7 1 10 7 15 9-5 7-13 8-20 3z" fill="#4fa83a"/>`,
  },
  misir: {
    color: '#ffe14d', face: [50, 42, 0.8],
    body: `<path d="M50 5c16 1 23 18 23 37 0 23-9 43-23 43S27 65 27 42C27 22 35 5 50 5z" fill="#ffcb1f"/>
      <g fill="none" stroke="#e89b12" stroke-width="2.4"><path d="M36 18q14 6 28 0M31 62q19 8 38 0M35 73q15 6 30 0"/></g>
      <path d="M50 95C30 95 15 78 14 52c12 5 24 18 28 31M50 95c20 0 35-17 36-43-12 5-24 18-28 31M42 83q8 5 16 0" fill="#58b847"/>`,
  },
  nazar: {
    color: '#4fb9ff', face: [50, 53, 0.8],
    body: `<circle cx="50" cy="53" r="40" fill="#1d52c9"/><circle cx="50" cy="53" r="29" fill="#fff8ea"/><circle cx="50" cy="53" r="23" fill="#63cdf7" stroke="none"/><path d="M44 13q6-12 12 0" fill="none"/>`,
  },
};

/** Screen colour of every character; also the list of who exists. */
export const COLORS = Object.fromEntries(Object.entries(CHARACTERS).map(([id, c]) => [id, c.color]));

export function character(id, mood = 'happy') {
  const c = CHARACTERS[id], [x, y, s] = c.face;
  const soot = mood === 'boom' ? `<g fill="${INK}" stroke="none" opacity=".55"><ellipse cx="32" cy="30" rx="8" ry="5" transform="rotate(-30 32 30)"/><ellipse cx="68" cy="70" rx="9" ry="5" transform="rotate(20 68 70)"/></g>` : '';
  return `<svg class="char" viewBox="-4 -6 108 108" aria-hidden="true"><g stroke="${INK}" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">${c.body}${soot}${cheeks(x, y, '#ff9fb0')}${FACES[mood](x, y, s)}</g></svg>`;
}

/** mood: calm, nervous, panic, sleep */
export function bomb(mood = 'calm') {
  const face = {
    calm: `${eyes(70, 100, 1.5)}<path d="M58 113q12 12 24 0" fill="#e8365d"/>`,
    nervous: `${eyes(70, 98, 1.5, 1.2)}<path d="M55 117q5-6 10 0t10 0 10 0" fill="none" stroke="#fff8ea"/>`,
    sleep: `<path d="M43 99q12 10 24 0M73 99q12 10 24 0" fill="none" stroke="#fff8ea"/><ellipse cx="70" cy="121" rx="6" ry="5" fill="#e8365d"/>`,
    panic: `<g fill="#fff8ea"><circle cx="53" cy="96" r="13"/><circle cx="87" cy="96" r="13"/></g><g fill="${INK}" stroke="none"><circle cx="53" cy="98" r="4"/><circle cx="87" cy="98" r="4"/></g><ellipse cx="70" cy="123" rx="13" ry="9" fill="#e8365d"/>`,
  }[mood];
  const whiteEyes = mood === 'panic' || mood === 'sleep' ? '' : `<g fill="#fff8ea" stroke="none"><circle cx="55" cy="97" r="12"/><circle cx="85" cy="97" r="12"/></g>`;
  return `<svg class="bomb ${mood}" viewBox="0 -14 140 170" aria-hidden="true"><g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M78 42c2-18 12-26 24-22 9 3 11-5 13-9" fill="none" stroke="#fff8ea" stroke-width="13"/><path d="M78 42c2-18 12-26 24-22 9 3 11-5 13-9" fill="none" stroke="#b9783f" stroke-width="7"/>
    <g class="spark"><path d="M116-8l4 11 11-3-6 10 9 7-12 2 1 12-9-8-9 7 2-12-11-3 10-6-4-10 10 4z" fill="#ffd21f" stroke-width="3.5"/></g>
    <path d="M53 42l34-4 3 17-35 3z" fill="#5b4a7d"/><path d="M70 50c34-1 58 21 57 52-1 29-25 49-57 49-33 0-58-20-57-50 1-29 25-50 57-51z" fill="#43305f"/>
    <path d="M28 88c3-12 10-19 20-23" fill="none" stroke="#8b76b5" stroke-width="7"/>${whiteEyes}${face}</g></svg>`;
}

export function heart(full) {
  return `<svg class="heart" viewBox="0 0 30 28" aria-hidden="true"><path d="M15 25C5 18 2 13 3 8c1-6 9-7 12-1 3-6 11-5 12 1 1 5-2 10-12 17z" fill="${full ? '#ff3f5f' : 'none'}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/></svg>`;
}

export function burst() {
  const pts = [];
  for (let i = 0; i < 28; i++) {
    const r = i % 2 ? 62 + ((i * 7) % 5) * 3 : 92 + ((i * 11) % 7) * 2;
    const a = (i / 28) * Math.PI * 2;
    pts.push(`${(110 + Math.cos(a) * r).toFixed(1)},${(110 + Math.sin(a) * r).toFixed(1)}`);
  }
  return `<svg class="burst" viewBox="0 0 220 220" aria-hidden="true"><polygon points="${pts.join(' ')}" fill="#ffd21f" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/></svg>`;
}
