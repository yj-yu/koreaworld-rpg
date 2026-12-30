// 고속, 시외버스의 실제 시각표 읽기 (번들 밖, 화면과 three 없이 돈다). 굽기: scripts/bake-tago-coach.mjs
// 원본: 국토교통부 TAGO 고속버스정보, 시외버스정보(공공누리 제1유형)를 하루(index.sample) 조회한 것. 터미널 쌍 234개뿐이고 요일별 차이는 없다.
// public/data/coach-real/index.json: { source, license, release, sample, commit, hash, estimated, method, g: [등급, ...],
//   t: [[서는 곳 이름들(public/bus/coach/index.json), x, z (m), 시도 번호(p의 차례), 표시(FLAG), 터미널 이름, TAGO 이름들], ...],
//   p: [[파일 이름, 시도, 그 시도에서 떠나는 쌍의 수], ...] }
// public/data/coach-real/<시도>.json: { r: [[기점, 종점 (t의 번호), 종류(KINDS), 가장 짧게, 가장 길게 (분), [등급 번호, 어른 요금, ...],
//   [출발 분, ...] (자정 출발은 1440), 출발마다 등급 번호 한 글자씩, 시각이 없는 출발 수, [이 쌍을 끝에서 끝까지 다니는 게임 노선 번호, ...]], ...] }
// 실제인 것: 쌍, 출발 시각, 등급, 어른 요금, 걸리는 시간. 추정인 것: 게임의 어느 노선이 어느 출발을 맡는지(여럿이면 차례로 나눔), 나이 할인(게임 규칙).
// Real express and intercity coach departures between terminal pairs: decoding, next departure, fares, and timetables for game routes.
export const KINDS = ['express', 'intercity'];
/** 서는 곳이 그 터미널이 아니라 가까운 다른 터미널일 때(남원고속버스터미널 → 남원공용버스터미널) */
export const FLAG = { near: 1 };
/** 게임의 노선 종류 → 원본의 종류 */
export const CLASS = { highway: 'express', intercity: 'intercity' };
export const DAY = 1440;
const EST_STOPS = 1, EST_TIMES = 6; // bus-net.js EST: stops 1, runs 2, hours 4

/** index.json → { grades, nodes: [{ i, names, x, z, slug, prov, near, label, tago }], byName: Map(서는 곳 이름 → node), files: [떠나는 쌍이 있는 시도의 파일 이름] } */
export function decodeIndex(j) {
  if (!Array.isArray(j.g) || !j.g.length || j.g.some(g => typeof g !== 'string' || !g) ||
      !Array.isArray(j.t) || !j.t.length || !Array.isArray(j.p)) throw Error('Invalid coach index');
  const files = [], counts = new Map();
  for (const region of j.p) {
    const slug = region[0], count = region[2];
    if (typeof slug !== 'string' || !/^[a-z]+$/.test(slug) || !Number.isInteger(count) || count < 0) throw Error('Invalid coach province');
    if (count) files.push(slug);
    counts.set(slug, count);
  }
  if (!files.length) throw Error('No coach services');
  const byName = new Map(), nodes = new Array(j.t.length);
  for (let i = 0; i < nodes.length; i++) {
    const row = j.t[i], names = row[0], region = j.p[row[3]], tago = row[6];
    if (!Array.isArray(names) || !Array.isArray(tago) || !region) throw Error('Invalid coach terminal');
    const node = nodes[i] = { i, names, x: row[1], z: row[2], slug: region[0], prov: region[1],
      near: !!(row[4] & FLAG.near), label: row[5], tago };
    for (const name of names) byName.set(name, node);
  }
  return { grades: j.g, nodes, byName, files, counts };
}

/** 시도 파일 → [{ from, to, kind, min, max, fares: Map(등급 번호 → 요금), deps: [분], grade: [등급 번호], untimed, rids: [게임 노선 번호] }] */
export function decodeRoutes(file, db, slug) {
  const rows = file.r;
  if (!Array.isArray(rows) || (db && rows.length !== db.counts.get(slug))) throw Error('Incomplete coach schedule');
  const routes = new Array(rows.length);
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i], from = row[0], to = row[1], kind = KINDS[row[2]], min = row[3], max = row[4];
    const prices = row[5], deps = row[6], codes = row[7], rids = row[9];
    if ((db && (db.nodes[from]?.slug !== slug || !db.nodes[to])) || !kind ||
        !Number.isFinite(min) || !Number.isFinite(max) || min < 0 || max < min ||
        !Array.isArray(rids) || !rids.every(Number.isSafeInteger) ||
        !Array.isArray(prices) || !prices.length || !Array.isArray(deps) ||
        typeof codes !== 'string' || deps.length !== codes.length) throw Error('Invalid coach schedule');
    const fares = new Map();
    for (let j = 0; j < prices.length; j += 2) {
      const g = prices[j], n = prices[j+1];
      if ((db && !db.grades[g]) || !Number.isSafeInteger(n) || n < 0) throw Error('Invalid coach fare');
      fares.set(g, n);
    }
    // One digit per departure. Decode in place in the result array and
    // check the matching fare before publishing either index. Fare-only
    // services have an empty departure list and remain valid.
    const grade = new Array(deps.length);
    for (let j = 0; j < deps.length; j++) {
      const m = deps[j], g = codes.charCodeAt(j) - 48;
      if (!Number.isInteger(m) || m < 0 || m > DAY || (j && m < deps[j-1]) ||
          g < 0 || g > 9 || !fares.has(g)) throw Error('Invalid coach departure');
      grade[j] = g;
    }
    routes[i] = { from, to, kind, min, max, fares, deps, grade, untimed: row[8], rids };
  }
  return routes;
}

/** 받은 쌍들에서 찾기: (기점, 종점) → 쌍들(고속과 시외가 둘 다 있을 수 있다) */
export function pairs(routes) {
  const M = new Map();
  for (const r of routes) { const k = r.from * 4096 + r.to; M.has(k) ? M.get(k).push(r) : M.set(k, [r]); }
  return (from, to) => M.get(from * 4096 + to) || [];
}

// decodeRoutes checks ascending clock order. Preserve the first grade at
// tied times, including a midnight listed as both 0 and 1440.
function nextIndex(deps, m) {
  let lo = 0, hi = deps.length;
  if (!hi) return -1;
  if (!m && deps[0] && deps[hi - 1] === DAY) m = DAY;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (deps[mid] < m) lo = mid + 1;
    else hi = mid;
  }
  if (lo === deps.length || (deps[lo] === DAY && !deps[0])) return 0;
  return lo;
}

const minuteOfDay = minute => ((minute % DAY) + DAY) % DAY;

function fareGrade(route, i) {
  if (i >= 0) return route.grade[i];
  let best, price = Infinity;
  for (const [grade, fare] of route.fares) {
    if (fare < price) { best = grade; price = fare; }
  }
  return best;
}

/** 하루의 분 minute 뒤의 첫 출발: { i, at (분, 0 ~ 1439), wait (분), tomorrow }. 막차가 떠났으면 다음 날 첫차.
 *  시각표는 날마다 같다고 보고 돌려 읽는다(자정 출발 1440은 0시의 차). 시각이 없으면 null */
export function nextDeparture(deps, minute) {
  const m = minuteOfDay(minute), i = nextIndex(deps, m);
  if (i < 0) return null;
  const at = deps[i] % DAY;
  return { i, at, wait: minuteOfDay(at - m), tomorrow: at < m };
}

export const clock = m => String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
/** 나이에 따른 몫: 게임의 고속버스 규칙(bus-net.js coachQuote)과 같다. 만 6세 미만 무료, 초등학생 50 %, 중고생은 시외버스만 20 % 할인 */
export const ageShare = (kind, age) => { const a = age == null ? 99 : +age; return a < 6 ? 0 : a <= 12 ? .5 : a <= 18 && kind !== 'express' ? .8 : 1; };

/** 쌍 하나를 지금 시각에서 본 것: { real, kind, first, last, n, untimed, next, wait, tomorrow, grade (이름), fare (어른), night, min, max }
 *  시각이 하나도 없는 쌍은 가장 싼 등급의 요금만 준다(next는 '') */
export function summary(route, minute, grades) {
  const nx = nextDeparture(route.deps, minute), g = fareGrade(route, nx?.i ?? -1), name = grades[g];
  return {
    real: true, kind: route.kind, n: route.deps.length, untimed: route.untimed, first: nx ? clock(route.deps[0]) : '', last: nx ? clock(route.deps.at(-1)) : '',
    next: nx ? clock(nx.at) : '', wait: nx ? nx.wait : -1, tomorrow: !!nx?.tomorrow, grade: name, fare: route.fares.get(g), night: name.startsWith('심야'), min: route.min, max: route.max,
  };
}

/** (기점 이름, 종점 이름)의 쌍. kind(게임의 종류)에 맞는 것을 먼저, 없으면 다른 종류 */
export function findPair(db, find, from, to, kind) {
  const a = db.byName.get(from), b = db.byName.get(to); if (!a || !b) return null;
  const L = find(a.i, b.i);
  return L.find(r => r.kind === CLASS[kind]) || L[0] || null;
}

/** 행선지 목록 [{ name, from, kind, ... }]에 실제 시각표를 붙인다: 쌍이 있으면 { ...place, real: summary, words }.
 *  words에는 TAGO 이름과 실제 터미널 이름을 더해 그 이름으로도 찾게 한다 */
export function tagPlaces(places, db, find, minute) {
  return places.map(p => {
    const r = findPair(db, find, p.from, p.name, p.kind); if (!r) return p;
    const to = db.nodes[r.to];
    return { ...p, real: summary(r, minute, db.grades), words: [p.words, to.label, ...to.tago].filter(Boolean).join(' ') };
  });
}

// bus-service names scheduled trips "route|absolute minute,occurrence".
// The occurrence belongs to the vehicle's share of the timetable. A
// frequent-mode key, an intermediate fare or a stale route has no match.
function boardedIndex(route, run) {
  if (!run.r?.tago || !route.deps.length) return -1;
  const hit = /^coach:(\d+)\|(-?\d+),(\d+)$/.exec(run.key);
  if (!hit || run.r.id !== 'coach:' + hit[1]) return -1;
  const slot = route.rids.indexOf(+hit[1]);
  if (slot < 0) return -1;
  const minute = minuteOfDay(+hit[2]), stride = route.rids.length;
  const first = nextIndex(route.deps, minute);
  const i = first + (slot + stride - first % stride) % stride + stride * Number(hit[3]);
  return i < route.deps.length && route.deps[i] % DAY === minute ? i : -1;
}

/** 탑승편이 확인되면 그 편의 등급을, 그 외에는 다음 출발의 등급을 적용한다. */
export function quote(db, find, from, to, kind, { age = null, min = 720, run } = {}) {
  const r = findPair(db, find, from, to, kind); if (!r) return null;
  const boarded = run ? boardedIndex(r, run) : -1;
  const grade = fareGrade(r, boarded < 0 ? nextIndex(r.deps, minuteOfDay(min)) : boarded);
  const fare = r.fares.get(grade);
  return { n: 100 * Math.round(fare * ageShare(r.kind, age) / 100 + 1e-6), night: db.grades[grade].startsWith('심야'), real: true };
}

/** 노선 k째(m개 가운데)가 맡는 출발: 차례로 하나씩 나눈다 */
export const share = (deps, k, m) => deps.filter((_, i) => i % m === k);
/** 출발 분들 → bus-net.js의 하루 형식 */
export const dayOf = L => (L.length > 3 ? L : L.length === 3 ? [...L, -1] : L.length ? [L[0], L.at(-1), L.length] : [0, 0, 0]);

/** 게임의 고속버스 노선 r(joinCoach의 줄, id 'coach:번호')에 실제 출발을 싣는다. 받은 쌍 가운데 이 노선 번호를 가진 쌍이 있고
 *  두 끝의 이름이 그 쌍의 터미널과 같을 때만(고속버스 노선을 다시 구워 번호가 달라졌으면 싣지 않는다). 실으면 true.
 *  요일별 자료가 없어 토요일과 일요일도 같은 시각으로 다닌다(게임의 고속버스가 원래 그렇다) */
export function applyTimes(r, db, byRid) {
  const hit = byRid.get(+String(r.id).slice(6)); if (!hit) return false;
  const [route, k, m] = hit;
  if (db.byName.get(r.from)?.i !== route.from || db.byName.get(r.to)?.i !== route.to || !route.deps.length) return false;
  r.wd = dayOf(share(route.deps, k, m)); r.sat = r.sun = 0;
  r.est = (r.est & EST_STOPS) | (m > 1 ? EST_TIMES : 0); r.tago = 1;
  return true;
}

/** 받은 쌍들 → Map(게임 노선 번호 → [쌍, 차례, 수]) */
export function ridIndex(routes) {
  const M = new Map();
  for (const r of routes) r.rids.forEach((rid, k) => M.set(rid, [r, k, r.rids.length]));
  return M;
}
