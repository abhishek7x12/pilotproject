const NET = { started: false, bound: false, ready: false, offline: false, running: null, timer: null, tries: 0, bootP: null, onlineT: null, lastAt: 0 };
const NET_RETRY_MS = [5000, 10000, 20000, 30000, 60000];
const NET_REQ_MS = 8000;
const NET_SYNC_MS = 45000;
const NET_TIMEOUT = { timeout: true };
const NET_MSG = {
  checking: 'कनेक्शन चेक किया जा रहा है...',
  server:   'पंचांग सर्वर से संपर्क किया जा रहा है...',
  sync:     'पंचांग डेटा सिंक किया जा रहा है...',
  verify:   'डेटा की पुष्टि की जा रही है...',
  back:     'इंटरनेट वापस मिल गया है, पंचांग लोड किया जा रहा है...',
  offline:  'आपका डिवाइस अभी ऑफ़लाइन है। कृपया Mobile Data या Wi-Fi चालू करें।',
  internet: 'Mobile Data / Wi-Fi चालू होने के बावजूद इंटरनेट नहीं चल रहा। कृपया नेटवर्क जाँचकर दोबारा प्रयास करें।',
  backend:  'इंटरनेट चालू है, पर पंचांग सर्वर से अभी संपर्क नहीं हो पा रहा। कृपया थोड़ी देर बाद दोबारा प्रयास करें।',
  sync_err: 'पंचांग डेटा सिंक नहीं हो सका। कृपया दोबारा प्रयास करें।',
  timeout:  'सर्वर से जवाब आने में बहुत समय लग रहा है। कृपया दोबारा प्रयास करें।'
};

function netHealthUrl() {
  const lat = (PCH.lat !== null ? PCH.lat : PCH_DEFAULT_LOC.lat).toFixed(2), lon = (PCH.lon !== null ? PCH.lon : PCH_DEFAULT_LOC.lon).toFixed(2);
  return 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon + '&daily=sunrise,sunset&timezone=auto&forecast_days=1';
}
async function netBackendOk() {
  try {
    const d = await pchFetchJson(netHealthUrl(), NET_REQ_MS);
    return !!(d && d.daily && Array.isArray(d.daily.sunrise) && d.daily.sunrise[0] && Array.isArray(d.daily.sunset) && d.daily.sunset[0]);
  } catch (e) { return false; }
}
function netInternetOk() {
  const probes = [
    'https://geocoding-api.open-meteo.com/v1/search?name=Beawar&count=1&language=en&format=json',
    'https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=26.10&longitude=74.32&localityLanguage=en'
  ];
  return new Promise(function (resolve) {
    let left = probes.length;
    probes.forEach(function (u) {
      pchFetchJson(u, NET_REQ_MS).then(function () { resolve(true); }, function () { if (--left === 0) resolve(false); });
    });
  });
}
async function netCheck() {
  if (navigator.onLine === false) return 'offline';
  if (await netBackendOk()) return 'ok';
  return (await netInternetOk()) ? 'backend' : 'internet';
}
function netWithin(p, ms) {
  let t = null;
  return Promise.race([p, new Promise(function (_, rej) { t = setTimeout(function () { rej(NET_TIMEOUT); }, ms); })])
    .then(function (v) { clearTimeout(t); return v; }, function (e) { clearTimeout(t); throw e; });
}

async function netSync() {
  if (!NET.bootP) {
    NET.bootP = Promise.resolve().then(pchBootLocation).then(function (r) { return r === true; }, function () { return false; });
    return await NET.bootP;
  }
  await NET.bootP;
  if (PCH.lat === null) return false;
  return (await pchRunCalculation()) === true;
}
function netValidate() {
  const txt = function (id) { const el = document.getElementById(id); return el ? el.textContent.trim() : ''; };
  const sr = txt('pch-sunrise-summary'), ss = txt('pch-sunset-summary');
  return PCH.lat !== null && !!txt('pch-tithi') && !!txt('pch-nakshatra') && !!sr && sr !== '—' && !!ss && ss !== '—';
}

const netEl = function (id) { return document.getElementById(id); };
function netStatus(text, isError) {
  const el = netEl('pch-off-status');
  if (!el) return;
  el.textContent = text || '';
  el.classList.toggle('is-error', !!isError);
}
function netBusy(on) {
  const card = netEl('pch-off-card'), btn = netEl('pch-off-btn');
  if (card) card.classList.toggle('is-busy', !!on);
  if (btn) { btn.disabled = !!on; btn.setAttribute('aria-busy', on ? 'true' : 'false'); }
}
function netSteps(show) {
  const ol = netEl('pch-off-steps');
  if (!ol) return;
  ol.hidden = !show;
  ol.querySelectorAll('li').forEach(function (li) { li.className = ''; });
}
function netStep(name, state) {
  const li = document.querySelector('#pch-off-steps li[data-step="' + name + '"]');
  if (li) li.className = 'is-' + state;
}
function netNav(on) {
  const s = document.querySelector('.header-settings-btn');
  if (s) { s.disabled = !on; if (on) s.removeAttribute('aria-disabled'); else s.setAttribute('aria-disabled', 'true'); }
  const v = netEl('header-voice-btn');
  if (v) { v.disabled = !on; if (on) v.removeAttribute('aria-disabled'); else v.setAttribute('aria-disabled', 'true'); }
  if (!on && typeof window.vsClose === 'function') window.vsClose();
  if (!on && typeof closeSettings === 'function') closeSettings();
}
function netEnterOffline(reason) {
  if (NET.ready) return;
  NET.offline = true;
  spSplash.done();
  try { pchBusy.hide(true); } catch (e) { }
  document.body.classList.add('pch-offline');
  const sec = netEl('pch-offline');
  if (sec) sec.hidden = false;
  netNav(false);
  netBusy(false);
  netSteps(false);
  netStatus(NET_MSG[reason] || '', !!NET_MSG[reason]);
  netSchedule();
}
function netReveal() {
  NET.ready = true; NET.offline = false;
  spSplash.done();
  clearTimeout(NET.timer); NET.timer = null; clearTimeout(NET.onlineT); NET.onlineT = null;
  try { pchBusy.hide(true); } catch (e) { }
  netBusy(false);
  const sec = netEl('pch-offline');
  if (sec) sec.hidden = true;
  document.body.classList.remove('pch-offline');
  netNav(true);
  const content = netEl('pch-content');
  if (content) { content.style.display = 'block'; spAnimIn(content, 'sp-soft-in'); }
  try { pchCalFitPaksha(); pchGtFitLoc(); } catch (e) { }
}

async function netRun(manual, contextMsg) {
  if (!manual && navigator.onLine === false) { netStatus(NET_MSG.offline, true); return false; }
  NET.lastAt = Date.now();
  netBusy(true);
  netSteps(true);
  netStatus(contextMsg || NET_MSG.checking);
  netStep('net', 'active');
  const res = await netCheck();
  if (res === 'offline' || res === 'internet') {
    netStep('net', 'fail'); netBusy(false); netStatus(NET_MSG[res], true); return false;
  }
  netStep('net', 'done');
  netStep('server', 'active'); netStatus(NET_MSG.server);
  if (res === 'backend') { netStep('server', 'fail'); netBusy(false); netStatus(NET_MSG.backend, true); return false; }
  netStep('server', 'done');
  netStep('sync', 'active'); netStatus(NET_MSG.sync);
  let ok = false, timedOut = false;
  try { ok = await netWithin(netSync(), NET_SYNC_MS); } catch (e) { ok = false; timedOut = e === NET_TIMEOUT; }
  if (!ok) { netStep('sync', 'fail'); netBusy(false); netStatus(timedOut ? NET_MSG.timeout : NET_MSG.sync_err, true); return false; }
  netStep('sync', 'done');
  netStep('verify', 'active'); netStatus(NET_MSG.verify);
  if (!netValidate()) { netStep('verify', 'fail'); netBusy(false); netStatus(NET_MSG.sync_err, true); return false; }
  netStep('verify', 'done');
  netReveal();
  return true;
}
function netAttempt(manual, contextMsg) {
  if (NET.ready) return Promise.resolve(true);
  if (NET.running) return NET.running;
  clearTimeout(NET.timer); NET.timer = null;
  if (manual) NET.tries = 0;
  NET.running = netRun(manual, contextMsg).catch(function (e) {
    console.error('Offline recovery failed:', e);
    netBusy(false); netStatus(NET_MSG.sync_err, true);
    return false;
  }).then(function (ok) {
    NET.running = null;
    if (!ok) netSchedule();
    return ok;
  });
  return NET.running;
}
function netSchedule() {
  clearTimeout(NET.timer); NET.timer = null;
  if (NET.ready || !NET.offline || NET.running) return;
  if (navigator.onLine === false) return;
  const ms = NET_RETRY_MS[Math.min(NET.tries, NET_RETRY_MS.length - 1)];
  NET.tries++;
  NET.timer = setTimeout(function () {
    NET.timer = null;
    if (!document.hidden) netAttempt(false);
  }, ms);
}
function netBind() {
  if (NET.bound) return;
  NET.bound = true;
  window.addEventListener('online', function () {
    if (NET.ready || !NET.offline) return;
    clearTimeout(NET.onlineT);
    NET.onlineT = setTimeout(function () {
      NET.onlineT = null; NET.tries = 0;
      netAttempt(false, NET_MSG.back);
    }, 1200);
  });
  window.addEventListener('offline', function () {
    if (NET.ready || !NET.offline || NET.running) return;
    clearTimeout(NET.timer); NET.timer = null;
    netSteps(false);
    netStatus(NET_MSG.offline, true);
  });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden || NET.ready || !NET.offline || NET.running) return;
    if (Date.now() - NET.lastAt < 5000) { netSchedule(); return; }
    netAttempt(false);
  });
}
window.pchNetRetry = function () { return netAttempt(true); };

function pchNetStart() {
  if (NET.started) return;
  NET.started = true;
  netBind();
  if (navigator.onLine === false) { netEnterOffline('offline'); return; }
  pchBusy.show('sun');
  NET.bootP = Promise.resolve().then(pchBootLocation).then(function (r) { return r === true; }, function () { return false; });
  NET.bootP.then(async function (booted) {
    if (booted && netValidate()) { NET.ready = true; spSplash.done(); return; }
    if (navigator.onLine === false) { netEnterOffline('offline'); return; }
    spSplash.stage('net');
    if (!(await netBackendOk())) { const internet = await netInternetOk(); netEnterOffline(internet ? 'backend' : 'internet'); return; }
    netEnterOffline('sync_err');
  });
}

var spMainY = 0;
var spPendingPage = null;
var spPopping = false, spPopTimer = null;
var spQueue = [];
var spModals = [];
var spRestore = null;
function spMainVisible() {
  var m = document.getElementById('page-panchang');
  return !!m && m.style.display !== 'none';
}
function spPageVisible(id) {
  var el = document.getElementById(id);
  return !!el && el.style.display !== 'none';
}
function spCopyState(extra) {
  var st = history.state || {}, o = {}, k;
  for (k in st) o[k] = st[k];
  for (k in (extra || {})) o[k] = extra[k];
  return o;
}
// स्क्रॉल पोज़ीशन ऐप ख़ुद संभालता है; history.back() पर ब्राउज़र पुरानी पोज़ीशन न लगाए
try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (e) { }
function spHistoryOp(fn) { if (spPopping) spQueue.push(fn); else fn(); }
function spRunQueue() {
  var q = spQueue; spQueue = [];
  q.forEach(function (fn) { try { fn(); } catch (e) { } });
}
function spHistoryBack(n) {
  n = n || 1;
  if (spPopping) { spQueue.push(function () { spHistoryBack(n); }); return; }
  spPopping = true;
  clearTimeout(spPopTimer);
  spPopTimer = setTimeout(function () { spPopping = false; spRunQueue(); }, 1500);
  try { history.go(-n); } catch (e) { clearTimeout(spPopTimer); spPopping = false; spRunQueue(); }
}
function spBackToUnder() {
  spModals.forEach(function (m) { m.pushed = false; });
  spHistoryOp(function () {
    var st = history.state || {}, k = (st.spDepth || 0) - (st.spUnderDepth || 0);
    if (k > 0) spHistoryBack(k);
  });
}
function spDetailOpening(pageId) {
  if (spMainVisible()) spMainY = window.pageYOffset || document.documentElement.scrollTop || 0;
  spPendingPage = pageId;
}
function spDetailOpened() {
  var page = spPendingPage;
  spPendingPage = null;
  if (!page) return;
  spHistoryOp(function () {
    var st = history.state || {};
    try {
      if (st.spDepth >= 1) history.replaceState({ spPage: page, spDepth: st.spDepth, spUnder: st.spDepth >= 2 ? st.spUnder : 'page-panchang', spUnderDepth: st.spDepth >= 2 ? st.spUnderDepth : 0 }, '');
      else history.pushState({ spPage: page, spDepth: 1, spUnder: 'page-panchang', spUnderDepth: 0 }, '');
    } catch (e) { }
  });
}
function spHistoryPushOver(pageId, underId, extra) {
  spHistoryOp(function () {
    var st = history.state || {}, d = st.spDepth || 0;
    var o = { spPage: pageId, spDepth: d + 1, spUnder: underId, spUnderDepth: d };
    for (var k in (extra || {})) o[k] = extra[k];
    try { history.pushState(o, ''); } catch (e) { }
  });
}
function spDropHistory() {
  spModals.forEach(function (m) { m.pushed = false; });
  spHistoryOp(function () {
    var st = history.state;
    if (st && st.spDepth > 0) spHistoryBack(st.spDepth);
  });
}
function spModalOpened(id, closeFn) {
  for (var i = 0; i < spModals.length; i++) if (spModals[i].id === id) return;
  var item = { id: id, close: closeFn, pushed: false };
  spModals.push(item);
  spHistoryOp(function () {
    if (spModals.indexOf(item) === -1) return;
    var st = history.state || {};
    try { history.pushState(spCopyState({ spModal: id, spDepth: (st.spDepth || 0) + 1 }), ''); item.pushed = true; } catch (e) { }
  });
}
function spModalClosed(id) {
  var i = -1;
  for (var j = 0; j < spModals.length; j++) if (spModals[j].id === id) i = j;
  if (i === -1) return;
  var item = spModals.splice(i, 1)[0];
  if (item.pushed && i === spModals.length) spHistoryBack(1);
}
function spReturnToMain() {
  showSecondaryPage('page-panchang');
  spRestoreScroll(spMainY);
}
function spShowPage(id) {
  if (id === 'page-panchang') { spReturnToMain(); return; }
  showSecondaryPage(id);
  if (spUnderY[id]) { spRestoreScroll(spUnderY[id]); }
  delete spUnderY[id];
}
window.spCloseDetail = function () {
  var st = history.state || {};
  if (st.spDepth && st.spPage && !spPageVisible(st.spPage)) return;
  spShowPage(st.spDepth ? (st.spUnder || 'page-panchang') : 'page-panchang');
  if (st.spDepth) spBackToUnder();
};
window.addEventListener('popstate', function () {
  if (spPopping) {
    spPopping = false; clearTimeout(spPopTimer); spRunQueue();
    return;
  }
  var st = history.state || {};
  if (spModals.length && st.spModal !== spModals[spModals.length - 1].id) {
    var top = spModals.pop();
    try { top.close(); } catch (e) { }
    return;
  }
  if (st.spModal && !spModals.some(function (m) { return m.id === st.spModal; })) { spHistoryBack(1); return; }
  if (st.pchEld) return;
  var target = st.spPage || 'page-panchang';
  if (spPageVisible(target)) return;
  if (spPageVisible('page-profile') && window.profileBeforeLeave && !window.profileBeforeLeave()) {
    try { history.pushState({ spPage: 'page-profile', spDepth: (st.spDepth || 0) + 1, spUnder: target, spUnderDepth: st.spDepth || 0 }, ''); } catch (e) { }
    return;
  }
  spShowPage(target);
});

function spRestoreScroll(y) {
  if (spRestore && spRestore.stop) spRestore.stop();
  if (!y) return;
  var evs = ['wheel', 'touchstart', 'keydown', 'mousedown'];
  var r = { y: y, until: Date.now() + 3000, cancelled: false, stop: null };
  r.stop = function () {
    r.cancelled = true;
    evs.forEach(function (e) { window.removeEventListener(e, r.stop, true); });
    if (spRestore === r) spRestore = null;
  };
  evs.forEach(function (e) { window.addEventListener(e, r.stop, { capture: true, passive: true }); });
  spRestore = r;
  var go = function () { if (!r.cancelled) window.scrollTo(0, y); };
  go();
  window.requestAnimationFrame(go);
  [60, 200, 500, 1000].forEach(function (t) { setTimeout(go, t); });
  setTimeout(r.stop, 3000);
}
function spReapplyScroll() {
  if (spRestore && !spRestore.cancelled && Date.now() < spRestore.until) window.scrollTo(0, spRestore.y);
}

var SP_PAGE_IDS = ['page-panchang', 'page-vrattyohar', 'page-holidays', 'page-choghadiya', 'page-hora', 'page-moon', 'page-fullpanchang', 'page-element-detail', 'page-about', 'page-accountsettings', 'page-profile',
     'page-appsettings', 'page-help', 'page-contactus'];
var spNavAnim = null;
function spPageLevel(id) { return id === 'page-panchang' ? 0 : (id === 'page-element-detail' ? 2 : 1); }
function spNavFinish() {
  var a = spNavAnim;
  if (!a) return;
  spNavAnim = null;
  clearTimeout(a.timer);
  [a.leave, a.enter].forEach(function (el) {
    el.classList.remove('sp-nav-leave', 'sp-nav-enter', 'sp-nav-fwd', 'sp-nav-back');
    el.removeEventListener('animationend', a.onEnd);
  });
  a.leave.style.removeProperty('top'); a.leave.style.removeProperty('left'); a.leave.style.removeProperty('width');
  if (!a.leaveWasInert) a.leave.removeAttribute('inert');
  document.documentElement.classList.remove('sp-nav-anim');
}
function spNavStart(leave, enter, leaveTop, dir, col) {
  var a = { leave: leave, enter: enter, leaveWasInert: true, left: 2, timer: null, onEnd: null };
  a.onEnd = function (e) {
    if (e.target !== leave && e.target !== enter) return;
    if (--a.left <= 0 && spNavAnim === a) spNavFinish();
  };
  if (!leave.classList.contains('sp-nav-leave')) {
    leave.style.top = leaveTop + 'px'; leave.style.left = col.left + 'px'; leave.style.width = col.width + 'px';
    leave.classList.add('sp-nav-leave', 'sp-nav-' + dir);
  }
  enter.classList.add('sp-nav-enter', 'sp-nav-' + dir);
  document.documentElement.classList.add('sp-nav-anim');
  leave.addEventListener('animationend', a.onEnd);
  enter.addEventListener('animationend', a.onEnd);
  a.timer = setTimeout(function () { if (spNavAnim === a) spNavFinish(); }, 700);
  spNavAnim = a;
}
function showSecondaryPage(pageId) {
    spNavFinish();
    var curEl = null;
    SP_PAGE_IDS.forEach(function (id) { var el = document.getElementById(id); if (!curEl && el && el.style.display !== 'none') curEl = el; });
    var newEl = document.getElementById(pageId);
    var still = false;
    try { still = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
    var animate = !!(curEl && newEl && curEl !== newEl && !still);
    var leaveTop = animate ? curEl.getBoundingClientRect().top : 0;
    var navDir = animate ? (spPageLevel(pageId) < spPageLevel(curEl.id) ? 'back' : 'fwd') : '';
    var col = animate ? (document.querySelector('.pages') || document.body).getBoundingClientRect() : null;
    if (animate) {
      curEl.style.top = leaveTop + 'px'; curEl.style.left = col.left + 'px'; curEl.style.width = col.width + 'px';
      curEl.classList.add('sp-nav-leave', 'sp-nav-' + navDir);
    }
    SP_PAGE_IDS.forEach(function(id) {
      var el = document.getElementById(id);
      if (!el) return;
      if (id === pageId) {
        el.style.display = 'block';
        el.classList.add('active');
      } else {
        el.style.display = 'none';
        el.classList.remove('active');
      }
    });
    window.scrollTo(0, 0);
    if (animate) spNavStart(curEl, newEl, leaveTop, navDir, col);
  }

  var _profilePendingPhoto = null;
  var _cropState = {
    img: null,
    naturalW: 0,
    naturalH: 0,
    scale: 1,
    minScale: 1,
    offsetX: 0,
    offsetY: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    vp: 260
  };
  function cropVp() { var v = document.getElementById('crop-viewport'); return (v && v.clientWidth) || 260; }
  function profilePhotoError(msg) {
    var errEl = document.getElementById('profile-modal-error');
    if (errEl) { errEl.textContent = msg; errEl.style.display = msg ? 'block' : 'none'; }
  }

  function applyAvatarToHeader(photoDataUrl) {
    var img = document.getElementById('header-avatar-img');
    var svg = document.getElementById('header-avatar-svg');
    var wrap = document.getElementById('header-avatar');
    if (!img || !wrap) return;
    if (photoDataUrl) {
      img.onerror = function () { applyAvatarToHeader(null); };
      img.src = photoDataUrl;
      img.style.display = 'block';
      if (svg) svg.style.display = 'none';
      wrap.classList.add('has-photo');
    } else {
      img.removeAttribute('src');
      img.style.display = 'none';
      if (svg) svg.style.display = '';
      wrap.classList.remove('has-photo');
    }
  }

  function refreshProfilePhotoUI(photoDataUrl) {
    var preview = document.getElementById('profile-photo-preview');
    var img = document.getElementById('profile-photo-img');
    var placeholder = document.getElementById('profile-photo-placeholder');
    var removeBtn = document.getElementById('profile-photo-remove');
    var cam = document.getElementById('pp-cam');
    if (cam) { cam.classList.toggle('is-edit', !!photoDataUrl); cam.setAttribute('aria-label', photoDataUrl ? 'फ़ोटो बदलें' : 'फ़ोटो जोड़ें'); }
    if (!preview || !img) return;
    if (photoDataUrl) {
      img.onerror = function () { refreshProfilePhotoUI(null); };
      img.src = photoDataUrl;
      img.style.display = 'block';
      if (placeholder) placeholder.style.display = 'none';
      preview.classList.add('has-photo');
      if (removeBtn) removeBtn.style.display = '';
    } else {
      img.removeAttribute('src');
      img.style.display = 'none';
      if (placeholder) placeholder.style.display = '';
      preview.classList.remove('has-photo');
      if (removeBtn) removeBtn.style.display = 'none';
    }
  }

  function profileIsoToDmy(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? (m[3] + '/' + m[2] + '/' + m[1]) : '';
  }
  function profileDmyToIso(dmy) {
    var m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(dmy || '');
    if (!m) return '';
    var d = +m[1], mo = +m[2], y = +m[3];
    var dt = new Date(Date.UTC(y, mo - 1, d));
    if (y < 1800 || dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return '';
    if (dt.getTime() > Date.now()) return '';
    return y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }
  window.profileFormatDateInput = function profileFormatDateInput(el) {
    var digits = el.value.replace(/\D/g, '').slice(0, 8);
    var out = digits;
    if (digits.length > 4) out = digits.slice(0, 2) + '/' + digits.slice(2, 4) + '/' + digits.slice(4);
    else if (digits.length > 2) out = digits.slice(0, 2) + '/' + digits.slice(2);
    el.value = out;
  };

  // ---------- प्रोफ़ाइल: पूरा पेज + जन्म विवरण शीट ----------
  var PF_MONTHS = ['जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून', 'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'];
  var _pf = { draft: null, snap: '', sheetCtx: '', place: null, ampm: 'am', searchTok: 0, searchTimer: null, results: [], hot: -1, placeLabel: '', saving: false };
  function pfEl(id) { return document.getElementById(id); }
  function pfPlaceLabel(pl) {
    if (!pl || !pl.name) return '';
    var parts = [pl.name];
    if (pl.state && pl.state !== pl.name) parts.push(pl.state);
    if (pl.country && pl.country !== 'IN' && pl.countryName) parts.push(pl.countryName);
    return parts.join(', ');
  }
  // प्रोफ़ाइल प्रोग्रेस: भरे गए आइटम की गिनती से। शुरुआती आइटम पर बार तेज़ी से भरे
  // (1 → 30%, 2 → 50%, 3 → 65%), बाकी 35% बचे आइटमों में बराबर। आइटम कितने भी हों, नियम यही रहेगा।
  var PF_PROG_START = [0, 30, 50, 65];
  function pfProgPct(n, total) {
    if (n <= 0) return 0;
    if (n >= total) return 100;
    var k = Math.min(n, PF_PROG_START.length - 1, total - 1), base = PF_PROG_START[k];
    if (n <= k) return base;
    return Math.round(base + (100 - base) * (n - k) / (total - k));
  }
  function pfProgress(p) {
    var hasDate = !!(p && p.birthDate);
    var parts = [
      [!!(p && (p.firstName || '').trim()), 'नाम'],
      [!!(p && (p.gender === 'm' || p.gender === 'f')), 'लिंग'],
      [hasDate, 'जन्म तिथि'],
      [hasDate && !!p.birthTime, 'जन्म समय'],
      [!!(p && p.birthPlace && p.birthPlace.name), 'जन्म स्थान'],
      [!!(p && p.photo), 'फ़ोटो']
    ];
    var n = 0, miss = [];
    parts.forEach(function (x) { if (x[0]) n++; else miss.push(x[1]); });
    var pct = pfProgPct(n, parts.length), hint = '';
    // हिंट सिर्फ़ तब, जब आख़िरी 1-2 आइटम बाकी हों
    if (n > 0 && miss.length && miss.length <= 2) hint = 'बस ' + miss.join(' और ') + (miss.length > 1 ? ' बाकी हैं' : ' बाकी है');
    return { pct: pct, hint: hint, n: n };
  }
  function pfSetProgress(pfx, p, fromPct) {
    var r = pfProgress(p);
    var val = pfEl(pfx + '-progress-val'), fill = pfEl(pfx + '-progress-fill'), bar = pfEl(pfx + '-progress-bar'), hint = pfEl(pfx + '-progress-hint');
    var box = pfx === 'pp' ? pfEl('pp-progress-card') : (bar && bar.closest('.pp-progress'));
    if (box) box.hidden = r.pct >= 100;   // पूरी प्रोफ़ाइल पर प्रोग्रेस दिखाने का मतलब नहीं
    if (hint) hint.textContent = r.hint;
    if (bar) bar.setAttribute('aria-valuenow', String(r.pct));
    var txt = function (v) { return v > 0 ? v + '%' : ''; };
    if (!fill || !val) return r.pct;
    var still = false;
    try { still = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }
    if (pfx === 'pp' || fromPct == null || still) {
      if (pfx !== 'pp' || still) fill.style.transition = 'none';
      fill.style.width = r.pct + '%'; val.textContent = txt(r.pct);
      if (pfx !== 'pp' || still) { void fill.offsetWidth; fill.style.transition = ''; }
      return r.pct;
    }
    fill.style.transition = 'none'; fill.style.width = fromPct + '%'; val.textContent = txt(fromPct);
    void fill.offsetWidth;
    fill.style.transition = '';
    setTimeout(function () { fill.style.width = r.pct + '%'; }, 60);
    var t0 = 0, dur = 900;
    function step(ts) {
      if (!t0) t0 = ts;
      var k = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      val.textContent = txt(Math.round(fromPct + (r.pct - fromPct) * e));
      if (k < 1) requestAnimationFrame(step);
    }
    setTimeout(function () { requestAnimationFrame(step); }, 60);
    return r.pct;
  }
  function pfFmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? (+m[3]) + ' ' + PF_MONTHS[+m[2] - 1] + ' ' + m[1] : '';
  }
  function pfFmtTime(t) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(t || '');
    if (!m) return '';
    var h = +m[1], ap = h >= 12 ? 'PM' : 'AM', h12 = h % 12 || 12;
    return h12 + ':' + m[2] + ' ' + ap;
  }
  /* "मेरा शेयर कार्ड": प्रोफ़ेशन, मोबाइल, हर एक का Show/Hide और कार्ड का प्रीव्यू */
  var PC_KEYS = [['profession', 'showProfession'], ['mobile', 'showMobile']];
  var _pc = { base: null, tok: 0, timer: null };
  function pcVal(k) { var el = pfEl('profile-' + k); return el ? el.value.trim() : ''; }
  function pcRead() {
    var d = _pf.draft || {}, raw = pcVal('mobile');
    return {
      profession: pchCleanCardText(pcVal('profession')),
      mobile: pchCleanMobile(raw) || raw,   // अधूरा नंबर भी "बदलाव" गिना जाए
      showProfession: d.showProfession == null ? null : d.showProfession,
      showMobile: d.showMobile === true
    };
  }
  function pcSyncToggles() {
    var c = pcRead();
    PC_KEYS.forEach(function (k) {
      var on = !!c[k[0]] && (k[0] === 'mobile' ? c.showMobile : c[k[1]] !== false);
      var t = pfEl('profile-show-' + k[0]), b = pfEl('profile-show-' + k[0] + '-txt');
      if (t) t.checked = on;
      if (b) b.textContent = on ? 'Show' : 'Hide';
    });
  }
  function pcMobileError(on) {
    var el = pfEl('profile-mobile'), er = pfEl('profile-mobile-error');
    if (el) { el.classList.toggle('is-bad', on); el.setAttribute('aria-invalid', on ? 'true' : 'false'); }
    if (er) er.hidden = !on;
  }
  function pcMobileBad() { var v = pcVal('mobile'); return !!v && !pchCleanMobile(v); }
  // प्रीव्यू उसी कोड से बनता है जिससे शेयर होने वाला कार्ड (share.js)
  function pcPreview(delay) {
    clearTimeout(_pc.timer);
    _pc.timer = setTimeout(pcPreviewDraw, delay == null ? 150 : delay);
  }
  async function pcPreviewDraw() {
    var box = pfEl('profile-card-preview');
    if (!box || !_pf.draft || !spPageVisible('page-profile')) return;
    var tok = ++_pc.tok;
    if (!_pc.base) {
      try { _pc.base = spShareCompute().card; } catch (e) {
        // पंचांग अभी बना न हो (लोकेशन नहीं), तो भी नाम वाला हिस्सा दिखे
        _pc.base = { date: 'आज का पंचांग', place: '', tithi: 'तिथि', sub: 'पक्ष • मास • विक्रम संवत', grid: [['नक्षत्र', '—'], ['योग', '—'], ['सूर्योदय / सूर्यास्त', '—'], ['राहु काल', '—']] };
      }
    }
    var p = pfReadPage();
    var card = Object.assign({}, _pc.base, { name: [p.firstName, p.lastName].filter(Boolean).join(' ').replace(/\s+/g, ' '), details: pchCardLine(p) });
    try {
      var cv = await spShareDrawCard(card, p.photo);
      if (tok !== _pc.tok) return;
      box.textContent = ''; box.appendChild(cv);
      box.setAttribute('aria-label', 'शेयर कार्ड का प्रीव्यू: ' + [card.name, card.details].filter(Boolean).join(', '));
    } catch (e) { console.error('card preview', e); }
  }
  window.profileCardInput = function (e) {
    var k = e.target.id.replace('profile-', '');
    if (k === 'mobile') {
      if (!pcVal('mobile') && _pf.draft) _pf.draft.showMobile = false; // नंबर मिटाया: नया नंबर बिना पूछे न दिखे
      if (!pcMobileBad()) pcMobileError(false);
    }
    pcSyncToggles(); pcPreview();
  };
  // खाना छोड़ने पर साफ़ रूप दिखाना
  window.profileCardBlur = function (e) {
    var k = e.target.id.replace('profile-', '');
    if (k === 'mobile') {
      var m = pchCleanMobile(e.target.value);
      if (m) e.target.value = pchFmtMobile(m);
      pcMobileError(pcMobileBad());
    } else e.target.value = pchCleanCardText(e.target.value);
  };
  window.profileCardToggle = function (e) {
    var k = e.target.id.replace('profile-show-', ''), on = e.target.checked, bad = k === 'mobile' && pcMobileBad();
    if (!_pf.draft) return;
    if (on && (!pcVal(k) || bad)) {   // खाली या गलत नंबर: पहले वही भरवाना
      if (bad) pcMobileError(true);
      pcSyncToggles(); pfEl('profile-' + k).focus();
      return;
    }
    PC_KEYS.forEach(function (x) { if (x[0] === k) _pf.draft[x[1]] = on; });
    pcSyncToggles(); pcPreview(0);
  };
  // शेयर-शीट के "कार्ड एडिट करें" से: प्रोफ़ाइल खोलकर सीधे इसी सेक्शन पर
  window.openProfileCard = function () {
    window.openProfilePage();
    setTimeout(function () {
      var s = pfEl('pp-card-sec');
      if (!s || !spPageVisible('page-profile')) return;
      // ऊपर चिपकी पट्टी के नीचे से शुरू हो
      var h = document.querySelector('header'), top = h ? h.getBoundingClientRect().height : 0;
      window.scrollTo(0, Math.max(0, s.getBoundingClientRect().top + window.pageYOffset - top - 16));
    }, 420);
  };
  function pfReadPage() {
    var d = _pf.draft || {};
    var g = document.querySelector('input[name="profile-gender"]:checked');
    return Object.assign(pcRead(), {
      firstName: (pfEl('profile-firstname') || {}).value ? pfEl('profile-firstname').value.trim() : '',
      lastName: (pfEl('profile-lastname') || {}).value ? pfEl('profile-lastname').value.trim() : '',
      gender: g ? g.value : '',
      photo: _profilePendingPhoto == null ? '' : _profilePendingPhoto,
      birthDate: d.birthDate || '', birthTime: d.birthDate ? (d.birthTime || '') : '', birthPlace: d.birthPlace || null
    });
  }
  function pfSig(p) { return JSON.stringify([p.firstName, p.lastName, p.gender, (p.photo || '').length, (p.photo || '').slice(-40), p.birthDate, p.birthTime, p.birthPlace ? [p.birthPlace.name, p.birthPlace.lat, p.birthPlace.lon] : null, p.profession, p.mobile, p.showProfession, p.showMobile]); }
  window.profileIsDirty = function () {
    var pg = pfEl('page-profile');
    if (!pg || pg.style.display === 'none' || !_pf.draft) return false;
    return pfSig(pfReadPage()) !== _pf.snap;
  };
  var PF_RASHI_GLYPH = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'].map(function (g) { return g + '\uFE0E'; });
  function pfRenderHero() {
    var p = pfReadPage();
    var nm = [p.firstName, p.lastName].filter(Boolean).join(' ');
    var el = pfEl('pp-hero-name');
    if (el) { el.textContent = nm || 'आपका नाम'; el.classList.toggle('is-empty', !nm); }
    var sub = pfEl('pp-hero-sub'), d = _pf.draft || {}, bits = [];
    if (p.gender === 'm' || p.gender === 'f') bits.push(p.gender === 'm' ? 'पुरुष' : 'महिला');
    if (d.birthDate) bits.push('जन्म ' + pfFmtDate(d.birthDate));
    if (sub) sub.textContent = bits.join(' · ');
  }
  function pfRenderBirth() {
    var d = _pf.draft || {};
    var has = !!d.birthDate;
    pfEl('pp-birth-empty').hidden = has;
    pfEl('pp-birth-filled').hidden = !has;
    pfEl('pp-birth-edit').hidden = !has;

    pfEl('pp-bdate').textContent = has ? pfFmtDate(d.birthDate) : '—';
    pfEl('pp-btime').textContent = has && d.birthTime ? pfFmtTime(d.birthTime) : '—';
    pfEl('pp-bplace').textContent = d.birthPlace ? pfPlaceLabel(d.birthPlace) : '—';
    var der = pfEl('pp-derived'), idx = null;
    if (has) { try { idx = window.pchBirthIndices(d.birthDate, d.birthTime || '12:00', (d.birthPlace && d.birthPlace.tz) || ''); } catch (e) { idx = null; } }
    if (idx && typeof RASHI_NAMES !== 'undefined' && typeof NAKSHATRA_NAMES !== 'undefined') {
      pfEl('pp-rashi').textContent = RASHI_NAMES[idx.rashiIdx] || '';
      pfEl('pp-nak').textContent = NAKSHATRA_NAMES[idx.nakshatraIdx] || '';
      pfEl('pp-rashi-glyph').textContent = PF_RASHI_GLYPH[idx.rashiIdx] || '✦';
      der.hidden = false;
    } else der.hidden = true;
    pfRenderHero();
    pfSetProgress('pp', pfReadPage());
  }
  function pfFillPage() {
    var profile = window.pchGetProfile();
    _profilePendingPhoto = profile.photo || null;
    _pf.draft = { birthDate: profile.birthDate || '', birthTime: profile.birthDate ? (profile.birthTime || '') : '', birthPlace: profile.birthPlace || null,
      showProfession: profile.showProfession, showMobile: profile.showMobile };
    pfEl('profile-firstname').value = profile.firstName || '';
    pfEl('profile-lastname').value = profile.lastName || '';
    pfEl('profile-gender-m').checked = profile.gender === 'm';
    pfEl('profile-gender-f').checked = profile.gender === 'f';
    pfEl('profile-profession').value = profile.profession || '';
    pfEl('profile-mobile').value = pchFmtMobile(profile.mobile);
    pcMobileError(false); pcSyncToggles();
    _pc.base = null; pcPreview(450); // पेज खुलने के एनिमेशन के बाद, ताकि वह अटके नहीं
    profilePhotoError('');
    refreshProfilePhotoUI(_profilePendingPhoto);
    pfRenderBirth();
    _pf.snap = pfSig(pfReadPage());
    pfConfirmShow(false);
  }
  window.openProfilePage = function openProfilePage() {
    if (typeof closeSettings === 'function') { try { closeSettings(); } catch (e) { } }
    pfFillPage();
    if (typeof rmRenderProfile === 'function') { try { _rmShowAll = false; rmRenderProfile(); } catch (e) { } } // reminders.js
    if (typeof spScoreRenderProfile === 'function') { try { spScoreRenderProfile(); } catch (e) { } } // score.js
    var pg = pfEl('page-profile');
    if (pg && pg.style.display !== 'none') return;
    spOpenSettingsPage('page-profile');
  };
  window.openProfileModal = window.openProfilePage;
  window.closeProfileModal = function () { if (spPageVisible('page-profile')) spCloseDetail(); };
  function pfConfirmShow(on) {
    var m = pfEl('pp-confirm'); if (!m) return;
    if (on) { if (m.style.display !== 'flex') { m.style.display = 'flex'; document.body.style.overflow = 'hidden'; } }
    else if (m.style.display !== 'none') { m.style.display = 'none'; spAnimOut(m, 'sp-out'); document.body.style.overflow = ''; }
  }
  // पीछे जाने से पहले: बिना सेव बदलाव हों तो पूछें। true = जा सकते हैं।
  window.profileBeforeLeave = function () {
    if (!window.profileIsDirty()) { _pf.draft = null; return true; }
    pfConfirmShow(true);
    return false;
  };
  window.profileConfirmStay = function () { pfConfirmShow(false); };
  window.profileConfirmChoose = function (save) {
    if (save && !pfDoSave()) { pfConfirmShow(false); return; }
    pfConfirmShow(false);
    _pf.draft = null;
    if (spPageVisible('page-profile')) spCloseDetail();
  };
  window.profilePageBack = function profilePageBack() {
    if (!window.profileBeforeLeave()) return;
    spCloseDetail();
  };
  document.addEventListener('input', function (e) { if (e.target && (e.target.id === 'profile-firstname' || e.target.id === 'profile-lastname')) { pfSetProgress('pp', pfReadPage()); pfRenderHero(); pcPreview(); } });
  document.addEventListener('change', function (e) { if (e.target && e.target.name === 'profile-gender') pfSetProgress('pp', pfReadPage()); });

  window.profileRemovePhoto = function profileRemovePhoto() {
    _profilePendingPhoto = '';
    refreshProfilePhotoUI(null);
    pfSetProgress('pp', pfReadPage());
    pcPreview();
  };
  function pfTick(btn, cb) {
    if (btn) btn.classList.add('is-done');
    try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) { }
    setTimeout(cb, 620);
  }
  function pfDoSave() {
    if (pcMobileBad()) { pcMobileError(true); setTimeout(function () { pfEl('profile-mobile').focus(); }, 60); return false; }
    var p = pfReadPage();
    var saved = window.pchSaveProfile({
      firstName: p.firstName, lastName: p.lastName,
      photo: _profilePendingPhoto == null ? undefined : _profilePendingPhoto,
      birthDate: p.birthDate, birthTime: p.birthDate ? (p.birthTime || '12:00') : '12:00',
      gender: p.gender, birthPlace: p.birthPlace,
      profession: p.profession, mobile: p.mobile,
      showProfession: p.showProfession, showMobile: p.showMobile
    });
    if (!saved) { profilePhotoError('प्रोफ़ाइल सेव नहीं हो पाई। फ़ोन में जगह कम हो सकती है या ब्राउज़र स्टोरेज बंद है।'); return false; }
    profilePhotoError('');
    applyAvatarToHeader(saved.photo || null);
    window.pchApplyGender();
    window.pchRecalcIfReady();
    if (typeof spFillMenuProfile === 'function') spFillMenuProfile();
    _pf.snap = pfSig(pfReadPage());
    var fileInput = pfEl('profile-photo-input'); if (fileInput) fileInput.value = '';
    try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) { }
    return true;
  }
  window.saveProfileModal = function () { return pfDoSave(); };
  // शेयर-शीट से सेव हुई फ़ोटो को हेडर, मेनू और प्रोफ़ाइल पेज में दिखाना
  window.spProfilePhotoSaved = function (dataUrl) {
    applyAvatarToHeader(dataUrl || null);
    refreshProfilePhotoUI(dataUrl || null);
    if (typeof spFillMenuProfile === 'function') spFillMenuProfile();
  };

  // ----- जन्म विवरण शीट -----
  function bsOpt(sel, items, val) {
    sel.innerHTML = '';
    items.forEach(function (it) { var o = document.createElement('option'); o.value = it[0]; o.textContent = it[1]; if (it[2]) { o.disabled = true; o.hidden = true; } sel.appendChild(o); });
    sel.value = val == null ? '' : String(val);
  }
  function bsDaysIn(y, m) { return (!y || !m) ? 31 : new Date(Date.UTC(+y, +m, 0)).getUTCDate(); }
  function bsBuild(dateIso, time) {
    var dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateIso || ''), tm = /^(\d{1,2}):(\d{2})$/.exec(time || '');
    var y = dm ? +dm[1] : '', mo = dm ? +dm[2] : '', d = dm ? +dm[3] : '';
    var now = new Date(), cy = now.getFullYear();
    var years = [['', 'वर्ष', 1]]; for (var i = cy; i >= 1900; i--) years.push([i, String(i)]);
    var months = [['', 'महीना', 1]]; PF_MONTHS.forEach(function (n, k) { months.push([k + 1, n]); });
    bsOpt(pfEl('bs-year'), years, y);
    bsOpt(pfEl('bs-month'), months, mo);
    bsFillDays(d);
    var hrs = [['', 'घंटा', 1]]; for (var h = 1; h <= 12; h++) hrs.push([h, String(h)]);
    var mins = [['', 'मिनट', 1]]; for (var m = 0; m < 60; m++) mins.push([m, String(m).padStart(2, '0')]);
    var hh = tm ? +tm[1] : null;
    bsOpt(pfEl('bs-hour'), hrs, hh == null ? '' : (hh % 12 || 12));
    bsOpt(pfEl('bs-min'), mins, tm ? +tm[2] : '');
    window.bsSetAmPm(hh != null && hh >= 12 ? 'pm' : 'am');
  }
  function bsFillDays(keep) {
    var y = pfEl('bs-year').value, m = pfEl('bs-month').value;
    var n = bsDaysIn(y, m), days = [['', 'दिन', 1]];
    for (var i = 1; i <= n; i++) days.push([i, String(i)]);
    var cur = keep != null ? keep : pfEl('bs-day').value;
    if (cur && +cur > n) cur = n;
    bsOpt(pfEl('bs-day'), days, cur);
  }
  window.bsOnChange = function (e) {
    var t = (e && e.target) || document.activeElement;
    if (t && (t.id === 'bs-year' || t.id === 'bs-month')) bsFillDays();
    bsErr('');
  };
  window.bsSetAmPm = function (v) {
    _pf.ampm = v === 'pm' ? 'pm' : 'am';
    var a = pfEl('bs-am'), p = pfEl('bs-pm');
    if (a) a.setAttribute('aria-pressed', _pf.ampm === 'am' ? 'true' : 'false');
    if (p) p.setAttribute('aria-pressed', _pf.ampm === 'pm' ? 'true' : 'false');
  };
  function bsErr(msg) { var e = pfEl('bs-error'); if (e) { e.textContent = msg || ''; e.style.display = msg ? 'block' : 'none'; } }
  function bsSetPlace(pl) {
    _pf.place = pl || null;
    _pf.placeLabel = pl ? pfPlaceLabel(pl) : '';
    var inp = pfEl('bs-place-input'); if (inp) inp.value = _pf.placeLabel;
    pfEl('bs-place').classList.toggle('is-selected', !!pl);
  }
  function bsHideResults() { var ul = pfEl('bs-results'); ul.hidden = true; ul.innerHTML = ''; _pf.results = []; _pf.hot = -1; pfEl('bs-place-input').setAttribute('aria-expanded', 'false'); }
  function bsNote(t) { var ul = pfEl('bs-results'); ul.innerHTML = ''; var li = document.createElement('li'); li.className = 'lm-res lm-res-note'; li.textContent = t; ul.appendChild(li); ul.hidden = false; _pf.results = []; _pf.hot = -1; }
  function bsRender() {
    var ul = pfEl('bs-results'); ul.innerHTML = '';
    _pf.results.forEach(function (r, i) {
      var sub = [r.admin2, r.admin1, r.country].filter(function (v, k, a) { return v && a.indexOf(v) === k; }).join(', ');
      var li = document.createElement('li'); li.className = 'lm-res'; li.setAttribute('role', 'option'); li.setAttribute('data-i', i);
      var n = document.createElement('div'); n.className = 'lm-res-name'; n.textContent = r.name;
      var sEl = document.createElement('div'); sEl.className = 'lm-res-sub'; sEl.textContent = sub;
      li.appendChild(n); if (sub) li.appendChild(sEl); ul.appendChild(li);
    });
    ul.hidden = false; pfEl('bs-place-input').setAttribute('aria-expanded', 'true'); _pf.hot = -1;
  }
  async function bsSearch(q) {
    var tok = ++_pf.searchTok; clearTimeout(_pf.searchTimer);
    bsNote('खोजा जा रहा है…');
    try {
      var res = await fetch('https://geocoding-api.open-meteo.com/v1/search?name=' + encodeURIComponent(q) + '&count=10&language=en&format=json', { cache: 'no-store' });
      var data = await res.json();
      if (tok !== _pf.searchTok) return;
      var rs = data.results || [];
      if (!rs.length) { bsNote('“' + q + '” के लिए कोई स्थान नहीं मिला। कृपया दूसरा नाम आज़माएँ।'); return; }
      _pf.results = rs; bsRender();
    } catch (e) { if (tok === _pf.searchTok) bsNote('स्थान खोजने में त्रुटि हुई। कृपया इंटरनेट कनेक्शन जाँचें।'); }
  }
  window.bsOnPlaceInput = function () {
    var v = pfEl('bs-place-input').value.trim();
    if (_pf.place && v !== _pf.placeLabel) { _pf.place = null; pfEl('bs-place').classList.remove('is-selected'); }
    bsErr('');
    clearTimeout(_pf.searchTimer);
    if (v.length < 2 || v === _pf.placeLabel) { _pf.searchTok++; bsHideResults(); return; }
    _pf.searchTimer = setTimeout(function () { bsSearch(v); }, 450);
  };
  function bsChoose(i) {
    var r = _pf.results[i]; if (!r) return;
    var IN = r.country_code === 'IN';
    bsSetPlace({ name: r.name, state: r.admin1 || '', country: r.country_code || '', countryName: r.country || '', lat: r.latitude, lon: r.longitude, tz: IN ? 'Asia/Kolkata' : (r.timezone || '') });
    _pf.searchTok++; clearTimeout(_pf.searchTimer); bsHideResults();
    pfEl('bs-place-input').blur();
  }
  window.bsOnResultClick = function (e) { var li = e.target.closest && e.target.closest('.lm-res[data-i]'); if (li) bsChoose(+li.getAttribute('data-i')); };
  window.bsOnPlaceKey = function (e) {
    var n = _pf.results.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!n) return; e.preventDefault();
      _pf.hot = (_pf.hot + (e.key === 'ArrowDown' ? 1 : -1) + n) % n;
      var items = pfEl('bs-results').querySelectorAll('.lm-res');
      items.forEach(function (li, i) { li.classList.toggle('is-hot', i === _pf.hot); });
      if (items[_pf.hot]) items[_pf.hot].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (_pf.hot >= 0) bsChoose(_pf.hot); else if (n === 1) bsChoose(0);
      else { var v = pfEl('bs-place-input').value.trim(); if (v.length >= 2) bsSearch(v); }
    }
  };
  window.openBirthSheet = function openBirthSheet(ctx) {
    var modal = pfEl('birth-modal');
    if (!modal || modal.style.display === 'flex') return;
    _pf.sheetCtx = ctx === 'profile' ? 'profile' : 'balam';
    var src = (_pf.sheetCtx === 'profile' && _pf.draft) ? _pf.draft : window.pchGetProfile();
    bsBuild(src.birthDate || '', src.birthDate ? src.birthTime : '');
    bsSetPlace(src.birthPlace || null);
    _pf.searchTok++; bsHideResults(); bsErr('');
    pfEl('bs-form').hidden = false; pfEl('bs-done').hidden = true;
    pfEl('bs-save').classList.remove('is-done');
    _pf.saving = false;
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    spModalOpened('birth-modal', function () { window.closeBirthSheet(); });
  };
  window.openBirthSheetBalam = function () { window.openBirthSheet('balam'); };
  window.closeBirthSheet = function closeBirthSheet() {
    var modal = pfEl('birth-modal');
    if (!modal || modal.style.display === 'none') return;
    modal.style.display = 'none'; spAnimOut(modal, 'sp-out');
    document.body.style.overflow = '';
    spModalClosed('birth-modal');
    _pf.searchTok++; clearTimeout(_pf.searchTimer);
    _pf.saving = false;
  };
  function bsRead() {
    var y = +pfEl('bs-year').value, mo = +pfEl('bs-month').value, d = +pfEl('bs-day').value;
    if (!y || !mo || !d) return { err: 'कृपया जन्म तिथि का दिन, महीना और वर्ष चुनें।' };
    var iso = y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
    var hv = pfEl('bs-hour').value, mv = pfEl('bs-min').value;
    if (hv === '' || mv === '') return { err: 'कृपया जन्म समय का घंटा और मिनट चुनें।' };
    var h = (+hv % 12) + (_pf.ampm === 'pm' ? 12 : 0);
    var time = String(h).padStart(2, '0') + ':' + String(+mv).padStart(2, '0');
    var nowKey = (function () { var n = new Date(); return n.getFullYear() * 10000 + (n.getMonth() + 1) * 100 + n.getDate(); })();
    if (y * 10000 + mo * 100 + d > nowKey) return { err: 'जन्म तिथि आज के बाद की नहीं हो सकती।' };
    if (!_pf.place) return { err: 'कृपया जन्म स्थान खोजकर सूची में से चुनें।' };
    return { birthDate: iso, birthTime: time, birthPlace: _pf.place };
  }
  window.saveBirthSheet = function saveBirthSheet() {
    if (_pf.saving) return;
    var r = bsRead();
    if (r.err) { bsErr(r.err); return; }
    bsErr('');
    var btn = pfEl('bs-save');
    if (_pf.sheetCtx === 'profile' && _pf.draft) {
      _pf.saving = true;
      _pf.draft.birthDate = r.birthDate; _pf.draft.birthTime = r.birthTime; _pf.draft.birthPlace = r.birthPlace;
      pfTick(btn, function () { window.closeBirthSheet(); pfRenderBirth(); });
      return;
    }
    var before = pfProgress(window.pchGetProfile()).pct;
    var saved = window.pchSaveProfile({ birthDate: r.birthDate, birthTime: r.birthTime, birthPlace: r.birthPlace });
    if (!saved) { bsErr('सेव नहीं हो पाया। फ़ोन में जगह कम हो सकती है या ब्राउज़र स्टोरेज बंद है।'); return; }
    _pf.saving = true;
    window.pchRecalcIfReady();
    if (typeof spFillMenuProfile === 'function') spFillMenuProfile();
    pfTick(btn, function () {
      _pf.saving = false;
      pfEl('bs-form').hidden = true; pfEl('bs-done').hidden = false;
      pfSetProgress('bs', saved, before);
    });
  };
  window.birthDoneProfile = function () {
    window.closeBirthSheet();
    setTimeout(function () { window.openProfilePage(); }, 30);
  };
  window.birthDoneBalam = function () {
    window.closeBirthSheet();
    var fp = pfEl('page-fullpanchang');
    var need = !(fp && fp.style.display !== 'none');
    if (need && typeof window.showFullPanchang === 'function') window.showFullPanchang();
    setTimeout(function () {
      var v = pfEl('fpch-chandrabalam'), item = v && v.closest('.pch-item');
      var t = item || v; if (!t) return;
      var r = t.getBoundingClientRect();
      var y = (window.pageYOffset || 0) + r.top - Math.max(80, (window.innerHeight - r.height) / 2 - 40);
      window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
    }, need ? 420 : 80);
  };

  var PF_PHOTO_MAX_BYTES = 10 * 1024 * 1024;
  window.profileOnPhotoSelected = function profileOnPhotoSelected(ev) {
    var file = ev.target && ev.target.files && ev.target.files[0];
    if (!file) return;
    if (!file.type || file.type.indexOf('image/') !== 0) {
      profilePhotoError('कृपया एक मान्य छवि फ़ाइल चुनें।');
      ev.target.value = '';
      return;
    }
    // 10 MB से बड़ी फ़ोटो क्रॉप के लिए भी नहीं खुलती
    if (file.size > PF_PHOTO_MAX_BYTES) {
      var big = 'फ़ोटो 10 MB से छोटी होनी चाहिए। कृपया दूसरी फ़ोटो चुनें।';
      if (typeof window.spShareCropHook === 'function' && typeof spShareNote === 'function') { window.spShareCropHook = null; spShareNote(big); }
      else profilePhotoError(big);
      ev.target.value = '';
      return;
    }
    profilePhotoError('');
    var reader = new FileReader();
    reader.onload = function(e) {
      openCropModal(e.target.result);
    };
    reader.onerror = function () { profilePhotoError('यह फ़ोटो पढ़ी नहीं जा सकी। कृपया दूसरी फ़ोटो चुनें।'); };
    reader.readAsDataURL(file);
    ev.target.value = '';
  };

  function openCropModal(dataUrl) {
    var modal = document.getElementById('profile-crop-modal');
    var img = document.getElementById('crop-image');
    var zoom = document.getElementById('crop-zoom');
    if (!modal || !img) return;
    _cropState.img = null; _cropState.naturalW = 0; _cropState.naturalH = 0;

    img.onerror = function () {
      window.closeCropModal();
      profilePhotoError('यह फ़ोटो खुल नहीं पाई (जैसे HEIC फ़ॉर्मैट)। कृपया JPG या PNG फ़ोटो चुनें।');
    };
    img.onload = function() {
      if (!img.naturalWidth) { img.onerror(); return; }
      _cropState.img = img;
      _cropState.naturalW = img.naturalWidth;
      _cropState.naturalH = img.naturalHeight;
      var vp = _cropState.vp = cropVp();
      _cropState.minScale = Math.max(vp / _cropState.naturalW, vp / _cropState.naturalH);
      _cropState.scale = _cropState.minScale;
      _cropState.offsetX = 0;
      _cropState.offsetY = 0;
      if (zoom) {
        zoom.min = '1';
        zoom.max = '3';
        zoom.value = '1';
      }
      updateCropTransform();
    };
    img.src = dataUrl;
    modal.style.display = 'flex';
    spModalOpened('profile-crop-modal', function () { window.closeCropModal(); });
  }

  window.closeCropModal = function closeCropModal() {
    window.spShareCropHook = null;
    var modal = document.getElementById('profile-crop-modal');
    var img = document.getElementById('crop-image');
    if (modal) {
      modal.style.display = 'none';
      spAnimOut(modal, 'sp-out', function () { if (img && modal.style.display === 'none') img.removeAttribute('src'); });
    } else if (img) img.removeAttribute('src');
    spModalClosed('profile-crop-modal');
  };

  function updateCropTransform() {
    var img = document.getElementById('crop-image');
    if (!img || !_cropState.naturalW) return;
    var dispW = _cropState.naturalW * _cropState.scale;
    var dispH = _cropState.naturalH * _cropState.scale;
    var maxOx = Math.max(0, (dispW - _cropState.vp) / 2);
    var maxOy = Math.max(0, (dispH - _cropState.vp) / 2);
    _cropState.offsetX = Math.max(-maxOx, Math.min(maxOx, _cropState.offsetX));
    _cropState.offsetY = Math.max(-maxOy, Math.min(maxOy, _cropState.offsetY));
    img.style.width = dispW + 'px';
    img.style.height = dispH + 'px';
    img.style.transform = 'translate(calc(-50% + ' + _cropState.offsetX + 'px), calc(-50% + ' + _cropState.offsetY + 'px))';
  }

  window.applyCrop = function applyCrop() {
    if (!_cropState.img || !_cropState.naturalW || !_cropState.img.naturalWidth) return;
    // फ़ोटो स्क्वायर ही सेव होती है (शेयर कार्ड में पूरी दिखे); ऐप में गोल सिर्फ़ CSS से दिखती है
    var size = 512;
    var canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, size, size);
    ctx.imageSmoothingQuality = 'high';

    var vp = _cropState.vp;
    var scaleRatio = size / vp;
    var dispW = _cropState.naturalW * _cropState.scale;
    var dispH = _cropState.naturalH * _cropState.scale;
    var imgLeft = vp / 2 + _cropState.offsetX - dispW / 2;
    var imgTop = vp / 2 + _cropState.offsetY - dispH / 2;

    ctx.drawImage(
      _cropState.img,
      imgLeft * scaleRatio,
      imgTop * scaleRatio,
      dispW * scaleRatio,
      dispH * scaleRatio
    );

    var dataUrl;
    try { dataUrl = canvas.toDataURL('image/jpeg', 0.86); }
    catch (e) { window.closeCropModal(); profilePhotoError('यह फ़ोटो सेव नहीं हो पाई। कृपया दूसरी फ़ोटो चुनें।'); return; }
    // शेयर-शीट (share.js) से फ़ोटो चुनी गई हो तो वह सीधे प्रोफ़ाइल में सेव होती है
    if (typeof window.spShareCropHook === 'function') {
      var hook = window.spShareCropHook;
      window.spShareCropHook = null;
      window.closeCropModal();
      hook(dataUrl);
      return;
    }
    _profilePendingPhoto = dataUrl;
    refreshProfilePhotoUI(dataUrl);
    pcPreview();
    if (_pf.draft) pfSetProgress('pp', pfReadPage());
    window.closeCropModal();
  };

  function initCropInteractions() {
    var viewport = document.getElementById('crop-viewport');
    var zoom = document.getElementById('crop-zoom');
    if (!viewport) return;

    function onPointerDown(e) {
      _cropState.dragging = true;
      _cropState.lastX = e.clientX;
      _cropState.lastY = e.clientY;
      if (viewport.setPointerCapture) {
        try { viewport.setPointerCapture(e.pointerId); } catch (err) { }
      }
    }
    function onPointerMove(e) {
      if (!_cropState.dragging) return;
      var dx = e.clientX - _cropState.lastX;
      var dy = e.clientY - _cropState.lastY;
      _cropState.lastX = e.clientX;
      _cropState.lastY = e.clientY;
      _cropState.offsetX += dx;
      _cropState.offsetY += dy;
      updateCropTransform();
    }
    function onPointerUp() {
      _cropState.dragging = false;
    }

    viewport.addEventListener('pointerdown', onPointerDown);
    viewport.addEventListener('pointermove', onPointerMove);
    viewport.addEventListener('pointerup', onPointerUp);
    viewport.addEventListener('pointercancel', onPointerUp);

    if (zoom) {
      zoom.addEventListener('input', function() {
        var factor = parseFloat(zoom.value) || 1;
        _cropState.scale = _cropState.minScale * factor;
        updateCropTransform();
      });
    }
  }

  // पुराने वर्ज़न में सेव शहर हटाना (अब शहर सिर्फ़ GPS से कार्ड में ऊपर आता है)
  function pfDropOldCity() {
    try {
      var k = pchProfileStorageKey(), p = JSON.parse(localStorage.getItem(k) || 'null');
      if (!p || typeof p !== 'object' || !('city' in p || 'showCity' in p)) return;
      delete p.city; delete p.showCity;
      localStorage.setItem(k, JSON.stringify(p));
    } catch (e) { }
  }
  function loadProfileOnBoot() {
    pfDropOldCity();
    var profile = window.pchGetProfile();
    if (profile && profile.photo) applyAvatarToHeader(profile.photo);
    window.pchApplyGender();
  }

  document.addEventListener('DOMContentLoaded', function() {
    renderFooters();
    showPanchang();
    initCropInteractions();
    loadProfileOnBoot();
  });

var SP_CONTACT_EMAIL = 'trovatoindia@protonmail.com';
var SP_APP_VERSION = 'v4.1.9';
var SP_APP_RELEASE_DATE = '27 December 2026';
var SP_SETTINGS_KEY = 'sp_app_settings';

var SP_FOOTER_DEV = '<p class="dev-info" style="line-height:1.6; text-align:center; margin-bottom:10px;"><span class="dev-by">Developed by</span><br><strong class="dev-company">Trovato Communications Private Limited</strong><br><span class="dev-email-line">Email: <a href="mailto:' + SP_CONTACT_EMAIL + '" style="color:var(--indigo); text-decoration:none;">' + SP_CONTACT_EMAIL + '</a></span></p>';
var SP_FOOTER_DISCLAIMER = "Disclaimer: इस एप्लिकेशन में दिया गया पंचांग मात्र अनुमान है, जिसकी सटीकता आपकी वर्तमान GPS location और वर्तमान समय पर निर्भर करती है। किसी भी महत्त्वपूर्ण उपयोग से पहले कृपया किसी प्रामाणिक पंडित/ज्योतिषी से परामर्श अवश्य करें। व्रत-त्योहार एवं सार्वजनिक अवकाश की सूचियाँ सामान्यतः सटीक हैं और विभिन्न पोर्टलों से संकलित की गई हैं, इसलिए कृपया किसी प्रकार की निर्भरता या उपयोग से पूर्व आधिकारिक व अद्यतन सूचना से पुष्टि अवश्य करें।";
function renderFooters() {
  var nodes = document.querySelectorAll('.about-footer[data-footer]');
  for (var i = 0; i < nodes.length; i++) {
    var kind = nodes[i].getAttribute('data-footer');
    var html = SP_FOOTER_DEV;
    if (kind === 'version') {
      html = '<p class="dev-info" style="line-height:1.6; text-align:center; margin-bottom:10px;"><span class="dev-email-line">App Version: ' + SP_APP_VERSION + ' | Released On: ' + SP_APP_RELEASE_DATE + '</span></p>';
    }
    if (kind !== 'plain' && kind !== 'version') {
      html += '<p' + (kind === 'disclaimer-pch' ? ' class="pch-disclaimer"' : '') + ' style="font-size:11px; opacity:0.75; line-height:1.5; text-align:justify;">' + SP_FOOTER_DISCLAIMER + '</p>';
    }
    var lotus = (window.SP_ART && window.SP_ART.lotus) ? '<span class="about-footer-lotus" aria-hidden="true">' + window.SP_ART.lotus + '</span>' : '';
    nodes[i].innerHTML = lotus + html;
  }
}

function spFillMenuProfile() {
  var nameEl = document.getElementById('settings-profile-name');
  var subEl = document.getElementById('settings-profile-sub');
  if (!nameEl) return;
  var p = {};
  try { p = (typeof window.pchGetProfile === 'function' && window.pchGetProfile()) || {}; } catch (e) { p = {}; }
  var name = [p.firstName, p.lastName].map(function (x) { return (x || '').trim(); }).filter(Boolean).join(' ');
  nameEl.textContent = name || 'प्रोफ़ाइल जोड़ें';
  if (subEl) subEl.textContent = name ? 'प्रोफ़ाइल देखें / बदलें' : 'नाम, फ़ोटो और जन्म विवरण';
}
function spSetMenuExpanded(open) {
  var b = document.getElementById('header-settings-btn');
  if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
}
function toggleSettings() {
  var m = document.getElementById('settings-menu');
  if (m.classList.contains('open')) { closeSettings(); return; }
  spFillMenuProfile();
  m.classList.add('open');
  spSetMenuExpanded(true);
  spModalOpened('settings-menu', closeSettings);
}
function closeSettings() {
  var m = document.getElementById('settings-menu');
  if (m && m.classList.contains('open')) { m.classList.remove('open'); spAnimOut(m, 'sp-out'); }
  spSetMenuExpanded(false);
  spModalClosed('settings-menu');
}
document.addEventListener('click', function(e) {
  var menu = document.getElementById('settings-menu');
  if (!menu) return;
  if (menu.classList.contains('open') && !menu.contains(e.target) && !e.target.closest('.header-settings-btn')) closeSettings();
});
document.addEventListener('keydown', function(e) { if (e.key === 'Escape') closeSettings(); });

function spAccSet(acc, open) {
  if (!acc) return;
  var head = acc.querySelector('.hacc-head'), body = acc.querySelector('.hacc-body');
  acc.classList.toggle('is-open', open);
  if (head) head.setAttribute('aria-expanded', open ? 'true' : 'false');
  if (body) { if (open) body.removeAttribute('inert'); else body.setAttribute('inert', ''); }
}
function spAccToggle(btn) {
  var acc = btn && btn.closest('.hacc');
  if (acc) spAccSet(acc, !acc.classList.contains('is-open'));
}
function spAccCloseAll(root) {
  if (!root) return;
  var list = root.querySelectorAll('.hacc');
  for (var i = 0; i < list.length; i++) spAccSet(list[i], false);
}
// किसी दूसरे पेज (जैसे पूरा पंचांग, मून) के ऊपर सेटिंग वाला पेज खुले, तो बैक पर वही पेज वापस आए —
// इसलिए उस पेज की हिस्ट्री एंट्री बदलने की जगह उसके ऊपर नई एंट्री जुड़ती है
var spUnderY = {};
function spOpenSettingsPage(id) {
  if (spRestore && spRestore.stop) spRestore.stop();
  var cur = null;
  SP_PAGE_IDS.forEach(function (pid) { if (!cur && spPageVisible(pid)) cur = pid; });
  if (cur && cur !== id && cur !== 'page-panchang' && cur !== 'page-element-detail') {
    spUnderY[cur] = window.pageYOffset || document.documentElement.scrollTop || 0;
    spHistoryPushOver(id, cur);
    showSecondaryPage(id);
    return;
  }
  spDetailOpening(id); showSecondaryPage(id); spDetailOpened();
}
function showAbout() { spOpenSettingsPage('page-about'); }
function showAccountSettings() { spOpenSettingsPage('page-accountsettings'); syncGpsConsentUI(); syncMicConsentUI(); }
function syncGpsConsentUI(msg, isError) {
  var t = document.getElementById('setting-gps-consent');
  var n = document.getElementById('gps-consent-note');
  var on = !!(window.pchGpsConsentOn && window.pchGpsConsentOn());
  if (t) { t.checked = on; t.disabled = false; }
  var g = document.getElementById('gps-consent-grant');
  if (g) g.hidden = false;
  if (n) { n.textContent = msg || ''; n.classList.toggle('success', !isError); n.classList.toggle('is-error', !!isError); }
}
function toggleGpsConsent(on) {
  var t = document.getElementById('setting-gps-consent');
  var n = document.getElementById('gps-consent-note');
  if (n) { n.textContent = ''; n.classList.remove('is-error'); }
  if (on) {
    t.disabled = true;
    if (n) { n.textContent = 'आपकी GPS लोकेशन प्राप्त की जा रही है…'; n.classList.remove('success'); }
    Promise.resolve(window.pchGpsConsentGrant ? window.pchGpsConsentGrant() : { ok: false, msg: '' }).then(function (r) {
      if (r && r.ok) syncGpsConsentUI('पंचांग अब आपकी Current GPS Location' + (r.place ? ' (' + r.place + ')' : '') + ' के अनुसार दिखाया जाएगा।');
      else syncGpsConsentUI((r && r.msg) || 'GPS स्थान प्राप्त नहीं हो सका।', true);
    });
    return;
  }
  if (!window.confirm('क्या आप GPS Location की सहमति वापस लेना चाहते हैं?\n\nसहेजी गई GPS लोकेशन इस डिवाइस से हटा दी जाएगी और पंचांग आपके चुने हुए शहर (या Beawar) के अनुसार दिखाया जाएगा।')) {
    t.checked = true;
    return;
  }
  t.disabled = true;
  Promise.resolve(window.pchGpsConsentWithdraw ? window.pchGpsConsentWithdraw() : null).then(function (place) {
    syncGpsConsentUI('सहमति वापस ले ली गई' + (place ? '; पंचांग अब ' + place + ' के अनुसार दिखाया जाएगा।' : '।'), true);
  });
}
function syncMicConsentUI(msg, isError) {
  var t = document.getElementById('setting-mic-consent');
  var n = document.getElementById('mic-consent-note');
  var on = !!(window.pchMicConsentOn && window.pchMicConsentOn());
  if (t) { t.checked = on; t.disabled = false; }
  var g = document.getElementById('mic-consent-grant');
  if (g) g.hidden = false;
  if (n) { n.textContent = msg || ''; n.classList.toggle('success', !isError); n.classList.toggle('is-error', !!isError); }
}
function toggleMicConsent(on) {
  var t = document.getElementById('setting-mic-consent');
  var n = document.getElementById('mic-consent-note');
  if (n) { n.textContent = ''; n.classList.remove('is-error'); }
  if (on) {
    t.disabled = true;
    if (n) { n.textContent = 'माइक्रोफ़ोन की अनुमति माँगी जा रही है…'; n.classList.remove('success'); }
    Promise.resolve(window.pchMicConsentGrant ? window.pchMicConsentGrant() : { ok: false, msg: '' }).then(function (r) {
      if (r && r.ok) syncMicConsentUI('बोलकर पूछने की सुविधा चालू है।');
      else syncMicConsentUI((r && r.msg) || 'माइक्रोफ़ोन की अनुमति नहीं मिली।', true);
    });
    return;
  }
  if (!window.confirm('क्या आप माइक्रोफ़ोन की सहमति वापस लेना चाहते हैं?\n\nइसके बाद ऐप माइक का उपयोग नहीं करेगा, और बोलकर पूछने पर सहमति फिर से माँगी जाएगी।')) {
    t.checked = true;
    return;
  }
  if (window.pchMicConsentWithdraw) window.pchMicConsentWithdraw();
  syncMicConsentUI('सहमति वापस ले ली गई। ब्राउज़र में पहले दी गई माइक की अनुमति हटाने के लिए ब्राउज़र की साइट सेटिंग देखें।', true);
}
function showAppSettings() { spOpenSettingsPage('page-appsettings'); syncAppSettingsUI(); }
function showContactUs() { spOpenSettingsPage('page-contactus'); }

function getAppSettings() {
  try { return JSON.parse(localStorage.getItem(SP_SETTINGS_KEY) || '{}'); } catch (e) { return {}; }
}
function saveAppSettings(s) {
  try { localStorage.setItem(SP_SETTINGS_KEY, JSON.stringify(s)); } catch (e) {}
}
function spSyncThemeColor() {
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute('content', document.body.classList.contains('dark-mode') ? '#11122B' : '#1D1C50');
}
function toggleDarkMode(on) {
  document.body.classList.toggle('dark-mode', on);
  var s = getAppSettings(); s.darkMode = on; saveAppSettings(s);
  spSyncThemeColor();
}
function syncAppSettingsUI() {
  var dm = document.getElementById('setting-dark-mode');
  if (dm) dm.checked = !!getAppSettings().darkMode;
  if (typeof spNotifRender === 'function') spNotifRender();
}
function applyStoredAppSettings() {
  document.body.classList.toggle('dark-mode', !!getAppSettings().darkMode);
  spSyncThemeColor();
}
applyStoredAppSettings();

function submitHelpQuery() {
  var box = document.getElementById('help-query-text');
  var note = document.getElementById('help-query-note');
  var text = (box.value || '').trim();
  if (!text) {
    note.textContent = 'Please type your question or issue before submitting.';
    note.classList.remove('success');
    return;
  }
  var subject = encodeURIComponent('Help Query — Simple Panchang');
  window.location.href = 'mailto:' + SP_CONTACT_EMAIL + '?subject=' + subject + '&body=' + encodeURIComponent(text);
  note.textContent = 'Opening your email app to send this query…';
  note.classList.add('success');
  box.value = '';
}

function deleteMyLocalData() {
  if (!window.confirm('Delete your profile, photo, birth details, reminders and settings from this device? This cannot be undone.')) return;
  try {
    var drop = [];
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i);
      if (k && (k.indexOf('pch_') === 0 || k === SP_SETTINGS_KEY)) drop.push(k);
    }
    drop.forEach(function(k) { localStorage.removeItem(k); });
  } catch (e) {}
  window.location.reload();
}

(function () {
  function isBackdrop(t) {
    if (!t || !t.id) return false;
    if (t.id === 'birth-modal' || t.id === 'pp-confirm' || t.id === 'profile-crop-modal' || t.id === 'pch-info-popup') return true;
    return t.id === 'pch-location-section' && t.classList.contains('is-popup');
  }
  function block(e) { if (isBackdrop(e.target)) e.preventDefault(); }
  document.addEventListener('touchmove', block, { passive: false });
  document.addEventListener('wheel', block, { passive: false });
})();

document.addEventListener('touchstart', function () {}, { passive: true });

function spMotionMs(token, fallback) {
  try {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return 0;
    var v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(token));
    return isNaN(v) ? fallback : v;
  } catch (e) { return fallback; }
}
function spAnimOut(el, cls, after) {
  if (!el) return;
  clearTimeout(el._spOutT);
  if (el.classList.contains(cls)) { el.classList.remove(cls); void el.offsetWidth; }
  el.classList.add(cls);
  var ms = spMotionMs('--sp-dur-pop-out', 200);
  if (!ms) { el.classList.remove(cls); if (after) after(); return; }
  el._spOutT = setTimeout(function () { el.classList.remove(cls); if (after) after(); }, ms + 60);
}
function spAnimIn(el, cls) {
  if (!el || !spMotionMs('--sp-dur-small', 200)) return;
  clearTimeout(el._spInT);
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  el._spInT = setTimeout(function () { el.classList.remove(cls); }, spMotionMs('--sp-dur-pop-in', 250) + 100);
}

var SP_SWIPES = {};
function spSwipeSetup(name, cfg) {
  var clip = document.getElementById(cfg.clip), slide = document.getElementById(cfg.slide);
  if (!clip || !slide) return;
  var zone = cfg.zone ? document.getElementById(cfg.zone) : clip;
  clip.classList.add('sp-swipe-clip-box');
  zone.classList.add('sp-swipe-zone');
  var btn = function (dir) { return document.getElementById(dir > 0 ? cfg.next : cfg.prev); };
  var canGo = function (dir) { var b = btn(dir); return !!b && !b.disabled && b.offsetParent !== null; };
  var S = null;
  var lastDragEnd = 0;

  function nav(dir) {
    var p = null;
    try { p = cfg.nav(dir); } catch (e) { }
    if (p && typeof p.then === 'function') {
      S.async = true;
      slide.classList.add('sp-swipe-wait');
      var limit = new Promise(function (ok) { setTimeout(ok, 3000); });
      S.pending = Promise.all([S.pending, Promise.race([p.catch(function () {}), limit])]);
      var mine = S.pending;
      mine.then(function () { if (S && S.pending === mine) slide.classList.remove('sp-swipe-wait'); });
    }
  }
  function makeGhost() {
    var g = slide.cloneNode(true);
    g.classList.add('sp-swipe-ghost');
    g.classList.remove('sp-swipe-wait');
    g.setAttribute('inert', ''); g.setAttribute('aria-hidden', 'true');
    g.style.willChange = 'transform';
    g.style.left = slide.offsetLeft + 'px'; g.style.top = slide.offsetTop + 'px'; g.style.width = slide.offsetWidth + 'px';
    slide.parentNode.insertBefore(g, slide.nextSibling);
    return g;
  }
  function setX(el, x, ms) {
    if (!el) return;
    var tr = ms ? 'transform ' + ms + 'ms var(--sp-ease-enter)' : 'none';
    if (el._spTr !== tr) { el.style.transition = tr; el._spTr = tr; }
    el.style.transform = 'translate3d(' + (x || 0) + 'px,0,0)';
  }
  function rubber(dx) { var w = S.W; return (dx / Math.abs(dx || 1)) * w * 0.12 * (1 - Math.exp(-Math.abs(dx) / (w * 0.5))); }
  function lockHeight() { slide.style.minHeight = Math.max(S.oldH, slide.offsetHeight) + 'px'; }
  function prepare(dir) {
    if (S.dir === dir) return;
    if (S.dir) {
      nav(-S.dir);
      if (S.can[dir]) { nav(dir); S.dir = dir; }
      else { S.ghost.remove(); S.ghost = null; S.dir = 0; }
      return;
    }
    if (S.can[dir]) {
      S.ghost = makeGhost();
      S.dir = dir;
      nav(dir);
      lockHeight();
      S.pending.then(function () { if (S && S.dir === dir) lockHeight(); });
    }
  }
  function place(dx) {
    S.dx = dx;
    if (S.dir) { setX(S.ghost, dx, 0); setX(slide, dx + (S.dir > 0 ? S.W : -S.W), 0); }
    else setX(slide, rubber(dx), 0);
  }
  function begin(pointerId) {
    window.spSwipeBusy = true;
    S = { id: pointerId, W: clip.getBoundingClientRect().width, oldH: slide.offsetHeight, dir: 0, ghost: null, dx: 0,
          can: { '1': canGo(1), '-1': canGo(-1) },
          pending: Promise.resolve(), async: false, samples: [], settling: false, done: null };
    slide.style.willChange = 'transform';
    zone.classList.add('sp-swiping');
  }
  function cleanup() {
    if (!S) return;
    var s = S;
    if (s.ghost) s.ghost.remove();
    slide.style.transform = ''; slide.style.transition = ''; slide._spTr = null; slide.style.willChange = '';
    slide.classList.remove('sp-swipe-wait');
    zone.classList.remove('sp-swiping');
    slide.style.minHeight = '';
    S = null;
    window.spSwipeBusy = false;
  }
  function settle(commit, speed) {
    var s = S; s.settling = true;
    var full = spMotionMs('--sp-dur-settle', 250);
    var endGhost = commit ? (s.dir > 0 ? -s.W : s.W) : 0;
    var endSlide = commit ? 0 : (s.dir > 0 ? s.W : -s.W);
    var left = s.dir ? Math.abs(endGhost - s.dx) : Math.abs(rubber(s.dx));
    var ms = full ? Math.round(Math.max(120, Math.min(full, left / Math.max(Math.abs(speed || 0), s.W / full)))) : 0;
    if (s.dir) { setX(s.ghost, endGhost, ms); setX(slide, endSlide, ms); } else setX(slide, 0, ms);
    s.done = function () {
      if (S !== s || !s.done) return; s.done = null;
      if (s.dir && !commit) nav(-s.dir);
      if (s.async) s.pending.then(function () { if (S === s) cleanup(); }); else cleanup();
    };
    setTimeout(function () { if (s.done) s.done(); }, ms + 30);
  }
  function finishNow() { if (S && S.done) { S.done(); } }

  var P = null;
  zone.addEventListener('pointerdown', function (e) {
    if (S && !S.settling && S.id !== null && e.pointerId !== S.id) release(null);
    if (S && S.settling) finishNow();
    if (S || P) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest && e.target.closest('input, textarea, select')) return;
    P = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  zone.addEventListener('pointermove', function (e) {
    if (P && e.pointerId === P.id && !S) {
      var dx0 = e.clientX - P.x, dy0 = e.clientY - P.y;
      if (Math.abs(dx0) < 10 && Math.abs(dy0) < 10) return;
      if (Math.abs(dx0) < Math.abs(dy0) * 1.2) { P = null; return; }
      begin(P.id);
      S.x0 = P.x;
      try { zone.setPointerCapture(e.pointerId); } catch (err) { }
    }
    if (!S || S.settling || e.pointerId !== S.id) return;
    var dx = e.clientX - S.x0, now = performance.now();
    S.samples.push({ t: now, x: e.clientX });
    while (S.samples.length > 2 && now - S.samples[0].t > 100) S.samples.shift();
    if (Math.abs(dx) > 2) prepare(dx < 0 ? 1 : -1);
    place(dx);
  });
  function release(e) {
    if (P && (!e || e.pointerId === P.id)) P = null;
    if (!S || S.settling || (e && e.pointerId !== S.id)) return;
    lastDragEnd = performance.now();
    var a = S.samples[0], b = S.samples[S.samples.length - 1];
    var v = (a && b && b.t > a.t) ? (b.x - a.x) / (b.t - a.t) : 0;
    var commit = !!S.dir && (Math.abs(S.dx) > S.W * 0.3 || (Math.abs(v) > 0.35 && (v < 0) === (S.dir > 0) && Math.abs(S.dx) > 16));
    settle(commit, v);
  }
  zone.addEventListener('pointerup', release);
  zone.addEventListener('pointercancel', release);
  window.addEventListener('pointerup', function (e) { if (S && !S.settling && e.pointerId === S.id) release(e); }, true);
  window.addEventListener('pointercancel', function (e) { if (S && !S.settling && e.pointerId === S.id) release(e); }, true);
  window.addEventListener('blur', function () { if (S && !S.settling && S.id !== null) release(null); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && S && !S.settling && S.id !== null) release(null); });
  zone.addEventListener('lostpointercapture', function (e) { if (e.target === zone && S && !S.settling && e.pointerId === S.id) release(e); });
  zone.addEventListener('click', function (e) {
    if (performance.now() - lastDragEnd < 400) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  zone.addEventListener('dragstart', function (e) { e.preventDefault(); });

  function go(dir) {
    finishNow();
    if (S || !canGo(dir)) return;
    if (!spMotionMs('--sp-dur-settle', 250)) { try { cfg.nav(dir); } catch (e) { } return; }
    begin(null);
    prepare(dir);
    place(0);
    void slide.offsetWidth;
    settle(true, 0);
  }
  SP_SWIPES[name] = { go: go };
}
window.spSwipeGo = function (name, dir) {
  var s = SP_SWIPES[name];
  if (s) s.go(dir);
};
(function spSwipeInit() {
  spSwipeSetup('cal',    { clip: 'pch-cal-card', slide: 'pch-cal-grid', prev: 'pch-cal-prev', next: 'pch-cal-next', nav: function (d) { return window.pchCalNav(d); } });
  spSwipeSetup('muhurt', { clip: 'pch-muhurt-card', slide: 'pch-muhurt-dates-list', prev: 'pch-muhurt-prev', next: 'pch-muhurt-next', nav: function (d) { return window.pchMuhurtNav(d); } });
  spSwipeSetup('vrat',   { clip: 'vrat-swipe', slide: 'vrat-full-list', prev: 'vrat-month-prev', next: 'vrat-month-next', nav: function (d) { return window.pchVratNav(d); } });
  spSwipeSetup('hol',    { clip: 'hol-swipe', slide: 'hol-full-list', prev: 'hol-month-prev', next: 'hol-month-next', nav: function (d) { return window.pchHolNav(d); } });
  spSwipeSetup('chogh',  { clip: 'chogh-swipe', slide: 'chogh-swipe-slide', prev: 'chogh-date-prev', next: 'chogh-date-next', nav: function (d) { return window.pchChoghDateNav(d); } });
  spSwipeSetup('hora',   { clip: 'hora-swipe', slide: 'hora-swipe-slide', prev: 'hora-date-prev', next: 'hora-date-next', nav: function (d) { return window.pchHoraDateNav(d); } });
})();

/* ---- लंबा दबाकर छोड़ने पर भी बटन चले (long-press fix) ----
 * मोबाइल ब्राउज़र (ख़ासकर Android Chrome) उंगली ~0.5 सेकंड से ज़्यादा टिकी रहे तो
 * उसे long-press मानकर click नहीं भेजते। यहाँ छोड़ने पर, अगर उंगली उसी बटन पर है और
 * खिसकी/scroll नहीं हुई, तो बटन ख़ुद चला दिया जाता है। असली click आ जाए तो वही चलता है,
 * दोबारा नहीं। */
(function spHoldTapFix() {
  var SEL = 'button, [role="button"], a[href], [onclick], .pch-tap, .vrat-has-meta, .lm-res, .settings-item, .hacc-head';
  var SKIP = 'input, textarea, select, [contenteditable="true"], #pch-toast, #crop-viewport';
  var MOVE = 10, MIN_HOLD = 250, WAIT = 80, SUPPRESS = 600;
  var T = null, pending = null, suppress = null;

  function usable(el) {
    return el && !el.disabled && el.getAttribute('aria-disabled') !== 'true' && !(el.closest && el.closest(SKIP));
  }
  document.addEventListener('pointerdown', function (e) {
    T = null;
    if (e.pointerType === 'mouse' || !e.isPrimary) return;
    var el = e.target && e.target.closest ? e.target.closest(SEL) : null;
    if (!usable(el)) return;
    T = { el: el, id: e.pointerId, x: e.clientX, y: e.clientY, t0: performance.now() };
  }, { capture: true, passive: true });
  document.addEventListener('pointermove', function (e) {
    if (T && e.pointerId === T.id && (Math.abs(e.clientX - T.x) > MOVE || Math.abs(e.clientY - T.y) > MOVE)) T = null;
  }, { capture: true, passive: true });
  document.addEventListener('pointercancel', function (e) { if (T && e.pointerId === T.id) T = null; }, true);
  window.addEventListener('scroll', function () { T = null; }, { capture: true, passive: true });
  window.addEventListener('blur', function () { T = null; });
  document.addEventListener('contextmenu', function (e) {
    if (T && T.el.contains(e.target)) e.preventDefault();
  }, true);
  document.addEventListener('pointerup', function (e) {
    var t = T; T = null;
    if (!t || e.pointerId !== t.id) return;
    if (performance.now() - t.t0 < MIN_HOLD || window.spSwipeBusy) return;
    var r = t.el.getBoundingClientRect();
    if (e.clientX < r.left - MOVE || e.clientX > r.right + MOVE || e.clientY < r.top - MOVE || e.clientY > r.bottom + MOVE) return;
    var p = pending = { el: t.el };
    setTimeout(function () {
      if (pending !== p) return;
      pending = null;
      if (!document.contains(p.el) || !usable(p.el)) return;
      suppress = { el: p.el, until: performance.now() + SUPPRESS };
      p.el.click();
    }, WAIT);
  }, true);
  document.addEventListener('click', function (e) {
    if (!e.isTrusted) return;
    if (pending && pending.el.contains(e.target)) { pending = null; return; }
    if (suppress && performance.now() < suppress.until && suppress.el.contains(e.target)) {
      suppress = null; e.preventDefault(); e.stopImmediatePropagation();
    }
  }, true);
})();

/* ---- PWA: service worker और "ऐप इंस्टॉल करें" बटन ---- */
(function () {
  var deferred = null;
  function btn() { return document.getElementById('settings-install'); }
  function isInstalled() {
    try {
      return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    } catch (e) { return false; }
  }
  function showBtn(on) { var b = btn(); if (b) b.hidden = !on; }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    if (isInstalled()) return;
    deferred = e;
    showBtn(true);
  });
  window.addEventListener('appinstalled', function () { deferred = null; showBtn(false); });
  try {
    if (window.matchMedia) window.matchMedia('(display-mode: standalone)').addEventListener('change', function (m) { if (m.matches) showBtn(false); });
  } catch (e) { }

  window.spInstallApp = async function () {
    if (!deferred) { showBtn(false); return; }
    var ev = deferred; deferred = null;
    try {
      await ev.prompt();
      await ev.userChoice;
    } catch (e) { }
    showBtn(false); // एक prompt दोबारा इस्तेमाल नहीं हो सकता; ब्राउज़र फिर अनुमति देगा तो बटन फिर दिखेगा
  };

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { });
    });
  }
})();
