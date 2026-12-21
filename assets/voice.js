(function () {
  const VS = { rec: null, sess: null, listening: false, open: false, lastSpeech: '', gen: 0, yearCache: {} };
  const VS_SPEAK_KEY = 'pch_voice_speak_v1';

  const VS_DEV_DIGITS = { '०': '0', '१': '1', '२': '2', '३': '3', '४': '4', '५': '5', '६': '6', '७': '7', '८': '8', '९': '9' };
  function vsNorm(s) {
    return String(s || '').toLowerCase()
      .replace(/[०-९]/g, c => VS_DEV_DIGITS[c])
      .replace(/\u093C/g, '')
      .replace(/\u0901/g, '\u0902')
      .replace(/[?？!।,;"'“”‘’()\[\]]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  const vsHas = (q, list) => list.some(w => (' ' + q + ' ').indexOf(' ' + w + ' ') !== -1);
  const vsHasPart = (q, list) => list.some(w => q.indexOf(w) !== -1);

  const VS_NUMW = {
    'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाच': 5, 'छह': 6, 'छः': 6, 'छे': 6, 'छै': 6, 'सात': 7, 'आठ': 8, 'नौ': 9, 'नो': 9, 'दस': 10,
    'ग्यारह': 11, 'बारह': 12, 'तेरह': 13, 'चौदह': 14, 'पंद्रह': 15, 'पन्द्रह': 15, 'सोलह': 16, 'सत्रह': 17, 'अठारह': 18, 'उन्नीस': 19, 'बीस': 20,
    'इक्कीस': 21, 'बाईस': 22, 'बाइस': 22, 'तेईस': 23, 'तेइस': 23, 'चौबीस': 24, 'पच्चीस': 25, 'छब्बीस': 26, 'सत्ताईस': 27, 'सत्ताइस': 27,
    'अट्ठाईस': 28, 'अठाईस': 28, 'अट्ठाइस': 28, 'उनतीस': 29, 'तीस': 30, 'इकतीस': 31, 'इकत्तीस': 31, 'पैंतीस': 35, 'चालीस': 40,
    'पैंतालीस': 45, 'पैंतालिस': 45, 'पचास': 50
  };
  function vsNumbers(q) {
    q = q.replace(/(दो|2)\s*(हजार|हज़ार)\s*(\S+)?/g, function (m, a, b, c) {
      const n = c && (/^\d+$/.test(c) ? +c : VS_NUMW[c]);
      return n ? String(2000 + n) : (c ? '2000 ' + c : '2000');
    });
    q = q.replace(/(\S+)/g, w => (VS_NUMW[w] !== undefined ? String(VS_NUMW[w]) : w));
    q = q.replace(/साढे\s+(\d{1,2})/g, (m, h) => h + ':30').replace(/सवा\s+(\d{1,2})/g, (m, h) => h + ':15')
      .replace(/पौने\s+(\d{1,2})/g, (m, h) => (((+h + 10) % 12) + 1) + ':45')
      .replace(/(^|\s)डेढ(\s|$)/g, '$11:30$2').replace(/(^|\s)ढाई(\s|$)/g, '$12:30$2');
    return q;
  }

  const VS_MONTHS = [
    ['जनवरी', 'january', 'jan'], ['फरवरी', 'फ़रवरी', 'february', 'feb'], ['मार्च', 'march', 'mar'], ['अप्रैल', 'अप्रेल', 'april', 'apr'],
    ['मई', 'may'], ['जून', 'june', 'jun'], ['जुलाई', 'july', 'jul'], ['अगस्त', 'august', 'aug'], ['सितंबर', 'सितम्बर', 'september', 'sep', 'sept'],
    ['अक्टूबर', 'अक्तूबर', 'october', 'oct'], ['नवंबर', 'नवम्बर', 'november', 'nov'], ['दिसंबर', 'दिसम्बर', 'december', 'dec']
  ].map(a => a.map(vsNorm));
  const VS_MASA = [
    ['चैत्र', 'चैत', 'चैतर'], ['वैशाख', 'बैसाख', 'बैशाख', 'वैसाख'], ['ज्येष्ठ', 'जेठ', 'ज्येष्ट', 'जेष्ठ'], ['आषाढ', 'आषाड', 'असाढ', 'आसाढ'],
    ['श्रावण', 'सावन', 'श्रवण'], ['भाद्रपद', 'भादो', 'भादों', 'भाद्रपद', 'भाद्र'], ['आश्विन', 'आसोज', 'क्वार', 'कुआर', 'अश्विन'], ['कार्तिक', 'कातिक', 'कार्तिक'],
    ['मार्गशीर्ष', 'अगहन', 'मिगसर', 'मार्गशिर्ष'], ['पौष', 'पूस', 'पोष'], ['माघ', 'माह माघ'], ['फाल्गुन', 'फागुन', 'फाल्गुण']
  ].map(a => a.map(vsNorm));
  const VS_TITHI = [
    ['प्रतिपदा', 'पडवा', 'पड़वा', 'एकम', 'परवा'], ['द्वितीया', 'दूज', 'बीज'], ['तृतीया', 'तीज'], ['चतुर्थी', 'चौथ'], ['पंचमी', 'पांचम'],
    ['षष्ठी', 'छठ', 'षष्टी'], ['सप्तमी', 'सातम', 'सातें'], ['अष्टमी', 'आठम', 'आठें'], ['नवमी', 'नौमी'], ['दशमी', 'दसमी'],
    ['एकादशी', 'ग्यारस', 'इकादशी'], ['द्वादशी', 'बारस'], ['त्रयोदशी', 'तेरस'], ['चतुर्दशी', 'चौदस'],
    ['पूर्णिमा', 'पूनम', 'पूर्णमासी', 'पूर्णिमा'], ['अमावस्या', 'अमावस', 'मावस', 'अमावसी', 'अमावश्या']
  ].map(a => a.map(vsNorm));
  const VS_SHUKLA = ['शुक्ल', 'सुदी', 'सुदि', 'शुद्ध', 'शुकल'].map(vsNorm);
  const VS_KRISHNA = ['कृष्ण', 'बदी', 'बदि', 'वदी', 'वदि', 'कृष्णा'].map(vsNorm);
  const VS_WEEKDAYS = [['रविवार', 'इतवार', 'sunday'], ['सोमवार', 'monday'], ['मंगलवार', 'tuesday'], ['बुधवार', 'wednesday'],
    ['गुरुवार', 'बृहस्पतिवार', 'वीरवार', 'thursday'], ['शुक्रवार', 'friday'], ['शनिवार', 'saturday']].map(a => a.map(vsNorm));
  const VS_CHOGH_NAMES = ['अमृत', 'शुभ', 'लाभ', 'चर', 'रोग', 'काल', 'उद्वेग'];
  const VS_PLANETS = [['सूर्य', 'सूरज', 'रवि'], ['चंद्र', 'चंद्रमा', 'चांद', 'सोम'], ['मंगल'], ['बुध'], ['गुरु', 'बृहस्पति', 'गुरू'], ['शुक्र'], ['शनि']].map(a => a.map(vsNorm));
  const VS_PLANET_KEY = ['सूर्य', 'चंद्र', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
  const VS_CHOGH_TASKS = {
    'अमृत': 'सभी शुभ कार्यों के लिए श्रेष्ठ — पूजा, नया काम शुरू करना, खरीदारी, यात्रा।',
    'शुभ': 'विवाह, धार्मिक कार्य, पूजा-पाठ, शिक्षा व मांगलिक कार्यों के लिए शुभ।',
    'लाभ': 'व्यापार, लेन-देन, नया व्यवसाय, पढ़ाई व लाभ वाले कार्यों के लिए शुभ।',
    'चर': 'यात्रा, वाहन से जुड़े और चलते-फिरते कामों के लिए ठीक (सामान्य)।',
    'उद्वेग': 'अशुभ माना जाता है; केवल सरकारी काम-काज के लिए ठीक माना जाता है। नए शुभ कार्य टालें।',
    'रोग': 'अशुभ; विवाद, कर्ज़ चुकाने जैसे कामों के अलावा नए शुभ कार्य न करें।',
    'काल': 'अशुभ; शुभ कार्य टालें। केवल मशीनरी/मेहनत वाले कामों के लिए माना जाता है।'
  };

  const vsTz = () => (PCH && PCH.tzOffsetMin) || 330;
  function vsNowLocal() { const t = new Date(Date.now() + vsTz() * 60000); return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate(), h: t.getUTCHours(), mi: t.getUTCMinutes() }; }
  const vsYmd = o => o.y + '-' + pad2(o.m + 1) + '-' + pad2(o.d);
  const vsAddDays = (o, n) => { const t = new Date(Date.UTC(o.y, o.m, o.d + n)); return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate() }; };
  const vsWeekday = o => new Date(Date.UTC(o.y, o.m, o.d)).getUTCDay();
  const vsInstant = (o, h, mi) => new Date(Date.UTC(o.y, o.m, o.d, h, mi) - vsTz() * 60000);
  function vsDateText(o, withYear) {
    return WEEKDAY_NAMES[vsWeekday(o)] + ', ' + o.d + ' ' + MONTH_NAMES_HI[o.m] + (withYear === false ? '' : ' ' + o.y);
  }
  const vsT = dt => fmtTime(dt, vsTz());
  const vsSpan = (a, b) => vsT(a) + ' – ' + vsT(b);
  const vsLocalOf = dt => { const t = new Date(dt.getTime() + vsTz() * 60000); return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: t.getUTCDate() }; };

  function vsParseDate(q, now) {
    const past = vsHas(q, ['था', 'थी', 'थे', 'गया', 'गई', 'गयी', 'बीता', 'बीती', 'पिछले', 'पिछली', 'पिछला']);
    let y = null, m = null, d = null, rel = null;
    const ym = q.match(/\b(19\d\d|20\d\d|21\d\d)\b/); if (ym) y = +ym[1];
    let mm = q.match(/\b(\d{1,2})[\/\-.](\d{1,2})(?:[\/\-.](\d{2,4}))?\b/);
    if (mm && +mm[2] >= 1 && +mm[2] <= 12 && +mm[1] >= 1 && +mm[1] <= 31 && !/\d:\d/.test(mm[0])) {
      d = +mm[1]; m = +mm[2] - 1; if (mm[3]) y = mm[3].length === 2 ? 2000 + +mm[3] : +mm[3];
    } else {
      for (let i = 0; i < 12 && m === null; i++) {
        for (const w of VS_MONTHS[i]) {
          const re = new RegExp('(?:^|\\s)(?:(\\d{1,2})\\s*(?:तारीख\\s*)?)?' + w + '(?:\\s+(?:की|को|के)?\\s*(\\d{1,2})(?!\\d|:))?(?=\\s|$)');
          const x = q.match(re);
          if (x) { m = i; d = x[1] ? +x[1] : (x[2] && +x[2] <= 31 ? +x[2] : null); break; }
        }
      }
    }
    if (m === null) {
      const dm = q.match(/(?:^|\s)(\d{1,2})\s*(?:तारीख|ता\.?|को)(?=\s|$)/);
      if (dm && +dm[1] >= 1 && +dm[1] <= 31) {
        let yy = y !== null ? y : now.y, mo = now.m;
        if (y === null && Date.UTC(yy, mo, +dm[1]) < Date.UTC(now.y, now.m, now.d) && !past) { mo++; if (mo > 11) { mo = 0; yy++; } }
        if (+dm[1] <= new Date(Date.UTC(yy, mo + 1, 0)).getUTCDate()) return { y: yy, m: mo, d: +dm[1], explicit: true, dayOnly: true };
      }
      if (vsHas(q, ['आज', 'today', 'अभी', 'इस समय', 'now', 'abhi', 'aaj'])) rel = 0;
      else if (vsHas(q, ['परसों'])) rel = past ? -2 : 2;
      else if (vsHas(q, ['कल', 'kal', 'tomorrow'])) rel = past ? -1 : 1;
      else if (vsHas(q, ['yesterday'])) rel = -1;
      if (rel !== null) { const o = vsAddDays(now, rel); return { y: o.y, m: o.m, d: o.d, rel: rel, explicit: true }; }
      for (let i = 0; i < 7; i++) if (vsHas(q, VS_WEEKDAYS[i])) {
        let o = { y: now.y, m: now.m, d: now.d }, k = 0;
        while (vsWeekday(o) !== i && k++ < 7) o = vsAddDays(o, 1);
        if (vsHas(q, ['अगले', 'अगला', 'next']) && vsYmd(o) === vsYmd(now)) o = vsAddDays(o, 7);
        return { y: o.y, m: o.m, d: o.d, explicit: true, weekday: true };
      }
      if (vsHas(q, ['अगले महीने', 'अगला महीना', 'next month'])) { const t = new Date(Date.UTC(now.y, now.m + 1, 1)); return { y: t.getUTCFullYear(), m: t.getUTCMonth(), d: null, explicit: true }; }
      if (vsHas(q, ['इस महीने', 'इस महीना', 'this month'])) return { y: now.y, m: now.m, d: null, explicit: true };
      return { y: y, m: null, d: null, explicit: false, yearOnly: y !== null };
    }
    if (y === null) {
      y = now.y;
      const ref = Date.UTC(now.y, now.m, now.d), cand = d ? Date.UTC(y, m, d) : Date.UTC(y, m + 1, 0);
      if (cand < ref && !past) y++;
    }
    return { y: y, m: m, d: d, explicit: true };
  }
  function vsParseTime(q) {
    let h = null, mi = 0, x;
    if ((x = q.match(/(\d{1,2})[:.](\d{2})/))) { h = +x[1]; mi = +x[2]; }
    else if ((x = q.match(/(\d{1,2})\s*(?:बजकर|बज के|बजके)\s*(\d{1,2})/))) { h = +x[1]; mi = +x[2]; }
    else if ((x = q.match(/(\d{1,2})\s*(?:बजे|बज|baje|o clock|oclock)/))) { h = +x[1]; }
    else if ((x = q.match(/(\d{1,2})\s*(am|pm|a\.m\.|p\.m\.)/))) { h = +x[1]; }
    else if ((x = q.match(/(?:सुबह|शाम|रात|दोपहर|सवेरे|प्रातः)\s*(?:के\s*)?(\d{1,2})(?!\d)/))) { h = +x[1]; }
    if (h === null || h > 23 || mi > 59) return null;
    const pm = /(\d)\s*pm|p\.m\./.test(q), am = /(\d)\s*am|a\.m\./.test(q);
    if (h <= 12) {
      if (pm || vsHas(q, ['शाम', 'साँझ', 'सांझ'])) { if (h < 12) h += 12; }
      else if (vsHas(q, ['दोपहर'])) { if (h < 12 && h <= 5) h += 12; }
      else if (vsHas(q, ['रात', 'रात्रि'])) { if (h >= 6 && h < 12) h += 12; else if (h === 12) h = 0; }
      else if (am || vsHas(q, ['सुबह', 'सवेरे', 'प्रातः', 'प्रात', 'भोर'])) { if (h === 12) h = 0; }
      else if (h >= 1 && h <= 5) h += 12;
    }
    return { h: h, mi: mi };
  }
  function vsParsePaksha(q) { return vsHasPart(q, VS_SHUKLA) ? 'शुक्ल' : (vsHasPart(q, VS_KRISHNA) ? 'कृष्ण' : null); }
  function vsParseMasa(q) {
    for (let i = 0; i < 12; i++) if (vsHas(q, VS_MASA[i])) return i;
    if (/(^|\s)मांग(\s|$)/.test(q) && vsHas(q, ['महीना', 'महीने', 'मास', 'माह'])) return 10;
    return -1;
  }
  function vsParseTithi(q) { for (let i = 0; i < VS_TITHI.length; i++) if (vsHas(q, VS_TITHI[i])) return i; return -1; }

  function vsYearEvents(y) {
    const key = y + '|' + PCH.lat + ',' + PCH.lon + '|' + vsTz();
    if (VS.yearCache[key]) return VS.yearCache[key];
    let out = [];
    for (let m = 0; m < 12; m++) out = out.concat(pchVratMonthEvents(y, m));
    return (VS.yearCache[key] = out);
  }
  const VS_FEST_ALIAS = [
    [/महा\s?शिवरात्रि|महाशिवरात्री/g, 'महा शिवरात्रि'],
    [/दिवाली|दीवाली|दिपावली|deepawali|diwali/g, 'दीपावली'], [/धनतेरस|धन तेरस|धनत्रयोदशी/g, 'धनतेरस'], [/राखी|रक्षा बंधन|rakhi/g, 'रक्षाबंधन'],
    [/करवाचौथ|करवा चौथ|करवा चोथ|karwa chauth/g, 'करवा चौथ'], [/दशहरा|दसहरा|दशेरा|विजयदशमी|dussehra/g, 'दशहरा'], [/होली|holi/g, 'होली'],
    [/शिवरात्री|शिवरात्रि|shivratri/g, 'शिवरात्रि'], [/नवरात्रे|नवरात्र(?!ि)|नवरात्री|navratri/g, 'नवरात्रि'], [/संक्रान्ति|संक्रान्त|संक्रांत(?!ि)|sankranti/g, 'संक्रांति'],
    [/भैया दूज|भैयादूज|भाई दूज|भाईदूज|भाई बीज/g, 'भाई दूज'], [/गणेश चौथ|गणपति|ganesh chaturthi/g, 'गणेश चतुर्थी'], [/जन्माष्टमी|janmashtami/g, 'जन्माष्टमी'],
    [/छोटी दिवाली|छोटी दीपावली|रूप चौदस/g, 'नरक चतुर्दशी'], [/गोवर्धन|अन्नकूट/g, 'गोवर्धन'], [/ग्रहण|grahan|eclipse/g, 'ग्रहण'],
    [/हनुमान जयंती|हनुमान जन्मोत्सव/g, 'हनुमान जयंती'], [/वसंत पंचमी|बसंत पंचमी|सरस्वती पूजा/g, 'वसंत पंचमी'], [/अक्षय तृतीया|आखा तीज/g, 'अक्षय तृतीया'],
    [/देवउठनी|देव उठनी|देवोत्थान|प्रबोधिनी/g, 'देवउठनी'], [/लोहडी/g, 'लोहड़ी']
  ];
  const VS_STOP = new Set(['कब', 'है', 'हैं', 'था', 'थी', 'थे', 'होगा', 'होगी', 'होंगे', 'होगे', 'आ', 'आएगा', 'आएगी', 'आयेगा', 'आयेगी', 'रहा', 'रही', 'रहे', 'को', 'की', 'का', 'के', 'में', 'मे', 'पर', 'से',
    'तारीख', 'तारीखों', 'दिन', 'कौन', 'कौनसी', 'कौनसा', 'सी', 'सा', 'क्या', 'साल', 'वर्ष', 'इस', 'अगले', 'अगली', 'अगला', 'पिछले', 'पिछली', 'पिछला', 'बताओ', 'बताइए', 'बताएं', 'बताए',
    'मुझे', 'date', 'kab', 'hai', 'त्योहार', 'त्यौहार', 'व्रत', 'पर्व', 'मनाया', 'मनाई', 'जाएगा', 'जाएगी', 'जायेगा', 'जायेगी', 'किस', 'कितनी', 'कितने', 'कितना', 'बजे', 'अभी', 'आने', 'वाला',
    'वाली', 'वाले', 'आज', 'कल', 'परसों', 'लगेगा', 'लगेगी', 'शुरू', 'और', 'या', 'भी', 'तो', 'ये', 'यह', 'वो', 'वह', 'पड़', 'पड', 'पडेगा', 'पडेगी', 'पड़ेगा', 'पड़ेगी', 'when', 'is', 'the', 'in', 'of',
    'ka', 'ki', 'ke', 'me', 'kab', 'hoga', 'hogi', 'please', 'प्लीज', 'जी', 'बता', 'दो', 'दीजिए', 'दें', 'देना', 'इंग्लिश', 'अंग्रेजी', 'कैलेंडर', 'डेट', 'तिथि', 'तारीख़']);
  function vsFestTokens(s) {
    let t = vsNorm(s);
    VS_FEST_ALIAS.forEach(a => { t = t.replace(a[0], a[1]); });
    return t.split(/[\s\/\-]+/).filter(w => w.length >= 2 && !VS_STOP.has(w) && !/^\d+$/.test(w)
      && !VS_MONTHS.some(a => a.indexOf(w) !== -1) && !VS_WEEKDAYS.some(a => a.indexOf(w) !== -1));
  }
  function vsSplitNames(label) {
    const out = []; let depth = 0, cur = '';
    for (const ch of label) {
      if (ch === '(') depth++; else if (ch === ')') depth = Math.max(0, depth - 1);
      if (ch === ',' && depth === 0) { if (cur.trim()) out.push(cur.trim()); cur = ''; } else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  const vsCore = name => name.replace(/\([^)]*\)/g, ' ').trim();
  function vsFindFestival(q, years, fromMs, past) {
    const qt = vsFestTokens(q);
    if (!qt.length) return null;
    let best = null; const cands = [];
    years.forEach(function (y) {
      vsYearEvents(y).forEach(function (ev) {
        vsSplitNames(ev.label).forEach(function (name) {
          const nt = vsFestTokens(name), nj = nt.join(' '), core = vsFestTokens(vsCore(name));
          let hit = 0;
          qt.forEach(w => { if (nt.indexOf(w) !== -1) hit += 1; else if (w.length >= 4 && nj.indexOf(w) !== -1) hit += 0.75; });
          if (!hit) return;
          const coreHit = qt.filter(w => core.indexOf(w) !== -1).length;
          const variant = ['गुप्त', 'लठमार', 'मासिक', 'लड्डू', 'फूलों'].filter(v => nj.indexOf(v) !== -1 && qt.indexOf(v) === -1).length;
          const ganga = nj.indexOf('गंगा') !== -1 && qt.indexOf('गंगा') === -1 ? 0.35 : 0;
          const score = hit / qt.length + (coreHit / Math.max(core.length, 1)) * 0.25 - variant * 0.2 - ganga;
          if (score < 0.5) return;
          const t = ev.dateObj.getTime();
          const dist = fromMs === null ? 0 : (past ? (t <= fromMs ? fromMs - t : 1e15 + t) : (t >= fromMs ? t - fromMs : 1e15 + (fromMs - t)));
          cands.push({ score: score, dist: dist, ev: ev, name: name });
        });
      });
    });
    if (!cands.length) return null;
    const top = Math.max.apply(null, cands.map(c => c.score));
    cands.filter(c => c.score >= top - 0.1).forEach(c => { if (!best || c.dist < best.dist || (c.dist === best.dist && c.score > best.score)) best = c; });
    return best;
  }

  function vsDayPanchang(o) {
    const info = pchCalDayInfo(o.y, o.m, o.d);
    const masa = pchCalMonthMasa(o.y, o.m)[o.d - 1];
    return { idx: info.idx, masa: masa, paksha: info.idx >= 15 ? 'कृष्ण' : 'शुक्ल', name: info.name };
  }
  function vsScanTithi(start, maxDays, tithiIdx, paksha, masaName) {
    const want = [];
    if (tithiIdx === 14) want.push(14); else if (tithiIdx === 15) want.push(29);
    else { if (paksha !== 'कृष्ण') want.push(tithiIdx); if (paksha !== 'शुक्ल') want.push(tithiIdx + 15); }
    let o = start, cur = vsDayPanchang(o);
    for (let i = 0; i < maxDays; i++) {
      const next = vsAddDays(o, 1), nx = vsDayPanchang(next);
      for (const w of want) {
        const masaOk = !masaName || cur.masa === masaName || (w === cur.idx ? false : nx.masa === masaName);
        if (cur.idx === w && (!masaName || cur.masa === masaName)) return { day: o, kshaya: false };
        const span = (nx.idx - cur.idx + 30) % 30;
        if (span >= 2 && ((w - cur.idx + 30) % 30) > 0 && ((w - cur.idx + 30) % 30) < span && masaOk) return { day: o, kshaya: true };
      }
      o = next; cur = nx;
    }
    return null;
  }
  function vsScanMasa(start, maxDays, masaName) {
    let o = start, prev = vsDayPanchang(vsAddDays(o, -1)).masa;
    for (let i = 0; i < maxDays; i++) {
      const m = vsDayPanchang(o).masa;
      if (m === masaName && prev !== masaName) {
        let e = o, k = 0;
        while (k++ < 40 && vsDayPanchang(vsAddDays(e, 1)).masa === masaName) e = vsAddDays(e, 1);
        return { start: o, end: e };
      }
      prev = m; o = vsAddDays(o, 1);
    }
    return null;
  }
  function vsPanchangAt(dt) {
    const jd = julianDay(dt), snap = pchPanchangSnapshotAt(jd);
    const tEnd = findNextTransition(jd, tithiIndexAt), nEnd = findNextTransition(jd, nakshatraIndexAt);
    return { tithi: snap.tithi.name, paksha: snap.pakshaShort, masa: snap.masa, nak: getNakshatra(snap.moon, jd), yoga: getYoga(snap.sun, snap.moon, jd),
      karana: getKarana(snap.sun, snap.moon), tEnd: tEnd ? toDate(tEnd) : null, nEnd: nEnd ? toDate(nEnd) : null };
  }
  async function vsSun(o) { return pchSunTimesWithFallback(vsYmd(o)); }

  async function vsAnsChogh(q, o, tm, now, isHora) {
    const data = isHora ? await pchHoraComputeFor(vsYmd(o)) : await pchChoghComputeFor(vsYmd(o));
    const all = data.prevNightRows.concat(data.dayRows, data.nightRows);
    const label = isHora ? 'होरा' : 'चौघड़िया';
    const nm = r => isHora ? r.planet : r.name;
    let filter = null;
    if (isHora) { for (let i = 0; i < 7; i++) if (vsHas(q, VS_PLANETS[i])) filter = VS_PLANET_KEY[i]; }
    else {
      for (const n of VS_CHOGH_NAMES) {
        if (n === 'शुभ' ? /शुभ\s+(चौघ|चोघ|चौग|वाला|वाली)/.test(q) : vsHas(q, [vsNorm(n)])) { filter = n; break; }
      }
      if (vsHas(q, ['अच्छा', 'अच्छी', 'अच्छे', 'बढिया', 'good']) || /शुभ\s+समय/.test(q)) filter = 'GOOD';
    }
    const want = r => !filter || (filter === 'GOOD' ? CHOGH_TYPE[r.name] === 'good' : nm(r) === filter);
    const at = tm ? vsInstant(o, tm.h, tm.mi) : (o.y === now.y && o.m === now.m && o.d === now.d ? new Date() : null);
    const desc = r => isHora ? (HORA_INFO[r.planet] ? HORA_INFO[r.planet].short : '') : (VS_CHOGH_TASKS[r.name] || '');
    const tone = r => isHora ? '' : ' (' + (PCH_TONE_LABEL[CHOGH_TYPE[r.name]] || 'सामान्य') + ')';
    const lines = [];
    const dayText = vsDateText(o);
    if (at) {
      const curI = all.findIndex(r => at >= r.start && at < r.end);
      const cur = curI >= 0 ? all[curI] : null;
      const askNext = filter && (vsHas(q, ['अगला', 'अगली', 'आने', 'next', 'कब', 'कितने', 'कितनी', 'बाद']) || !cur || !want(cur));
      if (askNext) {
        if (cur && want(cur)) lines.push('<b>' + nm(cur) + ' ' + label + '</b> उस समय चल रहा है: ' + vsSpan(cur.start, cur.end) + '।');
        const nx = all.slice(curI + 1).filter(want)[0];
        if (nx) {
          lines.push((cur && want(cur) ? 'इसके बाद अगला ' : (tm ? fmtTime(at, vsTz()) + ' के बाद अगला ' : 'अगला ')) + '<b>' + nm(nx) + ' ' + label + '</b>' + tone(nx) + ': ' + vsSpan(nx.start, nx.end) + (vsLocalOf(nx.start).d !== o.d ? ' (' + vsDateText(vsLocalOf(nx.start), false) + ')' : '') + '।');
          if (desc(nx)) lines.push(desc(nx));
        } else lines.push('उस दिन इसके बाद ' + (filter === 'GOOD' ? 'कोई शुभ' : filter) + ' ' + label + ' नहीं है।');
      } else if (cur) {
        lines.push((tm ? fmtTime(at, vsTz()) + ' पर' : 'अभी') + ' <b>' + nm(cur) + ' ' + label + '</b>' + tone(cur) + ' है: ' + vsSpan(cur.start, cur.end) + '।');
        if (desc(cur)) lines.push((isHora ? 'इस होरा में शुभ कार्य: ' : '') + desc(cur));
        const nx = all[curI + 1];
        if (nx) lines.push('इसके बाद: ' + nm(nx) + ' ' + label + tone(nx) + ' ' + vsSpan(nx.start, nx.end) + '।');
      } else lines.push('उस समय का ' + label + ' नहीं निकल सका।');
    } else {
      const rows = data.dayRows.filter(want);
      lines.push('दिन का ' + label + (filter ? ' (' + (filter === 'GOOD' ? 'शुभ' : filter) + ')' : '') + ':');
      rows.forEach(r => lines.push('• ' + nm(r) + tone(r) + ' — ' + vsSpan(r.start, r.end)));
      const nrows = data.nightRows.filter(want);
      if (nrows.length) { lines.push('रात का ' + label + ':'); nrows.forEach(r => lines.push('• ' + nm(r) + tone(r) + ' — ' + vsSpan(r.start, r.end))); }
    }
    return { title: dayText + ' · ' + label, lines: lines, open: { kind: isHora ? 'hora' : 'chogh', o: o, tm: tm } };
  }
  async function vsAnsKaal(q, o, which) {
    const s = await vsSun(o), wd = vsWeekday(o);
    const names = { rahu: 'राहु काल', yama: 'यमगंड काल', gulika: 'गुलिक काल', abhijit: 'अभिजीत मुहूर्त', brahma: 'ब्रह्म मुहूर्त', bhadra: 'भद्रा काल', sun: 'सूर्योदय / सूर्यास्त' };
    const lines = [];
    if (which === 'sun') {
      lines.push('सूर्योदय: <b>' + vsT(s.sunrise) + '</b>, सूर्यास्त: <b>' + vsT(s.sunset) + '</b>' + (s.approx ? ' (अनुमानित)' : '') + '।');
    } else if (which === 'bhadra') {
      const b = findBhadraKaalToday(julianDay(vsInstant(o, 0, 0)));
      lines.push(b ? vsDayLabel(o, vsNowLocal()) + ' भद्रा: <b>' + vsSpan(b.start, b.end) + '</b>' + (vsLocalOf(b.end).d !== o.d ? ' (अगले दिन तक)' : '') + '।' : vsDayLabel(o, vsNowLocal()) + ' भद्रा नहीं है।');
      if (b) lines.push('इस समय शुभ कार्य नहीं किए जाते।');
    } else {
      const w = which === 'rahu' ? kaalWindow(s.sunrise, s.sunset, wd, RAHU_SLOT) : which === 'yama' ? kaalWindow(s.sunrise, s.sunset, wd, YAMA_SLOT)
        : which === 'gulika' ? kaalWindow(s.sunrise, s.sunset, wd, GULIKA_SLOT) : which === 'abhijit' ? abhijitWindow(s.sunrise, s.sunset) : brahmaMuhurtWindow(s.sunrise);
      lines.push(vsDayLabel(o, vsNowLocal()) + ' ' + names[which] + ': <b>' + vsSpan(w.start, w.end) + '</b>।');
      if (which === 'rahu' || which === 'yama' || which === 'gulika') lines.push('इस समय नए शुभ कार्य शुरू नहीं किए जाते।');
      if (which === 'abhijit') lines.push(wd === 3 ? 'बुधवार को अभिजीत मुहूर्त शुभ नहीं माना जाता।' : 'दिन का सबसे शुभ समय माना जाता है।');
    }
    return { title: vsDateText(o) + ' · ' + names[which], lines: lines, open: { kind: 'day', o: o } };
  }
  function vsAnsDayPanchang(q, o, tm, now) {
    const isNow = !tm && o.y === now.y && o.m === now.m && o.d === now.d && vsHas(q, ['अभी', 'इस समय', 'now', 'abhi', 'चल']);
    let at;
    if (tm) at = vsInstant(o, tm.h, tm.mi);
    else if (isNow) at = new Date();
    else { const sr = pchApproxSunriseSetMin(o.y, o.m, o.d, vsTz()); at = new Date(Date.UTC(o.y, o.m, o.d) + (sr.rise - vsTz()) * 60000); }
    const p = vsPanchangAt(at);
    const when = tm ? fmtTime(at, vsTz()) + ' पर' : (isNow ? 'अभी' : 'सूर्योदय पर');
    const lines = [];
    const only = vsHas(q, ['तिथि']) ? 'tithi' : vsHas(q, ['नक्षत्र']) ? 'nak' : vsHas(q, ['योग']) ? 'yoga' : vsHas(q, ['करण']) ? 'karana' : (vsHas(q, ['पक्ष'])) ? 'paksha' : (vsHas(q, ['महीना', 'महीने', 'मास', 'माह']) ? 'masa' : null);
    const tLine = 'तिथि: <b>' + p.paksha + ' ' + p.tithi + '</b>' + (p.tEnd ? ' (' + vsT(p.tEnd) + (vsLocalOf(p.tEnd).d !== vsLocalOf(at).d ? ', ' + vsDateText(vsLocalOf(p.tEnd), false) : '') + ' तक)' : '');
    const nLine = 'नक्षत्र: <b>' + p.nak + '</b>' + (p.nEnd ? ' (' + vsT(p.nEnd) + (vsLocalOf(p.nEnd).d !== vsLocalOf(at).d ? ', ' + vsDateText(vsLocalOf(p.nEnd), false) : '') + ' तक)' : '');
    if (only === 'tithi' || only === 'paksha') lines.push(when + ' ' + tLine + '। मास: ' + p.masa + ' (पूर्णिमांत)।');
    else if (only === 'nak') lines.push(when + ' ' + nLine + '।');
    else if (only === 'yoga') lines.push(when + ' योग: <b>' + p.yoga + '</b>।');
    else if (only === 'karana') lines.push(when + ' करण: <b>' + p.karana + '</b>।');
    else if (only === 'masa') lines.push(when + ' हिंदू मास: <b>' + p.masa + '</b> (पूर्णिमांत), ' + p.paksha + ' पक्ष।');
    else {
      lines.push(tLine + '।'); lines.push(nLine + '।');
      lines.push('योग: ' + p.yoga + ', करण: ' + p.karana + ', मास: ' + p.masa + ' (पूर्णिमांत)।');
      const ev = pchVratMonthEvents(o.y, o.m).filter(e => e.dateObj.getUTCDate() === o.d)[0];
      if (ev) lines.push('व्रत-त्योहार: ' + ev.label + '।');
      const hol = vsHolidaysOn(o, null);
      if (hol.length) lines.push('अवकाश: ' + hol.map(h => h.name + ' (' + h.cats + ')').join('; ') + '।');
    }
    return { title: vsDateText(o) + (tm ? ', ' + fmtTime(at, vsTz()) : ''), lines: lines, open: { kind: 'day', o: o, tm: tm } };
  }
  function vsAnsFestival(q, dt, now) {
    const nowMs = Date.UTC(now.y, now.m, now.d);
    const past = vsHas(q, ['था', 'थी', 'थे', 'गया', 'गई', 'गयी', 'पिछले', 'पिछली', 'पिछला', 'मनाया गया', 'मनाई गई']);
    let years, from;
    if (dt.y !== null && dt.m === null) { years = [dt.y]; from = past ? null : (dt.y === now.y ? nowMs : null); }
    else if (dt.y !== null && dt.m !== null) { years = [dt.y]; from = dt.d ? Date.UTC(dt.y, dt.m, dt.d) : (dt.y === now.y && dt.m === now.m && !past ? nowMs : Date.UTC(dt.y, dt.m, 1)); }
    else { years = past ? [now.y, now.y - 1] : [now.y, now.y + 1]; from = nowMs; }
    const best = vsFindFestival(q, years, from, past);
    if (!best) return null;
    if (dt.m !== null && dt.y !== null && best.ev.dateObj.getUTCMonth() !== dt.m) { }
    const ev = best.ev, o = { y: ev.dateObj.getUTCFullYear(), m: ev.dateObj.getUTCMonth(), d: ev.dateObj.getUTCDate() };
    const isPast = Date.UTC(o.y, o.m, o.d) < nowMs;
    const lines = ['<b>' + best.name + '</b>: <b>' + vsDateText(o) + '</b>' + (isPast ? ' (यह दिन बीत चुका है)' : ' (' + vsDaysAway(o, now) + ')') + '।'];
    const dp = vsDayPanchang(o);
    lines.push('मास: ' + (ev.masa || dp.masa) + ' (पूर्णिमांत) · सूर्योदय पर तिथि: ' + dp.paksha + ' ' + (TITHI_NAMES[dp.idx] || '') + '।');
    const core = vsFestTokens(vsCore(best.name));
    const wd = dt0 => { const l = vsLocalOf(dt0); return (l.y === o.y && l.m === o.m && l.d === o.d) ? '' : ' (' + l.d + ' ' + MONTH_NAMES_HI[l.m] + ')'; };
    const seen = {};
    (ev.windows || []).filter(w => w.start && w.end && core.length && core.every(t => vsFestTokens(w.name || '').indexOf(t) !== -1))
      .filter(w => { const k = w.kind + '|' + +w.start; return seen[k] ? false : (seen[k] = true); })
      .sort((x, y) => (x.kind === 'तिथि') - (y.kind === 'तिथि')).slice(0, 3)
      .forEach(w => lines.push((w.kind === 'तिथि' ? 'तिथि आरंभ – समाप्त' : (w.kind || 'समय')) + ': ' + vsT(w.start) + wd(w.start) + ' – ' + vsT(w.end) + wd(w.end) + '।'));
    const others = vsSplitNames(ev.label).filter(n => n !== best.name);
    if (others.length) lines.push('उसी दिन: ' + others.join(', ') + '।');
    return { title: best.name, lines: lines, open: { kind: 'vrat', o: o } };
  }
  function vsAnsTithi(q, dt, now, tIdx, paksha, masaI) {
    const masaName = masaI >= 0 ? MASA_NAMES[masaI] : null;
    let start = { y: now.y, m: now.m, d: now.d }, maxDays = 400;
    if (dt.y !== null && dt.m === null) { start = { y: dt.y, m: 0, d: 1 }; maxDays = 366; if (dt.y === now.y) { start = { y: now.y, m: 0, d: 1 }; } }
    else if (dt.y !== null && dt.m !== null) { start = { y: dt.y, m: dt.m, d: 1 }; maxDays = 45; }
    const r = vsScanTithi(start, maxDays, tIdx, paksha, masaName);
    const tName = tIdx === 14 ? 'पूर्णिमा' : tIdx === 15 ? 'अमावस्या' : TITHI_NAMES[tIdx];
    const what = (masaName ? masaName + ' ' : '') + (paksha && tIdx < 14 ? paksha + ' ' : '') + tName;
    if (!r) return { title: what, lines: ['यह तिथि उस अवधि में नहीं मिली।'] };
    const dp = vsDayPanchang(r.day);
    const lines = ['<b>' + what + '</b>: <b>' + vsDateText(r.day) + '</b>' + (r.kshaya ? ' (इस दिन सूर्योदय के बाद शुरू होकर अगले सूर्योदय से पहले समाप्त — क्षय तिथि)' : '') + '।'];
    if (!masaName) lines.push('मास: ' + dp.masa + ' (पूर्णिमांत), ' + dp.paksha + ' पक्ष।');
    const ev = pchVratMonthEvents(r.day.y, r.day.m).filter(e => e.dateObj.getUTCDate() === r.day.d)[0];
    if (ev) lines.push('इस दिन: ' + ev.label + '।');
    return { title: what, lines: lines, open: { kind: 'day', o: r.day } };
  }
  function vsAnsMasa(q, dt, now, masaI) {
    const masaName = MASA_NAMES[masaI];
    const start = (dt.y !== null && dt.y !== now.y) ? { y: dt.y, m: 0, d: 1 } : { y: now.y, m: now.m, d: now.d };
    const today = vsDayPanchang(start);
    const lines = [];
    if (today.masa === masaName && !(dt.y !== null && dt.y !== now.y)) {
      let s = start, k = 0; while (k++ < 40 && vsDayPanchang(vsAddDays(s, -1)).masa === masaName) s = vsAddDays(s, -1);
      let e = start; k = 0; while (k++ < 40 && vsDayPanchang(vsAddDays(e, 1)).masa === masaName) e = vsAddDays(e, 1);
      lines.push('<b>' + masaName + ' मास</b> अभी चल रहा है: ' + vsDateText(s) + ' से ' + vsDateText(e) + ' तक (पूर्णिमांत)।');
      const nx = vsScanMasa(vsAddDays(e, 1), 400, masaName);
      if (nx) lines.push('अगला ' + masaName + ' मास: ' + vsDateText(nx.start) + ' से।');
      return { title: masaName + ' मास', lines: lines, open: { kind: 'day', o: s } };
    }
    const r = vsScanMasa(start, 400, masaName);
    if (!r) return { title: masaName + ' मास', lines: ['यह मास उस अवधि में नहीं मिला।'] };
    lines.push('<b>' + masaName + ' मास</b> ' + vsDateText(r.start) + ' से शुरू होकर ' + vsDateText(r.end) + ' तक रहेगा (पूर्णिमांत — उत्तर भारत की गणना)।');
    const am = vsScanTithi(r.start, 40, 15, null, masaName);
    if (am) lines.push('अमांत गणना (गुजरात, महाराष्ट्र, दक्षिण भारत) में ' + masaName + ' मास अमावस्या के बाद, ' + vsDateText(vsAddDays(am.day, 1)) + ' से शुरू होता है।');
    return { title: masaName + ' मास', lines: lines, open: { kind: 'day', o: r.start } };
  }
  const VS_HOL_CATS = [
    ['post', ['पोस्ट', 'पोस्ट ऑफिस', 'डाक', 'डाकघर', 'post', 'डाक घर', 'पोस्टऑफिस']], ['bank', ['बैंक', 'bank', 'बैंकों']],
    ['cbse', ['cbse', 'सीबीएसई', 'सी बी एस ई']], ['edu', ['स्कूल', 'स्कूलों', 'school', 'शिक्षा', 'बोर्ड', 'rbse', 'आरबीएसई']],
    ['hc', ['हाई कोर्ट', 'हाईकोर्ट', 'उच्च न्यायालय', 'high court']], ['cc', ['जिला न्यायालय', 'जिला कोर्ट', 'कोर्ट', 'कचहरी', 'अदालत', 'न्यायालय', 'court']],
    ['central', ['केंद्र', 'केंद्रीय', 'केन्द्र', 'सेंट्रल', 'central']], ['state', ['राज्य', 'state', 'सरकारी', 'सरकार', 'गवर्नमेंट']],
    ['rh', ['प्रतिबंधित', 'ऐच्छिक', 'वैकल्पिक', 'restricted', 'optional', 'आरएच']]
  ];
  function vsHolCats(q) {
    const out = [];
    VS_HOL_CATS.forEach(c => { if (vsHasPart(q, c[1].map(vsNorm))) out.push(c[0]); });
    if (out.indexOf('state') !== -1 && out.indexOf('central') === -1 && !vsHasPart(q, ['राज्य', 'state'])) out.push('central');
    if (out.indexOf('hc') !== -1) { const i = out.indexOf('cc'); if (i !== -1 && !vsHasPart(q, ['जिला', 'कचहरी'])) out.splice(i, 1); }
    if (out.indexOf('cbse') !== -1) { const i = out.indexOf('edu'); if (i !== -1 && !vsHasPart(q, ['स्कूल', 'शिक्षा', 'rbse'])) out.splice(i, 1); }
    if (out.indexOf('rh') !== -1) { out.splice(out.indexOf('rh'), 1); if (out.indexOf('central') !== -1) out.push('rhc'); if (out.indexOf('state') !== -1) out.push('rhs'); if (out.indexOf('rhc') === -1 && out.indexOf('rhs') === -1) out.push('rhc', 'rhs'); ['central', 'state'].forEach(c => { const i = out.indexOf(c); if (i !== -1) out.splice(i, 1); }); }
    return out;
  }
  function vsHolMonth(y, m) {
    const dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return pchBuildPublicHolidays(dim - 1, { y: y, m: m, d: 1 }, pchVratMonthEvents(y, m));
  }
  function vsHolidaysOn(o, cats) {
    return vsHolMonth(o.y, o.m).filter(ev => ev.dateObj.getUTCDate() === o.d).map(ev => {
      const cs = HOL_CAT_ORDER.filter(c => ev.cats.has(c) && (!cats || cats.indexOf(c) !== -1));
      return cs.length ? { name: pchHolidayTitle(ev).replace(/<[^>]+>/g, ''), cats: cs.map(c => pchHolCatLabel(c) + (ev.catEst && ev.catEst[c] ? ' – अनुमानित' : '')).join(', ') } : null;
    }).filter(Boolean);
  }
  function vsAnsHolidays(q, dt, now) {
    let cats = vsHolCats(q);
    const catText = cats.length ? cats.map(pchHolCatLabel).join(', ') : 'सभी';
    const inRange = (y, m) => Date.UTC(y, m, 1) >= pchCalMinUTC() && Date.UTC(y, m, 1) <= pchCalMaxUTC();
    if (dt.d) {
      const o = { y: dt.y, m: dt.m, d: dt.d };
      if (!inRange(o.y, o.m)) return { title: 'अवकाश', lines: ['इस तारीख की छुट्टियों का डेटा ऐप में अभी नहीं है (अवकाश सूची ' + MONTH_NAMES_HI[new Date(pchCalMinUTC()).getUTCMonth()] + ' ' + new Date(pchCalMinUTC()).getUTCFullYear() + ' से दिसंबर 2027 तक है)।'] };
      const h = vsHolidaysOn(o, cats.length ? cats : null);
      const lines = h.length ? h.map(x => '<b>' + x.name + '</b> — ' + x.cats) : [(cats.length ? catText + ' का ' : '') + 'इस दिन कोई अवकाश नहीं है' + (vsWeekday(o) === 0 ? ' (रविवार है)' : '') + '।'];
      return { title: vsDateText(o) + ' · अवकाश', lines: lines, open: { kind: 'hol', o: o } };
    }
    const y = dt.m !== null ? dt.y : now.y, m = dt.m !== null ? dt.m : now.m;
    if (!inRange(y, m)) return { title: 'अवकाश', lines: ['इस महीने की छुट्टियों का डेटा ऐप में अभी नहीं है (अवकाश सूची दिसंबर 2027 तक है)।'] };
    const rows = vsHolMonth(y, m).map(ev => {
      const cs = HOL_CAT_ORDER.filter(c => ev.cats.has(c) && (!cats.length || cats.indexOf(c) !== -1));
      if (!cs.length) return null;
      const o = { y: y, m: m, d: ev.dateObj.getUTCDate() };
      const est = cs.every(c => ev.catEst && ev.catEst[c]);
      return '• <b>' + o.d + ' ' + MONTH_NAMES_HI[m] + '</b> (' + PCH_CAL_DOW[vsWeekday(o)] + ') — ' + pchHolidayTitle(ev).replace(/<[^>]+>/g, '') + (cats.length === 1 ? '' : ' [' + cs.map(pchHolCatLabel).join(', ') + ']') + (est ? ' (अनुमानित)' : '');
    }).filter(Boolean);
    const lines = rows.length ? [MONTH_NAMES_HI[m] + ' ' + y + ' में ' + catText + ' के ' + rows.length + ' अवकाश:'].concat(rows) : [MONTH_NAMES_HI[m] + ' ' + y + ' में ' + catText + ' का कोई अवकाश नहीं है।'];
    if (!cats.length) lines.push('किसी एक विभाग की छुट्टियाँ जानने के लिए पूछें, जैसे "जनवरी में बैंक की छुट्टियाँ"।');
    return { title: MONTH_NAMES_HI[m] + ' ' + y + ' · ' + catText + ' अवकाश', lines: lines, open: { kind: 'hol', o: { y: y, m: m, d: 1 } } };
  }
  const VS_MUHURT_WORDS = [['शुभ विवाह मुहूर्त', ['विवाह', 'शादी', 'ब्याह', 'marriage', 'vivah']], ['नींव पूजन मुहूर्त', ['नींव', 'नीव', 'नींव पूजन', 'नीव पूजन', 'गृहारंभ', 'भूमि पूजन', 'भूमिपूजन', 'मकान बनाना']],
    ['नवीन गृह प्रवेश मुहूर्त', ['गृह प्रवेश', 'गृहप्रवेश', 'नए घर', 'नये घर', 'नया घर', 'नवीन']], ['जीर्णोद्धार गृह प्रवेश मुहूर्त', ['गृह प्रवेश', 'गृहप्रवेश', 'जीर्णोद्धार', 'पुराने घर', 'पुराना घर']], ['देव प्रतिष्ठा मुहूर्त', ['प्रतिष्ठा', 'मूर्ति स्थापना']],
    ['व्यापार प्रारंभ मुहूर्त', ['व्यापार', 'व्यवसाय', 'दुकान', 'बिजनेस', 'business', 'कारोबार']],
    ['वाहन क्रय मुहूर्त', ['वाहन', 'गाड़ी', 'कार खरीद', 'बाइक', 'स्कूटर', 'vehicle']], ['संपत्ति क्रय मुहूर्त', ['संपत्ति', 'सम्पत्ति', 'प्रॉपर्टी', 'प्रोपर्टी', 'ज़मीन', 'प्लॉट', 'फ्लैट', 'रजिस्ट्री', 'मकान खरीद', 'property']],
    ['नामकरण मुहूर्त', ['नामकरण', 'नाम करण']], ['अन्नप्राशन मुहूर्त', ['अन्नप्राशन', 'अन्न प्राशन']], ['मुंडन (चूड़ाकरण) मुहूर्त', ['मुंडन', 'चूड़ाकरण', 'चूड़ा कर्म']]];

  const VS_ROMAN_RAW = {
    'आज': 'aaj aj aajka today', 'कल': 'kal kl tomorrow', 'परसों': 'parso parson parsoon', 'अभी': 'abhi abi now currently', 'कब': 'kab kb when',
    'क्या': 'kya kia kyaa what', 'है': 'hai he h hy', 'हैं': 'hain hn', 'था': 'tha', 'थी': 'thi', 'का': 'ka', 'की': 'ki kee', 'के': 'ke', 'को': 'ko', 'में': 'me mein mai main in',
    'से': 'se from', 'तक': 'tak till until', 'और': 'aur and', 'या': 'ya or', 'कोई': 'koi any', 'कौन': 'kaun kon kaunsa konsa which', 'सा': 'sa', 'सी': 'si', 'से पहले': 'before',
    'अगला': 'agla', 'अगली': 'agli next upcoming', 'अगले': 'agle', 'पिछला': 'pichla previous last', 'पिछली': 'pichli', 'आने': 'aane ane', 'वाला': 'wala vala', 'वाली': 'wali vali', 'वाले': 'wale vale',
    'कितने': 'kitne kitane', 'कितना': 'kitna', 'कितनी': 'kitni howmany', 'बजे': 'baje bje oclock', 'समय': 'samay samy time timing timings', 'तारीख': 'tarikh tareekh tarik tareek date', 'दिन': 'din day',
    'महीना': 'mahina month', 'महीने': 'mahine mahinon months', 'साल': 'saal sal year', 'इस': 'is iss this', 'बताओ': 'batao bataiye bataye bata tell', 'चल': 'chal', 'रहा': 'raha', 'रही': 'rahi', 'रहे': 'rahe',
    'खुला': 'khula khule khuli open', 'बंद': 'band closed close shut', 'होगा': 'hoga', 'होगी': 'hogi', 'होता': 'hota', 'होती': 'hoti', 'लगेगा': 'lagega', 'लगेगी': 'lagegi', 'खत्म': 'khatam khatm end ends ending',
    'शुरू': 'shuru start starts begin', 'सभी': 'sabhi sab all', 'सूची': 'list', 'कैसे': 'kaise kese how', 'करें': 'kare karen karu kar', 'बदलें': 'badle badlo badalna badalni change', 'मतलब': 'matlab meaning arth mean',
    'छुट्टी': 'chhutti chutti chuti chhuti chuttiyan chhuttiyan chuttiya chhuttiya chhuttiyon holiday holidays leave', 'अवकाश': 'avkash awkash', 'बैंक': 'bank banks', 'पोस्ट': 'post', 'ऑफिस': 'office',
    'डाक': 'dak daak', 'घर': 'ghar', 'स्कूल': 'school schools', 'कोर्ट': 'court', 'हाई': 'high', 'जिला': 'zila jila district', 'सरकारी': 'sarkari government govt', 'केंद्र': 'kendra central', 'राज्य': 'rajya state',
    'पंचांग': 'panchang panchaang panchag panchange', 'तिथि': 'tithi tithee thithi', 'नक्षत्र': 'nakshatra nakshtra nakshatr nakshatram nakshtr', 'योग': 'yog yoga', 'करण': 'karan karana', 'पक्ष': 'paksh paksha',
    'शुक्ल': 'shukla shukl sukla', 'कृष्ण': 'krishna krishn', 'मास': 'maas masa mas', 'संवत': 'samvat sanvat samvath', 'विक्रम': 'vikram', 'शक': 'shak shaka', 'कलियुग': 'kaliyug kalyug', 'ऋतु': 'ritu rutu season',
    'अयन': 'ayan ayana', 'उत्तरायण': 'uttarayan uttarayana', 'दक्षिणायन': 'dakshinayan', 'दिशा': 'disha dishaa direction', 'शूल': 'shool shul', 'पंचक': 'panchak panchk panchaka', 'विंचुडो': 'vinchudo vinchuda vinchhudo vichudo',
    'राशि': 'rashi raashi rasi sign', 'चंद्र': 'chandra chandrama chandrma chand chaand moon', 'सूर्य': 'surya suraj sury sun', 'चंद्रबल': 'chandrabal', 'ताराबल': 'tarabal',
    'सूर्योदय': 'sunrise suryoday suryodaya', 'सूर्यास्त': 'sunset suryast suryasta', 'चंद्रोदय': 'moonrise chandroday chandrodaya', 'चंद्रास्त': 'moonset chandrast',
    'चौघडिया': 'choghadiya chogadiya chaughadiya choghdiya chogdiya chaugadiya choghadia chaughadia', 'होरा': 'hora horaa', 'राहु': 'rahu raahu rahoo', 'राहु काल': 'rahukal rahukaal rahukalam',
    'यमगंड': 'yamgand yamaganda yamghant yamagandam', 'गुलिक': 'gulik gulika', 'अभिजित': 'abhijit abhijeet abhijith', 'ब्रह्म': 'brahma brahm bramha', 'मुहूर्त': 'muhurat muhurt mahurat muhrat muhoorat mahurt muhurtam auspicious',
    'भद्रा': 'bhadra', 'शुभ': 'shubh subh good', 'अशुभ': 'ashubh bad inauspicious', 'अमृत': 'amrit', 'लाभ': 'labh', 'रोग': 'rog', 'उद्वेग': 'udveg udweg', 'चर': 'char',
    'विवाह': 'shadi shaadi vivah vivaah marriage wedding', 'गृह': 'griha grah grih', 'प्रवेश': 'pravesh parvesh', 'नींव': 'neev niv neenv', 'व्यापार': 'vyapar vyaapar business', 'दुकान': 'dukan dukaan shop', 'प्रतिष्ठा': 'pratishtha', 'वाहन': 'vahan vaahan vahana', 'गाड़ी': 'gaadi gadi', 'संपत्ति': 'sampatti sampati sampatti', 'प्रॉपर्टी': 'property propertys', 'ज़मीन': 'zameen jameen zamin',
    'नामकरण': 'namkaran naamkaran namakaran', 'अन्नप्राशन': 'annaprashan anprashan annprashan', 'मुंडन': 'mundan mundun', 'नवीन': 'naveen navin', 'जीर्णोद्धार': 'jirnoddhar jeernoddhar',
    'त्योहार': 'tyohar tyohaar tyauhar tehwar festival festivals', 'व्रत': 'vrat vrath fast upvas', 'एकादशी': 'ekadashi ekadasi ekadsi ekadashee gyaras ekadashi', 'पूर्णिमा': 'purnima poornima punam poonam fullmoon',
    'अमावस्या': 'amavasya amavas amawasya amavsya amavasa newmoon', 'प्रदोष': 'pradosh', 'संकष्टी': 'sankashti sankasti sakat', 'चतुर्थी': 'chaturthi', 'चौथ': 'chauth chouth', 'दिवाली': 'diwali deepawali dipawali divali deepavali',
    'होली': 'holi', 'दशहरा': 'dussehra dashara dasara dussera', 'राखी': 'rakhi rakshabandhan', 'करवा': 'karva karwa', 'नवरात्रि': 'navratri navratra navaratri', 'जन्माष्टमी': 'janmashtami janmastami',
    'शिवरात्रि': 'shivratri shivaratri', 'संक्रांति': 'sankranti sankrant', 'मकर': 'makar', 'ग्रहण': 'grahan eclipse', 'गणेश': 'ganesh ganpati', 'धनतेरस': 'dhanteras', 'दूज': 'dooj dauj', 'भाई': 'bhai bhaiya',
    'लोहडी': 'lohri lohdi', 'हनुमान': 'hanuman', 'जयंती': 'jayanti', 'राम': 'ram', 'नवमी': 'navami', 'अष्टमी': 'ashtami', 'सप्तमी': 'saptami', 'षष्ठी': 'shashthi chhath', 'अक्षय': 'akshaya akshay', 'तृतीया': 'tritiya teej',
    'चैत्र': 'chaitra chait', 'वैशाख': 'vaishakh baisakh', 'ज्येष्ठ': 'jyeshtha jeth', 'आषाढ': 'ashadh asadh', 'श्रावण': 'shravan sawan savan', 'भाद्रपद': 'bhadrapad bhado', 'आश्विन': 'ashwin asoj',
    'कार्तिक': 'kartik', 'मार्गशीर्ष': 'margshirsh margashirsha agahan', 'पौष': 'paush poos', 'माघ': 'magh', 'फाल्गुन': 'phalgun fagun falgun',
    'सोमवार': 'somvar somwar', 'मंगलवार': 'mangalvar mangalwar', 'बुधवार': 'budhvar budhwar', 'गुरुवार': 'guruvar guruwar brihaspativar', 'शुक्रवार': 'shukravar shukrawar', 'शनिवार': 'shanivar shaniwar', 'रविवार': 'ravivar raviwar itvar',
    'आप': 'you aap', 'काल': 'kaal kaala', 'रक्षा': 'raksha', 'बंधन': 'bandhan', 'गुरु': 'guru', 'शुक्र': 'shukra', 'शनि': 'shani', 'बुध': 'budh', 'मंगल': 'mangal', 'ठीक': 'ok okay theek thik', 'कैसा': 'kaisa kesa', 'कैसी': 'kaisi', 'नमस्ते': 'hello goodmorning hi hey hii helo namaste namaskar pranam jaishrikrishna radheradhe', 'धन्यवाद': 'thanks thank thankyou thanku dhanyavad dhanyawad shukriya', 'मदद': 'help madad',
    'डार्क': 'dark', 'मोड': 'mode', 'थीम': 'theme', 'स्थान': 'sthan location place city', 'लोकेशन': 'loc', 'प्रोफाइल': 'profile', 'संपर्क': 'contact sampark', 'डिलीट': 'delete', 'डेटा': 'data', 'ऐप': 'app',
    'सेटिंग': 'setting settings', 'वर्जन': 'version', 'क्यों': 'kyu kyon why', 'प्रतिशत': 'percent', 'दिखेगा': 'dikhega', 'निकलेगा': 'niklega', 'डूबेगा': 'doobega dubega'
  };
  function vsRomKey(w) {
    w = w.replace(/aa/g, 'a').replace(/ee|ii/g, 'i').replace(/oo|uu/g, 'u').replace(/w/g, 'v').replace(/z/g, 'j').replace(/ph/g, 'f').replace(/q/g, 'k').replace(/([a-z])\1+/g, '$1');
    while (/([bcdfgjklmnpqrstvxy])h/.test(w)) w = w.replace(/([bcdfgjklmnpqrstvxy])h/g, '$1');
    return w;
  }
  // v4.1.6: नए विषय और रोमन में आम गलत स्पेलिंग
  const VS_ROMAN_ADD = {
    'पुष्य': 'pushya pushy pusya pusy push pushyam pushia pushiya pukhya pushyaa', 'रवि': 'ravi rav ravee ravy', 'गुरु': 'gur guroo guruu',
    'खरमास': 'kharmas kharmaas kharmass kharamas karmas', 'मलमास': 'malmas malmaas', 'अधिक': 'adhik adhika adik', 'पुरुषोत्तम': 'purushottam',
    'दर्शन': 'darshan darsan darshn', 'शेयर': 'share sharing shere sheyar', 'व्हाट्सएप': 'whatsapp watsapp whatsap watsap whatapp watsup wattsapp whatsaap',
    'इंस्टॉल': 'install instal', 'प्राइवेसी': 'privacy privasy pryvacy', 'डिस्क्लेमर': 'disclaimer', 'नियम': 'terms rules', 'होली': 'holy holli hooli', 'हिंदू मास': 'masa', 'डार्क मोड': 'darkmode', 'जीपीएस': 'gps',
    'विजयादशमी': 'vijayadashami vijaydashmi vijayadashmi', 'महाशिवरात्रि': 'mahashivratri mahashivaratri', 'जन्म': 'janam janm birth', 'विवरण': 'vivaran details detail'
  };
  Object.keys(VS_ROMAN_ADD).forEach(function (dev) { VS_ROMAN_RAW[dev] = ((VS_ROMAN_RAW[dev] || '') + ' ' + VS_ROMAN_ADD[dev]).trim(); });
  const VS_ROMAN = {};
  Object.keys(VS_ROMAN_RAW).forEach(function (dev) {
    VS_ROMAN_RAW[dev].split(/\s+/).forEach(function (w) { const k = vsRomKey(w); if (k && !VS_ROMAN[k]) VS_ROMAN[k] = vsNorm(dev); });
  });
  const VS_ROMAN_KEYS = Object.keys(VS_ROMAN);
  function vsEdit(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = []; for (let j = 0; j <= b.length; j++) prev[j] = j;
    for (let i = 1; i <= a.length; i++) {
      const cur = [i]; let best = i;
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  function vsRomanWord(w) {
    if (/^kaa+la?$/.test(w)) return 'काल';
    const k = vsRomKey(w);
    if (VS_ROMAN[k]) return VS_ROMAN[k];
    if (k.length < 5) return null;
    const max = k.length >= 8 ? 2 : 1;
    let best = null, bd = max + 1;
    for (const key of VS_ROMAN_KEYS) {
      if (key.length < 4 || key[0] !== k[0]) continue;
      const d = vsEdit(k, key, max);
      if (d < bd) { bd = d; best = key; }
    }
    return best ? VS_ROMAN[best] : null;
  }
  function vsRoman(q) {
    q = q.replace(/\b(\d{1,2})\s*(st|nd|rd|th)\b/g, '$1 तारीख');
    q = q.replace(/\b(ravi|rav|ravee|guru|gur)\s*(push\w*|pusy\w*)/g, '$1 pushya');
    q = q.replace(/\bwhat'?s\b/g, 'what is').replace(/\bgood\s+(morning|evening|night|afternoon)\b/g, 'namaste');
    return q.split(' ').map(function (w) {
      if (!/^[a-z]+$/.test(w) || /^(cbse|rbse|gps)$/.test(w)) return w;
      return vsRomanWord(w) || w;
    }).join(' ').replace(/\s+/g, ' ').trim();
  }
  const VS_LOAN = [[/मून\s*राइज/g, 'चंद्रोदय'], [/मून\s*सेट/g, 'चंद्रास्त'], [/सन\s*राइज/g, 'सूर्योदय'], [/सन\s*सेट/g, 'सूर्यास्त'], [/(^|\s)मून(?=\s|$)/g, '$1चंद्र'],
    [/हॉलिडेज|हॉलिडे|हॉलीडे|होलीडे/g, 'छुट्टी'], [/(^|\s)नेक्स्ट(?=\s|$)/g, '$1अगली'], [/(^|\s)टुडे(?=\s|$)/g, '$1आज'], [/टुमारो|टुमॉरो|टूमारो/g, 'कल'], [/फेस्टिवल(्स)?/g, 'त्योहार'],
    [/(^|\s)लिस्ट(?=\s|$)/g, '$1सूची'], [/(^|\s)टाइम(?=\s|$)/g, '$1समय'], [/(^|\s)डेट(?=\s|$)/g, '$1तारीख'], [/(^|\s)ओपन(?=\s|$)/g, '$1खुला'], [/(^|\s)क्लोज(?=\s|$)/g, '$1बंद'],
    [/(^|\s)(ओके|ओक़े)(?=\s|$)/g, '$1ठीक'], [/(^|\s)मंथ(?=\s|$)/g, '$1महीना'], [/(^|\s)करंट(?=\s|$)/g, '$1अभी'], [/शुक्रिया|थैंक\s*यू|थैंक्स/g, 'धन्यवाद'], [/(^|\s)(हेलो|हैलो|हाय|हलो)(?=\s|$)/g, '$1नमस्ते'],
    [/रामनवमी/g, 'राम नवमी']];
  function vsFix(q) {
    VS_LOAN.forEach(function (r) { q = q.replace(r[0], r[1]); });
    // बोलने पर "पुष्य" अक्सर "पुष्प" लिखा जाता है; रविपुष्य/गुरुपुष्य को अलग करना; मलमास = अधिक मास
    q = q.replace(/(रवि|गुरु)\s*पुष्प(?=\s|$)/g, '$1 पुष्य').replace(/पुष्प(?=\s+(योग|नक्षत्र))/g, 'पुष्य').replace(/(रवि|गुरु)पुष्य/g, '$1 पुष्य')
      .replace(/ब्रम्ह/g, 'ब्रह्म').replace(/सूर्यग्रहण/g, 'सूर्य ग्रहण').replace(/चंद्रग्रहण/g, 'चंद्र ग्रहण').replace(/ग्रह\s*प्रवेश/g, 'गृह प्रवेश')
      .replace(/^(मास|माह|हिन्दू मास|हिंदू महीना)$/, 'हिंदू मास')
      .replace(/मलमास|मल मास|पुरुषोत्तम मास/g, 'अधिक मास').replace(/खर मास/g, 'खरमास').replace(/चंद्रदर्शन/g, 'चंद्र दर्शन');
    return q.replace(/(राहु|राहू|यम|यमगंड|गुलिक|अमृत|शुभ|अशुभ)\s*कल(?=\s|$)/g, '$1 काल').replace(/(^|\s)(गुड|good)\s+(मॉर्निंग|नमस्ते|morning|evening|night)/g, '$1नमस्ते')
      .replace(/राहुकाल|राहूकाल/g, 'राहु काल').replace(/(^|\s)चांद|(^|\s)चंद्रमा/g, '$1$2चंद्र').replace(/(^|\s)सूरज(?=\s|$)/g, '$1सूर्य')
      .replace(/दिशाशूल/g, 'दिशा शूल').replace(/चौघडिए|चौघडिये|चौघडी(?=\s|$)|चोघडिया|चौगडिया|चौघरिया|चौखडिया/g, 'चौघडिया')
      .replace(/मुहुर्त|महूरत|मुहूरत|मुर्हूत/g, 'मुहूर्त').replace(/होलि(?=\s|$)/g, 'होली').replace(/(^|\s)हे(?=\s*$)/g, '$1है')
      .replace(/छुट्टियां|छुट्टियों|छुट्टियाँ|छुट्टि(?=\s|$)|छुटी|छुट्टी/g, 'छुट्टी');
  }

  /* ---- गलत हिंदी स्पेलिंग का सुधार (v4.1.6) ----
   * मिलान-कुंजी में मिलते-जुलते अक्षर बराबर माने जाते हैं: ि=ी, ु=ू, श=ष=स, क्ष=छ, व=ब, ऋ=रि, ै=े, आधा न/म = बिंदी।
   * फिर हर शब्द ऐप की शब्द-सूची के सबसे नज़दीकी शब्द से जुड़ता है; आम शब्द (कब, है, आज…) कभी नहीं बदलते। */
  function vsKey(w) {
    return vsNorm(w)
      .replace(/[नमणङञ]्(?=[क-ह])/g, 'ं').replace(/क्ष/g, 'छ').replace(/ज्ञ/g, 'ग्य')
      .replace(/ी/g, 'ि').replace(/ू/g, 'ु').replace(/ई/g, 'इ').replace(/ऊ/g, 'उ').replace(/ै/g, 'े').replace(/ौ/g, 'ो').replace(/ऐ/g, 'ए').replace(/औ/g, 'ओ')
      .replace(/ऋ/g, 'रि').replace(/ृ/g, 'रि').replace(/[शष]/g, 'स').replace(/व/g, 'ब').replace(/ण/g, 'न').replace(/ः/g, '')
      .replace(/्/g, '').replace(/[ँं]/g, '').replace(/छ/g, 'च');
  }
  const VS_GLOSS_BASE = ('तिथि नक्षत्र योग करण पक्ष शुक्ल कृष्ण मास महीना हिंदू संवत विक्रम शक कलियुग कलियुगाब्द वीर निर्वाण बुद्ध ऋतु मौसम अयन उत्तरायण दक्षिणायन '
    + 'राशि चंद्र सूर्य सूर्योदय सूर्यास्त चंद्रोदय चंद्रास्त चौघडिया होरा राहु काल यमगंड गुलिक अभिजित ब्रह्म मुहूर्त भद्रा पंचक विंचुडो दिशा शूल चंद्रबल ताराबल '
    + 'पुष्य रवि गुरु खरमास मलमास अधिक दर्शन ग्रहण संक्रांति एकादशी पूर्णिमा अमावस्या प्रदोष चतुर्थी संकष्टी शिवरात्रि महाशिवरात्रि नवरात्रि होली दीपावली '
    + 'दशहरा विजयादशमी जन्माष्टमी रक्षाबंधन राखी करवा चौथ गणेश छुट्टी अवकाश बैंक विवाह शादी गृह प्रवेश नींव व्यापार वाहन संपत्ति नामकरण मुंडन अन्नप्राशन '
    + 'शेयर व्हाट्सएप इंस्टॉल प्राइवेसी डिस्क्लेमर प्रोफाइल जन्म विवरण फोटो डार्क थीम सेटिंग वर्जन संपर्क माइक्रोफोन पंचांग त्योहार व्रत पर्व उत्सव जयंती मेला '
    + 'सोमवती पितृ श्राद्ध प्रकाशित उदय अस्त').split(' ');
  const VS_KEEP = new Set(('कब है हैं था थी थे आज कल अभी परसों समय कितने कितना कितनी बजे कैसे क्या कौन कौनसा कौनसी किस दिन रात सुबह शाम दोपहर अगला अगली अगले पिछला पिछली '
    + 'मेरा मेरी मेरे मुझे बताओ बताइए बताएं चल रहा रही रहे होगा होगी लगेगा लगेगी शुभ अशुभ अच्छा अच्छी खुला खुली बंद पहले बाद तारीख साल महीने हफ्ते सप्ताह में पर '
    + 'का की के को से तक और या नहीं हाँ हां भी वाला वाली वाले करें कर करना बदलें बदलना चालू खोलें देखें भेजें नया नई नए आने इस उस यह वह सब सारे सारी पूरा पूरी '
    + 'कहाँ कहां किसका लिए लिये बारे जानकारी चाहिए आएगा आएगी बजेगा निकलेगा डूबेगा दिखेगा उगेगा दिखाओ सूची लिस्ट '
    + 'होता होती होते होना हुआ हुई जाता जाती जाते जाना मतलब अर्थ बनता बनती बनते करते करती दिखाएं दिखाइए बताना पूछना चाहता चाहती सकता सकती सकते '
    + 'रखें रखना मिलेगा मिलेगी पता देखना देखो खोलो खोलना लगता लगती लगते आता आती आते रहता रहती हूँ हूं हो स्थान जगह लोकेशन शहर गांव ग्रह').split(' '));
  let VS_GLOSS = null;
  function vsGloss() {
    if (VS_GLOSS) return VS_GLOSS;
    const words = new Set(VS_GLOSS_BASE);
    try { VS_MONTHS.forEach(a => a.forEach(w => words.add(w))); VS_WEEKDAYS.forEach(a => a.forEach(w => words.add(w))); } catch (e) { }
    try { [VS_APP_HELP, VS_EXPLAIN, VS_SUGG].forEach(L => L.forEach(e => e[0].forEach(k => k.split(' ').forEach(w => words.add(w))))); VS_MUHURT_WORDS.forEach(e => e[1].forEach(k => k.split(' ').forEach(w => words.add(w)))); } catch (e) { }
    try {
      const y = new Date().getFullYear();
      [y, y + 1].forEach(yy => vsYearEvents(yy).forEach(ev => vsNorm(ev.label).split(/[\s,\/\-()]+/).forEach(w => { if (w.length >= 4) words.add(w); })));
    } catch (e) { }
    const exact = new Set(), byKey = {};
    words.forEach(function (w) {
      w = vsNorm(w); if (!w || !/[\u0900-\u097F]/.test(w)) return;
      exact.add(w);
      const k = vsKey(w);
      if (!byKey[k]) byKey[k] = w; else if (byKey[k] !== w) byKey[k] = byKey[k].length <= w.length ? byKey[k] : w;
    });
    const keys = Object.keys(byKey), core = new Set(VS_GLOSS_BASE.map(w => vsKey(w)));
    return (VS_GLOSS = { exact: exact, byKey: byKey, keys: keys, core: core });
  }
  const VS_VOWELS = 'अआइईउऊएऐओऔऋ';
  function vsFuzzyWord(w, loose) {
    if (!/[\u0900-\u097F]/.test(w) || w.length < 3 || VS_KEEP.has(w) || VS_STOP.has(w)) return w;
    const G = vsGloss();
    if (G.exact.has(w)) return w;
    const k = vsKey(w);
    if (G.byKey[k]) return G.byKey[k];
    const max = loose ? (w.length >= 5 ? 2 : 1) : (w.length >= 7 ? 2 : (w.length >= 4 ? 1 : 0));
    if (!max) return w;
    let best = null, bd = max + 1, tie = false;
    for (const key of G.keys) {
      if (Math.abs(key.length - k.length) > max) continue;
      if (key[0] !== k[0] && !(VS_VOWELS.indexOf(key[0]) >= 0 && VS_VOWELS.indexOf(k[0]) >= 0)) continue;
      const d = vsEdit(k, key, max);
      if (d < bd) { bd = d; best = key; tie = false; }
      else if (d === bd && best && G.byKey[key] !== G.byKey[best]) {
        // बराबरी में पंचांग के मुख्य शब्द को प्राथमिकता
        const a = G.core.has(best), b = G.core.has(key);
        if (b && !a) { best = key; tie = false; }
        else if (a === b) {
          // फिर भी बराबर: जिसकी लंबाई बराबर हो (सिर्फ़ एक अक्षर बदला हो) वही बेहतर
          const la = best.length === k.length, lb = key.length === k.length;
          if (lb && !la) { best = key; tie = false; } else if (la === lb) tie = true;
        }
      }
    }
    return best && !tie ? G.byKey[best] : w;
  }
  function vsFuzzy(q, loose) {
    return q.split(' ').map(function (w) { return vsFuzzyWord(w, loose); }).join(' ');
  }

  function vsQType(q, raw) {
    const r = String(raw || '').toLowerCase();
    const hasDateWord = vsHas(q, ['आज', 'कल', 'परसों', 'अभी', 'तारीख']) || /\d/.test(q);
    const explain = /होता है|होती है|होते है|होते हैं|मतलब|अर्थ|किसे कहते|कहते हैं|बारे में|समझाओ|समझाइए|अंतर|फर्क/.test(q) || /what\s+is|meaning|explain|what\s+does/.test(r)
      || (/क्या है\s*$/.test(q) && !hasDateWord && !vsHas(q, ['कौन', 'कौनसा', 'कौनसी', 'कब', 'कितने', 'किस']));
    return {
      explain: explain,
      howto: vsHas(q, ['कैसे', 'कहाँ', 'कहां']) || /\bhow\b|where/.test(r),
      yn: /^क्या\s/.test(q) || /(है|हैं|रहेगा|रहेगी|रहेंगे|होगा|होगी|लगेगा)\s+क्या(\s|$)/.test(q) || /या नहीं/.test(q) || /^(is|are|will)\s/.test(r),
      when: vsHasPart(q, ['कब', 'कितने बजे', 'किस समय', 'समय', 'टाइम']) || /\bwhen\b|\btime\b/.test(r),
      next: vsHas(q, ['अगला', 'अगली', 'अगले', 'आने वाला', 'आने वाली', 'आने वाले']) || /\bnext\b|upcoming/.test(r),
      list: vsHasPart(q, ['सभी', 'सूची', 'कौन कौन', 'कौन-कौन', 'लिस्ट']) || /\blist\b|\ball\b/.test(r),
      past: vsHas(q, ['था', 'थी', 'थे', 'गया', 'गई', 'गयी', 'बीता', 'बीती', 'पिछले', 'पिछली', 'पिछला'])
    };
  }

  const vsSameDay = (a, b) => a.y === b.y && a.m === b.m && a.d === b.d;
  function vsDayWord(o, now) {
    const diff = Math.round((Date.UTC(o.y, o.m, o.d) - Date.UTC(now.y, now.m, now.d)) / 86400000);
    return diff === 0 ? 'आज' : diff === 1 ? 'कल' : diff === 2 ? 'परसों' : diff === -1 ? 'कल (बीता)' : '';
  }
  function vsDayLabel(o, now) {
    const w = vsDayWord(o, now), withY = o.y !== now.y;
    return w ? w + ' (' + vsDateText(o, withY) + ')' : vsDateText(o, withY);
  }
  function vsAt(dt, o) {
    const l = vsLocalOf(dt);
    return vsT(dt) + (o && vsSameDay(l, o) ? '' : ', ' + WEEKDAY_NAMES[vsWeekday(l)] + ' ' + l.d + ' ' + MONTH_NAMES_HI[l.m]);
  }
  function vsDaysAway(o, now) {
    const d = Math.round((Date.UTC(o.y, o.m, o.d) - Date.UTC(now.y, now.m, now.d)) / 86400000);
    return d === 0 ? 'आज' : d === 1 ? 'कल' : d + ' दिन बाद';
  }
  function vsShort(card, keep) {
    if (!card || !card.lines) return card;
    keep = keep || 1;
    if (card.lines.length > keep) { card.more = card.lines.slice(keep).concat(card.more || []); card.lines = card.lines.slice(0, keep); }
    return card;
  }
  function vsMoment(o, tm, now) {
    if (tm) return { at: vsInstant(o, tm.h, tm.mi), when: fmtTime(vsInstant(o, tm.h, tm.mi), vsTz()) + ' पर', live: false };
    if (vsSameDay(o, now)) return { at: new Date(), when: 'अभी', live: true };
    const sr = pchApproxSunriseSetMin(o.y, o.m, o.d, vsTz());
    return { at: new Date(Date.UTC(o.y, o.m, o.d) + (sr.rise - vsTz()) * 60000), when: 'सूर्योदय पर', live: false };
  }

  function vsAnsMoonSpan(kind, o, tm, now, qt) {
    const isOn = kind === 'panchak' ? (jd => { const r = chandraRashiIndexAt(jd); return (r === 10 || r === 11) ? 1 : 0; }) : (jd => chandraRashiIndexAt(jd) === 7 ? 1 : 0);
    const name = kind === 'panchak' ? 'पंचक' : 'विंचुडो';
    const m = vsMoment(o, tm, now), jd = julianDay(m.at);
    const startOf = function (j) { let k = 0; while (k++ < 200 && isOn(j - 1 / 24) === 1) j -= 1 / 24; return toDate(findNextTransitionSlow(j - 1 / 24, isOn, 2) || j); };
    const dayW = vsDayWord(o, now) || vsDateText(o, o.y !== now.y);
    const ref = vsLocalOf(m.at), lines = [];
    if (isOn(jd) === 1 && qt.next && !qt.yn) {
      const eJ = findNextTransitionSlow(jd, isOn, 10), sJ = eJ ? findNextTransitionSlow(eJ + 1e-4, isOn, 40) : null;
      if (sJ) lines.push('अभी ' + name + ' चल रहा है (' + vsAt(toDate(eJ), ref) + ' तक)। उसके बाद अगला ' + name + ': <b>' + vsAt(toDate(sJ), ref) + '</b> से ' + vsAt(toDate(findNextTransitionSlow(sJ + 1e-4, isOn, 10)), ref) + ' तक।');
    } else if (isOn(jd) === 1) {
      const end = toDate(findNextTransitionSlow(jd, isOn, 10));
      lines.push((qt.yn || !qt.when ? 'हाँ, ' : '') + (m.live ? 'अभी' : dayW) + ' ' + name + ' चल रहा है — <b>' + vsAt(end, ref) + '</b> तक (' + vsAt(startOf(jd), ref) + ' से)।');
    } else {
      const sJ = findNextTransitionSlow(jd, isOn, 40), s = sJ ? toDate(sJ) : null, e = sJ ? toDate(findNextTransitionSlow(sJ + 1e-4, isOn, 10)) : null;
      const sameDay = s && vsSameDay(vsLocalOf(s), ref);
      lines.push((qt.when && !qt.yn ? '' : 'नहीं, ' + (m.live ? 'अभी' : dayW) + ' ' + name + ' नहीं है' + (sameDay ? ', पर उसी दिन शुरू होगा' : '') + '। ')
        + (s ? 'अगला ' + name + ': <b>' + vsAt(s, ref) + '</b> से ' + vsAt(e, ref) + ' तक।' : ''));
    }
    return { title: name, lines: lines, understood: name + ' · ' + (m.live ? 'अभी' : vsDateText(o, false)), open: { kind: 'full', o: o, tm: tm, item: kind } };
  }
  // अगला (या अभी चल रहा) पुष्य नक्षत्र
  function vsAnsPushyaNak() {
    const nowD = new Date(), jd = julianDay(nowD), ref = vsLocalOf(nowD);
    let live = nakshatraIndexAt(jd) === 7, start = null, t = jd;
    if (!live) {
      for (let g = 0; g < 40; g++) {
        const e = findNextTransition(t, nakshatraIndexAt); if (!e) break;
        if (nakshatraIndexAt(e + 1e-4) === 7) { start = e; break; }
        t = e + 1e-4;
      }
    }
    const end = findNextTransition(live ? jd : (start || jd) + 1e-4, nakshatraIndexAt);
    const line = live ? 'अभी <b>पुष्य नक्षत्र</b> चल रहा है — <b>' + vsAt(toDate(end), ref) + '</b> तक।'
      : start ? 'अगला पुष्य नक्षत्र: <b>' + vsAt(toDate(start), ref) + '</b> से <b>' + vsAt(toDate(end), ref) + '</b> तक।' : 'पुष्य नक्षत्र की तारीख नहीं निकल सकी।';
    const more = [];
    try {
      const nx = vsYearEvents(ref.y).concat(vsYearEvents(ref.y + 1)).filter(ev => /पुष्य योग/.test(ev.label) && ev.dateObj.getTime() >= Date.UTC(ref.y, ref.m, ref.d))[0];
      if (nx) more.push('अगला ' + (nx.label.match(/(रवि|गुरु) पुष्य योग/) || ['पुष्य योग'])[0] + ': ' + WEEKDAY_NAMES[nx.dateObj.getUTCDay()] + ', ' + nx.dateObj.getUTCDate() + ' ' + MONTH_NAMES_HI[nx.dateObj.getUTCMonth()] + ' ' + nx.dateObj.getUTCFullYear() + '।');
    } catch (e) { }
    return { title: 'पुष्य नक्षत्र', lines: [line], more: more, understood: 'पुष्य नक्षत्र' };
  }
  // खरमास: सूर्य धनु (8) या मीन (11) राशि में
  function vsAnsKharmas() {
    const nowD = new Date(), jd = julianDay(nowD), ref = vsLocalOf(nowD), isK = i => i === 8 || i === 11;
    const cur = suryaRashiIndexAt(jd);
    let s = null, e = null;
    if (isK(cur)) e = findNextTransitionSlow(jd, suryaRashiIndexAt, 40);
    else {
      let t = jd;
      for (let g = 0; g < 13; g++) {
        const x = findNextTransitionSlow(t, suryaRashiIndexAt, 40); if (!x) break;
        if (isK(suryaRashiIndexAt(x + 0.01))) { s = x; e = findNextTransitionSlow(x + 0.01, suryaRashiIndexAt, 40); break; }
        t = x + 0.01;
      }
    }
    const rName = j => getSuryaRashi(sunMoonLongitudes(j).sun, j);
    const line = isK(cur) ? 'अभी <b>खरमास</b> चल रहा है (सूर्य ' + rName(jd) + ' राशि में) — <b>' + (e ? vsAt(toDate(e), ref) : '') + '</b> तक।'
      : s ? 'अगला खरमास: <b>' + vsAt(toDate(s), ref) + '</b> से <b>' + (e ? vsAt(toDate(e), ref) : '') + '</b> तक (सूर्य ' + rName(s + 0.01) + ' राशि में)।' : 'खरमास की तारीख नहीं निकल सकी।';
    return { title: 'खरमास', lines: [line], more: ['इस दौरान विवाह, गृह प्रवेश जैसे मांगलिक कार्य नहीं किए जाते; पूजा-पाठ और दान शुभ माने जाते हैं।'], understood: 'खरमास' };
  }
  function vsAnsMoon(which, o, tm, now) {
    const label = vsDayLabel(o, now);
    if (which === 'phase') {
      const m = vsMoment(o, tm, now), g = pchMoonPhaseGeom(julianDay(m.at), PCH.lat, PCH.lon);
      return { title: 'चंद्रमा', lines: [(m.live ? 'अभी' : label + ' ' + m.when) + ' चंद्रमा लगभग <b>' + Math.round(g.k * 100) + '%</b> प्रकाशित है (' + (g.waxing ? 'शुक्ल पक्ष — बढ़ता चाँद' : 'कृष्ण पक्ष — घटता चाँद') + ')।'], understood: 'चंद्रमा की कला · ' + vsDateText(o, false), open: { kind: 'home', o: o, tm: tm, sel: '#pch-moon-emoji' } };
    }
    const rs = findMoonRiseSet(julianDay(vsInstant(o, 0, 0)), PCH.lat, PCH.lon);
    const j = which === 'rise' ? rs.riseJD : rs.setJD, nm = which === 'rise' ? 'चंद्रोदय' : 'चंद्रास्त';
    const dt = j ? toDate(j) : null, onDay = dt && vsSameDay(vsLocalOf(dt), o);
    return { title: nm, lines: [onDay ? label + ' ' + nm + ': <b>' + vsT(dt) + '</b>' + '।' : label + ' ' + nm + ' नहीं होगा' + (dt ? ' (अगला: ' + vsAt(dt, o) + ')' : '') + '।'],
      understood: nm + ' · ' + vsDateText(o, false), open: { kind: 'home', o: o, sel: '#pch-moonrise-summary' } };
  }
  async function vsAnsSun(which, o, now) {
    const s = await vsSun(o), label = vsDayLabel(o, now), ap = s.approx ? ' (अनुमानित)' : '';
    const line = which === 'rise' ? label + ' सूर्योदय: <b>' + vsT(s.sunrise) + '</b>' + ap + '।'
      : which === 'set' ? label + ' सूर्यास्त: <b>' + vsT(s.sunset) + '</b>' + ap + '।'
      : label + ' सूर्योदय <b>' + vsT(s.sunrise) + '</b>, सूर्यास्त <b>' + vsT(s.sunset) + '</b>' + ap + '।';
    return { title: which === 'set' ? 'सूर्यास्त' : which === 'rise' ? 'सूर्योदय' : 'सूर्योदय / सूर्यास्त', lines: [line], understood: 'सूर्य का समय · ' + vsDateText(o, false), open: { kind: 'home', o: o, sel: which === 'rise' ? '#pch-sunrise-summary' : which === 'set' ? '#pch-sunset-summary' : '.pch-sunmoon-tiles' } };
  }
  function vsAnsItem(item, q, o, tm, now) {
    const m = vsMoment(o, tm, now), jd = julianDay(m.at), ref = vsLocalOf(m.at);
    const when = m.live ? 'अभी' : vsDayLabel(o, now) + (tm ? ', ' + m.when : '');
    const till = j => j ? ' (' + vsAt(toDate(j), ref) + ' तक)' : '';
    const sm = sunMoonLongitudes(jd);
    let line = '', title = '';
    if (item === 'ritu') { title = 'ऋतु'; line = when + ' ऋतु: <b>' + getDrikRitu(jd) + '</b>' + till(findRituTransitionJD(jd)) + '।'; }
    else if (item === 'ayan') { title = 'अयन'; line = when + ' <b>' + getAyan(jd) + '</b> चल रहा है' + till(findNextTransitionSlow(jd, ayanIndexAt, 200)) + '।'; }
    else if (item === 'disha') { title = 'दिशा शूल'; line = vsDayLabel(o, now) + ' दिशा शूल: <b>' + getDishaShool(vsWeekday(o)) + '</b> — इस दिशा में यात्रा टालना ठीक माना जाता है।'; }
    else if (item === 'crashi') { title = 'चंद्र राशि'; line = when + ' चंद्रमा <b>' + getChandraRashi(sm.moon, jd) + '</b> राशि में है' + till(findNextTransitionSlow(jd, chandraRashiIndexAt, 5)) + '।'; }
    else if (item === 'srashi') { title = 'सूर्य राशि'; line = when + ' सूर्य <b>' + getSuryaRashi(sm.sun, jd) + '</b> राशि में है' + till(findNextTransitionSlow(jd, suryaRashiIndexAt, 35)) + '।'; }
    else if (item === 'samvat') {
      title = 'संवत';
      let v; try { v = vikramSamvatAt(jd); } catch (e) { v = vikramSamvat(m.at); }
      const all = { 'विक्रम': v, 'शक': v - 135, 'कलियुग': v + 3044, 'वीर निर्वाण': v + 470, 'बुद्ध': v + 487 };
      const pick = Object.keys(all).filter(k => vsHasPart(q, [vsNorm(k)]));
      const show = pick.length ? pick : ['विक्रम'];
      line = when + ' ' + show.map(k => k + (k === 'कलियुग' ? ' वर्ष' : ' संवत') + ' <b>' + all[k] + '</b>').join(', ') + ' चल रहा है।';
      if (!pick.length) return { title: title, lines: [line], more: ['शक संवत ' + all['शक'] + ', कलियुग वर्ष ' + all['कलियुग'] + ', वीर निर्वाण संवत ' + all['वीर निर्वाण'] + ', बुद्ध संवत ' + all['बुद्ध'] + '।', 'नया संवत चैत्र शुक्ल प्रतिपदा से शुरू होता है।'], understood: 'संवत', open: { kind: 'full', o: o, item: 'samvat' } };
      item = { 'शक': 'samvat-shaka', 'कलियुग': 'samvat-kali', 'वीर निर्वाण': 'samvat-veer', 'बुद्ध': 'samvat-buddha' }[pick[0]] || 'samvat';
    } else if (item === 'chandrabal' || item === 'tarabal') {
      title = item === 'chandrabal' ? 'चंद्रबल' : 'ताराबल';
      const b = pchGetBirthDetails(), idx = b ? pchBirthIndices(b.birthDate, b.birthTime, b.tz) : null;
      if (!idx) return { title: title, lines: [title + ' जानने के लिए प्रोफ़ाइल में अपनी जन्म तिथि, समय और स्थान भरें।'], understood: title, open: { kind: 'page', fn: 'openBirthSheetBalam' }, openLabel: 'जन्म विवरण भरें ›' };
      if (item === 'chandrabal') {
        const h = balamHouse(chandraRashiIndexAt(jd), idx.rashiIdx), good = isGoodHouse(h);
        line = when + ' आपका चंद्रबल <b>' + (good ? 'शुभ' : 'अशुभ') + '</b> है (जन्म राशि से ' + h + 'वाँ भाव)' + till(findNextTransitionSlow(jd, chandraRashiIndexAt, 5)) + '।';
      } else {
        const t = taraIndex(nakshatraIndexAt(jd), idx.nakshatraIdx);
        line = when + ' आपका ताराबल: <b>' + TARA_NAMES[t] + ' (' + (TARA_GOOD[t] ? 'शुभ' : 'अशुभ') + ')</b>' + till(findNextTransition(jd, nakshatraIndexAt)) + '।';
      }
    }
    return { title: title, lines: [line], understood: title + ' · ' + (m.live ? 'अभी' : vsDateText(o, false)), open: { kind: 'full', o: o, tm: tm, item: item } };
  }
  function vsAnsElement(only, o, tm, now) {
    const label = vsDayLabel(o, now);
    if (tm) {
      const at = vsInstant(o, tm.h, tm.mi), p = vsPanchangAt(at), ref = vsLocalOf(at);
      const val = { tithi: p.paksha + ' ' + p.tithi + (p.tEnd ? ' (' + vsAt(p.tEnd, ref) + ' तक)' : ''), nak: p.nak + (p.nEnd ? ' (' + vsAt(p.nEnd, ref) + ' तक)' : ''), yoga: p.yoga, karana: p.karana, paksha: p.paksha + ' पक्ष', masa: p.masa + ' (पूर्णिमांत)' }[only];
      return { title: label, lines: [label + ', ' + fmtTime(at, vsTz()) + ' पर ' + VS_EL_NAME[only] + ': <b>' + val + '</b>।'], understood: VS_EL_NAME[only] + ' · ' + vsDateText(o, false) + ', ' + fmtTime(at, vsTz()), open: { kind: 'full', o: o, tm: tm, item: only } };
    }
    const sr = pchApproxSunriseSetMin(o.y, o.m, o.d, vsTz()), atSr = new Date(Date.UTC(o.y, o.m, o.d) + (sr.rise - vsTz()) * 60000);
    const p = vsPanchangAt(atSr), ref = vsLocalOf(atSr);
    const fmt = function (pp, r) {
      return { tithi: pp.paksha + ' ' + pp.tithi + (pp.tEnd ? ' (' + vsAt(pp.tEnd, r) + ' तक)' : ''), nak: pp.nak + (pp.nEnd ? ' (' + vsAt(pp.nEnd, r) + ' तक)' : ''), yoga: pp.yoga, karana: pp.karana, paksha: pp.paksha + ' पक्ष', masa: pp.masa + ' (पूर्णिमांत)' }[only];
    };
    const lines = [label + ' ' + VS_EL_NAME[only] + ': <b>' + fmt(p, ref) + '</b>।'];
    if (vsSameDay(o, now) && only !== 'masa') {
      const pn = vsPanchangAt(new Date());
      const a = { tithi: p.tithi + p.paksha, nak: p.nak, yoga: p.yoga, karana: p.karana, paksha: p.paksha }[only], b = { tithi: pn.tithi + pn.paksha, nak: pn.nak, yoga: pn.yoga, karana: pn.karana, paksha: pn.paksha }[only];
      const fem = only === 'tithi';
      if (a !== b) lines[0] = 'आज सूर्योदय पर ' + VS_EL_NAME[only] + ' ' + fmt(p, ref) + ' ' + (fem ? 'थी' : 'था') + '; <b>अभी ' + fmt(pn, vsLocalOf(new Date())) + '</b> चल ' + (fem ? 'रही' : 'रहा') + ' है।';
    }
    return { title: label, lines: lines, understood: VS_EL_NAME[only] + ' · ' + vsDateText(o, false), open: { kind: 'full', o: o, item: only } };
  }
  const VS_EL_NAME = { tithi: 'तिथि', nak: 'नक्षत्र', yoga: 'योग', karana: 'करण', paksha: 'पक्ष', masa: 'हिंदू मास' };
  async function vsAnsGoodNow(o, tm, now) {
    const m = vsMoment(o, tm, now), at = m.at, s = await vsSun(o), wd = vsWeekday(o);
    const win = [['राहु काल', kaalWindow(s.sunrise, s.sunset, wd, RAHU_SLOT), 'bad'], ['यमगंड', kaalWindow(s.sunrise, s.sunset, wd, YAMA_SLOT), 'bad'],
      ['गुलिक काल', kaalWindow(s.sunrise, s.sunset, wd, GULIKA_SLOT), 'bad'], ['अभिजित मुहूर्त', abhijitWindow(s.sunrise, s.sunset), 'good'], ['ब्रह्म मुहूर्त', brahmaMuhurtWindow(s.sunrise), 'good']];
    const b = findBhadraKaalToday(julianDay(vsInstant(o, 0, 0))); if (b) win.push(['भद्रा', b, 'bad']);
    const on = win.filter(w => w[1] && w[1].start && at >= w[1].start && at < w[1].end);
    const data = await pchChoghComputeFor(vsYmd(o)), all = data.prevNightRows.concat(data.dayRows, data.nightRows);
    const ch = all.filter(r => at >= r.start && at < r.end)[0];
    const bad = on.filter(w => w[2] === 'bad'), good = on.filter(w => w[2] === 'good');
    const chTone = ch ? CHOGH_TYPE[ch.name] : 'neutral';
    const verdict = bad.length ? 'अशुभ' : (good.length || chTone === 'good') ? 'शुभ' : chTone === 'bad' ? 'अशुभ' : 'सामान्य';
    const why = [];
    on.forEach(w => why.push(w[0] + ' (' + vsT(w[1].end) + ' तक)'));
    if (ch) why.push(ch.name + ' चौघड़िया (' + vsT(ch.end) + ' तक)');
    return { title: 'शुभ-अशुभ समय', lines: [(m.live ? 'अभी' : m.when) + ' समय <b>' + verdict + '</b> है — ' + (why.join(', ') || 'कोई विशेष काल नहीं') + '।'], understood: 'शुभ-अशुभ समय · ' + (m.live ? 'अभी' : vsDateText(o, false)), open: { kind: 'home', o: o, tm: tm, sel: '#pch-muhurt-grid' } };
  }

  function vsHolScan(fromO, cats, maxMonths) {
    const out = []; let y = fromO.y, m = fromO.m;
    for (let i = 0; i < (maxMonths || 14); i++) {
      if (Date.UTC(y, m, 1) > pchCalMaxUTC()) break;
      if (Date.UTC(y, m + 1, 0) >= pchCalMinUTC()) {
        vsHolMonth(y, m).forEach(ev => {
          const d = ev.dateObj.getUTCDate(); if (Date.UTC(y, m, d) < Date.UTC(fromO.y, fromO.m, fromO.d)) return;
          const cs = HOL_CAT_ORDER.filter(c => ev.cats.has(c) && (!cats.length || cats.indexOf(c) !== -1));
          if (cs.length) out.push({ o: { y: y, m: m, d: d }, name: pchHolidayTitle(ev).replace(/<[^>]+>/g, ''), cats: cs, est: cs.every(c => ev.catEst && ev.catEst[c]) });
        });
      }
      m++; if (m > 11) { m = 0; y++; }
    }
    return out;
  }
  function vsAnsHolNext(q, now, cats) {
    const catText = cats.length ? cats.map(pchHolCatLabel).join(', ') : 'किसी भी विभाग';
    const list = vsHolScan(vsAddDays(now, 1), cats, 14);
    const today = vsHolidaysOn(now, cats.length ? cats : null);
    if (!list.length) return { title: 'अगली छुट्टी', lines: [catText + ' की आगे कोई छुट्टी ऐप की सूची में नहीं है (सूची दिसंबर 2027 तक है)।'], understood: 'अगली छुट्टी · ' + catText };
    const h = list[0];
    const lines = [(cats.length ? catText + ' की' : '') + ' अगली छुट्टी: <b>' + vsDateText(h.o, h.o.y !== now.y) + '</b> — ' + h.name + ' (' + vsDaysAway(h.o, now) + ')' + (h.est ? ' (अनुमानित)' : '') + '।'];
    const more = [];
    if (today.length) more.push('आज भी छुट्टी है: ' + today.map(x => x.name).join(', ') + '।');
    if (!cats.length) more.push('विभाग: ' + h.cats.map(pchHolCatLabel).join(', ') + '।');
    if (list[1]) more.push('उसके बाद: ' + vsDateText(list[1].o, list[1].o.y !== now.y) + ' — ' + list[1].name + '।');
    return { title: 'अगली छुट्टी', lines: lines, more: more, understood: 'अगली छुट्टी · ' + catText, open: { kind: 'hol', o: h.o, cat: cats.length === 1 ? cats[0] : null } };
  }
  function vsAnsHolOpen(q, o, now, cats) {
    const catText = cats.length ? cats.map(pchHolCatLabel).join(', ') : 'सरकारी दफ़्तर';
    const h = vsHolidaysOn(o, cats.length ? cats : null), label = vsDayLabel(o, now);
    const asksOpen = vsHas(q, ['खुला', 'खुली', 'खुले', 'खुलेगा', 'खुलेंगे', 'खुलेगी']);
    let line;
    if (!cats.length) line = h.length ? label + ': <b>' + h.map(x => x.name + '</b> (' + x.cats + ')').join('; <b>') + '।'
      : 'नहीं, ' + label + ' कोई सार्वजनिक अवकाश नहीं है' + (vsWeekday(o) === 0 ? ' (रविवार है)' : '') + '।';
    else if (h.length) line = (asksOpen ? 'नहीं, ' : 'हाँ, ') + label + ' ' + catText + ' बंद रहेंगे — <b>' + h.map(x => x.name).join(', ') + '</b>।';
    else if (vsWeekday(o) === 0) line = (asksOpen ? 'नहीं, ' : 'हाँ, ') + label + ' रविवार है, ' + catText + ' बंद रहेंगे।';
    else line = (asksOpen ? 'हाँ, ' : 'नहीं, ') + label + ' ' + catText + ' की कोई छुट्टी नहीं है' + (asksOpen ? ', खुले रहेंगे' : '') + '।';
    return { title: vsDateText(o) + ' · अवकाश', lines: [line], understood: (cats.length ? catText : 'अवकाश') + ' · ' + vsDateText(o, false), open: { kind: 'hol', o: o, cat: cats.length === 1 ? cats[0] : null } };
  }
  function vsAnsHolCount(q, now, cats) {
    const catText = cats.length ? cats.map(pchHolCatLabel).join(', ') : 'सभी विभागों';
    const list = vsHolScan(vsAddDays(now, 1), cats, 14).filter(h => h.o.y === now.y);
    return { title: 'बची छुट्टियाँ', lines: [now.y + ' में आज के बाद ' + catText + ' की <b>' + list.length + '</b> छुट्टियाँ बची हैं।'],
      more: list.slice(0, 15).map(h => '• ' + h.o.d + ' ' + MONTH_NAMES_HI[h.o.m] + ' — ' + h.name), understood: 'बची छुट्टियाँ · ' + catText, open: { kind: 'hol', o: now } };
  }

  function vsMuhurtLabels(q) { const p = VS_MUHURT_WORDS.filter(w => vsHasPart(q, w[1].map(vsNorm))).map(w => w[0]); return p.length ? p : PCH_MUHURT_LABELS; }
  function vsAnsMuhuratOn(q, o, now) {
    const labels = vsMuhurtLabels(q), list = PCH_MUHURT_DATES[o.y + '-' + pad2(o.m + 1)], label = vsDayLabel(o, now);
    if (!list) return { title: 'मुहूर्त', lines: ['इस तारीख की मुहूर्त सूची ऐप में अभी नहीं है (सूची दिसंबर 2027 तक है)।'], understood: 'मुहूर्त · ' + vsDateText(o, false) };
    const hit = labels.filter(l => { const r = list.filter(x => x.label === l)[0]; return r && r.days.indexOf(o.d) !== -1; });
    const unv = !hit.length && labels.length === 1 && list.some(x => x.label === labels[0] && x.unverified);
    const lines = [hit.length ? 'हाँ, ' + label + ' <b>' + hit.join(', ') + '</b> है।' : unv ? 'इस महीने के ' + labels[0] + ' की पुष्ट तिथियाँ ऐप में नहीं हैं। कृपया स्थानीय पंचांग या पंडित जी से पुष्टि करें।' : 'नहीं, ' + label + ' ' + (labels.length === 1 ? labels[0] : 'कोई मुहूर्त') + ' नहीं है।'];
    const more = [];
    if (!hit.length) { const nx = vsMuhuratNextOf(labels, vsAddDays(o, 1)); if (nx) more.push('अगला ' + (labels.length === 1 ? labels[0] : 'मुहूर्त') + ': ' + vsDateText(nx.o, nx.o.y !== now.y) + (labels.length > 1 ? ' (' + nx.labels.join(', ') + ')' : '') + '।'); }
    more.push('रोज़ का अभिजित मुहूर्त और शुभ चौघड़िया अलग से पूछ सकते हैं।');
    return { title: 'मुहूर्त', lines: lines, more: more, understood: (labels.length === 1 ? labels[0] : 'मुहूर्त') + ' · ' + vsDateText(o, false), open: { kind: 'muhurt', o: o, labels: hit.length ? hit : labels } };
  }
  function vsMuhuratNextOf(labels, from) {
    let y = from.y, m = from.m;
    for (let i = 0; i < 16; i++) {
      const list = PCH_MUHURT_DATES[y + '-' + pad2(m + 1)];
      if (list) {
        const days = {};
        labels.forEach(l => { const r = list.filter(x => x.label === l)[0]; if (r) r.days.forEach(d => { if (Date.UTC(y, m, d) >= Date.UTC(from.y, from.m, from.d)) (days[d] = days[d] || []).push(l); }); });
        const ds = Object.keys(days).map(Number).sort((a, b) => a - b);
        if (ds.length) return { o: { y: y, m: m, d: ds[0] }, labels: days[ds[0]] };
      }
      m++; if (m > 11) { m = 0; y++; }
    }
    return null;
  }
  function vsAnsMuhuratNext(q, now) {
    const labels = vsMuhurtLabels(q), nx = vsMuhuratNextOf(labels, now);
    const what = labels.length === 1 ? labels[0] : 'मुहूर्त';
    if (!nx) return { title: what, lines: ['आगे का ' + what + ' ऐप की सूची में नहीं है (सूची दिसंबर 2027 तक है)।'], understood: 'अगला ' + what };
    return { title: what, lines: ['अगला ' + what + ': <b>' + vsDateText(nx.o, nx.o.y !== now.y) + '</b> (' + vsDaysAway(nx.o, now) + ')' + (labels.length > 1 ? ' — ' + nx.labels.join(', ') : '') + '।'],
      understood: 'अगला ' + what, open: { kind: 'muhurt', o: nx.o, labels: nx.labels } };
  }
  function vsAnsMuhuratMonth(q, dt, now) {
    const labels = vsMuhurtLabels(q);
    const y = dt.m !== null ? dt.y : now.y, m = dt.m !== null ? dt.m : now.m, list = PCH_MUHURT_DATES[y + '-' + pad2(m + 1)];
    if (!list) return { title: 'मुहूर्त', lines: ['इस महीने की मुहूर्त तिथियाँ ऐप में अभी नहीं हैं (सूची दिसंबर 2027 तक है)।'], understood: 'मुहूर्त · ' + MONTH_NAMES_HI[m] + ' ' + y };
    const cur = y === now.y && m === now.m, lines = [];
    labels.forEach(l => {
      const r = list.filter(x => x.label === l)[0], days = r ? r.days.filter(d => !cur || d >= now.d) : [];
      lines.push('<b>' + l + '</b>: ' + (days.length ? days.join(', ') + ' ' + MONTH_NAMES_HI[m] : (r && r.unverified ? 'इस महीने की पुष्ट तिथियाँ उपलब्ध नहीं' : cur ? 'इस महीने अब नहीं' : 'इस महीने नहीं')) + '।');
    });
    return { title: MONTH_NAMES_HI[m] + ' ' + y + ' · मुहूर्त', lines: lines, speak: MONTH_NAMES_HI[m] + ' के मुहूर्त स्क्रीन पर दिखाए गए हैं।', more: cur ? ['बीत चुकी तारीखें छोड़ दी गई हैं।'] : [],
      understood: 'मुहूर्त सूची · ' + MONTH_NAMES_HI[m] + ' ' + y, open: { kind: 'muhurt', o: { y: y, m: m, d: null }, labels: labels } };
  }

  function vsEventsOn(o) { return pchVratMonthEvents(o.y, o.m).filter(e => e.dateObj.getUTCDate() === o.d); }
  function vsAnsFestOn(o, now, qt) {
    const ev = vsEventsOn(o), label = vsDayLabel(o, now);
    if (ev.length) return { title: label, lines: [(qt.yn ? 'हाँ, ' : '') + label + ': <b>' + ev.map(e => e.label).join(', ') + '</b>।'], understood: 'व्रत-त्योहार · ' + vsDateText(o, false), open: { kind: 'vrat', o: o } };
    let nx = null, d = vsAddDays(o, 1);
    for (let i = 0; i < 60 && !nx; i++) { const e = vsEventsOn(d); if (e.length) nx = { o: d, ev: e }; d = vsAddDays(d, 1); }
    return { title: label, lines: ['नहीं, ' + label + ' कोई व्रत-त्योहार नहीं है।' + (nx ? ' अगला: <b>' + nx.ev[0].label + '</b> — ' + vsDateText(nx.o, nx.o.y !== now.y) + '।' : '')], understood: 'व्रत-त्योहार · ' + vsDateText(o, false), open: { kind: 'vrat', o: nx ? nx.o : o } };
  }
  function vsAnsFestMonth(dt, now) {
    const y = dt.m !== null ? dt.y : now.y, m = dt.m !== null ? dt.m : now.m, cur = y === now.y && m === now.m;
    const ev = pchVratMonthEvents(y, m).filter(e => !cur || e.dateObj.getUTCDate() >= now.d);
    const rows = ev.map(e => '• <b>' + e.dateObj.getUTCDate() + ' ' + MONTH_NAMES_HI[m] + '</b> — ' + e.label);
    return { title: MONTH_NAMES_HI[m] + ' ' + y + ' · व्रत-त्योहार', lines: rows.length ? rows.slice(0, 12) : ['इस महीने आगे कोई व्रत-त्योहार नहीं है।'], more: rows.slice(12),
      speak: MONTH_NAMES_HI[m] + ' में ' + (cur ? 'आगे ' : '') + rows.length + ' व्रत-त्योहार हैं, सूची स्क्रीन पर है।', understood: 'व्रत-त्योहार सूची · ' + MONTH_NAMES_HI[m] + ' ' + y, open: { kind: 'vrat', o: { y: y, m: m, d: 1 } } };
  }
  function vsAnsFestNext(now) {
    let d = vsAddDays(now, 1);
    for (let i = 0; i < 60; i++) { const e = vsEventsOn(d); if (e.length) return { title: 'अगला व्रत-त्योहार', lines: ['अगला व्रत-त्योहार: <b>' + e.map(x => x.label).join(', ') + '</b> — ' + vsDateText(d, d.y !== now.y) + ' (' + vsDaysAway(d, now) + ')।'], understood: 'अगला व्रत-त्योहार', open: { kind: 'vrat', o: d } }; d = vsAddDays(d, 1); }
    return { title: 'अगला व्रत-त्योहार', lines: ['अगले 60 दिनों में कोई व्रत-त्योहार नहीं मिला।'], understood: 'अगला व्रत-त्योहार' };
  }

  const VS_EXPLAIN = [
    [['रवि पुष्य'], 'रवि पुष्य योग', 'रविवार के दिन पुष्य नक्षत्र होने पर बनता है। नए कार्यों की शुरुआत और खरीदारी (सोना-चाँदी, आभूषण, संपत्ति, वाहन) के लिए बहुत शुभ माना जाता है। पुष्य नक्षत्र में विवाह वर्जित माना जाता है।'],
    [['गुरु पुष्य'], 'गुरु पुष्य योग', 'गुरुवार के दिन पुष्य नक्षत्र होने पर बनता है। सोना-चाँदी व आभूषण की खरीदारी, निवेश, नए व्यापार व पढ़ाई की शुरुआत और पूजा-पाठ के लिए शुभ माना जाता है। विवाह के लिए यह दिन नहीं लिया जाता।'],
    [['पुष्य'], 'पुष्य नक्षत्र', '27 नक्षत्रों में आठवाँ नक्षत्र, जिसे नक्षत्रों का राजा माना जाता है। रविवार को पड़े तो रवि पुष्य योग और गुरुवार को पड़े तो गुरु पुष्य योग बनता है।'],
    [['खरमास'], 'खरमास', 'जब सूर्य धनु या मीन राशि में होता है (लगभग एक-एक महीना), उसे खरमास कहते हैं। इस दौरान विवाह, गृह प्रवेश जैसे मांगलिक कार्य नहीं किए जाते; पूजा-पाठ और दान शुभ माने जाते हैं।'],
    [['अधिक मास'], 'अधिक मास', 'चंद्र वर्ष को सौर वर्ष से मिलाने के लिए लगभग हर 32–33 महीने में जुड़ने वाला अतिरिक्त हिंदू महीना। इसे मलमास या पुरुषोत्तम मास भी कहते हैं; इसमें मांगलिक कार्य नहीं किए जाते।'],
    [['चंद्र दर्शन'], 'चंद्र दर्शन', 'अमावस्या के बाद पहली बार चाँद दिखने को चंद्र दर्शन कहते हैं। ऐप के चंद्र दर्शन पेज पर आज चाँद कब और कितना दिखेगा, इसका अनुमान मिलता है।'],
    [['चौघडिया'], 'चौघड़िया', 'दिन (सूर्योदय से सूर्यास्त) और रात को आठ-आठ भागों में बाँटकर शुभ-अशुभ समय देखने की पद्धति। अमृत, शुभ, लाभ शुभ; चर सामान्य; रोग, काल, उद्वेग अशुभ माने जाते हैं।'],
    [['होरा और मुहूर्त', 'होरा मुहूर्त'], 'होरा और मुहूर्त', 'होरा एक समय में केवल एक ग्रह का प्रभाव बताती है और रोज़ के कामों के लिए देखी जाती है। मुहूर्त में तिथि, वार, नक्षत्र, योग, करण, लग्न सब देखे जाते हैं — विवाह, गृह प्रवेश जैसे संस्कारों के लिए मुहूर्त ही देखा जाता है।'],
    [['होरा'], 'होरा', 'सूर्योदय से अगले सूर्योदय तक के समय के 24 भाग, हर भाग एक ग्रह का। पहली होरा उस दिन के वार-स्वामी की होती है, फिर क्रम: सूर्य → शुक्र → बुध → चंद्र → शनि → गुरु → मंगल।'],
    [['राहु काल', 'राहु'], 'राहु काल', 'सूर्योदय से सूर्यास्त तक के दिन को आठ बराबर भागों में बाँटने पर, वार के अनुसार एक भाग राहु काल होता है (लगभग डेढ़ घंटा)। इसमें नए शुभ कार्य शुरू नहीं किए जाते।'],
    [['यमगंड'], 'यमगंड', 'राहु काल की तरह दिन के आठ भागों में से वार के अनुसार एक भाग। इसे भी नए शुभ कार्यों के लिए अशुभ माना जाता है।'],
    [['गुलिक'], 'गुलिक काल', 'दिन के आठ भागों में से वार के अनुसार एक भाग, जो शनि-पुत्र गुलिक का माना जाता है। इस ऐप में इसे अशुभ समय में गिना गया है।'],
    [['अभिजित', 'अभिजीत'], 'अभिजित मुहूर्त', 'दिन के बीच (स्थानीय दोपहर) के आसपास का लगभग 48 मिनट का समय, जिसे दिन का सबसे शुभ समय माना जाता है। बुधवार को इसे शुभ नहीं माना जाता।'],
    [['ब्रह्म'], 'ब्रह्म मुहूर्त', 'सूर्योदय से लगभग डेढ़ घंटा पहले शुरू होने वाला 48 मिनट का समय। ध्यान, पूजा और पढ़ाई के लिए श्रेष्ठ माना जाता है।'],
    [['भद्रा'], 'भद्रा', 'विष्टि करण का समय। इसमें विवाह, गृह प्रवेश जैसे शुभ कार्य नहीं किए जाते।'],
    [['पंचक'], 'पंचक', 'जब चंद्रमा कुंभ और मीन राशि में रहता है (धनिष्ठा के उत्तरार्ध से रेवती नक्षत्र तक, लगभग पाँच दिन)। परंपरा में इन दिनों कुछ कार्य टाले जाते हैं।'],
    [['विंचुडो'], 'विंचुडो', 'जब चंद्रमा वृश्चिक राशि में रहता है (लगभग सवा दो दिन)। गुजरात-राजस्थान की परंपरा में इस समय शुभ कार्य टाले जाते हैं।'],
    [['चंद्रबल'], 'चंद्रबल', 'आपकी जन्म राशि से उस समय की चंद्र राशि कितने भाव पर है — 1, 3, 6, 7, 10, 11वाँ भाव शुभ माना जाता है।'],
    [['ताराबल'], 'ताराबल', 'आपके जन्म नक्षत्र से उस समय के नक्षत्र की गिनती से बनी 9 तारा — संपत, क्षेम, साधक, मित्र, परम मित्र शुभ मानी जाती हैं।'],
    [['दिशा शूल'], 'दिशा शूल', 'वार के अनुसार वह दिशा, जिसमें उस दिन यात्रा टालना ठीक माना जाता है।'],
    [['नक्षत्र'], 'नक्षत्र', 'आकाश के 27 बराबर भाग (हर भाग 13°20′)। चंद्रमा जिस भाग में होता है, वही उस समय का नक्षत्र है।'],
    [['तिथि'], 'तिथि', 'चंद्रमा और सूर्य के बीच हर 12° का अंतर एक तिथि है। एक मास में 30 तिथियाँ होती हैं — शुक्ल पक्ष में 15, कृष्ण पक्ष में 15।'],
    [['योग'], 'योग', 'सूर्य और चंद्रमा के देशांतर के जोड़ से बनने वाले 27 योग (हर एक 13°20′)।'],
    [['करण'], 'करण', 'तिथि का आधा भाग। कुल 11 करण होते हैं; विष्टि करण को भद्रा कहते हैं।'],
    [['पक्ष'], 'पक्ष', 'मास के दो भाग: अमावस्या के बाद से पूर्णिमा तक शुक्ल पक्ष, और पूर्णिमा के बाद से अमावस्या तक कृष्ण पक्ष।'],
    [['पूर्णिमांत'], 'पूर्णिमांत मास', 'वह गणना जिसमें मास पूर्णिमा पर पूरा होता है (उत्तर भारत)। अमांत गणना (गुजरात, महाराष्ट्र, दक्षिण भारत) में मास अमावस्या पर पूरा होता है।'],
    [['अयन', 'उत्तरायण', 'दक्षिणायन'], 'अयन', 'वर्ष के दो भाग: मकर संक्रांति से कर्क संक्रांति तक उत्तरायण, और कर्क संक्रांति से मकर संक्रांति तक दक्षिणायन।'],
    [['ऋतु'], 'ऋतु', 'वर्ष की छह ऋतुएँ: वसंत, ग्रीष्म, वर्षा, शरद, हेमंत और शिशिर — सूर्य की स्थिति के अनुसार लगभग दो-दो महीने की।'],
    [['संवत'], 'संवत', 'वर्ष गिनने की पद्धति। विक्रम संवत चैत्र शुक्ल प्रतिपदा से बदलता है; शक संवत उससे 135 वर्ष पीछे है।'],
    [['मुहूर्त'], 'मुहूर्त', 'किसी काम के लिए पंचांग (तिथि, वार, नक्षत्र, योग, करण) और ग्रह-स्थिति देखकर चुना गया शुभ समय या दिन।'],
    [['पंचांग'], 'पंचांग', 'हिंदू कैलेंडर, जिसके पाँच अंग हैं: तिथि, वार, नक्षत्र, योग और करण।']
  ].map(e => [e[0].map(vsNorm), e[1], e[2]]);
  function vsExplainTopic(q) { for (const e of VS_EXPLAIN) if (vsHasPart(q, e[0])) return e; return null; }

  const VS_APP_HELP = [
    [['शेयर', 'व्हाट्सएप', 'whatsapp'], 'WhatsApp पर शेयर', 'आज वाले कार्ड के नीचे “WhatsApp पर शेयर करें” दबाएँ। आज का पंचांग आपकी वर्तमान लोकेशन से बनता है, और साथ में आपकी फ़ोटो वाला पंचांग कार्ड जा सकता है। iPhone पर मैसेज अपने आप कॉपी होता है — WhatsApp में फ़ोटो के नीचे पेस्ट करें।', 'spShareWhatsApp', ''],
    [['इंस्टॉल', 'install', 'होम स्क्रीन'], 'ऐप इंस्टॉल', 'मेनू (⋮) में “Install App” दबाएँ (अगर दिखे)। iPhone पर Safari में Share (⬆) दबाकर “Add to Home Screen” चुनें।', 'toggleSettings', ''],
    [['प्राइवेसी', 'गोपनीयता', 'प्राइवेसी पॉलिसी'], 'Data & Privacy', 'आपका प्रोफ़ाइल, फ़ोटो और स्थान सिर्फ़ इसी फ़ोन में सेव रहता है। GPS की अनुमति और डेटा हटाने का विकल्प मेनू (⋮) → Account Settings में है।', 'showAccountSettings', ''],
    [['डिस्क्लेमर', 'नियम', 'शर्तें'], 'Disclaimer', 'पंचांग एक अनुमान है, जिसकी सटीकता आपकी लोकेशन और समय पर निर्भर करती है। पूरा Disclaimer मेनू (⋮) → About में है।', 'showAbout', ''],
    [['जन्म विवरण', 'जन्म कुंडली'], 'जन्म विवरण', 'मेनू (⋮) → प्रोफ़ाइल में जन्म तिथि, जन्म समय और जन्म स्थान भरें। इससे चंद्रबल और ताराबल दिखते हैं।', 'openProfilePage', ''],
    [['डार्क', 'थीम', 'रात वाला'], 'Dark Mode', 'मेनू (⋮) → App Settings → Dark Mode चालू करें।', 'showAppSettings', '#setting-dark-mode'],
    [['जीपीएस', 'gps'], 'GPS', 'Change दबाएँ → GPS चुनें → अनुमति वाला बॉक्स टिक करें → OK। अनुमति हटानी हो तो मेनू (⋮) → Account Settings।', 'pchOpenLocationSelector', '#lm-gps'],
    [['स्थान', 'लोकेशन', 'शहर', 'जगह'], 'स्थान बदलें', 'स्थान-समय वाले कार्ड में Change दबाएँ, फिर GPS चुनें या शहर खोजें, और OK दबाएँ।', 'pchOpenLocationSelector', '#lm-sec-loc'],
    [['प्रोफाइल', 'नाम', 'फोटो', 'जन्म तिथि', 'जन्म समय'], 'प्रोफ़ाइल', 'मेनू (⋮) → सबसे ऊपर प्रोफ़ाइल — नाम, फ़ोटो, जन्म तिथि, समय और स्थान भरें (चंद्रबल-ताराबल के लिए)।', 'openProfileModal', ''],
    [['डिलीट', 'डेटा', 'हटाना', 'मिटाना'], 'डेटा हटाएँ', 'मेनू (⋮) → Account Settings → Delete my data। आपका सारा डेटा सिर्फ़ इसी फ़ोन पर रहता है।', 'showAccountSettings', '.data-request-btn'],
    [['माइक', 'माइक्रोफोन'], 'माइक्रोफ़ोन', 'माइक दबाने पर अनुमति माँगी जाती है। अनुमति हटानी हो तो मेनू (⋮) → Account Settings।', 'showAccountSettings', '#setting-mic-consent'],
    [['किसने बनाया', 'डेवलपर', 'developer', 'कंपनी'], 'About', 'यह ऐप Trovato Communications Private Limited (ब्यावर, राजस्थान) ने बनाया है; संस्थापक: अभिषेक दाधीच।', 'showAbout', '#about-developer'],
    [['संपर्क', 'ईमेल', 'शिकायत', 'सुझाव', 'फोन नंबर'], 'संपर्क', 'ईमेल: trovatoindia@protonmail.com, शिकायत अधिकारी: अभिषेक दाधीच, 98286 63770। मेनू (⋮) → Contact Us में सुझाव भी भेज सकते हैं।', 'showContactUs', '.contact-email-card'],
    [['वर्जन', 'संस्करण'], 'App Version', '', 'showAbout', '#page-about .dev-email-line'],
    [['सेटिंग'], 'Settings', 'मेनू (⋮) में Account Settings और App Settings हैं।', 'showAppSettings', '']
  ].map(e => [e[0].map(vsNorm), e[1], e[2], e[3], e[4]]);
  function vsAppHelp(q) {
    for (const e of VS_APP_HELP) if (vsHasPart(q, e[0])) {
      const text = e[1] === 'App Version' ? 'ऐप का वर्जन: ' + (typeof SP_APP_VERSION !== 'undefined' ? SP_APP_VERSION : '') + (typeof SP_APP_RELEASE_DATE !== 'undefined' ? ', जारी: ' + SP_APP_RELEASE_DATE : '') + '।' : e[2];
      return { title: e[1], lines: [text], understood: 'ऐप की मदद · ' + e[1], open: { kind: 'page', fn: e[3], sel: e[4] }, openLabel: 'खोलें ›' };
    }
    return null;
  }
  const VS_HELP_LINES = ['आप तारीख, समय और जो जानना है वह पूछ सकते हैं, जैसे:', '• आज कौन सी तिथि है? • कल चंद्रोदय कितने बजे है?', '• अभी कौन सा चौघड़िया है? • आज राहु काल कब है?', '• आज पंचक है क्या? • अगली एकादशी कब है?', '• बैंक की अगली छुट्टी? • 15 तारीख को कोई मुहूर्त है?'];

  const VS_SUGG = [
    [['पुष्य', 'रवि', 'गुरु'], ['अगला रवि पुष्य योग कब है?', 'अगला गुरु पुष्य योग कब है?', 'पुष्य नक्षत्र कब है?']],
    [['खरमास', 'अधिक'], ['खरमास कब है?', 'अधिक मास क्या है?']], [['शेयर', 'व्हाट्सएप'], ['WhatsApp पर शेयर कैसे करें?']],
    [['दर्शन'], ['आज चंद्र दर्शन']], [['इंस्टॉल'], ['ऐप इंस्टॉल कैसे करें?']],
    [['पंचक'], ['आज पंचक है क्या?', 'अगला पंचक कब लगेगा?']], [['विंचुडो'], ['आज विंचुडो है क्या?']],
    [['चौघडिया'], ['अभी कौन सा चौघड़िया है?', 'आज का शुभ चौघड़िया']], [['होरा'], ['अभी कौन सी होरा है?', 'अगली गुरु होरा कब है?']],
    [['राहु', 'यमगंड', 'गुलिक', 'भद्रा', 'काल'], ['आज राहु काल कब है?', 'अभी शुभ समय है क्या?']], [['अभिजित', 'अभिजीत', 'ब्रह्म'], ['आज अभिजित मुहूर्त कब है?']],
    [['चंद्र', 'चंद्रोदय'], ['कल चंद्रोदय कितने बजे है?', 'चंद्रमा किस राशि में है?']], [['सूर्य', 'सूर्योदय', 'सूर्यास्त'], ['आज सूर्योदय कितने बजे है?', 'आज सूर्यास्त कब होगा?']],
    [['मुहूर्त', 'विवाह', 'गृह', 'प्रवेश', 'नींव', 'व्यापार', 'वाहन', 'संपत्ति', 'नामकरण', 'अन्नप्राशन', 'मुंडन'], ['अगला विवाह मुहूर्त कब है?', 'इस महीने के मुहूर्त']],
    [['छुट्टी', 'अवकाश', 'बैंक', 'कोर्ट', 'स्कूल', 'डाक', 'पोस्ट'], ['बैंक की अगली छुट्टी?', 'कल बैंक खुला है क्या?']],
    [['त्योहार', 'व्रत', 'पर्व'], ['आज कोई व्रत है क्या?', 'इस महीने के त्योहार']], [['एकादशी'], ['अगली एकादशी कब है?']], [['पूर्णिमा'], ['पूर्णिमा कब है?']],
    [['अमावस्या'], ['अमावस्या कब है?']], [['ग्रहण'], ['अगला ग्रहण कब है?']], [['राशि'], ['चंद्रमा किस राशि में है?', 'सूर्य किस राशि में है?']],
    [['तिथि'], ['आज की तिथि क्या है?']], [['नक्षत्र'], ['आज कौन सा नक्षत्र है?']], [['संवत'], ['विक्रम संवत कौन सा है?']],
    [['स्थान', 'लोकेशन', 'जीपीएस', 'gps'], ['स्थान कैसे बदलें?']], [['डार्क', 'थीम'], ['dark mode कैसे करें?']]
  ].map(e => [e[0].map(vsNorm), e[1]]);
  const VS_SUGG_DEFAULT = ['आज की तिथि क्या है?', 'अभी कौन सा चौघड़िया है?', 'आज पंचक है क्या?', 'अगली एकादशी कब है?'];
  function vsSuggest(raw) {
    let q = ''; try { q = vsNumbers(vsFix(vsFuzzy(vsFix(vsRoman(vsNorm(raw))), true))); } catch (e) { q = vsNorm(raw); }
    const out = [];
    VS_SUGG.forEach(e => { if (vsHasPart(q, e[0])) e[1].forEach(t => { if (out.indexOf(t) === -1) out.push(t); }); });
    VS_SUGG_DEFAULT.forEach(t => { if (out.length < 3 && out.indexOf(t) === -1) out.push(t); });
    return out.slice(0, 4);
  }

  async function vsAnswer(raw) {
    const card = await vsRoute(raw);
    if (card && !card.understood && card.title) card.understood = card.title;
    if (card && card.lines && card.lines.length > 3 && !card.speak) card.speak = card.lines.slice(0, 1).join(' ');
    return card;
  }
  async function vsRoute(raw) {
    const q0 = vsNorm(raw);
    const q = vsNumbers(vsFix(vsFuzzy(vsFix(vsRoman(q0)))));
    const now = vsNowLocal();
    const qt = vsQType(q, raw);
    const words = q.split(' ').filter(Boolean);
    const onlySmall = words.every(w => /^(ठीक|नमस्ते|धन्यवाद|मदद|जी|सर|आप|तुम|कैसे|हो|हैं|है|बहुत|आपका|ji|ok|बढिया|अच्छा)$/.test(w));
    if ((vsHas(q, ['नमस्ते', 'प्रणाम']) && onlySmall) || /^(राम राम|जय श्री कृष्ण|जय श्री राम|जय श्रीराम|राधे राधे|जय जिनेंद्र|नमस्कार|सत श्री अकाल|जय माता दी)( जी| सा| सा\.)?$/.test(q)) return { title: 'नमस्ते 🙏', lines: ['नमस्ते! मैं पंचांग से जुड़े सवालों के जवाब देता हूँ।'], more: VS_HELP_LINES, speak: 'नमस्ते! पंचांग से जुड़ा कोई भी सवाल पूछिए।', understood: 'अभिवादन' };
    if (vsHas(q, ['ठीक']) && words.length <= 2) return { title: '👍', lines: ['ठीक है! और कुछ पूछना हो तो बताइए।'], understood: 'ठीक है' };
    if (vsHas(q, ['धन्यवाद']) && onlySmall) return { title: '🙏', lines: ['आपका भी धन्यवाद! और कुछ पूछना हो तो बताइए।'], understood: 'धन्यवाद' };
    if ((vsHas(q, ['मदद']) && words.length <= 3) || /तुम क्या कर सकते|आप क्या कर सकते|क्या बता सकते|क्या पूछ सकते|कैसे पूछ|क्या क्या पूछ/.test(q)) return { title: 'क्या पूछ सकते हैं', lines: VS_HELP_LINES, speak: 'आप तिथि, नक्षत्र, चौघड़िया, होरा, राहु काल, पंचक, चंद्रोदय, त्योहार, मुहूर्त और छुट्टियों के बारे में पूछ सकते हैं।', understood: 'मदद' };
    if (PCH.lat === null || PCH.lon === null) return { title: 'स्थान', lines: ['पहले पंचांग का स्थान तय होने दें, फिर पूछें।'] };
    const dt = vsParseDate(q, now), tm = vsParseTime(q);
    const day = (dt.d && dt.m !== null && dt.y !== null) ? { y: dt.y, m: dt.m, d: dt.d } : { y: now.y, m: now.m, d: now.d };
    if (day.y < 1900 || day.y > 2100) return { title: 'तारीख', lines: ['1900 से 2100 के बीच की तारीख पूछें।'] };
    const has = l => vsHasPart(q, l);
    if (/(^|\s)वार(\s|$)/.test(q) && !has(['राहु', 'त्योहार', 'व्रत']) && vsHas(q, ['कौन', 'कौनसा', 'क्या', 'कौन सा']))
      return { title: vsDayLabel(day, now), lines: [vsDayLabel(day, now).split(' (')[0] + ' <b>' + WEEKDAY_NAMES[vsWeekday(day)] + '</b> है।'], understood: 'वार · ' + vsDateText(day, false) };
    if (has(['तारीख', 'दिनांक']) && vsHas(q, ['आज']) && vsHas(q, ['क्या', 'कौन', 'कौनसी', 'कौन सी']) && words.length <= 6) {
      const sn = vsPanchangAt(new Date());
      return { title: 'आज', lines: ['आज <b>' + vsDateText(now) + '</b> है।'], more: ['हिंदू तिथि: ' + sn.paksha + ' ' + sn.tithi + ', ' + sn.masa + ' मास (पूर्णिमांत)।'], understood: 'आज की तारीख', open: { kind: 'day', o: now } };
    }
    if (/कितने बजे (है|हैं|हुए)|टाइम क्या|समय क्या हुआ|समय क्या है/.test(q) && words.length <= 5 && !has(['राहु', 'सूर्य', 'चंद्र', 'चौघडिया', 'होरा', 'काल', 'मुहूर्त']))
      return { title: 'समय', lines: ['अभी <b>' + fmtTime(new Date(), vsTz()) + '</b> बजे हैं (' + (PCH.name === LM_GPS_NAME ? (PCH.place || 'आपका स्थान') : PCH.name) + ' का समय)।'], understood: 'अभी का समय' };
    if (qt.explain) { const e = vsExplainTopic(q); if (e) return { title: e[1] + ' क्या है', lines: [e[2]], understood: 'व्याख्या · ' + e[1] }; }
    if (qt.howto || has(['थीम', 'जीपीएस', 'gps', 'शेयर', 'व्हाट्सएप', 'whatsapp', 'इंस्टॉल', 'प्राइवेसी', 'गोपनीयता', 'डिस्क्लेमर', 'नियम', 'शर्तें', 'जन्म विवरण', 'बदलें', 'बदलना', 'बदलू', 'चालू', 'वर्जन', 'संपर्क', 'डिलीट', 'सेटिंग', 'प्रोफाइल', 'डार्क', 'किसने बनाया', 'डेवलपर', 'developer'])) {
      const a = vsAppHelp(q); if (a && !has(['राहु', 'चौघडिया', 'होरा']) && !(has(['तिथि']) && !has(['जन्म']))) return a;
    }
    const holCats = vsHolCats(q);
    const holWord = has(['छुट्टी', 'अवकाश', 'holiday', 'बंद रहेगा', 'बंद रहेंगे', 'बंद है', 'बंद रहेगी', 'बंद रहता'])
      || (holCats.length && vsHas(q, ['खुला', 'खुली', 'खुले', 'खुलेगा', 'खुलेंगे', 'खुलेगी', 'बंद']));
    if (holWord) {
      if (dt.d || dt.rel !== undefined || dt.weekday) return vsAnsHolOpen(q, day, now, holCats);
      if (vsHas(q, ['कितनी', 'कितने']) && vsHasPart(q, ['बची', 'बाकी', 'शेष', 'रह गई', 'बचे'])) return vsAnsHolCount(q, now, holCats);
      if ((qt.next || (qt.when && dt.m === null)) && !qt.list) return vsAnsHolNext(q, now, holCats);
      return vsShort(vsAnsHolidays(q, dt, now), 99);
    }
    const muhWord = has(['मुहूर्त', 'muhurat']) && !has(['अभिजीत', 'अभिजित', 'ब्रह्म', 'ब्रम्ह']);
    const muhType = VS_MUHURT_WORDS.some(w => vsHasPart(q, w[1].map(vsNorm)));
    if ((muhWord || (muhType && (qt.when || qt.next || words.length <= 3 || has(['शुभ दिन', 'शुभ तारीख', 'मुहूर्त'])))) && !qt.explain) {
      if (dt.d) return vsAnsMuhuratOn(q, day, now);
      if (dt.yearOnly) {
        const labels = vsMuhurtLabels(q), lines = [];
        for (let mm = 0; mm < 12; mm++) {
          const list = PCH_MUHURT_DATES[dt.y + '-' + pad2(mm + 1)]; if (!list) continue;
          const days = {}; labels.forEach(l => { const r = list.filter(x => x.label === l)[0]; if (r) r.days.forEach(d => { if (Date.UTC(dt.y, mm, d) >= Date.UTC(now.y, now.m, now.d)) days[d] = 1; }); });
          const ds = Object.keys(days).map(Number).sort((a, b) => a - b);
          if (ds.length) lines.push('<b>' + MONTH_NAMES_HI[mm] + '</b>: ' + ds.join(', '));
        }
        const what = labels.length === 1 ? labels[0] : 'मुहूर्त';
        return { title: what + ' ' + dt.y, lines: lines.length ? lines : [dt.y + ' के ' + what + ' ऐप की सूची में नहीं हैं (सूची दिसंबर 2027 तक है)।'], speak: dt.y + ' के ' + what + ' की तारीखें स्क्रीन पर हैं।', understood: what + ' · ' + dt.y };
      }
      if ((qt.next || qt.when) && dt.m === null) return vsAnsMuhuratNext(q, now);
      return vsAnsMuhuratMonth(q, dt, now);
    }
    // v4.1.6: पुष्य, खरमास, अधिक मास, चंद्र दर्शन
    if (has(['पुष्य']) && !qt.explain) {
      if (has(['नक्षत्र']) && !has(['योग', 'रवि', 'गुरु'])) return vsAnsPushyaNak();
      const near = t => words.some(w => w.length >= 2 && /[\u0900-\u097F]/.test(w) && vsEdit(vsKey(w), vsKey(t), 1) <= 1);
      const fq = (has(['रवि']) || near('रवि')) ? 'रवि पुष्य योग' : (has(['गुरु']) || near('गुरु')) ? 'गुरु पुष्य योग' : 'पुष्य योग';
      const f = vsAnswerFestivalSafe(fq, dt, now);
      if (f) return vsShort(f, 1);
    }
    if (has(['खरमास']) && !qt.explain) return vsAnsKharmas();
    if (has(['अधिक मास'])) { const e = vsExplainTopic('अधिक मास'); return { title: e[1], lines: [e[2]], understood: 'व्याख्या · ' + e[1] }; }
    if (has(['चंद्र दर्शन']) && !qt.explain) {
      const a = vsAnsMoon('rise', day, tm, now), b = vsAnsMoon('phase', day, tm, now);
      return { title: 'चंद्र दर्शन', lines: [a.lines[0], b.lines[0]], understood: 'चंद्र दर्शन · ' + vsDateText(day, false), open: { kind: 'page', fn: 'showMoonFull', sel: '' }, openLabel: 'चंद्र दर्शन देखें ›' };
    }
    if (has(['पंचक']) && !has(['भीष्म'])) return vsAnsMoonSpan('panchak', day, tm, now, qt);
    if (has(['विंचुडो', 'विंछुडो', 'विंचूडो'])) return vsAnsMoonSpan('vinchudo', day, tm, now, qt);
    if (has(['चंद्र']) && has(['कला', 'कितना', 'कितनी', 'प्रतिशत', 'आधा', 'प्रकाश'])) return vsAnsMoon('phase', day, tm, now);
    if (has(['चंद्रोदय', 'चंद्र उदय']) || (has(['चंद्र']) && has(['निकल', 'उगेग', 'उदय', 'दिखेग', 'उगता', 'उगेगा']))) return vsAnsMoon('rise', day, tm, now);
    if (has(['चंद्रास्त', 'चंद्र अस्त']) || (has(['चंद्र']) && has(['डूब', 'अस्त', 'छिप']))) return vsAnsMoon('set', day, tm, now);
    const sr = has(['सूर्योदय', 'सूर्य उदय']) || (has(['सूर्य']) && has(['निकल', 'उग', 'उदय'])), ss = has(['सूर्यास्त', 'सूर्य अस्त']) || (has(['सूर्य']) && has(['डूब', 'ढल', 'अस्त']));
    if (sr || ss) return vsAnsSun(sr && ss ? 'both' : sr ? 'rise' : 'set', day, now);
    if ((has(['शुभ समय', 'अशुभ समय', 'अच्छा समय', 'बुरा समय', 'शुभ मुहूर्त है', 'शुभ है क्या', 'दिन कैसा', 'दिन कैसे']) || /शुभ (है )?या (अशुभ|नहीं)|दिन (शुभ|अच्छा) है/.test(q)) && !has(['चौघडिया', 'होरा'])) return vsAnsGoodNow(day, tm, now);
    if (has(['चौघडिया', 'choghadiya', 'होरा', 'hora', 'होडा'])) {
      const isHora = !has(['चौघडिया', 'choghadiya']), c = await vsAnsChogh(q, day, tm, now, isHora);
      c.understood = (isHora ? 'होरा' : 'चौघड़िया') + ' · ' + vsDateText(day, false) + (tm ? ', ' + fmtTime(vsInstant(day, tm.h, tm.mi), vsTz()) : '');
      if (/^(दिन|रात) का/.test(c.lines[0] || '')) { c.speak = vsDayLabel(day, now) + ' का ' + (isHora ? 'होरा' : 'चौघड़िया') + ' स्क्रीन पर दिखाया गया है।'; return c; }
      return vsShort(c, 1);
    }
    const kaalWhich = has(['राहु', 'राहू', 'rahu']) ? 'rahu' : has(['यमगंड', 'यमघंट', 'यम गंड', 'यमगण्ड', 'यम काल']) ? 'yama' : has(['गुलिक']) ? 'gulika'
      : has(['अभिजीत', 'अभिजित']) ? 'abhijit' : has(['ब्रह्म', 'ब्रम्ह']) ? 'brahma' : has(['भद्रा']) ? 'bhadra' : null;
    if (kaalWhich) {
      const c = vsShort(await vsAnsKaal(q, day, kaalWhich), 1);
      c.open = { kind: 'home', o: day, tm: tm, sel: 'kaal:' + { rahu: 'राहु', yama: 'यमगंड', gulika: 'गुलिक', abhijit: 'अभिजित', brahma: 'ब्रह्म', bhadra: 'भद्रा' }[kaalWhich] };
      if ((qt.yn || vsHas(q, ['चल'])) && (vsSameDay(day, now) || tm) && kaalWhich !== 'bhadra') {
        const s = await vsSun(day), wd = vsWeekday(day), at = tm ? vsInstant(day, tm.h, tm.mi) : new Date();
        const w = kaalWhich === 'rahu' ? kaalWindow(s.sunrise, s.sunset, wd, RAHU_SLOT) : kaalWhich === 'yama' ? kaalWindow(s.sunrise, s.sunset, wd, YAMA_SLOT)
          : kaalWhich === 'gulika' ? kaalWindow(s.sunrise, s.sunset, wd, GULIKA_SLOT) : kaalWhich === 'abhijit' ? abhijitWindow(s.sunrise, s.sunset) : brahmaMuhurtWindow(s.sunrise);
        const nm = { rahu: 'राहु काल', yama: 'यमगंड', gulika: 'गुलिक काल', abhijit: 'अभिजित मुहूर्त', brahma: 'ब्रह्म मुहूर्त' }[kaalWhich], when = tm ? fmtTime(at, vsTz()) + ' पर' : 'अभी';
        c.lines = [at >= w.start && at < w.end ? 'हाँ, ' + when + ' ' + nm + ' चल रहा है — <b>' + vsT(w.end) + '</b> तक।'
          : 'नहीं, ' + when + ' ' + nm + ' नहीं है। आज का ' + nm + ': ' + vsSpan(w.start, w.end) + (at >= w.end ? ' (बीत चुका)' : '') + '।'];
      }
      return c;
    }
    if (has(['चंद्रबल'])) return vsAnsItem('chandrabal', q, day, tm, now);
    if (has(['ताराबल'])) return vsAnsItem('tarabal', q, day, tm, now);
    if (has(['राशि'])) {
      if (has(['सूर्य'])) return vsAnsItem('srashi', q, day, tm, now);
      return vsAnsItem('crashi', q, day, tm, now);
    }
    if (has(['ऋतु', 'मौसम'])) return vsAnsItem('ritu', q, day, tm, now);
    if (has(['अयन']) || (has(['उत्तरायण', 'दक्षिणायन']) && !qt.when)) return vsAnsItem('ayan', q, day, tm, now);
    if (has(['दिशा शूल', 'दिशा'])) return vsAnsItem('disha', q, day, tm, now);
    if (has(['संवत', 'कलियुग'])) return vsAnsItem('samvat', q, day, tm, now);
    const masaI = vsParseMasa(q), tIdx = vsParseTithi(q), paksha = vsParsePaksha(q);
    const asksWhen = qt.when || has(['तारीख', 'किस दिन']);
    if (masaI >= 0 && tIdx < 0 && (vsHas(q, ['महीना', 'महीने', 'मास', 'माह', 'month']) || has(['शुरू', 'कब से', 'लगेगा', 'लगेगी']))) return vsShort(vsAnsMasa(q, dt, now, masaI), 1);
    if (tIdx >= 0 && (masaI >= 0 || paksha) && (asksWhen || !dt.d)) return vsShort(vsAnsTithi(q, dt, now, tIdx, paksha, masaI), 1);
    const only = vsHas(q, ['तिथि']) && tIdx < 0 ? 'tithi' : vsHas(q, ['नक्षत्र']) ? 'nak' : vsHas(q, ['योग']) ? 'yoga' : vsHas(q, ['करण']) ? 'karana'
      : (vsHas(q, ['पक्ष']) && !has(['पितृ', 'श्राद्ध'])) ? 'paksha' : ((vsHas(q, ['महीना', 'महीने', 'मास', 'माह']) && has(['हिंदू', 'हिन्दू', 'चल', 'कौन'])) ? 'masa' : null);
    if (only && !(tIdx >= 0 && asksWhen && !dt.d)) {
      const festLeft = vsFestTokens(q).filter(w => VS_ELEMENT_WORDS.indexOf(w) === -1);
      if (!(festLeft.length && !dt.d && !tm)) return vsAnsElement(only, day, tm, now);
    }
    const festWord = has(['त्योहार', 'त्यौहार', 'व्रत', 'पर्व', 'उत्सव']);
    if (festWord && vsFestTokens(q).filter(w => VS_FEST_GENERIC.indexOf(w) === -1).length === 0) {
      if (qt.next) return vsAnsFestNext(now);
      if (dt.d || dt.rel !== undefined || dt.weekday) return vsAnsFestOn(day, now, qt);
      return vsAnsFestMonth(dt, now);
    }
    if (qt.yn && dt.d && (tIdx >= 0 || vsFestTokens(q).length)) {
      const evs = vsEventsOn(day), toks = vsFestTokens(q), dp = vsDayPanchang(day);
      const hit = evs.filter(e => toks.length && toks.every(t => vsFestTokens(e.label).join(' ').indexOf(t) !== -1))[0];
      const tHit = tIdx >= 0 && (dp.idx === tIdx || dp.idx === tIdx + 15 || (tIdx === 15 && dp.idx === 29));
      if (hit || tHit) return { title: vsDayLabel(day, now), lines: ['हाँ, ' + vsDayLabel(day, now) + ' <b>' + (hit ? hit.label : dp.paksha + ' ' + TITHI_NAMES[dp.idx]) + '</b> है।'], understood: 'व्रत-त्योहार · ' + vsDateText(day, false), open: { kind: 'vrat', o: day } };
      const nxt = vsAnswerFestivalSafe(q, { y: null, m: null, d: null }, now) || (tIdx >= 0 ? vsAnsTithi(q, { y: null, m: null, d: null }, now, tIdx, paksha, masaI) : null);
      return { title: vsDayLabel(day, now), lines: ['नहीं, ' + vsDayLabel(day, now) + ' नहीं है।' + (nxt ? ' अगली: ' + nxt.lines[0] : '')], understood: 'व्रत-त्योहार · ' + vsDateText(day, false), open: nxt && nxt.open };
    }
    if ((qt.list || has(['सारी', 'सारे', 'कितनी बार'])) && (dt.yearOnly || dt.m !== null) && !dt.d) {
      const toks = vsFestTokens(q).filter(w => VS_FEST_GENERIC.indexOf(w) === -1);
      if (toks.length) {
        const yy = dt.y || now.y, evs = vsYearEvents(yy).filter(e => (dt.m === null || e.dateObj.getUTCMonth() === dt.m) && vsSplitNames(e.label).some(n => toks.every(t => vsFestTokens(n).join(' ').indexOf(t) !== -1)));
        if (evs.length) return { title: toks.join(' ') + ' ' + yy, lines: evs.slice(0, 15).map(e => '• <b>' + e.dateObj.getUTCDate() + ' ' + MONTH_NAMES_HI[e.dateObj.getUTCMonth()] + '</b> — ' + vsSplitNames(e.label).filter(n => toks.every(t => vsFestTokens(n).join(' ').indexOf(t) !== -1))[0]),
          more: evs.slice(15).map(e => '• ' + e.dateObj.getUTCDate() + ' ' + MONTH_NAMES_HI[e.dateObj.getUTCMonth()] + ' — ' + e.label), speak: yy + ' में ' + evs.length + ' तारीखें मिलीं, सूची स्क्रीन पर है।', understood: 'सूची · ' + toks.join(' ') + ' · ' + yy };
      }
    }
    const fest = vsAnswerFestivalSafe(q, dt, now);
    if (fest) return vsShort(fest, 1);
    if (tIdx >= 0) return vsShort(vsAnsTithi(q, dt, now, tIdx, paksha, masaI), 1);
    if (dt.explicit && (dt.d || dt.rel !== undefined || dt.weekday) || has(['पंचांग'])) {
      const c = vsAnsDayPanchang(q, day, tm, now);
      c.understood = 'पूरा पंचांग · ' + vsDateText(day, false);
      c.lines.unshift((!has(['पंचांग']) && words.length > 3 ? 'पूरा सवाल समझ नहीं आया — ' : '') + vsDayLabel(day, now) + ' का पंचांग:');
      c.speak = c.lines.slice(0, 2).join(' ');
      return c;
    }
    return null;
  }
  const VS_ELEMENT_WORDS = ['तिथि', 'नक्षत्र', 'योग', 'करण', 'पक्ष', 'पंचांग', 'चल', 'रहा', 'रही', 'कौन', 'सा', 'हिंदू', 'हिन्दू', 'महीना', 'महीने', 'मास', 'माह', 'अभी', 'कोई', 'सूर्योदय', 'उस'].map(vsNorm);
  const VS_FEST_GENERIC = ['उत्सव', 'कोई', 'सूची', 'सभी', 'आज', 'कल', 'महीने', 'महीना', 'अगला', 'आने', 'कौन', 'सा', 'सी', 'हैं'].map(vsNorm);
  function vsAnswerFestivalSafe(q, dt, now) { try { return vsAnsFestival(q, dt, now); } catch (e) { return null; } }

  function vsSpeakText(card) {
    const tmp = document.createElement('div');
    tmp.innerHTML = (card.speak ? [card.speak] : card.lines).map(l => String(l).replace(/[।:\s]+$/, '')).join('। ');
    let s = tmp.textContent.replace(/•/g, '').replace(/\s*–\s*/g, ' से ').replace(/\s*—\s*/g, ', ');
    s = s.replace(/(\d{1,2}):(\d{2})\s*(AM|PM)/g, function (m, h, mi, ap) {
      h = +h; mi = +mi;
      const h24 = ap === 'PM' ? (h % 12) + 12 : h % 12;
      const part = h24 < 4 ? 'रात' : h24 < 12 ? 'सुबह' : h24 < 16 ? 'दोपहर' : h24 < 19 ? 'शाम' : 'रात';
      return part + ' ' + h + ' बजकर ' + mi + ' मिनट';
    }).replace(/बजकर 0 मिनट/g, 'बजे').replace(/ बजे पर /g, ' बजे ').replace(/\s*\(पूर्णिमांत\)/g, '').replace(/ · /g, ', ');
    return s.replace(/\s+/g, ' ').trim();
  }
  function vsSpeakOn() { try { return localStorage.getItem(VS_SPEAK_KEY) !== '0'; } catch (e) { return true; } }
  function vsSpeak(text) {
    if (!('speechSynthesis' in window) || !vsSpeakOn() || !text) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'hi-IN'; u.rate = 0.95;
      const v = window.speechSynthesis.getVoices().filter(x => /^hi/i.test(x.lang))[0];
      if (v) u.voice = v;
      window.speechSynthesis.speak(u);
    } catch (e) { }
  }
  function vsStopSpeaking() { try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) { } }

  const $ = id => document.getElementById(id);
  function vsEsc(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
  function vsStatus(t, cls) { const el = $('vs-status'); if (el) { el.textContent = t || ''; el.className = 'vs-status' + (cls ? ' ' + cls : ''); } }
  function vsRender(card, question) {
    const outer = $('vs-answer'), box = $('vs-ans-inner') || outer;
    if (!box) return;
    const wasShown = outer.classList.contains('is-shown');
    requestAnimationFrame(() => {
      vsShowExamples(false);
      outer.classList.add('is-shown');
      const c = box.firstElementChild;
      if (c && wasShown) { c.classList.remove('vs-card--in'); void c.offsetWidth; c.classList.add('vs-card--in'); }
      else if (c) c.classList.add('vs-card--in');
    });
    if (!card) {
      const sugg = vsSuggest(question);
      box.innerHTML = '<div class="vs-card vs-card--miss"><div class="vs-q">“' + vsEsc(question) + '”</div><div class="vs-line">माफ़ कीजिए, यह सवाल पूरा समझ नहीं आया। क्या आप इनमें से कुछ पूछना चाहते हैं?</div>'
        + '<div class="vs-sugg">' + sugg.map(t => '<button type="button" onclick="vsExample(this)">' + vsEsc(t) + '</button>').join('') + '</div></div>';
      VS.lastCard = null;
      VS.lastSpeech = 'माफ़ कीजिए, यह सवाल समझ नहीं आया। स्क्रीन पर कुछ सुझाव दिए गए हैं।';
      return;
    }
    const btn = card.open ? '<button type="button" class="vs-open" onclick="vsOpenResult()">' + (card.openLabel || { hol: 'अवकाश सूची में देखें ›', vrat: 'व्रत-त्योहार में देखें ›', full: 'संपूर्ण पंचांग में देखें ›', chogh: 'चौघड़िया में देखें ›', hora: 'होरा में देखें ›', muhurt: 'मुहूर्त कार्ड में देखें ›' }[card.open.kind] || 'पंचांग में देखें ›') + '</button>' : '';
    const more = card.more && card.more.length ? '<details class="vs-more"><summary>और जानकारी</summary>' + card.more.map(l => '<div class="vs-line">' + l + '</div>').join('') + '</details>' : '';
    box.innerHTML = '<div class="vs-card"><div class="vs-q">“' + vsEsc(question) + '”</div>'
      + (card.understood ? '<div class="vs-understood">समझा: ' + vsEsc(card.understood) + '</div>' : '')
      + card.lines.map(l => '<div class="vs-line">' + l + '</div>').join('') + more + btn + '</div>';
    VS.lastCard = card;
    VS.lastSpeech = vsSpeakText(card);
  }
  function vsShowExamples(on) {
    const el = $('vs-examples-block'); if (!el) return;
    el.classList.toggle('is-collapsed', !on);
    if (on) el.removeAttribute('inert'); else el.setAttribute('inert', '');
  }
  async function vsAsk(text) {
    text = String(text || '').trim();
    if (!text) return;
    const inp = $('vs-input'); if (inp) inp.value = text;
    const gen = ++VS.gen;
    vsStatus('जवाब निकाला जा रहा है…', 'is-busy');
    await new Promise(r => setTimeout(r, 30));
    let card = null;
    try { card = await vsAnswer(text); } catch (e) { card = null; }
    if (gen !== VS.gen) return;
    vsStatus('');
    vsRender(card, text);
    vsSpeak(VS.lastSpeech);
  }
  const VS_FULL_ITEM = { tithi: '#fpch-tithi', nak: '#fpch-nakshatra', yoga: '#fpch-yoga', karana: '#fpch-karana', paksha: '#fpch-paksha', masa: '#fpch-purnimant-masa',
    panchak: '#fpch-panchak', vinchudo: '#fpch-vinchudo', ritu: '#fpch-ritu', ayan: '#fpch-ayan', disha: '#fpch-disha-shool', crashi: '#fpch-chandra-rashi', srashi: '#fpch-surya-rashi',
    samvat: '#fpch-tatva-samvat', 'samvat-shaka': '#fpch-shaka-samvat', 'samvat-kali': '#fpch-kali-samvat', 'samvat-veer': '#fpch-veer-samvat', 'samvat-buddha': '#fpch-buddha-samvat',
    chandrabal: '#fpch-chandrabalam', tarabal: '#fpch-tarabalam' };
  function vsWhenSettled(fn) {
    const t0 = Date.now();
    (function wait() {
      const busy = (pchBusy && pchBusy.isActive()) || document.documentElement.classList.contains('sp-nav-anim');
      if (busy && Date.now() - t0 < 4000) { setTimeout(wait, 120); return; }
      setTimeout(fn, 180);
    })();
  }
  function vsFlash(el) {
    if (!el) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    try { el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' }); } catch (e) { el.scrollIntoView(); }
    el.classList.remove('sp-flash'); void el.offsetWidth; el.classList.add('sp-flash');
    clearTimeout(el._spFlashT); el._spFlashT = setTimeout(function () { el.classList.remove('sp-flash'); }, 2400);
  }
  function vsHomeFind(sel) {
    if (sel.indexOf('kaal:') === 0) {
      const name = sel.slice(5), items = document.querySelectorAll('#pch-muhurt-grid .pch-item');
      for (let i = 0; i < items.length; i++) { const l = items[i].querySelector('.pch-label'); if (l && l.textContent.indexOf(name) === 0) return items[i]; }
      return document.getElementById('pch-muhurt-grid');
    }
    const el = document.querySelector(sel);
    return el ? (el.closest('.pch-sunmoon-tile') || el.closest('.about-card') || el) : null;
  }
  function vsSetMoment(o, tm) {
    if (!tm && vsSameDay(o, vsNowLocal())) { if (PCH.customDateTime && window.pchResetToLiveDateTime) window.pchResetToLiveDateTime(); return; }
    lmApplyDateTime({ date: vsYmd(o), mode: tm ? 'custom' : 'sunrise', time: tm ? pad2(tm.h) + ':' + pad2(tm.mi) : '' });
  }
  window.vsOpenResult = function () {
    const c = VS.lastCard; if (!c || !c.open) return;
    const op = c.open;
    window.vsClose();
    if (op.kind === 'page') {
      if (typeof window[op.fn] === 'function') window[op.fn]();
      if (op.sel) vsWhenSettled(function () { const el = document.querySelector(op.sel); vsFlash(el && (el.closest('.about-card, .download-data-card, .contact-email-card, .lm-sec') || el)); });
      return;
    }
    const o = op.o, inRange = Date.UTC(o.y, o.m, o.d || 1) >= Date.UTC(new Date(pchCalMinUTC()).getUTCFullYear(), new Date(pchCalMinUTC()).getUTCMonth(), 1) && Date.UTC(o.y, o.m, o.d || 1) <= pchCalMaxUTC();
    if (!inRange) { pchToastPlain('यह तारीख पंचांग कैलेंडर की सीमा से बाहर है।'); return; }
    const dayFind = (page, d) => d ? page.querySelector('[data-day="' + d + '"]') : null;
    if (op.kind === 'hol') {
      window.showHolidaysFull(); pchHolMon.y = o.y; pchHolMon.m = o.m;
      if (op.cat && window.pchSetHolFilter) window.pchSetHolFilter(op.cat); else pchRenderHolidaysFull();
      setTimeout(function () { vsWhenSettled(function () { const pg = document.getElementById('page-holidays'); vsFlash(dayFind(pg, o.d) || document.getElementById('hol-full-list')); }); }, 1400);
      return;
    }
    if (op.kind === 'vrat') {
      window.showVratTyoharFull(); pchVratMon.y = o.y; pchVratMon.m = o.m; pchRenderVratTyoharFull();
      setTimeout(function () { vsWhenSettled(function () { const pg = document.getElementById('page-vrattyohar'); vsFlash(dayFind(pg, o.d) || document.getElementById('vrat-full-list')); }); }, 1400);
      return;
    }
    if (op.kind === 'muhurt') {
      if (!document.getElementById('page-panchang').offsetParent) window.showPanchang();
      vsWhenSettled(function () {
        const ym = o.y + '-' + pad2(o.m + 1);
        if (PCH_MUHURT_DATES[ym]) { pchMuhurtViewYm = ym; pchMuhurtDraw(); }
        let el = null; const want = op.labels && op.labels.length === 1 ? op.labels[0] : null;
        document.querySelectorAll('#pch-muhurt-dates-list .pch-mdate-row').forEach(function (row) {
          if (el) return;
          const lab = (row.querySelector('.pch-mdate-label') || {}).textContent || '';
          const hasDay = !o.d || [].some.call(row.querySelectorAll('.pch-mdate-day'), function (x) { return +x.textContent === o.d; });
          if ((want ? lab.trim() === want : true) && hasDay && (want || o.d)) el = row;
        });
        vsFlash(el || document.getElementById('pch-muhurt-card'));
      });
      return;
    }
    vsSetMoment(o, op.tm);
    if (op.kind === 'full') {
      vsWhenSettled(function () {
        window.showFullPanchang();
        vsWhenSettled(function () { const el = op.item && document.querySelector(VS_FULL_ITEM[op.item]); vsFlash(el ? el.closest('.pch-item') : document.getElementById('fpch-panchang-grid')); });
      });
      return;
    }
    if (op.kind === 'chogh' || op.kind === 'hora') {
      vsWhenSettled(function () {
        if (op.kind === 'hora') window.showHoraFull(); else window.showChoghadiyaFull();
        setTimeout(function () { vsWhenSettled(function () { vsFlash(document.querySelector(op.kind === 'hora' ? '#page-hora .pch-hora-row.is-live' : '#page-choghadiya .pch-chogh-row.is-live')); }); }, 1800);
      });
      return;
    }
    if (!document.getElementById('page-panchang').offsetParent) window.showPanchang();
    vsWhenSettled(function () { vsFlash(op.kind === 'home' && op.sel ? vsHomeFind(op.sel) : document.getElementById('pch-panchang-grid').closest('.about-card')); });
  };
  function pchToastPlain(msg) { vsStatus(msg, 'is-err'); }

  function vsRecognitionCtor() { return window.SpeechRecognition || window.webkitSpeechRecognition || null; }
  const VS_NO_REC_MSG = 'इस ब्राउज़र में आवाज़ पहचानने (Speech Recognition) की सुविधा नहीं है, इसलिए यहाँ बोलकर नहीं पूछा जा सकता। Chrome या Safari में ऐप खोलें, या अपना सवाल नीचे टाइप करें।';

  const VS_MIC_KEY = 'pch_voice_mic_consent_v1';
  function vsMicConsentOn() {
    if (VS.micConsentMem) return true;
    try { return localStorage.getItem(VS_MIC_KEY) === '1'; } catch (e) { return false; }
  }
  function vsMicConsentSet(on) {
    VS.micConsentMem = !!on;
    try { if (on) localStorage.setItem(VS_MIC_KEY, '1'); else localStorage.removeItem(VS_MIC_KEY); } catch (e) { }
  }
  function vsConsentShow(on) {
    VS.consentOpen = !!on;
    const cs = $('vs-consent'), ck = $('vs-consent-check');
    if (ck && on) ck.checked = false;
    if (on) { const g = $('vs-consent-grant'), ok = $('vs-consent-ok'); if (g) g.hidden = false; if (ok) ok.hidden = true; }
    if (cs) {
      cs.classList.toggle('is-open', !!on);
      cs.setAttribute('aria-hidden', on ? 'false' : 'true');
      if (on) cs.removeAttribute('inert'); else cs.setAttribute('inert', '');
    }
    const l = $('vs-mic-label'); if (l && !VS.listening) l.textContent = on ? 'अनुमति देकर फिर से दबाएँ' : 'बोलने के लिए दबाएँ';
  }
  function vsReplay(el, cls) {
    if (!el) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    setTimeout(function () { el.classList.remove(cls); }, 900);
  }
  window.pchMicConsentOn = vsMicConsentOn;
  document.addEventListener('change', function (e) {
    if (!e.target || e.target.id !== 'vs-consent-check' || !e.target.checked) return;
    vsMicConsentSet(true);
    const g = $('vs-consent-grant'), ok = $('vs-consent-ok'); if (g) g.hidden = true; if (ok) ok.hidden = false;
    const l = $('vs-mic-label'); if (l && !VS.listening) l.textContent = 'बोलने के लिए दबाएँ';
  });
  window.pchMicConsentGrant = async function () {
    if (!vsRecognitionCtor()) return { ok: false, msg: VS_NO_REC_MSG };
    const md = navigator.mediaDevices;
    if (md && md.getUserMedia) {
      try {
        const st = await md.getUserMedia({ audio: true });
        st.getTracks().forEach(function (t) { t.stop(); });
      } catch (e) {
        const n = e && e.name;
        return { ok: false, msg: (n === 'NotAllowedError' || n === 'SecurityError')
          ? 'माइक की अनुमति नहीं मिली। ब्राउज़र की सेटिंग में इस साइट के लिए माइक चालू करें, फिर दोबारा कोशिश करें।'
          : n === 'NotFoundError' ? 'इस डिवाइस में माइक नहीं मिला।' : 'माइक की अनुमति नहीं ली जा सकी। दोबारा कोशिश करें।' };
      }
    }
    vsMicConsentSet(true);
    vsConsentShow(false);
    return { ok: true };
  };
  window.pchMicConsentWithdraw = function () {
    if (VS.sess) vsFinish(VS.sess, false);
    vsSetMic(false);
    vsMicConsentSet(false);
  };
  function vsSetMic(on) {
    VS.listening = on;
    const b = $('vs-mic'); if (b) { b.classList.toggle('is-listening', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    const l = $('vs-mic-label'); if (l) l.textContent = on ? 'सुन रहा हूँ… बोलिए' : (VS.consentOpen && !vsMicConsentOn() ? 'अनुमति देकर फिर से दबाएँ' : 'बोलने के लिए दबाएँ');
  }
  const VS_SILENCE_MS = 1600, VS_FINAL_MS = 700, VS_NOSPEECH_MS = 8000, VS_MAX_MS = 15000, VS_FORCE_MS = 1200;
  function vsArm(sess, key, ms, fn) { clearTimeout(sess[key]); sess[key] = setTimeout(fn, ms); }
  function vsStopListening(sess) {
    sess = sess || VS.sess;
    if (!sess || sess.done || sess.stopping) return;
    sess.stopping = true;
    try { sess.rec.stop(); } catch (e) { }
    vsArm(sess, 'forceT', VS_FORCE_MS, function () { vsFinish(sess, true); });
  }
  function vsFinish(sess, ask) {
    if (!sess || sess.done) return;
    sess.done = true;
    ['silT', 'noT', 'maxT', 'forceT'].forEach(function (k) { clearTimeout(sess[k]); });
    const rec = sess.rec;
    rec.onresult = rec.onerror = rec.onend = rec.onspeechend = null;
    try { rec.abort(); } catch (e) { }
    if (VS.sess === sess) { VS.sess = null; VS.rec = null; vsSetMic(false); }
    if (!ask || sess.errored) return;
    const t = sess.text.trim();
    if (t) vsAsk(t);
    else vsStatus('कोई आवाज़ सुनाई नहीं दी। माइक दबाकर दोबारा बोलें।', 'is-err');
  }
  window.vsMicToggle = function () {
    const C = vsRecognitionCtor();
    if (!C) { vsStatus(VS_NO_REC_MSG, 'is-err'); return; }
    if (VS.sess && !VS.sess.done) {
      if (VS.sess.stopping) vsFinish(VS.sess, true); else vsStopListening(VS.sess);
      return;
    }
    if (!vsMicConsentOn()) {
      if (!VS.consentOpen) { vsConsentShow(true); vsStatus(''); return; }
      vsReplay(document.querySelector('#vs-consent .lm-consent-tick'), 'is-pulse');
      return;
    }
    if (document.body.classList.contains('pch-offline') || navigator.onLine === false) { vsStatus('आवाज़ पहचानने के लिए इंटरनेट चाहिए। आप सवाल टाइप भी कर सकते हैं।', 'is-err'); return; }
    vsStopSpeaking();
    VS.gen++;
    const rec = new C();
    rec.lang = 'hi-IN'; rec.interimResults = true; rec.maxAlternatives = 1; rec.continuous = false;
    const sess = { rec: rec, text: '', done: false, stopping: false, errored: false };
    rec.onresult = function (e) {
      if (sess.done) return;
      let fin = '', interim = '';
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i]; if (!r || !r[0]) continue;
        if (r.isFinal) fin += r[0].transcript; else interim += r[0].transcript;
      }
      const t = (fin + interim).replace(/\s+/g, ' ').trim();
      if (!t) return;
      sess.text = t;
      const inp = $('vs-input'); if (inp) inp.value = t;
      clearTimeout(sess.noT);
      vsArm(sess, 'silT', interim.trim() ? VS_SILENCE_MS : VS_FINAL_MS, function () { vsStopListening(sess); });
    };
    rec.onspeechend = function () { if (!sess.done) vsArm(sess, 'silT', 400, function () { vsStopListening(sess); }); };
    rec.onerror = function (e) {
      if (sess.done) return;
      const err = e && e.error;
      if (err === 'aborted') return;
      if (err === 'no-speech' && sess.text) return;
      const m = { 'not-allowed': 'माइक की अनुमति नहीं मिली। फ़ोन/ब्राउज़र की सेटिंग में इस साइट के लिए माइक चालू करें।', 'service-not-allowed': 'आवाज़ पहचानने की अनुमति नहीं मिली। iPhone पर Settings › Screen Time / Siri & Dictation में डिक्टेशन चालू होना चाहिए।',
        'no-speech': 'कोई आवाज़ सुनाई नहीं दी। माइक दबाकर दोबारा बोलें।', 'network': 'आवाज़ पहचानने के लिए इंटरनेट चाहिए।', 'audio-capture': 'माइक नहीं मिला या कोई दूसरा ऐप उसे इस्तेमाल कर रहा है।', 'language-not-supported': 'इस फ़ोन पर हिंदी आवाज़ पहचानने की सुविधा उपलब्ध नहीं है।' };
      sess.errored = true;
      vsStatus(m[err] || 'आवाज़ पहचानने में दिक्कत हुई। दोबारा कोशिश करें या टाइप करें।', 'is-err');
      vsFinish(sess, false);
    };
    rec.onend = function () { vsFinish(sess, true); };
    try {
      rec.start();
      VS.sess = sess; VS.rec = rec; vsSetMic(true); vsStatus('');
      vsArm(sess, 'noT', VS_NOSPEECH_MS, function () { vsStopListening(sess); });
      vsArm(sess, 'maxT', VS_MAX_MS, function () { vsStopListening(sess); });
    } catch (e) {
      sess.done = true; VS.sess = null; VS.rec = null; vsSetMic(false);
      vsStatus('माइक शुरू नहीं हो सका। दोबारा कोशिश करें।', 'is-err');
    }
  };
  window.vsSubmit = function (e) { if (e) e.preventDefault(); const inp = $('vs-input'); if (inp) { inp.blur(); vsAsk(inp.value); } return false; };
  window.vsExample = function (btn) { vsAsk(btn.textContent); };
  window.vsToggleSpeak = function (cb) {
    try { localStorage.setItem(VS_SPEAK_KEY, cb.checked ? '1' : '0'); } catch (e) { }
    if (!cb.checked) vsStopSpeaking(); else if (VS.lastSpeech) vsSpeak(VS.lastSpeech);
  };
  function vsFitViewport() {
    const sh = $('vs-sheet'), vv = window.visualViewport;
    if (!sh) return;
    if (!vv || !VS.open) { sh.style.top = ''; sh.style.height = ''; sh.style.bottom = ''; return; }
    sh.style.top = Math.round(vv.offsetTop) + 'px';
    sh.style.height = Math.round(vv.height) + 'px';
    sh.style.bottom = 'auto';
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', vsFitViewport);
    window.visualViewport.addEventListener('scroll', vsFitViewport);
  }
  function vsReset() {
    const ans = $('vs-answer'), inner = $('vs-ans-inner'), inp = $('vs-input');
    if (inner) inner.innerHTML = '';
    if (ans) ans.classList.remove('is-shown');
    if (inp) inp.value = '';
    vsStatus('');
    vsShowExamples(true);
  }
  window.vsOpen = function () {
    const sh = $('vs-sheet'); if (!sh || VS.open) return;
    if (document.body.classList.contains('pch-offline')) return;
    VS.open = true; sh.hidden = false;
    vsFitViewport();
    document.body.classList.add('vs-lock');
    const cb = $('vs-speak'); if (cb) cb.checked = vsSpeakOn();
    const mic = $('vs-mic-wrap'); if (mic) mic.hidden = false;
    vsStatus(''); vsConsentShow(false);
    vsReset();
    spModalOpened('vs-sheet', function () { window.vsClose(true); });
    requestAnimationFrame(() => sh.classList.add('is-in'));
  };
  window.vsClose = function (fromBack) {
    const sh = $('vs-sheet'); if (!sh || !VS.open) return;
    VS.open = false; VS.gen++;
    if (VS.sess) vsFinish(VS.sess, false);
    vsSetMic(false); vsStopSpeaking(); vsConsentShow(false);
    sh.classList.remove('is-in'); sh.hidden = true;
    spAnimOut(sh, 'sp-out', function () { if (!VS.open) vsReset(); });
    vsFitViewport();
    document.body.classList.remove('vs-lock');
    spModalClosed('vs-sheet');
  };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && VS.open) window.vsClose(); });
  if ('speechSynthesis' in window) { try { window.speechSynthesis.getVoices(); window.speechSynthesis.onvoiceschanged = function () { window.speechSynthesis.getVoices(); }; } catch (e) { } }
})();
