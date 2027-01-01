// 거점의 크기: 소방서, 119안전센터, 경찰서, 지구대마다 차와 지금 근무하는 사람이 몇인지 세고, 나간 만큼 뺀다 (번들 밖, dispatch.js가 만든다).
// 숫자는 거점 자료(seoul-bases.json, data/bases)의 cars, ambulances, people이고 출처와 추정 표시는 data/bases/README.md에 있다.
// 차가 있어도 태울 사람이 모자라면 못 나간다. 돌아온 차는 채비(READY초)를 마쳐야 다시 나가고, 부서지거나 빼앗긴 차는 예비차가 올 때까지(LOST초) 빈다.
// 걸리는 시간은 게임에 맞춰 줄인 추정이다: 실제 구급 출동 한 번은 한 시간 안팎, 소방차는 그 이상 걸린다. 저장하지 않으므로 게임을 다시 열면 모두 제자리에 있다.
//
// Station strength. A unit is one vehicle with its crew, taken from a base and given back:
//   free(base, kind)  how many more of this vehicle can leave now.   total(base, kind)  how many it has. Bases without numbers never run out
//   take(base, kind) -> unit   move(unit, base, kind) -> unit (another base sends it after all)   back(unit, at)  on its way home from at { x, z } or motion, or there already (null). ready: seconds before it can leave again, 0 when it was called off on the way
//   recall(kind, x, z, max) -> unit | null   turn round one that is still driving home near here.   lose(unit)  wrecked or stolen.   first(kind, x, z, max, bases) -> { base, d } | null   nearest base with one to spare
//   show(base) -> { firetruck: [free, total], ..., people: [free, total] }   for tests and the console: __game.traffic.dispatch.strength
const { min, max, hypot, floor } = Math;
/** 한 대에 타는 사람: 펌프차 3(실제 3~4), 구급차 3, 순찰차 2 */
export const CREW = { firetruck: 3, ambulance: 3, police: 2 };
export const READY = 40, LOST = 900, SPEED = 12, LONGEST = 600; // 채비(초), 예비차가 채워지기까지(초), 돌아가는 속도(m/s), 돌아가는 데 치는 가장 긴 시간(초)
const HAS = { firetruck: b => b.kind === 'fire' ? b.cars : 0, ambulance: b => b.ambulances, police: b => b.kind === 'fire' || b.kind === 'hospital' ? 0 : b.cars };

export function createStrength({ near, now }) {
  const units = new Map(); // 거점 -> 나가 있는 차들. 지역 자료를 다시 읽어도 이어지게 이름과 자리로 찾는다
  const key = b => b.kind + b.name + b.x + ',' + b.z;
  function out(b) {
    const k = key(b), L = units.get(k); if (!L) return [];
    const t = now(), keep = L.filter(u => u.until > t); if (keep.length !== L.length) keep.length ? units.set(k, keep) : units.delete(k);
    return keep;
  }
  const total = (b, kind) => HAS[kind]?.(b) ?? Infinity;
  const crewed = L => L.reduce((n, u) => n + (CREW[u.kind] || 0), 0);
  function free(b, kind) {
    const n = total(b, kind); if (!(n > 0) || n === Infinity) return n;
    const L = out(b), cars = n - L.filter(u => u.kind === kind).length, hands = b.people == null ? Infinity : floor((b.people - crewed(L)) / CREW[kind]);
    return max(0, min(cars, L.length ? hands : max(1, hands))); // 모두 있을 때는 적어도 한 대는 나간다
  }
  function take(base, kind) {
    const u = { base, kind, until: Infinity, done: false }, k = key(base); units.set(k, [...out(base), u]); return u;
  }
  function gone(u, sec) { if (u && !u.done) { u.done = true; u.until = now() + sec; } }
  function back(u, at, ready = READY) {
    if (!u) return; const x = at?.x ?? at?.[4], z = at?.z ?? at?.[6];
    const road = x === undefined || u.done ? 0 : min(LONGEST, hypot(x - u.base.x, z - u.base.z) * 1.35 / SPEED);
    if (road) Object.assign(u, { x, z, from: now(), road }); gone(u, ready + road);
  }
  /** 돌아가던 차 가운데 가까이(far m 안) 있는 한 대를 무전으로 다시 부른다. 그때 떨어진 거리는 u.far에 적는다. 없으면 null */
  function recall(kind, x, z, far) {
    const t = now(); let best = null, bd = far;
    for (const L of units.values()) for (const u of L) {
      if (u.kind !== kind || !u.road || u.until <= t || t >= u.from + u.road) continue;
      const k = (t - u.from) / u.road, d = hypot(u.x + (u.base.x - u.x) * k - x, u.z + (u.base.z - u.z) * k - z); if (d < bd) { bd = d; best = u; }
    }
    if (best) Object.assign(best, { until: Infinity, done: false, road: 0, far: bd }); return best;
  }
  function move(u, base, kind) {
    if (u) { const k = key(u.base), L = (units.get(k) || []).filter(q => q !== u); L.length ? units.set(k, L) : units.delete(k); u.done = true; }
    return take(base, kind);
  }
  function first(kind, x, z, far, bases) { for (const [d, base] of near(bases, x, z, far)) if (free(base, kind) > 0) return { base, d }; return null; }
  return {
    free, total, take, move, back, recall, first, lose: u => gone(u, LOST),
    show(b) { const o = {}; for (const kind of Object.keys(CREW)) { const n = total(b, kind); if (n > 0) o[kind] = [free(b, kind), n]; } if (b.people != null) o.people = [max(0, b.people - crewed(out(b))), b.people]; return o; },
    get out() { return [...units.values()].flat().filter(u => u.until > now()); },
  };
}
