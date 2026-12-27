// Modelling kit for street props: blocks, sheets, bent tubes and turned parts with a colour per part, written as one mesh.
// A model is a function (s, pick) run three times, for the detailed, the standard and the far version. pick(a, b, c) returns the
// value for the version being built, so the three stay the same model. Metres, Y up, colours are sRGB hex strings or linear triples.
// Props made in code build their geometry with it in the game (app-ext/road-models.js), model files with scripts/lib/prop-kit.
const lin = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const cache = new Map();
export const rgb = c => {
  if (Array.isArray(c)) return c; // already linear
  if (!cache.has(c)) cache.set(c, [1, 3, 5].map(i => lin(parseInt(c.slice(i, i + 2), 16) / 255)));
  return cache.get(c);
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class Shape {
  constructor(level) {
    this.level = level;
    this.pick = (...v) => v[Math.min(level, v.length - 1)];
    this.P = []; this.N = []; this.C = []; this.I = []; this.X = []; this.extra = {};
    this.stack = [p => p]; this.turnN = [n => n];
  }
  // Everything made inside fn is turned about Y, tilted about X, then moved.
  at(x, y, z, yaw, fn, tilt = 0, roll = 0) {
    const c = Math.cos(yaw), s = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt), cr = Math.cos(roll), sr = Math.sin(roll), up = this.stack.at(-1), un = this.turnN.at(-1);
    const spin = p => {
      const a = p[0] * cr - p[1] * sr, b = p[0] * sr + p[1] * cr, d = p[2], b2 = b * ct - d * st, d2 = b * st + d * ct;
      return [a * c + d2 * s, b2, -a * s + d2 * c];
    };
    this.stack.push(p => { const q = spin(p); return up([q[0] + x, q[1] + y, q[2] + z]); });
    this.turnN.push(n => un(spin(n)));
    fn(this);
    this.stack.pop(); this.turnN.pop();
    return this;
  }
  // Faces made inside fn carry more vertex attributes: numbers, arrays or functions of the untransformed point ({ uv: p => [u, v] }).
  tag(extra, fn) {
    const before = this.extra;
    this.extra = { ...before, ...extra };
    fn(this);
    this.extra = before;
    return this;
  }
  tri(a, b, c, col, na, nb, nc) {
    const e = cross(sub(b, a), sub(c, a)), f = unit(e);
    if (!Number.isFinite(f[0]) || Math.hypot(e[0], e[1], e[2]) < 1e-9) return;
    const o = this.P.length / 3, C = rgb(col), m = this.stack.at(-1), t = this.turnN.at(-1);
    if (this.exFrom !== this.extra) { this.exFrom = this.extra; this.exList = Object.entries(this.extra); }
    this.vert(a, na ? unit(na) : f, C, m, t); this.vert(b, nb ? unit(nb) : f, C, m, t); this.vert(c, nc ? unit(nc) : f, C, m, t);
    this.I.push(o, o + 1, o + 2);
  }
  vert(p, n, C, m, t) {
    const q = m(p), r = t(n), L = this.exList, x = {};
    this.P.push(q[0], q[1], q[2]); this.N.push(r[0], r[1], r[2]); this.C.push(C[0], C[1], C[2]);
    for (let i = 0; i < L.length; i++) { const v = L[i][1]; x[L[i][0]] = typeof v === 'function' ? v(p) : v; }
    this.X.push(x);
  }
  quad(a, b, c, d, col, n) { this.tri(a, b, c, col, ...(n ? [n[0], n[1], n[2]] : [])); this.tri(a, c, d, col, ...(n ? [n[0], n[2], n[3]] : [])); }
  // Convex or simple flat outline, seen counterclockwise from its front.
  face(pts, col) {
    const rest = pts.map((_, i) => i), n = [0, 0, 0];
    for (let i = 0; i < pts.length; i++) { const c = cross(pts[i], pts[(i + 1) % pts.length]); n[0] += c[0]; n[1] += c[1]; n[2] += c[2]; }
    const tiny = dot(n, n) * 1e-9; // measured against the outline, so a cap of a millimetre is cut like a large one
    let guard = 999;
    while (rest.length > 3 && guard--) for (let i = 0; i < rest.length; i++) {
      const [a, b, c] = [rest.at(i - 1), rest[i], rest[(i + 1) % rest.length]], A = pts[a], B = pts[b], D = pts[c];
      if (dot(cross(sub(B, A), sub(D, A)), n) <= tiny) continue;
      if (rest.some(k => k !== a && k !== b && k !== c && [[A, B], [B, D], [D, A]].every(([p, q]) => dot(cross(sub(q, p), sub(pts[k], p)), n) >= -tiny))) continue;
      this.tri(A, B, D, col); rest.splice(i, 1); break;
    }
    if (rest.length === 3) this.tri(...rest.map(i => pts[i]), col);
  }
  // Box from its centre at the bottom. skip: faces that never show (t b l r f k; f is +Z, k is -Z). bevel cuts the upright and top edges.
  box(x, y, z, w, h, d, col, { skip = '', bevel = 0, top = col, taper = 0 } = {}) {
    const a = w / 2, b = d / 2, y1 = y + h;
    if (bevel) return this.bevelBox(x, y, z, w, h, d, col, bevel, skip, top, taper);
    const v = (sx, up, sz) => [x + sx * (up ? a - taper : a), up ? y1 : y, z + sz * (up ? b - taper : b)];
    if (!skip.includes('t')) this.quad(v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1), top);
    if (!skip.includes('b')) this.quad(v(-1, 0, -1), v(1, 0, -1), v(1, 0, 1), v(-1, 0, 1), col);
    if (!skip.includes('f')) this.quad(v(-1, 0, 1), v(1, 0, 1), v(1, 1, 1), v(-1, 1, 1), col);
    if (!skip.includes('k')) this.quad(v(1, 0, -1), v(-1, 0, -1), v(-1, 1, -1), v(1, 1, -1), col);
    if (!skip.includes('r')) this.quad(v(1, 0, 1), v(1, 0, -1), v(1, 1, -1), v(1, 1, 1), col);
    if (!skip.includes('l')) this.quad(v(-1, 0, -1), v(-1, 0, 1), v(-1, 1, 1), v(-1, 1, -1), col);
    return this;
  }
  bevelBox(x, y, z, w, h, d, col, e, skip, top, taper = 0) {
    const ring = (s, yy) => { const a = w / 2 - s, b = d / 2 - s, c = Math.max(0, e - s * .4); return [[-a + c, b], [a - c, b], [a, b - c], [a, -b + c], [a - c, -b], [-a + c, -b], [-a, -b + c], [-a, b - c]].map(([p, q]) => [x + p, yy, z + q]); };
    const topBevel = !skip.includes('t'), y1 = y + h, A = ring(0, y), B = ring(taper, topBevel ? y1 - e : y1), names = ['f', '', 'r', '', 'k', '', 'l', ''];
    for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; if (!names[i] || !skip.includes(names[i])) this.quad(A[i], A[j], B[j], B[i], col); }
    if (topBevel) { const T = ring(taper + e, y1); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; this.quad(B[i], B[j], T[j], T[i], top); } this.face(T, top); }
    if (!skip.includes('b')) this.face(A.slice().reverse(), col);
    return this;
  }
  // Flat rectangle facing +Z (raised marks, labels, dark openings). r cuts the corners.
  plate(x, y, z, w, h, col, r = 0) {
    const a = w / 2, b = h / 2;
    this.face(r ? [[-a + r, -b], [a - r, -b], [a, -b + r], [a, b - r], [a - r, b], [-a + r, b], [-a, b - r], [-a, -b + r]].map(([p, q]) => [x + p, y + q, z]) : [[x - a, y - b, z], [x + a, y - b, z], [x + a, y + b, z], [x - a, y + b, z]], col);
    return this;
  }
  disc(x, y, z, r, n, col, ry = r, rin = 0, phase = 0) {
    const e = (k, q) => { const t = phase + k / n * 2 * Math.PI; return [x + Math.cos(t) * r * q, y + Math.sin(t) * ry * q, z]; };
    if (!rin) this.face(Array.from({ length: n }, (_, k) => e(k, 1)), col);
    else for (let k = 0; k < n; k++) this.quad(e(k, rin / r), e(k, 1), e(k + 1, 1), e(k + 1, rin / r), col);
    return this;
  }
  // Outline in XY pushed along Z from z0 to z1.
  prism(pts, z0, z1, col, { side = col, back = true, front = true, edges } = {}) {
    if (pts.reduce((t, [x, y], i) => t + x * pts[(i + 1) % pts.length][1] - y * pts[(i + 1) % pts.length][0], 0) < 0) pts = pts.slice().reverse();
    if (front) this.face(pts.map(([x, y]) => [x, y, z1]), col);
    if (back) this.face(pts.map(([x, y]) => [x, y, z0]).reverse(), col);
    pts.forEach(([x, y], i) => { if (edges && !edges(i)) return; const [u, v] = pts[(i + 1) % pts.length]; this.quad([x, y, z1], [x, y, z0], [u, v, z0], [u, v, z1], side); });
    return this;
  }
  // The same along X: outline as [z, y] pairs.
  beam(pts, x0, x1, col, options) { return this.at(0, 0, 0, Math.PI / 2, () => this.prism(pts.map(([z, y]) => [-z, y]), x0, x1, col, options)); }
  // Turned about Y: profile [radius, y, colour of the band above, sharp?]. Bands meet smoothly unless a point is marked sharp.
  turn(x, z, profile, n, col, { phase = 0, sharp = false, capTop = true, capBottom = false, squash = 1 } = {}) {
    const N = [], q = profile.length;
    for (let i = 0; i < q - 1; i++) { const dr = profile[i + 1][0] - profile[i][0], dy = profile[i + 1][1] - profile[i][1], l = Math.hypot(dr, dy) || 1; N.push([dy / l, -dr / l]); }
    const at = (i, k) => { const t = phase + k / n * 2 * Math.PI; return [x + Math.sin(t) * profile[i][0], profile[i][1], z + Math.cos(t) * profile[i][0] * squash]; };
    const no = (i, band, k) => {
      const o = profile[i][3] || sharp ? band : i === band ? band - 1 : band + 1, a = N[band], b = N[o] && dot([...a, 0], [...N[o], 0]) > .55 ? N[o] : a, t = phase + k / n * 2 * Math.PI, r = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(r, y) || 1;
      return [Math.sin(t) * r / l, y / l, Math.cos(t) * r / l];
    };
    for (let i = 0; i < q - 1; i++) for (let k = 0; k < n; k++) this.quad(at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), profile[i][2] || col, [no(i, i, k), no(i, i, k + 1), no(i + 1, i, k + 1), no(i + 1, i, k)]);
    if (capTop && profile[q - 1][0] > 1e-4) this.face(Array.from({ length: n }, (_, k) => at(q - 1, k)), profile[q - 1][2] || profile[q - 2][2] || col);
    if (capBottom && profile[0][0] > 1e-4) this.face(Array.from({ length: n }, (_, k) => at(0, n - k)), profile[0][2] || col);
    return this;
  }
  // Round or square bar along a path, mitred at the bends. r may be a list, one radius per point.
  tube(path, r, n, col, { caps = true, phase = n === 4 ? Math.PI / 4 : 0, smooth = n > 5, closed = false } = {}) {
    const L = path.length, dir = [];
    for (let i = 0; i < L; i++) {
      const p = closed ? path[(i + L - 1) % L] : path[Math.max(0, i - 1)], q = closed ? path[(i + 1) % L] : path[Math.min(L - 1, i + 1)];
      const a = unit(sub(path[i], p)), b = unit(sub(q, path[i]));
      dir.push(!closed && i === 0 ? b : !closed && i === L - 1 ? a : unit(add(a, b)));
    }
    let u = unit(cross(Math.abs(dir[0][1]) > .9 ? [0, 0, 1] : [0, 1, 0], dir[0]));
    const rings = path.map((p, i) => {
      const d = dir[i]; u = unit(add(u, d, -dot(u, d))); const v = cross(d, u), R = Array.isArray(r) ? r[i] : r;
      const prev = i ? unit(sub(p, path[i - 1])) : closed ? unit(sub(p, path[L - 1])) : d, miter = 1 / Math.max(.4, dot(prev, d)), bend = add(prev, d, -dot(prev, d)), bl = Math.hypot(...bend), bu = bl > 1e-6 ? unit(bend) : null;
      return Array.from({ length: n }, (_, k) => {
        const t = phase + k / n * 2 * Math.PI, o = add(add([0, 0, 0], u, Math.cos(t)), v, Math.sin(t));
        const w = bu ? add(o, bu, dot(o, bu) * (miter - 1)) : o;
        return [add(p, w, R), o];
      });
    });
    for (let i = 0; i < (closed ? L : L - 1); i++) for (let k = 0; k < n; k++) {
      const A = rings[i], B = rings[(i + 1) % L], j = (k + 1) % n;
      this.quad(A[k][0], A[j][0], B[j][0], B[k][0], col, smooth ? [A[k][1], A[j][1], B[j][1], B[k][1]] : undefined);
    }
    if (caps && !closed) { this.face(rings[0].map(q => q[0]).reverse(), col); this.face(rings[L - 1].map(q => q[0]), col); }
    return this;
  }
  // Rectangular bar between two points: w across, h in the direction of `up`.
  bar(a, b, w, h, col, { caps = true, up = [0, 1, 0] } = {}) {
    const d = unit(sub(b, a)); let s = cross(d, up); if (Math.hypot(...s) < .01) s = cross(d, [1, 0, 0]); s = unit(s);
    const t = cross(s, d), c = p => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => add(add(p, s, i * w / 2), t, j * h / 2)), A = c(a), B = c(b);
    for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; this.quad(A[k], B[k], B[j], A[j], col); }
    if (caps) { this.face(A, col); this.face(B.slice().reverse(), col); }
    return this;
  }
  // Vertices shared by position, normal and colour.
  mesh() {
    const { src, idx } = this.weld(), P = [], N = [], C = [], X = [], I = Array.from(idx);
    for (const i of src) { const o = i * 3; P.push(this.P[o], this.P[o + 1], this.P[o + 2]); N.push(this.N[o], this.N[o + 1], this.N[o + 2]); C.push(this.C[o], this.C[o + 1], this.C[o + 2]); X.push(this.X[i]); }
    return { P, N, C, I, X };
  }
  // Which vertices merge: src is the kept vertex per new number, idx the triangles in new numbers.
  // Rounded values go in a hash table instead of a text key per vertex; tags still compare as JSON text.
  weld() {
    const ni = this.I.length, idx = new Uint32Array(ni), src = new Int32Array(ni), R = new Float64Array(ni * 9), T = [];
    let cap = 16; while (cap < ni * 2) cap *= 2;
    const table = new Int32Array(cap).fill(-1), mask = cap - 1, A = [this.P, this.N, this.C];
    let n = 0;
    for (let q = 0; q < ni; q++) {
      const i = this.I[q], o = n * 9, x = this.X[i], tag = x && Object.keys(x).length ? JSON.stringify(x) : '';
      let h = 0;
      for (let j = 0; j < 9; j++) {
        const r = Math.round(A[j / 3 | 0][i * 3 + j % 3] * 1e4) + 0; // -0 counts as 0, as in text
        R[o + j] = r;
        h = Math.imul(h ^ (r | 0), 0x9E3779B1) ^ Math.imul((r / 4294967296) | 0, 0x85EBCA6B);
      }
      let s = (h ^ h >>> 15) & mask, hit = -1;
      for (let e; (e = table[s]) >= 0; s = (s + 1) & mask) {
        let j = 0; for (const b = e * 9; j < 9; j++) { const u = R[b + j], w = R[o + j]; if (u !== w && (u === u || w === w)) break; }
        if (j === 9 && T[e] === tag) { hit = e; break; }
      }
      if (hit < 0) { table[s] = hit = n; src[n] = i; T[n++] = tag; }
      idx[q] = hit;
    }
    // Only the vertex selection and triangle indices leave this pass.
    R.buffer.transfer?.(0);
    table.buffer.transfer?.(0);
    return { src: src.subarray(0, n), idx };
  }
}

export function build(model, level) { const s = new Shape(level); model(s, s.pick); return s.mesh(); }

// The same as a geometry. extra: attributes besides position, normal and colour, { name: value where a face was not tagged }.
export function geometry(THREE, model, level, extra = {}) {
  const s = new Shape(level); model(s, s.pick);
  const { src, idx } = s.weld(), n = src.length, g = new THREE.BufferGeometry(), put = (k, a, m) => g.setAttribute(k, new THREE.BufferAttribute(a, m));
  // written straight into typed arrays of the right size
  for (const [k, A] of [['position', s.P], ['normal', s.N], ['color', s.C]]) {
    const out = new Float32Array(n * 3);
    for (let q = 0; q < n; q++) { const o = src[q] * 3; out[q * 3] = A[o]; out[q * 3 + 1] = A[o + 1]; out[q * 3 + 2] = A[o + 2]; }
    put(k, out, 3);
  }
  for (const [k, none] of Object.entries(extra)) {
    let len = 0;
    for (let q = 0; q < n; q++) { const v = s.X[src[q]][k] ?? none; len += Array.isArray(v) ? v.length : 1; }
    const out = new Float32Array(len);
    let w = 0;
    for (let q = 0; q < n; q++) { const v = s.X[src[q]][k] ?? none; if (Array.isArray(v)) for (let j = 0; j < v.length; j++) out[w++] = v[j]; else out[w++] = v; }
    put(k, out, Array.isArray(none) ? none.length : 1);
  }
  // the same type as setIndex(array): every kept vertex is used, so the largest number is n - 1
  g.setIndex(new THREE.BufferAttribute(n - 1 >= 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
  return g;
}
