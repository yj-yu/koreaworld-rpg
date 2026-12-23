// What a boat on the Han can run into, as a grid: land (terrain cover), bridge piers and anything that hangs lower than the boat's mast
// (the game's own bridge model, src/hanriver.js), the floating islands and the pontoons. Used by scripts/build-hangang-lanes.mjs and tests/boat-routes.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { Scene } from 'three';
import '../bake-props.mjs';
import { setHanRiverData } from '../../src/hanriver.js';
import { buildHanRiverSystem } from '../../src/han-river-build.js';
import { HAN_RIVER } from './han-river.mjs';
import { SEOUL_ORIGIN } from '../../src/districts.js';

const ROOT = path.resolve(import.meta.dirname, '../..'), WY = 3.55;
export const CELL = 5, X0 = -13000, X1 = 10600, Z0 = -3200, Z1 = 7400; // metres
const NX = (X1 - X0) / CELL, NZ = (Z1 - Z0) / CELL;

/** air: height above the water of the tallest part of the boat */
export function obstacles(data, { pontoons = true, air = 1.5 } = {}) {
  const G = new Uint8Array(NX * NZ), at = (x, z) => { const i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL); return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i; }, mark = (x, z) => { const k = at(x, z); if (k >= 0) G[k] = 1; };
  G.fill(1); // land, unless a terrain tile says water
  for (let tx = Math.floor(X0 / 1000); tx * 1000 < X1; tx++) for (let tz = Math.floor(Z0 / 1000); tz * 1000 < Z1; tz++) {
    const f = path.join(ROOT, `public/chunks/height_${tx}_${tz}.bin`); if (!fs.existsSync(f)) continue; const b = fs.readFileSync(f), n = b.readUInt16LE(12), h = b.readUInt16LE(14), q0 = 16 + n * n * 2, m = 1000 / CELL;
    for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) { const u = (tx * 1000 - X0) / CELL + i, v = (tz * 1000 - Z0) / CELL + j; if (u >= 0 && v >= 0 && u < NX && v < NZ && b[q0 + (Math.round((j + .5) * CELL / 10) + h) * n + Math.round((i + .5) * CELL / 10) + h] === 3) G[v * NX + u] = 0; }
  }
  setHanRiverData(HAN_RIVER); const scene = new Scene(); const sys = buildHanRiverSystem(scene, SEOUL_ORIGIN), root = sys.group || scene; root.updateMatrixWorld?.(true);
  let tris = 0;
  scene.traverse(m => {
    if (!m.isMesh || /water|fountain/i.test(m.name) || m.material?.transparent || !m.geometry?.attributes?.position) return;
    const p = m.geometry.attributes.position, I = m.geometry.index, n = I ? I.count : p.count, v = k => { const i = I ? I.getX(k) : k; return [p.getX(i), p.getY(i), p.getZ(i)]; };
    for (let t = 0; t + 2 < n; t += 3) {
      const T = [v(t), v(t + 1), v(t + 2)], lo = Math.min(T[0][1], T[1][1], T[2][1]), hi = Math.max(T[0][1], T[1][1], T[2][1]);
      if (hi < WY + .4 || lo > WY + air) continue; tris++;
      const L = Math.max(Math.hypot(T[1][0] - T[0][0], T[1][2] - T[0][2]), Math.hypot(T[2][0] - T[0][0], T[2][2] - T[0][2])), k = Math.min(200, Math.ceil(L / 4) + 1);
      for (let a = 0; a <= k; a++) for (let b = 0; b <= k - a; b++) { const u = a / k, w = b / k, y = T[0][1] + (T[1][1] - T[0][1]) * u + (T[2][1] - T[0][1]) * w; if (y < WY + air) mark(T[0][0] + (T[1][0] - T[0][0]) * u + (T[2][0] - T[0][0]) * w, T[0][2] + (T[1][2] - T[0][2]) * u + (T[2][2] - T[0][2]) * w); }
    }
  });
  if (tris < 500) throw new Error('bridge model gave no piers: ' + tris);
  if (pontoons) for (const p of data.piers) { const a = p.hl + 2.6, b = p.hw + 2.6; for (let s = -a; s <= a; s += 2) for (let t = -b; t <= b; t += 2) mark(p.c[0] + p.u[0] * s - p.u[1] * t, p.c[1] + p.u[1] * s + p.u[0] * t); }
  // distance to the nearest obstacle, in metres (two pass chamfer)
  const D = new Float32Array(NX * NZ).fill(1e6); for (let k = 0; k < G.length; k++) if (G[k]) D[k] = 0;
  const A = CELL, B = CELL * Math.SQRT2;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const k = j * NX + i; let d = D[k]; if (i) d = Math.min(d, D[k - 1] + A); if (j) { d = Math.min(d, D[k - NX] + A); if (i) d = Math.min(d, D[k - NX - 1] + B); if (i < NX - 1) d = Math.min(d, D[k - NX + 1] + B); } D[k] = d; }
  for (let j = NZ - 1; j >= 0; j--) for (let i = NX - 1; i >= 0; i--) { const k = j * NX + i; let d = D[k]; if (i < NX - 1) d = Math.min(d, D[k + 1] + A); if (j < NZ - 1) { d = Math.min(d, D[k + NX] + A); if (i) d = Math.min(d, D[k + NX - 1] + B); if (i < NX - 1) d = Math.min(d, D[k + NX + 1] + B); } D[k] = d; }
  return { G, D, NX, NZ, at, clear: (x, z) => { const k = at(x, z); return k < 0 ? 0 : D[k]; }, tris };
}
