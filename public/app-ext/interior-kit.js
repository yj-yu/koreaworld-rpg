// Shapes for cabins and cockpits: one merged, vertex-coloured mesh. Numbers are metres in the caller's own frame.
// shade(p, n, rgb) bakes light into the colours, for rooms lit by their own lamps. Without it the scene lights the mesh.
const linear = new Map();
const rgb = hex => {
  let c = linear.get(hex);
  if (!c) linear.set(hex, c = [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(v => (v /= 255) < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4));
  return c;
};
const { sin, cos, PI, hypot, max, min } = Math;
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const l = hypot(...v) || 1; return v.map(x => x / l); };
export const span = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);

// The 24 local vertices belong to six faces, twelve bevels and eight corners.
let roundedFaces;
function roundedBoxFaces() {
  const indices = [], tri = (a, b, c) => indices.push(a, b, c);
  const at = ([a, b, c], k) => 3 * ((a > 0 ? 4 : 0) + (b > 0 ? 2 : 0) + (c > 0 ? 1 : 0)) + k;
  for (let k = 0; k < 3; k++) {
    const [i, j] = [0, 1, 2].filter(v => v !== k);
    for (const s of [-1, 1]) {
      const c = (u, v) => { const o = [0, 0, 0]; o[k] = s; o[i] = u; o[j] = v; return at(o, k); };
      tri(c(-1, -1), c(1, -1), c(1, 1)); tri(c(-1, -1), c(1, 1), c(-1, 1));
    }
    for (const u of [-1, 1]) for (const v of [-1, 1]) {
      const c = (e, f) => { const o = [0, 0, 0]; o[k] = e; o[i] = u; o[j] = v; return at(o, f); };
      tri(c(-1, i), c(1, i), c(1, j)); tri(c(-1, i), c(1, j), c(-1, j));
    }
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) tri(at([a, b, c], 0), at([a, b, c], 1), at([a, b, c], 2));
  return new Uint8Array(indices);
}

// Large passenger cabins emit positions, colours and triangles in triples.
// Grow in fixed pages rather than resizing three large JS number arrays.
function triples(Type) {
  const pages = [], capacity = 4096 * 3;
  let length = 0;
  function add(a, b, c) {
    const offset = length % capacity;
    if (!offset) pages.push(new Type(capacity));
    const page = pages[pages.length - 1];
    page[offset] = a; page[offset + 1] = b; page[offset + 2] = c;
    length += 3;
  }
  return {
    get length() { return length; },
    at(i) { return pages[Math.floor(i / capacity)][i % capacity]; },
    push(a, b, c, d, e, f) {
      add(a, b, c);
      if (d !== undefined) add(d, e, f);
    },
    finish(Output) {
      const result = new Output(length);
      for (let i = 0; i < pages.length; i++) {
        const offset = i * capacity;
        result.set(pages[i].subarray(0, length - offset), offset);
      }
      return result;
    },
  };
}

// Unlit cabins still use each normal to bake the vertex colour, but
// need not retain a second full set of coordinates for the mesh.
export function kit(shade, { normals = true, paged = false } = {}) {
  // Stage at GPU precision. Only the current bevel and tube ends need
  // their original coordinates after the first pass through vertex().
  const pos = paged ? triples(Float32Array) : [], norm = normals ? [] : null;
  let bevel;
  const col = paged ? triples(Float32Array) : [], idx = paged ? triples(Uint32Array) : [];
  function vertex(p, n, c, gain = 1) {
    let k = rgb(c);
    if (shade) k = shade(p, n, k);
    pos.push(p[0], p[1], p[2]);
    if (norm) norm.push(n[0], n[1], n[2]);
    col.push(k[0] * gain, k[1] * gain, k[2] * gain);
    return pos.length / 3 - 1;
  }
  /** Flat quad. `out` is the side it is seen from (a direction) when the corner order does not say so. */
  function face(a, b, c, d, hex, out, gain) {
    const normal = cross(sub(b, a), sub(d, a));
    let n = unit(normal[0] || normal[1] || normal[2] ? normal : cross(sub(c, b), sub(d, b)));
    const flip = out && dot(n, out) < 0;
    if (flip) n = n.map(v => -v);
    const i = vertex(a, n, hex, gain);
    vertex(b, n, hex, gain);
    vertex(c, n, hex, gain);
    vertex(d, n, hex, gain);
    if (flip) idx.push(i, i + 2, i + 1, i, i + 3, i + 2);
    else idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  /** Smooth surface through rows of points; seen from the side `out(p)` points to. hex may differ per row. */
  function patch(rows, hex, out, gain) {
    const w = rows[0].length, at = (i, j) => rows[max(0, min(rows.length - 1, i))][max(0, min(w - 1, j))], ids = [];
    let turn = 0;
    rows.forEach((row, i) => row.forEach((p, j) => {
      let n = unit(cross(sub(at(i + 1, j), at(i - 1, j)), sub(at(i, j + 1), at(i, j - 1))));
      const o = out(p);
      if (dot(n, o) < 0) { n = n.map(v => -v); turn++; }
      ids.push(vertex(p, n, Array.isArray(hex) ? hex[i] : hex, gain));
    }));
    const back = turn > ids.length / 2;
    for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j + 1 < w; j++) {
      const a = ids[i * w + j], b = ids[(i + 1) * w + j], c = b + 1, d = a + 1;
      idx.push(...back ? [a, c, b, a, d, c] : [a, b, c, a, c, d]);
    }
  }
  /** Plain box: centre x and z, bottom y. `open` lists faces nobody can see: any of l r b t f a (low x, high x, bottom, top, low z, high z). */
  function box(x, y, z, w, h, l, hex, open = '', warp) {
    const X = [x - w / 2, x + w / 2], Y = [y, y + h], Z = [z - l / 2, z + l / 2], p = (i, j, k) => { const v = [X[i], Y[j], Z[k]]; return warp ? warp(v) : v; };
    if (!open.includes('l')) face(p(0, 0, 0), p(0, 0, 1), p(0, 1, 1), p(0, 1, 0), hex, [-1, 0, 0]);
    if (!open.includes('r')) face(p(1, 0, 0), p(1, 0, 1), p(1, 1, 1), p(1, 1, 0), hex, [1, 0, 0]);
    if (!open.includes('b')) face(p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1), hex, [0, -1, 0]);
    if (!open.includes('t')) face(p(0, 1, 0), p(1, 1, 0), p(1, 1, 1), p(0, 1, 1), hex, [0, 1, 0]);
    if (!open.includes('f')) face(p(0, 0, 0), p(1, 0, 0), p(1, 1, 0), p(0, 1, 0), hex, [0, 0, -1]);
    if (!open.includes('a')) face(p(0, 0, 1), p(1, 0, 1), p(1, 1, 1), p(0, 1, 1), hex, [0, 0, 1]);
  }
  /** Box with rounded edges (44 triangles). warp moves its points, for wedges and leaning parts. */
  function soft(x, y, z, w, h, l, r, hex, warp) {
    const H = [w / 2, h / 2, l / 2], q = [min(r, H[0]), min(r, H[1]), min(r, H[2])], mid = [x, y + h / 2, z];
    // Three vertices per corner, ordered by sign in x, y, z then axis.
    // Keep their normals local: a warp can change the triangle winding.
    const base = pos.length / 3, axes = [];
    const corners = bevel ||= new Float64Array(24 * 3);
    for (const a of [-1, 1]) for (const b of [-1, 1]) for (const c of [-1, 1]) for (let k = 0; k < 3; k++) {
      const n = [0, 0, 0];
      n[k] = k === 0 ? a : k === 1 ? b : c;
      let p = [mid[0] + a * (H[0] - (k === 0 ? 0 : q[0])),
               mid[1] + b * (H[1] - (k === 1 ? 0 : q[1])),
               mid[2] + c * (H[2] - (k === 2 ? 0 : q[2]))];
      if (warp) p = warp(p);
      vertex(p, n, hex);
      const offset = axes.length * 3;
      corners[offset] = p[0]; corners[offset + 1] = p[1]; corners[offset + 2] = p[2];
      axes.push(n);
    }
    // The same corner triples repeat across all the seats, but a warp
    // or a collapsed bevel can change each triangle's winding.
    const triples = roundedFaces ||= roundedBoxFaces();
    for (let i = 0; i < triples.length; i += 3) {
      const a = triples[i], b = triples[i + 1], c = triples[i + 2];
      const A = a * 3, B = b * 3, C = c * 3;
      const ux = corners[B] - corners[A], uy = corners[B + 1] - corners[A + 1], uz = corners[B + 2] - corners[A + 2];
      const vx = corners[C] - corners[A], vy = corners[C + 1] - corners[A + 1], vz = corners[C + 2] - corners[A + 2];
      const p = axes[a], q = axes[b], r = axes[c];
      const facing = (uy * vz - uz * vy) * (p[0] + q[0] + r[0])
        + (uz * vx - ux * vz) * (p[1] + q[1] + r[1])
        + (ux * vy - uy * vx) * (p[2] + q[2] + r[2]);
      if (facing < 0) idx.push(base + a, base + c, base + b);
      else idx.push(base + a, base + b, base + c);
    }
  }
  /** A side profile [[z, y], ...] drawn out from x0 to x1 with rounded shoulders: cushions, backrests, armrests. */
  function prism(profile, x0, x1, r, hex) {
    const n = profile.length, cz = profile.reduce((s, p) => s + p[0], 0) / n, cy = profile.reduce((s, p) => s + p[1], 0) / n;
    const area = profile.reduce((s, p, i) => { const q = profile[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0), way = area > 0 ? 1 : -1;
    const out = profile.map((p, i) => { const a = profile[(i + n - 1) % n], b = profile[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [way * (b[1] - a[1]) / l, -way * (b[0] - a[0]) / l]; });
    const ring = (x, k, side) => profile.map((p, i) => vertex([x, p[1] - out[i][1] * r * k, p[0] - out[i][0] * r * k], unit([side, out[i][1] * (1 - k * .5), out[i][0] * (1 - k * .5)]), hex));
    const rings = [ring(x0, 1, -1), ring(x0 + r, 0, 0), ring(x1 - r, 0, 0), ring(x1, 1, 1)];
    for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, [a, b, c, d] = [rings[k][i], rings[k][j], rings[k + 1][j], rings[k + 1][i]];
      idx.push(...way > 0 ? [a, c, b, a, d, c] : [a, b, c, a, c, d]);
    }
    for (const [ids, side] of [[rings[0], -1], [rings[3], 1]]) {
      const x = side < 0 ? x0 : x1, m = vertex([x, cy, cz], [side, 0, 0], hex);
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; idx.push(...(side > 0) === (way > 0) ? [m, ids[j], ids[i]] : [m, ids[i], ids[j]]); }
    }
  }
  /** Round bar through points. */
  function tube(points, r, hex, seg = 8, cap = true) {
    const ends = cap ? [] : null;
    const rings = points.map((p, i) => {
      const d = unit(sub(points[min(points.length - 1, i + 1)], points[max(0, i - 1)])), u = unit(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), v = cross(u, d), R = typeof r === 'function' ? r(i / (points.length - 1)) : r;
      const end = cap && (i === 0 || i === points.length - 1) ? [] : null;
      if (end) ends.push(end);
      return Array.from({ length: seg }, (_, j) => {
        const a = j / seg * 2 * PI, x = cos(a), y = sin(a);
        const n = [u[0] * x + v[0] * y, u[1] * x + v[1] * y, u[2] * x + v[2] * y];
        const point = [p[0] + n[0] * R, p[1] + n[1] * R, p[2] + n[2] * R];
        if (end) end.push(point);
        return vertex(point, n, hex);
      });
    });
    for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; idx.push(rings[i][j], rings[i][k], rings[i + 1][k], rings[i][j], rings[i + 1][k], rings[i + 1][j]); }
    if (cap) for (const [ring, a, b] of [[ends[0], 0, 1], [ends[1], points.length - 1, points.length - 2]]) {
      const n = unit(sub(points[a], points[b])), ids = ring.map(p => vertex(p, n, hex));
      for (let j = 1; j + 1 < seg; j++) idx.push(...a ? [ids[0], ids[j], ids[j + 1]] : [ids[0], ids[j + 1], ids[j]]);
    }
  }
  /** Short cylinder from a point along a direction: knobs, buttons, cups. */
  const knob = (at, dir, r, h, hex, seg = 10) => { const d = unit(dir); tube([at, at.map((v, i) => v + d[i] * h)], r, hex, seg); };
  return {
    vertex, face, patch, box, soft, prism, tube, knob, pos, norm, col, idx,
    get triangles() { return idx.length / 3; },
    geometry(T, { normals = true } = {}) {
      const g = new T.BufferGeometry();
      if (paged) {
        g.setAttribute('position', new T.BufferAttribute(pos.finish(Float32Array), 3));
        g.setAttribute('color', new T.BufferAttribute(col.finish(Float32Array), 3));
        const Index = pos.length / 3 > 65535 ? Uint32Array : Uint16Array;
        g.setIndex(new T.BufferAttribute(idx.finish(Index), 1));
      } else {
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
        g.setIndex(idx);
      }
      if (norm && normals) g.setAttribute('normal', new T.Float32BufferAttribute(norm, 3));
      return g;
    },
  };
}

/** Textured rectangles on one atlas: screens, switch panels, signs. cell is [u0, v0, u1, v1] with v measured down from the top. */
export function decals(capacity = 0) {
  // Cabin screens already have a complete display list. Cockpit panels
  // instead arrive as the instruments are drawn, without a known count.
  const pos = capacity ? new Float32Array(capacity * 12) : [];
  const uv = capacity ? new Float32Array(capacity * 8) : [];
  let panels = 0;
  return {
    /** corners seen from the front: bottom left, bottom right, top right, top left */
    add(corners, [a, b, c, d]) {
      if (capacity && panels >= capacity) throw RangeError('Too many atlas panels');
      let i = panels * 12;
      for (let j = 0; j < 4; j++) {
        const p = corners[j];
        pos[i++] = p[0]; pos[i++] = p[1]; pos[i++] = p[2];
      }
      const v = panels++ * 8;
      uv[v] = uv[v + 6] = a;
      uv[v + 2] = uv[v + 4] = c;
      uv[v + 1] = uv[v + 3] = 1 - d;
      uv[v + 5] = uv[v + 7] = 1 - b;
    },
    get count() { return panels; },
    geometry(T, { normals = true } = {}) {
      const g = new T.BufferGeometry();
      const buffer = (array, width) => capacity
        ? new T.BufferAttribute(array.subarray(0, panels * 4 * width), width)
        : new T.Float32BufferAttribute(array, width);
      g.setAttribute('position', buffer(pos, 3));
      g.setAttribute('uv', buffer(uv, 2));
      // Every panel is a quad. Write its diagonal once into the final
      // index buffer, without a growing list of JS numbers per cabin.
      const count = panels * 4, Index = count > 65535 ? Uint32Array : Uint16Array;
      const idx = new Index(count / 4 * 6);
      for (let i = 0, j = 0; i < count; i += 4) {
        idx[j++] = i; idx[j++] = i + 1; idx[j++] = i + 2;
        idx[j++] = i; idx[j++] = i + 2; idx[j++] = i + 3;
      }
      g.setIndex(new T.BufferAttribute(idx, 1));
      if (normals) g.computeVertexNormals();
      return g;
    },
  };
}
