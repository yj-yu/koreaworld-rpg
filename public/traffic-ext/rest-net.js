// The lanes of a surveyed rest area (props/rest-survey, lot.net) as ways for the visiting vehicles of rest-stops.js: in from the
// expressway, through the lot to a bay, and out again, always along the surveyed direction of each lane.
const { hypot, min, max, floor } = Math;

// smooth a polyline (Chaikin, ends kept)
export const smooth = (P, it = 3) => {
  for (let k = 0; k < it; k++) {
    const Q = [P[0]];
    for (let i = 0; i + 1 < P.length; i++) { const [a, b] = [P[i], P[i + 1]]; Q.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); }
    Q.push(P.at(-1)); P = Q;
  }
  return P;
};
// corners are rounded within rc m: points are added rc m either side of each corner before smoothing (long legs keep straight)
export const near = (P, rc) => {
  const Q = [P[0]];
  for (let i = 1; i < P.length - 1; i++) {
    const [a, b, c] = [P[i - 1], P[i], P[i + 1]], l0 = hypot(b[0] - a[0], b[1] - a[1]), l1 = hypot(c[0] - b[0], c[1] - b[1]);
    if (l0 > 2 * rc) Q.push([b[0] + (a[0] - b[0]) * rc / l0, b[1] + (a[1] - b[1]) * rc / l0]);
    Q.push(b);
    if (l1 > 2 * rc) Q.push([b[0] + (c[0] - b[0]) * rc / l1, b[1] + (c[1] - b[1]) * rc / l1]);
  }
  Q.push(P.at(-1));
  return Q;
};

const len = P => { let s = 0; for (let i = 1; i < P.length; i++) s += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return s; };
const node = p => floor(p[0] * 2 + .5) + ',' + floor(p[1] * 2 + .5);
// The part of a line from s0 to s1.
function piece(P, s0, s1) {
  const out = []; let s = 0;
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], l = hypot(b[0] - a[0], b[1] - a[1]) || 1e-9, p = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (s + l >= s0 && s <= s1) { if (!out.length) out.push(p(max(0, (s0 - s) / l))); out.push(p(min(1, (s1 - s) / l))); } s += l; }
  return out;
}
function foot(P, x, z) {
  let best = null, s = 0;
  for (let i = 1; i < P.length; i++) { const a = P[i - 1], dx = P[i][0] - a[0], dz = P[i][1] - a[1], l = hypot(dx, dz) || 1e-9, t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l / l)), d = hypot(a[0] + dx * t - x, a[1] + dz * t - z); if (!best || d < best.d) best = { d, s: s + l * t, ux: dx / l, uz: dz / l }; s += l; }
  return best;
}

export function restNet({ paths, bays }) {
  const E = paths.map((p, i) => ({ ...p, i, L: len(p.P), a: node(p.P[0]), b: node(p.P.at(-1)) })), from = new Map(), into = new Map(), put = (m, k, e) => m.set(k, [...m.get(k) || [], e]);
  for (const e of E) { put(from, e.a, e); put(into, e.b, e); }
  // Shortest chains: from a way in to every lane, and from every lane to a way out.
  const grow = (starts, next) => {
    const D = new Map(starts.map(e => [e, { d: 0, via: null }])), open = [...starts];
    while (open.length) { open.sort((p, q) => D.get(p).d - D.get(q).d); const e = open.shift(), d = D.get(e).d + e.L; for (const q of next(e)) if (!D.has(q) || d < D.get(q).d - 1e-6) { D.set(q, { d, via: e }); if (!open.includes(q)) open.push(q); } }
    return D;
  };
  const In = grow(E.filter(e => e.role === 'in' && !into.has(e.a)), e => (from.get(e.b) || []).filter(q => q.role !== 'out' || e.role !== 'in')), Out = grow(E.filter(e => e.role === 'out' && !from.has(e.b)), e => into.get(e.a) || []);
  const chain = (D, e) => { const l = []; for (let q = e; q; q = D.get(q)?.via) l.push(q); return l; };
  const stalls = [];
  for (const b of bays) {
    let best = null;
    for (const e of E) if (e.role === 'through' && In.has(e) && Out.has(e)) { const f = foot(e.P, b.x, b.z); if (f.d < 11 && (!best || f.d < best.d) && (!b.along || f.ux * Math.sin(b.yaw) + f.uz * Math.cos(b.yaw) > .8)) best = { ...f, e }; }
    if (best) stalls.push({ ...b, on: best.e, s: best.s, reach: best.d });
  }
  const join = l => { const Q = []; for (const P of l) for (const p of P) if (!Q.length || hypot(p[0] - Q.at(-1)[0], p[1] - Q.at(-1)[1]) > .05) Q.push(p); return Q; };
  // n of a point tells rest-stops.js where a vehicle is: 0 on the way to or from the road, 1e3 in the lot.
  const line = (P, road, fromEnd, rc, rev) => {
    const Q = smooth(near(P, rc)), S = [0]; for (let i = 1; i < Q.length; i++) S.push(S[i - 1] + hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
    const L = S.at(-1); return { P: Q.map((p, i) => [p[0], p[1], road > 0 && (fromEnd ? S[i] > L - road : S[i] < road) ? 0 : 1e3]), S, L, rev };
  };
  const turn = t => t.big ? 9 : 5;
  return {
    stalls,
    wayIn(t) {
      const l = chain(In, t.on).reverse(), lead = l.filter(e => e.role === 'in').reduce((s, e) => s + e.L, 0), nose = [Math.sin(t.yaw), Math.cos(t.yaw)], stop = t.along ? 8 : turn(t);
      const P = join([...l.slice(0, -1).map(e => e.P), piece(t.on.P, 0, max(.1, t.s - stop)), t.along ? [[t.x - nose[0] * 2.5, t.z - nose[1] * 2.5], [t.x, t.z]] : [[t.x - nose[0] * (t.reach - .6), t.z - nose[1] * (t.reach - .6)], [t.x, t.z]]]);
      const way = [line(P, lead, false, t.big ? 5 : 3)]; way.lead = max(0, lead - 20); return way;
    },
    wayOut(t) {
      const l = chain(Out, t.on), tail = l.filter(e => e.role === 'out').reduce((s, e) => s + e.L, 0), nose = [Math.sin(t.yaw), Math.cos(t.yaw)], rc = t.big ? 5 : 3;
      if (t.along) return [line(join([[[t.x, t.z], [t.x + nose[0] * 2, t.z + nose[1] * 2]], piece(t.on.P, min(t.on.L - .1, t.s + 8), t.on.L), ...l.slice(1).map(e => e.P)]), tail, true, rc)];
      // Back out with the tail towards where the lane comes from, then on along it.
      const r = min(turn(t), max(.2, t.s - .2)), back = piece(t.on.P, t.s - r, t.s - r + .1)[0] || t.on.P[0];
      return [line([[t.x, t.z], [t.x - nose[0] * (t.reach - .6), t.z - nose[1] * (t.reach - .6)], back], 0, false, rc, true), line(join([[back], piece(t.on.P, t.s - r + .2, t.on.L), ...l.slice(1).map(e => e.P)]), tail, true, rc)];
    },
  };
}
