// Bodies that run along a line in space: rails, beams, tubes and channels, drawn through one frame at each point of the line.
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = v => {
  const l = Math.hypot(...v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

/** A place in a frame: metres to the right, up and along */
export const at = ({ p, right, up, along }, u, v, w = 0) => [0, 1, 2].map(k => p[k] + right[k] * u + up[k] * v + along[k] * w);

/**
 * Frames of a line, one for each point but the first and the last, which only give the direction. P: [{ p: [x, y, z], face (which way is right, 0 along +x, a
 * quarter turn along +z), bank }]. Right stays level until it is banked, so that a line may run straight up, over and down again as in a loop
 */
export function framesOf(P) {
  return P.slice(1, -1).map(({ p, face, bank = 0 }, i) => {
    const along = unit(minus(P[i + 2].p, P[i].p));
    const level = [Math.cos(face), 0, Math.sin(face)];
    const off = dot(level, along);
    const side = unit(level.map((v, k) => v - along[k] * off));
    const over = cross(side, along);
    const [c, s] = [Math.cos(bank), Math.sin(bank)];
    return { p, along, right: side.map((v, k) => v * c - over[k] * s), up: over.map((v, k) => v * c + side[k] * s) };
  });
}

/** Four corners as two triangles that look along the normals [at a, b, c, d] */
export function quadTo(S, P, normals, colour) {
  const n = cross(minus(P[1], P[0]), minus(P[2], P[0]));
  const m = cross(minus(P[2], P[0]), minus(P[3], P[0]));
  const back = dot(n, normals[0]) + dot(m, normals[2]) < 0;
  const [Q, N] = back ? [[...P].reverse(), [...normals].reverse()] : [P, normals];
  S.quad(...Q, colour, N);
}

/**
 * A profile [[u, v] ...] drawn along frames. closed: its last point joins the first one, and its faces look outwards. Otherwise they look to the left of the way the
 * profile runs, seen along the line, and `both` draws the other side too. smooth: round edges between the faces
 */
export function sweep(S, frames, profile, colour, { closed = false, both = false, smooth = false } = {}) {
  const n = profile.length;
  const edges = Array.from({ length: closed ? n : n - 1 }, (_, j) => {
    const [a, b] = [profile[j], profile[(j + 1) % n]];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(a[1] - b[1]) / l, (b[0] - a[0]) / l];
  });
  const area = profile.reduce((s, p, j) => s + p[0] * profile[(j + 1) % n][1] - p[1] * profile[(j + 1) % n][0], 0);
  const turn = closed && area > 0 ? -1 : 1;
  const paint = typeof colour === 'function' ? colour : () => colour;
  const corner = (j, e) => {
    if (!smooth) return edges[e];
    const [a, b] = closed ? [edges[(j - 1 + n) % n], edges[j % n]] : [edges[Math.max(0, j - 1)], edges[Math.min(n - 2, j)]];
    return [a[0] + b[0], a[1] + b[1]];
  };
  const normal = ({ right, up }, [u, v], side) => unit([0, 1, 2].map(k => (right[k] * u + up[k] * v) * side));
  for (let i = 1; i < frames.length; i++) {
    const [f, g] = [frames[i - 1], frames[i]];
    for (let e = 0; e < edges.length; e++) {
      const [a, b] = [profile[e], profile[(e + 1) % n]];
      const P = [at(f, ...a), at(g, ...a), at(g, ...b), at(f, ...b)];
      for (const side of both ? [turn, -turn] : [turn]) {
        quadTo(S, P, [normal(f, corner(e, e), side), normal(g, corner(e, e), side), normal(g, corner(e + 1, e), side), normal(f, corner(e + 1, e), side)], paint(i - 1, e));
      }
    }
  }
}

/** Closed ring of `sides` corners round (u, v) */
export const ringAt = (u, v, r, sides) => Array.from({ length: sides }, (_, i) => {
  const t = (i + .5) / sides * 2 * Math.PI;
  return [u + r * Math.cos(t), v + r * Math.sin(t)];
});
