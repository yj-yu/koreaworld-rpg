// [BLDG-B] Intercity express coach routes between the metro cities on the regional expressways (estimated: no real timetable, route
// list or frequency data in the repo; the city pairs, departures per day and service hours below are estimates, the coaches generic).
// Loaded by src/traffic/index.js with the regional traffic (lazy, like terminals.js).
// - ROUTES: city pairs with estimated departures per day each way. A route runs both ways (A to B and B to A: two route directions).
// - plan(edges, e0, px, pz): every live expressway edge (c 0) of the regional graph whose middle lies in the corridor of a route direction
//   (projected between 3 % and 97 % along the straight A to B line, within max(12 km, 20 % of its length) of it) and that heads the
//   same way (cosine of its heading with A to B over 0.35) gets that direction in e.icr. entryFor(k, px, pz, ok) picks where a coach
//   comes in when it starts: of the direction's edges heading towards the player, the one starting farthest away within 650 m (the
//   traffic manager retires coaches beyond 700 m) that ok accepts, so the coach comes in upstream and passes the player.
// - Timetable: departures every H = SERVICE_S / perDay s, a phase by a hash of the direction; due(now) hands out the directions with a
//   departure since the last call that have an entry here, so coaches come by at intervals (H about 4 to 13 min per direction; the
//   directions sharing one expressway add up). Service 05:30 to 23:30 (estimated), off otherwise.
// - The traffic manager starts one of its intercity coach slots at the entry (out of view only, else the departure waits up to 60 s),
//   and at each junction the coach takes the expressway edge heading most towards its destination city (score in chooseNextEdge).
import { lunarPhase, summerPeak } from '../lib/kr-holidays.js';
export const CITIES = {
  seoul: ['서울', 'Seoul', 37.5665, 126.978], busan: ['부산', 'Busan', 35.1796, 129.0756], daegu: ['대구', 'Daegu', 35.8714, 128.6014],
  incheon: ['인천', 'Incheon', 37.4563, 126.7052], gwangju: ['광주', 'Gwangju', 35.1595, 126.8526], daejeon: ['대전', 'Daejeon', 36.3504, 127.3845],
  ulsan: ['울산', 'Ulsan', 35.5384, 129.3114], sejong: ['세종', 'Sejong', 36.48, 127.289],
  // [BLDG-B] large cities outside the metro list (approximate centres): most express coaches on the Gyeongbu and the southern expressways
  // run to them (gpu-a shots-1213-j 1: by Daejeon on the Gyeongbu about 27 departures an hour both ways from the metro pairs alone)
  changwon: ['창원', 'Changwon', 35.228, 128.6811], pohang: ['포항', 'Pohang', 36.019, 129.3435], jeonju: ['전주', 'Jeonju', 35.8242, 127.148],
  gumi: ['구미', 'Gumi', 36.1195, 128.3446], jinju: ['진주', 'Jinju', 35.18, 128.1076], cheongju: ['청주', 'Cheongju', 36.6424, 127.489],
  gyeongju: ['경주', 'Gyeongju', 35.8562, 129.2247],
};
// [from, to, departures per day each way] (estimated)
export const ROUTES = [
  ['seoul', 'busan', 80], ['seoul', 'daegu', 60], ['seoul', 'daejeon', 90], ['seoul', 'gwangju', 80], ['seoul', 'ulsan', 40],
  ['seoul', 'sejong', 50], ['incheon', 'busan', 15], ['incheon', 'daejeon', 25], ['incheon', 'gwangju', 20], ['busan', 'daegu', 40],
  ['busan', 'gwangju', 30], ['busan', 'ulsan', 40], ['daejeon', 'daegu', 30], ['daejeon', 'gwangju', 30], ['daejeon', 'busan', 30],
  ['daegu', 'gwangju', 20], ['daegu', 'ulsan', 20],
  ['seoul', 'changwon', 50], ['seoul', 'pohang', 40], ['seoul', 'jeonju', 60], ['seoul', 'gumi', 30], ['seoul', 'jinju', 40],
  ['seoul', 'cheongju', 70], ['seoul', 'gyeongju', 20], ['daejeon', 'changwon', 15], ['incheon', 'jeonju', 15],
];
export const LUNAR_EXTRA = 1.1;
// 여름 휴가철 특별교통대책 기간(kr-holidays summerPeak): 버스, 철도 운행 평시 대비 11% 늘림 (국토교통부 하계 휴가철 특별교통대책 발표)
export const SUMMER_EXTRA = 1.11;
export const SERVICE = [5.5, 23.5], SERVICE_S = (SERVICE[1] - SERVICE[0]) * 3600;
// 심야 고속버스(심야 할증 노선): 막차 뒤 23:30부터 2:00까지 큰 노선에 띄엄띄엄 다닌다. 낮 출발의 NIGHT_SHARE 몫만(서울 경부선
// 부산행 심야 출발이 낮 시간당 출발의 약 3분의 1인 것을 어림, 추정). 출발 자리마다 고정된 몫으로 고름
export const NIGHT_SVC = [23.5, 2], NIGHT_SHARE = 0.3;
export const nightCoach = h => Number.isFinite(h) && (h >= NIGHT_SVC[0] || h < NIGHT_SVC[1]);
const COS = 0.35, WAIT = 60, ENTRY_R = 650;
const hs = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

export function createIntercity({ origin }) {
  const O = origin, xz = c => [(c[3] - O.lon) * O.kx, (O.lat - c[2]) * O.kz];
  // route directions: [from, to, perDay, ax, az, bx, bz, ux, uz, len, H, phase]
  const D = [];
  ROUTES.forEach(([a, b, n], i) => {
    for (const [f, t] of [[a, b], [b, a]]) {
      const [ax, az] = xz(CITIES[f]), [bx, bz] = xz(CITIES[t]), L = Math.hypot(bx - ax, bz - az), H = SERVICE_S / n;
      D.push({ f, t, n, ax, az, bx, bz, ux: (bx - ax) / L, uz: (bz - az) / L, L, H, ph: hs(i, f === a ? 1 : 2) * H, entry: null, list: [], last: NaN, wait: [] });
    }
  });
  const stats = { edges: 0, dirs: 0, departures: 0, starts: 0, waits: 0 };
  // the directions an expressway edge serves
  const dirsOf = e => {
    const P = e.pts, n = P.length, hx = P[n - 2] - P[0], hz = P[n - 1] - P[1], hl = Math.hypot(hx, hz) || 1, out = [];
    for (let k = 0; k < D.length; k++) {
      const d = D[k], rx = e.mx - d.ax, rz = e.mz - d.az, t = (rx * d.ux + rz * d.uz) / d.L;
      if (t < 0.03 || t > 0.97 || Math.abs(rx * d.uz - rz * d.ux) > Math.max(12000, d.L * 0.2)) continue;
      if ((hx * d.ux + hz * d.uz) / hl > COS) out.push(k);
    }
    return out;
  };
  function plan(edges, e0) {
    stats.edges = 0;
    for (const d of D) d.entry = null;
    for (const d of D) d.list = [];
    for (let i = e0; i < edges.length; i++) {
      const e = edges[i]; e.icr = null;
      if (e.dead || e.c !== 0) continue;
      const r = dirsOf(e); if (!r.length) continue;
      e.icr = r; stats.edges++;
      for (const k of r) D[k].list.push(e);
    }
    for (const d of D) d.entry = d.list.length ? d.list : null;
    stats.dirs = D.filter(d => d.entry).length;
    return stats;
  }
  const on = h => h >= SERVICE[0] && h < SERVICE[1];
  // departures since the last call for the directions with an entry here: [{ k, e, to: [x, z], name }]; a direction keeps up to two
  // waiting starts for WAIT s (the slot is busy or the entry in view)
  // 설날, 추석 연휴 특별수송: 고속버스 운행이 평시보다 약 10% 늘어난다 (2024 설 대책 보도의 지역 터미널 예, 추정으로 전국에 씀)
  let exT = -1e9, exV = 1;
  const extraNow = () => { const t = Date.now(); if (Math.abs(t - exT) > 5e3) { exT = t; exV = lunarPhase(t) ? LUNAR_EXTRA : summerPeak(t) ? SUMMER_EXTRA : 1; } return exV; };
  function due(now, hour) {
    const out = [];
    for (let k = 0; k < D.length; k++) {
      const d = D[k], j = Math.floor((now + d.ph) * extraNow() / d.H);
      const nt = !on(hour) && nightCoach(hour);
      if (!(on(hour) || nt) || !d.entry) { d.last = j; d.wait.length = 0; continue; }
      if (d.last === d.last && j > d.last && (!nt || ((j * 0.6180339887 + k * 0.1234) % 1) < NIGHT_SHARE)) { stats.departures++; if (d.wait.length < 2) d.wait.push(now); }
      d.last = j;
      while (d.wait.length && now - d.wait[0] > WAIT) { d.wait.shift(); stats.waits++; }
      if (d.wait.length) out.push({ k, to: [d.bx, d.bz], name: CITIES[d.f][1] + ' - ' + CITIES[d.t][1] });
    }
    return out;
  }
  // a start taken: its waiting departure is used
  const took = k => { D[k].wait.shift(); stats.starts++; };
  // [BLDG-B] where a coach of direction k comes in, on the expressway the player is beside (gpu-a shots-1213-j 1: by Daejeon the edge
  // starts were kilometres apart (edges up to 5.7 km) or on the other expressways of the corridor, so in 8 min 4 of 5 departures found no
  // entry and the one coach passed 370 m away): the direction's edge nearest the player within NEAR_R, and on it (or the edges before it,
  // e.v === next.u) the point nearest the player, going back STEP m at a time from MIN_BACK m before the player, that ok(x, z) accepts
  // (out of view, not too near) within ENTRY_R; entryS is where on the returned edge (m along it); none such: null (the departure
  // waits). With no edge of the direction within NEAR_R, as before: of its edges heading towards the player, the start farthest away
  // within ENTRY_R (the traffic manager retires coaches beyond 700 m) that ok accepts
  let entryS = 0;
  const NEAR_R = 250, MIN_BACK = 150, STEP = 25;
  const segNear = (e, px, pz) => {
    const P = e.pts; let bd = Infinity, bs = 0, acc = 0;
    for (let i = 0; i + 3 < P.length; i += 2) {
      const ax = P[i], az = P[i + 1], dx = P[i + 2] - ax, dz = P[i + 3] - az, l = Math.hypot(dx, dz) || 1e-9, t = Math.max(0, Math.min(l, ((px - ax) * dx + (pz - az) * dz) / l)), d = Math.hypot(px - ax - dx / l * t, pz - az - dz / l * t);
      if (d < bd) { bd = d; bs = acc + t; }
      acc += l;
    }
    return [bd, bs, acc];
  };
  const pointAt = (e, s) => {
    const P = e.pts; let acc = 0;
    for (let i = 0; i + 3 < P.length; i += 2) { const dx = P[i + 2] - P[i], dz = P[i + 3] - P[i + 1], l = Math.hypot(dx, dz); if (acc + l >= s || i + 4 >= P.length) { const t = l ? Math.max(0, Math.min(1, (s - acc) / l)) : 0; return [P[i] + dx * t, P[i + 1] + dz * t]; } acc += l; }
    return [P[0], P[1]];
  };
  const entryFor = (k, px, pz, ok) => {
    const list = D[k].list || [];
    let ne = null, nd = NEAR_R, ns = 0;
    for (const e of list) { if (e.dead) continue; const [d, s] = segNear(e, px, pz); if (d < nd) { nd = d; ne = e; ns = s; } }
    if (ne) {
      let e = ne, s = ns;
      const seen = new Set([e]);
      for (let b = MIN_BACK, back = MIN_BACK; b <= ENTRY_R; b += STEP, back = STEP) {
        s -= back;
        while (s < 0) {
          const pe = list.find(q => !q.dead && q.v === e.u && !seen.has(q)); if (!pe) { s = -Infinity; break; }
          seen.add(pe); e = pe; s += segNear(pe, px, pz)[2];
        }
        if (!(s >= 0)) break;
        const [x, z] = pointAt(e, s), [x1, z1] = pointAt(e, s + 15), dl = Math.hypot(x1 - x, z1 - z) || 1, lx = -(z1 - z) / dl * 10, lz = (x1 - x) / dl * 10;
        // with a margin: the coach stands in a lane beside the line and moves on, so 15 m on and 10 m to either side out of view too
        if ((x - px) ** 2 + (z - pz) ** 2 <= ENTRY_R * ENTRY_R && ok(x, z) && ok(x1, z1) && ok(x + lx, z + lz) && ok(x - lx, z - lz)) { entryS = s; return e; }
      }
      // none here now (in view, or the expressway behind not loaded): the departure waits rather than come in on another road
      return null;
    }
    entryS = 2;
    let best = null, bd = -1;
    for (const e of D[k].list || []) {
      if (e.dead) continue;
      const x = e.pts[0], z = e.pts[1], d2 = (x - px) ** 2 + (z - pz) ** 2;
      if (d2 > ENTRY_R * ENTRY_R || d2 <= bd || (px - x) * e.dx0 + (pz - z) * e.dz0 <= 0 || !ok(x, z)) continue;
      best = e; bd = d2;
    }
    return best;
  };
  const any = () => D.some(d => d.entry);
  return { plan, due, took, entryFor, get entryS() { return entryS; }, on, any, stats, dirs: D };
}
