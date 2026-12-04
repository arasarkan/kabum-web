// Visitor counts through GoatCounter: no cookies, nothing personal, so no consent banner.
// Off unless VITE_GOATCOUNTER is set, and never on the developer's own machine.
const endpoint = import.meta.env.VITE_GOATCOUNTER;
// The Android app is served from localhost too, so it never counts: the app collects nothing.
const on = Boolean(endpoint) && !['localhost', '127.0.0.1'].includes(location.hostname);

export function startStats() {
  if (!on) return;
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://gc.zgo.at/count.js';
  s.dataset.goatcounter = endpoint;
  document.head.append(s);
}

/** Counts a moment such as a game starting; shows up as an event in the dashboard. */
export function track(name) {
  if (on) window.goatcounter?.count?.({ path: name, title: name, event: true });
}
