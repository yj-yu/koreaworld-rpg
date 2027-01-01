// Ways cut into the pieces that the game draws, each a site of its own: few points on a straight, more in a bend, and at both ends one point of the neighbour.
/**
 * Numbers of the points that are kept of a line so that it stays within `off` metres, none further apart than `most` steps. at(i): the place of point i, any number
 * of metres. cuts: points that have to be kept
 */
export function thin(n, at, { off = .06, most = 5, cuts = new Set() } = {}) {
  const kept = [0];
  let from = 0;
  while (from < n - 1) {
    let to = from + 1;
    for (let next = from + 2; next <= Math.min(n - 1, from + most) && !cuts.has(next - 1); next++) {
      const [a, b] = [at(from), at(next)];
      const long = Math.hypot(...b.map((v, k) => v - a[k])) || 1;
      let far = 0;
      for (let i = from + 1; i < next; i++) {
        const p = at(i);
        const t = b.reduce((s, v, k) => s + (v - a[k]) * (p[k] - a[k]), 0) / long ** 2;
        far = Math.max(far, Math.hypot(...p.map((v, k) => v - a[k] - (b[k] - a[k]) * t)));
      }
      if (far > off) break;
      to = next;
    }
    kept.push(to);
    from = to;
  }
  return kept;
}

/** Pieces of at most `count` points and `long` metres: [from, to] places in the list `kept` */
export function pieces(kept, count, long, step = 1) {
  const out = [];
  let from = 0;
  for (let i = 1; i < kept.length; i++) {
    const last = i === kept.length - 1;
    if (!last && i - from < count && (kept[i + 1] - kept[from]) * step <= long) continue;
    out.push([from, i]);
    from = i;
  }
  // no crumb at the end
  if (out.length > 1 && out.at(-1)[1] - out.at(-1)[0] < 2 && out.at(-2)[1] - out.at(-2)[0] < count) out.splice(-2, 2, [out.at(-2)[0], out.at(-1)[1]]);
  return out;
}

/** The middle of a piece, in whole decimetres as the tiles have it */
export function middle(points) {
  const [xs, zs] = ['x', 'z'].map(k => points.map(p => p[k]));
  return { x: Math.round((Math.min(...xs) + Math.max(...xs)) * 5) / 10, z: Math.round((Math.min(...zs) + Math.max(...zs)) * 5) / 10 };
}

/** The site of a piece: points i of the list with one more at each end, which goes on straight where the line ends */
export function piece(kind, points, from, to, closed, more) {
  const n = points.length;
  const beyond = (a, b) => Object.fromEntries(Object.entries(a).map(([k, v]) => [k, 'xyz'.includes(k) ? 2 * v - b[k] : v]));
  const at = i => (i >= 0 && i < n ? points[i] : closed ? points[(i + n) % n] : i < 0 ? beyond(points[0], points[1]) : beyond(points[n - 1], points[n - 2]));
  const list = Array.from({ length: to - from + 3 }, (_, i) => at(from - 1 + i));
  return { kind, ...middle(list.slice(1, -1)), points: list, ...more };
}
