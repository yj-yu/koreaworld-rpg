import { weekday } from './nightlife.js';
import { lunarPhase } from '../lib/kr-holidays.js';
import { snowRoads } from './regional.js';
import { near, restNet, smooth } from './rest-net.js';
// [BLDG-B] Regional expressway rest area traffic: cars and coaches pull into the rest area lots, stand a while and drive off again; a few
// trucks stay overnight. ESTIMATED throughout: there are no visit counts, dwell times or truck parking data in the repo, so every number
// below is a guess shaped like a usual Korean expressway rest area (busy by day, quiet at night, coaches 07:00 to 21:00, trucks parked
// from the evening to before dawn).
//
// The lots are the ones public/props/rest-areas.js draws (public/props/rest-areas.json, from OSM via Overture names, ODbL). It hands
// each placed lot over in scene.userData.restLots: the lot frame (o, u, n, hw), the first row nA, the lot ends lu0 and lu1, and the
// stalls its static cars left empty (bus row u; car rows [u, n, row k]). Vehicles here use only those empty stalls, so they never
// stand on a static car.
//
// Each lot nearby gets fixed actors (CAR_KINDS, COACH_N coaches, TRUCK_KINDS trucks). src/traffic/index.js binds every actor to one of
// its parked vehicle slots (kind = the parked kind number) when it refreshes the parked cars, and calls frame() every frame; frame
// moves the actors and poses their slots through ctx.pose. An actor:
//   away    hidden; it arrives when its gap is over and the start of its way in is out of view, 100 m or more from the player and
//           30 m or more from any other mover
//   in      drives in: along the road edge on the rest area side (right-hand traffic: the carriageway with the lot on its right),
//           up the ramp just beyond the lot's upstream end, along the cross lane to its aisle and nose first into a free stall
//   parked  stands in the stall for its dwell (trucks: until their morning hour)
//   out     backs out of the stall, drives along the aisle to the downstream end, down the ramp and away along the road edge; it is
//           hidden at the end of the way, or sooner once it is out of view and 120 m or more from the player
// One vehicle moves in a lot at a time: an arrival from its start to its stall, or a departure until it is down on the road edge, so
// lot moves never meet. On the road edge a mover holds while the front of the vehicle over its next stretch (stopping distance +
// 1.5 m) would come within 0.3 m of another mover, or of the next stretch of a mover with the right of way (the lower actor index).
// When a lot first comes near, actors that would be there by then stand parked at once (as the other parked vehicles appear).
const { floor: Mfloor, hypot: Mhypot, atan2: Matan2, min: Mmin, max: Mmax, sqrt: Msqrt, sin: Msin, abs: Mabs } = Math;
// parked kind numbers (src/traffic/index.js PK_K): 0 sedan, 1 sedan_l, 2 suv, 3 suv_mid, 4 kcar_box, 5 ev, 6 truck, 7 dump, 11 coach
export const CAR_KINDS = [0, 2, 1, 3, 5, 0, 2, 4], COACH_N = 2, TRUCK_KINDS = [6, 7, 6];
// seconds (game sim time): car visit 1.5 to 5 min, gap 0.5 to 2.5 min at busy hours (longer when quiet); coach visit 3 to 8 min
export const CAR_DWELL = [90, 300], CAR_GAP = [30, 150], COACH_DWELL = [180, 480], COACH_GAP = [60, 300], COACH_HOURS = [7, 21];
// trucks arrive 20:00 to 23:30 and leave 04:30 to 06:30 (a hash per truck)
export const TRUCK_IN = [20, 23.5], TRUCK_OUT = [4.5, 6.5];
// relative visits by hour (estimated; a rest area is busiest late morning to evening)
export const REST_SHARE = [0.25, 0.2, 0.15, 0.15, 0.2, 0.35, 0.55, 0.75, 0.9, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.95, 0.85, 0.7, 0.55, 0.4, 0.3];
// the cross lanes (road edge ramp, aisle to aisle) run END m beyond the lot ends, clear of the stall rows
export const NEAR_R = 220, APPROACH = 120, EXIT = 300, EDGE = 2.5, END = 5;
// [BLDG-B] the road edge beyond the ramps follows the expressway (ctx.roads, class 0 road segments) for up to ROAD_LEN m, traced every
// ROAD_STEP m (gpu-a shots-1213-j 4: with a fixed straight APPROACH m leg, the start of every way in was in view or within 100 m of a
// player standing in the lot, so in 6 min nothing came in). An arrival starts at the point of that edge nearest the ramp that is out of
// view and 100 m or more away (past 300 m every point counts as out of view), so it is seen driving the last stretch and up the ramp.
// Without ctx.roads (or no road found) the straight legs are used as before
export const ROAD_LEN = 500, ROAD_STEP = 10, START_STEP = 20;
const V_ROAD = 16, V_LOT = 4.5, V_REV = 1.5, ACC = 2, HOLD_MAX = 8;
const rh = (a, b, c = 0) => { const s = Msin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Mfloor(s); };
// visits by day: the expressways carry more on Saturdays, Sundays and public holidays and most on the Seollal and Chuseok holidays
// (the usual national expressway counts: about 4.6 million vehicles a weekday, 5.2 at weekends, 5.5 over the lunar holidays and 6 on
// the day itself; ESTIMATED ratios of those round figures). Multiplies the hourly share (shorter gaps, fuller lots).
export const REST_DAY = { wd: 1, we: 1.13, lunar: 1.2, lunarDay: 1.3 };
let rdT = -1e9, rdV = 1;
export const restDayMul = (now = Date.now()) => {
  if (Math.abs(now - rdT) < 5e3) return rdV;
  rdT = now; const lp = lunarPhase(now), wd = weekday();
  return (rdV = lp === 2 ? REST_DAY.lunarDay : lp ? REST_DAY.lunar : wd === 0 || wd === 6 ? REST_DAY.we : REST_DAY.wd);
};
export const restShare = h => { const a = ((h % 24) + 24) % 24, i = Mfloor(a), f = a - i; return (REST_SHARE[i] * (1 - f) + REST_SHARE[(i + 1) % 24] * f) * restDayMul() * snowRoads(); };
const inBand = (h, a, b) => (a <= b ? h >= a && h < b : h >= a || h < b);
// a truck's night: [arrive, leave] hours
const truckNight = (lot, k) => [TRUCK_IN[0] + rh(lot.id, k, 1) * (TRUCK_IN[1] - TRUCK_IN[0]), TRUCK_OUT[0] + rh(lot.id, k, 2) * (TRUCK_OUT[1] - TRUCK_OUT[0])];

// a way: pieces [{ P: world points, S: running lengths, rev, big }]; local (u, n) points to world
// points beyond the ramp legs (more than 34 m past a lot end) are on the road edge: n is kept at the edge (a traced road edge curves
// away from the lot frame, its geometric n is not the lateral place any more)
const mkWay = (lot, parts) => parts.map(({ pts, rev, rc = 4 }) => {
  const nE = lot.hw + EDGE, u0 = Mmin(lot.lu0, lot.lu1) - 34, u1 = Mmax(lot.lu0, lot.lu1) + 34;
  const P = smooth(near(pts, rc)).map(([u, n]) => [lot.ox + lot.ux * u + lot.nx * n, lot.oz + lot.uz * u + lot.nz * n, u < u0 || u > u1 ? nE : n]), S = [0];
  for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Mhypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return { P, S, L: S.at(-1), rev };
});
// lot geometry for an actor: travel sign along u (traffic heading f = (nz, -nx) has the lot on its right), entry and exit ends, aisles
export function lotFrame(lot) {
  const sg = Math.sign(lot.nz * lot.ux - lot.nx * lot.uz) || 1, uIn = sg > 0 ? lot.lu0 : lot.lu1, uOut = sg > 0 ? lot.lu1 : lot.lu0, nR = lot.hw + EDGE, nF = lot.nA + 16;
  return { sg, uIn, uOut, nR, nF };
}
// stall: { bus: u } or { car: [u, n, k] } -> its aisle n, stall centre n, nose direction along n (+1 or -1)
const stallOf = (lot, st) => {
  // edge: the row's face on the aisle side
  if (st.bus !== undefined) return { u: st.bus, nK: lot.nA + 16, nS: lot.nA + 6, edge: lot.nA + 12, dn: -1, big: true };
  const [u, n, k] = st.car;
  return k === 0 ? { u, nK: lot.nA + 16, nS: n + 2.5, edge: n, dn: 1 } : k % 2 ? { u, nK: n + 8.5, nS: n + 2.5, edge: n + 5, dn: -1 } : { u, nK: n - 3.5, nS: n + 2.5, edge: n, dn: 1 };
};
// the road edge traced from local (u0, nR) along the road, dir +1 = downstream (travel direction), -1 = upstream: local points after
// the start; segs: [{ c, w, ax, az, bx, bz }]. Each step goes ROAD_STEP m on, snaps to the nearest road segment heading the same way
// (|cos| > 0.8) within its half width + EDGE + 8 m (the first step 25 m: where the road curves away from the lot frame, the straight
// ramp leg ends off it, Yeongam 20 m), and puts the point on the lot side at half width + EDGE
export function traceEdge(lot, u0, dir, segs) {
  const { sg, nR } = lotFrame(lot), out = [];
  let px = lot.ox + lot.ux * u0 + lot.nx * nR, pz = lot.oz + lot.uz * u0 + lot.nz * nR, fx = lot.ux * sg * dir, fz = lot.uz * sg * dir;
  for (let t = ROAD_STEP; t <= ROAD_LEN; t += ROAD_STEP) {
    const qx = px + fx * ROAD_STEP, qz = pz + fz * ROAD_STEP;
    let best = null, bd = Infinity;
    for (const g of segs) {
      const dx = g.bx - g.ax, dz = g.bz - g.az, l = Mhypot(dx, dz); if (l < 0.5) continue;
      const tx = dx / l, tz = dz / l; if (Mabs(tx * fx + tz * fz) < 0.8) continue;
      const k = Mmax(0, Mmin(l, (qx - g.ax) * tx + (qz - g.az) * tz)), cx = g.ax + tx * k, cz = g.az + tz * k, d = Mhypot(qx - cx, qz - cz);
      if (d < bd && d < g.w / 2 + EDGE + (t === ROAD_STEP ? 25 : 8)) { bd = d; best = [cx, cz, tx, tz, g.w]; }
    }
    if (!best) break;
    let [cx, cz, tx, tz, w] = best; if (tx * fx + tz * fz < 0) { tx = -tx; tz = -tz; }
    // the lot side: the side of the road the previous point is on
    const sd = (px - cx) * tz - (pz - cz) * tx >= 0 ? 1 : -1, nx = cx + tz * sd * (w / 2 + EDGE), nz = cz - tx * sd * (w / 2 + EDGE);
    // the road ends (or the loaded roads do): the snap stays at the end point
    if (Mhypot(nx - px, nz - pz) < ROAD_STEP / 2) break;
    px = nx; pz = nz; fx = tx; fz = tz;
    const ox = px - lot.ox, oz = pz - lot.oz;
    out.push([ox * lot.ux + oz * lot.uz, ox * lot.nx + oz * lot.nz]);
  }
  return out;
}
// A lot of the survey (props/rest-survey) has lanes of its own: rest-net.js.
const netOf = lot => lot.route ??= restNet(lot.net);
export function wayIn(lot, st, up) {
  if (lot.net) return netOf(lot).wayIn(st);
  const { sg, uIn, nR, nF } = lotFrame(lot), S = stallOf(lot, st), r = S.big ? 9 : 4.5;
  const pts = [...(up?.length ? up.slice().reverse() : [[uIn - sg * APPROACH, nR]]), [uIn - sg * 35, nR], [uIn - sg * END, nF]];
  if (Mabs(S.nK - nF) > 0.1) pts.push([uIn - sg * END, S.nK]);
  // into the stall straight for the last stretch before its face
  pts.push([S.u - sg * r, S.nK], [S.u, S.edge - S.dn * (S.big ? 2.5 : 1.5)], [S.u, S.nS]);
  return mkWay(lot, [{ pts, rc: S.big ? 5 : 3 }]);
}
export function wayOut(lot, st, down) {
  if (lot.net) return netOf(lot).wayOut(st);
  const { sg, uOut, nR, nF } = lotFrame(lot), S = stallOf(lot, st), r = S.big ? 10 : 5;
  // back out, tail swinging towards the entry end, so the nose faces the exit
  const back = [[S.u, S.nS], [S.u, S.edge - S.dn * (S.big ? 2.5 : 1.5)], [S.u - sg * r, S.nK]], fwd = [[S.u - sg * r, S.nK], [S.u + sg * 4, S.nK]];
  if (Mabs(S.nK - nF) > 0.1) fwd.push([uOut + sg * END, S.nK]);
  fwd.push([uOut + sg * END, nF], [uOut + sg * 35, nR], ...(down?.length ? down : [[uOut + sg * EXIT, nR]]));
  return mkWay(lot, [{ pts: back, rev: true, rc: S.big ? 5 : 3 }, { pts: fwd }]);
}
// position on a way at running length s: [x, z, yaw (heading the vehicle faces), n]
export function poseAt(way, s) {
  let k = 0; while (k < way.length - 1 && s > way[k].L) { s -= way[k].L; k++; }
  const w = way[k], S = w.S, P = w.P; s = Mmax(0, Mmin(w.L, s));
  let i = 1; while (i < S.length - 1 && S[i] < s) i++;
  const a = P[i - 1], b = P[i], f = (s - S[i - 1]) / ((S[i] - S[i - 1]) || 1), dx = b[0] - a[0], dz = b[1] - a[1];
  return [a[0] + dx * f, a[1] + dz * f, w.rev ? Matan2(-dx, -dz) : Matan2(dx, dz), a[2] + (b[2] - a[2]) * f, k];
}
const wayLen = way => way.reduce((t, w) => t + w.L, 0);

// footprint of a pose [x, z, yaw] for a parked kind (heading (sin yaw, cos yaw)): 4 corners
export const HL = { 11: 6.2, 7: 4.2, 6: 2.55, 4: 1.8 };
const HW = { 11: 1.25, 7: 1.2 };
export const foot = (p, j, l0, l1) => { const hl = HL[j] ?? 2.35, hw = HW[j] ?? 0.92, fx = Msin(p[2]), fz = Math.cos(p[2]), a = l1 ?? hl, b = l0 ?? -hl; return [[a, hw], [a, -hw], [b, -hw], [b, hw]].map(([l, w]) => [p[0] + fx * l + fz * w, p[1] + fz * l - fx * w]); };
// the leading 1.5 m of a vehicle in its direction of travel (the rear when backing)
const nose = (way, t, j) => { const p = poseAt(way, t), hl = HL[j] ?? 2.35; return way[p[4]].rev ? foot(p, j, -hl, -hl + 1.5) : foot(p, j, hl - 1.5, hl); };
// separating axis test of two footprints, overlapping by more than m (negative m: a clearance)
export const sat = (A, B, m = 0) => {
  for (const P of [A, B]) for (let i = 0; i < 4; i++) {
    const [x0, z0] = P[i], [x1, z1] = P[(i + 1) % 4], nx = z1 - z0, nz = x0 - x1, L = Mhypot(nx, nz) || 1;
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const [x, z] of A) { const v = (x * nx + z * nz) / L; a0 = Mmin(a0, v); a1 = Mmax(a1, v); }
    for (const [x, z] of B) { const v = (x * nx + z * nz) / L; b0 = Mmin(b0, v); b1 = Mmax(b1, v); }
    if (a1 - m < b0 || b1 - m < a0) return false;
  }
  return true;
};
// footprints of a mover's way from s0 to s1 (1 m apart)
const span = (a, s0, s1) => { const out = []; for (let t = s0; t <= Mmin(s1, a.L); t += 1) out.push(foot(poseAt(a.way, t), a.j)); return out; };
const ahead = (b, d) => (b.way ? span(b, b.s, b.s + d) : []);
// the lot is busy: an arrival is on its way in, or a departure has not yet come down to the road edge
const inLot = (lot, A) => A.some(b => b.st === 'in' || b.st === 'out' && b.n >= lot.nA - 2);
// a's way from s0 to s1 touches another mover (0.3 m clearance) or the next stretch of a mover with the right of way
function blocked(L, a, s0, s1) {
  const F = []; for (let t = s0 + 0.5; t <= Mmin(s1, a.L); t += 1) F.push(nose(a.way, t, a.j)); if (!F.length) return false;
  for (const b of L.A) {
    if (b === a || (b.st !== 'in' && b.st !== 'out') || a.hold > HOLD_MAX && L.A.indexOf(b) > L.A.indexOf(a)) continue;
    // a mover of a lower index has the right of way: its next stretch counts too (merges and crossings)
    // (not when a already stands on that stretch: b is behind a and waits for it)
    let nx = L.A.indexOf(b) < L.A.indexOf(a) ? ahead(b, 2 + b.v * b.v / (2 * ACC) + b.v * 0.6) : [];
    if (a.foot && nx.some(Q => sat(a.foot, Q, -0.3))) nx = [];
    const B = (b.foot ? [b.foot] : []).concat(nx);
    if (B.some(Q => F.some(P => sat(P, Q, -0.3)))) return true;
  }
  return false;
}
export function createRestStops() {
  const lots = new Map(), stats = { placed: 0, arrivals: 0, parks: 0, departures: 0, gone: 0, waits: 0, held: 0 };
  // actors of a lot: cars, coaches, trucks
  function addLot(lot, now, hour) {
    const A = [], take = new Set();
    const mk = (cls, j, k) => ({ lot, cls, j, k, st: 'away', next: 0, way: null, s: 0, v: 0, stall: null, x: 0, z: 0, yaw: 0, n: 0, show: false, big: cls !== 'car', im: null, i: -1 });
    // A rest stop (lot.small) has a handful of bays along its lane: a few cars, and lorries only where they have a bay of their size.
    const S = lot.net && netOf(lot).stalls, cars = S ? Mmin(CAR_KINDS.length, Mfloor(S.filter(t => !t.big).length / 3)) : CAR_KINDS.length, big = S ? S.filter(t => t.big).length : 9;
    CAR_KINDS.slice(0, cars).forEach((j, k) => A.push(mk('car', j, k)));
    for (let k = 0; k < Mmin(COACH_N, Mfloor(big / 2)); k++) A.push(mk('coach', 11, k));
    TRUCK_KINDS.slice(0, Mfloor(big / 2)).forEach((j, k) => A.push(mk('truck', j, k)));
    const L = { lot, A, take, clr: new Map(), up: null, down: null, edT: -1e9 };
    // steady state when the lot comes near: an actor is parked now with the chance its visits fill (dwell / (dwell + gap)), by a hash
    for (const a of A) {
      const u = rh(lot.id, a.k + (a.cls === 'car' ? 0 : a.cls === 'coach' ? 20 : 40), 3);
      let here;
      if (a.cls === 'truck') { const [i0, o0] = truckNight(lot, a.k); here = inBand(hour, i0, o0); }
      else if (a.cls === 'coach') here = inBand(hour, COACH_HOURS[0], COACH_HOURS[1]) && u < (COACH_DWELL[0] + COACH_DWELL[1]) / (COACH_DWELL[0] + COACH_DWELL[1] + COACH_GAP[0] + COACH_GAP[1]);
      else { const sh = restShare(hour), d = CAR_DWELL[0] + CAR_DWELL[1], g = (CAR_GAP[0] + CAR_GAP[1]) / Mmax(0.15, sh); here = u < d / (d + g); }
      if (here && park(L, a, now, rh(lot.id, a.k, 4))) { a.st = 'parked'; a.show = true; stats.placed++; }
      else a.next = now + gapOf(a, hour, rh(lot.id, a.k, 5));
    }
    lots.set(lot.id, L);
    return L;
  }
  const gapOf = (a, hour, u) => (a.cls === 'coach' ? COACH_GAP[0] + u * (COACH_GAP[1] - COACH_GAP[0]) : a.cls === 'truck' ? 30 + u * 60 : (CAR_GAP[0] + u * (CAR_GAP[1] - CAR_GAP[0])) / Mmax(0.15, restShare(hour)));
  const dwellOf = (a, u) => (a.cls === 'coach' ? COACH_DWELL[0] + u * (COACH_DWELL[1] - COACH_DWELL[0]) : CAR_DWELL[0] + u * (CAR_DWELL[1] - CAR_DWELL[0]));
  // a free stall (not taken by another actor of the lot), picked by u; sets the actor at its parked pose
  function pickStall(L, a, u) {
    if (L.lot.net) { const l = netOf(L.lot).stalls.filter(t => t.big === a.big && !L.take.has(t.key) && clear(L, a, t)); if (!l.length) return null; const t = l[Mfloor(u * l.length) % l.length]; L.take.add(t.key); return t; }
    const list = a.big ? L.lot.bus.map(b => ({ bus: b, key: 'b' + b })) : L.lot.car.map(c => ({ car: c, key: 'c' + c[0] + ',' + c[1] }));
    // both neighbours in the row (2.5 m, bus row 4 m) empty too: room to swing in and out, and actors never side by side
    const has = new Set(list.map(s => s.key)), nb = (s, d) => (a.big ? 'b' + (s.bus + d * 4) : 'c' + (s.car[0] + d * 2.5) + ',' + s.car[1]);
    const free = list.filter(s => !L.take.has(s.key) && [-1, 1].every(d => has.has(nb(s, d)) && !L.take.has(nb(s, d))) && clear(L, a, s)); if (!free.length) return null;
    const s = free[Mfloor(u * free.length) % free.length]; L.take.add(s.key); return s;
  }
  // the ways in and out of a stall stay off buildings and water (lot.ok) once they leave the road edge: every 1 m, body corners and
  // middle (cached per stall)
  function clear(L, a, st) {
    const ok = L.lot.ok; if (!ok) return true;
    const key = st.key + ':' + a.j; if (L.clr.has(key)) return L.clr.get(key);
    const nR = L.lot.net ? 1 : lotFrame(L.lot).nR + 0.5;
    let good = true;
    for (const w of [wayIn(L.lot, st), wayOut(L.lot, st)]) for (let t = 0, T = wayLen(w); good && t <= T; t += 1) {
      const p = poseAt(w, t); if (p[3] < nR) continue;
      if (!ok(p[0], p[1]) || foot(p, a.j).some(([x, z]) => !ok(x, z))) good = false;
    }
    L.clr.set(key, good);
    return good;
  }
  function park(L, a, now, u) {
    const s = pickStall(L, a, u); if (!s) return false;
    a.stall = s; const w = wayIn(L.lot, s), p = poseAt(w, wayLen(w));
    a.x = p[0]; a.z = p[1]; a.yaw = p[2]; a.n = p[3]; a.until = now + dwellOf(a, rh(L.lot.id, a.k + now, 6));
    return true;
  }
  // want(restLots, px, pz, now, hour): actors of lots within NEAR_R of the player, in a fixed order (index.js binds them to slots)
  function want(src, px, pz, now, hour) {
    const out = [];
    for (const L of lots.values()) { const l = L.lot; if (Mhypot(l.cx - px, l.cz - pz) > 900 && !L.A.some(a => a.st === 'in' || a.st === 'out')) lots.delete(l.id); }
    for (const lot of src?.values?.() || []) {
      if (lot.cx === undefined) { const m = (lot.lu0 + lot.lu1) / 2, nn = lot.nA + 20; lot.cx = lot.ox + lot.ux * m + lot.nx * nn; lot.cz = lot.oz + lot.uz * m + lot.nz * nn; }
      if (Mhypot(lot.cx - px, lot.cz - pz) > NEAR_R) continue;
      const L = lots.get(lot.id) || addLot(lot, now, hour);
      out.push(...L.A);
    }
    for (const L of lots.values()) for (const a of L.A) a.im = null;
    return out;
  }
  // the traced road edges of a lot (ctx.roads(x, z, r): road segments of class 0), again every 20 s while shorter than 80 % of ROAD_LEN
  // (roads still streaming in)
  function edges(L, now, ctx) {
    if (L.lot.net || !ctx.roads || L.up && L.up.length * ROAD_STEP >= ROAD_LEN * 0.8 && L.down.length * ROAD_STEP >= ROAD_LEN * 0.8 || now - L.edT < 20) return;
    const lot = L.lot, { sg, uIn, uOut } = lotFrame(lot), segs = ctx.roads(lot.cx, lot.cz, ROAD_LEN + 250) || [];
    L.edT = now; L.up = traceEdge(lot, uIn - sg * 35, -1, segs); L.down = traceEdge(lot, uOut + sg * 35, 1, segs);
  }
  // ctx: { unseen(x, z), dist(x, z), pose(a), roads?(x, z, r) }
  function frame(dt, now, hour, ctx) {
    for (const L of lots.values()) {
      const lot = L.lot, A = L.A;
      edges(L, now, ctx);
      for (const a of A) {
        if (a.st === 'away') {
          const go = a.cls === 'truck' ? inBand(hour, ...truckNight(lot, a.k)) : a.cls === 'coach' ? inBand(hour, COACH_HOURS[0], COACH_HOURS[1]) && now > a.next : now > a.next;
          if (!go || !a.im || inLot(lot, A)) continue;
          const s = pickStall(L, a, rh(lot.id + now, a.k, 7)); if (!s) { a.next = now + 20; continue; }
          const w = wayIn(lot, s, L.up), ok = p => ctx.unseen(p[0], p[1]) && ctx.dist(p[0], p[1]) >= 100 && !A.some(b => (b.st === 'in' || b.st === 'out') && Mhypot(b.x - p[0], b.z - p[1]) < 30);
          // the start: on a traced edge the point nearest the ramp (where the straight leg started, APPROACH m before the lot end, at the nearest) that is out of view
          // and 100 m away, going back START_STEP m at a time; on the straight leg its start only
          let s0 = -1, p = poseAt(w, 0);
          if (lot.net || L.up?.length) { const sR = lot.net ? w.lead : wayLen(w) - wayLen(wayIn(lot, s)); for (let t = Mmax(0, sR); t >= 0; t -= START_STEP) { const q = poseAt(w, t); if (ok(q)) { s0 = t; p = q; break; } } if (s0 < 0 && ok(p = poseAt(w, 0))) s0 = 0; }
          else if (ok(p)) s0 = 0;
          if (s0 < 0) { L.take.delete(s.key); a.next = now + 5; stats.waits++; continue; }
          a.stall = s; a.way = w; a.L = wayLen(w); a.s = s0; a.v = V_ROAD; a.st = 'in'; a.show = true; a.x = p[0]; a.z = p[1]; a.yaw = p[2]; a.n = p[3]; a.foot = foot(p, a.j); stats.arrivals++;
        } else if (a.st === 'parked') {
          const leave = a.cls === 'truck' ? !inBand(hour, ...truckNight(lot, a.k)) : now > a.until;
          if (!leave || !a.im) continue;
          if (inLot(lot, A)) { a.until = now + 2; stats.waits++; continue; }
          const w = wayOut(lot, a.stall, L.down);
          a.way = w; a.L = wayLen(w); a.s = 0; a.v = 0; a.st = 'out'; stats.departures++;
        }
        if (a.st !== 'in' && a.st !== 'out') continue;
        // speed: V_ROAD on the road edge (from 25 m before the ramp on, V_LOT), V_LOT on the ramps and in the lot, backing V_REV; brake to
        // stop at the end of each piece, hold behind another mover
        const p = poseAt(a.way, a.s), k = p[4], w = a.way[k], nE = lot.hw + EDGE + 1;
        let rest = 0; for (let i = 0, t = a.s; i <= k; i++) { if (i < k) t -= a.way[i].L; else rest = a.way[i].L - t; }
        const vmax = w.rev ? V_REV : p[3] < nE && poseAt(a.way, a.s + 25)[3] < nE ? V_ROAD : V_LOT, last = a.st === 'in' || k < a.way.length - 1;
        let vt = last ? Mmin(vmax, Msqrt(2 * ACC * Mmax(0, rest)) + 0.4) : vmax;
        // hold when the front of the vehicle over the next stretch of the way (stopping distance + 1.5 m) would touch another mover; after
        // HOLD_MAX s held, movers of a higher index are no longer waited for (no deadlock)
        if (blocked(L, a, a.s, a.s + 1.5 + a.v * a.v / (2 * ACC) + a.v * 0.4)) { vt = 0; stats.held++; a.hold = (a.hold || 0) + dt; } else a.hold = 0;
        a.v = vt < a.v ? Mmax(vt, a.v - ACC * 2 * dt) : Mmin(vt, a.v + ACC * dt);
        a.s = Mmin(a.L, a.s + a.v * dt);
        const q = poseAt(a.way, a.s); a.x = q[0]; a.z = q[1]; a.yaw = q[2]; a.n = q[3]; a.foot = foot(q, a.j);
        if (a.st === 'in' && a.s >= a.L - 0.05) { a.st = 'parked'; a.until = now + dwellOf(a, rh(lot.id, a.k + now, 6)); a.way = null; a.v = 0; stats.parks++; }
        else if (a.st === 'out' && (a.s >= a.L - 0.05 || q[4] === a.way.length - 1 && a.n < lot.nA - 2 && ctx.unseen(a.x, a.z) && ctx.dist(a.x, a.z) > 120)) {
          L.take.delete(a.stall.key); a.stall = null; a.way = null; a.foot = null; a.st = 'away'; a.show = false; a.next = now + gapOf(a, hour, rh(lot.id + now, a.k, 8)); stats.gone++;
        }
      }
      for (const a of A) if (a.im) ctx.pose(a);
    }
  }
  return { want, frame, stats, get lots() { return lots; } };
}
