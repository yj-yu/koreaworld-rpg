// Routes and timetable of the Han river boats (used by ./han-water.js, checked by tests/boat-routes.mjs). No scene, no DOM.
// A boat lies parallel to its pontoon, moves off sideways on its thrusters, turns out into the river on a circle, follows the baked lane
// (right hand traffic, clear of the bridge piers: scripts/build-hangang-lanes.mjs), and comes alongside again the same way.
// Berths, turning circles, speeds and stops are estimates of ordinary handling, not a published route.
const { hypot, atan2, sin, cos, PI, min, max, sqrt } = Math, TAU = 2 * PI;
const mod = a => ((a % TAU) + TAU) % TAU;

export const GAP = 1.3, OFF = 16; // metres between hull and pontoon, and how far a boat moves off sideways before it sails
export const KIND = { // half beam, turning radius, speed, acceleration, seconds alongside, seconds to move sideways
  bus: { half: 5.05, R: 60, v: 8.5, a: 0.3, dwell: 40, slide: 14 },
  cruise: { half: 7.0, R: 85, v: 4.5, a: 0.15, dwell: 300, slide: 30 },
};

/** Berth on the river side of a pontoon: place alongside, place off the pontoon, direction u of the pontoon, normal n towards the river */
export function berth(p, half) {
  const [cx, cz] = p.c, [ux, uz] = p.u, side = p.shore ? -Math.sign(-(p.shore[0] - cx) * uz + (p.shore[1] - cz) * ux || 1) : 1, nx = -uz * side, nz = ux * side, d = p.hw + 2.5 + GAP + half;
  return { u: [ux, uz], n: [nx, nz], at: [cx + nx * d, cz + nz * d], off: [cx + nx * (d + OFF), cz + nz * (d + OFF)] };
}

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
/** data: hangang-water.json, nav: hangang-lanes.json. choose(name, i, make) may pick the joins (the build script does) */
export function routes(data, nav, choose = (name, i, make) => make(nav.joins?.[name]?.[i])) {
  const L = nav.lanes.map(lane), E = L[0], P = data.piers, head = (q, i) => { const e = E[nearest(E, ...q.off)][2], h = atan2(q.u[1], q.u[0]); return cos(h - e) * i > 0 ? h : h + PI; };
  const out = {}, bus = data.route || [], last = bus.length - 1;
  if (last > 0) {
    const B = bus.map(i => berth(P[i], KIND.bus.half)), at = [...bus.slice(0, last), ...bus.slice(1).reverse()];
    // at the two ends the boat comes in already pointing the way it will leave
    out.bus = round(at.map((_, i) => { const d = i < last ? 1 : -1, a = d > 0 ? i : 2 * last - i, b = a + d; return choose('bus', i, j => trip(B[a], B[b], head(B[a], d), head(B[b], b === last || !b ? -d : d), L, KIND.bus.R, 0, j)); }), at, KIND.bus);
  }
  const c = P.findIndex(p => p.kind === 'cruise');
  if (c >= 0) { const q = berth(P[c], KIND.cruise.half), h = head(q, 1); out.cruise = round([choose('cruise', 0, j => trip(q, q, h, h, L, KIND.cruise.R, data.cruiseTo || 4200, j))], [c], KIND.cruise); }
  return out;
}
/** Where boat i of n on a round trip is at time t: { x, z, h, v, pier: index or -1, left: seconds to departure } */
export function boatAt(r, t, o = {}) {
  t = ((t % r.T) + r.T) % r.T; let k = 0; while (k + 1 < r.legs.length && r.legs[k + 1].at <= t) k++;
  const g = r.legs[k], u = t - g.at; if (u < g.stay) { const [x, z] = g.trip.A.at; o.x = x; o.z = z; o.h = g.trip.P[0][2]; o.v = 0; o.pier = g.pier; o.left = g.stay - u; return o; }
  o.pier = -1; o.left = 0; return sail(g.trip, r.k, u - g.stay, o);
}
