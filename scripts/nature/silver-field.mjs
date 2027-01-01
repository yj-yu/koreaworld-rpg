// Prepares public/data/nature/silver-field.json for public/nature/silver-field.js: the 2 m cells of the top of Haneul Park where the silvergrass
//   stands, one bit a cell. Cells keep clear of the paths, buildings, the bowl lookout and the wind turbines. Input: the road and building chunks
//   (OpenStreetMap, ODbL) and the outline of the hill top inside its ring road, read off the same map. ESTIMATE: that grass fills all of it but the
//   low meadow round the lookout; the city gives about 94,000 m2 of silvergrass (mediahub.seoul.go.kr/archives/2016809).
// Run: node scripts/nature/silver-field.mjs
import fs from 'node:fs';
import { decodeChunk } from '../../src/chunk-decode.js';
const C = new URL('../../public/chunks/', import.meta.url), roads = [], builds = [];
for (let a = -18; a <= -15; a++) for (let b = -2; b <= 1; b++) { const u = new URL(`c_${a}_${b}.bin`, C); if (!fs.existsSync(u)) continue; const d = decodeChunk(new Uint8Array(fs.readFileSync(u)).buffer); roads.push(...d.roads); builds.push(...d.buildings); }
const TOP = [-8412, -295, -8335, -404, -8306, -404, -8055, -248, -8014, -288, -7972, -210, -7912, -48, -7982, 40, -8038, 108, -8115, 70, -8230, -20, -8375, -135];
const segD = (x, z, a, b, c, d) => { const u = c - a, v = d - b, L = u * u + v * v || 1, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / L)); return Math.hypot(a + u * t - x, b + v * t - z); };
const lineD = (x, z, p, closed) => { let m = 1e9; for (let i = 0; i + 3 < p.length; i += 2) m = Math.min(m, segD(x, z, p[i], p[i + 1], p[i + 2], p[i + 3])); if (closed) m = Math.min(m, segD(x, z, p[0], p[1], p[p.length - 2], p[p.length - 1])); return m; };
const pip = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const X0 = -8416, Z0 = -408, NX = 256, NZ = 260, near = (l, p) => { for (let i = 0; i < p.length; i += 2) if (p[i] > X0 - 40 && p[i] < X0 + NX * 2 + 40 && p[i + 1] > Z0 - 40 && p[i + 1] < Z0 + NZ * 2 + 40) return true; return false; };
const R = roads.filter(w => near(0, w.pts)), B = builds.filter(b => near(0, b.pts)), mills = [[-8424, -157], [-8351, -103], [-8279, -47], [-8204, 9], [-8130, 65]].map(p => [p[0] - 6, p[1] + 9]), well = JSON.parse(fs.readFileSync(new URL('../../public/data/nature/big-parks.json', import.meta.url))).well;
const bits = Buffer.alloc(NX * NZ / 8); let n = 0;
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  const x = X0 + i * 2 + 1, z = Z0 + j * 2 + 1;
  if (!pip(x, z, TOP) || Math.hypot(x + 8104, z - 11.3) < 17 || mills.some(p => Math.hypot(p[0] - x, p[1] - z) < 4) || well.some(p => Math.hypot(p[0] - x, p[1] - z) < 2.5)) continue;
  if (R.some(w => lineD(x, z, w.pts) < w.w / 2 + 1.7) || B.some(b => pip(x, z, b.pts) || lineD(x, z, b.pts, true) < 3)) continue;
  const o = j * NX + i; bits[o >> 3] |= 1 << (o & 7); n++;
}
fs.writeFileSync(new URL('../../public/data/nature/silver-field.json', import.meta.url), JSON.stringify({ source: 'game road and building chunks (OpenStreetMap contributors, ODbL); extent of the grass is an estimate', x0: X0, z0: Z0, nx: NX, nz: NZ, bits: bits.toString('base64') }));
console.log(n, 'cells', n * 4, 'm2');
