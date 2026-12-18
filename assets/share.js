/* Simple Panchang — WhatsApp पर दैनिक पंचांग शेयर करना
 * - मैसेज हमेशा आज का होता है, आज के सूर्योदय के समय का, और यूज़र की GPS लोकेशन का।
 * - पंचांग मैन्युअल स्थान से चल रहा हो तो शेयर-शीट में "मेरे स्थान से पंचांग की गणना करें"
 *   चेकबॉक्स आता है; टिक करते ही ऐप का पंचांग GPS से बन जाता है और आगे भी GPS से चलता है।
 * - साथ में एक चौकोर इमेज जाती है: टॉगल चालू हो तो यूज़र की फ़ोटो और नाम वाला पंचांग कार्ड,
 *   बंद हो तो ऐप की चौकोर इमेज (images/og-square.jpg)।
 * यह फ़ाइल astro.js, panchang.js, location.js और tyohar.js के बाद लोड होनी चाहिए।
 */
const SP_SHARE_LINK = 'https://samajsneh.com/sp/';
const SP_SHARE_CARD_KEY = 'sp_share_photo_card';
const SP_SHARE_APP_IMG = 'assets/images/og-square.jpg';
const SP_SHARE = { tok: 0, gpsBusy: false, ready: false, file: null, text: '', thumbUrl: '' };

/* ---------- छोटे सहायक ---------- */
function spShareEl(id) { return document.getElementById(id); }
function spShareIsGps() {
  return typeof LM_GPS_NAME !== 'undefined' && PCH.name === LM_GPS_NAME && PCH.lat !== null && PCH.lon !== null;
}
function spShareCardOn() {
  try { return localStorage.getItem(SP_SHARE_CARD_KEY) !== '0'; } catch (e) { return true; }
}
function spShareSetCardOn(on) {
  try { localStorage.setItem(SP_SHARE_CARD_KEY, on ? '1' : '0'); } catch (e) { }
}
function spShareTz() { return PCH.tzOffsetMin || 330; }
function spShareT(d) { return fmtTime(d, spShareTz()); }
let spShareDay0 = null; // सूर्योदय वाले दिन की संख्या, अगले दिन के समय पर "(कल)" लगाने के लिए
function spShareKal(d) { return (spShareDay0 !== null && pchLocalDayNo(d, spShareTz()) > spShareDay0) ? ' (कल)' : ''; }
// "8:36 से 9:55 AM" — दोनों AM/PM एक जैसे हों तो एक ही बार लिखना, ताकि लाइन छोटी रहे
function spShareRange(a, b) {
  const x = spShareT(a), y = spShareT(b), ka = spShareKal(a), kb = spShareKal(b);
  if (!ka && x.slice(-2) === y.slice(-2)) return x.slice(0, -3) + ' से ' + y + kb;
  return x + ka + ' से ' + y + kb;
}
function spShareTak(jd, ref) { return jd ? pchTakText(toDate(jd), ref, spShareTz()) : ''; }
function spShareProfile() {
  try { return pchGetProfile(); } catch (e) { return { firstName: '', lastName: '', photo: '' }; }
}
function spShareProfileName() {
  const p = spShareProfile();
  return ((p.firstName || '') + ' ' + (p.lastName || '')).replace(/[*_~`]/g, '').replace(/\s+/g, ' ').trim();
}
function spSharePlace() {
  const place = String(PCH.place || '').trim(), state = String(PCH.state || '').trim();
  return { place: place, state: state && state !== place ? state : '' };
}

// आज के लिए गणना करते समय ऐप में चुना कोई दूसरा दिनांक बीच में न आए
function spShareToday(fn) {
  const saved = PCH.customDateTime;
  try { PCH.customDateTime = null; return fn(); } finally { PCH.customDateTime = saved; }
}

function spShareSunOn(y, m, d) {
  const tz = spShareTz();
  const b = Date.UTC(y, m, d), ymd = new Date(b).toISOString().slice(0, 10);
  try {
    const c = _sunTimesCache.get(PCH.lat + ',' + PCH.lon + ',' + ymd);
    if (c && c.sunrise && c.sunset) return { rise: c.sunrise, set: c.sunset };
  } catch (e) { }
  const r = pchApproxSunriseSetMin(y, m, d, tz);
  return { rise: new Date(b + (r.rise - tz) * 60000), set: new Date(b + (r.set - tz) * 60000) };
}

function spShareFestivals(y, m, d) {
  try {
    const prev = new Date(Date.UTC(y, m, d - 1));
    const list = pchBuildVratTyoharList(3, { y: prev.getUTCFullYear(), m: prev.getUTCMonth(), d: prev.getUTCDate() });
    const hit = list.filter(function (ev) {
      return ev.dateObj.getUTCFullYear() === y && ev.dateObj.getUTCMonth() === m && ev.dateObj.getUTCDate() === d;
    })[0];
    return hit && hit.label ? hit.label : '';
  } catch (e) { console.error('share festivals', e); return ''; }
}

/* ---------- आज का पंचांग: मैसेज और कार्ड के लिए डेटा ---------- */
function spShareCompute() {
  return spShareToday(function () {
    const tz = spShareTz();
    const loc = new Date(Date.now() + tz * 60000);
    const y = loc.getUTCFullYear(), m = loc.getUTCMonth(), d = loc.getUTCDate();
    const today = spShareSunOn(y, m, d), next = spShareSunOn(y, m, d + 1), prev = spShareSunOn(y, m, d - 1);
    const sunrise = today.rise, sunset = today.set, nextSunrise = next.rise;
    const wd = new Date(Date.UTC(y, m, d)).getUTCDay();
    spShareDay0 = pchLocalDayNo(sunrise, tz);

    const jd = julianDay(sunrise);
    const lon = sunMoonLongitudes(jd);
    const tithi = getTithi(lon.sun, lon.moon);
    const paksha = tithi.paksha.replace(/\s*पक्ष$/, '');
    const masa = getPurnimantMasa(jd, tithi.index);
    let samvat;
    try { samvat = vikramSamvatAt(jd); } catch (e) { samvat = vikramSamvat(sunrise); }
    const nak = getNakshatra(lon.moon, jd), yoga = getYoga(lon.sun, lon.moon, jd);
    const moonRS = findMoonRiseSet(localMidnightJD(sunrise, tz), PCH.lat, PCH.lon);
    const pl = spSharePlace();
    const dateText = d + ' ' + MONTH_NAMES_HI[m] + ' ' + y;

    const L = [];
    const add = function () { for (let i = 0; i < arguments.length; i++) L.push(arguments[i]); };

    add('🌞🚩 *।। ॐ ।।* 🚩🌞', '🕉️ *।। श्री गणेशाय नमः ।।* 🕉️', '🙏 *सुप्रभातम्* 🙏', '');
    add('🌐 *आज का पंचांग* 🌐');
    add('📅 *' + dateText + '*');
    add('🔔 *वार:* ' + WEEKDAY_NAMES[wd]);
    add('🌕 *तिथि:* ' + tithi.name, '     (' + spShareTak(findNextTransition(jd, tithiIndexAt), sunrise) + ')');
    add('🌙 *पक्ष:* ' + paksha);
    add('🗓️ *मास:* ' + masa);
    add('⭐ *नक्षत्र:* ' + nak, '     (' + spShareTak(findNextTransition(jd, nakshatraIndexAt), sunrise) + ')');
    add('🔱 *योग:* ' + yoga);
    add('🪔 *करण:* ' + getKarana(lon.sun, lon.moon));
    add('🌜 *चंद्र राशि:* ' + getChandraRashi(lon.moon, jd));
    add('☀️ *सूर्य राशि:* ' + getSuryaRashi(lon.sun, jd));
    add('🍂 *ऋतु:* ' + getDrikRitu(jd).replace(/\s*ऋतु$/, ''));
    add('🧭 *अयन:* ' + getAyan(jd), '');

    add('🌅 *सूर्योदय:* ' + spShareT(sunrise));
    add('🌇 *सूर्यास्त:* ' + spShareT(sunset));
    if (moonRS && moonRS.riseJD) add('🌙 *चंद्रोदय:* ' + spShareT(toDate(moonRS.riseJD)));
    add('');

    add('📜 *संवत*',
      '• *विक्रम संवत:* ' + samvat,
      '• *शक संवत:* ' + (samvat - 135),
      '• *कलियुगाब्द:* ' + (samvat + 3044),
      '• *वीर संवत:* ' + (samvat + 470),
      '• *बुद्ध संवत:* ' + (samvat + 487), '');

    const brahma = brahmaMuhurtWindow(sunrise), abhijit = abhijitWindow(sunrise, sunset);
    const vy = getVaraYogas(sunrise, nextSunrise, wd);
    add('✅ *शुभ मुहूर्त*',
      '• *ब्रह्म मुहूर्त:*', '   ' + spShareRange(brahma.start, brahma.end),
      '• *अभिजित मुहूर्त:*', '   ' + spShareRange(abhijit.start, abhijit.end));
    if (vy.sarvartha) add('• *सर्वार्थ सिद्धि योग:*', '   ' + spShareRange(vy.sarvartha.start, vy.sarvartha.end));
    if (vy.amrit) add('• *अमृत सिद्धि योग:*', '   ' + spShareRange(vy.amrit.start, vy.amrit.end));
    if (vy.pushya) add('• *' + vy.pushyaLabel + ':*', '   ' + spShareRange(vy.pushya.start, vy.pushya.end));
    add('');

    const rahu = kaalWindow(sunrise, sunset, wd, RAHU_SLOT);
    const yama = kaalWindow(sunrise, sunset, wd, YAMA_SLOT);
    const gulika = kaalWindow(sunrise, sunset, wd, GULIKA_SLOT);
    const bhadra = findBhadraKaalToday(julianDay(new Date(Date.UTC(y, m, d) - tz * 60000)));
    add('⛔ *अशुभ काल*', '   (शुभ कार्य वर्जित)',
      '• *राहु काल:*', '   ' + spShareRange(rahu.start, rahu.end),
      '• *यमगंड:*', '   ' + spShareRange(yama.start, yama.end),
      '• *गुलिक काल:*', '   ' + spShareRange(gulika.start, gulika.end));
    if (bhadra) add('• *भद्रा:*', '   ' + spShareRange(bhadra.start, bhadra.end));
    add('');

    const ch = buildChoghadiya(sunrise, sunset, nextSunrise, wd, prev.set).dayRows;
    add('🕰️ *चौघड़िया (सूर्योदय से)*',
      '• *' + ch[0].name + ':* ' + spShareRange(ch[0].start, ch[0].end),
      '• *' + ch[1].name + ':* ' + spShareRange(ch[1].start, ch[1].end), '');
    const hr = buildHora(sunrise, sunset, nextSunrise, wd, prev.set).dayRows;
    add('🪐 *होरा (सूर्योदय से)*',
      '• *' + hr[0].planet + ':* ' + spShareRange(hr[0].start, hr[0].end),
      '• *' + hr[1].planet + ':* ' + spShareRange(hr[1].start, hr[1].end), '');

    add('🚫 *दिशा शूल:* ' + getDishaShool(wd));
    // पंचक / विंचुडो: सूर्योदय पर चल रहा हो या अगले सूर्योदय से पहले शुरू हो, तभी लाइन आएगी
    const jdNext = julianDay(nextSunrise);
    const flag = function (label, test) {
      if (test(jd) === 1) {
        const end = findNextTransitionSlow(jd, test, 40);
        add('⚠️ *' + label + ':* है');
        if (end) add('     (' + spShareTak(end, sunrise) + ')');
      } else {
        const start = findNextTransitionSlow(jd, test, 2);
        if (start && start < jdNext) add('⚠️ *' + label + ':* ' + spShareT(toDate(start)) + ' से');
      }
    };
    flag('पंचक', function (j) { const r = chandraRashiIndexAt(j); return (r === 10 || r === 11) ? 1 : 0; });
    flag('विंचुडो', function (j) { return chandraRashiIndexAt(j) === 7 ? 1 : 0; });
    add('');

    const fest = spShareFestivals(y, m, d);
    if (fest) {
      add('🎉 *व्रत-त्योहार*');
      fest.split(/,\s*/).filter(Boolean).forEach(function (f) { add('• ' + f); });
      add('');
    }

    if (pl.place) add('📍 *स्थान:* ' + pl.place + (pl.state ? ' (' + pl.state + ')' : ''), '');
    add('🌻 *।। आपका दिन मंगलमय हो ।।* 🌻', '');
    add('🙏 *• जय श्री कृष्ण •* 🙏');
    const name = spShareProfileName();
    if (name) add('*' + name + '*');
    add('', '📲 आप भी ऐसा ही पंचांग मैसेज बनाएं यहाँ से:', SP_SHARE_LINK);

    return {
      text: L.join('\n'),
      card: {
        date: dateText + ', ' + WEEKDAY_NAMES[wd],
        place: pl.place ? pl.place + (pl.state ? ', ' + pl.state : '') : '',
        tithi: tithi.name,
        sub: paksha + ' पक्ष • ' + masa + ' • विक्रम संवत ' + samvat,
        grid: [
          ['नक्षत्र', nak], ['योग', yoga],
          ['सूर्योदय / सूर्यास्त', spShareT(sunrise) + ' / ' + spShareT(sunset)],
          ['राहु काल', spShareT(rahu.start) + ' – ' + spShareT(rahu.end)]
        ],
        name: name
      }
    };
  });
}
// पुराना नाम, ताकि कहीं से बुलाया जाए तो भी चले
function spBuildShareMessage() { return spShareCompute().text; }

/* ---------- पंचांग कार्ड (1080×1080) ---------- */
function spShareLoadImg(src) {
  return new Promise(function (res, rej) {
    const im = new Image();
    im.onload = function () { res(im); };
    im.onerror = rej;
    im.src = src;
  });
}
function spShareRR(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
// टेक्स्ट तय चौड़ाई में न आए तो फ़ॉन्ट छोटा करना
function spShareFit(ctx, text, maxW, size, weight, family, min) {
  let s = size;
  for (; s > (min || 14); s -= 1) {
    ctx.font = weight + ' ' + s + 'px ' + family;
    if (ctx.measureText(text).width <= maxW) break;
  }
  ctx.font = weight + ' ' + s + 'px ' + family;
  return s;
}
const SP_F_UI = "Figtree, Hind, sans-serif", SP_F_TIRO = "'Tiro Devanagari Hindi', Hind, serif", SP_F_BRAND = "Fraunces, Georgia, serif";

async function spShareFonts() {
  if (!document.fonts || !document.fonts.load) return;
  const probes = ['400 32px Hind', '500 32px Hind', '600 32px Hind', '700 32px Hind', '400 32px Figtree', '500 32px Figtree',
    '600 32px Figtree', '700 32px Figtree', "400 32px 'Tiro Devanagari Hindi'", '600 32px Fraunces'];
  try {
    await Promise.race([
      Promise.all(probes.map(function (f) { return document.fonts.load(f, 'नवमी Aa 0'); })),
      new Promise(function (r) { setTimeout(r, 2500); })
    ]);
  } catch (e) { }
}

async function spShareDrawCard(card, photoUrl) {
  await spShareFonts();
  const S = 1080, P = 70, cv = document.createElement('canvas');
  cv.width = S; cv.height = S;
  const ctx = cv.getContext('2d');

  // बैकग्राउंड
  ctx.save();
  ctx.translate(S / 2, 0); ctx.scale(1.375, 1);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, S * 0.8 * 1.25);
  g.addColorStop(0, '#4A46B0'); g.addColorStop(0.55, '#25236A'); g.addColorStop(1, '#14133F');
  ctx.fillStyle = g; ctx.fillRect(-S, 0, S * 2, S);
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,214,140,0.12)'; ctx.lineWidth = 2;
  [350, 500].forEach(function (r) { ctx.beginPath(); ctx.arc(S / 2, 230, r, 0, Math.PI * 2); ctx.stroke(); });

  // ब्रांडिंग
  try {
    const logo = await spShareLoadImg('assets/images/favicon.png');
    ctx.save(); ctx.shadowColor = 'rgba(255,90,0,0.4)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
    ctx.drawImage(logo, P, 68, 92, 92); ctx.restore();
  } catch (e) { }
  ctx.fillStyle = '#fff'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  ctx.font = '600 56px ' + SP_F_BRAND;
  ctx.fillText('Simple Panchang', P + 112, 114);
  ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.font = '600 34px ' + SP_F_UI;
  ctx.fillText('samajsneh.com/sp', S - P, 116);

  // पंचांग वाला बॉक्स
  const bx = P, by = 226, bw = S - 2 * P, bh = 524, ix = bx + 48, iw = bw - 96;
  spShareRR(ctx, bx, by, bw, bh, 40);
  ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,0.88)';
  let placeW = 0;
  if (card.place) {
    spShareFit(ctx, '📍 ' + card.place, iw * 0.48, 34, 500, SP_F_UI, 22);
    placeW = ctx.measureText('📍 ' + card.place).width;
    ctx.fillText('📍 ' + card.place, ix + iw, by + 74);
  }
  ctx.textAlign = 'left';
  spShareFit(ctx, card.date, iw - placeW - 24, 34, 500, SP_F_UI, 22);
  ctx.fillText(card.date, ix, by + 74);
  ctx.fillStyle = '#fff';
  spShareFit(ctx, card.tithi, iw, 118, 400, SP_F_TIRO, 60);
  ctx.fillText(card.tithi, ix, by + 200);
  ctx.fillStyle = '#FFD68C';
  spShareFit(ctx, card.sub, iw, 33, 500, SP_F_UI, 22);
  ctx.fillText(card.sub, ix, by + 272);
  const colW = (iw - 34) / 2;
  card.grid.forEach(function (cell, i) {
    const cx = ix + (i % 2) * (colW + 34), cy = by + 348 + Math.floor(i / 2) * 92;
    ctx.fillStyle = 'rgba(255,255,255,0.62)';
    spShareFit(ctx, cell[0], colW, 26, 400, SP_F_UI, 18);
    ctx.fillText(cell[0], cx, cy);
    ctx.fillStyle = '#fff';
    spShareFit(ctx, cell[1], colW, 32, 600, SP_F_UI, 20);
    ctx.fillText(cell[1], cx, cy + 38);
  });

  // नीचे: फ़ोटो (1:1, गोल कोने) और नाम
  const ps = 196, px = P, py = 818;
  if (photoUrl) {
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
    const bg = ctx.createLinearGradient(px, py, px + ps, py + ps);
    bg.addColorStop(0, '#FFD68C'); bg.addColorStop(1, '#FF7A2E');
    spShareRR(ctx, px, py, ps, ps, 34); ctx.fillStyle = bg; ctx.fill(); ctx.restore();
    spShareRR(ctx, px + 7, py + 7, ps - 14, ps - 14, 28); ctx.fillStyle = '#1E1C58'; ctx.fill();
    try {
      const im = await spShareLoadImg(photoUrl);
      const inner = ps - 24, ox = px + 12, oy = py + 12;
      ctx.save(); spShareRR(ctx, ox, oy, inner, inner, 23); ctx.clip();
      // प्रोफ़ाइल फ़ोटो गोल कटी होती है, इसलिए थोड़ा बड़ा करके बनाना ताकि कोने खाली न दिखें
      const z = 1.27, side = Math.min(im.naturalWidth, im.naturalHeight) / z;
      ctx.drawImage(im, (im.naturalWidth - side) / 2, (im.naturalHeight - side) / 2, side, side, ox, oy, inner, inner);
      ctx.restore();
    } catch (e) { }
  } else {
    spShareRR(ctx, px + 1.5, py + 1.5, ps - 3, ps - 3, 34);
    ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fill();
    ctx.setLineDash([10, 8]); ctx.strokeStyle = 'rgba(255,255,255,0.38)'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
    ctx.save();
    const k = 116 / 24; ctx.translate(px + (ps - 116) / 2, py + (ps - 116) / 2); ctx.scale(k, k);
    ctx.strokeStyle = 'rgba(255,255,255,0.62)'; ctx.lineWidth = 1.5; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.stroke(new Path2D('M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2'));
    ctx.beginPath(); ctx.arc(12, 7, 4, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  if (card.name) spShareDrawName(ctx, card.name, px + ps + 40, py, S - P - (px + ps + 40), ps);

  return cv;
}

// नाम: फ़ोटो के आगे की पूरी चौड़ाई भरे, ऊँचाई फ़ोटो बॉक्स से ज़्यादा न हो
function spShareDrawName(ctx, name, x, y, W, H) {
  const fam = SP_F_UI, LH = 1.12;
  ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const w1 = function (s) { ctx.font = '700 ' + s + 'px ' + fam; return ctx.measureText(name).width; };
  let one = 0;
  for (let s = Math.floor(H / LH); s >= 30; s -= 2) { if (w1(s) <= W) { one = s; break; } }
  const words = name.split(' ');
  if (one >= 78 || words.length < 2) {
    const s = Math.max(one, 30);
    ctx.font = '700 ' + s + 'px ' + fam;
    ctx.fillText(name, x, y + H / 2, W);
    return;
  }
  // दो लाइन: शब्दों को ऐसे बाँटना कि लंबी लाइन सबसे छोटी हो
  let best = null;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' '), b = words.slice(i).join(' ');
    let fit = 0;
    for (let s = Math.floor(H / (2 * LH)); s >= 30; s -= 2) {
      ctx.font = '700 ' + s + 'px ' + fam;
      if (ctx.measureText(a).width <= W && ctx.measureText(b).width <= W) { fit = s; break; }
    }
    if (!best || fit > best.s) best = { s: fit, a: a, b: b };
  }
  if (!best || best.s <= one) {
    ctx.font = '700 ' + Math.max(one, 30) + 'px ' + fam;
    ctx.fillText(name, x, y + H / 2, W);
    return;
  }
  ctx.font = '700 ' + best.s + 'px ' + fam;
  const lh = best.s * LH;
  ctx.fillText(best.a, x, y + H / 2 - lh / 2, W);
  ctx.fillText(best.b, x, y + H / 2 + lh / 2, W);
}

function spShareCanvasBlob(cv) {
  return new Promise(function (res) {
    if (cv.toBlob) cv.toBlob(function (b) { res(b); }, 'image/jpeg', 0.9);
    else res(null);
  });
}

/* ---------- शेयर-शीट ---------- */
function spShareRender() {
  const gpsOk = spShareIsGps();
  const row = spShareEl('sp-sh-gps'), cb = spShareEl('sp-sh-gps-cb'), txt = spShareEl('sp-sh-gps-txt'), err = spShareEl('sp-sh-gps-err');
  const btn = spShareEl('sp-sh-share');
  if (row) {
    const showRow = !gpsOk || SP_SHARE.gpsBusy || row.dataset.state === 'ready';
    row.hidden = !showRow;
  }
  if (btn) btn.disabled = !(gpsOk && SP_SHARE.ready && !SP_SHARE.gpsBusy);
  return { row: row, cb: cb, txt: txt, err: err };
}
function spShareGpsState(state, msg) {
  const row = spShareEl('sp-sh-gps');
  if (!row) return;
  row.dataset.state = state;
  const txt = spShareEl('sp-sh-gps-txt'), err = spShareEl('sp-sh-gps-err'), cb = spShareEl('sp-sh-gps-cb');
  const labels = { idle: 'मेरे स्थान से पंचांग की गणना करें', locating: 'लोकेशन ली जा रही है…', calc: 'पंचांग की गणना की जा रही है…', ready: 'पंचांग शेयर हेतु तैयार', error: 'मेरे स्थान से पंचांग की गणना करें' };
  if (txt) txt.textContent = labels[state] || labels.idle;
  if (err) { err.textContent = state === 'error' ? (msg || '') : ''; err.hidden = state !== 'error'; }
  if (cb) {
    cb.checked = state === 'locating' || state === 'calc';
    cb.disabled = state === 'locating' || state === 'calc';
  }
  spShareRender();
}

async function spSharePrepare() {
  const tok = ++SP_SHARE.tok;
  SP_SHARE.ready = false; SP_SHARE.file = null;
  spShareRender();
  let data;
  try { data = spShareCompute(); } catch (e) { console.error('share compute', e); return; }
  if (tok !== SP_SHARE.tok) return;
  SP_SHARE.text = data.text;
  const on = spShareCardOn(), prof = spShareProfile();
  const hasPhoto = !!prof.photo;
  // शीट का टेक्स्ट और बटन
  const ttl = spShareEl('sp-sh-card-title'), sub = spShareEl('sp-sh-card-sub'), pbtn = spShareEl('sp-sh-photo-btn');
  if (on) {
    if (ttl) ttl.textContent = hasPhoto ? 'पंचांग कार्ड तैयार' : 'पंचांग कार्ड';
    if (sub) sub.textContent = hasPhoto ? 'आपकी फ़ोटो और नाम के साथ' : 'इसमें अपनी फ़ोटो जोड़ें, वह आपकी प्रोफ़ाइल में भी सेव हो जाएगी।';
    if (pbtn) { pbtn.hidden = false; pbtn.textContent = hasPhoto ? 'फ़ोटो बदलें' : '+ फ़ोटो जोड़ें'; }
  } else {
    if (ttl) ttl.textContent = 'ऐप की इमेज के साथ';
    if (sub) sub.textContent = 'मैसेज के साथ Simple Panchang की इमेज जाएगी';
    if (pbtn) pbtn.hidden = true;
  }
  const tg = spShareEl('sp-sh-toggle'); if (tg) tg.checked = on;
  let blob = null;
  try {
    if (on) blob = await spShareCanvasBlob(await spShareDrawCard(data.card, prof.photo || ''));
    else {
      // ऐप की CSP fetch नहीं होने देती, इसलिए इमेज <img> से लेकर कैनवास से फ़ाइल बनाना
      const im = await spShareLoadImg(SP_SHARE_APP_IMG);
      const cv = document.createElement('canvas');
      cv.width = im.naturalWidth || 1080; cv.height = im.naturalHeight || 1080;
      cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
      blob = await spShareCanvasBlob(cv);
    }
  } catch (e) { console.error('share image', e); blob = null; }
  if (tok !== SP_SHARE.tok) return;
  const thumb = spShareEl('sp-sh-thumb');
  if (SP_SHARE.thumbUrl) { try { URL.revokeObjectURL(SP_SHARE.thumbUrl); } catch (e) { } SP_SHARE.thumbUrl = ''; }
  if (blob) {
    SP_SHARE.file = new File([blob], on ? 'panchang.jpg' : 'simple-panchang.jpg', { type: 'image/jpeg' });
    SP_SHARE.thumbUrl = URL.createObjectURL(blob);
    if (thumb) { thumb.src = SP_SHARE.thumbUrl; thumb.hidden = false; }
  } else if (thumb) thumb.hidden = true;
  SP_SHARE.ready = true;
  spShareRender();
}

function spShareOpen() {
  const modal = spShareEl('sp-share-modal');
  if (!modal) return;
  if (modal.style.display !== 'flex') {
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    if (typeof spModalOpened === 'function') spModalOpened('sp-share-modal', function () { spShareClose(); });
  }
  if (!SP_SHARE.gpsBusy) spShareGpsState(spShareIsGps() ? 'hidden' : 'idle');
  spSharePrepare();
}
function spShareClose() {
  const modal = spShareEl('sp-share-modal');
  if (!modal || modal.style.display === 'none') return;
  modal.style.display = 'none';
  if (typeof spAnimOut === 'function') spAnimOut(modal, 'sp-out');
  document.body.style.overflow = '';
  if (typeof spModalClosed === 'function') spModalClosed('sp-share-modal');
}

function spShareGpsMsg(e) {
  if (e && e.kind === 'position' && e.code === 1) return 'लोकेशन की अनुमति बंद है। फ़ोन या ब्राउज़र की सेटिंग में इस ऐप को लोकेशन की अनुमति दें, फिर दोबारा टिक करें।';
  if (e && e.kind === 'calc') return 'पंचांग की गणना नहीं हो सकी। इंटरनेट जाँचकर दोबारा टिक करें।';
  if (e && e.kind === 'insecure') return 'लोकेशन सिर्फ़ सुरक्षित (https) पेज पर मिलती है।';
  return 'फ़ोन की Location चालू करें और इस ऐप को लोकेशन की अनुमति दें। फिर दोबारा टिक करें।';
}

// चेकबॉक्स टिक करने पर: लोकेशन → पंचांग की गणना → शेयर हेतु तैयार
async function spShareUseGps() {
  if (SP_SHARE.gpsBusy) return;
  SP_SHARE.gpsBusy = true;
  spShareGpsState('locating');
  let loc;
  try {
    loc = await pchAcquireGps({ fast: true });
  } catch (e) {
    try {
      if (e && e.kind === 'position' && e.code === 1) pchLocWrite({ gps_permission_status: 'denied' });
      else if (e && e.kind === 'unavailable') pchLocWrite({ gps_permission_status: 'unavailable' });
    } catch (e2) { }
    SP_SHARE.gpsBusy = false;
    spShareGpsState('error', spShareGpsMsg(e));
    return;
  }
  spShareGpsState('calc');
  const geo = Promise.race([loc.geoP || Promise.resolve(null), new Promise(function (r) { setTimeout(function () { r(null); }, 5000); })]);
  let ok = false;
  try { ok = await pchApplyGpsLocation(loc); } catch (e) { ok = false; }
  if (!ok) {
    SP_SHARE.gpsBusy = false;
    spShareGpsState('error', spShareGpsMsg({ kind: 'calc' }));
    return;
  }
  // शहर का नाम आ जाए तो उसी के साथ पंचांग, वरना ऐप अपने आप बाद में नाम भर लेगा
  const full = await geo;
  if (full && full.place && (full.place !== PCH.place || full.state !== PCH.state)) {
    try { await pchApplyGpsLocation(full); } catch (e) { }
  } else if (!full) {
    try { pchGpsRefine(loc); } catch (e) { }
  }
  SP_SHARE.gpsBusy = false;
  spShareGpsState('ready');
  spSharePrepare();
}

function spShareOnToggle(ev) {
  spShareSetCardOn(!!(ev && ev.target && ev.target.checked));
  spSharePrepare();
}

// "+ फ़ोटो जोड़ें": ऐप का फ़ोटो-क्रॉप वाला हिस्सा खुलता है, और फ़ोटो सीधे प्रोफ़ाइल में सेव होती है
function spSharePickPhoto() { const i = spShareEl('sp-sh-photo-input'); if (i) i.click(); }
function spShareOnPhoto(ev) {
  window.spShareCropHook = function (dataUrl) {
    let saved = null;
    try { saved = pchSaveProfile({ photo: dataUrl }); } catch (e) { saved = null; }
    if (!saved) { spShareNote('फ़ोटो सेव नहीं हो पाई। फ़ोन में जगह कम हो सकती है।'); return; }
    if (typeof window.spProfilePhotoSaved === 'function') window.spProfilePhotoSaved(dataUrl);
    spShareSetCardOn(true);
    spSharePrepare();
  };
  if (typeof window.profileOnPhotoSelected === 'function') window.profileOnPhotoSelected(ev);
}

function spShareNote(text) {
  const modal = spShareEl('sp-share-modal');
  const el = spShareEl(modal && modal.style.display === 'flex' ? 'sp-sh-note' : 'sp-share-note');
  if (!el) return;
  el.textContent = text;
  clearTimeout(spShareNote._t);
  spShareNote._t = setTimeout(function () { el.textContent = ''; }, 4000);
}

function spShareOpenWa(text) {
  const a = document.createElement('a');
  a.href = 'https://wa.me/?text=' + encodeURIComponent(text);
  a.target = '_blank';
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

// शीट का हरा बटन
function spShareSend() {
  if (!spShareIsGps() || !SP_SHARE.ready || !SP_SHARE.text) return;
  const text = SP_SHARE.text, file = SP_SHARE.file;
  let canFiles = false;
  try { canFiles = !!(file && navigator.canShare && navigator.canShare({ files: [file] })); } catch (e) { canFiles = false; }
  if (canFiles && navigator.share) {
    navigator.share({ files: [file], text: text }).then(function () { spShareClose(); }, function (e) {
      if (e && e.name === 'AbortError') return;
      spShareOpenWa(text);
    });
    return;
  }
  spShareOpenWa(text);
}

/* ---------- होम स्क्रीन के बटन ---------- */
function spShareWhatsApp() { spShareOpen(); }

function spShareCopy() {
  // मैसेज हमेशा GPS लोकेशन से बनता है, इसलिए GPS न हो तो पहले शीट खुलती है
  if (!spShareIsGps()) { spShareOpen(); return; }
  let text = '';
  try { text = spShareCompute().text; } catch (e) { console.error('share copy', e); }
  if (!text) { spShareNote('मैसेज नहीं बन सका, कृपया दोबारा कोशिश करें।'); return; }
  const done = function () { spShareNote('मैसेज कॉपी हो गया, अब WhatsApp में पेस्ट करें।'); };
  const legacy = function () {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { }
    ta.remove();
    if (ok) done(); else spShareNote('कॉपी नहीं हो सका।');
  };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, legacy);
  else legacy();
}
