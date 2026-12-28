// The passenger lines of data/transit/korea-rail-tracks.json (OpenStreetMap, ODbL). They run on through every tunnel, but
// are thinned to 30 m: good enough to say which mouth a line comes out of, not to draw the track in between.
import { readFileSync } from 'node:fs';
const { hypot, floor, ceil, max, min } = Math;
const CELL = 200, NEAR = 45, ALIGNED = .94;
const joint = p => p.map(v => v.toFixed(5)).join();

// Lines in metres, joined where one ends and exactly one other goes on.
export function readRoutes(file, O) {
  const parts = JSON.parse(readFileSync(file, 'utf8')).tracks.map(t => t.coords).filter(c => c.length > 1), ends = new Map(), used = new Set(), out = [];
  parts.forEach((c, i) => { for (const e of [0, 1]) { const k = joint(e ? c.at(-1) : c[0]); (ends.get(k) || ends.set(k, []).get(k)).push([i, e]); } });
  const grow = line => {
    for (;;) {
      const next = (ends.get(joint(line.at(-1))) || []).filter(([i]) => !used.has(i));
      if (next.length !== 1) return line;
      const [i, e] = next[0]; used.add(i);
      line.push(...(e ? parts[i].slice().reverse() : parts[i]).slice(1));
    }
  };
  parts.forEach((c, i) => { if (used.has(i)) return; used.add(i); out.push(grow(grow(c.slice()).reverse())); });
  return out.map(c => c.map(([lon, lat]) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz]));
}

// Routes with a metre count and a grid, to ask which ones pass a place.
export function routeIndex(routes) {
  const R = routes.map(P => { const D = [0]; for (let i = 1; i < P.length; i++) D.push(D[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, D }; });
  const cells = new Map();
  R.forEach(({ P, D }, r) => {
    for (let i = 1; i < P.length; i++) {
      const n = max(1, ceil((D[i] - D[i - 1]) / 100)), seen = new Set();
      for (let k = 0; k <= n; k++) seen.add(floor((P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k / n) / CELL) + ',' + floor((P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k / n) / CELL));
      for (const c of seen) (cells.get(c) || cells.set(c, []).get(c)).push([r, i]);
    }
  });
  // [{ r, s, off, way }]: route, metres along it, distance, and +1 or -1 for the direction into the hill
  const passing = m => {
    const best = new Map(), a = floor(m.x / CELL), b = floor(m.z / CELL);
    for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (const [r, i] of cells.get((a + u) + ',' + (b + v)) || []) {
      const { P, D } = R[r], [ax, az] = P[i - 1], l = D[i] - D[i - 1] || 1, ux = (P[i][0] - ax) / l, uz = (P[i][1] - az) / l;
      const t = max(0, min(l, (m.x - ax) * ux + (m.z - az) * uz)), off = hypot(m.x - ax - ux * t, m.z - az - uz * t), c = ux * m.ux + uz * m.uz;
      if (off < NEAR && Math.abs(c) > ALIGNED && !(best.get(r)?.off <= off)) best.set(r, { r, s: D[i - 1] + t, off, way: Math.sign(c) });
    }
    return [...best.values()];
  };
  return { R, passing };
}

// Follow every route out of a mouth into the hill: the first mouth it meets looks back at it. { a, b, r, from, to, clear }
export function followRoutes(mouths, index, longest = 60000) {
  const on = new Map(), at = new Map();
  for (const m of mouths) { const list = index.passing(m); at.set(m, list); for (const q of list) (on.get(q.r) || on.set(q.r, []).get(q.r)).push({ m, ...q }); }
  for (const l of on.values()) l.sort((p, q) => p.s - q.s);
  const found = [];
  for (const [r, l] of on) l.forEach((p, i) => {
    if (p.way < 0) return;
    // the twin track of the same mouth may stand between; a mouth that looks the same way does not end the tunnel
    for (let k = i + 1; k < l.length && l[k].s - p.s < longest; k++) {
      if (l[k].way > 0) { if (l[k].s - p.s > 150) return; continue; }
      if (l[k].m !== p.m && l[k].s - p.s > 15) found.push({ a: p.m, b: l[k].m, r, from: p.s, to: l[k].s, off: max(p.off, l[k].off) });
      return;
    }
  });
  return found;
}
