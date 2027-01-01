// Builds the goods of a market into one mesh: heaps with relief, boxes and standing pictures, all with the material of sheets.js.
//   const m = maker({ x, y, z }, ['raw', 'cooked']);  m.tray('apple', x, y, z, yaw);  scene.add(m.mesh(THREE, material))
//   World metres. yaw 0 looks to +z, as with the merchants: a thing faces (sin yaw, cos yaw). Colours are linear, 0 to 1.
import { CELL, GRID, spot, tableOf } from './sheets.js';
const [NX, NY] = GRID, SIDE = 1024, { sin, cos, max, min, round } = Math;

/** One geometry of several packed parts, all measured from the same origin */
export function geometryOf(THREE, parts) {
  let n = 0, m = 0; for (const p of parts) { n += p.n; m += p.index.length; }
  const g = new THREE.BufferGeometry(), index = n > 65535 ? new Uint32Array(m) : new Uint16Array(m);
  for (const [k, size, Kind] of [['position', 3, Float32Array], ['normal', 4, Int8Array], ['color', 4, Uint8Array], ['uv', 2, Uint16Array], ['aLit', 4, Uint8Array]]) {
    const a = new Kind(n * size); let o = 0; for (const p of parts) { a.set(p[k], o); o += p[k].length; }
    g.setAttribute(k, new THREE.BufferAttribute(a, size, size !== 3));
  }
  let v = 0, o = 0; for (const p of parts) { const I = p.index; for (let i = 0; i < I.length; i++) index[o + i] = I[i] + v; o += I.length; v += p.n; }
  g.setIndex(new THREE.BufferAttribute(index, 1)); g.computeBoundingSphere(); return g;
}

export function maker(O, names) {
  const P = [], N = [], C = [], U = [], L = [], I = [], cells = {};
  names.forEach((s, i) => { const t = tableOf(s); if (!t) throw new Error('market sheet ' + s + ' is not loaded: await material.ready first'); for (const k in t) cells[k] ??= { ...t[k], sheet: i }; });
  const [bx, by, bw, bh] = spot(0, names.length), WHITE = [bx + bw * 32 / SIDE, by + bh * 992 / SIDE];
  // px: [left, top, width, height] in the picture, for what does not stand in the grid of cells
  // a pixel and a half is left at the edge of a cell, so that the neighbour does not show from far
  const uvOf = c => { const [x, y, w, h] = spot(c.sheet, names.length), px = 1.5, [a, b, cw, ch] = c.px || [c.at % 4 * CELL[0], Math.floor(c.at / 4) * CELL[1], CELL[0] * (c.across || 1), CELL[1] * (c.down || 1)];
    return (u, v) => [x + w * (a + px + u * (cw - 2 * px)) / SIDE, y + h * (b + px + v * (ch - 2 * px)) / SIDE]; };
  const find = k => { const c = cells[k]; if (!c) throw new Error('no goods called ' + k); return c; };
  // a frame at x, y, z that looks along yaw: r to the right of somebody who looks at it, u up, f towards them
  const frame = (x, y, z, yaw) => { const s = sin(yaw), c = cos(yaw); return { p: (r, u, f) => [x + c * r + s * f - O.x, y + u - O.y, z - s * r + c * f - O.z], n: (r, u, f) => [c * r + s * f, u, -s * r + c * f] }; };
  const vert = (p, n, c, uv, lit) => { P.push(...p); N.push(...n); C.push(...c); U.push(...uv); L.push(lit); return P.length / 3 - 1; };
  const quad = (a, b, c, d, n, col, uv, lit) => { const k = [a, b, c, d].map((p, i) => vert(p, n, col, uv ? uv[i] : WHITE, lit)); I.push(k[0], k[1], k[2], k[0], k[2], k[3]); };
  const ONE = [1, 1, 1], api = {
    cells,
    /** A heap: its foot at y. w, d: size (the picture is stretched), tilt: metres the back stands higher, fine: all 16 x 12 cells, far: 4 x 3, up: factor for the height */
    tray(name, x, y, z, yaw, { w, d, tilt = 0, fine = false, far = false, up = 1, col = ONE, lit = 0 } = {}) {
      const c = find(name); w ??= c.w; d ??= c.d; const uv = uvOf(c), step = far ? 4 : fine ? 1 : 2, nx = (NX - 1) / step, ny = (NY - 1) / step, F = frame(x, y, z, yaw), h0 = c.up * up / 255;
      const at = (i, j) => (c.h ? c.h[min(NY - 1, max(0, j)) * NX + min(NX - 1, max(0, i))] * h0 : 0), o = P.length / 3;
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
        const a = i * step, b = j * step, u = a / (NX - 1), v = b / (NY - 1), sx = (at(a + step, b) - at(a - step, b)) / (w * (min(NX - 1, a + step) - max(0, a - step)) / (NX - 1)), sz = (at(a, b + step) - at(a, b - step)) / (d * (min(NY - 1, b + step) - max(0, b - step)) / (NY - 1)) - tilt / d, l = 1 / Math.hypot(sx * .7, 1, sz * .7);
        vert(F.p((u - .5) * w, at(a, b) + tilt * (1 - v), (v - .5) * d), F.n(-sx * l * .7, l, -sz * l * .7), col, uv(u, v), lit);
      }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = o + j * (nx + 1) + i, r = q + nx + 1; I.push(q, r, r + 1, q, r + 1, q + 1); }
      return api;
    },
    /** A box, its foot at y, its front half of d towards yaw. cell: a picture on the front, all: on the sides and the back too; open: no top */
    box(x, y, z, yaw, w, h, d, col = ONE, { cell, all = false, open = false, lit = 0, tint = ONE, repeat } = {}) {
      const F = frame(x, y, z, yaw), a = w / 2, b = d / 2, uv = cell && uvOf(find(cell)), pic = uv && [uv(0, 1), uv(1, 1), uv(1, 0), uv(0, 0)], side = (p, n, on) => quad(...p.map(q => F.p(...q)), F.n(...n), on ? tint : col, on ? pic : null, lit);
      side([[-a, 0, b], [a, 0, b], [a, h, b], [-a, h, b]], [0, 0, 1], uv); side([[a, 0, b], [a, 0, -b], [a, h, -b], [a, h, b]], [1, 0, 0], uv && all); side([[-a, 0, -b], [-a, 0, b], [-a, h, b], [-a, h, -b]], [-1, 0, 0], uv && all);
      side([[a, 0, -b], [-a, 0, -b], [-a, h, -b], [a, h, -b]], [0, 0, -1], uv && all); if (!open) side([[-a, h, b], [a, h, b], [a, h, -b], [-a, h, -b]], [0, 1, 0], false);
      return api;
    },
    /** A standing picture, its foot at y; what is clear in it is cut out. lean: metres the top lies back, back: seen from behind too */
    card(name, x, y, z, yaw, { w, h, lean = 0, back = false, col = ONE, lit = 0 } = {}) {
      const c = find(name), uv = uvOf(c), F = frame(x, y, z, yaw), a = (w ?? c.w) / 2, t = h ?? c.d, l = Math.hypot(t, lean), p = [[-a, 0, 0], [a, 0, 0], [a, t, -lean], [-a, t, -lean]].map(q => F.p(...q)), q = [uv(0, 1), uv(1, 1), uv(1, 0), uv(0, 0)], n = F.n(0, lean / l, t / l);
      quad(...p, n, col, q, lit); if (back) quad(p[1], p[0], p[3], p[2], n.map(v => -v), col, [q[1], q[0], q[3], q[2]], lit);
      return api;
    },
    /** Any four corners, [x, y, z] in world metres, against the clock seen from outside; cell: a picture on it (first corner = its lower left), part: [u0, u1] only so much of its width */
    face(a, b, c, d, { cell, col = ONE, lit = 0, part: [u0, u1] = [0, 1] } = {}) {
      const p = [a, b, c, d].map(q => [q[0] - O.x, q[1] - O.y, q[2] - O.z]), e = [0, 1, 2].map(k => p[1][k] - p[0][k]), f = [0, 1, 2].map(k => p[3][k] - p[0][k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1, uv = cell && uvOf(find(cell));
      quad(...p, n.map(v => v / l), col, uv && [uv(u0, 1), uv(u1, 1), uv(u1, 0), uv(u0, 0)], lit); return api;
    },
    get triangles() { return I.length / 3; },
    /** Plain lists, metres from the origin given to maker() */
    arrays: () => ({ position: new Float32Array(P), normal: new Float32Array(N), color: new Float32Array(C), uv: new Float32Array(U), lit: new Float32Array(L), index: I.slice() }),
    /** The same, small: 28 bytes a point */
    packed() {
      const n = P.length / 3, A = new Int8Array(n * 4), B = new Uint8Array(n * 4), T = new Uint16Array(n * 2), E = new Uint8Array(n * 4);
      for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { A[i * 4 + k] = round(N[i * 3 + k] * 127); B[i * 4 + k] = round(min(1, C[i * 3 + k]) * 255); } B[i * 4 + 3] = 255; T[i * 2] = round(U[i * 2] * 65535); T[i * 2 + 1] = round(U[i * 2 + 1] * 65535); E[i * 4] = round(min(1, L[i]) * 255); }
      return { n, position: new Float32Array(P), normal: A, color: B, uv: T, aLit: E, index: Uint32Array.from(I) };
    },
    geometry: THREE => geometryOf(THREE, [api.packed()]),
    mesh(THREE, material) { const m = new THREE.Mesh(api.geometry(THREE), material); m.name = 'market-goods'; m.position.set(O.x, O.y, O.z); m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix(); return m; },
  };
  return api;
}
