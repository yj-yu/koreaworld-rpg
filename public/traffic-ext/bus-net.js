// 실제 버스 노선 자료 (번들 밖). 8 km 타일 public/bus/t_{gx}_{gz}.json을 플레이어 둘레만 받아 노선별로 잇는다.
// 원본은 data/bus/routes/<지역>/<시군>.json, 굽기는 scripts/bake-bus.mjs, 적는 법은 data/bus/README.md
// 타일: { s: [[x, z, tx, tz, 이름], ...] (0.1 m, 방향 0.001, 모르면 0),
//         r: [[노선 id, 번호, 종류, 기점, 종점, 돌아가는 차례, 추정, 평일, 토, 일, 조각], ...] }
//   하루: [첫차 분, 막차 분, 횟수] 또는 [분, 분, 분, 분, ...](4개 이상, 실제 출발 시각. 하루 세 번이면 끝에 -1을 붙인다), 횟수 0은 운행 없음, 0은 자료 없음(평일과 같게 봄)
//   조각: [[첫 정류장의 노선 안 차례, 기점부터 거리(10 m), 정류장 번호...], ...]
//
// Real bus routes near the player, streamed as 8 km tiles and joined by route id.
export const TILE = 8000, KINDS = ['city', 'express', 'metro', 'village', 'rural', 'night', 'airport', 'loop', 'highway', 'intercity'];

// The list fetch can complete between two half-second service ticks. Use the
// latest window immediately, so a rural stop can load in a single tick.
export function createBusTiles(get, changed) {
  const lists = new Map(), tiles = new Map(), positions = new Map();
  const loading = new Map(), retry = new Map();
  let ids = [], left, right, top, bottom, closed = false;
  // Check deadlines on demand with the existing service poll. A hung read
  // can retry at the next poll after 15 s, without one timer per tile.
  const start = () => ({ controller: new AbortController(), until: performance.now() + 15000 });
  const blocked = key => retry.has(key) && performance.now() < retry.get(key);

  async function fetchTile(id, key, slot) {
    try {
      const data = await get(`bus/${id}/t_${slot.gx}_${slot.gz}.json`, { signal: slot.job.controller.signal });
      if (positions.get(key) !== slot) return;
      if (!Array.isArray(data?.s) || !Array.isArray(id === 'coach' ? data.w : data.r)) {
        throw Error('Missing bus route tile');
      }
      tiles.set(key, data);
      retry.delete(key);
      changed();
    } catch {
      if (positions.get(key) !== slot) return;
      tiles.delete(key);
      retry.set(key, performance.now() + 15000);
    } finally {
      slot.job = null;
    }
  }

  function request(id, set) {
    for (let gx = left; gx <= right; gx++) for (let gz = top; gz <= bottom; gz++) {
      const name = gx + '_' + gz;
      if (!set.has(name)) continue;
      const key = id + '/' + name;
      if (tiles.has(key) || blocked(key)) continue;
      const slot = { id, gx, gz, job: start() };
      positions.set(key, slot);
      // Reserve the insertion order used when joining routes across cells.
      tiles.set(key, null);
      fetchTile(id, key, slot);
    }
  }

  async function index(id) {
    const job = start();
    loading.set(id, job);
    try {
      const data = await get(`bus/${id}/index.json`, { signal: job.controller.signal });
      if (loading.get(id) !== job) return;
      const coach = id === 'coach', names = coach ? data?.t : data;
      if (!Array.isArray(names) || (coach && (!Array.isArray(data.r) || !Array.isArray(data.s)))) {
        throw Error('Missing bus route list');
      }
      const set = new Set(names);
      if (coach) set.ix = data;
      lists.set(id, set);
      retry.delete(id);
      // Seoul has a separate per-frame planner and a dense urban fleet.
      // Let its normal service poll start the batch together so successive
      // index completions cannot restart the planner between vehicle ticks.
      // Regional boards can use each tile as soon as its own list arrives.
      if (!ids.includes('seoul') && ids.includes(id)) request(id, set);
    } catch {
      if (loading.get(id) === job) retry.set(id, performance.now() + 15000);
    } finally {
      if (loading.get(id) === job) loading.delete(id);
    }
  }

  function load(regions, x, z, radius) {
    if (closed) return;
    ids = regions;
    const now = performance.now();
    left = Math.floor((x - radius) / TILE);
    right = Math.floor((x + radius) / TILE);
    top = Math.floor((z - radius) / TILE);
    bottom = Math.floor((z + radius) / TILE);
    // Apply the same retention radius to pending, failed and completed tiles.
    // A delayed reply must not restore a cell or block another area's plan.
    for (const [id, job] of loading) {
      if (ids.includes(id) && now < job.until) continue;
      loading.delete(id);
      job.controller.abort();
    }
    for (const [key, slot] of positions) {
      const pending = slot.job;
      if ((!pending || now < pending.until && ids.includes(slot.id)) &&
          Math.hypot((slot.gx + .5) * TILE - x, (slot.gz + .5) * TILE - z) <= TILE * 2.5) continue;
      positions.delete(key);
      pending?.controller.abort();
      retry.delete(key);
      if (tiles.get(key)) changed();
      tiles.delete(key);
    }
    for (const id of ids) {
      if (lists.has(id)) request(id, lists.get(id));
      else if (!loading.has(id) && !blocked(id)) index(id);
    }
  }
  function pendingHere() {
    for (const id of ids) if (loading.has(id)) return true;
    for (const [key, slot] of positions) {
      if (tiles.get(key) === null && slot.gx >= left && slot.gx <= right &&
          slot.gz >= top && slot.gz <= bottom && ids.includes(slot.id)) return true;
    }
    return false;
  }
  function dispose() {
    closed = true;
    for (const job of loading.values()) job.controller.abort();
    for (const slot of positions.values()) slot.job?.controller.abort();
    loading.clear();
    positions.clear();
    lists.clear();
    tiles.clear();
    retry.clear();
  }
  // Look up a single platform only when opening its fare or tapping a card.
  // The stops are in decimetres. Adjacent cells matter at a tile seam.
  function fareAreaAt(stop) {
    if (!Number.isFinite(stop?.x) || !Number.isFinite(stop.z)) return;
    const x = Math.round(stop.x * 10), z = Math.round(stop.z * 10);
    const dx = Math.floor((x - 50) / (10 * TILE)), ex = Math.floor((x + 50) / (10 * TILE));
    const dz = Math.floor((z - 50) / (10 * TILE)), ez = Math.floor((z + 50) / (10 * TILE));
    let near, conflict = false;
    for (const [key, slot] of positions) {
      if (slot.gx < dx || slot.gx > ex || slot.gz < dz || slot.gz > ez ||
          slot.id === 'seoul' || slot.id === 'coach') continue;
      const tile = tiles.get(key);
      if (!Array.isArray(tile?.a)) continue;
      for (const row of tile.s) {
        const a = row[0] - x;
        if (Math.abs(a) > 50) continue;
        const b = row[1] - z, exact = a === 0 && b === 0;
        if (!exact && (!stop.name || stop.name !== row[4] || a * a + b * b > 2500)) continue;
        const code = row[5];
        const area = Number.isInteger(code) && code >= 0 && code < tile.a.length ? tile.a[code] : null;
        if (typeof area !== 'string' || !/^[가-힣]{2}\|[가-힣]+[시군구](?: [가-힣]+구)?$/.test(area)) {
          if (exact) return;
          continue;
        }
        if (exact) return area;
        // Surveyed shelters may be slightly offset. Do not guess at borders.
        if (near && near !== area) conflict = true;
        near = area;
      }
    }
    if (!conflict) return near;
  }
  return { lists, tiles, load, pendingHere, dispose, fareAreaAt };
}
/** 추정 표시: 정류장 순서, 하루 횟수, 첫차와 막차 */
export const EST = { stops: 1, runs: 2, hours: 4 };
// Three entries encode an interval. An explicit three-run schedule
// carries a fourth, negative sentinel which is never a departure.
export function countOf(d) {
  if (!d) return 0;
  if (d.length === 3) return Math.max(0, d[2]);
  return d.length - (d[d.length - 1] < 0 ? 1 : 0);
}

export function minuteAt(d, i) {
  if (d.length !== 3 || !i) return d[i];
  return d[0] + (d[1] - d[0]) * i / (d[2] - 1);
}

/** 그날의 출발 시각(분). 횟수만 있으면 첫차와 막차 사이를 고르게 나눈다 */
export function departures(d) {
  const n = countOf(d);
  if (d && d.length !== 3 && n === d.length) return d;
  return Array.from({ length: n }, (_, i) => minuteAt(d, i));
}
/** 요일(0 일 .. 6 토, 휴일은 0)에 맞는 하루 */
export const dayOf = (r, wd) => (wd === 0 ? r.sun || r.sat || r.wd : wd === 6 ? r.sat || r.wd : r.wd);
// The same stop table serves many routes. Test the packed coordinates
// before decoding, using exactly the planner's strict bounds in metres.
function inReach(points, start, stops, { x, z, reach }) {
  for (let i = start; i < points.length; i++) {
    const s = stops[points[i]];
    if (Math.abs(s[0] / 10 - x) < reach && Math.abs(s[1] / 10 - z) < reach) return true;
  }
  return false;
}

// Select ids first, then join all their fragments in original tile order.
// Distant fragments still determine stop neighbours, termini and ride progress.
// The rider always needs their full route, even between widely spaced stops.
function localIds(tiles, area) {
  const ids = new Set();
  if (area.ride) ids.add(area.ride);
  if (area.reach > 0) for (const t of tiles) for (const row of t.r) {
    if (ids.has(row[0])) continue;
    for (const part of row[10]) if (inReach(part, 2, t.s, area)) {
      ids.add(row[0]);
      break;
    }
  }
  return ids;
}

// Use the same numeric lookup for selection and assembly. A missing key
// is outside the search, null is selected, and a route has its first part.
function selectedCoaches(tiles, area) {
  const ids = new Map();
  if (area.ride?.startsWith('coach:')) ids.set(Number(area.ride.slice(6)), null);
  if (area.reach > 0) for (const t of tiles) for (const [points, on] of t.w) {
    if (!inReach(points, 0, t.s, area)) continue;
    for (let k = 0; k < on.length; k += 3) ids.set(on[k], null);
  }
  return ids;
}

/** 타일들 → Map(노선 id → { id, no, kind, from, to, turn, est, wd, sat, sun, stops: [{ i, d, x, z, tx, tz, name }] 차례대로 }) */
export function joinTiles(tiles, area) {
  // Preselection needs a second pass even when given Map.values().
  if (area && !Array.isArray(tiles)) tiles = Array.from(tiles);
  const ids = area && localIds(tiles, area);
  const R = new Map();
  for (const t of tiles) for (const row of t.r) {
    if (ids && !ids.has(row[0])) continue;
    const [id, no, kind, from, to, turn, est, wd, sat, sun, parts] = row;
    let r = R.get(id);
    if (!r) R.set(id, r = { id, no, kind: KINDS[kind], from, to, turn, est, wd, sat, sun, stops: [] });
    for (const part of parts) {
      if (part.length <= 2) continue;
      r.stops.push({ i: part[0], d: part[1], points: part, table: t.s, order: r.stops.length });
    }
  }
  return expand(R);
}

// A fragment is already in stop order. Sort the short list of fragments
// before expanding it, keeping gaps and each fragment's surveyed origin.
// If sequences overlap, preserve the original source order among ties.
function expand(routes, ix) {
  const skip = ix ? 0 : 2, scale = ix ? 100 : 1000, factor = ix ? 1.02 : 1.25;
  for (const r of routes.values()) {
    const parts = r.stops;
    if (parts.length > 1) parts.sort((a, b) => a.i - b.i);
    let prev = -Infinity, overlap = false, size = 0;
    for (const p of parts) {
      if (p.i < prev) overlap = true;
      prev = p.i + p.points.length - skip;
      size += p.points.length - skip;
    }
    if (overlap) parts.sort((a, b) => a.order - b.order);
    const stops = r.stops = new Array(size);
    let n = 0;
    for (const { i, d, points, table } of parts) {
      let distance = d * 10, px, pz;
      for (let j = skip; j < points.length; j++) {
        const s = table[points[j]], x = s[0] / 10, z = s[1] / 10;
        if (j !== skip) {
          // Survey coordinates are bounded in metres. The squared deltas
          // stay in range even for the longest intercity segment.
          const dx = x - px, dz = z - pz;
          distance += Math.sqrt(dx * dx + dz * dz) * factor;
        }
        const tx = s[2] / scale, tz = s[3] / scale;
        if (ix) {
          const via = s[4] === undefined;
          stops[n++] = { i: i + j, d: distance, x, z, tx, tz, name: via ? '' : ix.s[s[4]][0], via: via ? 1 : 0 };
        } else {
          stops[n++] = { i: i + (j - skip), d: distance, x, z, tx, tz, name: s[4] };
        }
        px = x;
        pz = z;
      }
    }
    if (overlap) stops.sort((a, b) => a.i - b.i);
  }
  return routes;
}

// ---- 고속버스, 시외버스, 공항버스 (public/bus/coach, 굽기는 scripts/bake-coach.mjs) ----
// 노선이 수백 km라 이름과 시간은 노선 목록(index.json) 하나에 두고 타일에는 지나는 점만 둔다.
// index.json: { t: [타일 이름, ...], s: [[이름, x, z], ...] (터미널과 정류장, m),
//               r: [[번호, 종류, 정류장 번호들, 추정, 하루, 길이 km], ...] }
// 타일: { s: [[x, z, tx, tz, 정류장 번호], ...] (0.1 m, 방향 0.01, 번호가 없으면 서지 않고 지나는 점),
//         w: [[[점, ...], [노선 x 2 + 돌아오는 길이면 1, 첫 점의 노선 안 차례, 기점부터 거리(10 m), ...]], ...] } 같은 길을 지나는 노선을 한데 묶는다
/** 고속버스 차량으로 다니는 노선 종류 */
export const COACH = new Set(['highway', 'intercity', 'airport']);
/** 행선지 이름에서 터미널이라는 말을 뗀다: 강릉고속버스터미널 → 강릉 */
export const shortStop = s => s.replace(/(?:고속|시외|종합|공용|공영|여객|합동|버스|자동차)+(?:터미널|정류장|정류소)$/, '').trim() || s;
/** 타일들 → joinTiles와 같은 Map. 지나는 점은 via: 1 */
export function joinCoach(ix, tiles, area) {
  if (area && !Array.isArray(tiles)) tiles = Array.from(tiles);
  const ids = area && selectedCoaches(tiles, area);
  const R = new Map();
  for (const t of tiles) for (const [P, on] of t.w) for (let k = 0; k < on.length; k += 3) {
    const run = on[k];
    const key = ids ? run : 'coach:' + run;
    let r = (ids || R).get(key);
    if (ids && r === undefined) continue;
    if (!r) {
      const id = ids ? 'coach:' + run : key;
      const [no, kind, S, est, wd, km] = ix.r[run >> 1];
      const L = run & 1 ? S.slice().reverse() : S, to = ix.s[L[L.length - 1]][0];
      R.set(id, r = { id, no: no || shortStop(to) + ' 방면', kind: KINDS[kind], from: ix.s[L[0]][0], to, turn: 0, est, wd, sat: 0, sun: 0, km, calls: L, coach: 1, stops: [] });
      if (ids) ids.set(run, r);
    }
    r.stops.push({ i: on[k + 1], d: on[k + 2], points: P, table: t.s, order: r.stops.length });
  }
  return expand(R, ix);
}

// A coach route contains the whole ordered call list, but only local
// stops and road waypoints. Advance by named calls, never by waypoint
// distance alone. Distances in the index are estimates, not stop events.
function nextCoachCall(run, ix) {
  const { calls, stops } = run.r;
  const first = run.nextCall ?? 0;
  for (let j = stops.length - 1; j >= 0; j--) {
    const s = stops[j];
    if (s.via || !(s.d <= run.d + 30)) continue;
    // Names are unique within one published direction, not nationwide.
    for (let i = first; i < calls.length; i++) {
      if (ix.s[calls[i]][0] === s.name) return i + 1;
    }
    break;
  }
  return first;
}

// A rebuild can erase every named stop behind the bus. Remember just
// the next call on this trip before releasing the old stop objects.
export function replaceRideRoute(run, route, ix) {
  if (!route) return;
  if (ix && route.calls && run.r?.calls && route.id === run.r.id)
    run.nextCall = nextCoachCall(run, ix);
  else delete run.nextCall;
  run.r = route;
}

// Opposite platforms and service area pairs share a name. In the shipped
// coach index these are <= 1.11 km apart, distinct towns >= 6.39 km.
// Compare only after the caller has matched the name.
export function atCoachPoint(point, x, z) {
  if (!point) return true;
  const dx = point.x - x, dz = point.z - z;
  return dx * dx + dz * dz <= 2000 ** 2;
}

// Scale the ordered passenger calls to the route's published game length.
// The picker reuses one scratch list across all services at this stop.
// A live bus still measures remaining travel from its current odometer.
export function coachCallScale(r, ix, out, first) {
  let d = 0, previous;
  for (let i = 0; i < r.calls.length; i++) {
    const s = ix.s[r.calls[i]];
    if (previous) d += Math.hypot(s[1] - previous[1], s[2] - previous[2]);
    if (first === undefined) out[i] = d;
    else if (i >= first) out[i - first] = { name: s[0], x: s[1], z: s[2], km: d };
    previous = s;
  }
  return r.km * 1000 / Math.max(1, d);
}

export function remainingCoachCalls(run, ix) {
  const first = nextCoachCall(run, ix), out = new Array(run.r.calls.length - first);
  const factor = coachCallScale(run.r, ix, out, first);
  for (const s of out) s.km = Math.max(0, Math.round((s.km * factor - run.d) / 1000));
  return out;
}

/** 어른 낮 요금(원, 추정): 고속은 우등, 시외는 일반 좌석 기준이고 실제 요금은 노선마다 다르다.
 *  2026-10-01 9 % 오른 뒤의 알려진 요금에 맞춘 식이다 (tests/coach-fare.mjs에 구간마다 견줌).
 *  고속: 200 km까지 km당 120원, 넘는 몫은 100원. 시외: 2,100원 + km당 88원. 공항버스는 새 자료를 못 찾아 예전 어림 그대로 */
export const coachFare = (kind, km) => 100 * Math.round((kind === 'highway' ? Math.max(5000, 120 * Math.min(km, 200) + 100 * Math.max(0, km - 200)) : kind === 'airport' ? 9000 + 90 * km : 2100 + 88 * km) / 100);
/** 나이와 떠나는 시각까지 넣은 요금 { n, night }. age 모르면(깃들지 않은 나) 어른, min 하루의 분(버스 시계)
 *  심야 할증: 22시 ~ 04시에 떠나는 고속, 시외버스 20 % (국토교통부 2024-02 조정안의 상한. 2026-10 광주 서울 우등 33,500원, 심야 우등 40,200원)
 *  할인: 만 6세 미만 무료, 초등학생(6 ~ 12) 50 %, 중고생(13 ~ 18)은 시외 20 %, 우등 고속은 원칙적으로 없음. 어르신 할인은 없다
 *  단순화: 첫 정류장이 아니라 타는 정류장의 시각으로 보고, 공항버스는 심야 할증을 넣지 않고 나이 할인은 시외버스와 같게 둔다
 *  base: 어림셈 대신 쓸 어른 낮 요금(원). 공항공사가 실은 요금을 아는 행선지에서 넣는다(airport-bus-core.js) */
export function coachQuote(kind, km, { age = null, min = 720, base = 0 } = {}) {
  const m = ((min % 1440) + 1440) % 1440, night = kind !== 'airport' && (m >= 1320 || m < 240), a = age == null ? 99 : +age;
  const k = a < 6 ? 0 : a <= 12 ? .5 : a <= 18 && kind !== 'highway' ? .8 : 1, day = base || coachFare(kind, km);
  return { n: 100 * Math.round(day * (night ? 1.2 : 1) * k / 100 + 1e-6), night };
}

// The module is independent of a particular stop. A slow import only needs
// one continuation, even if several visits start and end before it arrives.
// Keep the promise callbacks outside the caller's scope so clear() can drop
// the last reference to the traffic service or the boarding UI.
function observeCoachModule(promise, job) {
  promise.then(module => {
    job.done = true;
    const listener = job.listener;
    job.listener = null;
    listener?.accept(module);
  }, () => {
    const listener = job.listener;
    job.listener = null;
    if (job.cooldown) job.retryAt = performance.now() + 15000;
    job.done = true;
    listener?.retry?.();
  });
}

export function coachImport(load, accept, retry) {
  const listener = { accept, retry };
  let job;
  return {
    request() {
      if (job && !job.done) {
        job.listener = listener;
        return;
      }
      if (job?.retryAt && job.retryAt > performance.now()) return;
      job = { listener, done: false, retryAt: 0, cooldown: !retry };
      observeCoachModule(load(), job);
    },
    clear() {
      if (job) job.listener = null;
    },
  };
}
