// Small modelling kit for prop generators: parts are added to one vertex-coloured mesh and written as a GLB that src/glb-lite.js reads
// (one primitive, float POSITION, NORMAL, COLOR_0 in linear light, no textures). Metres, +Y up, front of a wall fitting is +Z.
import fs from 'node:fs';
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const hex = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b].map(v => Math.round(v * 1e3) / 1e3); }; // sRGB text to linear
export const shade = (c, f) => c.map(v => Math.round(v * f * 1e3) / 1e3);

export class Mesh {
  constructor() { this.P = []; this.N = []; this.C = []; this.I = []; this.M = new THREE.Matrix4(); }
  get tris() { return this.I.length / 3; }
  // run fn with every part moved by (x, y, z) and turned by rx, ry, rz (radians)
  at(x, y, z, fn, { rx = 0, ry = 0, rz = 0 } = {}) {
    const keep = this.M; this.M = keep.clone().multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z));
    fn(this); this.M = keep; return this;
  }
  vert(p, n, c) { const q = p.clone().applyMatrix4(this.M), m = n.clone().transformDirection(this.M); this.P.push(q.x, q.y, q.z); this.N.push(m.x, m.y, m.z); this.C.push(...c); return this.P.length / 3 - 1; }
  // flat polygon, counter-clockwise seen from outside
  face(pts, c) {
    const p = pts.map(a => a.isVector3 ? a : V(...a)), n = V(0, 0, 0);
    for (let i = 1; i + 1 < p.length; i++) n.add(p[i].clone().sub(p[0]).cross(p[i + 1].clone().sub(p[0])));
    if (n.lengthSq() < 1e-16) return this; n.normalize();
    const o = p.map(a => this.vert(a, n, c)); for (let i = 1; i + 1 < o.length; i++) this.I.push(o[0], o[i], o[i + 1]); return this;
  }
  // box by centre and size; skip = faces that nobody can see, out of 'x X y Y z Z' (lower case = negative side); bev = chamfer
  box(cx, cy, cz, w, h, d, c, { skip = '', bev = 0, top = c } = {}) {
    const X = w / 2, Y = h / 2, Z = d / 2, b = bev, v = (x, y, z) => [cx + x, cy + y, cz + z];
    const F = [['x', [-1, 0, 0]], ['X', [1, 0, 0]], ['y', [0, -1, 0]], ['Y', [0, 1, 0]], ['z', [0, 0, -1]], ['Z', [0, 0, 1]]];
    for (const [k, [i, j, l]] of F) {
      if (skip.includes(k)) continue;
      const n = V(i, j, l), u = V(j, l, i), w2 = n.clone().cross(u), H = [X, Y, Z], len = a => Math.abs(a.x) * X + Math.abs(a.y) * Y + Math.abs(a.z) * Z - b;
      const at = (s, t) => { const p = V(i * H[0], j * H[1], l * H[2]).addScaledVector(u, s * len(u)).addScaledVector(w2, t * len(w2)); return v(p.x, p.y, p.z); };
      this.face([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], k === 'Y' ? top : c);
    }
    if (b) for (const s of [-1, 1]) for (const t of [-1, 1]) {
      this.edge(v(-X + b, s * Y, t * (Z - b)), v(X - b, s * Y, t * (Z - b)), v(X - b, s * (Y - b), t * Z), v(-X + b, s * (Y - b), t * Z), c, [0, s, t]);
      this.edge(v(s * X, -Y + b, t * (Z - b)), v(s * X, Y - b, t * (Z - b)), v(s * (X - b), Y - b, t * Z), v(s * (X - b), -Y + b, t * Z), c, [s, 0, t]);
      this.edge(v(s * X, t * (Y - b), -Z + b), v(s * X, t * (Y - b), Z - b), v(s * (X - b), t * Y, Z - b), v(s * (X - b), t * Y, -Z + b), c, [s, t, 0]);
      for (const r of [-1, 1]) this.edge(v(s * X, t * (Y - b), r * (Z - b)), v(s * (X - b), t * Y, r * (Z - b)), v(s * (X - b), t * (Y - b), r * Z), null, c, [s, t, r]);
    }
    return this;
  }
  // polygon turned so that it faces out
  edge(a, b, c, d, col, out) { const p = [a, b, c, d].filter(Boolean).map(q => V(...q)), n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])); return this.face(n.dot(V(...out)) < 0 ? p.reverse() : p, col); }
  // cylinder or cone between two points; caps: '0' start, '1' end; flat = faceted
  cyl(a, b, r0, r1, n, c, { caps = '01', flat = false, turn = 0, cap = c } = {}) { return this.tube([a, b], [r0, r1], n, c, { caps, flat, turn, cap }); }
  // round bar along points; r = one radius or one per point
  tube(pts, r, n, c, { caps = '', flat = false, turn = 0, cap = c, closed = false } = {}) {
    const p = pts.map(q => V(...q)), R = Array.isArray(r) ? r : p.map(() => r), m = p.length, T = p.map((q, i) => {
      const a = p[closed ? (i + m - 1) % m : Math.max(0, i - 1)], b = p[closed ? (i + 1) % m : Math.min(m - 1, i + 1)], d0 = q.clone().sub(a).normalize(), d1 = b.clone().sub(q).normalize();
      return d0.add(d1).normalize();
    });
    let u = Math.abs(T[0].y) > .9 ? V(1, 0, 0) : V(0, 1, 0); u = u.sub(T[0].clone().multiplyScalar(u.dot(T[0]))).normalize();
    const rings = p.map((q, i) => {
      if (i) u = u.clone().sub(T[i].clone().multiplyScalar(u.dot(T[i]))).normalize();
      const w = T[i].clone().cross(u), prev = p[Math.max(0, i - 1)], next = p[Math.min(m - 1, i + 1)], d = i ? q.clone().sub(prev).normalize() : next.clone().sub(q).normalize(), k = 1 / Math.max(.6, Math.abs(T[i].dot(d))); // keep the bar's width through a mitre
      return Array.from({ length: n }, (_, j) => { const t = turn + j / n * Math.PI * 2, dir = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w, Math.sin(t)); return { q: q.clone().addScaledVector(dir, R[i] * (n > 6 ? 1 : k)), dir }; });
    });
    const S = closed ? m : m - 1;
    if (flat) for (let i = 0; i < S; i++) for (let j = 0; j < n; j++) { const A = rings[i], B = rings[(i + 1) % m], k = (j + 1) % n; this.face([A[j].q, A[k].q, B[k].q, B[j].q], c); }
    else {
      const id = rings.map((g, i) => g.map(({ q, dir }) => { const s = m === 2 ? (R[0] - R[1]) / p[0].distanceTo(p[1]) : 0; return this.vert(q, dir.clone().addScaledVector(T[i], s).normalize(), c); }));
      for (let i = 0; i < S; i++) for (let j = 0; j < n; j++) { const A = id[i], B = id[(i + 1) % m], k = (j + 1) % n; this.I.push(A[j], A[k], B[k], A[j], B[k], B[j]); }
    }
    if (caps.includes('0') && R[0] > 0) this.face(rings[0].map(g => g.q).reverse(), cap);
    if (caps.includes('1') && R[m - 1] > 0) this.face(rings[m - 1].map(g => g.q), cap);
    return this;
  }
  // turned part around the Y axis: profile [radius, y, colour?] from bottom to top seen from outside, one flat band per step
  lathe(prof, n, c, { from = 0, to = Math.PI * 2 } = {}) {
    const full = to - from > 6.28;
    for (let i = 0; i + 1 < prof.length; i++) {
      const [r0, y0] = prof[i], [r1, y1] = prof[i + 1], col = prof[i][2] || c, nr = y1 - y0, ny = r0 - r1, l = Math.hypot(nr, ny); if (l < 1e-6) continue;
      const a = [], b = []; for (let j = 0; j <= n; j++) { const t = from + (to - from) * (full && j === n ? 0 : j / n), s = Math.sin(t), k = Math.cos(t), N = V(s * nr / l, ny / l, k * nr / l); a.push(this.vert(V(r0 * s, y0, r0 * k), N, col)); b.push(this.vert(V(r1 * s, y1, r1 * k), N, col)); }
      for (let j = 0; j < n; j++) { if (r0 > 1e-5) this.I.push(a[j], a[j + 1], b[j + 1]); if (r1 > 1e-5) this.I.push(a[j], b[j + 1], b[j]); }
    }
    return this;
  }
  // polygon in x, y pushed out from z0 to z1; ends: which flat ends are drawn, '0' at z0 and '1' at z1
  prism(poly, z0, z1, c, { ends = '01', side = c, skip = [] } = {}) {
    const s = poly.reduce((a, [x, y], i) => { const [u, v] = poly[(i + 1) % poly.length]; return a + x * v - u * y; }, 0), p = s < 0 ? [...poly].reverse() : poly, n = p.length;
    for (let i = 0; i < n; i++) { if (skip.includes(s < 0 ? (2 * n - 2 - i) % n : i)) continue; const [x, y] = p[i], [u, v] = p[(i + 1) % n]; this.face([[u, v, z0], [u, v, z1], [x, y, z1], [x, y, z0]], side); }
    const t = THREE.ShapeUtils.triangulateShape(p.map(q => new THREE.Vector2(...q)), []);
    for (const [a, b, d] of t) { const f = z => [a, b, d].map(i => [p[i][0], p[i][1], z]); if (ends.includes('1')) this.edge(...f(z1), null, c, [0, 0, 1]); if (ends.includes('0')) this.edge(...f(z0), null, c, [0, 0, -1]); }
    return this;
  }
  // flat strokes on the plane z: lines [x0, y0, x1, y1], width w
  strokes(lines, z, w, c) { for (const [a, b, d, e] of lines) { const l = Math.hypot(d - a, e - b) || 1, u = (d - a) / l * w / 2, v = (e - b) / l * w / 2; this.face([[a - u + v, b - v - u, z], [d + u + v, e + v - u, z], [d + u - v, e + v + u, z], [a - u - v, b - v + u, z]], c); } return this; }
  bounds() { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; this.P.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); }); return [lo, hi]; }
  write(file, name, generator) {
    // same corner used twice: one vertex
    const map = new Map(), P = [], N = [], C = [], I = []; const f = v => Math.round(v * 1e4) / 1e4 || 0;
    for (const i of this.I) { const p = [0, 1, 2].map(k => f(this.P[i * 3 + k])), n = [0, 1, 2].map(k => Math.round(this.N[i * 3 + k] * 1e3) / 1e3 || 0), c = [0, 1, 2].map(k => this.C[i * 3 + k]), key = [p, n, c].join(); let j = map.get(key); if (j === undefined) { j = P.length / 3; map.set(key, j); P.push(...p); N.push(...n); C.push(...c); } I.push(j); }
    const nv = P.length / 3, pad = b => b.length % 4 ? Buffer.concat([b, Buffer.alloc(4 - b.length % 4)]) : b, F = a => Buffer.from(new Float32Array(a).buffer);
    const B = [F(P), F(N), F(C), pad(Buffer.from(new Uint16Array(I).buffer))], bin = Buffer.concat(B); let at = 0;
    const lo = [0, 1, 2].map(k => P.reduce((m, v, i) => i % 3 === k ? Math.min(m, v) : m, 1e9)), hi = [0, 1, 2].map(k => P.reduce((m, v, i) => i % 3 === k ? Math.max(m, v) : m, -1e9));
    const json = {
      asset: { version: '2.0', generator }, scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name }],
      meshes: [{ name, primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3, material: 0 }] }],
      materials: [{ name: 'prop', pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, 1], metallicFactor: 0, roughnessFactor: .85 } }],
      buffers: [{ byteLength: bin.length }], bufferViews: B.map((b, i) => { const v = { buffer: 0, byteOffset: at, byteLength: b.length, target: i < 3 ? 34962 : 34963 }; at += b.length; return v; }),
      accessors: [{ bufferView: 0, componentType: 5126, count: nv, type: 'VEC3', min: lo.map(Math.fround), max: hi.map(Math.fround) }, { bufferView: 1, componentType: 5126, count: nv, type: 'VEC3' }, { bufferView: 2, componentType: 5126, count: nv, type: 'VEC3' }, { bufferView: 3, componentType: 5123, count: I.length, type: 'SCALAR' }],
    };
    let js = Buffer.from(JSON.stringify(json)); if (js.length % 4) js = Buffer.concat([js, Buffer.alloc(4 - js.length % 4, 32)]);
    const u = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((x, i) => b.writeUInt32LE(x, i * 4)); return b; };
    fs.writeFileSync(file, Buffer.concat([u(0x46546c67, 2, 28 + js.length + bin.length), u(js.length, 0x4e4f534a), js, u(bin.length, 0x004e4942), bin]));
  }
}
// arc of points in a plane: centre, radius, from and to angle, steps, map(cos, sin) to a point
export const arc = (r, a0, a1, n, f) => Array.from({ length: n + 1 }, (_, i) => { const t = a0 + (a1 - a0) * i / n; return f(r * Math.cos(t), r * Math.sin(t)); });
// syllables as strokes in a 1 x 1 cell (x right, y up), enough for the words painted on these props
const S = {
  제: [[.05, .9, .5, .9], [.28, .9, .05, .35], [.28, .9, .5, .35], [.52, .62, .66, .62], [.68, .95, .68, .05], [.88, 1, .88, 0]],
  설: [[.26, 1, .05, .55], [.26, 1, .5, .55], [.55, .8, .78, .8], [.8, 1, .8, .5], [.2, .4, .8, .4], [.8, .4, .8, .2], [.8, .2, .2, .2], [.2, .2, .2, 0], [.2, 0, .85, 0]],
  함: [[.22, 1, .4, 1], [.05, .88, .58, .88], [.15, .75, .48, .75], [.48, .75, .48, .55], [.48, .55, .15, .55], [.15, .55, .15, .75], [.75, 1, .75, .45], [.75, .72, .95, .72], [.2, .36, .78, .36], [.78, .36, .78, 0], [.78, 0, .2, 0], [.2, 0, .2, .36]],
  공: [[.2, .95, .8, .95], [.8, .95, .74, .72], [.5, .72, .5, .5], [.05, .48, .95, .48], [.3, .32, .7, .32], [.7, .32, .7, 0], [.7, 0, .3, 0], [.3, 0, .3, .32]],
  중: [[.15, .95, .85, .95], [.5, .95, .2, .66], [.5, .95, .8, .66], [.05, .55, .95, .55], [.5, .55, .5, .36], [.3, .3, .7, .3], [.7, .3, .7, 0], [.7, 0, .3, 0], [.3, 0, .3, .3]],
  소: [[.5, .95, .15, .5], [.5, .95, .85, .5], [.5, .45, .5, .12], [.02, .1, .98, .1]],
  화: [[.24, 1, .46, 1], [.05, .86, .62, .86], [.18, .72, .5, .72], [.5, .72, .5, .48], [.5, .48, .18, .48], [.18, .48, .18, .72], [.34, .45, .34, .2], [.05, .18, .65, .18], [.8, 1, .8, 0], [.8, .55, 1, .55]],
  전: [[.05, .92, .5, .92], [.28, .92, .05, .5], [.28, .92, .5, .5], [.55, .72, .78, .72], [.8, 1, .8, .35], [.22, .35, .22, .02], [.22, .02, .85, .02]],
  일: [[.18, .95, .45, .95], [.45, .95, .45, .55], [.45, .55, .18, .55], [.18, .55, .18, .95], [.8, 1, .8, .5], [.2, .4, .8, .4], [.8, .4, .8, .2], [.8, .2, .2, .2], [.2, .2, .2, 0], [.2, 0, .85, 0]],
  반: [[.12, 1, .12, .48], [.5, 1, .5, .48], [.12, .76, .5, .76], [.12, .48, .5, .48], [.75, 1, .75, .36], [.75, .7, .96, .7], [.22, .32, .22, .02], [.22, .02, .85, .02]],
  재: [[.05, .9, .5, .9], [.28, .9, .05, .3], [.28, .72, .5, .3], [.66, .95, .66, .05], [.88, 1, .88, 0], [.66, .55, .88, .55]],
  활: [[.24, 1, .46, 1], [.08, .9, .6, .9], [.2, .8, .48, .8], [.48, .8, .48, .62], [.48, .62, .2, .62], [.2, .62, .2, .8], [.05, .48, .62, .48], [.34, .62, .34, .48], [.78, 1, .78, .44], [.78, .72, .96, .72], [.2, .36, .78, .36], [.78, .36, .78, .18], [.78, .18, .2, .18], [.2, .18, .2, 0], [.2, 0, .82, 0]],
  용: [[.32, .98, .68, .98], [.68, .98, .68, .68], [.68, .68, .32, .68], [.32, .68, .32, .98], [.38, .68, .38, .5], [.62, .68, .62, .5], [.05, .48, .95, .48], [.3, .32, .7, .32], [.7, .32, .7, 0], [.7, 0, .3, 0], [.3, 0, .3, .32]],
};
export const word = (t, x, y, s, gap = .22) => [...t].flatMap((ch, i) => (S[ch] || []).map(([a, b, c, d]) => [a, b, c, d].map((v, k) => k % 2 ? y + v * s : x + (i * (1 + gap) + v) * s)));
