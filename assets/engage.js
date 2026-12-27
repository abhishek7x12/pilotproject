/* Simple Panchang — ऐप का इस्तेमाल चुपचाप गिनना (अंक score.js में जुड़ते हैं)
 * - समय तभी गिना जाता है जब ऐप सामने हो और पिछले 60 सेकंड में कोई टच, स्क्रॉल या बटन दबा हो।
 *   सिर्फ़ खुला पड़ा ऐप या पीछे चलता ऐप नहीं गिना जाता।
 * - हर 5 सेकंड में एक बार गिनती; पेज तभी गिना जाता है जब वह लगातार दो बार (5 सेकंड से ज़्यादा) खुला मिले।
 * - बार-बार खोलने से कुछ नहीं बढ़ता: अंक दिन के हिस्सों, सक्रिय समय और पेजों से हैं, सबकी रोज़ की सीमा है।
 * - हर 15 सेकंड में और ऐप पीछे जाते समय सेव।
 * कुछ नहीं दिखाता, न कोई popup; प्रोफ़ाइल खुली हो तो उसका स्कोर ताज़ा करता है।
 * यह फ़ाइल score.js और ui.js के बाद लोड होनी चाहिए।
 */
(function () {
  if (typeof spScoreUsageTick !== 'function') return;
  const TICK_MS = 5000, IDLE_MS = 60000, SAVE_MS = 15000;
  const PAGES = Object.keys(SP_SCORE_PAGES);
  let lastInput = Date.now(), lastPage = '', lastSave = Date.now();

  const touch = function () { lastInput = Date.now(); };
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (ev) {
    window.addEventListener(ev, touch, { passive: true, capture: true });
  });
  window.addEventListener('scroll', touch, { passive: true, capture: true });

  function visiblePage() {
    for (let i = 0; i < PAGES.length; i++) {
      const el = document.getElementById(PAGES[i]);
      if (el && el.style.display !== 'none' && el.offsetParent !== null) return PAGES[i];
    }
    return '';
  }
  function save() { lastSave = Date.now(); try { spScoreFlush(); } catch (e) { } }

  function tick() {
    if (document.hidden) { lastPage = ''; return; }
    if (Date.now() - lastInput > IDLE_MS) { lastPage = ''; return; }
    const pg = visiblePage();
    const confirmed = pg && pg === lastPage ? pg : '';
    lastPage = pg;
    let got = 0;
    try { got = spScoreUsageTick(TICK_MS / 1000, confirmed); } catch (e) { console.error('engage tick', e); }
    if (Date.now() - lastSave >= SAVE_MS || got) save();
    // प्रोफ़ाइल खुली हो तो "आज" वाला हिस्सा ताज़ा रहे
    try {
      const prof = document.getElementById('page-profile');
      if (got && prof && prof.style.display !== 'none' && typeof spScoreRenderProfile === 'function') spScoreRenderProfile(true);
    } catch (e) { }
  }
  setInterval(tick, TICK_MS);

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) save();
    else { touch(); lastPage = ''; } // ऐप पर लौटना भी एक इस्तेमाल है
  });
  window.addEventListener('pagehide', save);
})();
