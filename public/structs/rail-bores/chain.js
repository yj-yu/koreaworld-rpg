// The drawn pieces of a track from its end in the hill outward, as one line. The tiles cut a track every 200 m or so.
const { hypot } = Math;
const key = p => Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10);
const heading = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };

export function pieceIndex(pieces) {
  const at = new Map();
  for (const p of pieces) if (p.length > 1) for (const e of [0, 1]) { const k = key(e ? p.at(-1) : p[0]); (at.get(k) || at.set(k, []).get(k)).push([p, e]); }
  return at;
}

// tip: [x, z] of the end. Walks at least `reach` metres, and on to the far end of a bridge that is under way there.
// Returns { Q: [x, z, state, metres from the tip], parts: Map(piece -> { from, back, length }) }, back when the piece runs
// towards the tip. Points at most STEP apart.
const STEP = 5, LONGEST = 1100;
export function walkOut(index, tip, reach) {
  const start = index.get(key(tip))?.[0];
  if (!start) return null;
  const Q = [], parts = new Map();
  let [p, e] = start, d = 0, done = false;
  while (p && !done) {
    const line = e ? p.slice().reverse() : p, from = d;
    parts.set(p, null);
    for (let i = 0; i < line.length; i++) {
      if (!i) { if (!Q.length) Q.push([line[0][0], line[0][1], line[0][3], 0]); continue; }
      const a = line[i - 1], b = line[i], l = hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / STEP)), deck = a[3] === 1 || b[3] === 1;
      if (!done) for (let k = 1; k <= n; k++) Q.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, deck ? 1 : k / n < .5 ? a[3] : b[3], d + l * k / n]);
      d += l;
      if (d >= LONGEST || d >= reach && !deck && b[3] !== 1) done = true;
    }
    parts.set(p, { from, back: e === 1, length: d - from });
    if (done) break;
    const end = line.at(-1), u = heading(line.at(-2), end);
    let best = .9, next = null;
    for (const [q, f] of index.get(key(end)) || []) {
      if (parts.has(q)) continue;
      const v = f ? heading(q.at(-1), q.at(-2)) : heading(q[0], q[1]), c = u[0] * v[0] + u[1] * v[1];
      if (c > best) { best = c; next = [q, f]; }
    }
    [p, e] = next || [null, 0];
  }
  return { Q, parts };
}
