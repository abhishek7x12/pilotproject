function pchMoonPhaseGeom(jd, lat, lon) {
  const T = T_fromJD(jd), eps = (23.4392911 - 0.0130042 * T) * D2R, ls = sunLongitude(jd) * D2R;
  const as = Math.atan2(Math.cos(eps) * Math.sin(ls), Math.cos(ls)), ds = Math.asin(Math.sin(eps) * Math.sin(ls));
  const m = moonEquatorial(jd), am = m.ra * D2R, dm = m.dec * D2R;
  const cosPsi = Math.sin(ds) * Math.sin(dm) + Math.cos(ds) * Math.cos(dm) * Math.cos(as - am);
  const k = (1 - cosPsi) / 2;
  const chi = Math.atan2(Math.cos(ds) * Math.sin(as - am), Math.sin(ds) * Math.cos(dm) - Math.cos(ds) * Math.sin(dm) * Math.cos(as - am)) * R2D;
  const H = (gmst(jd) + lon - m.ra) * D2R, ph = lat * D2R;
  const q = Math.atan2(Math.sin(H), Math.tan(ph) * Math.cos(dm) - Math.sin(dm) * Math.cos(H)) * R2D;
  const waxing = norm360(moonLongitude(jd) - sunLongitude(jd)) < 180;
  return { k: k, chi: chi, q: q, waxing: waxing };
}
function pchMoonLookAt(jd) {
  const g = pchMoonPhaseGeom(jd, PCH.lat, PCH.lon), k = g.k, t = Math.abs(1 - 2 * k).toFixed(4);
  const d = k > 0.995 ? '' : k < 0.005 ? 'M-1 0A1 1 0 1 0 1 0A1 1 0 1 0 -1 0Z' : 'M-1 0A1 1 0 0 0 1 0A1 ' + t + ' 0 0 ' + (k < 0.5 ? 0 : 1) + ' -1 0Z';
  const rot = (g.waxing ? 90 : -90) * (PCH.lat !== null && PCH.lat < 0 ? -1 : 1);
  return { k: k, waxing: g.waxing, d: d, ds: pchMoonSoftShadowD(k), turn: '', shadowTurn: 'rotate(' + rot + ')', glowRot: rot };
}
const PCH_MOON_SOFT = 0.05;
function pchMoonSoftShadowD(k) {
  if (k > 0.995) return '';
  if (k < 0.005) return 'M-1.3 0A1.3 1.3 0 1 0 1.3 0A1.3 1.3 0 1 0 -1.3 0Z';
  return 'M-1.3 0A1.3 1.3 0 0 0 1.3 0L1 0A1 ' + Math.abs(1 - 2 * k).toFixed(4) + ' 0 0 ' + (k < 0.5 ? 0 : 1) + ' -1 0Z';
}
function pchMoonSoftDef(id) {
  return '<filter id="' + id + '" filterUnits="userSpaceOnUse" x="-3" y="-3" width="6" height="6"><feGaussianBlur stdDeviation="' + PCH_MOON_SOFT + '"/></filter>';
}
function pchMoonAria(look) { return 'चंद्रमा ' + Math.round(look.k * 100) + '% प्रकाशित, ' + (look.waxing ? 'बढ़ता' : 'घटता') + ' चाँद'; }
function pchMoonPhotoSVG(look, cls, idp) {
  return '<svg class="' + cls + '" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="-1.15 -1.15 2.3 2.3" role="img" aria-label="' + pchMoonAria(look) + '" focusable="false">'
    + '<defs><clipPath id="' + idp + 'clip"><circle r="1"/></clipPath>' + pchMoonGlowDefs(idp + 'glow-') + pchMoonSoftDef(idp + 'soft') + '</defs>'
    + PCH_MOON_GLOW.map(function (o) { return '<path class="pch-moon-glow pch-moon-glow--' + o.v + '" filter="url(#' + idp + 'glow-' + o.v + ')" d="' + pchMoonGlowD(look.k, look.glowRot, o.r) + '"/>'; }).join('')
    + '<g clip-path="url(#' + idp + 'clip)"' + (look.turn ? ' transform="' + look.turn + '"' : '') + '>'
    + '<image href="' + PCH_MOON_IMG + '" xlink:href="' + PCH_MOON_IMG + '" x="-1" y="-1" width="2" height="2" preserveAspectRatio="none"/>'
    + '<g filter="url(#' + idp + 'soft)"><path class="pch-moon-shadow" d="' + look.ds + '" transform="' + look.shadowTurn + '"/></g></g>'
    + '<circle class="pch-moon-rim" r="0.99"/></svg>';
}
const pchEmojiArt = function (svg) { return svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''); };
const PCH_MOON_TILE_DARK = pchEmojiArt(PCH_MOON_PHASE_SVG[0]), PCH_MOON_TILE_LIT = pchEmojiArt(PCH_MOON_PHASE_SVG[4]);
function pchMoonTileSVG(L) {
  const id = 'pch-moon-tile-';
  return '<svg aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><defs>'
    + '<clipPath id="' + id + 'clip"><circle cx="64" cy="64" r="60"/></clipPath>'
    + '<filter id="' + id + 'soft" filterUnits="userSpaceOnUse" x="-200" y="-200" width="528" height="528"><feGaussianBlur stdDeviation="' + (PCH_MOON_SOFT * 60) + '"/></filter>'
    + '<mask id="' + id + 'lit" maskUnits="userSpaceOnUse" x="-200" y="-200" width="528" height="528"><rect x="-200" y="-200" width="528" height="528" fill="#fff"/>'
    + (L.ds ? '<g filter="url(#' + id + 'soft)"><path d="' + L.ds + '" fill="#000" transform="translate(64 64) scale(60) ' + L.shadowTurn + '"/></g>' : '')
    + '</mask></defs><g clip-path="url(#' + id + 'clip)"><g>' + PCH_MOON_TILE_DARK + '</g><g mask="url(#' + id + 'lit)">' + PCH_MOON_TILE_LIT + '</g></g></svg>';
}
function pchPaintMoonTile(jd) {
  const em = document.getElementById('pch-moon-emoji');
  if (!em || PCH.lat === null || !jd) return;
  const L = pchMoonLookAt(jd), key = L.ds + '|' + L.shadowTurn;
  if (em.getAttribute('data-phase') !== key) { em.innerHTML = pchMoonTileSVG(L); em.setAttribute('data-phase', key); }
  em.setAttribute('aria-label', pchMoonAria(L));
}
function pchPaintMoon(jd, lat, lon) {
  if (lat === null || lon === null) return;
  const L = pchMoonLookAt(jd), k = L.k;
  PCH_MOON_LOOK.glow = { k: k, rot: L.glowRot };
  PCH_MOON_LOOK.turn = L.turn; PCH_MOON_LOOK.d = L.d; PCH_MOON_LOOK.ds = L.ds; PCH_MOON_LOOK.shadowTurn = L.shadowTurn;
  document.querySelectorAll('svg.pch-moon-copy').forEach(function (c) {
    const t = c.querySelector('.pch-moon-copy-turn'), s2 = c.querySelector('.pch-moon-shadow');
    if (t) t.setAttribute('transform', PCH_MOON_LOOK.turn);
    if (s2) { s2.setAttribute('d', PCH_MOON_LOOK.ds); s2.setAttribute('transform', PCH_MOON_LOOK.shadowTurn); }
    c.querySelectorAll('.pch-moon-glow').forEach(function (p) {
      p.setAttribute('d', pchMoonGlowD(k, L.glowRot, +p.getAttribute('data-r')));
    });
  });
}
const PCH_MOON_LOOK = { turn: '', d: '', ds: '', shadowTurn: '', glow: null };
const PCH_MOON_GLOW = [{ v: 'a', r: 1.06, sd: 0.10 }, { v: 'b', r: 1.12, sd: 0.18 }];
function pchMoonGlowD(k, rot, r) {
  if (!(k >= 0.005) || !(r > 0)) return '';
  const f = function (n) { return n.toFixed(4); };
  if (k > 0.995) return 'M' + f(-r) + ' 0A' + f(r) + ' ' + f(r) + ' 0 1 0 ' + f(r) + ' 0A' + f(r) + ' ' + f(r) + ' 0 1 0 ' + f(-r) + ' 0Z';
  const a = rot * D2R, cx = Math.cos(a) * r, sy = Math.sin(a) * r;
  const p1 = f(-cx) + ' ' + f(-sy), p2 = f(cx) + ' ' + f(sy), rr = f(r), rt = f(r * Math.abs(1 - 2 * k)), ang = rot.toFixed(2);
  return 'M' + p1 + 'A' + rr + ' ' + rr + ' ' + ang + ' 0 1 ' + p2 + 'A' + rr + ' ' + rt + ' ' + ang + ' 0 ' + (k < 0.5 ? 0 : 1) + ' ' + p1 + 'Z';
}
function pchMoonGlowDefs(prefix) {
  return PCH_MOON_GLOW.map(function (o) {
    return '<filter id="' + prefix + o.v + '" filterUnits="userSpaceOnUse" x="-3" y="-3" width="6" height="6"><feGaussianBlur stdDeviation="' + o.sd + '"/></filter>';
  }).join('');
}
function pchMoonGlowPaths(prefix) {
  const gl = PCH_MOON_LOOK.glow;
  return PCH_MOON_GLOW.map(function (o) {
    return '<path class="pch-moon-glow pch-moon-glow--' + o.v + '" data-r="' + o.r + '" filter="url(#' + prefix + o.v + ')" d="' + (gl ? pchMoonGlowD(gl.k, gl.rot, o.r) : '') + '"/>';
  }).join('');
}
let pchMoonCopySeq = 0;
function pchMoonCopySVG(cls) {
  const id = 'pch-moon-clip-c' + (++pchMoonCopySeq), gid = 'pch-moon-glow-c' + pchMoonCopySeq + '-', sid = 'pch-moon-soft-c' + pchMoonCopySeq;
  return '<svg class="pch-moon-copy ' + (cls || '') + '" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="-1.02 -1.02 2.04 2.04" aria-hidden="true" focusable="false">'
    + '<defs><clipPath id="' + id + '"><circle r="1"/></clipPath>' + pchMoonGlowDefs(gid) + pchMoonSoftDef(sid) + '</defs>'
    + pchMoonGlowPaths(gid)
    + '<g class="pch-moon-copy-turn" clip-path="url(#' + id + ')"' + (PCH_MOON_LOOK.turn ? ' transform="' + PCH_MOON_LOOK.turn + '"' : '') + '>'
    + '<image href="' + PCH_MOON_IMG + '" xlink:href="' + PCH_MOON_IMG + '" x="-1" y="-1" width="2" height="2" preserveAspectRatio="none"/>'
    + '<g filter="url(#' + sid + ')"><path class="pch-moon-shadow" d="' + PCH_MOON_LOOK.ds + '"' + (PCH_MOON_LOOK.shadowTurn ? ' transform="' + PCH_MOON_LOOK.shadowTurn + '"' : '') + '/></g></g>'
    + '<circle class="pch-moon-rim" r="0.99"/></svg>';
}
const PCH_MOON_IMG = 'assets/images/moon.webp?v=4';

const MOON_VIS = {
  MARGIN: 0,
  HP: 0.9507, SD: 0.259,
  EYE: 1.7,
  K: 0.13,
  MAX_MIN: 120,
  DIST_KM: [0.5, 1, 2, 3, 5, 7, 10, 14, 19, 25, 30],
  TERRAIN_MS: 30 * 86400000, WX_MS: 15 * 60000, FAIL_MS: 10 * 60000, TIMEOUT: 3000
};
function moonAltAz(jd, lat, lon) {
  const eq = moonEquatorial(jd);
  const H = norm360(gmst(jd) + lon - eq.ra) * D2R, d = eq.dec * D2R, p = lat * D2R;
  const geo = Math.asin(Math.sin(p) * Math.sin(d) + Math.cos(p) * Math.cos(d) * Math.cos(H)) * R2D;
  const az = norm360(Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(p) - Math.tan(d) * Math.cos(p)) * R2D + 180);
  return { geo: geo, topo: geo - MOON_VIS.HP * Math.cos(geo * D2R), az: az };
}
function moonRefr(h) { const x = Math.max(h, -1); return 1 / Math.tan((x + 7.31 / (x + 4.4)) * D2R) / 60; }
function moonTopEdge(a) { const t = a.topo + MOON_VIS.SD; return t + moonRefr(t); }
const MOON_DIR_HI = ['उत्तर', 'उत्तर-पूर्व', 'पूर्व', 'दक्षिण-पूर्व', 'दक्षिण', 'दक्षिण-पश्चिम', 'पश्चिम', 'उत्तर-पश्चिम'];
function moonDirectionHi(az) { return MOON_DIR_HI[Math.floor(norm360(az + 22.5) / 45) % 8]; }
function moonFromEastHi(az) {
  const d = Math.round(az - 90);
  if (d === 0) return 'ठीक पूर्व में';
  return 'पूर्व से ' + Math.abs(d) + '° ' + (d < 0 ? 'उत्तर' : 'दक्षिण') + ' की ओर';
}
function geoDest(lat, lon, azDeg, km) {
  const dd = km / 6371, b = azDeg * D2R, p1 = lat * D2R, l1 = lon * D2R;
  const p2 = Math.asin(Math.sin(p1) * Math.cos(dd) + Math.cos(p1) * Math.sin(dd) * Math.cos(b));
  const l2 = l1 + Math.atan2(Math.sin(b) * Math.sin(dd) * Math.cos(p1), Math.cos(dd) - Math.sin(p1) * Math.sin(p2));
  return [p2 * R2D, ((l2 * R2D + 540) % 360) - 180];
}

const HZ_LS = 'pch_horizon_v1', HZ_MAX_PLACES = 30;
let _hzMem = null;
const _hzFailAt = new Map(), _hzInflight = new Map();
function hzKey(lat, lon) { return lat.toFixed(3) + ',' + lon.toFixed(3); }
function hzAll() {
  if (_hzMem) return _hzMem;
  try { _hzMem = JSON.parse(localStorage.getItem(HZ_LS) || '{}') || {}; } catch (e) { _hzMem = {}; }
  return _hzMem;
}
function hzSave() {
  const all = hzAll(), keys = Object.keys(all);
  if (keys.length > HZ_MAX_PLACES) keys.sort(function (a, b) { return (all[a].u || 0) - (all[b].u || 0); }).slice(0, keys.length - HZ_MAX_PLACES).forEach(function (k) { delete all[k]; });
  try { localStorage.setItem(HZ_LS, JSON.stringify(all)); } catch (e) { }
}
function hzPlace(lat, lon) {
  const all = hzAll(), k = hzKey(lat, lon), now = Date.now();
  let pl = all[k];
  if (!pl || typeof pl !== 'object' || !pl.b) pl = all[k] = { u: now, h0: null, b: {} };
  Object.keys(pl.b).forEach(function (az) { const e = pl.b[az]; if (!Array.isArray(e) || now - e[3] > MOON_VIS.TERRAIN_MS) delete pl.b[az]; });
  pl.u = now;
  return pl;
}
function hzBin(az) { return ((Math.round(az) % 360) + 360) % 360; }
function hzThetaAt(pl, az) {
  const a0 = Math.floor(az), f = az - a0, e0 = pl.b[hzBin(a0)], e1 = pl.b[hzBin(a0 + 1)];
  if (!e0 || !e1) return null;
  return e0[0] + (e1[0] - e0[0]) * f;
}
async function hzEnsure(lat, lon, bins) {
  const pl = hzPlace(lat, lon), key = hzKey(lat, lon);
  const need = bins.map(hzBin).filter(function (b, i, a) { return a.indexOf(b) === i && !pl.b[b]; });
  if (!need.length) return pl;
  const failed = _hzFailAt.get(key);
  if (failed && Date.now() - failed < MOON_VIS.FAIL_MS) throw new Error('terrain: recent failure');
  const chunks = [];
  for (let i = 0; i < need.length; i += 9) chunks.push(need.slice(i, i + 9));
  await Promise.all(chunks.map(function (ch) {
    const ik = key + ':' + ch.join('.');
    if (_hzInflight.has(ik)) return _hzInflight.get(ik);
    const lats = [lat.toFixed(5)], lons = [lon.toFixed(5)];
    ch.forEach(function (az) { MOON_VIS.DIST_KM.forEach(function (km) { const p = geoDest(lat, lon, az, km); lats.push(p[0].toFixed(5)); lons.push(p[1].toFixed(5)); }); });
    const pr = pchFetchJson('https://api.open-meteo.com/v1/elevation?latitude=' + lats.join(',') + '&longitude=' + lons.join(','), MOON_VIS.TIMEOUT).then(function (data) {
      const el = data && data.elevation;
      if (!Array.isArray(el) || el.length !== lats.length || typeof el[0] !== 'number') throw new Error('terrain: bad answer');
      if (pl.h0 === null) pl.h0 = el[0];
      const h0 = el[0] + MOON_VIS.EYE, now = Date.now();
      ch.forEach(function (az, j) {
        let best = [0, 0, 0];
        MOON_VIS.DIST_KM.forEach(function (km, i) {
          const h = el[1 + j * MOON_VIS.DIST_KM.length + i];
          if (typeof h !== 'number') return;
          const dm = km * 1000, drop = dm * dm / (2 * 6371000) * (1 - MOON_VIS.K);
          const ang = Math.atan((h - h0 - drop) / dm) * R2D;
          if (ang > best[0]) best = [ang, km, h - el[0]];
        });
        pl.b[az] = [+best[0].toFixed(3), best[1], Math.round(best[2]), now];
      });
    });
    _hzInflight.set(ik, pr);
    pr.then(function () { _hzInflight.delete(ik); }, function () { _hzInflight.delete(ik); });
    return pr;
  })).catch(function (e) { _hzFailAt.set(key, Date.now()); hzSave(); throw e; });
  _hzFailAt.delete(key);
  hzSave();
  return pl;
}
function moonBinsFor(riseJD, lat, lon) {
  const a0 = moonAltAz(riseJD, lat, lon).az;
  let a1 = a0;
  for (let m = 5; m <= MOON_VIS.MAX_MIN; m += 5) { const a = moonAltAz(riseJD + m / 1440, lat, lon); a1 = a.az; if (a.geo > 12) break; }
  const lo = Math.floor(Math.min(a0, a1)) - 12, hi = Math.ceil(Math.max(a0, a1)) + 4, out = [];
  for (let b = lo; b <= hi && out.length < 27; b++) out.push(b);
  return out;
}
function moonVisibleJD(riseJD, lat, lon, pl) {
  const T = function (a) { const th = hzThetaAt(pl, a.az); return th === null ? null : Math.max(0, th) + MOON_VIS.MARGIN; };
  const ok = function (jd) { const a = moonAltAz(jd, lat, lon), t = T(a); return t === null ? null : moonTopEdge(a) >= t; };
  let prev = riseJD;
  for (let m = 0; m <= MOON_VIS.MAX_MIN; m++) {
    const jd = riseJD + m / 1440, r = ok(jd);
    if (r === null) return { missing: true };
    if (r) {
      let lo = m === 0 ? jd : prev, hi = jd;
      for (let i = 0; i < 7 && m > 0; i++) { const mid = (lo + hi) / 2; if (ok(mid)) hi = mid; else lo = mid; }
      return { jd: hi, cleared: true };
    }
    prev = jd;
  }
  return { jd: null, cleared: false };
}
async function moonVisibility(riseJD, lat, lon) {
  if (!riseJD) return null;
  const pl = await hzEnsure(lat, lon, moonBinsFor(riseJD, lat, lon));
  const v = moonVisibleJD(riseJD, lat, lon, pl);
  if (v.missing) throw new Error('terrain: slice missing');
  const aRise = moonAltAz(riseJD, lat, lon), aVis = v.jd ? moonAltAz(v.jd, lat, lon) : null;
  const binVis = pl.b[hzBin(aVis ? aVis.az : aRise.az)] || [0, 0, 0];
  return { riseJD: riseJD, visJD: v.jd, cleared: v.cleared, delayMin: v.jd ? (v.jd - riseJD) * 1440 : null,
    azRise: aRise.az, azVis: aVis ? aVis.az : null, hill: { ang: binVis[0], km: binVis[1], dh: binVis[2] }, pl: pl };
}

const MOON_NE = { MAX_MIN: 300, CTH: 0.08, CTH_DAY: 0.10, HAZE_SKY: 0.9, SKY_NIGHT: 18.5, RAY: 0.1066, OZ: 0.02, AOD_CLEAN: 0.15, FOG_H: 100, GRID: 21, FLAT_ALT: 8 };
const MOON_WX_SPAN = (MOON_NE.MAX_MIN + 240) * 60000;
const MOON_NE_PTS = (function () {
  const n = MOON_NE.GRID, out = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = (i + 0.5) / n * 2 - 1, y = (j + 0.5) / n * 2 - 1; if (x * x + y * y <= 1) out.push([x, y]); }
  return out;
})();
function sunAltDeg(jd, lat, lon) {
  const T = T_fromJD(jd), eps = (23.4392911 - 0.0130042 * T) * D2R, ls = sunLongitude(jd) * D2R;
  const ra = Math.atan2(Math.cos(eps) * Math.sin(ls), Math.cos(ls)) * R2D, dec = Math.asin(Math.sin(eps) * Math.sin(ls));
  const H = norm360(gmst(jd) + lon - ra) * D2R, p = lat * D2R;
  return Math.asin(Math.sin(p) * Math.sin(dec) + Math.cos(p) * Math.cos(dec) * Math.cos(H)) * R2D;
}
function moonAirmass(h) { const x = Math.max(h, -0.5); return 1 / (Math.sin(x * D2R) + 0.50572 * Math.pow(x + 6.07995, -1.6364)); }
function moonLitAbove(jd, lat, lon, pl, flatOk) {
  const a = moonAltAz(jd, lat, lon), g = pchMoonPhaseGeom(jd, lat, lon);
  let th = pl ? hzThetaAt(pl, a.az) : 0;
  if (th === null) { if (flatOk || a.topo > MOON_NE.FLAT_ALT) th = 0; else return null; }
  th = Math.max(0, th);
  const Z = (g.chi - g.q) * D2R, ux = Math.sin(Z), uy = Math.cos(Z), b = 1 - 2 * g.k, r = MOON_VIS.SD;
  let lit = 0, up = 0, sum = 0;
  for (let i = 0; i < MOON_NE_PTS.length; i++) {
    const x = MOON_NE_PTS[i][0], y = MOON_NE_PTS[i][1], s = x * ux + y * uy, q = x * uy - y * ux;
    if (s < b * Math.sqrt(Math.max(0, 1 - q * q))) continue;
    lit++;
    const t = a.topo + y * r, app = t + moonRefr(t);
    if (app > th) { up++; sum += app; }
  }
  return { frac: lit ? up / lit : 0, lit: lit, alt: up ? sum / up : a.topo, k: g.k };
}
function mwxSeries(h, name, nearest) {
  if (!h || !h[name] || !Array.isArray(h.time)) return function () { return null; };
  const ts = h.time.map(function (t) { return Date.parse(t + 'Z'); }), v = h[name];
  const ok = function (x) { return x !== null && x !== undefined && isFinite(x); };
  return function (ms) {
    let best = null, bd = 5400001;
    for (let i = 0; i < ts.length; i++) {
      if (!ok(v[i])) continue;
      if (!nearest && ts[i] <= ms && i + 1 < ts.length && ts[i + 1] > ms && ok(v[i + 1])) return v[i] + (v[i + 1] - v[i]) * (ms - ts[i]) / (ts[i + 1] - ts[i]);
      const d = Math.abs(ts[i] - ms);
      if (d < bd) { bd = d; best = v[i]; }
    }
    return best;
  };
}
function moonAirAt(wx, h0) {
  const W = wx && wx.wx, A = wx && wx.aq;
  const aod = mwxSeries(A, 'aerosol_optical_depth'), pm = mwxSeries(A, 'pm2_5'), rh = mwxSeries(W, 'relative_humidity_2m'),
    tt = mwxSeries(W, 'temperature_2m'), td = mwxSeries(W, 'dew_point_2m'), vis = mwxSeries(W, 'visibility'), code = mwxSeries(W, 'weather_code', true);
  const kR = MOON_NE.RAY * Math.exp(-Math.max(0, h0 || 0) / 8000);
  return function (ms) {
    const a0 = aod(ms), p = pm(ms), ap = p === null ? null : 0.05 + 0.0065 * p;
    let a = a0 === null && ap === null ? MOON_NE.AOD_CLEAN : Math.max(a0 === null ? 0 : a0, ap === null ? 0 : ap);
    a = Math.min(4, Math.max(0, a));
    const r = rh(ms), grow = r === null ? 1 : Math.max(1, Math.pow(Math.max(0.03, 1 - Math.min(r, 97) / 100) / 0.5, -0.3));
    const v = vis(ms), c = code(ms), t = tt(ms), d = td(ms);
    const fog = c === 45 || c === 48 || (v !== null && v < 2000) || (r !== null && r >= 97 && t !== null && d !== null && t - d < 1);
    return { aod: a * (0.7 + 0.3 * grow), k: kR + MOON_NE.OZ + 1.086 * a * (0.7 + 0.3 * grow), fogB: fog ? 3.912 / Math.max(50, Math.min(v === null ? 1000 : v, 2000)) : 0, fog: fog };
  };
}
function moonExtMag(air, h) {
  const x = Math.max(0, h), L = Math.min(MOON_NE.FOG_H / Math.max(Math.sin(x * D2R), 1e-4), Math.sqrt(2 * 6371000 * MOON_NE.FOG_H));
  return air.k * moonAirmass(x) + 1.086 * air.fogB * L;
}
function moonSkyMag(hs, elong, h, aod) {
  let s = 99;
  if (hs >= 10) s = 4;
  else if (hs >= 0) s = 6.5 - hs * 0.25;
  else if (hs > -18) {
    const P = [[0, 6.5], [-6, 12], [-12, 17], [-18, 21]];
    for (let i = 0; i < 3; i++) if (hs <= P[i][0] && hs >= P[i + 1][0]) { s = P[i][1] + (P[i + 1][1] - P[i][1]) * (P[i][0] - hs) / 6; break; }
  }
  if (s < 99) s += Math.min(1, Math.max(0, h || 0) / 30) - 2 * Math.pow(Math.max(0, (90 - elong) / 90), 2);
  if (s < 99 && hs > -6 && aod) s -= 2.5 * Math.log10(1 + MOON_NE.HAZE_SKY * aod * Math.min(12, 1 / Math.sin(Math.max(h || 0, 2) * D2R)));
  return -2.5 * Math.log10(Math.pow(10, -0.4 * s) + Math.pow(10, -0.4 * MOON_NE.SKY_NIGHT));
}
function moonSurfMag(k) {
  const i = 180 - Math.acos(Math.max(-1, Math.min(1, 1 - 2 * k))) * R2D;
  return -12.73 + 0.026 * i + 4e-9 * Math.pow(i, 4) + 2.5 * Math.log10(Math.max(k, 1e-4) * 2.73e6);
}
function moonNakedEyeJD(riseJD, lat, lon, pl, wx) {
  const air = moonAirAt(wx, pl ? pl.h0 : 0);
  let geo = false, anyLit = false, sunUp = false, fog = false;
  const test = function (jd, m) {
    const g = moonLitAbove(jd, lat, lon, pl, m > MOON_VIS.MAX_MIN);
    if (!g) return null;
    if (g.lit) anyLit = true;
    if (g.frac <= 0.5) return 0;
    geo = true;
    const hs = sunAltDeg(jd, lat, lon), e = air(toDate(jd).getTime());
    const elong = Math.acos(Math.max(-1, Math.min(1, 1 - 2 * g.k))) * R2D;
    const sky = moonSkyMag(hs, elong, g.alt, e.aod), c = Math.pow(10, -0.4 * (moonSurfMag(g.k) + moonExtMag(e, g.alt) - sky));
    sunUp = hs > -6; fog = e.fog;
    return c >= (sky < 12 ? MOON_NE.CTH_DAY : MOON_NE.CTH) ? 1 : 0;
  };
  let prev = riseJD;
  for (let m = 0; m <= MOON_NE.MAX_MIN; m++) {
    const jd = riseJD + m / 1440, r = test(jd, m);
    if (r === null) return { missing: true };
    if (r === 1) {
      let lo = prev, hi = jd;
      for (let i = 0; i < 6 && m > 0; i++) { const mid = (lo + hi) / 2; if (test(mid, m) === 1) hi = mid; else lo = mid; }
      return { jd: hi };
    }
    prev = jd;
  }
  return { jd: null, reason: !anyLit ? 'thin' : !geo ? 'hill' : sunUp ? 'sun' : fog ? 'fog' : 'haze' };
}
function moonNeFrom(riseJD, lat, lon, v, wx) {
  let ne = moonNakedEyeJD(riseJD, lat, lon, v ? v.pl : null, wx), flat = !v;
  if (ne.missing) { ne = moonNakedEyeJD(riseJD, lat, lon, null, wx); flat = true; }
  ne.flat = flat;
  ne.noWx = !(wx && (wx.wx || wx.aq));
  return ne;
}
function moonWxInRange(riseMs) { const now = Date.now(); return !(riseMs > now + 7 * 86400000 || riseMs < now - 30 * 86400000); }
async function moonSeen(riseJD, lat, lon) {
  const v = await moonVisibility(riseJD, lat, lon).then(function (x) { return x; }, function () { return null; });
  const riseMs = toDate(riseJD).getTime();
  const wx = moonWxInRange(riseMs) ? await moonWeather(lat, lon, riseMs, riseMs + MOON_WX_SPAN).catch(function () { return null; }) : null;
  return { v: v, wx: wx, ne: moonNeFrom(riseJD, lat, lon, v, wx) };
}

const MWX_LS = 'pch_moon_wx_v2';
let _mwxMem = null;
const _mwxFailAt = new Map();
function mwxAll() {
  if (_mwxMem) return _mwxMem;
  try { _mwxMem = JSON.parse(localStorage.getItem(MWX_LS) || '{}') || {}; } catch (e) { _mwxMem = {}; }
  return _mwxMem;
}
function mwxSave() {
  const all = mwxAll(), now = Date.now();
  Object.keys(all).forEach(function (k) { if (!all[k] || now - all[k].t > MOON_VIS.WX_MS) delete all[k]; });
  try { localStorage.setItem(MWX_LS, JSON.stringify(all)); } catch (e) { }
}
function mwxSettle(p) { return p.then(function (v) { return v; }, function () { return null; }); }
async function moonWeather(lat, lon, fromMs, toMs) {
  const h0 = Math.floor(fromMs / 3600000) * 3600000, h1 = Math.ceil(toMs / 3600000) * 3600000;
  const key = hzKey(lat, lon) + '@' + h0 + '-' + h1, all = mwxAll(), hit = all[key];
  if (hit && Date.now() - hit.t < MOON_VIS.WX_MS) return hit;
  const f = _mwxFailAt.get(key);
  if (f && Date.now() - f < MOON_VIS.FAIL_MS) return null;
  const iso = function (ms) { return new Date(ms).toISOString().slice(0, 13) + ':00'; };
  const q = '?latitude=' + lat.toFixed(4) + '&longitude=' + lon.toFixed(4) + '&timezone=GMT&start_hour=' + iso(h0) + '&end_hour=' + iso(h1);
  const res = await Promise.all([
    mwxSettle(pchFetchJson('https://api.open-meteo.com/v1/forecast' + q + '&hourly=cloud_cover_low,cloud_cover_mid,cloud_cover_high,precipitation_probability,precipitation,weather_code,visibility,relative_humidity_2m,dew_point_2m,temperature_2m', MOON_VIS.TIMEOUT)),
    mwxSettle(pchFetchJson('https://air-quality-api.open-meteo.com/v1/air-quality' + q + '&hourly=pm2_5,pm10,us_aqi,aerosol_optical_depth,dust', MOON_VIS.TIMEOUT))
  ]);
  const pick = function (d) { return d && d.hourly && Array.isArray(d.hourly.time) && d.hourly.time.length ? d.hourly : null; };
  const out = { t: Date.now(), wx: pick(res[0]), aq: pick(res[1]) };
  if (!out.wx && !out.aq) { _mwxFailAt.set(key, Date.now()); return null; }
  all[key] = out; mwxSave();
  return out;
}
function mwxAt(h, name, ms) {
  if (!h || !h[name]) return null;
  const ts = h.time.map(function (t) { return Date.parse(t + 'Z'); }), v = h[name];
  let best = null;
  for (let i = 0; i < ts.length; i++) {
    if (v[i] === null || v[i] === undefined) continue;
    if (ts[i] <= ms && (i === ts.length - 1 || ts[i + 1] > ms)) {
      const j = i + 1 < ts.length && v[i + 1] !== null && v[i + 1] !== undefined ? i + 1 : i;
      return j === i ? v[i] : v[i] + (v[j] - v[i]) * (ms - ts[i]) / (ts[j] - ts[i]);
    }
    if (best === null || Math.abs(ts[i] - ms) < Math.abs(ts[best] - ms)) best = i;
  }
  return best === null ? null : v[best];
}
function mwxMax(h, name, a, b) {
  if (!h || !h[name]) return null;
  let m = null;
  h.time.forEach(function (t, i) { const ms = Date.parse(t + 'Z'); if (ms >= a - 3600000 && ms <= b && h[name][i] !== null && h[name][i] !== undefined) m = m === null ? h[name][i] : Math.max(m, h[name][i]); });
  return m;
}
function mwxCloud(c) { return c.low === null ? null : Math.min(100, Math.max(c.low, (c.mid || 0) * 0.85) + (c.high || 0) * 0.2); }

const pchMoonView = { ymd: null, gen: 0 };
function pchMoonTodayYmd() { return ymdAtOffset(PCH.customDateTime ? new Date(PCH.customDateTime) : new Date(), PCH.tzOffsetMin || 330); }
function pchMoonDayJD(ymd) {
  const p = ymd.split('-').map(Number), tz = PCH.tzOffsetMin || 330;
  return julianDay(new Date(Date.UTC(p[0], p[1] - 1, p[2]) - tz * 60000));
}
function pchMoonRiseOn(ymd) {
  const jd0 = pchMoonDayJD(ymd), rs = findMoonRiseSet(jd0, PCH.lat, PCH.lon);
  return rs.riseJD && rs.riseJD < jd0 + 1 ? rs.riseJD : null;
}
function pchMoonDateText(ymd, withWeekday) {
  const p = ymd.split('-').map(Number);
  return p[2] + ' ' + MONTH_NAMES_HI[p[1] - 1] + (withWeekday ? ', ' + WEEKDAY_NAMES[new Date(Date.UTC(p[0], p[1] - 1, p[2])).getUTCDay()] : '');
}
function pchMoonTimeOn(jd, ymd, tz) {
  if (!jd) return '—';
  const d = toDate(jd), next = ymdAtOffset(d, tz) !== ymd;
  return fmtTime(d, tz) + (next ? ' <span class="mn-kal">कल</span>' : '');
}
function pchMoonHeroSVG(jd) { return pchMoonPhotoSVG(pchMoonLookAt(jd), 'mn-hero-moon', 'mn-hero-'); }
let pchMoonMiniSeq = 0;
function pchMoonMiniSVG(jd) {
  const L = pchMoonLookAt(jd), id = 'mn-day-moon-' + (++pchMoonMiniSeq) + '-';
  return '<svg class="mn-day-moon" viewBox="-1.05 -1.05 2.1 2.1" role="img" aria-label="' + pchMoonAria(L) + '">'
    + '<defs><clipPath id="' + id + 'clip"><circle r="1"/></clipPath>' + pchMoonSoftDef(id + 'soft') + '</defs>'
    + '<g clip-path="url(#' + id + 'clip)"><circle r="1" fill="#E9E6FF"/>'
    + (L.ds ? '<g filter="url(#' + id + 'soft)"><path d="' + L.ds + '" transform="' + L.shadowTurn + '" fill="#2A2860"/></g>' : '') + '</g></svg>';
}
function pchMoonCompassSVG(az) {
  return '<svg class="mn-compass" viewBox="-7 -2 134 124" preserveAspectRatio="xMidYMin meet" role="img" aria-label="चाँद ' + moonDirectionHi(az) + ' दिशा में दिखेगा">'
    + '<circle cx="60" cy="60" r="38" fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.22)" stroke-width="1.4"/>'
    + '<g stroke="rgba(255,255,255,.35)" stroke-width="1.4"><line x1="60" y1="22" x2="60" y2="28"/><line x1="60" y1="92" x2="60" y2="98"/><line x1="22" y1="60" x2="28" y2="60"/><line x1="92" y1="60" x2="98" y2="60"/></g>'
    + '<text x="60" y="7" class="mn-cp-e" text-anchor="middle">पूर्व</text>'
    + '<g class="mn-cp-t"><text x="-6" y="64">उत्तर</text><text x="126" y="64" text-anchor="end">दक्षिण</text><text x="60" y="118" text-anchor="middle">पश्चिम</text></g>'
    + '<g transform="rotate(' + (az - 90).toFixed(1) + ' 60 60)"><path d="M60 24 L65 60 L60 55 L55 60 Z" fill="#F7D99A"/></g>'
    + '<circle cx="60" cy="60" r="3.5" fill="#FFFFFF"/></svg>';
}
function pchMoonHorizonSVG(v, tz) {
  const pl = v.pl, bins = Object.keys(pl.b).map(Number);
  const lat = PCH.lat, lon = PCH.lon;
  const near = bins.map(function (b) { let d = b - v.azRise; if (d > 180) d -= 360; if (d < -180) d += 360; return d; }).filter(function (d) { return d >= -14 && d <= 20; }).sort(function (a, b) { return a - b; });
  if (near.length < 3) return '';
  const dMin = near[0], dMax = near[near.length - 1], W = 290, Y0 = 138, YT = 20;
  const azAt = function (d) { return v.azRise + d; };
  let top = 2.5;
  near.forEach(function (d) { const e = pl.b[hzBin(azAt(d))]; if (e) top = Math.max(top, e[0] + 1); });
  if (v.visJD) top = Math.max(top, (moonTopEdge(moonAltAz(v.visJD, lat, lon))) + 1.5);
  const sx = W / (dMax - dMin), sy = (Y0 - YT) / top;
  const X = function (d) { return (d - dMin) * sx; }, Y = function (alt) { return Y0 - alt * sy; };
  const f1 = function (n) { return n.toFixed(1); };
  const path = [];
  for (let m = -16; m <= MOON_NE.MAX_MIN + 30; m += 1) {
    const a = moonAltAz(v.riseJD + m / 1440, lat, lon); let d = a.az - v.azRise; if (d > 180) d -= 360; if (d < -180) d += 360;
    const p = [d, moonTopEdge(a), m];
    if (Y(p[1]) <= YT && path.length) {
      const q = path[path.length - 1], t = (Y(q[1]) - YT) / (Y(q[1]) - Y(p[1]));
      path.push([q[0] + (p[0] - q[0]) * t, (Y0 - YT) / sy, q[2] + (p[2] - q[2]) * t]);
      break;
    }
    path.push(p);
  }
  let hills = 'M0,170';
  near.forEach(function (d) { const e = pl.b[hzBin(azAt(d))]; hills += ' L' + f1(X(d)) + ',' + f1(Y(Math.max(0, e ? e[0] : 0))); });
  hills += ' L' + W + ',170 Z';
  const xr = X(0), visM = v.delayMin || 0;
  const below = path.filter(function (p) { return p[2] <= visM && Y(p[1]) <= 173; }), above = path.filter(function (p) { return p[2] >= visM; });
  const pts = function (arr) { return arr.map(function (p, i) { return (i ? 'L' : 'M') + f1(X(p[0])) + ',' + f1(Math.min(173, Y(p[1]))); }).join(' '); };
  let s = '<svg class="mn-hz" viewBox="0 0 290 210" role="img" aria-label="पूर्व की ओर देखते हुए: बाएँ उत्तर, दाएँ दक्षिण। पहाड़ों की रेखा और चाँद का रास्ता">'
    + '<defs><linearGradient id="mn-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4B4796"/><stop offset="1" stop-color="#23214F"/></linearGradient></defs>'
    + '<path d="' + hills + '" fill="url(#mn-hill)" stroke="#8D88E6" stroke-width="1.4"/>'
    + '<line x1="0" y1="' + Y0 + '" x2="290" y2="' + Y0 + '" stroke="rgba(255,255,255,.40)" stroke-width="1" stroke-dasharray="3 4"/>';
  const dEast = 90 - v.azRise, xe = X(dEast), eastIn = dEast >= dMin && dEast <= dMax;
  if (eastIn) s += '<line x1="' + f1(xe) + '" y1="20" x2="' + f1(xe) + '" y2="174" stroke="rgba(247,217,154,.45)" stroke-width="1" stroke-dasharray="2 4"/>';
  s += '<line x1="0" y1="174" x2="290" y2="174" stroke="rgba(255,255,255,.22)" stroke-width="1"/>';
  const dE0 = 90 - v.azRise, xe0 = X(dE0), eIn0 = dE0 >= dMin && dE0 <= dMax;
  const offL = xr - 8 > 90 && !(eIn0 && xe0 > xr - 96 && xe0 < xr - 4);
  if (below.length > 1) s += '<path d="' + pts(below) + '" fill="none" stroke="rgba(247,217,154,.55)" stroke-width="1.4" stroke-dasharray="2 4" stroke-linecap="round"/>';
  if (above.length > 1) s += '<path d="' + pts(above) + '" fill="none" stroke="#F7D99A" stroke-width="1.8" stroke-dasharray="2 5" stroke-linecap="round"/>';
  s += '<circle cx="' + f1(xr) + '" cy="' + Y0 + '" r="5" fill="none" stroke="#C9C7FF" stroke-width="1.4"/>';
  const selMs = (PCH.customDateTime ? new Date(PCH.customDateTime) : new Date()).getTime(), risen = selMs >= toDate(v.riseJD).getTime();
  s += '<text class="mn-hz-o' + (risen ? '' : ' is-strong') + '" x="' + f1(offL ? xr - 8 : xr + 9) + '" y="' + (offL ? 132 : 154) + '"' + (offL ? ' text-anchor="end"' : '') + '>चंद्रोदय ' + fmtTime(toDate(v.riseJD), tz) + '</text>';
  if (v.visJD) {
    const a = moonAltAz(v.visJD, lat, lon);
    let d = a.az - v.azRise; if (d > 180) d -= 360;
    const xm = X(d), ym = Y(moonTopEdge(a));
    s += '<circle cx="' + f1(xm) + '" cy="' + f1(ym) + '" r="15" fill="none" stroke="rgba(244,241,255,.35)" stroke-width="5"/><circle cx="' + f1(xm) + '" cy="' + f1(ym) + '" r="9" fill="#F4F1FF"/>';
    const left = ((eastIn ? xe > xm : true) && xm - 19 > 116) || (xm + 19 + 112 > 290 && xm - 19 > 112);
    s += '<text class="mn-hz-v' + (risen ? ' is-strong' : '') + '" x="' + f1(left ? xm - 19 : xm + 19) + '" y="' + f1(Math.max(14, ym - 12)) + '"' + (left ? ' text-anchor="end"' : '') + '>दृश्य चंद्रोदय ' + fmtTime(toDate(v.visJD), tz) + '</text>';
  }
  const dE = Math.round(v.azRise - 90), axTxt = dE === 0 ? 'ठीक पूर्व' : Math.abs(dE) + '° ' + (dE < 0 ? 'उत्तर' : 'दक्षिण') + ' की ओर';
  const TW = 70, LO = 46 + TW / 2, HI = 244 - TW / 2, eastLab = eastIn && xe > 56 && xe < 234;
  let cx = Math.min(Math.max(xr, LO), HI), row1 = true;
  if (eastLab && Math.abs(cx - xe) < TW / 2 + 18) {
    cx = xe < cx ? Math.max(cx, xe + 18 + TW / 2) : Math.min(cx, xe - 18 - TW / 2);
    if (cx < LO || cx > HI) row1 = false;
  }
  s += '<g class="mn-hz-ax"><text x="0" y="188">← उत्तर</text>';
  if (eastLab) s += '<text x="' + f1(xe) + '" y="188" text-anchor="middle" class="mn-hz-e">पूर्व</text>';
  s += '<text x="' + f1(row1 ? cx : Math.min(Math.max(xr, LO), HI)) + '" y="' + (row1 ? 188 : 205) + '" text-anchor="middle" class="mn-hz-az">' + axTxt + '</text>';
  s += '<text x="290" y="188" text-anchor="end">दक्षिण →</text></g></svg>';
  return row1 ? s.replace('viewBox="0 0 290 210"', 'viewBox="0 0 290 194"') : s;
}
const MN_ICON_CLOUD = '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#C9C7FF" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 10.6 3.3 3.3 0 0 0 7 17z"/></svg>';
const MN_EYE = function (c, extra) { return '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="' + c + '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/>' + extra + '</svg>'; };
const MN_ICON_EYE = {
  good: MN_EYE('#7FD6A6', '<circle cx="12" cy="12" r="3"/>'),
  mid: MN_EYE('#F0C878', '<path d="M5 9.2c2-1.5 4.3-2.2 7-2.2s5 .7 7 2.2" stroke-width="2.6"/><circle cx="12" cy="12.6" r="2.6"/>'),
  bad: MN_EYE('#F2928F', '<circle cx="12" cy="12" r="3"/><path d="M4 20L20 4"/>'),
  none: MN_EYE('#C9C7FF', '<circle cx="12" cy="12" r="3"/>')
};
const MN_ICON_RAIN = '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#C9C7FF" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 14h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 7.6 3.3 3.3 0 0 0 7 14zM8 18l-1 3M12 18l-1 3M16 18l-1 3"/></svg>';
function pchMoonMinutesText(min) {
  const m = Math.max(0, Math.round(min));
  if (m < 60) return m + ' मिनट';
  const h = Math.floor(m / 60), r = m % 60;
  return h + (h === 1 ? ' घंटा' : ' घंटे') + (r ? ' ' + r + ' मिनट' : '');
}

async function pchRenderMoonPage() {
  const box = document.getElementById('moon-content');
  if (!box || PCH.lat === null) return;
  const ymd = pchMoonView.ymd || pchMoonTodayYmd(), tz = PCH.tzOffsetMin || 330, myGen = ++pchMoonView.gen;
  const lat = PCH.lat, lon = PCH.lon;
  const lab = document.getElementById('moon-date-label'), place = document.getElementById('moon-date-place');
  if (lab) lab.textContent = pchMoonDateText(ymd, true);
  if (place) place.textContent = PCH.place || PCH.name || '';
  const p = ymd.split('-').map(Number);
  const prevB = document.getElementById('moon-date-prev'), nextB = document.getElementById('moon-date-next');
  if (prevB) prevB.disabled = Date.UTC(p[0], p[1] - 1, p[2] - 1) < pchCalMinUTC();
  if (nextB) nextB.disabled = Date.UTC(p[0], p[1] - 1, p[2] + 1) > pchCalMaxUTC();
  const riseJD = pchMoonRiseOn(ymd), key = lat + ',' + lon + ',' + ymd;
  const last = pchMoonView.last && pchMoonView.last.key === key ? pchMoonView.last : null;
  const state = { ymd: ymd, tz: tz, riseJD: riseJD, vis: last ? last.vis : undefined, wx: last ? last.wx : undefined, sun: last ? last.sun : undefined,
    ne: last ? last.ne : undefined, far: last ? last.far : false, past: last ? last.past : false };
  pchMoonPaint(box, state);
  if (!riseJD) return;
  const v = await moonVisibility(riseJD, lat, lon).then(function (x) { return x; }, function () { return null; });
  if (myGen !== pchMoonView.gen) return;
  state.vis = v;
  pchMoonPaint(box, state);
  const riseMs = toDate(riseJD).getTime();
  state.far = !moonWxInRange(riseMs);
  state.sun = await pchSunTimesWithFallback(ymd).catch(function () { return null; });
  state.wx = state.far ? null : await moonWeather(lat, lon, riseMs, riseMs + MOON_WX_SPAN).catch(function () { return null; });
  if (myGen !== pchMoonView.gen) return;
  state.ne = moonNeFrom(riseJD, lat, lon, v, state.wx);
  const selMs = (PCH.customDateTime ? new Date(PCH.customDateTime) : new Date()).getTime();
  state.past = selMs >= toDate(state.ne.jd || riseJD).getTime();
  pchMoonView.last = { key: key, vis: state.vis, wx: state.wx, sun: state.sun, ne: state.ne, far: state.far, past: state.past };
  pchMoonPaint(box, state);
  pchMoonStrip(ymd, myGen);
}
function pchMoonPaint(box, st) {
  const tz = st.tz, ymd = st.ymd, riseJD = st.riseJD, v = st.vis;
  const today = pchMoonTodayYmd(), nowD = PCH.customDateTime ? new Date(PCH.customDateTime) : new Date();
  let h = '';
  const p = ymd.split('-').map(Number);
  const evs = (PCH_VRAT_EVENTS || []).filter(function (ev) { const d = ev.dateObj; return d && d.getUTCFullYear() === p[0] && d.getUTCMonth() === p[1] - 1 && d.getUTCDate() === p[2] && /संकष्टी|करवा चौथ/.test(ev.label); });
  if (evs.length) h += '<div class="mn-fest"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#F0C878" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/></svg><div><strong>' + (ymd === today ? 'आज ' : '') + evs[0].label + (ymd === today ? ' है' : '') + '</strong><br><span>चंद्र दर्शन के बाद व्रत खोला जाता है</span></div></div>';
  if (!riseJD) {
    const jd0 = pchMoonDayJD(ymd) + 0.5;
    h += '<div class="mn-hero"><div class="mn-hero-halo">' + pchMoonHeroSVG(jd0) + '</div></div>';
    h += '<div class="mn-card mn-empty">इस दिन चंद्रोदय नहीं होता। चाँद आधी रात के बाद, अगले दिन उगेगा।</div>';
    spSetHTML(box, h); return;
  }
  const ne = st.ne, refJD = ne && ne.jd ? ne.jd : v && v.visJD ? v.visJD : riseJD;
  const snap = pchPanchangSnapshotAt(refJD), g = pchMoonPhaseGeom(refJD, PCH.lat, PCH.lon);
  const azSeen = moonAltAz(refJD, PCH.lat, PCH.lon).az;
  h += '<div class="mn-hero"><div class="mn-hero-halo">' + pchMoonHeroSVG(refJD) + '</div><div class="mn-hero-cap">' + snap.pakshaShort + ' ' + snap.tithi.name + ' · ' + Math.round(g.k * 100) + '% प्रकाशित</div></div>';
  let visTime;
  if (v === undefined || ne === undefined) visTime = '<span class="mn-wait">गणना हो रही है…</span>';
  else {
    const notes = [];
    if (ne.jd) visTime = pchMoonBigTime(toDate(ne.jd), tz);
    else {
      const why = { thin: ['आँखों से नहीं दिखेगा', 'चाँद अमावस्या के पास बहुत पतला है'], hill: ['पहाड़ के पीछे', '5 घंटे तक पहाड़ के ऊपर नहीं आएगा'],
        sun: ['आँखों से नहीं दिखेगा', 'उदय के 5 घंटे बाद तक सूरज की चमक के कारण'], fog: ['आँखों से नहीं दिखेगा', 'उदय के 5 घंटे बाद तक घने कोहरे के कारण'],
        haze: ['आँखों से नहीं दिखेगा', 'उदय के 5 घंटे बाद तक घनी धुंध के कारण'] }[ne.reason] || ['—', ''];
      visTime = '<div class="mn-big mn-big--sm">' + why[0] + '</div>';
      if (why[1]) notes.push(why[1]);
    }
    if (ne.flat) notes.push('पहाड़ों का डेटा नहीं मिला, समतल क्षितिज माना है');
    if (ne.noWx) notes.push(st.far ? 'इस तारीख़ का मौसम अनुमान नहीं, साफ़ हवा मानी है' : 'मौसम का डेटा नहीं मिला, साफ़ हवा मानी है');
    if (notes.length) visTime += '<div class="mn-note">' + notes.join('। ') + '</div>';
  }
  const az = v && v.azRise !== undefined ? v.azRise : moonAltAz(riseJD, PCH.lat, PCH.lon).az;
  h += '<div class="mn-two"><div class="mn-card mn-time"><div class="mn-label">चाँद दिखने का समय</div>' + visTime
    + '<div class="mn-time-rows"><div><div class="mn-k">आधिकारिक चंद्रोदय</div><div class="mn-v">' + pchMoonTimeOn(riseJD, ymd, tz) + '</div></div>' + pchMoonLeftHTML(st, nowD, today) + '</div></div>'
    + '<div class="mn-card mn-dir">' + pchMoonCompassSVG(azSeen) + '<div class="mn-dir-main">' + moonDirectionHi(azSeen) + ' दिशा में दिखेगा</div></div></div>';
  h += pchMoonChanceHTML(st, g.k, nowD, today);
  if (v && v.pl) {
    const shift = v.azVis !== null ? v.azVis - v.azRise : moonAltAz(riseJD + 30 / 1440, PCH.lat, PCH.lon).az - v.azRise;
    const hilly = v.hill.ang >= 0.3 && (v.delayMin || 0) > 2;
    const dir = moonFromEastHi(az).replace(' की ओर', '').replace('ठीक पूर्व में', 'ठीक पूर्व');
    const sub = 'चाँद ' + dir + ' में ' + (hilly ? 'पहाड़ के पीछे से ' : '') + 'उगेगा, फिर ऊपर चढ़ते हुए ' + (shift >= 0 ? 'दक्षिण' : 'उत्तर') + ' की ओर बढ़ेगा';
    const vv = Object.assign({}, v, { visJD: null, delayMin: 0 });
    if (ne && ne.jd) {
      let dz = moonAltAz(ne.jd, PCH.lat, PCH.lon).az - v.azRise; if (dz > 180) dz -= 360; if (dz < -180) dz += 360;
      if (dz >= -12 && dz <= 18) { vv.visJD = ne.jd; vv.delayMin = (ne.jd - riseJD) * 1440; }
    }
    const svg = pchMoonHorizonSVG(vv, tz);
    h += '<div class="mn-card"><h2 class="mn-h2">पूर्व का क्षितिज</h2><p class="mn-sub">' + sub + '</p>' + svg
      + (hilly ? '<div class="mn-stats"><div><b>' + v.hill.ang.toFixed(1) + '°</b><span>पहाड़ का कोण</span></div><div><b>' + v.hill.km + ' km</b><span>दूरी</span></div><div><b>' + Math.max(0, v.hill.dh).toLocaleString('en-IN') + ' m</b><span>पहाड़ी ऊँचाई</span></div></div>'
               : '<div class="mn-stats mn-stats--one"><div><b>क्षितिज साफ़</b><span>इस दिशा में कोई ऊँची पहाड़ी नहीं</span></div></div>')
      + '</div>';
  }
  h += '<div id="moon-strip-wrap">' + (box.querySelector('#moon-strip-wrap') ? box.querySelector('#moon-strip-wrap').innerHTML : '') + '</div>';
  spSetHTML(box, h);
}
function pchMoonLeftHTML(st, nowD, today) {
  const ne = st.ne, riseJD = st.riseJD;
  if (st.ymd !== today || !riseJD || !ne) return '';
  const seenMs = toDate(ne.jd || riseJD).getTime(), sj = findMoonRiseSet(riseJD + 2 / 1440, PCH.lat, PCH.lon).setJD;
  const nowMs = nowD.getTime(), setMs = sj ? toDate(sj).getTime() : null;
  const mk = function (label, min) { return '<div><div class="mn-k">' + label + '</div><div class="mn-v mn-v--left">' + pchMoonMinutesText(min) + '</div></div>'; };
  if (ne.jd && seenMs > nowMs) return mk('दिखने में बाकी', (seenMs - nowMs) / 60000);
  if (setMs && setMs > nowMs && toDate(riseJD).getTime() <= nowMs) return mk('अस्त होने में बाकी', (setMs - nowMs) / 60000);
  return '';
}
function pchMoonBigTime(d, tz) {
  const t = fmtTime(d, tz).split(' ');
  return '<div class="mn-big' + (t[0].length > 4 ? ' mn-big--long' : '') + '">' + t[0] + '<span>' + (t[1] || '') + '</span></div>';
}
function pchMoonChanceHTML(st, k, nowD, today) {
  const v = st.vis, wx = st.wx, riseJD = st.riseJD, tz = st.tz, ne = st.ne;
  if (v === undefined) return '';
  const atMs = (ne && ne.jd ? toDate(ne.jd) : v && v.visJD ? toDate(v.visJD) : toDate(riseJD)).getTime();
  const W = wx && wx.wx, A = wx && wx.aq;
  const cloudAt = function (ms) { return { low: mwxAt(W, 'cloud_cover_low', ms), mid: mwxAt(W, 'cloud_cover_mid', ms), high: mwxAt(W, 'cloud_cover_high', ms) }; };
  const c = cloudAt(atMs);
  const code = mwxMax(W, 'weather_code', atMs, atMs + 3600000);
  const f = {
    cleared: v ? v.cleared : true, cloud: mwxCloud(c), rainP: mwxMax(W, 'precipitation_probability', atMs, atMs + 3600000),
    rainMm: mwxMax(W, 'precipitation', atMs, atMs + 3600000), thunder: code !== null && code >= 95,
    vis: mwxAt(W, 'visibility', atMs), aod: mwxAt(A, 'aerosol_optical_depth', atMs), pm25: mwxAt(A, 'pm2_5', atMs), aqi: mwxAt(A, 'us_aqi', atMs), k: k, day: null
  };
  if (st.sun && st.sun.sunrise && st.sun.sunset) {
    const sr = st.sun.sunrise.getTime(), ss = st.sun.sunset.getTime();
    f.day = atMs > sr && atMs < ss ? 'day' : (atMs >= ss && atMs < ss + 25 * 60000) || (atMs <= sr && atMs > sr - 25 * 60000) ? 'twilight' : 'night';
  }
  let head;
  if (ne && !ne.jd && ne.reason !== 'hill') head = { thin: 'चाँद बहुत पतला है', sun: 'सूरज की चमक में नहीं दिखेगा', fog: 'घने कोहरे में नहीं दिखेगा', haze: 'घनी धुंध में नहीं दिखेगा' }[ne.reason];
  else if ((v && !v.cleared) || (ne && !ne.jd)) head = 'पहाड़ों के पीछे रहेगा';
  else if (f.thunder) head = 'आँधी-तूफ़ान की आशंका';
  else if (f.rainP !== null && f.rainP >= 60) head = 'बारिश की संभावना है';
  else if (f.cloud === null) head = 'चाँद दिखने का अनुमान';
  else head = f.cloud < 15 ? 'आसमान साफ़ है' : f.cloud < 35 ? 'आसमान लगभग साफ़ है' : f.cloud < 65 ? 'आंशिक बादल हैं' : 'घने बादल हैं';
  // संक्षिप्त सार: हेडलाइन + 1-2 जुड़े हुए वाक्य (बादल/धुंध का ब्योरा नीचे टाइल्स में है)
  const parts = [];
  const e1 = mwxCloud(c);
  let s1 = '', s1Trend = false;
  if (e1 !== null) {
    const tAt = fmtTime(new Date(atMs), tz);
    const sky = e1 < 15 ? 'आसमान साफ़ रहेगा' : e1 < 35 ? 'आसमान लगभग साफ़ रहेगा' : e1 < 65 ? 'आसमान में आंशिक बादल रहेंगे' : 'आसमान ज़्यादातर बादलों से ढका रहेगा';
    const e3 = mwxCloud(cloudAt(atMs + 2 * 3600000));
    let trend = '';
    if (e3 !== null && e3 > e1 + 10) trend = e1 < 35 ? ', पर अगले 2 घंटे में बादल बढ़ सकते हैं' : ', और अगले 2 घंटे में बादल और बढ़ सकते हैं';
    else if (e3 !== null && e3 < e1 - 10 && e1 >= 15) trend = ', पर अगले 2 घंटे में बादल छँटने लगेंगे';
    s1 = tAt + ' पर ' + sky + trend; s1Trend = !!trend;
  }
  const air = (W || A) ? moonAirAt(wx, v && v.pl ? v.pl.h0 : 0)(atMs) : null;
  const fogNow = (W || A) ? air.fog || (f.vis !== null && f.vis < 2000) : false;
  const vis = (W || A) ? moonVisLevel(f.aqi, f.pm25, fogNow) : null;
  let s2 = '', fogSaid = false;
  if (ne && ne.jd) {
    const dmin = Math.round((ne.jd - riseJD) * 1440), why = [];
    if (v && (v.delayMin || 0) > 2 && v.hill.ang >= 0.3) why.push('पहाड़ों');
    if (air && air.fog) { why.push('कोहरे'); fogSaid = true; }
    else if (air && air.k > 0.45) why.push(vis && vis.k === 'mid' ? 'हल्की धुंध' : 'धुंध');
    if (sunAltDeg(ne.jd, PCH.lat, PCH.lon) > -6) why.push('सूरज की चमक');
    if (!why.length && dmin <= 5 && e1 !== null && e1 >= 35) {
      s2 = e1 >= 65 ? 'चाँद बादलों के पीछे छिपा रह सकता है।' : 'बादलों के बीच से चाँद झलक सकता है।';
    } else if (!why.length && dmin <= 5) {
      if (s1 && !s1Trend) { s1 += ' और चाँद लगभग समय पर दिखेगा'; }
      else s2 = s1 ? 'चाँद लगभग समय पर दिखेगा।' : 'क्षितिज साफ़ है, चाँद लगभग समय पर दिखेगा।';
    } else s2 = (why.length ? why.slice(0, -1).join(', ') + (why.length > 1 ? ' और ' : '') + why[why.length - 1] + ' के कारण चाँद' : 'चाँद') + ' लगभग ' + pchMoonMinutesText(dmin) + ' देर से दिखेगा।';
  } else if (ne && ne.reason === 'hill') s2 = 'चंद्रोदय के 5 घंटे बाद तक चाँद का आधा भाग भी पहाड़ों के ऊपर नहीं आएगा।';
  if (fogNow && !fogSaid) s2 += (s2 ? ' ' : '') + 'क्षितिज पर कोहरा रहेगा।';
  if (s1) parts.push(s1 + '।');
  if (s2) parts.push(s2);
  if (!(ne && !ne.jd)) {
    const thin = k < 0.2, dayL = f.day === 'day';
    if (thin && dayL) parts.push('चाँद बहुत पतला है और दिन की रोशनी में फीका रहेगा, इसलिए ध्यान से देखें।');
    else if (thin) parts.push('चाँद बहुत पतला है, इसलिए ध्यान से देखें।');
    else if (dayL) parts.push('दिन की रोशनी में चाँद हल्का और फीका दिखेगा।');
  }
  if (!W && !A) parts.push(wx === null && st.wx !== undefined ? 'इस तारीख़ के बादल व प्रदूषण का अनुमान अभी उपलब्ध नहीं।' : 'मौसम का डेटा आ रहा है…');
  const lines = ['<span class="mn-line-head">' + head + '</span>'];
  if (parts.length) lines.push(parts.join(' '));
  const wait = !(W || A) && st.wx === undefined, none = wait ? 'आ रहा है…' : 'अनुमान नहीं';
  let more = '';
  if (W && ne && ne.jd && e1 !== null) {
    const h0 = Math.floor((atMs + tz * 60000) / 3600000) * 3600000 - tz * 60000;
    let bars = '';
    for (let i = 0; i < 4; i++) {
      const ms = h0 + i * 3600000, e = mwxCloud(cloudAt(ms));
      if (e === null) continue;
      bars += '<div class="mn-cbar"><i style="height:' + Math.round(8 + e * 0.6) + 'px;background:' + (e < 30 ? '#7FD6A6' : '#8F8DC9') + '"></i>' + fmtTime(new Date(ms), tz).replace(':00', '') + '<br>' + Math.round(e) + '%</div>';
    }
    if (bars) more += '<div class="mn-cbars-h">हर घंटे के बादल</div><div class="mn-cbars" role="img" aria-label="हर घंटे के बादल">' + bars + '</div>';
    if (e1 >= 30) {
      let clr = null;
      for (let ms = atMs + 600000; ms <= atMs + 4 * 3600000; ms += 600000) { const e = mwxCloud(cloudAt(ms)); if (e !== null && e < 30) { clr = ms; break; } }
      more += clr ? '<div class="mn-clear">बादल छँटने के बाद संभावित दर्शन: लगभग ' + fmtTime(new Date(clr), tz) + '</div>'
                  : '<div class="mn-clear mn-clear--no">अगले 4 घंटे में बादल छँटने की संभावना कम है।</div>';
    }
  }
  const tile = function (icon, title, val) { return '<div class="mn-tile">' + icon + '<div class="mn-tile-t">' + title + '</div><div class="mn-tile-v">' + val + '</div></div>'; };
  const cl = e1 === null ? none : '<b>' + (e1 < 15 ? 'साफ़' : e1 < 35 ? 'लगभग साफ़' : e1 < 65 ? 'आंशिक' : 'घने') + '</b> · ' + Math.round(e1) + '%';
  const rp = f.rainP === null ? null : Math.round(f.rainP), mm = f.rainMm !== null ? Math.round(f.rainMm * 10) / 10 : 0;
  const rn = rp === null ? none : rp === 0 ? 'संभावना नहीं' : '<b>' + rp + '%</b> · ' + mm + ' mm';
  return '<div class="mn-card mn-chance"><div class="mn-chance-head"><h2 class="mn-h2">चाँद दिखने की संभावना</h2></div>'
    + '<div class="mn-lines mn-lines--full">' + lines.map(function (l) { return '<div>' + l + '</div>'; }).join('') + '</div>'
    + '<div class="mn-tiles">' + tile(MN_ICON_CLOUD, 'बादल', cl) + tile(MN_ICON_RAIN, 'बारिश', rn)
    + tile(vis ? MN_ICON_EYE[vis.k] : MN_ICON_EYE.none, 'विज़िबिलिटी', vis ? '<b>' + vis.name + '</b>' : none) + '</div>'
    + more + '</div>';
}
const US_PM25 = [0, 9, 35.4, 55.4, 125.4, 225.4, 325.4], US_IDX = [0, 50, 100, 150, 200, 300, 500];
function usAqiPm25(c) {
  const x = Math.max(0, c);
  for (let i = 1; i < US_PM25.length; i++) if (x <= US_PM25[i]) return US_IDX[i - 1] + (US_IDX[i] - US_IDX[i - 1]) * (x - US_PM25[i - 1]) / (US_PM25[i] - US_PM25[i - 1]);
  return 500;
}
function moonVisLevel(aqi, pm25, fog) {
  if (fog) return { k: 'bad', name: 'ख़राब' };
  if (aqi === null && pm25 === null) return null;
  const sc = Math.max(aqi === null ? 0 : aqi, pm25 === null ? 0 : usAqiPm25(pm25));
  return sc <= 100 ? { k: 'good', name: 'अच्छी' } : sc <= 150 ? { k: 'mid', name: 'सामान्य' } : { k: 'bad', name: 'ख़राब' };
}
async function pchMoonStrip(ymd, myGen) {
  const wrap = document.getElementById('moon-strip-wrap');
  if (!wrap) return;
  const tz = PCH.tzOffsetMin || 330, lat = PCH.lat, lon = PCH.lon, today = pchMoonTodayYmd();
  const days = [];
  for (let i = 0; i < 7; i++) { const y = pchChoghShiftYmd(ymd, i); days.push({ ymd: y, rise: pchMoonRiseOn(y) }); }
  const draw = function (pl, wx, ready) {
    const items = days.map(function (d, i) {
      let t = null;
      if (d.rise) {
        t = toDate(d.rise);
        if (ready) { const ne = moonNeFrom(d.rise, lat, lon, pl ? { pl: pl } : null, wx); if (ne.jd) t = toDate(ne.jd); }
      }
      const tt = t ? fmtTime(t, tz).split(' ') : null;
      const ref = t ? julianDay(t) : (pchMoonDayJD(d.ymd) + 0.5);
      const p = d.ymd.split('-').map(Number);
      return '<button type="button" class="mn-day' + (i === 0 ? ' is-sel' : '') + '" onclick="pchMoonGoTo(\'' + d.ymd + '\')" aria-label="' + pchMoonDateText(d.ymd) + (tt ? ', चाँद ' + tt.join(' ') : ', चंद्रोदय नहीं') + '">'
        + '<span class="mn-day-d">' + (d.ymd === today ? 'आज' : p[2] + ' ' + MONTH_NAMES_HI[p[1] - 1]) + '</span>' + pchMoonMiniSVG(ref)
        + '<span class="mn-day-t">' + (tt ? tt[0] : '—') + '</span><span class="mn-day-a">' + (tt ? tt[1] : 'उदय नहीं') + '</span></button>';
    }).join('');
    if (myGen !== pchMoonView.gen) return;
    const w = document.getElementById('moon-strip-wrap');
    if (w) spSetHTML(w, '<h2 class="mn-h2 mn-strip-h">अगले 7 दिन</h2><div class="mn-strip">' + items + '</div>');
  };
  draw(null, null, false);
  const bins = [];
  days.forEach(function (d) { if (d.rise) moonBinsFor(d.rise, lat, lon).forEach(function (b) { if (bins.indexOf(b) === -1) bins.push(b); }); });
  let pl = null;
  try { pl = await hzEnsure(lat, lon, bins); } catch (e) { pl = null; }
  const rs = days.filter(function (d) { return d.rise; }).map(function (d) { return toDate(d.rise).getTime(); });
  let wx = null;
  if (rs.length) {
    const nowMs = Date.now(), a = Math.max(rs[0], nowMs - 30 * 86400000), b = Math.min(rs[rs.length - 1] + MOON_WX_SPAN, nowMs + 8 * 86400000);
    if (b > a) wx = await moonWeather(lat, lon, a, b).catch(function () { return null; });
  }
  if (myGen !== pchMoonView.gen) return;
  draw(pl, wx, true);
}
window.pchMoonGoTo = function (ymd) {
  const p = ymd.split('-').map(Number), u = Date.UTC(p[0], p[1] - 1, p[2]);
  if (u < pchCalMinUTC() || u > pchCalMaxUTC()) return;
  pchMoonView.ymd = ymd;
  pchRenderMoonPage();
};
window.pchMoonDateNav = function (dir) {
  const cur = pchMoonView.ymd || pchMoonTodayYmd();
  window.pchMoonGoTo(pchChoghShiftYmd(cur, dir));
};
window.showMoonFull = function showMoonFull() {
  if (PCH.lat === null) return;
  spDetailOpening('page-moon');
  pchMoonView.ymd = pchMoonTodayYmd();
  pchRenderMoonPage();
  showSecondaryPage('page-moon');
  spDetailOpened();
  pchMoonTimerArm();
};
let pchMoonTimer = 0;
function pchMoonTimerArm() {
  clearInterval(pchMoonTimer);
  pchMoonTimer = setInterval(function () {
    const pg = document.getElementById('page-moon');
    if (!pg || pg.style.display === 'none') { clearInterval(pchMoonTimer); pchMoonTimer = 0; return; }
    if (!document.hidden) pchRenderMoonPage();
  }, MOON_VIS.WX_MS + 5000);
}
let pchMoonTileReq = 0, pchMoonTileMemo = {};
function pchMoonAfterCalc(riseJD, tz, jdNow) {
  const el = document.getElementById('pch-moonrise-summary');
  const lat = PCH.lat, lon = PCH.lon, req = ++pchMoonTileReq;
  if (el && riseJD) {
    const key = lat + ',' + lon + ',' + riseJD.toFixed(5), memo = pchMoonTileMemo.key === key ? pchMoonTileMemo : null;
    const show = function (ne) {
      el.textContent = ne.jd ? fmtTime(toDate(ne.jd), tz) : ne.reason === 'hill' ? 'पहाड़ के पीछे' : 'नहीं दिखेगा';
      pchPaintMoonTile(ne.jd || riseJD);
    };
    if (memo) show(memo.ne); else pchPaintMoonTile(riseJD);
    if (!memo || Date.now() - memo.t > MOON_VIS.WX_MS) {
      moonSeen(riseJD, lat, lon).then(function (r) {
        pchMoonTileMemo = { key: key, ne: r.ne, t: Date.now() };
        if (req !== pchMoonTileReq || PCH.lat !== lat || PCH.lon !== lon) return;
        show(r.ne);
      }, function () { });
    }
  } else pchPaintMoonTile(jdNow);
  const pg = document.getElementById('page-moon');
  if (pg && pg.style.display !== 'none') {
    const key = lat + ',' + lon + ',' + pchMoonTodayYmd();
    if (pchMoonView.lastKey && pchMoonView.lastKey !== key) pchMoonView.ymd = pchMoonTodayYmd();
    pchMoonView.lastKey = key;
    pchRenderMoonPage();
  } else pchMoonView.lastKey = lat + ',' + lon + ',' + pchMoonTodayYmd();
}
