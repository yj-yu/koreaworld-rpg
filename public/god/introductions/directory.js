import { episodes, programme, sections } from './festival.js';

// One directory for both the compact rail and the searchable contents.
// Never include a player's custom notes, imported labels or game codes.
export const activities = [
  ['journal', '축제 수첩', 'Festival journal', '도장 이야기 임무', 'stamps chapters missions'],
  ['city', '여섯 다리', 'Six introductions', '서울 시민 약속 길찾기 배달 사라진 활자 한글 추리 시간을 잃은 사진관 현장 탐정 나침반', 'Seoul citizens map appointments deliveries missing type Hangul stopped clock studio photo field detectives compass'],
  ['wedding', '청첩장', 'Wedding', '결혼식 예식장 좌석 하객', 'ceremony seating guests'],
  ['swap', '하루 교환', 'Swap shifts', '하루만 바꿔 살기 시장', 'swapped shop market programmer'],
  ['street', '함께 걷기', 'Street walks', '같은 길 눈높이 제보 휠체어 병원', 'wheelchair access reports hospital'],
  ['block', '시민인 척', 'Hide and seek', '함께하기 술래잡기 친구', 'multiplayer friends together'],
  ['snow', '골목 눈싸움', 'Snowball alley', '겨울 제설 눈사람', 'winter snowman cleanup'],
  ['south', '만 원으로 땅끝까지', 'The ₩10,000 journey', '해남 열차 시외버스 아르바이트', 'Haenam Ttangkkeut coach rail work'],
  ['band', '골목 합주', 'Neighbourhood band', '연주자 기타 해금 드럼 공연', 'busking guitar drums concert'],
  ['dawn', '첫 해', 'First light', '보신각 새해 남산 소원 일출', 'Bosingak Namsan wish sunrise'],
  ['crew', '봉사팀 배차', 'Crew routes', '공연 경로 최적화', 'rehearsal routes planning'],
  ['solo', '이웃 의뢰', 'Neighbour requests', '혼자 방문', 'solo visits'],
  ['pair', '두 사람의 약속', 'Rendezvous', '만남 동시', 'pair meet duet'],
  ['alerts', '돌발 소식', 'Bulletins', '대응 대안', 'alerts contingency'],
  ['relay', '인계 작전', 'Relay', '인계 작업실 재생', 'team workshop playback'],
  ['cases', '기록 추리', 'Case files', '사건 증언 추리 공방', 'investigation studio witness'],
  ['post', '도전 우편함', 'Challenges', '엽서 기록', 'postcards mailbox records'],
  ['transfer', '기록 옮기기', 'Transfer', '저장 불러오기 이어하기', 'save load backup import export'],
];

export const railMode = mode => mode === 'studio' ? 'cases' : mode;
const tabs = new Map(activities.map(([mode, ko, en, more, tags]) =>
  [mode, { key: mode, mode, title: [ko, en], tags: [more, tags] }]));
const tasks = new Set(sections.flat().map(e => e.key));
export const capacity = 8;

export function directory(ports) {
  const book = programme(ports);
  const rows = Array.from(tabs.values(), e => ({ ...e }));
  for (const mission of book.all) {
    const tab = tabs.get(mission.mode);
    rows.push({ ...mission, tags: [...tab.title, ...episodes[mission.chapter].title,
      '#' + (mission.chapter + 1)] });
  }
  return rows;
}

function normal(text) {
  return text.normalize('NFKC').toLowerCase().trim().replace(/\s+/gu, '');
}
const heads = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'];
function initials(text) {
  let value = '';
  for (const letter of text) {
    const i = letter.charCodeAt(0) - 0xac00;
    value += i >= 0 && i < 11172 ? heads[Math.floor(i / 588)] : letter;
  }
  return normal(value);
}

function rank(row, query) {
  if (!query.trim()) return 0;
  const title = row.title.map(normal);
  const whole = normal(query);
  if (title.includes(whole)) return 0;
  if (title.some(a => a.startsWith(whole))) return 1;
  if (title.some(a => a.includes(whole))) return 2;
  const terms = query.trim().split(/\s+/u).map(normal);
  const labels = [...title, ...row.tags.map(normal), ...row.title.map(initials)];
  if (terms.every(term => labels.some(s => term.startsWith('#') ? s === term : s.includes(term)))) return 3;
  return Infinity;
}

export function search(rows, section, query, shelf) {
  const ordered = section === 'route' ? shelf.route : section === 'recent' ? shelf.recent : null;
  const byKey = new Map(rows.map(row => [row.key, row]));
  const source = ordered ? ordered.map(k => byKey.get(k)).filter(Boolean) : rows;
  const found = [];
  for (const e of source) {
    if (section === 'active' && e.state !== 'started') continue;
    if (section === 'activities' && e.state) continue;
    if (section === 'missions' && !e.state) continue;
    if (section === 'done' && e.state !== 'done') continue;
    if (section === 'starred' && !shelf.starred.includes(e.key)) continue;
    const score = rank(e, query);
    if (Number.isFinite(score)) found.push({ e, score });
  }
  if (!ordered) found.sort((a, b) => a.score - b.score);
  return found.map(x => x.e);
}

const validRoute = list => Array.isArray(list) && list.length <= capacity &&
  new Set(list).size === list.length && Array.from(list).every(k => tasks.has(k));

// A route transmits mission identifiers only. No play state, proofs or
// settings. Keep stable mode/index pairs if chapter ordering changes.
export function routeCode(list) {
  if (!validRoute(list) || !list.length) return null;
  return 'WALK1-' + list.map(k => k.replace('/', '.')).join('-');
}

export function readRoute(text) {
  if (typeof text !== 'string' || text.length > 128 || !text.startsWith('WALK1-')) return null;
  const list = text.slice(6).split('-').map(k => k.replace('.', '/'));
  return routeCode(list) === text ? list : null;
}

export function itinerary() {
  let recent = [], route = [], starred = [];
  const undo = [];
  function replace(next) {
    if (!validRoute(next) || next.join() === route.join()) return false;
    undo.push(route);
    if (undo.length > 20) undo.shift();
    route = next.slice();
    return true;
  }
  return {
    get recent() { return recent.slice(); },
    get route() { return route.slice(); },
    get starred() { return starred.slice(); },
    get canUndo() { return undo.length > 0; },
    visit(key) {
      if (!tasks.has(key) && !tabs.has(key)) return;
      recent = [key, ...recent.filter(k => k !== key)].slice(0, 8);
    },
    star(key) {
      if (!tasks.has(key) && !tabs.has(key)) return false;
      if (starred.includes(key)) starred = starred.filter(k => k !== key);
      else starred.push(key);
      return true;
    },
    replace,
    toggle(key) { return replace(route.includes(key) ? route.filter(k => k !== key) : [...route, key]); },
    shift(key, offset) {
      const i = route.indexOf(key), j = i + offset;
      if (i < 0 || ![-1, 1].includes(offset) || j < 0 || j >= route.length) return false;
      const next = route.slice();
      [next[i], next[j]] = [next[j], next[i]];
      return replace(next);
    },
    undo() {
      if (!undo.length) return false;
      route = undo.pop();
      return true;
    },
    progress(rows) {
      const byKey = new Map(rows.map(e => [e.key, e]));
      const items = route.map(k => byKey.get(k)).filter(Boolean);
      const done = items.filter(e => e.state === 'done').length;
      return { items, done, next: items.find(e => e.state !== 'done') ?? null };
    },
  };
}

// Fill around hand-picked stops. Prefer unfinished missions in the same
// story, then modes the player has not seen yet in this itinerary.
export function extend(rows, existing, limit = capacity) {
  if (!validRoute(existing) || !Number.isInteger(limit) || limit < existing.length || limit > capacity) return null;
  const pool = rows.filter(e => tasks.has(e.key));
  const picked = existing.map(key => pool.find(e => e.key === key));
  if (picked.some(e => !e)) return null;
  const used = new Set(existing);
  while (picked.length < limit) {
    const options = pool.filter(e => !used.has(e.key) && e.state !== 'done');
    if (!options.length) break;
    const last = picked.at(-1);
    const score = e => Number(e.state === 'started') * 8 + Number(last?.chapter === e.chapter) * 4 +
      Number(!picked.some(p => p.mode === e.mode)) * 2 + Number(last?.mode !== e.mode);
    const best = options.reduce((a, b) => score(b) > score(a) ? b : a);
    used.add(best.key);
    picked.push(best);
  }
  return picked.map(e => e.key);
}
