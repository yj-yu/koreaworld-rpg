// Builds one mesh out of many simple parts with one hand drawn picture sheet, so that a whole site costs one draw call.
//   const s = new kit.Shape(kit.THREE, { w: 1024, h: 1024 });
//   const wood = s.cell(256, 256, (c, w, h) => {...draw...}, (c, w, h) => {...draw what glows at night on black...});
//   s.box(x, y, z, w, h, d, { yaw, cell: wood, tile: 1.2, color: 0xffffff }); y is the bottom
//   px: .5 draws the whole sheet at half size (phones)
//   const mesh = s.mesh({ roughness: .8 }); kit.glow(mesh.material, 1.2); kit.scene.add(mesh); ... s.dispose()
// The night sheet has half as many dots (lit: 1 for all), light has soft edges anyway. Both canvases leave main memory after their upload.
// No onBeforeCompile here: these materials run unchanged on both renderers.
import { restCanvas } from '../lib/canvas-rest.js';
import { atOnce, parts } from '../lib/paint-turns.js';

export class Shape {
  constructor(THREE, { w = 512, h = 512, lit = .5, px = 1 } = {}) {
    this.T = THREE; this.w = w; this.h = h; this.p = []; this.n = []; this.u = []; this.c = []; this.i = [];
    const make = (k = 1) => { const e = document.createElement('canvas'); e.width = w * k; e.height = h * k; const c = e.getContext('2d', { willReadFrequently: false }); if (k !== 1) c.scale(k, k); return c; };
    this.day = make(px); this.lit = make(lit * px); this.half = lit * px; this.px = px; this.lit.fillStyle = '#000'; this.lit.fillRect(0, 0, w, h); this.day.fillStyle = '#fff'; this.day.fillRect(0, 0, w, h);
    this.sx = 0; this.sy = 0; this.row = 0; this.plain = this.cell(8, 8, (c, a, b) => { c.fillStyle = '#fff'; c.fillRect(0, 0, a, b); });
    this.col = new THREE.Color(); this.m = new THREE.Matrix4(); this.v = new THREE.Vector3(); this.q = new THREE.Vector3();
  }
  /** a rectangle of the sheet with a 4 pixel margin; answers its uv box [u0, v0, u1, v1] */
  cell(w, h, draw, light) { return atOnce(this.cellSteps(w, h, draw, light)); }
  /** the same as a generator for paint-turns.js; draw and light may be generators as well */
  *cellSteps(w, h, draw, light) {
    const M = 4; if (this.sx + w + 2 * M > this.w) { this.sx = 0; this.sy += this.row; this.row = 0; }
    if (this.sy + h + 2 * M > this.h || w + 2 * M > this.w) throw Error('sheet full');
    const x = this.sx + M, y = this.sy + M; this.sx += w + 2 * M; this.row = Math.max(this.row, h + 2 * M);
    for (const [c, f] of [[this.day, draw], [this.lit, light]]) if (f) {
      if (c === this.lit) yield;
      // the margin repeats the edge, so that small pictures do not bleed into each other
      c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); yield* parts(f(c, w, h)); c.restore();
      const k = c === this.lit ? this.half : this.px, e = 1 / k, copy = (a, b, p, q, ...to) => c.drawImage(c.canvas, a * k, b * k, p * k, q * k, ...to);
      copy(x, y, w, e, x, y - M, w, M); copy(x, y + h - e, w, e, x, y + h, w, M);
      copy(x, y - M, e, h + 2 * M, x - M, y - M, M, h + 2 * M); copy(x + w - e, y - M, e, h + 2 * M, x + w, y - M, M, h + 2 * M);
    }
    return [x / this.w, 1 - (y + h) / this.h, (x + w) / this.w, 1 - y / this.h];
  }
  /** four corners counter clockwise seen from outside. uv: cell, color: hex */
  quad(a, b, c, d, { cell = this.plain, color = 0xffffff, normal } = {}) {
    const k = this.p.length / 3, v = this.v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]), q = this.q.set(d[0] - a[0], d[1] - a[1], d[2] - a[2]), n = normal ? this.v.set(...normal) : v.cross(q).normalize();
    this.col.set(color); for (const [e, s, t] of [[a, 0, 1], [b, 2, 1], [c, 2, 3], [d, 0, 3]]) { this.p.push(...e); this.n.push(n.x, n.y, n.z); this.u.push(cell[s], cell[t]); this.c.push(this.col.r, this.col.g, this.col.b); }
    this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); return this;
  }
  /** a flat wall split into tiles of about `tile` metres, so that a cell can repeat */
  wall(a, b, c, d, o = {}) {
    if (!o.tile) return this.quad(a, b, c, d, o);
    const L = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), nx = Math.max(1, Math.round(L(a, b) / o.tile)), ny = Math.max(1, Math.round(L(a, d) / (o.tileY || o.tile)));
    const at = (s, t) => [0, 1, 2].map(k => (a[k] * (1 - s) + b[k] * s) * (1 - t) + (d[k] * (1 - s) + c[k] * s) * t);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) this.quad(at(i / nx, j / ny), at((i + 1) / nx, j / ny), at((i + 1) / nx, (j + 1) / ny), at(i / nx, (j + 1) / ny), o);
    return this;
  }
  /** x, z: middle, y: bottom. top, side: other cells for those faces. skip: letters of faces to leave out (t b n s e w; s is +z) */
  box(x, y, z, w, h, d, o = {}) {
    const c = Math.cos(o.yaw || 0), s = Math.sin(o.yaw || 0), P = (i, j, k) => [x + i * w / 2 * c + k * d / 2 * s, y + j * h, z - i * w / 2 * s + k * d / 2 * c], skip = o.skip || 'b', t = o.top ? { ...o, cell: o.top } : o;
    if (!skip.includes('s')) this.wall(P(-1, 0, 1), P(1, 0, 1), P(1, 1, 1), P(-1, 1, 1), o);
    if (!skip.includes('n')) this.wall(P(1, 0, -1), P(-1, 0, -1), P(-1, 1, -1), P(1, 1, -1), o);
    if (!skip.includes('e')) this.wall(P(1, 0, 1), P(1, 0, -1), P(1, 1, -1), P(1, 1, 1), o);
    if (!skip.includes('w')) this.wall(P(-1, 0, -1), P(-1, 0, 1), P(-1, 1, 1), P(-1, 1, -1), o);
    if (!skip.includes('t')) this.wall(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), t);
    if (!skip.includes('b')) this.wall(P(-1, 0, -1), P(1, 0, -1), P(1, 0, 1), P(-1, 0, 1), o);
    return this;
  }
  /** any three.js geometry, placed by a Matrix4 or [x, y, z, yaw, scale]; its uv is squeezed into the cell */
  add(geo, at, { cell = this.plain, color = 0xffffff } = {}) {
    const g = geo, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, k = this.p.length / 3, T = this.T;
    const m = Array.isArray(at) ? this.m.compose(new T.Vector3(at[0], at[1], at[2]), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), at[3] || 0), new T.Vector3().setScalar(at[4] || 1)) : at || this.m.identity(), nm = new T.Matrix3().getNormalMatrix(m);
    this.col.set(color);
    for (let i = 0; i < P.count; i++) {
      this.v.fromBufferAttribute(P, i).applyMatrix4(m); this.p.push(this.v.x, this.v.y, this.v.z); this.v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(this.v.x, this.v.y, this.v.z);
      const a = U ? U.getX(i) : 0, b = U ? U.getY(i) : 0; this.u.push(cell[0] + (cell[2] - cell[0]) * Math.min(1, Math.max(0, a)), cell[1] + (cell[3] - cell[1]) * Math.min(1, Math.max(0, b))); this.c.push(this.col.r, this.col.g, this.col.b);
    }
    if (g.index) for (const j of g.index.array) this.i.push(k + j); else for (let j = 0; j < P.count; j++) this.i.push(k + j);
    return this;
  }
  /** a round bar from a to b */
  bar(a, b, r, { sides = 6, ...o } = {}) {
    const T = this.T, A = new T.Vector3(...a), B = new T.Vector3(...b), l = A.distanceTo(B), geo = new T.CylinderGeometry(r, r, l, sides, 1, l < r * 8 ? false : true);
    this.add(geo, new T.Matrix4().compose(A.add(B).multiplyScalar(.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(new T.Vector3(...a)).normalize()), new T.Vector3(1, 1, 1)), o); geo.dispose(); return this;
  }
  get triangles() { return this.i.length / 3; }
  geometry() {
    const T = this.T, g = new T.BufferGeometry(), n = this.p.length / 3, N = new Int8Array(n * 4), C = new Uint8Array(n * 4).fill(255), U = new Uint16Array(n * 2);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { N[i * 4 + k] = Math.round(this.n[i * 3 + k] * 127); C[i * 4 + k] = Math.round(this.c[i * 3 + k] * 255); } U[i * 2] = Math.round(this.u[i * 2] * 65535); U[i * 2 + 1] = Math.round(this.u[i * 2 + 1] * 65535); }
    g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new T.BufferAttribute(N, 4, true)); g.setAttribute('color', new T.BufferAttribute(C, 4, true)); g.setAttribute('uv', new T.BufferAttribute(U, 2, true));
    g.setIndex(new T.BufferAttribute(n < 65536 ? new Uint16Array(this.i) : new Uint32Array(this.i), 1)); g.computeBoundingSphere(); return g;
  }
  /** the picture sheets as a material: `map` by day, `emissiveMap` by night (kit.glow turns it up) */
  material(o = {}) {
    if (this.mat) return this.mat; const T = this.T, tex = c => { const t = new T.CanvasTexture(c.canvas); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return restCanvas(t); };
    return this.mat = new T.MeshStandardMaterial({ map: o.map || tex(this.day), emissiveMap: o.emissiveMap || tex(this.lit), emissive: 0xffffff, emissiveIntensity: 0, vertexColors: true, roughness: .85, metalness: 0, ...o });
  }
  mesh(o) { const m = this.out = new this.T.Mesh(this.geometry(), this.material(o)); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; return m; }
  dispose() { this.out?.removeFromParent(); this.out?.geometry.dispose(); this.mat?.map?.dispose(); this.mat?.emissiveMap?.dispose(); this.mat?.dispose(); }
}
