// Lines of the map as ways to ride on: pieces joined end to end, corners rounded, points at even spacing. Points are [x, z] in metres.
const between = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
export const far = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

/** Pieces in their order joined to one line, each turned round where its other end is the nearer one */
export function join(pieces) {
  let out = pieces[0];
  if (pieces[1] && Math.min(...[0, -1].map(k => far(out[0], pieces[1].at(k)))) < Math.min(...[0, -1].map(k => far(out.at(-1), pieces[1].at(k))))) out = [...out].reverse();
  for (const piece of pieces.slice(1)) {
    const next = far(out.at(-1), piece[0]) <= far(out.at(-1), piece.at(-1)) ? piece : [...piece].reverse();
    out = [...out, ...(far(out.at(-1), next[0]) < .5 ? next.slice(1) : next)];
  }
  return out;
}

/** Corners cut off again and again: the map has few points in a bend. A line keeps its ends */
export function round(P, closed, times = 3) {
  let out = P;
  for (let n = 0; n < times; n++) {
    const last = out.length - (closed ? 0 : 1);
    const cut = [];
    for (let i = 0; i < last; i++) {
      const [a, b] = [out[i], out[(i + 1) % out.length]];
      const t = Math.min(.25, 2.5 / (far(a, b) || 1)); // a long straight stays one
      cut.push(!closed && !i ? a : between(a, b, t), !closed && i === last - 1 ? b : between(a, b, 1 - t));
    }
    out = cut;
  }
  return out;
}

/** Points at even spacing near `step`. closed: the last point is not the first one again */
export function even(P, closed, step = 1) {
  const all = closed ? [...P, P[0]] : P;
  const at = [0];
  for (let i = 1; i < all.length; i++) at.push(at[i - 1] + far(all[i - 1], all[i]));
  const n = Math.max(1, Math.round(at.at(-1) / step));
  let k = 1;
  return Array.from({ length: closed ? n : n + 1 }, (_, i) => {
    const s = at.at(-1) * i / n;
    while (k < all.length - 1 && at[k] < s) k++;
    return between(all[k - 1], all[k], (s - at[k - 1]) / (at[k] - at[k - 1] || 1));
  });
}

/** Running mean with a bell of `wide` points, over numbers. Ends of an open line keep their own value */
export function smooth(list, wide, closed) {
  const reach = Math.ceil(2.5 * wide);
  const weight = Array.from({ length: 2 * reach + 1 }, (_, i) => Math.exp(-(((i - reach) / wide) ** 2) / 2));
  const n = list.length;
  return list.map((_, i) => {
    const m = closed ? reach : Math.min(reach, i, n - 1 - i);
    let [sum, all] = [0, 0];
    for (let d = -m; d <= m; d++) {
      const w = weight[d + reach];
      sum += w * list[(i + d + n) % n];
      all += w;
    }
    return sum / all;
  });
}

/** A way with even points and bends without corners: at most about a metre beside the line of the map */
export function wayOf(P, { closed = false, step = 1, wide = 2.5 } = {}) {
  const E = even(round(P, closed), closed, step);
  const [xs, zs] = [0, 1].map(k => smooth(E.map(p => p[k]), wide / step, closed));
  return xs.map((x, i) => [x, zs[i]]);
}

/** Turn of a way for each metre, signed, at every point */
export function bends(P, closed, reach = 2) {
  const n = P.length;
  return P.map((p, i) => {
    if (!closed && (i < reach || i >= n - reach)) return 0;
    const [a, b] = [P[(i - reach + n) % n], P[(i + reach) % n]];
    const [u, v] = [[p[0] - a[0], p[1] - a[1]], [b[0] - p[0], b[1] - p[1]]];
    const turn = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]);
    return turn / ((Math.hypot(...u) + Math.hypot(...v)) / 2 || 1);
  });
}
