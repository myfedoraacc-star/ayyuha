// Network first, so updates arrive; cached copy when the cafe Wi-Fi drops.
const CACHE = 'ayyuha-19';
const FILES = ['./', 'css/app.css', 'js/core.js', 'js/data/plan.js', 'js/data/q-information-ideas.js', 'js/data/q-algebra.js', 'js/view.js', 'js/session.js', 'js/campus.js', 'js/calc.js', 'js/museum.js', 'js/agency.js', 'js/data/cases.js', 'js/mock.js', 'js/level.js', 'js/start.js', ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => `js/data/mock-${n}.js`), 'audio/rain.mp3', 'js/app.js', 'js/data/q-game-verbal.js', 'js/data/q-game-math.js', 'js/data/q-game-verbal-2.js', 'js/data/q-game-math-2.js', 'js/data/q-math-basics.js', 'js/data/q-math-hard.js', 'js/data/q-verbal-hard.js', 'js/data/examples.js', 'campus/campus.js', 'campus/campus_bg.wasm',
  'vendor/katex/katex.min.js', 'vendor/katex/katex.min.css', 'vendor/katex/auto-render.min.js',
  ...['Main-Regular', 'Math-Italic', 'Size1-Regular', 'Size2-Regular', 'AMS-Regular'].map((f) => `vendor/katex/fonts/KaTeX_${f}.woff2`),
  ...['noto-sans-latin-wght-normal', 'source-serif-4-latin-wght-normal', 'source-serif-4-latin-wght-italic'].map((f) => `vendor/fonts/${f}.woff2`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('ayyuha-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || Response.error())));
});
