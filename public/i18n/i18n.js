// English UI mode (out of bundle, loaded only when the player picks English).
// It does not touch game code: it watches the page and swaps Korean UI text for English from en.json.
// Shop signs, place names, citizen dialogue and other in-world content stay Korean on purpose.
// en.json keys are the Korean source strings; {name} or {0} marks a part that is filled in at runtime.
// A text node or title/placeholder/aria-label is matched whole (spaces squeezed), first exactly, then by pattern.
// Elements inside [translate="no"] are left alone. Switching back to Korean restores the original text.
(() => {
  if (window.__i18n) return;
  const HAN = /[가-힣]/, ATTRS = ['title', 'placeholder', 'aria-label'];
  const SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1, CANVAS: 1 };
  // dist en.json (scripts/pack-chunks-v2.mjs): 자리 없는 키는 '~h' 아래 53비트 해시(36진수)로 들어 있다. 같은 해시를 셈해 찾는다
  const h53 = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return 4294967296 * (2097151 & b) + (a >>> 0); }, hk = s => h53(s).toString(36);
  // dist en-pack.json: the last 36 bits of the same number as six characters, all keys in one text ('~k') beside the list of values ('~v').
  const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', hs = s => { let n = h53(s), o = ''; for (let i = 0; i < 6; i++) { o += B64[n % 64]; n = Math.floor(n / 64); } return o; };
  const ex = new Map(), exH = new Map(), exact = { set: (k, v) => ex.set(k, v), get: k => ex.get(k) ?? (exH.size ? exH.get(key(k)) : undefined), has: k => ex.has(k) || exH.size > 0 && exH.has(key(k)) }, pats = [];
  let key = hk;
  const cache = new Map();
  const orig = new Map(); // Text node -> Korean source
  const outs = new WeakMap(); // Text node -> what we wrote
  const attrOrig = new Map(); // Element -> { attr: Korean source }
  let obs = null, on = false, dictP = null, adds = 0;
  const sq = s => String(s ?? '').replace(/\s+/g, ' ').trim();
  const NUM = /^\s*[\d,.%+\-\u2212]*\s*$/;
  const NUMU = '시분초세년월일명개회위곳층번주배원건대쌍km'; // a slot right before one of these is a number
  const BIG = { 천: 1e3, 만: 1e4, 억: 1e8, 조: 1e12 };
  // 12.3만 -> 123,000, 3.5억 -> 350 million, 727.9조 -> 727.9 trillion
  const big = (c, k) => {
    const t = String(c).trim(), v = parseFloat(t.replace(/,/g, '')) * k;
    if (!t) return '';
    if (!isFinite(v) || !/^[\d,.]+$/.test(t)) return part(c);
    const f = (x, w) => (Math.round(x * 10) / 10).toLocaleString('en-US') + ' ' + w;
    return v >= 1e12 ? f(v / 1e12, 'trillion') : v >= 1e9 ? f(v / 1e9, 'billion') : v >= 1e6 ? f(v / 1e6, 'million') : Math.round(v).toLocaleString('en-US');
  };
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  function compile(d) {
    if (d['~k']) { key = hs; const k = d['~k']; d['~v'].forEach((v, i) => exH.set(k.slice(i * 6, i * 6 + 6), v)); delete d['~k']; delete d['~v']; }
    if (d['~h']) { for (const k in d['~h']) exH.set(k, d['~h'][k]); delete d['~h']; }
    for (const k of Object.keys(d)) {
      const key = sq(k), v = d[k];
      if (!/\{\w+\}/.test(key)) { exact.set(key, v); continue; }
      // 24차: 틀 글 그대로('선택지 {n}개')를 먼저 옮긴 뒤 자리를 채우는 곳(vignette fill)은 숫자 자리 패턴에 안 맞아 'Seontaekji {n}Gae'가 됐다. 틀 자체는 값 틀로
      exact.set(key, v);
      const names = [], lits = [];
      // A minority of templates need a station, person or numeric multiplier.
      // Record these slots on the existing parse pass, including repeated names.
      let stn, who, mult;
      const bits = key.split(/(\{\w+\})/);
      // 세 자리 이상에 한글 한 글자만 붙은 키(택시 번호판 '{r} {a}사 {b}'): 한글 앞 자리는 숫자만. 아니면 '점심 식사 외출 동료'가 'Lunch Siksa Out Coworker'로 (10차 비평)
      const weak = (key.match(/\{\w+\}/g) || []).length >= 3 && (key.replace(/\{\w+\}/g, '').match(/[가-힣]/g) || []).length < 2;
      const re = bits.map((p, i) => {
        const m = /^\{(\w+)\}$/.exec(p);
        if (m) {
          names.push(m[1]);
          const suffix = bits[i + 1] || '';
          if (suffix.startsWith('역')) (stn ??= new Set()).add(m[1]);
          if (/^(?:\s씨|\s?님)/.test(suffix)) (who ??= new Set()).add(m[1]);
          const nx = suffix[0]; const u = BIG[nx] || ((NUMU.includes(nx) || weak && HAN.test(nx || '')) && -1); if (u) { (mult ??= Object.create(null))[m[1]] = u; return '(\\s*[+\\-\\u2212]?\\d[\\d,.%]*\\s*)'; } return '([\\s\\S]*?)'; }
        if (p) lits.push(p);
        return esc(p);
      }).join('');
      const lit = lits.reduce((a, b) => (b.length > a.length ? b : a), '');
      if (!HAN.test(lits.join(''))) continue; // a pattern with no Korean anchor would match anything
      // Short one-slot keys such as "{0}명" only take a number or one word, so they can't swallow a sentence.
      // '{0}역': 자리 값은 역 이름이다 (신정역이 "New Year's Day Stn."이 아니라 'Sinjeong Stn.')
      const strict = names.length === 1 && lits.join('').replace(/\s/g, '').length <= 2;
      // '{3}명{4}': 숫자 단위 바로 뒤 자리가 한글로 시작하면 단위가 아니라 낱말의 첫 글자다 ('07:28 명동'이 'peopleDong', 22차 비평)
      const gi = bits.findIndex((b, i) => i >= 2 && /^\{\w+\}$/.test(b) && bits[i - 1].length === 1 && NUMU.includes(bits[i - 1]) && /^\{\w+\}$/.test(bits[i - 2] || ''));
      const glue = gi >= 0 ? names.indexOf(bits[gi].slice(1, -1)) : -1;
      // 23차: '{f} 씨', '{0}님'처럼 호칭이 붙은 자리는 사람 이름 ('최유리'가 'Choeyuri'가 아니라 'Choi Yuri')
      pats.push({ re: new RegExp('^' + re + '$'), names, mult, strict, v, lit, glue, who, stn, n: lits.join('').length, h: (lits.join('').match(/[가-힣]/g) || []).length });
    }
    pats.sort((a, b) => b.n - a.n);
  }
  // A slot's runtime value: translate it if known, else it is a name (person, place, shop) and gets romanized.
  // A route name "A ~ B" (regional bus: first and last stop) is two names: each side translated or romanized on its own (gpu-a shots-1213-l)
  const route = (t, f) => / ~ /.test(t) && t.split(' ~ ').length === 2 ? t.split(' ~ ').map(p => exact.get(p) ?? find(p) ?? f(p)).join(' ~ ') : null;
  // 26차: 이미 '영어 (한국어)'로 적힌 이름('Yeokjeon Sundae Guk (역전순대국)')은 그대로 둔다 (괄호 원문을 다시 로마자로 읽지 않게)
  const BILING = /^[^가-힣()]*[A-Za-z][^가-힣()]*\s\([^()]*[가-힣][^()]*\)$/;
  const part = x => { const t = sq(x); if (BILING.test(t)) return x; const pm = /^([^\p{L}\p{N}]+)([가-힣][\s\S]*)$/u.exec(t); let e = exact.get(t) ?? (pm && exact.get(pm[2]) != null ? pm[1] + exact.get(pm[2]) : null) ?? slotPat(t) ?? units(t); if (HAN.test(e) && !window.__i18nStrict) { const ws = e.match(/[가-힣]+/g); e = route(e, p => romanize(p, 1)) ?? (!nameLike(e) && ws.some(w => COMMONW.test(w) || NOTNAME.test(w)) ? e.replace(/[가-힣][가-힣\d]*/g, wordKo).replace(/\s{2,}/g, ' ').replace(/^[\s,]+|[\s,]+$/g, '') : romanize(e, 1)); if (HAN.test(e) && keepKo(e)) e = placeEn(e); } e = flr(e); return e !== t ? x.replace(t, e) : x; };
  // 22차: 자리 값 자체가 짧은 틀 문장일 때('배우자, 자녀랑 같이') 그 틀로 옮긴다. 틀의 한국어가 두 글자 이상이고 결과에 한글이 없을 때만
  const slotPat = t => { if (t.length > 30 || !/[가-힣]{2}/.test(t) || !/[가-힣]\)?$/.test(t)) return null; /* 26차: '경기 강추위 (게임 날씨)'처럼 괄호로 끝나는 짧은 틀도 */ const k = lastP, r = look(t, 2); lastP = k; return r != null && !HAN.test(r) ? r : null; };
  // '망원동 floor 12 Apartment' -> '망원동 Apartment, floor 12' (집 이름 '망원동 12층 아파트': 층은 끝에 한 번, 10차 비평)
  const flr = s => s.replace(/\bfloor (\d+) ([^,?!.]+?)(?=$|[,?!.])/, '$2, floor $1');
  // hmin: only patterns whose own Korean is at least this many syllables (a key written for the whole text, not a short "🏆 {0}!")
  let lastP = null;
  // 159회차: 여러 문장을 이어 붙인 글에서는 자리 하나가 앞뒤 문장을 통째로 삼킨 틀을 쓰지 않는다 ('{r} 생활비 기준(..), ..'이 앞 문장들까지 {r}로 읽어 'Based on Moon(Estimated)..').
  //   find0의 앞쪽 지름길에서만 켜고, 문장마다 나눠 찾는 길이 실패하면 예전처럼 줄 전체 틀을 쓴다
  const JOIN = /[가-힣)\]'"\u2019\u201d\d%][.!?](?:['"\u2019\u201d)])?\s+\S/;
  let whole = false;
  const lookOne = (s, h) => { whole = true; try { return look(s, h); } finally { whole = false; } };
  function look(s, hmin = 0) {
    const one = whole; whole = false; // 자리 채우기가 안에서 look을 다시 부른다
    const e = exact.get(s);
    lastP = null;
    if (e != null) return e;
    for (const p of pats) {
      if (p.h < hmin || !s.includes(p.lit)) continue;
      const m = p.re.exec(s);
      if (!m) continue;
      if (p.lit === '역' && NOSTN.test(m[1] + '역') && !exact.has(sq(m[1]))) continue; // '상업지역'은 역 이름이 아니다
      if (p.names[0] === 'i' && p.re.source.startsWith('^(') && HAN.test(m[1])) continue; // 18차: '{i} {n}'의 {i}는 그림 글자 ('🚙 준중형 세단'이 i='준중형', 'Junjunghyeong Sedan')
      if (p.glue >= 0 && /^[가-힣]/.test(m[p.glue + 1])) continue;
      if (one && m.slice(1).some(c => JOIN.test(c + '|'))) continue;
      if (m.slice(1).some((c, i) => (p.mult?.[p.names[i]] && !NUM.test(c)) || (p.strict && /\S\s+\S/.test(c.trim()) && !NUM.test(c)))) continue;
      let v = p.v;
      // 직업({o})이 문장 가운데 오면 소문자로 ('Can I finish the small shop owner work today?', 11차 비평). 고유명사처럼 보이는 것(대문자 둘 이상)은 그대로
      p.names.forEach((n, i) => { const c = m[i + 1]; let x = p.mult?.[n] > 0 ? big(c, p.mult[n]) : p.who?.has(n) && /^[가-힣]{2,4}$/.test(sq(c)) && !exact.has(sq(c)) ? personEn(c) : (p.stn?.has(n) && stoEn(sq(c))) || part(c); if ((n === 'o' && v.indexOf('{o}') > 0 || (n === 'hh' || n === 'mode' || n === 'x' || n === 'ind' || /^r\d$/.test(n) || v === 'with my {0}') && v.indexOf('{' + n + '}') > 0 || n === 'a' && /\bI(?:'m| was) \{a\}/.test(v)) && exact.has(sq(c)) && /^[A-Z][a-z]+(?: [a-z&]+)*$/.test(x)) x = x[0].toLowerCase() + x.slice(1); else if ((n === 'hb' || n === 'pj') && v.indexOf('{' + n + '}') > 0 && /^[A-Z][a-z]+(?: |$)/.test(x) && !/^[A-Z][a-z]+ [A-Z]/.test(x)) x = x[0].toLowerCase() + x.slice(1); /* 23차: 취미, 전 직업은 문장 가운데서 소문자 ('busy with hiking mountains') */ v = v.split('{' + n + '}').join(x); });
      lastP = p; // 자리 채우기(part)가 안에서 look을 다시 불러 lastP를 바꾸므로 끝에 둔다 ('🌇 해넘이 도장: {0}..'가 그림 글자 떼기로 빠지던 것)
      return v.replace(/ {2,}/g, ' ').replace(/\ba (?=[aeio]|u(?!ni|s[aeu]))/g, 'an ').replace(/(?<!\.)\.\.(?!\.)/g, '.').replace(/ ([,.)])/g, '$1').replace(/\s?\(\)/g, '').replace(/^[:,]\s*/, '').trim();
    }
    return null;
  }
  // Numbers with Korean units that UI code glues together ("3,000원", "5분", "12초").
  const MON = ',Jan,Feb,Mar,Apr,May,Jun,Jul,Aug,Sep,Oct,Nov,Dec'.split(',');
  const units = s => s
    .replace(/(\d{4})년\s?(\d{1,2})월\s?(\d{1,2})일(?![가-힣])/g, (m, y, a, b) => MON[+a] ? MON[+a] + ' ' + b + ', ' + y : m)
    .replace(/(\d{1,2})월\s?(\d{1,2})일(?![가-힣])/g, (m, a, b) => MON[+a] ? MON[+a] + ' ' + b : m)
    .replace(/(\d[\d,.]*)\s?개월(?![가-힣])/g, (_, n) => n + (n === '1' ? ' month' : ' months'))
    .replace(/(^|[^\d])(\d{1,2})월(?![가-힣])/g, (m, p, a) => MON[+a] ? p + MON[+a] : m)
    .replace(/(\d[\d,.]*)\s?일(?![가-힣])/g, (_, n) => n + (n === '1' ? ' day' : ' days'))
    .replace(/(오전|오후|새벽|밤|저녁|아침|낮)?\s?(\d{1,2})시\s?(?:(\d{1,2})분|(반))?(?=[^가-힣]|$|부터|까지|에|쯤|경|반)/g, (m, ap, h, mi, half) => { if (half) mi = 30; if (ap === '새벽' && +h === 12) h = 0; let x = +h; if ((ap === '오후' || ap === '밤' || ap === '저녁') && x < 12) x += 12; return (m.startsWith(' ') ? ' ' : '') + x + ':' + String(mi || 0).padStart(2, '0'); })
    .replace(/(\d[\d,.]*)\s?(조|억|만|천)(\s?원)?(?=\s?(?:명|개|가구|곳|건|쌍)|$|[\s),.])/g, (_, n, u, w) => big(n, BIG[u]) + (w ? ' won' : ''))
    .replace(/(\d[\d,.]*)\s?원/g, '$1 won')
    .replace(/(\d[\d,.]*)\s?명(?![가-힣])/g, '$1 people')
    .replace(/(\d[\d,.]*)\s?가구(?![가-힣])/g, '$1 households')
    .replace(/(\d[\d,.]*)\s?곳(?![가-힣])/g, '$1 places')
    .replace(/(\d[\d,.]*)\s?(개|건)(?![가-힣])/g, '$1')
    .replace(/(\d[\d,.]*)\s?쌍(?![가-힣])/g, '$1 couples')
    .replace(/(\d[\d,.]*)\s?위(?![가-힣])/g, '#$1')
    .replace(/\b(\d{4})년(?![가-힣])/g, '$1')
    .replace(/(\d[\d,.]*)\s?분(?![가-힣])/g, '$1 min')
    .replace(/(\d[\d,.]*)\s?초(?![가-힣])/g, '$1s')
    .replace(/(\d[\d,.]*)\s?층(?![가-힣])/g, 'floor $1')
    .replace(/(\d+)\s?호선/g, 'Line $1')
    .replace(/(\d+)\s?번\s?출구/g, 'Exit $1')
    .replace(/오전\s?(\d+):00/g, '$1 am').replace(/오후\s?(\d+):00/g, '$1 pm').replace(/오전\s?(\d+)/g, '$1 am').replace(/오후\s?(\d+)/g, '$1 pm')
    .replace(/(^|[\s(])약\s(?=[\d+\-])/g, '$1about ').replace(/(^|[\s(])총\s(?=\d)/g, '$1total ').replace(/(^|[\s(])최대\s(?=\d)/g, '$1up to ').replace(/(^|[\s(])평균\s(?=\d)/g, '$1avg ')
    // Administrative unit counts: "2구 4읍 10면 15동" -> "2 gu, 4 eup, 10 myeon, 15 dong"
    .replace(/^(?:\d+(?:구|읍|면|동)\s?)+$/, m => (true ? m.trim().split(/\s+/).map(x => x.replace(/(\d+)(구|읍|면|동)/, (_, n, u) => n + ' ' + { 구: 'gu', 읍: 'eup', 면: 'myeon', 동: 'dong' }[u])).join(', ') : m));
  // Try the whole text, then with number units, then without a leading emoji or symbol prefix.
  // Look up a piece, also after dropping a leading number ("15° ") or emoji/symbol prefix ("🚦 ").
  const PRE = [/^([\d.,:°%-]+\s+)([\s\S]+)$/u, /^([\d.,°%-]*\s*[^\p{L}\p{N}"'(\[{<]+)([\s\S]+)$/u];
  function piece(k) {
    let r = look(k);
    if (r != null) return r;
    for (const re of PRE) { const m = re.exec(k); if (m && (r = look(m[2])) != null) return m[1] + r; }
    return null;
  }
  // Try the whole text, then with number units, then each comma separated part on its own
  // (place names in between stay Korean).
  const SENT = /(?<=[.!?。…~]|[요다죠네까])\s+(?=\S)/;
  const fmemo = new Map();
  function find(t) {
    if (fmemo.has(t)) return fmemo.get(t);
    if (fmemo.size > 8000) fmemo.clear();
    const r = find0(t);
    fmemo.set(t, r);
    return r;
  }
  function find0(t) {
    // 그림 글자 하나로 시작하는 줄('💭 광진구 이 길은..'): 그림 글자를 떼고 먼저 찾는다. 안 그러면 그림 글자가 이름 자리에 들어가 가운데로 옮겨진다 (10차)
    const em = !exact.has(t) && /^(\p{Extended_Pictographic}\uFE0F?\s+)([\s\S]*[가-힣][\s\S]*)$/u.exec(t);
    const emx = () => { const x = em && find(em[2]); return x != null && x !== false && !HAN.test(x) ? em[1] + x : null; };
    // A key written for the whole text ("🏆 {0} 도시철도 역 수집 완성! +{1} XP, {2}원") comes first: its own Korean covers most of the text,
    // so splitting at "!" or ", " (where a short pattern such as "🏆 {0}!" would romanize the rest as a name) is not tried
    if (!exact.has(t)) { const hc = (t.match(/[가-힣]/g) || []).length, w = hc && (lookOne(t, Math.ceil(hc * 0.6)) ?? look(t, Math.ceil(hc * 0.8))); if (w && !HAN.test(w)) return (em && lastP && !lastP.re.source.startsWith('^' + esc(em[1].trim())) && emx()) || w; }
    // 같은 그림 글자로 시작하는 키는 이름 자리가 길어도(한글 비율 기준에 못 미쳐도) 그림 글자 떼기보다 먼저 ('🌇 해넘이 도장: 강화 마니산 ..')
    // 그림 글자로 시작하는 키가 첫 문장이고 뒤에 다른 문장이 이어지면 거기서 나눈다. 그림 글자부터 떼면 첫 문장의 키를 못 찾는다 ('🌊 파도를 12번 이어서 넘었어요! ..')
    if (em && JOIN.test(t)) {
      const [first, ...rest] = t.split(SENT), a = rest.length ? look(first, 3) : null;
      if (a && !HAN.test(a) && (exact.has(first) || lastP?.re.source.startsWith('^' + esc(em[1].trim())))) { const b = find(rest.join(' ')); if (b && !HAN.test(b)) return a + ' ' + b; }
    }
    if (em) { const w2 = lookOne(t, 3); if (w2 && !HAN.test(w2) && lastP?.re.source.startsWith('^' + esc(em[1].trim()))) return w2; const x = emx(); if (x) return x; }
    // 키 자체가 쉼표를 품고 줄 전체에 맞으면(한글 6자 이상) 문장, 쉼표로 나누기보다 먼저 ('{0} {1} 시간, {2}(으)로 가 볼까요?'가 '동네' 뒤에서 잘려 'It's Jung Walk', 10차 비평)
    if (!exact.has(t) && t.includes(', ')) { const w0 = lookOne(t); if (w0 && !HAN.test(w0) && lastP && lastP.h >= 6 && /, /.test(lastP.re.source)) return w0; }
    // Several sentences in one text node (citizen talk, news): when every sentence has its own entry, use those.
    if (!exact.has(t)) {
      const ss = t.split(SENT);
      if (ss.length > 1 && ss.length < 12) {
        // Greedy: the longest run of sentences that translates fully, from the left.
        const out = [];
        for (let i = 0; i < ss.length;) {
          let j = ss.length, r = null;
          for (; j > i; j--) { if (j - i === ss.length) continue; const q = ss.slice(i, j).join(' '), x = JOIN.test(q) ? lookOne(q, 3) : find(q); if (x != null && !HAN.test(x)) { r = x; break; } }
          if (r == null) { out.length = 0; break; }
          out.push(r); i = j;
        }
        if (out.length) return out.join(' ');
      }
      // "Name, description" titles: when every comma part has its own entry, use those.
      // 다만 키 자체가 그 쉼표를 품고 줄 전체에 맞으면 그 키가 먼저 ('{0} {1} 시간, {2}(으)로 가 볼까요?', 10차 비평 'It's Jung Walk')
      if (t.includes(', ')) {
        const ps = t.split(', '), out = [];
        for (let i = 0; i < ps.length && ps.length < 12;) {
          let j = ps.length, r = null;
          for (; j > i; j--) { if (j - i === ps.length) continue; const x = ps.slice(i, j).join(', '); r = piece(x) ?? piece(units(x)); if (r != null && !HAN.test(r)) break; r = null; }
          if (r == null) { out.length = 0; break; }
          out.push(r); i = j;
        }
        if (out.length) return out.join(', ');
      }
    }
    let r = piece(t);
    if (r != null) return r;
    const u = units(t);
    if (u !== t && (r = piece(u)) != null) return r;
    if (u.includes(', ')) {
      const ps = u.split(', ').map(sq), out = ps.map(x => piece(x) ?? x);
      if (out.some((x, i) => x !== ps[i])) return out.join(', ');
    }
    // Otherwise translate the sentences that have entries and keep the rest.
    const ss = u.split(SENT);
    if (ss.length > 1) {
      const out = ss.map(x => find(x) ?? x);
      if (out.some((x, i) => x !== ss[i])) return out.join(' ');
    }
    // 사전 낱말 묶음이 띄어쓰기로 이어진 짧은 줄('점심 식사 외출 동료'): 왼쪽부터 가장 긴 사전 묶음으로 나눠 쉼표로 (모두 사전에 있을 때만)
    const ws = u.split(' ');
    if (ws.length > 1 && ws.length < 7) {
      const out = [];
      for (let i = 0; i < ws.length;) { let j = ws.length, e = null; for (; j > i; j--) { e = exact.get(ws.slice(i, j).join(' ')); if (e != null && !HAN.test(e) && !/\{/.test(e)) break; e = null; } if (e == null) { out.length = 0; break; } out.push(e); i = j; }
      if (out.length > 1) return out.join(', ');
    }
    return u !== t ? u : null;
  }
  // Revised Romanization for proper names left over (people, places, shops) so English players can read them.
  const I0 = ['g', 'kk', 'n', 'd', 'tt', 'r', 'm', 'b', 'pp', 's', 'ss', '', 'j', 'jj', 'ch', 'k', 't', 'p', 'h'];
  const V0 = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'];
  const F0 = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'ng', 't', 't', 'k', 't', 'p', 't'];
  const FL = { 1: 'g', 2: 'kk', 4: 'n', 7: 'd', 8: 'r', 16: 'm', 17: 'b', 19: 's', 20: 'ss', 22: 'j', 23: 'ch', 25: 't', 26: 'p', 27: '' };
  // rc: 뜻 없이 로마자로 읽은 횟수 (사전, 지명 줄기가 아닌 조각). 목록의 이름이 로마자로만 읽혔으면 한국어를 괄호로 함께 보인다 (17차, 사용자 규칙)
  let rc = 0;
  function roman(w) {
    if (!STEMS.has(w) && !FIX[w] && /[가-힣]/.test(w)) rc++;
    const cs = [...w].map(c => { const q = c.charCodeAt(0) - 0xAC00; return q >= 0 && q < 11172 ? [Math.floor(q / 588), Math.floor(q % 588 / 28), q % 28] : null; });
    let o = '';
    cs.forEach((c, i) => {
      if (!c) { o += w[i]; return; }
      const n = cs[i + 1];
      let f = F0[c[2]];
      if (n && c[2]) {
        if (n[0] === 11 && FL[c[2]] != null) f = '';
        else if (n[0] === 2 || n[0] === 6) f = f === 'k' ? 'ng' : f === 't' ? 'n' : f === 'p' ? 'm' : f;
        else if (n[0] === 5 && (f === 'l' || f === 'n')) f = 'l';
        else if (n[0] === 5) f = f === 'k' ? 'ng' : f === 't' ? 'n' : f === 'p' ? 'm' : f;
      }
      let ini = I0[c[0]];
      const p = cs[i - 1];
      if (p && p[2]) {
        if (c[0] === 11 && FL[p[2]] != null) ini = FL[p[2]];
        else if (c[0] === 2 && F0[p[2]] === 'l') ini = 'l'; // ㄹ 뒤 ㄴ은 ㄹㄹ로 소리 남 (별내 Byeollae, 로마자 표기법 3장 1항)
        else if (c[0] === 5) ini = (F0[p[2]] === 'l' || F0[p[2]] === 'n') ? 'l' : 'n';
      } else if (!p && c[0] === 5) ini = 'r';
      o += ini + V0[c[1]] + f;
    });
    return o;
  }
  const SUF = [[/(?<=[가-힣]{2})\s?경찰서$/, ' Police Station'], [/(?<=[가-힣]{2})\s?소방서$/, ' Fire Station'], [/(?<=[가-힣\d]{2})지구대$/, ' Police Precinct'], [/(?<=[가-힣\d]{2})파출소$/, ' Police Box'], [/(?<=[가-힣]{2})국제공항$/, ' International Airport'], [/(?<=[가-힣]{2})공항$/, ' Airport'], [/특별자치도$/, ' Special Self-Governing Province'], [/특별자치시$/, ' Special Self-Governing City'], [/광역시$/, ' Metropolitan City'], [/특별시$/, ' Special City'], [/(?<=^(?:경기|강원|제주|경상|전라|충청|평안|황해|함경|[가-힣]{2}[북남]))도$/, '-do'], [/사거리$/, ' Intersection'], [/(?<=[가-힣]{2})관광호텔$/, ' Tourist Hotel'], [/(?<=[가-힣]{2})호텔$/, ' Hotel'], [/오거리$/, ' Five-way Junction'], [/삼거리$/, ' Junction'], [/역$/, ' Station'], [/입구$/, ' Entrance'], [/빌딩$/, ' Building'], [/타워$/, ' Tower'], [/대교$/, ' Bridge'], [/시장$/, ' Market'], [/광장$/, ' Plaza'], [/어린이공원$/, " Children's Park"], [/근린공원$/, ' Neighborhood Park'], [/체육공원$/, ' Sports Park'], [/(?<=[가-힣]{2})(?:소|쌈지)공원$/, ' Pocket Park'], [/한강\s?공원$/, ' Hangang Park'], [/공원$/, ' Park'], [/마을마당$/, ' Village Garden'], [/쉼터$/, ' Rest Area'], [/대학교$/, ' University'], [/터널$/, ' Tunnel'], [/궁$/, 'gung Palace'], [/병원$/, ' Hospital'], [/마트$/, ' Mart'], [/약국$/, ' Pharmacy'], [/식당$/, ' Restaurant'], [/편의점$/, ' Convenience Store'], [/정육점$/, ' Butcher'], [/꽃집$/, ' Flower Shop'], [/서점$/, ' Bookstore'], [/(?<=[가-힣]{2})문고$/, ' Books'], [/베이커리$/, ' Bakery'], [/(?<=[가-힣]{2})슈퍼$/, ' Supermarket'], [/반찬$/, ' Side Dishes'], [/학교$/, ' School'], [/구$/, '-gu'], [/동$/, '-dong'], [/시$/, '-si'], [/군$/, '-gun'], [/읍$/, '-eup'], [/면$/, '-myeon'], [/(?<=[가-힣]{2})대로$/, '-daero'], [/(?<=[가-힣]{2})로$/, '-ro'], [/(?<=[가-힣]{2})길$/, '-gil']];
  const SUR = { 김: 'Kim', 이: 'Lee', 박: 'Park', 최: 'Choi', 정: 'Jung', 강: 'Kang', 조: 'Cho', 윤: 'Yoon', 장: 'Jang', 임: 'Lim', 한: 'Han', 오: 'Oh', 서: 'Seo', 신: 'Shin', 권: 'Kwon', 황: 'Hwang', 안: 'Ahn', 송: 'Song', 류: 'Ryu', 유: 'Yoo', 전: 'Jeon', 홍: 'Hong', 고: 'Ko', 문: 'Moon', 양: 'Yang', 손: 'Son', 배: 'Bae', 백: 'Baek', 허: 'Heo', 노: 'Noh', 심: 'Shim', 하: 'Ha', 곽: 'Kwak', 성: 'Sung', 차: 'Cha', 주: 'Joo', 우: 'Woo', 구: 'Koo', 민: 'Min', 진: 'Jin', 나: 'Na', 지: 'Ji', 엄: 'Eom', 변: 'Byun', 채: 'Chae', 원: 'Won', 천: 'Cheon', 방: 'Bang', 공: 'Kong', 현: 'Hyun', 함: 'Ham', 염: 'Yeom', 여: 'Yeo', 석: 'Seok', 추: 'Choo', 도: 'Do', 소: 'So', 설: 'Seol', 선: 'Sun', 마: 'Ma', 길: 'Gil', 표: 'Pyo', 명: 'Myung', 기: 'Ki', 반: 'Ban', 왕: 'Wang', 금: 'Geum', 옥: 'Ok', 육: 'Yuk', 인: 'In', 맹: 'Maeng', 제: 'Je', 모: 'Mo', 남: 'Nam', 탁: 'Tak', 국: 'Kook', 어: 'Eo', 은: 'Eun', 편: 'Pyeon', 용: 'Yong', 예: 'Ye', 경: 'Kyung', 봉: 'Bong', 사: 'Sa', 부: 'Boo', 가: 'Ka', 복: 'Bok', 태: 'Tae', 목: 'Mok', 형: 'Hyung', 피: 'Pi', 두: 'Doo', 감: 'Kam', 음: 'Eum', 빈: 'Bin', 동: 'Dong', 온: 'On', 호: 'Ho', 범: 'Beom', 좌: 'Jwa', 팽: 'Paeng', 승: 'Seung', 간: 'Kan', 상: 'Sang', 시: 'Si', 갈: 'Gal', 위: 'Wi', 연: 'Yeon', 단: 'Dan', 견: 'Gyeon', 당: 'Dang' };
  const cap = x => x.charAt(0).toUpperCase() + x.slice(1);
  const stoEn = st => STO[st] || (OWN.has(st) ? cap(roman(st)) : null);
  let placing = 0; // 지명, 역 이름을 읽는 중 (성씨 규칙을 쓰지 않음)
  const FIX = { 경남공고: 'Gyeongnam Technical High School', 서울대입구: "Seoul Nat'l Univ.", 홍대입구: 'Hongik Univ.', 건대입구: 'Konkuk Univ.', 숙대입구: "Sookmyung Women's Univ.", 성신여대입구: "Sungshin Women's Univ.", 총신대입구: 'Chongshin Univ.', 서울: 'Seoul', 부산: 'Busan', 대구: 'Daegu', 인천: 'Incheon', 광주: 'Gwangju', 대전: 'Daejeon', 울산: 'Ulsan', 세종: 'Sejong', 경기: 'Gyeonggi', 강원: 'Gangwon', 충북: 'Chungbuk', 충남: 'Chungnam', 전북: 'Jeonbuk', 전남: 'Jeonnam', 경북: 'Gyeongbuk', 경남: 'Gyeongnam', 제주: 'Jeju', 종로: 'Jongno', 한강: 'Han River', 수지구: 'Suji-gu', 신문로: 'Sinmunno' };
  // 뜻 있는 낱말과 글자가 같은 땅 이름: 역, 시, 구 앞에서는 사전 뜻으로 읽지 않는다 (화성시 'Mars-si', 남동구 'SE-gu')
  const OWN = new Set('신정 남성 토성 대화 국수 보정 도심 구성 신포 화성 남동 예산'.split(' '));
  // 역 이름의 공식 영문 (역 안 표지판 signEn과 같게). 나머지 역은 사전, 로마자 순서로 읽는다
  const STO = { 충정로: 'Chungjeongno', 충무로: 'Chungmuro', 남구로: 'Namguro', 신정네거리: 'Sinjeongnegeori', 신목동: 'Sinmokdong', 청구: 'Cheonggu', 강동: 'Gangdong', 학여울: 'Hangnyeoul', 을지로입구: 'Euljiro 1-ga', 둔촌오륜: 'Dunchon Oryun', 북한산보국문: 'Bukhansan Bogungmun', 북한산우이: 'Bukhansan Ui' };
  // Place type words inside a name ('혜화동 근무지', '성수동 크리에이티브 지구'): read as English words, never romanized (9th critic: Geunmuji, Saenghwalgwon)
  const PW = { 및: 'and', 관광: 'tourist', 지구: 'district', 지역: 'area', 구역: 'zone', 상업: 'commercial', 주거: 'residential', 공업: 'industrial', 녹지: 'green', 금융업무지구: 'financial business district', 금융지구: 'financial district', 관광지구: 'tourist district', 산업지구: 'industrial district', 업무지구: 'business district', 사거리: 'Intersection', 오거리: 'Five-way Junction', 삼거리: 'Junction', 상업지구: 'commercial district', 근무지: 'workplace', 생활권: 'area', 일터: 'workplace', 집: 'home', 동네: 'neighborhood', 학교: 'school', 주택가: 'residential area', 단지: 'complex', 골목: 'alley', 거리: 'street', 시내: 'downtown', 상가: 'shops', 사무실: 'office', 오피스: 'office', 본관: 'main building', 캠퍼스: 'campus', 근처: 'nearby', 사옥: 'office building' };
  // 역 이름: #near, 지하철 안내와 같은 표(en.json의 역 이름 줄기)로 읽고 ' Station'을 붙인다. '서울역역'처럼 겹친 역은 하나로
  //   (11차 비평: 'Jongno3가역', 'Seoul Station Station', 'Gosokteomineol Station'). 지역, 구역, 무역 같은 낱말은 역 이름이 아니다
  const STN = /^[가-힣\d.]*[가-힣\d]역+$/, NOSTN = /(?:상업|주거|공업|녹지|관할|개발|보호|금지|통제|위험|제한|관광|특별|흡연|금연|주차|해당|인근|이웃|해안|산간|농촌|도시|일부|피해|재난|격리|전)(?:지역|구역)$|^(?:지역|구역|영역|무역|권역|광역|해역|유역|전역|수역)$/;
  function stnEn(w) {
    const w1 = w.replace(/역+$/, '역'), st = w1.slice(0, -1);
    const o = stoEn(st); if (o) return o + ' Station';
    const e0 = exact.get(st);
    if (e0 != null && !HAN.test(e0) && e0.length < 48) return /[Ss]tation$/.test(e0) ? e0.replace(/station$/, 'Station') : e0 + ' Station';
    if (NOSTN.test(w) && !/역역$/.test(w)) return null;
    const ex = exact.get(w1); if (ex != null && !HAN.test(ex) && ex.length < 40) return ex.replace(/ Stn\.$/, ' Station').replace(/(?: Station)+$/, ' Station');
    const g = /^([가-힣]+)(\d+)가$/.exec(st);
    placing++; let r; try { r = g ? (FIX[g[1]] || cap(roman(g[1]))) + ' ' + g[2] + '-ga' : romanWord(st, 0, [st]); } finally { placing--; } // 역 이름에는 성씨 규칙을 쓰지 않는다 (Noh Ryangjin)
    return (r + ' Station').replace(/(?: Station)+$/, ' Station');
  }
  const stnName = t => (stnEn(sq(t).replace(/역+$/, '') + '역') || placeEn(t)).replace(/ Station$/, ''); // data-st: '역' 없이 적은 역 이름 (노선도)
  function romanWord(w, i, all) {
    const fz = /^([가-힣\d]*[가-힣])119(안전센터|지역대)$/.exec(w); if (fz) return romanWord(fz[1], i, all) + (fz[2] === '지역대' ? ' 119 Local Unit' : ' 119 Safety Center'); // 군남119지역대
    const m = /^([가-힣]+)(.*)$/.exec(w);
    if (!m) return w;
    if (FIX[m[1]]) return FIX[m[1]] + m[2];
    if (PW[m[1]]) return PW[m[1]] + m[2];
    if (STN.test(m[1]) && !m[2]) { const r = stnEn(m[1]); if (r) return r; }
    if (/^호텔[가-힣]{2,}$/.test(m[1])) return 'Hotel ' + romanWord(m[1].slice(2), 0, [m[1]]) + m[2]; // 호텔국도 -> Hotel Gukdo
    // '금융업무지구', 'OO지구': 지구는 구(-gu)가 아니라 종류 말 (11차 비평: Geumyungeommuji-gu)
    const known = x => { const e = x.length >= 2 && !OWN.has(x) && exact.get(x); return e && !HAN.test(e) && e.length < 40 ? e : null; };
    const za = NOSTN.test(m[1] + '') && /^([가-힣]+?)(지역|구역)$/.exec(m[1]); // '상업지역', '관할구역': 역 이름이 아니라 종류 말
    if (za) { const a = PW[za[1]] || known(za[1]); return (a ? a.toLowerCase() : cap(roman(za[1]))) + (za[2] === '지역' ? ' area' : ' zone') + m[2]; }
    const dz = /^([가-힣]+?)((?:업무|상업|관광|산업|금융)?지구)$/.exec(m[1]);
    if (dz && dz[1].length >= 1 && !/^(?:지구)$/.test(m[1])) { const k2 = dz[1] + dz[2]; if (PW[k2]) return PW[k2] + m[2]; const a = known(dz[1]); return (a ? a : cap(roman(dz[1]))) + ' ' + PW[dz[2]] + m[2]; }
    // 사전에 있는 말이 사람 이름 규칙보다 먼저 ('서울숲'이 'Seo Ulsup'으로, 10차 비평)
    if (known(m[1])) return known(m[1]) + m[2];
    // 사전에 있는 두 말이 붙은 것 ('점심식사' -> 'Lunch meal', '서울숲코오롱..'은 아래 placeEn이 나눈다)
    if (!SUF.some(([re]) => re.test(m[1]))) for (let i = 2; i <= m[1].length - 2; i++) { const a = known(m[1].slice(0, i)), b = known(m[1].slice(i)); if (a && b && !/ /.test(a + b)) return a + ' ' + b.toLowerCase() + m[2]; }
    let k = m[1], tail = '';
    // A lone 2 to 4 syllable word that starts with a common surname reads as a person: Surname Given-name.
    if (!placing && !STEMS.has(k) && all.length <= 2 && k.length === 3 && SUR[k[0]] && !SUF.some(([re]) => re.test(k)) && !/[리로길문산천강섬봉도]$/.test(k)) return SUR[k[0]] + ' ' + cap(roman(k.slice(1))) + m[2];
    // Up to two suffixes, outer first: 서울대입구역 -> Seoul Nat'l Univ. + Station, 을지로입구역 -> Euljiro + Entrance + Station
    // After each suffix strip look the stem up in en.json too: 디지털미디어시티역 -> Digital Media City + Station
    for (let j = 0; j < 2 && !FIX[k] && !known(k); j++) { const f = SUF.find(([re]) => k.length >= 2 && re.test(k)); if (!f || (j && /^-(?:gu|si|gun)$/.test(tail) && f[1] === '-dong') || (j && /^-(?:dong|myeon|eup)$/.test(tail))) break; tail = f[1] + tail; k = k.replace(f[0], ''); } // 성동구, 강동구: 구 앞의 동은 이름 (12차 비평: Seong-dong-gu). 서구동, 개군면: 동, 면 앞의 구, 군, 시도 이름 (27차: Seo-gu-dong)
    // 28차 비평: 행정동 이름의 줄기는 이름이다 (대전 은행동이 'Bank-dong', 시장동이 ' Market-dong')
    return (FIX[k] || (/^-(?:dong|myeon|eup)$/.test(tail) ? '' : known(k)) || cap(roman(k))) + tail + m[2];
  }
  // Only short leftovers (names) are romanized; a long untranslated sentence stays Korean so it is easy to spot.
  // Key hints and decorations around a phrase ("F  빼앗기", "빼앗기 (F)", "[E] 노래 부르기"): translate the Korean core.
  function core(t) {
    const m = /^([^가-힣]*?)([가-힣][\s\S]*[가-힣][.!?]?)([^가-힣]*)$/.exec(t);
    if (!m || (!m[1] && !m[3])) return null;
    const r = find(m[2]);
    return r == null ? null : m[1] + r + m[3];
  }
  // Words that end like verbs, actions or sentences are UI text, not names: never romanize those.
  const NOTNAME = /(?:하기|기|다|요|죠|까|니다|세요|함|됨|중|게)$/;
  const NAMEOK = /^(?:경기|부산|대구|인천|광주|대전|울산|세종|강원|충북|충남|전북|전남|경북|경남|제주|서울|이태원|종로|명동|홍대|신촌|여의도|잠실|강남|강북|한강|남산|청계천)$/;
  const PLACEW = /(?:빌딩|타워|구|동|시|군|읍|면|리|로|길|역|도|가|교|산|천|강|섬|봉|문|궁|사|원|관|장|센터|병원|공원|광장|시장|은행|우체국|대교|터널|마을|거리|골목|공항|항|해변|호수|숲|대학교|학교)$/;
  const NDONG = /^(?!제\d)[가-힣]{1,4}[1-9]\d?(?:\.[1-9]\d?)*동$/; // 번호 동 (중1동, 초량2동): 이름
  const nameLike = t => { if (NDONG.test(t)) return true; const ws = t.match(/[가-힣]+/g) || []; if (!ws.length || ws.length > 3) return false; if (ws.length === 1 && ws[0].length === 3 && SUR[ws[0][0]]) return true; return ws.every(w => FIX[w] || NAMEOK.test(w) || (w.length >= 2 && PLACEW.test(w))); };
  // Apartment and brand names (Latin letters mixed in, or loanwords such as 아이클래스) romanize into gibberish: keep them Korean (5th critic, taxi list)
  const BRAND = /아파트|빌라|맨션|오피스텔|캐슬|팰리스|하이츠|타운$|아이파크|푸르지오|래미안|힐스테이트|더샵|편한세상/;
  // 외래어 음절(국어 고유어와 한자어 지명에 거의 없는 소리): 한 낱말에 둘 이상이면 외래어 이름으로 본다 ('갤러리아포레', '코오롱디지털타워', 10차 비평)
  const LOANSY = /[갤밸렉텔펠쉐웰롱디티레테페베케데메헤뷰퓨튜듀큐크트프브스즈츠클플블래그렌센펜벨젤켈델엘앤팰캐섹]/g;
  const SUFW = /(?:역|입구|빌딩|타워|광장|공원|시장|구|동|로|길)$/;
  const dictW = w => { for (let x = w, j = 0; j < 3 && x.length >= 2; j++) { const e = exact.get(x); if (e != null && !HAN.test(e) && e.length < 40) return j ? romanWord(w, 0, [w]) : e; const y = x.replace(SUFW, ''); if (y === x) break; x = y; } return null; };
  const loanW = w => w.length >= 3 && (w.match(LOANSY) || []).length >= 2 && !dictW(w);
  const keepKo = t => HAN.test(t) && (/[가-힣][A-Za-z]|[A-Za-z][가-힣]/.test(t) || BRAND.test(t) || (t.match(/[스트크프브블즈츠클래플]/g) || []).length > 1 || (t.match(/[가-힣]+/g) || []).some(loanW)); // 플: 한신휴플러스 (6차, 위치판 건물 줄도 같은 규칙)
  function romanize(t, force) {
    if (keepKo(t)) return placeEn(t); // 외래어, 단지 이름: 사전 조각과 종류로 (한글로 남기지 않는다)
    t = t.replace(/(\d+)\s?번\s?출구/g, 'Exit $1').replace(/(\d+)\s?번\s?출입구/g, 'Entrance $1'); // 역 출구 번호: '1번출구'가 'Beonchul-gu'(구)로 읽히던 것
    const words = t.match(/[가-힣]+/g) || [];
    if (!words.length || words.length > 4 || words.join('').length > 14) return t;
    if (!force && !NDONG.test(t) && words.some(w => NOTNAME.test(w) && !NAMEOK.test(w) && !/(?:구|동|시|군|읍|면|리|로|길|역|도|가|교|산|천|강|섬|봉|문|궁|사|원|관|장|센터|병원|공원|광장|시장|은행|우체국)$/.test(w))) return t;
    t = t.replace(/[가-힣\d.]*[가-힣\d]역+(?![가-힣])/g, w => (STN.test(w) && stnEn(w)) || w);
    // 28차 비평: 번호 동(초량2동, 수진1동)은 장소판과 같은 'Choryang 2-dong' ('Choryang2Dong (동)'이던 것)
    return t.replace(/([가-힣]+)(\d+)가(?![가-힣])/g, (_, w, n) => cap(roman(w)) + ' ' + n + '-ga').replace(/([가-힣]{1,4})([1-9]\d?(?:\.[1-9]\d?)*)동(?![가-힣])/g, (m, w, n) => w === '제' ? m : cap(roman(w)) + ' ' + n + '-dong').replace(/[가-힣][가-힣\d]*/g, (w, i) => romanWord(w, i, words));
  }
  // A place or person name the game marked (data-pl, data-pn): in English it is never left in Hangul.
  // Each word: dictionary, type word, else romanized; a loanword or brand word (romanizes into gibberish) is dropped and leaves its type ('Apartment complex').
  const PTYPE = [[/아파트(?:\d*단지)?$/, 'Apartment complex'], [/오피스텔$/, 'Officetel'], [/(?:빌라|맨션|하이츠|캐슬|팰리스|빌)$/, 'Residences'], [/센터$/, 'Center'], [/타워$/, 'Tower'], [/(?:빌딩|사옥)$/, 'Building'], [/플라자$/, 'Plaza'], [/호텔$/, 'Hotel'], [/(?:몰|마트)$/, 'Mall'], [/밸리$/, 'Office park'], [/(?:타운|아이파크|푸르지오|래미안|힐스테이트|더샵|편한세상|자이)$/, 'Apartment complex']];
  // 흔한 외래어 조각: 이름이 이 조각과 영문으로만 되어 있으면 영어 낱말로 ('서울숲IT밸리' -> 'Seoul Forest IT Valley')
  const LW = { 갤러리아: 'Galleria', 포레: 'Foret', 디지털: 'Digital', 테크노: 'Techno', 테크: 'Tech', 밸리: 'Valley', 타워: 'Tower', 센터: 'Center', 플라자: 'Plaza', 시티: 'City', 파크: 'Park', 스퀘어: 'Square', 트윈: 'Twin', 마트: 'Mart', 빌딩: 'Building', 오피스: 'Office', 비즈: 'Biz', 벤처: 'Venture', 그린: 'Green', 리버: 'River', 스카이: 'Sky', 센트럴: 'Central', 프라임: 'Prime', 그랜드: 'Grand', 아이티: 'IT', 포레스트: 'Forest', 힐: 'Hill', 뷰: 'View', 메디컬: 'Medical', 스포츠: 'Sports', 아트: 'Art', 하우스: 'House', 스테이션: 'Station' };
  function loanEn(w) {
    const out = [];
    for (let i = 0; i < w.length;) {
      const L = /^[A-Za-z0-9]+/.exec(w.slice(i));
      if (L) { out.push(L[0]); i += L[0].length; continue; }
      let j = w.length, e = null;
      for (; j > i + 1; j--) { const x = w.slice(i, j); if ((e = LW[x] || (i === 0 && j < w.length && dictW(x)))) break; }
      if (!e) return null;
      out.push(e); i = j;
    }
    return out.join(' ');
  }
  // 12차 비평: 택시 건물 이름의 44 %가 12자 넘는 로마자 덩어리 ('Hyeondaehaiperion', 'Seoul Gukjegeumyung Center Sseuri Aiepeussi-dong').
  //   긴 한 낱말(한글 4자 이상)은 아는 조각(뜻 말, 외래어, 단지 이름, 서울 동과 역 이름 줄기)으로 나눠 조각마다 영어나 로마자로 읽는다.
  //   남는 모르는 부분이 길면 두 음절씩 끊는다. 'X동'은 X가 외래어나 뜻 말이면 행정동이 아니라 건물 한 동이다 ('아이에프씨동' -> 'IFC').
  const SEGW = Object.fromEntries(('안전센터=Safety Center|지역대=Local Unit|지구대=Police Precinct|파출소=Police Box|아파트=Apartment|오피스텔=Officetel|빌딩=Building|타워=Tower|센터=Center|센타=Center|사옥=Office|회관=Hall|오피스=Office|시티=City|타운=Town|뉴타운=New Town|주상복합=Mixed-use|복합=Complex|건물=Building|상가=Shops|근린=Neighborhood|병원=Hospital|의원=Clinic|학교=School|대학교=University|호텔=Hotel|청사=Government Building|지방법원=District Court|법원=Court|검찰청=Prosecutors Office|경찰청=Police Agency|경찰서=Police Station|소방서=Fire Station|구청=District Office|시청=City Hall|우체국=Post Office|교회=Church|성당=Cathedral|도서관=Library|체육관=Gym|기념관=Memorial Hall|박물관=Museum|미술관=Art Museum|연구원=Institute|연구소=Institute|재단=Foundation|협회=Association|연합회=Federation|중앙회=Federation|은행=Bank|증권=Securities|보험=Insurance|생명=Life|화재=Fire|해상=Marine|건설=Construction|전자=Electronics|산업=Industry|개발=Development|공사=Corporation|공단=Corporation|본사=Headquarters|본관=Main Building|별관=Annex|신관=New Building|주차장=Parking|시장=Market|종합=General|한국=Korea|국제=International|금융=Finance|지식=Knowledge|과학=Science|기술=Technology|선수촌=Athletes Village|아시아=Asia|올림픽=Olympic|월드=World|중앙=Central|동부=East|서부=West|남부=South|북부=North|주택=Housing|연립=Row Houses|맨션=Mansion|빌라=Villa|회사=Company|공장=Factory|교육=Education|문화=Culture|예술=Arts|체육=Sports|복지=Welfare|노인=Senior|어린이=Children|청소년=Youth|여성=Women|기독교=Christian|불교=Buddhist|천주교=Catholic|방송=Broadcasting|신문=Newspaper|언론=Press|기념=Memorial|세계=World|평화=Peace|미래=Future|섬유=Textile|자동차=Motors|전력=Power|가스=Gas|석유=Oil|철도=Railway|터미널=Terminal|물류=Logistics|유통=Retail|백화점=Department Store|쇼핑=Shopping|면세점=Duty Free|시네마=Cinema|극장=Theater|강변=Riverside|무역=Trade|래미안=Raemian|푸르지오=Prugio|힐스테이트=Hillstate|자이=Xi|아이파크=I-Park|롯데캐슬=Lotte Castle|롯데=Lotte|캐슬=Castle|더샵=The Sharp|편한세상=Pyeonhan Sesang|센트레빌=Centreville|쉐르빌=Cherville|현대=Hyundai|삼성=Samsung|삼성전자=Samsung Electronics|대림=Daelim|대우=Daewoo|쌍용=Ssangyong|한화=Hanwha|두산=Doosan|효성=Hyosung|우성=Woosung|한신=Hanshin|벽산=Byucksan|건영=Kunyoung|한라=Halla|동아=Dong-A|극동=Kukdong|금호=Kumho|코오롱=Kolon|에스케이=SK|엘지=LG|케이티=KT|씨제이=CJ|지에스=GS|포스코=POSCO|신한=Shinhan|농협=NH|대성=Daesung|경남=Kyungnam|홈타운=Hometown|아크로=Acro|브라운스톤=Brownstone|하이엔드=High-end|에이스=Ace|아너스빌=Honorsville|아너스=Honors|디오빌=Dioville|위브=Weve|르네상스=Renaissance|앰배서더=Ambassador|팰리스=Palace|하이츠=Heights|블루밍=Blooming|리버뷰=Riverview|스카이=Sky|그린=Green|블루=Blue|골드=Gold|골든=Golden|드림=Dream|스타=Star|트윈=Twin|파라곤=Paragon|하이=Hi|빌리지=Village|뉴=New|웰=Well|라이프=Life|플러스=Plus|프라자=Plaza|플라자=Plaza|벤처=Venture|비즈니스=Business|비즈=Biz|디지털=Digital|테크노=Techno|테크=Tech|미디어=Media|멀티미디어=Multimedia|데이터=Data|허브=Hub|스퀘어=Square|퍼스트=First|프리미어=Premier|프리미엄=Premium|센트럴=Central|에버=Ever|휴먼=Human|웨스트=West|이스트=East|사우스=South|노스=North|윙=Wing|콘래드=Conrad|아이에프씨=IFC|하이페리온=Hyperion|메트로=Metro|파크=Park|홈=Home|하우스=House|아카데미=Academy|에코=Eco|모스트=Most|엠파이어=Empire|로얄=Royal|로열=Royal|프린스=Prince|베스트=Best|웨스턴=Western|채널=Channel|리저브=Reserve|스포츠=Sports|패션=Fashion|사이언스=Science|싸이언스=Science|밸리=Valley|벨리=Valley|큐브=Cube|디큐브=D-Cube|스톤=Stone|힐스=Hills|힐=Hill|뷰=View|리더스=Leaders|시그니쳐=Signature|씨티=City|플랫폼=Platform|시니어=Senior|클럽=Club|리더스뷰=Leaders View|슈페리움=Superium|포레스트=Forest|포레=Foret|시그니처=Signature|트리플=Triple|마스터=Master|오션=Ocean|레이크=Lake|갤러리아=Galleria|갤러리=Gallery|아트=Art|프라임=Prime|헤리티지=Heritage|그랜드=Grand|리버=River|스테이션=Station|메디컬=Medical|오피스타워=Office Tower|트레이드=Trade|인터내셔널=International|글로벌=Global|유니버시티=University|캠퍼스=Campus|코리아=Korea|서울=Seoul|한강=Han River|남산=Namsan|파이낸스=Finance|파이낸셜=Financial|컨벤션=Convention|아트홀=Art Hall|홀=Hall|메이저=Major|빌=Ville|텔=tel').split('|').map(x => x.split('=')));
  // 13차 비평: 외래어와 상표 조각 ('이비스'가 성씨 규칙으로 'Lee Biseu', '노보텔'이 'Noh Botel', '신세계'가 'Sin World'로 읽히던 것). 공식 영문 표기
  Object.assign(SEGW, Object.fromEntries('약국=Pharmacy|전시관=Exhibition Hall|건축=Architecture|도시=City|회관=Hall|입구=Entrance|정문=Main Gate|후문=Back Gate|주민센터=Community Center|운동장=Sports Ground|체육센터=Sports Center|교통공원=Traffic Park|새마을금고=Saemaeul Credit Union|아이스링크=Ice Rink|초교=Elementary School|중교=Middle School|도서관=Library|강의동=Lecture Hall|강의실=Lecture Room|연구동=Research Building|기숙사=Dormitory|학생회관=Student Union|스키장=Ski Resort|리조트=Resort|해수욕장=Beach|축제=Festival|놀이공원=Amusement Park|수목원=Arboretum|휴게소=Rest Area|야구장=Ballpark|경기장=Stadium|고등학교=High School|중학교=Middle School|초등학교=Elementary School|여자고등학교=Girls High School|마트=Mart|편의점=Convenience Store|슈퍼=Supermarket|식당=Restaurant|꽃시장=Flower Market|버스정류장=bus stop|정류장=Stop|정류소=Stop|대여소=Rental Station|이비스=Ibis|스타일=Styles|노보텔=Novotel|소피텔=Sofitel|부띠크=Boutique|모나코=Monaco|신세계=Shinsegae|코엑스=COEX|연세=Yonsei|연세대=Yonsei Univ.|경희=Kyung Hee|경희대=Kyung Hee Univ.|현대=Hyundai|롯데=Lotte|트럼프=Trump|스위트=Suites|페어몬트=Fairmont|세브란스=Severance|랜드마크=Landmark|월드마크=World Mark|스탠다드=Standard|차타드=Chartered|스테이트=State|에피소드=Episode|카이트=Kite|마스터즈=Masters|위워크=WeWork|포인트=Point|레스케이프=L’Escape|프레이저=Fraser|플레이스=Place|오크우드=Oakwood|프리미어=Premier|파르나스=Parnas|에쓰오일=S-Oil|케이씨씨=KCC|에프케이아이=FKI|아이에스=IS|힐스=Hills|더힐=The Hill|헬리오=Helio|웰츠=Wellz|앰배서더=Ambassador|메가=Mega|트리움=Trium|게이트웨이=Gateway|게이트=Gate|베어스=Bears|서비스=Service|포스트=Post|그레이트=Great|그레이츠=Greits|와이즈=Wise|스테이=Stay|해링턴=Harrington|라이즈=Ryse|링크=Link|토스뱅크=Toss Bank|뱅크=Bank|하이엔드=High End|에이스=Ace|플렉스=Plex|브이=V|마크=Mark|클래시스=Classys|르메이에르=Le Meilleur|리센츠=Ricenz|프레미어스=Premiers|엠코=Emco|스퀘어=Square|트윈=Twin|센트럴=Central|그랜드=Grand|타임스=Times|퍼스트=First|골드=Gold|스마트=Smart|크리스탈=Crystal|비즈니스=Business|비지니스=Business|스타=Star|제이=J|케이=K|에이=A|비=B|씨=C|디=D|이랜드=E-Land|스타벅스=Starbucks|커피=Coffee|컴포즈=Compose|할리스=Hollys|엠지씨=MGC|이디야=Ediya|투썸플레이스=A Twosome Place|커피빈=Coffee Bean|공차=Gong cha|파리바게뜨=Paris Baguette|뚜레쥬르=Tous les Jours|씨유=CU|세븐일레븐=7-Eleven|이마트=Emart|홈플러스=Homeplus|다이소=Daiso|별관=annex|본관=main building|신관=new wing|병원동=Hospital'.split('|').map(x => x.split('='))));
  // 18차 비평: 반만 옮긴 이름 ('Gyeonggi Sanggo', 'Gangbuk Culture Jeongbo Library', 'Hanyangdoseong Seonggwak 11Gugan', 'Real Estate Junggae Office')
  Object.assign(SEGW, Object.fromEntries('한양도성=Seoul City Wall|성곽=Fortress Wall|구간=Section|상고=Commercial High School|공고=Technical High School|고교=High School|여고=Girls High School|여중=Girls Middle School|정보=Information|중개사무소=Agency|부동산중개사무소=Real Estate Agency|부동산=Real Estate|번동=Beon-dong|순대=Sundae|찹쌀=Chapssal|신의주=Sinuiju|맥도날드=McDonald’s|해수욕장=Beach|도장=Stamp'.split('|').map(x => x.split('='))));
  const STEMS = new Set('봉천 관악 신림 남현 대학 청룡 역삼 강남 삼성 대치 논현 압구정 청담 개포 수서 신사 도곡 서초 반포 잠원 방배 양재 잠실 송파 신천 석촌 방이 가락 문정 여의도 영등포 당산 문래 신길 이태원 용산 한남 청파 이촌 후암 동자 갈월 남영 청운 종로 청운효자 사직 삼청 가회 인사 이화 혜화 평창 부암 창신 소공 을지로 장충 광희 신당 회현 서교 마포 연남 합정 상암 공덕 망원 아현 도화 성수 성동 왕십리 옥수 금호 행당 사근 응봉 노량진 동작 상도 사당 흑석 대방 신대방 화양 광진 자양 구의 광장 군자 중곡 회기 동대문 전농 청량리 장안 제기 용두 휘경 이문 답십리 공릉 노원 상계 중계 월계 하계 창천 서대문 연희 홍제 남가좌 현저 천연 충현 북아현 신촌 홍은 북가좌 돈암 성북 길음 안암 정릉 동선 보문 종암 장위 석관 마곡 강서 화곡 등촌 방화 공항 발산 가양 염창 구로 신도림 고척 개봉 가리봉 오류 온수 천왕 가산 금천 독산 시흥 양천 신정 신월 불광 은평 갈현 응암 진관 녹번 대조 증산 수색 수유 강북 미아 우이 인수 도봉 쌍문 방학 중화 중랑 면목 상봉 신내 망우 천호 강동 성내 암사 명일 고덕 상일 둔촌 강일 서울 시청 광화문 명동 홍대입구 독립문 연신내 창동 태릉입구 건대입구 선릉 교대 목동 마곡나루 김포공항 공항시장 남구로 구일 오류동 까치산 송정 우장산 증미 신목동 양평 오목교 양천구청 도림천 샛강 여의나루 선유도 마포구청 광흥창 상수 대흥 서강대 이대 애오개 충정로 숙대입구 삼각지 신용산 노들 남성 장승배기 보라매 신풍 대림 당곡 서원 금천구청 관악산 낙성대 개화 개화산 신방화 양천향교 새절 역촌 구파발 구산 가좌 독바위 무악재 경복궁 남태령 사평 서빙고 신반포 내방 구반포 이수 녹사평 종각 안국 충무로 동대입구 신설동 동묘앞 청구 신금호 약수 버티고개 한강진 서울숲 뚝섬 한양대 상왕십리 고려대 제기동 신답 마장 용답 장한평 학여울 개포동 구룡 한티 봉은사 삼성중앙 선정릉 강남구청 학동 신논현 언주 매봉 일원 복정 장지 가락시장 경찰병원 오금 개롱 마천 거여 둔촌오륜 몽촌토성 한성백제 송파나루 석촌고분 대청 삼전 잠실새내 잠실나루 강변 광나루 아차산 사가정 용마산 길동 굽은다리 강동구청 둔촌동 상일동 솔밭공원 솔샘 삼양 가오리 화계 월곡 상월곡 도봉산 수락산 녹천 돌곶이 마들 광운대 외대앞 석계 신이문 먹골 불암산 화랑대 봉화산 양원'.split(' ')), SEGMAX = 6;
  function segEn(w) {
    const s = w.replace(/[^가-힣]/g, '');
    if ((s.length < 4 && !(s.length >= 2 && /[A-Za-z0-9]/.test(w))) || /[^가-힣A-Za-z0-9&.+-]/.test(w)) return null;
    // dp[i] = [비용, 조각들]: 아는 조각 1, 모르는 음절 3
    const n = w.length, dp = [[0, []]];
    for (let i = 0; i < n; i++) {
      const cur = dp[i]; if (!cur) continue;
      const put = (j, c, part) => { const v = cur[0] + c; if (!dp[j] || dp[j][0] > v) dp[j] = [v, [...cur[1], part]]; };
      const L = /^[A-Za-z0-9&.+-]+/.exec(w.slice(i));
      if (L) { put(i + L[0].length, 1, { t: L[0], k: 'l' }); continue; }
      for (let j = Math.min(n, i + SEGMAX); j > i + 1; j--) {
        const x = w.slice(i, j);
        if (SEGW[x]) put(j, 1, { t: SEGW[x], k: 'w' });
        else if (FIX[x]) put(j, 1, { t: FIX[x], k: 'w' });
        else if (STEMS.has(x)) put(j, 1, { t: /.동$/.test(x) ? cap(roman(x.slice(0, -1))) + '-dong' : cap(roman(x)), k: 's' });
        if (STEMS.has(x) && w[j] === '동' && x !== '서울') put(j + 1, 1, { t: cap(roman(x)) + '-dong', k: 's' });
      }
      put(i + 1, 3, { t: w[i], k: 'u' });
    }
    const parts = dp[n]?.[1];
    if (!parts || !parts.some(p => p.k !== 'u' && p.k !== 'l')) return null;
    const out = [];
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p.k !== 'u') { out.push(p); continue; }
      let r = p.t; while (parts[i + 1]?.k === 'u') r += parts[++i].t;
      // 끝의 '동'은 앞이 동, 역 이름 줄기이면 행정동, 뜻 말이나 외래어 뒤면 건물 한 동이라 뺀다
      if (r === '동' && out.length) { const q = out.at(-1); if (q.k === 's' && q.t !== 'Seoul') q.t += '-dong'; continue; }
      if (r === '구' && out.at(-1)?.k === 's') { out.at(-1).t += '-gu'; continue; }
      // 4음절까지는 한 낱말로 (13차 비평: 두 음절씩 끊어 'Seute Iteu' 같은 -eu 조각), 더 길면 세 음절씩
      const ch = []; if (r.length <= 4) ch.push(r); else for (let k = 0; k < r.length; k += 3) ch.push(r.length - k === 4 ? r.slice(k) : r.slice(k, k + 3)), r.length - k === 4 && (k = r.length);
      for (const c of ch) out.push({ t: cap(roman(c)), k: 'u' });
    }
    return out.map(p => p.t).join(' ').replace(/ tel\b/, 'tel');
  }
  // dflt: 외래어 이름인데 종류 말(타워, 아파트..)이 없을 때 쓸 종류 ('Building'). 없으면 로마자
  // 지명, 건물 이름 안에서는 성씨 규칙을 쓰지 않는다 (사람 이름은 personEn)
  // 외래어의 받침 없는 '스, 트, 크, 프, 브, 즈, 츠, 드'(로마자 -eu)는 낱말 안이나 끝에서 자음으로 ('Rekseu' -> 'Reks', 'Taimwokeu' -> 'Taimwok')
  const EUC = { s: 's', t: 't', k: 'k', p: 'p', b: 'b', j: 'z', ch: 'ts', d: 'd' };
  const deEu = r => r.replace(/\b[A-Z][a-z]{3,}\b/g, w => w.replace(/(?<=[a-z])(ch|s|t|k|p|b|j|d)eu(?=$|(?:ch|ss|tt|pp|jj|kk|[bcdfghjklmnpqrstvz])[aeiouwy])/g, (_, c) => EUC[c]));
  // 정류장, 대여소 이름의 위치 말: '맥스타일 앞' -> 'In front of ..', '(동대문 방향)' -> '(toward Dongdaemun)' (17차 비평)
  const DIRW = { 앞: 'In front of', 옆: 'Next to', 뒤: 'Behind', 건너편: 'Across from', 맞은편: 'Across from' };
  function placeEn(t, dflt) {
    const s = sq(t);
    let m = /^(.+?)\s*\(\s*([^()]+?)\s*방향\s*\)$/.exec(s) || /^(.+?)\s+([^\s()]+?)\s?방향$/.exec(s);
    if (m) return placeEn(m[1], dflt) + ' (toward ' + placeEn(m[2]) + ')';
    m = /^(.+?)\s+(앞|옆|뒤|건너편|맞은편)$/.exec(s) || /^([^\s()]*[가-힣\d][^\s()]*?)(앞|옆|건너편|맞은편)$/.exec(s);
    if (m && m[1].length >= 2 && !exact.has(s) && !STEMS.has(s) && !STN.test(s) && !(m[1].length < 3 && !/\s/.test(s))) return DIRW[m[2]] + ' ' + placeEn(m[1], dflt);
    return placeEn1(t, dflt);
  }
  function placeEn1(t, dflt) { placing++; try { return deEu(placeEn0(t, dflt)).replace(/\b([A-Z][a-z]+) \1\b/g, '$1').replace(/\bWall Fortress Wall\b/, 'Wall'); } finally { placing--; } } // 'Hospital Hospital', 'Tower Tower'
  const TRANSFER = { '': 'Transfer Center', 버스: 'Bus Transfer Center', 광역: 'Regional Transfer Center', 복합: 'Transfer Complex' };
  const PARKW = { '': 'Park', 어린이: "Children's Park", 근린: 'Neighborhood Park', 소: 'Pocket Park', 쌈지: 'Pocket Park', 체육: 'Sports Park' };
  const WING = /(?:관|아파트|상가|주택|연구|강의|실험|기숙사?|학생|행정|사무|병|별|공장|창고|씨|타워|호텔|오피스)동$|^(?:에이|비|씨|디|서울)동$/; // 건물 한 동 이름의 끝
  function placeEn0(t, dflt) {
    const t0 = sq(t), e0 = exact.get(t0);
    if (OWN.has(t0)) return cap(roman(t0)); // 지도의 도시 이름 '화성'이 'Mars'이던 것
    if (e0 != null && !HAN.test(e0)) return STN.test(t0) ? e0.replace(/ Stn\.$/, ' Station') : e0;
    const branch = t0.includes('분교') && /^([가-힣0-9]+(?:초등학교|중학교|고등학교))\s*([가-힣]+?)분교장?$/.exec(t0);
    if (branch) return placeEn(branch[1], dflt) + ', ' + cap(roman(branch[2])) + ' Branch';
    if (/,.*역$/.test(t0)) { const c = exact.get(t0.slice(0, -1)); if (c && !HAN.test(c)) return c + ' Station'; } // 쉼표가 든 역 이름 (학동,증심사입구역)
    const pm = /^([^\p{L}\p{N}]+)([가-힣].*)$/u.exec(t0), pe0 = pm && exact.get(pm[2]); // 지도 이름표 '★ 이름': 그림 글자를 떼고 사전부터
    if (pe0 != null && pe0 !== false && !HAN.test(pe0)) return pm[1] + pe0;
    const out = []; let typed = 0;
    const t1 = t0.replace(/(\d+)\s?번\s?출구/g, ' Exit $1 ').replace(/(\d+)\s?구역(?![가-힣])/g, ' Zone $1 ').replace(/(\d+)\s?구간(?![가-힣])/g, ' section $1 ').replace(/\(주\)|㈜|주식회사/g, ' ').replace(/([가-힣]{1,4})(\d+)동(?=주민센터|[^가-힣]|$)/g, (m, a, n) => STEMS.has(a) ? ' ' + cap(roman(a)) + ' ' + n + '-dong ' : m).replace(/(?<=^|,\s?|[가-힣][구시군]\s)([가-힣]{1,4})([1-9]\d?(?:\.[1-9]\d?)*)동(?=\s?,|\s|$)/g, (m, a, n) => cap(roman(a)) + ' ' + n + '-dong').replace(/제?(\d+)동(?![가-힣])/g, ' Bldg $1').replace(/(\d+(?:,\d+)*)단지/g, ' Complex $1 ').replace(/(\d+)\s?층(?![가-힣])/g, ' floor $1 ').replace(/[_ㅡ;]+|(?<=[가-힣A-Za-z])\.(?=[가-힣A-Za-z])/g, ' ').replace(/(\d+)차/g, ' Phase $1 ').replace(/(?<![A-Za-z])([A-Z])동(?![가-힣])/g, ' Bldg $1 ').replace(/(?:^|\s)(원|투|쓰리)\s(?=아이에프씨)/, (m, x) => ' ' + { 원: 'One', 투: 'Two', 쓰리: 'Three' }[x] + ' ').replace(/(?<=[가-힣])(?:특별)?시립(?=[가-힣]{2})/g, m => m.length > 2 ? ' Metropolitan ' : ' Municipal ') // 29차: 'Teukbyeolsirip'
      // 29차 비평: 번호 붙은 공원('주교7호어린이공원', '미사소공원1', '고촌제1근린공원', '삼송어린이1공원')과 공원 앞 교차로가 'Children Gongwon', 'Sogong Won'
      .replace(/(?<=[가-힣])제?(\d+)호?(어린이|근린|소|쌈지|체육)?공원(?![가-힣])/g, (m, n, k) => ' ' + n + ' ' + PARKW[k || ''] + ' ').replace(/(?<=[가-힣])(어린이|근린|소|쌈지|체육)?(\d+)?공원(\d+)(?![가-힣\d])/g, (m, k, a, n) => ' ' + PARKW[k || ''] + ' ' + n + ' ').replace(/(?<=[가-힣])(어린이|근린|쌈지|체육)(\d+)공원(?![가-힣])/g, (m, k, n) => ' ' + PARKW[k] + ' ' + n + ' ').replace(/(?<=[가-힣]{2})공원(?=삼거리|사거리|오거리|교차로|입구|정문|후문)/g, ' Park ').replace(/(?<=[가-힣\d]{2}|[A-Za-z])(어린이|근린|쌈지|체육|소)공원(?![가-힣\d])/g, (m, k) => ' ' + PARKW[k] + ' ')
      // Bus stop names: '서울역버스환승센터(3번승강장)', '영천시장(중)' (centre lane stop). They read 'Beoshwanseungsenteo(3Beonseunggangjang)', '(Jung)'.
      .replace(/(?<=[가-힣\d])(버스|광역|복합)?환승센터/g, (m, k) => ' ' + TRANSFER[k || ''] + ' ').replace(/\(?\s*(\d+)\s?번\s?승강장\s*\)?/g, ' \u0001Platform\u0002$1 ').replace(/(?<=[가-힣\d)\s])\(중\)(?=\s|$)/g, ' \u0001center\u0002lane ');
    const ws1 = t1.split(/\s+/);
    for (let [wi, w] of ws1.entries()) {
      if (!w || !HAN.test(w)) { if (w) out.push(w); continue; }
      if (wi < ws1.length - 1 && /^[가-힣\d]{2,}앞$/.test(w) && !exact.has(w)) w = w.slice(0, -1); // 18차: '청운초등학교앞 삼거리'는 그 앞 교차로 ('Ap Junction')
      const sw = STN.test(w) && stnEn(w);
      if (sw) { out.push(sw); continue; }
      // 'X점'(뒤 낱말)은 지점: 신세계백화점 강남점 -> Shinsegae Department Store Gangnam branch
      const br = out.length && /^([가-힣]{2,})점$/.exec(w);
      if (br && !dictW(w) && !SEGW[w]) { const b = br[1]; out.push(((STN.test(b) && stnEn(b)) || dictW(b) || SEGW[b] || segEn(b) || cap(roman(b))) + ' branch'); continue; }
      // 행정동, 읍, 면 이름은 통째로 이름이다 ('공주시 신관동'이 'new wing', '구미시 공단동'이 'Corporation', '장수서창동'이 'Jang Suseo Chang-dong'이던 것).
      //   건물 이름(dflt)과 시, 군, 구 뒤가 아닌 곳에서는 건물 한 동일 수 있어 뺀다
      if (!dflt && /^[가-힣]{2,}[동읍면]$/.test(w) && !exact.has(w) && (wi ? /[가-힣]{2,}[시군구]$/.test(ws1[wi - 1]) : !WING.test(w) && ws1.length === 1) && !loanW(w) && !BRAND.test(w)) { out.push(cap(roman(w.slice(0, -1))) + { 동: '-dong', 읍: '-eup', 면: '-myeon' }[w.slice(-1)]); continue; }
      const bw = /^[가-힣]{2,}동$/.test(w) && (w === '서울동' || !STEMS.has(w.slice(0, -1))) && SEGW[w.slice(0, -1)]; // '아파트동', '아이에프씨동': 건물 한 동
      const e = bw || PW[w] || dictW(w) || LW[w] || SEGW[w];
      if (e) { out.push(e); continue; }
      // 29차 비평: 공원과 길 이름의 끝말은 종류 말로 (지도 'Sillak Children Gongwon', 'Haengbokhan Sogong Won', 'World Keomno'). 앞 조각은 이름으로 읽는다
      if (/^[가-힣]{2,}(?:공원|대로|로|길)$/.test(w) && !STN.test(w)) { const r = romanWord(w, 0, [w]); if (r && !HAN.test(r) && / |-/.test(r)) { out.push(r); continue; } }
      const pu = /[,.]$/.test(w) ? w.slice(-1) : '', sg = !STN.test(w) && segEn(pu ? w.slice(0, -1) : w); // 긴 낱말은 아는 조각으로 나눠 읽는다 (12차 비평)
      if (sg) { out.push(sg + pu); if (/(?:Apartment|Officetel|Building|Tower|Center|Hotel|Villa|Mansion)$/.test(sg)) typed = 1; continue; }
      if (keepKo(w)) {
        const le = loanEn(w);
        if (le) { out.push(le); continue; }
        // 앞쪽 사전 지명('서울숲..', '망원동..')은 살리고 나머지는 종류로
        let i = w.length - 2, pe = null;
        for (; i >= 2; i--) if ((pe = dictW(w.slice(0, i)))) break;
        const d = !pe && /^([가-힣]{1,3}?동)(?=[가-힣]{2})/.exec(w);
        const dn = !pe && d && !out.length;
        if (pe) out.push(pe); else if (dn) out.push(romanWord(d[1], 0, [d[1]]));
        const tm = PTYPE.find(([re]) => re.test(w)), solo = t1.split(/\s+/).filter(x => HAN.test(x)).length === 1, ty = tm?.[1] || (solo ? dflt : '');
        // 종류 말만 남기지 않는다: 사전 조각이 없으면 이름의 나머지를 로마자로 앞에 둔다 (11차 비평: 택시 줄 'Hotel', 'Hotel 2')
        if (!pe && !dn && (ty || dflt)) { const st = (tm ? w.replace(tm[0], '') : w).replace(/^호텔/, '') || (/^(?:아파트|빌딩|빌라|오피스텔|호텔)$/.test(w) ? '' : w); if (st) out.push(cap(roman(st))); if (!ty) continue; }
        if (ty) { typed = 1; const t2 = out.length && / /.test(ty) ? ty.toLowerCase() : ty; if (!out.includes(t2)) out.push(t2); continue; }
        out.push(romanWord(pe ? w.slice(i) : w, 0, [w])); continue;
      }
      const r = romanize(w, 1); if (!HAN.test(r)) out.push(r);
    }
    let r = out.join(' ').replace(/\s+/g, ' ').trim();
    if (typed) r = r.replace(/ (Bldg|Complex) (?=\d)/, ', $1 ');
    r = r.replace(/ ?\u0001/g, ', ').replace(/\u0002/g, ' ').replace(/^, /, '');
    return flr(r) || t1.split(/\s+/).map(w => HAN.test(w) ? cap(roman(w)) : w).join(' ').trim();
  }
  const personEn = t => { const w = sq(t); return /^[가-힣]{2,4}$/.test(w) && SUR[w[0]] ? SUR[w[0]] + ' ' + cap(roman(w.slice(1))) : placeEn(w); };
  // 14차 비평: 가게 이름 (HUD 'E at ..', 가게 E 안내, data-ps). 외래어, 가게 종류 말, 상표 글자 이름을 조각으로 나눠 읽는다
  //   ('Misteo Beuriz Coffee', 'Muinpeulleo Smart', 'Takobel', 'Syupeomaket'). 'X점'은 X branch, 'OO네'는 OO's,
  //   간판 자료가 11자에서 잘린 끝 조각(1, 2음절)은 뺀다. 아는 조각이 하나도 없으면 placeEn 그대로. 상표는 글자 이름만 (로고 없음)
  const SHW = Object.fromEntries(('메가=Mega|현대=Hyundai|삼성=Samsung|두산=Doosan|대우=Daewoo|한신=Hanshin|코오롱=Kolon|신한=Shinhan|우리=Woori|하나=Hana|공인중개사사무소=Real Estate Agency|부동산중개사무소=Real Estate Agency|중개사무소=Agency|번동=Beon-dong|순대=Sundae|찹쌀=Chapssal|공인중개사=Real Estate Agency|부동산=Real Estate|사무소=Office|상사=Trading|기획=Planning|피부과=Dermatology|관리실=Care|솔루션=Solution|곱창=Gopchang|쭈꾸미=Jjukkumi|직화=Grilled|약국=Pharmacy|병원=Hospital|의원=Clinic|치과=Dental Clinic|한의원=Oriental Medicine Clinic|미용실=Hair Salon|헤어=Hair|꽃=Flower|꽃시장=Flower Market|시장=Market|정류장=Stop|정류소=Stop|버스정류장=bus stop|유통=Distribution|상회=Store|문구=Stationery|세탁=Laundry|철물=Hardware|커피=Coffee|럭키=Lucky|티쳐=Teacher|티처=Teacher|포틴=Fourteen|퍼틴=Fourteen|김가네=Kim’s|카페=Cafe|까페=Cafe|마트=Mart|슈퍼=Super|슈퍼마켓=Supermarket|마켓=Market|프린트=Print|스마트=Smart|미스터=Mr.|미세스=Mrs.|타코=Taco|하우스=House|케이크=Cake|케익=Cake|베이커리=Bakery|베이글=Bagel|블랙=Black|디쉬=Dish|버거=Burger|플라워=Flower|플러스=Plus|치킨=Chicken|피자=Pizza|도넛=Donut|도너츠=Donuts|샐러드=Salad|샌드위치=Sandwich|샌드=Sand|키친=Kitchen|푸드=Food|스토어=Store|비어=Beer|와인=Wine|스시=Sushi|라멘=Ramen|우동=Udon|돈까스=Donkatsu|돈가스=Donkatsu|파스타=Pasta|스테이크=Steak|그릴=Grill|브런치=Brunch|디저트=Dessert|쥬스=Juice|주스=Juice|와플=Waffle|토스트=Toast|프레시=Fresh|후레쉬=Fresh|레드=Red|화이트=White|해피=Happy|러브=Love|리틀=Little|마미=Mommy|나이트=Night|모닝=Morning|허니=Honey|플레이트=Plate|애플=Apple|바나나=Banana|레몬=Lemon|에스프레소=Espresso|프레소=~presso|로스터리=Roastery|로스터스=Roasters|라운지=Lounge|스튜디오=Studio|테이블=Table|다이닝=Dining|비스트로=Bistro|레스토랑=Restaurant|호프=Hof|치즈=Cheese|밀크=Milk|밀크티=Milk Tea|버블티=Bubble Tea|빙수=Bingsu|떡볶이=Tteokbokki|김밥=Gimbap|분식=Snacks|국수=Noodles|칼국수=Kalguksu|냉면=Naengmyeon|만두=Dumplings|족발=Jokbal|보쌈=Bossam|곱창=Gopchang|삼겹살=Pork Belly|갈비=Galbi|불고기=Bulgogi|비빔밥=Bibimbap|해장국=Haejangguk|국밥=Gukbap|횟집=Raw Fish House|수산=Seafood|과일=Fruit|청과=Produce|야채=Veg|채소=Veg|야채가게=Veg Shop|채소가게=Veg Shop|가게=Shop|반찬=Side Dishes|정육점=Butcher|정육=Meats|축산=Meats|식당=Restaurant|식자재=Grocery Supply|편의점=Convenience Store|제과=Bakery|제과점=Bakery|빵집=Bakery|떡집=Rice Cake Shop|꽃집=Flower Shop|서점=Bookstore|문고=Books|상회=Store|상점=Shop|할매=Grandma’s|할머니=Grandma’s|엄마=Mom’s|이모=Auntie’s|무인=Self-service|셀프=Self|할인=Discount|하나로=Hanaro|전기=Electric|과기대=Tech Univ.|타코벨=Taco Bell|빽다방=Paik’s Coffee|아티제=Artisee|파스쿠찌=Pascucci|더벤티=The Venti|메가커피=Mega Coffee|맥도날드=McDonald’s|롯데리아=Lotteria|버거킹=Burger King|맘스터치=Mom’s Touch|써브웨이=Subway|서브웨이=Subway|던킨=Dunkin’|배스킨라빈스=Baskin Robbins|교촌=Kyochon|굽네=Goobne|네네=Nene|본죽=Bonjuk|김밥천국=Gimbap Cheonguk|노브랜드=No Brand|미니스톱=Ministop|탐앤탐스=Tom N Toms|폴바셋=Paul Bassett|엔제리너스=Angel-in-us|매머드=Mammoth|쥬씨=Juicy|설빙=Sulbing|에스비에스=SBS|원샷=One Shot|수제비=Sujebi|올더=Older|블라썸=Blossom|랑데자뷰=Rendez-vous|스모크=Smoke|컨플릭트=Conflict|기브=Give|언더=Under|언더그라운드=Underground|인디아=India|해브=Have|위드=With|스키=Ski|디엔에이=DNA|비엔나=Vienna|키자니아=KidZania|한국=Korea|협회=Association|맘스=Mom’s|노블=Noble|마리나=Marina|저스트=Just|하겐다즈=Häagen-Dazs|퀸즈=Queens|도어즈=Doors|싱글즈=Singles|파이브=Five|트리=Tree|스티머스=Steamers|프루타=Fruta|디깅=Digging|베러=Better|니르바나=Nirvana|홀릭=Holic|모스버거=Mos Burger|카페테리아=Cafeteria|인사이드=Inside|마운틴=Mountain|베이크=Bake|프로틴=Protein|라커스=Lockers|플래닛=Planet|포레스트=Forest|에브리데이=Everyday|데일리샵=Daily Shop|플래터=Platter|플래터스=Platters|스넥=Snack|럭셔리=Luxury|앙트레블=Entravel|라운드=Round|매직=Magic|하모니=Harmony|마이너스=Minus|메이드=Made|스위츠=Sweets|투데이=Today|선데이=Sunday|로드=Road|라인=Line|스타일=Style|엔젤=Angel|캔디=Candy|초코=Choco|초콜릿=Chocolate|바닐라=Vanilla|딸기=Strawberry|망고=Mango|모카=Mocha|라떼=Latte|티라미수=Tiramisu|크레페=Crepe|팬케이크=Pancake|머핀=Muffin|스콘=Scone|크로플=Croffle|크루아상=Croissant|마들렌=Madeleine|타르트=Tart|젤라또=Gelato|아이스크림=Ice Cream|요거=Yogurt|스무디=Smoothie|에이드=Ade|레시피=Recipe|셰프스=Chef’s|키친스=Kitchens|테이스트=Taste|플레이버=Flavor|비비고=Bibigo|도시락=Dosirak|덮밥=Rice Bowl|돈부리=Donburi|오므라이스=Omurice|카레라이스=Curry Rice|함박=Hamburg|함박스테이크=Hamburg Steak|수제버거=Handmade Burger|수제=Handmade|핫=Hot|치킨텐더=Chicken Tender|윙=Wing|윙스=Wings|포테이토=Potato|프라이=Fry|프라이드=Fried|양념=Yangnyeom|숯불=Charcoal|화로=Hwaro|바=Bar|라운지바=Lounge Bar|와인바=Wine Bar|칵테일=Cocktail|맥주=Beer|생맥주=Draft Beer|포장마차=Pojangmacha|마차=Macha|이탈리아=Italia|프렌치=French|아메리칸=American|차이니즈=Chinese|재패니즈=Japanese|코리안=Korean|타코스=Tacos|부리또=Burrito|케밥=Kebab|커리=Curry|난=Naan|쌀=Rice|누들=Noodle|누들스=Noodles|라면=Ramyeon|만두국=Mandu Soup|텐동=Tendon|규동=Gyudon|오코노미야키=Okonomiyaki|야키토리=Yakitori|이자까야=Izakaya|로바타=Robata|스키야키=Sukiyaki|샤브샤브=Shabu-shabu|블렌딩=Blending|업사이드=Upside|다운타우너=Downtowner|진저=Ginger|베어=Bear|코너=Corner|보드게임=Board Game|하얼빈=Harbin|양꼬치=Lamb Skewers|발코니=Balcony|웨이=Way|라라랜드=La La Land|씨제이=CJ|푸드빌=Foodville|글러브=Glove|타이완=Taiwan|페이스트리=Pastry|인더=In the|뉴스=News|브라더=Brother|칠링=Chilling|팝콘=Popcorn|비타민=Vitamin|캐스크=Cask|케이=K|타이거=Tiger|상하이=Shanghai|교토=Kyoto|가츠=Katsu|월드=World|제이=J|골든=Golden|아워=Hour|멕시코=Mexico|매드포갈릭=Mad for Garlic|커먼=Common|위켄드=Weekend|왈츠=Waltz|조이=Joy|하롱베이=Ha Long Bay|드림=Dream|딕시=Dixie|피스=Peace|에프앤비=F&B|컴퍼니=Company|익스프레스=Express|샤브샤브=Shabu-shabu|샤브=Shabu|카츠=Katsu|돈카츠=Donkatsu|바베큐=BBQ|비비큐=BBQ|브레드=Bread|스토리=Story|브루=Brew|더블=Double|파티=Party|테이크아웃=Takeout|뷔페=Buffet|부페=Buffet|델리=Deli|아트=Art|플레이스=Place|스윗=Sweet|스위트=Sweet|브라운=Brown|박스=Box|버터=Butter|블랑=Blanc|쉐프=Chef|셰프=Chef|살롱=Salon|크림=Cream|도그=Dog|핫도그=Hot Dog|메종=Maison|바게트=Baguette|커피숍=Coffee Shop|쿠키=Cookie|카레=Curry|스쿨=School|딜리버리=Delivery|그룹=Group|웰빙=Well-being|마카롱=Macaron|에그=Egg|포케=Poke|베트남=Vietnam|빈스=Beans|몬스터=Monster|게임=Game|스마일=Smile|스톤=Stone|스낵=Snack|라이트=Light|요거트=Yogurt|대학=University|캠퍼스=Campus|고메=Gourmet|파트너=Partner|파트너스=Partners|그라운드=Ground|피플=People|아이스=Ice|라이스=Rice|아지트=Agit|프로젝트=Project|데일리=Daily|아카데미=Academy|프롬=From|테라스=Terrace|써비스=Service|위스키=Whisky|키즈=Kids|미트=Meat|그릭=Greek|퍼블릭=Public|브라더스=Brothers|라이프=Life|클래식=Classic|베스트=Best|로스팅=Roasting|디자인=Design|웍스=Works|코퍼레이션=Corporation|코리아=Korea|클럽=Club|라이브=Live|스페이스=Space|블루=Blue|그린=Green|골드=Gold|실버=Silver|핑크=Pink|퍼플=Purple|오렌지=Orange|선샤인=Sunshine|헬로=Hello|굿모닝=Good Morning|퍼니=Funny|마라탕=Malatang|마라=Mala|훠궈=Hot Pot|쌀국수=Pho|타이=Thai|멕시칸=Mexican|인디안=Indian|이탈리안=Italian|차이나=China|뉴욕=New York|파리=Paris|런던=London|도쿄=Tokyo|홍콩=Hong Kong|하와이=Hawaii|드링크=Drink|스푼=Spoon|앳=at|오브=of|앤드=&|모던=Modern|홀딩스=Holdings|썸머=Summer|섬머=Summer|띵크=Think|디아더=The Other|오더=Order|다이너=Diner|랜드=Land|와이너리=Winery|나인=Nine|세븐=Seven|쓰리=Three|포레스트=Forest|스퀘어=Square|프레스=Press|하우스=House|블랙=Black|커피랩=Coffee Lab|로스터=Roaster|스테이=Stay|플레이=Play|바나=Bana|엠지씨=MGC|토핑=Topping|소스=Sauce|오븐=Oven|팩토리=Factory|마켓=Market|마스터=Master|빌리지=Village|가든=Garden|팜=Farm|하이=Hi|리틀=Little|빅=Big|투고=To Go|펫=Pet|테이스티=Tasty|맛있는=Tasty|스페셜=Special|프렌즈=Friends|패밀리=Family|타임=Time|포유=For You|포차=Pocha|이자카야=Izakaya|크래프트=Craft|브루어리=Brewery|펍=Pub|비비=BB|치킨호프=Chicken Hof|브리즈=Breeze|리파인=Refine|손만두=Handmade Dumplings|국수집=Noodle House|중식당=Chinese Restaurant|한식=Korean Food|중식=Chinese Food|일식=Japanese Food|몽슈슈=Mon Chou Chou|지에스=GS|비에이치씨=BHC|벙커=Bunker|사이다=Cider|신스=Since|노마드=Nomad|유목민=Nomad|프랑스=France|엔제이=NJ|브이지지=VGG|쿵푸=Kung Fu|쿵부=Kung Fu|엠북=M Book|별관=Annex|본관=Main|솥뚜껑=Pot Lid|생삼겹살=Fresh Pork Belly|면옥=Noodle House|맛집=Eatery|직영=Direct|닭강정=Dakgangjeong|큰집=Keunjip|오스테리아=Osteria|트라토리아=Trattoria|피제리아=Pizzeria|컬처=Culture|어반=Urban|풀무원=Pulmuone|솔트=Salt|공차=Gong cha').split('|').map(x => x.split('=')));
  Object.assign(SHW, Object.fromEntries('홈메이드=Homemade|샌드위치=Sandwich|엘리스=Ellis|푸드=Food|쿠바=Cuba|뒷골목=Back Alley|베이커리=Bakery|키친=Kitchen|버거=Burger|피자=Pizza|치킨=Chicken|커피=Coffee|카페=Cafe|하우스=House|스튜디오=Studio'.split('|').map(x => x.split('=')).filter(([k]) => !(k in SHW)))); // 19차 비평: 'Hommeidsaendeuwichi', 'Ellispud', 'Kubadwitgolmok'
  const SHT = { 맨: 'Man', 벨: 'Bell', 샵: 'Shop', 숍: 'Shop', 펍: 'Pub', 킹: 'King', 엔: '&', 앤: '&', 랩: 'Lab', 바: 'Bar', 팜: 'Farm', 볼: 'Bowl', 집: 'House', 앳: 'at', 뉴: 'New', 롱: 'Long', 썬: 'Sun', 인: 'In', 핫: 'Hot', 쿨: 'Cool', 빅: 'Big', 굿: 'Good', 팝: 'Pop', 탑: 'Top' }, SHM = 8;
  const SH_ = /(?:백화|정육|서|상|매|반|제과|편의|음식|주|할인|전문|판매|대리|직영|본|분|체인|호)점$/;
  for (const [k, v] of Object.entries(SEGW)) if (k.length >= 2 && v.length >= 3 && (k.length > 2 || (k.match(LOANSY) || []).length > 1) && !(k in SHW)) SHW[k] = v;
  function shopRun(w, cut) {
    // dp[i] = [끝이 아는 조각인 최선, 끝이 모르는 음절인 최선]: 모르는 음절이 흩어지기보다 한 덩어리로 ('한국수영협회'가 '한 + 국수 + 영'으로 갈리지 않게)
    const n = w.length, dp = [[[0, []], null]];
    for (let i = 0; i < n; i++) for (const c of dp[i] || []) {
      if (!c) continue;
      const put = (j, k, t) => { const v = c[0] + k, s2 = t.k === 'u' ? 1 : 0, d = dp[j] ||= [null, null]; if (!d[s2] || d[s2][0] > v) d[s2] = [v, [...c[1], t]]; };
      const L = /^[A-Za-z0-9&+'-]+/.exec(w.slice(i));
      if (L) { put(i + L[0].length, 1, { t: L[0], k: 'l' }); continue; }
      for (let j = Math.min(n, i + SHM); j > i + 1; j--) { const x = w.slice(i, j); if (SHW[x]) put(j, 1, { t: SHW[x], k: 'w', src: x.length }); else if (STEMS.has(x) || FIX[x]) put(j, 2, { t: FIX[x] || cap(roman(x)), k: 's', src: x.length }); }
      put(i + 1, c[1].at(-1)?.k === 'u' ? 3 : 3.5, { t: w[i], k: 'u' });
    }
    const end = dp[n].filter(Boolean).sort((a, b) => a[0] - b[0])[0];
    const ps = [];
    for (const p of end[1]) { const q = ps.at(-1); if (p.k === 'u' && q?.k === 'u') q.t += p.t; else ps.push({ ...p }); }
    if (cut && ps.length > 1 && ps.at(-1).k === 'u' && ps.at(-1).t.length <= 2) ps.pop(); // 11자에서 잘린 끝
    else if (cut && ps.length > 1 && ps.at(-1).k === 'l' && /^[A-Z]$/.test(ps.at(-1).t) && ps.at(-2).k !== 'l') ps.pop(); // 18차: '서울번동D'(DT가 잘림)
    if (ps.length > 1 && ps.at(-1).t === '의') ps.pop();
    // 29차 비평: 아는 조각이 외래어 가운데 끼인 두 글자 낱말뿐이면 조각 읽기를 하지 않는다 ('브레스브루어스'가 'Beures Brew Eoseu', 같은 가게가 지명 읽기로는 'Beuresbrueos')
    const kw = ps.filter(p => p.k === 'w' || p.k === 's'), wedged = kw.length && kw.every(p => (p.src || 0) <= 2 && ps[ps.indexOf(p) - 1]?.k === 'u' && ps[ps.indexOf(p) + 1]?.k === 'u');
    const known = kw.length > 0 && !wedged;
    const out = ps.map((p, i) => {
      if (p.k !== 'u') return p.t;
      if (p.t === '네' && i && ps[i - 1].k !== 'u') return /’s$/.test(ps[i - 1].t) ? '' : '’s';
      if (SHT[p.t] && (i && ps[i - 1].k !== 'u' || ps[i + 1] && ps[i + 1].k !== 'u')) return SHT[p.t];
      if (p.t === '더' && !i && ps[1] && ps[1].k !== 'u') return 'The';
      const ne = /^(.+?)(이)?네$/.exec(p.t); // 'OO네' 가게: 동훈이네 -> Donghun's
      if (ne && ne[1].length >= 1 && (ne[2] ? (ne[1].charCodeAt(ne[1].length - 1) - 0xAC00) % 28 : 1)) return cap(roman(ne[1])) + '’s';
      return cap(roman(p.t));
    });
    return { known, t: out.join(' ').replace(/ ~/g, '').replace(/ ’s/g, '’s').replace(/\s+/g, ' ').trim() };
  }
  function shopEn(t) {
    const t0 = sq(t).replace(/점\s?직영$/, '점'), e0 = exact.get(t0); // 15차 비평: '마들점직영'(직영 지점)도 Madeul branch
    if (e0 != null && !HAN.test(e0)) return e0;
    const cut = t0.replace(/\s/g, '').length >= 11;
    let known = false;
    const r = t0.split(/[\s.,_]+/).filter(Boolean).map((w, wi, ws) => {
      if (!HAN.test(w)) return w;
      if (/^[앤엔]$/.test(w)) return '&';
      let br = '';
      if (/^[0-9A-Za-z]+점$/.test(w)) { known = true; return w.slice(0, -1) + ' branch'; } // 33차 비평: '213점'(가게 이름)이 '2 13 branch', 일 줄에서는 점수처럼 '213 pts'였다. 숫자, 영문 + 점은 갈라지지 않은 '213 branch'
      if (/점$/.test(w) && w.length >= (wi ? 3 : 4) && !SH_.test(w)) { // 'X점'은 X branch: 프린트카페서울과기대점 -> Print Cafe Seoul Tech Univ. branch, 신세계백화점 강남점
        const b = w.slice(0, -1); let i = wi && b.length <= 4 ? 0 : 1;
        if (i) { for (; i < b.length - 1; i++) if ([4, 3, 2].some(L => STEMS.has(b.slice(i, i + L)) || FIX[b.slice(i, i + L)])) break; if (i >= b.length - 1) { i = 1; while (i < b.length - 1 && !SHW[b.slice(i)] && !SEGW[b.slice(i)]) i++; if (i >= b.length - 1) i = Math.max(1, b.length - 2); } }
        { const x = shopRun(b.slice(i)); br = ' ' + x.t + ' branch'; known = true; w = b.slice(0, i); }
      }
      const x = shopRun(w, cut && wi === ws.length - 1 && !br); known ||= x.known;
      return x.t + br;
    }).join(' ').replace(/\s+/g, ' ').trim();
    if (!known) return placeEn(t0); // 29차: 모르는 이름은 지명 읽기와 같게 (가게 안내와 F 단추가 같은 이름을 다르게 읽지 않게)
    return (r ? r : t0.split(' ').map(w => HAN.test(w) ? dictW(w) || cap(roman(w)) : w).join(' ')).replace(/\b([A-Z][a-z]{2,}?)(ch|s|t|k|p|b|j|d)eu\b/g, (_, a, c) => a + EUC[c]).replace(/\b([A-Z][a-z]+) \1\b/g, '$1'); // 끝의 -eu만 자음으로 (Beurizeu -> Beuriz)
  }
  // 마지막 수단 (17차, 사용자 규칙 '영어판엔 한국어가 안 뜨거나 최소 괄호로 병기'): 번역하고 남은 한글 덩어리는 로마자로 읽고 원문을 괄호로 붙인다.
  //   이미 괄호 안에 있는 한글은 그대로. 'Gangnam Station ,테헤란로' -> 'Gangnam Station, Teheran-ro (테헤란로)'
  // 18차 비평: 문장 조각('놓친 일과', '쉬는 중')까지 로마자로 읽어 'Ilgwa', 'Swineun Jung'이 되었다. 덩어리가 이름처럼 보일 때만 로마자로,
  //   아니면 낱말마다 사전에 있으면 영어, 이름 같은 낱말(곳 끝말, 성과 이름, 아는 지명 줄기, 긴 낱말)만 로마자, 흔한 말은 빼고 괄호 안 원문에만 둔다
  const COMMONW = /(?:는|은|을|를|과|와|에서|에게|하고|하는|한|된|친|던|인|적|중)$/;
  const wordKo = w => { const e = exact.get(w); if (e != null && !HAN.test(e) && !/\{\w+\}/.test(e)) return e; if (!nameLike(w) && !STEMS.has(w) && !dictW(w) && !SEGW[w] && (w.length < 4 || COMMONW.test(w) || NOTNAME.test(w))) return ''; const p = placeEn(w); return HAN.test(p) ? cap(roman(w)) : p; };
  function lastKo(r, strictW) {
    const ko = [], out = r.replace(/\([^()]*\)|[가-힣][가-힣\d]*(?:\s+[가-힣][가-힣\d]*)*/g, w => {
      if (w[0] === '(') return w; ko.push(w);
      const e0 = exact.get(sq(w)); if (e0 != null && !HAN.test(e0) && !/\{\w+\}/.test(e0)) return e0;
      if (!strictW && !nameLike(w)) { const ws = w.split(/\s+/), es = ws.map(wordKo); if (es.some(Boolean) || ws.some(x => COMMONW.test(x) || NOTNAME.test(x))) return es.filter(Boolean).join(' '); }
      const e = placeEn(w); return HAN.test(e) ? cap(roman(w)) : e; });
    if (ko.length && !strictW && !/[A-Za-z]{2,}/.test(out.replace(/\([^()]*\)/g, ''))) return lastKo(r, 1); // 낱말을 다 뺐으면 예전처럼 로마자로 (괄호 원문만 남지 않게)
    return ko.length ? (out.replace(/\s+,/g, ',').replace(/,(?=\S)/g, ', ').trim() + ' (' + ko.join(' ') + ')') : r;
  }
  // 목록의 이름 (data-ko, __i18n.name): 뜻으로 옮긴 이름은 그대로, 로마자로 읽은 이름은 원문을 괄호로 ('Insudang Pharmacy (인수당약국)')
  // 29차 비평: 검색 부제 '🚄 KTX 경부선'이 'KTX Gyeongbuseon (🚄 KTX 경부선)', '부산 동구 부산역'이 'Busan Dong-gu Busan Station (부산 동구 부산역)'.
  //   앞의 그림 글자는 떼고 읽어 다시 붙이고(괄호 안에 넣지 않음), 한국 주소 순서(시도 구 이름)는 영어 순서 '이름, 구, 시도'로
  const ADDR = /^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)(?:특별시|광역시|특별자치시|특별자치도|도)?\s+([가-힣]{1,4}[구군시])\s+([^\s].*)$/;
  function nameKo(f, v) {
    const t0 = sq(v), em = /^(\p{Extended_Pictographic}\uFE0F?\s*)(.*[가-힣].*)$/u.exec(t0);
    if (em) return em[1] + nameKo(f, em[2]);
    const ad = ADDR.exec(t0);
    if (ad && !exact.has(t0)) return nameKo(f, ad[3]) + ', ' + placeEn(ad[2]) + ', ' + placeEn(ad[1]);
    const t = t0, r0 = rc; let e = f(t);
    if (HAN.test(e.replace(/\([^()]*\)/g, ''))) return made(lastKo(e));
    const k = t.replace(/\s*[()]\s*/g, ' ').trim().replace(/(공인중개사|중개)사무$/, '$1사무소'); // 19차: 간판 자료가 잘린 '...사무'는 원래 낱말로
    return rc > r0 && e !== t && !e.includes('(' + t + ')') ? made(e + ' (' + k + ')') : made(e);
  }
  // A label made here, 'Singyo-dong (신교동)', reaches the page as text and was read again: the original in the
  // brackets came out as 'Singyo-dong (Singyo-dong)', a stop as '(seouryeokbeoseuhwanseung Center ...)'. Keep it as made.
  const labels = new Set();
  function made(r) { if (HAN.test(r)) { if (labels.size > 4000) labels.clear(); labels.add(r); } return r; }
  // 18차 비평: 서랍 목록의 'X (Y)' (이름 (구), 직업 (학력), 이름 (구, 인근)): 두 쪽을 따로, 쉼표 조각마다 옮긴다 (이름은 이름 규칙)
  const soft1 = x => { const r = find(x) ?? core(x); if (r != null && !HAN.test(r)) return r; if (nameLike(x)) { const q = romanize(x); if (!HAN.test(q)) return q; } const pm = /^([^가-힣]+)([가-힣][\s\S]*)$/.exec(x); if (pm) { const q = soft1(pm[2]); if (q != null) return pm[1] + q; } return null; }; // 28차: 시각, 그림 글자 앞 ('☀️ 10:29 초량2동, 동구, 부산')
  const soft = x => { if (!HAN.test(x)) return x; const r = soft1(x); if (r != null) return r; const ps = x.split(', '); if (ps.length < 2) return null; const o = ps.map(soft); return o.every(v => v != null) ? o.join(', ') : null; };
  // '박현 (성동구)': 구 이름이 붙은 두 글자 성과 이름도 사람
  function paren(t) { const m = /^([^()]+?)\s*\(([^()]+)\)$/.exec(t); if (!m) return null; const a = /^[가-힣]{2,4}$/.test(m[1]) && SUR[m[1][0]] && /(?:구|시|군|인근)(?:,|$)/.test(m[2]) ? SUR[m[1][0]] + ' ' + cap(roman(m[1].slice(1))) : soft(m[1]), b = soft(m[2]); return a != null && b != null ? `${a} (${b})` : null; }
  function tr(s) {
    if (typeof s !== 'string' || !HAN.test(s)) return s;
    const c = cache.get(s);
    if (c !== undefined) return c;
    if (labels.has(s) || labels.has(s.trim())) return s;
    // 22차 비평: 시민 이야기(npc-story.js)는 고른 문장 묶음 사이를 빈칸 둘로 잇는다. 묶음마다 따로 옮겨야 두 문장 키가 맞는다 ('Juro ... Jinaeyo' 없이)
    if (/[가-힣.?!요] {2,}\S/.test(s)) { const ps = s.trim().split(/ {2,}/); if (ps.length > 1) { const r = ps.map(tr).join(' '); cache.set(s, r); return r; } }
    const t0 = sq(s);
    // 이미 옮긴 '영어 (한국어 원문 N번출구..)' 이름표: 괄호 속 원문은 다시 옮기지 않는다 ('강남역Exit 1.역삼세무서'가 되던 것)
    if (/^[^가-힣(]*[A-Za-z][^가-힣(]*\([^()]*\d번\s?출구[^()]*\)$/.test(t0)) { cache.set(s, s); return s; }
    const t = t0.replace(/(\d+)\s?번\s?출구/g, 'Exit $1'); // 역 출구 번호는 패턴 키보다 먼저 ('10번 출구'가 '10Beon Exit'으로 나뉘던 것)
    let r = find(t) ?? core(t) ?? t;
    if (HAN.test(r)) { const pp = paren(t) ?? (t.includes(', ') ? soft(t) : null); if (pp != null) r = pp; }
    // Whole text left over: romanize only when it reads as a name; other Korean stays visible (and is logged) rather than turned into nonsense.
    if (HAN.test(r) && !window.__i18nStrict) { const rr = route(r, p => (nameLike(p) ? romanize(p) : p)); if (rr && !HAN.test(rr)) r = rr; else if (nameLike(r)) r = romanize(r); if (HAN.test(r)) { (window.__i18nLeft ||= new Set()).add(t); if (!window.__i18nNoLast) r = lastKo(r); } }
    if (!/\.\./.test(t0)) r = r.replace(/(?<!\.)\.\.(?!\.)/g, '.'); // 'Hongik Univ..' (약자 끝 점 + 문장 끝 점)
    r = r.replace(/(?<=[A-Za-z)]),(?=[A-Za-z(])/g, ', '); // 28차: 자료의 '광화문,경복궁'이 'Gwanghwamun,Gyeongbokgung Palace'로 (쉼표 뒤 빈칸)
    r = r === t0 ? s : (/^\s*/.exec(s)[0] + r + /\s*$/.exec(s)[0]);
    if (cache.size > 6000) cache.clear();
    cache.set(s, r);
    return r;
  }
  const blocked = el => !el || SKIP[el.nodeName] || el.isContentEditable || !!(el.closest && el.closest('[translate="no"]'));

  // 놀이 카드는 그림 글자를 선 그림(data-e, ui/line-icons.js)으로 떼어 놓는다. 사전의 키에는 그림 글자가 있으므로 붙여서 찾고 다시 뗀다
  function drawn(n, v) {
    const a = n.previousSibling?.dataset?.e, b = !a && n.nextSibling?.dataset?.e; if (!a && !b) return tr(v);
    const r = tr(a ? `${a} ${v}` : `${v} ${b}`); return (a && r.startsWith(a) ? r.slice(a.length) : b && r.endsWith(b) ? r.slice(0, -b.length) : r).trim().replace(/^/, /^\s*/.exec(v)[0]) + /\s*$/.exec(v)[0];
  }
  // Retained sources are needed for language switching only while connected.
  // A large, closed panel can otherwise stay alive until another 801 translations.
  function releaseDetached() {
    for (const node of orig.keys()) if (!node.isConnected) orig.delete(node);
    for (const el of attrOrig.keys()) if (!el.isConnected) attrOrig.delete(el);
  }
  function doText(n) {
    const v = n.data;
    if (outs.get(n) === v) return;
    if (!HAN.test(v) || blocked(n.parentElement)) { orig.delete(n); return; }
    const pd = n.parentElement?.dataset, ko = pd && 'ko' in pd, r = pd && 'ps' in pd ? (ko ? nameKo(shopEn, v) : shopEn(v)) : pd && 'pl' in pd ? (ko ? nameKo(placeEn, v) : placeEn(v)) : pd && 'pn' in pd ? personEn(v) : pd && 'st' in pd ? stnName(v) : drawn(n, v);
    if (r === v) return;
    orig.set(n, v); outs.set(n, r); n.data = r;
    if (++adds > 800) { adds = 0; releaseDetached(); }
  }
  function doAttr(el, a) {
    const v = el.getAttribute(a);
    if (v == null || !HAN.test(v) || blocked(el)) return;
    const r = tr(v);
    if (r === v) return;
    const o = attrOrig.get(el) || {};
    o[a] = v; attrOrig.set(el, o); el.setAttribute(a, r);
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { doText(root); return; }
    if (root.nodeType !== 1 && root.nodeType !== 9 && root.nodeType !== 11) return;
    if (root.nodeType === 1) { if (blocked(root)) return; for (const a of ATTRS) if (root.hasAttribute(a)) doAttr(root, a); }
    const w = document.createTreeWalker(root, 5, { acceptNode: n => (n.nodeType === 1 && (SKIP[n.nodeName] || n.getAttribute('translate') === 'no') ? 2 : 1) });
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.nodeType === 3) doText(n);
      else for (const a of ATTRS) if (n.hasAttribute(a)) doAttr(n, a);
    }
  }
  function onMut(list) {
    if (!on) return;
    for (const m of list) {
      if (m.type === 'characterData') doText(m.target);
      else if (m.type === 'attributes') { const o = attrOrig.get(m.target); const v = m.target.getAttribute(m.attributeName); if (o && v != null && !HAN.test(v)) continue; doAttr(m.target, m.attributeName); }
      else for (const n of m.addedNodes) walk(n);
    }
  }
  // dist: the words of the start screen travel in this file (scripts/pack-chunks-v2.mjs), so it reads English before the dictionary is here.
  // The screen is uncovered early only when no Korean is left on it.
  let early = 0;
  function startWords() {
    const d = window.__i18nStart, page = d && !early && !dictP && document.getElementById('loading');
    if (!page) return;
    early = 1; compile(d); watch(); walk(page);
    if (!HAN.test(shown(page))) document.documentElement.classList.remove('i18n-wait');
  }
  const shown = root => { let t = ''; const w = document.createTreeWalker(root, 5, { acceptNode: n => (n.nodeType === 1 && (SKIP[n.nodeName] || n.getAttribute('translate') === 'no') ? 2 : 1) }); for (let n = w.nextNode(); n; n = w.nextNode()) if (n.nodeType === 3) t += n.data; return t; };
  // Everything written with the start words alone is translated again with the whole dictionary.
  function again() {
    if (!early) return;
    early = 0; cache.clear(); fmemo.clear();
    for (const [n, v] of [...orig]) if (n.isConnected && outs.get(n) === n.data) { outs.delete(n); n.data = v; doText(n); }
    for (const [el, o] of [...attrOrig]) for (const a in o) if (el.isConnected) { el.setAttribute(a, o[a]); doAttr(el, a); }
  }
  function load() {
    return (dictP ||= Promise.resolve(window.__i18nDict || fetch(new URL('i18n/en.json', document.baseURI)))
      .then(r => { if (!r.ok) throw new Error('en.json ' + r.status); return r.json(); })
      .then(d => { if (early) { ex.clear(); pats.length = 0; } compile(d); })
      .catch(e => { dictP = null; throw e; }));
  }
  async function enable() {
    if (on) return;
    on = true;
    document.documentElement.lang = 'en';
    startWords();
    try { await load(); again(); }
    catch (e) { early = 0; disable(); throw e; }
    if (!on) return;
    walk(document.documentElement);
    watch();
  }
  function watch() {
    obs ||= new MutationObserver(onMut);
    obs.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  function disable() {
    if (!on) return;
    on = false;
    document.documentElement.lang = 'ko';
    if (obs) { obs.takeRecords(); obs.disconnect(); }
    for (const [n, v] of orig) if (n.isConnected && outs.get(n) === n.data) n.data = v;
    for (const [el, o] of attrOrig) for (const a in o) if (el.isConnected) el.setAttribute(a, o[a]);
    orig.clear(); attrOrig.clear();
  }
  function dispose() {
    disable();
    obs = null;
    cache.clear();
    fmemo.clear();
  }
  // en: a place name in English for search ("Gyeongbokgung" finds 경복궁), dictionary first, else romanized; works in Korean mode too
  // Search needs a distinct name. A generic display fallback such as "Apartment complex"
  // would collapse every unrecognised housing brand into the same search result.
  function searchName(s) {
    if (typeof s !== 'string' || !s) return '';
    const exactName = exact.get(sq(s));
    if (exactName != null) return exactName;
    // Include both the romanized name and the building type in English
    // search. Preserve the original key only for a bare generic fallback.
    const value = romanize(s, 1).replace(/\bapartment complex\b/g, 'Apartment Complex');
    return PTYPE.some(([, generic]) => value === generic) ? s : value;
  }
  window.__i18n = {
    enable, disable, dispose, releaseDetached,
    tr: s => (on ? tr(s) : s),
    place: (s, dflt) => (on && typeof s === 'string' && HAN.test(s) ? placeEn(s, dflt) : s),
    en: searchName,
    shop: s => (on && typeof s === 'string' && HAN.test(s) ? shopEn(s) : s),
    person: s => (on && typeof s === 'string' && HAN.test(s) ? personEn(s) : s), // 19차 비평: 알림에서 '박현'이 'Bakhyeon', 이름표는 'Park Hyeon'
    // 장소와 상태가 붙은 짧은 꼬리표 ('💧 평창 대관령 스키장 붐빔'): 상태 낱말이 사전에 있으면 장소와 따로 옮긴다 (17차 비평)
    tag: s => { if (!on || typeof s !== 'string' || !HAN.test(s)) return s; const t = sq(s), e = exact.get(t); if (e != null && !HAN.test(e)) return e; const m = /^([^\p{L}\p{N}]*)(.+)\s(\S+)$/u.exec(t), st = m && exact.get(m[3]); return st != null && !HAN.test(st) ? m[1] + nameKo(placeEn, m[2]) + ', ' + st.toLowerCase() : tr(s); },
    // 목록과 검색에 보일 이름: 로마자로 읽었으면 '(한국어)'를 함께 (k: 'shop' 또는 'place')
    name: (s, k) => (on && typeof s === 'string' && HAN.test(s) ? nameKo(k === 'shop' ? shopEn : placeEn, s) : s),
    get on() { return on; },
  };
})();
