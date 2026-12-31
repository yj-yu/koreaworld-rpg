// 고속버스, 시외버스, 공항버스 정류장의 행선지 목록 (번들 밖 모듈). bus-boarding.js가 정류장 막대의 '행선지 고르기'에서 연다.
// 목록: 갈 수 있는 곳, 버스 종류, 거리와 운임(어림). 이름으로 찾을 수 있고(words: 실제 터미널 이름과 시군, bus-terminals-core.js), 다시 누르면 고른 것을 지운다.
// The list of places a coach goes to from this stop, with a search box.
import { atCoachPoint, shortStop } from './bus-net.js';
const KIND = { highway: '고속버스', intercity: '시외버스', airport: '공항버스' };
// 실제 시각표가 있는 행선지(p.real, coach-real-core.js summary): 등급과 어른 요금, 다음 출발, 하루 횟수는 국토교통부 TAGO 자료 그대로다
const GRADE = { 일반: '일반', 우등: '우등', 프리미엄: '프리미엄', 고속: '고속', 심야일반: '심야일반', 심야우등: '심야우등', 심야프리미엄: '심야프리미엄', 심야고속: '심야고속' };
const cost = (p, tr) => (!p.real ? tr('약 {n}원').replace('{n}', p.fare.toLocaleString())
  : `${tr(GRADE[p.real.grade] || p.real.grade)} ${tr('{n}원').replace('{n}', p.fare.toLocaleString())}${p.real.next ? `, ${tr('다음 {t}').replace('{t}', p.real.next)}, ${tr('하루 {n}회').replace('{n}', p.real.n)}` : ''}`);
const CSS = `#coach-to{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:46;display:flex;flex-direction:column;gap:8px;width:min(380px,calc(100vw - 24px));max-height:min(520px,calc(100dvh - 48px));box-sizing:border-box;padding:12px;border:1px solid #b2def64d;border-radius:14px;font:600 14px/1.35 system-ui,sans-serif;color:#f5fbff;background:#0b1d30f5;box-shadow:0 8px 28px #0007}
#coach-to header{display:flex;align-items:center;gap:8px}#coach-to header b{flex:1}#coach-to small{font-weight:500;font-size:12px;opacity:.8}
#coach-to input{width:100%;box-sizing:border-box;min-height:42px;padding:6px 12px;border:1px solid #ffffff3d;border-radius:9px;font:inherit;font-size:16px;color:#fff;background:#0003}
#coach-to ul{list-style:none;margin:0;padding:0;overflow:auto;display:grid;gap:4px}#coach-to li button{display:flex;align-items:center;gap:8px;width:100%;text-align:left}#coach-to li span{flex:1;overflow-wrap:anywhere}
#coach-to button{min-height:42px;padding:4px 12px;border:0;color:#fff;background:#24384f;border-radius:9px;font:inherit;cursor:pointer}#coach-to button.on{background:#1b715d}#coach-to button:active{filter:brightness(1.25)}`;

// Compile once per edit, not per destination. Consecutive Korean
// initials occupy fixed blocks of 21 vowels by 28 final consonants.
// Only a known sequence of initials becomes a pattern. Everything
// else, including punctuation in a terminal name, stays literal.
const INITIALS = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
function shorthand(token) {
  if (token.length < 2 || token.length > 32) return null;
  let pattern = '';
  for (const ch of token) {
    const i = INITIALS.indexOf(ch);
    if (i < 0) return null;
    const lo = 0xac00 + i * 588;
    pattern += '[' + String.fromCharCode(lo) + '-' + String.fromCharCode(lo + 587) + ']';
  }
  return new RegExp(pattern);
}

// "강릉터미널" is not a substring of "강릉시외버스터미널". Require both
// the exact offered stop name (first field) and a matching terminal title.
// Never infer one from an administrative district or the coach's kind.
function terminalTerm(word) {
  if (word.length < 5 || !word.endsWith('터미널')) return null;
  const name = word.slice(0, word.endsWith('버스터미널') ? -5 : -3);
  if (!/^[가-힣]{2,8}$/.test(name) || /(?:터미널|버스|정류소|정류장|공항|휴게소|역)$/.test(name)) return null;
  const first = name + ' ', title = ' ' + name;
  return { test(text) {
    if (!text.startsWith(first)) return false;
    const i = text.indexOf(title);
    return i >= 0 && /^ *(?:(?:시외|고속|버스|종합|공용|공영|복합|여객|자동차|환승) *){0,4}터미널(?: |$)/.test(text.slice(i + title.length));
  } };
}

// Match the province and county together without storing a second set of
// search strings on every row. Province abbreviations are the ones shipped
// by bus-terminals. Keep the literal token as the first choice for names.
const provinces = new Map([
  ['강원특별자치도', '강원'], ['강원도', '강원'], ['경기도', '경기'],
  ['충청북도', '충북'], ['충청남도', '충남'], ['경상북도', '경북'], ['경상남도', '경남'],
  ['전북특별자치도', '전북'], ['전라북도', '전북'], ['전라남도', '전남'],
  ['세종특별자치시', '세종'], ['제주특별자치도', '제주'], ['제주도', '제주'],
  ...['부산', '대구', '인천', '광주', '대전', '울산'].map(s => [s + '광역시', s]),
]);
const shortNames = new Set(provinces.values());
function districtTerm(token) {
  if (token.length < 3) return null;
  for (const [long, short] of provinces) {
    if (token.startsWith(long)) return ' ' + short + ' ' + token.slice(long.length);
  }
  const prefix = token.slice(0, 2);
  return shortNames.has(prefix) ? ' ' + prefix + ' ' + token.slice(2) : null;
}

// A pasted address may omit spaces between city, ward and township.
// Keep names like 양구군 intact. Only a real boundary in the row can
// consume a space, and punctuation in a name (칠금.금릉동) is literal.
function addressTerm(token, district) {
  if (token.length < 4 || token.length > 32 || !'읍면동구'.includes(token.at(-1))) return null;
  // Build the two candidate prefixes once per input, not for every offered stop.
  const expanded = district?.slice(1);
  const start = ' ' + token.slice(0, 2);
  const province = district?.slice(0, 3);
  function matches(text, j, value) {
    for (let i = 2; i < value.length; i++) {
      if (text[j] === ' ' && value[i] !== ' ' && '시군구'.includes(value[i - 1])) j++;
      if (text[j++] !== value[i]) return false;
    }
    return j === text.length || text[j] === ' ';
  }
  function scan(text, prefix, value) {
    for (let at = text.indexOf(prefix); at >= 0; at = text.indexOf(prefix, at + 1)) {
      if (matches(text, at + 3, value)) return true;
      if (province === start && matches(text, at + 3, expanded)) return true;
    }
    return false;
  }
  // 광주시경안동 starts with 광주 but refers to the city in Gyeonggi.
  return { test: text => scan(text, start, token) || !!expanded && province !== start && scan(text, province, expanded) };
}

// Search only this stop's offered destinations. A passenger can type
// the county before the terminal even when its alias lists them in
// reverse order. Each word must be present on the same destination.
export function coachMatcher(input) {
  const terms = input.normalize('NFC').trim().toLowerCase().split(/\s+/);
  // Most edits contain one word. Avoid a term loop on every button.
  if (terms.length === 1) {
    const word = terms[0], initials = shorthand(word);
    if (initials) return text => initials.test(text) || text.includes(word);
    const district = districtTerm(word);
    const alias = terminalTerm(word) || addressTerm(word, district);
    if (alias) return text => text.includes(word) || alias.test(text) || !!district && text.includes(district);
    if (district) return text => text.includes(district) || text.includes(word);
    return text => text.includes(word);
  }
  const districts = terms.map(districtTerm);
  const tests = terms.map((term, i) => shorthand(term) || terminalTerm(term) || addressTerm(term, districts[i]));
  return text => {
    for (let i = 0; i < terms.length; i++) {
      if (text.includes(terms[i]) || tests[i]?.test(text)) continue;
      if (!districts[i] || !text.includes(districts[i])) return false;
    }
    return true;
  };
}

function coachBase(p, label, kind) {
  let text = p.name;
  if (label !== p.name) text += ' ' + label;
  text += ' ' + KIND[p.kind];
  if (kind !== KIND[p.kind]) text += ' ' + kind;
  return text.toLowerCase();
}

function withAliases(base, words, place) {
  if (!words) return base;
  // SGIS groups Jeonnam and Gwangju on one page. The merged page key
  // isn't an alias of either destination. Keep terminal names untouched.
  if (words.startsWith('전남광주 ')) words = (words.endsWith('구') ? '광주' : '전남') + words.slice(4);
  else if (words === '세종시') words = '세종 세종시';
  const translated = place(words);
  return base + ' ' + (translated === words ? words : words + ' ' + translated).toLowerCase();
}

export function coachWords(p, label, kind, place) {
  return withAliases(coachBase(p, label, kind), p.words, place);
}

/** tr: 번역, place: 이름을 화면 말로, pick(이름 또는 ''): 골랐을 때 */
export function createPicker({ tr, place, pick }) {
  let box = null, off = null, update = null;
  function close() { if (!box) return; off?.(); box.remove(); box = off = update = null; }
  let quotedAt, passenger, departure, night;
  // The service clock may wrap at midnight or jump after a skip. A
  // departure is still boardable at the exact scheduled minute.
  function schedule(list, minute, age) {
    quotedAt = minute;
    passenger = age;
    departure = Infinity;
    night = nightFare(minute);
    for (const p of list) {
      if (p.real?.wait >= 0) departure = Math.min(departure, Math.round(minute + p.real.wait));
    }
  }
  function nightFare(minute) {
    const m = ((minute % 1440) + 1440) % 1440;
    return m >= 1320 || m < 240;
  }
  function tick(minute, age, priced) {
    if (!update || !Number.isFinite(minute)) return;
    if (minute >= quotedAt && minute <= departure && passenger === age && night === nightFare(minute)) return;
    const next = priced();
    update?.(next, minute, age);
  }
  function open(list, now, target, minute, age) {
    schedule(list, minute, age);
    const D = document, make = (tag, text) => { const e = D.createElement(tag); if (text != null) e.textContent = text; return e; };
    if (!D.getElementById('coach-to-css')) { const s = make('style', CSS); s.id = 'coach-to-css'; D.head.append(s); }
    box = make('div'); box.id = 'coach-to'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', tr('행선지 고르기'));
    const head = make('header'), x = make('button', '✕'); x.type = 'button'; x.setAttribute('aria-label', tr('닫기')); x.onclick = close; head.append(make('b', tr('어디로 갈까요?')), x);
    const find = make('input'); find.type = 'search'; find.placeholder = tr('행선지 이름으로 찾기'); find.setAttribute('aria-label', find.placeholder);
    const names = new Map(); for (const p of list) { const s = shortStop(p.name); names.set(s, (names.get(s) || 0) + 1); } // 한 도시에 터미널이 둘이면 이름을 줄이지 않는다
    const estimate = tr('거리와 운임은 어림값이에요');
    const source = tr('거리는 어림값이고, 등급이 적힌 운임과 시각은 국토교통부 TAGO 자료예요');
    const note = make('small', list.some(p => p.real) ? source : estimate);
    const describe = (p, kind = tr(KIND[p.kind])) => `${kind}, ${p.km} km, ${cost(p, tr)}${p.across ? ', ' + tr('길 건너 정류장') : ''}`;
    const panel = box;
    function choose() {
      if (box !== panel || this.parentElement?.hidden) return;
      const p = rows.find(row => row.li.children[0] === this)?.point;
      if (!p) return;
      close();
      if (p.name === now && atCoachPoint(target, p.x, p.z)) pick('');
      else pick(p.name, p);
    }
    const ul = make('ul'), rows = list.map(p => {
      const li = make('li'), b = make('button'), s = shortStop(p.name), name = place(names.get(s) > 1 ? p.name : s);
      const selected = p.name === now && atCoachPoint(target, p.x, p.z);
      b.type = 'button'; b.className = selected ? 'on' : ''; b.setAttribute('aria-pressed', selected);
      const kind = tr(KIND[p.kind]);
      const more = make('small', describe(p, kind)); const label = make('span', name); label.setAttribute('translate', 'no'); b.append(label, more);
      b.value = p.name;
      b.onclick = choose;
      li.append(b);
      const base = coachBase(p, name, kind);
      return { li, more, point: p, base, words: p.words, text: withAliases(base, p.words, place) };
    });
    const show = () => {
      const matches = coachMatcher(find.value);
      let found = false;
      for (const row of rows) {
        const visible = matches(row.text);
        if (row.li.hidden === visible) row.li.hidden = !visible;
        if (visible) found = true;
      }
      none.hidden = found;
    };
    const none = make('small', tr('그 이름으로 가는 버스가 없어요')); none.hidden = true; find.oninput = show; ul.append(...rows.map(r => r.li));
    // A late province page can add or remove aliases. Only update the
    // matching itinerary, keeping the input, focus and quoted prices.
    update = (next, minute, age) => {
      if (next.length !== rows.length || next.some((p, i) => {
        const old = rows[i].point;
        return p.name !== old.name || p.kind !== old.kind || p.x !== old.x || p.z !== old.z;
      })) return;
      const reprice = Number.isFinite(minute);
      if (reprice) schedule(next, minute, age);
      let changed = false, sourceChanged = false;
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i], p = next[i], old = row.point, words = p.words;
        // An alias-only response must never roll a quote back. A timed
        // refresh replaces the point used by choose as well as its label.
        if (reprice || p.real) {
          row.point = p;
          if (p.fare !== old.fare || p.real?.grade !== old.real?.grade ||
              p.real?.next !== old.real?.next || p.real?.n !== old.real?.n) {
            row.more.textContent = describe(p);
          }
          if (!!old.real !== !!p.real) sourceChanged = true;
        }
        if (row.words === words) continue;
        row.words = words;
        row.text = withAliases(row.base, words, place);
        changed = true;
      }
      if (sourceChanged) note.textContent = rows.some(row => row.point.real) ? source : estimate;
      if (changed && find.value.trim()) show();
    };
    box.append(head, find, none, ul, note); D.body.append(box);
    const key = e => { if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); close(); } else if (box?.contains(e.target)) e.stopPropagation(); };
    const out = e => { if (!box?.contains(e.target)) close(); }; addEventListener('keydown', key, true); addEventListener('pointerdown', out, true);
    off = () => { removeEventListener('keydown', key, true); removeEventListener('pointerdown', out, true); };
  }
  return {
    close, tick,
    refresh(list, minute, age) { update?.(list, minute, age); },
    toggle(list, now, target, minute, age) { box ? close() : open(list, now, target, minute, age); },
    get open() { return !!box; }
  };
}
