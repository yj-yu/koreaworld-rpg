// 긴급 출동 공용 부분 (번들 밖 모듈, src/traffic/index.js가 화면이 있을 때 부른다): 구급차와 소방차를 신고 자리로 보내고, 세우고, 다시 떠나보낸다.
// 차는 길거리 교통의 구급차, 소방차 자리(traffic-meta agentSpec)를 그대로 쓴다. 갈 길은 버스 부르기(bus-boarding.js)처럼 ag.way에 적는다.
// 무엇을 하러 가는지는 이 파일이 모른다: 구급은 ambulance.js, 화재는 자기 모듈이 call()로 부르고 도착 뒤의 일을 맡는다.
// 서울에서는 실제 소방서와 119안전센터, 응급실 병원, 경찰서(data/seoul-bases.json)에서 길로 가장 가까운 곳이 맡고, 일이 끝나면 거기로 돌아간다.
// 거점마다 차와 근무 인원에 한도가 있다(strength.js): 나간 차는 돌아와 채비를 마칠 때까지 빠져 있고, 빈 거점은 건너뛰고 다음으로 가까운 남는 곳에서 보낸다.
// 게임적 단순화: 실제 현장 도착은 7~10분쯤이다. 여기서는 플레이어에게서 먼 구간을 최대 AWAY초로 줄이고(run.away), 마지막 몇백 m만 실제로 달려 1분 안팎에 온다.
//
// Shared emergency dispatch. One call sends one vehicle:
//   const run = traffic.dispatch.call({ kind, x, z, y, along, min, reach, onStop, onEnd });   // null: see dispatch.why
//     kind    a key of KINDS: 'ambulance' | 'firetruck' | 'police' | 'policecoach' | 'tow' | 'taxi'.   from: other kind of base than KINDS says ('fire', 'hospital', 'police', 'box')
//     along   where the vehicle stops, metres along its road from the place: -6 = 6 m past it (rear towards it), 15 = 15 m short of it
//     min     never stop closer than this (m), default 0.   reach: how far the road may be from the place (m), default 90
//     wide    when no road there leads to the station: stop on a bigger road up to this far away (m), default 240
//     lane    (edge, s) => lane number to stop in, 0 at the middle of the road. Without it the vehicle pulls over to the kerb
//     side    (edge, s) => false where it must not stop, such as the other side of the road
//     ok      (edge, s, x, z, tx, tz) => false for a spot it must not stop at. Asked for every spot, so another one on the same road is taken instead
//     onStop(run)       it has stopped: put the crew out
//     early   true: with no room at the kerb the crew gets out at once (onStop) and the vehicle still looks for a place for a while (run.tuck, kerb.js).
//             Call run.settle() before anything is taken out of it: true once it stands for good
//     onEnd(run, why)   the call is over: 'done' (after release), 'far' (player left), 'gone' (vehicle taken, wrecked or replaced),
//                       'stuck' (could not get through), 'cancel'. Take away crew and tools here. Called exactly once.
//   run.state  'drive' | 'there' | 'haul' | 'end'.   run.ag: the traffic vehicle (ag.motion).   run.left: metres still to drive
//   run.place(side, ahead) -> [x, z]   a spot by the vehicle in its own axes: side > 0 is its left (road side), ahead from its middle
//   run.aim(x, z)      the place moved. A new stop is only worked out while it is still driving
//   run.cap = 8        never faster than this (m/s) while driving, null: no limit. For two vehicles that stay together (custody-ambulance.js)
//   run.walk = 60       stuck in standing traffic this near the place (m, straight): stop there, the crew walks the rest
//   run.quiet = true   lights on, siren off (set by itself on arrival)
//   run.base   { kind, name, x, z, grade, cars, ambulances, people } the station it comes from and goes back to, or null (no station of that kind on file, tow trucks)
//   run.away   true while it is still too far to be seen: run.ag is reserved but not on the road, so leave run.ag.motion and run.place() alone. run.left is right
//   run.goTo({ x, z }, { along, reach, siren, ok, onStop(run), onFail(run, why) })   while 'there': drive on, any distance, the player may be aboard.
//                      rush: no siren, but the same driving at a higher speed: a taxi in a hurry (ag.wild, rush.js)
//                      onward: stop soon, on the road ahead of it ({ x, z } is then only a hint)
//                      onFail leaves it standing ('there') where it got to
//   run.release({ siren, home })   everybody is aboard again: it drives back to run.base (home: false: just off, home: another base: there instead, such as the hospital with a patient), siren: true with lights and siren
//   run.haul()         while 'there': it drives off along the traffic but stays yours (state 'haul', a towed car behind it) until release()
//   run.cancel()       call it off
// dispatch.adopt(ag, { x, z, along, min, reach, siren, onStop, onEnd })   the same for a vehicle already on the road that call() did not send -> run (never ends as 'far')
// dispatch.post({ kind, e, s, lane, onEnd })   a vehicle that has been standing there all along, lights on and siren off -> run ('there') | null, try again later
// dispatch.strength   how many vehicles and people every station has left (strength.js)
// dispatch.bases(kind), dispatch.nearest(kind, x, z, max) -> base with d (m, straight) | null.   kind 'fire' | 'hospital' | 'police' | 'box' (police boxes). Empty where no file has rows
// dispatch.eta(kind, x, z)   seconds the nearest free vehicle would really need to get there (the game shortens the far part), Infinity: none can, null: stations not known here
// dispatch.island(x, z)   true on an island no road leads to
// dispatch.front(base) -> [[e, s, d], ...]   the road spots nearest to a station (d m away), both directions
// dispatch.startAt(kind, x, z, { max, len }) -> { e, s, x, z, base } | null   a free road spot out of sight at the nearest station, for spawnAgent's at = [e, s]
// dispatch.why after a null: 'busy' (all vehicles out), 'road' (no road near the place, or none leads there), 'wait' (try again in a few seconds)
import { createBases, nearbyBases } from './bases.js';
import { createStrength } from './strength.js';
import { createBypass } from './bypass.js';
import { createKerb } from './kerb.js';
import { createTurns } from './turn-round.js';
import { arrival } from './air-rules.js';
const { min, max, abs, hypot, floor } = Math;
/** 차 종류마다: 길이(m), 사이렌, 길이 막혔다고 보는 시간(초), 거점 종류 */
export const KINDS = {
  ambulance: { len: 5.5, siren: true, still: 45, base: ['fire', 'hospital'] }, // 119 구급차는 실제로 119안전센터에 있다. 응급실 병원이 더 가까우면 병원 구급차
  firetruck: { len: 8.5, siren: true, still: 45, base: 'fire' },
  police: { len: 5, siren: true, still: 45, base: ['police', 'box'] }, // 순찰차는 대부분 지구대와 파출소에 있다
  policecoach: { len: 12, siren: true, still: 45, base: 'police', broad: true }, // 경찰 기동대 버스(riot-bus.js). 실제로는 시도경찰청 기동대에서 온다. 여기서는 경찰서에서 나온다(단순화). broad: 길어서 골목으로는 다니지 않는다
  tow: { len: 8, siren: true, still: 130, base: null },
  taxi: { len: 4.95, siren: false, still: 130, base: null, calm: true }, // calm: 신호나 밀린 줄에 서 있는 것을 도착으로 치지 않는다
};
export const LIMIT = 100;         // 한꺼번에 나와 있는 출동 차. 종류마다의 수는 traffic-meta dispatchFleet, 거점마다의 수는 strength.js
const ROOM = 4.5;                 // 먼저 가는 차가 설 자리와 띄우는 사이(m)
const SPAN = 1500;                // 거슬러 올라가 출발 자리를 찾는 길이(m)
const SEND = [170, 620], FROM = 260; // 거점이 없을 때 출발 자리까지 길 따라(m), 가장 좋은 거리
const LOST = 700;                 // 플레이어가 현장에서 이만큼 멀어지면 끝낸다(m)
const LONG = 16000;               // 거점이나 병원까지 찾아보는 길이(m)
const UTURN = 150;                // 긴 길에서 유턴 한 번을 몇 m로 치나
const SLICE = 1.6;                // 긴 길 찾기에 한 프레임에 쓰는 시간(ms)
const AWAY = 22, CRUISE = 18;     // 플레이어에게서 먼 구간을 줄이는 한도(초), 그 구간의 속도(m/s)
const SIGHT = 800;                // 거점이 플레이어에게서 이 안이면(m) 실제로 거점에서 나온다
const TURN = 13;                  // 차고 앞에서 길로 꺾어 나오고 들어가는 데 길 따라 쓰는 길이(m)
const YARD = 48;                  // 거점 건물이 길에서 이 안이면(m) 건물 앞에서 나오고 들어간다
const LEGS = 90;                  // 멀리 갈 때 나눠 달리는 토막 수의 끝
const INLAND = 1500;              // 받아 둔 길의 끝이 아니라 안쪽 길에서 멈추는 것을 몇 m로 치나
const RIDE = 100;                 // 사람을 태우고 멀리 가는 차가 길이 막힌 것으로 보는 시간(초)
const KERB = 1.2;                 // 손님을 태우고 내리는 차가 길가에서 이보다(m) 떨어져 있으면 아직 도착이 아니다
const CIRCLE = 480;               // 태우고 가는 차가 이만큼(초) 목적지에 100 m도 가까워지지 못하면 그만 달린다
export const HAUL = 22;          // 사고 차를 싣고 가는 견인차의 빠르기 끝 (m/s, 추정)
const NEARLY = [[5, 28], [14, 75]]; // 막힌 지 이만큼(초) 됐고 이만큼(m) 가까우면 거기서 내린다
const BESIDE = [8, 24];           // 설 자리로 가는 길을 바로 그 사고 차가 막았다: 이만큼(초) 섰고 신고 자리가 이만큼(m) 안에 보이면 거기서 내린다
const JAM = 18;                   // 안 보이는 데서 이만큼(초) 막히면 막힌 줄 앞에서 이어 온다
const DETOUR = 1800;             // 차를 돌려 다른 길로 갈 때 이보다(m) 멀면 돌리지 않는다: 그새 다른 차가 온다
const HOLD = 1e6;
// 서울 밖은 둘레 1.2 km의 길만 있고 900 m쯤마다 다시 만들어진다(src/traffic/index.js). 먼 거점으로는 지금 있는 길 가운데 거기에 가장 가까워지는 데까지 가고, 길이 바뀔 때마다 이어 간다
const REACH = [12000, 60000];     // 거점을 찾는 거리(m): 서울, 서울 밖
const STAGE = 25;                 // 토막 끝이 이만큼(m) 남으면 다음 토막을 찾는다
const WAYS = 1200;                // 교통이 길을 받아 오는 거리(m, src/traffic/index.js roadWaysAround)
const KEEP = 400;                 // 고른 토막 끝을 바꾸려면 이만큼(m)은 나아야 한다
const RIM = 800;                  // 길을 받은 자리에서 이만큼(m) 넘게 떨어진 막다른 끝은 받아 둔 길의 끝이다(칸을 물어볼 수 없을 때)
const HURRY = 4, HELD = 20;        // 우선신호: 건너편 녹색을 몇 배 더 빨리 넘기나, 이쪽 녹색을 붙잡는 한도(초)
const GO = 0, GO_LEFT = .25;        // src/traffic/signals.js SIGNAL_VEH

// 작은 이진 힙: [비용, 값]
function heap() {
  // A road can enter the queue more than once before it is visited.
  // Move slots, without allocating a pair per insertion or per swap.
  const costs = [], roads = [];
  return {
    get size() { return costs.length; },
    get cost() { return costs[0]; },
    push(c, road) {
      let i = costs.length;
      while (i) {
        const p = (i - 1) >> 1;
        if (costs[p] <= c) break;
        costs[i] = costs[p]; roads[i] = roads[p]; i = p;
      }
      costs[i] = c; roads[i] = road;
    },
    pop() {
      const first = roads[0], last = roads.pop(), cost = costs.pop();
      if (roads.length) {
        let i = 0;
        for (;;) {
          let child = 2 * i + 1;
          if (child >= costs.length) break;
          // Keep the left child on ties to preserve equal-cost routes.
          if (child + 1 < costs.length && costs[child + 1] < costs[child]) child++;
          if (cost <= costs[child]) break;
          costs[i] = costs[child]; roads[i] = roads[child]; i = child;
        }
        costs[i] = cost; roads[i] = last;
      }
      return first;
    },
  };
}

/** 길마다 끝나는 교차로 -> 길들. 여러 번에 나눠 만든다 */
function* incoming(edges, same) {
  const into = new Map(); let n = 0;
  for (const a of edges) { if (!(++n & 2047)) yield; if (a.dead || !same(a)) continue; const L = into.get(a.v); if (L) L.push(a); else into.set(a.v, [a]); }
  return into;
}
/** 길 e의 s m 자리로 이어지는 길을 가까운 것부터 거꾸로 훑는다: Map(길 -> { n 다음 길, d 이 길 끝에서 그 자리까지 m }). goal(길, 남은 m)이 참이면 거기서 멈춘다.
 *  uturn: 유턴 한 번을 몇 m로 치나(0이면 유턴하지 않는다). 사이렌을 켠 차는 교차로에서 돌 수 있다 */
export function* searchTo(e, s, into, banned, span = SPAN, goal = null, uturn = 0) {
  const tree = new Map(), best = new Map(), Q = heap(); let n = 0;
  Q.push(0, e);
  while (Q.size) {
    const c = Q.cost, t = Q.pop(), here = tree.get(t);
    if (here && c > best.get(t)) continue;
    if (here && goal?.(t, here.d)) return { tree, end: t };
    if (!(++n & 63)) yield;
    const d = here ? here.d + t.L : s;
    if (d > span) continue;
    for (const a of into.get(t.u) || []) {
      if (a === e || a === t || a.dead || a.cf || banned?.(a, t)) continue;
      const back = a.u === t.v, dot = a.dx1 * t.dx0 + a.dz1 * t.dz0;
      if (back ? !uturn : dot < -.6 || a.laneRoutes && !a.laneRoutes.some(r => r?.includes(t.ly?.of || t))) continue;
      const w = c + (here ? t.L : s) + (back ? uturn : dot < .8 ? 40 : 0);
      if (w >= (best.get(a) ?? Infinity)) continue;
      best.set(a, w); tree.set(a, { n: t, d }); Q.push(w, a);
    }
  }
  return { tree, end: null };
}
const whole = it => { for (;;) { const r = it.next(); if (r.done) return r.value; } };
/** 한 번에 끝까지: 가까운 길만 */
export const routesTo = (e, s, edges, banned) => whole(searchTo(e, s, whole(incoming(edges, () => true)), banned)).tree;

/** 신고 자리 둘레에서 차가 설 [길, s, 벌점] 후보를 좋은 것부터 */
export function stopsNear(p, edges, sample, { along = 0, min: gap = 0, reach = 90, len = 5.5, ok = null } = {}) {
  const out = [], at = [0, 0, 0, 0];
  for (const e of edges) {
    if (e.dead || e.cf || e.ys || e.ring || e.L < len + 8 || e.ly && (e.ly.k || e.ly.free < 2.9)) continue; // 골목(alleys.js)의 어귀 토막과 막힌 골목에는 서지 않는다
    // A taxi turning onto a wide road can't reach the kerb in the first
    // car length. Allow for the turn and a diagonal approach. Keep a short
    // approach available if it is the only place in range or allowed by ok.
    const approach = p.kind === 'taxi' && !p.lane && e.w >= 10 ? min(e.L * .4, 12 + e.w * .6) : 0;
    let bs = 0, bc = Infinity, fallback = 0, alternate = Infinity;
    for (let s = len / 2 + 2; s <= e.L - len / 2 - 3; s += 2) {
      at[0] = s; sample(e, at, at);
      const off = max(0, (e.w || 6) / 2 - 1.4), x = at[0] - at[3] * off, z = at[1] + at[2] * off, dx = p.x - x, dz = p.z - z;
      const d = hypot(dx, dz);
      if (d > reach + abs(along)) { s += 2 * floor((d - reach - abs(along)) / 2.1); continue; } // 그만큼은 가야 닿을 수 있다
      const f = dx * at[2] + dz * at[3], r = abs(dz * at[2] - dx * at[3]);
      // 앞뒤로 어긋난 만큼, 옆으로 떨어진 만큼(건너편 차로는 길을 건너야 하므로 더), 너무 가까우면 크게
      const c = abs(f - along) + r + (dz * at[2] - dx * at[3] < -2 ? 3 : 0) + max(0, gap - d) * 25 + (e.c === 0 && e.kr ? 60 : 0)
        + (e.ly || e.kr ? 0 : max(0, 45 - e.L) * .25 + (e.el >= 0 && e.L - s - len / 2 < (e.sr ?? 12) ? 8 : 0)); // 교차로에 낀 짧은 길과 정지선 너머에 서면 네 방향이 다 막힌다. 대원이 훨씬 멀리 걸을 만큼은 아니다
      if (s < approach) {
        if (c < alternate && c < reach + 40 && (!ok || ok(e, s, x, z, at[2], at[3]))) { alternate = c; fallback = s; }
      } else if (c < bc && (!ok || c < reach + 40 && ok(e, s, x, z, at[2], at[3]))) { bc = c; bs = s; }
    }
    if (bc < reach + 40) out.push([e, bs, bc]);
    else if (fallback) out.push([e, fallback, alternate]);
  }
  return out.sort((a, b) => a[2] - b[2]);
}

export function createDispatch(c) {
  const { st, agents } = c, P = st.pos, runs = [], homes = [];
  const stats = { calls: 0, arrived: 0, done: 0, ended: {}, refused: {} };
  let bases = null, why = '', clock = 0, toldAt = -99;
  const turns = createTurns(c);                           // 유턴: 보통 차와 긴급차가 함께 쓴다
  const by = createBypass(c, run => turnBack(run));       // 막히면 반대 차로나 인도로 돌아 나간다
  const kerb = createKerb(c, by);                          // 서기 직전에 길가로 붙는다
  const G = () => globalThis.__game;
  const around = (x, z, r) => { const L = [], seen = new Set(); (c.nearAll || c.eachNear)(x, z, e => { if (!e.dead && !seen.has(e)) { seen.add(e); L.push(e); } }, r); return L; };
  const at = (e, s) => { const o = [s, 0, 0, 0]; c.sample(e, o, o); return o; };
  const no = w => { why = w; stats.refused[w] = (stats.refused[w] || 0) + 1; return null; };
  // ---- 거점: 서울은 seoul-bases.json, 다른 지역은 그 둘레에 갔을 때 data/bases/<지역>.json (bases.js) ----
  let DB = null, isles = [], into = null, intoN = 0, intoAt = 0;
  const fronts = new Map();
  if (typeof document !== 'undefined' && document.baseURI) Promise.resolve().then(() => fetch(c.asset ? c.asset('data/seoul-bases.json') : new URL('data/seoul-bases.json', document.baseURI))).then(r => r?.ok ? r.json() : null).then(j => { if (j) setBases(j); }).catch(() => {});
  function setBases(j, region = 'seoul') {
    DB ||= {}; isles = [...isles.filter(q => q.region !== region), ...(j.islands || []).map(box => ({ region, box }))]; for (const kind of ['fire', 'hospital', 'police', 'box']) DB[kind] = [...(DB[kind] || []).filter(b => b.region !== region), ...(j[kind] || []).map(([name, x, z, grade, cars, ambulances, people]) => ({ kind, name, x, z, grade, cars, ambulances, people, region }))];
  }
  let regions = null, regionT = 0;
  function lookAround(px, pz, now = false) {
    const O = G()?.manifest?.origin; if (!O || !c.asset || !now && clock < regionT && clock >= regionT - 3) return; regionT = clock + 2;
    regions ||= createBases({ origin: O, get: p => fetch(c.asset(p)).then(r => { if (r.ok) return r.json(); throw Error(p); }), onLoad: (id, j) => { if (!c.closed()) setBases(j, id); } });
    regions.near(px, pz);
  }
  /** 길로 이어지지 않은 섬(자료의 islands 상자). 뭍은 undefined: 섬과 뭍 사이로는 차를 보내지 않는다 */
  const isle = (x, z) => isles.find(({ box: [a, b, d, e] }) => x > a && x < d && z > b && z < e);
  const basesNear = (kind, x, z, max = Infinity, limit, available) =>
    nearbyBases(DB, kind, x, z, max, isle, limit, available);
  const force = createStrength({ near: basesNear, now: () => clock });
  /** 신고 자리에서 가까운 거점들 가운데 이 차를 보낼 수 있는 곳들. 모두 나갔으면 그래도 가까운 곳(관할 밖 지원 차, 추정) */
  function able(kind, L, n = 5) { const has = L.filter(([, b]) => force.free(b, kind) > 0).slice(0, n); return (has.length ? has : L.filter(([, b]) => force.total(b, kind) > 0).slice(0, n)).map(b => b[1]); }
  const nearest = (kind, x, z, max) => { const n = basesNear(kind, x, z, max, 1)[0]; return n ? { ...n[1], d: n[0] } : null; };
  // 거점 앞 길: 가장 가까운 차도(양쪽 방향)의 [길, s, 거리]. 건물이 길에서 떨어져 있으면 가장 가까운 큰길이다
  function front(b, len = 6, kr = null) { // kr: 서울 길(false)이나 지방 길(true)만
    const k = b.x + ',' + b.z + ',' + (len > 7) + ',' + kr, was = fronts.get(k); if (was && was.every(f => !f[0].dead)) return was;
    let out = [];
    for (const r of [1, 2, 3]) {
      for (const e of around(b.x, b.z, r)) {
        if (kr != null && !!e.kr !== kr || e.ly || e.cf || e.ys || e.ring || e.L < len + 8) continue;
        let bs = 0, bd = Infinity;
        for (let s = len / 2 + 3; s <= e.L - len / 2 - 4; s += 3) { const q = at(e, s), d = hypot(q[0] - b.x, q[1] - b.z); if (d < bd) { bd = d; bs = s; } else s += 3 * floor((d - bd) / 3.1); }
        if (bd < 520) out.push([e, bs, bd]);
      }
      if (out.length) break;
    }
    out.sort((x, y) => x[2] - y[2]);
    // 가까운 차도, 그리고 중앙분리대 건너편 차도: 소방서 앞은 중앙선이 끊겨 있어 어느 쪽으로든 나간다
    const o = out[0], t = o && at(o[0], o[1]), over = o && out.find(f => { const q = at(f[0], f[1]); return f[2] < min(YARD - 4, o[2] + 34) && q[2] * t[2] + q[3] * t[3] < -.8; });
    out = out.filter(f => f[2] < o[2] + 14).slice(0, 4); if (over && !out.includes(over)) out.push(over);
    if (out.length) fronts.set(k, out);
    return out;
  }
  // ---- 예비 차(c.aid): 부를 때만 교통에 들어오고, 돌아가 사라지면 나간다. 쉬는 동안은 아무 일도 하지 않는다 ----
  const aid = c.aid || [], lent = [];
  function reinforce(kind) { const i = aid.findIndex(a => a.kind === kind); if (i < 0) return null; const [a] = aid.splice(i, 1); agents.push(a); lent.push(a); return a; }
  function stand_down() { for (let i = lent.length - 1; i >= 0; i--) { const a = lent[i]; if (a.active || a.em || a.home || a.yard || a.skid || a.towed || a === c.rider()) continue; lent.splice(i, 1); agents.splice(agents.lastIndexOf(a), 1); a.condition = undefined; a.sr = false; aid.push(a); } }
  const has = kind => agents.some(a => a.kind === kind && usable(a)) || aid.some(a => a.kind === kind);
  /** 먼저 부른 같은 일의 차가 서 있거나 설 자리인가: 여러 대가 오면 줄지어 선다 */
  function booked(o, e, s) {
    const len = KINDS[o.kind]?.len ?? 5.5;
    for (const r of runs) { if (r.o === o || r.o.lane || r.o.far || !r.plan || r.plan.stage) continue; const on = r.state === 'there' ? r.ag.edge : r.plan.e; if (on === e && abs((r.state === 'there' ? r.ag.motion[0] : r.plan.s) - s) < (len + (r.ag.len || len)) / 2 + ROOM) return true; }
    return false;
  }
  const calm = (x, z) => hypot(x - P.x, z - P.z) > 90 && c.unseen(x, z, P.x, P.z);
  const vacant = (x, z, r = 11) => !agents.some(a => a.active && abs(a.motion[4] - x) < r && abs(a.motion[6] - z) < r);
  function startAt(kind, x, z, { max: far = 900, len = 5 } = {}) {
    for (const [, b] of basesNear(kind, x, z, far, 3)) for (const [e, s] of front(b)) for (const k of [0, 12, -12, 24, -24, 40, -40]) {
      const q = s + k; if (q < len || q > e.L - len - 2) continue;
      const [ax, az] = at(e, q); if (calm(ax, az) && vacant(ax, az)) return { e, s: q, x: ax, z: az, base: b };
    }
    return null;
  }

  // ---- 긴 길 찾기: 여러 프레임에 나눠 ----
  function* route(e, s, goal, ban = null, broad = false) {
    const list = c.edges?.() || around(P.x, P.z, 8), lanes = c.alleys;
    if (!into || into.ly !== lanes?.ver || intoN !== list.length || clock - intoAt > 40 || into.kr !== !!e.kr || into.last !== list[list.length - 1]) { const kr = !!e.kr, ly = lanes?.ver, m = yield* incoming(lanes ? both(list, lanes.list) : list, a => !!a.kr === kr); m.ly = ly; m.kr = kr; m.last = list[list.length - 1]; into = m; intoN = list.length; intoAt = clock; }
    return yield* searchTo(e, s, into, ban || broad ? (a, t) => a === ban || broad && !!a.ly || c.banned?.(a, t) : c.banned, LONG, goal, UTURN);
  }
  function* both(a, b) { yield* a; yield* b; }
  /** 큰길 간선 e를 달리는 차가 나무(tree)의 길을 따르려면 옮겨 탈, e에서 골목으로 갈라지는 길(alleys.js 들머리) */
  const branch = (e, tree, s = 0) => !tree.has(e) && c.alleys?.stems(e)?.find(q => tree.has(q) && s < q.L - 5) || null;
  const fork = t => t?.ly?.k === 1 ? t.ly.of : null;
  /** 설 자리 후보를 차례로 시도해 goal에 닿는 길을 찾는다: { e, s, tree, end } */
  function* seek(stops, goal, kind) { for (const [e, s] of stops) { const r = yield* route(e, s, goal, null, KINDS[kind]?.broad); if (r.end || goal(null, Infinity)) return { e, s, ...r }; } return null; }
  /** 여러 자리 가운데 길 e에서 가장 가까운 자리 (seek은 처음 닿는 자리) */
  function* closest(stops, e) {
    let best = null, bd = Infinity;
    for (const [a, s] of stops) { const r = yield* route(a, s, t => t === e || fork(t) === e), d = r.end ? r.tree.get(r.end)?.d ?? 0 : Infinity; if (d < bd) { bd = d; best = { e: a, s, ...r }; } }
    return best;
  }
  /** 길 찾기: 모두 합쳐 한 프레임에 SLICE ms. 사람을 태우고 선 차부터, 그다음 부른 차례대로. 끝나면 o.job을 비우고 o.found로 알린다 */
  function search() {
    const t0 = performance.now(), late = () => performance.now() - t0 >= SLICE;
    for (const o of [...runs.filter(r => r.job && r.carry), ...runs.filter(r => r.job && !r.carry), ...homes.filter(h => h.job)]) {
      const it = o.job; if (!it) continue; do { const r = it.next(); if (r.done) { o.job = null; o.found(r.value); break; } } while (!late());
      if (late()) return;
    }
  }
  const wayOf = tree => ({ get: e => tree.get(e)?.n });

  // 거점(소방서, 응급 병원): 떠돌이 출동과 같은 목록(emergency.js). 거점 이름이 없는 지방에서만 쓴다
  function stations(x, z) { bases = c.bases?.() || bases; return (bases || []).filter(b => hypot(b[0] - x, b[1] - z) < 1000); }

  function stopsFor(o) {
    const near = around(o.x, o.z, max(1, Math.ceil(((o.reach || 90) - 90) / 250))), spec = { along: o.along, min: o.min, reach: o.reach, ok: o.ok, len: KINDS[o.kind]?.len ?? 5.5 };
    const line = !o.lane && !o.far && KINDS[o.kind]?.siren && runs.some(r => r.plan && r.o !== o), S = line ? stopsNear(o, near, c.sample, { ...spec, ok: (e, s, ...q) => !booked(o, e, s) && (!o.ok || o.ok(e, s, ...q)) }) : [];
    return (S.length ? S : stopsNear(o, near, c.sample, spec)).filter(([e, s]) => { const q = at(e, s); return !(e.ly && KINDS[o.kind]?.broad) && abs(c.surf(q[0], q[1], o.y) - o.y) < (o.far > 1 ? o.far : o.far ? 25 : 5) && (!o.side || o.side(e, s)); });
  }
  function plan(o, from, S = stopsFor(o)) {
    if (!S.length) return null;
    // Candidate kerbs share one synchronous road snapshot. Build the
    // reverse index once per graph, keeping regional and Seoul roads apart.
    // Only the winning tree survives this call, never the local index.
    const all = around(o.x, o.z, 6), byGraph = [];
    let best = null;
    for (const [e, s, cost] of S.slice(0, 3)) {
      if (best && cost > best.cost + 25) break;
      const regional = !!e.kr;
      // A single-lane recovery may require entering from the next junction.
      // The obstructed segment must not appear in the approach route.
      const index = byGraph[+regional] ??= whole(incoming(all, a => !!a.kr === regional && !o.blocked?.has(a)));
      const tree = whole(searchTo(e, s, index, c.banned)).tree, p = { e, s, tree, cost };
      if (from) { const d = left(from, p); if (d >= 0 && (!best || cost + d * .08 < best.cost + best.d * .08)) best = { ...p, d }; continue; }
      const v = pickVehicle(o.kind, p);
      if (v && (!best || cost + v.d * .08 < best.cost + best.d * .08)) best = { ...p, ...v };
    }
    // A legal stop further along this very carriageway can rank behind
    // three nearer ones that are all behind us or on disconnected roads.
    // Keep the original stop filters, including the passenger-side check.
    if (!best && from?.em?.passed && !from.em.carry && o.kind === 'taxi') {
      const next = S.find(([e, s]) => e === from.edge && s > from.motion[0]);
      if (next) {
        const [e, s, cost] = next;
        return { e, s, cost, d: s - from.motion[0], tree: new Map() };
      }
    }
    return best;
  }
  const left = (a, p) => a.edge === p.e ? (a.motion[0] < p.s + 1 ? max(0, p.s - a.motion[0]) : -1) : p.tree.has(a.edge) ? a.edge.L - a.motion[0] + p.tree.get(a.edge).d : fork_(a, p.tree);
  const fork_ = (a, tree) => { const q = a.edge && branch(a.edge, tree, a.motion[0]); return q ? q.L - a.motion[0] + tree.get(q).d : -1; };
  const usable = a => !a.em && !(a.kind === 'taxi' && a.hl?.a) && !a.yard && !a.sch && !a.pursuit && !a.skid && a.condition !== 0 && !a.c0 && a !== c.rider();
  // 이미 그 길 위를 다니는 차가 가까우면 그 차가 가고, 아니면 안 보이는 데 있는 차를 거점 앞이나 길 위에 놓는다
  const idle = (kind, home = false) => agents.find(a => a.kind === kind && usable(a) && !!a.home === home && (!a.active || hypot(a.motion[4] - P.x, a.motion[6] - P.z) > 150 && c.canRetire(a, P.x, P.z)));
  function pickVehicle(kind, p) {
    let on = null, spare = null;
    for (const a of agents) {
      if (a.kind !== kind || !usable(a)) continue;
      if (a.active) {
        const d = left(a, p);
        // A taxi already approaching on this kerb needn't go through the
        // junction to be eligible. Allow room to pull in and brake.
        const near = kind === 'taxi' && a.edge === p.e && d <= 40 &&
          d > max(10 + offKerb(a) * 4, 1 + a.motion[1] ** 2 / 4.4);
        if ((d > 40 || near) && d < 700 && (!on || d < on.d)) on = { ag: a, d };
      }
      if (!spare && !a.home && (!a.active || hypot(a.motion[4] - P.x, a.motion[6] - P.z) > 150 && c.canRetire(a, P.x, P.z))) spare = a;
    }
    if (on) return on;
    const held = !spare && aid.some(a => a.kind === kind); if (!spare && !held) return null;
    const spots = [], home = stations(P.x, P.z);
    for (const [a, q] of [[p.e, null], ...p.tree]) for (let s = 6; s < a.L - 8; s += 14) {
      const d = a === p.e && !q ? p.s - s : a.L - s + q.d;
      if (d < SEND[0]) continue;
      const [x, z] = at(a, s), far = hypot(x - P.x, z - P.z);
      if (far > 850 || far < 110 || !c.unseen(x, z, P.x, P.z)) continue;
      const base = d < 1200 && home.some(b => hypot(b[0] - x, b[1] - z) < 90);
      if (base || d < SEND[1]) spots.push([base ? d * .2 : 200 + abs(d - FROM), a, s, d, base]);
    }
    if (!spots.length) return null;
    spots.sort((a, b) => a[0] - b[0]);
    return { spare: spare || reinforce(kind), spots, d: spots[0][3] };
  }

  function make(o, ag, extra) {
    const run = {
      kind: o.kind, x: o.x, z: o.z, y: o.y, ag, state: 'drive', left: 0, quiet: false, base: null, away: false, spawn: ag.spawnN, t: 0, still: 0, d0: 0, look: 0, lost: 0, plan: null, o, stopped: 0, job: null,
      place(side, ahead) { const m = ag.motion; return [m[4] + m[7] * ahead + m[8] * side, m[6] + m[8] * ahead - m[7] * side]; },
      aim(x, z) { if (hypot(x - o.x, z - o.z) > 4 && run.state === 'drive') run.look = 1; run.x = o.x = x; run.z = o.z = z; },
      goTo(place, q) { return goTo(run, place, q); },
      /** 앞장선 차 lead가 설 자리의 gap m 뒤에 선다: 두 차가 서로 다른 길로 찾아가지 않게 */
      join(lead, gap = 9) { const p = lead.plan; if (run.state !== 'drive' || !p || p.stage) return; run.stops = [[p.e, max(2, p.s - gap), 0]]; run.found = null; again(run); },
      /** 선 자리에서 길을 벗어나 line을 따라 경내로 들어간다(drive-in.js). 서면 onPark. 떠날 때는 섰던 길로 되돌아간다 */
      enter(line, onPark) {
        if (run.state !== 'there' || ag.yard || line.length < 2) return false; const cum = [0]; for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
        ag.yard = { line, cum, dir: -1, s: 0, L: cum.at(-1), v: 0, wait: 0, stay: () => { stand(run); onPark?.(run); } }; run.state = 'enter'; ag.hl = null; ag.motion[2] = 0; return true;
      },
      release({ siren = false, home = true } = {}) { if (run.state !== 'end') { end(run, 'done', siren, home); } },
      haul() { if (run.state !== 'there') return; run.state = 'haul'; ag.quiet = run.quiet = false; ag.way = ag.hl = null; ag.nf = ag.n2e = null; ag.sig = 0; ag.motion[2] = .6; },
      settle() { if (run.tuck && !ag.yard) run.tuck = null; return !run.tuck; },
      cancel() { end(run, 'cancel'); },
      ...extra,
    };
    runs.push(run); ag.em = run;
    return run;
  }
  function call(o) {
    lookAround(P.x, P.z, true); if (!c.ready() || regions?.busy) return no('wait'); // 막 옮겨 왔으면 그 지역 목록부터
    if (!KINDS[o.kind] || runs.length >= LIMIT || !has(o.kind)) return no('busy');
    o = { y: c.ground(o.x, o.z), along: 0, min: 0, reach: 90, ...o };
    let S = stopsFor(o); const from = o.from || KINDS[o.kind]?.base, kr = !!S[0]?.[0].kr, all = from && S.length ? basesNear(from, o.x, o.z, REACH[+kr]) : [], near = able(o.kind, all);
    if (near.length) { // 실제 거점에서
      const ag = idle(o.kind) || reinforce(o.kind) || idle(o.kind, true);
      if (!ag) return no('busy');
      c.hide(ag); ag.home = null; ag.sr = true; // sr: 다른 데서 빌려 가지 않게
      const run = make(o, ag, { base: near[0], away: true, unit: force.take(near[0], o.kind) }), first0 = all.find(([, b]) => force.total(b, o.kind) > 0)[1];
      const settle = () => { if (run.unit?.base !== run.base) run.unit = force.move(run.unit, run.base, o.kind); if (first0 !== run.base && !near.includes(first0) && !run.told) { run.told = true; stats.passed = (stats.passed || 0) + 1; if (!(clock - toldAt < 20)) c.toast?.(`📻 ${first0.name}에 남은 차가 없어 ${run.base.name}에서 옵니다`), toldAt = clock; } };
      run.left = hypot(near[0].x - o.x, near[0].z - o.z) * 1.35;
      const gates = new Map(), rank = new Map(near.map((b, i) => [b, i])); for (const b of near) for (const [e, s, d] of front(b, ag.len, kr)) if (!gates.has(e)) gates.set(e, { b, s, d });
      // 신고 자리와 같은 길에 거점이 있으면 바로 거기서 나온다
      const same = S.slice(0, 3).map(([e, s]) => [e, s, gates.get(e)]).find(([, s, g]) => g && g.s < s - 25);
      // 길 자료가 군데군데 끊겨 있어 길로 잰 거리는 실제보다 길다: 직선으로 가까운 거점부터 고르되, 가장 먼저 닿은 곳보다 너무 돌아가면 먼저 닿은 곳으로
      let hit = null, first = 0;
      const gate = t => { const g = gates.get(t) || gates.get(fork(t)); return g && g.s < t.L - 12 || gates.has(t) ? g : null; }; // 거점 앞에서 곧 골목으로 꺾는 길도
      const goal = (t, d) => { const g = t && gate(t); if (g && (!hit || rank.get(g.b) < rank.get(gate(hit).b))) { hit = t; first ||= d; } return hit && (!rank.get(gate(hit).b) || d > first * 1.8 + 1200); };
      run.found = r => {
        if (r && hit) r.end = hit; const g = r?.end && gate(r.end);
        if (!g) {
          if (!run.wide && !hidden(island(S)).length) { run.wide = true; run.job = seek(stopsFor({ ...o, reach: o.wide || 240 }).slice(0, 80), goal, o.kind); } // 조금 떨어진 큰길에라도 선다
          else { settle(); fallback(run, S); }
          return;
        }
        run.plan = r; run.base = g.b; run.from = g; run.left = run.total = total(run); run.leave = clock; run.job = null; settle();
      };
      if (same) run.found({ e: same[0], s: same[1], tree: new Map(), end: same[0] }); else run.job = (function* () { const L = runs.some(r => r !== run && r.plan) ? stopsFor(o) : S; if (L.length) S = L; return yield* seek(S.filter(q => q[2] < S[0][2] + 35).slice(0, 6), goal, o.kind); })(); // 먼저 부른 차들의 자리가 정해진 뒤에 고른다
      stats.calls++; why = '';
      return run;
    }
    const p = plan(o, null, S);
    if (!p) return no(S.length ? 'wait' : 'road'); // 길 그래프를 다 받기 전에도 road일 수 있다: 몇 번 더 불러 본다
    let ag = p.ag;
    if (!ag) { if (!place(p.spare, p.spots)) return no('wait'); ag = p.spare; }
    stats.calls++; why = '';
    const run = make(o, ag, { plan: p }); start(run, p.d);
    return run;
  }
  /** 다른 플레이어의 차를 대신 보여 줄 예비 차 하나(online/riot-share.js): 교통은 움직이지 않고 부르는 쪽이 move()로 놓는다. 모델을 받는 동안과 남은 차가 없으면 null */
  function puppet(kind, x, z) {
    const ag = idle(kind) || reinforce(kind); if (!ag || c.suit && !c.suit(ag, 'police')) return null;
    // 다른 차와 겹치는 자리에는 나타나지 못하므로 둘레의 빈 자리에서 꺼내 바로 옮긴다
    const spots = []; for (const e of around(x, z, 1)) if (!e.ys && !e.ring && !e.cf) for (let s = 2; s < e.L - 2; s += 9) { const q = at(e, s), d = hypot(q[0] - x, q[1] - z); if (d < 160) spots.push([e, s, d]); }
    ag.off = false; if (!spots.sort((a, b) => a[2] - b[2]).slice(0, 40).some(q => c.spawnAgent(ag, P.x, P.z, 1, null, 0, q) !== false && ag.active)) { c.hide(ag); return null; }
    const spawn = ag.spawnN, m = ag.motion, own = {}; own.drive = (_, q) => { q[1] = own.v || 0; }; ag.yard = own; ag.home = null; ag.sr = true; m[2] = 0; c.suit?.(ag, 'police'); c.barNow(ag);
    return { ag, alive: () => ag.active && ag.spawnN === spawn && ag.yard === own, move(x, y, z, yaw, v) { own.v = v; m[1] = v; m[4] = x; m[5] = y; m[6] = z; m[7] = Math.sin(yaw); m[8] = Math.cos(yaw); m[9] = yaw; c.draw?.(ag); }, free() { if (ag.yard === own) { ag.yard = null; ag.sr = false; c.hide(ag); } } };
  }
  /** 부르지 않고 처음부터 거기 서 있는 차(검문소 순찰차, road-crew.js): 길 e의 s, 차로 lane에 경광등만 켜고 세운다. 안 보이고 빈 자리에만 */
  function post({ kind, e, s, lane, onEnd }) {
    const [x, z] = at(e, s);
    if (!c.ready() || hypot(x - P.x, z - P.z) > LOST - 50 || !c.unseen(x, z, P.x, P.z)) return no('wait');
    const ag = runs.length < LIMIT && (idle(kind) || reinforce(kind)); if (!ag) return no('busy');
    ag.off = false;
    if (c.spawnAgent(ag, P.x, P.z, 1, null, 0, [e, s]) === false || !ag.active) return no('wait');
    const o = { kind, x, z, y: ag.motion[5], onEnd }, run = make(o, ag, { post: true, on: e, lane, spawn: ag.spawnN });
    const lo = ag.lo = c.laneOffset(e, lane, ag.wid, s), m = ag.motion, q = at(e, s);
    ag.lane = lane; ag.run = run; ag.sr = true; m[4] = q[0] - q[3] * lo; m[6] = q[1] + q[2] * lo; run.x = o.x = m[4]; run.z = o.z = m[6];
    stand(run); c.barNow(ag); c.draw?.(ag); why = '';
    return run;
  }
  const total = run => { const { plan: p, from: g } = run; return p.end === p.e ? p.s - g.s : p.end.L - g.s + p.tree.get(p.end).d; };
  // 안 보이는 자리들 가운데 빈 곳에 차를 놓는다. spots: [점수, 길, s, 남은 m, 거점 앞인가]
  function place(ag, spots) {
    for (const [, e, s, d, b] of spots.slice(0, 14)) {
      ag.off = false;
      if (c.spawnAgent(ag, P.x, P.z, 1, null, 0, [e, s]) === false || !ag.active) continue;
      ag.kb = 0; ag.motion[1] = b ? 3 : 10;
      return [d, e, s];
    }
    return null;
  }
  function start(run, d) {
    const { ag } = run;
    run.spawn = ag.spawnN; run.left = run.d0 = d; run.still = 0; run.away = false;
    follow(run); ag.sr = KINDS[run.kind]?.siren !== false; ag.run = run; if (ag.sr) c.barNow(ag);
    if (ag.motion[2] > 0) ag.motion[2] = .01;
  }
  // 신고 자리의 길이 큰길과 이어져 있지 않다(길 자료에 사이의 좁은 길이 없는 동네): 좁은 길로 들어온 셈치고 그 동네 안의 안 보이는 자리에 나타난다(단순화)
  const island = ([[e, s]]) => ({ plan: { e, s, tree: whole(searchTo(e, s, into, c.banned, 700)).tree } });
  /** 설 자리 후보 가운데 차가 안 보이게 나타날 수 있고 다시 멀리 나갈 수도 있는 자리. 없으면 나타날 수만 있는 자리, 그것도 없으면 첫 자리. 몇 프레임에 나눠 고른다 */
  function* pick(run, S) {
    const seen = new Set(), next = new Map(); let shy = null, n = 0, out = 0; if (!into) yield* route(S[0][0], S[0][1], () => true);
    for (const L of into.values()) { if (!(++n & 1023)) yield; for (const a of L) { const q = next.get(a.u); if (q) q.push(a); else next.set(a.u, [a]); } }
    const goes = e => { const was = new Set([e]), Q = [e]; while (Q.length && was.size < 120) for (const f of next.get(Q.pop().v) || []) if (!was.has(f) && !f.cf) { was.add(f); Q.push(f); } return was.size >= 120; };
    for (const reach of [0, 150, run.o.wide || 240]) for (const q of reach ? stopsFor({ ...run.o, reach }) : S) {
      if (seen.has(q[0])) continue; seen.add(q[0]); if (++out > 40) return shy || S[0];
      yield; const i = island([q]); if (!hidden({ ...i, from: null }).length) continue;
      if (goes(q[0])) return q; shy ||= q;
    }
    return shy || S[0];
  }
  function fallback(run, S) { // 거점이 지금 있는 길 밖에 멀리 있을 때(서울 밖)도 여기로 온다
    stats.fallback = (stats.fallback || 0) + 1; run.from = null; run.job = pick(run, S);
    run.found = q => { if (q[0].dead) { run.plan ||= { e: q[0], s: q[1], tree: new Map() }; return; } Object.assign(run, island([q])); run.leave ??= clock; run.total ??= run.left; };
  }
  /** 거점에서 신고 자리까지의 길 위 자리를 거점 쪽부터: [남은 m, 길, s] */
  function along(run, step = 14) {
    const { plan: p, from: g } = run, out = []; let e = p.end, s = g.s;
    for (let n = 0; e && n < 900; n++) {
      const q = p.tree.get(e), stop = e === p.e, L = stop ? p.s : e.L;
      for (; s < L - 8; s += step) out.push([stop ? p.s - s : e.L - s + q.d, e, s]);
      if (stop) break; e = q.n; s = 6;
    }
    return out;
  }
  const behind = ({ plan: p }) => { const out = []; for (const [a, q] of [[p.e, null], ...p.tree]) for (let s = 6; s < a.L - 8; s += 10) { const d = q ? a.L - s + q.d : p.s - s; if (d > 0) out.push([d, a, s]); } return out; };
  /** 플레이어에게 안 보이는, 차가 나타날 자리들. 좋은 것부터 */
  function hidden(run) {
    const g = run.from, spots = [];
    for (const [d, e, s] of g ? along(run) : behind(run)) {
      if (d < (g ? SEND[0] : 30) || d > SEND[1] || e.ly && KINDS[run.kind]?.broad) continue;
      const [x, z] = at(e, s), far = hypot(x - P.x, z - P.z);
      if (far < 850 && far > (g ? 110 : 60) && c.unseen(x, z, P.x, P.z)) spots.push([abs(d - 420), e, s, d, false]);
    }
    return spots.sort((x, y) => x[0] - y[0]);
  }
  // 아직 안 보이는 먼 구간: 시간만 지나고, 때가 되면 거점 앞이나 가까운 길에 차를 놓는다
  function distant(run) {
    if (run.job || !run.plan || run.retry > clock) return;
    if (run.plan.e.dead) { // 오는 동안 둘레의 길이 다시 만들어졌다
      const S = stopsFor(run.o); if (!S.length) { run.retry = clock + .5; if (clock - run.leave > AWAY + 20) end(run, 'stuck'); return; }
      run.from = null; run.found = () => fallback(run, S); run.job = seek(S.slice(0, 1), () => false, run.kind); return;
    }
    const { base: b, from: g, ag } = run, near = g && hypot(b.x - P.x, b.z - P.z) < SIGHT && run.total < 1900, gone = clock - run.leave;
    if (near) {
      if (gone < 1.5) return;
      const [x, z] = at(run.plan.end, g.s);
      if (vacant(x, z) || gone > 9) {
        ag.off = false;
        const s = byDoor(b, run.plan.end, g.s, ag.len, TURN);
        if (c.spawnAgent(ag, P.x, P.z, 1, null, 0, [run.plan.end, s]) !== false && ag.active) { start(run, run.total); stats.stations = (stats.stations || 0) + 1; if (g.d < YARD) yard(ag, b, 1); return; }
      }
      if (gone < 14) { run.retry = clock + .5; return; } // 앞에 선 차가 비켜 주기를 기다린다
    }
    const trip = run.trip ??= min(AWAY, max(0, run.total - 500) / CRUISE); run.left = max(SEND[1], run.total - (run.total - SEND[1]) * min(1, gone / max(1, trip)));
    if (gone < trip) return;
    if (gone > trip + 7) run.from = null; // 거점에서 오는 길의 끝부분이 다 보인다: 목적지로 이어지는 다른 길에서
    const spots = hidden(run);
    const got = place(ag, spots.filter((q, i) => i < 4 || i % 3 === 0));
    if (got) { start(run, got[0]); return; }
    run.retry = clock + .6; if (gone > trip + 20) end(run, 'stuck');
  }

  // ---- 사람을 태우고 멀리 ----
  function goTo(run, to, { along = 0, min: gap = 0, reach = 120, siren = true, rush = false, ok = null, onward = false, onStop, onFail } = {}) {
    if (run.state !== 'there' && !run.fresh || run.away) return false;
    run.fresh = false;
    const o = { kind: run.kind, x: to.x, z: to.z, y: c.ground(to.x, to.z), along, min: gap, reach, ok, onward, far: true, onEnd: run.o.onEnd };
    const S = onward && ahead(run, o, to) || goals(run, o, to);
    const m = run.ag.motion;
    Object.assign(run, { o, to, x: o.x, z: o.z, y: o.y, state: 'drive', carry: true, stage: null, plan: null, still: 0, lost: 0, look: 0, quiet: !siren, trip: null, trail: null, bound: null, sat: 0, passed: 0, best: Infinity, lag: 0, stops: S, there: onStop, fail: onFail, left: hypot(o.x - m[4], o.z - m[6]) * 1.35 });
    run.ag.sr = siren || rush; run.ag.wild = rush; run.ag.sig = 0; if (siren) c.barNow(run.ag);
    if (!S.length && !run.ag.edge?.kr) { failed(run, 'road'); return false; }
    again(run);
    return run.state === 'drive';
  }
  const goals = (run, o, to) => { const kr = !!run.ag.edge?.kr, S = stopsFor(o).filter(q => !!q[0].kr === kr); return S.length ? S : (to.name ? front(to, run.ag.len, kr) : stopsFor({ ...o, reach: 520 }).filter(q => !!q[0].kr === kr)).slice(0, 4); };
  const beyond = ({ plan: p, x, z }) => { const q = at(p.e, p.s); return hypot(x - q[0], z - q[1]) * 1.35; }; // 토막 끝에서 목적지까지(직선으로 어림)
  /** 길 e의 끝 너머가 아직 받지 않은 칸인가. 바닷가나 막다른 골목의 끝은 아니다 */
  function rim(e, x, z, cx, cz) {
    const roads = G()?.streamer?.roadsOfChunk, i = floor((x + e.dx1 * 60) / 500), j = floor((z + e.dz1 * 60) / 500), out = (k, o) => k < floor((o - WAYS) / 500) || k > floor((o + WAYS) / 500);
    return out(i, cx) || out(j, cz) || (roads ? roads(i, j, true) === null : max(abs(x - cx), abs(z - cz)) > RIM);
  }
  /** 목적지가 지금 받아 둔 길 밖이다: 차가 선 길에서 갈 수 있는 길 가운데 목적지에 가까워지는 길까지의 한 토막. 없으면 null.
   *  받아 둔 길이 끊기는 데(edge)를 먼저 고른다: 거기까지 가면 다음 길을 받는다. 고속도로처럼 잠깐 멀어져야 하는 길도 간다. 한 번 갔던 끝은 다시 고르지 않는다 */
  function stage(run) {
    const { ag, to } = run, from = ag.edge, m = ag.motion, next = new Map(), Q = heap(), cost = new Map([[from, 0]]), back = new Map(), all = around(m[4], m[6], 7);
    for (const e of all) if (!e.cf && !!e.kr === !!from.kr) { const L = next.get(e.u); if (L) L.push(e); else next.set(e.u, [e]); }
    const map = c.edges?.() || all, now = map[map.length - 1], trail = run.trail ||= []; if (trail.length > LEGS) return null;
    if (run.mapAt?.now !== now) run.mapAt = { now, x: m[4], z: m[6] }; const last = run.bound; for (const t of trail) if (hypot(t.x - m[4], t.z - m[6]) < 150) t.done = true; // 가 본 끝
    const { x: cx, z: cz } = run.mapAt; // 지금 길을 받은 자리: 여기서 멀리 떨어진 막다른 끝만 이어지는 길로 본다
    let best = null, bestK = Infinity, n = 0; Q.push(0, from);
    while (Q.size && ++n < 6000) {
      const k = Q.cost, e = Q.pop(); if (k > cost.get(e)) continue;
      let open = false;
      for (const f of next.get(e.v) || []) {
        const uturn = f.v === e.u; if (f === e) continue; if (!uturn) open = true;
        if (c.banned?.(e, f)) continue;
        const dot = e.dx1 * f.dx0 + e.dz1 * f.dz0; if (!uturn && (dot < -.6 || e.laneRoutes && !e.laneRoutes.some(r => r?.includes(f)))) continue;
        const w = k + f.L * (f.c <= 2 ? 1 : f.c === 3 ? 1.15 : 1.4) + (uturn ? UTURN : dot < .8 ? 40 : 0); if (w >= (cost.get(f) ?? Infinity)) continue;
        cost.set(f, w); back.set(f, e); Q.push(w, f);
      }
      if (e === from) continue;
      const [x, z] = at(e, e.L - 1), g = hypot(x - to.x, z - to.z) + k * .5 + (e.c <= 2 ? 0 : e.c === 3 ? 90 : 200) + (open || !rim(e, x, z, cx, cz) ? INLAND : 0) - (last && !last.done && hypot(last.x - x, last.z - z) < 250 ? KEEP : 0); // 길을 새로 받아도 가던 쪽으로
      if (g < bestK && !trail.some(t => t.done && hypot(t.x - x, t.z - z) < 60)) { bestK = g; best = [e, x, z]; }
    }
    if (!best) return null;
    const [end, x, z] = best;
    if (last && !last.done && hypot(last.x - x, last.z - z) < 250) Object.assign(last, { x, z });
    else { // 다른 끝으로 바꾼다. 두 끝 사이를 오가지 않게, 세 번째 고르는 끝은 가 본 것으로 친다
      const old = trail.find(t => !t.done && hypot(t.x - x, t.z - z) < 250), t = old || { x, z, n: 0 }; if (!old) trail.push(t);
      Object.assign(t, { x, z }); if (++t.n > 2) { t.done = true; return stage(run); } run.bound = t;
    }
    const tree = new Map(); let e = back.get(end), nx = end, d = end.L - 2;
    while (e) { tree.set(e, { n: nx, d }); d += e.L; nx = e; e = back.get(e); }
    return { e: end, s: end.L - 2, tree, end: from, stage: true };
  }
  /** 지금 있는 길에서 다시 찾는다. 찾는 동안 선다 */
  function again(run) {
    const { ag } = run;
    if (ag.edge?.dead) return; // 옛 길 위다: 새 길로 옮겨 탄 뒤에
    if (ag.edge?.kr || run.stage) run.stops = goals(run, run.o, run.to);
    run.stage = null;
    const onward = () => { const p = ag.edge.kr && stage(run); if (!p) return false; run.stage = p; run.job = run.found = null; set(p); return true; };
    if (!run.stops.length) { if (!onward()) failed(run, 'road'); return; }
    run.job = seek(run.stops, t => t === ag.edge || t && fork(t) === ag.edge && ag.motion[0] < t.L - 12, run.kind);
    // 같은 길 앞쪽이 설 자리면 찾을 것도 없다
    const here = run.stops.find(([e, s]) => e === ag.edge && s > ag.motion[0] - 1); if (here) { run.job = null; run.found = null; set({ e: here[0], s: here[1], tree: new Map() }); return; }
    run.found = r => { if (r) set(r); else if (!onward()) failed(run, 'road'); };
    function set(p) { run.plan = p; const d = left(ag, p); if (d < 0) { if ((run.tries = (run.tries || 0) + 1) < 6) again(run); else failed(run, 'stuck'); return; } run.tries = 0; run.d0 = d; run.left = p.stage ? d + beyond(run) : d; run.still = 0; follow(run); if (ag.motion[2] > 0) ag.motion[2] = .01; }
  }
  /** 길 e가 꽉 막혀 인도로도 못 지나간다: 차를 돌려 맞은편 차로로 나가 e를 거치지 않는 길로 간다. 찾으면 run.turn (bypass.js가 돌린다) */
  function* turnBack(run) {
    const { ag } = run, e = ag.edge, m = ag.motion; let r = null, rs = 0, bd = 24, best = null, short = Infinity;
    if (!e || e.ys) return;
    for (const a of around(m[4], m[6], 1)) if (a !== e && !a.ys && !a.cf && !a.ring && !!a.kr === !!e.kr) for (let s = 5; s < a.L - 12; s += 3) { const q = at(a, s), d = hypot(q[0] - m[4], q[1] - m[6]); if (d < bd && q[2] * m[7] + q[3] * m[8] < -.85) { bd = d; r = a; rs = s; } }
    if (!r) return;
    const stops = (run.carry ? run.stops || [] : stopsFor(run.o)).filter(q => q[0] !== e);
    for (const [a, s] of stops.slice(0, 4)) {
      const q = a === r ? { end: s > rs + 9 ? r : null, tree: new Map() } : yield* route(a, s, t => t === r, e, KINDS[run.kind]?.broad), d = q.end ? q.tree.get(r)?.d ?? 0 : Infinity;
      if (d < short && (run.carry || d < DETOUR)) { short = d; best = { e: a, s, tree: q.tree }; }
    }
    const p = best; if (!p || ag.edge !== e || ag.yard) return;
    run.turn = { plan: p, from: e, to: r, s: rs, done() { run.plan = p; run.stage = null; run.look = 0; run.tries = 0; follow(run); run.d0 = run.left = left(ag, p); run.still = 0; stats.turned = (stats.turned || 0) + 1; } };
  }
  function failed(run, w) {
    if (!run.fail) { end(run, 'stuck'); return; }
    const f = run.fail; run.fail = run.there = null; run.job = null; run.plan ||= { e: run.ag.edge, s: run.ag.motion[0], tree: new Map() };
    stand(run); try { f(run, w); } catch (e) { console.warn('[dispatch]', e); }
  }
  /** call()이 보내지 않은 차를 맡아 보낸다: 쫓던 순찰차, 길에 서 있는 차 */
  function adopt(ag, o) {
    if (!ag?.active || !ag.edge || ag.em || ag.yard) return null;
    drop(ag);
    const run = make({ kind: ag.kind, y: c.ground(o.x, o.z), ...o }, ag, { base: o.base || null, fresh: true, unit: o.unit || null });
    run.spawn = ag.spawnN; ag.run = run;
    goTo(run, o.base && o.base.x === o.x && o.base.z === o.z ? o.base : o, { along: o.along, min: o.min, reach: o.reach, siren: o.siren ?? true, onStop: o.onStop });
    return run.state === 'end' ? null : run;
  }

  // ---- 돌아가는 길 ----
  function drop(ag) { const h = ag.home; if (!h) return; ag.home = null; force.back(h.unit, ag.active ? ag.motion : null); if (ag.way === h.way) ag.way = null; if (ag.hl?.a === h) ag.hl = null; const i = homes.indexOf(h); if (i >= 0) homes.splice(i, 1);
    if (lent.includes(ag) && ag.active && !ag.em && ag.condition !== 0) { ag.sr = false; ag.off = true; ag.respawn = 1; } } // 예비 차는 거점에 못 닿아도 사이렌을 끄고, 안 보이는 데서 빠진다
  function homeward(ag, base, unit) {
    const R = front(base, ag.len), h = ag.home = { ag, base, unit, spawn: ag.spawnN, still: 0, was: 0, stops: R.map(([e, s, d]) => [e, byDoor(base, e, s, ag.len, -TURN), d]), job: null, plan: null };
    homes.push(h); h.found = p => { h.plan = p; if (!p || left(ag, p) < 0) { if (p && (h.tries = (h.tries || 0) + 1) < 5) h.job = closest(h.stops, ag.edge); else drop(ag); return; } ag.way = h.way = wayOf(p.tree); ag.nf = ag.n2e = null; };
    const here = h.stops.find(([e, s]) => e === ag.edge && s > ag.motion[0] + 10); // 거점이 같은 길 앞에 있다
    if (here) h.found({ e: here[0], s: here[1], tree: new Map(), end: here[0] }); else h.job = closest(h.stops, ag.edge);
  }
  function returning(h, dt) {
    const { ag, base } = h, m = ag.motion;
    if (!ag.active || ag.spawnN !== h.spawn || ag.em || ag.condition === 0) { if (ag.condition === 0 && ag.spawnN === h.spawn) { force.lose(h.unit); h.unit = null; } drop(ag); return; }
    if (h.job) return;
    const d = h.plan ? left(ag, h.plan) : -1;
    if (d < 0) { if (h.plan) h.found(h.plan); return; }
    if (ag.edge === h.plan.e && !ag.hl && d < 90) ag.hl = { a: h, s: h.plan.s, t: 0 };
    if (abs(d - h.was) > 2) { h.was = d; h.still = 0; } else h.still += dt;
    if (d < 1.5 && m[1] < .5) { const f = h.stops.find(f => f[0] === h.plan.e); stats.home = (stats.home || 0) + 1; force.back(h.unit, m); h.unit = null; ag.sr = false; drop(ag); if (f && f[2] < YARD) yard(ag, base, -1); return; }
    if (h.still > 180) drop(ag); // 길이 막혔다(사이렌 없이 신호와 줄을 기다린다. 90초는 차가 는 의정부역 앞 교차로에서 모자랐다): 그냥 다니다가 안 보일 때 사라진다
  }

  /** 차고 문에서 길로 꺾어 나와 닿는 자리(ahead > 0), 꺾어 들어가기 시작하는 자리(< 0). 문을 모르면 s 그대로 */
  function byDoor(b, e, s, len, ahead) {
    const G = F?.gate(b); if (!G) return s;
    const [x, z, tx, tz] = at(e, s); return max(len / 2 + 3, min(e.L - len / 2 - 4, s + (G.x - x) * tx + (G.z - z) * tz + ahead));
  }
  // ---- 거점 건물 앞마당: 건물에서 길로 나오고(dir 1), 길에서 건물로 들어간다(-1). 길 그래프 밖이라 직접 옮긴다 ----
  function yard(ag, b, dir) {
    const m = ag.motion, gate = F?.gate(b), deep = ag.len / 2 + 1.4, B = [m[4], m[6]], O = gate ? [gate.x, gate.z] : [b.x, b.z], D = hypot(B[0] - O[0], B[1] - O[1]), y = c.surf(O[0], O[1], m[5]);
    if (D < 5 || !(abs(y - m[5]) < 4)) return;
    // 차고에서 곧장 나와(차 뒤가 문을 거의 벗어날 때까지) 차로 방향으로 꺾는다. 들어갈 때는 거꾸로
    const n = gate ? [gate.nx, gate.nz] : [(B[0] - O[0]) / D, (B[1] - O[1]) / D], out = gate ? 3.6 : 0, A = [O[0] - n[0] * (gate ? deep : 0), O[1] - n[1] * (gate ? deep : 0)], S = [O[0] + n[0] * out, O[1] + n[1] * out];
    const t = [m[7] * dir, m[8] * dir], R = hypot(B[0] - S[0], B[1] - S[1]), k = R * .55, P1 = [S[0] + n[0] * k, S[1] + n[1] * k], P2 = [B[0] - t[0] * k, B[1] - t[1] * k], line = gate ? [A] : [];
    for (let i = 0; i <= 24; i++) { const u = i / 24, w = 1 - u; line.push([0, 1].map(q => w * w * w * S[q] + 3 * w * w * u * P1[q] + 3 * w * u * u * P2[q] + u * u * u * B[q])); }
    if (dir < 0) line.reverse();
    const cum = [0]; for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    ag.yard = { line, cum, dir, s: 0, L: cum.at(-1), v: dir > 0 ? .5 : 2, base: b, gate, wait: 0 }; ag.kb = clock + 30; ag.hl = null; m[2] = 0;
    if (dir > 0) yardStep(ag, m, 0);
  }
  /** 앞마당 길의 s m 자리: [x, z, 방향 x, 방향 z] */
  function onPath(Y, s) {
    const { line: P, cum: C } = Y; let i = 1; while (i < C.length - 1 && C[i] < s) i++;
    const d = C[i] - C[i - 1] || 1, q = min(1, max(0, (s - C[i - 1]) / d)), a = P[i - 1], b = P[i], ux = (b[0] - a[0]) / d, uz = (b[1] - a[1]) / d;
    return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q, ux, uz];
  }
  /** 앞마당을 드나드는 길의 코앞에 다른 차나 사람(플레이어)이 있나 */
  function crossing(ag, Y) {
    if (Y.stay && Y.L - Y.s < ag.len / 2 + 3) return false; const [x, z] = onPath(Y, min(Y.L, Y.s + ag.len / 2 + 3)), R = 3.2, p = st?.mode === 'drive' && st.car?.pos || st?.pos;
    if (p && !(Y.stay && hypot(p.x - ag.motion[4], p.z - ag.motion[6]) < 3) && /* 타고 있는 플레이어 */ hypot(p.x - x, p.z - z) < R) return true;
    for (const a of agents) if (a !== ag && a.active && hypot(a.motion[4] - x, a.motion[6] - z) < R + a.len * .3) return true;
    return false;
  }
  /** 교통이 앞마당에 있는 차에 매 걸음 부른다 */
  function yardStep(ag, m, dt) {
    const Y = ag.yard; if (Y.drive) { Y.drive(ag, m, dt); return; } // 보복 운전(road-rage.js)
    const rest = Y.L - Y.s, G = Y.gate; let hold = false;
    if (G) { G.want = clock + 1.5; hold = G.open < .92 && (Y.dir > 0 ? Y.s < .5 : rest < ag.len + 5); } // 셔터가 다 올라갈 때까지 기다린다
    Y.shut = !hold && Y.wait < 40 && crossing(ag, Y); if (Y.shut) { Y.wait += dt; hold = true; }
    Y.v = hold ? 0 : min(Y.stay ? max(.8, min(8.3, rest * .55)) : Y.dir > 0 ? 6 : max(1, min(3.5, rest * .8)), Y.v + dt * 2.2); Y.s = min(Y.L, Y.s + Y.v * dt);
    // 차체 앞뒤 축 두 점을 잇는 쪽을 보게 해서 꺾을 때 차가 미끄러지지 않는다
    const p = onPath(Y, Y.s), q = onPath(Y, min(Y.L, Y.s + 1.5)), r = onPath(Y, max(0, Y.s - 1.5)), dx = q[0] - r[0] || p[2], dz = q[1] - r[1] || p[3], L = hypot(dx, dz) || 1;
    m[4] = p[0]; m[6] = p[1]; m[5] = c.surf(p[0], p[1], m[5]); if (Y.stay) { const h = k => c.surf(p[0] + dx / L * k, p[1] + dz / L * k, m[5]), up = h(1.5) - h(-1.5); if (abs(up) < 1.5) m[10] = -Math.atan2(up, 3); } m[7] = dx / L; m[8] = dz / L; m[9] = Math.atan2(dx, dz); m[1] = Y.v; ag.sig = Y.dir > 0 && rest > 3 ? 2 : 0;
    if (Y.s < Y.L) { c.draw?.(ag); return; }
    if (Y.stay) { const f = Y.stay; Y.stay = 1; c.draw?.(ag); f(); return; }
    ag.yard = null; ag.kb = clock + 1.5;
    if (Y.dir < 0) c.hide(ag); else c.draw?.(ag);
  }
  // 갈 길을 차에 적는다
  function follow(run) {
    const { ag, plan: p } = run;
    ag.way = wayOf(p.tree); ag.em = run;
    ag.nf = ag.n2e = null; ag.hl = null;
    run.on = p.e; run.lane = run.o.lane ? run.o.lane(p.e, p.s) : -1; // 교통이 묻는다: 이 길에서는 이 차로로
  }
  function end(run, w, siren, home) {
    if (run.state === 'end') return;
    const { ag } = run, m = ag.motion, mine = ag.em === run; if (ag.yard?.stay && mine) ag.yard = null;
    run.state = 'end'; run.why = w; run.job = null; runs.splice(runs.indexOf(run), 1);
    stats.ended[w] = (stats.ended[w] || 0) + 1; if (w === 'done') stats.done++;
    // An idle car can stay in the pool indefinitely. Drop the completed
    // call and its crew callbacks even if the car is heading home.
    if (ag.run === run) ag.run = null;
    if (mine) {
      ag.em = ag.way = ag.hl = null; ag.sig = 0; ag.quiet = ag.wild = false;
      if (run.away) ag.sr = false;
      else if (ag.spawnN === run.spawn) {
        ag.sr = !!siren; ag.nf = ag.n2e = null; if (m[2] > 1e5) m[2] = .6;
        if (ag.active && ag.edge && ag.condition !== 0 && (!ag.yard || ag.yard.by === run) && home !== false && w !== 'gone' && run.base) { homeward(ag, home?.x === undefined ? run.base : home, run.unit); run.unit = null; }
      }
    }
    if (w === 'gone' && !run.away && (ag.condition === 0 || !run.far)) force.lose(run.unit); else force.back(run.unit, run.away ? run.base : run); run.unit = null; // 곁에서 없어졌으면 부서졌거나 빼앗긴 것
    run.away = false;
    if (run.post && ag.active && ag.spawnN === run.spawn && ag.condition !== 0) { ag.off = lent.includes(ag); ag.respawn = 1; } // 안 보일 때 빠진다
    try { run.o.onEnd?.(run, w); } catch (e) { console.warn('[dispatch]', e); }
  }
  function stand(run) {
    // A near stop can complete while a detour is still being planned.
    // Release its search before onStop can send this vehicle out again.
    run.search = run.turn = null; run.jam = run.rest = run.misses = 0;
    const m = run.ag.motion; if (run.ag.wild) run.ag.wild = run.ag.sr = false;
    m[1] = 0; m[2] = HOLD; run.ag.sig = 3; run.ag.quiet = run.quiet = true; run.state = 'there'; run.left = 0; run.stopped = clock;
  }
  /** 지금 가는 쪽 앞길에서 설 자리(onward). 뒤나 맞은편 자리를 골라 동네를 한 바퀴 돌지 않게 한다. 없으면 null */
  function ahead(run, o, to) {
    const [, , , , x, , z, tx, tz] = run.ag.motion, on = 30 + offKerb(run.ag) * 8, { ok } = o;
    o.x = to.x = x + tx * on; o.z = to.z = z + tz * on;
    o.ok = (e, s, px, pz, dx, dz) => (px - x) * tx + (pz - z) * tz > 8 && dx * tx + dz * tz > .5 && (!ok || ok(e, s, px, pz, dx, dz));
    const S = stopsFor(o).filter(q => !!q[0].kr === !!run.ag.edge?.kr); o.ok = ok; return S.length ? S.slice(0, 4) : null;
  }
  /** 길가까지 남은 옆 거리(m) */
  const offKerb = ag => max(0, c.off?.(ag) || 0);
  /** 안쪽 차로에서 자리에 닿았다: 거기서 사람을 태우고 내리지 않고, 길가로 붙을 만큼 더 가서 선다. 더 갈 자리가 없으면 못 간 것으로 끝낸다 */
  function passOn(run) {
    const { ag, o } = run, e0 = ag.edge, s0 = ag.motion[0] + 12 + offKerb(ag) * 8, ok = o.ok;
    if ((run.passed = (run.passed || 0) + 1) > 4) { failed(run, 'stuck'); return true; }
    const past = o.ok = (e, s, ...q) => !(e === e0 && s < s0) && (!ok || ok(e, s, ...q));
    run.still = 0; run.lost = 0;
    if (run.carry) { run.stops = o.onward && ahead(run, o, run.to) || goals(run, o, run.to); o.ok = past; again(run); } else { run.wait = 0; run.look = 1; }
    return true;
  }
  function arrive(run) {
    stand(run); stats.arrived++;
    const f = run.carry ? run.there : run.o.onStop; run.there = run.fail = null;
    try { f?.(run); } catch (e) { console.warn('[dispatch]', e); }
  }
  // 안 보이는 데서 막힌 줄에 갇혔다: 같은 길의 더 앞, 역시 안 보이는 빈 자리에서 이어 온다(단순화)
  function hop(run, now) {
    run.hop = now + 6;
    const { ag, plan: p } = run, spots = [];
    for (const [a, q] of [[p.e, null], ...p.tree]) for (let s = 6; s < a.L - 8; s += 14) {
      const d = q ? a.L - s + q.d : p.s - s; if (d < 60 || d > run.left - 25) continue;
      const [x, z] = at(a, s); if (hypot(x - P.x, z - P.z) > 70 && c.unseen(x, z, P.x, P.z)) spots.push([-d, a, s]);
    }
    spots.sort((a, b) => a[0] - b[0]);
    for (const [, e, s] of spots.slice(0, 10)) {
      const ok = c.spawnAgent(ag, P.x, P.z, 1, null, 0, [e, s]) !== false && ag.active;
      run.spawn = ag.spawnN;
      if (!ok) continue;
      ag.kb = 0; ag.sr = KINDS[run.kind]?.siren !== false; ag.run = run; follow(run); run.still = 0; ag.motion[1] = 8; stats.hops = (stats.hops || 0) + 1;
      return;
    }
    end(run, 'stuck');
  }
  /** 교통이 매 걸음 묻는 속도 한도: 설 자리 앞에서 고르게 줄인다 */
  function speed(ag, e, s, sp) {
    const run = ag.em || ag.home, p = run?.plan; if (run?.cap != null) sp = min(sp, run.cap);
    if (run?.tuck) return 0;
    if (!run || run.state && run.state !== 'drive') return run?.state === 'there' ? 0 : run?.state === 'haul' ? min(sp, HAUL) : sp
    if (!p || run.state && run.job) return run.state ? ag.wild ? min(sp, ag.motion[1]) : 0 : sp; // 총알택시는 달리면서 다시 찾는다
    if (ag.ru && run.state && !run.stage) { const d = left(ag, p); return d < .4 ? d < 0 ? sp : 0 : min(sp, Math.sqrt(7 * max(0, d - .3))); } // 급한 차는 빨리 달리므로 앞 길에서부터 줄인다
    if (e !== p.e) return sp;
    const d = p.s - s;
    return d < .4 ? 0 : min(sp, Math.sqrt(4.4 * max(0, d - .3)));
  }
  // ---- 긴급차량 우선신호 (서울시도 실제로 쓴다): 사이렌을 켠 차가 다가오는 교차로는 건너편 녹색을 빨리 넘기고, 이쪽 녹색은 붙잡아 둔다.
  // 황색과 전적색은 줄이지 않아 부딪히지 않는다. 지나간 뒤에는 옛 시간표로 천천히 되돌린다. 얼마나 빨리 바뀌는지는 추정 ----
  const waves = new Map(), signals = { waves, asked: 0 };
  function priority(dt) {
    if (!c.lamp || !dt) return;
    for (const run of runs) {
      const { ag } = run; if (run.state !== 'drive' || run.away || run.quiet || !KINDS[run.kind]?.siren || !ag.active || !ag.edge || ag.yard) continue;
      let e = ag.edge, d = e.L - ag.motion[0]; if (!(e.el >= 0) && ag.nx) { e = ag.nx; d += e.L; }
      const L = e.el >= 0 && d < 150 && run.left > d && c.lamp(e); if (!L) continue;
      let w = waves.get(L); if (!w) waves.set(L, w = { base: L[4], held: 0 }), signals.asked++; w.at = clock;
      const own = c.light(e), over = c.light(e, 1);
      if (own === GO) { if (w.held < HELD) { w.held += dt; L[4] -= dt; } } else if (over === GO || over === GO_LEFT) L[4] += dt * HURRY;
    }
    for (const [L, w] of waves) if (clock - w.at > 1) { const d = w.base - L[4], k = dt * .4; L[4] += max(-k, min(k, d)); if (abs(d) <= k) waves.delete(L); }
  }
  function frame(dt, now, px, pz, addOb) {
    clock = now; lookAround(px, pz); F?.frame(dt, now, px, pz); priority(dt); turns.frame(dt);
    search(); for (const h of [...homes]) returning(h, dt); if (lent.length) stand_down();
    for (const a of agents) if (a.yard) { const Y = a.yard; if (!a.active) { a.yard = null; continue; } if (Y.drive || Y.shut || Y.gate && Y.gate.open < .5) continue; /* 앞을 막은 차는 먼저 지나가게 둔다 */ for (const k of [0, 6, 12, 18]) { if (Y.s + k > Y.L) break; const p = onPath(Y, Y.s + k); if (!Y.gate || (p[0] - Y.gate.x) * Y.gate.nx + (p[1] - Y.gate.z) * Y.gate.nz > 5) addOb?.(p[0], a.motion[5], p[1], 1.4, 1, Y); } } // 지나던 차들이 멈춰 준다
    let searching = 0;
    for (const run of [...runs]) {
      const { ag } = run, m = ag.motion;
      run.t += dt;
      if (ag.em !== run) { end(run, 'gone'); continue; }
      if (!run.carry && run.state !== 'haul' && hypot(run.x - px, run.z - pz) > LOST) { end(run, 'far'); continue; }
      if (run.away) { distant(run); continue; }
      // 돌아오는 길이 플레이어에게서 너무 멀어 교통이 거뒀다: 같은 길의 더 앞에서 이어 온다
      if (run.far && (!ag.active || ag.spawnN !== run.spawn) && run.state === 'drive' && !run.carry && ag.condition !== 0 && (run.lifts = (run.lifts || 0) + 1) < 4) { run.far = false; hop(run, now); continue; }
      if (!ag.active || ag.spawnN !== run.spawn || ag.condition === 0) { end(run, 'gone'); continue; }
      ag.quiet = run.quiet;
      run.far = hypot(m[4] - px, m[6] - pz) > 750;
      if (run.state === 'there') { ag.sig = 3; if (run.tuck) kerb.step(run, dt); if (ag.yard && run.tuck) m[2] = 0; else if (m[2] < 1e5) m[2] = HOLD; continue; }
      if (run.tuck && run.state === 'drive') { if (!kerb.step(run, dt)) arrive(run); continue; }
      // Count only on a frame with an active detour. New searches
      // begin work on the following frame.
      if (run.search && !searching) for (const r of runs) if (r.search) searching++;
      by.watch(run, dt, searching || 1);
      if (run.lostWay) { end(run, 'stuck'); continue; }
      if (run.state !== 'drive' || run.job || !run.plan) continue;
      // A U-turn is also part of the ride. Keep the passenger's existing
      // stuck clock through a blocked sweep, without counting garage stops.
      if (ag.yard && !(ag.wild && run.carry && ag.yard.by === 'turn')) continue;
      if (run.carry) {
        if (hypot(m[4] - run.sx, m[6] - run.sz) < 2) run.sat += dt;
        else { run.sat = 0; run.sx = m[4]; run.sz = m[6]; }
      }
      const calm = KINDS[run.kind]?.calm, ride = ag.wild ? 60 : calm ? 180 : RIDE;
      if (ag.yard) { if (run.sat > ride) failed(run, 'stuck'); continue; }
      const p = run.plan;
      let d = left(ag, p);
      // 길 그래프가 다시 만들어졌거나 다른 길로 들어섰거나 신고 자리가 옮겨졌다: 지금 있는 데서 다시 찾는다
      if (run.carry) {
        if (d < 0 || p.e.dead) { if (ag.edge?.dead && (run.lost += dt) > 30) failed(run, 'road'); else again(run); continue; }
        if (run.stage && d < STAGE && ag.edge === p.e) { const t = run.bound; if (t) t.done = true; again(run); /* 길이 새로 받아지기 전에 토막 끝에 닿았다 */ if (run.job || !run.plan || run.state !== 'drive') continue; d = left(ag, run.plan); }
      }
      else if (d < 0 || p.e.dead || run.look === 1) {
        if ((run.lost += dt) > 12) { end(run, 'stuck'); continue; }
        if (run.wait > now) continue;
        run.wait = now + .7;
        const q = plan(run.o, ag);
        if (!q) continue;
        run.plan = q; run.look = 0; run.lost = 0; follow(run); d = q.d;
      }
      run.lost = 0; run.left = run.stage ? d + beyond(run) : d;
      if (!run.stage && run.lane < 0 && !ag.hl && d < 90) {
        const { e, s, tree } = run.plan, a = ag.edge;
        if (a === e) ag.hl = { a: run, s, t: 0 };
        // The pickup may be just beyond the next node. Carry the hail over
        // that seam (traffic/index.js subtracts a.L), never round a turn.
        else if (run.kind === 'taxi' && !run.carry && s < 40 && !a.ring && !a.ys && !a.ly && !e.ly &&
          tree.get(a)?.n === e && a.dx1 * e.dx0 + a.dz1 * e.dz0 > .97)
          ag.hl = { a: run, s: a.L + s, t: 0 };
      }
      if (abs(d - run.d0) > 2) { run.d0 = d; run.still = 0; } else run.still += dt;
      const near = hypot(m[4] - run.x, m[6] - run.z);
      // 달리고는 있는데 목적지에 가까워지지 않는다: 길 자료가 끊겨 같은 동네를 돌고 있다(서귀포에서 본 일)
      if (run.carry) { if (near < run.best - 100) { run.best = near; run.lag = 0; } else if (near > 260 && (run.lag += dt) > CIRCLE) { failed(run, 'stuck'); continue; } }
      if (run.stage) { if (d < 3 || run.sat > ride) failed(run, 'stuck'); continue; } // 더 갈 길이 없다
      if (calm && ag.edge === run.plan.e && (d < 1.2 && m[1] < .4 || run.still > 40 && d < 15) && offKerb(ag) > KERB * (ag.wild ? 1 + (run.passed || 0) : 1) && passOn(run)) continue; // 총알택시는 지나칠 때마다 조금 더 떨어진 데서도 내려 준다
      if (d < 1.2 && m[1] < .4 || calm && run.still > 40 && d < 15 && ag.edge === run.plan.e || !calm && (NEARLY.some(([t, r]) => run.still > t && d < r) && ag.edge === run.plan.e && near >= run.o.min || run.still > BESIDE[0] && near < max(BESIDE[1], !run.carry && run.walk || 0) && abs(m[5] - run.y) < 3)) { if (calm || !kerb.begin(run) || run.o.early) arrive(run); }
      else if (run.carry) { if (run.sat > ride) failed(run, 'stuck'); }
      // A delayed path still starts at the stopped vehicle. Moving the
      // vehicle now would discard the path and restart the same wait.
      else if (!run.search && run.still > JAM && d > 90 && c.canRetire(ag, px, pz) && !(run.hop > now)) hop(run, now);
      else if (run.still > (KINDS[run.kind]?.still ?? 45)) end(run, 'stuck');
    }
    for (const s of services) try { s.frame?.(dt, now, addOb); } catch (e) { if (!s.bad) console.warn('[dispatch]', s.bad = e); }
  }

  // ---- 맡은 일마다 모듈 하나. frame(dt, now, addOb): 매 프레임, addOb(x, y, z, 반지름, 1, 대상)으로 차들이 피해 갈 자리를 알린다 ----
  const services = [];
  const api = {
    turns, call, post, puppet, adopt, lowSpec: !!c.lowSpec, shove: (p, r) => c.coll?.push?.(p, r, p.y + .5), frame, speed, strength: force, stats, runs, homes, by, kerb, nearest, island: (x, z) => !!isle(x, z), startAt, front, setBases, yard: yardStep, draw: c.draw, surf: c.surf,
    bases: kind => DB?.[kind] || [],
    get why() { return why; }, get doors() { return F; }, signals, get now() { return clock; },
    /** 플레이어 둘레에 이 종류의 차가 지금 비어 있나 */
    free: kind => runs.length < LIMIT && has(kind),
    eta(kind, x, z) { const from = KINDS[kind]?.base; if (!from || ![from].flat().some(k => DB?.[k]?.length)) return null; const n = basesNear(from, x, z, REACH[1], 1, b => force.free(b, kind) > 0)[0]; return n ? arrival(n[0]) : Infinity; },
    add(s) { services.push(s); return () => { const i = services.indexOf(s); if (i >= 0) services.splice(i, 1); }; },
    services,
    /** 거리의 차를 빌려 쓰는 것(상금 레이스 racing/rivals.js)에 넘기는 교통의 도구 */
    street: c,
    /** 필요할 때 받는 일(근무 public/jobs/duty.js)에 여기 모듈들과 같은 도구를 준다 */
    open: make => make({ ...c, dispatch: api, G }),
    dispose() { for (const r of [...runs]) end(r, 'cancel', false, false); for (const h of [...homes]) drop(h.ag); for (const s of services) s.dispose?.(); services.length = 0; F?.dispose(); F = null; },
  };
  const join = p => p.then(m => { if (!c.closed()) services.push(m.createService({ ...c, dispatch: api, G })); }).catch(e => console.warn('[dispatch]', e));
  let F = null; // 경찰서, 소방서, 병원의 건물 (base-buildings.js)
  if (c.coll?.hits && c.scene) import('./base-buildings.js').then(m => { if (!c.closed()) F = m.createBaseBuildings(c, { bases: () => ['fire', 'hospital', 'police', 'box'].flatMap(k => DB?.[k] || []) }); }).catch(e => console.warn('[dispatch]', e));
  join(import('./ambulance.js'));
  join(import('./fires.js'));
  join(import('./traffic-stop.js')); // 경찰이 세운 차: 이야기하고 벌금
  join(import('./accident.js'));
  join(import('./wrecks.js'));
  join(import('./past-scene.js')); // 막힌 현장 옆을 번갈아 지나가는 차들
  join(import('./custody.js'));   // 체포된 플레이어를 경찰서로 (api.custody)
  join(import('./stranded.js'));  // 긴급차를 빼앗긴 대원들
  join(import('./called-taxi.js')); // 부른 택시 (api.taxi)
  join(import('./incidents.js')); // 저절로 일어나는 사건: 접촉사고, 싸움, 날치기, 갑자기 쓰러지는 사람
  return api;
}
