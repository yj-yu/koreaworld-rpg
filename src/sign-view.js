// The shop signs of a tile are one draw. Only the parts of the street in the picture are sent: signs.js puts the signs of a square of
// 40 m next to each other in the index, and each square goes out when it is in view and not behind buildings (horizon.js).
// Before, one sign in the picture brought up to 1,400 with it, two thirds of them beside or behind the camera.
import { DataTexture, Matrix4 } from 'three';
import { planes, inBox } from './shell-pool.js';
import { getSignMaterial } from './sign-glyphs.js';

const CELL = 40, I4 = new Matrix4();
const table = (data, w, format, type) => Object.assign(new DataTexture(data, w, 1, format, type), { needsUpdate: true });
let place, order;

// Squares in the order of a Z, so that neighbours on the ground are often neighbours in the index and go out as one range.
const spread = n => { let r = 0; for (let i = 0; i < 12; i++) r |= (n >> i & 1) << i * 2; return r; };
export const cellOf = ([f, t]) => spread(Math.floor((f[0] + f[8] * t) / CELL) & 4095) + spread(Math.floor((f[1] + f[9] * t) / CELL) & 4095) * 2;
export function byCell(items) {
  const at = new Map(items.map(it => [it, cellOf(it)]));
  return items.sort((a, b) => at.get(a) - at.get(b)); // stable: within a square the signs keep their order
}

// runs: eight numbers a square, two corners in the world and between them the first index and how many (as whole numbers).
export function record(runs, cell, pos, v0, v1, i0, i1) {
  if (v1 === v0) return;
  let r = runs[runs.length - 1];
  if (r?.cell !== cell) runs.push(r = { cell, first: i0, end: i1, box: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity] });
  r.end = i1;
  for (let i = v0 * 3; i < v1 * 3; i += 3) for (let k = 0; k < 3; k++) { const p = pos[i + k]; if (p < r.box[k]) r.box[k] = p; if (p > r.box[k + 3]) r.box[k + 3] = p; }
}
export function pack(runs) {
  const F = new Float32Array(runs.length * 8), U = new Uint32Array(F.buffer), PAD = .05; // metres: rounding of the numbers far from Seoul
  runs.forEach(({ box, first, end }, i) => {
    for (let k = 0; k < 3; k++) { F[i * 8 + k] = box[k] - PAD; F[i * 8 + 4 + k] = box[k + 3] + PAD; }
    U[i * 8 + 3] = first; U[i * 8 + 7] = end - first;
  });
  return F;
}

export function signView(mesh, horizon) {
  const F = mesh?.userData.runs;
  if (!F?.length) return mesh;
  const U = new Uint32Array(F.buffer), n = F.length / 8, S = new Int32Array(n), C = new Int32Array(n), wide = mesh.geometry.index.array.BYTES_PER_ELEMENT;
  // Signs stand where they are drawn: one unmoved place for every range. The longest table asked for so far serves all tiles.
  place ||= table(new Float32Array(I4.elements), 4, 1023, 1015);
  if (!(order?.image.width >= n)) order = table(new Uint32Array(Math.max(256, n)), Math.max(256, n), 1029, 1014);
  mesh.material = getSignMaterial(undefined, true);
  return Object.assign(mesh, {
    isBatchedMesh: true, _colorsTexture: null, _matricesTexture: place, _indirectTexture: order, _multiDrawStarts: S, _multiDrawCounts: C, _multiDrawCount: 0,
    onBeforeRender(r, s, camera) {
      const P = planes(camera, I4), hide = horizon && camera.userData?.main;
      let k = 0, end = -1;
      for (let o = 0; o < F.length; o += 8) {
        if (!inBox(P, F, o) || hide && horizon.run(F, o)) continue;
        const first = U[o + 3];
        if (first !== end) { S[k] = first * wide; C[k++] = 0; }
        C[k - 1] += U[o + 7]; end = first + U[o + 7];
      }
      mesh._multiDrawCount = k;
    },
  });
}
