// [BLDG-B] Regional cyclists beyond the bank paths (out of the bundle; public/traffic-ext/regional.js cyclists() runs it next to cyclists.js):
// - River park paths: the cycle (k 0) and shared (k 2) paths of the riverside parks along the Taehwa, Geumho, Yeongsan and Gapcheon
//   (public/props/river-parks.json, scripts/bake-river-parks.mjs: OSM where mapped, else estimated), ridden on their surface (drawn 0.05 m
//   over the highest ground across them), keeping 0.6 m right of the line.
// - City streets in the cities known for cycling (public bike schemes and cycle lanes in Sejong, Daejeon and Changwon), and every
//   province at its own share of trips by bike (BIKE_SHARE, national travel survey 2021, Sejong = 1): riders on the
//   regional street graph near the player (classes 2 to 4, not expressways or trunk roads), at the right kerb of the road (half width
//   less 0.7 m), going on at each junction along the straightest street ahead. Riders obey the vehicle
//   through light at junctions and pedestrian crossings. At a level crossing whose alarm is on (props-ext/level-crossings.js shut(): the road points of
//   the crossing) a street rider waits XING_AHEAD m before it until the booms rise (Road Traffic Act art. 24 binds bicycles as vehicles).
// How many: a pool of N (8, low spec 4) generic bikes ridden by the game's citizens (cycle-rider.js, its own InstancedMesh, hidden when
// nobody rides), by daytime (dayRide: none before 06:00, full 07:00 to 19:00, none after 21:00, times the regional pedestrian curve) and
// by place: up to PARK_SHARE of the pool within reach of a park path, and the city's street level (BIKE_CITIES) on its streets. All
// shares are ESTIMATED (no cycling counts in the repo). Riders appear and leave only out of view (ctx.unseen) or beyond 700 m.
import { createCycleFleet, cyclesReady } from './cycle-rider.js';
import { bikeObstacles, bikePose, rideWx, rideTemp, ridePm, RIDE_WX } from './cyclists.js';
export { rideWx, rideTemp, ridePm, RIDE_WX };
import { pedDensity } from '../npc/regional-crowd.js';
import { sunTimes } from '../lib/sun-times.js';

export const BIKE_CITIES = [
  // [name, lat, lon, full radius m, street level 0..1]
  ['Sejong', 36.4800, 127.2890, 6000, 1.0],
  ['Changwon', 35.2280, 128.6811, 7000, 0.8],
  ['Daejeon', 36.3504, 127.3845, 9000, 0.7],
];
export const XING_AHEAD = 6, XING_SIDE = 3;
// 건널목 앞인가: 앞 방향 (fx, fz)으로 0.3 ~ XING_AHEAD m, 옆으로 XING_SIDE m 안에 경보 중인 찻길 점이 있으면 참
export function xingAhead(x, z, fx, fz, pts) { for (const p of pts) { const dx = p[0] - x, dz = p[2] - z, a = dx * fx + dz * fz; if (a > .3 && a < XING_AHEAD && Math.abs(dx * fz - dz * fx) < XING_SIDE) return true; } return false; }
export const CITY_FADE = 3000, PARK_SHARE = 0.75, NEAR = 900, FAR = 700, SPAWN_MIN = 160, SPAWN_MAX = 600;
const hs = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const cellKey = (i, j) => i * 100003 + j;
// daytime window (0..1): 06:00 none, 07:00 full, 19:00 full, 21:00 none.
// With sun = { rise, set } (lib/sun-times.js, that day at that place) the window follows the daylight but never runs
// longer than the summer one: the ramp starts an hour before sunrise (not before 06:00) and the fade starts an hour
// after sunset (not after 19:00). Winter: 06:38 to 18:14 full in Seoul in December. ESTIMATED (no hourly ride counts by season)
export function dayRide(h, sun) {
  if (!Number.isFinite(h)) return 0;
  h = ((h % 24) + 24) % 24;
  const a = sun ? Math.max(6, sun.rise - 1) : 6, b = sun ? Math.min(19, sun.set + 1) : 19;
  return h < a || h >= b + 2 ? 0 : h < a + 1 ? h - a : h <= b ? 1 : 1 - (h - b) / 2;
}
// 시도별 자전거 통행 분담률(%, 국가교통조사 2021, 국회도서관 지방정책정보 자료집의 '시도별 통행수단별 분담률' 표, 전국 1.53).
// 세종(2.57)을 길 몫 1로 놓은 비가 그 시도 어디서나 길 자전거 몫이다(시도 평균이라 도시와 시골 차이는 없음, 단순화). 세 도시 원(BIKE_CITIES)이
// 더 크면 그것. 시도는 korea-atlas 짧은 이름(ctx.sido)
export const BIKE_SHARE = { 서울: 1.83, 부산: 1.30, 대구: 1.30, 인천: 1.66, 광주: 0.97, 대전: 1.85, 울산: 1.59, 세종: 2.57, 경기: 1.38, 강원: 1.45, 충북: 1.78, 충남: 1.62, 전북: 1.95, 전남: 1.24, 경북: 1.59, 경남: 1.38, 제주: 0.24 };
export const BIKE_REF = 2.57;
export const sidoLevel = sido => Math.min(1, (BIKE_SHARE[sido] ?? 0) / BIKE_REF);
// street level at a point: the strongest cycling city in reach, or the province's share
export function cityLevel(x, z, O, sido = null) {
  let best = 0, name = null;
  for (const [n, la, lo, r, lv] of BIKE_CITIES) {
    const d = Math.hypot((lo - O.lon) * O.kx - x, (O.lat - la) * O.kz - z), w = lv * (d <= r ? 1 : Math.max(0, 1 - (d - r) / CITY_FADE));
    if (w > best) { best = w; name = n; }
  }
  const sl = sido ? sidoLevel(sido) : 0;
  if (sl > best) { best = sl; name = sido; }
  return { w: best, name };
}

// A shared vehicle stop line, with 0.9 m for the bicycle's front wheel.
// The active graph owns both junction and mid-block lights. Never retain
// their indices after a road rebuild or stop an already committed rider.
function stopGap(ctx, e, s, distance, now, phase) {
  if (!ctx.signalPhaseState || (!e.ms && !(e.el >= 0))) return Infinity;
  const lights = ctx.graph.lights;
  let gap = Infinity;
  if (e.el >= 0 && !ctx.inBox(e)) {
    const d = e.L - ctx.stopRem(e) - .9 - s;
    if (d >= 0 && d <= distance + 8) {
      const light = lights[e.el];
      if (light && !ctx.flashing(light) && ctx.signalPhaseState(light, now, e.ea, phase).veh >= .5) gap = d;
    }
  }
  // Mid-block crossings are not necessarily in distance order.
  if (e.ms) for (const row of e.ms) {
    const d = (e.hd?.mid?.get(row) ?? row[0] - 3.7) - .9 - s;
    if (d < 0 || d >= gap || d > distance + 8) continue;
    const light = lights[row[1]];
    if (light && !ctx.flashing(light) && ctx.signalPhaseState(light, now, row[2], phase).veh >= .5) gap = d;
  }
  return gap;
}

// parks: river-parks.json; ctx: { THREE, scene, heightAt, unseen, lowSpec, graph: { edges, nodes, edgeBuckets }, origin, sido?(x, z), okEdge?(e) }
export function createCityCyclists(parks, ctx) {
  const { THREE } = ctx, N = ctx.lowSpec ? 4 : 8;
  const paths = [], phase = {}, sample = [], frame = [];
  for (const r of parks?.rivers || []) for (const q of r.paths) {
    if (q.k === 1) continue;
    const p = q.pts, cum = [0]; for (let i = 2; i < p.length; i += 2) cum.push(cum.at(-1) + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
    if (cum.at(-1) < 60) continue;
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); }
    paths.push({ river: r.id, p, cum, L: cum.at(-1), hw: (q.w || 3) / 2, box: [x0, x1, z0, z1] });
  }
  let mesh = null, fleet = null;
  const riders = Array.from({ length: N }, (_, i) => ({ i, on: false, kind: '', path: null, e: null, s: 0, dir: 1, v: 5 }));
  const stats = { riding: 0, park: 0, street: 0, held: 0, spawns: 0, city: null, want: 0 };
  // point [x, z, dx, dz] at s on a flat [x, z, ...] line with cumulative lengths
  const at = (p, cum, s) => {
    let lo = 0, hi = cum.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; }
    const t = (s - cum[lo]) / ((cum[hi] - cum[lo]) || 1), a = lo * 2, b = hi * 2;
    sample[2] = p[b] - p[a]; sample[3] = p[b + 1] - p[a + 1];
    sample[0] = p[a] + sample[2] * t; sample[1] = p[a + 1] + sample[3] * t;
    return sample;
  };
  const nearBox = (pa, px, pz, r) => px > pa.box[0] - r && px < pa.box[1] + r && pz > pa.box[2] - r && pz < pa.box[3] + r;
  const okEdge = ctx.okEdge || (e => e && e.kr && !e.dead && e.c >= 2 && e.c <= 4 && e.L > 8);
  const G = () => ctx.graph;
  // street edges with a middle 160 to 600 m from the player
  function streetEdges(px, pz) {
    const g = G(); if (!g?.edgeBuckets) return [];
    const out = [], B = 250, i0 = Math.floor(px / B), j0 = Math.floor(pz / B);
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (const id of g.edgeBuckets.get(cellKey(i0 + a, j0 + b)) || []) { const e = g.edges[id]; if (okEdge(e)) { const d = Math.hypot(e.mx - px, e.mz - pz); if (d > SPAWN_MIN && d < SPAWN_MAX) out.push(e); } }
    return out;
  }
  function ensureMesh() {
    if (mesh) return mesh;
    fleet = createCycleFleet(THREE, ctx.scene, ctx.name || 'regional-cyclists-city', riders);
    mesh = fleet.mesh;
    return mesh;
  }
  // world pose of a rider: [x, y, z, yaw]
  function placeAt(out, x, y, z, fx, fz) {
    out[0] = x; out[1] = y; out[2] = z; out[3] = Math.atan2(fx, fz);
    if (out === frame) { out[4] = fx; out[5] = fz; }
    return out;
  }
  function pose(r, out = []) {
    if (r.kind === 'park') {
      const pa = r.path, [x, z, dx, dz] = at(pa.p, pa.cum, Math.max(0, Math.min(pa.L, r.s))), l = Math.sqrt(dx * dx + dz * dz) || 1, fx = dx / l * r.dir, fz = dz / l * r.dir;
      const off = Math.min(0.6, pa.hw * 0.5), ox = x - fz * off, oz = z + fx * off;
      // the path top: 0.05 m over the highest ground across it (river-parks.js), so the wheels sit on it, not in it
      const y = Math.max(ctx.heightAt(x, z), ctx.heightAt(ox, oz), ctx.heightAt(x + fz * pa.hw, z - fx * pa.hw)) + 0.05;
      return placeAt(out, ox, y, oz, fx, fz);
    }
    const e = r.e, [x, z, dx, dz] = at(e.pts, e.cumLen, Math.max(0, Math.min(e.L, r.s))), l = Math.sqrt(dx * dx + dz * dz) || 1, fx = dx / l, fz = dz / l;
    const off = Math.max(1, (e.w || 6) / 2 - 0.7), ox = x - fz * off, oz = z + fx * off;
    return placeAt(out, ox, ctx.heightAt(ox, oz), oz, fx, fz);
  }
  function spawnPark(r, px, pz, now) {
    const cand = paths.filter(pa => nearBox(pa, px, pz, SPAWN_MAX));
    for (let k = 0; k < 6 && cand.length; k++) {
      const pa = cand[Math.floor(hs(r.i + now, k) * cand.length)], s = hs(now * 1.3 + r.i, k + 9) * pa.L, [x, z] = at(pa.p, pa.cum, s), d = Math.hypot(x - px, z - pz);
      if (d < SPAWN_MIN || d > SPAWN_MAX || !ctx.unseen(x, z, px, pz)) continue;
      Object.assign(r, { on: true, kind: 'park', path: pa, e: null, s, dir: hs(r.i, now + k) < 0.5 ? 1 : -1, v: 4 + hs(r.i * 7, now) * 2.5 }); stats.spawns++; return true;
    }
    return false;
  }
  function spawnStreet(r, px, pz, now, cand) {
    for (let k = 0; k < 6 && cand.length; k++) {
      const e = cand[Math.floor(hs(r.i * 3 + now, k + 2) * cand.length)], s = hs(now * 0.7 + r.i, k + 5) * e.L, [x, z] = at(e.pts, e.cumLen, s);
      if (!ctx.unseen(x, z, px, pz)) continue;
      Object.assign(r, { on: true, kind: 'street', path: null, e, s, dir: 1, v: 3.8 + hs(r.i * 5, now) * 1.8 }); stats.spawns++; return true;
    }
    return false;
  }
  // on along the straightest street out of the edge's end node (a U-turn only when there is no other way)
  function nextEdge(e) {
    const g = G(), out = g?.nodes?.[e.v]?.[3] || [];
    let best = null, bd = -2, back = null;
    for (const id of out) { const n = g.edges[id]; if (!okEdge(n)) continue; if (n.v === e.u) { back = n; continue; } const c = e.dx1 * n.dx0 + e.dz1 * n.dz0; if (c > bd) { bd = c; best = n; } }
    return best || back;
  }
  // 시도: 1 km 칸마다 한 번 (ctx.sido(x, z), 없으면 null)
  let sdK = '', sd = null;
  const sidoAt = (x, z) => { const k = Math.floor(x / 1000) + ',' + Math.floor(z / 1000); if (k !== sdK) { sdK = k; sd = ctx.sido?.(x, z) ?? null; } return sd; };
  function update(dt, px, pz, hour, now) {
    const nearPark = paths.some(pa => nearBox(pa, px, pz, NEAR)), C = ctx.origin ? cityLevel(px, pz, ctx.origin, sidoAt(px, pz)) : { w: 0, name: null };
    const O = ctx.origin, day = dayRide(hour, O && sunTimes(O.lat - pz / O.kz, O.lon + px / O.kx)) * Math.min(1, pedDensity(hour)) * rideWx() * rideTemp() * ridePm();
    const share = Math.min(1, (nearPark ? PARK_SHARE : 0) + C.w * 0.75), want = Math.round(N * day * share);
    stats.city = C.name; stats.want = want;
    if (!want && !riders.some(r => r.on)) { if (mesh?.visible) { mesh.visible = false; fleet.release(); } stats.riding = stats.park = stats.street = 0; return; }
    if (!mesh && !cyclesReady()) return;
    ensureMesh(); mesh.visible = true;
    // street riders take the city's part of the pool, the rest goes to the parks
    const streetN = C.w > 0 ? Math.round(want * (C.w * 0.75) / share) : 0;
    let cand = null, riding = 0, park = 0, street = 0, held = 0;
    const shut = ctx.scene?.userData?.trainsApi?.()?.shut?.() || [];
    for (const r of riders) {
      if (r.down > 0) {
        r.down -= dt;
        fleet.clear(r);
        continue;
      }
      let waiting = false, position, distance, pace = 1;
      if (r.on) {
        if (r.kind === 'park') { r.s += r.dir * r.v * dt; if (r.s < 0 || r.s > r.path.L) r.on = false; }
        else if (!okEdge(r.e)) r.on = false;
        else {
          if (shut.length) {
            const [x, , z, , fx, fz] = pose(r, frame);
            if (xingAhead(x, z, fx, fz, shut)) { held++; waiting = true; }
          }
          let left = waiting ? 0 : r.v * dt;
          while (left > 0) {
            const gap = stopGap(ctx, r.e, r.s, left, now, phase);
            // Brake over the last 8 m and clamp even a long update at the line.
            if (gap < 8) pace = Math.sqrt(gap / 8);
            const step = Math.min(gap, left * pace);
            r.s += step;
            if (step >= gap) { waiting = true; break; }
            if (r.s <= r.e.L) break;
            const n = nextEdge(r.e);
            if (!n) { r.on = false; break; }
            left = r.s - r.e.L;
            r.s = 0;
            r.e = n;
          }
        }
        if (r.on) {
          position = pose(r, frame);
          distance = Math.hypot(position[0] - px, position[2] - pz);
          if (distance > FAR || r.i >= want && distance > SPAWN_MIN && ctx.unseen(position[0], position[2], px, pz)) r.on = false;
        }
      }
      if (!r.on && r.i < want) {
        position = null; waiting = false; pace = 1;
        const streetsNow = riders.filter(q => q.on && q.kind === 'street').length;
        if (streetsNow < streetN && (cand ||= streetEdges(px, pz)).length) spawnStreet(r, px, pz, Math.floor(now), cand);
        else if (nearPark) spawnPark(r, px, pz, Math.floor(now));
      }
      if (r.on) {
        const [x, y, z, yaw, fx, fz] = position || pose(r, frame);
        bikePose(r, x, y, z, fx, fz, waiting ? 0 : r.v * pace);
        fleet.place(r, x, y, z, yaw, waiting ? 0 : dt * pace, position ? distance : Math.hypot(x - px, z - pz));
        riding++;
        r.kind === 'park' ? park++ : street++;
      } else fleet.clear(r);
    }
    fleet.commit();
    Object.assign(stats, { riding, park, street, held });
  }
  function dispose() { if (mesh) { fleet.dispose(); mesh = fleet = null; } }
  // parked (the other pool runs): hide the empty mesh so it costs no draw call
  const rest = () => { if (mesh?.visible && !riders.some(r => r.on)) { mesh.visible = false; fleet.release(); } };
  return { update, dispose, rest, stats, riders, paths, pose, obs: bikeObstacles(riders) };
}

// 서울: 한강공원 자전거길(cyclists.js, bike-paths-seoul.json)과 서울 길 자전거(이 파일: 시도 몫 서울 1.83 / 2.57, 서울 그래프는
// c 0 고속, 1 간선, 2 그 밖이라 1, 2). ctx는 createCityCyclists와 같고, update(dt, px, pz, 게임 시각, now)
export function seoulCyclists(ctx) {
  let A = null, gone = false;
  import('./cyclists.js').then(m => fetch(new URL('./bike-paths-seoul.json', import.meta.url).href).then(r => (r.ok ? r.json() : null)).then(d => { if (d && !gone) A = m.createCyclists(d, ctx); })).catch(() => {});
  const B = createCityCyclists(null, { ...ctx, name: 'seoul-cyclists-city', sido: () => '서울', okEdge: e => e && !e.kr && !e.dead && e.c >= 1 && e.c <= 2 && e.L > 8 });
  return {
    update: (dt, px, pz, h, now) => { A?.update(dt, px, pz, h, now); B.update(dt, px, pz, h, now); },
    rest: () => { A?.rest?.(); B.rest(); },
    get stats() { return { ...(A?.stats || { riding: 0 }), city: B.stats }; }, get inner() { return A; }, get city() { return B; },
    dispose: () => { gone = true; A?.dispose(); B.dispose(); },
  };
}
