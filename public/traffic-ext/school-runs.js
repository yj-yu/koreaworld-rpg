// [BLDG-B] Regional school runs (out of the bundle, loaded by src/traffic/index.js in regional cities).
// On weekdays around 08:00 and 16:00, small yellow school vans (traffic kind 'schoolvan', scripts/patches/school-van-agents.mjs) and
// parents' cars (ordinary car agents) drive to the gates of the regional schools bldg-d placed (public/props/school-yards.js: the
// school-yards mesh, one dirt plate per yard), pull in at the kerb with the right indicator, stand there a short while with the hazard
// lights on (vans 25 to 45 s, cars 10 to 25 s: the traffic's kerb stop, motion[2]) and drive on.
// Gate: the point of the nearest regional road (c 2 to 5) to the yard, within GATE_R m of its plate, on the carriageway whose kerb is on the
// school's side. Runs start out of sight, up to BACK m before the gate along the road leading to it, and follow that road to the gate.
// Generic and estimated: the hours, how many runs and the stop times are guesses (no school or traffic data); the gate is the nearest
// road, not a mapped entrance.
import { weekday } from './nightlife.js';
import { breakNow, suneungNow } from '../lib/kr-holidays.js';
export { weekday }; // 공휴일을 반영한 생활 요일 (src/traffic 학원 시간대도 이것을 쓴다)
export const GATE_R = 60, BACK = 260, NEAR = 700, VAN_DWELL = [25, 45], CAR_DWELL = [10, 25];
// runs a minute per gate at the peak of each window (estimated): vans and parents' cars
export const VAN_RATE = 0.5, CAR_RATE = 2;
const rh = (a, b) => { let h = Math.imul((a * 73856093) ^ (b * 19349663), 0x9e3779b1); h ^= h >>> 15; h = Math.imul(h, 0x85ebca6b); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
// 0..1: weekdays (Monday to Friday) 07:30 to 08:50, full 07:50 to 08:30 (to school); 15:30 to 16:50, full 15:50 to 16:30 (home)
export function schoolTime(h, wd) {
  if (!(wd >= 1 && wd <= 5) || !Number.isFinite(h)) return 0;
  const tri = (a, b, c, d) => (h <= a || h >= d ? 0 : h < b ? (h - a) / (b - a) : h <= c ? 1 : (d - h) / (d - c));
  return Math.max(tri(7.5, 7 + 50 / 60, 8.5, 8 + 50 / 60), tri(15.5, 15 + 50 / 60, 16.5, 16 + 50 / 60));
}
// 수능일 수험생 태워다 주기: 입실 마감 8:10(교육부 수능 시행 계획)까지 시험장 학교 앞에 부모 차가 몰린다. 시험장은 전국 1,300곳 남짓으로
//   학교 열 곳 중 한 곳 꼴이라 학교마다 해시로 SN_SITE 몫만 시험장으로 본다. 차 몫(SN_CAR, 분당)과 시간 모양은 추정
export const SN_SITE = 0.12, SN_CAR = 4;
export function suneungRun(h) { if (!Number.isFinite(h)) return 0; const a = 6.5, b = 7.2, c = 7.9, d = 8 + 10 / 60; return h <= a || h >= d ? 0 : h < b ? (h - a) / (b - a) : h <= c ? 1 : (d - h) / (d - c); }
export const snSite = k => rh(k.length * 31 + 7, [...k].reduce((s, ch) => s * 31 + ch.charCodeAt(0) | 0, 0)) < SN_SITE;
// yards from the school-yards mesh: the dirt plates (box scale Lx 50 to 80 by D 28 to 40) -> [{ x, z, Lx, D, ux, uz }]
export function yardsFromMesh(im) {
  const out = [];
  if (!im?.isInstancedMesh) return out;
  const M = im.instanceMatrix.array, C = im.instanceColor?.array;
  for (let i = 0; i < im.count; i++) {
    const o = i * 16, sx = Math.hypot(M[o], M[o + 1], M[o + 2]), sz = Math.hypot(M[o + 8], M[o + 9], M[o + 10]);
    if (sx < 49 || sx > 81 || sz < 27 || sz > 41) continue;
    // dirt colour (school-yards DIRT, linear): red over blue
    if (C && !(C[i * 3] > C[i * 3 + 2] * 2)) continue;
    out.push({ x: M[o + 12], z: M[o + 14], Lx: sx, D: sz, ux: M[o] / sx, uz: M[o + 2] / sx });
  }
  // schools beside a mapped sports ground (public/grounds/pitches) have no dirt plate: school-yards.js names that ground
  return im.userData?.realYards ? out.concat(im.userData.realYards) : out;
}
// distance from a point to a yard plate (0 inside)
export const yardDist = (y, x, z) => { const dx = x - y.x, dz = z - y.z, p = Math.abs(dx * y.ux + dz * y.uz) - y.Lx / 2, q = Math.abs(dz * y.ux - dx * y.uz) - y.D / 2; return Math.hypot(Math.max(0, p), Math.max(0, q)); };

// ctx: { scene, edgesNear(x, z, r), laneCount(e), laneOff(e, lane, s), at(e, s, off) -> [x, z], unseen(x, z), launch(kind, path, s, run) -> agent|null,
//   yards?: () => [...] (tests; 서울은 어린이보호구역 사각형 public/data/school-zones.json에서 18 m 뺀 학교 면), ok?: e => 쓸 길인지(없으면 e.kr), minC?: 정문 길 가장 큰 등급(지방 2, 서울 그래프는 0 고속, 1 간선, 2 그 밖이라 1) }
export function createSchoolRuns() {
  const gates = new Map(), stats = { yards: 0, gates: 0, vans: 0, cars: 0, stops: 0, vanStops: 0, carStops: 0, noSpawn: 0, w: 0 };
  let yt = 0, on = false, acc = new Map(), cx = null;
  // nearest kerb-side road point to a yard: { e, s, x, z }
  function gateOf(y, ctx) {
    let best = null, bd = GATE_R;
    for (const e of ctx.edgesNear(y.x, y.z, Math.max(y.Lx, y.D) / 2 + GATE_R + 20)) {
      if ((ctx.ok ? !ctx.ok(e) : !e.kr) || e.dead || e.ys || e.c < (ctx.minC ?? 2) || e.c > 5 || e.L < 30) continue;
      const P = e.pts, C = e.cumLen;
      for (let j = 0; j + 3 < P.length; j += 2) {
        const seg = Math.hypot(P[j + 2] - P[j], P[j + 3] - P[j + 1]);
        for (let t = 0; t <= seg; t += 4) {
          const s = C[j >> 1] + t; if (s < 20 || s > e.L - 10) continue;
          const [x, z] = ctx.at(e, s, 0), d = yardDist(y, x, z);
          if (d >= bd) continue;
          const n = ctx.laneCount(e), [kx, kz] = ctx.at(e, s, ctx.laneOff(e, n - 1, s));
          // the yard is on the kerb lane's side of this carriageway
          if ((y.x - x) * (kx - x) + (y.z - z) * (kz - z) <= 0) continue;
          bd = d; best = { e, s, x, z };
        }
      }
    }
    return best;
  }
  // the road leading to the gate, back from it: edges ending where the next one starts (straightest first), until BACK m
  function pathTo(g, ctx) {
    const path = [g.e];
    for (let c = g.e, L = g.s; L < BACK && path.length < 12;) {
      let best = null, bd = -2;
      for (const p of ctx.edgesNear(c.pts[0], c.pts[1], 40)) { if (p.v !== c.u || p.u === c.v || p.dead || p.ys || (ctx.ok ? !ctx.ok(p) : !p.kr) || path.includes(p)) continue; const d = p.dx1 * c.dx0 + p.dz1 * c.dz0; if (d > bd) { bd = d; best = p; } }
      if (!best || bd < 0.3) break;
      path.unshift(best); L += best.L; c = best;
    }
    return path;
  }
  // the furthest start out of sight along the path, at least 60 m before the gate: [path from there, s on its first edge] or null
  function startOn(path, g, ctx) {
    let back = g.s;
    for (let i = path.length - 1; i >= 0; i--) {
      const e = path[i], s1 = i === path.length - 1 ? g.s - 60 : e.L - 5;
      if (i < path.length - 1) back += e.L;
      for (let s = 5; s <= s1; s += 15) { const [x, z] = ctx.at(e, s, 0); if (ctx.unseen(x, z)) return [path.slice(i), s]; }
    }
    return null;
  }
  return {
    stats, gates,
    // school vans run only now (weekday window, a gate in reach)
    on: () => on,
    update(dt, now, px, pz, h, ctx) {
      cx = ctx;
      const t = schoolTime(h, weekday()), w = t && breakNow() ? 0 : t; // 방학에는 등하교 차가 없다 (lib/kr-holidays.js 추정 방학)
      const run = suneungRun(h), sn = run && suneungNow() ? run : 0; // 수능일 아침 시험장 앞 부모 차
      stats.w = w; stats.sn = sn;
      // gates from the yards drawn now (every 2 s; the props rebuild as the player moves)
      if ((yt -= dt) <= 0) {
        yt = 2;
        const Y = ctx.yards ? ctx.yards() : yardsFromMesh(ctx.scene?.getObjectByName('school-yards'));
        stats.yards = Y.length;
        const keep = new Set();
        for (const y of Y) {
          const k = Math.round(y.x) + ',' + Math.round(y.z); keep.add(k);
          const g0 = gates.get(k);
          if (g0 && !g0.e.dead) continue;
          const g = gateOf(y, ctx);
          if (g) { gates.set(k, { ...g, k, y }); for (const e of pathTo(g, ctx)) e.szR = 1; } else gates.delete(k); // 학교 앞 길은 어린이보호구역(30 km/h, src/traffic)
        }
        for (const k of gates.keys()) if (!keep.has(k)) gates.delete(k);
        stats.gates = gates.size;
      }
      on = (w > 0 || sn > 0) && [...gates.values()].some(g => Math.hypot(g.x - px, g.z - pz) < 1500 && (w > 0 || snSite(g.k)));
      if (!w && !sn) return;
      for (const g of gates.values()) {
        if (Math.hypot(g.x - px, g.z - pz) > NEAR) continue;
        const gs = sn > 0 && snSite(g.k) ? SN_CAR * sn : 0; if (!w && !gs) continue;
        // runs come at the window's rate, spread by a per-gate hash (accumulated, one launch at a time)
        let a = acc.get(g.k) || [rh(g.k.length, Math.round(g.x)), rh(Math.round(g.z), 7)];
        a = [a[0] + VAN_RATE * w * dt / 60, a[1] + (CAR_RATE * w + gs) * dt / 60];
        for (const [i, kind] of [[0, 'van'], [1, 'car']]) {
          if (a[i] < 1) continue;
          const path = pathTo(g, ctx), st = startOn(path, g, ctx);
          if (!st) { stats.noSpawn++; a[i] = 0.9; continue; }
          const dw = kind === 'van' ? VAN_DWELL : CAR_DWELL, run = { g, kind, path: st[0], dwell: dw[0] + rh(stats.vans + stats.cars, g.k.length) * (dw[1] - dw[0]), t0: now };
          const ag = ctx.launch(kind, st[0], st[1], run);
          if (ag) { a[i] -= 1; stats[kind === 'van' ? 'vans' : 'cars']++; } else a[i] = 0.9;
        }
        acc.set(g.k, a);
      }
    },
    // traffic hooks (src/traffic/index.js), only for a car with ag.sch (set by launch)
    // next edge on the way to the gate
    next(ag, cur) { const P = ag.sch.path, i = P.indexOf(cur); return i >= 0 && P[i + 1] && !P[i + 1].dead ? P[i + 1] : null; },
    // speed on the way: kerb from 50 m before the gate, right indicator, stop with the front at the gate, then the kerb stop (motion[2]
    // countdown, hazard lights) and the run is over. Returns the speed cap.
    speed(ag, e, s, sp, now) {
      const r = ag.sch, g = r.g;
      if (e !== g.e) { if (!r.path.includes(e)) ag.sch = null; return sp; }
      const d = g.s - s - ag.len * 0.5;
      if (d < -3) { ag.sch = null; return sp; }
      // pull in to the kerb only with the kerb lane clear beside and behind (a car or truck already there is not cut off)
      if (d < 50) { if (ag.kb > now || !cx?.kerbFree || cx.kerbFree(ag, e, s)) ag.kb = now + 1; else if (d < 3) { ag.sch = null; return sp; } ag.sig = 2; sp = Math.min(sp, Math.max(d > 1 ? 1.2 : 0, Math.sqrt(2.5 * Math.max(0, d)))); }
      // at the gate, or held up close to it by a car ahead (another run already standing at the gate): the stop is here (a car queued at
      // the kerb otherwise runs the traffic's go-round for a stopped car, which counts the kerb offset as already out and drives into it)
      if (ag.motion[1] < 0.3 && ag.kb > now && (d < 1.5 || d < 25 && ag._who === 0)) {
        ag.motion[2] = r.dwell; ag.sig = 3; ag.kb = now + r.dwell + 3; ag.sch = null;
        if (cx?.laneCount) ag.lane = cx.laneCount(e) - 1; // standing at the kerb: in the kerb lane, so cars coming along it stop behind
        stats.stops++; stats[r.kind === 'van' ? 'vanStops' : 'carStops']++;
        return 0;
      }
      return sp;
    },
    dispose() { gates.clear(); acc.clear(); },
  };
}
