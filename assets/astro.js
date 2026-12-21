const D2R = Math.PI / 180, R2D = 180 / Math.PI;
function norm360(x) { x = x % 360; return x < 0 ? x + 360 : x; }
function julianDay(date) {
  return date.getTime() / 86400000 + 2440587.5;
}
function T_fromJD(jd) { return (jd - 2451545.0) / 36525; }

function sunLongitudeCalc(jd) {
  const T = T_fromJD(jd);
  const L0 = norm360(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
  const M  = norm360(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
  const Mr = M * D2R;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mr)
          + (0.019993 - 0.000101 * T) * Math.sin(2 * Mr)
          + 0.000289 * Math.sin(3 * Mr);
  const trueLong = L0 + C;
  const omega = 125.04 - 1934.136 * T;
  const pA = (153.23 + 22518.7541 * T) * D2R;
  const pB = (216.57 + 45037.5082 * T) * D2R;
  const pC = (312.69 + 32964.3577 * T) * D2R;
  const pD = (350.74 + 445267.1142 * T - 0.00144 * T * T) * D2R;
  const pH = (353.40 + 65928.7155 * T) * D2R;
  const corr = -0.00157
    + 0.00042 * Math.sin(pA) - 0.00128 * Math.cos(pA)
    - 0.00091 * Math.sin(pB) + 0.00123 * Math.cos(pB)
    + 0.00083 * Math.sin(pC) - 0.00178 * Math.cos(pC)
    + 0.00108 * Math.sin(pD) - 0.00143 * Math.cos(pD)
    - 0.00057 * Math.sin(pH) + 0.00050 * Math.cos(pH)
    + 0.00014 * Math.sin(L0 * D2R);
  const appLong = trueLong - 0.00569 - 0.00478 * Math.sin(omega * D2R) + corr;
  return norm360(appLong);
}

function deltaTSeconds(jd) {
  let t = (jd - 2451545.0) / 365.25;
  t = Math.max(-30, Math.min(100, t));
  return 64.0 + 0.1528 * t + 0.001225 * t * t;
}

const MOON_LON_TERMS = [
  [0,0,1,0,6288774],[2,0,-1,0,1274027],[2,0,0,0,658314],[0,0,2,0,213618],
  [0,1,0,0,-185116],[0,0,0,2,-114332],[2,0,-2,0,58793],[2,-1,-1,0,57066],
  [2,0,1,0,53322],[2,-1,0,0,45758],[0,1,-1,0,-40923],[1,0,0,0,-34720],
  [0,1,1,0,-30383],[2,0,0,-2,15327],[0,0,1,2,-12528],[0,0,1,-2,10980],
  [4,0,-1,0,10675],[0,0,3,0,10034],[4,0,-2,0,8548],[2,1,-1,0,-7888],
  [2,1,0,0,-6766],[1,0,-1,0,-5163],[1,1,0,0,4987],[2,-1,1,0,4036],
  [2,0,2,0,3994],[4,0,0,0,3861],[2,0,-3,0,3665],[0,1,-2,0,-2689],
  [2,0,-1,2,-2602],[2,-1,-2,0,2390],[1,0,1,0,-2348],[2,-2,0,0,2236],
  [0,1,2,0,-2120],[0,2,0,0,-2069],[2,-2,-1,0,2048],[2,0,1,-2,-1773],
  [2,0,0,2,-1595],[4,-1,-1,0,1215],[0,0,2,2,-1110],[3,0,-1,0,-892],
  [2,1,1,0,-810],[4,-1,-2,0,759],[0,2,-1,0,-713],[2,2,-1,0,-700],
  [2,1,-2,0,691],[2,-1,0,-2,596],[4,0,1,0,549],[0,0,4,0,537],
  [4,-1,0,0,520],[1,0,-2,0,-487],[2,1,0,-2,-399],[0,0,2,-2,-381],
  [1,1,1,0,351],[3,0,-2,0,-340],[4,0,-3,0,330],[2,-1,2,0,327],
  [0,2,1,0,-323],[1,1,-1,0,299],[2,0,3,0,294]
];

function moonLongitudeCalc(jd) {
  const jde = jd + deltaTSeconds(jd) / 86400;
  const T = T_fromJD(jde);
  const T2 = T*T, T3 = T2*T, T4 = T3*T;
  const Lp = norm360(218.3164477 + 481267.88123421 * T - 0.0015786*T2 + T3/538841 - T4/65194000);
  const D  = norm360(297.8501921 + 445267.1114034 * T - 0.0018819*T2 + T3/545868 - T4/113065000);
  const M  = norm360(357.5291092 + 35999.0502909 * T - 0.0001536*T2 + T3/24490000);
  const Mp = norm360(134.9633964 + 477198.8675055 * T + 0.0087414*T2 + T3/69699 - T4/14712000);
  const F  = norm360(93.2720950 + 483202.0175233 * T - 0.0036539*T2 - T3/3526000 + T4/863310000);
  const Dr = D*D2R, Mr = M*D2R, Mpr = Mp*D2R, Fr = F*D2R;
  const E = 1 - 0.002516 * T - 0.0000074 * T2;
  let dL = 0;
  for (let i = 0; i < MOON_LON_TERMS.length; i++) {
    const t = MOON_LON_TERMS[i];
    let c = t[4];
    const am = Math.abs(t[1]);
    if (am === 1) c *= E; else if (am === 2) c *= E * E;
    dL += c * Math.sin(t[0]*Dr + t[1]*Mr + t[2]*Mpr + t[3]*Fr);
  }
  const A1 = (119.75 + 131.849 * T) * D2R;
  const A2 = (53.09 + 479264.290 * T) * D2R;
  dL += 3958 * Math.sin(A1) + 1962 * Math.sin(Lp * D2R - Fr) + 318 * Math.sin(A2);
  const Om = (125.04452 - 1934.136261 * T) * D2R;
  const Ls = (280.4665 + 36000.7698 * T) * D2R;
  const dpsi = (-17.20 * Math.sin(Om) - 1.32 * Math.sin(2*Ls) - 0.23 * Math.sin(2*Lp*D2R) + 0.21 * Math.sin(2*Om)) / 3600;
  return norm360(Lp + dL / 1000000 + dpsi);
}

const LON_MEMO_MAX = 40000;
const _sunLonMemo = new Map(), _moonLonMemo = new Map();
function sunLongitude(jd) {
  let v = _sunLonMemo.get(jd);
  if (v === undefined) { if (_sunLonMemo.size >= LON_MEMO_MAX) _sunLonMemo.clear(); v = sunLongitudeCalc(jd); _sunLonMemo.set(jd, v); }
  return v;
}
function moonLongitude(jd) {
  let v = _moonLonMemo.get(jd);
  if (v === undefined) { if (_moonLonMemo.size >= LON_MEMO_MAX) _moonLonMemo.clear(); v = moonLongitudeCalc(jd); _moonLonMemo.set(jd, v); }
  return v;
}

function sunMoonLongitudes(jd) {
  return { sun: sunLongitude(jd), moon: moonLongitude(jd) };
}

function toDate(jd) { return new Date((jd - 2440587.5) * 86400000); }
function fmtTime(date, tzOffsetMin) {
  if (!date) return '—';
  const local = new Date(date.getTime() + tzOffsetMin * 60000);
  let h = local.getUTCHours(), m = local.getUTCMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  let h12 = h % 12; if (h12 === 0) h12 = 12;
  return h12 + ':' + String(m).padStart(2,'0') + ' ' + ampm;
}
function addMinutes(date, mins) { return new Date(date.getTime() + mins * 60000); }
function parseLocalISOToUTCDate(isoStr, tzOffsetMin) {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(isoStr);
  if (!m) return null;
  const [, y, mo, d, h, mi] = m.map(Number);
  return new Date(Date.UTC(y, mo - 1, d, h, mi) - tzOffsetMin * 60000);
}

function moonEquatorial(jd) {
  const T = T_fromJD(jd);
  const lambda = moonLongitude(jd) * D2R;
  const D  = norm360(297.8501921 + 445267.1114034 * T) * D2R;
  const Mp = norm360(134.9633964 + 477198.8675055 * T) * D2R;
  const F  = norm360(93.2720950 + 483202.0175233 * T) * D2R;
  let beta = 5128122 * Math.sin(F) + 280602 * Math.sin(Mp + F) + 277693 * Math.sin(Mp - F)
           + 173237 * Math.sin(2*D - F) + 55413 * Math.sin(2*D - Mp + F) + 46271 * Math.sin(2*D - Mp - F);
  beta = (beta / 1000000) * D2R;
  const eps = (23.4392911 - 0.0130042 * T) * D2R;
  const ra = Math.atan2(Math.sin(lambda)*Math.cos(eps) - Math.tan(beta)*Math.sin(eps), Math.cos(lambda));
  const dec = Math.asin(Math.sin(beta)*Math.cos(eps) + Math.cos(beta)*Math.sin(eps)*Math.sin(lambda));
  return { ra: norm360(ra*R2D), dec: dec*R2D };
}
function gmst(jd) {
  const T = T_fromJD(jd);
  let g = 280.46061837 + 360.98564736629*(jd-2451545.0) + 0.000387933*T*T - T*T*T/38710000;
  return norm360(g);
}
function moonAltitude(jd, lat, lon) {
  const eq = moonEquatorial(jd);
  const lst = norm360(gmst(jd) + lon);
  let ha = norm360(lst - eq.ra);
  if (ha > 180) ha -= 360;
  const har = ha * D2R, decr = eq.dec * D2R, latr = lat * D2R;
  const alt = Math.asin(Math.sin(latr)*Math.sin(decr) + Math.cos(latr)*Math.cos(decr)*Math.cos(har));
  return alt * R2D;
}
function findMoonRiseSet(jdStartUTC, lat, lon) {
  const H0 = 0.125;
  const f = function (jd) { return moonAltitude(jd, lat, lon) - H0; };
  const crossing = function (lo, hi) {
    const negLo = f(lo) < 0;
    for (let i = 0; i < 14; i++) {
      const mid = (lo + hi) / 2;
      if ((f(mid) < 0) === negLo) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  };
  const stepMin = 10;
  const maxMin = 2880;
  let prevJD = jdStartUTC, prevAlt = f(prevJD);
  let rise = null, set = null;
  for (let m = stepMin; m <= maxMin; m += stepMin) {
    const jd = jdStartUTC + m / 1440;
    const alt = f(jd);
    if (!rise && prevAlt < 0 && alt >= 0) rise = crossing(prevJD, jd);
    if (!set && prevAlt >= 0 && alt < 0) set = crossing(prevJD, jd);
    prevJD = jd; prevAlt = alt;
    if (rise && set) break;
  }
  return { riseJD: rise, setJD: set };
}
function localMidnightJD(date, tzMin) {
  const localMs = date.getTime() + tzMin * 60000;
  return julianDay(new Date(Math.floor(localMs / 86400000) * 86400000 - tzMin * 60000));
}

const TITHI_NAMES = ['प्रतिपदा','द्वितीया','तृतीया','चतुर्थी','पंचमी','षष्ठी','सप्तमी','अष्टमी','नवमी','दशमी','एकादशी','द्वादशी','त्रयोदशी','चतुर्दशी','पूर्णिमा','प्रतिपदा','द्वितीया','तृतीया','चतुर्थी','पंचमी','षष्ठी','सप्तमी','अष्टमी','नवमी','दशमी','एकादशी','द्वादशी','त्रयोदशी','चतुर्दशी','अमावस्या'];
const NAKSHATRA_NAMES = ['अश्विनी','भरणी','कृत्तिका','रोहिणी','मृगशिरा','आर्द्रा','पुनर्वसु','पुष्य','आश्लेषा','मघा','पूर्वा फाल्गुनी','उत्तरा फाल्गुनी','हस्त','चित्रा','स्वाति','विशाखा','अनुराधा','ज्येष्ठा','मूल','पूर्वाषाढ़ा','उत्तराषाढ़ा','श्रवण','धनिष्ठा','शतभिषा','पूर्वाभाद्रपद','उत्तराभाद्रपद','रेवती'];
const YOGA_NAMES = ['विष्कुंभ','प्रीति','आयुष्मान','सौभाग्य','शोभन','अतिगंड','सुकर्मा','धृति','शूल','गंड','वृद्धि','ध्रुव','व्याघात','हर्षण','वज्र','सिद्धि','व्यतीपात','वरीयान','परिघ','शिव','सिद्ध','साध्य','शुभ','शुक्ल','ब्रह्म','ऐंद्र','वैधृति'];
const KARANA_NAMES = ['किंस्तुघ्न','बव','बालव','कौलव','तैतिल','गरज','वणिज','विष्टि (भद्रा)','शकुनि','चतुष्पद','नाग'];
const WEEKDAY_NAMES = ['रविवार','सोमवार','मंगलवार','बुधवार','गुरुवार','शुक्रवार','शनिवार'];
const RASHI_NAMES = ['मेष','वृषभ','मिथुन','कर्क','सिंह','कन्या','तुला','वृश्चिक','धनु','मकर','कुंभ','मीन'];
const RITU_NAMES = ['वसंत ऋतु','ग्रीष्म ऋतु','वर्षा ऋतु','शरद ऋतु','हेमंत ऋतु','शिशिर ऋतु'];

function ayanamsa(jd) {
  const x = (jd - 2451545.0) / 365.25 + 100;
  const T = (jd - 2451545.0) / 36525;
  const Om = (125.04452 - 1934.136261 * T) * D2R;
  const Ls = (280.4665 + 36000.7698 * T) * D2R;
  const Lm = (218.3165 + 481267.8813 * T) * D2R;
  const dpsi = (-17.20 * Math.sin(Om) - 1.32 * Math.sin(2 * Ls) - 0.23 * Math.sin(2 * Lm) + 0.21 * Math.sin(2 * Om)) / 3600;
  return 22.46051 + 0.01396274 * x + 0.0000000307 * x * x + dpsi;
}
function siderealLongitude(tropicalLong, jd) {
  return norm360(tropicalLong - ayanamsa(jd));
}
function getChandraRashi(moonTropicalLong, jd) {
  const sidereal = siderealLongitude(moonTropicalLong, jd);
  return RASHI_NAMES[Math.floor(sidereal / 30)];
}
function drikRituIndexAt(jd) {
  return Math.floor(norm360(sunLongitude(jd) + 30) / 60);
}
function getDrikRitu(jd) {
  return RITU_NAMES[drikRituIndexAt(jd)];
}
function ayanIndexAt(jd) {
  const lon = siderealLongitude(sunLongitude(jd), jd);
  return (lon >= 90 && lon < 270) ? 1 : 0;
}
function getAyan(jd) {
  return ayanIndexAt(jd) === 1 ? 'दक्षिणायन' : 'उत्तरायण';
}

function getTithi(sun, moon) {
  const diff = norm360(moon - sun);
  const idx = Math.floor(diff / 12);
  const paksha = idx < 15 ? 'शुक्ल पक्ष' : 'कृष्ण पक्ष';
  return { name: TITHI_NAMES[idx], index: idx, paksha: paksha };
}
function getNakshatra(moonTropicalLong, jd) {
  const sidereal = siderealLongitude(moonTropicalLong, jd);
  const idx = Math.floor(sidereal / (360/27));
  return NAKSHATRA_NAMES[idx];
}
function getYoga(sunTropicalLong, moonTropicalLong, jd) {
  const siderealSun = siderealLongitude(sunTropicalLong, jd);
  const siderealMoon = siderealLongitude(moonTropicalLong, jd);
  const idx = Math.floor(norm360(siderealSun + siderealMoon) / (360/27));
  return YOGA_NAMES[idx];
}
function karanaName(idx) {
  if (idx === 0) return KARANA_NAMES[0];
  if (idx === 57) return KARANA_NAMES[8];
  if (idx === 58) return KARANA_NAMES[9];
  if (idx === 59) return KARANA_NAMES[10];
  return KARANA_NAMES[1 + ((idx - 1) % 7)];
}
function getKarana(sun, moon) { return karanaName(Math.floor(norm360(moon - sun) / 6)); }
function vikramSamvat(date) {
  const y = date.getFullYear(), m = date.getMonth() + 1;
  return (m >= 4 ? y + 57 : y + 56);
}
function vikramSamvatAt(jd) {
  const tz = (PCH && PCH.tzOffsetMin) || 330;
  const local = toDate(jd + tz / 1440);
  const y = local.getUTCFullYear(), mo = local.getUTCMonth() + 1;
  const m = amantaMasaIndexFixed(jd);
  const newYear = (m <= 8) ? (mo >= 3) : (m === 9 && mo >= 6);
  return newYear ? y + 57 : y + 56;
}

const MASA_NAMES = ['चैत्र','वैशाख','ज्येष्ठ','आषाढ़','श्रावण','भाद्रपद','आश्विन','कार्तिक','मार्गशीर्ष','पौष','माघ','फाल्गुन'];
function getSuryaRashi(sunTropicalLong, jd) {
  const sidereal = siderealLongitude(sunTropicalLong, jd);
  return RASHI_NAMES[Math.floor(sidereal / 30)];
}
function suryaRashiIndexAt(jd) {
  return Math.floor(siderealLongitude(sunLongitude(jd), jd) / 30);
}
function chandraRashiIndexAt(jd) {
  return Math.floor(siderealLongitude(moonLongitude(jd), jd) / 30);
}
function findAmantaMasaStartJD(jd) {
  const stepDays = 0.25;
  let cur = (tithiIndexAt(jd) === 29) ? jd - 1.5 : jd;
  for (let i = 0; i < 160; i++) {
    if (tithiIndexAt(cur) === 29) return findNextTransition(cur, tithiIndexAt);
    cur -= stepDays;
  }
  return jd;
}
function findNextAmavasyaJD(afterJD) {
  const stepDays = 0.25;
  let cur = afterJD + 0.01;
  for (let i = 0; i < 160; i++) {
    if (tithiIndexAt(cur) === 29) return findNextTransition(cur, tithiIndexAt);
    cur += stepDays;
  }
  return afterJD;
}
function amantaMasaIndexForMonth(startJD, endJD, depth) {
  depth = depth || 0;
  const rStart = Math.floor(siderealLongitude(sunLongitude(startJD), startJD) / 30);
  const rEnd = Math.floor(siderealLongitude(sunLongitude(endJD), endJD) / 30);
  if (rStart !== rEnd || depth > 3) return rEnd;
  const nextEndJD = findNextAmavasyaJD(endJD);
  return amantaMasaIndexForMonth(endJD, nextEndJD, depth + 1);
}
const _AMANTA_WINDOW_SLOTS = 6;
const _amantaMasaWindows = [];
function amantaMasaIndexFixed(jd) {
  for (let i = 0; i < _amantaMasaWindows.length; i++) {
    const w = _amantaMasaWindows[i];
    if (jd >= w.startJD && jd < w.endJD) {
      if (i > 0) { _amantaMasaWindows.splice(i, 1); _amantaMasaWindows.unshift(w); }
      return w.idx;
    }
  }
  const startJD = findAmantaMasaStartJD(jd);
  const endJD = findNextAmavasyaJD(startJD);
  const idx = amantaMasaIndexForMonth(startJD, endJD);
  _amantaMasaWindows.unshift({ startJD: startJD, endJD: endJD, idx: idx });
  if (_amantaMasaWindows.length > _AMANTA_WINDOW_SLOTS) _amantaMasaWindows.pop();
  return idx;
}
function getPurnimantMasa(jd, tithiIndex) {
  let idx = amantaMasaIndexFixed(jd);
  if (tithiIndex >= 15) idx = (idx + 1) % 12;
  return MASA_NAMES[idx];
}
const DISHA_SHOOL_NAMES = ['पश्चिम','पूर्व','उत्तर','उत्तर','दक्षिण','पश्चिम','पूर्व'];
function getDishaShool(weekdayIdx) {
  return DISHA_SHOOL_NAMES[weekdayIdx];
}

function findNextChange(jdNow, indexFn, stepDays, maxIter, coarse) {
  const startIdx = indexFn(jdNow);
  let jd = jdNow;
  if (coarse > 1) {
    let k = 0;
    while (k < maxIter) {
      const stop = Math.min(k + coarse, maxIter), pts = [];
      let j = jd;
      for (let i = k; i < stop; i++) { j += stepDays; pts.push(j); }
      if (indexFn(j) === startIdx) { jd = j; k = stop; continue; }
      let a = 0, b = pts.length - 1;
      while (a < b) { const c = (a + b) >> 1; if (indexFn(pts[c]) !== startIdx) b = c; else a = c + 1; }
      jd = pts[a];
      let lo = jd - stepDays, hi = jd;
      for (let bb = 0; bb < 20; bb++) {
        const mid = (lo + hi) / 2;
        if (indexFn(mid) === startIdx) lo = mid; else hi = mid;
      }
      return hi;
    }
    return null;
  }
  for (let i = 0; i < maxIter; i++) {
    jd += stepDays;
    if (indexFn(jd) !== startIdx) {
      let lo = jd - stepDays, hi = jd;
      for (let b = 0; b < 20; b++) {
        const mid = (lo + hi) / 2;
        if (indexFn(mid) === startIdx) lo = mid; else hi = mid;
      }
      return hi;
    }
  }
  return null;
}
function findNextTransition(jdNow, indexFn) { return findNextChange(jdNow, indexFn, 5 / 1440, 600, 24); }
function tithiIndexAt(jd) {
  const { sun, moon } = sunMoonLongitudes(jd);
  return Math.floor(norm360(moon - sun) / 12);
}
function nakshatraIndexAt(jd) {
  const moon = moonLongitude(jd);
  return Math.floor(siderealLongitude(moon, jd) / (360 / 27));
}
function yogaIndexAt(jd) {
  const sun = sunLongitude(jd), moon = moonLongitude(jd);
  const s = siderealLongitude(sun, jd), m = siderealLongitude(moon, jd);
  return Math.floor(norm360(s + m) / (360 / 27));
}
function karanaIndexAt(jd) {
  const { sun, moon } = sunMoonLongitudes(jd);
  return Math.floor(norm360(moon - sun) / 6);
}
function purnimantMasaIndexAt(jd) {
  const { sun, moon } = sunMoonLongitudes(jd);
  const tIdx = Math.floor(norm360(moon - sun) / 12);
  let idx = amantaMasaIndexFixed(jd);
  if (tIdx >= 15) idx = (idx + 1) % 12;
  return idx;
}
function findNextTransitionSlow(jdNow, indexFn, maxDays, coarse) {
  return findNextChange(jdNow, indexFn, 0.25, Math.ceil((maxDays || 20) / 0.25), coarse);
}
const SLOW_COARSE = 8;
function findRituTransitionJD(jdNow) {
  return findNextTransitionSlow(jdNow, drikRituIndexAt, 65, SLOW_COARSE);
}

const RAHU_SLOT   = [8,2,7,5,6,4,3];
const YAMA_SLOT    = [5,4,3,2,1,7,6];
const GULIKA_SLOT  = [7,6,5,4,3,2,1];
function kaalWindow(sunrise, sunset, weekdayIdx, slotTable) {
  const totalMin = (sunset - sunrise) / 60000;
  const part = totalMin / 8;
  const slot = slotTable[weekdayIdx];
  const start = addMinutes(sunrise, (slot - 1) * part);
  const end = addMinutes(sunrise, slot * part);
  return { start, end };
}
function abhijitWindow(sunrise, sunset) {
  const noon = new Date((sunrise.getTime() + sunset.getTime()) / 2);
  const half = (sunset - sunrise) / 60000 / 15 / 2;
  return { start: addMinutes(noon, -half), end: addMinutes(noon, half) };
}
function brahmaMuhurtWindow(sunrise) {
  return { start: addMinutes(sunrise, -96), end: addMinutes(sunrise, -48) };
}
function isVishtiKaranaIdx(idx) {
  if (idx < 1 || idx > 56) return false;
  return ((idx - 1) % 7) === 6;
}
function findBhadraKaalToday(jdMidnightUTC) {
  const stepMin = 5;
  const runsRaw = [];
  let runStart = null;
  for (let m = 0; m <= 1440; m += stepMin) {
    const jd = jdMidnightUTC + m / 1440;
    const vishti = isVishtiKaranaIdx(karanaIndexAt(jd));
    if (vishti && runStart === null) runStart = jd;
    if (!vishti && runStart !== null) { runsRaw.push([runStart, jd]); runStart = null; }
  }
  if (runStart !== null) runsRaw.push([runStart, jdMidnightUTC + 1]);
  if (!runsRaw.length) return null;
  const refine = (jd, wasVishtiBefore) => {
    let lo = jd - stepMin/1440, hi = jd;
    for (let b = 0; b < 20; b++) {
      const mid = (lo + hi) / 2;
      const v = isVishtiKaranaIdx(karanaIndexAt(mid));
      if (v === wasVishtiBefore) lo = mid; else hi = mid;
    }
    return hi;
  };
  const [rs, re] = runsRaw[0];
  const start = rs === jdMidnightUTC ? rs : refine(rs, false);
  const end = re === jdMidnightUTC + 1 ? re : refine(re, true);
  return { start: toDate(start), end: toDate(end) };
}

const CHOGH_DAY_SEQ = {
  0: ['उद्वेग','चर','लाभ','अमृत','काल','शुभ','रोग','उद्वेग'],
  1: ['अमृत','काल','शुभ','रोग','उद्वेग','चर','लाभ','अमृत'],
  2: ['रोग','उद्वेग','चर','लाभ','अमृत','काल','शुभ','रोग'],
  3: ['लाभ','अमृत','काल','शुभ','रोग','उद्वेग','चर','लाभ'],
  4: ['शुभ','रोग','उद्वेग','चर','लाभ','अमृत','काल','शुभ'],
  5: ['चर','लाभ','अमृत','काल','शुभ','रोग','उद्वेग','चर'],
  6: ['काल','शुभ','रोग','उद्वेग','चर','लाभ','अमृत','काल']
};
const CHOGH_NIGHT_SEQ = {
  0: ['शुभ','अमृत','चर','रोग','काल','लाभ','उद्वेग','शुभ'],
  1: ['चर','रोग','काल','लाभ','उद्वेग','शुभ','अमृत','चर'],
  2: ['काल','लाभ','उद्वेग','शुभ','अमृत','चर','रोग','काल'],
  3: ['उद्वेग','शुभ','अमृत','चर','रोग','काल','लाभ','उद्वेग'],
  4: ['अमृत','चर','रोग','काल','लाभ','उद्वेग','शुभ','अमृत'],
  5: ['रोग','काल','लाभ','उद्वेग','शुभ','अमृत','चर','रोग'],
  6: ['लाभ','उद्वेग','शुभ','अमृत','चर','रोग','काल','लाभ']
};
const CHOGH_TYPE = { 'अमृत':'good','शुभ':'good','लाभ':'good','चर':'neutral','उद्वेग':'bad','रोग':'bad','काल':'bad' };

function choghSlots(seq, from, to) {
  const part = (to - from) / 8;
  return seq.map((name, i) => ({
    name,
    start: new Date(from.getTime() + i * part),
    end: new Date(from.getTime() + (i + 1) * part)
  }));
}
function buildChoghadiya(sunrise, sunset, nextSunrise, weekdayIdx, prevSunset) {
  const prevWeekdayIdx = (weekdayIdx + 6) % 7;
  return {
    prevNightRows: (prevSunset && prevSunset < sunrise) ? choghSlots(CHOGH_NIGHT_SEQ[prevWeekdayIdx], prevSunset, sunrise) : [],
    dayRows: choghSlots(CHOGH_DAY_SEQ[weekdayIdx], sunrise, sunset),
    nightRows: choghSlots(CHOGH_NIGHT_SEQ[weekdayIdx], sunset, nextSunrise)
  };
}

let PCH = { lat: null, lon: null, name: '', place: '', state: '', tzOffsetMin: 330, iana: '', customDateTime: null };

function pad2(n){ return String(n).padStart(2,'0'); }
function ymdAtOffset(date, tzOffsetMin) {
  const local = new Date(date.getTime() + tzOffsetMin * 60000);
  return local.getUTCFullYear() + '-' + pad2(local.getUTCMonth() + 1) + '-' + pad2(local.getUTCDate());
}

const MONTH_NAMES_HI = ['जनवरी','फ़रवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर'];

/* ---- वार + नक्षत्र से बनने वाले विशेष शुभ योग ----
 * वार सूर्योदय से अगले सूर्योदय तक माना जाता है; योग उतने समय रहता है जितना
 * उस वार में तय नक्षत्र रहे। नक्षत्र क्रम: 0 अश्विनी … 26 रेवती। */
/* सर्वार्थ सिद्धि और अमृत सिद्धि योग अभी ऐप और मैसेज में बंद हैं (v4.1.5)।
 * इनकी सूचियाँ Drik Panchang से मिलाकर पक्की की गई थीं, इसलिए कोड रखा है।
 * वापस चालू करने के लिए: नीचे SP_VARA_SIDDHI_ON = true करें, और panchang.js (मुहूर्त सूची)
 * व share.js (शुभ मुहूर्त) में इनकी लाइनें फिर जोड़ें। */
const SP_VARA_SIDDHI_ON = false;
const SARVARTHA_SIDDHI_NAK = [
  [12, 18, 11, 20, 25, 7, 0],   // रविवार: हस्त, मूल, उ.फा., उ.षा., उ.भा., पुष्य, अश्विनी
  [21, 3, 4, 7, 16],            // सोमवार: श्रवण, रोहिणी, मृगशिरा, पुष्य, अनुराधा
  [0, 25, 2, 8],                // मंगलवार: अश्विनी, उ.भा., कृत्तिका, आश्लेषा
  [3, 16, 12, 2, 4],            // बुधवार: रोहिणी, अनुराधा, हस्त, कृत्तिका, मृगशिरा
  [26, 16, 0, 6, 7],            // गुरुवार: रेवती, अनुराधा, अश्विनी, पुनर्वसु, पुष्य
  [26, 16, 0, 6, 21],           // शुक्रवार: रेवती, अनुराधा, अश्विनी, पुनर्वसु, श्रवण
  [21, 3, 14]                   // शनिवार: श्रवण, रोहिणी, स्वाति
];
const AMRIT_SIDDHI_NAK = [12, 4, 0, 16, 7, 26, 3]; // रवि-हस्त, सोम-मृगशिरा, मंगल-अश्विनी, बुध-अनुराधा, गुरु-पुष्य, शुक्र-रेवती, शनि-रोहिणी
const PUSHYA_NAK = 7;
// अमृत सिद्धि योग में भी ध्यान रखने वाली बातें (Prokerala के अनुसार); वार क्रम 0 रवि … 6 शनि — अभी बंद, ऊपर देखें
const AMRIT_SIDDHI_CAUTION_ALL = 'राहु, यमगंड, गुलिक काल टालें';
const AMRIT_SIDDHI_CAUTION_DAY = { 2: 'गृह प्रवेश व नींव पूजन न करें', 4: 'विवाह मुहूर्त हेतु न लें', 6: 'दक्षिण दिशा की यात्रा टालें' };
function getAmritCautions(weekdayIdx) {
  const out = [AMRIT_SIDDHI_CAUTION_ALL];
  if (AMRIT_SIDDHI_CAUTION_DAY[weekdayIdx]) out.push(AMRIT_SIDDHI_CAUTION_DAY[weekdayIdx]);
  return out;
}

function varaNakshatraSegments(sunrise, nextSunrise) {
  const j1 = julianDay(nextSunrise), segs = [];
  let t = julianDay(sunrise);
  while (t < j1 && segs.length < 6) {
    const idx = nakshatraIndexAt(t);
    const e = findNextTransition(t, nakshatraIndexAt);
    const end = (!e || e > j1) ? j1 : e;
    segs.push({ idx: idx, s: t, e: end });
    if (!e || e >= j1) break;
    t = e;
  }
  return segs;
}
function varaYogaWindow(segs, nakList) {
  let s = null, e = null;
  for (let i = 0; i < segs.length; i++) {
    const ok = nakList.indexOf(segs[i].idx) >= 0;
    if (ok) { if (s === null) s = segs[i].s; e = segs[i].e; }
    else if (s !== null) break;
  }
  return s === null ? null : { start: toDate(s), end: toDate(e) };
}
function getVaraYogas(sunrise, nextSunrise, weekdayIdx) {
  const segs = varaNakshatraSegments(sunrise, nextSunrise);
  const out = {
    sarvartha: SP_VARA_SIDDHI_ON ? varaYogaWindow(segs, SARVARTHA_SIDDHI_NAK[weekdayIdx]) : null,
    amrit: SP_VARA_SIDDHI_ON ? varaYogaWindow(segs, [AMRIT_SIDDHI_NAK[weekdayIdx]]) : null,
    pushya: null, pushyaLabel: ''
  };
  if (weekdayIdx === 0 || weekdayIdx === 4) {
    out.pushya = varaYogaWindow(segs, [PUSHYA_NAK]);
    out.pushyaLabel = weekdayIdx === 0 ? 'रवि पुष्य योग' : 'गुरु पुष्य योग';
  }
  return out;
}
