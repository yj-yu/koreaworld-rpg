// Ground roads on the 1 m patches of the Han banks, each on one height across its lanes. The 10 m ground of the levee is jagged where two roads of
// different height run side by side, and lay-han-levee.mjs would carry that onto the patches. Every road gets a height profile along its middle:
// the surveyed crest line where it is one (data/hangang/han-levee.json), else the median of the ground there, smoothed over about 25 m.
// roads: { half, pts, bridge }; lines: [half width, x, z, y ...]; at(x, z): ground or NaN; held(x, z): keep that height, 0 to 1.
// split(x, z): the game has an underpass or a wall there, two roads keep their own heights.
// loose(x, z): the ground says nothing about the road there, it only runs on between its neighbours, or a number: the lanes are at that height.
// Returns Map(vertex x * 65536 + z -> [height, distance beyond the lanes, below 0 on them, how far that road was raised]).
const { hypot, floor, round, max, min, abs, ceil } = Math, STEP = 5, MIX = 3, STEEP = .06, RAMP = .09, APART = 1;
export function levelRoads(roads, lines, at, held, FADE, loose = () => false, split = () => false) {
  const cell = (m, x, z, o) => { const k = floor(x / 20) + ',' + floor(z / 20); (m.get(k) || m.set(k, []).get(k)).push(o); }, near = (m, x, z) => { const o = [], i = floor(x / 20), j = floor(z / 20); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) o.push(...m.get((i + a) + ',' + (j + b)) || []); return o; };
  const seg = (x, z, a, b, c, d) => { const u = c - a, v = d - b, t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); return [hypot(x - a - u * t, z - b - v * t), t]; };
  const crest = new Map(); for (const l of lines) for (let i = 4; i < l.length; i += 3) cell(crest, (l[i] + l[i - 3]) / 2, (l[i + 1] + l[i - 2]) / 2, [l[i - 3], l[i - 2], l[i], l[i + 1], l[i - 1], l[i + 2]]);
  const nodes = new Map(), pieces = [], node = (x, z, half) => { // one node where roads meet
    const k = round(x * 2) + ',' + round(z * 2); let q = nodes.get(k);
    if (!q) { const y = at(x, z), on = near(crest, x, z).map(s => [...seg(x, z, ...s), s]).filter(s => s[0] < .8).map(([, t, s]) => s[4] + (s[5] - s[4]) * t); nodes.set(k, q = { x, z, y, base: y, line: on.length ? on.reduce((a, b) => abs(b - y) < abs(a - y) ? b : a) : null, pin: held(x, z), half, e: [] }); }
    q.half = max(q.half, half); return q; };
  for (const { pts: p, half, bridge, ramp } of roads) { if (bridge) continue; let last = null; for (let i = 0; i < p.length; i += 2) {
    const A = i ? [p[i - 2], p[i - 1]] : [p[0], p[1]], n = i ? max(1, ceil(hypot(p[i] - A[0], p[i + 1] - A[1]) / STEP)) : 1;
    for (let k = i ? 1 : n; k <= n; k++) { const q = node(A[0] + (p[i] - A[0]) * k / n, A[1] + (p[i + 1] - A[1]) * k / n, half); if (!Number.isFinite(q.y)) { last = null; continue; } if (last && last !== q) { last.e.push(q); q.e.push(last); pieces.push([last, q, half, hypot(q.x - last.x, q.z - last.z) * (ramp ? RAMP : STEEP)]); } last = q; } } }
  const all = [...nodes.values()].filter(q => Number.isFinite(q.y));
  // median of the ground over four steps each way along the roads
  for (const q of all) { if (q.line !== null) { q.want = q.line; continue; } const lane = loose(q.x, q.z); if (typeof lane === 'number') { q.want = q.line = lane; continue; } const seen = new Set([q]); let ring = [q]; for (let k = 0; k < 4; k++) { const next = []; for (const o of ring) for (const m of o.e) if (!seen.has(m)) { seen.add(m); next.push(m); } ring = next; } const h = [...seen].filter(o => o.line !== null || !loose(o.x, o.z) || o === q).map(o => o.line ?? o.base).sort((a, b) => a - b); q.want = h[h.length >> 1]; }
  for (const q of all) { q.y = q.want + (q.base - q.want) * q.pin; q.w = q.pin > .99 ? Infinity : q.line !== null ? 1.5 : loose(q.x, q.z) ? .001 : .12 + q.pin; q.goal = q.y; }
  for (let n = 0; n < 400; n++) for (const q of all) if (q.w < Infinity && q.e.length) { let s = 0; for (const m of q.e) s += m.y; q.y = (q.goal * q.w + s / q.e.length) / (q.w + 1); }
  // One road, one height: where the middle of a road runs on the lanes of another one the upper of the two counts, and the lower road climbs to it at
  // no more than STEEP (RAMP for side roads and ramps). A height that is held can not be raised: the rest of such a difference is shared out along the road.
  const grid = new Map(), rise = new Map();
  for (const s of pieces) { cell(grid, (s[0].x + s[1].x) / 2, (s[0].z + s[1].z) / 2, s); (s[0].out ||= []).push([s[1], s[3]]); (s[1].out ||= []).push([s[0], s[3]]); }
  for (const q of all) { q.on = []; if (split(q.x, q.z)) continue; for (const s of near(grid, q.x, q.z)) { if (s[0] === q || s[1] === q || s[0].e.includes(q) || s[1].e.includes(q)) continue; const [d, t] = seg(q.x, q.z, s[0].x, s[0].z, s[1].x, s[1].z); if (d < s[2] + .3 * q.half) { q.on.push([s[0], s[1], t]); } } }
  for (let n = 0; n < 4; n++) { // the lower one is raised as a whole, less by STEEP or RAMP for every metre along it, four times at most as that can meet a third road
    const seed = new Map(), cap = new Map(), top = new Set(), want = (q, y) => { if (q.pin <= .99 && y - q.y > (seed.get(q) || .3)) seed.set(q, y - q.y), cap.set(q, y); };
    for (const q of all) for (const [a, b, t] of q.on) { const y = a.y + (b.y - a.y) * t; if (abs(y - q.y) < APART) continue; if (y > q.y) { want(q, y); top.add(a).add(b); } else { top.add(q); for (const c of [a, b]) want(c, q.y - STEEP * hypot(c.x - q.x, c.z - q.z)); } }
    if (!seed.size) break; let wave = [...seed.keys()];
    while (wave.length) { const next = new Set(); for (const q of wave) for (const [m, d] of q.out || []) { const v = seed.get(q) - d; if (m.pin <= .99 && !split(m.x, m.z) && !(top.has(m) && !seed.has(m)) && v > (seed.get(m) || 0) + .01) { seed.set(m, v); cap.set(m, max(cap.get(q), cap.get(m) ?? 0)); next.add(m); } } wave = [...next]; }
    for (const [q, v] of seed) { if (!rise.has(q)) rise.set(q, q.y); q.y = max(q.y, min(q.y + v, cap.get(q))); }
  }
  for (let n = 0; n < 600; n++) { let left = 0; for (const [a, b, , m] of n & 1 ? pieces.toReversed() : pieces) { const d = a.y - b.y, o = abs(d) - m * 1.4; if (o < .01 || a.pin > .99 && b.pin > .99) continue; left++; const e = Math.sign(d) * o * (a.pin > .99 || b.pin > .99 ? 1 : .5); if (a.pin <= .99) a.y -= e; if (b.pin <= .99) b.y += e; } if (!left) break; }
  // the nearer of two roads side by side has the vertex, over MIX metres between them they are joined
  const best = new Map();
  for (const [a, b, half] of pieces) { const R = half + 1 + FADE;
    for (let x = ceil(min(a.x, b.x) - R); x <= max(a.x, b.x) + R; x++) for (let z = ceil(min(a.z, b.z) - R); z <= max(a.z, b.z) + R; z++) {
      const [d, t] = seg(x, z, a.x, a.z, b.x, b.z), e = d - half - 1; if (e > FADE) continue; const y = a.y + (b.y - a.y) * t, high = max(a.y - (rise.get(a) ?? a.y), b.y - (rise.get(b) ?? b.y)), k = x * 65536 + z; let l = best.get(k); if (!l) best.set(k, l = []);
      const same = l.findIndex(o => abs(o[1] - y) < .25); if (same < 0) l.push([e, y, high]); else if (e < l[same][0]) l[same] = [e, y, high]; } }
  const out = new Map();
  for (const [k, l] of best) { const e0 = min(...l.map(o => o[0])); let s = 0, w = 0; for (const [e, y] of l) { const f = max(0, 1 - (e - e0) / MIX) ** 2; s += y * f; w += f; } out.set(k, [s / w, e0, max(...l.map(o => o[0] - e0 < MIX ? o[2] : 0))]); }
  return out;
}
