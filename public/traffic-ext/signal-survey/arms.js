// What a street graph looks like around its junctions, for fit.js.
const { hypot, abs, max, min } = Math;
const OUT = [35, 55]; // how far along a road its own ground is looked at (m)
const SHORT = 18;

export function layOut({ nodes, edges, lights }, raised) {
  const into = nodes.map(() => []), members = lights.map(() => []);
  for (const e of edges) into[e.v].push(e);
  for (const n of nodes) if (n[4] >= 0) members[n[4]].push(n[5]);
  let box = null;
  for (const n of nodes) box = box ? [min(box[0], n[0]), min(box[1], n[1]), max(box[2], n[0]), max(box[3], n[1])] : [n[0], n[1], n[0], n[1]];
  // Directions that leave a node, either way of travel: a one-way road in is an arm too
  const armsOf = id => {
    const U = [];
    const add = (x, z) => { if (!U.some(u => u[0] * x + u[1] * z > .9)) U.push([x, z]); };
    for (const i of nodes[id][3]) add(edges[i].dx0, edges[i].dz0);
    for (const e of into[id]) add(-e.dx1, -e.dz1);
    return U;
  };
  // The point s metres before the end of a line (up) or after its start. A short street between two nodes gives its far end.
  const along = (P, s, up) => {
    const d = up ? -2 : 2;
    let i = up ? P.length - 2 : 0, run = 0;
    for (; i + d >= 0 && i + d < P.length; i += d) {
      const dx = P[i + d] - P[i], dz = P[i + d + 1] - P[i + 1], l = hypot(dx, dz);
      if (s - run <= l) return [P[i] + dx * (s - run) / l, P[i + 1] + dz * (s - run) / l];
      run += l;
    }
    return run > SHORT ? [P[i], P[i + 1]] : null;
  };
  return {
    bounds: box && { x: (box[0] + box[2]) / 2, z: (box[1] + box[3]) / 2, r: max(box[2] - box[0], box[3] - box[1]) / 2 + 40 },
    arms: id => nodes[id].ring ? 0 : armsOf(id).length,
    // A junction of ordinary roads: not a fork of an expressway or a deck
    ground: id => { const E = [...nodes[id][3].map(i => edges[i]), ...into[id]]; return E.some(e => e.c > 0 && !raised(e)); },
    // Free junction nodes of one crossing (two carriageways, or a street that is off by a few metres)
    together(id) {
      const n = nodes[id];
      return nodes.filter(o => o === n || o[4] < 0 && hypot(o[0] - n[0], o[1] - n[1]) < 22 && armsOf(o[5]).length >= 3).map(o => o[5]);
    },
    light(id, offset) {
      let x = 0, z = 0, w = 8, main = null;
      const M = this.together(id);
      for (const i of M) {
        x += nodes[i][0]; z += nodes[i][1];
        for (const e of [...nodes[i][3].map(k => edges[k]), ...into[i]]) { w = max(w, e.w); if (!main || e.c < main.c || e.c === main.c && e.w > main.w) main = e; }
      }
      x /= M.length; z /= M.length;
      const there = main.v === id || M.includes(main.v);
      return [x, z, there ? main.dx1 : main.dx0, there ? main.dz1 : main.dz0, offset(x, z, 0), null, 0, max(11, w * .65 + 4), -2];
    },
    // Surveyed ground without a lamp at the junction itself and out along one of its roads. One is enough: whoever drives up a surveyed
    // road to a signal has a lamp to look at, and it would be in the survey. The next signal is often too near on the other side.
    bare(i, empty) {
      const L = lights[i];
      if (!empty(L[0], L[1]) && !members[i].some(id => empty(nodes[id][0], nodes[id][1]))) return false;
      const out = (P, up) => OUT.some(s => { const p = along(P, s, up); return p && empty(...p); });
      return members[i].some(id => into[id].some(e => e.c <= 3 && out(e.pts, true)) || nodes[id][3].some(k => edges[k].c <= 3 && out(edges[k].pts, false)));
    },
    // Where a crossing signal meets the roads that run its way: both directions of a two-way road, both carriageways of a divided one
    between(J, [ux, uz]) {
      const out = [];
      for (const e of edges) {
        if (!e.c || raised(e) || e.ring) continue;
        const P = e.pts, lim = e.w / 2 + 9;
        if (abs(e.mx - J.x) > e.L + lim || abs(e.mz - J.z) > e.L + lim) continue;
        let best = lim, q = null;
        for (let i = 0; i + 3 < P.length; i += 2) {
          const X = P[i + 2] - P[i], Z = P[i + 3] - P[i + 1], l = hypot(X, Z);
          if (!l || abs(X * ux + Z * uz) < .8 * l) continue;
          const t = max(0, min(1, ((J.x - P[i]) * X + (J.z - P[i + 1]) * Z) / (l * l))), x = P[i] + X * t, z = P[i + 1] + Z * t, d = hypot(x - J.x, z - J.z);
          if (d < best) { best = d; q = { e, s: e.cumLen[i >> 1] + t * l, x, z, ux: X / l, uz: Z / l, d }; }
        }
        // Room for the car that waits, and not on the far junction (the limits of Seoul's crossings, regional.js bindMidStop)
        if (q && q.s > 12 && q.s < e.L - 4) out.push(q);
      }
      if (!out.length) return out;
      const near = min(...out.map(q => q.d)) + 9;
      return out.filter(q => q.d < near).sort((a, b) => a.d - b.d);
    },
    // The axis of the bigger road (lower class, then width, both carriageways of a divided one): which side a beacon lets through is not
    // in the survey, so this is an estimate.
    mainAxis(i) {
      const c = [9, 9], w = [0, 0];
      for (const e of edges) if (e.el === i) { c[e.ea] = min(c[e.ea], e.c); w[e.ea] = max(w[e.ea], e.w * (e.ow ? 2 : 1)); }
      return c[0] < c[1] || c[0] === c[1] && w[0] >= w[1] ? 0 : 1;
    },
    // Lights of nodes and edges, by the new list
    bind(map, list) {
      for (const n of nodes) n[4] = map[n[4]] ?? -1;
      for (const e of edges) {
        e.el = nodes[e.v][4];
        if (e.el >= 0) { const L = list[e.el]; e.ea = abs(e.dx1 * L[2] + e.dz1 * L[3]) >= Math.SQRT1_2 ? 0 : 1; }
      }
    },
  };
}
