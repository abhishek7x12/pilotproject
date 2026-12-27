/* Simple Panchang — मेरे रिमाइंडर्स
 * श्राद्ध/बरसी, व्रत-त्योहार/छुट्टी (reminder-search.js), किसी भी तिथि और किसी तारीख़ के रिमाइंडर। डेटा सिर्फ़ इसी फ़ोन में (localStorage: pch_reminders_v1)।
 *  - श्राद्ध और बरसी: अपराह्न में रहने वाली तिथि से दिन। बाकी तिथि: सूर्योदय की तिथि से।
 *  - उसी दिन का समय सूर्योदय से पहले कभी नहीं (RM_CFG)।
 *  - ऐप बंद हो तो याद फ़ोन का कैलेंडर दिलाता है (.ics या Google Calendar)। ऐप खुली हो तो toast।
 *  - ये निजी हैं: शेयर कार्ड, कॉपी या स्कोर में नहीं जाते।
 * यह फ़ाइल tyohar.js के बाद और ui.js से पहले लोड होनी चाहिए।
 */
const RM_KEY = 'pch_reminders_v1', RM_FIRED_KEY = 'pch_reminders_fired_v1';
// बदलने वाली सारी default बातें यहीं
const RM_CFG = { morning: '07:00', afterSunriseMin: 15, evening: '19:00', purnima: 'purnima', maxAlerts: 6, maxDaysBefore: 60, listMax: 3, cardMax: 2, calYears: 3 };
const RM_WHO = ['दादाजी', 'दादीजी', 'परदादाजी', 'परदादीजी', 'पिताजी', 'माताजी', 'ताऊजी'];
const RM_DAY = 86400000;
const RM_ICO = {
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8M10.5 20a1.8 1.8 0 0 0 3 0"/></svg>',
  note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h14v11l-5 5H5zM14 20v-5h5M8.5 9h7M8.5 13h4"/></svg>',
  clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
};

function rmEl(id) { return document.getElementById(id); }
function rmEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
function rmTz() { return (PCH && PCH.tzOffsetMin) || 330; }
function rmTodayMs() { const t = new Date(Date.now() + rmTz() * 60000); return Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()); }
function rmYmdMs(ymd) { const p = String(ymd).split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); }
function rmYmd(ms) { return new Date(ms).toISOString().slice(0, 10); }
function rmFmtDate(ms, year) { const d = new Date(ms); return WEEKDAY_NAMES[d.getUTCDay()] + ', ' + d.getUTCDate() + ' ' + MONTH_NAMES_HI[d.getUTCMonth()] + (year === false ? '' : ' ' + d.getUTCFullYear()); }
function rmMin(t) { const p = String(t).split(':').map(Number); return p[0] * 60 + p[1]; }
function rmHm(min) { min = Math.round(min); return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0'); }
function rmFmtHm(min) { min = Math.round(min); const h = Math.floor(min / 60); return ((h + 11) % 12 + 1) + ':' + String(min % 60).padStart(2, '0') + (h < 12 ? ' AM' : ' PM'); }
function rmSun(ms) { const d = new Date(ms); return pchApproxSunriseSetMin(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), rmTz()); }
function rmJd(ms, min) { return julianDay(new Date(ms + (min - rmTz()) * 60000)); }

/* ---------- सेव ---------- */
function rmCleanOne(r) {
  if (!r || typeof r !== 'object' || ['shraddh', 'fest', 'tithi', 'date'].indexOf(r.kind) < 0) return null;
  const o = { id: String(r.id || ''), kind: r.kind, title: String(r.title || '').slice(0, 60), note: String(r.note || '').slice(0, 300) };
  if (!/^[\w-]{4,40}$/.test(o.id)) return null;
  o.src = ['tithi', 'date', 'unknown'].indexOf(r.src) >= 0 ? r.src : 'tithi';
  o.tithi = Number.isInteger(r.tithi) && r.tithi >= 0 && r.tithi < 30 ? r.tithi : null;
  o.masa = r.masa === '*' || MASA_NAMES.indexOf(r.masa) >= 0 ? r.masa : '';
  o.pitru = !!r.pitru; o.barsi = !!r.barsi;
  o.purnima = r.purnima === 'amavasya' ? 'amavasya' : 'purnima';
  o.date = /^\d{4}-\d{2}-\d{2}$/.test(r.date) ? r.date : '';
  o.time = /^\d{2}:\d{2}$/.test(r.time) ? r.time : '';
  o.yearly = !!r.yearly;
  if (o.kind === 'fest') {
    o.key = String(r.key || '').slice(0, 120); o.grp = r.grp === 'hol' ? 'hol' : 'vrat';
    o.fix = /^\d{2}-\d{2}$/.test(r.fix) ? r.fix : ''; o.seen = /^\d{4}-\d{2}-\d{2}$/.test(r.seen) ? r.seen : '';
    if (!o.key) return null;
  } else if (o.kind === 'date' ? !o.date : (o.tithi === null && !(o.kind === 'shraddh' && o.src === 'unknown'))) return null;
  const seen = {};
  o.alerts = (Array.isArray(r.alerts) ? r.alerts : []).filter(function (a) {
    if (!a || !Number.isInteger(a.d) || a.d < 0 || a.d > RM_CFG.maxDaysBefore || seen[a.d]) return false;
    seen[a.d] = 1; return true;
  }).map(function (a) { return { d: a.d, t: /^\d{2}:\d{2}$/.test(a.t) ? a.t : '' }; }).sort(function (a, b) { return b.d - a.d; }).slice(0, RM_CFG.maxAlerts);
  return o;
}
function rmAll() {
  try { const a = JSON.parse(localStorage.getItem(RM_KEY) || '[]'); return Array.isArray(a) ? a.map(rmCleanOne).filter(Boolean) : []; } catch (e) { return []; }
}
function rmStore(list) { try { localStorage.setItem(RM_KEY, JSON.stringify(list)); return true; } catch (e) { return false; } }

/* ---------- तिथि से दिन ---------- */
function rmIsAdhik(jd) {
  const s = findAmantaMasaStartJD(jd), e = findNextAmavasyaJD(s);
  return Math.floor(siderealLongitude(sunLongitude(s), s) / 30) === Math.floor(siderealLongitude(sunLongitude(e), e) / 30);
}
// उस दिन यह तिथि नियम वाले समय में कितनी है; jd = वह क्षण जब तिथि मिली
function rmDayScore(ms, idx, rule) {
  const s = rmSun(ms), span = s.set - s.rise;
  let hit = 0, at = null;
  const test = function (min, w) { const jd = rmJd(ms, min); if (tithiIndexAt(jd) === idx) { hit += w; if (!at) at = jd; } };
  if (rule === 'udaya') test(s.rise + 1, 1);
  else for (let i = 0; i <= 20; i++) test(s.rise + span * (0.6 + 0.01 * i), 1 / 21);
  if (!hit) for (let k = 0; k < 24; k++) test(s.rise + k * 60, 0.0001); // क्षय तिथि: जिस दिन सबसे ज़्यादा रहे
  return { score: hit, jd: at };
}
const _rmMemo = {};
// fromMs या उसके बाद का पहला दिन (UTC आधी रात वाला ms), या null
function rmNextTithi(idx, masa, rule, fromMs) {
  const key = [idx, masa, rule, fromMs, PCH.lat, PCH.lon, rmTz()].join('|');
  if (key in _rmMemo) return _rmMemo[key];
  let ms = fromMs - 2 * RM_DAY, out = null;
  const end = fromMs + 800 * RM_DAY;
  while (ms < end) {
    const gap = (idx - tithiIndexAt(rmJd(ms, 720)) + 30) % 30;
    if (gap > 3 && gap < 29) { ms += Math.max(1, Math.floor(gap * 0.8) - 2) * RM_DAY; continue; }
    let best = null;
    for (let i = -1; i <= 4; i++) {
      const r = rmDayScore(ms + i * RM_DAY, idx, rule);
      if (r.score && (!best || r.score > best.score + 1e-9)) best = { ms: ms + i * RM_DAY, score: r.score, jd: r.jd };
    }
    if (best && best.ms >= fromMs && (masa === '*' || (getPurnimantMasa(best.jd, idx) === masa && !rmIsAdhik(best.jd)))) { out = best.ms; break; }
    ms += 10 * RM_DAY;
  }
  return (_rmMemo[key] = out);
}
function rmPitruIdx(r) {
  if (r.src === 'unknown') return 29;
  if (r.tithi === 14) return r.purnima === 'amavasya' ? 29 : 14;
  return 15 + r.tithi % 15;
}
// क्या यह event ठीक इसी दिन है
function rmHits(r, part, ms) { return r.kind === 'fest' ? rfOn(r, ms) : rmNext(r, part, ms) === ms; }
// एक रिमाइंडर से बनने वाले event: श्राद्ध और बरसी अलग-अलग
function rmParts(r) {
  if (r.kind !== 'shraddh') return ['main'];
  const p = [];
  if (r.pitru) p.push('pitru');
  if (r.barsi && r.src !== 'unknown' && r.masa) p.push('barsi');
  return p;
}
function rmNext(r, part, fromMs) {
  if (r.kind === 'fest') return rfNext(r, fromMs);
  if (part === 'pitru') { const i = rmPitruIdx(r); return rmNextTithi(i, i === 14 ? 'भाद्रपद' : 'आश्विन', 'aparahna', fromMs); }
  if (part === 'barsi') return rmNextTithi(r.tithi, r.masa, 'aparahna', fromMs);
  if (r.kind === 'tithi') return rmNextTithi(r.tithi, r.masa || '*', 'udaya', fromMs);
  const ms = rmYmdMs(r.date);
  if (!r.yearly) return ms >= fromMs ? ms : null;
  const d = new Date(ms);
  for (let y = Math.max(d.getUTCFullYear(), new Date(fromMs).getUTCFullYear()); ; y++) {
    const last = new Date(Date.UTC(y, d.getUTCMonth() + 1, 0)).getUTCDate();
    const n = Date.UTC(y, d.getUTCMonth(), Math.min(d.getUTCDate(), last)); // 29 फ़रवरी
    if (n >= fromMs) return n;
  }
}
function rmPartTitle(r, part) {
  if (part === 'pitru') return r.title + ' का श्राद्ध';
  if (part === 'barsi') return r.title + ' की बरसी';
  return r.title;
}
function rmTithiName(idx, masa) { return (masa && masa !== '*' ? masa + ' ' : '') + (idx < 15 ? 'शुक्ल ' : 'कृष्ण ') + TITHI_NAMES[idx]; }
function rmPitruName(r) {
  const i = rmPitruIdx(r);
  return i === 29 ? 'सर्वपितृ अमावस्या' : TITHI_NAMES[i] + ' श्राद्ध';
}
function rmPartSub(r, part) {
  if (part === 'pitru') return rmPitruName(r);
  if (part === 'barsi') return rmTithiName(r.tithi, r.masa);
  if (r.kind === 'fest') return RF_MULTI.test(r.key) ? 'हर बार' : 'हर साल';
  if (r.kind === 'tithi') return (r.masa === '*' ? 'हर महीने · ' : '') + rmTithiName(r.tithi, r.masa);
  return r.yearly ? 'हर साल' : 'एक बार';
}
// श्राद्ध का शुभ समय: कुतुप (दिन का 8वाँ मुहूर्त) से अपराह्न के अंत तक
function rmShubh(ms) {
  const s = rmSun(ms), span = s.set - s.rise;
  return rmFmtHm(s.rise + span * 7 / 15) + ' – ' + rmFmtHm(s.rise + span * 12 / 15);
}
function rmDaysText(ms, base) {
  const n = Math.round((ms - (base == null ? rmTodayMs() : base)) / RM_DAY);
  return n === 0 ? 'आज' : n === 1 ? 'कल' : n === 2 ? 'परसों' : n + ' दिन बाद';
}
// सारे event, अगली तारीख़ के क्रम में
function rmUpcoming(fromMs) {
  const out = [];
  rmAll().forEach(function (r) { rmParts(r).forEach(function (p) { out.push({ r: r, part: p, ms: rmNext(r, p, fromMs) }); }); });
  return out.sort(function (a, b) { return (a.ms == null ? Infinity : a.ms) - (b.ms == null ? Infinity : b.ms) || rmIsShraddh(b) - rmIsShraddh(a); }); // एक ही दिन हो तो श्राद्ध पहले
}
function rmOnDay(ms) {
  const out = [];
  rmAll().forEach(function (r) { rmParts(r).forEach(function (p) { if (rmHits(r, p, ms)) out.push({ r: r, part: p, ms: ms }); }); });
  return out.sort(function (a, b) { return rmIsShraddh(b) - rmIsShraddh(a); });
}

/* ---------- पितृ पक्ष ---------- */
function pchPitruPaksha(ymd) {
  const ms = rmYmdMs(ymd), s = rmSun(ms), jd = rmJd(ms, s.rise + (s.set - s.rise) * 0.7), t = tithiIndexAt(jd);
  if (t < 14) return null;
  const masa = getPurnimantMasa(jd, t);
  if (!((t === 14 && masa === 'भाद्रपद') || (t >= 15 && masa === 'आश्विन')) || rmIsAdhik(jd)) return null;
  const end = rmNextTithi(29, 'आश्विन', 'aparahna', ms), d = new Date(end);
  return { end: end, endText: d.getUTCDate() + ' ' + MONTH_NAMES_HI[d.getUTCMonth()] + ' तक' };
}

/* ---------- याद दिलाने का समय ---------- */
// मिनट में; सूर्योदय से पहले कभी नहीं
function rmAlertMin(a, ms) {
  const rise = rmSun(ms - a.d * RM_DAY).rise;
  if (a.t) return Math.max(rmMin(a.t), Math.ceil(rise));
  return a.d ? rmMin(RM_CFG.evening) : Math.max(rmMin(RM_CFG.morning), Math.ceil(rise + RM_CFG.afterSunriseMin));
}
function rmAlertAt(a, ms) { return ms - a.d * RM_DAY + (rmAlertMin(a, ms) - rmTz()) * 60000; }
function rmAlertDay(d) { return d ? d + ' दिन पहले' : 'उसी दिन'; }
function rmAlertsText(r) {
  const b = r.alerts.filter(function (a) { return a.d; }).map(function (a) { return a.d; }), same = r.alerts.some(function (a) { return !a.d; });
  const t = b.length ? (b.length > 1 ? b.slice(0, -1).join(', ') + ' और ' + b[b.length - 1] : b[0]) + ' दिन पहले' : '';
  return [t, same ? 'उसी दिन' : ''].filter(Boolean).join(', ') || 'बिना रिमाइंडर';
}
function rmAlertTitle(e, a) {
  const t = rmPartTitle(e.r, e.part);
  return (a.d === 0 ? 'आज ' : a.d === 1 ? 'कल ' : a.d === 2 ? 'परसों ' : a.d + ' दिन बाद ') + t + (e.part === 'main' && e.r.kind !== 'fest' ? '' : ' है');
}
function rmIsShraddh(e) { return e.part !== 'main'; }

/* ---------- ऐप खुली हो तो toast ---------- */
function rmCheckDue() {
  if (spSplash.active()) { setTimeout(rmCheckDue, 1500); return; }
  if (document.hidden || PCH.lat == null || !rmEl('pch-content') || rmEl('pch-content').style.display === 'none') return;
  const now = Date.now(), today = rmTodayMs(), set = spNotifGet(), lines = [];
  let fired = {};
  try { fired = JSON.parse(localStorage.getItem(RM_FIRED_KEY) || '{}') || {}; } catch (e) { fired = {}; }
  const keep = {};
  rmAll().forEach(function (r) {
    if (!set[r.kind === 'shraddh' ? 'rmShraddh' : r.kind === 'fest' ? 'rmFest' : 'rmOther']) return;
    rmParts(r).forEach(function (p) {
      r.alerts.forEach(function (a) {
        const ms = today + a.d * RM_DAY;
        if (!rmHits(r, p, ms)) return;
        const k = r.id + '|' + p + '|' + a.d + '|' + rmYmd(ms);
        if (fired[k]) { keep[k] = 1; return; }
        if (now < rmAlertAt(a, ms)) return;
        keep[k] = 1;
        const e = { r: r, part: p, ms: ms };
        lines.push({ tone: 'neutral', text: '<b>' + rmEsc(rmAlertTitle(e, a)) + '</b>' + (rmIsShraddh(e) && !a.d ? ' · <span class="pcht-t">शुभ समय ' + rmShubh(ms) + '</span>' : '') + (r.note ? '<br>' + rmEsc(r.note) : '') });
      });
    });
  });
  if (JSON.stringify(keep) !== JSON.stringify(fired)) { try { localStorage.setItem(RM_FIRED_KEY, JSON.stringify(keep)); } catch (e) { return; } }
  if (lines.length) pchToastShow({ now: new Date(), tz: rmTz(), head: '🔔 मेरे रिमाइंडर्स' }, lines);
}
setInterval(rmCheckDue, 30000);
document.addEventListener('visibilitychange', function () { if (!document.hidden) setTimeout(rmCheckDue, 1500); });

/* ---------- आज का कार्ड ---------- */
function rmGlanceHTML(ymd) {
  // त्योहार और छुट्टी card में पहले से हैं; उनकी लाइन तभी जब नोट लिखा हो
  const ms = rmYmdMs(ymd), list = rmOnDay(ms).filter(function (e) { return e.r.kind !== 'fest' || e.r.note; }), live = ms === rmTodayMs();
  if (!list.length) return '';
  return list.slice(0, RM_CFG.cardMax).map(function (e) {
    const sh = rmIsShraddh(e), t = rmEsc(rmPartTitle(e.r, e.part));
    const sub = sh ? 'शुभ समय ' + rmShubh(ms) : rmEsc(e.r.note);
    return '<span class="pch-gn-k">' + (e.part === 'pitru' ? 'श्राद्ध' : e.part === 'barsi' ? 'बरसी' : e.r.kind === 'fest' ? 'नोट' : 'रिमाइंडर') + '</span>'
      + '<button type="button" class="pch-gn-v rm-gn" onclick="rmOpenDetail(\'' + e.r.id + '\',\'' + e.part + '\',' + ms + ')"><span class="rm-gn-t"><b>' + (sh && live ? 'आज ' + t + ' है' : t) + '</b>'
      + (sub ? '<span class="rm-gn-s">' + sub + '</span>' : '') + '</span><i>' + RM_ICO.chev + '</i></button>';
  }).join('') + (list.length > RM_CFG.cardMax ? '<span class="pch-gn-k"></span><button type="button" class="pch-gn-v rm-gn rm-gn-more" onclick="rmOpenDay(' + ms + ')">+' + (list.length - RM_CFG.cardMax) + ' और</button>' : '');
}
// कैलेंडर: इस महीने के निशान वाले दिन
function rmMonthDays(y, m) {
  const a = Date.UTC(y, m, 1), z = Date.UTC(y, m + 1, 0), days = {};
  rmAll().forEach(function (r) {
    if (r.kind === 'fest') { for (let ms = a; ms <= z; ms += RM_DAY) if (rfOn(r, ms)) { const d = new Date(ms).getUTCDate(); (days[d] || (days[d] = [])).push(r.title); } return; }
    rmParts(r).forEach(function (p) {
      let ms = rmNext(r, p, a);
      while (ms != null && ms <= z) { const d = new Date(ms).getUTCDate(); (days[d] || (days[d] = [])).push(rmPartTitle(r, p)); ms = rmNext(r, p, ms + RM_DAY); }
    });
  });
  return days;
}

/* ---------- प्रोफ़ाइल की सूची ---------- */
let _rmShowAll = false;
function rmGone(r) { return r.kind === 'fest' ? 'अगली तारीख़ अभी app में नहीं आई' : 'बीत चुका है'; }
function rmRowHTML(e) {
  const r = e.r, sh = rmIsShraddh(e), d = new Date(e.ms == null ? rmYmdMs(r.date || r.seen || rmYmd(rmTodayMs())) : e.ms);
  const sub = e.ms == null ? rmGone(r) : WEEKDAY_NAMES[d.getUTCDay()] + ' · ' + (e.part === 'pitru' && e.ms - rmTodayMs() > 2 * RM_DAY ? rmPitruName(r) : rmDaysText(e.ms));
  return '<button type="button" class="vrat-item rm-item" onclick="rmOpenDetail(\'' + r.id + '\',\'' + e.part + '\')">'
    + '<span class="vrat-date-badge' + (sh ? ' rm-sh' : r.grp === 'hol' ? ' rm-hol' : '') + '"><span class="vrat-date-num">' + d.getUTCDate() + '</span><span class="vrat-date-mon">' + MONTH_NAMES_HI[d.getUTCMonth()].slice(0, 3) + '</span></span>'
    + '<span class="vrat-info"><span class="vrat-head"><span class="vrat-name">' + rmEsc(rmPartTitle(r, e.part)) + '</span><span class="vrat-sub">' + sub + '</span></span>'
    + '<span class="rm-ln">' + RM_ICO.bell + '<span>' + rmAlertsText(r) + '</span></span>'
    + (r.note ? '<span class="rm-ln">' + RM_ICO.note + '<span class="rm-clip">' + rmEsc(r.note) + '</span></span>' : '') + '</span></button>';
}
function rmRenderProfile() {
  const box = rmEl('rm-list'), add = rmEl('rm-add');
  if (!box) return;
  const list = rmUpcoming(rmTodayMs());
  if (add) add.hidden = !list.length;
  if (!list.length) {
    box.innerHTML = '<div class="pp-empty"><div class="pp-empty-art">' + RM_ICO.bell + '</div><div class="pp-empty-title">पहला रिमाइंडर जोड़ें</div>'
      + '<div class="pp-empty-sub">श्राद्ध, बरसी, त्योहार, छुट्टी, तिथि या अपनी तारीख़ सेव करें।</div>'
      + '<button type="button" class="profile-btn-primary pp-empty-btn" onclick="rmOpenForm()">रिमाइंडर जोड़ें</button></div>';
    return;
  }
  const more = list.length > RM_CFG.listMax;
  box.innerHTML = (_rmShowAll ? list : list.slice(0, RM_CFG.listMax)).map(rmRowHTML).join('')
    + (more ? '<button type="button" class="rm-all" onclick="rmToggleAll()">' + (_rmShowAll ? 'कम दिखाएँ' : 'सभी देखें (' + list.length + ')') + '</button>' : '');
}
function rmToggleAll() { _rmShowAll = !_rmShowAll; rmRenderProfile(); }
function rmChanged() {
  rmRenderProfile();
  if (typeof pchCal !== 'undefined' && pchCal.open) { pchCal.sig = ''; try { pchCalRender(); } catch (e) { } }
  if (window.pchRecalcIfReady) window.pchRecalcIfReady();
  if (spPageVisible('page-vrattyohar')) pchRenderVratTyoharFull(); // घंटी का हाल
  if (spPageVisible('page-holidays')) pchRenderHolidaysFull();
}

/* ---------- शीट ---------- */
let _rm = null, _rmBack = null;
function rmSheetShow(title, html) {
  const m = rmEl('rm-modal'), fresh = m.style.display !== 'flex';
  rmEl('rm-title').textContent = title;
  rmEl('rm-body').innerHTML = html;
  if (!_rm) rmEl('rm-sheet').scrollTop = 0;
  if (!fresh) return;
  _rmBack = document.activeElement;
  m.style.display = 'flex'; document.body.style.overflow = 'hidden';
  rmEl('rm-sheet').scrollTop = 0;
  spModalOpened('rm-modal', rmClose);
  try { rmEl('rm-x').focus({ preventScroll: true }); } catch (e) { }
}
function rmClose() {
  const m = rmEl('rm-modal');
  if (!m || m.style.display === 'none') return;
  m.style.display = 'none'; document.body.style.overflow = ''; _rm = null;
  spModalClosed('rm-modal');
  if (_rmBack && _rmBack.isConnected) { try { _rmBack.focus({ preventScroll: true }); } catch (e) { } }
}
// बाहर दबाने पर: आधा भरा form गलती से न जाए
function rmBackdrop() { if (!_rm || !_rm.dirty) rmClose(); }
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') rmBackdrop(); });

function rmFind(id) { return rmAll().filter(function (r) { return r.id === id; })[0]; }
function rmOpenDay(ms) {
  _rm = null;
  rmSheetShow(rmFmtDate(ms), rmOnDay(ms).map(rmRowHTML).join(''));
}
function rmOpenDetail(id, part, ms) {
  const r = rmFind(id); if (!r) return;
  _rm = null;
  const at = ms != null ? ms : rmNext(r, part, rmTodayMs()), e = { r: r, part: part, ms: at };
  const ln = function (ico, a, b) { return '<div class="rm-dl">' + ico + '<div><b>' + a + '</b>' + (b ? '<span>' + b + '</span>' : '') + '</div></div>'; };
  const alerts = r.alerts.map(function (a) { return rmAlertDay(a.d) + ', ' + rmFmtHm(rmAlertMin(a, at == null ? rmYmdMs(r.date || r.seen || rmYmd(rmTodayMs())) : at)); }).join('<br>');
  rmSheetShow(rmPartTitle(r, part),
    '<div class="rm-when"><b>' + (at == null ? rmGone(r) : rmFmtDate(at)) + '</b><span>' + rmPartSub(r, part) + (at == null || at < rmTodayMs() ? '' : ' · ' + rmDaysText(at)) + '</span></div>'
    + (rmIsShraddh(e) ? ln(RM_ICO.clock, 'शुभ समय: ' + rmShubh(at), 'कुतुप से अपराह्न के अंत तक, आपके शहर के हिसाब से') : '')
    + ln(RM_ICO.bell, 'याद दिलाना', alerts || 'कोई समय नहीं चुना')
    + (r.note ? ln(RM_ICO.note, 'नोट', rmEsc(r.note).replace(/\n/g, '<br>')) : '')
    + (r.alerts.length && at != null ? '<button type="button" class="profile-btn-primary rm-wide" onclick="rmCalView(\'' + r.id + '\')">फ़ोन के calendar में जोड़ें</button><div class="rm-hint">ऐप बंद होने पर भी याद इसी से आएगी।</div>' : '')
    + '<div class="rm-two"><button type="button" class="profile-btn-secondary" onclick="rmOpenForm(\'' + r.id + '\')">बदलें</button><button type="button" class="profile-btn-secondary rm-del" onclick="rmAskDelete(\'' + r.id + '\')">हटाएँ</button></div>');
}
function rmAskDelete(id) {
  const r = rmFind(id); if (!r) return;
  const both = rmParts(r).length > 1;
  rmSheetShow('रिमाइंडर हटाएँ?', '<div class="rm-hint rm-left">' + rmEsc(rmParts(r).map(function (p) { return rmPartTitle(r, p); }).join(' और ')) + (both ? ', दोनों हट जाएँगे।' : ' हट जाएगा।')
    + ' फ़ोन के calendar में जोड़ा हो तो वहाँ से अलग से हटाना होगा।</div><div class="rm-two"><button type="button" class="profile-btn-secondary" onclick="rmClose()">रहने दें</button><button type="button" class="profile-btn-secondary rm-del" onclick="rmDelete(\'' + id + '\')">हटाएँ</button></div>');
}
function rmDelete(id) { rmStore(rmAll().filter(function (r) { return r.id !== id; })); rmClose(); rmChanged(); }

/* ---------- जोड़ने / बदलने का form ---------- */
function rmOpenForm(id, names) {
  const r = id && rmFind(id);
  _rm = r ? JSON.parse(JSON.stringify(r)) : { id: '', kind: 'shraddh', title: 'दादाजी', src: 'tithi', tithi: null, masa: '', pitru: true, barsi: false, purnima: RM_CFG.purnima, date: '', time: '', yearly: true, alerts: [{ d: 0, t: '' }], note: '' };
  _rm.other = r ? r.kind === 'shraddh' && RM_WHO.indexOf(r.title) < 0 : false;
  _rm.pak = _rm.tithi == null ? '' : _rm.tithi < 15 ? 0 : 1;
  _rm.num = _rm.tithi == null ? '' : _rm.tithi % 15;
  _rm.edit = !!r; _rm.dirty = false; _rm.q = '';
  if (r && r.kind === 'fest') _rm.pick = { key: r.key, grp: r.grp, title: r.title, fix: r.fix, seen: r.seen };
  if (names) { _rm.kind = 'fest'; _rm.names = names; _rm.title = ''; _rm.pick = names[0]; }
  rmDraw(true);
}
function rmChip(key, val, label, on, dis) {
  return '<button type="button" class="rm-chip' + (on ? ' on' : '') + '" data-rk="' + key + '" data-rv="' + rmEsc(val) + '" aria-pressed="' + !!on + '"' + (dis ? ' disabled' : '') + '>' + rmEsc(label) + '</button>';
}
function rmOpts(list, val, first) { return '<option value="">' + first + '</option>' + list.map(function (o) { return '<option value="' + rmEsc(o[0]) + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + rmEsc(o[1]) + '</option>'; }).join(''); }
function rmDraw(top) {
  const f = _rm, c = rmChip, sh = f.kind === 'shraddh';
  let h = '';
  if (!f.edit && !f.names) h += '<div class="rm-lb">किसका रिमाइंडर</div><div class="rm-chips">' + c('kind', 'shraddh', 'श्राद्ध / बरसी', sh) + c('kind', 'fest', 'त्योहार / तिथि', f.kind === 'fest' || f.kind === 'tithi') + c('kind', 'date', 'अपनी तारीख़', f.kind === 'date') + '</div>';
  if (sh) {
    h += '<div class="rm-lb">किनका</div><div class="rm-chips">' + RM_WHO.map(function (w) { return c('who', w, w, !f.other && f.title === w); }).join('') + c('who', '', 'अन्य नाम', f.other) + '</div>';
    if (f.other) h += '<input type="text" class="rm-in" data-ri="title" maxlength="40" placeholder="नाम या रिश्ता" aria-label="नाम या रिश्ता" value="' + rmEsc(f.title) + '">';
    h += '<div class="rm-lb">तिथि</div><div class="rm-chips">' + c('src', 'tithi', 'तिथि पता है', f.src === 'tithi') + c('src', 'date', 'तारीख़ पता है', f.src === 'date') + c('src', 'unknown', 'पता नहीं', f.src === 'unknown') + '</div>';
  } else if (f.kind === 'fest') {
    if (f.names) h += '<div class="rm-lb">किसका रिमाइंडर</div><div class="rm-chips">' + f.names.map(function (n, i) { return c('name', i, n.title, f.pick === n); }).join('') + '</div>';
    else if (f.pick) h += '<div class="rm-lb">त्योहार / छुट्टी</div><div class="rm-picked"><b>' + rmEsc(f.pick.title) + '</b><button type="button" data-rk="unpick">बदलें</button></div>';
    else h += '<label class="rm-lb" for="rm-q">त्योहार, छुट्टी या तिथि का नाम</label><input type="search" id="rm-q" class="rm-in" data-ri="q" maxlength="60" autocomplete="off" spellcheck="false" placeholder="जैसे: करवा चौथ" value="' + rmEsc(f.q) + '"><div id="rm-res" class="rm-res" aria-live="polite"></div>'
      + '<button type="button" class="rm-link" data-rk="manual">सूची में नहीं मिला? मास, पक्ष और तिथि खुद चुनें</button>';
  } else if (f.kind === 'date') {
    h += '<label class="rm-lb" for="rm-ti">नाम</label><input type="text" id="rm-ti" class="rm-in" data-ri="title" maxlength="60" placeholder="जैसे: गृह प्रवेश की वर्षगाँठ" value="' + rmEsc(f.title) + '">';
  }
  if (f.kind === 'tithi' || (sh && f.src === 'tithi')) {
    if (!sh) h += '<div class="rm-lb">तिथि</div>';
    h += '<div class="rm-sel"><select data-ri="masa" aria-label="मास">' + rmOpts((sh ? [] : [['*', 'हर महीने']]).concat(MASA_NAMES.map(function (m) { return [m, m]; })), f.masa, 'मास') + '</select>'
      + '<select data-ri="pak" aria-label="पक्ष">' + rmOpts([[0, 'शुक्ल'], [1, 'कृष्ण']], f.pak, 'पक्ष') + '</select>'
      + '<select data-ri="num" aria-label="तिथि">' + rmOpts(TITHI_NAMES.slice(0, 14).map(function (n, i) { return [i, n]; }).concat([[14, f.pak === '' ? 'पूर्णिमा / अमावस्या' : f.pak ? 'अमावस्या' : 'पूर्णिमा']]), f.num, 'तिथि') + '</select></div>';
    if (!sh) h += (f.edit ? '' : '<button type="button" class="rm-link" data-rk="byname">नाम से खोजें</button>') + '<label class="rm-lb" for="rm-ti">रिमाइंडर का नाम (वैकल्पिक)</label><input type="text" id="rm-ti" class="rm-in" data-ri="title" maxlength="60" placeholder="जैसे: सूर्य पूजा" value="' + rmEsc(f.title) + '">';
    if (sh) h += '<div class="rm-hint rm-left">मास सिर्फ़ बरसी के लिए ज़रूरी है। मास उत्तर भारत के पंचांग (पूर्णिमांत) से चुनें।</div>';
  }
  if (sh && f.src === 'date') {
    h += '<div class="rm-sel rm-sel2"><label>मृत्यु की तारीख़<input type="date" data-ri="date" min="1900-01-01" max="' + rmYmd(rmTodayMs()) + '" value="' + f.date + '"></label><label>समय (पता हो तो)<input type="time" data-ri="time" value="' + f.time + '"></label></div>';
  }
  if (sh && f.src === 'unknown') h += '<div class="rm-hint rm-left">तिथि न पता हो तो श्राद्ध सर्वपितृ अमावस्या को किया जाता है।</div>';
  if (f.kind === 'date') h += '<div class="rm-lb">तारीख़</div><input type="date" class="rm-in" data-ri="date" aria-label="तारीख़" value="' + f.date + '"><label class="rm-ck"><input type="checkbox" data-ri="yearly"' + (f.yearly ? ' checked' : '') + '> हर साल याद दिलाएँ</label>';
  if (sh) h += '<div class="rm-lb">क्या याद रखना है</div><div class="rm-chips">' + c('pitru', '', 'पितृ पक्ष का श्राद्ध', f.pitru) + c('barsi', '', 'बरसी', f.barsi && f.src !== 'unknown', f.src === 'unknown') + '</div>';
  h += '<div id="rm-pur"></div><div id="rm-prev" class="rm-prev" aria-live="polite"></div>';
  const has = function (d) { return f.alerts.some(function (a) { return a.d === d; }); };
  h += '<div class="rm-lb">याद कब दिलाएँ</div><div class="rm-chips">' + [0, 1, 2, 3].map(function (d) { return c('al', d, rmAlertDay(d), has(d)); }).join('')
    + f.alerts.filter(function (a) { return a.d > 3; }).map(function (a) { return c('al', a.d, rmAlertDay(a.d), true); }).join('') + c('own', '', 'दिन खुद चुनें', f.own) + '</div>';
  if (f.own) h += '<div class="rm-own"><input type="number" id="rm-own" inputmode="numeric" min="1" max="' + RM_CFG.maxDaysBefore + '" placeholder="जैसे 7" aria-label="कितने दिन पहले"><span>दिन पहले</span><button type="button" class="profile-btn-secondary" data-rk="ownadd">जोड़ें</button></div>';
  h += '<div id="rm-times"></div>';
  h += '<label class="rm-lb" for="rm-note">नोट (वैकल्पिक)</label><textarea id="rm-note" class="rm-in" data-ri="note" maxlength="300" rows="2" placeholder="जैसे: प्रसाद लाना है">' + rmEsc(f.note) + '</textarea>'
    + '<div id="rm-err" class="rm-err" role="alert"></div><button type="button" class="profile-btn-primary rm-wide" data-rk="save">सेव करें</button>';
  rmSheetShow(f.edit ? 'रिमाइंडर बदलें' : 'रिमाइंडर जोड़ें', h);
  if (top) rmEl('rm-sheet').scrollTop = 0;
  if (f.kind === 'fest' && !f.pick) { rmResults(); rfIdxBuild(rmResults); }
  rmPreview();
}
// खोज के नतीजे
let _rmRes = [];
function rmResults() {
  const box = rmEl('rm-res'), f = _rm; if (!box || !f) return;
  const q = f.q.trim(), busy = rfIdx.done < 14, short = rfNorm(q).replace(/\s/g, '').length < 2;
  _rmRes = short ? rfPopular() : rfSearch(q);
  const html = (short && _rmRes.length ? '<div class="rm-hint rm-left">आने वाले त्योहार</div>' : '') + _rmRes.map(function (x, i) {
    const hol = x.o && x.o.hol, gone = x.o && /नहीं दिखेगा/.test(x.o.text);
    return '<button type="button" class="rm-r" data-rk="pick" data-rv="' + i + '"><span><b>' + rmEsc(x.title) + '</b>' + (x.ms == null ? '' : rmFmtDate(x.ms)) + (hol ? ' · छुट्टी' : '') + (gone ? ' · आपके यहाँ नहीं दिखेगा' : '') + '</span>' + RM_ICO.bell + '</button>';
  }).join('') + (busy ? '<div class="rm-hint rm-left">सूची बन रही है…</div>' : !short && !_rmRes.length ? '<div class="rm-hint rm-left">“' + rmEsc(q) + '” नहीं मिला। दूसरा नाम लिखें या नीचे से तिथि चुनें।</div>' : '');
  if (box._h !== html) { box._h = html; const k = document.activeElement && box.contains(document.activeElement) ? document.activeElement.getAttribute('data-rv') : null; box.innerHTML = html; if (k != null) { const b = box.querySelector('[data-rv="' + k + '"]'); if (b) b.focus({ preventScroll: true }); } }
}
// form की हालत से सेव होने वाला रिमाइंडर; कमी हो तो { err }
function rmFromForm() {
  const f = _rm, o = JSON.parse(JSON.stringify(f)), sh = f.kind === 'shraddh';
  o.title = f.title.replace(/\s+/g, ' ').trim();
  o.tithi = null;
  if (f.kind !== 'date' && f.src === 'tithi' || f.kind === 'tithi') { if (f.pak !== '' && f.num !== '') o.tithi = +f.pak * 15 + +f.num; }
  if (sh && f.src === 'date' && f.date) {
    const ms = rmYmdMs(f.date), jd = rmJd(ms, f.time ? rmMin(f.time) : rmSun(ms).rise);
    o.tithi = tithiIndexAt(jd); o.masa = getPurnimantMasa(jd, o.tithi);
    if (!f.time && tithiIndexAt(rmJd(ms, rmSun(ms).rise + 1439)) !== o.tithi) o.unsure = true;
  }
  if (sh && f.src === 'unknown') { o.barsi = false; o.masa = ''; }
  ['q', 'pick', 'names', 'pak', 'num', 'own', 'other', 'edit', 'dirty'].forEach(function (k) { delete o[k]; });
  if (f.kind === 'fest') {
    if (!f.pick) return { o: o, err: 'सूची से त्योहार या छुट्टी चुनें।' };
    o.key = f.pick.key; o.grp = f.pick.grp; o.title = f.pick.title; o.fix = f.pick.fix || ''; o.seen = f.pick.ms ? rmYmd(f.pick.ms) : f.pick.seen || '';
    return { o: o };
  }
  if (sh && !o.title) return { o: o, err: 'नाम या रिश्ता लिखें।' };
  if (f.kind === 'date' && !o.title) return { o: o, err: 'रिमाइंडर का नाम लिखें।' };
  if ((f.kind === 'date' || (sh && f.src === 'date')) && !f.date) return { o: o, err: 'तारीख़ चुनें।' };
  if (sh && f.src === 'date' && rmYmdMs(f.date) > rmTodayMs()) return { o: o, err: 'मृत्यु की तारीख़ आज या उससे पहले की होनी चाहिए।' };
  if (o.tithi === null && f.kind !== 'date' && !(sh && f.src === 'unknown')) return { o: o, err: 'पक्ष और तिथि चुनें।' };
  if (f.kind === 'tithi' && !o.masa) return { o: o, err: 'मास चुनें, या "हर महीने"।' };
  if (sh && !o.pitru && !o.barsi) return { o: o, err: 'पितृ पक्ष का श्राद्ध या बरसी, कम से कम एक चुनें।' };
  if (sh && o.barsi && !o.masa) return { o: o, err: 'बरसी के लिए मास भी चुनें।' };
  if (f.kind === 'tithi' && !o.title) o.title = rmTithiName(o.tithi, o.masa);
  if (f.kind === 'date' && !f.yearly && rmYmdMs(f.date) < rmTodayMs()) return { o: o, err: 'यह तारीख़ बीत चुकी है।' };
  return { o: o };
}
function rmPreview() {
  const f = _rm; if (!f) return;
  const res = rmFromForm(), o = res.o, out = [], from = rmTodayMs();
  const ready = f.kind === 'fest' ? !!f.pick : f.kind === 'date' ? !!f.date : (o.tithi !== null || (f.kind === 'shraddh' && f.src === 'unknown'));
  const pur = f.kind === 'shraddh' && f.pitru && o.tithi === 14 && f.src !== 'unknown';
  rmEl('rm-pur').innerHTML = !pur ? '' : '<div class="rm-pur"><div>आपके घर में पूर्णिमा वालों का श्राद्ध कब करते हैं?</div>' + [['purnima', 'भाद्रपद पूर्णिमा', 14, 'भाद्रपद'], ['amavasya', 'सर्वपितृ अमावस्या', 29, 'आश्विन']].map(function (x) {
    return '<button type="button" class="rm-op' + (f.purnima === x[0] ? ' on' : '') + '" data-rk="purnima" data-rv="' + x[0] + '" aria-pressed="' + (f.purnima === x[0]) + '"><i></i><span><b>' + x[1] + '</b>' + rmFmtDate(rmNextTithi(x[2], x[3], 'aparahna', from)) + '</span></button>';
  }).join('') + '</div>';
  let first = null;
  if (ready && !(f.kind === 'tithi' && !o.masa)) {
    if (f.kind === 'shraddh' && f.src === 'date') out.push('मृत्यु की तिथि: <b>' + rmTithiName(o.tithi, o.masa) + '</b>' + (o.unsure ? '<br>उस दिन तिथि बदली थी। समय पता हो तो भरें, वरना सूर्योदय की तिथि रहेगी।' : ''));
    rmParts(o).forEach(function (p) {
      const n = rmNext(o, p, from); if (n == null) return;
      if (first == null || n < first) first = n;
      out.push((p === 'pitru' ? rmPitruName(o) : p === 'barsi' ? 'बरसी' : 'अगली बार') + ': <b>' + rmFmtDate(n) + '</b>');
    });
  }
  rmEl('rm-prev').innerHTML = out.join('<br>'); rmEl('rm-prev').hidden = !out.length;
  const day = first == null ? from : first;
  rmEl('rm-times').innerHTML = f.alerts.slice().sort(function (a, b) { return b.d - a.d; }).map(function (a) {
    return '<label class="rm-tm"><span>' + rmAlertDay(a.d) + '</span><input type="time" data-rt="' + a.d + '" value="' + rmHm(rmAlertMin(a, day)) + '"></label>';
  }).join('') + (f.alerts.length ? '<div class="rm-hint rm-left">सूर्योदय से पहले का समय अपने आप सूर्योदय पर आ जाएगा।</div>' : '');
}
function rmErr(t) { const e = rmEl('rm-err'); if (e) { e.textContent = t || ''; if (t) e.scrollIntoView({ block: 'nearest' }); } }
function rmFormClick(e) {
  const b = e.target.closest('[data-rk]'); if (!b || !_rm) return;
  const f = _rm, k = b.getAttribute('data-rk'), v = b.getAttribute('data-rv');
  if (k === 'save') { rmSave(); return; }
  f.dirty = true;
  if (k === 'kind') { if (f.kind === v || (v === 'fest' && f.kind === 'tithi')) return; f.kind = v; f.pick = null; f.q = ''; f.other = false; f.title = v === 'shraddh' ? RM_WHO[0] : ''; f.src = 'tithi'; f.date = ''; f.masa = f.masa === '*' ? '' : f.masa; }
  else if (k === 'who') { f.other = !v; f.title = v; }
  else if (k === 'src') { if (f.src === 'date' && v !== 'date') { f.date = ''; f.time = ''; } if (v === 'unknown') f.pitru = true; f.src = v; }
  else if (k === 'pitru' || k === 'barsi') f[k] = !f[k];
  else if (k === 'name') f.pick = f.names[+v];
  else if (k === 'unpick') { f.pick = null; f.q = ''; }
  else if (k === 'manual') { f.kind = 'tithi'; f.title = ''; }
  else if (k === 'byname') { f.kind = 'fest'; f.pick = null; }
  else if (k === 'pick') {
    const x = _rmRes[+v]; if (!x) return;
    if (x.kind === 'fest') f.pick = Object.assign({}, x.o);
    else { f.kind = 'tithi'; f.title = ''; f.masa = x.masa; f.pak = x.tithi < 15 ? 0 : 1; f.num = x.tithi % 15; }
  }
  else if (k === 'purnima') f.purnima = v;
  else if (k === 'own') f.own = !f.own;
  else if (k === 'al' || k === 'ownadd') {
    const d = k === 'al' ? +v : Math.round(+rmEl('rm-own').value);
    if (k === 'ownadd' && !(d >= 1 && d <= RM_CFG.maxDaysBefore)) { rmErr('1 से ' + RM_CFG.maxDaysBefore + ' के बीच दिन लिखें।'); return; }
    const has = f.alerts.some(function (a) { return a.d === d; });
    if (has && k === 'al') f.alerts = f.alerts.filter(function (a) { return a.d !== d; });
    else if (!has) { if (f.alerts.length >= RM_CFG.maxAlerts) { rmErr('ज़्यादा से ज़्यादा ' + RM_CFG.maxAlerts + ' रिमाइंडर चुन सकते हैं।'); return; } f.alerts.push({ d: d, t: '' }); }
    if (k === 'ownadd') f.own = false;
  }
  rmDraw();
  const again = rmEl('rm-body').querySelector(k === 'unpick' || k === 'byname' ? '#rm-q' : k === 'pick' ? '[data-rk="unpick"],[data-ri="masa"]' : k === 'who' && !v ? '[data-ri="title"]' : k === 'own' && f.own ? '#rm-own' : '[data-rk="' + (k === 'ownadd' ? 'own' : k) + '"]' + (v ? '[data-rv="' + v + '"]' : ''));
  if (again) { try { again.focus({ preventScroll: k !== 'own' && k !== 'unpick' }); } catch (x) { } }
}
function rmFormInput(e) {
  const el = e.target, k = el.getAttribute && el.getAttribute('data-ri'), t = el.getAttribute && el.getAttribute('data-rt'), f = _rm;
  if (!f) return;
  f.dirty = true; rmErr('');
  if (t !== null && t !== undefined) { if (e.type === 'change') { f.alerts.forEach(function (a) { if (a.d === +t) a.t = el.value; }); rmPreview(); } return; }
  if (!k) return;
  if (k === 'q') { if (f.q !== el.value) { f.q = el.value; rmResults(); } return; }
  f[k] = el.type === 'checkbox' ? el.checked : (k === 'pak' || k === 'num') && el.value !== '' ? +el.value : el.value;
  if (k === 'pak' && e.type === 'change') { rmDraw(); return; }
  if (k !== 'note' && k !== 'title') rmPreview();
}
function rmSave() {
  const res = rmFromForm();
  if (res.err) { rmErr(res.err); return; }
  const o = res.o, list = rmAll();
  if (!o.id) o.id = 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const c = rmCleanOne(o), i = list.map(function (r) { return r.id; }).indexOf(o.id), was = _rm.edit;
  if (i < 0) list.push(c); else list[i] = c;
  if (!c || !rmStore(list)) { rmErr('सेव नहीं हो पाया। फ़ोन में जगह कम हो सकती है या ब्राउज़र स्टोरेज बंद है।'); return; }
  try { if (navigator.vibrate) navigator.vibrate(18); } catch (e) { }
  rmChanged();
  _rm = null;
  if (c.alerts.length) rmCalView(c.id, was ? 'edit' : 'new'); else rmClose();
}

/* ---------- फ़ोन का कैलेंडर ---------- */
// हर याद का अपना छोटा event: calendar app reminder की सेटिंग न पढ़े तब भी समय सही रहे
function rmCalEvents(r, years) {
  const out = [], now = Date.now(), today = rmTodayMs();
  rmParts(r).forEach(function (p) {
    let ms = rmNext(r, p, today);
    for (let n = 0; ms != null && n < 40 && ms < today + ((RF_MULTI.test(r.key || '') || r.masa === '*' ? 1 : years) * 366 + 20) * RM_DAY; n++) {
      r.alerts.forEach(function (a) {
        const at = rmAlertAt(a, ms), e = { r: r, part: p, ms: ms };
        if (at > now) out.push({ uid: r.id + '-' + p + '-' + rmYmd(ms) + '-' + a.d, at: at, title: rmAlertTitle(e, a),
          text: [rmFmtDate(ms) + ' · ' + rmPartSub(r, p), rmIsShraddh(e) ? 'शुभ समय ' + rmShubh(ms) : '', r.note ? 'नोट: ' + r.note : ''].filter(Boolean).join('\n') });
      });
      ms = rmNext(r, p, ms + RM_DAY);
    }
  });
  return out.sort(function (a, b) { return a.at - b.at; });
}
function rmStamp(ms) { return new Date(ms).toISOString().replace(/[-:]|\.\d+/g, ''); }
function rmFold(s) { // 75 byte से लंबी लाइन तोड़ना
  let out = '', n = 0;
  Array.from(s).forEach(function (c) { const b = new TextEncoder().encode(c).length; if (n + b > 73) { out += '\r\n '; n = 1; } out += c; n += b; });
  return out;
}
function rmIcs(r) {
  const T = function (s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); };
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Simple Panchang//Reminders//HI', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  rmCalEvents(r, RM_CFG.calYears).forEach(function (e) {
    L.push('BEGIN:VEVENT', 'UID:' + e.uid + '@simplepanchang', 'DTSTAMP:' + rmStamp(Date.now()), 'DTSTART:' + rmStamp(e.at), 'DTEND:' + rmStamp(e.at + 900000), 'SUMMARY:' + T(e.title), 'DESCRIPTION:' + T(e.text), 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + T(e.title), 'TRIGGER:PT0S', 'END:VALARM', 'END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.map(rmFold).join('\r\n') + '\r\n';
}
function rmIcsSave(id) {
  const r = rmFind(id); if (!r) return;
  const blob = new Blob([rmIcs(r)], { type: 'text/calendar;charset=utf-8' }), name = 'panchang-reminder.ics';
  const down = function () { const a = document.createElement('a'), u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); };
  // iPhone पर होम स्क्रीन वाली ऐप में सीधा डाउनलोड हमेशा नहीं खुलता, इसलिए वहाँ शेयर शीट
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  try {
    const f = new File([blob], name, { type: 'text/calendar' });
    if (ios && navigator.canShare && navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(function (e) { if (!e || e.name !== 'AbortError') down(); }); return; }
  } catch (e) { }
  down();
}
function rmCalView(id, mode) {
  const r = rmFind(id); if (!r) return;
  _rm = null;
  const evs = rmCalEvents(r, RM_CFG.calYears), android = /Android/i.test(navigator.userAgent);
  const g = function (e) { return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(e.title) + '&dates=' + rmStamp(e.at) + '/' + rmStamp(e.at + 900000) + '&details=' + encodeURIComponent(e.text); };
  const at = function (e) { const l = new Date(e.at + rmTz() * 60000); return rmFmtDate(e.at + rmTz() * 60000) + ', ' + rmFmtHm(l.getUTCHours() * 60 + l.getUTCMinutes()); };
  const file = '<button type="button" class="' + (android ? 'profile-btn-secondary' : 'profile-btn-primary') + ' rm-wide" onclick="rmIcsSave(\'' + r.id + '\')">' + (android ? 'Calendar फ़ाइल (.ics) लें' : 'Calendar में जोड़ें') + '</button><div class="rm-hint">अगले ' + (RF_MULTI.test(r.key || '') || r.masa === '*' ? 1 : RM_CFG.calYears) + ' साल की ' + evs.length + ' याद एक साथ।</div>';
  const links = '<div class="rm-lb">Google Calendar में एक-एक करके</div>' + evs.slice(0, 4).map(function (e) { return '<a class="rm-gl" href="' + rmEsc(g(e)) + '" target="_blank" rel="noopener noreferrer"><span><b>' + rmEsc(e.title) + '</b>' + at(e) + '</span>' + RM_ICO.chev + '</a>'; }).join('');
  rmSheetShow(mode ? 'सेव हो गया' : 'फ़ोन के calendar में जोड़ें',
    '<div class="rm-hint rm-left">ऐप बंद होने पर अभी यह ऐप खुद notification नहीं भेज सकती। फ़ोन के calendar में जोड़ने पर याद वहीं से आएगी।' + (mode === 'edit' ? ' <b>पहले जोड़ा हुआ पुराना event calendar से हटा दें।</b>' : '') + '</div>'
    + (evs.length ? (android ? links + file : file + links) : '<div class="rm-hint rm-left">आगे की कोई याद बाकी नहीं है।</div>')
    + '<button type="button" class="rm-all" onclick="rmClose()">' + (mode ? 'अभी नहीं' : 'बंद करें') + '</button>');
}

/* ---------- व्रत-त्योहार और छुट्टी के पेज की घंटी ---------- */
function rmFestSaved(ms) { return rmAll().filter(function (r) { return r.kind === 'fest' && rfOn(r, ms); }); }
function rmBellHTML(dateObj, label, hol) {
  const ms = Date.UTC(dateObj.getUTCFullYear(), dateObj.getUTCMonth(), dateObj.getUTCDate());
  try { if (ms < rmTodayMs() || (hol && rfSplit(label).every(function (x) { return RF_HOL_SKIP.test(x.text); })) || !rfDayNames(ms, hol).length) return ''; } catch (e) { return ''; }
  const on = rmFestSaved(ms).length > 0;
  return '<button type="button" class="rm-bell' + (on ? ' on' : '') + '" onclick="rmBell(' + ms + ',' + !!hol + ',event)" aria-label="' + rmEsc(label) + (on ? ': रिमाइंडर सेव है' : ': रिमाइंडर लगाएँ') + '">' + RM_ICO.bell + '</button>';
}
function rmBell(ms, hol, ev) {
  if (ev) ev.stopPropagation();
  const saved = rmFestSaved(ms), left = rfDayNames(ms, hol).filter(function (n) { return !saved.some(function (r) { return r.key === n.key && r.grp === n.grp; }); });
  if (!saved.length) { rmOpenForm('', left); return; }
  _rm = null;
  rmSheetShow(rmFmtDate(ms), saved.map(function (r) { return rmRowHTML({ r: r, part: 'main', ms: ms }); }).join('') + (left.length ? '<button type="button" class="rm-all" onclick="rmBellMore(' + ms + ',' + !!hol + ')">इस दिन का दूसरा रिमाइंडर जोड़ें</button>' : ''));
}
function rmBellMore(ms, hol) {
  const saved = rmFestSaved(ms);
  rmOpenForm('', rfDayNames(ms, hol).filter(function (n) { return !saved.some(function (r) { return r.key === n.key && r.grp === n.grp; }); }));
}

/* ---------- App Settings: Notifications ---------- */
// [key, नाम, शुरू में चालू]
const SP_NOTIF_RM = [['rmShraddh', 'श्राद्ध और बरसी', true], ['rmFest', 'व्रत-त्योहार और छुट्टी', true], ['rmOther', 'तिथि और अपनी तारीख़', true]];
const SP_NOTIF_PCH = [['tithi', 'तिथि बदलने पर', true], ['rahu', 'राहु काल', true], ['abhijit', 'अभिजीत मुहूर्त', true], ['bhadra', 'भद्रा', true], ['surya', 'संक्रांति', true],
  ['nak', 'नक्षत्र बदलने पर', false], ['chogh', 'चौघड़िया बदलने पर', false], ['hora', 'होरा बदलने पर', false], ['yoga', 'योग बदलने पर', false], ['karana', 'करण बदलने पर', false], ['chandra', 'चंद्र राशि बदलने पर', false], ['kaal', 'बाकी शुभ-अशुभ काल', false]];
function spNotifGet() {
  const s = (typeof getAppSettings === 'function' && getAppSettings().notif) || {}, o = {};
  SP_NOTIF_RM.concat(SP_NOTIF_PCH).forEach(function (x) { o[x[0]] = typeof s[x[0]] === 'boolean' ? s[x[0]] : x[2]; });
  return o;
}
function spNotifKaalKey(label) { return label.indexOf('राहु') >= 0 ? 'rahu' : label.indexOf('अभिजीत') >= 0 || label.indexOf('अभिजित') >= 0 ? 'abhijit' : label.indexOf('भद्रा') >= 0 ? 'bhadra' : 'kaal'; }
function spNotifToggle(key, on) { const s = getAppSettings(); s.notif = Object.assign({}, s.notif); s.notif[key] = !!on; saveAppSettings(s); }
function spNotifRender() {
  const cur = spNotifGet();
  [['sp-notif-rm', SP_NOTIF_RM], ['sp-notif-pch', SP_NOTIF_PCH]].forEach(function (g) {
    const el = rmEl(g[0]); if (!el) return;
    el.innerHTML = g[1].map(function (x) {
      return '<div class="settings-toggle-row rm-set"><div class="settings-toggle-text" id="ntl-' + x[0] + '">' + x[1] + '</div><label class="switch"><input type="checkbox" aria-labelledby="ntl-' + x[0] + '"' + (cur[x[0]] ? ' checked' : '') + ' onchange="spNotifToggle(\'' + x[0] + '\',this.checked)"><span class="switch-track"></span></label></div>';
    }).join('');
  });
}

document.addEventListener('DOMContentLoaded', function () {
  const b = rmEl('rm-body'); if (!b) return;
  b.addEventListener('click', rmFormClick); b.addEventListener('input', rmFormInput); b.addEventListener('change', rmFormInput);
});
