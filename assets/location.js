function pchHideLocationSection() {
  const sec = document.getElementById('pch-location-section');
  const wasPopup = !!(sec && sec.classList.contains('is-popup'));
  if (wasPopup) spModalClosed('pch-location-section');
  if (sec) { sec.style.display = 'none'; sec.classList.remove('is-popup'); }
  if (wasPopup) spAnimOut(sec, 'sp-pop-closing');
  document.body.style.overflow = '';
  lmReset();
}
window.pchCloseLocationPopup = function () {
  pchHideLocationSection();
  pchSetStatus('');
};
function pchShowLocationBar() {
  const sec = document.getElementById('pch-location-section');
  if (!(sec && sec.classList.contains('is-popup'))) pchHideLocationSection();
  pchShowGpsLoading(false);
}

window.pchResetToLiveDateTime = function() {
  PCH.customDateTime = null;
  if (PCH.lat !== null) { pchBusy.show('calc'); pchRunCalculation(); }
};

window.pchOpenLocationSelector = function() {
  pchTourCancel();
  const sec = document.getElementById('pch-location-section');
  if (sec) sec.classList.add('is-popup');
  document.body.style.overflow = 'hidden';
  spModalOpened('pch-location-section', function () { window.pchCloseLocationPopup(); });
  pchRevealLocationSection();
  pchSetStatus('');
  const sheet = sec && sec.querySelector('.pch-loc-sheet');
  if (sheet) sheet.scrollTop = 0;
};

function pchSetStatus(msg, isError) {
  const el = document.getElementById('pch-location-status');
  el.textContent = msg;
  el.style.color = isError ? '#B23A2E' : 'var(--ink-soft)';
}

function pchShowGpsLoading(show) {
  const el = document.getElementById('pch-gps-loading');
  if (el) el.style.display = show ? 'flex' : 'none';
}

function pchRevealLocationSection() {
  const sec = document.getElementById('pch-location-section');
  if (sec) sec.style.display = '';
  lmInit();
}

const PCH_LOC_KEY = 'pch_location_state_v1';
const PCH_POPUP_EVERY = 5;
const PCH_IST = 'Asia/Kolkata';
const PCH_DEFAULT_LOC = {
  lat: 26.1011, lon: 74.3200,
  name: 'Beawar', district: 'Beawar', state: 'Rajasthan', country: 'India', pin: '305901',
  iana: PCH_IST, tz: 330
};

let pchLocMem = null;
function pchLocRead() {
  const s = {
    gps_location_successfully_used: false,
    current_location_source: 'default',
    gps_permission_status: 'unknown',
    last_successful_gps_coordinates: null,
    gps_popup_calc_counter: 0,
    last_manual_location: null,
    gps_consent_withdrawn: false
  };
  let o = null;
  try { o = JSON.parse(localStorage.getItem(PCH_LOC_KEY) || 'null'); } catch (e) { o = null; }
  if (!o && pchLocMem) o = pchLocMem;
  if (o && typeof o === 'object') {
    s.gps_location_successfully_used = o.gps_location_successfully_used === true;
    s.gps_consent_withdrawn = o.gps_consent_withdrawn === true;
    if (o.current_location_source === 'manual' || o.current_location_source === 'gps') s.current_location_source = o.current_location_source;
    if (typeof o.gps_permission_status === 'string') s.gps_permission_status = o.gps_permission_status;
    const g = o.last_successful_gps_coordinates;
    if (g && pchValidCoords(+g.lat, +g.lon)) {
      s.last_successful_gps_coordinates = { lat: +g.lat, lon: +g.lon, place: String(g.place || ''), state: String(g.state || ''), iana: String(g.iana || ''), tz: isFinite(+g.tz) ? +g.tz : 330, ts: +g.ts || 0 };
    }
    const c = parseInt(o.gps_popup_calc_counter, 10);
    s.gps_popup_calc_counter = c > 0 ? c : 0;
    const m = o.last_manual_location;
    if (m && pchValidCoords(+m.lat, +m.lon) && m.name) {
      s.last_manual_location = { lat: +m.lat, lon: +m.lon, name: String(m.name), state: String(m.state || ''), iana: String(m.iana || '') };
    }
  }
  if (s.current_location_source === 'gps' && !s.last_successful_gps_coordinates) s.current_location_source = s.last_manual_location ? 'manual' : 'default';
  if (s.current_location_source === 'manual' && !s.last_manual_location) s.current_location_source = 'default';
  return s;
}
function pchLocWrite(patch) {
  const s = Object.assign(pchLocRead(), patch);
  pchLocMem = s;
  try { localStorage.setItem(PCH_LOC_KEY, JSON.stringify(s)); } catch (e) { }
  return s;
}

function pchValidCoords(lat, lon) {
  return typeof lat === 'number' && typeof lon === 'number' && isFinite(lat) && isFinite(lon)
    && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0);
}

let pchInfoShown = false;
function pchGpsPopupCount() {
  if (PCH.lat === null || PCH.name === LM_GPS_NAME) return;
  const s = pchLocRead();
  const n = s.gps_popup_calc_counter + 1;
  pchLocWrite({ gps_popup_calc_counter: n });
  if (n >= PCH_POPUP_EVERY) pchScheduleInfoPopup();
}

const PCH_TOUR_DELAY_MS = 5000;
let pchTourTimer = null;
function pchTourCancel() { clearTimeout(pchTourTimer); pchTourTimer = null; }
function pchTourPlace() {
  const el = document.getElementById('pch-info-popup'), spot = document.getElementById('pch-info-spot'), btn = document.getElementById('pch-badle-btn');
  if (!el || el.hidden || !spot || !btn) return;
  const r = btn.getBoundingClientRect();
  spot.style.left = r.left + 'px'; spot.style.top = r.top + 'px';
  spot.style.width = r.width + 'px'; spot.style.height = r.height + 'px';
  const card = el.querySelector('.pch-info-card');
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  const w = card.offsetWidth, h = card.offsetHeight, gap = 12;
  let left = Math.round((vw - w) / 2);
  let top = r.top - gap - h;
  const below = top < 8;
  if (below) top = Math.min(r.bottom + gap, vh - h - 8);
  card.style.left = left + 'px'; card.style.top = Math.max(8, top) + 'px';
  card.style.setProperty('--tour-arrow-x', Math.max(24, Math.min(w - 24, r.left + r.width / 2 - left)) + 'px');
  el.classList.toggle('is-below', below);
}
function pchScheduleInfoPopup() {
  if (pchInfoShown || pchTourTimer) return;
  pchTourTimer = setTimeout(function () {
    pchTourTimer = null;
    pchShowInfoPopup();
  }, PCH_TOUR_DELAY_MS);
}
let pchSoftToken = 0;
function pchSoftScroll(getTarget, maxMs) {
  const token = ++pchSoftToken;
  const jump = function (y) { try { window.scrollTo({ top: y, left: 0, behavior: 'instant' }); } catch (e) { window.scrollTo(0, y); } };
  const clampT = function () { return Math.max(0, Math.min(Math.max(0, document.documentElement.scrollHeight - window.innerHeight), Math.round(getTarget()))); };
  return new Promise(function (resolve) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { jump(clampT()); resolve(); return; }
    let touching = false, lastUser = 0, raf = 0;
    const mark = function () { lastUser = performance.now(); };
    const tStart = function () { touching = true; mark(); }, tEnd = function () { touching = false; mark(); };
    const L = [['touchstart', tStart], ['touchend', tEnd], ['touchcancel', tEnd], ['wheel', mark], ['keydown', mark]];
    L.forEach(function (x) { window.addEventListener(x[0], x[1], { passive: true, capture: true }); });
    const done = function () { cancelAnimationFrame(raf); L.forEach(function (x) { window.removeEventListener(x[0], x[1], true); }); resolve(); };
    const ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    const durFor = function (dist) { return Math.min(1700, Math.max(900, 700 + dist * 0.5)); };
    const tAll = performance.now();
    let from = window.pageYOffset, segStart = tAll, dur = durFor(Math.abs(clampT() - from)), paused = false;
    const step = function (now) {
      if (token !== pchSoftToken) { done(); return; }
      if (now - tAll > (maxMs || 4000)) { jump(clampT()); done(); return; }
      const userBusy = touching || now - lastUser < 140;
      if (userBusy) { paused = true; raf = requestAnimationFrame(step); return; }
      const to = clampT();
      if (paused) {
        paused = false; from = window.pageYOffset; segStart = now; dur = durFor(Math.abs(to - from));
      }
      const k = Math.min(1, (now - segStart) / dur);
      jump(from + (to - from) * ease(k));
      if (k >= 1) { done(); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  });
}
let pchTourReturnY = null;

async function pchShowInfoPopup() {
  if (pchInfoShown) return;
  const el = document.getElementById('pch-info-popup');
  const btn = document.getElementById('pch-badle-btn');
  if (!el || !btn || !btn.offsetParent) return;
  if (document.body.style.overflow === 'hidden') return;
  pchInfoShown = true;
  const savedY = window.pageYOffset;
  const br = btn.getBoundingClientRect();
  if (br.top < 0 || br.bottom > window.innerHeight) {
    await pchSoftScroll(function () { const r = btn.getBoundingClientRect(); return window.pageYOffset + r.top + r.height / 2 - window.innerHeight / 2; }, 3000);
    if (!btn.offsetParent || document.body.style.overflow === 'hidden') { pchInfoShown = false; return; }
  }
  pchTourReturnY = Math.abs(window.pageYOffset - savedY) > 4 ? savedY : null;
  const placeEl = document.getElementById('pch-info-place');
  if (placeEl) placeEl.textContent = PCH.name || PCH_DEFAULT_LOC.name;
  el.hidden = false;
  el.classList.add('is-tour');
  document.body.style.overflow = 'hidden';
  spModalOpened('pch-info-popup', function () { window.pchCloseInfoPopup(); });
  pchTourPlace();
  pchLocWrite({ gps_popup_calc_counter: 0 });
}
window.addEventListener('resize', pchTourPlace);
window.pchCloseInfoPopup = function (stayHere) {
  pchTourCancel();
  const el = document.getElementById('pch-info-popup');
  if (el && !el.hidden) {
    el.hidden = true; document.body.style.overflow = '';
    spAnimOut(el, 'sp-out', function () { if (el.hidden) el.classList.remove('is-tour', 'is-below'); });
    spModalClosed('pch-info-popup');
    pchInfoShown = false;
    const y = pchTourReturnY; pchTourReturnY = null;
    if (y !== null && stayHere !== true) pchSoftScroll(function () { return y; }, 3000);
  }
};
window.pchTourChange = function () {
  window.pchCloseInfoPopup(true);
  window.pchOpenLocationSelector();
};
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape') return;
  const el = document.getElementById('pch-info-popup');
  if (el && !el.hidden) window.pchCloseInfoPopup();
});

let pchBootStarted = false;
async function pchGpsPermState() {
  try {
    if (navigator.permissions && navigator.permissions.query) {
      const st = await navigator.permissions.query({ name: 'geolocation' });
      return st.state;
    }
  } catch (e) { }
  return 'unknown';
}
function pchAcquireGpsWithin(ms) {
  return Promise.race([pchAcquireGps(), new Promise(function (_, rej) { setTimeout(function () { rej({ kind: 'position', code: 3 }); }, ms); })]);
}
async function pchBootLocation() {
  if (pchBootStarted) return;
  pchBootStarted = true;
  const s = pchLocRead();
  const perm = await pchGpsPermState();
  const granted = perm === 'granted';
  const autoGps = granted && !s.gps_consent_withdrawn;
  if (perm !== 'unknown' && s.gps_permission_status !== perm) pchLocWrite({ gps_permission_status: perm });
  pchGpsBindTriggers();
  PCH.customDateTime = null;
  const src = s.current_location_source;
  let loc = null, gpsDone = false, calcOk = false;
  if (src === 'gps') {
    const g = s.last_successful_gps_coordinates;
    loc = { lat: g.lat, lon: g.lon, name: LM_GPS_NAME, place: g.place || '', state: g.state, iana: g.iana, tz: g.tz };
    if (!loc.place) setTimeout(function () { pchGpsPlaceRetryArm(true); }, 0);
  } else if (src === 'manual') {
    const m = s.last_manual_location;
    loc = { lat: m.lat, lon: m.lon, name: m.name, state: m.state, iana: m.iana, tz: 330 };
  } else if (autoGps) {
    pchBusy.show('gps');
    try {
      const g = await pchAcquireGpsWithin(8000);
      gpsDone = await pchApplyGpsLocation(g);
    } catch (e) { pchGpsNoteError(e); }
    if (!gpsDone) {
      const m = s.last_manual_location;
      loc = m ? { lat: m.lat, lon: m.lon, name: m.name, state: m.state, iana: m.iana, tz: 330 } : PCH_DEFAULT_LOC;
    }
  } else {
    loc = PCH_DEFAULT_LOC;
  }
  if (loc) {
    PCH.lat = loc.lat; PCH.lon = loc.lon; PCH.name = loc.name; PCH.place = loc.name === LM_GPS_NAME ? (loc.place || '') : loc.name; PCH.state = loc.state || '';
    PCH.iana = loc.iana === PCH_IST ? PCH_IST : '';
    PCH.tzOffsetMin = PCH.iana ? 330 : (loc.tz || 330);
    pchBusy.show('sun', (loc.name === LM_GPS_NAME ? 'वर्तमान GPS स्थान' : loc.name) + ' के लिए पंचांग तैयार हो रहा है');
    try { calcOk = (await pchRunCalculation()) === true; } catch (e) { }
  }
  if (autoGps && src !== 'manual' && !gpsDone) {
    pchGpsPending = true;
    pchGpsFailed = src !== 'gps';
    if (src === 'gps') pchGpsTry(); else pchGpsRetryArm();
    pchGpsNoticeRefresh();
  }
  return loc ? calcOk : gpsDone;
}

const PCH_GPS_DENIED_MSG_POPUP = 'GPS location की अनुमति अवरुद्ध है। कृपया मोबाइल/ब्राउज़र की सेटिंग्स में जाकर इस एप्लिकेशन को GPS location की अनुमति दें, अथवा शहर का नाम मैन्युअल रूप से खोजें।';
function pchGpsFailMsg(e) {
  const tail = ' आप शहर मैन्युअल रूप से भी चुन सकते हैं।';
  const k = e && e.kind, c = e && e.code;
  if (k === 'unavailable') return 'इस डिवाइस/ब्राउज़र पर GPS उपलब्ध नहीं है।' + tail;
  if (k === 'insecure') return 'GPS केवल सुरक्षित (HTTPS) पेज पर काम करता है।' + tail;
  if (k === 'position') {
    if (c === 1) return PCH_GPS_DENIED_MSG_POPUP;
    if (c === 2) return 'स्थान की जानकारी नहीं मिल पाई। कृपया अपने डिवाइस की लोकेशन सेवा (GPS) चालू करें और दोबारा प्रयास करें।' + tail;
    if (c === 3) return 'स्थान पता करने में अधिक समय लग रहा है। कृपया दोबारा प्रयास करें।' + tail;
  }
  if (k === 'invalid') return 'GPS से मिले निर्देशांक मान्य नहीं हैं। कृपया दोबारा प्रयास करें।' + tail;
  if (k === 'geocode') return 'आपके स्थान की पहचान नहीं हो सकी। कृपया इंटरनेट जाँचकर दोबारा प्रयास करें।' + tail;
  if (k === 'calc') return 'GPS स्थान के लिए पंचांग लोड नहीं हो सका। कृपया दोबारा प्रयास करें।' + tail;
  return 'GPS स्थान प्राप्त नहीं हो सका।' + tail;
}

function pchGetPosition() {
  return new Promise(function (resolve, reject) {
    navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 20000, maximumAge: 60000 });
  });
}
async function pchFetchJson(url, ms) {
  const ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
  const to = ctl ? setTimeout(function () { ctl.abort(); }, ms) : null;
  try {
    const res = await fetch(url, { cache: 'no-store', signal: ctl ? ctl.signal : undefined });
    if (!res.ok) throw new Error('geocode http ' + res.status);
    return await res.json();
  } finally { if (to) clearTimeout(to); }
}
async function pchGeoBigDataCloud(lat, lon) {
  const d = await pchFetchJson('https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=' + lat + '&longitude=' + lon + '&localityLanguage=en', 5000);
  const country = String((d && d.countryCode) || '').trim().toUpperCase();
  if (!country) throw new Error('geocode: no country');
  return { country: country, state: String((d && d.principalSubdivision) || '').trim(), place: String((d && (d.city || d.locality)) || '').trim() };
}
async function pchGeoNominatim(lat, lon) {
  const d = await pchFetchJson('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&addressdetails=1&accept-language=en&lat=' + lat + '&lon=' + lon, 5000);
  const a = (d && d.address) || {};
  const country = String(a.country_code || '').trim().toUpperCase();
  if (!country) throw new Error('geocode: no country');
  return { country: country, state: String(a.state || '').trim(), place: String(a.city || a.town || a.village || a.suburb || a.county || a.state_district || '').trim() };
}
function pchGeoFromDeviceZone() {
  let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
  if (tz === 'Asia/Kolkata' || tz === 'Asia/Calcutta') return { country: 'IN', state: '', place: '' };
  throw new Error('geocode: no fallback');
}
async function pchReverseGeocode(lat, lon) {
  let best = null;
  const take = function (g) { if (!best) best = g; else { if (!best.state && g.state) best.state = g.state; if (!best.place && g.place) best.place = g.place; } return !!(best && best.place); };
  try { if (take(await pchGeoBigDataCloud(lat, lon))) return best; } catch (e1) { }
  if (!best) {
    await new Promise(function (r) { setTimeout(r, 900); });
    try { if (take(await pchGeoBigDataCloud(lat, lon))) return best; } catch (e2) { }
  }
  try { if (take(await pchGeoNominatim(lat, lon))) return best; } catch (e3) { }
  return best || pchGeoFromDeviceZone();
}
function pchGpsLocFrom(lat, lon, geo) {
  const india = geo.country === 'IN';
  let iana = india ? PCH_IST : '';
  if (!iana) { try { iana = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { iana = ''; } }
  return { lat: lat, lon: lon, name: LM_GPS_NAME, place: geo.place, state: geo.state, mode: 'gps', iana: iana, tz: india ? 330 : -new Date().getTimezoneOffset(), country: geo.country };
}
function pchGpsKnownName(loc) {
  if (!loc || loc.place) return loc;
  const g = (pchLocRead() || {}).last_successful_gps_coordinates;
  if (!g || !g.place || !pchValidCoords(g.lat, g.lon)) return loc;
  const dy = (loc.lat - g.lat) * 111.2, dx = (loc.lon - g.lon) * 111.2 * Math.cos(loc.lat * Math.PI / 180);
  if (Math.sqrt(dx * dx + dy * dy) > 10) return loc;
  loc.place = g.place; if (!loc.state) loc.state = g.state || ''; loc.placeBorrowed = true;
  return loc;
}
async function pchAcquireGps(opts) {
  if (!navigator.geolocation) throw { kind: 'unavailable' };
  if (window.isSecureContext === false) throw { kind: 'insecure' };
  let pos;
  try { pos = await pchGetPosition(); } catch (err) { throw { kind: 'position', code: err && err.code }; }
  const lat = pos && pos.coords ? pos.coords.latitude : NaN, lon = pos && pos.coords ? pos.coords.longitude : NaN;
  if (!pchValidCoords(lat, lon)) throw { kind: 'invalid' };
  if (opts && opts.fast) {
    let zoneIN = false; try { zoneIN = !!pchGeoFromDeviceZone(); } catch (e) { zoneIN = false; }
    const loc = pchGpsKnownName(pchGpsLocFrom(lat, lon, { country: zoneIN ? 'IN' : '', state: '', place: '' }));
    loc.geoP = pchReverseGeocode(lat, lon).then(function (g) { return pchGpsLocFrom(lat, lon, g); }).catch(function () { return null; });
    return loc;
  }
  let geo;
  try { geo = await pchReverseGeocode(lat, lon); } catch (err) { throw { kind: 'geocode' }; }
  return pchGpsKnownName(pchGpsLocFrom(lat, lon, geo));
}

function pchGpsRefine(loc) {
  if (!loc || !loc.geoP) return;
  loc.geoP.then(function (full) {
    if (!full || PCH.name !== LM_GPS_NAME || PCH.lat !== loc.lat || PCH.lon !== loc.lon) return;
    if (!full.place) {
      full.place = PCH.place || ''; full.state = full.state || PCH.state || ''; full.placeBorrowed = pchGpsNameBorrowed;
      pchGpsPlaceRetryArm();
    }
    if (full.place === (PCH.place || '') && full.state === (PCH.state || '') && full.tz === PCH.tzOffsetMin && !!full.placeBorrowed === pchGpsNameBorrowed) return;
    pchApplyGpsLocation(full);
  });
}

async function pchApplyGpsLocation(loc) {
  const prev = { lat: PCH.lat, lon: PCH.lon, name: PCH.name, place: PCH.place, state: PCH.state, tz: PCH.tzOffsetMin, iana: PCH.iana };
  PCH.lat = loc.lat; PCH.lon = loc.lon; PCH.name = LM_GPS_NAME; PCH.place = loc.place || ''; PCH.state = loc.state || '';
  PCH.iana = loc.iana === PCH_IST ? PCH_IST : '';
  PCH.tzOffsetMin = loc.tz || 330;
  let ok = false;
  try { ok = await pchRunCalculation(); } catch (e) { ok = false; }
  if (!ok) {
    PCH.lat = prev.lat; PCH.lon = prev.lon; PCH.name = prev.name; PCH.place = prev.place; PCH.state = prev.state; PCH.tzOffsetMin = prev.tz; PCH.iana = prev.iana;
    if (prev.lat !== null) pchRunCalculation();
    return false;
  }
  pchSaveGpsFix(loc);
  return true;
}
const PCH_GPS_NAME_RETRY_MS = [8000, 30000, 120000, 600000];
let pchGpsNameTimer = null, pchGpsNameN = 0, pchGpsNameBusy = false, pchGpsNameBound = false;
function pchGpsNameWanted() { return PCH.name === LM_GPS_NAME && PCH.lat !== null && (!PCH.place || pchGpsNameBorrowed); }
let pchGpsNameBorrowed = false;
function pchGpsPlaceRetryArm(restart) {
  if (!pchGpsNameBound) {
    pchGpsNameBound = true;
    window.addEventListener('online', function () { pchGpsPlaceRetryArm(true); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) pchGpsPlaceRetryArm(true); });
  }
  if (!pchGpsNameWanted()) { clearTimeout(pchGpsNameTimer); pchGpsNameTimer = null; return; }
  if (restart) { pchGpsNameN = 0; clearTimeout(pchGpsNameTimer); pchGpsNameTimer = null; }
  if (pchGpsNameTimer || pchGpsNameBusy || pchGpsNameN >= PCH_GPS_NAME_RETRY_MS.length) return;
  pchGpsNameTimer = setTimeout(pchGpsPlaceRetry, restart ? 1500 : PCH_GPS_NAME_RETRY_MS[pchGpsNameN++]);
}
async function pchGpsPlaceRetry() {
  pchGpsNameTimer = null;
  if (!pchGpsNameWanted() || pchGpsNameBusy || document.hidden) return;
  const lat = PCH.lat, lon = PCH.lon;
  pchGpsNameBusy = true;
  let g = null;
  try { g = await pchReverseGeocode(lat, lon); } catch (e) { g = null; }
  pchGpsNameBusy = false;
  if (PCH.name !== LM_GPS_NAME || PCH.lat !== lat || PCH.lon !== lon) return;
  if (g && g.place) {
    PCH.place = g.place; PCH.state = g.state || PCH.state || ''; pchGpsNameBorrowed = false;
    const s = pchLocRead(), f = s.last_successful_gps_coordinates;
    if (f && f.lat === lat && f.lon === lon) pchLocWrite({ last_successful_gps_coordinates: Object.assign({}, f, { place: PCH.place, state: PCH.state }) });
    pchGpsNoticeRefresh();
    return;
  }
  pchGpsPlaceRetryArm();
}
function pchSaveGpsFix(loc) {
  pchLocWrite({
    gps_location_successfully_used: true,
    gps_consent_withdrawn: false,
    current_location_source: 'gps',
    gps_permission_status: 'granted',
    last_successful_gps_coordinates: { lat: loc.lat, lon: loc.lon, place: loc.place || '', state: loc.state || '', iana: PCH.iana || loc.iana || '', tz: PCH.tzOffsetMin, ts: Date.now() },
    gps_popup_calc_counter: 0
  });
  pchGpsRetryStop();
  pchGpsNameBorrowed = !!loc.placeBorrowed;
  if (!loc.place || loc.placeBorrowed) pchGpsPlaceRetryArm(true);
}

window.pchGpsConsentOn = function () {
  const s = pchLocRead();
  return !s.gps_consent_withdrawn && !!s.last_successful_gps_coordinates;
};
window.pchGpsConsentWithdraw = async function () {
  pchGpsRetryStop();
  const m = pchLocRead().last_manual_location;
  pchLocWrite({ gps_consent_withdrawn: true, last_successful_gps_coordinates: null, current_location_source: m ? 'manual' : 'default', gps_popup_calc_counter: 0 });
  const loc = m ? { lat: m.lat, lon: m.lon, name: m.name, state: m.state, iana: m.iana, tz: 330 } : PCH_DEFAULT_LOC;
  if (PCH.name === LM_GPS_NAME || PCH.lat === null) {
    PCH.lat = loc.lat; PCH.lon = loc.lon; PCH.name = loc.name; PCH.place = loc.name; PCH.state = loc.state || '';
    PCH.iana = loc.iana === PCH_IST ? PCH_IST : '';
    PCH.tzOffsetMin = PCH.iana ? 330 : (loc.tz || 330);
    try { await pchRunCalculation(); } catch (e) { }
  }
  return PCH.name;
};
window.pchGpsConsentGrant = async function () {
  let loc;
  try {
    loc = await pchAcquireGps({ fast: true });
  } catch (e) {
    if (e && e.kind === 'position' && e.code === 1) pchLocWrite({ gps_permission_status: 'denied' });
    else if (e && e.kind === 'unavailable') pchLocWrite({ gps_permission_status: 'unavailable' });
    return { ok: false, msg: pchGpsFailMsg(e) };
  }
  pchBusy.show('sun', 'वर्तमान GPS स्थान के लिए पंचांग तैयार हो रहा है');
  const ok = await pchApplyGpsLocation(loc);
  if (!ok) { pchBusy.hide(true); return { ok: false, msg: pchGpsFailMsg({ kind: 'calc' }) }; }
  pchGpsRefine(loc);
  return { ok: true, place: loc.place || '' };
};

let pchGpsPending = false, pchGpsFailed = false, pchGpsTrying = false, pchGpsRetryN = 0, pchGpsRetryTimer = null, pchGpsBound = false;
const PCH_GPS_RETRY_MS = [15000, 30000, 60000, 120000, 300000, 600000];
function pchGpsRetryStop() {
  clearTimeout(pchGpsRetryTimer); pchGpsRetryTimer = null;
  pchGpsPending = false; pchGpsFailed = false; pchGpsRetryN = 0;
}
function pchGpsRetryArm() {
  clearTimeout(pchGpsRetryTimer); pchGpsRetryTimer = null;
  if (!pchGpsPending || pchGpsRetryN >= PCH_GPS_RETRY_MS.length) return;
  pchGpsRetryTimer = setTimeout(pchGpsTry, PCH_GPS_RETRY_MS[pchGpsRetryN++]);
}
function pchGpsKick() {
  if (!pchGpsPending || pchGpsTrying) return;
  clearTimeout(pchGpsRetryTimer); pchGpsRetryTimer = null; pchGpsRetryN = 0;
  pchGpsTry();
}
function pchGpsNoticeText() {
  if (!pchGpsPending || !pchGpsFailed) return '';
  return PCH.name === LM_GPS_NAME
    ? 'वर्तमान लोकेशन अभी प्राप्त नहीं हुई; पंचांग पिछली सहेजी गई GPS लोकेशन के अनुसार है। पुनः प्रयास जारी है।'
    : 'वर्तमान लोकेशन प्राप्त नहीं हो सकी; पंचांग फ़िलहाल ' + PCH.name + ' के अनुसार दिखाया जा रहा है। पुनः प्रयास जारी है।';
}
function pchGpsNoticeRefresh() { try { pchCalUpdateInfo(); } catch (e) { } }
function pchGpsNoteError(e) {
  if (e && e.kind === 'position' && e.code === 1) pchLocWrite({ gps_permission_status: 'denied' });
}
async function pchGpsTry() {
  pchGpsRetryTimer = null;
  if (!pchGpsPending || pchGpsTrying || document.hidden) return;
  if (pchLocRead().gps_consent_withdrawn) { pchGpsRetryStop(); return; }
  pchGpsTrying = true;
  try {
    const perm = await pchGpsPermState();
    if (perm === 'denied') { pchLocWrite({ gps_permission_status: 'denied' }); pchGpsRetryStop(); return; }
    const loc = await pchAcquireGps();
    if (!pchGpsPending) return;
    if (LM.d || LM.gpsBusy) { pchGpsRetryArm(); return; }
    if (pchLocRead().current_location_source === 'manual') { pchGpsRetryStop(); return; }
    if (PCH.name === LM_GPS_NAME && PCH.lat !== null) {
      const dy = (loc.lat - PCH.lat) * 111.2, dx = (loc.lon - PCH.lon) * 111.2 * Math.cos(PCH.lat * Math.PI / 180);
      if (Math.sqrt(dx * dx + dy * dy) < 0.5) { pchGpsRetryStop(); return; }
    }
    const ok = await pchApplyGpsLocation(loc);
    if (!ok) { pchGpsFailed = true; pchGpsRetryArm(); }
  } catch (e) {
    pchGpsNoteError(e);
    if (e && e.kind === 'position' && e.code === 1) pchGpsRetryStop();
    else { pchGpsFailed = true; pchGpsRetryArm(); }
  } finally {
    pchGpsTrying = false;
    pchGpsNoticeRefresh();
  }
}
async function pchGpsBindTriggers() {
  if (pchGpsBound) return;
  pchGpsBound = true;
  document.addEventListener('visibilitychange', function () { if (!document.hidden) pchGpsKick(); });
  window.addEventListener('online', pchGpsKick);
  try {
    if (!navigator.permissions || !navigator.permissions.query) return;
    const st = await navigator.permissions.query({ name: 'geolocation' });
    st.onchange = function () {
      pchLocWrite({ gps_permission_status: st.state });
      if (st.state === 'granted') {
        const ls = pchLocRead();
        if (ls.current_location_source !== 'manual' && !ls.gps_consent_withdrawn && !LM.gpsBusy) { pchGpsPending = true; pchGpsFailed = false; pchGpsKick(); }
      } else if (st.state === 'denied') pchGpsRetryStop();
    };
  } catch (e) { }
}

const LM = { d: null, initSig: '', initDT: '', bound: false, gpsBusy: false, gpsSel: false, consent: false, gpsTok: 0, searchTok: 0, searchTimer: null,
             results: [], hot: -1, selLabel: '', sunCache: new Map(), sun: null };
const LM_GPS_NAME = 'वर्तमान GPS स्थान';
const lmEl = function (id) { return document.getElementById(id); };

function lmIanaOffset(iana, utcMs) {
  try {
    const p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: iana, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(new Date(utcMs)).forEach(function (x) { p[x.type] = x.value; });
    const asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, (+p.hour) % 24, +p.minute, +p.second);
    return Math.round((asUTC - Math.floor(utcMs / 1000) * 1000) / 60000);
  } catch (e) { return null; }
}
function lmTzFor(dateStr) {
  const l = LM.d && LM.d.loc;
  if (l && l.iana) {
    let ms = Date.now();
    if (dateStr) { const p = dateStr.split('-').map(Number); ms = Date.UTC(p[0], p[1] - 1, p[2], 12); }
    const o = lmIanaOffset(l.iana, ms);
    if (o !== null) return o;
  }
  if (l && typeof l.tz === 'number') return l.tz;
  return (PCH && PCH.tzOffsetMin) || 330;
}
function lmTodayS() { return ymdAtOffset(new Date(), lmTzFor(null)); }
function lmHM(date, tz) {
  const l = new Date(date.getTime() + tz * 60000);
  return pad2(l.getUTCHours()) + ':' + pad2(l.getUTCMinutes());
}
function lmFmt12(hm) {
  const p = hm.split(':').map(Number);
  return fmtTime(new Date(Date.UTC(2000, 0, 1, p[0], p[1])), 0);
}
function lmSig() {
  const d = LM.d;
  return [d.loc ? d.loc.lat + ',' + d.loc.lon : '', d.date, d.mode, d.mode === 'custom' ? d.time : ''].join('|');
}
function lmDTSig() {
  const d = LM.d;
  return d ? [d.date, d.mode, d.mode === 'custom' ? d.time : ''].join('|') : '';
}
function lmPlaceLabel(loc) {
  if (loc.mode === 'gps') return LM_GPS_NAME + (loc.state ? ', ' + loc.state : ' (' + loc.lat.toFixed(3) + ', ' + loc.lon.toFixed(3) + ')');
  return loc.name + (loc.state ? ', ' + loc.state : '');
}
function lmSetOn(el, on) { el.classList.toggle('is-active', !!on); if (el.tagName === 'BUTTON') el.setAttribute('aria-pressed', on ? 'true' : 'false'); }

function lmReset() {
  LM.d = null; LM.gpsBusy = false; LM.gpsTok++; LM.searchTok++;
  clearTimeout(LM.searchTimer); LM.results = []; LM.hot = -1; LM.selLabel = '';
  LM.gpsSel = false; LM.consent = false;
  clearTimeout(LM.scrollTimer);
  const cs = lmEl('lm-consent'), ck = lmEl('lm-consent-check');
  if (cs) { cs.classList.remove('is-open'); cs.setAttribute('inert', ''); cs.setAttribute('aria-hidden', 'true'); }
  if (ck) ck.checked = false;
}

function lmInit() {
  lmBind();
  lmReset();
  const has = PCH.lat !== null, tz = PCH.tzOffsetMin || 330;
  const loc = has ? { lat: PCH.lat, lon: PCH.lon, name: PCH.name, place: PCH.place || '', state: PCH.state || '', mode: PCH.name === LM_GPS_NAME ? 'gps' : 'manual', iana: PCH.iana || '', tz: tz } : null;
  let date = ymdAtOffset(new Date(), tz), mode = 'now', time = '';
  if (has && PCH.customDateTime) {
    date = ymdAtOffset(PCH.customDateTime, tz);
    const si = pchCal.sunInfo;
    if (pchCal.followNow) mode = 'now';
    else if (si && si.sunrise && Math.abs(si.sunrise.getTime() - PCH.customDateTime.getTime()) < 60000) mode = 'sunrise';
    else { mode = 'custom'; time = lmHM(PCH.customDateTime, tz); }
  }
  LM.d = { loc: loc, date: date, mode: mode, time: time };
  LM.initSig = lmSig();
  LM.initDT = lmDTSig();
  const inp = lmEl('lm-search-input');
  LM.selLabel = (loc && loc.mode === 'manual') ? lmPlaceLabel(loc) : '';
  inp.value = LM.selLabel;
  lmHideResults();
  lmRender();
  lmEnsureSunrise();
}

function lmRender() {
  const d = LM.d; if (!d) return;
  const loc = d.loc;
  const lv = lmEl('lm-loc-val');
  lv.textContent = loc ? lmPlaceLabel(loc) : 'अभी चुना नहीं गया';
  lv.classList.toggle('is-empty', !loc);
  const gps = lmEl('lm-gps');
  lmSetOn(gps, LM.gpsSel || (!!loc && loc.mode === 'gps' && !LM.gpsBusy));
  gps.classList.toggle('is-busy', LM.gpsBusy);
  const picked = !LM.gpsSel && !!loc && loc.mode === 'manual' && lmEl('lm-search-input').value.trim() === LM.selLabel && !!LM.selLabel;
  lmEl('lm-search').classList.toggle('is-selected', picked);
  const tz = lmTzFor(d.date), today = lmTodayS(), isToday = d.date === today;
  const dEl = lmEl('lm-date');
  dEl.min = new Date(pchCalMinUTC()).toISOString().slice(0, 10);
  dEl.max = new Date(pchCalMaxUTC()).toISOString().slice(0, 10);
  dEl.value = d.date;
  lmSetOn(lmEl('lm-today'), isToday);
  lmSetOn(dEl, !isToday);
  const dp = d.date.split('-').map(Number);
  lmEl('lm-date-val').textContent = dp[2] + ' ' + MONTH_NAMES_HI[dp[1] - 1] + ' ' + dp[0] + ', ' + WEEKDAY_NAMES[new Date(Date.UTC(dp[0], dp[1] - 1, dp[2])).getUTCDay()];
  let shown = '—', hm = '';
  if (d.mode === 'now') { const n = new Date(); shown = fmtTime(n, tz); hm = lmHM(n, tz); }
  else if (d.mode === 'sunrise') {
    const s = LM.sun;
    if (s && s.sunrise) { shown = fmtTime(s.sunrise, s.tz); hm = lmHM(s.sunrise, s.tz); }
    else shown = (s === null) ? '…' : '—';
  } else if (d.time) { shown = lmFmt12(d.time); hm = d.time; }
  lmEl('lm-time-val').textContent = shown;
  lmEl('lm-time').value = hm;
  lmSetOn(lmEl('lm-now'), d.mode === 'now');
  lmSetOn(lmEl('lm-sunrise'), d.mode === 'sunrise');
  lmSetOn(lmEl('lm-time'), d.mode === 'custom');
  const okBtn = lmEl('lm-ok');
  okBtn.textContent = LM.gpsBusy ? 'स्थान पता किया जा रहा है…' : (LM.gpsSel ? 'हाँ, सटीक पंचांग दिखाएँ' : 'OK');
  okBtn.classList.toggle('is-gps', LM.gpsSel || LM.gpsBusy);
  okBtn.disabled = LM.gpsBusy || (LM.gpsSel ? !LM.consent : !loc);
}

async function lmEnsureSunrise() {
  const d = LM.d;
  if (!d || d.mode !== 'sunrise' || !d.loc) return;
  const key = d.loc.lat + ',' + d.loc.lon + ',' + d.date;
  if (LM.sunCache.has(key)) { LM.sun = LM.sunCache.get(key); lmRender(); return; }
  LM.sun = null; lmRender();
  let out = false;
  try {
    const res = await fetch('https://api.open-meteo.com/v1/forecast?latitude=' + d.loc.lat + '&longitude=' + d.loc.lon + '&daily=sunrise&timezone=auto&start_date=' + d.date + '&end_date=' + d.date, { cache: 'no-store' });
    const data = await res.json();
    if (data && data.daily && data.daily.sunrise) {
      const tz = typeof data.utc_offset_seconds === 'number' ? data.utc_offset_seconds / 60 : lmTzFor(d.date);
      out = { sunrise: parseLocalISOToUTCDate(data.daily.sunrise[0], tz), tz: tz };
      LM.sunCache.set(key, out);
    }
  } catch (e) { }
  const nd = LM.d;
  if (!nd || !nd.loc || nd.mode !== 'sunrise' || (nd.loc.lat + ',' + nd.loc.lon + ',' + nd.date) !== key) return;
  LM.sun = out; lmRender();
}

function lmBind() {
  if (LM.bound) return;
  LM.bound = true;
  const dEl = lmEl('lm-date'), tEl = lmEl('lm-time'), sEl = lmEl('lm-search-input');
  [dEl, tEl].forEach(function (el) {
    el.addEventListener('click', function () { try { if (typeof el.showPicker === 'function') el.showPicker(); } catch (e) { } });
  });
  function dateChosen() {
    if (!LM.d || !dEl.value) return;
    let v = dEl.value;
    if (dEl.min && v < dEl.min) v = dEl.min;
    if (dEl.max && v > dEl.max) v = dEl.max;
    LM.d.date = v; lmRender(); lmEnsureSunrise();
  }
  dEl.addEventListener('change', dateChosen);
  function timeChosen() {
    if (!LM.d || !tEl.value) return;
    LM.d.mode = 'custom'; LM.d.time = tEl.value; lmRender();
  }
  tEl.addEventListener('change', timeChosen);
  tEl.addEventListener('input', timeChosen);
  sEl.addEventListener('input', lmOnSearchInput);
  lmEl('lm-consent-check').addEventListener('change', function (e) {
    if (!LM.d || !LM.gpsSel) return;
    LM.consent = !!e.target.checked; lmRender();
  });
  sEl.addEventListener('keydown', lmOnSearchKey);
  lmEl('lm-results').addEventListener('click', function (e) {
    const li = e.target.closest('.lm-res'); if (li) lmChoose(+li.getAttribute('data-i'));
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !LM.d) return;
    const sec = lmEl('pch-location-section');
    if (!sec || !sec.classList.contains('is-popup')) return;
    if (!lmEl('lm-results').hidden) { lmHideResults(); return; }
    pchCloseLocationPopup();
  });
}

window.lmPickToday = function () { if (!LM.d) return; LM.d.date = lmTodayS(); lmRender(); lmEnsureSunrise(); };
window.lmPickNow = function () { if (!LM.d) return; LM.d.mode = 'now'; lmRender(); };
window.lmPickSunrise = function () { if (!LM.d) return; LM.d.mode = 'sunrise'; lmRender(); lmEnsureSunrise(); };

function lmSetGpsSel(on, scroll) {
  if (!LM.d || LM.gpsBusy) return;
  on = !!on;
  if (LM.gpsSel === on) return;
  LM.gpsSel = on;
  LM.consent = false;
  const cs = lmEl('lm-consent'), ck = lmEl('lm-consent-check');
  ck.checked = false;
  cs.classList.toggle('is-open', on);
  cs.setAttribute('aria-hidden', on ? 'false' : 'true');
  if (on) cs.removeAttribute('inert'); else cs.setAttribute('inert', '');
  lmRender();
  if (on && scroll) {
    clearTimeout(LM.scrollTimer);
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    LM.scrollTimer = setTimeout(function () {
      const ok = lmEl('lm-ok');
      if (ok && LM.d) ok.scrollIntoView({ block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    }, reduce ? 0 : 300);
  }
}
window.lmUseGPS = function () {
  if (!LM.d || LM.gpsBusy) return;
  pchSetStatus('');
  lmHideResults();
  lmSetGpsSel(!LM.gpsSel, true);
};

async function lmConfirmGps() {
  const d = LM.d;
  if (!d || !LM.gpsSel || !LM.consent || LM.gpsBusy) return;
  pchSetStatus('');
  LM.gpsBusy = true;
  const tok = ++LM.gpsTok;
  lmRender();
  let loc;
  try {
    loc = await pchAcquireGps({ fast: true });
  } catch (e) {
    if (e && e.kind === 'position' && e.code === 1) pchLocWrite({ gps_permission_status: 'denied' });
    else if (e && e.kind === 'unavailable') pchLocWrite({ gps_permission_status: 'unavailable' });
    if (tok !== LM.gpsTok || !LM.d) return;
    LM.gpsBusy = false;
    lmRender();
    pchSetStatus(pchGpsFailMsg(e), true);
    return;
  }
  if (tok !== LM.gpsTok || !LM.d) return;
  const dtChanged = lmDTSig() !== LM.initDT;
  if (dtChanged && pchCal.open) {
    const draft = LM.d;
    LM.gpsBusy = false;
    PCH.lat = loc.lat; PCH.lon = loc.lon; PCH.name = LM_GPS_NAME; PCH.place = loc.place || ''; PCH.state = loc.state || '';
    PCH.iana = loc.iana === PCH_IST ? PCH_IST : '';
    PCH.tzOffsetMin = loc.tz || 330;
    pchSaveGpsFix(loc);
    pchHideLocationSection();
    pchSetStatus('');
    lmApplyDateTime(draft);
    pchGpsRefine(loc);
    return;
  }
  pchBusy.show('sun', 'वर्तमान GPS स्थान के लिए पंचांग तैयार हो रहा है');
  const ok = await pchApplyGpsLocation(loc);
  if (tok !== LM.gpsTok || !LM.d) return;
  LM.gpsBusy = false;
  if (!ok) {
    pchBusy.hide(true);
    lmRender();
    pchSetStatus(pchGpsFailMsg({ kind: 'calc' }), true);
    return;
  }
  pchGpsRefine(loc);
  pchHideLocationSection();
  pchSetStatus('');
}

function lmHideResults() {
  const ul = lmEl('lm-results'); ul.hidden = true; ul.innerHTML = ''; LM.results = []; LM.hot = -1;
  lmEl('lm-search-input').setAttribute('aria-expanded', 'false');
}
function lmShowNote(text) {
  const ul = lmEl('lm-results');
  ul.innerHTML = ''; const li = document.createElement('li'); li.className = 'lm-res lm-res-note'; li.textContent = text; ul.appendChild(li);
  ul.hidden = false; LM.results = []; LM.hot = -1;
}
function lmRenderResults() {
  const ul = lmEl('lm-results'); ul.innerHTML = '';
  LM.results.forEach(function (r, i) {
    const sub = [r.admin2, r.admin1, r.country].filter(function (v, k, a) { return v && a.indexOf(v) === k; }).join(', ');
    const li = document.createElement('li');
    li.className = 'lm-res'; li.setAttribute('role', 'option'); li.setAttribute('data-i', i);
    const n = document.createElement('div'); n.className = 'lm-res-name'; n.textContent = r.name;
    const s = document.createElement('div'); s.className = 'lm-res-sub'; s.textContent = sub;
    li.appendChild(n); if (sub) li.appendChild(s); ul.appendChild(li);
  });
  ul.hidden = false;
  lmEl('lm-search-input').setAttribute('aria-expanded', 'true');
  LM.hot = -1;
}
function lmOnSearchInput() {
  if (LM.gpsSel) lmSetGpsSel(false);
  const v = lmEl('lm-search-input').value.trim();
  lmEl('lm-search').classList.toggle('is-selected', !!LM.d && !!LM.d.loc && LM.d.loc.mode === 'manual' && v === LM.selLabel && !!v);
  clearTimeout(LM.searchTimer);
  pchSetStatus('');
  if (v.length < 2) { LM.searchTok++; lmHideResults(); return; }
  if (v === LM.selLabel) { LM.searchTok++; lmHideResults(); return; }
  LM.searchTimer = setTimeout(function () { lmSearch(v); }, 450);
}
async function lmSearch(q) {
  const tok = ++LM.searchTok;
  clearTimeout(LM.searchTimer);
  lmShowNote('खोजा जा रहा है…');
  try {
    const res = await fetch('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(q) + '&count=10&language=en&format=json', { cache: 'no-store' });
    const data = await res.json();
    if (tok !== LM.searchTok || !LM.d) return;
    const rs = data.results || [];
    if (!rs.length) { lmShowNote('“' + q + '” के लिए कोई स्थान नहीं मिला। कृपया दूसरा नाम आज़माएँ।'); return; }
    LM.results = rs; lmRenderResults();
  } catch (e) {
    if (tok === LM.searchTok && LM.d) lmShowNote('स्थान खोजने में त्रुटि हुई। कृपया इंटरनेट कनेक्शन जाँचें।');
  }
}
function lmOnSearchKey(e) {
  const n = LM.results.length;
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    if (!n) return;
    e.preventDefault();
    LM.hot = (LM.hot + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
    const items = lmEl('lm-results').querySelectorAll('.lm-res');
    items.forEach(function (li, i) { li.classList.toggle('is-hot', i === LM.hot); });
    if (items[LM.hot]) items[LM.hot].scrollIntoView({ block: 'nearest' });
  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (LM.hot >= 0) lmChoose(LM.hot);
    else if (n === 1) lmChoose(0);
    else { const v = lmEl('lm-search-input').value.trim(); if (v.length >= 2) lmSearch(v); }
  }
}
function lmChoose(i) {
  const r = LM.results[i]; if (!r || !LM.d) return;
  if (LM.gpsSel) lmSetGpsSel(false);
  LM.d.loc = { lat: r.latitude, lon: r.longitude, name: r.name, state: r.admin1 || '', mode: 'manual', iana: (r.country_code === 'IN') ? PCH_IST : (r.timezone || '') };
  LM.selLabel = lmPlaceLabel(LM.d.loc);
  const inp = lmEl('lm-search-input'); inp.value = LM.selLabel; inp.blur();
  LM.searchTok++; clearTimeout(LM.searchTimer);
  lmHideResults(); pchSetStatus('');
  lmRender(); lmEnsureSunrise();
}

function lmApplyDateTime(d) {
  const mode = d.mode, time = d.time;
  let p = d.date.split('-').map(Number), y = p[0], m = p[1] - 1, day = p[2];
  pchBusy.show('calc');
  const u = Date.UTC(y, m, day), lo = pchCalMinUTC(), hi = pchCalMaxUTC();
  if (u < lo || u > hi) { const c = new Date(Math.min(Math.max(u, lo), hi)); y = c.getUTCFullYear(); m = c.getUTCMonth(); day = c.getUTCDate(); }
  const isToday = pchCalIsToday({ y: y, m: m, d: day });
  if (mode === 'sunrise') {
    window.pchCalSelect(y, m, day, true);
  } else if (mode === 'now' && isToday) {
    window.pchCalSelect(y, m, day);
  } else {
    pchCal.sel = { y: y, m: m, d: day }; pchCal.y = y; pchCal.m = m; pchCal.sunInfo = null; pchCalRender();
    if (mode === 'custom') window.pchCalTimeChanged(time);
    else window.pchCalLive();
  }
}
function pchPersistManual(loc) {
  pchGpsRetryStop();
  const patch = { current_location_source: 'manual', last_manual_location: { lat: loc.lat, lon: loc.lon, name: loc.name, state: loc.state || '', iana: loc.iana || '' } };
  pchLocWrite(patch);
}

window.lmConfirm = function () {
  const d = LM.d;
  if (d && LM.gpsSel) { lmConfirmGps(); return; }
  if (!d || !d.loc || LM.gpsBusy) return;
  const typed = lmEl('lm-search-input').value.trim();
  if (typed && (d.loc.mode === 'gps' || typed !== LM.selLabel)) {
    pchSetStatus('कृपया सूची में से अपना स्थान चुनें।', true);
    if (lmEl('lm-results').hidden && typed.length >= 2) lmSearch(typed);
    return;
  }
  const first = PCH.lat === null;
  if (!first && lmSig() === LM.initSig) { pchCloseLocationPopup(); return; }
  const loc = d.loc, mode = d.mode, time = d.time, tz = lmTzFor(d.date);
  const locChanged = first || loc.lat !== PCH.lat || loc.lon !== PCH.lon || (loc.mode === 'gps') !== (PCH.name === LM_GPS_NAME);
  let p = d.date.split('-').map(Number), y = p[0], m = p[1] - 1, day = p[2];
  pchHideLocationSection();
  pchSetStatus('');
  if (locChanged) {
    PCH.lat = loc.lat; PCH.lon = loc.lon; PCH.name = loc.name; PCH.place = loc.name === LM_GPS_NAME ? (loc.place || '') : loc.name; PCH.state = loc.state || '';
    PCH.iana = loc.iana === PCH_IST ? PCH_IST : '';
    PCH.tzOffsetMin = PCH.iana ? 330 : tz;
    if (loc.mode === 'manual') pchPersistManual(loc);
  }
  if (first || !pchCal.open) {
    PCH.customDateTime = null;
    pchBusy.show('sun', loc.name + ' के लिए पंचांग तैयार हो रहा है');
    pchRunCalculation();
    return;
  }
  pchBusy.show('calc');
  const u = Date.UTC(y, m, day), lo = pchCalMinUTC(), hi = pchCalMaxUTC();
  if (u < lo || u > hi) { const c = new Date(Math.min(Math.max(u, lo), hi)); y = c.getUTCFullYear(); m = c.getUTCMonth(); day = c.getUTCDate(); }
  const isToday = pchCalIsToday({ y: y, m: m, d: day });
  if (mode === 'sunrise') {
    window.pchCalSelect(y, m, day, true);
  } else if (mode === 'now' && isToday) {
    window.pchCalSelect(y, m, day);
  } else {
    pchCal.sel = { y: y, m: m, d: day }; pchCal.y = y; pchCal.m = m; pchCal.sunInfo = null; pchCalRender();
    if (mode === 'custom') window.pchCalTimeChanged(time);
    else window.pchCalLive();
  }
};

const _sunTimesCache = new Map();
const SUN_LS_KEY = 'pch_sun_times_v1', SUN_LS_MAX = 150;
let _sunLs = null;
function sunLsAll() {
  if (_sunLs) return _sunLs;
  try { _sunLs = JSON.parse(localStorage.getItem(SUN_LS_KEY) || '{}') || {}; } catch (e) { _sunLs = {}; }
  return _sunLs;
}
function sunLsPut(key, r, tz) {
  const all = sunLsAll();
  all[key] = { r: r.sunrise ? r.sunrise.getTime() : null, s: r.sunset ? r.sunset.getTime() : null, z: tz, t: Date.now() };
  const keys = Object.keys(all);
  if (keys.length > SUN_LS_MAX) keys.sort(function (a, b) { return all[a].t - all[b].t; }).slice(0, keys.length - SUN_LS_MAX).forEach(function (k) { delete all[k]; });
  try { localStorage.setItem(SUN_LS_KEY, JSON.stringify(all)); } catch (e) { }
}
function sunLsKey(dateStr) { return PCH.lat + ',' + PCH.lon + ',' + (PCH.iana || 'auto') + ',' + dateStr; }
function sunTzOf(data) { return (typeof data.utc_offset_seconds === 'number') ? data.utc_offset_seconds / 60 : (PCH.tzOffsetMin || 330); }
function sunResultAt(data, i, tz) {
  return {
    sunrise: data.daily.sunrise && data.daily.sunrise[i] ? parseLocalISOToUTCDate(data.daily.sunrise[i], tz) : null,
    sunset: data.daily.sunset && data.daily.sunset[i] ? parseLocalISOToUTCDate(data.daily.sunset[i], tz) : null
  };
}
function sunUrl(from, to) {
  return 'https://api.open-meteo.com/v1/forecast?latitude=' + PCH.lat + '&longitude=' + PCH.lon
    + '&daily=sunrise,sunset&timezone=' + (PCH.iana ? encodeURIComponent(PCH.iana) : 'auto') + '&start_date=' + from + '&end_date=' + to;
}
async function pchFetchSunTimesOne(dateStr) {
  const cacheKey = PCH.lat + ',' + PCH.lon + ',' + dateStr, lsKey = sunLsKey(dateStr);
  const data = await sunFetch(sunUrl(dateStr, dateStr));
  if (!data || !data.daily || !data.daily.sunrise) throw new Error('sun data unavailable');
  const tz = sunTzOf(data);
  PCH.tzOffsetMin = tz;
  const result = sunResultAt(data, 0, tz);
  _sunTimesCache.set(cacheKey, result);
  sunLsPut(lsKey, result, tz);
  return result;
}
function sunShiftYmd(dateStr, days) {
  const p = dateStr.split('-').map(Number), d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + days));
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
}
const _sunInflight = new Map();
async function pchFetchSunTimes(dateStr) {
  const cacheKey = PCH.lat + ',' + PCH.lon + ',' + dateStr;
  if (_sunTimesCache.has(cacheKey)) return _sunTimesCache.get(cacheKey);
  const saved = sunLsAll()[sunLsKey(dateStr)];
  if (saved) {
    const r = { sunrise: saved.r === null ? null : new Date(saved.r), sunset: saved.s === null ? null : new Date(saved.s) };
    PCH.tzOffsetMin = saved.z;
    _sunTimesCache.set(cacheKey, r);
    return r;
  }
  if (_sunInflight.has(cacheKey)) return _sunInflight.get(cacheKey);
  if (PCH.iana !== 'Asia/Kolkata') return pchFetchSunTimesOne(dateStr);
  const lat = PCH.lat, lon = PCH.lon, days = [sunShiftYmd(dateStr, -1), dateStr, sunShiftYmd(dateStr, 1)];
  const range = (async function () {
    const data = await sunFetch(sunUrl(days[0], days[2]));
    if (!data || !data.daily || !data.daily.sunrise || !data.daily.time) throw new Error('sun data unavailable');
    const tz = sunTzOf(data), out = {};
    data.daily.time.forEach(function (t, i) { out[t] = sunResultAt(data, i, tz); });
    if (PCH.lat === lat && PCH.lon === lon) PCH.tzOffsetMin = tz;
    days.forEach(function (d) {
      if (!out[d]) return;
      _sunTimesCache.set(lat + ',' + lon + ',' + d, out[d]);
      sunLsPut(lat + ',' + lon + ',' + PCH_IST + ',' + d, out[d], tz);
    });
    return out;
  })();
  days.forEach(function (d) {
    const k = lat + ',' + lon + ',' + d;
    if (_sunTimesCache.has(k) || _sunInflight.has(k)) return;
    const alone = function () { return (PCH.lat === lat && PCH.lon === lon) ? pchFetchSunTimesOne(d) : Promise.reject(new Error('place changed')); };
    const p = range.then(function (out) { return out[d] || alone(); }, alone);
    p.then(function () { _sunInflight.delete(k); }, function () { _sunInflight.delete(k); });
    _sunInflight.set(k, p);
  });
  return _sunInflight.get(cacheKey);
}

const SUN_WAIT_MS = 6000, SUN_FETCH_MS = 20000;
let pchSunLateArmed = false;
function pchSunTimesLive(dateStr) {
  const key = PCH.lat + ',' + PCH.lon + ',' + dateStr;
  if (_sunTimesCache.has(key)) return Promise.resolve(_sunTimesCache.get(key));
  const lat = PCH.lat, lon = PCH.lon, real = pchFetchSunTimes(dateStr);
  return new Promise(function (resolve, reject) {
    let done = false;
    const t = setTimeout(function () {
      if (done) return;
      done = true;
      resolve(pchApproxSunTimes(dateStr));
      real.then(function () {
        if (pchSunLateArmed || PCH.lat !== lat || PCH.lon !== lon) return;
        pchSunLateArmed = true;
        setTimeout(function () { pchSunLateArmed = false; if (PCH.lat === lat && PCH.lon === lon && !pchCalcRunning) pchRunCalculation(); }, 300);
      }, function () { });
    }, SUN_WAIT_MS);
    real.then(function (r) { if (done) return; done = true; clearTimeout(t); resolve(r); },
              function (e) {
                if (done) return; done = true; clearTimeout(t);
                // डेटा न मिले (सर्वर व्यस्त / नेटवर्क): गणना न रुके — अनुमानित सूर्योदय-सूर्यास्त से चले,
                // और एक मिनट बाद असली डेटा मिलते ही चुपचाप दोबारा गणना
                resolve(pchApproxSunTimes(dateStr));
                pchSunRetryLater(lat, lon, dateStr);
              });
  });
}
let pchSunRetryT = 0;
function pchSunRetryLater(lat, lon, dateStr) {
  if (pchSunRetryT) return;
  pchSunRetryT = setTimeout(function () {
    pchSunRetryT = 0;
    if (PCH.lat !== lat || PCH.lon !== lon) return;
    pchFetchSunTimes(dateStr).then(function () {
      if (PCH.lat === lat && PCH.lon === lon && !pchCalcRunning) pchRunCalculation();
    }, function () { });
  }, 60000);
}
function sunFetch(url) {
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const to = ctl ? setTimeout(function () { ctl.abort(); }, SUN_FETCH_MS) : null;
  // जवाब की स्थिति जाँचना: "सीमा पार" (429) जैसे जवाब को डेटा मानकर पढ़ने से गणना बेवजह रुक जाती थी
  return fetch(url, { cache: 'no-store', signal: ctl ? ctl.signal : undefined }).then(function (res) {
    if (!res.ok) { const e = new Error('sun http ' + res.status); e.status = res.status; throw e; }
    return res.json();
  }).finally(function () { if (to) clearTimeout(to); });
}

function pchApproxSunTimes(dateStr) {
  const p = dateStr.split('-').map(Number), tz = PCH.tzOffsetMin || 330;
  const r = pchApproxSunriseSetMin(p[0], p[1] - 1, p[2], tz);
  const base = Date.UTC(p[0], p[1] - 1, p[2]);
  return { sunrise: new Date(base + (r.rise - tz) * 60000), sunset: new Date(base + (r.set - tz) * 60000), approx: true };
}
const _sunFailAt = new Map();
async function pchSunTimesWithFallback(dateStr) {
  const key = PCH.lat + ',' + PCH.lon + ',' + dateStr;
  if (!_sunTimesCache.has(key)) {
    const f = _sunFailAt.get(key);
    if (f && Date.now() - f < 600000) return pchApproxSunTimes(dateStr);
  }
  try {
    const r = await pchFetchSunTimes(dateStr);
    if (r && r.sunrise && r.sunset) return r;
    throw new Error('empty');
  } catch (e) {
    _sunFailAt.set(key, Date.now());
    return pchApproxSunTimes(dateStr);
  }
}
