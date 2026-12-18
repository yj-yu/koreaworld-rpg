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
  const hk = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
  const ex = new Map(), exH = new Map(), exact = { set: (k, v) => ex.set(k, v), get: k => ex.get(k) ?? (exH.size ? exH.get(hk(k)) : undefined), has: k => ex.has(k) || exH.size > 0 && exH.has(hk(k)) }, pats = [];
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
    if (d['~h']) { for (const k in d['~h']) exH.set(k, d['~h'][k]); delete d['~h']; }
    for (const k of Object.keys(d)) {
      const key = sq(k), v = d[k];
      if (!/\{\w+\}/.test(key)) { exact.set(key, v); continue; }
      const names = [], lits = [], mult = {};
      const bits = key.split(/(\{\w+\})/);
      // 세 자리 이상에 한글 한 글자만 붙은 키(택시 번호판 '{r} {a}사 {b}'): 한글 앞 자리는 숫자만. 아니면 '점심 식사 외출 동료'가 'Lunch Siksa Out Coworker'로 (10차 비평)
      const weak = (key.match(/\{\w+\}/g) || []).length >= 3 && (key.replace(/\{\w+\}/g, '').match(/[가-힣]/g) || []).length < 2;
      const re = bits.map((p, i) => {
        const m = /^\{(\w+)\}$/.exec(p);
        if (m) { names.push(m[1]); const nx = (bits[i + 1] || '')[0]; const u = BIG[nx] || ((NUMU.includes(nx) || weak && HAN.test(nx || '')) && -1); if (u) { mult[m[1]] = u; return '(\\s*[+\\-\\u2212]?\\d[\\d,.%]*\\s*)'; } return '([\\s\\S]*?)'; }
        if (p) lits.push(p);
        return esc(p);
      }).join('');
      const lit = lits.reduce((a, b) => (b.length > a.length ? b : a), '');
      if (!HAN.test(lits.join(''))) continue; // a pattern with no Korean anchor would match anything
      // Short one-slot keys such as "{0}명" only take a number or one word, so they can't swallow a sentence.
      const strict = names.length === 1 && lits.join('').replace(/\s/g, '').length <= 2;
      pats.push({ re: new RegExp('^' + re + '$'), names, mult, strict, v, lit, n: lits.join('').length, h: (lits.join('').match(/[가-힣]/g) || []).length });
    }
    pats.sort((a, b) => b.n - a.n);
  }
  // A slot's runtime value: translate it if known, else it is a name (person, place, shop) and gets romanized.
  // A route name "A ~ B" (regional bus: first and last stop) is two names: each side translated or romanized on its own (gpu-a shots-1213-l)
  const route = (t, f) => / ~ /.test(t) && t.split(' ~ ').length === 2 ? t.split(' ~ ').map(p => exact.get(p) ?? find(p) ?? f(p)).join(' ~ ') : null;
  const part = x => { const t = sq(x), pm = /^([^\p{L}\p{N}]+)([가-힣][\s\S]*)$/u.exec(t); let e = exact.get(t) ?? (pm && exact.get(pm[2]) != null ? pm[1] + exact.get(pm[2]) : units(t)); if (HAN.test(e) && !window.__i18nStrict) { e = route(e, p => romanize(p, 1)) ?? romanize(e, 1); if (HAN.test(e) && keepKo(e)) e = placeEn(e); } e = flr(e); return e !== t ? x.replace(t, e) : x; };
  // '망원동 floor 12 Apartment' -> '망원동 Apartment, floor 12' (집 이름 '망원동 12층 아파트': 층은 끝에 한 번, 10차 비평)
  const flr = s => s.replace(/\bfloor (\d+) ([^,?!.]+?)(?=$|[,?!.])/, '$2, floor $1');
  // hmin: only patterns whose own Korean is at least this many syllables (a key written for the whole text, not a short "🏆 {0}!")
  let lastP = null;
  function look(s, hmin = 0) {
    const e = exact.get(s);
    lastP = null;
    if (e != null) return e;
    for (const p of pats) {
      if (p.h < hmin || !s.includes(p.lit)) continue;
      const m = p.re.exec(s);
      if (!m) continue;
      if (p.lit === '역' && NOSTN.test(m[1] + '역') && !exact.has(sq(m[1]))) continue; // '상업지역'은 역 이름이 아니다
      if (m.slice(1).some((c, i) => (p.mult[p.names[i]] && !NUM.test(c)) || (p.strict && /\S\s+\S/.test(c.trim()) && !NUM.test(c)))) continue;
      let v = p.v; lastP = p;
      // 직업({o})이 문장 가운데 오면 소문자로 ('Can I finish the small shop owner work today?', 11차 비평). 고유명사처럼 보이는 것(대문자 둘 이상)은 그대로
      p.names.forEach((n, i) => { const c = m[i + 1]; let x = p.mult[n] > 0 ? big(c, p.mult[n]) : part(c); if (n === 'o' && v.indexOf('{o}') > 0 && exact.has(sq(c)) && /^[A-Z][a-z]+(?: [a-z&]+)*$/.test(x)) x = x[0].toLowerCase() + x.slice(1); v = v.split('{' + n + '}').join(x); });
      return v.replace(/ {2,}/g, ' ').replace(/ ([,.)])/g, '$1').trim();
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
    .replace(/(오전|오후|새벽|밤|저녁|아침)?\s?(\d{1,2})시\s?(?:(\d{1,2})분)?(?=[^가-힣]|$|부터|까지|에|쯤|경|반)/g, (m, ap, h, mi) => { let x = +h; if ((ap === '오후' || ap === '밤' || ap === '저녁') && x < 12) x += 12; return (m.startsWith(' ') ? ' ' : '') + x + ':' + String(mi || 0).padStart(2, '0'); })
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
  const PRE = [/^([\d.,°%-]+\s+)([\s\S]+)$/u, /^([\d.,°%-]*\s*[^\p{L}\p{N}"'(\[{<]+)([\s\S]+)$/u];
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
    if (!exact.has(t)) { const hc = (t.match(/[가-힣]/g) || []).length, w = hc && look(t, Math.ceil(hc * 0.6)); if (w && !HAN.test(w)) return (em && lastP && !lastP.re.source.startsWith('^' + esc(em[1].trim())) && emx()) || w; }
    if (em) { const x = emx(); if (x) return x; }
    // 키 자체가 쉼표를 품고 줄 전체에 맞으면(한글 6자 이상) 문장, 쉼표로 나누기보다 먼저 ('{0} {1} 시간, {2}(으)로 가 볼까요?'가 '동네' 뒤에서 잘려 'It's Jung Walk', 10차 비평)
    if (!exact.has(t) && t.includes(', ')) { const w0 = look(t); if (w0 && !HAN.test(w0) && lastP && lastP.h >= 6 && /, /.test(lastP.re.source)) return w0; }
    // Several sentences in one text node (citizen talk, news): when every sentence has its own entry, use those.
    if (!exact.has(t)) {
      const ss = t.split(SENT);
      if (ss.length > 1 && ss.length < 12) {
        // Greedy: the longest run of sentences that translates fully, from the left.
        const out = [];
        for (let i = 0; i < ss.length;) {
          let j = ss.length, r = null;
          for (; j > i; j--) { if (j - i === ss.length) continue; const x = find(ss.slice(i, j).join(' ')); if (x != null && !HAN.test(x)) { r = x; break; } }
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
  function roman(w) {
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
        else if (c[0] === 5) ini = (F0[p[2]] === 'l' || F0[p[2]] === 'n') ? 'l' : 'n';
      } else if (!p && c[0] === 5) ini = 'r';
      o += ini + V0[c[1]] + f;
    });
    return o;
  }
  const SUF = [[/특별자치도$/, ' Special Self-Governing Province'], [/특별자치시$/, ' Special Self-Governing City'], [/광역시$/, ' Metropolitan City'], [/특별시$/, ' Special City'], [/(?<=^(?:경기|강원|제주|경상|전라|충청|평안|황해|함경|[가-힣]{2}[북남]))도$/, '-do'], [/사거리$/, ' Intersection'], [/(?<=[가-힣]{2})관광호텔$/, ' Tourist Hotel'], [/(?<=[가-힣]{2})호텔$/, ' Hotel'], [/오거리$/, ' Five-way Junction'], [/삼거리$/, ' Junction'], [/역$/, ' Station'], [/입구$/, ' Entrance'], [/빌딩$/, ' Building'], [/타워$/, ' Tower'], [/대교$/, ' Bridge'], [/시장$/, ' Market'], [/광장$/, ' Plaza'], [/어린이공원$/, " Children's Park"], [/근린공원$/, ' Neighborhood Park'], [/체육공원$/, ' Sports Park'], [/한강\s?공원$/, ' Hangang Park'], [/공원$/, ' Park'], [/마을마당$/, ' Village Garden'], [/쉼터$/, ' Rest Area'], [/대학교$/, ' University'], [/터널$/, ' Tunnel'], [/궁$/, 'gung Palace'], [/병원$/, ' Hospital'], [/마트$/, ' Mart'], [/약국$/, ' Pharmacy'], [/식당$/, ' Restaurant'], [/편의점$/, ' Convenience Store'], [/정육점$/, ' Butcher'], [/꽃집$/, ' Flower Shop'], [/서점$/, ' Bookstore'], [/(?<=[가-힣]{2})문고$/, ' Books'], [/베이커리$/, ' Bakery'], [/(?<=[가-힣]{2})슈퍼$/, ' Supermarket'], [/반찬$/, ' Side Dishes'], [/학교$/, ' School'], [/구$/, '-gu'], [/동$/, '-dong'], [/시$/, '-si'], [/군$/, '-gun'], [/읍$/, '-eup'], [/면$/, '-myeon'], [/(?<=[가-힣]{2})로$/, '-ro'], [/(?<=[가-힣]{2})길$/, '-gil']];
  const SUR = { 김: 'Kim', 이: 'Lee', 박: 'Park', 최: 'Choi', 정: 'Jung', 강: 'Kang', 조: 'Cho', 윤: 'Yoon', 장: 'Jang', 임: 'Lim', 한: 'Han', 오: 'Oh', 서: 'Seo', 신: 'Shin', 권: 'Kwon', 황: 'Hwang', 안: 'Ahn', 송: 'Song', 류: 'Ryu', 유: 'Yoo', 전: 'Jeon', 홍: 'Hong', 고: 'Ko', 문: 'Moon', 양: 'Yang', 손: 'Son', 배: 'Bae', 백: 'Baek', 허: 'Heo', 노: 'Noh', 심: 'Shim', 하: 'Ha', 곽: 'Kwak', 성: 'Sung', 차: 'Cha', 주: 'Joo', 우: 'Woo', 구: 'Koo', 민: 'Min', 진: 'Jin', 나: 'Na', 지: 'Ji', 엄: 'Eom', 변: 'Byun', 채: 'Chae', 원: 'Won', 천: 'Cheon', 방: 'Bang', 공: 'Kong', 현: 'Hyun', 함: 'Ham', 염: 'Yeom', 여: 'Yeo', 석: 'Seok', 추: 'Choo', 도: 'Do', 소: 'So', 설: 'Seol', 선: 'Sun', 마: 'Ma', 길: 'Gil', 표: 'Pyo', 명: 'Myung', 기: 'Ki', 반: 'Ban', 왕: 'Wang', 금: 'Geum', 옥: 'Ok', 육: 'Yuk', 인: 'In', 맹: 'Maeng', 제: 'Je', 모: 'Mo', 남: 'Nam', 탁: 'Tak', 국: 'Kook', 어: 'Eo', 은: 'Eun', 편: 'Pyeon', 용: 'Yong', 예: 'Ye', 경: 'Kyung', 봉: 'Bong', 사: 'Sa', 부: 'Boo', 가: 'Ka', 복: 'Bok', 태: 'Tae', 목: 'Mok', 형: 'Hyung', 피: 'Pi', 두: 'Doo', 감: 'Kam', 음: 'Eum', 빈: 'Bin', 동: 'Dong', 온: 'On', 호: 'Ho', 범: 'Beom', 좌: 'Jwa', 팽: 'Paeng', 승: 'Seung', 간: 'Kan', 상: 'Sang', 시: 'Si', 갈: 'Gal', 위: 'Wi', 연: 'Yeon', 단: 'Dan', 견: 'Gyeon', 당: 'Dang' };
  const cap = x => x.charAt(0).toUpperCase() + x.slice(1);
  const FIX = { 경남공고: 'Gyeongnam Technical High School', 서울대입구: "Seoul Nat'l Univ.", 홍대입구: 'Hongik Univ.', 건대입구: 'Konkuk Univ.', 숙대입구: "Sookmyung Women's Univ.", 성신여대입구: "Sungshin Women's Univ.", 총신대입구: 'Chongshin Univ.', 서울: 'Seoul', 부산: 'Busan', 대구: 'Daegu', 인천: 'Incheon', 광주: 'Gwangju', 대전: 'Daejeon', 울산: 'Ulsan', 세종: 'Sejong', 경기: 'Gyeonggi', 강원: 'Gangwon', 충북: 'Chungbuk', 충남: 'Chungnam', 전북: 'Jeonbuk', 전남: 'Jeonnam', 경북: 'Gyeongbuk', 경남: 'Gyeongnam', 제주: 'Jeju', 종로: 'Jongno', 한강: 'Han River' };
  // Place type words inside a name ('혜화동 근무지', '성수동 크리에이티브 지구'): read as English words, never romanized (9th critic: Geunmuji, Saenghwalgwon)
  const PW = { 및: 'and', 관광: 'tourist', 지구: 'district', 지역: 'area', 구역: 'zone', 상업: 'commercial', 주거: 'residential', 공업: 'industrial', 녹지: 'green', 금융업무지구: 'financial business district', 금융지구: 'financial district', 관광지구: 'tourist district', 산업지구: 'industrial district', 업무지구: 'business district', 사거리: 'Intersection', 오거리: 'Five-way Junction', 삼거리: 'Junction', 상업지구: 'commercial district', 근무지: 'workplace', 생활권: 'area', 일터: 'workplace', 집: 'home', 동네: 'neighborhood', 학교: 'school', 주택가: 'residential area', 단지: 'complex', 골목: 'alley', 거리: 'street', 시내: 'downtown', 상가: 'shops', 사무실: 'office', 오피스: 'office', 본관: 'main building', 캠퍼스: 'campus', 근처: 'nearby', 사옥: 'office building' };
  // 역 이름: #near, 지하철 안내와 같은 표(en.json의 역 이름 줄기)로 읽고 ' Station'을 붙인다. '서울역역'처럼 겹친 역은 하나로
  //   (11차 비평: 'Jongno3가역', 'Seoul Station Station', 'Gosokteomineol Station'). 지역, 구역, 무역 같은 낱말은 역 이름이 아니다
  const STN = /^[가-힣\d.]*[가-힣\d]역+$/, NOSTN = /(?:상업|주거|공업|녹지|관할|개발|보호|금지|통제|위험|제한|관광|특별|흡연|금연|주차|해당|인근|이웃|해안|산간|농촌|도시|일부|피해|재난|격리|전)(?:지역|구역)$|^(?:지역|구역|영역|무역|권역|광역|해역|유역|전역|수역)$/;
  function stnEn(w) {
    const w1 = w.replace(/역+$/, '역'), st = w1.slice(0, -1);
    const e0 = exact.get(st);
    if (e0 != null && !HAN.test(e0) && e0.length < 40) return /Station$/.test(e0) ? e0 : e0 + ' Station';
    if (NOSTN.test(w) && !/역역$/.test(w)) return null;
    const ex = exact.get(w1); if (ex != null && !HAN.test(ex) && ex.length < 40) return ex.replace(/ Stn\.$/, ' Station').replace(/(?: Station)+$/, ' Station');
    const g = /^([가-힣]+)(\d+)가$/.exec(st);
    const r = g ? (FIX[g[1]] || cap(roman(g[1]))) + ' ' + g[2] + '-ga' : romanWord(st, 0, [st]);
    return (r + ' Station').replace(/(?: Station)+$/, ' Station');
  }
  function romanWord(w, i, all) {
    const m = /^([가-힣]+)(.*)$/.exec(w);
    if (!m) return w;
    if (FIX[m[1]]) return FIX[m[1]] + m[2];
    if (PW[m[1]]) return PW[m[1]] + m[2];
    if (STN.test(m[1]) && !m[2]) { const r = stnEn(m[1]); if (r) return r; }
    if (/^호텔[가-힣]{2,}$/.test(m[1])) return 'Hotel ' + romanWord(m[1].slice(2), 0, [m[1]]) + m[2]; // 호텔국도 -> Hotel Gukdo
    // '금융업무지구', 'OO지구': 지구는 구(-gu)가 아니라 종류 말 (11차 비평: Geumyungeommuji-gu)
    const known = x => { const e = x.length >= 2 && exact.get(x); return e && !HAN.test(e) && e.length < 40 ? e : null; };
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
    if (all.length <= 2 && k.length === 3 && SUR[k[0]] && !SUF.some(([re]) => re.test(k)) && !/[리로길문산천강섬봉도]$/.test(k)) return SUR[k[0]] + ' ' + cap(roman(k.slice(1))) + m[2];
    // Up to two suffixes, outer first: 서울대입구역 -> Seoul Nat'l Univ. + Station, 을지로입구역 -> Euljiro + Entrance + Station
    // After each suffix strip look the stem up in en.json too: 디지털미디어시티역 -> Digital Media City + Station
    for (let j = 0; j < 2 && !FIX[k] && !known(k); j++) { const f = SUF.find(([re]) => k.length >= 2 && re.test(k)); if (!f) break; tail = f[1] + tail; k = k.replace(f[0], ''); }
    return (FIX[k] || known(k) || cap(roman(k))) + tail + m[2];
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
  const nameLike = t => { const ws = t.match(/[가-힣]+/g) || []; if (!ws.length || ws.length > 3) return false; if (ws.length === 1 && ws[0].length === 3 && SUR[ws[0][0]]) return true; return ws.every(w => FIX[w] || NAMEOK.test(w) || (w.length >= 2 && PLACEW.test(w))); };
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
    if (!force && words.some(w => NOTNAME.test(w) && !NAMEOK.test(w) && !/(?:구|동|시|군|읍|면|리|로|길|역|도|가|교|산|천|강|섬|봉|문|궁|사|원|관|장|센터|병원|공원|광장|시장|은행|우체국)$/.test(w))) return t;
    t = t.replace(/[가-힣\d.]*[가-힣\d]역+(?![가-힣])/g, w => (STN.test(w) && stnEn(w)) || w);
    return t.replace(/([가-힣]+)(\d+)가(?![가-힣])/g, (_, w, n) => cap(roman(w)) + ' ' + n + '-ga').replace(/[가-힣][가-힣\d]*/g, (w, i) => romanWord(w, i, words));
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
  // dflt: 외래어 이름인데 종류 말(타워, 아파트..)이 없을 때 쓸 종류 ('Building'). 없으면 로마자
  function placeEn(t, dflt) {
    const t0 = sq(t), e0 = exact.get(t0);
    if (e0 != null && !HAN.test(e0)) return STN.test(t0) ? e0.replace(/ Stn\.$/, ' Station') : e0;
    const out = []; let typed = 0;
    const t1 = t0.replace(/(\d+)\s?번\s?출구/g, ' Exit $1 ').replace(/(\d+)\s?구역(?![가-힣])/g, ' Zone $1 ').replace(/\(주\)|㈜|주식회사/g, ' ').replace(/제?(\d+)동(?![가-힣])/g, ' Bldg $1').replace(/(\d+)단지/g, ' Complex $1').replace(/(\d+)\s?층(?![가-힣])/g, ' floor $1 ');
    for (let w of t1.split(/\s+/)) {
      if (!w || !HAN.test(w)) { if (w) out.push(w); continue; }
      const sw = STN.test(w) && stnEn(w);
      if (sw) { out.push(sw); continue; }
      const e = PW[w] || dictW(w) || LW[w];
      if (e) { out.push(e); continue; }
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
    return flr(r) || t1.split(/\s+/).map(w => HAN.test(w) ? cap(roman(w)) : w).join(' ').trim();
  }
  const personEn = t => { const w = sq(t); return /^[가-힣]{2,4}$/.test(w) && SUR[w[0]] ? SUR[w[0]] + ' ' + cap(roman(w.slice(1))) : placeEn(w); };
  function tr(s) {
    if (typeof s !== 'string' || !HAN.test(s)) return s;
    const c = cache.get(s);
    if (c !== undefined) return c;
    const t0 = sq(s), t = t0.replace(/(\d+)\s?번\s?출구/g, 'Exit $1'); // 역 출구 번호는 패턴 키보다 먼저 ('10번 출구'가 '10Beon Exit'으로 나뉘던 것)
    let r = find(t) ?? core(t) ?? t;
    // Whole text left over: romanize only when it reads as a name; other Korean stays visible (and is logged) rather than turned into nonsense.
    if (HAN.test(r) && !window.__i18nStrict) { const rr = route(r, p => (nameLike(p) ? romanize(p) : p)); if (rr && !HAN.test(rr)) r = rr; else if (nameLike(r)) r = romanize(r); else (window.__i18nLeft ||= new Set()).add(t); }
    r = r === t0 ? s : (/^\s*/.exec(s)[0] + r + /\s*$/.exec(s)[0]);
    if (cache.size > 6000) cache.clear();
    cache.set(s, r);
    return r;
  }
  const blocked = el => !el || SKIP[el.nodeName] || el.isContentEditable || !!(el.closest && el.closest('[translate="no"]'));

  function doText(n) {
    const v = n.data;
    if (outs.get(n) === v) return;
    if (!HAN.test(v) || blocked(n.parentElement)) { orig.delete(n); return; }
    const pd = n.parentElement?.dataset, r = pd && 'pl' in pd ? placeEn(v) : pd && 'pn' in pd ? personEn(v) : tr(v);
    if (r === v) return;
    orig.set(n, v); outs.set(n, r); n.data = r;
    if (++adds > 800) { adds = 0; for (const k of orig.keys()) if (!k.isConnected) orig.delete(k); for (const k of attrOrig.keys()) if (!k.isConnected) attrOrig.delete(k); }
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
  function load() {
    return (dictP ||= Promise.resolve(window.__i18nDict || fetch(new URL('i18n/en.json', document.baseURI)))
      .then(r => { if (!r.ok) throw new Error('en.json ' + r.status); return r.json(); })
      .then(compile)
      .catch(e => { dictP = null; throw e; }));
  }
  async function enable() {
    if (on) return;
    on = true;
    document.documentElement.lang = 'en';
    try { await load(); }
    catch (e) { on = false; document.documentElement.lang = 'ko'; throw e; }
    if (!on) return;
    walk(document.documentElement);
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
    // Keep the original search key for mixed and branded building names.
    // Display labels still use the English place dictionary and type suffix.
    if (keepKo(s) && BRAND.test(s)) return s;
    const value = romanize(s, 1);
    return PTYPE.some(([, generic]) => value === generic) ? s : value;
  }
  window.__i18n = {
    enable, disable, dispose,
    tr: s => (on ? tr(s) : s),
    place: (s, dflt) => (on && typeof s === 'string' && HAN.test(s) ? placeEn(s, dflt) : s),
    en: searchName,
    get on() { return on; },
  };
})();
