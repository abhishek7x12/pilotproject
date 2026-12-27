/* Simple Panchang — मेरा पंचांग स्कोर
 * अंक दो तरह से:
 *  1) WhatsApp शेयर (सबसे ज़्यादा): हर दिन का पहला शेयर +20। लगातार 7, 14… दिन पर +50 बोनस, 21, 42… पर +150।
 *     महीने में एक छूटा दिन अपने आप माफ़। होम का "कॉपी" बटन अंक नहीं देता।
 *  2) ऐप का इस्तेमाल (engage.js से, एक दिन में अधिकतम 15, चुपचाप जुड़ते हैं):
 *     - दिन के हर हिस्से (10 बजे से पहले / 10 से 6 / 6 के बाद) में पहली असली विज़िट (20 सेकंड सक्रिय) +2
 *     - तीनों हिस्से पूरे होने पर +2
 *     - हर 3 मिनट सक्रिय इस्तेमाल +1 (अधिकतम 3)
 *     - उस दिन खोला हर नया पेज +1 (अधिकतम 4)
 *     - किसी पेज पर ज़िंदगी में पहली बार जाने पर +5 (एक बार)
 * स्तर कुल अंक से: 100 नव साधक, 400 साधक, 1200 सेवक, 3000 प्रचारक, 6000 पंचांग रत्न।
 * नया स्तर: ⋮ मेन्यू पर छोटा बिंदु और प्रोफ़ाइल के आगे "नया स्तर", प्रोफ़ाइल खोलते ही हटते हैं।
 * डेटा सिर्फ़ इसी फ़ोन में (localStorage: sp_score_v2)। पुराना sp_share_score_v1 एक बार इसमें जुड़ जाता है।
 * यह फ़ाइल share.js के बाद और ui.js से पहले लोड होनी चाहिए; engage.js इसके बाद।
 */
const SP_SCORE_KEY = 'sp_score_v2';
const SP_SCORE_OLD_KEY = 'sp_share_score_v1';
const SP_SCORE_SHARE_PTS = 20;
const SP_SCORE_DAY_MAX = SP_SCORE_SHARE_PTS + 15; // "आज X / 35"
const SP_SCORE_KEEP_DAYS = 60;
const SP_SCORE_LEVELS = [
  { at: 100, name: 'नव साधक' },
  { at: 400, name: 'साधक' },
  { at: 1200, name: 'सेवक' },
  { at: 3000, name: 'प्रचारक' },
  { at: 6000, name: 'पंचांग रत्न' }
];
const SP_SCORE_PAGES = {
  'page-vrattyohar': 'व्रत-त्योहार', 'page-holidays': 'छुट्टियाँ', 'page-choghadiya': 'चौघड़िया', 'page-hora': 'होरा',
  'page-moon': 'चंद्र', 'page-fullpanchang': 'पूरा पंचांग', 'page-element-detail': 'विवरण'
};
const SP_SCORE_PART_NAMES = ['सुबह', 'दिन', 'शाम'];

/* ---------- दिन के सहायक (YYYY-MM-DD, फ़ोन के समय से) ---------- */
function spScorePad(n) { return (n < 10 ? '0' : '') + n; }
function spScoreDayKey(d) { return d.getFullYear() + '-' + spScorePad(d.getMonth() + 1) + '-' + spScorePad(d.getDate()); }
function spScoreDayNo(key) { const p = key.split('-'); return Math.round(Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000); }
function spScoreKeyFromNo(no) { const d = new Date(no * 86400000); return d.getUTCFullYear() + '-' + spScorePad(d.getUTCMonth() + 1) + '-' + spScorePad(d.getUTCDate()); }
function spScoreToday() { return spScoreDayKey(new Date()); }
// दिन के हिस्से: 0 = 10 बजे से पहले, 1 = 10 से शाम 6, 2 = शाम 6 के बाद
function spScorePart(d) { const h = (d || new Date()).getHours(); return h < 10 ? 0 : (h < 18 ? 1 : 2); }

/* ---------- सेव / पढ़ना ---------- */
function spScoreEmpty() {
  return { v: 2, points: 0, activeDays: 0, maxDay: '', lvlSeen: -1, seen: {}, days: {},
    share: { days: [], total: 0, streak: 0, best: 0, last: '', grace: {} } };
}
function spScoreNewDay() { return { p: [0, 0, 0], ap: [0, 0, 0], a: 0, tp: 0, sp: 0, pg: [], dc: 0, sh: 0, on: 0 }; }
function spScoreClean(s) {
  const e = spScoreEmpty();
  if (!s || typeof s !== 'object') return e;
  e.points = Math.max(0, +s.points || 0);
  e.activeDays = Math.max(0, +s.activeDays || 0);
  e.maxDay = typeof s.maxDay === 'string' ? s.maxDay : '';
  e.lvlSeen = isFinite(+s.lvlSeen) ? +s.lvlSeen : -1;
  e.seen = (s.seen && typeof s.seen === 'object') ? s.seen : {};
  if (s.days && typeof s.days === 'object') {
    Object.keys(s.days).forEach(function (k) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) return;
      const d = s.days[k] || {}, n = spScoreNewDay();
      ['p', 'ap'].forEach(function (f) { if (Array.isArray(d[f]) && d[f].length === 3) n[f] = d[f].map(function (x) { return Math.max(0, +x || 0); }); });
      ['a', 'tp', 'sp', 'dc', 'sh', 'on'].forEach(function (f) { n[f] = Math.max(0, +d[f] || 0); });
      n.pg = Array.isArray(d.pg) ? d.pg.filter(function (x) { return SP_SCORE_PAGES[x]; }).slice(0, 4) : [];
      e.days[k] = n;
    });
  }
  const sh = s.share || {};
  e.share = {
    days: Array.isArray(sh.days) ? sh.days.filter(function (k) { return /^\d{4}-\d{2}-\d{2}$/.test(k); }) : [],
    total: Math.max(0, +sh.total || 0), streak: Math.max(0, +sh.streak || 0), best: Math.max(0, +sh.best || 0),
    last: typeof sh.last === 'string' ? sh.last : '', grace: (sh.grace && typeof sh.grace === 'object') ? sh.grace : {}
  };
  return e;
}
// पुराने (सिर्फ़ शेयर वाले) स्कोर को एक बार नए में जोड़ना — किसी का स्कोर नहीं घटता
function spScoreMigrate() {
  let old = null;
  try { old = JSON.parse(localStorage.getItem(SP_SCORE_OLD_KEY) || 'null'); } catch (e) { old = null; }
  const s = spScoreEmpty();
  if (!old || !Array.isArray(old.days)) return s;
  s.points = Math.max(0, +old.points || 0);
  s.share = spScoreClean({ share: old }).share;
  const t = spScoreDayNo(spScoreToday());
  s.share.days.forEach(function (k) {
    if (t - spScoreDayNo(k) >= SP_SCORE_KEEP_DAYS) return;
    const d = spScoreNewDay(); d.sh = 10; d.on = 1; s.days[k] = d; // पुराने नियम में शेयर के 10 अंक थे
  });
  s.activeDays = s.share.days.length;
  s.lvlSeen = spScoreLevelIndex(s.points); // पहले से मिला स्तर "नया" नहीं दिखेगा
  return s;
}
let SP_SCORE_S = null, SP_SCORE_DIRTY = false;
function spScoreState() {
  if (SP_SCORE_S) return SP_SCORE_S;
  let raw = null;
  try { raw = localStorage.getItem(SP_SCORE_KEY); } catch (e) { raw = null; }
  if (raw) { try { SP_SCORE_S = spScoreClean(JSON.parse(raw)); } catch (e) { SP_SCORE_S = spScoreEmpty(); } }
  else { SP_SCORE_S = spScoreMigrate(); SP_SCORE_DIRTY = true; spScoreFlush(); }
  return SP_SCORE_S;
}
function spScoreFlush() {
  if (!SP_SCORE_S || !SP_SCORE_DIRTY) return;
  // 60 दिन से पुराने दिन हटाना
  const t = spScoreDayNo(spScoreToday());
  Object.keys(SP_SCORE_S.days).forEach(function (k) { if (t - spScoreDayNo(k) >= SP_SCORE_KEEP_DAYS) delete SP_SCORE_S.days[k]; });
  if (SP_SCORE_S.share.days.length > 400) SP_SCORE_S.share.days = SP_SCORE_S.share.days.slice(-400);
  try { localStorage.setItem(SP_SCORE_KEY, JSON.stringify(SP_SCORE_S)); SP_SCORE_DIRTY = false; } catch (e) { }
}

/* ---------- अंक जोड़ना ---------- */
function spScoreDay(s, key) { if (!s.days[key]) s.days[key] = spScoreNewDay(); return s.days[key]; }
function spScoreDayPts(d) { return d ? 2 * (d.p[0] + d.p[1] + d.p[2]) + 2 * d.sp + d.tp + d.pg.length + d.dc + d.sh : 0; }
function spScoreAdd(s, d, n) {
  if (!n) return;
  if (!d.on) { d.on = 1; s.activeDays += 1; }
  s.points += n;
  SP_SCORE_DIRTY = true;
}
// फ़ोन की तारीख पीछे की गई हो तो इस्तेमाल के अंक नहीं
function spScoreDateOk(s, today) {
  if (s.maxDay && today < s.maxDay) return false;
  if (s.maxDay !== today) { s.maxDay = today; SP_SCORE_DIRTY = true; }
  return true;
}

// engage.js हर कुछ सेकंड में बुलाता है: sec = सक्रिय सेकंड, page = 5 सेकंड से खुला पेज (या '')
function spScoreUsageTick(sec, page, now) {
  const s = spScoreState(), at = now || new Date(), today = spScoreDayKey(at);
  if (!spScoreDateOk(s, today)) return 0;
  const d = spScoreDay(s, today), part = spScorePart(at);
  const before = s.points;
  sec = Math.max(0, Math.min(15, +sec || 0));
  d.a += sec; d.ap[part] += sec; SP_SCORE_DIRTY = true;
  if (!d.p[part] && d.ap[part] >= 20) { d.p[part] = 1; spScoreAdd(s, d, 2); }
  if (!d.sp && d.p[0] && d.p[1] && d.p[2]) { d.sp = 1; spScoreAdd(s, d, 2); }
  const tp = Math.min(3, Math.floor(d.a / 180));
  if (tp > d.tp) { spScoreAdd(s, d, tp - d.tp); d.tp = tp; }
  if (page && SP_SCORE_PAGES[page]) {
    if (d.pg.indexOf(page) === -1 && d.pg.length < 4) { d.pg.push(page); spScoreAdd(s, d, 1); }
    if (!s.seen[page]) { s.seen[page] = 1; d.dc += 5; spScoreAdd(s, d, 5); }
  }
  if (s.points !== before) spScoreLevelBadge();
  return s.points - before;
}

/* ---------- शेयर ---------- */
// आज का शेयर जोड़ना। लौटाता है: { already } या { pts, bonus, bonusFor, graceUsed, levelUp }
function spScoreRecord(s, today) {
  const sh = s.share;
  if (sh.last === today || sh.days.indexOf(today) !== -1) return { already: true };
  const prevLvl = spScoreLevelIndex(s.points);
  let graceUsed = false;
  if (!sh.last) sh.streak = 1;
  else {
    const gap = spScoreDayNo(today) - spScoreDayNo(sh.last);
    if (gap === 1) sh.streak += 1;
    else if (gap === 2) {
      const missed = spScoreKeyFromNo(spScoreDayNo(sh.last) + 1), month = missed.slice(0, 7);
      if (!sh.grace[month]) { sh.grace[month] = missed; graceUsed = true; sh.streak += 1; }
      else sh.streak = 1;
    } else sh.streak = 1; // फ़ोन की तारीख पीछे होने (gap ≤ 0) पर भी नई गिनती
  }
  let bonus = 0, bonusFor = 0;
  if (sh.streak % 21 === 0) { bonus = 150; bonusFor = sh.streak; }
  else if (sh.streak % 7 === 0) { bonus = 50; bonusFor = sh.streak; }
  const pts = SP_SCORE_SHARE_PTS + bonus;
  const totalBefore = Math.max(sh.total, sh.days.length);
  sh.best = Math.max(sh.best, sh.streak);
  sh.last = today;
  sh.days.push(today); sh.days.sort();
  sh.total = totalBefore + 1;
  if (!s.maxDay || today > s.maxDay) s.maxDay = today;
  const d = spScoreDay(s, today);
  d.sh += pts;
  spScoreAdd(s, d, pts);
  const lvl = spScoreLevelIndex(s.points);
  return { already: false, pts: pts, bonus: bonus, bonusFor: bonusFor, graceUsed: graceUsed, levelUp: lvl > prevLvl ? SP_SCORE_LEVELS[lvl] : null };
}
// आज के दिन के हिसाब से शेयर के लगातार दिन (टूट गया हो तो 0)
function spScoreLiveStreak(s, today) {
  const sh = s.share;
  if (!sh.last) return 0;
  const gap = spScoreDayNo(today) - spScoreDayNo(sh.last);
  if (gap <= 1) return sh.streak;
  if (gap === 2) return sh.grace[spScoreKeyFromNo(spScoreDayNo(sh.last) + 1).slice(0, 7)] ? 0 : sh.streak;
  return 0;
}
function spScoreGraceLeft(s, today) { return s.share.grace[today.slice(0, 7)] ? 0 : 1; }

/* ---------- स्तर ---------- */
function spScoreLevelIndex(points) {
  let i = -1;
  SP_SCORE_LEVELS.forEach(function (L, k) { if (points >= L.at) i = k; });
  return i;
}
function spScoreLevel(points) {
  const i = spScoreLevelIndex(points), cur = i >= 0 ? SP_SCORE_LEVELS[i] : null, next = SP_SCORE_LEVELS[i + 1] || null;
  const from = cur ? cur.at : 0;
  const pct = next ? Math.max(0, Math.min(100, Math.round((points - from) / (next.at - from) * 100))) : 100;
  return { i: i, cur: cur, next: next, left: next ? next.at - points : 0, pct: pct };
}

/* ---------- नया स्तर: ⋮ पर बिंदु, मेन्यू में "नया स्तर" ---------- */
function spScoreLevelBadge() {
  const s = spScoreState(), i = spScoreLevelIndex(s.points), on = i >= 0 && i > s.lvlSeen;
  const dot = spScoreEl('sp-lv-dot'), tag = spScoreEl('sp-lv-new');
  if (dot) {
    if (on && dot.hidden) { dot.hidden = false; dot.classList.remove('is-pulse'); void dot.offsetWidth; if (!spScoreCalm()) dot.classList.add('is-pulse'); }
    else if (!on) dot.hidden = true;
  }
  if (tag) { tag.hidden = !on; if (on) tag.textContent = 'नया स्तर: ' + SP_SCORE_LEVELS[i].name; }
  const btn = spScoreEl('header-settings-btn');
  if (btn) btn.setAttribute('aria-label', on ? 'मेनू — नया स्तर मिला' : 'मेनू');
}
function spScoreLevelSeen() {
  const s = spScoreState(), i = spScoreLevelIndex(s.points);
  if (s.lvlSeen !== i) { s.lvlSeen = i; SP_SCORE_DIRTY = true; spScoreFlush(); }
  spScoreLevelBadge();
}

/* ---------- होम के WhatsApp बटन पर "+20 अंक": आज का शेयर बाकी हो तभी ---------- */
function spScoreShareHint() {
  const el = spScoreEl('sp-wa-pts');
  if (!el) return;
  const sh = spScoreState().share, today = spScoreToday();
  const due = sh.last !== today && sh.days.indexOf(today) === -1;
  if (due && el.hidden) el.textContent = '+' + SP_SCORE_SHARE_PTS + ' अंक';
  if (el.hidden === due) el.hidden = !due;
}

/* ---------- सहायक ---------- */
function spScoreEl(id) { return document.getElementById(id); }
function spScoreSet(id, text) { const el = spScoreEl(id); if (el) el.textContent = text; }
function spScoreShow(id, on) { const el = spScoreEl(id); if (el) el.hidden = !on; }
function spScoreCalm() {
  try {
    if (document.documentElement.classList.contains('lite')) return true;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) { return false; }
}

/* ---------- इनाम (शेयर पूरा होने पर share.js से) ---------- */
function spScoreAward() {
  const s = spScoreState(), today = spScoreToday();
  const r = spScoreRecord(s, today);
  spScoreShareHint();
  if (r.already) {
    if (typeof spShareNote === 'function') spShareNote('आज के अंक मिल चुके हैं, धन्यवाद');
    return;
  }
  if (r.levelUp) s.lvlSeen = spScoreLevelIndex(s.points); // इनाम कार्ड में ही बता दिया
  SP_SCORE_DIRTY = true; spScoreFlush();
  spScoreLevelBadge();
  spScoreShowReward(s, r, today);
  if (spScoreEl('page-profile') && spScoreEl('page-profile').style.display !== 'none') spScoreRenderProfile();
}

const SP_RW = { t: 0 };
function spScoreShowReward(s, r, today) {
  const box = spScoreEl('sp-rw');
  if (!box) return;
  const lvl = spScoreLevel(s.points);
  spScoreSet('sp-rw-pts', '+' + r.pts + ' अंक');
  spScoreSet('sp-rw-title', r.levelUp ? 'नया स्तर: ' + r.levelUp.name + '!' : 'धन्यवाद! आज का पंचांग शेयर हुआ');
  spScoreSet('sp-rw-bonus', r.bonus ? r.bonusFor + ' दिन लगातार का बोनस +' + r.bonus : '');
  spScoreShow('sp-rw-bonus', !!r.bonus);
  spScoreSet('sp-rw-streak', s.share.streak + ' दिन लगातार');
  spScoreSet('sp-rw-today', 'आज: ' + spScoreDayPts(s.days[today]) + ' अंक • कुल ' + s.points);
  spScoreSet('sp-rw-grace', r.graceUsed ? 'एक दिन छूटा था — इस महीने की छूट से लगातार दिन बचे रहे' : '');
  spScoreShow('sp-rw-grace', r.graceUsed);
  spScoreSet('sp-rw-lvl', lvl.cur ? lvl.cur.name : 'अभी कोई नहीं');
  spScoreSet('sp-rw-next', lvl.next ? lvl.next.name + ' तक ' + lvl.left + ' अंक' : 'सबसे ऊँचा स्तर');
  const fill = spScoreEl('sp-rw-fill');
  const calm = spScoreCalm();
  box.classList.toggle('is-calm', calm);
  // पंखुड़ियाँ: हल्के फ़ोन या "कम एनिमेशन" में नहीं
  const pet = spScoreEl('sp-rw-petals');
  if (pet) {
    pet.textContent = '';
    if (!calm) {
      const colors = ['#FF9A2E', '#F2C94C', '#E8577A', '#FF7A2E', '#F7B267'];
      for (let i = 0; i < 12; i++) {
        const sp = document.createElement('span');
        sp.className = 'sp-rw-petal';
        sp.style.left = ((i * 8.3 + 3) % 97) + '%';
        sp.style.background = colors[i % colors.length];
        sp.style.animationDuration = (3.4 + (i % 5) * 0.7) + 's';
        sp.style.animationDelay = (-(i * 0.55) % 3) + 's';
        pet.appendChild(sp);
      }
    }
  }
  if (fill) fill.style.width = calm ? lvl.pct + '%' : '0%';
  box.style.display = 'flex';
  document.body.style.overflow = 'hidden';
  if (typeof spModalOpened === 'function') spModalOpened('sp-rw', function () { spScoreHideReward(true); });
  try { if (navigator.vibrate && !calm) navigator.vibrate([18, 60, 28]); } catch (e) { }
  if (fill && !calm) requestAnimationFrame(function () { requestAnimationFrame(function () { fill.style.width = lvl.pct + '%'; }); });
  const ok = spScoreEl('sp-rw-ok');
  if (ok) { try { ok.focus({ preventScroll: true }); } catch (e) { } }
  clearTimeout(SP_RW.t);
  SP_RW.t = setTimeout(function () { spScoreHideReward(); }, 6000); // पढ़ने भर का समय, फिर अपने आप
}
function spScoreHideReward(fromBack) {
  clearTimeout(SP_RW.t);
  const box = spScoreEl('sp-rw');
  if (!box || box.style.display === 'none') return;
  box.style.display = 'none';
  if (typeof spAnimOut === 'function') spAnimOut(box, 'sp-out');
  document.body.style.overflow = '';
  if (!fromBack && typeof spModalClosed === 'function') spModalClosed('sp-rw');
  const pet = spScoreEl('sp-rw-petals'); if (pet) pet.textContent = '';
}
// कार्ड पर टैप होते ही अपने-आप बंद होना रुके, ताकि यूज़र आराम से पढ़ सके
function spScoreHold() { clearTimeout(SP_RW.t); }
// इनाम कार्ड का "स्कोर देखें": सीधे स्कोर का पॉपअप
function spScoreOpenFromReward() {
  spScoreHideReward();
  setTimeout(spScoreSheetOpen, 120); // इतिहास (history.back) पूरा होने के बाद
}

/* ---------- स्कोर का पॉपअप (पूरा विवरण) ---------- */
function spScoreSheetOpen() {
  const m = spScoreEl('sp-sc-modal');
  if (!m || m.style.display === 'flex') return;
  spScoreRenderProfile();
  ['sp-sc-rules', 'sp-sc-benefit'].forEach(function (id) { const r = spScoreEl(id); if (r) r.open = false; });
  m.style.display = 'flex';
  document.body.style.overflow = 'hidden';
  const sheet = spScoreEl('sp-sc-sheet'); if (sheet) sheet.scrollTop = 0;
  if (typeof spModalOpened === 'function') spModalOpened('sp-sc-modal', spScoreSheetClose);
  const x = spScoreEl('sp-sc-x'); if (x) { try { x.focus({ preventScroll: true }); } catch (e) { } }
}
function spScoreSheetClose() {
  const m = spScoreEl('sp-sc-modal');
  if (!m || m.style.display === 'none') return;
  m.style.display = 'none';
  document.body.style.overflow = '';
  if (typeof spModalClosed === 'function') spModalClosed('sp-sc-modal');
  const c = spScoreEl('sp-sm-card'); if (c && c.offsetParent) { try { c.focus({ preventScroll: true }); } catch (e) { } }
}
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') spScoreSheetClose(); });

/* ---------- प्रोफ़ाइल का छोटा कार्ड और पॉपअप, दोनों: मेरा पंचांग स्कोर ---------- */
function spScoreRenderProfile(fromTick) {
  if (!spScoreEl('sp-sc-card')) return;
  const s = spScoreState(), today = spScoreToday(), lvl = spScoreLevel(s.points), d = s.days[today];
  if (!fromTick) spScoreLevelSeen(); // प्रोफ़ाइल देख ली: बिंदु हटे
  spScoreSet('sp-sc-points', String(s.points));
  spScoreSet('sp-sm-points', String(s.points));
  ['sp-sm-lvl', 'sp-sc-lvl'].forEach(function (id) {
    spScoreSet(id, lvl.cur ? lvl.cur.name : '');
    spScoreSet(id + 'tag', lvl.cur ? 'स्तर' : 'अभी कोई स्तर नहीं');
  });
  spScoreSet('sp-sc-best', 'शेयर रिकॉर्ड: ' + s.share.best + ' दिन');

  // आज
  const tp = spScoreDayPts(d);
  spScoreSet('sp-sc-today-val', tp + ' / ' + SP_SCORE_DAY_MAX);
  spScoreSet('sp-sm-today-val', tp + ' / ' + SP_SCORE_DAY_MAX);
  ['sp-sc-today-fill', 'sp-sm-fill'].forEach(function (id) {
    const tf = spScoreEl(id); if (tf) tf.style.width = Math.min(100, Math.round(tp / SP_SCORE_DAY_MAX * 100)) + '%';
  });
  const cur = spScorePart();
  for (let i = 0; i < 3; i++) {
    const c = spScoreEl('sp-sc-part-' + i);
    if (!c) continue;
    const done = !!(d && d.p[i]);
    c.classList.toggle('is-done', done);
    c.classList.toggle('is-now', !done && i === cur);
    c.setAttribute('aria-label', SP_SCORE_PART_NAMES[i] + (done ? ': हो गया' : ': बाकी'));
  }
  const shared = !!(d && d.sh);
  const sc = spScoreEl('sp-sc-part-s');
  if (sc) { sc.classList.toggle('is-done', shared); sc.setAttribute('aria-label', 'शेयर' + (shared ? ': हो गया' : ': बाकी')); }

  // आँकड़े
  spScoreSet('sp-sc-streak', String(spScoreLiveStreak(s, today)));
  spScoreSet('sp-sc-active', String(s.activeDays));
  spScoreSet('sp-sc-pages', Object.keys(s.seen).filter(function (k) { return SP_SCORE_PAGES[k]; }).length + '/' + Object.keys(SP_SCORE_PAGES).length);

  // स्तर
  spScoreSet('sp-sc-next', lvl.next ? 'अगला स्तर: ' + lvl.next.name : 'आपने सबसे ऊँचा स्तर पा लिया है');
  spScoreSet('sp-sc-left', lvl.next ? lvl.left + ' अंक बाकी' : '');
  const fill = spScoreEl('sp-sc-fill'); if (fill) fill.style.width = lvl.pct + '%';
  const bar = spScoreEl('sp-sc-bar'); if (bar) bar.setAttribute('aria-valuenow', String(lvl.pct));
  spScoreSet('sp-sc-grace', spScoreGraceLeft(s, today) ? 'शेयर की छूट: इस महीने 1 दिन बाकी' : 'शेयर की छूट: इस महीने इस्तेमाल हो चुकी है');

  // पिछले 30 दिन: रंग की गहराई उस दिन के अंकों से
  const grid = spScoreEl('sp-sc-days');
  if (grid) {
    grid.textContent = '';
    const t = spScoreDayNo(today);
    let n = 0;
    for (let i = 29; i >= 0; i--) {
      const k = spScoreKeyFromNo(t - i), p = spScoreDayPts(s.days[k]), c = document.createElement('i');
      const lv = p <= 0 ? 0 : (p < 12 ? 1 : (p < 25 ? 2 : 3));
      if (lv) n++;
      c.className = 'sp-sc-day lv' + lv + (i === 0 ? ' is-today' : '');
      grid.appendChild(c);
    }
    grid.setAttribute('aria-label', 'पिछले 30 दिनों में ' + n + ' दिन सक्रिय');
  }
  // स्तर की पट्टियाँ
  const lvEl = spScoreEl('sp-sc-levels');
  if (lvEl && !fromTick) {
    lvEl.textContent = '';
    SP_SCORE_LEVELS.forEach(function (L) {
      const x = document.createElement('div');
      x.className = 'sp-sc-lv' + (s.points >= L.at ? ' is-done' : '');
      const b = document.createElement('b'); b.textContent = L.name;
      const sm = document.createElement('span'); sm.textContent = L.at + ' अंक';
      x.appendChild(b); x.appendChild(sm);
      lvEl.appendChild(x);
    });
  }
}

// ऐप खुलते ही मेन्यू का बिंदु और शेयर बटन का "+20 अंक" सही करना
(function () {
  const hint = function () { try { spScoreShareHint(); } catch (e) { } };
  const run = function () { try { spScoreLevelBadge(); } catch (e) { } hint(); };
  // रात 12 बजे नई तारीख लगने पर, ऐप खुला हो या वापस आए
  setInterval(function () { if (!document.hidden) hint(); }, 30000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) hint(); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
})();
