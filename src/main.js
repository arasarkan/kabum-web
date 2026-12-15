import '@fontsource/titan-one/latin.css';
import '@fontsource/titan-one/latin-ext.css';
import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-ext-600.css';
import './style.css';
import { COLORS, bomb, burst, character, heart } from './art.js';
import { Match, livesFor } from './match.js';
import { confetti } from './confetti.js';
import { TASKS } from './tasks.js';
import { askMic, askMotion, stopMic } from './sensors.js';
import { audio, isMuted, play, setMuted } from './sound.js';
import { setLanguage, t } from './strings.js';
import { startStats, track } from './stats.js';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import { App } from '@capacitor/app';

const inApp = Capacitor.isNativePlatform(); // the Play Store build; the app itself keeps the screen full and awake
const SITE = 'https://arasarkan.github.io/kabum-web/';

const app = document.getElementById('app');
const pauseBox = document.getElementById('pause');

const KIND_COLOR = { touch: '#ffd21f', motion: '#3fc1f7', sound: '#ff7fb4', table: '#7fd65a' };
const SKIP_COST = 3;
const HANDOVER_TIME = 2; // seconds the receiver always gets to grab the phone
const MISTAKE_COST = 2;

const saved = load();
const settings = { motion: saved.motion ?? true, mic: saved.mic ?? true };
let seats = (saved.seats ?? []).filter((id) => COLORS[id]);
let match = null;
let fuse = null; // the burning bomb: { left, total, mood, tick, odd, quiet, paused }
let cleanup = null; // of the current screen
let frameFns = []; // of the current task
let wakeLock = null;

// ---------- helpers ----------

function load() {
  try { return JSON.parse(localStorage.getItem('kabum')) ?? {}; } catch { return {}; }
}

/** How often each job has been dealt on this phone, so games stay evenly mixed from one match to the next. */
function loadDeck() {
  try {
    const d = JSON.parse(localStorage.getItem('kabum-deck'));
    if (d && typeof d.played === 'object') return d;
  } catch { /* fall through */ }
  return { played: {}, recent: [] };
}
const deck = loadDeck();
function saveDeck() {
  try { localStorage.setItem('kabum-deck', JSON.stringify(deck)); } catch { /* not remembered */ }
}

function save() {
  try {
    localStorage.setItem('kabum', JSON.stringify({ ...settings, seats, language: t.code, muted: isMuted() }));
  } catch { /* private browsing: nothing is remembered */ }
}

const name = (p) => t.characters[p.id][0];

/** Wobbly lettering: every letter sits a little differently. */
const letters = (text) => `<span aria-hidden="true">${[...text].map((c, i) => `<i style="--n:${i};--r:${[-5, 4, -2, 6, -4, 3][i % 6]}deg;--y:calc(${[0, 4, -3, 2, -2, 5][i % 6]} * var(--u))">${c === ' ' ? '&nbsp;' : c}</i>`).join('')}</span>`;

const lives = (p) => `<span class="lives" role="img" aria-label="${t.livesLeft(p.lives)}">${Array.from({ length: match.startLives }, (_, i) => heart(i < p.lives)).join('')}</span>`;

/** Replaces the whole screen and returns a selector for its parts. */
function show(kind, color, html) {
  cleanup?.();
  cleanup = null;
  frameFns = [];
  app.className = kind;
  app.style.setProperty('--bg', color);
  app.innerHTML = html;
  app.scrollTop = 0;
  wireMenu();
  return (selector) => app.querySelector(selector);
}

/** Top-left house button; mid-game it asks first. */
const MENU = `<button class="menu" aria-label="${'%'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11 12 3l9 8v10h-6v-6H9v6H3z"/></svg></button>`;
const menuButton = () => MENU.replace('%', t.menu);

function wireMenu() {
  const b = app.querySelector('.menu');
  if (b) tap(b, () => (match && !match.winner ? askLeave() : home()));
}

function tap(el, fn) {
  el.addEventListener('click', () => { audio(); play.tap(); fn(); });
}

function after(ms, fn) {
  const timer = setTimeout(fn, ms);
  cleanup = () => clearTimeout(timer);
}

async function keepAwake() {
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { /* the screen may dim, the game still works */ }
}

/** On phones: no browser bars, and no rotating while the phone is tilted about. */
async function fillScreen() {
  if (inApp || !matchMedia('(pointer: coarse)').matches) return;
  try {
    await document.documentElement.requestFullscreen?.({ navigationUI: 'hide' });
    await screen.orientation?.lock?.('portrait');
  } catch { /* not offered here */ }
}

// ---------- menus ----------

function home() {
  match = fuse = null;
  stopMic();
  wakeLock?.release?.();
  const $ = show('home', '#ff5a3c', `
    <h1 aria-label="${t.title.join('')}">${t.title.map(letters).join('')}</h1>
    ${bomb('calm')}
    <ol>${t.steps.map((s) => `<li>${s}</li>`).join('')}</ol>
    <button class="big">${t.play}</button>
    <p class="desk">${t.onPhone}</p>
    <div class="corner"><button class="plain language">${t.otherLanguage}</button><button class="plain mute"></button></div>
    <a class="credit" href="https://github.com/arasarkan" target="_blank" rel="noopener"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8"/></svg>arasarkan</a>`);
  tap($('.big'), lobby);
  tap($('.language'), () => {
    setLanguage(t.code === 'tr' ? 'en' : 'tr');
    save();
    home();
  });
  muteButton($('.mute'));
}

function muteButton(el) {
  const draw = () => { el.textContent = isMuted() ? t.soundOff : t.soundOn; };
  el.onclick = () => {
    audio();
    setMuted(!isMuted());
    save();
    play.tap();
    draw();
  };
  draw();
}

function lobby() {
  const $ = show('lobby', '#ffd21f', `
    ${menuButton()}
    <h2>${t.who}</h2>
    <p>${t.pickSeats}</p>
    <div class="cast"></div>
    <div class="switches">
      <button data-key="motion">${t.motion}</button>
      <button data-key="mic">${t.mic}</button>
    </div>
    <p class="note">${t.micNote}</p>
    <p class="each"></p>
    <button class="big"></button>`);
  const draw = () => {
    $('.cast').innerHTML = Object.entries(COLORS).map(([id, color]) => {
      const n = seats.indexOf(id) + 1;
      return `<button data-id="${id}" aria-pressed="${n > 0}" style="--c:${color}">${character(id)}<span>${t.characters[id][0]}</span>${n ? `<b>${n}</b>` : ''}</button>`;
    }).join('');
    for (const b of app.querySelectorAll('.switches button')) b.setAttribute('aria-pressed', settings[b.dataset.key]);
    $('.note').hidden = !settings.mic;
    $('.big').disabled = seats.length < 2;
    $('.big').textContent = seats.length < 2 ? t.needTwo : t.start(seats.length);
    $('.each').textContent = seats.length < 2 ? '' : t.livesEach(livesFor(seats.length));
  };
  $('.cast').addEventListener('click', (e) => {
    const id = e.target.closest('button')?.dataset.id;
    if (!id) return;
    audio();
    play.tap();
    seats = seats.includes(id) ? seats.filter((s) => s !== id) : [...seats, id];
    save();
    draw();
  });
  for (const b of app.querySelectorAll('.switches button')) {
    tap(b, () => {
      settings[b.dataset.key] = !settings[b.dataset.key];
      save();
      draw();
    });
  }
  tap($('.big'), begin);
  draw();
}

async function begin() {
  app.querySelector('.big').disabled = true;
  fillScreen();
  if (settings.motion) await askMotion();
  if (settings.mic) await askMic(audio());
  keepAwake();
  match = new Match(seats, Math.random, deck);
  track(`game-start-${seats.length}p`);
  if (!history.state?.playing) history.pushState({ playing: true }, '');
  ready();
}

function ready() {
  const p = match.current;
  const $ = show('ready', COLORS[p.id], `
    ${menuButton()}
    <p class="over">${t.round(match.round)}</p>
    ${character(p.id)}
    <h2>${t.begins(name(p))}</h2>
    <p>${match.direction > 0 ? t.forward : t.backward}</p>
    <button class="big">${t.light}</button>`);
  tap($('.big'), () => {
    const total = match.fuse();
    fuse = { left: total, total, tick: 0, odd: false, mood: 'calm', quiet: false, paused: false };
    task();
  });
}

// ---------- the round ----------

function availableTasks() {
  return TASKS.filter((job) => (!job.needs || job.needs())
    && (job.kind !== 'motion' || settings.motion)
    && (job.kind !== 'sound' || settings.mic));
}

function task() {
  const p = match.current, job = match.pickTask(availableTasks()), [title, hint] = t.tasks[job.id];
  saveDeck();
  const $ = show(`task ${job.kind}`, KIND_COLOR[job.kind], `
    <header>${character(p.id)}<b>${name(p)}</b>${lives(p)}<button class="pause" aria-label="${t.pause}"></button></header>
    <h2>${title}</h2>
    <p>${hint}</p>
    <div class="area"></div>
    <div class="meter" hidden><i></i></div>
    <footer><div class="fuse">${bomb(fuse.mood)}</div><button class="skip">${t.skip} <small>${t.skipCost}</small></button></footer>`);
  fuse.quiet = job.kind === 'sound'; // ticking would spoil the microphone tasks
  let over = false;
  const api = {
    done() {
      if (over || !fuse) return;
      over = true;
      play.good();
      navigator.vibrate?.(60);
      pass();
    },
    oops() {
      if (over || !fuse) return;
      play.bad();
      navigator.vibrate?.([40, 40, 40]);
      fuse.left -= MISTAKE_COST;
      app.classList.remove('wrong');
      void app.offsetWidth; // restart the shake
      app.classList.add('wrong');
    },
    every: (fn) => frameFns.push(fn),
    meter(v) {
      if (over) return;
      $('.meter').hidden = false;
      $('.meter i').style.transform = `scaleX(${Math.max(0, Math.min(1, v))})`;
    },
  };
  $('.pause').addEventListener('click', pause);
  tap($('.skip'), () => {
    if (over || !fuse) return;
    over = true;
    fuse.left -= SKIP_COST;
    if (fuse.left > 0) task();
  });
  cleanup = job.start($('.area'), api) ?? null;
}

/**
 * Finishing the job hands the bomb over: from here on it is the receiver's, so a slow
 * "Got it" only costs the one who is slow. They always get a moment to grab it.
 */
function pass() {
  match.pass();
  const to = match.current;
  fuse.quiet = false;
  fuse.left = Math.max(fuse.left, HANDOVER_TIME);
  const $ = show('pass', COLORS[to.id], `
    <button class="take">
      <h2>${t.giveTo(t.characters[to.id][1])}</h2>
      ${character(to.id, 'worried')}
      <span class="big">${t.taken}</span>
      <p>${t.yoursNow}</p>
    </button>
    <div class="fuse">${bomb(fuse.mood)}</div>`);
  let armed = false;
  after(350, () => { armed = true; }); // the last tap of a task must not count as taking it
  $('.take').addEventListener('click', () => {
    if (!armed || !fuse) return;
    play.tap();
    task();
  });
}

function explode() {
  fuse = null;
  const p = match.explode();
  play.boom();
  navigator.vibrate?.([300, 80, 200]);
  const $ = show('boom', '#ff3f5f', `
    ${menuButton()}
    <div class="stage">${burst()}${character(p.id, 'boom')}</div>
    <h2 aria-label="${t.boom}">${letters(t.boom)}</h2>
    <p>${p.lives > 0 ? t.exploded(name(p)) : t.out(name(p))}</p>
    <ul>${match.players.map((q) => `<li class="${q.lives ? '' : 'out'}">${character(q.id, q.lives ? 'happy' : 'boom')}${lives(q)}</li>`).join('')}</ul>
    <button class="big" disabled>${t.next}</button>`);
  after(900, () => { $('.big').disabled = false; });
  tap($('.big'), () => (match.winner ? won() : ready()));
}

const CROWN = `<svg class="crown" viewBox="0 0 120 78" aria-hidden="true"><g stroke="#2a1840" stroke-width="5" stroke-linejoin="round">
  <path d="M10 62 6 18l28 22L60 6l26 34 28-22-4 44z" fill="#ffd21f"/><path d="M14 54h92" fill="none" stroke-opacity=".25"/>
  <rect x="9" y="58" width="102" height="15" rx="5" fill="#ffb52e"/>
  <circle cx="60" cy="38" r="8" fill="#ff3f5f"/><circle cx="31" cy="48" r="5.5" fill="#3fc1f7"/><circle cx="89" cy="48" r="5.5" fill="#7fd65a"/>
  <circle cx="6" cy="16" r="5" fill="#fff8ea"/><circle cx="60" cy="5" r="5" fill="#fff8ea"/><circle cx="114" cy="16" r="5" fill="#fff8ea"/></g>
  <path d="M20 30 24 52" stroke="#fff8ea" stroke-width="4" stroke-linecap="round" opacity=".7"/></svg>`;

function won() {
  const p = match.winner;
  stopMic();
  wakeLock?.release?.();
  play.win();
  track('game-finished');
  const others = match.players.filter((q) => q !== p);
  const $ = show('won', COLORS[p.id], `
    ${menuButton()}
    <p class="ribbon"><i></i><i></i><span>${t.winner}</span></p>
    <button class="champ" aria-label="${name(p)}"><span class="glow"></span>${CROWN}${character(p.id)}</button>
    <h2 aria-label="${name(p)}">${letters(name(p))}</h2>
    <ul class="losers" aria-hidden="true">${others.map((q) => `<li>${character(q.id, 'boom')}</li>`).join('')}</ul>
    <button class="big">${t.again}</button>
    <div class="row"><button class="plain share">${t.share}</button><button class="plain change">${t.changePlayers}</button></div>`);
  // confetti cannons from both bottom corners, a pop behind the winner, then a second volley
  const party = confetti(app), w = innerWidth, h = innerHeight;
  party.burst(0, h, -Math.PI / 3, 90, 1500, 0.5);
  party.burst(w, h, -Math.PI * 2 / 3, 90, 1500, 0.5);
  const fromChamp = (count) => { const r = $('.champ')?.getBoundingClientRect(); if (r) party.burst(r.left + r.width / 2, r.top + r.height / 2, -Math.PI / 2, count, 1100, 2.6); };
  setTimeout(() => fromChamp(60), 350);
  setTimeout(() => { party.burst(0, h * 0.75, -Math.PI / 4, 50, 1300, 0.5); party.burst(w, h * 0.75, -Math.PI * 3 / 4, 50, 1300, 0.5); }, 1100);
  tap($('.champ'), () => { play.good(); fromChamp(40); });
  tap($('.big'), begin);
  tap($('.change'), lobby);
  tap($('.share'), () => share($('.share')));
}

async function share(el) {
  const url = inApp ? SITE : location.origin + location.pathname;
  try {
    track('share');
    if (inApp) await Share.share({ title: 'Kabum', text: t.shareText, url });
    else if (navigator.share) await navigator.share({ title: document.title, text: t.shareText, url });
    else {
      await navigator.clipboard.writeText(`${t.shareText} ${url}`);
      el.textContent = t.copied;
    }
  } catch { /* cancelled */ }
}

// ---------- pausing ----------

function pause() {
  if (!fuse || fuse.paused) return;
  fuse.paused = true;
  pauseBox.innerHTML = `<h2>${t.paused}</h2>${bomb('calm')}
    <button class="big">${t.resume}</button>
    <button class="plain mute"></button>
    <button class="plain quit">${t.quit}</button>`;
  pauseBox.querySelector('.big').onclick = () => pauseBox.close();
  pauseBox.querySelector('.quit').onclick = () => {
    fuse = null;
    pauseBox.close();
    home();
  };
  muteButton(pauseBox.querySelector('.mute'));
  pauseBox.showModal();
}
/** Between rounds there is no fuse to pause, only this question. */
function askLeave() {
  pauseBox.innerHTML = `<h2>${t.leave}</h2><p>${t.leaveNote}</p>
    <button class="big">${t.stay}</button>
    <button class="plain quit">${t.quit}</button>`;
  pauseBox.querySelector('.big').onclick = () => pauseBox.close();
  pauseBox.querySelector('.quit').onclick = () => {
    pauseBox.close();
    home();
  };
  pauseBox.showModal();
}

pauseBox.addEventListener('close', () => { if (fuse) fuse.paused = false; });

// The phone's back button pauses a burning round instead of leaving the page.
addEventListener('popstate', () => {
  if (fuse) {
    history.pushState({ playing: true }, '');
    pause();
  } else if (app.className !== 'home') home();
});

// In the app the phone's back button comes here instead: one step back, never straight out of a round.
if (inApp) {
  App.addListener('backButton', () => {
    if (pauseBox.open) pauseBox.close();
    else if (fuse) pause();
    else if (app.className === 'home') App.exitApp();
    else if (match && !match.winner) askLeave();
    else home();
  });
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
  else if (match && !match.winner) keepAwake();
});

document.addEventListener('contextmenu', (e) => e.preventDefault());

// Pinching must never zoom the game: the page settings stop it on Android, iPhones need these too.
for (const n of ['gesturestart', 'gesturechange']) document.addEventListener(n, (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
addEventListener('wheel', (e) => { if (e.ctrlKey) e.preventDefault(); }, { passive: false });

// ---------- clock ----------

const moodFor = (f) => (f < 0.22 ? 'panic' : f < 0.55 ? 'nervous' : 'calm');

function burn(dt) {
  fuse.left -= dt;
  const f = Math.max(0, fuse.left / fuse.total), mood = moodFor(f);
  if (mood !== fuse.mood) {
    fuse.mood = mood;
    const holder = app.querySelector('.fuse');
    if (holder) holder.innerHTML = bomb(mood);
  }
  if ((fuse.tick -= dt) <= 0) {
    fuse.tick = 0.22 + 0.75 * f;
    fuse.odd = !fuse.odd;
    if (!fuse.quiet) play.tick(fuse.odd);
  }
  if (fuse.left <= 0) explode();
  else for (const fn of frameFns) fn(dt);
}

let before = performance.now();
function loop(now) {
  const dt = Math.min(0.1, (now - before) / 1000);
  before = now;
  if (fuse && !fuse.paused) burn(dt);
  requestAnimationFrame(loop);
}

setMuted(saved.muted ?? false);
setLanguage(saved.language ?? (navigator.language?.startsWith('tr') ? 'tr' : 'en'));
home();
requestAnimationFrame(loop);
startStats();
