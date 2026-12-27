/* Simple Panchang — रिमाइंडर के लिए व्रत-त्योहार, छुट्टी और तिथि की खोज
 * नाम और तारीख़ें वहीं से आती हैं जहाँ से व्रत-त्योहार और छुट्टी के पेज बनते हैं (tyohar.js), इसलिए दोनों जगह तारीख़ एक रहती है।
 * रिमाइंडर नाम (key) से सेव होता है, तिथि से नहीं। '@' वाला key = "सभी एकादशी" जैसा समूह।
 * यह फ़ाइल reminders.js से पहले लोड होनी चाहिए।
 */
const RF_GROUPS = [
  { key: '@ekadashi', title: 'सभी एकादशी', re: /एकादशी/ }, { key: '@pradosh', title: 'सभी प्रदोष व्रत', re: /प्रदोष व्रत/ },
  { key: '@purnima', title: 'सभी पूर्णिमा', tithi: 14 }, { key: '@amavasya', title: 'सभी अमावस्या', tithi: 29 },
  { key: '@sankashti', title: 'सभी संकष्टी चतुर्थी', re: /संकष्टी/ }, { key: '@sankranti', title: 'सभी संक्रांति', re: /संक्रांति/ }
];
// साल में एक से ज़्यादा बार आने वाले नाम
const RF_MULTI = /^@|प्रदोष|मासिक|कालाष्टमी|विनायक चतुर्थी|दर्श|पुष्य|सोमवती|ग्रहण|शनिश्चरी|शनि अमावस्या|भौमवती/;
const RF_MAJOR = /^(मकर संक्रांति|गणतंत्र दिवस|वसंत पंचमी|महाशिवरात्रि|होलिका दहन|होली|चैत्र नवरात्रि प्रारंभ|राम नवमी|हनुमान जयंती|अक्षय तृतीया|गुरु पूर्णिमा|स्वतंत्रता दिवस|रक्षाबंधन|श्री कृष्ण जन्माष्टमी|गणेश चतुर्थी|शारदीय नवरात्रि प्रारंभ|विजयादशमी|करवा चौथ|धनतेरस|दीपावली|भाई दूज|छठ पूजा)$/;
const RF_HOL_SKIP = /शनिवार|रविवार|अवकाश|समापन|पूर्व संध्या|अतिरिक्त दिन/;
const RF_ALIAS = [[/दिवाली|दीवाली|दिपावली/g, 'दीपावली'], [/राखी/g, 'रक्षाबंधन'], [/दसहरा|दशेरा/g, 'दशहरा'], [/भैया\s*दूज/g, 'भाई दूज'], [/ग्यारस/g, 'एकादशी'], [/पूनम/g, 'पूर्णिमा'], [/अमावस(?!्)/g, 'अमावस्या'], [/(गणेश|गणपति)\s*चौथ/g, 'गणेश चतुर्थी'], [/सुदी/g, 'शुक्ल'], [/[वब]दी(?=\s|$)/g, 'कृष्ण'],
  [/नववर्ष दिवस/g, 'नववर्ष'], [/(^|\s)15\s*(अगस्त|aug(ust)?)/g, ' स्वतंत्रता दिवस'], [/(^|\s)26\s*(जनवरी|jan(uary)?)/g, ' गणतंत्र दिवस'], [/(^|\s)2\s*(अक्टूबर|अक्तूबर|oct(ober)?)/g, ' गांधी जयंती'], [/(^|\s)25\s*(दिसंबर|दिसम्बर|dec(ember)?)/g, ' क्रिसमस'],
  [/republic( day)?/g, 'गणतंत्र दिवस'], [/independence( day)?/g, 'स्वतंत्रता दिवस'], [/christmas|xmas/g, 'क्रिसमस'], [/new year/g, 'नववर्ष'], [/good friday/g, 'गुड फ़्राइडे'], [/easter/g, 'ईस्टर'], [/labou?r day|may day/g, 'मई दिवस'],
  [/diwali|deepawali|deepavali|dipawali|dipavali/g, 'दीपावली'], [/dussehra|dasara|dushera|dashahara/g, 'दशहरा'], [/rakhi|raksha ?bandhan/g, 'रक्षाबंधन'], [/\bteej\b/g, 'तीज'], [/\beid\b|\bid\b/g, 'ईद'], [/solar eclipse/g, 'सूर्य ग्रहण'], [/lunar eclipse/g, 'चंद्र ग्रहण'], [/eclipse/g, 'ग्रहण'], [/gandhi jayanti/g, 'गांधी जयंती'], [/\bnew moon\b/g, 'अमावस्या'], [/\bfull moon\b/g, 'पूर्णिमा']];

/* ---------- नाम मिलाना ---------- */
function rfNorm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[\u093C\u0903\u200c\u200d]/g, '').replace(/[ङञणनम]\u094D(?=[क-ह])/g, 'ं').replace(/ँ/g, 'ं')
    .replace(/ी/g, 'ि').replace(/ू/g, 'ु').replace(/ई/g, 'इ').replace(/ऊ/g, 'उ').replace(/ौ/g, 'ो').replace(/ै/g, 'े').replace(/व/g, 'ब')
    .replace(/[^\u0900-\u097Fa-z0-9]+/g, ' ').trim();
}
const RF_CONS = { 'क': 'k', 'ख': 'k', 'ग': 'g', 'घ': 'g', 'ङ': 'n', 'च': 'c', 'छ': 'c', 'ज': 'j', 'झ': 'j', 'ञ': 'n', 'ट': 't', 'ठ': 't', 'ड': 'd', 'ढ': 'd', 'ण': 'n', 'त': 't', 'थ': 't', 'द': 'd', 'ध': 'd', 'न': 'n', 'प': 'p', 'फ': 'p', 'ब': 'b', 'भ': 'b', 'म': 'n', 'य': '', 'र': 'r', 'ल': 'l', 'व': 'b', 'श': 's', 'ष': 's', 'स': 's', 'ह': '', 'ं': 'n', 'ृ': 'r', 'ऋ': 'r' };
// "karwa" और "करवा" दोनों से एक ही ढाँचा: krb
function rfSkel(w) {
  let o = '';
  if (/[a-z]/.test(w)) {
    o = w.replace(/x/g, 'ks').replace(/ch+/g, '1').replace(/c/g, 'k').replace(/1/g, 'c').replace(/z/g, 'j').replace(/f/g, 'p').replace(/[wv]/g, 'b').replace(/q/g, 'k').replace(/m/g, 'n');
    const f = o.charAt(0);
    o = (f === 'h' ? 'h' : /[aeiou]/.test(f) ? 'a' : '') + o.replace(/[aeiouyh]/g, '');
  } else {
    const f = w.charAt(0);
    o = f === 'ह' ? 'h' : /[अ-औ]/.test(f) && f !== 'ऋ' ? 'a' : '';
    for (const c of w) o += RF_CONS[c] || '';
  }
  return o.replace(/(.)\1+/g, '$1');
}
function rfCore(name) { return rfNorm(name.replace(/\([^)]*\)/g, ' ').replace(/(^|\s)(महर्षि|स्वामी|संत|श्री|भगवान|छत्रपति|महाराज|डॉ\.?|महात्मा|भीमराव|बाबासाहेब)(?=\s)/g, ' ')); }
// "क, ख (ग, घ) / च" → अलग-अलग नाम
function rfSplit(label) {
  const out = []; let dep = 0, cur = '';
  for (const c of String(label) + ',') {
    if (c === '(') dep++; else if (c === ')') dep = Math.max(0, dep - 1);
    if ((c === ',' || c === '/') && !dep) { if (cur.trim()) out.push(cur.trim()); cur = ''; } else cur += c;
  }
  return out.map(function (t) { return { key: t.replace(/\s*\([^)]*\)/g, '').replace(/\s*संवत \d+/, '').replace(/^नववर्ष दिवस$/, 'नववर्ष').replace(/\s+/g, ' ').trim(), text: t }; }).filter(function (x) { return x.key; });
}

/* ---------- महीने के सारे नाम ---------- */
let _rfMemo = {}, _rfSig = '';
function rfSig() { return [PCH.lat, PCH.lon, PCH.state || '', rmTz()].join('|'); }
function rfFix(key, m, d) { // हर साल एक ही तारीख़ वाली छुट्टी
  return (/दिवस$|^नववर्ष$/.test(key) && !/तेग बहादुर|खेजड़ली/.test(key)) || /ज्योतिबा फुले|गाडगे महाराज|नारायण गुरु समाधि|मन्नम|^क्रिसमस$/.test(key) ? String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0') : '';
}
// { दिन: [{ key, text, grp: 'vrat'|'hol', hol: छुट्टी भी है, fix }] }
function rfMonth(y, m) {
  const sig = rfSig(), id = y + '-' + m;
  if (sig !== _rfSig) { _rfMemo = {}; _rfSig = sig; }
  if (_rfMemo[id]) return _rfMemo[id];
  const days = {}, ev = pchVratMonthEventsCached(y, m), slot = function (d) { return days[d] || (days[d] = []); };
  ev.forEach(function (e) { const a = slot(e.dateObj.getUTCDate()); rfSplit(e.label).forEach(function (x) { if (!a.some(function (z) { return z.key === x.key; })) a.push({ key: x.key, text: x.text, grp: 'vrat', hol: false, fix: '' }); }); });
  const dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  pchBuildPublicHolidays(dim - 1, { y: y, m: m, d: 1 }, ev).forEach(function (h) {
    const d = h.dateObj.getUTCDate();
    h.entries.forEach(function (en) {
      if (RF_HOL_SKIP.test(en.name.replace(/\([^)]*\)/g, ''))) return;
      rfSplit(en.name).forEach(function (x) {
        if (RF_HOL_SKIP.test(x.text)) return;
        const a = slot(d), c = rfCore(x.key), same = a.filter(function (z) { return rfCore(z.key) === c || (z.grp === 'vrat' && c.length >= 5 && (rfCore(z.text).indexOf(c) >= 0 || c.indexOf(rfCore(z.key)) >= 0)); })[0];
        if (same) { same.hol = true; return; }
        a.push({ key: x.key, text: x.text, grp: 'hol', hol: true, fix: rfFix(x.key, m, d) });
      });
    });
  });
  return (_rfMemo[id] = days);
}
// पूर्णिमा और अमावस्या हर महीने किसी नाम से सूची में नहीं होतीं, इसलिए सीधे सूर्योदय की तिथि से
function rfGroupTithi(key) { const g = RF_GROUPS.filter(function (z) { return z.key === key; })[0]; return g && g.tithi != null ? g.tithi : null; }
function rfMatch(r, x) {
  if (r.key.charAt(0) === '@') { const g = RF_GROUPS.filter(function (z) { return z.key === r.key; })[0]; return !!g && !!g.re && x.grp === 'vrat' && g.re.test(x.key); }
  return x.key === r.key && x.grp === r.grp;
}
function rfOn(r, ms) {
  const d = new Date(ms), gt = rfGroupTithi(r.key);
  if (gt != null) return rmNextTithi(gt, '*', 'udaya', ms) === ms;
  if (r.fix) return rmYmd(ms).slice(5) === r.fix;
  return (rfMonth(d.getUTCFullYear(), d.getUTCMonth())[d.getUTCDate()] || []).some(function (x) { return rfMatch(r, x); });
}
function rfScan(r, fromMs, months) {
  const f = new Date(fromMs);
  for (let i = 0; i < months; i++) {
    const t = new Date(Date.UTC(f.getUTCFullYear(), f.getUTCMonth() + i, 1)), y = t.getUTCFullYear(), m = t.getUTCMonth();
    if (r.grp === 'hol' && y > HOL_DB_YEAR) return null;
    const days = rfMonth(y, m);
    for (const d of Object.keys(days).map(Number).sort(function (a, b) { return a - b; })) {
      const ms = Date.UTC(y, m, d);
      if (ms >= fromMs && days[d].some(function (x) { return rfMatch(r, x); })) return ms;
    }
  }
  return null;
}
const _rfNext = {}, _rfSeen = {};
function rfNext(r, fromMs) {
  const gt = rfGroupTithi(r.key);
  if (gt != null) return rmNextTithi(gt, '*', 'udaya', fromMs);
  if (r.fix) { const y = new Date(fromMs).getUTCFullYear(), a = rmYmdMs(y + '-' + r.fix); return a >= fromMs ? a : rmYmdMs((y + 1) + '-' + r.fix); }
  const k = r.key + '|' + r.grp + '|' + rfSig(), id = k + '|' + fromMs;
  if (id in _rfNext) return _rfNext[id];
  let out = null, from = fromMs;
  if (!RF_MULTI.test(r.key)) { // सालाना नाम: पिछली मालूम तारीख़ से सीधे सही महीने पर, ताकि पूरा साल न गिनना पड़े
    const seen = _rfSeen[k] || (r.seen ? rmYmdMs(r.seen) : 0);
    if (seen && seen >= fromMs && seen - fromMs < 400 * RM_DAY) out = rfScan(r, Math.max(fromMs, seen - 3 * RM_DAY), 2);
    else if (seen && seen < fromMs) from = Math.max(fromMs, seen + 330 * RM_DAY);
  }
  if (out == null) out = rfScan(r, from, 14);
  if (out != null) _rfSeen[k] = out;
  return (_rfNext[id] = out);
}

/* ---------- खोज की सूची: आज से 14 महीने, थोड़ा-थोड़ा करके ताकि स्क्रीन न अटके ---------- */
const rfIdx = { sig: '', map: {}, done: 0, timer: null, cb: null };
function rfIdxAdd(k, o) { const c = rfIdx.map[k]; if (!c) rfIdx.map[k] = o; else if (o.hol) c.hol = true; }
function rfIdxStep() {
  const today = rmTodayMs(), t0 = new Date(today), t = new Date(Date.UTC(t0.getUTCFullYear(), t0.getUTCMonth() + rfIdx.done, 1)), y = t.getUTCFullYear(), m = t.getUTCMonth(), days = rfMonth(y, m);
  Object.keys(days).map(Number).sort(function (a, b) { return a - b; }).forEach(function (d) {
    const ms = Date.UTC(y, m, d); if (ms < today) return;
    days[d].forEach(function (x) {
      if (x.grp === 'hol') { // वही त्योहार पास की तारीख़ पर व्रत-त्योहार सूची में हो तो दोबारा नहीं
        const c = rfCore(x.key);
        if (Object.keys(rfIdx.map).some(function (k) { const v = rfIdx.map[k]; return v.grp === 'vrat' && v.core === c && Math.abs(v.ms - ms) <= 5 * RM_DAY; })) return;
      }
      rfIdxAdd(x.grp + '|' + x.key, { key: x.key, grp: x.grp, title: x.key, text: x.text, ms: ms, hol: x.hol, fix: x.fix, core: rfCore(x.key) });
      if (x.grp === 'vrat') RF_GROUPS.forEach(function (g) { if (rfMatch({ key: g.key }, x)) rfIdxAdd('vrat|' + g.key, { key: g.key, grp: 'vrat', title: g.title, text: g.title, ms: ms, hol: false, fix: '', core: '' }); });
    });
  });
  if (!rfIdx.done) RF_GROUPS.forEach(function (g) { if (g.tithi != null) rfIdxAdd('vrat|' + g.key, { key: g.key, grp: 'vrat', title: g.title, text: g.title, ms: rmNextTithi(g.tithi, '*', 'udaya', today), hol: false, fix: '', core: '' }); });
  rfIdx.done++;
}
function rfIdxBuild(cb) {
  const sig = rfSig() + '|' + rmTodayMs();
  rfIdx.cb = cb;
  if (rfIdx.sig !== sig) { rfIdx.sig = sig; rfIdx.map = {}; rfIdx.done = 0; }
  if (rfIdx.done >= 14 || rfIdx.timer) return;
  const run = function () {
    rfIdx.timer = null;
    if (rfIdx.done >= 14) return;
    try { rfIdxStep(); } catch (e) { console.error('Reminder search index failed:', e); rfIdx.done++; }
    if (rfIdx.cb) rfIdx.cb();
    if (rfIdx.done < 14) rfIdx.timer = setTimeout(run, 12);
  };
  rfIdx.timer = setTimeout(run, 30);
}

// छुट्टी का नाम जो पास की तारीख़ पर व्रत-त्योहार सूची में भी है
function rfDup(o) { return Object.keys(rfIdx.map).some(function (k) { const v = rfIdx.map[k]; return v.grp === 'vrat' && v.core === o.core && Math.abs(v.ms - o.ms) <= 5 * RM_DAY; }); }

/* ---------- खोज ---------- */
function rfQuery(q) { let s = ' ' + String(q).toLowerCase().normalize('NFC').replace(/[०-९]/g, function (c) { return c.charCodeAt(0) - 0x966; }).trim() + ' '; RF_ALIAS.forEach(function (a) { s = s.replace(a[0], a[1]); }); return s.trim(); }
function rfWordHit(tok, w) {
  if (/[a-z]/.test(tok)) { const k = rfSkel(tok); return k.length >= 2 && rfSkel(w).indexOf(k) === 0; }
  return w.indexOf(tok) === 0;
}
function rfExact(tok, w) { return /[a-z]/.test(tok) ? rfSkel(tok) === rfSkel(w) : tok === w; }
function rfTithiHits(toks) {
  let masa = '', pak = -1, num = -1, bad = false;
  toks.forEach(function (t) {
    const hit = function (n) { return t.length > 1 && rfWordHit(t, rfNorm(n)); };
    const m = MASA_NAMES.filter(hit)[0], n = TITHI_NAMES.slice(0, 15).findIndex(hit);
    if (hit('अमावस्या')) { num = 14; pak = 1; } else if (hit('पूर्णिमा')) { num = 14; pak = 0; }
    else if (hit('शुक्ल') && pak < 0) pak = 0; else if (hit('कृष्ण') && pak < 0) pak = 1; else if (hit('पक्ष')) return;
    else if (m && !masa) masa = m; else if (n >= 0 && num < 0) num = n; else bad = true;
  });
  if (bad || num < 0) return [];
  return (pak < 0 ? [0, 1] : [pak]).map(function (p) {
    const i = p * 15 + num, ms = rmNextTithi(i, masa || '*', 'udaya', rmTodayMs());
    return { kind: 'tithi', tithi: i, masa: masa || '*', title: rmTithiName(i, masa) + (masa ? '' : ' (हर महीने)'), ms: ms };
  });
}
function rfSearch(q) {
  const s = rfNorm(rfQuery(q));
  if (s.replace(/\s/g, '').length < 2) return [];
  const toks = s.split(' ').filter(Boolean), join = toks.join(''), out = [];
  Object.keys(rfIdx.map).forEach(function (k) {
    const o = rfIdx.map[k], n = rfNorm(o.key.charAt(0) === '@' ? o.title : o.text), words = n.split(' ');
    let sc = 0;
    const has = function (f) { return toks.every(function (t) { return words.some(function (w) { return f(t, w); }); }); }, exact = has(rfExact);
    if (n === s || (exact && toks.length === words.length)) sc = 6;
    else if (exact) sc = rfExact(toks[0], words[0]) ? 5 : 3.5; else if (n.replace(/ /g, '').indexOf(join) === 0) sc = 4;
    else if (has(rfWordHit)) sc = rfWordHit(toks[0], words[0]) ? 3 : 2;
    else if (join.length > 3 && n.replace(/ /g, '').indexOf(join) >= 0) sc = 1;
    if (!sc) return;
    if (o.grp === 'hol' && rfDup(o)) return;
    if (o.key.charAt(0) === '@') sc += exact ? 3 : /[a-z]/.test(s) ? 0 : 1.5; else if (RF_MAJOR.test(o.key)) sc += 0.5;
    out.push({ kind: 'fest', o: o, title: o.title, ms: o.ms, sc: sc });
  });
  out.sort(function (a, b) { return b.sc - a.sc || a.ms - b.ms; });
  const ti = rfTithiHits(toks);
  return toks.length > 1 && ti.length ? ti.concat(out.slice(0, 8)) : out.slice(0, 10).concat(ti);
}
function rfPopular() {
  return Object.keys(rfIdx.map).map(function (k) { return rfIdx.map[k]; }).filter(function (o) { return RF_MAJOR.test(o.key) && o.grp === 'vrat'; }).sort(function (a, b) { return a.ms - b.ms; }).slice(0, 5)
    .map(function (o) { return { kind: 'fest', o: o, title: o.title, ms: o.ms }; });
}
// पेज की घंटी: उस दिन के चुनने लायक नाम
function rfDayNames(ms, hol) {
  const d = new Date(ms), a = (rfMonth(d.getUTCFullYear(), d.getUTCMonth())[d.getUTCDate()] || []).filter(function (x) { return hol ? x.hol : x.grp === 'vrat'; });
  const out = a.map(function (x) { return { key: x.key, grp: x.grp, title: x.key, ms: ms, fix: x.fix }; });
  if (!hol) RF_GROUPS.forEach(function (g) { if (g.tithi != null ? rfOn({ key: g.key }, ms) : a.some(function (x) { return rfMatch({ key: g.key }, x); })) out.push({ key: g.key, grp: 'vrat', title: g.title, ms: ms, fix: '' }); });
  return out;
}
