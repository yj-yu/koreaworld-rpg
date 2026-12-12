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
export const CITIES = {
  seoul: ['서울', 'Seoul', 37.5665, 126.978], busan: ['부산', 'Busan', 35.1796, 129.0756], daegu: ['대구', 'Daegu', 35.8714, 128.6014],
  incheon: ['인천', 'Incheon', 37.4563, 126.7052], gwangju: ['광주', 'Gwangju', 35.1595, 126.8526], daejeon: ['대전', 'Daejeon', 36.3504, 127.3845],
  ulsan: ['울산', 'Ulsan', 35.5384, 129.3114], sejong: ['세종', 'Sejong', 36.48, 127.289],
};
// [from, to, departures per day each way] (estimated)
export const ROUTES = [
  ['seoul', 'busan', 80], ['seoul', 'daegu', 60], ['seoul', 'daejeon', 90], ['seoul', 'gwangju', 80], ['seoul', 'ulsan', 40],
  ['seoul', 'sejong', 50], ['incheon', 'busan', 15], ['incheon', 'daejeon', 25], ['incheon', 'gwangju', 20], ['busan', 'daegu', 40],
  ['busan', 'gwangju', 30], ['busan', 'ulsan', 40], ['daejeon', 'daegu', 30], ['daejeon', 'gwangju', 30], ['daejeon', 'busan', 30],
  ['daegu', 'gwangju', 20], ['daegu', 'ulsan', 20],
];
export const SERVICE = [5.5, 23.5], SERVICE_S = (SERVICE[1] - SERVICE[0]) * 3600;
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
  function due(now, hour) {
    const out = [];
    for (let k = 0; k < D.length; k++) {
      const d = D[k], j = Math.floor((now + d.ph) / d.H);
      if (!on(hour) || !d.entry) { d.last = j; d.wait.length = 0; continue; }
      if (d.last === d.last && j > d.last) { stats.departures++; if (d.wait.length < 2) d.wait.push(now); }
      d.last = j;
      while (d.wait.length && now - d.wait[0] > WAIT) { d.wait.shift(); stats.waits++; }
      if (d.wait.length) out.push({ k, to: [d.bx, d.bz], name: CITIES[d.f][1] + ' - ' + CITIES[d.t][1] });
    }
    return out;
  }
  // a start taken: its waiting departure is used
  const took = k => { D[k].wait.shift(); stats.starts++; };
  // where a coach of direction k comes in: of its edges heading towards the player, the start farthest away within ENTRY_R (the traffic
  // manager retires coaches beyond 700 m) that ok(x, z) accepts (out of view, not too near), so it passes the player
  const entryFor = (k, px, pz, ok) => {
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
  return { plan, due, took, entryFor, on, any, stats, dirs: D };
}
