/* Simple Panchang — service worker
 * सिर्फ़ ऐप की अपनी फ़ाइलें (HTML, CSS, JS, फ़ॉन्ट, तस्वीरें) cache होती हैं।
 * बाहरी API (मौसम, जियोकोडिंग आदि) को यह छूता ही नहीं, इसलिए वह डेटा कभी cache नहीं होता।
 * ऐप पहले फ़ोन में सेव कॉपी से खुलती है; नया वर्ज़न पीछे से आता है और अगली बार खोलने पर दिखता है।
 * नया वर्ज़न: index.html में ?v= बदलें; बड़ा बदलाव हो तो नीचे SW_VERSION भी बदलें।
 */
const SW_VERSION = '2026-12-27f';
const CACHE = 'sp-app-' + SW_VERSION;
const NAV_TIMEOUT_MS = 4000;

// index.html के अलावा वे फ़ाइलें जो सीधे HTML में नहीं लिखी हैं
const EXTRA = [
  'manifest.json',
  'assets/images/favicon.png',
  'assets/images/og-square.jpg',
  'assets/images/icon-192.png',
  'assets/images/icon-maskable-512.png',
  'assets/images/apple-touch-icon.png',
  'assets/images/abhishek.jpg',
  'assets/images/moon.webp?v=4',
  'assets/images/surya.webp?v=1', 'assets/images/budh.webp?v=1', 'assets/images/shukra.webp?v=1',
  'assets/images/mangal.webp?v=1', 'assets/images/guru.webp?v=1', 'assets/images/shani.webp?v=1'
];

function scopeUrl(p) { return new URL(p, self.registration.scope).href; }
function sameOrigin(u) { return new URL(u).origin === self.location.origin; }

// HTML/CSS में लिखे local src/href/url() निकालना
function localRefs(text, base) {
  const out = new Set();
  const re = /(?:src|href)\s*=\s*["']([^"'#]+)["']|url\(\s*["']?([^"')]+)["']?\s*\)/g;
  let m;
  while ((m = re.exec(text))) {
    const raw = (m[1] || m[2] || '').trim();
    if (!raw || /^(data:|blob:|mailto:|tel:|javascript:)/i.test(raw)) continue;
    const abs = new URL(raw, base).href;
    if (sameOrigin(abs)) out.add(abs);
  }
  return out;
}

async function precache() {
  const cache = await caches.open(CACHE);
  const indexUrl = scopeUrl('./');
  const res = await fetch(indexUrl, { cache: 'no-cache' });
  if (!res.ok) throw new Error('index ' + res.status);
  const html = await res.clone().text();
  await cache.put(indexUrl, res);

  const urls = localRefs(html, indexUrl);
  EXTRA.forEach(function (p) { urls.add(scopeUrl(p)); });
  urls.delete(indexUrl);

  // fonts.css के अंदर लिखी फ़ॉन्ट फ़ाइलें भी
  for (const u of Array.from(urls)) {
    if (/\.css(\?|$)/.test(u)) {
      try {
        const r = await fetch(u, { cache: 'no-cache' });
        if (r.ok) { const t = await r.clone().text(); await cache.put(u, r); urls.delete(u); localRefs(t, u).forEach(function (x) { urls.add(x); }); }
      } catch (e) { }
    }
  }
  // कोई एक फ़ाइल न मिले तो पूरा install न रुके
  await Promise.all(Array.from(urls).map(function (u) {
    return fetch(u, { cache: 'no-cache' }).then(function (r) { if (r.ok) return cache.put(u, r); }).catch(function () { });
  }));
}

self.addEventListener('install', function (e) {
  e.waitUntil(precache().then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('sp-app-') === 0 && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

// एक ही फ़ाइल के पुराने ?v= वर्ज़न हटाना, ताकि cache न बढ़े
async function putAndPrune(cache, req, res) {
  await cache.put(req, res);
  const u = new URL(req.url);
  const keys = await cache.keys();
  await Promise.all(keys.map(function (k) {
    const ku = new URL(k.url);
    return (ku.pathname === u.pathname && ku.search !== u.search) ? cache.delete(k) : null;
  }));
}

// नया वर्ज़न पीछे से लाना: पहले उसकी सारी फ़ाइलें, सबसे आख़िर में index.html,
// ताकि अगली बार ऐप आधी नई, आधी पुरानी न खुले। कोई फ़ाइल न मिले तो पुराना वर्ज़न ही रहता है।
async function refreshApp(cache, indexUrl) {
  const res = await fetch(indexUrl, { cache: 'no-cache' });
  if (!res.ok || res.type !== 'basic' || res.redirected) return;
  const html = await res.clone().text();
  const old = await cache.match(indexUrl);
  const refs = localRefs(html, indexUrl);
  refs.delete(indexUrl);
  if (old && await old.text() === html) {
    // वर्ज़न वही है: अब पिछले वर्ज़न की बची ?v= फ़ाइलें हटाना सुरक्षित है
    const live = new Map();
    refs.forEach(function (u) { const x = new URL(u); live.set(x.pathname, x.search); });
    const keys = await cache.keys();
    await Promise.all(keys.map(function (k) {
      const u = new URL(k.url);
      return live.has(u.pathname) && live.get(u.pathname) !== u.search ? cache.delete(k) : null;
    }));
    return;
  }
  if (!/<html/i.test(html) || !/assets\/ui\.js/.test(html)) return; // Wi-Fi लॉगिन जैसा कोई और पेज सेव न हो
  await Promise.all(Array.from(refs).map(async function (u) {
    if (await cache.match(u)) return;
    const r = await fetch(u, { cache: 'no-cache' });
    if (!r.ok) throw new Error('refresh ' + r.status);
    await cache.put(u, r);
  }));
  await cache.put(indexUrl, res);
}

// HTML: ऐप का पेज सीधे cache से (इंटरनेट का इंतज़ार नहीं), साथ में पीछे से नया वर्ज़न।
// cache में न हो या कोई और पेज हो तो पहले इंटरनेट।
async function handleNavigate(e) {
  const req = e.request, cache = await caches.open(CACHE), indexUrl = scopeUrl('./');
  const p = new URL(req.url).pathname, root = new URL(indexUrl).pathname;
  const isApp = p === root || p === root + 'index.html';
  const hit = isApp ? await cache.match(indexUrl) : null;
  if (hit) return hit;
  try {
    const res = await Promise.race([
      fetch(req),
      new Promise(function (_, rej) { setTimeout(function () { rej(new Error('timeout')); }, NAV_TIMEOUT_MS); })
    ]);
    if (isApp && res && res.ok && res.type === 'basic') cache.put(indexUrl, res.clone());
    return res;
  } catch (err) {
    const any = await cache.match(req, { ignoreSearch: true }) || await cache.match(indexUrl);
    if (any) return any;
    throw err;
  }
}

// बाकी local फ़ाइलें: पहले cache, न हो तो इंटरनेट से लाकर cache में रखना
async function handleAsset(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && res.ok && res.type === 'basic') putAndPrune(cache, req, res.clone());
  return res;
}

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (!sameOrigin(req.url)) return;            // बाहरी API: बिना छुए सीधे इंटरनेट
  if (new URL(req.url).pathname.endsWith('/sw.js')) return;
  if (req.mode === 'navigate') {
    const page = handleNavigate(e);
    e.respondWith(page);
    e.waitUntil(page.then(function () { return caches.open(CACHE); })
      .then(function (c) { return refreshApp(c, scopeUrl('./')); }).catch(function () { }));
    return;
  }
  e.respondWith(handleAsset(req));
});
