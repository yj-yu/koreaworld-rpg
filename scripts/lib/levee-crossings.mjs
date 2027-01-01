// Where a road on the Han levee passes under another one and the game has no underpass there, one ground cannot carry both. The upper road keeps its
// surveyed height and the lower one climbs to it and down again at no more than 8%, as the side roads do in fit-han-levee.mjs. Estimated: in reality it runs below.
// lines: [half width, x, z, y, x, z, y ...] of data/hangang/han-levee.json. Returns [{ a, b, hw, ya, yb, upper }] of the stretches to lay again.
const STEEP = .08, APART = 2.5, { hypot, max, min, floor } = Math;
// roads: [half width, x, z, x, z ...] of the ground roads that run on from there, on the height of ground(x, z).
export function leveeCrossings(lines, roads = [], ground = () => 0, skip = () => false) {
  const pts = [], segs = [], grid = new Map(), nodes = new Map();
  const walk = (l, crest) => { let last = null; for (let i = 1; i < l.length; i += 3) {
    const [x, z, y] = l.slice(i, i + 3), k = Math.round(x * 2) + ',' + Math.round(z * 2), at = nodes.get(k) || nodes.set(k, []).get(k); let q = at.find(q => Math.abs(q.y - y) < 1.5); if (!q) at.push(q = { x, z, y, now: y, e: [] }), pts.push(q);
    if (last && last !== q) { const d = hypot(x - last.x, z - last.z), s = { a: last, b: q, hw: l[0], crest }; if (crest) q.c = last.c = true; last.e.push([q, d]); q.e.push([last, d]); segs.push(s); const g = floor((x + last.x) / 80) + ',' + floor((z + last.z) / 80); if (crest) (grid.get(g) || grid.set(g, []).get(g)).push(s); } last = q; } };
  lines.forEach(l => walk(l, true));
  const near = (x, z) => { const o = [], i = floor(x / 40), j = floor(z / 40); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) o.push(...grid.get((i + a) + ',' + (j + b)) || []); return o; };
  const reach = (s, x, z) => { const u = s.b.x - s.a.x, v = s.b.z - s.a.z, t = max(0, min(1, ((x - s.a.x) * u + (z - s.a.z) * v) / (u * u + v * v || 1))); return [hypot(x - s.a.x - u * t, z - s.a.z - v * t) - s.hw, s.a.y + (s.b.y - s.a.y) * t]; };
  for (const l of roads) { // resampled, on the crest line where it is one
    const row = [l[0]]; let was = null;
    for (let i = 1; i < l.length; i += 2) { const [X, Z] = [l[i], l[i + 1]], [A, B] = i > 1 ? [l[i - 2], l[i - 1]] : [X, Z], n = max(1, Math.ceil(hypot(X - A, Z - B) / 10.5)); for (let k = i > 1 ? 1 : n; k <= n; k++) {
      const x = A + (X - A) * k / n, z = B + (Z - B) * k / n, on = near(x, z).map(s => [reach(s, x, z), s.hw]).filter(([[e], hw]) => e + hw < .8).map(([[, y]]) => y), g = ground(x, z); was = on.length ? on.reduce((a, b) => Math.abs(b - (was ?? g)) < Math.abs(a - (was ?? g)) ? b : a) : g; row.push(x, z, was); } }
    walk(row, false);
  }
  const over = new Set(); let wave = [];
  for (const q of pts) { if (skip(q.x, q.z) || !q.c) continue; for (const s of near(q.x, q.z)) { const [e, y] = reach(s, q.x, q.z); if (e < 0 && y - q.y > APART) { over.add(s); if (y > q.now) { q.now = y; wave.push(q); } } } }
  const crossings = wave.length;
  while (wave.length) { const next = new Set(); for (const q of wave) for (const [m, d] of q.e) if (q.now - STEEP * d - m.now > .02 && !skip(m.x, m.z)) { m.now = q.now - STEEP * d; next.add(m); } wave = [...next]; }
  const out = segs.filter(s => s.a.now > s.a.y + .1 || s.b.now > s.b.y + .1), low = new Set(out), upper = new Set(over);
  for (const s of out) for (const o of near((s.a.x + s.b.x) / 2, (s.a.z + s.b.z) / 2)) if (!low.has(o) && min(o.a.y, o.b.y) > max(s.a.y, s.b.y) + 1) upper.add(o);
  const row = (s, up) => ({ a: [s.a.x, s.a.z], b: [s.b.x, s.b.z], hw: s.hw, ya: s.a.now, yb: s.b.now, upper: up });
  return { crossings, rows: [...out.map(s => row(s, false)), ...[...upper].map(s => row(s, true))], raised: pts.filter(q => q.now > q.y + .1) };
}
