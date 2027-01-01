// Shapes of the objects and the rooms from a few smooth forms: turned bodies, skins over rows of points, tubes, ribbons and cut plates. Everything goes as single
// triangles into a sink: the mesh of a room (mesh.js) or the sculpting kit of the street (public/nature/kit.js). Metres, y up, +z is the front; colours sRGB 0 to 1.
const { abs, cos, hypot, max, min, PI, sin } = Math;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = v => { const l = hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const mixed = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

/** Small steady noise of one or two numbers, 0 to 1 */
export const dice = (i, j = 0) => { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
export function rough(x, y) {
  const i = Math.floor(x), j = Math.floor(y), f = t => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j);
  return (dice(i, j) * (1 - u) + dice(i + 1, j) * u) * (1 - v) + (dice(i, j + 1) * (1 - u) + dice(i + 1, j + 1) * u) * v;
}

/** Triangles of a flat outline [[x, y], ...], counter clockwise, by cutting ears */
export function ears(P) {
  const left = P.map((_, i) => i), out = [], area = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
  for (let guard = P.length * P.length; left.length > 3 && guard > 0; guard--) {
    const n = left.length;
    let cut = -1;
    for (let k = 0; k < n && cut < 0; k++) {
      const [a, b, c] = [left[(k + n - 1) % n], left[k], left[(k + 1) % n]];
      if (area(P[a], P[b], P[c]) <= 1e-12) continue;
      if (!left.some(q => q !== a && q !== b && q !== c && area(P[a], P[b], P[q]) >= 0 && area(P[b], P[c], P[q]) >= 0 && area(P[c], P[a], P[q]) >= 0)) cut = k;
    }
    if (cut < 0) cut = 0;
    out.push([left[(cut + n - 1) % n], left[cut], left[(cut + 1) % n]]);
    left.splice(cut, 1);
  }
  out.push([...left]);
  return out;
}

/** sink: { tri(a, b, c, colour, normals), as(kind)? }; the colour is one triple or one for each corner */
export function createForms(sink) {
  let R = [1, 0, 0, 0, 1, 0, 0, 0, 1], O = [0, 0, 0];
  const stack = [];
  const turn = v => [R[0] * v[0] + R[1] * v[1] + R[2] * v[2], R[3] * v[0] + R[4] * v[1] + R[5] * v[2], R[6] * v[0] + R[7] * v[1] + R[8] * v[2]];
  const place = p => { const q = turn(p); return [q[0] + O[0], q[1] + O[1], q[2] + O[2]]; };
  const F = {
    /** everything that `make` adds stands on this frame: turned by rx, then rz, then ry, sized by s */
    on({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1 }, make) {
      stack.push([R, O]);
      const [a, b, c, d, e, f] = [cos(rx), sin(rx), cos(ry), sin(ry), cos(rz), sin(rz)], o = place([x, y, z]);
      // Ry * Rz * Rx
      const L = [c * e, -c * f * a + d * b, c * f * b + d * a, f, e * a, -e * b, -d * e, d * f * a + c * b, -d * f * b + c * a], M = [];
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M.push(s * (R[i * 3] * L[j] + R[i * 3 + 1] * L[3 + j] + R[i * 3 + 2] * L[6 + j]));
      R = M; O = o;
      try { make(F); } finally { [R, O] = stack.pop(); }
      return F;
    },
    tri(a, b, c, col, n = null) {
      const k = n || (q => [q, q, q])(unit(cross(sub(b, a), sub(c, a))));
      sink.tri(place(a), place(b), place(c), col, k.map(v => unit(turn(v))));
      return F;
    },
    quad(a, b, c, d, col, n = null) { F.tri(a, b, c, col, n && [n[0], n[1], n[2]]); return F.tri(a, c, d, col, n && [n[0], n[2], n[3]]); },
    /** rows of points as one smooth skin, seen from the side on which (along a row) x (from row to row) points. colour: triple or (row, point) => triple; ring: rows are closed */
    skin(rows, colour, { ring = false } = {}) {
      const m = rows[0].length, paint = typeof colour === 'function' ? colour : () => colour;
      const N = rows.map((row, i) => row.map((_, j) => {
        const l = row[j ? j - 1 : ring ? m - 2 : 0], r = row[j < m - 1 ? j + 1 : ring ? 1 : m - 1];
        let n = cross(sub(r, l), sub(rows[min(rows.length - 1, i + 1)][j], rows[max(0, i - 1)][j]));
        if (hypot(...n) < 1e-14) { const other = rows[i ? i - 1 : 1], a = other[j ? j - 1 : m - 2], b = other[(j + 1) % m]; n = cross(sub(b, a), i ? sub(row[j], other[j]) : sub(other[j], row[j])); }
        return unit(n);
      }));
      const same = (a, b) => abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2]) < 1e-9;
      for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < m; j++) {
        const [a, b, c, d] = [rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j]], k = ring && j + 2 === m ? 0 : j + 1;
        const [p, q, s, t] = [paint(i, j), paint(i, k), paint(i + 1, k), paint(i + 1, j)];
        if (!same(a, b)) F.tri(a, b, c, [p, q, s], [N[i][j], N[i][j + 1], N[i + 1][j + 1]]);
        if (!same(c, d)) F.tri(a, c, d, [p, s, t], [N[i][j], N[i + 1][j + 1], N[i + 1][j]]);
      }
      return F;
    },
    /** a body turned round y from its profile [[radius, y], ...] upwards on the outside; `shape(angle, y, r)` bends the radius; a profile point with a third entry has a sharp edge */
    lathe(profile, colour, { seg = 24, shape = null, flat = 1 } = {}) {
      const runs = [[]];
      for (const p of profile) { runs.at(-1).push(p); if (p[2]) runs.push([p]); }
      for (const run of runs) if (run.length > 1) {
        F.skin(run.map(([r, y]) => Array.from({ length: seg + 1 }, (_, j) => {
          const a = -(j % seg) / seg * 2 * PI, k = shape ? shape(a, y, r) : r;
          return [sin(a) * -k, y, cos(a) * k * flat];
        })), colour, { ring: true });
      }
      return F;
    },
    /** a round bar along points; r: number, list or (t) => number; flat: squeezes it across */
    tube(path, r, colour, { seg = 8, caps = true } = {}) {
      const n = path.length, at = typeof r === 'function' ? r : t => (Array.isArray(r) ? r[Math.round(t * (n - 1))] : r);
      let u = null;
      const rows = path.map((p, i) => {
        const d = unit(sub(path[min(n - 1, i + 1)], path[max(0, i - 1)]));
        u = u ? unit(sub(u, d.map(v => v * (u[0] * d[0] + u[1] * d[1] + u[2] * d[2])))) : unit(cross(d, abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0]));
        const v = cross(d, u), k = at(i / (n - 1 || 1));
        return Array.from({ length: seg + 1 }, (_, j) => { const a = (j % seg) / seg * 2 * PI; return p.map((q, e) => q + (u[e] * cos(a) + v[e] * sin(a)) * k); });
      });
      F.skin(rows, colour, { ring: true });
      if (caps) for (const [row, p, back] of [[rows[0], path[0], 1], [rows[n - 1], path[n - 1], 0]]) for (let j = 0; j < seg; j++) back ? F.tri(p, row[j + 1], row[j], pick(colour)) : F.tri(p, row[j], row[j + 1], pick(colour));
      return F;
    },
    ball(x, y, z, size, colour, { seg = 10, rows = 6 } = {}) {
      const [a, b, c] = Array.isArray(size) ? size : [size, size, size];
      return F.on({ x, y, z }, () => F.skin(Array.from({ length: rows + 1 }, (_, i) => {
        const t = PI * i / rows - PI / 2, r = i % rows ? cos(t) : 0;
        return Array.from({ length: seg + 1 }, (_, j) => { const f = (j % seg) / seg * 2 * PI; return [sin(f) * r * a, sin(t) * b, cos(f) * r * c]; });
      }), colour, { ring: true }));
    },
    /** box with its foot at y; top: share of the foot that the upper face keeps */
    box(x, y, z, w, h, d, col, { top = 1, yaw = 0 } = {}) {
      return F.on({ x, y, z, ry: yaw }, () => {
        const [a, b, c, e] = [w / 2, d / 2, w / 2 * top, d / 2 * top], lo = [[-a, 0, b], [a, 0, b], [a, 0, -b], [-a, 0, -b]], hi = [[-c, h, e], [c, h, e], [c, h, -e], [-c, h, -e]];
        for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; F.quad(lo[i], lo[j], hi[j], hi[i], col); }
        F.quad(...hi, col).quad(lo[3], lo[2], lo[1], lo[0], col);
      });
    },
    /** flat outline [[x, y], ...] counter clockwise, t thick, its middle at z = 0; bend(x, y, z) moves every point */
    plate(outline, t, col, bend = (x, y, z) => [x, y, z]) {
      const front = outline.map(([x, y]) => bend(x, y, t / 2)), back = outline.map(([x, y]) => bend(x, y, -t / 2)), n = outline.length;
      for (const [a, b, c] of ears(outline)) F.tri(front[a], front[b], front[c], col).tri(back[a], back[c], back[b], col);
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.quad(back[i], back[j], front[j], front[i], col); }
      return F;
    },
    /** a flat band along [[x, y], ...] in the plane of the front; width: number or (t) => number */
    ribbon(path, width, t, col, bend) {
      const n = path.length, at = typeof width === 'function' ? width : () => width, L = [], Q = [];
      path.forEach(([x, y], i) => {
        const a = path[max(0, i - 1)], b = path[min(n - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1, w = max(1e-5, at(i / (n - 1))) / 2, nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w;
        L.push([x + nx, y + ny]); Q.push([x - nx, y - ny]);
      });
      const move = bend || ((x, y, z) => [x, y, z]), up = p => move(...p, t / 2), low = p => move(...p, -t / 2);
      for (let i = 0; i + 1 < n; i++) {
        F.quad(up(Q[i]), up(Q[i + 1]), up(L[i + 1]), up(L[i]), col).quad(low(L[i]), low(L[i + 1]), low(Q[i + 1]), low(Q[i]), col);
        F.quad(low(Q[i]), low(Q[i + 1]), up(Q[i + 1]), up(Q[i]), col).quad(up(L[i]), up(L[i + 1]), low(L[i + 1]), low(L[i]), col);
      }
      return F;
    },
    /** what the next triangles are made of, where the sink knows materials */
    as(kind) { sink.as?.(kind); return F; },
  };
  return F;
}
const pick = c => (typeof c === 'function' ? c(0, 0) : c);

/** points of a curl: from (x, y) outwards on a spiral, turns > 0 to the left */
export const curl = (x, y, r0, r1, from, turns, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = from + turns * 2 * PI * t, r = r0 + (r1 - r0) * t; return [x + cos(a) * r, y + sin(a) * r]; });
/** a smooth way through points of two or three numbers */
export function spline(P, each = 6) {
  const out = [], at = i => P[max(0, min(P.length - 1, i))];
  for (let i = 0; i + 1 < P.length; i++) for (let k = 0; k < each; k++) {
    const t = k / each, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    out.push(b.map((_, e) => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3)));
  }
  out.push([...P.at(-1)]);
  return out;
}
