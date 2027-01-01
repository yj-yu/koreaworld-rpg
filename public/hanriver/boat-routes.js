// Routes and timetable of the Han river boats (used by ./han-water.js, checked by tests/boat-routes.mjs). No scene, no DOM.
// A boat lies parallel to its pontoon, moves off sideways on its thrusters, turns out into the river on a circle, follows the baked lane
// (right hand traffic, clear of the bridge piers: scripts/build-hangang-lanes.mjs), and comes alongside again the same way.
// Berths, turning circles and speeds are estimates of ordinary handling. The river buses follow the published timetable (`lines` of
// hangang-water.json): each boat gets the runs of a day, and sails every leg at the even speed that brings it in on time. The table does not
// say where a boat waits: here it goes back on the next run from where it arrived, and for the night the boats lie side by side.
const { hypot, atan2, sin, cos, PI, min, max, sqrt } = Math, TAU = 2 * PI;
const mod = a => ((a % TAU) + TAU) % TAU;

export const GAP = 1.3, OFF = 16; // metres between hull and pontoon, and how far a boat moves off sideways before it sails
export const KIND = { // half beam, turning radius, speed, acceleration, seconds alongside, seconds to move sideways
  bus: { half: 4.9, R: 60, v: 8, a: 0.3, slide: 45 },
  cruise: { half: 7.0, R: 85, v: 4.5, a: 0.15, dwell: 300, slide: 30 },
};

/** Berth on the river side of a pontoon: place alongside, place off the pontoon, direction u of the pontoon, normal n towards the river.
 *  slot = boats already lying between it and the pontoon, shift = metres along u from the middle */
export function berth(p, half, slot = 0, shift = 0) {
  const [ux, uz] = p.u, cx = p.c[0] + ux * shift, cz = p.c[1] + uz * shift, side = p.shore ? -Math.sign(-(p.shore[0] - p.c[0]) * uz + (p.shore[1] - p.c[1]) * ux || 1) : 1, nx = -uz * side, nz = ux * side, d = p.hw + 2.5 + GAP + half + slot * (2 * half + GAP);
  return { u: [ux, uz], n: [nx, nz], at: [cx + nx * d, cz + nz * d], off: [cx + nx * (d + OFF), cz + nz * (d + OFF)] };
}

/** The link bridge of a pier p of hangang-water.json from the pontoon (half length a, half width b, deck at top) to `way` { b, q } or, without one,
 *  to the nearest shore: where it meets the pontoon [es, et] and [x, z], its direction f, length L, and q = [[metres along, height], ...]; or null */
export function link(p, a, b, top, way = null) {
  const end = way ? [...way.b, way.q.at(-1)[1]] : p.shore; if (!end) return null; const [cx, cz] = p.c, [ux, uz] = p.u, [sx, sz, sy] = end, ls = (sx - cx) * ux + (sz - cz) * uz, lt = -(sx - cx) * uz + (sz - cz) * ux;
  let es = max(-a, min(a, ls)), et = max(-b, min(b, lt)); if (Math.abs(ls) <= a && Math.abs(lt) <= b) { if (a - Math.abs(ls) < b - Math.abs(lt)) es = Math.sign(ls) * a; else et = Math.sign(lt) * b; }
  const x = cx + ux * es - uz * et, z = cz + uz * es + ux * et, L = hypot(sx - x, sz - z), y0 = top + 0.05, y1 = way ? sy : max(sy, top) + 0.05; return L > 2 ? { es, et, x, z, L, fx: (sx - x) / L, fz: (sz - z) / L, y0, y1, q: way ? way.q : [[0, y0], [L, y1]], mapped: !!way } : null;
}
export const links = (p, a, b, top) => (p.ways || [null]).map(w => link(p, a, b, top, w)).filter(Boolean);
export const STEEP = 0.13; // steeper parts of a link bridge are stairs

/** The ways turn, straight, turn from a to b = [x, z, heading], shortest first; heading is measured from +x towards +z */
export function turns(a, b, R) {
  const out = [], step = 5;
  for (const s0 of [1, -1]) for (const s1 of [1, -1]) { // 1 turns towards +heading
    const c = (p, s) => [p[0] - s * R * sin(p[2]), p[1] + s * R * cos(p[2])], [ax, az] = c(a, s0), [bx, bz] = c(b, s1), dx = bx - ax, dz = bz - az, D = hypot(dx, dz);
    let h = atan2(dz, dx), L = D;
    if (s0 !== s1) { if (D < 2 * R) continue; L = sqrt(D * D - 4 * R * R); h += s0 * atan2(2 * R, L); }
    const t0 = mod(s0 * (h - a[2])), t1 = mod(s1 * (b[2] - h)), P = [[...a]];
    const arc = (cx, cz, s, h0, t) => { const n = Math.ceil(t * R / step); for (let k = 1; k <= n; k++) { const g = h0 + s * t * k / n; P.push([cx + s * R * sin(g), cz - s * R * cos(g), g]); } };
    if (t0 > 1e-6 && t0 < TAU - 1e-6) arc(ax, az, s0, a[2], t0);
    const [px, pz] = P.at(-1), n = Math.ceil(L / 20); for (let k = 1; k <= n; k++) P.push([px + cos(h) * L * k / n, pz + sin(h) * L * k / n, h]);
    if (t1 > 1e-6 && t1 < TAU - 1e-6) arc(bx, bz, s1, h, t1);
    out.push({ P, len: R * ((t0 > TAU - 1e-6 ? 0 : t0) + (t1 > TAU - 1e-6 ? 0 : t1)) + L });
  }
  return out.sort((p, q) => p.len - q.len).map(w => w.P);
}

/** Lane as [x, z, heading, metres along]; the baked lane is a list of [x, z] */
export function lane(L) {
  const o = []; let s = 0;
  L.forEach(([x, z], i) => { const p = L[max(0, i - 1)], q = L[min(L.length - 1, i + 1)]; if (i) s += hypot(x - L[i - 1][0], z - L[i - 1][1]); o.push([x, z, atan2(q[1] - p[1], q[0] - p[0]), s]); }); return o;
}
const nearest = (L, x, z) => { let b = 0, d = 1e18; L.forEach((p, i) => { const e = hypot(p[0] - x, p[1] - z); if (e < d) { d = e; b = i; } }); return b; };

/** One trip from berth A to berth B (or back to A by way of `via`, metres down the lane). join = [metres down the lane where it is entered,
 *  which of the turns(), turning radius, the same before the arrival]: chosen by scripts/build-hangang-lanes.mjs so that the boat clears the bridge piers */
export function trip(A, B, hA, hB, lanes, R, via = 0, join = [200, 0, R, 200, 0, R]) {
  const along = (L, i, d) => { let k = i; while (k > 0 && k < L.length - 1 && Math.abs(L[k][3] - L[i][3]) < Math.abs(d)) k += Math.sign(d); return k; }, P = [], [j0, w0, r0, j1, w1, r1] = join;
  const add = Q => { for (const p of Q) if (!P.length || hypot(p[0] - P.at(-1)[0], p[1] - P.at(-1)[1]) > 0.5) P.push(p.slice(0, 3)); }, way = (a, b, w, r) => { const T = turns(a, b, r); return T[min(w, T.length - 1)] || [a, b]; };
  const fwd = via ? true : nearest(lanes[0], ...B.off) > nearest(lanes[0], ...A.off), L = lanes[fwd ? 0 : 1], M = via ? lanes[1] : L, i0 = along(L, nearest(L, ...A.off), j0), i1 = along(M, nearest(M, ...B.off), -j1);
  add(way([...A.off, hA], L[i0], w0, r0)); const n0 = P.length;
  if (via) { const e = along(L, i0, via), w = nearest(M, L[e][0], L[e][1]); add(L.slice(i0, e + 1)); add(way(L[e], M[w], 0, R)); add(M.slice(w, i1 + 1)); } else add(L.slice(i0, i1 + 1));
  const n1 = P.length; add(way(M[i1], [...B.off, hB], w1, r1));
  const D = [0]; for (let k = 1; k < P.length; k++) { D.push(D[k - 1] + hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1])); let t = P[k][2] - P[k - 1][2]; t -= TAU * Math.round(t / TAU); P[k][2] = P[k - 1][2] + t; }
  return { P, D, L: D.at(-1), A, B, ends: [n0, n1], gap: via ? 2 * via : Math.abs(L[nearest(L, ...B.off)][3] - L[nearest(L, ...A.off)][3]) };
}
export const seconds = (t, k) => { const r = k.v * k.v / k.a; return 2 * k.slide + (t.L > r ? t.L / k.v + k.v / k.a : 2 * sqrt(t.L / k.a)); };

/** Place, heading and speed after `t` seconds of a trip */
export function sail(trip, k, t, o = {}) {
  const T = seconds(trip, k), run = T - 2 * k.slide, slide = (q, f) => { f = f * f * (3 - 2 * f); return [q.at[0] + (q.off[0] - q.at[0]) * f, q.at[1] + (q.off[1] - q.at[1]) * f]; };
  o.v = 0;
  if (t < k.slide || t > T - k.slide) { const out = t < k.slide, [x, z] = slide(out ? trip.A : trip.B, max(0, min(1, (out ? t : T - t) / k.slide))); o.x = x; o.z = z; o.h = trip.P[out ? 0 : trip.P.length - 1][2]; return o; }
  t -= k.slide; const vm = min(k.v, sqrt(trip.L * k.a)), ta = vm / k.a, late = run - t, s = t < ta ? k.a * t * t / 2 : late < ta ? trip.L - k.a * late * late / 2 : vm * (t - ta / 2);
  o.v = t < ta ? k.a * t : late < ta ? k.a * late : vm;
  const { D, P } = trip; let lo = 1, hi = D.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (D[m] < s) lo = m + 1; else hi = m; }
  const a = P[lo - 1], b = P[lo], f = max(0, min(1, (s - D[lo - 1]) / (D[lo] - D[lo - 1] || 1)));
  o.x = a[0] + (b[0] - a[0]) * f; o.z = a[1] + (b[1] - a[1]) * f; o.h = a[2] + (b[2] - a[2]) * f; return o;
}

/** Round trips: a list of stops { pier, trip } with the time each boat spends; the first stop starts at 0 */
function round(trips, piers, k) { let T = 0; const legs = trips.map((t, i) => { const q = { pier: piers[i], trip: t, at: T, stay: k.dwell, time: seconds(t, k) }; T += q.stay + q.time; return q; }); return { legs, T, k }; }
/** The boats of a line for one day: [{ end, slot, runs: [{ way: 'in' | 'out', k, slot }] }]. end = where it lies in the morning ('in' = where the
 *  runs in start, 'out' = at the hub), slot = its place there, run.slot = its place at the end of that run. The boat that came in last leaves first. */
export function roster(l) {
  const ends = { in: 'out', out: 'in' }, go = []; for (const way of ['in', 'out']) for (let k = 0; k < l.runs; k++) go.push({ way, k, t: l[way][0][2] + k * l.every, at: l[way].at(-1)[1] + k * l.every }); go.sort((a, b) => a.t - b.t || a.at - b.at);
  let first = { in: 0, out: 0 }, boats;
  for (let pass = 0; pass < 2; pass++) { // the first pass counts the boats needed at each end in the morning
    boats = []; const lie = { in: [], out: [] }, due = [], need = { in: 0, out: 0 }; for (const e of ['in', 'out']) for (let q = 0; q < first[e]; q++) { const b = { end: e, slot: q, runs: [] }; boats.push(b); lie[e].push(b); }
    for (const g of [...go, { t: 1e9 }]) {
      due.sort((a, b) => a.at - b.at); while (due.length && due[0].at <= g.t) { const d = due.shift(), e = ends[d.way]; d.run.slot = lie[e].length; lie[e].push(d.boat); }
      if (!g.way) break; const b = lie[g.way].pop() || (need[g.way]++, { runs: [] }), run = { way: g.way, k: g.k, slot: 0 }; b.runs.push(run); due.push({ at: g.at, way: g.way, run, boat: b });
    }
    if (!pass) first = need;
  }
  return boats;
}
// The sightseeing boats go round in an hour, half an hour apart: like that they never meet a river bus of the timetable (tests/boat-routes.mjs)
const CRUISE_EVERY = 3600;
/** data: hangang-water.json, nav: hangang-lanes.json. choose(name, i, make) may pick the joins (the build script does).
 *  bus: { boats: [stays], lines }, a stay = { pier, from, to, at: berth, h, trip, k } in seconds of the day, trip and k of the leg that follows */
export function routes(data, nav, choose = (name, i, make) => make(nav.joins?.[name]?.[i])) {
  const L = nav.lanes.map(lane), E = L[0], P = data.piers, east = q => E[nearest(E, ...q.off)][2], head = (q, i) => { const e = east(q), h = atan2(q.u[1], q.u[0]); return cos(h - e) * i > 0 ? h : h + PI; };
  const out = {}, K = KIND.bus, made = new Map(), boats = [];
  for (const l of data.lines || []) {
    const hub = l.out[0][0], far = l.in[0][0], up = P[far].s > P[hub].s ? 1 : -1; // this line lies upstream (east) or downstream of the hub
    // two lines share the hub: each boat at its own end of the pontoon, pointing the way it will leave
    const place = (pier, slot, way) => { const b = berth(P[pier], K.half, slot); if (pier !== hub) return { q: b, h: head(b, pier === far || way === 'in' ? -up : up) }; const h = head(b, up); return { q: berth(P[pier], K.half, slot, 19 * Math.sign(cos(h - atan2(b.u[1], b.u[0])))), h }; };
    const leg = (a, b, sa, sb, way, time) => {
      const key = [a, b, sa, sb].join(); let g = made.get(key); if (g) return g; const A = place(a, sa, way), B = place(b, sb, way), t = choose('bus', made.size, j => trip(A.q, B.q, A.h, B.h, L, K.R, 0, j)), T = time - 2 * K.slide, v = K.a / 2 * (T - sqrt(max(0, T * T - 4 * t.L / K.a)));
      made.set(key, g = { trip: t, k: { ...K, v } }); return g;
    };
    for (const b of roster(l)) {
      const S = []; let at = b.end === 'in' ? far : hub, slot = b.slot, from = 0;
      for (const r of b.runs) { const W = l[r.way], n = W.length - 1, z = r.k * l.every; for (let i = 0; i < n; i++) { const sb = i + 1 === n ? r.slot : 0, to = (W[i][2] + z) * 60, land = (W[i + 1][1] + z) * 60, g = leg(at, W[i + 1][0], slot, sb, r.way, land - to); S.push({ pier: at, from, to, slot, end: W[n][0], ...place(at, slot, r.way), ...g }); at = W[i + 1][0]; slot = sb; from = land; } }
      S.push({ pier: at, from, to: 86400, slot, end: -1, ...place(at, slot, b.runs.at(-1).way) }); boats.push(S);
    }
  }
  if (boats.length) out.bus = { boats, lines: data.lines, k: K };
  const c = P.findIndex(p => p.kind === 'cruise');
  if (c >= 0) { const q = berth(P[c], KIND.cruise.half), h = head(q, 1); out.cruise = round([choose('cruise', 0, j => trip(q, q, h, h, L, KIND.cruise.R, data.cruiseTo || 4200, j))], [c], KIND.cruise); out.cruise.legs[0].stay += CRUISE_EVERY - out.cruise.T; out.cruise.T = CRUISE_EVERY; }
  return out;
}
/** Where river bus i is at t seconds of the day: { x, z, h, v, pier: index or -1, left: seconds to departure, since: seconds alongside, slot: 0 at
 *  the pontoon, 1 outside of that boat and so on, next: pier it goes to or -1, end: last pier of the run or -1 } */
export function busAt(bus, i, t, o = {}) {
  const S = bus.boats[i]; t = max(0, min(86399.99, t)); let k = 0; while (k + 1 < S.length && S[k + 1].from <= t) k++; const s = S[k]; o.slot = s.slot; o.next = S[k + 1]?.pier ?? -1; o.end = s.end; o.since = s.from ? t - s.from : 1e6;
  if (t < s.to) { [o.x, o.z] = s.q.at; o.h = s.h; o.v = 0; o.pier = s.pier; o.left = s.to - t; return o; }
  o.pier = -1; o.left = 0; return sail(s.trip, s.k, t - s.to, o);
}
const DAY = 86400, SEE = 2500;
/** The river buses by the clock of the game. The table repeats every hour, so the minutes always follow the real clock, at real speed, and only the
 *  hour follows the clock of the game, which runs faster alone. Playing together it is the real one, and the boats keep the table exactly.
 *  A change of hour that would make a boat within SEE metres come or go waits, unless the clock itself was set by more than half an hour. */
export function createFleet(bus) {
  const n = bus.boats.length, role = Array.from({ length: n }, (_, i) => i), a = {}, b = {}; let shift = null, day = 0, last = null, wait = 0;
  const sec = t => ((t % DAY) + DAY) % DAY, api = {
    /** seconds of the day the boats are at */ time: t => sec(t + 32400 + (shift || 0)),
    at: (i, t, behind, o) => busAt(bus, role[i], api.time(t) - behind, o),
    /** t = real time in seconds, hour = clock of the game or null, P = who looks, held = nobody may be moved now (somebody stands on a boat) */
    step(t, hour, dt, behind, P, held = false) {
      const real = sec(t + 32400), ok = Number.isFinite(hour), d = ok ? sec(hour * 3600 - real + DAY / 2) - DAY / 2 : 0, want = Math.round(d / 3600) * 3600;
      const set = ok !== (last !== null) || ok && Math.abs(sec((hour - last) * 3600 + DAY / 2) - DAY / 2) > 1800; last = ok ? hour : null;
      const now = Math.floor((t + 32400 + (shift || 0)) / DAY); if (shift === null) { shift = want; day = Math.floor((t + 32400 + shift) / DAY); return; }
      wait -= dt; const turn = now !== day; if (held || !turn && (want === shift || wait > 0 && !set)) return; wait = 2;
      // who goes on as which boat: nearest places first, so that whatever is in sight stays what it is
      const from = api.time(t), to = turn ? 0 : sec(t + 32400 + want), pairs = []; for (let i = 0; i < n; i++) { busAt(bus, role[i], (turn ? DAY - .01 : from) - behind[i], a); for (let j = 0; j < n; j++) { busAt(bus, j, to - (turn ? 0 : behind[i]), b); pairs.push([hypot(a.x - b.x, a.z - b.z), i, j, P ? min(hypot(a.x - P.x, a.z - P.z), hypot(b.x - P.x, b.z - P.z)) : 1e9]); } }
      pairs.sort((p, q) => p[0] - q[0]); const next = Array(n).fill(-1), used = new Set(); let seen = false; for (const [g, i, j, e] of pairs) if (next[i] < 0 && !used.has(j)) { next[i] = j; used.add(j); if (g > 3 && e < SEE) seen = true; }
      if (!turn && seen && !set) return; for (let i = 0; i < n; i++) role[i] = next[i]; if (turn) day = now; else { shift = want; day = Math.floor((t + 32400 + shift) / DAY); }
    },
  }; return api;
}
/** Departures from a pier: [{ to: pier index of the end of the run, t: seconds of the day of the next one or null, first: seconds }] */
export function departures(bus, pier, t) {
  const R = []; for (const l of bus.lines) for (const W of [l.in, l.out]) { const i = W.findIndex(s => s[0] === pier); if (i < 0 || i === W.length - 1) continue; let next = null; for (let k = 0; k < l.runs && next === null; k++) if ((W[i][2] + k * l.every) * 60 > t) next = (W[i][2] + k * l.every) * 60; R.push({ to: W.at(-1)[0], t: next, first: W[i][2] * 60 }); } return R;
}
/** Where boat i of n on a round trip is at time t: { x, z, h, v, pier: index or -1, left: seconds to departure } */
export function boatAt(r, t, o = {}) {
  t = ((t % r.T) + r.T) % r.T; let k = 0; while (k + 1 < r.legs.length && r.legs[k + 1].at <= t) k++;
  const g = r.legs[k], u = t - g.at; if (u < g.stay) { const [x, z] = g.trip.A.at; o.x = x; o.z = z; o.h = g.trip.P[0][2]; o.v = 0; o.pier = g.pier; o.left = g.stay - u; return o; }
  o.pier = -1; o.left = 0; return sail(g.trip, r.k, u - g.stay, o);
}
