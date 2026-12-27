const pchBusy = (function () {
  const REVEAL_MS = 250, MIN_MS = 300, FAILSAFE_MS = 30000;
  const STAGES = {
    gps:    { icon: 'gps',    title: 'आपका स्थान पता किया जा रहा है',   sub: 'GPS से लोकेशन ली जा रही है…' },
    search: { icon: 'search', title: 'स्थान खोजा जा रहा है',            sub: 'कृपया प्रतीक्षा करें…' },
    sun:    { icon: 'sun',    title: 'पंचांग तैयार हो रहा है',           sub: 'सूर्योदय / सूर्यास्त का समय लिया जा रहा है…' },
    calc:   { icon: 'moon',   title: 'पंचांग की गणना हो रही है',         sub: 'तिथि, नक्षत्र, योग व करण निकाले जा रहे हैं…' }
  };
  const ICONS = (window.SP_ART && window.SP_ART.busy) || {};
  let el = null, shownAt = 0, active = false, stage = '', hideTimer = null, failsafe = null, revealTimer = null;

  function build() {
    if (el) return el;
    el = document.createElement('div');
    el.id = 'pch-busy';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<div class="pchb-card"><div class="pchb-icon"></div>' +
      '<div class="pchb-title"></div><div class="pchb-sub"></div>' +
      '<div class="pchb-bar"><i></i></div></div>';
    document.body.appendChild(el);
    return el;
  }
  function paint(name, titleOverride) {
    const st = STAGES[name]; if (!st) return;
    build();
    if (stage !== name) {
      stage = name;
      el.querySelector('.pchb-icon').innerHTML = ICONS[st.icon];
    }
    el.querySelector('.pchb-title').textContent = titleOverride || st.title;
    el.querySelector('.pchb-sub').textContent = st.sub;
  }
  return {
    isActive: function () { return active; },
    show: function (name, titleOverride) {
      spSplash.stage(name); // ऐप खुलते समय: कार्ड की जगह स्प्लैश के नीचे टेक्स्ट
      build();
      clearTimeout(hideTimer);
      paint(name, titleOverride);
      if (!active) {
        active = true; shownAt = 0;
        el.classList.remove('out'); el.classList.add('wait');
        clearTimeout(revealTimer);
        revealTimer = setTimeout(function () { if (!active || spSplash.active()) return; shownAt = Date.now(); void el.offsetWidth; el.classList.add('on'); }, REVEAL_MS);
      }
      document.body.classList.add('pch-busy-on');
      clearTimeout(failsafe);
      failsafe = setTimeout(function () { pchBusy.hide(true); }, FAILSAFE_MS);
    },
    set: function (name) { spSplash.stage(name); if (active) paint(name); },
    hide: function (now) {
      if (!active) return;
      clearTimeout(failsafe);
      clearTimeout(revealTimer);
      clearTimeout(hideTimer);
      if (!shownAt) {
        active = false;
        el.classList.remove('wait', 'on');
        document.body.classList.remove('pch-busy-on');
        return;
      }
      const wait = now ? 0 : Math.max(0, MIN_MS - (Date.now() - shownAt));
      hideTimer = setTimeout(function () {
        active = false;
        el.classList.remove('on', 'wait'); el.classList.add('out');
        document.body.classList.remove('pch-busy-on');
      }, wait);
    }
  };
})();
let pchLastChogh = null;

function pchLivePill(text, tone) {
  return '<span class="pch-live-pill' + (tone ? ' pch-live-pill--' + tone : '') + '"><span class="pch-live-dot" aria-hidden="true"></span>' + text + '</span>';
}
function pchChoghRowHTML(r, tz, isNow) {
  return '<div class="pch-chogh-row' + (isNow ? ' is-live is-' + (CHOGH_TYPE[r.name]||'neutral') : '') + '"><span class="pch-chogh-name ' + (CHOGH_TYPE[r.name]||'neutral') + '">' + r.name + '</span><span class="pch-chogh-time">' + (isNow ? pchLivePill('अभी', CHOGH_TYPE[r.name]||'neutral') : '') + fmtTime(r.start, tz) + ' – ' + fmtTime(r.end, tz) + '</span></div>';
}
function pchChoghNowIndex(all) {
  const now = PCH.customDateTime ? new Date(PCH.customDateTime) : new Date();
  for (let i = 0; i < all.length; i++) {
    if (now >= all[i].start && now < all[i].end) return i;
  }
  return -1;
}
function pchChoghAll() {
  return pchLastChogh.prevNightRows.concat(pchLastChogh.dayRows, pchLastChogh.nightRows);
}
function spSetHTML(el, html) {
  if (!el) return;
  html = String(html);
  if (el._spHtml === html && el._spFirst === el.firstChild) return;
  el.innerHTML = html;
  el._spHtml = html; el._spFirst = el.firstChild;
}
function pchRenderChoghadiya() {
  if (!pchLastChogh) return;
  const tz = PCH.tzOffsetMin || 330;
  const all = pchChoghAll();
  const cur = pchChoghNowIndex(all);
  const from = cur < 0 ? pchLastChogh.prevNightRows.length : cur;
  const html = all.slice(from, from + 4).map((r, k) => pchChoghRowHTML(r, tz, cur >= 0 && k === 0)).join('');
  spSetHTML(document.getElementById('pch-choghadiya-list'), html);
  document.getElementById('pch-chogh-title').textContent = 'चौघड़िया';
}
const pchChoghView = { ymd: null, data: null, gen: 0 };
let pchChoghBaseYmd = null;
function pchChoghActive() { return (pchChoghView.ymd && pchChoghView.ymd !== pchChoghBaseYmd && pchChoghView.data) ? pchChoghView.data : pchLastChogh; }
function pchChoghShiftYmd(ymd, dir) {
  const p = ymd.split('-').map(Number), t = Date.UTC(p[0], p[1] - 1, p[2] + dir);
  return new Date(t).toISOString().slice(0, 10);
}
async function pchChoghComputeFor(ymd) {
  const p = ymd.split('-').map(Number);
  const res = await Promise.all([
    pchSunTimesWithFallback(ymd), pchSunTimesWithFallback(pchChoghShiftYmd(ymd, 1)),
    pchSunTimesWithFallback(pchChoghShiftYmd(ymd, -1)).catch(function () { return null; })
  ]);
  const day = res[0], next = res[1], prev = res[2];
  const wd = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
  return buildChoghadiya(day.sunrise, day.sunset, (next && next.sunrise) || addMinutes(day.sunrise, 1440), wd,
    (prev && prev.sunset) || addMinutes(day.sunset, -1440));
}
function pchDayPrefetch(ymd, pageId) {
  const pg = document.getElementById(pageId);
  if (!ymd || !pg || pg.style.display === 'none') return;
  [-1, 1].forEach(function (d) { pchChoghComputeFor(pchChoghShiftYmd(ymd, d)).catch(function () {}); });
}
function pchChoghUpdateDateNav() {
  const ymd = pchChoghView.ymd || pchChoghBaseYmd;
  const lab = document.getElementById('chogh-date-label');
  if (!lab || !ymd) return;
  pchDayPrefetch(ymd, 'page-choghadiya');
  const p = ymd.split('-').map(Number);
  lab.textContent = p[2] + ' ' + MONTH_NAMES_HI[p[1] - 1] + ' ' + p[0] + ', ' + WEEKDAY_NAMES[new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()];
  const SHORT = ['जन','फ़र','मार्च','अप्रै','मई','जून','जुल','अग','सित','अक्टू','नव','दिस'];
  const shortOf = function (dayOff) { const q = new Date(Date.UTC(p[0], p[1] - 1, p[2] + dayOff)); return pad2(q.getUTCDate()) + ' ' + SHORT[q.getUTCMonth()]; };
  const ps = document.getElementById('chogh-full-prev-section'), showDates = !!ps && ps.style.display !== 'none';
  [['prev', -1], ['day', 0], ['night', 0]].forEach(function (x) { const el = document.getElementById('chogh-card-date-' + x[0]); if (el) { el.textContent = shortOf(x[1]); el.style.display = showDates ? '' : 'none'; } });
  const prevB = document.getElementById('chogh-date-prev'), nextB = document.getElementById('chogh-date-next');
  if (prevB) prevB.disabled = Date.UTC(p[0], p[1] - 1, p[2] - 1) < pchCalMinUTC();
  if (nextB) nextB.disabled = Date.UTC(p[0], p[1] - 1, p[2] + 1) > pchCalMaxUTC();
}
window.pchChoghDateNav = async function (dir) {
  const cur = pchChoghView.ymd || pchChoghBaseYmd;
  if (!cur) return;
  const nxt = pchChoghShiftYmd(cur, dir), p = nxt.split('-').map(Number), u = Date.UTC(p[0], p[1] - 1, p[2]);
  if (u < pchCalMinUTC() || u > pchCalMaxUTC()) return;
  pchChoghView.ymd = nxt;
  const myGen = ++pchChoghView.gen;
  if (nxt === pchChoghBaseYmd) { pchChoghView.data = null; }
  else {
    try { const d = await pchChoghComputeFor(nxt); if (myGen !== pchChoghView.gen) return; pchChoghView.data = d; }
    catch (e) { if (myGen === pchChoghView.gen) { pchChoghView.ymd = cur; } return; }
  }
  pchRenderChoghadiyaFull();
};
function pchChoghResetView() { pchChoghView.ymd = null; pchChoghView.data = null; pchChoghView.gen++; }
function pchChoghAfterCalc() {
  if (pchChoghView.ymd && pchChoghView.ymd !== pchChoghBaseYmd) {
    const ymd = pchChoghView.ymd, myGen = ++pchChoghView.gen;
    pchChoghComputeFor(ymd).then(function (d) { if (myGen === pchChoghView.gen) { pchChoghView.data = d; pchRenderChoghadiyaFull(); } }).catch(function () {});
  } else { pchChoghView.ymd = null; pchChoghView.data = null; }
}
function pchRenderChoghadiyaFull() {
  const D = pchChoghActive();
  if (!D) return;
  const tz = PCH.tzOffsetMin || 330;
  const all = D.prevNightRows.concat(D.dayRows, D.nightRows);
  const cur = pchChoghNowIndex(all);
  const nowRow = cur >= 0 ? all[cur] : null;
  const prevEl = document.getElementById('chogh-full-prev');
  const prevSec = document.getElementById('chogh-full-prev-section');
  const dayEl = document.getElementById('chogh-full-day');
  const nightEl = document.getElementById('chogh-full-night');
  const beforeSunrise = !!nowRow && D.prevNightRows.indexOf(nowRow) !== -1;
  if (prevSec) prevSec.style.display = beforeSunrise ? '' : 'none';
  if (prevEl) prevEl.innerHTML = beforeSunrise ? D.prevNightRows.map(r => pchChoghRowHTML(r, tz, r === nowRow)).join('') : '';
  if (dayEl) dayEl.innerHTML = D.dayRows.map(r => pchChoghRowHTML(r, tz, r === nowRow)).join('');
  if (nightEl) nightEl.innerHTML = D.nightRows.map(r => pchChoghRowHTML(r, tz, r === nowRow)).join('');
  pchChoghUpdateDateNav();
}

const HORA_CHALDEAN = ['शनि', 'गुरु', 'मंगल', 'सूर्य', 'शुक्र', 'बुध', 'चंद्र'];
const HORA_DAY_LORD = [3, 6, 2, 5, 1, 4, 0];
function horaSlots(lordIdx, from, to) {
  const part = (to - from) / 12;
  const out = [];
  for (let i = 0; i < 12; i++) {
    out.push({ planet: HORA_CHALDEAN[(lordIdx + i) % 7], start: new Date(from.getTime() + i * part), end: new Date(from.getTime() + (i + 1) * part) });
  }
  return out;
}
function buildHora(sunrise, sunset, nextSunrise, weekdayIdx, prevSunset) {
  const lord = HORA_DAY_LORD[weekdayIdx], prevLord = HORA_DAY_LORD[(weekdayIdx + 6) % 7];
  return {
    prevNightRows: (prevSunset && prevSunset < sunrise) ? horaSlots(prevLord + 12, prevSunset, sunrise) : [],
    dayRows: horaSlots(lord, sunrise, sunset),
    nightRows: horaSlots(lord + 12, sunset, nextSunrise)
  };
}
let pchLastHora = null;
function pchHoraAll() { return pchLastHora.prevNightRows.concat(pchLastHora.dayRows, pchLastHora.nightRows); }
function pchHoraNowDate() { return PCH.customDateTime ? new Date(PCH.customDateTime) : new Date(); }
function pchHoraNowIndex(all) {
  const now = pchHoraNowDate();
  for (let i = 0; i < all.length; i++) if (now >= all[i].start && now < all[i].end) return i;
  return -1;
}
function pchHoraTime(r, tz) { return fmtTime(r.start, tz) + ' – ' + fmtTime(r.end, tz); }
const PCH_HORA_LIVE = pchLivePill('अभी', 'hora');
function pchHoraCardRowHTML(r, tz, isNow) {
  const info = HORA_INFO[r.planet];
  return '<div class="pch-hora-row' + (isNow ? ' is-live' : '') + '">'
    + '<div class="pch-hora-line"><div class="pch-hora-name">' + r.planet + ' होरा</div>'
    + '<div class="pch-hora-time">' + (isNow ? PCH_HORA_LIVE : '') + '<span>' + pchHoraTime(r, tz) + '</span></div></div>'
    + (isNow ? '<div class="pch-hora-short">' + info.short + '</div>' : '') + '</div>';
}
const PCH_HORA_IMG = { 'सूर्य': 'surya', 'मंगल': 'mangal', 'बुध': 'budh', 'गुरु': 'guru', 'शुक्र': 'shukra', 'शनि': 'shani' };
let pchHoraArtShown = '';
function pchHoraPlanetArt(planet) {
  const cls = 'pch-hora-planet' + (planet !== pchHoraArtShown ? ' is-new' : '');
  pchHoraArtShown = planet;
  if (planet === 'चंद्र') return '<div class="' + cls + ' pch-hora-planet--moon">' + pchMoonCopySVG() + '</div>';
  const f = PCH_HORA_IMG[planet];
  return f ? '<div class="' + cls + '"><img src="assets/images/' + f + '.webp?v=1" alt="" width="80" height="80" decoding="async" onerror="this.parentNode.remove()"></div>' : '';
}
function pchHoraFullRowHTML(r, tz, isNow, nowDate) {
  const info = HORA_INFO[r.planet];
  const state = isNow ? 'live' : (r.end <= nowDate ? 'past' : 'next');
  const tag = state === 'live' ? PCH_HORA_LIVE : '<span class="pch-hora-st pch-hora-st--' + state + '">' + (state === 'past' ? 'समाप्त' : 'आगामी') + '</span>';
  return '<div class="pch-hora-row pch-hora-row--full is-' + state + '">'
    + '<div class="pch-hora-top"><div class="pch-hora-name">' + r.planet + ' होरा</div>' + tag
    + '<div class="pch-hora-time"><span>' + pchHoraTime(r, tz) + '</span></div></div>'
    + (isNow ? '<div class="pch-hora-body">' : '')
    + '<ul class="pch-hora-tasks">' + info.tasks.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>'
    + (isNow ? pchHoraPlanetArt(r.planet) + '</div>' : '') + '</div>';
}
function pchRenderHora() {
  const el = document.getElementById('pch-hora-list');
  if (!pchLastHora || !el) return;
  const tz = PCH.tzOffsetMin || 330;
  const all = pchHoraAll();
  const cur = pchHoraNowIndex(all);
  const from = cur < 0 ? pchLastHora.prevNightRows.length : cur;
  spSetHTML(el, all.slice(from, from + 4).map(function (r, k) { return pchHoraCardRowHTML(r, tz, cur >= 0 && k === 0); }).join(''));
}
const pchHoraView = { ymd: null, data: null, gen: 0 };
let pchHoraBaseYmd = null;
function pchHoraActive() { return (pchHoraView.ymd && pchHoraView.ymd !== pchHoraBaseYmd && pchHoraView.data) ? pchHoraView.data : pchLastHora; }
async function pchHoraComputeFor(ymd) {
  const p = ymd.split('-').map(Number);
  const res = await Promise.all([
    pchSunTimesWithFallback(ymd), pchSunTimesWithFallback(pchChoghShiftYmd(ymd, 1)),
    pchSunTimesWithFallback(pchChoghShiftYmd(ymd, -1)).catch(function () { return null; })
  ]);
  const day = res[0], next = res[1], prev = res[2];
  const wd = new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay();
  return buildHora(day.sunrise, day.sunset, (next && next.sunrise) || addMinutes(day.sunrise, 1440), wd,
    (prev && prev.sunset) || addMinutes(day.sunset, -1440));
}
function pchHoraUpdateDateNav() {
  const ymd = pchHoraView.ymd || pchHoraBaseYmd;
  const lab = document.getElementById('hora-date-label');
  if (!lab || !ymd) return;
  pchDayPrefetch(ymd, 'page-hora');
  const p = ymd.split('-').map(Number);
  lab.textContent = p[2] + ' ' + MONTH_NAMES_HI[p[1] - 1] + ' ' + p[0] + ', ' + WEEKDAY_NAMES[new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()];
  const SHORT = ['जन','फ़र','मार्च','अप्रै','मई','जून','जुल','अग','सित','अक्टू','नव','दिस'];
  const shortOf = function (dayOff) { const q = new Date(Date.UTC(p[0], p[1] - 1, p[2] + dayOff)); return pad2(q.getUTCDate()) + ' ' + SHORT[q.getUTCMonth()]; };
  const ps = document.getElementById('hora-full-prev-section'), showDates = !!ps && ps.style.display !== 'none';
  [['prev', -1], ['day', 0], ['night', 0]].forEach(function (x) { const el = document.getElementById('hora-card-date-' + x[0]); if (el) { el.textContent = shortOf(x[1]); el.style.display = showDates ? '' : 'none'; } });
  const prevB = document.getElementById('hora-date-prev'), nextB = document.getElementById('hora-date-next');
  if (prevB) prevB.disabled = Date.UTC(p[0], p[1] - 1, p[2] - 1) < pchCalMinUTC();
  if (nextB) nextB.disabled = Date.UTC(p[0], p[1] - 1, p[2] + 1) > pchCalMaxUTC();
}
window.pchHoraDateNav = async function (dir) {
  const cur = pchHoraView.ymd || pchHoraBaseYmd;
  if (!cur) return;
  const nxt = pchChoghShiftYmd(cur, dir), p = nxt.split('-').map(Number), u = Date.UTC(p[0], p[1] - 1, p[2]);
  if (u < pchCalMinUTC() || u > pchCalMaxUTC()) return;
  pchHoraView.ymd = nxt;
  const myGen = ++pchHoraView.gen;
  if (nxt === pchHoraBaseYmd) { pchHoraView.data = null; }
  else {
    try { const d = await pchHoraComputeFor(nxt); if (myGen !== pchHoraView.gen) return; pchHoraView.data = d; }
    catch (e) { if (myGen === pchHoraView.gen) { pchHoraView.ymd = cur; } return; }
  }
  pchRenderHoraFull();
};
function pchHoraResetView() { pchHoraView.ymd = null; pchHoraView.data = null; pchHoraView.gen++; }
function pchHoraAfterCalc() {
  if (pchHoraView.ymd && pchHoraView.ymd !== pchHoraBaseYmd) {
    const ymd = pchHoraView.ymd, myGen = ++pchHoraView.gen;
    pchHoraComputeFor(ymd).then(function (d) { if (myGen === pchHoraView.gen) { pchHoraView.data = d; pchRenderHoraFull(); } }).catch(function () {});
  } else { pchHoraView.ymd = null; pchHoraView.data = null; }
}
function pchRenderHoraFull() {
  const D = pchHoraActive();
  if (!D) return;
  const tz = PCH.tzOffsetMin || 330;
  const all = D.prevNightRows.concat(D.dayRows, D.nightRows);
  const cur = pchHoraNowIndex(all);
  const nowRow = cur >= 0 ? all[cur] : null, nowDate = pchHoraNowDate();
  const row = function (r) { return pchHoraFullRowHTML(r, tz, r === nowRow, nowDate); };
  const prevEl = document.getElementById('hora-full-prev'), prevSec = document.getElementById('hora-full-prev-section');
  const dayEl = document.getElementById('hora-full-day'), nightEl = document.getElementById('hora-full-night');
  const beforeSunrise = !!nowRow && D.prevNightRows.indexOf(nowRow) !== -1;
  if (prevSec) prevSec.style.display = beforeSunrise ? '' : 'none';
  if (prevEl) prevEl.innerHTML = beforeSunrise ? D.prevNightRows.map(row).join('') : '';
  if (dayEl) dayEl.innerHTML = D.dayRows.map(row).join('');
  if (nightEl) nightEl.innerHTML = D.nightRows.map(row).join('');
  pchHoraUpdateDateNav();
}
const PCH_MUHURT_MONTHS_HI = ['जनवरी','फ़रवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर'];
let pchMuhurtDatesKey = '';
let pchMuhurtSelYmd = '';
let pchMuhurtViewYm = '';
function pchMuhurtShiftYm(ym, dir) {
  let y = parseInt(ym.slice(0, 4), 10), m = parseInt(ym.slice(5, 7), 10) + dir;
  if (m < 1) { m = 12; y--; } else if (m > 12) { m = 1; y++; }
  return y + '-' + (m < 10 ? '0' : '') + m;
}
function pchMuhurtDraw() {
  const listEl = document.getElementById('pch-muhurt-dates-list');
  if (!listEl) return;
  const ym = pchMuhurtViewYm;
  const rows = PCH_MUHURT_DATES[ym];
  const day = (pchMuhurtSelYmd.slice(0, 7) === ym) ? parseInt(pchMuhurtSelYmd.slice(8, 10), 10) : 0;
  const mi = parseInt(ym.slice(5, 7), 10) - 1;
  document.getElementById('pch-muhurt-dates-month').textContent = PCH_MUHURT_MONTHS_HI[mi] + ' ' + ym.slice(0, 4);
  const prevB = document.getElementById('pch-muhurt-prev'), nextB = document.getElementById('pch-muhurt-next');
  if (prevB) prevB.disabled = !PCH_MUHURT_DATES[pchMuhurtShiftYm(ym, -1)];
  if (nextB) nextB.disabled = !PCH_MUHURT_DATES[pchMuhurtShiftYm(ym, 1)];
  const byLabel = {};
  rows.forEach(function (r) { byLabel[r.label] = r; });
  const allRows = PCH_MUHURT_LABELS.map(function (l) { return byLabel[l] || { label: l, days: [] }; });
  listEl.innerHTML = allRows.map(function (r) {
    return '<div class="pch-mdate-row"><span class="pch-mdate-label">' + r.label + '</span> ' +
      '<span class="pch-mdate-days">' +
      (r.days.length
        ? r.days.map(function (d) { return '<span class="pch-mdate-day' + (d === day ? ' is-today' : '') + '">' + d + '</span>'; }).join(', ')
        : '<span class="pch-mdate-none">' + (r.note || 'इस माह मुहूर्त नहीं') + '</span>') +
      '</span></div>';
  }).join('') + ((typeof PCH_MUHURT_BADHA !== 'undefined' && PCH_MUHURT_BADHA[ym]) ? '<div class="pch-mdate-badha">⚠ ' + PCH_MUHURT_BADHA[ym] + '</div>' : '');
  const hid = (typeof PCH_MUHURT_HIDDEN !== 'undefined' && PCH_MUHURT_HIDDEN[ym]) || [];
  if (hid.length) listEl.innerHTML += '<div class="pch-mdate-hidden"><b>ये तिथियाँ स्रोतों में थीं, पर इन कारणों से नहीं दिखाई गईं:</b> ' + hid.map(function (h) { return h[0] + ' ' + h[1] + ' (' + h[2] + ')'; }).join('; ') + '।</div>';
}
window.pchMuhurtNav = function (dir) {
  const next = pchMuhurtShiftYm(pchMuhurtViewYm, dir);
  if (!PCH_MUHURT_DATES[next]) return;
  pchMuhurtViewYm = next;
  pchMuhurtDraw();
};
function pchRenderMuhurtDates(ymd) {
  if (ymd === pchMuhurtDatesKey) return;
  const sec = document.getElementById('pch-muhurt-dates-section');
  const listEl = document.getElementById('pch-muhurt-dates-list');
  if (!sec || !listEl) return;
  pchMuhurtDatesKey = ymd;
  pchMuhurtSelYmd = ymd;
  const ym = ymd.slice(0, 7);
  if (!PCH_MUHURT_DATES[ym]) { sec.style.display = 'none'; return; }
  pchMuhurtViewYm = ym;
  pchMuhurtDraw();
  sec.style.display = '';
}
window.showFullPanchang = function showFullPanchang() {
  spDetailOpening('page-fullpanchang');
  showSecondaryPage('page-fullpanchang');
  spDetailOpened();
};
let pchHoraScrollToken = 0;
function pchScrollToLive(pageId, findLive) {
  const token = ++pchHoraScrollToken;
  const page = document.getElementById(pageId);
  const EVENTS = ['wheel', 'touchstart', 'mousedown', 'keydown'];
  let raf = 0, tries = 0;
  const stop = function () {
    pchHoraScrollToken++; cancelAnimationFrame(raf);
    EVENTS.forEach(function (ev) { window.removeEventListener(ev, stop, true); });
  };
  EVENTS.forEach(function (ev) { window.addEventListener(ev, stop, { capture: true, passive: true }); });
  const alive = function () { return token === pchHoraScrollToken && page && page.classList.contains('active'); };
  const animate = function (row) {
    const TOP_GAP = 16;
    const from = window.pageYOffset;
    const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    const rr = row.getBoundingClientRect(), vh = window.innerHeight;
    const off = rr.height + 2 * TOP_GAP < vh ? (vh - rr.height) / 2 : TOP_GAP;
    const to = Math.max(0, Math.min(maxY, Math.round(rr.top + from - off)));
    const dist = Math.abs(to - from);
    if (dist < 4) { stop(); return; }
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { window.scrollTo(0, to); stop(); return; }
    const dur = Math.min(1700, Math.max(900, 700 + dist * 0.5));
    const t0 = performance.now();
    const ease = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    const step = function (now) {
      if (!alive()) { stop(); return; }
      const k = Math.min(1, (now - t0) / dur);
      window.scrollTo(0, from + (to - from) * ease(k));
      if (k < 1) raf = requestAnimationFrame(step); else stop();
    };
    raf = requestAnimationFrame(step);
  };
  const find = function () {
    if (!alive()) { stop(); return; }
    const row = findLive(page);
    if (row && row.offsetParent) {
      const r = row.getBoundingClientRect();
      if (r.top >= 0 && r.bottom <= window.innerHeight) { stop(); return; }
      setTimeout(function () { if (alive()) animate(row); }, 350); return;
    }
    if (++tries > 25) { stop(); return; }
    setTimeout(find, 150);
  };
  requestAnimationFrame(function () { requestAnimationFrame(find); });
}
function pchSelDay() {
  if (PCH && PCH.customDateTime) {
    const t = new Date(PCH.customDateTime.getTime() + ((PCH.tzOffsetMin) || 330) * 60000);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate() };
  }
  return pchCalToday();
}
function pchSelMonthInRange() {
  const s = pchSelDay(), u = Date.UTC(s.y, s.m, 1);
  const lo = new Date(pchCalMinUTC()), hi = new Date(pchCalMaxUTC());
  if (u < pchCalMinUTC()) return { y: lo.getUTCFullYear(), m: lo.getUTCMonth() };
  if (u > Date.UTC(hi.getUTCFullYear(), hi.getUTCMonth(), 1)) return { y: hi.getUTCFullYear(), m: hi.getUTCMonth() };
  return { y: s.y, m: s.m };
}
function pchItemForSelDay(sel, mon) {
  return function (page) {
    const s = pchSelDay();
    if (s.y !== mon.y || s.m !== mon.m) return null;
    const items = page.querySelectorAll(sel + '[data-day]');
    for (let i = 0; i < items.length; i++) if (Number(items[i].getAttribute('data-day')) >= s.d) return items[i];
    return null;
  };
}
function pchHoraScrollToLive() { pchScrollToLive('page-hora', function (page) { return page.querySelector('.pch-hora-row.is-live'); }); }
window.showHoraFull = function showHoraFull() {
  spDetailOpening('page-hora');
  pchHoraResetView();
  spAccCloseAll(document.getElementById('page-hora'));
  pchRenderHoraFull();
  showSecondaryPage('page-hora');
  spDetailOpened();
  pchDayPrefetch(pchHoraView.ymd || pchHoraBaseYmd, 'page-hora');
  pchHoraScrollToLive();
};
window.showChoghadiyaFull = function showChoghadiyaFull() {
  spDetailOpening('page-choghadiya');
  pchChoghResetView();
  spAccCloseAll(document.getElementById('page-choghadiya'));
  pchRenderChoghadiyaFull();
  showSecondaryPage('page-choghadiya');
  spDetailOpened();
  pchDayPrefetch(pchChoghView.ymd || pchChoghBaseYmd, 'page-choghadiya');
  pchScrollToLive('page-choghadiya', function (page) { return page.querySelector('.pch-chogh-row.is-live'); });
};

const CHANDRABALAM_GOOD_HOUSES = [1,3,6,7,10,11];
const TARA_NAMES = ['जन्म','संपत','विपत','क्षेम','प्रत्यरि','साधक','वध (नैधन)','मित्र','परम मित्र'];
const TARA_GOOD  = [false, true, false, true, false, true, false, true, true];
function balamHouse(rashiIdx, birthRashiIdx) { return ((rashiIdx - birthRashiIdx + 12) % 12) + 1; }
function isGoodHouse(house) { return CHANDRABALAM_GOOD_HOUSES.indexOf(house) !== -1; }
function taraIndex(nakIdx, birthNakIdx) { return (nakIdx - birthNakIdx + 27) % 9; }

function pchBirthStorageKey() {
  return 'pch_birth_panchang-user';
}
function pchProfileStorageKey() {
  return 'pch_profile_panchang-user';
}

function pchSplitName(full) {
  full = String(full || '').trim();
  const i = full.lastIndexOf(' ');
  return i === -1 ? { firstName: full, lastName: '' } : { firstName: full.slice(0, i).trim(), lastName: full.slice(i + 1).trim() };
}

/* शेयर कार्ड की जानकारी: प्रोफ़ेशन, मोबाइल और हर एक का Show/Hide।
 * शहर यहाँ नहीं है: वह GPS से कार्ड में ऊपर आता है।
 * प्रोफ़ेशन: null = यूज़र ने टॉगल छुआ नहीं (भरते ही Show), false = खुद Hide किया।
 * मोबाइल: सिर्फ़ true होने पर Show, यानी यूज़र के खुद चालू करने पर ही। */
const PCH_CARD_TEXT_MAX = 20;
function pchCleanCardText(v) {
  const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  let ch;
  // मात्रा और आधे अक्षर अलग न गिने जाएँ, इसलिए दिखने वाले अक्षरों से गिनती
  try { ch = Array.from(new Intl.Segmenter('hi', { granularity: 'grapheme' }).segment(s), function (x) { return x.segment; }); }
  catch (e) { ch = s.match(/\P{M}\p{M}*/gu) || []; }
  return ch.length > PCH_CARD_TEXT_MAX ? ch.slice(0, PCH_CARD_TEXT_MAX).join('').trim() : s;
}
// सही नंबर हो तो साफ़ रूप (10 अंक, या विदेश का +कोड वाला), वरना ''
function pchCleanMobile(v) {
  const s = String(v == null ? '' : v).replace(/[०-९]/g, function (c) { return String(c.charCodeAt(0) - 0x966); }).trim();
  let d = s.replace(/\D/g, '');
  const intl = s.charAt(0) === '+' || d.indexOf('00') === 0;
  if (d.indexOf('00') === 0) d = d.slice(2);
  if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
  else if (intl) return d.indexOf('91') !== 0 && /^[1-9]\d{7,14}$/.test(d) ? '+' + d : '';
  else if (d.length === 11 && d.charAt(0) === '0') d = d.slice(1);
  return /^[6-9]\d{9}$/.test(d) ? d : '';
}
function pchFmtMobile(m) { return /^\d{10}$/.test(m || '') ? m.slice(0, 5) + ' ' + m.slice(5) : (m || ''); }
function pchCardFields(p) {
  p = p || {};
  const pref = function (v) { return v === true || v === false ? v : null; };
  const mobile = pchCleanMobile(p.mobile);
  return {
    profession: pchCleanCardText(p.profession), mobile: mobile,
    showProfession: pref(p.showProfession), showMobile: !!mobile && p.showMobile === true
  };
}
// कार्ड पर नाम के नीचे की एक लाइन; Hide या खाली चीज़ नहीं आती
function pchCardLine(p) {
  const c = pchCardFields(p);
  return [c.showProfession !== false ? c.profession : '', c.showMobile ? pchFmtMobile(c.mobile) : '']
    .filter(Boolean).join(' • ');
}

function pchGetProfile() {
  try {
    const raw = localStorage.getItem(pchProfileStorageKey());
    if (raw) {
      const p = JSON.parse(raw);
      if (p && typeof p === 'object') {
        const legacyName = (p.firstName == null && p.lastName == null) ? pchSplitName(p.fullName) : null;
        return {
          ...pchCardFields(p),
          firstName: legacyName ? legacyName.firstName : (p.firstName || ''),
          lastName: legacyName ? legacyName.lastName : (p.lastName || ''),
          photo: (typeof p.photo === 'string' && p.photo.indexOf('data:image/') === 0) ? p.photo : '',
          birthDate: p.birthDate || '',
          birthTime: p.birthTime || '12:00',
          gender: (p.gender === 'm' || p.gender === 'f') ? p.gender : '',
          birthPlace: pchCleanPlace(p.birthPlace)
        };
      }
    }
  } catch (e) { }
  try {
    const legacy = localStorage.getItem(pchBirthStorageKey());
    if (legacy) {
      const saved = JSON.parse(legacy);
      if (saved && saved.birthDate) {
        return {
          ...pchCardFields(null),
          firstName: '',
          lastName: '',
          photo: '',
          birthDate: saved.birthDate,
          birthTime: saved.birthTime || '12:00',
          gender: ''
        };
      }
    }
  } catch (e) { }
  return { ...pchCardFields(null), firstName: '', lastName: '', photo: '', birthDate: '', birthTime: '12:00', gender: '', birthPlace: null };
}
function pchCleanPlace(v) {
  if (!v || typeof v !== 'object' || !v.name) return null;
  return { name: String(v.name), state: v.state ? String(v.state) : '', country: v.country ? String(v.country) : '',
    lat: Number.isFinite(+v.lat) ? +v.lat : null, lon: Number.isFinite(+v.lon) ? +v.lon : null, tz: v.tz ? String(v.tz) : '' };
}

function pchSaveProfile(profile) {
  try {
    const prev = pchGetProfile();
    const card = {};
    ['profession', 'mobile', 'showProfession', 'showMobile'].forEach(function (k) {
      card[k] = profile[k] !== undefined ? profile[k] : prev[k];
    });
    const next = {
      ...pchCardFields(card),
      firstName: profile.firstName != null ? profile.firstName : prev.firstName,
      lastName: profile.lastName != null ? profile.lastName : prev.lastName,
      photo: profile.photo != null ? profile.photo : prev.photo,
      birthDate: profile.birthDate != null ? profile.birthDate : prev.birthDate,
      birthTime: profile.birthTime != null ? profile.birthTime : prev.birthTime,
      gender: profile.gender != null ? profile.gender : prev.gender,
      birthPlace: profile.birthPlace !== undefined ? pchCleanPlace(profile.birthPlace) : (prev.birthPlace || null)
    };
    localStorage.setItem(pchProfileStorageKey(), JSON.stringify(next));
    if (next.birthDate) {
      localStorage.setItem(pchBirthStorageKey(), JSON.stringify({
        birthDate: next.birthDate,
        birthTime: next.birthTime || '12:00'
      }));
    }
    return next;
  } catch (e) {  return null; }
}

function pchGetBirthDetails() {
  const p = pchGetProfile();
  if (p && p.birthDate) {
    return { birthDate: p.birthDate, birthTime: p.birthTime || '12:00', tz: (p.birthPlace && p.birthPlace.tz) || '' };
  }
  return null;
}

function pchGender() { try { return pchGetProfile().gender || ''; } catch (e) { return ''; } }
function pchG(m, f) { const g = pchGender(); return g === 'm' ? m : g === 'f' ? f : m + '/' + f; }
function pchApplyGender(root) {
  const els = (root || document).querySelectorAll('[data-g-m][data-g-f]');
  for (let i = 0; i < els.length; i++) els[i].textContent = pchG(els[i].getAttribute('data-g-m'), els[i].getAttribute('data-g-f'));
}

function pchTzOffsetAt(tz, utcMs) {
  try {
    const p = {};
    new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' })
      .formatToParts(new Date(utcMs)).forEach(function (x) { p[x.type] = x.value; });
    const asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, (+p.hour) % 24, +p.minute, +p.second);
    const o = Math.round((asUTC - Math.floor(utcMs / 1000) * 1000) / 60000);
    return Number.isFinite(o) ? o : null;
  } catch (e) { return null; }
}
// Local wall-clock time at the birthplace → UTC ms (historical/DST offsets come from Intl).
function pchLocalToUtcMs(localAsUtcMs, tz) {
  if (!tz || tz === 'Asia/Kolkata') return localAsUtcMs - 330 * 60000;
  let o = pchTzOffsetAt(tz, localAsUtcMs);
  if (o === null) return localAsUtcMs - 330 * 60000;
  let u = localAsUtcMs - o * 60000;
  const o2 = pchTzOffsetAt(tz, u);
  if (o2 !== null && o2 !== o) u = localAsUtcMs - o2 * 60000;
  return u;
}
function pchBirthIndices(birthDate, birthTime, tz) {
  const [y, mo, d] = String(birthDate).split('-').map(Number);
  const [hh, mm] = String(birthTime || '12:00').split(':').map(Number);
  if (![y, mo, d, hh, mm].every(Number.isFinite)) return null;
  const utcDate = new Date(pchLocalToUtcMs(Date.UTC(y, mo - 1, d, hh, mm, 0), tz));
  const jdBirth = julianDay(utcDate);
  const rashiIdx = chandraRashiIndexAt(jdBirth);
  const nakshatraIdx = nakshatraIndexAt(jdBirth);
  if (!Number.isInteger(rashiIdx) || !Number.isInteger(nakshatraIdx)) return null;
  return { rashiIdx: rashiIdx, nakshatraIdx: nakshatraIdx };
}

function pchRenderBalam(chandraRashiIdx, currentNakshatraIdx, chandTak, taraTak) {
  const chandEl = pchOut('pch-chandrabalam');
  const taraEl = pchOut('pch-tarabalam');
  if (!chandEl || !taraEl) return;

  const birth = pchGetBirthDetails();
  const idx = birth ? pchBirthIndices(birth.birthDate, birth.birthTime, birth.tz) : null;
  if (!idx) {
    const prompt = '<a href="javascript:void(0)" onclick="event.stopPropagation();openBirthSheetBalam()" style="color:var(--violet,#B8860B); text-decoration:underline;">जन्म विवरण दर्ज करें</a>';
    chandEl.innerHTML = prompt;
    taraEl.innerHTML = prompt;
    return;
  }

  const house = balamHouse(chandraRashiIdx, idx.rashiIdx);
  const chandGood = isGoodHouse(house);
  chandEl.innerHTML = '<span style="color:' + (chandGood ? '#1E7A4A' : '#B23A2E') + ';">' +
    (chandGood ? 'शुभ' : 'अशुभ') + '</span> (' + house + 'वाँ भाव)' + (chandTak || '');

  const taraIdx = taraIndex(currentNakshatraIdx, idx.nakshatraIdx);
  const taraGood = TARA_GOOD[taraIdx];
  taraEl.innerHTML = TARA_NAMES[taraIdx] + ' <span style="color:' + (taraGood ? '#1E7A4A' : '#B23A2E') + ';">(' +
    (taraGood ? 'शुभ' : 'अशुभ') + ')</span>' + (taraTak || '');
}

let pchRefreshTimer = null;
let pchTransTimer = null;
let pchKaalBounds = [];
function pchScheduleTransition(boundsMs) {
  if (pchTransTimer) { clearTimeout(pchTransTimer); pchTransTimer = null; }
  if (PCH.lat === null || (PCH.customDateTime && !pchCal.followNow)) return;
  const nowMs = Date.now();
  let next = Infinity;
  boundsMs.forEach(function (ms) { if (ms > nowMs && ms < next) next = ms; });
  if (next - nowMs > 61000) return;
  pchTransTimer = setTimeout(function () {
    pchTransTimer = null;
    if (document.hidden || PCH.lat === null) return;
    if (pchCal.followNow) pchCalApplyNow(false);
    else if (!PCH.customDateTime) pchRunCalculation();
  }, next - nowMs + 1500);
}
let pchPageObserver = null;
let pchWasVisible = false;

function pchIsPageVisible() {
  const el = document.getElementById('page-panchang');
  if (!el) return false;
  if (el.style.display === 'none') return false;
  const cs = window.getComputedStyle ? window.getComputedStyle(el) : null;
  if (cs && cs.display === 'none') return false;
  return true;
}

function pchStopTimers() {
  if (pchRefreshTimer) { clearTimeout(pchRefreshTimer); pchRefreshTimer = null; }
}

function pchStartTimers() {
  pchStopTimers();
  function scheduleNextMinuteTick() {
    const now = new Date();
    const msToNextMinute = 60000 - (now.getSeconds() * 1000 + now.getMilliseconds());
    pchRefreshTimer = setTimeout(() => {
      if (PCH.lat !== null && !PCH.customDateTime && !document.hidden && !pchCalcRunning) pchRunCalculation();
      scheduleNextMinuteTick();
    }, msToNextMinute);
  }
  scheduleNextMinuteTick();
}

function pchInitVisibilityWatch() {
  const el = document.getElementById('page-panchang');
  if (!el || pchPageObserver) return;
  pchPageObserver = new MutationObserver(() => {
    const visibleNow = pchIsPageVisible();
    if (visibleNow && !pchWasVisible) {
      if (PCH.lat !== null) pchRunCalculation();
      pchStartTimers();
    }
    pchWasVisible = visibleNow;
  });
  pchPageObserver.observe(el, { attributes: true, attributeFilter: ['style', 'class'] });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && PCH.lat !== null && !pchCalcRunning) pchRunCalculation();
  });
  window.addEventListener('focus', () => {
    if (PCH.lat !== null && !pchCalcRunning) pchRunCalculation();
  });
}

window.pchRecalcIfReady = function() {
  if (PCH.lat !== null) pchRunCalculation();
};

window.showPanchang = function() {
  showSecondaryPage('page-panchang');
  spDropHistory();
  pchInitVisibilityWatch();
  if (PCH.lat === null) {
    document.getElementById('pch-content').style.display = 'none';
    pchHideLocationSection();
    pchNetStart();
  } else {
    pchRunCalculation();
  }
  pchWasVisible = true;
  pchStartTimers();
};

const PCH_CAL_DOW = ['रवि','सोम','मंगल','बुध','गुरु','शुक्र','शनि'];
const pchCal = { open: false, y: 0, m: 0, sel: null, cache: {}, monthCache: {}, sig: '', token: 0, loading: false, sunInfo: null, locKey: '', followNow: false, nowStamp: 0, nowTimer: null };

function pchCalTz() { return (PCH && PCH.tzOffsetMin) || 330; }
function pchCalToday() {
  const t = new Date(Date.now() + pchCalTz() * 60000);
  return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate() };
}
function pchCalMinUTC() { const t = pchCalToday(); return Date.UTC(t.y, t.m - 1, 1); }
function pchCalMaxUTC() {
  const t = pchCalToday();
  return Math.max(Date.UTC(2027, 12, 0), pchWindowEndUTC(t.y, t.m));
}
function pchCalSunriseJD(y, m, d) {
  const tz = pchCalTz();
  const sr = pchApproxSunriseSetMin(y, m, d, tz);
  return julianDay(new Date(Date.UTC(y, m, d) + (sr.rise - tz) * 60000));
}
function pchCalDayInfo(y, m, d) {
  const key = y + '-' + m + '-' + d + '|' + PCH.lat + ',' + PCH.lon + '|' + pchCalTz();
  if (pchCal.cache[key]) return pchCal.cache[key];
  const jd = pchCalSunriseJD(y, m, d);
  const lon = sunMoonLongitudes(jd);
  const t = getTithi(lon.sun, lon.moon);
  let skipped = '';
  if (t.index === 13 || t.index === 28) {
    const lon2 = sunMoonLongitudes(pchCalSunriseJD(y, m, d + 1));
    const nextIdx = getTithi(lon2.sun, lon2.moon).index;
    if (t.index === 13 && nextIdx === 15) skipped = 'purnima';
    else if (t.index === 28 && nextIdx === 0) skipped = 'amavasya';
  }
  return (pchCal.cache[key] = { name: t.name, idx: t.index, krishna: t.index >= 15, nak: getNakshatra(lon.moon, jd), skipped: skipped });
}
function pchCalMonthMasa(y, m) {
  const key = 'masa|' + y + '-' + m + '|' + PCH.lat + ',' + PCH.lon + '|' + pchCalTz();
  if (pchCal.cache[key]) return pchCal.cache[key];
  const dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(), out = [];
  for (let d = 1; d <= dim; d++) out.push(getPurnimantMasa(pchCalSunriseJD(y, m, d), pchCalDayInfo(y, m, d).idx));
  return (pchCal.cache[key] = out);
}
const pchIdleQ = []; let pchIdleOn = false;
function pchIdleBusy() { return !!(window.spSwipeBusy || (typeof spNavAnim !== 'undefined' && spNavAnim)); }
function pchIdleRun(dl) {
  while (pchIdleQ.length && !pchIdleBusy() && dl.timeRemaining() > 4) { const f = pchIdleQ.shift(); try { f(); } catch (e) { } }
  pchIdleOn = false;
  if (pchIdleQ.length) pchIdleKick(pchIdleBusy() ? 400 : 0);
}
function pchIdleKick(wait) {
  if (pchIdleOn) return; pchIdleOn = true;
  setTimeout(function () {
    if (window.requestIdleCallback) window.requestIdleCallback(pchIdleRun);
    else pchIdleRun({ timeRemaining: function () { return 8; } });
  }, wait || 0);
}
function pchCalPrefetchAround(y, m) {
  pchIdleQ.push(function () { pchVratMonthEventsCached(y, m); });
  [1, -1].forEach(function (d) {
    const t = new Date(Date.UTC(y, m + d, 1)), yy = t.getUTCFullYear(), mm = t.getUTCMonth();
    if (Date.UTC(yy, mm + 1, 0) < pchCalMinUTC() || Date.UTC(yy, mm, 1) > pchCalMaxUTC()) return;
    const dim = new Date(Date.UTC(yy, mm + 1, 0)).getUTCDate();
    for (let day = 1; day <= dim; day++) pchIdleQ.push(function () { pchCalDayInfo(yy, mm, day); });
    pchIdleQ.push(function () { pchCalMonthData(yy, mm); });
    pchIdleQ.push(function () { pchVratMonthEventsCached(yy, mm); });
  });
  pchIdleKick(300);
}
function pchCalMonthData(y, m) {
  const key = y + '-' + m + '|' + PCH.lat + ',' + PCH.lon + '|' + (PCH.state || '') + '|' + pchCalTz();
  if (pchCal.monthCache[key]) return pchCal.monthCache[key];
  const dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const days = {};
  const slot = function (d) { return days[d] || (days[d] = { vrat: '', govt: false, hol: [] }); };
  const prev = new Date(Date.UTC(y, m, -1));
  const vrat = pchBuildVratTyoharList(dim + 3, { y: prev.getUTCFullYear(), m: prev.getUTCMonth(), d: prev.getUTCDate() });
  vrat.forEach(function (ev) {
    const l = ev.dateObj;
    if (l.getUTCFullYear() !== y || l.getUTCMonth() !== m) return;
    const s = slot(l.getUTCDate());
    s.vrat = ev.label;
  });
  pchBuildPublicHolidays(dim - 1, { y: y, m: m, d: 1 }, vrat).forEach(function (ev) {
    const s = slot(ev.dateObj.getUTCDate());
    if (!(ev.cats.has('central') || ev.cats.has('state'))) return;
    const hd = ev.dateObj.getTime();
    const hidden = ev.entries.length > 0 && ev.entries.every(function (en) {
      const toks = pchCalHolTokens(en.name);
      if (!toks.length) return false;
      return vrat.some(function (v) {
        const diff = Math.round((v.dateObj.getTime() - hd) / 86400000);
        return diff !== 0 && Math.abs(diff) <= 2 && toks.some(function (t) { return v.label.indexOf(t) !== -1; });
      });
    });
    s.hol.push({ name: ev.name, hidden: hidden, cats: new Set(['central', 'state'].filter(c => ev.cats.has(c))) });
    s.govt = true;
  });
  return (pchCal.monthCache[key] = { days: days });
}
const PCH_CAL_HOL_STOP = { 'अवकाश':1, 'जयंती':1, 'दिवस':1, 'पूजा':1, 'व्रत':1, 'गुरु':1, 'शनिवार':1, 'रविवार':1, 'द्वितीय':1, 'चतुर्थ':1, 'अनुमानित':1, 'उत्सव':1, 'नहीं':1 };
function pchCalHolTokens(name) {
  return String(name).replace(/[()\/\-—,.।]/g, ' ').split(/\s+/).filter(function (t) { return t.length > 2 && !PCH_CAL_HOL_STOP[t]; });
}
function pchCalFestText(s) {
  if (!s) return '';
  const shown = s.hol.filter(function (h) { return !h.hidden; });
  const t = s.vrat || (shown.length ? shown[0].name : '');
  const ny = t.split(', ').filter(function (x) { return PCH_NEWYEAR_INFO.some(function (i) { return x.indexOf(i.key) >= 0; }); })[0];
  return (ny || t).replace(/\s*\([^)]*\)/g, '').split(', ')[0] || '';
}
const MASA_SHORT = {
  'चैत्र':'चै.', 'वैशाख':'वै.', 'ज्येष्ठ':'ज्ये.', 'आषाढ़':'आषा.',
  'श्रावण':'श्रा.', 'भाद्रपद':'भा.', 'आश्विन':'आश्वि.', 'कार्तिक':'का.',
  'मार्गशीर्ष':'मार्ग.', 'पौष':'पौ.', 'माघ':'मा.', 'फाल्गुन':'फा.'
};
function pchCalPakshaForms(masa, krishna) {
  const abbr = krishna ? 'कृ.' : 'शु.';
  return [(MASA_SHORT[masa] || masa) + ' ' + abbr + ' प.'];
}
function pchCalFitPaksha() {
  const els = Array.prototype.slice.call(document.querySelectorAll('#pch-cal-grid:not(.sp-swipe-ghost) .pch-cal-paksha'));
  const forms = els.map(function (el) { return el.getAttribute('data-p').split('|'); });
  const idx = els.map(function () { return 0; });
  els.forEach(function (el, k) { el.classList.remove('wrap'); el.textContent = forms[k][0]; });
  let todo = els.map(function (el, k) { return k; });
  while (todo.length) {
    const over = todo.filter(function (k) { const el = els[k]; return el.clientWidth && el.scrollWidth > el.clientWidth + 1; });
    todo = [];
    over.forEach(function (k) {
      if (idx[k] < forms[k].length - 1) { els[k].textContent = forms[k][++idx[k]]; todo.push(k); } else els[k].classList.add('wrap');
    });
  }
}
function pchCalBindFit() {
  let t = 0;
  window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(pchCalFitPaksha, 120); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(pchCalFitPaksha);
}
function pchCalAnimate(dir) {
  const g = document.getElementById('pch-cal-grid');
  g.classList.remove('pch-cal-in-next', 'pch-cal-in-prev');
  void g.offsetWidth;
  g.classList.add(dir > 0 ? 'pch-cal-in-next' : 'pch-cal-in-prev');
}
function pchCalIsToday(s) { const t = pchCalToday(); return s.y === t.y && s.m === t.m && s.d === t.d; }

function pchCalRender() {
  const grid = document.getElementById('pch-cal-grid');
  if (!grid) return;
  const y = pchCal.y, m = pchCal.m;
  const today = pchCalToday(), minU = pchCalMinUTC(), maxU = pchCalMaxUTC();
  const selDow = (pchCal.sel && pchCal.sel.y === y && pchCal.sel.m === m) ? new Date(Date.UTC(y, m, pchCal.sel.d)).getUTCDay() : -1;
  document.getElementById('pch-cal-dow').innerHTML = PCH_CAL_DOW.map(function (n, i) { return '<span' + (i === selDow ? ' class="is-sel"' : '') + '>' + n + '</span>'; }).join('');
  document.getElementById('pch-cal-month').textContent = MONTH_NAMES_HI[m] + ' ' + y;
  let md = null;
  try { md = pchCalMonthData(y, m); } catch (e) { console.error('Calendar vrat/holiday data failed:', e); }

  const dimM = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const masaOf = pchCalMonthMasa(y, m), ma = masaOf[0], mb = masaOf[dimM - 1];
  document.getElementById('pch-cal-sub').textContent = (ma === mb ? ma : ma + ' – ' + mb) + ' (पूर्णिमांत)';

  let rmDays = {};
  try { rmDays = rmMonthDays(y, m); } catch (e) { console.error('Calendar reminders failed:', e); }

  const lead = new Date(Date.UTC(y, m, 1)).getUTCDay();
  const dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  let html = '';
  for (let i = 0; i < lead; i++) html += '<div class="pch-cal-cell pch-cal-empty"></div>';
  for (let d = 1; d <= dim; d++) {
    const u = Date.UTC(y, m, d), info = pchCalDayInfo(y, m, d);
    const dow = (lead + d - 1) % 7;
    const isSel = pchCal.sel && pchCal.sel.y === y && pchCal.sel.m === m && pchCal.sel.d === d;
    const isToday = today.y === y && today.m === m && today.d === d;
    const cls = 'pch-cal-cell' + (dow === 0 ? ' is-sun' : '') + (isToday ? ' is-today' : '') + (isSel ? ' is-sel' : '') + (md && md.days[d] && md.days[d].govt ? ' is-hol' : '') + (rmDays[d] ? ' has-rm' : '') + ((u < minU || u > maxU) ? ' is-dis' : '');
    const pk = pchCalPakshaForms(masaOf[d - 1], info.krishna), paksha = pk[0];
    const pakshaFull = masaOf[d - 1] + ' ' + (info.krishna ? 'कृष्ण' : 'शुक्ल') + ' पक्ष';
    html += '<button type="button" class="' + cls + '" onclick="pchCalSelect(' + y + ',' + m + ',' + d + ')" aria-label="' + d + ' ' + MONTH_NAMES_HI[m] + ' ' + pakshaFull + ' ' + info.name + (rmDays[d] ? ', रिमाइंडर: ' + rmEsc(rmDays[d].join(', ')) : '') + '"'
          + (isSel ? ' aria-pressed="true"' : '') + '>'
          + (function () {
              const mk = (info.idx === 14 || info.skipped === 'purnima') ? 'is-purnima' : ((info.idx === 29 || info.skipped === 'amavasya') ? 'is-amavasya' : '');
              return mk ? '<span class="pch-cal-num has-moon"><span class="pch-cal-d">' + d + '</span><i class="pch-cal-moon ' + mk + '" aria-hidden="true"></i></span>'
                        : '<span class="pch-cal-num">' + d + '</span>';
            })()
          + '<span class="pch-cal-tithi' + (info.idx === 14 ? ' is-purnima' : (info.idx === 29 ? ' is-amavasya' : '')) + '">' + info.name + '</span><span class="pch-cal-paksha" data-p="' + pk.join('|') + '">' + paksha + '</span>'
          + '<span class="pch-cal-nak">' + info.nak + '</span><span class="pch-cal-fest">' + pchCalFestText(md && md.days[d]) + '</span></button>';
  }
  grid.innerHTML = html;
  pchCalFitPaksha();
  pchCalPrefetchAround(y, m);
  document.getElementById('pch-cal-prev').disabled = Date.UTC(y, m, 1) <= minU;
  document.getElementById('pch-cal-next').disabled = Date.UTC(y, m + 1, 1) > maxU;
  pchCal.sig = y + '-' + m + '|' + PCH.lat + ',' + PCH.lon + '|' + pchCalTz() + '|' + today.d;
}

let pchGtFitKey = '', pchGtFitBound = false;
function pchGtFitLoc() {
  const box = document.querySelector('.pch-gt-placeval'), el = document.getElementById('pch-cal-loc');
  if (!box || !el) return;
  if (!pchGtFitBound && typeof ResizeObserver !== 'undefined') {
    pchGtFitBound = true;
    new ResizeObserver(function () { pchGtFitLoc(); }).observe(box);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { pchGtFitKey = ''; pchGtFitLoc(); });
  }
  const tFull = el.dataset.full || el.textContent, tShort = el.dataset.short || tFull;
  box.classList.remove('is-sliding');
  if (el.textContent !== tFull) el.textContent = tFull;
  if (!box.clientWidth) return;
  if (el.offsetWidth > box.clientWidth + 0.5 && tShort !== tFull) el.textContent = tShort;
  const room = box.clientWidth, full = el.offsetWidth;
  const key = el.textContent + '|' + room + '|' + full;
  const over = full - room;
  if (key === pchGtFitKey) { if (over > 1) box.classList.add('is-sliding'); return; }
  pchGtFitKey = key;
  if (over > 1) {
    box.style.setProperty('--pch-slide', '-' + Math.ceil(over + 2) + 'px');
    box.style.setProperty('--pch-slide-dur', Math.max(4, 3 + over / 25).toFixed(1) + 's');
    void box.offsetWidth;
    box.classList.add('is-sliding');
  }
}

function pchCalUpdateInfo() {
  if (!pchCal.open || !pchCal.sel) return;
  let note = '';
  if (pchCal.loading) {
    note = 'सूर्योदय की पुष्टि हो रही है…';
  } else if (PCH.customDateTime && !pchCal.followNow) {
    const si = pchCal.sunInfo;
    if (si && Math.abs(si.sunrise.getTime() - PCH.customDateTime.getTime()) < 60000) note = si.approx ? 'अनुमानित सूर्योदय' : '';
  }
  document.getElementById('pch-cal-time-note').textContent = note || pchGpsNoticeText();
  const isGps = PCH.name === LM_GPS_NAME;
  const code = PCH.state ? (pchStateCode(PCH.state) || PCH.state) : '';
  const name = isGps ? (PCH.place || '') : (PCH.name || '—');
  const locEl = document.getElementById('pch-cal-loc');
  locEl.dataset.full = name ? name + (PCH.state ? ', ' + PCH.state : '') : 'Current Location';
  locEl.dataset.short = name ? name + (code ? ', ' + code : '') : 'Current Location';
  pchGtFitLoc();
}

window.pchCalSelect = async function (y, m, d, forceSunrise) {
  if (Date.UTC(y, m, d) < pchCalMinUTC() || Date.UTC(y, m, d) > pchCalMaxUTC()) return;
  pchCal.followNow = false;
  pchCal.sel = { y: y, m: m, d: d };
  const token = ++pchCal.token;
  if (pchCalIsToday(pchCal.sel) && !forceSunrise) {
    pchCal.loading = false; pchCal.sunInfo = null;
    pchCalRender();
    window.pchResetToLiveDateTime();
    pchCalUpdateInfo();
    return;
  }
  pchCal.loading = true;
  pchCalRender(); pchCalUpdateInfo();
  const ds = y + '-' + pad2(m + 1) + '-' + pad2(d);
  const r = await pchSunTimesWithFallback(ds);
  if (token !== pchCal.token) return;
  pchCal.loading = false;
  pchCal.sunInfo = { sunrise: r.sunrise, approx: !!r.approx };
  PCH.customDateTime = r.sunrise;
  pchBusy.show('calc');
  pchCalUpdateInfo();
  pchRunCalculation();
};
window.pchCalTimeChanged = function (v) {
  if (!v || !pchCal.sel || PCH.lat === null) return;
  pchCal.followNow = false;
  const hm = v.split(':').map(Number), s = pchCal.sel;
  PCH.customDateTime = new Date(Date.UTC(s.y, s.m, s.d, hm[0], hm[1]) - pchCalTz() * 60000);
  pchBusy.show('calc');
  pchCalUpdateInfo();
  pchRunCalculation();
};
window.pchCalLive = function () {
  pchCal.token++; pchCal.loading = false; pchCal.sunInfo = null;
  if (!pchCal.sel || pchCalIsToday(pchCal.sel)) {
    pchCal.followNow = false;
    if (!pchCal.sel) window.pchCalGoToday();
    window.pchResetToLiveDateTime();
    pchCalUpdateInfo();
    return;
  }
  pchCal.followNow = true;
  pchCalApplyNow(true);
  pchCalScheduleNow();
};
function pchCalApplyNow(showBusy) {
  if (!pchCal.sel || PCH.lat === null) return;
  const s = pchCal.sel, tz = pchCalTz(), l = new Date(Date.now() + tz * 60000);
  const dt = new Date(Date.UTC(s.y, s.m, s.d, l.getUTCHours(), l.getUTCMinutes(), l.getUTCSeconds()) - tz * 60000);
  PCH.customDateTime = dt;
  pchCal.nowStamp = dt.getTime();
  if (showBusy) pchBusy.show('calc');
  pchCalUpdateInfo();
  pchRunCalculation();
}
function pchCalScheduleNow() {
  if (pchCal.nowTimer) { clearTimeout(pchCal.nowTimer); pchCal.nowTimer = null; }
  if (!pchCal.followNow) return;
  pchCal.nowTimer = setTimeout(function () {
    pchCal.nowTimer = null;
    if (!pchCal.followNow) return;
    if (!PCH.customDateTime || PCH.customDateTime.getTime() !== pchCal.nowStamp) { pchCal.followNow = false; pchCalUpdateInfo(); return; }
    pchCalApplyNow(false);
    pchCalScheduleNow();
  }, 60000 - (Date.now() % 60000) + 50);
}
window.pchCalNav = function (dir) {
  let y = pchCal.y, m = pchCal.m + dir;
  if (m < 0) { m = 11; y--; } else if (m > 11) { m = 0; y++; }
  if (Date.UTC(y, m + 1, 0) < pchCalMinUTC() || Date.UTC(y, m, 1) > pchCalMaxUTC()) return;
  pchCal.y = y; pchCal.m = m;
  pchCalRender();
  pchCalAnimate(dir);
};
window.pchCalGoToday = function () {
  const t = pchCalToday();
  pchCal.y = t.y; pchCal.m = t.m; pchCal.sel = t;
  pchCalRender(); pchCalUpdateInfo();
};
window.pchCalOnCalc = function () {
  if (!pchCal.open) {
    pchCal.open = true;
    pchCalBindFit();
    window.pchCalGoToday();
  }
  const lk = PCH.lat + ',' + PCH.lon + '|' + (PCH.state || '') + '|' + pchCalTz();
  if (pchCal.locKey && pchCal.locKey !== lk) { pchCal.cache = {}; pchCal.monthCache = {}; pchCal.sig = ''; }
  pchCal.locKey = lk;
  if (PCH.customDateTime && !pchCal.loading) {
    const l = new Date(PCH.customDateTime.getTime() + pchCalTz() * 60000);
    const y = l.getUTCFullYear(), m = l.getUTCMonth(), d = l.getUTCDate(), s = pchCal.sel;
    if (!s || s.y !== y || s.m !== m || s.d !== d) { pchCal.sel = { y: y, m: m, d: d }; pchCal.y = y; pchCal.m = m; pchCal.sunInfo = null; pchCalRender(); }
  }
  const today = pchCalToday();
  if (pchCal.sig !== pchCal.y + '-' + pchCal.m + '|' + PCH.lat + ',' + PCH.lon + '|' + pchCalTz() + '|' + today.d) pchCalRender();
  pchCalUpdateInfo();
};

let pchToastPrev = null;
const PCH_TOAST_MAX = 5, PCH_TOAST_MS = 6000, PCH_TOAST_MS_LONG = 8000;
const PCH_TOAST_HOLD_MS = 150;
const PCH_TONE_LABEL = { good: 'शुभ', bad: 'अशुभ', neutral: 'सामान्य' };

function pchLocalDayNo(d, tzMin) { const x = new Date(d.getTime() + tzMin * 60000); return Math.floor(Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate()) / 86400000); }
function pchTakText(endDate, nowDate, tzMin) {
  const e = new Date(endDate.getTime() + tzMin * 60000), n = new Date(nowDate.getTime() + tzMin * 60000);
  const dayNo = function (d) { return Math.floor(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) / 86400000); };
  const diff = dayNo(e) - dayNo(n);
  if (diff <= 0) return fmtTime(endDate, tzMin) + ' तक';
  if (diff === 1) return fmtTime(endDate, tzMin) + ' कल तक';
  return e.getUTCDate() + ' ' + MONTH_NAMES_HI[e.getUTCMonth()] + (e.getUTCFullYear() !== n.getUTCFullYear() ? ' ' + e.getUTCFullYear() : '') + ' तक';
}
function pchToastTak(jd, s) {
  return pchTakText(toDate(jd), s.now, s.tz);
}
const pchToastClock = {
  total: 0, left: 0, t0: 0, tid: null, raf: 0, bar: null, active: false, paused: false,
  progress: function () {
    const left = this.paused ? this.left : Math.max(0, this.left - (performance.now() - this.t0));
    return this.total ? Math.min(1, Math.max(0, 1 - left / this.total)) : 0;
  },
  paint: function () { if (this.bar) this.bar.style.transform = 'scaleX(' + this.progress().toFixed(4) + ')'; },
  loop: function () {
    const c = pchToastClock;
    c.paint();
    c.raf = c.active && !c.paused ? requestAnimationFrame(c.loop) : 0;
  },
  run: function () {
    clearTimeout(this.tid); cancelAnimationFrame(this.raf);
    this.t0 = performance.now(); this.paused = false;
    this.tid = setTimeout(pchToastHide, this.left);
    this.raf = requestAnimationFrame(this.loop);
  },
  start: function (ms, bar) {
    this.stop();
    this.total = this.left = ms; this.bar = bar || null; this.active = true;
    this.paint();
    this.run();
  },
  pause: function () {
    if (!this.active || this.paused) return;
    this.left = Math.max(0, this.left - (performance.now() - this.t0));
    clearTimeout(this.tid); this.tid = null;
    cancelAnimationFrame(this.raf); this.raf = 0;
    this.paused = true;
    this.paint();
  },
  resume: function () { if (this.active && this.paused) this.run(); },
  stop: function () {
    clearTimeout(this.tid); this.tid = null;
    cancelAnimationFrame(this.raf); this.raf = 0;
    this.active = false; this.paused = false; this.bar = null;
  }
};
const pchToastHold = { timer: null, pointerId: null, held: false, x0: 0, y0: 0, dx: 0, dragging: false, samples: [] };
function pchToastHoldReset() {
  clearTimeout(pchToastHold.timer);
  pchToastHold.timer = null; pchToastHold.pointerId = null; pchToastHold.held = false;
  pchToastHold.dragging = false; pchToastHold.dx = 0; pchToastHold.samples = [];
  const el = document.getElementById('pch-toast');
  if (el) el.classList.remove('is-dragging');
}
let pchToastSwipeToken = 0;
function pchToastClearSwipeStyle(el) {
  pchToastSwipeToken++;
  ['transition', 'transform', 'opacity', 'pointer-events'].forEach(function (k) { el.style.removeProperty(k); });
}
function pchToastDragMove(el, e) {
  const h = pchToastHold, dx = e.clientX - h.x0, dy = e.clientY - h.y0;
  if (!h.dragging) {
    if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    h.dragging = true;
    clearTimeout(h.timer); h.timer = null;
    pchToastClock.pause();
    el.classList.add('is-dragging');
  }
  h.dx = dx;
  const now = performance.now();
  h.samples.push({ t: now, x: e.clientX });
  while (h.samples.length > 2 && now - h.samples[0].t > 100) h.samples.shift();
  const w = el.offsetWidth || 300;
  el.style.transform = 'translate(calc(-50% + ' + dx + 'px), 0)';
  el.style.opacity = String(1 - Math.min(1, Math.abs(dx) / w) * 0.7);
}
function pchToastDragEnd(el) {
  const h = pchToastHold, dx = h.dx, w = el.offsetWidth || 300;
  const a = h.samples[0], b = h.samples[h.samples.length - 1];
  const v = (a && b && b.t > a.t) ? (b.x - a.x) / (b.t - a.t) : 0;
  const away = Math.abs(dx) > w * 0.4 || (Math.abs(v) > 0.4 && (v > 0) === (dx > 0) && Math.abs(dx) > 20);
  pchToastHoldReset();
  const ms = spMotionMs('--sp-dur-small', 200);
  if (away) {
    const side = dx > 0 ? 1 : -1, token = ++pchToastSwipeToken;
    pchToastClock.stop();
    el.style.transition = 'transform ' + ms + 'ms var(--sp-ease-exit), opacity ' + ms + 'ms var(--sp-ease-exit)';
    el.style.transform = 'translate(calc(-50% + ' + (side * (w + 48)) + 'px), 0)';
    el.style.opacity = '0';
    el.style.pointerEvents = 'none';
    setTimeout(function () {
      if (token !== pchToastSwipeToken) return;
      pchToastHide();
      pchToastClearSwipeStyle(el);
    }, ms + 30);
  } else {
    const token = ++pchToastSwipeToken;
    el.style.transition = 'transform ' + ms + 'ms var(--sp-ease-standard), opacity ' + ms + 'ms var(--sp-ease-standard)';
    el.style.removeProperty('transform'); el.style.removeProperty('opacity');
    setTimeout(function () { if (token === pchToastSwipeToken) el.style.removeProperty('transition'); }, ms + 30);
    pchToastClock.resume();
  }
}
function pchToastHoldRelease(e) {
  const h = pchToastHold;
  if (h.pointerId === null || (e && e.pointerId !== undefined && e.pointerId !== h.pointerId)) return;
  const el = document.getElementById('pch-toast');
  if (el && e && e.pointerId !== undefined && el.hasPointerCapture && el.hasPointerCapture(e.pointerId)) { try { el.releasePointerCapture(e.pointerId); } catch (err) { } }
  if (h.dragging && el) { pchToastDragEnd(el); return; }
  const wasHeld = h.held;
  pchToastHoldReset();
  if (wasHeld) {
    pchToastClock.resume();
  }
}
function pchToastBindHold(el) {
  const h = pchToastHold;
  el.addEventListener('pointerdown', function (e) {
    if (!el.classList.contains('on') || !pchToastClock.active) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pchToastHoldReset();
    h.pointerId = e.pointerId; h.x0 = e.clientX; h.y0 = e.clientY;
    try { el.setPointerCapture(e.pointerId); } catch (err) { }
    h.timer = setTimeout(function () { h.timer = null; h.held = true; pchToastClock.pause(); }, PCH_TOAST_HOLD_MS);
  });
  el.addEventListener('pointermove', function (e) { if (h.pointerId !== null && e.pointerId === h.pointerId) pchToastDragMove(el, e); });
  el.addEventListener('pointerup', function (e) { pchToastHoldRelease(e); });
  el.addEventListener('pointercancel', function (e) { pchToastHoldRelease(e); });
  el.addEventListener('lostpointercapture', function (e) { pchToastHoldRelease(e); });
  el.addEventListener('contextmenu', function (e) { if (h.pointerId !== null) { e.preventDefault(); } });
}
window.addEventListener('blur', function () { pchToastHoldRelease(null); });
document.addEventListener('visibilitychange', function () { if (document.hidden) pchToastHoldRelease(null); });

function pchToastHide() {
  pchToastClock.stop();
  pchToastHoldReset();
  const el = document.getElementById('pch-toast');
  if (el) el.classList.remove('on');
}
function pchToastShow(s, lines) {
  let el = document.getElementById('pch-toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'pch-toast';
    el.lang = 'hi';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    pchToastBindHold(el);
    document.body.appendChild(el);
  }
  const shown = lines.slice(0, PCH_TOAST_MAX);
  el.innerHTML = '<div class="pcht-head"><span>' + (s.head || '🔔 पंचांग अपडेट') + '</span><span class="pcht-time">' + fmtTime(s.now, s.tz) + '</span></div>'
    + shown.map(function (l) { return '<div class="pcht-line ' + l.tone + '">' + l.text + '</div>'; }).join('')
    + (lines.length > PCH_TOAST_MAX ? '<div class="pcht-more">+' + (lines.length - PCH_TOAST_MAX) + ' और बदलाव</div>' : '')
    + '<div class="pcht-bar" aria-hidden="true"><i></i></div>';
  pchToastClearSwipeStyle(el);
  el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
  pchToastHoldReset();
  pchToastClock.start(lines.length >= 3 ? PCH_TOAST_MS_LONG : PCH_TOAST_MS, el.querySelector('.pcht-bar > i'));
}
function pchToastCheck(s) {
  const prev = pchToastPrev;
  pchToastPrev = s;
  if (!prev || !s.live || !prev.live || prev.ctx !== s.ctx) return;
  const dt = s.now.getTime() - prev.now.getTime();
  if (dt <= 0 || dt > 5 * 60000) return;
  if (document.hidden) return;

  const tz = s.tz, lines = [], nt = spNotifGet(); // App Settings > Notifications
  const tak = function (x) { return x.end ? ' · <span class="pcht-t">' + pchToastTak(x.end, s) + '</span>' : ''; };
  if (nt.tithi && s.tithi.id !== prev.tithi.id)
    lines.push({ tone: 'neutral', text: '🌙 तिथि बदली: अब <b>' + s.tithi.name + '</b> (' + s.tithi.paksha + ')' + tak(s.tithi) });
  if (nt.nak && s.nak.id !== prev.nak.id)
    lines.push({ tone: 'neutral', text: '⭐ नक्षत्र बदला: अब <b>' + s.nak.name + '</b>' + tak(s.nak) });
  if (nt.yoga && s.yoga.id !== prev.yoga.id)
    lines.push({ tone: 'neutral', text: '🔆 योग बदला: अब <b>' + s.yoga.name + '</b>' + tak(s.yoga) });
  if (nt[s.karana.name.indexOf('भद्रा') !== -1 ? 'bhadra' : 'karana'] && s.karana.id !== prev.karana.id)
    lines.push({ tone: s.karana.name.indexOf('भद्रा') !== -1 ? 'bad' : 'neutral', text: '⏳ करण बदला: अब <b>' + s.karana.name + '</b>' + tak(s.karana) });
  if (nt.chandra && s.chandra.id !== prev.chandra.id)
    lines.push({ tone: 'neutral', text: '🌛 चंद्र राशि बदली: अब <b>' + s.chandra.name + '</b>' + tak(s.chandra) });
  if (nt.surya && s.surya.id !== prev.surya.id)
    lines.push({ tone: 'neutral', text: '☀️ सूर्य राशि बदली (संक्रांति): अब <b>' + s.surya.name + '</b>' + tak(s.surya) });

  const cs = s.chogh, cp = prev.chogh;
  if (nt.chogh && cs && (!cp || cs.start.getTime() !== cp.start.getTime())) {
    const t = CHOGH_TYPE[cs.name] || 'neutral';
    lines.push({ tone: t, text: '⏱️ चौघड़िया बदला: अब <b>' + cs.name + '</b> (' + PCH_TONE_LABEL[t] + ') · ' + '<span class="pcht-t">' + fmtTime(cs.start, tz) + ' – ' + fmtTime(cs.end, tz) + '</span>' });
  }

  const hs = s.hora, hp = prev.hora;
  if (nt.hora && hs && (!hp || hs.start.getTime() !== hp.start.getTime()))
    lines.push({ tone: 'neutral', text: '🪐 होरा बदली: अब <b>' + hs.planet + ' होरा</b> · ' + '<span class="pcht-t">' + fmtTime(hs.start, tz) + ' – ' + fmtTime(hs.end, tz) + '</span>' });

  const had = function (list, label) { return list.some(function (k) { return k.label === label; }); };
  s.kaal.forEach(function (k) {
    if (had(prev.kaal, k.label) || !nt[spNotifKaalKey(k.label)]) return;
    const good = k.cls === 'pch-good';
    lines.push({ tone: good ? 'good' : 'bad', text: (good ? '✨ ' : '⚠️ ') + '<b>' + k.label + '</b> शुरू · ' + '<span class="pcht-t">' + fmtTime(k.start, tz) + ' – ' + fmtTime(k.end, tz) + '</span>' + ' (' + (good ? 'शुभ' : 'अशुभ') + ')' });
  });
  prev.kaal.forEach(function (k) {
    if (had(s.kaal, k.label) || !nt[spNotifKaalKey(k.label)]) return;
    const good = k.cls === 'pch-good';
    lines.push({ tone: good ? 'neutral' : 'good', text: (good ? '⏹️ ' : '✅ ') + '<b>' + k.label + '</b> समाप्त' });
  });

  if (lines.length) pchToastShow(s, lines);
}

function pchOutEls(id) {
  return [document.getElementById(id), document.getElementById(id.replace(/^pch-/, 'fpch-'))].filter(Boolean);
}
const PCH_NO_TAK = { 'pch-ayan': 1, 'pch-ritu': 1, 'pch-panchak': 1, 'pch-vinchudo': 1, 'pch-shaka-samvat': 1, 'pch-kali-samvat': 1, 'pch-veer-samvat': 1, 'pch-buddha-samvat': 1 };
function pchOut(id) {
  return {
    set innerHTML(v) {
      pchOutEls(id).forEach(function (el) {
        spSetHTML(el, (/^fpch-/.test(el.id) && !PCH_NO_TAK[id]) ? v : String(v).replace(/\s*<span class="pch-tak"[^>]*>[\s\S]*?<\/span>/g, ''));
      });
    },
    set textContent(v) { pchOutEls(id).forEach(function (el) { el.textContent = v; }); }
  };
}
const PCH_GL_MUHURT_SHORT = { 'शुभ विवाह मुहूर्त': 'विवाह', 'नींव पूजन मुहूर्त': 'नींव', 'जीर्णोद्धार गृह प्रवेश मुहूर्त': 'जीर्णोद्धार गृह प्रवेश',
  'देव प्रतिष्ठा मुहूर्त': 'देव प्रतिष्ठा', 'व्यापार प्रारंभ मुहूर्त': 'व्यापार प्रारंभ',
  'नवीन गृह प्रवेश मुहूर्त': 'नवीन गृह प्रवेश', 'वाहन क्रय मुहूर्त': 'वाहन क्रय', 'संपत्ति क्रय मुहूर्त': 'संपत्ति क्रय', 'नामकरण मुहूर्त': 'नामकरण',
  'अन्नप्राशन मुहूर्त': 'अन्नप्राशन', 'मुंडन (चूड़ाकरण) मुहूर्त': 'मुंडन' };
function pchGlanceDur(ms) {
  const mins = Math.max(1, Math.round(ms / 60000)), h = Math.floor(mins / 60), m = mins % 60;
  return (h ? h + ' घंटा' : '') + (h && m ? ' ' : '') + (m ? m + ' मिनट' : '');
}
function pchRenderGlance(o) {
  const box = document.getElementById('pch-glance-now');
  if (!box) return;
  const now = o.now, tz = o.tz, T = function (d) { return fmtTime(d, tz); };
  const local = new Date(now.getTime() + tz * 60000);
  const wd = WEEKDAY_NAMES[local.getUTCDay()], dd = local.getUTCDate(), mon = MONTH_NAMES_HI[local.getUTCMonth()], t = T(now);
  const dateEl = document.getElementById('pch-glance-date');
  if (dateEl) {
    dateEl.dataset.full = wd + ', ' + dd + ' ' + mon + ' ' + local.getUTCFullYear() + ' · ' + t;
    dateEl.dataset.noyear = wd + ', ' + dd + ' ' + mon + ' · ' + t;
    dateEl.dataset.short = wd.replace(/वार$/, '') + ', ' + dd + ' ' + mon.slice(0, 3) + ' · ' + t;
  }

  const wins = (o.wins || []).filter(function (w) { return w.start && w.end; });
  const on = wins.filter(function (w) { return now >= w.start && now < w.end; });
  const bad = on.filter(function (w) { return w.cls === 'pch-bad'; }), good = on.filter(function (w) { return w.cls === 'pch-good'; });
  const all = pchLastChogh ? pchChoghAll() : [];
  const ci = all.length ? pchChoghNowIndex(all) : -1, ch = ci >= 0 ? all[ci] : null;
  const chTone = ch ? (CHOGH_TYPE[ch.name] || 'neutral') : 'neutral';
  const TONE = { good: 'is-good', bad: 'is-bad', neutral: 'is-mid' };

  function verdictAt(t) {
    const w = wins.filter(function (x) { return t >= x.start && t < x.end; });
    if (w.some(function (x) { return x.cls === 'pch-bad'; })) return 'bad';
    const c = all.filter(function (r) { return t >= r.start && t < r.end; })[0], ct = c ? (CHOGH_TYPE[c.name] || 'neutral') : 'neutral';
    return (w.length || ct === 'good') ? 'good' : ct === 'bad' ? 'bad' : 'neutral';
  }
  const verdict = verdictAt(now);
  const bounds = [];
  wins.forEach(function (w) { bounds.push(w.start.getTime(), w.end.getTime()); });
  all.forEach(function (r) { bounds.push(r.start.getTime(), r.end.getTime()); });
  const lastKnown = all.length ? all[all.length - 1].end.getTime() : 0;
  let until = null;
  bounds.filter(function (t) { return t > now.getTime(); }).sort(function (a, b) { return a - b; }).some(function (t) {
    if (t >= lastKnown) { until = new Date(lastKnown); return true; }
    if (verdictAt(new Date(t)) !== verdict) { until = new Date(t); return true; }
    return false;
  });
  const TITLE = { good: 'नया शुभ काम शुरू कर सकते हैं', bad: 'नया शुभ काम थोड़ा रुककर', neutral: 'सामान्य काम व यात्रा कर सकते हैं' };
  const kicker = PCH.customDateTime ? 'इस समय क्या करें' : 'अभी क्या करें';

  const chRow = ch ? '<b class="' + TONE[chTone] + '">' + ch.name + '</b> ' + pchTakText(ch.end, now, tz)
    : '<b class="is-none">उपलब्ध नहीं</b>';
  const kRow = bad.map(function (w) { return '<b class="is-bad">' + w.label + '</b> ' + pchTakText(w.end, now, tz); }).join(' · ');
  const ymd = o.ymd, list = PCH_MUHURT_DATES[ymd.slice(0, 7)], day = parseInt(ymd.slice(8, 10), 10);
  const dayNames = list ? list.filter(function (r) { return r.days.indexOf(day) >= 0; }).sort(function (a, b) { return PCH_MUHURT_LABELS.indexOf(a.label) - PCH_MUHURT_LABELS.indexOf(b.label); }).map(function (r) { return PCH_GL_MUHURT_SHORT[r.label] || r.label; }) : [];
  const mParts = good.map(function (w) { return '<b class="is-mhrt">' + w.label + '</b> ' + pchTakText(w.end, now, tz); });
  if (dayNames.length) mParts.push('<b class="is-mhrt">आज ' + dayNames.join(', ') + ' मुहूर्त</b>');
  const mRow = mParts.length ? mParts.join('<br>') : '';
  const sameDay = function (ev) { const d = ev.dateObj; return d && d.getUTCFullYear() === +ymd.slice(0, 4) && d.getUTCMonth() === +ymd.slice(5, 7) - 1 && d.getUTCDate() === day; };
  const vrats = (typeof PCH_VRAT_EVENTS !== 'undefined' ? PCH_VRAT_EVENTS : []).filter(sameDay);
  const vRow = vrats.length ? '<b class="is-vrat">' + vrats.map(function (ev) { return ev.label; }).join(', ') + '</b>' : '';
  const hols = (typeof PCH_HOLIDAY_EVENTS !== 'undefined' ? PCH_HOLIDAY_EVENTS : []).filter(sameDay);
  const holNames = {}, holOrder = [];
  hols.forEach(function (ev) {
    (ev.entries || [{ name: ev.name, cats: Array.from(ev.cats || []) }]).forEach(function (e) {
      if (!holNames[e.name]) { holNames[e.name] = {}; holOrder.push(e.name); }
      (e.cats || []).forEach(function (c) { holNames[e.name][c] = 1; });
    });
  });
  const holMain = holOrder.filter(function (n) { return Object.keys(holNames[n]).some(function (c) { return !HOL_RESTRICTED_CATS[c]; }); });
  const holShown = (holMain.length ? holMain : holOrder).map(function (n) {
    const cs = Object.keys(holNames[n]);
    if (!holMain.length) return n + ' (प्रतिबंधित)';
    if (cs.indexOf('central') >= 0 || cs.indexOf('state') >= 0) return n;
    return n + ' (' + HOL_CAT_ORDER.filter(function (c) { return holNames[n][c] && !HOL_RESTRICTED_CATS[c]; }).map(pchHolCatLabel).join(', ') + ')';
  });
  const rmRow = typeof rmGlanceHTML === 'function' ? rmGlanceHTML(ymd) : '';
  const pp = typeof pchPitruPaksha === 'function' ? pchPitruPaksha(ymd) : null;
  const hRow = holShown.length ? '<b class="is-hol">' + holShown.join(', ') + '</b>' : '';

  box.className = 'pch-glance-now ' + (pp ? 'is-mid' : TONE[verdict]);
  box.innerHTML = '<div class="pch-gn-kicker">' + kicker + '</div>' +
    '<div class="pch-gn-head"><div class="pch-gn-title">' + (pp ? 'पितृ पक्ष: नए शुभ काम टालें' : TITLE[verdict]) + '</div>' +
    (pp ? '<div class="pch-gn-until">' + pp.endText + '</div>' : until ? '<div class="pch-gn-until pch-gn-mqbox"><span class="pch-gn-mq">' + pchTakText(until, now, tz) + ' (' + pchGlanceDur(until - now) + ')</span></div>' : '') +
    '</div>' +
    '<div class="pch-gn-rows">' +
      '<span class="pch-gn-k">चौघड़िया</span><span class="pch-gn-v">' + chRow + '</span>' +
      (kRow ? '<span class="pch-gn-k">काल</span><span class="pch-gn-v pch-gn-mqbox"><span class="pch-gn-mq">' + kRow + '</span></span>' : '') +
      ((rmRow || mRow || vRow || hRow) ? '<span class="pch-gn-rowsep" aria-hidden="true"></span>' : '') +
      rmRow +
      (mRow ? '<span class="pch-gn-k">मुहूर्त</span><span class="pch-gn-v">' + mRow + '</span>' : '') +
      (vRow ? '<span class="pch-gn-k">व्रत-त्योहार</span><span class="pch-gn-v">' + vRow + '</span>' : '') +
      (hRow ? '<span class="pch-gn-k">अवकाश</span><span class="pch-gn-v">' + hRow + '</span>' : '') +
    '</div>';
  pchGnFitUntil();
  pchFitGlance3();
  pchFitGlanceWhen();
}
function pchFitGlanceWhen() {
  const line = document.getElementById('pch-glance-when'), d = document.getElementById('pch-glance-date');
  const btn = line && line.querySelector('.pch-glance-more');
  if (!d || !btn || !d.dataset.full) return;
  if (!line.clientWidth) { d.textContent = d.dataset.full; return; }
  const room = line.clientWidth - btn.offsetWidth - 10;
  const forms = [d.dataset.full, d.dataset.noyear, d.dataset.short];
  for (let i = 0; i < forms.length; i++) {
    d.textContent = forms[i];
    if (d.scrollWidth <= room || i === forms.length - 1) break;
  }
}
let pchFit3Bound = false;
function pchFitGlance3() {
  const row = document.getElementById('pch-panchang-grid');
  if (!row || !row.classList.contains('pch-glance-3')) return;
  if (!pchFit3Bound && typeof ResizeObserver !== 'undefined') {
    pchFit3Bound = true;
    new ResizeObserver(function () { pchFitGlance3(); pchFitGlanceWhen(); }).observe(row.parentNode);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { pchFitGlance3(); pchFitGlanceWhen(); });
  }
  if (!row.clientWidth) return;
  let fs = 14;
  row.style.removeProperty('--gl3-fs');
  while (row.scrollWidth > row.clientWidth + 0.5 && fs > 12) {
    fs -= 0.5;
    row.style.setProperty('--gl3-fs', fs + 'px');
  }
}
let pchGnFitBound = false;
function pchGnFitUntil() {
  const host = document.getElementById('pch-glance-now');
  if (!host) return;
  if (!pchGnFitBound && typeof ResizeObserver !== 'undefined') {
    pchGnFitBound = true;
    new ResizeObserver(function () { pchGnFitUntil(); }).observe(host);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { pchGnFitUntil(); });
  }
  host.querySelectorAll('.pch-gn-mqbox').forEach(function (box) {
    const el = box.querySelector('.pch-gn-mq');
    if (!el) return;
    const room = box.clientWidth, full = el.offsetWidth;
    if (!room) return;
    const over = full - room;
    if (over > 1) {
      if (box.classList.contains('is-sliding') && box.style.getPropertyValue('--pch-slide') === '-' + Math.ceil(over + 2) + 'px') return;
      box.classList.remove('is-sliding');
      box.style.setProperty('--pch-slide', '-' + Math.ceil(over + 2) + 'px');
      box.style.setProperty('--pch-slide-dur', Math.max(4, 3 + over / 25).toFixed(1) + 's');
      void box.offsetWidth;
      box.classList.add('is-sliding');
    } else {
      box.classList.remove('is-sliding');
    }
  });
}
function pchItemOut(id) {
  return { classList: { toggle: function (cls, on) { pchOutEls(id).forEach(function (el) { el.classList.toggle(cls, on); }); } } };
}

document.addEventListener('touchstart', function () {}, { passive: true });

let pchCalcGeneration = 0, pchCalcRunning = 0;

window.pchRunCalculation = async function pchRunCalculation() {
  const ours = pchBusy.isActive();
  pchCalcRunning++;
  const p = pchRunCalculationInner();
  const gen = pchCalcGeneration;
  let result = false;
  try { result = await p; } finally {
    pchCalcRunning--;
    if (ours && gen === pchCalcGeneration) pchBusy.hide();
  }
  if (result === 'stale') { try { result = await pchRunCalculationInner(); } catch (e) { result = false; } }
  if (typeof window.pchCalOnCalc === 'function') { try { window.pchCalOnCalc(); } catch (e) {} }
  spReapplyScroll();
  if (ours && result === true) { try { pchGpsPopupCount(); } catch (e) { } }
  return result === true;
};

async function pchRunCalculationInner() {
  const myGen = ++pchCalcGeneration;
  document.getElementById('pch-content').style.display = 'block';
  const today = PCH.customDateTime ? new Date(PCH.customDateTime) : new Date();
  pchShowLocationBar();
  try {
    let sunToday, sunTomorrow, sunYesterday;
    try {
      const tzForDate = PCH.tzOffsetMin || 330;
      const tmrw = new Date(today.getTime() + 86400000);
      const yday = new Date(today.getTime() - 86400000);
      const getSun = PCH.customDateTime ? pchSunTimesWithFallback : pchSunTimesLive;
      [sunToday, sunTomorrow, sunYesterday] = await Promise.all([
        getSun(ymdAtOffset(today, tzForDate)),
        getSun(ymdAtOffset(tmrw, tzForDate)),
        getSun(ymdAtOffset(yday, tzForDate)).catch(function () { return null; })
      ]);
    } catch (e) {
      if (myGen === pchCalcGeneration) pchSetStatus('सूर्योदय/सूर्यास्त डेटा प्राप्त करने में त्रुटि। इंटरनेट जाँचें।', true);
      return false;
    }
    if (myGen !== pchCalcGeneration) return 'stale';
    pchBusy.set('calc');
    if (spSplash.active()) {
      await spSplash.painted();
      if (myGen !== pchCalcGeneration) return 'stale';
    }
    if (!sunToday.sunrise || !sunToday.sunset) {
      pchSetStatus('इस स्थान के लिए सूर्योदय/सूर्यास्त डेटा उपलब्ध नहीं है।', true);
      return false;
    }
    const tz = PCH.tzOffsetMin || 330;
    const sunrise = sunToday.sunrise, sunset = sunToday.sunset;
    const nextSunrise = sunTomorrow.sunrise || addMinutes(sunrise, 1440);
    const prevSunset = (sunYesterday && sunYesterday.sunset) || addMinutes(sunset, -1440);

    const jdNow = julianDay(today);
    const { sun, moon } = sunMoonLongitudes(jdNow);
    const tithi = getTithi(sun, moon);
    const nakshatra = getNakshatra(moon, jdNow);
    const yoga = getYoga(sun, moon, jdNow);
    const karana = getKarana(sun, moon);
    const weekdayIdx = new Date(sunrise.getTime() + tz*60000).getUTCDay();

    const moonRS = findMoonRiseSet(localMidnightJD(today, tz), PCH.lat, PCH.lon);

    if (myGen !== pchCalcGeneration) return 'stale';

    const localNow = new Date(today.getTime() + tz*60000);
    function fmtTak(jdEnd, withParens) {
      if (!jdEnd) return '';
      const inner = pchTakText(toDate(jdEnd), today, tz);
      return withParens ? ' <span class="pch-tak" style="font-weight:400 !important;">(' + inner + ')</span>' : ' ' + inner;
    }

    function pchSafeSection(label, elId, fn) {
      try {
        fn();
      } catch (err) {
        console.error('Panchang section failed [' + label + ']:', err);
        const el = typeof elId === 'string' ? document.getElementById(elId) : null;
        if (el) el.innerHTML = '<div style="padding:8px 2px; color:var(--ink-soft); font-size:12.5px;">डेटा लोड नहीं हो सका</div>';
      }
    }

    const ends = {};
    let kaalNow = [];
    let dayWins = [];

    pchSafeSection('tatva-samvat-ritu-masa', null, function () {
      let samvatYear;
      try { samvatYear = vikramSamvatAt(jdNow); } catch (e) { samvatYear = vikramSamvat(today); }
      const samvatTak = fmtTak(findNextTransitionSlow(jdNow, vikramSamvatAt, 400, SLOW_COARSE), true);
      pchOut('pch-tatva-samvat').innerHTML = 'वर्ष ' + samvatYear + samvatTak;
      const glSamvat = document.getElementById('pch-glance-samvat'); if (glSamvat) glSamvat.textContent = samvatYear;
      pchOut('pch-shaka-samvat').innerHTML = 'वर्ष ' + (samvatYear - 135) + samvatTak;
      pchOut('pch-kali-samvat').innerHTML = 'वर्ष ' + (samvatYear + 3044) + samvatTak;
      pchOut('pch-veer-samvat').innerHTML = 'वर्ष ' + (samvatYear + 470) + samvatTak;
      pchOut('pch-buddha-samvat').innerHTML = 'वर्ष ' + (samvatYear + 487) + samvatTak;
      const rituEndJD = findRituTransitionJD(jdNow);
      pchOut('pch-ritu').innerHTML = getDrikRitu(jdNow) +
        fmtTak(rituEndJD, true);
      const ayanEndJD = findNextTransitionSlow(jdNow, ayanIndexAt, 200, SLOW_COARSE);
      pchOut('pch-ayan').innerHTML = getAyan(jdNow) +
        fmtTak(ayanEndJD, true);
      const masaEndJD = findNextTransitionSlow(jdNow, purnimantMasaIndexAt, 40, SLOW_COARSE);
      pchOut('pch-purnimant-masa').innerHTML = getPurnimantMasa(jdNow, tithi.index) + fmtTak(masaEndJD, true);
      pchOut('pch-paksha').innerHTML = tithi.paksha + fmtTak(findNextTransitionSlow(jdNow, function (jd) { return tithiIndexAt(jd) >= 15 ? 1 : 0; }, 20, SLOW_COARSE), true);
      pchOut('pch-disha-shool').textContent = getDishaShool(weekdayIdx);
    });

    pchSafeSection('tithi-nakshatra-yoga-karana', null, function () {
      const tithiEndJD = findNextTransition(jdNow, tithiIndexAt);
      const nakshatraEndJD = findNextTransition(jdNow, nakshatraIndexAt);
      const yogaEndJD = findNextTransition(jdNow, yogaIndexAt);
      const karanaEndJD = findNextTransition(jdNow, karanaIndexAt);
      ends.tithi = tithiEndJD; ends.nak = nakshatraEndJD; ends.yoga = yogaEndJD; ends.karana = karanaEndJD;
      pchOut('pch-tithi').innerHTML = tithi.name + fmtTak(tithiEndJD, true);
      const glTak = document.getElementById('pch-glance-tithi-tak');
      if (glTak) glTak.textContent = tithiEndJD ? pchTakText(toDate(tithiEndJD), today, tz) : '';
      pchOut('pch-nakshatra').innerHTML = nakshatra + fmtTak(nakshatraEndJD, true);
      pchOut('pch-yoga').innerHTML = yoga + fmtTak(yogaEndJD, true);
      pchOut('pch-karana').innerHTML = karana + fmtTak(karanaEndJD, true);
    });

    pchSafeSection('rashi-balam', null, function () {
      const chandraRashiEndJD = findNextTransitionSlow(jdNow, chandraRashiIndexAt, 5);
      const suryaRashiEndJD = findNextTransitionSlow(jdNow, suryaRashiIndexAt, 35, SLOW_COARSE);
      ends.chandra = chandraRashiEndJD; ends.surya = suryaRashiEndJD;
      pchOut('pch-chandra-rashi').innerHTML = getChandraRashi(moon, jdNow) + fmtTak(chandraRashiEndJD, true);
      pchOut('pch-surya-rashi').innerHTML = getSuryaRashi(sun, jdNow) + fmtTak(suryaRashiEndJD, true);
      pchRenderBalam(chandraRashiIndexAt(jdNow), nakshatraIndexAt(jdNow), fmtTak(chandraRashiEndJD, true), fmtTak(ends.nak, true));

      const occursOnDay = function (fn) {
        const d0 = localMidnightJD(today, tz), d1 = d0 + 1;
        if (fn(d0) === 1) return true;
        const t = findNextTransitionSlow(d0, fn, 2);
        return !!t && t < d1;
      };
      const notNowText = function (name, fn) { return (occursOnDay(fn) ? 'अभी ' : 'आज ') + name + ' नहीं है'; };

      (function () {
        const isPanchakIdx = function (jd) { const r = chandraRashiIndexAt(jd); return (r === 10 || r === 11) ? 1 : 0; };
        const panchakEl = pchOut('pch-panchak');
        const panchakItem = pchItemOut('pch-panchak-item');
        if (!panchakEl) return;
        const active = isPanchakIdx(jdNow) === 1;
        panchakEl.innerHTML = (active ? 'आज पंचक है' : notNowText('पंचक', isPanchakIdx)) + fmtTak(findNextTransitionSlow(jdNow, isPanchakIdx, 40), true);
        if (panchakItem) {
          panchakItem.classList.toggle('pch-bad', active);
          panchakItem.classList.toggle('pch-good', !active);
        }
      })();

      (function () {
        const el = pchOut('pch-vinchudo');
        const item = pchItemOut('pch-vinchudo-item');
        if (!el) return;
        const isVinchudoIdx = function (jd) { return chandraRashiIndexAt(jd) === 7 ? 1 : 0; };
        const active = isVinchudoIdx(jdNow) === 1;
        el.innerHTML = (active ? 'आज विंचुडो है' : notNowText('विंचुडो', isVinchudoIdx)) + fmtTak(findNextTransitionSlow(jdNow, isVinchudoIdx, 40), true);
        if (item) {
          item.classList.toggle('pch-bad', active);
          item.classList.toggle('pch-good', !active);
        }
      })();
    });

    pchSafeSection('date-sun-moon-summary', null, function () {
      document.getElementById('pch-sunrise-summary').textContent = fmtTime(sunrise, tz);
      document.getElementById('pch-moonrise-summary').textContent = moonRS.riseJD ? fmtTime(toDate(moonRS.riseJD), tz) : 'N/A';
      pchMoonAfterCalc(moonRS.riseJD, tz, jdNow);
      document.getElementById('pch-sunset-summary').textContent = fmtTime(sunset, tz);
      pchPaintMoon(jdNow, PCH.lat, PCH.lon);
    });

    pchSafeSection('muhurat', 'pch-muhurt-grid', function () {
      const rahu = kaalWindow(sunrise, sunset, weekdayIdx, RAHU_SLOT);
      const yama = kaalWindow(sunrise, sunset, weekdayIdx, YAMA_SLOT);
      const gulika = kaalWindow(sunrise, sunset, weekdayIdx, GULIKA_SLOT);
      const abhijit = abhijitWindow(sunrise, sunset);
      const brahma = brahmaMuhurtWindow(sunrise);
      const localMidnightUTC = new Date(Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), localNow.getUTCDate()) - tz * 60000);
      const jdMidnightUTC = julianDay(localMidnightUTC);
      const bhadra = findBhadraKaalToday(jdMidnightUTC);

      const muhurtList = [
        { label: 'ब्रह्म मुहूर्त', cls: 'pch-good', start: brahma.start, end: brahma.end },
        { label: 'राहु काल',       cls: 'pch-bad',  start: rahu.start,   end: rahu.end },
        { label: 'यमगंड',        cls: 'pch-bad',  start: yama.start,   end: yama.end },
        { label: 'गुलिक काल',      cls: 'pch-bad',  start: gulika.start, end: gulika.end },
        { label: 'अभिजित मुहूर्त', cls: 'pch-good', start: abhijit.start, end: abhijit.end },
        { label: 'भद्रा काल', cls: 'pch-bad',
          start: bhadra ? bhadra.start : null, end: bhadra ? bhadra.end : null }
      ];
      const vy = getVaraYogas(sunrise, nextSunrise, weekdayIdx);
      // सर्वार्थ सिद्धि व अमृत सिद्धि योग अभी बंद हैं (astro.js में SP_VARA_SIDDHI_ON देखें)
      if (vy.pushya) muhurtList.push({ label: vy.pushyaLabel, cls: 'pch-good', start: vy.pushya.start, end: vy.pushya.end });
      muhurtList.sort((a, b) => {
        if (!a.start && !b.start) return 0;
        if (!a.start) return 1;
        if (!b.start) return -1;
        return a.start - b.start;
      });
      dayWins = muhurtList;
      kaalNow = muhurtList.filter(m => m.start && today >= m.start && today < m.end)
        .map(m => ({ label: m.label, cls: m.cls, start: m.start, end: m.end }));
      pchKaalBounds = [];
      muhurtList.forEach(function (m) { if (m.start) pchKaalBounds.push(m.start.getTime(), m.end.getTime()); });
      const baseDay = pchLocalDayNo(sunrise, tz);
      spSetHTML(document.getElementById('pch-muhurt-grid'), muhurtList.map(function (m) {
        const live = !!(m.start && today >= m.start && today < m.end);
        return '<div class="pch-item ' + m.cls + (live ? ' is-live' : '') + '"><div class="pch-label">' + m.label + (live ? pchLivePill('अभी', m.cls === 'pch-good' ? 'good' : 'bad') : '') + '</div><div class="pch-value">' +
          (m.start ? (fmtTime(m.start, tz) + (pchLocalDayNo(m.start, tz) > baseDay ? ' (कल)' : '') + ' – ' + fmtTime(m.end, tz) + (pchLocalDayNo(m.end, tz) > baseDay ? ' (कल)' : '')) : 'आज नहीं') +
          '</div>' + (m.notes && m.notes.length ? '<div class="pch-muhurt-note">' + m.notes.map(function (n) { return '⚠️ ' + n; }).join('<br>') + '</div>' : '') + '</div>';
      }).join(''));
    });

    pchSafeSection('choghadiya', 'pch-choghadiya-list', function () {
      pchLastChogh = buildChoghadiya(sunrise, sunset, nextSunrise, weekdayIdx, prevSunset);
      pchChoghBaseYmd = ymdAtOffset(today, tz);
      pchRenderChoghadiya();
      pchChoghAfterCalc();
      pchRenderChoghadiyaFull();
    });

    pchSafeSection('hora', 'pch-hora-list', function () {
      pchLastHora = buildHora(sunrise, sunset, nextSunrise, weekdayIdx, prevSunset);
      pchHoraBaseYmd = ymdAtOffset(today, tz);
      pchRenderHora();
      pchHoraAfterCalc();
      pchRenderHoraFull();
    });

    pchSafeSection('muhurt-dates', 'pch-muhurt-dates-list', function () {
      pchRenderMuhurtDates(ymdAtOffset(today, tz));
    });

    if (myGen === pchCalcGeneration) {
      const vratKey = [tz, PCH.lat, PCH.lon, PCH.state, ymdAtOffset(today, tz)].join('|');
      if (vratKey !== pchVratRenderedKey) {
        pchSafeSection('vrat-holidays', 'pch-vrat-list', function () {
          pchRenderVratTyohar();
          pchRenderHolidays();
          pchVratRenderedKey = vratKey;
        });
      }
      pchSafeSection('glance', 'pch-glance-now', function () {
        pchRenderGlance({ now: today, tz: tz, wins: dayWins, ymd: ymdAtOffset(today, tz) });
      });
    }

    if (myGen === pchCalcGeneration) {
      try {
        const bs = pchKaalBounds.slice();
        ['tithi', 'nak', 'yoga', 'karana', 'chandra', 'surya'].forEach(function (k) { if (ends[k]) bs.push(toDate(ends[k]).getTime()); });
        if (pchLastChogh) pchChoghAll().forEach(function (r) { bs.push(r.start.getTime(), r.end.getTime()); });
        if (pchLastHora) pchHoraAll().forEach(function (r) { bs.push(r.start.getTime(), r.end.getTime()); });
        pchScheduleTransition(bs);
      } catch (schedErr) { console.warn('Transition timer failed:', schedErr); }
      try {
        const allCh = pchLastChogh ? pchChoghAll() : [];
        const ci = allCh.length ? pchChoghNowIndex(allCh) : -1;
        const allHr = pchLastHora ? pchHoraAll() : [];
        const hi = allHr.length ? pchHoraNowIndex(allHr) : -1;
        pchToastCheck({
          ctx: PCH.lat + '|' + PCH.lon + '|' + tz,
          live: !PCH.customDateTime || !!pchCal.followNow,
          now: today, tz: tz,
          tithi: { id: tithi.index, name: tithi.name, paksha: tithi.paksha, end: ends.tithi },
          nak: { id: nakshatraIndexAt(jdNow), name: nakshatra, end: ends.nak },
          yoga: { id: yogaIndexAt(jdNow), name: yoga, end: ends.yoga },
          karana: { id: karanaIndexAt(jdNow), name: karana, end: ends.karana },
          chandra: { id: chandraRashiIndexAt(jdNow), name: getChandraRashi(moon, jdNow), end: ends.chandra },
          surya: { id: suryaRashiIndexAt(jdNow), name: getSuryaRashi(sun, jdNow), end: ends.surya },
          chogh: ci >= 0 ? allCh[ci] : null,
          hora: hi >= 0 ? allHr[hi] : null,
          kaal: kaalNow
        });
      } catch (toastErr) { console.warn('Change toast failed:', toastErr); }
      try { rmCheckDue(); } catch (rmErr1) { console.warn('Reminder toast failed:', rmErr1); }
    }

    return myGen === pchCalcGeneration ? true : 'stale';
  } catch (err) {
    console.error('Panchang calculation error:', err);
    if (myGen === pchCalcGeneration) {
      pchSetStatus('गणना में त्रुटि हुई। कृपया पुनः प्रयास करें। (' + (err && err.message ? err.message : 'unknown error') + ')', true);
    }
    return false;
  }
}

const ELD_PAGE_ID = 'page-element-detail';
const ELD_EPS = 1e-4;
const ELD_PAKSHA = ['शुक्ल पक्ष', 'कृष्ण पक्ष'];
const ELD_HOUSE_SUFFIX = 'वाँ भाव';

let eldKey = null;
let eldTL = null;
let eldTimer = null;
let eldScrollY = 0;
let eldReturnPage = 'page-fullpanchang';
let eldBirth = null;

function eldBalamHouse(rashiIdx) { return balamHouse(rashiIdx, eldBirth.rashiIdx); }
function eldTaraIdx(nakIdx) { return taraIndex(nakIdx, eldBirth.nakshatraIdx); }

const ELD_SPECS = {
  tithi: {
    label: 'तिथि', fem: true, idxFn: tithiIndexAt, step: 0.5, maxDays: 3,
    desc: 'चंद्र और सूर्य के बीच हर 12° के अंतर पर तिथि बदलती है — कुल 30 तिथियाँ',
    name: i => TITHI_NAMES[i],
    sub: i => ELD_PAKSHA[i < 15 ? 0 : 1] + ' · ' + ((i % 15) + 1) + ' / 15'
  },
  nakshatra: {
    label: 'नक्षत्र', idxFn: nakshatraIndexAt, step: 0.5, maxDays: 3,
    desc: 'नक्षत्र आकाश में चंद्रमा के मार्ग को 13°20′ के 27 बराबर खंडों में बाँटने वाले तारा-समूह हैं।',
    name: i => NAKSHATRA_NAMES[i],
    sub: i => 'नक्षत्र ' + (i + 1) + ' / 27'
  },
  yoga: {
    label: 'योग', idxFn: yogaIndexAt, step: 0.5, maxDays: 3,
    desc: 'योग सूर्य और चंद्रमा के निरयन देशांतरों को जोड़कर निकाला जाता है। इस योगफल के हर 13°20′ बढ़ने पर एक योग पूर्ण होता है; इस प्रकार कुल 27 योग हैं।',
    name: i => YOGA_NAMES[i],
    sub: i => 'योग ' + (i + 1) + ' / 27'
  },
  karana: {
    label: 'करण', idxFn: karanaIndexAt, step: 0.25, maxDays: 2,
    desc: 'एक तिथि का आधा भाग, अर्थात चंद्र-सूर्य के बीच 6° का अंतर, एक करण होता है। एक चांद्र मास में 60 करण-खंड होते हैं।',
    name: karanaName,
    sub: i => isVishtiKaranaIdx(i) ? 'भद्रा काल — अशुभ' : 'करण-खंड ' + (i + 1) + ' / 60',
    tone: i => isVishtiKaranaIdx(i) ? 'bad' : ''
  },
  chandra: {
    label: 'चंद्र राशि', fem: true, idxFn: chandraRashiIndexAt, step: 0.5, maxDays: 5,
    desc: 'जन्म के समय चंद्रमा जिस राशि में होता है, वह व्यक्ति की जन्म राशि या चंद्र राशि कहलाती है। चंद्रमा लगभग सवा दो दिन में एक राशि पार करता है।',
    name: i => RASHI_NAMES[i],
    sub: i => 'राशि ' + (i + 1) + ' / 12'
  },
  surya: {
    label: 'सूर्य राशि', fem: true, idxFn: suryaRashiIndexAt, step: 1, maxDays: 35,
    desc: 'जन्म के समय सूर्य जिस राशि में स्थित होता है, वह व्यक्ति की सूर्य राशि (Sun Sign) कहलाती है। सूर्य लगभग एक माह में एक राशि बदलता है, जिसे संक्रांति कहते हैं।',
    name: i => RASHI_NAMES[i],
    sub: i => 'राशि ' + (i + 1) + ' / 12'
  },
  masa: {
    label: 'पूर्णिमांत मास', idxFn: purnimantMasaIndexAt, step: 1, maxDays: 35,
    desc: 'पूर्णिमांत पद्धति में मास एक पूर्णिमा के अगले दिन से अगली पूर्णिमा तक गिना जाता है। उत्तर भारत में यही पद्धति प्रचलित है।',
    name: i => MASA_NAMES[i],
    sub: () => 'पूर्णिमांत मास'
  },
  paksha: {
    label: 'पक्ष', idxFn: jd => (tithiIndexAt(jd) >= 15 ? 1 : 0), step: 1, maxDays: 20,
    desc: 'चांद्र मास के दो भाग होते हैं, जिन्हें पक्ष कहते हैं। अमावस्या के बाद चंद्रमा बढ़ता है तो शुक्ल पक्ष और पूर्णिमा के बाद चंद्रमा घटता है तो कृष्ण पक्ष होता है।',
    name: i => ELD_PAKSHA[i],
    sub: () => '15 तिथियाँ'
  },
  ritu: {
    label: 'ऋतु', fem: true, idxFn: drikRituIndexAt, step: 1, maxDays: 66,
    desc: 'दो-दो मास की कुल छह ऋतुएँ होती हैं — वसंत, ग्रीष्म, वर्षा, शरद, हेमंत और शिशिर। सूर्य के सायन देशांतर में हर 60° पर ऋतु बदलती है।',
    name: i => RITU_NAMES[i],
    sub: i => 'ऋतु ' + (i + 1) + ' / 6'
  },
  ayan: {
    label: 'अयन', idxFn: ayanIndexAt, step: 5, maxDays: 200,
    desc: 'सूर्य के सायन देशांतर के 90° और 270° पर अयन परिवर्तन होता है। मकर संक्रांति से कर्क संक्रांति तक उत्तरायण और उसके पश्चात दक्षिणायन होता है।',
    name: i => (i === 1 ? 'दक्षिणायन' : 'उत्तरायण'),
    sub: i => (i === 1 ? 'कर्क संक्रांति से मकर संक्रांति तक' : 'मकर संक्रांति से कर्क संक्रांति तक')
  },
  samvat: {
    label: 'विक्रम संवत', idxFn: vikramSamvatAt, step: 15, maxDays: 400,
    desc: 'विक्रम संवत हिंदू पंचांग का प्रचलित संवत है, जिसका नया वर्ष चैत्र शुक्ल प्रतिपदा से आरंभ होता है। यह ईसवी सन् से लगभग 56-57 वर्ष आगे चलता है।',
    name: i => 'विक्रम संवत ' + i,
    cap: i => 'संवत ' + i,
    sub: () => 'चैत्र शुक्ल प्रतिपदा से फाल्गुन अमावस्या तक'
  },
  panchak: {
    label: 'पंचक', idxFn: function (jd) { const r = chandraRashiIndexAt(jd); return (r === 10 || r === 11) ? 1 : 0; },
    step: 0.5, maxDays: 40,
    desc: 'चंद्रमा के कुंभ और मीन राशि में रहने की अवधि, अर्थात धनिष्ठा के उत्तरार्ध से रेवती नक्षत्र तक, पंचक कहलाती है। इस अवधि में शुभ कार्य टाले जाते हैं।',
    name: i => (i ? 'पंचक काल — अशुभ' : 'पंचक नहीं'),
    cap: i => (i ? 'पंचक' : 'पंचक-मुक्त काल'),
    sub: i => (i ? 'चंद्रमा कुंभ / मीन राशि में' : 'चंद्रमा कुंभ-मीन के बाहर'),
    tone: i => (i ? 'bad' : 'good')
  },
  vinchudo: {
    label: 'विंचुडो', idxFn: function (jd) { return chandraRashiIndexAt(jd) === 7 ? 1 : 0; },
    step: 0.5, maxDays: 40,
    desc: 'चंद्रमा के वृश्चिक राशि में रहने की अवधि विंचुडो कहलाती है। गुजरात और राजस्थान में इसे शुभ कार्यों के लिए अनुकूल नहीं माना जाता।',
    name: i => (i ? 'विंचुडो काल — अशुभ' : 'विंचुडो नहीं'),
    cap: i => (i ? 'विंचुडो' : 'विंचुडो-मुक्त काल'),
    sub: i => (i ? 'चंद्रमा वृश्चिक राशि में' : 'चंद्रमा वृश्चिक राशि के बाहर'),
    tone: i => (i ? 'bad' : 'good')
  },
  chandrabal: {
    label: 'चंद्रबल', needsBirth: true, idxFn: chandraRashiIndexAt, step: 0.5, maxDays: 5,
    desc: 'आपकी जन्म राशि से गिना गया चंद्रमा का भाव चंद्रबल कहलाता है। 1, 3, 6, 7, 10 और 11वें भाव में चंद्रमा को अनुकूल माना जाता है।',
    name: i => isGoodHouse(eldBalamHouse(i)) ? 'शुभ' : 'अशुभ',
    cap: i => RASHI_NAMES[i] + ' राशि',
    sub: i => 'चंद्र राशि ' + RASHI_NAMES[i] + ' · ' + eldBalamHouse(i) + ELD_HOUSE_SUFFIX,
    tone: i => isGoodHouse(eldBalamHouse(i)) ? 'good' : 'bad'
  },
  tarabal: {
    label: 'ताराबल', needsBirth: true, idxFn: nakshatraIndexAt, step: 0.5, maxDays: 3,
    desc: 'ताराबल जन्म-नक्षत्र से गोचर चंद्र-नक्षत्र तक की गिनती से निकलता है। 27 नक्षत्र 9 ताराओं (जन्म, संपत, विपत, क्षेम, प्रत्यरि, साधक, वध, मित्र, परम मित्र) में बँटते हैं।',
    name: i => TARA_NAMES[eldTaraIdx(i)] + ' (' + (TARA_GOOD[eldTaraIdx(i)] ? 'शुभ' : 'अशुभ') + ')',
    cap: i => NAKSHATRA_NAMES[i] + ' नक्षत्र',
    sub: i => 'नक्षत्र ' + NAKSHATRA_NAMES[i],
    tone: i => TARA_GOOD[eldTaraIdx(i)] ? 'good' : 'bad'
  }
};

function eldFindBoundary(jd, fn, dir, step, maxDays) {
  const startIdx = fn(jd);
  const n = Math.ceil(maxDays / step);
  const rounds = Math.max(1, Math.ceil(Math.log2(step / 1e-6)));
  let prev = jd;
  for (let i = 1; i <= n; i++) {
    const cur = jd + dir * step * i;
    if (fn(cur) !== startIdx) {
      let a = dir > 0 ? prev : cur;
      let b = dir > 0 ? cur : prev;
      for (let k = 0; k < rounds; k++) {
        const mid = (a + b) / 2;
        const same = fn(mid) === startIdx;
        if (dir > 0) { if (same) a = mid; else b = mid; }
        else         { if (same) b = mid; else a = mid; }
      }
      return b;
    }
    prev = cur;
  }
  return null;
}

const eldCache = {};
function eldTimeline(spec, jdNow) {
  const ck = eldKey + (spec.needsBirth ? ':' + eldBirth.rashiIdx + '.' + eldBirth.nakshatraIdx : '');
  const hit = eldCache[ck];
  if (hit && hit.cur.start != null && hit.cur.end != null && jdNow >= hit.cur.start && jdNow < hit.cur.end) return hit;
  const tl = eldBuild(spec, jdNow);
  if (tl.cur.start != null && tl.cur.end != null) eldCache[ck] = tl;
  return tl;
}

function eldBuild(spec, jdNow) {
  const fn = spec.idxFn, st = spec.step, mx = spec.maxDays;
  const curStart = eldFindBoundary(jdNow, fn, -1, st, mx);
  const curEnd   = eldFindBoundary(jdNow, fn, +1, st, mx);
  let prev = null, next = null;
  if (curStart != null) {
    const j = curStart - ELD_EPS;
    prev = { idx: fn(j), start: eldFindBoundary(j, fn, -1, st, mx), end: curStart };
  }
  if (curEnd != null) {
    const j = curEnd + ELD_EPS;
    next = { idx: fn(j), start: curEnd, end: eldFindBoundary(j, fn, +1, st, mx) };
  }
  return { prev: prev, cur: { idx: fn(jdNow), start: curStart, end: curEnd }, next: next };
}

function eldNow() { return PCH.customDateTime ? new Date(PCH.customDateTime) : new Date(); }
function eldLocal(date) { return new Date(date.getTime() + (PCH.tzOffsetMin || 330) * 60000); }
function eldDateLine(date, nowDate) {
  const l = eldLocal(date), n = eldLocal(nowDate);
  let s = l.getUTCDate() + ' ' + MONTH_NAMES_HI[l.getUTCMonth()];
  if (l.getUTCFullYear() !== n.getUTCFullYear()) s += ' ' + l.getUTCFullYear();
  s += ', ' + WEEKDAY_NAMES[l.getUTCDay()];
  const sameDay = l.getUTCFullYear() === n.getUTCFullYear() && l.getUTCMonth() === n.getUTCMonth() && l.getUTCDate() === n.getUTCDate();
  return (sameDay ? 'आज · ' : '') + s;
}
function eldDur(days) {
  const m = Math.max(0, Math.round(days * 1440));
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60), mi = m % 60;
  const parts = [];
  if (d) parts.push(d + ' दिन');
  if (h) parts.push(h + ' घंटे');
  if (mi && !d) parts.push(mi + ' मिनट');
  return parts.length ? parts.join(' ') : '0 मिनट';
}

let eldRefs = null;

function eldRender() {
  try {
    eldRenderUnsafe();
  } catch (err) {
    console.error('Element timeline failed [' + eldKey + ']:', err);
    eldTL = null; eldRefs = null;
    const host = document.getElementById('eld-timeline');
    if (host) {
      host.innerHTML = '<div class="eld-error" role="alert"><div>समय-रेखा तैयार नहीं हो सकी।</div>'
        + '<button type="button" onclick="pchRetryElementDetail()">पुनः प्रयास करें</button></div>';
    }
  }
}
window.pchRetryElementDetail = function () { if (eldIsOpen()) eldRender(); };

function eldRenderUnsafe() {
  const spec = ELD_SPECS[eldKey];
  const host = document.getElementById('eld-timeline');
  if (!spec || !host) return;
  const nowDate = eldNow(), jdNow = julianDay(nowDate);
  if (!Number.isFinite(jdNow)) throw new Error('invalid current time');
  const tz = PCH.tzOffsetMin || 330;
  const tl = eldTimeline(spec, jdNow);
  eldTL = tl;

  const cap = i => (spec.cap ? spec.cap(i) : spec.name(i));
  const adj = { past: spec.fem ? 'पिछली ' : 'पिछला ', current: 'वर्तमान ', future: 'आगामी ' };
  const rows = [];

  function boundary(jdB, caption, fallbackPast) {
    const isPast = jdB != null ? jdB <= jdNow : fallbackPast;
    let when = '<span class="eld-ts">—</span>';
    if (jdB != null) {
      const d = toDate(jdB);
      when = '<span class="eld-ts">' + fmtTime(d, tz) + '</span><span class="eld-date">' + eldDateLine(d, nowDate) + '</span>';
    }
    return function (extra) {
      return '<div class="eld-row eld-boundary ' + extra + '">'
        + '<div class="eld-rail"><span class="eld-line' + (isPast ? '' : ' is-future') + '"></span><span class="eld-dot' + (isPast ? ' is-past' : '') + '"></span></div>'
        + '<div class="eld-bcontent"><div class="eld-when">' + when + '</div><div class="eld-cap">' + caption + '</div></div></div>';
    };
  }

  function segment(kind, item) {
    const tone = spec.tone ? spec.tone(item.idx) : '';
    const hasRange = item.start != null && item.end != null;
    let rail;
    if (kind === 'current' && hasRange) {
      rail = '<div class="eld-rail" id="eld-rail-cur"><span class="eld-line is-track"><span class="eld-line-fill"></span></span><span class="eld-now" aria-hidden="true"></span></div>';
    } else {
      rail = '<div class="eld-rail"><span class="eld-line' + (kind === 'future' ? ' is-future' : '') + '"></span></div>';
    }
    let inner = '<div class="eld-tag">' + (kind === 'current' ? '<span class="eld-live-dot"></span>' : '') + adj[kind] + spec.label + '</div>'
      + '<div class="eld-name' + (tone ? ' ' + tone : '') + '">' + spec.name(item.idx) + '</div>'
      + '<div class="eld-sub">' + spec.sub(item.idx) + '</div>';
    if (kind === 'current' && hasRange) {
      inner += '<div class="eld-bar"><span class="eld-bar-fill" id="eld-bar-fill"></span></div>'
        + '<div class="eld-prog-meta">'
        + '<span>बीता <b id="eld-elapsed">—</b></span>'
        + '<span class="eld-pct" id="eld-pct">0%</span>'
        + '<span>शेष <b id="eld-remain">—</b></span></div>';
    }
    if (hasRange) inner += '<div class="eld-dur">कुल अवधि: ' + eldDur(item.end - item.start) + '</div>';
    return function () {
      return '<div class="eld-row eld-seg eld-seg--' + kind + '">' + rail
        + '<div class="eld-seg-card' + (tone ? ' ' + tone : '') + '">' + inner + '</div></div>';
    };
  }

  const p = tl.prev, c = tl.cur, n = tl.next;
  if (p) {
    rows.push(boundary(p.start, cap(p.idx) + ' प्रारंभ', true));
    rows.push(segment('past', p));
  }
  rows.push(boundary(c.start,
    (p ? cap(p.idx) + ' समाप्त · ' : '') + cap(c.idx) + ' प्रारंभ', true));
  rows.push(segment('current', c));
  rows.push(boundary(c.end,
    cap(c.idx) + ' समाप्त' + (n ? ' · ' + cap(n.idx) + ' प्रारंभ' : ''), false));
  if (n) {
    rows.push(segment('future', n));
    rows.push(boundary(n.end, cap(n.idx) + ' समाप्त', false));
  }

  host.innerHTML = rows.map(function (r, i) {
    const extra = (i === 0 ? 'eld-first' : '') + (i === rows.length - 1 ? ' eld-last' : '');
    return r(extra.trim());
  }).join('');

  const noteEl = document.getElementById('eld-note');
  if (noteEl) {
    noteEl.textContent = 'Note: ' + spec.label + ' की गणना आपके द्वारा चुने गए स्थान, समय व दिनांक के आधार पर की गई है।';
  }
  eldRefs = {
    clock: document.getElementById('eld-now-clock'),
    bar: document.getElementById('eld-bar-fill'),
    pct: document.getElementById('eld-pct'),
    elapsed: document.getElementById('eld-elapsed'),
    remain: document.getElementById('eld-remain'),
    rail: document.getElementById('eld-rail-cur')
  };
  eldUpdateLive(jdNow);
}

function eldUpdateLive(jdNow) {
  const R = eldRefs;
  if (!R) return;
  const tz = PCH.tzOffsetMin || 330;
  if (R.clock) R.clock.textContent = (PCH.customDateTime ? 'चयनित समय: ' : 'अभी: ') + fmtTime(eldNow(), tz);
  const c = eldTL && eldTL.cur;
  if (!c || c.start == null || c.end == null) return;
  const total = c.end - c.start;
  const p = total > 0 ? Math.min(1, Math.max(0, (jdNow - c.start) / total)) : 0;
  if (R.bar) R.bar.style.width = (p * 100).toFixed(2) + '%';
  if (R.pct) R.pct.textContent = (p * 100).toFixed(1) + '%';
  if (R.elapsed) R.elapsed.textContent = eldDur(Math.max(0, jdNow - c.start));
  if (R.remain) R.remain.textContent = eldDur(Math.max(0, c.end - jdNow));
  if (R.rail) R.rail.style.setProperty('--p', p.toFixed(4));
}

function eldTick() {
  const page = document.getElementById(ELD_PAGE_ID);
  if (!page || page.style.display === 'none') { eldStopTimer(); return; }
  const jdNow = julianDay(eldNow());
  if (!Number.isFinite(jdNow)) return;
  if (eldTL && eldTL.cur.end != null && jdNow >= eldTL.cur.end) { eldRender(); return; }
  eldUpdateLive(jdNow);
}
function eldStopTimer() { if (eldTimer) { clearInterval(eldTimer); eldTimer = null; } }
function eldStartTimer() { eldStopTimer(); if (!document.hidden) eldTimer = setInterval(eldTick, 10000); }

const ELD_INFO = {
};
function eldRenderInfo(key, spec) {
  const box = document.getElementById('eld-info'), txt = ELD_INFO[key];
  if (!box) return;
  if (!txt) { box.hidden = true; return; }
  document.getElementById('eld-info-title').textContent = spec.label + ' क्या है?';
  document.getElementById('eld-info-text').textContent = txt;
  box.hidden = false;
}

window.pchOpenElementDetail = function (key) {
  const spec = ELD_SPECS[key];
  if (!spec || PCH.lat === null) return;
  if (eldIsOpen()) return;
  if (spec.needsBirth) {
    const birth = pchGetBirthDetails();
    let idx = null;
    try { idx = birth ? pchBirthIndices(birth.birthDate, birth.birthTime, birth.tz) : null; } catch (e) { idx = null; }
    if (!idx) { window.openBirthSheet('balam'); return; }
    eldBirth = idx;
  }
  eldKey = key;
  eldScrollY = window.pageYOffset || 0;
  const fpEl = document.getElementById('page-fullpanchang');
  eldReturnPage = (fpEl && fpEl.style.display !== 'none') ? 'page-fullpanchang' : 'page-panchang';
  document.getElementById('eld-title').textContent = spec.label;
  if (window.spSetEldArt) window.spSetEldArt(key);
  document.getElementById('eld-sub').textContent = spec.desc;
  document.getElementById('eld-section-title').textContent = 'समय-रेखा';
  eldRenderInfo(key, spec);
  showSecondaryPage(ELD_PAGE_ID);
  eldRender();
  eldStartTimer();
  spHistoryPushOver(ELD_PAGE_ID, eldReturnPage, { pchEld: 1 });
};

function eldClose() {
  eldStopTimer();
  eldTL = null;
  showSecondaryPage(eldReturnPage);
  spRestoreScroll(eldScrollY);
}
window.pchCloseElementDetail = function () {
  if (!eldIsOpen()) return;
  const own = !!(history.state && history.state.pchEld);
  eldClose();
  if (own) spBackToUnder();
};

function eldIsOpen() {
  const el = document.getElementById(ELD_PAGE_ID);
  return !!el && el.style.display !== 'none';
}

(function eldInit() {
  function open(item) { window.pchOpenElementDetail(item.getAttribute('data-eld')); }
  document.addEventListener('click', function (e) {
    const item = e.target.closest && e.target.closest('.pch-item[data-eld]');
    if (!item || e.target.closest('a')) return;
    open(item);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && eldIsOpen()) { window.pchCloseElementDetail(); return; }
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const item = e.target.closest && e.target.closest('.pch-item[data-eld]');
    if (item && e.target === item) { e.preventDefault(); open(item); }
  });
  window.addEventListener('popstate', function () {
    if (spPopping) return;
    if (eldIsOpen() && !(history.state && history.state.pchEld)) eldClose();
  });
  document.addEventListener('visibilitychange', function () {
    if (!eldIsOpen()) return;
    if (document.hidden) eldStopTimer();
    else { eldTick(); eldStartTimer(); }
  });
})();
