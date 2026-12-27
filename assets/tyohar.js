const PCH_SANKASHTI = {
  'कार्तिक': 'वक्रतुंड', 'मार्गशीर्ष': 'गणाधिप', 'पौष': 'अखुरथ', 'माघ': 'लंबोदर', 'फाल्गुन': 'द्विजप्रिय', 'चैत्र': 'भालचंद्र',
  'वैशाख': 'विकट', 'ज्येष्ठ': 'एकदंत', 'आषाढ़': 'कृष्णपिंगल', 'श्रावण': 'गजानन', 'भाद्रपद': 'हेरंब', 'आश्विन': 'विघ्नराज'
};
const PCH_ID_MASIK_SHIVRATRI = 'MASIK_SHIVRATRI', PCH_ID_MAHA_SHIVRATRI = 'MAHA_SHIVRATRI';
const PCH_SHIVRATRI_NAME = { MAHA_SHIVRATRI: 'महाशिवरात्रि', MASIK_SHIVRATRI: 'मासिक शिवरात्रि' };
const PCH_R = function (o) { return Object.assign({ nakshatra: null, yogaKarana: null, dosha: null, special: null, parana: null, lateTie: false, firstTouch: false, sep: false, generic: false, pri: 1 }, o); };
const PCH_FESTIVAL_RULES = [
  PCH_R({ id: 'DHANTERAS', name: 'धनतेरस', masa: 'कार्तिक', paksha: 'कृष्ण', tithi: 13, basis: 'pradosh', kaal: 'प्रदोष काल', vyapti: 'त्रयोदशी प्रदोष में', select: 'अधिक प्रदोष-व्याप्ति; बराबरी पर बाद का दिन', puja: 'प्रदोष ∩ तिथि', lateTie: true }),
  PCH_R({ id: 'NARAK_CHATURDASHI', name: 'नरक चतुर्दशी (छोटी दीपावली)', masa: 'कार्तिक', paksha: 'कृष्ण', tithi: 14, basis: 'arunodaya', kaal: 'अरुणोदय (सूर्योदय से 96 मिनट पहले)', vyapti: 'चतुर्दशी अरुणोदय पर (अभ्यंग स्नान)', special: 'चतुर्दशी अरुणोदय पर और अमावस्या सायं हो तो नरक चतुर्दशी व लक्ष्मी पूजा एक ही दिन', select: 'अरुणोदय-व्याप्ति; बराबरी पर बाद का दिन', puja: 'अरुणोदय → सूर्योदय ∩ तिथि', lateTie: true }),
  PCH_R({ id: 'DIWALI', name: 'दीपावली (अमावस्या)', masa: 'कार्तिक', paksha: 'कृष्ण', tithi: 15, basis: 'pradosh', kaal: 'प्रदोष काल', vyapti: 'अमावस्या प्रदोष में', select: 'अधिक प्रदोष-व्याप्ति; बराबरी पर बाद का दिन', puja: 'प्रदोष ∩ तिथि', lateTie: true }),
  PCH_R({ id: 'HOLIKA', name: 'होलिका दहन', masa: 'फाल्गुन', paksha: 'शुक्ल', tithi: 15, basis: 'pradosh', kaal: 'प्रदोष काल', vyapti: 'पूर्णिमा प्रदोष में', dosha: 'भद्रा — दहन भद्रा-मुख में नहीं', special: 'भद्रा पुच्छ / भद्रा समाप्ति के बाद दहन; आधार तिथि भद्रा से नहीं बदलती', select: 'अधिक प्रदोष-व्याप्ति', puja: 'pchHolikaBhadraShift' }),
  PCH_R({ id: 'JANMASHTAMI', name: 'श्री कृष्ण जन्माष्टमी', masa: 'भाद्रपद', paksha: 'कृष्ण', tithi: 8, basis: 'nishita', kaal: 'निशीथ काल', vyapti: 'अष्टमी मध्यरात्रि में', special: 'वैष्णव जन्माष्टमी: जिस दिन सूर्योदय पर अष्टमी हो', select: 'अधिक निशीथ-व्याप्ति', puja: 'निशीथ ±24 मिनट' }),
  PCH_R({ id: 'MAHASHIVRATRI', name: 'महाशिवरात्रि', masa: 'फाल्गुन', paksha: 'कृष्ण', tithi: 14, basis: 'nishita', kaal: 'निशीथ काल', vyapti: 'चतुर्दशी मध्यरात्रि में', select: 'अधिक निशीथ-व्याप्ति', puja: 'निशीथ ±24 मिनट' }),
  PCH_R({ id: 'KARVA_CHAUTH', name: 'करवा चौथ', masa: 'कार्तिक', paksha: 'कृष्ण', tithi: 4, basis: 'moonrise', kaal: 'चंद्रोदय', vyapti: 'चतुर्थी चंद्रोदय पर', select: 'चंद्रोदय पर तिथि वाला दिन', puja: 'चंद्रोदय क्षण' }),
  PCH_R({ id: 'RAM_NAVAMI', name: 'राम नवमी', masa: 'चैत्र', paksha: 'शुक्ल', tithi: 9, basis: 'madhyahna', kaal: 'मध्याह्न काल', vyapti: 'नवमी मध्याह्न में', select: 'अधिक मध्याह्न-व्याप्ति', puja: 'मध्याह्न ∩ तिथि' }),
  PCH_R({ id: 'RANG_PANCHAMI', name: 'रंग पंचमी', masa: 'चैत्र', paksha: 'कृष्ण', tithi: 5, basis: 'madhyahna', kaal: 'मध्याह्न काल', vyapti: 'पंचमी मध्याह्न में', select: 'अधिक मध्याह्न-व्याप्ति', puja: 'मध्याह्न ∩ तिथि' }),
  PCH_R({ id: 'AKSHAYA_TRITIYA', name: 'अक्षय तृतीया', masa: 'वैशाख', paksha: 'शुक्ल', tithi: 3, basis: 'purvahna', kaal: 'पूर्वाह्न काल (सूर्योदय → दोपहर)', vyapti: 'तृतीया पूर्वाह्न (दिन के पहले 2/5) में', special: 'तृतीया पहले दिन के पूर्वाह्न में हो तो पहला दिन, अन्यथा जिस दिन पूर्वाह्न में मिले', select: 'पूर्वाह्न में तिथि वाला पहला दिन', puja: 'सूर्योदय → मध्याह्न ∩ तिथि', firstTouch: true }),
  PCH_R({ id: 'GANESH_CHATURTHI', name: 'गणेश चतुर्थी', masa: 'भाद्रपद', paksha: 'शुक्ल', tithi: 4, basis: 'madhyahna', kaal: 'मध्याह्न काल', vyapti: 'चतुर्थी मध्याह्न में', special: 'मध्याह्न गणेश पूजा; चंद्र-दर्शन निषेध', select: 'अधिक मध्याह्न-व्याप्ति', puja: 'मध्याह्न ∩ तिथि' }),
  PCH_R({ id: 'VIJAYADASHAMI', name: 'विजयादशमी (दशहरा)', masa: 'आश्विन', paksha: 'शुक्ल', tithi: 10, basis: 'aparahna', kaal: 'अपराह्न काल', vyapti: 'दशमी अपराह्न में', select: 'अधिक अपराह्न-व्याप्ति', puja: 'अपराह्न ∩ तिथि' }),
  PCH_R({ id: 'RAKSHA_BANDHAN', name: 'रक्षाबंधन', masa: 'श्रावण', paksha: 'शुक्ल', tithi: 15, basis: 'udaya', kaal: 'अपराह्न (भद्रा रहित)', vyapti: 'पूर्णिमा सूर्योदय/अपराह्न पर', dosha: 'भद्रा (विष्टि करण) — राखी भद्रा में नहीं बाँधी जाती', special: 'भद्रा केवल राखी का समय बदलती है; आधार तिथि नहीं', select: 'सूर्योदय पर पूर्णिमा', puja: 'पूर्णिमा ∩ दिन − भद्रा; भद्रा पूरे दिन हो तो भद्रा के बाद प्रदोष' }),
  PCH_R({ id: 'अहोई', sep: true, name: 'अहोई अष्टमी', masa: 'कार्तिक', paksha: 'कृष्ण', tithi: 8, basis: 'pradosh', kaal: 'प्रदोष काल', vyapti: 'अष्टमी प्रदोष में', pri: 0, puja: 'प्रदोष ∩ तिथि' }),
  PCH_R({ id: 'गोवत्स', sep: true, name: 'गोवत्स द्वादशी', masa: 'कार्तिक', paksha: 'कृष्ण', tithi: 12, basis: 'pradosh', kaal: 'प्रदोष काल', vyapti: 'द्वादशी प्रदोष में', pri: 1, puja: 'प्रदोष ∩ तिथि' }),
  PCH_R({ id: 'परशुराम', sep: true, name: 'परशुराम जयंती', masa: 'वैशाख', paksha: 'शुक्ल', tithi: 3, basis: 'pradosh', kaal: 'प्रदोष काल', vyapti: 'तृतीया प्रदोष में', pri: 0, puja: 'प्रदोष ∩ तिथि' }),
  PCH_R({ id: 'नृसिंह', sep: true, name: 'नृसिंह जयंती', masa: 'वैशाख', paksha: 'शुक्ल', tithi: 14, basis: 'pradosh', kaal: 'प्रदोष काल (सायंकाल)', vyapti: 'चतुर्दशी प्रदोष/सायं में', pri: 0, puja: 'प्रदोष ∩ तिथि' }),
  PCH_R({ id: 'कालाष्टमी', sep: true, name: 'कालाष्टमी', masa: '*', paksha: 'कृष्ण', tithi: 8, basis: 'nishita', kaal: 'निशीथ काल', vyapti: 'अष्टमी मध्यरात्रि में', pri: 2, puja: 'निशीथ ±24 मिनट' }),
  PCH_R({ id: PCH_ID_MASIK_SHIVRATRI, sep: true, name: 'मासिक शिवरात्रि', masa: '*', paksha: 'कृष्ण', tithi: 14, basis: 'nishita', kaal: 'निशीथ काल', vyapti: 'चतुर्दशी मध्यरात्रि में', pri: 2, puja: 'निशीथ ±24 मिनट' }),
  PCH_R({ id: 'मासिक-दुर्गाष्टमी', sep: true, name: 'मासिक दुर्गाष्टमी', masa: '*', paksha: 'शुक्ल', tithi: 8, basis: 'udaya', kaal: 'सूर्योदय', vyapti: 'अष्टमी सूर्योदय पर', pri: 2 }),
  PCH_R({ id: 'काली-चौदस', sep: true, name: 'काली चौदस', masa: 'कार्तिक', paksha: 'कृष्ण', tithi: 14, basis: 'nishita', kaal: 'महानिशीथ काल', vyapti: 'चतुर्दशी मध्यरात्रि में', special: 'नरक चतुर्दशी / रूप चौदस से अलग; हनुमान पूजा इसी रात', select: 'अधिक निशीथ-व्याप्ति', pri: 1, puja: 'निशीथ ±24 मिनट' }),
  PCH_R({ id: 'कालभैरव', sep: true, name: 'कालभैरव जयंती', masa: 'मार्गशीर्ष', paksha: 'कृष्ण', tithi: 8, basis: 'pradosh', kaal: 'प्रदोष काल', vyapti: 'अष्टमी प्रदोष में', select: 'दोनों दिन प्रदोष में अष्टमी हो तो पहला दिन', pri: 0, puja: 'प्रदोष ∩ तिथि', firstTouch: true }),
  PCH_R({ id: 'शरद-कोजागरी', sep: true, name: 'शरद पूर्णिमा, कोजागरी पूजा', masa: 'आश्विन', paksha: 'शुक्ल', tithi: 15, basis: 'nishita', kaal: 'निशीथ काल (रात्रि)', vyapti: 'पूर्णिमा मध्यरात्रि में (कोजागर व्रत / खीर चाँदनी में)', special: 'वाल्मीकि जयंती / आश्विन पूर्णिमा (स्नान-दान) अलग — सूर्योदय आधारित, इसलिए अगले दिन भी हो सकती है', select: 'अधिक निशीथ-व्याप्ति', pri: 0, puja: 'निशीथ ±24 मिनट' }),
  PCH_R({ id: 'सर्वपितृ', sep: true, name: 'सर्वपितृ अमावस्या, महालया अमावस्या, बतुकम्मा प्रारंभ (तेलंगाना)', masa: 'आश्विन', paksha: 'कृष्ण', tithi: 15, basis: 'aparahna', kaal: 'अपराह्न काल (श्राद्ध)', vyapti: 'अमावस्या अपराह्न में', special: 'श्राद्ध: कुतुप / रौहिण मुहूर्त → अपराह्न', select: 'अधिक अपराह्न-व्याप्ति', pri: 0, puja: 'अपराह्न ∩ तिथि' }),
  PCH_R({ id: 'दर्श', sep: true, name: 'दर्श अमावस्या', masa: '*', paksha: 'कृष्ण', tithi: 15, basis: 'aparahna', kaal: 'अपराह्न काल (पितृ तर्पण)', vyapti: 'अमावस्या अपराह्न में', special: 'सूर्योदय-अमावस्या (स्नान/दान) से अलग दिन हो सकता है; दीपावली-अमावस्या अलग नियम से', select: 'अधिक अपराह्न-व्याप्ति', pri: 2, puja: 'अपराह्न ∩ तिथि', exclude: function (st) { return !!VRAT_TYOHAR_MAP[st.masa + '|कृष्ण|15']; } }),
  PCH_R({ id: 'EKADASHI', generic: true, name: 'एकादशी (सभी)', masa: '*', paksha: '*', tithi: 11, basis: 'udaya', kaal: 'सूर्योदय', vyapti: 'एकादशी सूर्योदय पर (स्मार्त: दोनों दिन हो तो पहला दिन)',
    dosha: 'दशमी वेध — अरुणोदय (सूर्योदय से 96 मिनट पहले) पर दशमी हो तो केवल सूचना; आधार तिथि नहीं बदलती',
    parana: 'अगले दिन सूर्योदय के बाद, द्वादशी में, हरि वासर (द्वादशी का पहला चौथाई) समाप्त होने पर; प्रातःकाल (दिन का पहला 1/5) में, न मिले तो मध्याह्न से पहले',
    params: { arunodayaMin: 96, hariVasaraFrac: 0.25, pratahFrac: 0.2, madhyahnaFrac: 0.4 } }),
  PCH_R({ id: 'PRADOSH_VRAT', generic: true, name: 'प्रदोष व्रत', masa: '*', paksha: '*', tithi: 13, basis: 'pradosh', kaal: 'प्रदोष काल', vyapti: 'त्रयोदशी प्रदोष में', puja: 'प्रदोष ∩ तिथि' }),
  PCH_R({ id: 'SANKASHTI', generic: true, name: 'संकष्टी चतुर्थी', masa: '*', paksha: 'कृष्ण', tithi: 4, basis: 'moonrise', kaal: 'चंद्रोदय', vyapti: 'चतुर्थी चंद्रोदय पर', puja: 'चंद्रोदय क्षण' }),
  PCH_R({ id: 'VINAYAKA', generic: true, name: 'विनायक चतुर्थी', masa: '*', paksha: 'शुक्ल', tithi: 4, basis: 'madhyahna', kaal: 'मध्याह्न काल', vyapti: 'चतुर्थी मध्याह्न में', puja: 'मध्याह्न ∩ तिथि' }),
  PCH_R({ id: 'SARASWATI_AVAHAN', generic: true, name: 'सरस्वती आवाहन (मूल नक्षत्र)', masa: 'आश्विन', paksha: 'शुक्ल', tithi: 0, basis: 'aparahna', kaal: 'अपराह्न काल', vyapti: 'आश्विन शुक्ल प्रतिपदा–दशमी में, अपराह्न में मूल नक्षत्र', nakshatra: 'मूल', special: 'नक्षत्र-आधारित: आवाहन मूल, पूजा पूर्वाषाढ़ा (अगला दिन)', select: 'अपराह्न में नक्षत्र वाला पहला दिन', puja: 'नक्षत्र का आरंभ–अंत' })
];
const PCH_VRAT_SEP = PCH_FESTIVAL_RULES.filter(function (r) { return r.sep; }).map(function (r) {
  return { id: r.id, label: r.name, rule: r.basis, pri: r.pri,
    test: function (st) { return (r.masa === '*' || st.masa === r.masa) && st.pakshaShort === r.paksha && st.tithiNum === r.tithi && (!r.exclude || !r.exclude(st)); } };
});
const PCH_EKADASHI_RULE = PCH_FESTIVAL_RULES.filter(function (r) { return r.id === 'EKADASHI'; })[0];
const PCH_VRAT_RULE_DYN = {};
const PCH_PRADOSH_WD = ['रवि', 'सोम', 'भौम', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
const PCH_SANKRANTI = [
  ['मेष', 'मेष संक्रांति, बैसाखी'], ['वृषभ', 'वृषभ संक्रांति'], ['मिथुन', 'मिथुन संक्रांति'], ['कर्क', 'कर्क संक्रांति'],
  ['सिंह', 'सिंह संक्रांति'], ['कन्या', 'कन्या संक्रांति, विश्वकर्मा पूजा'], ['तुला', 'तुला संक्रांति'], ['वृश्चिक', 'वृश्चिक संक्रांति'],
  ['धनु', 'धनु संक्रांति'], ['मकर', 'मकर संक्रांति (पोंगल, उत्तरायण, माघ बिहू), गंगासागर मेला'], ['कुंभ', 'कुंभ संक्रांति'], ['मीन', 'मीन संक्रांति']
];
const PCH_FIXED_DAYS = [
  [1, 12, 'स्वामी विवेकानंद जयंती, राष्ट्रीय युवा दिवस'], [1, 26, 'गणतंत्र दिवस'], [2, 19, 'छत्रपति शिवाजी महाराज जयंती'],
  [4, 14, 'डॉ. अंबेडकर जयंती'], [8, 15, 'स्वतंत्रता दिवस'], [10, 2, 'गांधी जयंती'], [12, 25, 'क्रिसमस']
];
function pchEclipseVisibleHere(ec, t, tz) {
  if (!PCH || PCH.lat == null || PCH.lon == null) return null;
  if (ec[1].indexOf('सूर्य') === 0) {
    const z = ec[2];
    if (!z) return null;
    const lon = ((PCH.lon + 180) % 360 + 360) % 360 - 180;
    if (lon < z[0] || lon > z[1] || PCH.lat < z[2] || PCH.lat > z[3]) return false;
    const l = new Date(t.getTime() + tz * 60000);
    const sr = pchApproxSunriseSetMin(l.getUTCFullYear(), l.getUTCMonth(), l.getUTCDate(), tz);
    const min = l.getUTCHours() * 60 + l.getUTCMinutes();
    return min >= sr.rise && min <= sr.set;
  }
  const j0 = julianDay(t);
  for (let k = -8; k <= 8; k++) if (moonAltitude(j0 + k * 15 / 1440, PCH.lat, PCH.lon) > 0) return true;
  return false;
}

function pchPanchangSnapshotAt(jd) {
  const { sun, moon } = sunMoonLongitudes(jd);
  const tithi = getTithi(sun, moon);
  const masa = getPurnimantMasa(jd, tithi.index);
  const pakshaShort = tithi.paksha.replace(' पक्ष', '');
  const tithiNum = (tithi.index % 15) + 1;
  return { sun, moon, tithi, masa, pakshaShort, tithiNum, jd };
}

function pchVratLabelFor(masa, pakshaShort, tithiNum) {
  const key = masa + '|' + pakshaShort + '|' + tithiNum;
  const base = VRAT_TYOHAR_MAP[key];
  const out = [];
  if (base) out.push(base);
  (PCH_VRAT_EXTRA[key] || []).forEach(function (x) { out.push(x); });
  if (tithiNum === 11 && !base) out.push('एकादशी (ग्यारस) व्रत');
  if (tithiNum === 15 && pakshaShort === 'शुक्ल' && !base) out.push(masa + ' पूर्णिमा');
  if (tithiNum === 15 && pakshaShort === 'कृष्ण' && !base) { out.push(masa + ' अमावस्या'); }
  if (tithiNum === 13) out.push('प्रदोष व्रत');
  if (tithiNum === 4 && pakshaShort === 'कृष्ण') out.push((PCH_SANKASHTI[masa] ? PCH_SANKASHTI[masa] + ' ' : '') + 'संकष्टी चतुर्थी');
  if (tithiNum === 4 && pakshaShort === 'शुक्ल' && masa !== 'भाद्रपद' && masa !== 'माघ') out.push('विनायक चतुर्थी');
  return out.length ? out.join(', ') : null;
}

function pchApproxSunriseSetMin(y, m, d, tz) {
  if (!PCH || PCH.lat === null || PCH.lon === null) return { rise: 360, set: 1080 };
  const jd = julianDay(new Date(Date.UTC(y, m, d, 12, 0, 0) - tz * 60000));
  const T = T_fromJD(jd);
  const L0 = norm360(280.46646 + 36000.76983 * T);
  const lam = sunLongitude(jd) * D2R, eps = 23.4393 * D2R;
  const ra = norm360(Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) * R2D);
  let eot = L0 - 0.0057183 - ra; eot = ((eot + 540) % 360) - 180;
  const dec = Math.asin(Math.sin(eps) * Math.sin(lam));
  const latr = PCH.lat * D2R;
  const cosH = (Math.sin(-0.833 * D2R) - Math.sin(latr) * Math.sin(dec)) / (Math.cos(latr) * Math.cos(dec));
  if (cosH > 1 || cosH < -1) return { rise: 360, set: 1080 };
  const H = Math.acos(cosH) * R2D;
  const noon = 720 - 4 * PCH.lon - 4 * eot + tz;
  return { rise: noon - 4 * H, set: noon + 4 * H };
}
function pchSankrantiCrossings(rashi, fromJD, toJD) {
  const found = [];
  let cur = fromJD;
  let prevR = getSuryaRashi(sunLongitude(cur), cur);
  while (cur < toJD) {
    const next = cur + 1;
    const curR = getSuryaRashi(sunLongitude(next), next);
    if (curR === rashi && prevR !== rashi) {
      let lo = cur, hi = next;
      for (let b = 0; b < 40; b++) {
        const mid = (lo + hi) / 2;
        if (getSuryaRashi(sunLongitude(mid), mid) === rashi) hi = mid; else lo = mid;
      }
      found.push(hi);
    }
    prevR = curR; cur = next;
  }
  return found;
}
function pchSankrantiObservedDay(jd, rashi, tz) {
  const loc = new Date(toDate(jd).getTime() + tz * 60000);
  const y = loc.getUTCFullYear(), m = loc.getUTCMonth(), d = loc.getUTCDate();
  const minOfDay = loc.getUTCHours() * 60 + loc.getUTCMinutes() + loc.getUTCSeconds() / 60;
  const sr = pchApproxSunriseSetMin(y, m, d, tz);
  let shift = 0;
  if (rashi === 'मकर' && minOfDay >= sr.set) shift = 1;
  else if (rashi === 'कर्क' && minOfDay < sr.rise) shift = -1;
  const dt = new Date(Date.UTC(y, m, d + shift));
  return { y: dt.getUTCFullYear(), m: dt.getUTCMonth(), d: dt.getUTCDate() };
}

const PCH_VRAT_RULE_BY_KEY = {};
const PCH_VRAT_LATE_TIE = {};
const PCH_VRAT_FIRST_TOUCH = {};
PCH_FESTIVAL_RULES.forEach(function (r) {
  if (r.firstTouch) PCH_VRAT_FIRST_TOUCH[r.sep ? r.id : r.masa + '|' + r.paksha + '|' + r.tithi] = 1;
  if (r.sep || r.generic || r.masa === '*') return;
  const k = r.masa + '|' + r.paksha + '|' + r.tithi;
  PCH_VRAT_RULE_BY_KEY[k] = r.basis;
  if (r.lateTie) PCH_VRAT_LATE_TIE[k] = 1;
});

function pchVratRuleFor(key, pakshaShort, tithiNum) {
  if (PCH_VRAT_RULE_DYN[key]) return PCH_VRAT_RULE_DYN[key];
  if (PCH_VRAT_RULE_BY_KEY[key]) return PCH_VRAT_RULE_BY_KEY[key];
  if (VRAT_TYOHAR_MAP[key]) return 'udaya';
  if (tithiNum === 13) return 'pradosh';
  if (tithiNum === 4) return pakshaShort === 'कृष्ण' ? 'moonrise' : 'madhyahna';
  return 'udaya';
}

function pchVishtiRunsBetween(jdFrom, jdTo) {
  const step = 10 / 1440, a = jdFrom - 14 / 24, b = jdTo + 14 / 24;
  const isV = function (jd) { return isVishtiKaranaIdx(karanaIndexAt(jd)); };
  const edge = function (outJD, inJD) {
    let lo = outJD, hi = inJD;
    const inState = isV(inJD);
    for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (isV(mid) === inState) hi = mid; else lo = mid; }
    return (lo + hi) / 2;
  };
  const runs = [];
  let prevJD = a, prevV = isV(a), start = prevV ? a : null;
  for (let jd = a + step; jd <= b + 1e-9; jd += step) {
    const v = isV(jd);
    if (v && !prevV) start = edge(prevJD, jd);
    if (!v && prevV) { runs.push({ start: start, end: edge(jd, prevJD) }); start = null; }
    prevJD = jd; prevV = v;
  }
  return runs.filter(function (r) { return r.end > jdFrom && r.start < jdTo; });
}

function pchHolikaBhadraShift(y, m, D, tz) {
  const sr = pchApproxSunriseSetMin(y, m, D, tz), sn = pchApproxSunriseSetMin(y, m, D + 1, tz);
  const jdAt = function (min) { return julianDay(new Date(Date.UTC(y, m, D) + (min - tz) * 60000)); };
  const pStart = jdAt(sr.set), pEnd = jdAt(sr.set + 144), midnight = jdAt((sr.set + 1440 + sn.rise) / 2);
  let run = null;
  pchVishtiRunsBetween(pStart, midnight + 0.2).forEach(function (r) {
    if (r.end > pStart && r.start < pEnd) run = r;
  });
  const KIND = 'दहन मुहूर्त';
  if (!run) return { shift: 0, plain: true, win: { kind: KIND, start: pStart, end: pEnd } };
  if (run.end <= midnight) {
    return { shift: 0, win: { kind: KIND + ' (भद्रा समाप्त होने पर)', start: run.end, end: run.end < pEnd ? pEnd : midnight } };
  }
  const len = run.end - run.start;
  const punchhaStart = run.start + 0.65 * len, punchhaEnd = run.start + 0.75 * len;
  if (punchhaEnd > pStart && punchhaStart < midnight) {
    return { shift: 0, win: { kind: KIND + ' (भद्रा पुच्छ)', start: Math.max(punchhaStart, pStart), end: Math.min(punchhaEnd, midnight) } };
  }
  return { shift: 0, clip: true, win: { kind: KIND + ' (प्रदोष, भद्रा मुख से बचें)', start: pStart, end: pEnd } };
}

function pchTithiSpanAround(jd) {
  const idx = tithiIndexAt(jd), step = 30 / 1440;
  const edge = function (inJD, outJD) {
    let lo = inJD, hi = outJD;
    for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (tithiIndexAt(mid) === idx) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  };
  let start = jd - 1, end = jd + 1, a = jd;
  for (let i = 0; i < 60; i++) { const n = a - step; if (tithiIndexAt(n) !== idx) { start = edge(a, n); break; } a = n; }
  a = jd;
  for (let i = 0; i < 60; i++) { const n = a + step; if (tithiIndexAt(n) !== idx) { end = edge(a, n); break; } a = n; }
  return { start: start, end: end };
}
function pchNakshatraSpanAround(jd) {
  const idx = nakshatraIndexAt(jd), step = 30 / 1440;
  const edge = function (inJD, outJD) {
    let lo = inJD, hi = outJD;
    for (let i = 0; i < 30; i++) { const mid = (lo + hi) / 2; if (nakshatraIndexAt(mid) === idx) lo = mid; else hi = mid; }
    return (lo + hi) / 2;
  };
  let start = jd - 1, end = jd + 1, a = jd;
  for (let i = 0; i < 90; i++) { const n = a - step; if (nakshatraIndexAt(n) !== idx) { start = edge(a, n); break; } a = n; }
  a = jd;
  for (let i = 0; i < 90; i++) { const n = a + step; if (nakshatraIndexAt(n) !== idx) { end = edge(a, n); break; } a = n; }
  return { start: start, end: end };
}

function pchRakhiWindow(span, riseJD, setJD, pradoshEndJD) {
  const t0 = Math.max(span.start, riseJD), t1 = Math.min(span.end, setJD);
  const runs = t1 > t0 ? pchVishtiRunsBetween(t0, t1).sort(function (a, b) { return a.start - b.start; }) : [];
  const free = []; let cur = t0;
  runs.forEach(function (r) { if (r.start > cur) free.push([cur, Math.min(r.start, t1)]); cur = Math.max(cur, r.end); });
  if (t1 > t0 && cur < t1) free.push([cur, t1]);
  const ok = free.filter(function (f) { return f[1] - f[0] > 10 / 1440; });
  if (ok.length) {
    let best = ok[0]; ok.forEach(function (f) { if (f[1] - f[0] >= best[1] - best[0]) best = f; });
    return { kind: runs.length ? 'राखी बाँधने का समय (भद्रा रहित)' : 'राखी बाँधने का समय', start: best[0], end: best[1] };
  }
  const bhEnd = runs.length ? runs[runs.length - 1].end : setJD;
  const p0 = Math.max(setJD, bhEnd), p1 = Math.min(span.end, pradoshEndJD);
  return p1 > p0 ? { kind: 'राखी (भद्रा के बाद प्रदोष)', start: p0, end: p1 } : null;
}

function pchAddEkadashiWindows(e, name, ref, civil, tz) {
  const P = (PCH_EKADASHI_RULE && PCH_EKADASHI_RULE.params) || { arunodayaMin: 96, hariVasaraFrac: 0.25, pratahFrac: 0.2, madhyahnaFrac: 0.4 };
  const y = civil.getUTCFullYear(), m = civil.getUTCMonth(), d = civil.getUTCDate();
  const jdAt = function (off, min) { return julianDay(new Date(Date.UTC(y, m, d + off) + (min - tz) * 60000)); };
  const sr0 = pchApproxSunriseSetMin(y, m, d, tz);
  const arun = jdAt(0, sr0.rise - P.arunodayaMin), rise0 = jdAt(0, sr0.rise);
  const di = tithiIndexAt(arun);
  if (tithiIndexAt(rise0) % 15 === 10 && (di === 9 || di === 24)) {
    e.windows.push({ name: name, kind: 'दशमी वेध (अरुणोदय पर दशमी — स्थानीय पंचांग से मिलान करें)', start: toDate(arun), end: toDate(rise0) });
  }
  const sp = pchTithiSpanAround(ref);
  let off = 1; const sr1 = pchApproxSunriseSetMin(y, m, d + 1, tz);
  if (sp.end > jdAt(1, sr1.rise)) off = 2;
  const srK = pchApproxSunriseSetMin(y, m, d + off, tz), riseK = jdAt(off, srK.rise), dayK = (srK.set - srK.rise) / 1440;
  const dw = pchTithiSpanAround(sp.end + 1 / 1440);
  const hv = dw.start + (dw.end - dw.start) * P.hariVasaraFrac;
  let start = Math.max(riseK, hv), kind = 'पारण समय';
  let end = Math.min(dw.end, riseK + dayK * (start <= riseK + dayK * P.pratahFrac ? P.pratahFrac : P.madhyahnaFrac));
  if (dw.end <= riseK) { kind = 'पारण (द्वादशी सूर्योदय से पहले समाप्त — स्थानीय पंचांग देखें)'; start = riseK; end = riseK + dayK * P.pratahFrac; }
  else if (end <= start) return;
  e.windows.push({ name: name, kind: kind, start: toDate(start), end: toDate(end) });
}

function pchVratWindowFor(h, y, m, baseDay, tz) {
  if (h.win) return h.win;
  if (h.ref === undefined) return null;
  const rule = pchVratRuleFor(h.key, h.snap.pakshaShort, h.snap.tithiNum);
  const D = baseDay + h.d;
  const sr = pchApproxSunriseSetMin(y, m, D, tz), sn = pchApproxSunriseSetMin(y, m, D + 1, tz);
  const jdAt = function (min) { return julianDay(new Date(Date.UTC(y, m, D) + (min - tz) * 60000)); };
  const span = pchTithiSpanAround(h.ref), day = sr.set - sr.rise;
  const clip = function (a, b, kind) {
    const st = Math.max(a, span.start), en = Math.min(b, span.end);
    return en > st ? { kind: kind, start: st, end: en } : null;
  };
  let w = null;
  if (h.key === 'श्रावण|शुक्ल|15') w = pchRakhiWindow(span, jdAt(sr.rise), jdAt(sr.set), jdAt(sr.set + 144));
  if (w) return w;
  if (rule === 'pradosh') w = clip(jdAt(sr.set), jdAt(sr.set + 144), 'प्रदोष काल');
  else if (rule === 'madhyahna') w = clip(jdAt(sr.rise + day * 0.4), jdAt(sr.rise + day * 0.6), 'मध्याह्न काल');
  else if (rule === 'purvahna') w = clip(jdAt(sr.rise), jdAt(sr.rise + day * 0.5), 'पूर्वाह्न काल');
  else if (rule === 'arunodaya') w = clip(jdAt(sr.rise - 96), jdAt(sr.rise), 'अरुणोदय काल (अभ्यंग स्नान)');
  else if (rule === 'aparahna') w = clip(jdAt(sr.rise + day * 0.6), jdAt(sr.rise + day * 0.8), 'अपराह्न काल');
  else if (rule === 'nishita') { const mid = (sr.set + 1440 + sn.rise) / 2; w = { kind: 'निशीथ काल', start: jdAt(mid - 24), end: jdAt(mid + 24) }; }
  else if (rule === 'moonrise') w = { kind: 'चंद्रोदय', start: h.ref, end: null };
  return w || { kind: 'तिथि', start: span.start, end: span.end };
}

function pchMoonriseLocalMin(y, m, d, tz) {
  if (!PCH || PCH.lat === null || PCH.lon === null) return null;
  const jdMid = julianDay(new Date(Date.UTC(y, m, d) - tz * 60000));
  const r = findMoonRiseSet(jdMid, PCH.lat, PCH.lon);
  return r && r.riseJD ? (r.riseJD - jdMid) * 1440 : null;
}

function pchVratTithiName(h) {
  if (h.snap && h.snap.tithi) return h.snap.tithi.name;
  const parts = String(h.key).split('|');
  return TITHI_NAMES[(parts[1] === 'कृष्ण' ? 15 : 0) + (+parts[2]) - 1] || '';
}

function pchTithiInfoAt(jd) {
  const sp = pchTithiSpanAround(jd), i = tithiIndexAt(jd);
  return { idx: i, name: TITHI_NAMES[i], start: toDate(sp.start), end: toDate(sp.end) };
}
function pchSunriseJDOn(civil, tz) {
  const sr = pchApproxSunriseSetMin(civil.getUTCFullYear(), civil.getUTCMonth(), civil.getUTCDate(), tz);
  return julianDay(new Date(civil.getTime() + (sr.rise - tz) * 60000));
}
function pchAddTithi(e, name, jd) {
  const t = pchTithiInfoAt(jd); t.of = name;
  (e.tithis = e.tithis || []).push(t);
}

function pchBuildVratTyoharList(daysAhead, startYMD) {
  const tz = (PCH && PCH.tzOffsetMin) || 330;
  const now = (PCH && PCH.customDateTime) || new Date();
  const localNow = new Date(now.getTime() + tz * 60000);
  const y = startYMD ? startYMD.y : localNow.getUTCFullYear(), m = startYMD ? startYMD.m : localNow.getUTCMonth(), baseDay = startYMD ? startYMD.d : localNow.getUTCDate();

  const byDate = {};

  const hits = {};
  const NO_FAINT = { purvahna: 1, arunodaya: 1 };
  const register = function (key, label, r, pri, d, snap, rule, weight, jd, noFaint, faint) {
    if (r !== rule && (noFaint || NO_FAINT[rule])) return;
    const w = (r === rule) ? weight : (faint || 0.01);
    const arr = hits[key] || (hits[key] = []);
    let h = null;
    for (let i = 0; i < arr.length; i++) if (arr[i].d === d) { h = arr[i]; break; }
    if (!h) { h = { d: d, score: 0, own: 0, snap: snap, label: label, key: key, pri: pri }; arr.push(h); }
    h.score += w;
    if (r === rule) h.own += w;
    if (h.refW === undefined || w > h.refW) { h.refW = w; h.ref = jd; }
  };
  const addHit = function (d, snap, rule, weight, jd, noFaint, faint) {
    const key = snap.masa + '|' + snap.pakshaShort + '|' + snap.tithiNum;
    const label = pchVratLabelFor(snap.masa, snap.pakshaShort, snap.tithiNum);
    if (label) register(key, label, pchVratRuleFor(key, snap.pakshaShort, snap.tithiNum), undefined, d, snap, rule, weight, jd, noFaint, faint);
    PCH_VRAT_SEP.forEach(function (sp) {
      if (!sp.test(snap)) return;
      const pk = sp.id + '#' + snap.masa;
      PCH_VRAT_RULE_DYN[pk] = sp.rule;
      register(pk, sp.label, sp.rule, sp.pri, d, snap, rule, weight, jd, noFaint, faint);
    });
  };
  const nakDays = [];
  const saraAv = [], saraPu = [];

  for (let d = -2; d <= daysAhead + 8; d++) {
    const D = baseDay + d;
    const sr = pchApproxSunriseSetMin(y, m, D, tz);
    const sn = pchApproxSunriseSetMin(y, m, D + 1, tz);
    const span = sr.set - sr.rise;
    const sample = function (rule, mins, weight, noFaint, faint) {
      mins.forEach(function (min) {
        const jd = julianDay(new Date(Date.UTC(y, m, D) + (min - tz) * 60000));
        addHit(d, pchPanchangSnapshotAt(jd), rule, weight, jd, noFaint, faint);
      });
    };

    sample('udaya', [sr.rise], 1);
    sample('udaya', [sr.rise + span * 0.5], 0.5);
    if (d >= 0 && d <= daysAhead) {
      const jdSr = julianDay(new Date(Date.UTC(y, m, D) + (sr.rise - tz) * 60000));
      const nk = nakshatraIndexAt(jdSr);
      if (nk === 7 || nk === 21) {
        const ri = suryaRashiIndexAt(jdSr), sn0 = pchPanchangSnapshotAt(jdSr), ti = tithiIndexAt(jdSr);
        if (nk === 7 && ri === 9 && ti >= 11 && ti <= 17) nakDays.push({ d: d, label: 'थाई पूसम', snap: sn0 });
        if (nk === 21 && ri === 4 && sn0.masa === 'भाद्रपद' && sn0.pakshaShort === 'शुक्ल') nakDays.push({ d: d, label: 'ओणम (थिरुवोणम)', snap: sn0 });
      }
    }
    if (d >= 0 && d <= daysAhead) {
      const jdAp = julianDay(new Date(Date.UTC(y, m, D) + (sr.rise + span * 0.7 - tz) * 60000));
      const nA = nakshatraIndexAt(jdAp);
      if (nA === 18 || nA === 19) {
        const sA = pchPanchangSnapshotAt(jdAp);
        if (sA.masa === 'आश्विन' && sA.pakshaShort === 'शुक्ल' && sA.tithiNum <= 10) (nA === 18 ? saraAv : saraPu).push({ d: d, snap: sA, jd: jdAp });
      }
    }
    sample('madhyahna', [sr.rise + span * 0.4, sr.rise + span * 0.45, sr.rise + span * 0.5, sr.rise + span * 0.55, sr.rise + span * 0.6], 0.6);
    sample('aparahna', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map(function (i) { return sr.rise + span * (0.6 + 0.01 * i); }), 1 / 7, false, 0.03 / 21);
    sample('purvahna', [0, 0.1, 0.2, 0.3, 0.4].map(function (f) { return sr.rise + span * f; }), 0.2);
    sample('arunodaya', [sr.rise - 96, sr.rise - 72, sr.rise - 48, sr.rise - 24], 0.25);
    sample('pradosh', [sr.set + 1, sr.set + 36, sr.set + 72, sr.set + 108, sr.set + 143], 1);
    const mid = (sr.set + 1440 + sn.rise) / 2;
    sample('nishita', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map(function (i) { return mid - 24 + 2.4 * i; }), 1 / 7, false, 0.03 / 21);
    const ti = function (min) { return tithiIndexAt(julianDay(new Date(Date.UTC(y, m, D) + (min - tz) * 60000))); };
    if (ti(sr.set) === 18 || ti(sr.set + 300) === 18) {
      const mr = pchMoonriseLocalMin(y, m, D, tz);
      sample('moonrise', [mr !== null ? mr + 1 : sr.set + 150], 1);
      if (mr !== null && ti(mr + 1) === 17 && ti(mr + 240) === 18) {
        const jdMr = julianDay(new Date(Date.UTC(y, m, D) + (mr + 1 - tz) * 60000));
        const snC = pchPanchangSnapshotAt(julianDay(new Date(Date.UTC(y, m, D) + (mr + 240 - tz) * 60000)));
        addHit(d, snC, 'moonrise', 0.6, jdMr);
      }
    }
  }

  const picked = [];
  const HOLIKA_KEY = 'फाल्गुन|शुक्ल|15', HOLI_KEY = 'चैत्र|कृष्ण|1';
  const holikaDays = [];
  delete hits[HOLI_KEY];
  Object.keys(hits).forEach(function (key) {
    const arr = hits[key].sort(function (a, b) { return a.d - b.d; });
    const lateTie = !!PCH_VRAT_LATE_TIE[key];
    let cluster = [];
    const flush = function () {
      if (!cluster.length) return;
      let best = cluster[0];
      cluster.forEach(function (h) {
        const dOwn = h.own - best.own;
        if (dOwn > 1e-9 || (Math.abs(dOwn) <= 1e-9 && (h.score > best.score + 1e-9 || (lateTie && Math.abs(h.score - best.score) <= 1e-9 && h.d > best.d)))) best = h;
      });
      if (PCH_VRAT_FIRST_TOUCH[key] || PCH_VRAT_FIRST_TOUCH[String(key).split('#')[0]]) {
        const inK = cluster.filter(function (h) { return h.own > 0; });
        if (inK.length) best = inK[0];
      }
      if (key === HOLIKA_KEY && best.score >= 1) {
        const info = pchHolikaBhadraShift(y, m, baseDay + best.d, tz);
        const win = { kind: info.win.kind, start: info.win.start, end: info.win.end };
        if (info.plain || info.clip) {
          const sp = pchTithiSpanAround(best.ref);
          win.start = Math.max(win.start, sp.start); win.end = Math.min(win.end, sp.end);
        }
        best = { d: best.d + info.shift, score: best.score, snap: best.snap, label: best.label, key: best.key, ref: best.ref, win: win };
      }
      if (key === HOLIKA_KEY) holikaDays.push(best.d);
      let purnimaDay = null;
      if (key === HOLIKA_KEY) {
        const dahanDay = best.d;
        for (let q = dahanDay - 1; q <= dahanDay + 1 && purnimaDay === null; q++) {
          const sq = pchApproxSunriseSetMin(y, m, baseDay + q, tz);
          if (tithiIndexAt(julianDay(new Date(Date.UTC(y, m, baseDay + q) + (sq.rise - tz) * 60000))) === 14) purnimaDay = q;
        }
        if (purnimaDay !== null && purnimaDay !== dahanDay) {
          best = { d: best.d, score: best.score, snap: best.snap, label: 'होलिका दहन (फाल्गुन पूर्णिमा)', key: best.key, ref: best.ref, win: best.win };
        }
      }
      const pushIf = function (o) { if (o.d >= 0 && o.d <= daysAhead) picked.push(o); };
      const snapOnDay = function (dd) {
        const sr = pchApproxSunriseSetMin(y, m, baseDay + dd, tz);
        return pchPanchangSnapshotAt(julianDay(new Date(Date.UTC(y, m, baseDay + dd) + (sr.rise - tz) * 60000)));
      };
      const dowOf = function (dd) { return new Date(Date.UTC(y, m, baseDay + dd)).getUTCDay(); };
      if (best.score >= 0.5) {
        if (key === 'श्रावण|शुक्ल|15') { const dd = best.d - ((dowOf(best.d) - 5 + 7) % 7); pushIf({ d: dd, score: 1, key: key + '@वरलक्ष्मी', label: 'वरलक्ष्मी व्रत', snap: snapOnDay(dd), pri: 0 }); }
        if (key === 'भाद्रपद|कृष्ण|8') {
          const srN = pchApproxSunriseSetMin(y, m, baseDay + best.d + 1, tz);
          const jdN = julianDay(new Date(Date.UTC(y, m, baseDay + best.d + 1) + (srN.rise - tz) * 60000));
          if (tithiIndexAt(jdN) === 22) { const dd = best.d + 1; pushIf({ d: dd, score: 1, key: key + '@वैष्णव', label: 'वैष्णव श्री कृष्ण जन्माष्टमी', snap: snapOnDay(dd), pri: 0 }); }
        }
        if (key === 'भाद्रपद|कृष्ण|8') { const dd = best.d + 1; pushIf({ d: dd, score: 1, key: key + '@दही-हाँडी', label: 'दही हाँडी', snap: snapOnDay(dd), pri: 1 }); }
      }
      pushIf(best);
      if (key === HOLIKA_KEY && purnimaDay !== null && purnimaDay !== best.d) {
        pushIf({ d: purnimaDay, score: 1, key: key + '@पूर्णिमा', label: 'फाल्गुन पूर्णिमा, लक्ष्मी जयंती', snap: snapOnDay(purnimaDay), pri: 1 });
      }
      cluster = [];
    };
    arr.forEach(function (h) {
      if (cluster.length && h.d - cluster[cluster.length - 1].d > 2) flush();
      cluster.push(h);
    });
    flush();
  });
  const runStarts = function (arr) { return arr.filter(function (x, i) { return i === 0 || x.d - arr[i - 1].d > 1; }); };
  const sarAvDays = runStarts(saraAv);
  sarAvDays.forEach(function (a) {
    const nkWin = function (x, label) { const sp = pchNakshatraSpanAround(x.jd); nakDays.push({ d: x.d, label: label, snap: x.snap, win: { kind: label.indexOf('आवाहन') >= 0 ? 'मूल नक्षत्र' : 'पूर्वाषाढ़ा नक्षत्र', start: sp.start, end: sp.end } }); };
    nkWin(a, 'सरस्वती आवाहन');
    const pu = runStarts(saraPu).filter(function (x) { return x.d > a.d && x.d - a.d <= 2; })[0];
    if (pu) nkWin(pu, 'सरस्वती पूजा');
  });
  nakDays.forEach(function (n) { picked.push({ d: n.d, score: 1, key: 'नक्षत्र@' + n.label, label: n.label, snap: n.snap, pri: 0, win: n.win }); });
  // रवि पुष्य / गुरु पुष्य योग: रविवार या गुरुवार (सूर्योदय से अगले सूर्योदय तक) में पुष्य नक्षत्र
  if (typeof getVaraYogas === 'function') {
    for (let d = 0; d <= daysAhead; d++) {
      const dow = new Date(Date.UTC(y, m, baseDay + d)).getUTCDay();
      if (dow !== 0 && dow !== 4) continue;
      const s1 = pchApproxSunriseSetMin(y, m, baseDay + d, tz), s2 = pchApproxSunriseSetMin(y, m, baseDay + d + 1, tz);
      const sr1 = new Date(Date.UTC(y, m, baseDay + d) + (s1.rise - tz) * 60000), sr2 = new Date(Date.UTC(y, m, baseDay + d + 1) + (s2.rise - tz) * 60000);
      const vy = getVaraYogas(sr1, sr2, dow);
      if (!vy.pushya) continue;
      picked.push({ d: d, score: 1, key: 'वारयोग@' + vy.pushyaLabel, label: vy.pushyaLabel, snap: pchPanchangSnapshotAt(julianDay(sr1)), pri: 1,
        win: { kind: 'पुष्य नक्षत्र', start: julianDay(vy.pushya.start), end: julianDay(vy.pushya.end) } });
    }
  }
  holikaDays.forEach(function (hd) {
    if (hd + 1 >= 0 && hd + 1 <= daysAhead) {
      const srH = pchApproxSunriseSetMin(y, m, baseDay + hd + 1, tz);
      const snH = pchPanchangSnapshotAt(julianDay(new Date(Date.UTC(y, m, baseDay + hd + 1) + (srH.rise - tz) * 60000)));
      picked.push({ d: hd + 1, score: 1, key: HOLI_KEY, label: VRAT_TYOHAR_MAP[HOLI_KEY], snap: snH });
    }
  });
  picked.sort(function (a, b) { return a.d - b.d || (a.key < b.key ? -1 : 1); });
  picked.forEach(function (h) {
    const civil = new Date(Date.UTC(y, m, baseDay + h.d));
    const dateKey = civil.getUTCFullYear() + '-' + civil.getUTCMonth() + '-' + civil.getUTCDate();
    byDate[dateKey] = byDate[dateKey] || { dateObj: civil, labels: [], pris: [], windows: [], masa: h.snap.masa, paksha: h.snap.pakshaShort, tithi: pchVratTithiName(h) };
    const dow = civil.getUTCDay();
    let text = h.label.replace('{SAMVAT}', String(civil.getUTCFullYear() + 57)).replace('{VNS}', String(civil.getUTCFullYear() + 527));
    text = text.replace(/(^|, )प्रदोष व्रत/, '$1' + PCH_PRADOSH_WD[dow] + ' प्रदोष व्रत');
    const plainKey = String(h.key).indexOf('#') < 0 && String(h.key).indexOf('@') < 0;
    if (plainKey && h.snap && h.snap.pakshaShort === 'कृष्ण' && h.snap.tithiNum === 15 && dow === 1) text += ', सोमवती अमावस्या';
    if (plainKey && h.snap && h.snap.pakshaShort === 'शुक्ल' && h.snap.tithiNum === 11 && h.snap.sun !== undefined && getSuryaRashi(h.snap.sun, h.snap.jd) === 'धनु') text += ', वैकुंठ एकादशी';
    const tn = h.snap && h.snap.tithiNum;
    const pri = h.pri !== undefined ? h.pri
      : ((VRAT_TYOHAR_MAP[h.key] || PCH_VRAT_EXTRA[h.key]) && tn !== 11 ? 0 : ((tn === 11 || tn === 15 || tn === 4) ? 1 : 2));
    if (byDate[dateKey].leadPri === undefined || pri < byDate[dateKey].leadPri) {
      byDate[dateKey].leadPri = pri;
      byDate[dateKey].masa = h.snap.masa; byDate[dateKey].paksha = h.snap.pakshaShort; byDate[dateKey].tithi = pchVratTithiName(h);
    }
    byDate[dateKey].labels.push(text);
    byDate[dateKey].pris.push(pri);
    const w = pchVratWindowFor(h, y, m, baseDay, tz);
    if (w) byDate[dateKey].windows.push({ name: text.split(', ')[0], kind: w.kind, start: toDate(w.start), end: w.end ? toDate(w.end) : null });
    if (plainKey && h.snap && h.snap.tithiNum === 11 && h.ref !== undefined) pchAddEkadashiWindows(byDate[dateKey], text.split(', ')[0], h.ref, civil, tz);
    // पुष्य योग नक्षत्र से बनता है, इसलिए उसके साथ तिथि वाली लाइन नहीं
    if (String(h.key).indexOf('वारयोग@') !== 0) pchAddTithi(byDate[dateKey], text.split(', ')[0], (h.snap && h.snap.jd !== undefined) ? h.snap.jd : (h.ref !== undefined ? h.ref : pchSunriseJDOn(civil, tz)));
  });

  const jdRangeStart = julianDay(new Date(Date.UTC(y, m, baseDay, 6, 0, 0) - tz * 60000)) - 1;
  const jdRangeEnd = jdRangeStart + daysAhead + 2;
  const rangeStartUTC = Date.UTC(y, m, baseDay);
  const inRange = function (utcMidnight) { const n = Math.round((utcMidnight - rangeStartUTC) / 86400000); return n >= 0 && n <= daysAhead; };
  const entryFor = function (civil) {
    const dk = civil.getUTCFullYear() + '-' + civil.getUTCMonth() + '-' + civil.getUTCDate();
    if (!byDate[dk]) {
      const sr = pchApproxSunriseSetMin(civil.getUTCFullYear(), civil.getUTCMonth(), civil.getUTCDate(), tz);
      const sn = pchPanchangSnapshotAt(julianDay(new Date(civil.getTime() + (sr.rise - tz) * 60000)));
      byDate[dk] = { dateObj: civil, labels: [], pris: [], windows: [], masa: sn.masa, paksha: sn.pakshaShort, tithi: sn.tithi.name };
    }
    return byDate[dk];
  };
  PCH_SANKRANTI.forEach(function (entry) {
    const rashi = entry[0], label = entry[1];
    const spri = (rashi === 'मकर' || rashi === 'मेष') ? -1 : 1;
    const seen = {};
    pchSankrantiCrossings(rashi, jdRangeStart, jdRangeEnd).forEach(function (hi) {
      const crossLocal = new Date(toDate(hi).getTime() + tz * 60000);
      const yr = crossLocal.getUTCFullYear();
      if (seen[yr]) return;
      seen[yr] = true;
      const obs = pchSankrantiObservedDay(hi, rashi, tz);
      const dateOnly = new Date(Date.UTC(obs.y, obs.m, obs.d));
      if (!inRange(dateOnly.getTime())) return;
      const e = entryFor(dateOnly);
      e.labels.push(label); e.pris.push(spri); pchAddTithi(e, label.split(', ')[0].replace(/\s*\(.*$/, ''), pchSunriseJDOn(dateOnly, tz));
      e.windows.push({ name: label.split(', ')[0].replace(/\s*\(.*$/, ''), kind: 'संक्रमण', start: toDate(hi), end: null });
      if (rashi === 'मकर') {
        [[-1, 'लोहड़ी, भोगी पोंगल'], [1, 'मट्टू पोंगल']].forEach(function (dv) {
          const c = new Date(Date.UTC(obs.y, obs.m, obs.d + dv[0]));
          if (!inRange(c.getTime())) return;
          const e2 = entryFor(c); e2.labels.push(dv[1]); e2.pris.push(0); pchAddTithi(e2, dv[1].split(', ')[0], pchSunriseJDOn(c, tz));
        });
      }
    });
  });
  for (let d = 0; d <= daysAhead; d++) {
    const c = new Date(Date.UTC(y, m, baseDay + d));
    PCH_FIXED_DAYS.forEach(function (f) {
      if (c.getUTCMonth() + 1 === f[0] && c.getUTCDate() === f[1]) { const e = entryFor(c); e.labels.push(f[2]); e.pris.push(0); }
    });
  }
  for (let d = 0; d <= daysAhead; d++) {
    const c = new Date(Date.UTC(y, m, baseDay + d));
    const ny = pchNanakshahiDate(c.getUTCFullYear());
    if (c.getUTCMonth() + 1 === ny[0] && c.getUTCDate() === ny[1]) {
      const e = entryFor(c); e.labels.push('नानकशाही नववर्ष संवत ' + (c.getUTCFullYear() - 1468) + ' (सिख)'); e.pris.push(0);
    }
  }
  const shravanAt = function (c) {
    const sr = pchApproxSunriseSetMin(c.getUTCFullYear(), c.getUTCMonth(), c.getUTCDate(), tz);
    return pchPanchangSnapshotAt(julianDay(new Date(c.getTime() + (sr.rise - tz) * 60000))).masa === 'श्रावण';
  };
  for (let d = 0; d <= daysAhead; d++) {
    const c = new Date(Date.UTC(y, m, baseDay + d)), dow = c.getUTCDay();
    if ((dow !== 1 && dow !== 2) || !shravanAt(c)) continue;
    let n = 1;
    for (let k = 7; k <= 35 && shravanAt(new Date(c.getTime() - k * 86400000)); k += 7) n++;
    const ord = ['पहला', 'दूसरा', 'तीसरा', 'चौथा', 'पाँचवाँ', 'छठा'][n - 1] || (n + 'वाँ');
    const name = dow === 1 ? 'श्रावण सोमवार व्रत' : 'मंगला गौरी व्रत';
    const e = entryFor(c); e.labels.push(name + ' (' + ord + ')'); e.pris.push(1);
    if (!(e.tithis && e.tithis.length)) pchAddTithi(e, name, pchSunriseJDOn(c, tz));
  }
  Object.keys(byDate).forEach(function (k) {
    const e0 = byDate[k];
    if (!e0.labels.some(function (t) { return t.indexOf('लठमार होली (बरसाना') >= 0; })) return;
    const c = new Date(e0.dateObj.getTime() + 86400000);
    if (!inRange(c.getTime())) return;
    const e = entryFor(c); e.labels.push('लठमार होली (नंदगाँव, मथुरा)'); e.pris.push(0); pchAddTithi(e, 'लठमार होली (नंदगाँव)', pchSunriseJDOn(c, tz));
  });
  PCH_KUMBH_SNAN.forEach(function (k) {
    const c = new Date(Date.UTC(k[0], k[1] - 1, k[2]));
    if (!inRange(c.getTime())) return;
    const e = entryFor(c); e.labels.push(k[3]); e.pris.push(0); pchAddTithi(e, 'सिंहस्थ कुंभ', pchSunriseJDOn(c, tz));
  });
  PCH_ECLIPSES.forEach(function (ec) {
    const t = new Date(ec[0]);
    const l = new Date(t.getTime() + tz * 60000);
    const c = new Date(Date.UTC(l.getUTCFullYear(), l.getUTCMonth(), l.getUTCDate()));
    if (!inRange(c.getTime())) return;
    const e = entryFor(c);
    const vis = pchEclipseVisibleHere(ec, t, tz);
    const where = (PCH.name === 'वर्तमान GPS स्थान' ? PCH.place : PCH.name) || 'यहाँ';
    const ecLabel = vis === null ? ec[1]
      : (/\)\s*$/.test(ec[1]) ? ec[1].replace(/\)\s*$/, ' · ' + (vis ? where + ' से दिखेगा' : where + ' से नहीं दिखेगा') + ')')
        : ec[1] + ' (' + (vis ? where + ' से दिखेगा' : where + ' से नहीं दिखेगा') + ')');
    e.labels.push(ecLabel); e.pris.push(1); (function () {
      const want = ec[1].indexOf('सूर्य') === 0 ? 29 : 14, j0 = julianDay(t);
      let jj = j0;
      for (let k = 0; k <= 12 && tithiIndexAt(jj) !== want; k++) jj = j0 + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 10 / 1440;
      pchAddTithi(e, ec[1].replace(/\s*\(.*$/, ''), tithiIndexAt(jj) === want ? jj : j0);
    })();
    e.windows.push({ name: ec[1].replace(/\s*\(.*$/, ''), kind: 'ग्रहण मध्य', start: t, end: null });
  });

  const events = Object.keys(byDate).map(function (k) {
    const e = byDate[k];
    if (e.labels.some(function (t) { return t.indexOf(PCH_SHIVRATRI_NAME[PCH_ID_MAHA_SHIVRATRI]) >= 0; })) {
      for (let i = e.labels.length - 1; i >= 0; i--) if (e.labels[i].indexOf(PCH_SHIVRATRI_NAME[PCH_ID_MASIK_SHIVRATRI]) >= 0) { e.labels.splice(i, 1); e.pris.splice(i, 1); }
    }
    const order = e.labels.map(function (t, i) { return i; }).sort(function (a, b) { return (e.pris[a] - e.pris[b]) || (a - b); });
    return { dateObj: e.dateObj, label: order.map(function (i) { return e.labels[i]; }).join(', '), masa: e.masa, paksha: e.paksha, tithi: e.tithi, windows: e.windows, tithis: (function () {
      const seen = {}, out = [];
      (e.tithis || []).forEach(function (t) { const k = +t.start; if (seen[k]) { seen[k].of.push(t.of); } else { t.of = [t.of]; seen[k] = t; out.push(t); } });
      return out;
    })() };
  });
  events.sort((a, b) => a.dateObj - b.dateObj);
  return events;
}

const PCH_NANAKSHAHI = { 2026: [3, 14, true], 2027: [3, 14, false] };
function pchNanakshahiDate(year) { return PCH_NANAKSHAHI[year] || [3, 14, false]; }

const PCH_NEWYEAR_INFO = [
  { key: 'हिंदू नववर्ष', religion: 'हिंदू', cal: 'विक्रम संवत / हिंदू पंचांग', tithi: 'चैत्र शुक्ल प्रतिपदा', yr: function (y) { return 'विक्रम संवत ' + (y + 57); } },
  { key: 'जैन नववर्ष', religion: 'जैन', cal: 'जैन कैलेंडर (वीर निर्वाण संवत)', tithi: 'कार्तिक शुक्ल प्रतिपदा (दीपावली के अगले दिन)', yr: function (y) { return 'वीर निर्वाण संवत ' + (y + 527); } },
  { key: 'चेटीचंड (सिंधी नववर्ष)', religion: 'सिंधी समुदाय', cal: 'सिंधी पंचांग', tithi: 'चैत्र शुक्ल द्वितीया (दूज)', yr: function (y) { return 'विक्रम संवत ' + (y + 57); } },
  { key: 'नानकशाही नववर्ष', religion: 'सिख', cal: 'नानकशाही कैलेंडर', tithi: '1 चेत (1 Chet)', yr: function (y) { return 'नानकशाही संवत ' + (y - 1468); }, nanak: true }
];
function pchNewYearDetails(ev) {
  const info = PCH_NEWYEAR_INFO.filter(function (i) { return ev.label.indexOf(i.key) >= 0; })[0];
  if (!info) return null;
  const d = ev.dateObj, y = d.getUTCFullYear();
  const rows = [['धर्म / समुदाय', info.religion], ['कैलेंडर', info.cal], ['धार्मिक तिथि', info.tithi],
    ['अंग्रेज़ी तारीख', d.getUTCDate() + ' ' + MONTH_NAMES_HI[d.getUTCMonth()] + ' ' + y + ' (' + WEEKDAY_NAMES[d.getUTCDay()] + ')'], ['संवत', info.yr(y)]];
  let note = '';
  if (info.nanak) {
    const ok = pchNanakshahiDate(y)[2];
    note = ok ? 'SGPC नानकशाही जंतरी के अनुसार।' : 'Provisional — इस वर्ष की SGPC जंतरी से सत्यापन बाकी है; 14 मार्च (1 चेत) का मानक नानकशाही नियम लिया गया है।';
  }
  return '<div class="vrat-meta"><div class="vrat-meta-title">' + info.key + '</div>' + rows.map(function (r) { return '<div><b>' + r[0] + ':</b> ' + r[1] + '</div>'; }).join('')
    + (note ? '<div class="vrat-meta-note">' + note + '</div>' : '') + '</div>';
}

function pchVratWinHTML(ev) {
  const seenW = {};
  const wins = (ev.windows || []).filter(function (w) {
    if (!w || w.kind === 'तिथि') return false;
    const k = w.kind + '|' + +w.start + '|' + (w.end ? +w.end : '');
    if (seenW[k]) return false;
    return (seenW[k] = true);
  });
  if (!wins.length) return '';
  const tz = (PCH && PCH.tzOffsetMin) || 330, civil = ev.dateObj;
  const loc = function (date) { return new Date(date.getTime() + tz * 60000); };
  const sameDay = function (a, b) { return a.getUTCDate() === b.getUTCDate() && a.getUTCMonth() === b.getUTCMonth(); };
  const hm = function (l) { const h = l.getUTCHours(); return ((h % 12) || 12) + ':' + pad2(l.getUTCMinutes()) + (h >= 12 ? ' PM' : ' AM'); };
  const dm = function (l) { return l.getUTCDate() + ' ' + MONTH_NAMES_HI[l.getUTCMonth()].slice(0, 3) + ' '; };
  const text = function (w) {
    const a = loc(w.start);
    let t = (sameDay(a, civil) ? '' : dm(a)) + hm(a);
    if (w.end) { const b = loc(w.end); t += ' – ' + (sameDay(b, a) ? '' : dm(b)) + hm(b); }
    return t;
  };
  return wins.map(function (w) {
    const who = wins.length > 1 ? w.name.replace(/\s*\([^)]*\)/g, '') + ' · ' : '';
    return '<div class="vrat-win"><span class="vrat-win-ico" aria-hidden="true">⏱</span><span>' + who + w.kind + ': ' + text(w) + '</span></div>';
  }).join('');
}

const PCH_TITHI_SHORT = ['प्र.','द्वि.','तृ.','च.','पं.','ष.','स.','अ.','न.','द.','ए.','द्वा.','त्र.','चतु.'];
function pchTithiShort(idx) {
  if (idx === 14) return 'पू.';
  if (idx === 29) return 'अमा.';
  return (idx < 15 ? 'शु. ' : 'कृ. ') + PCH_TITHI_SHORT[idx % 15];
}

function pchVratTithiHTML(ev) {
  const ts = ev.tithis || [];
  if (!ts.length) return '';
  const tz = (PCH && PCH.tzOffsetMin) || 330;
  const fmt = function (date) {
    const l = new Date(date.getTime() + tz * 60000), h = l.getUTCHours();
    return l.getUTCDate() + ' ' + MONTH_NAMES_HI[l.getUTCMonth()].slice(0, 3) + ' ' + ((h % 12) || 12) + ':' + pad2(l.getUTCMinutes()) + (h >= 12 ? ' PM' : ' AM');
  };
  return ts.map(function (t) {
    const who = ts.length > 1 ? t.of.join(', ') + ' (' + pchTithiShort(t.idx) + ') · ' : '';
    return '<div class="vrat-tithi"><span class="vrat-tithi-ico" aria-hidden="true">☾</span><span>' + who
      + 'तिथि: ' + fmt(t.start) + ' - ' + fmt(t.end) + '</span></div>';
  }).join('');
}

function pchEvTag(ev) {
  const tz = (PCH && PCH.tzOffsetMin) || 330;
  const now = (PCH && PCH.customDateTime) ? PCH.customDateTime : new Date();
  const l = new Date(now.getTime() + tz * 60000);
  const d = ev.dateObj;
  if (d.getUTCFullYear() !== l.getUTCFullYear() || d.getUTCMonth() !== l.getUTCMonth() || d.getUTCDate() !== l.getUTCDate()) return '';
  const live = (ev.windows || []).some(function (w) { return w && w.end && now >= w.start && now < w.end; });
  return pchLivePill(live ? 'अभी' : 'आज', '');
}
function pchEventDetails(ev) {
  const hits = PCH_EVENT_INFO.filter(function (i) { return ev.label.indexOf(i.key) >= 0; });
  if (!hits.length) return '';
  return hits.map(function (i) {
    return '<div class="vrat-meta"><div class="vrat-meta-title">' + i.title + '</div>'
      + (i.place ? '<div><b>स्थान:</b> ' + i.place + '</div>' : '') + '<div><b>विवरण:</b> ' + i.note + '</div></div>';
  }).join('');
}

function pchVratItemHTML(ev, noWin) {
  const d = ev.dateObj;
  const dayNum = d.getUTCDate();
  const monthShort = MONTH_NAMES_HI[d.getUTCMonth()].slice(0, 3);
  const weekday = WEEKDAY_NAMES[d.getUTCDay()];
  const meta = noWin === true ? null : (((pchNewYearDetails(ev) || '') + pchEventDetails(ev)) || null);
  return '<div class="vrat-item' + (meta ? ' vrat-has-meta' : '') + '" data-day="' + dayNum + '"' + (meta ? ' tabindex="0" role="button" aria-expanded="false"' : '') + '>'
    + '<div class="vrat-date-badge"><span class="vrat-date-num">' + dayNum + '</span><span class="vrat-date-mon">' + monthShort + '</span></div>'
    + '<div class="vrat-info"><div class="vrat-head"><div class="vrat-name">' + ev.label + pchEvTag(ev) + '</div>'
    + '<div class="vrat-sub">' + weekday + ' · ' + ev.masa + ' ' + ev.paksha + ' पक्ष' + (ev.tithi ? ' · ' + ev.tithi : '') + '</div></div>' + (noWin === true ? '' : pchVratTithiHTML(ev) + pchVratWinHTML(ev)) + (meta ? '<div class="vrat-more" aria-hidden="true"><span class="vm-show">विवरण देखें ▾</span><span class="vm-hide">विवरण छिपाएँ ▴</span></div><div class="vrat-meta-wrap"><div class="vrat-meta-inner">' + meta + '</div></div>' : '') + '</div>'
    + (noWin === true ? '' : rmBellHTML(d, ev.label, false)) + '</div>';
}

function pchWindowEndUTC(y, m) { return Date.UTC(y, m + 3, 0); }
function pchVratDaysAhead(localNow) {
  const todayUtc = Date.UTC(localNow.getUTCFullYear(), localNow.getUTCMonth(), localNow.getUTCDate());
  const endUtc = pchWindowEndUTC(localNow.getUTCFullYear(), localNow.getUTCMonth());
  return Math.max(1, Math.round((endUtc - todayUtc) / 86400000));
}

document.addEventListener('click', function (e) {
  if (e.target.closest && e.target.closest('.rm-bell')) return;
  const it = e.target.closest && e.target.closest('.vrat-has-meta');
  if (!it) return;
  const open = it.classList.toggle('open');
  it.setAttribute('aria-expanded', open ? 'true' : 'false');
});
document.addEventListener('keydown', function (e) {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('vrat-has-meta')) { e.preventDefault(); e.target.click(); }
});

let PCH_VRAT_EVENTS = [];
let pchVratRenderedKey = null;

window.pchRenderVratTyohar = function pchRenderVratTyohar() {
  const tz = (PCH && PCH.tzOffsetMin) || 330;
  const nowBase = (PCH && PCH.customDateTime) ? PCH.customDateTime.getTime() : Date.now();
  const localNow = new Date(nowBase + tz * 60000);
  const daysAhead = Math.max(45, pchVratDaysAhead(localNow));
  PCH_VRAT_EVENTS = pchBuildVratTyoharList(daysAhead);
  const listEl = document.getElementById('pch-vrat-list');
  if (!listEl) return;
  const upcoming = PCH_VRAT_EVENTS.slice(0, 3);
  listEl.innerHTML = upcoming.length
    ? upcoming.map(function (ev) { return pchVratItemHTML(ev, true); }).join('')
    : '<div style="padding:10px 2px; color:var(--ink-soft); font-size:13px;">कोई आगामी व्रत-त्योहार नहीं मिला।</div>';
};

const pchVratMon = { y: 0, m: 0 };

const pchVratMonthMemo = {};
function pchVratMonthEventsCached(y, m) {
  const now = (PCH && PCH.customDateTime) || new Date(), tz = (PCH && PCH.tzOffsetMin) || 330;
  const key = y + '-' + m + '|' + PCH.lat + ',' + PCH.lon + '|' + (PCH.state || '') + '|' + tz + '|' + new Date(now.getTime() + tz * 60000).toISOString().slice(0, 10);
  if (!pchVratMonthMemo[key]) pchVratMonthMemo[key] = pchVratMonthEvents(y, m);
  return pchVratMonthMemo[key].map(function (ev) { return Object.assign({}, ev); });
}
function pchVratMonthEvents(y, m) {
  const dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const prev = new Date(Date.UTC(y, m, 0));
  return pchBuildVratTyoharList(dim + 1, { y: prev.getUTCFullYear(), m: prev.getUTCMonth(), d: prev.getUTCDate() })
    .filter(function (ev) { return ev.dateObj.getUTCFullYear() === y && ev.dateObj.getUTCMonth() === m; });
}

function pchRenderVratTyoharFull(dir) {
  const listEl = document.getElementById('vrat-full-list');
  if (!listEl) return;
  const y = pchVratMon.y, m = pchVratMon.m;
  const events = pchVratMonthEventsCached(y, m);
  const titleEl = document.getElementById('vrat-month-title');
  if (titleEl) titleEl.textContent = MONTH_NAMES_HI[m] + ' ' + y;
  const prevB = document.getElementById('vrat-month-prev'), nextB = document.getElementById('vrat-month-next');
  if (prevB) prevB.disabled = Date.UTC(y, m, 1) <= pchCalMinUTC();
  if (nextB) nextB.disabled = Date.UTC(y, m + 1, 1) > pchCalMaxUTC();
  listEl.innerHTML = events.length
    ? events.map(function (ev) { return pchVratItemHTML(ev); }).join('')
    : '<div style="padding:10px 2px; color:var(--ink-soft); font-size:13px;">इस माह कोई व्रत-त्योहार नहीं मिला।</div>';
  if (dir) {
    listEl.classList.remove('pch-cal-in-next', 'pch-cal-in-prev');
    void listEl.offsetWidth;
    listEl.classList.add(dir > 0 ? 'pch-cal-in-next' : 'pch-cal-in-prev');
  }
}

window.pchVratNav = function (dir) {
  let y = pchVratMon.y, m = pchVratMon.m + dir;
  if (m < 0) { m = 11; y--; } else if (m > 11) { m = 0; y++; }
  if (Date.UTC(y, m + 1, 0) < pchCalMinUTC() || Date.UTC(y, m, 1) > pchCalMaxUTC()) return;
  pchVratMon.y = y; pchVratMon.m = m;
  pchRenderVratTyoharFull(dir);
};
function pchStateCode(stateName) {
  if (!stateName) return '';
  const code = HOL_STATE_CODE_MAP[String(stateName).trim().toLowerCase()];
  return code || '';
}

window.showVratTyoharFull = function showVratTyoharFull() {
  const t = pchSelMonthInRange();
  pchVratMon.y = t.y; pchVratMon.m = t.m;
  spDetailOpening('page-vrattyohar');
  pchRenderVratTyoharFull();
  showSecondaryPage('page-vrattyohar');
  spDetailOpened();
  pchScrollToLive('page-vrattyohar', pchItemForSelDay('#vrat-full-list .vrat-item', { y: t.y, m: t.m }));
};

const HOL_CAT_LABEL = { central: 'केंद्र सरकार', state: 'राज्य सरकार', bank: 'बैंक', post: 'भारतीय डाक', cbse: 'CBSE Schools', edu: 'राज्य शिक्षा बोर्ड', hc: 'उच्च न्यायालय', cc: 'ज़िला न्यायालय', rhc: 'केंद्र — प्रतिबंधित', rhs: 'राज्य — ऐच्छिक' };
const HOL_CAT_ORDER = ['central', 'state', 'bank', 'post', 'cbse', 'edu', 'hc', 'cc', 'rhc', 'rhs'];
const HOL_RESTRICTED_CATS = { rhc: 1, rhs: 1 };
const HOL_NATIONAL_CATS = { central: 1, bank: 1, post: 1 };

const HOL_REGION_MAHA_GOA = ['MH', 'GA'];
const HOL_REGION_HINDI_BELT = ['UP', 'UK', 'HR', 'PB', 'HP', 'DL', 'RJ', 'BR', 'JH', 'MP', 'CG'];
const _holDbParsed = {};
function holDb(code) {
  if (!(code in _holDbParsed)) _holDbParsed[code] = HOL_DB_SRC[code] ? JSON.parse(HOL_DB_SRC[code]) : undefined;
  return _holDbParsed[code];
}
const pchHolSrcCache = { code: null, list: [] };
function pchHolBuildSources(code) {
  const r = holDb(code);
  if (!r) return HOL_STATE_SOURCES[code] || [];
  const Y = HOL_DB_YEAR;
  const days = rows => (rows || []).map(x => [Y, x[0], x[1], x[2]]);
  const vac = HOL_VAC[r.reg] || {};
  const winter = HOL_SCHOOL_WINTER_2627[code];
  const isWinter2627 = x => (x[0] === Y - 1 && x[1] === 12) || (x[0] === Y && x[1] <= 2 && x[4].indexOf('शीतकालीन') === 0);
  const vr = cat => {
    let out = (vac[cat] || []).map(x => [Y, x[0], x[1], x[2], x[3]])
      .concat((vac[cat] || []).filter(x => x[0] === 12).map(x => [Y - 1, x[0], x[1], x[2], x[3]]));
    if (winter && (cat === 'cbse' || cat === 'edu')) out = out.filter(x => !isWinter2627(x)).concat(winter.map(w => [w[0], w[1], w[2], w[3], 'शीतकालीन अवकाश']));
    return out;
  };
  const out = [];
  if (HOL_STATE_SOURCES[code]) HOL_STATE_SOURCES[code].forEach(src => out.push(src));
  else {
    const S = [[2026, 12, 25, 'क्रिसमस']].concat(days(r.s));
    out.push({ cat: 'state', days: S, est: !r.sv });
    out.push({ cat: 'cc', days: S, ranges: vr('cc'), est: true });
    out.push({ cat: 'hc', days: S, ranges: vr('hc'), est: true });
    out.push({ cat: 'cbse', days: S, ranges: vr('cbse'), est: true });
    if (r.ev) out.push({ cat: 'edu', days: days(r.edu), ranges: (r.eduR || []).map(x => [Y, x[0], x[1], x[2], x[3]])
      .concat((winter || []).filter(w => w[0] === Y - 1).map(w => [w[0], w[1], w[2], w[3], 'शीतकालीन अवकाश'])) });
    else out.push({ cat: 'edu', days: S, ranges: vr('edu'), est: true });
    out.push({ cat: 'bank', days: r.bv ? days(r.b) : S.concat([[Y, 4, 1, 'बैंक खातों का वार्षिक समापन']]), est: !r.bv });
    out.push({ cat: 'central', days: days(r.c), est: !r.cv });
  }
  out.push({ cat: 'post', days: days(r.c), est: !r.cv });
  out.push({ cat: 'rhc', days: days(r.rh), est: !r.rhv });
  out.push({ cat: 'rhs', days: days(r.so), est: !r.sov });
  return out;
}
function pchHolStateSources() {
  const code = pchStateCode(PCH.state);
  if (pchHolSrcCache.code !== code) { pchHolSrcCache.code = code; pchHolSrcCache.list = code ? pchHolBuildSources(code) : []; }
  return pchHolSrcCache.list;
}
function pchHolEstCats() {
  const est = {}, real = {};
  pchHolStateSources().forEach(src => { if (src.est) est[src.cat] = 1; else real[src.cat] = 1; });
  return HOL_CAT_ORDER.filter(c => est[c] && !real[c]);
}
function pchHolCatsHere() {
  const here = {};
  pchHolStateSources().forEach(function (src) { here[src.cat] = 1; });
  return HOL_CAT_ORDER.filter(function (c) { return HOL_NATIONAL_CATS[c] || here[c]; });
}
function pchHolCatLabel(c) {
  const src = pchHolStateSources().filter(function (x) { return x.cat === c && x.label; })[0];
  return src ? src.label : HOL_CAT_LABEL[c];
}

let pchHolVaishnavJanm = {};
const HOL_LUNAR_RULES = [
  { test: ev => ev.label.indexOf('होली (धुलंडी') !== -1, name: 'होली', cats: ['state'] },
  { test: ev => ev.label.indexOf('राम नवमी') !== -1, name: 'राम नवमी', cats: ['state'] },
  { test: ev => ev.label.indexOf('महावीर जयंती') !== -1, name: 'महावीर जयंती', cats: ['state'] },
  { test: ev => ev.label.indexOf('बुद्ध पूर्णिमा') !== -1, name: 'बुद्ध पूर्णिमा', cats: ['state'] },
  { test: ev => ev.label.indexOf('श्री कृष्ण जन्माष्टमी') !== -1 && !pchHolVaishnavJanm[+ev.dateObj + 86400000], name: 'जन्माष्टमी', cats: ['state'] },
  { test: ev => (ev.label.indexOf('गणेश चतुर्थी') !== -1 || ev.label.indexOf('विनायक चतुर्थी') !== -1) && ev.masa === 'भाद्रपद', name: 'गणेश चतुर्थी', cats: ['state'], states: HOL_REGION_MAHA_GOA },
  { test: ev => ev.label.indexOf('विजयादशमी') !== -1, name: 'दशहरा (विजयादशमी)', cats: ['state'] },
  { test: ev => ev.label.indexOf('दीपावली (अमावस्या)') !== -1, name: 'दीपावली', cats: ['state'] },
  { test: ev => ev.label.indexOf('नरक चतुर्दशी') !== -1, name: 'नरक चतुर्दशी (छोटी दीपावली)', cats: ['bank'], states: HOL_REGION_HINDI_BELT },
  { test: ev => ev.label.indexOf('गोवर्धन पूजा') !== -1, name: 'गोवर्धन पूजा', cats: ['bank', 'state'], states: HOL_REGION_HINDI_BELT },
  { test: ev => ev.label.indexOf('भाई दूज') !== -1, name: 'भाई दूज', cats: ['bank', 'state'], states: HOL_REGION_HINDI_BELT },
  { test: ev => ev.label.indexOf('महाशिवरात्रि') !== -1, name: 'महाशिवरात्रि', cats: ['state'] },
  { test: ev => ev.label.indexOf('कार्तिक पूर्णिमा') !== -1, name: 'गुरु नानक जयंती', cats: ['state'] },
  { test: ev => ev.label.indexOf('रक्षाबंधन') !== -1, name: 'रक्षाबंधन', cats: ['bank'], states: HOL_REGION_HINDI_BELT }
];

function pchStateAllowed(rule) {
  if (!rule.states) return true;
  const code = pchStateCode(PCH.state);
  return !!code && rule.states.indexOf(code) !== -1;
}

function pchBuildPublicHolidays(daysAhead, startYMD, vratEvents, opts) {
  const tz = (PCH && PCH.tzOffsetMin) || 330;
  const nowBase = (PCH && PCH.customDateTime) ? PCH.customDateTime.getTime() : Date.now();
  const localNow = new Date(nowBase + tz * 60000);
  const y = startYMD ? startYMD.y : localNow.getUTCFullYear(), m = startYMD ? startYMD.m : localNow.getUTCMonth(), d = startYMD ? startYMD.d : localNow.getUTCDate();
  const todayUTC = Date.UTC(y, m, d);
  const cutoffUTC = todayUTC + daysAhead * 86400000;
  const merged = {};

  const calcMode = !!(opts && opts.calc);
  const computedLunar = [];
  if (calcMode) {
    pchHolVaishnavJanm = {};
    (vratEvents || PCH_VRAT_EVENTS || []).forEach(ev => { if (ev.label.indexOf('वैष्णव श्री कृष्ण जन्माष्टमी') !== -1) pchHolVaishnavJanm[+ev.dateObj] = true; });
    (vratEvents || PCH_VRAT_EVENTS || []).forEach(ev => {
      for (let i = 0; i < HOL_LUNAR_RULES.length; i++) {
        const rule = HOL_LUNAR_RULES[i];
        if (rule.test(ev) && pchStateAllowed(rule)) computedLunar.push({ ms: Date.UTC(ev.dateObj.getUTCFullYear(), ev.dateObj.getUTCMonth(), ev.dateObj.getUTCDate()), name: rule.name });
      }
    });
  }
  function addEvent(dateUTCms, name, cats, fromState, est) {
    if (dateUTCms < todayUTC || dateUTCms > cutoffUTC) return;
    if (calcMode && name === 'दीपावली अवकाश') return;
    if (calcMode && computedLunar.some(c => c.name === name && Math.abs(c.ms - dateUTCms) === 86400000)) return;
    cats = cats.filter(c => fromState || HOL_NATIONAL_CATS[c]);
    if (!cats.length) return;
    const dObj = new Date(dateUTCms);
    const key = dObj.getUTCFullYear() + '-' + dObj.getUTCMonth() + '-' + dObj.getUTCDate();
    if (!merged[key]) merged[key] = { dateObj: dObj, name: name, cats: new Set(), catEst: {}, entries: [], ruleLabels: [] };
    cats.forEach(c => { merged[key].cats.add(c); merged[key].catEst[c] = (c in merged[key].catEst) ? (merged[key].catEst[c] && !!est) : !!est; });
    merged[key].entries.push({ name: name, ncats: cats.length, cats: cats.slice() });
  }

  const addList = (rows, cats, fromState, est) => rows.forEach(h => addEvent(Date.UTC(h[0], h[1] - 1, h[2]), h[3], cats, fromState, est));
  const addRanges = (ranges, cats, fromState, est) => ranges.forEach(r => { for (let dd = r[2]; dd <= r[3]; dd++) addEvent(Date.UTC(r[0], r[1] - 1, dd), r[4], cats, fromState, est); });
  const stateSources = pchHolStateSources();
  stateSources.forEach(src => { if (src.cat === 'central') return; addList(src.days || [], [src.cat], true, src.est); addRanges(src.ranges || [], [src.cat], true, src.est); });
  addList(HOL_BANK, ['bank']);
  addList(HOL_CENTRAL, ['central', 'post']);
  stateSources.forEach(src => { if (src.cat === 'central') { addList(src.days || [], ['central'], true, src.est); addRanges(src.ranges || [], ['central'], true, src.est); } });

  const vr = vratEvents || PCH_VRAT_EVENTS || [];
  const vrByDate = {};
  vr.forEach(ev => {
    const dd = ev.dateObj, k = dd.getUTCFullYear() + '-' + dd.getUTCMonth() + '-' + dd.getUTCDate();
    (vrByDate[k] = vrByDate[k] || []).push(ev.label);
  });
  const HOL_STOP = { 'अवकाश': 1, 'ऐच्छिक': 1, 'प्रतिबंधित': 1, 'ग्रीष्मावकाश': 1, 'ग्रीष्मकालीन': 1, 'पूर्व': 1, 'संध्या': 1, 'जयंती': 1, 'दिवस': 1, 'पूजा': 1, 'व्रत': 1, 'अनुमानित': 1, 'शनिवार': 1, 'रविवार': 1, 'साप्ताहिक': 1,
    'द्वितीय': 1, 'चतुर्थ': 1, 'प्रथम': 1, 'शीतकालीन': 1, 'मध्यावधि': 1, 'उत्सव': 1, 'नहीं': 1, 'शरदकालीन': 1 };
  const tokensOf = n => n.replace(/[()\/\-—,.।]/g, ' ').split(/\s+/).filter(t => t.length > 2 && !HOL_STOP[t]);
  const isWeekend = n => n.indexOf('शनिवार') !== -1 || n.indexOf('रविवार') !== -1;
  const list = Object.keys(merged).map(k => {
    const ev = merged[k];
    let title = ev.ruleLabels[0] || '';
    if (!title) {
      const toks = [];
      ev.entries.forEach(e => tokensOf(e.name).forEach(t => toks.push(t)));
      title = (vrByDate[k] || []).filter(l => toks.some(t => l.indexOf(t) !== -1))[0] || '';
    }
    if (!title) {
      const best = ev.entries.slice().sort((a, b) => {
        const sa = (isWeekend(a.name) ? 0 : 4) + (a.name.indexOf('प्रतिबंधित') === -1 ? 2 : 0) + (a.name.indexOf('अवकाश') === -1 || a.name.indexOf('प्रतिबंधित') !== -1 ? 1 : 0);
        const sb = (isWeekend(b.name) ? 0 : 4) + (b.name.indexOf('प्रतिबंधित') === -1 ? 2 : 0) + (b.name.indexOf('अवकाश') === -1 || b.name.indexOf('प्रतिबंधित') !== -1 ? 1 : 0);
        const ra = a.cats.every(c => HOL_RESTRICTED_CATS[c]) ? 0 : 8, rb = b.cats.every(c => HOL_RESTRICTED_CATS[c]) ? 0 : 8;
        return (rb + sb) - (ra + sa) || b.ncats - a.ncats;
      })[0];
      title = best.name;
    }
    ev.name = title;
    const sat = {};
    ev.entries.forEach(e => {
      if (e.name.indexOf('शनिवार') === -1 || title.indexOf(e.name) !== -1) return;
      const s = sat[e.name] = sat[e.name] || new Set();
      (e.cats || []).forEach(c => s.add(c));
    });
    ev.satNotes = Object.keys(sat).map(n => ({ name: n, cats: sat[n] }));
    return ev;
  });
  list.sort((a, b) => a.dateObj - b.dateObj);
  return list;
}

function pchHolidayChipsHTML(catsSet, catEst, activeCat) {
  return HOL_CAT_ORDER.filter(c => catsSet.has(c)).map(c => '<span class="hol-chip' + (HOL_RESTRICTED_CATS[c] ? ' hol-chip--rh' : '') + (catEst && catEst[c] ? ' hol-chip--est' : '') + (activeCat && activeCat !== 'all' && c === activeCat ? ' hol-chip--active' : '') + '">'
    + pchHolCatLabel(c) + (catEst && catEst[c] ? ' (अनुमानित)' : '') + '</span>').join('');
}

function pchHolidayTitle(ev) {
  return ev.name + (ev.satNotes || []).map(n => ', ' + n.name).join('');
}

function pchHolidayItemHTML(ev, activeCat) {
  const dObj = ev.dateObj;
  const dayNum = dObj.getUTCDate();
  const monthShort = MONTH_NAMES_HI[dObj.getUTCMonth()].slice(0, 3);
  return '<div class="hol-item" data-day="' + dayNum + '">'
    + '<div class="hol-date-badge"><span class="vrat-date-num">' + dayNum + '</span><span class="vrat-date-mon">' + monthShort + '</span></div>'
    + '<div class="hol-info"><div class="hol-name">' + pchHolidayTitle(ev) + pchEvTag(ev) + '</div><div class="hol-chips">' + pchHolidayChipsHTML(ev.cats, ev.catEst, activeCat) + '</div></div>'
    + (activeCat ? rmBellHTML(dObj, pchHolidayTitle(ev), true) : '') + '</div>';
}

let PCH_HOLIDAY_EVENTS = [];

window.pchRenderHolidays = function pchRenderHolidays() {
  const tz = (PCH && PCH.tzOffsetMin) || 330;
  const nowBase = (PCH && PCH.customDateTime) ? PCH.customDateTime.getTime() : Date.now();
  const localNow = new Date(nowBase + tz * 60000);
  const daysAhead = Math.max(60, pchVratDaysAhead(localNow));
  if (!PCH_VRAT_EVENTS.length) PCH_VRAT_EVENTS = pchBuildVratTyoharList(pchVratDaysAhead(localNow));
  PCH_HOLIDAY_EVENTS = pchBuildPublicHolidays(daysAhead);
  const listEl = document.getElementById('pch-holiday-list');
  if (!listEl) return;
  const upcoming = PCH_HOLIDAY_EVENTS.filter(ev => Array.from(ev.cats).some(c => !HOL_RESTRICTED_CATS[c])).slice(0, 3);
  listEl.innerHTML = upcoming.length
    ? upcoming.map(ev => pchHolidayItemHTML(ev)).join('')
    : '<div style="padding:10px 2px; color:var(--ink-soft); font-size:13px;">कोई आगामी अवकाश नहीं मिला।</div>';
};

let pchHolFilter = 'all';

const pchHolMon = { y: 0, m: 0 };

function pchRenderHolidaysFull(dir) {
  const y = pchHolMon.y, m = pchHolMon.m;
  const dim = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const events = pchBuildPublicHolidays(dim - 1, { y: y, m: m, d: 1 }, pchVratMonthEventsCached(y, m));

  const titleEl = document.getElementById('hol-month-title');
  if (titleEl) titleEl.textContent = MONTH_NAMES_HI[m] + ' ' + y;
  const prevB = document.getElementById('hol-month-prev'), nextB = document.getElementById('hol-month-next');
  if (prevB) prevB.disabled = Date.UTC(y, m, 1) <= pchCalMinUTC();
  if (nextB) nextB.disabled = Date.UTC(y, m + 1, 1) > pchCalMaxUTC();

  const catsHere = pchHolCatsHere();
  if (pchHolFilter !== 'all' && catsHere.indexOf(pchHolFilter) === -1) pchHolFilter = 'all';
  const filterRow = document.getElementById('hol-filter-row');
  if (filterRow) {
    const chips = [{ id: 'all', label: 'सभी' }].concat(catsHere.map(c => ({ id: c, label: pchHolCatLabel(c) })));
    filterRow.innerHTML = chips.map(c => '<button class="hol-filter-btn' + (pchHolFilter === c.id ? ' active' : '') + '" onclick="pchSetHolFilter(\'' + c.id + '\')">' + c.label + '</button>').join('');
  }

  const scopeNote = document.getElementById('hol-scope-note');
  if (scopeNote) {
    const hasState = pchHolStateSources().length > 0;
    const estAll = hasState ? pchHolEstCats() : [];
    const estCats = estAll.filter(c => c !== 'central' && c !== 'post');
    scopeNote.textContent = !hasState
      ? 'आपके चयनित स्थान' + (PCH.state ? ' (' + PCH.state + ')' : '') + ' का राज्य पहचाना नहीं जा सका, इसलिए केवल राष्ट्रीय स्तर के अवकाश दिखाए जा रहे हैं।'
      : (estCats.length ? '"(अनुमानित)" वाली श्रेणियों (' + estCats.map(pchHolCatLabel).join(', ') + ') की 2027 की आधिकारिक सूची अभी उपलब्ध नहीं है; इनकी तिथियाँ 2027 के त्योहारों और राज्य के सामान्य अवकाश-क्रम से अनुमानित हैं।' : '')
      + (estAll.indexOf('central') !== -1 ? ' केंद्र सरकार के 14 अनिवार्य अवकाश आधिकारिक हैं; राज्य के लिए चुने गए 3 अतिरिक्त अवकाश अनुमानित हैं।' : '')
      + (hasState ? ' प्रतिबंधित/ऐच्छिक अवकाश के दिन दफ़्तर खुले रहते हैं।' : '');
    scopeNote.textContent = scopeNote.textContent.trim();
    scopeNote.hidden = !scopeNote.textContent;
  }
  const filtered = pchHolFilter === 'all' ? events : events.filter(ev => ev.cats.has(pchHolFilter));
  const listEl = document.getElementById('hol-full-list');
  if (!listEl) return;
  listEl.innerHTML = filtered.length
    ? filtered.map(ev => pchHolidayItemHTML(ev, pchHolFilter)).join('')
    : '<div style="padding:10px 2px; color:var(--ink-soft); font-size:13px;">इस माह इस श्रेणी में कोई अवकाश नहीं मिला।</div>';
  if (dir) {
    listEl.classList.remove('pch-cal-in-next', 'pch-cal-in-prev');
    void listEl.offsetWidth;
    listEl.classList.add(dir > 0 ? 'pch-cal-in-next' : 'pch-cal-in-prev');
  }
}

window.pchHolNav = function (dir) {
  let y = pchHolMon.y, m = pchHolMon.m + dir;
  if (m < 0) { m = 11; y--; } else if (m > 11) { m = 0; y++; }
  if (Date.UTC(y, m + 1, 0) < pchCalMinUTC() || Date.UTC(y, m, 1) > pchCalMaxUTC()) return;
  pchHolMon.y = y; pchHolMon.m = m;
  pchRenderHolidaysFull(dir);
};

window.pchSetHolFilter = function pchSetHolFilter(id) {
  pchHolFilter = id;
  pchRenderHolidaysFull();
  spAnimIn(document.getElementById('hol-full-list'), 'sp-list-in');
};

window.showHolidaysFull = function showHolidaysFull() {
  pchHolFilter = 'all';
  const t = pchSelMonthInRange();
  pchHolMon.y = t.y; pchHolMon.m = t.m;
  spDetailOpening('page-holidays');
  pchRenderHolidaysFull();
  showSecondaryPage('page-holidays');
  spDetailOpened();
  pchScrollToLive('page-holidays', pchItemForSelDay('#hol-full-list .hol-item', { y: t.y, m: t.m }));
};
