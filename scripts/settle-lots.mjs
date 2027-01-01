#!/usr/bin/env node
/**
 * settle-lots.mjs, take the mounds between buildings out of the Seoul terrain (data step, runtime JS 0 B).
 *
 * Problem: the elevation source was measured from above and saw buildings. Removing them left mounds of 1 to 3 m, 10 to 50 m wide, in
 *   paved yards, and the road steps levelled only the streets around them. The paving climbed over the feet of towers (Mapo, 37.5436,126.9513).
 * A mound is what a 70 m disc does not fit under (grey opening, which leaves even slopes, wide hills and terraces alone). It counts when it
 *   - rises PEAK m or more, holds at most BIG vertices and has a building within NEAR m,
 *   - stands on nearly level paved ground (less than SLOPE from end to end): a hill top, where the ground keeps falling further out, stays,
 *   - is not carried by a main street, a river, a levee, a modelled building or the checked ground of placed props.
 * Its ground becomes the smooth surface between what surrounds it and never rises. This is an ESTIMATE, no survey of the yards.
 * Writes: int16 heights in every tile that holds the vertex (halo copies) and the same vertices of terrain_overview.bin.
 * Afterwards: resnap-baked-ground --from=<rev before>, resnap-street-props, build-playgrounds, grade-road-terrain --check in tests/road-terrain.
 * Usage: node scripts/settle-lots.mjs [--check] [--list]
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { decodeChunk } from '../src/chunk-decode.js';
import { shavedHills, streetPins } from './lib/street-pins.mjs';
import { propTerrainVertices } from './lib/prop-terrain-protect.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), CHECK = process.argv.includes('--check'), LIST = process.argv.includes('--list');
const CELL = 10, PEAK = 10, FEET = [2, 5, 8], BIG = 45, NEAR = 25, DISC = 3.6, FALL = 12, SLOPE = 30, TALL = 45; // heights in decimetres
const { floor, ceil, round, min, max, hypot, abs } = Math;
const man = JSON.parse(fs.readFileSync(path.join(DIR, 'manifest.json'), 'utf8')), O = man.origin;

const tiles = fs.readdirSync(DIR).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f)).sort().map(f => {
  const b = fs.readFileSync(path.join(DIR, f)), n = b.readUInt16LE(12), halo = b.readUInt16LE(14);
  return { f, b, n, x0: b.readInt16LE(6) * 1000 - halo * CELL, z0: b.readInt16LE(8) * 1000 - halo * CELL };
});
const gx0 = min(...tiles.map(t => t.x0)), gz0 = min(...tiles.map(t => t.z0)), nx = (max(...tiles.map(t => t.x0 + t.n * CELL)) - gx0) / CELL, nz = (max(...tiles.map(t => t.z0 + t.n * CELL)) - gz0) / CELL, N = nx * nz;
const H = new Int16Array(N), C = new Uint8Array(N).fill(255);
for (const { b, n, x0, z0 } of tiles) for (let q = 0; q < n * n; q++) {
  const g = ((z0 - gz0) / CELL + floor(q / n)) * nx + (x0 - gx0) / CELL + q % n;
  H[g] = b.readInt16LE(16 + q * 2); C[g] = b[16 + n * n * 2 + q];
}
const at = (x, z) => { const i = round((x - gx0) / CELL), j = round((z - gz0) / CELL); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i; };

const street = new Uint8Array(N), built = new Uint8Array(N);
function mark(M, ax, az, bx, bz, r) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
  for (let z = ceil((min(az, bz) - r - gz0) / CELL); z <= (max(az, bz) + r - gz0) / CELL; z++) for (let x = ceil((min(ax, bx) - r - gx0) / CELL); x <= (max(ax, bx) + r - gx0) / CELL; x++) {
    const X = gx0 + x * CELL - ax, Z = gz0 + z * CELL - az, t = max(0, min(1, (X * dx + Z * dz) / L));
    if (x >= 0 && z >= 0 && x < nx && z < nz && hypot(X - t * dx, Z - t * dz) <= r) M[z * nx + x] = 1;
  }
}
for (const f of fs.readdirSync(DIR).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f))) {
  const ch = decodeChunk(fs.readFileSync(path.join(DIR, f)));
  for (const { pts: p, w, c, flags } of ch.roads) if (c < 4 || c < 6 && flags & 1) for (let k = 0; k + 3 < p.length; k += 2) mark(street, p[k], p[k + 1], p[k + 2], p[k + 3], w / 2 + 1);
  for (const { pts: p } of ch.buildings) for (let k = 0, m = p.length; k < m; k += 2) mark(built, p[k], p[k + 1], p[(k + 2) % m], p[(k + 3) % m], NEAR);
}
const keep = new Uint8Array(N);
{
  const tmp = path.join(ROOT, 'node_modules/.cache/settle-levee.json'); fs.mkdirSync(path.dirname(tmp), { recursive: true });
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts/raise-han-levee.mjs'), `--protect-out=${tmp}`], { encoding: 'utf8' });
  if (r.status) throw new Error('raise-han-levee --protect-out failed: ' + r.stderr);
  for (const P of [JSON.parse(fs.readFileSync(tmp, 'utf8')), propTerrainVertices(ROOT)]) for (let i = 0; i < P.length; i += 2) { const g = at(P[i], P[i + 1]); if (g >= 0) keep[g] = 1; }
}
// Modelled buildings stand at a height of their own (landmarkDemY), so the ground around them stays. Street models are set down again afterwards, only their origin stays.
{
  const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data', f), 'utf8')), W = read('world-static.json'), site = new Map(W.heroLandmarks.map(l => [l.id, l]));
  for (const m of read('landmarks-meta.json').meta) {
    const { lat, lon } = m.lat ? m : site.get(m.id) || {}; if (!lat) continue;
    const x = (lon - O.lon) * O.kx, z = (O.lat - lat) * O.kz; mark(keep, x, z, x, z, /-street$/.test(m.id) ? 1.5 * CELL : min(m.r || 60, 160) + CELL);
  }
}
// Side streets and alleys follow the ground, so a mound may carry them. What was fitted by hand stays.
const pinned = await streetPins({ ROOT, O, gx0, gz0, nx, nz, C, keep, mark });
for (let g = 0; g < N; g++) if (pinned[g] || street[g] || C[g] === 3 || C[g] === 255) keep[g] = 1;

const disc = [], ring = [];
for (let j = -9; j <= 9; j++) for (let i = -9; i <= 9; i++) { const d = hypot(i, j); if (d <= DISC) disc.push(j * nx + i); else if (d >= 7 && d <= 9) ring.push(j * nx + i); }
const inside = g => { const i = g % nx; return i > 19 && i < nx - 20 && g > 20 * nx && g < N - 20 * nx; };
function open(H) {
  const E = new Int16Array(N), D = new Int16Array(N);
  for (let g = 0; g < N; g++) if (inside(g)) { let m = 32767; for (const o of disc) if (C[g + o] !== 255) m = min(m, H[g + o]); E[g] = m; } else E[g] = H[g];
  for (let g = 0; g < N; g++) if (inside(g)) { let m = -32768; for (const o of disc) m = max(m, E[g + o]); D[g] = m; } else D[g] = H[g];
  return D;
}
const shaved = shavedHills(ROOT, at), H0 = H.slice(), out = new Map(), four = [1, -1, nx, -nx], mounds = [];
let skipped;
// Taking one mound away can uncover the next, so the pass is repeated until nothing is left.
for (let pass = 0, last = -1; pass < 12 && mounds.length !== last; pass++) { last = mounds.length; settle(); }
function settle() {
  const base = open(H); let from = null;
  skipped = { big: 0, street: 0, hill: 0, steep: 0, soft: 0 };
  // Mounds that touch at their feet look like one wide rise. What is too big is cut higher up, where the mounds stand apart.
  for (const foot of FEET) from = level(base, foot, from);
}
function level(base, FOOT, from) {
  const seen = new Uint8Array(N), wide = new Uint8Array(N); if (from) skipped.big = 0;
  for (let s = 0; s < N; s++) {
    if (seen[s] || from && !from[s] || !inside(s) || C[s] === 255 || H[s] - base[s] < PEAK + FOOT - FEET[0]) continue;
    const part = [s]; seen[s] = 1; let fixed = 0, near = 0, paved = 0, top = 0;
    for (let k = 0; k < part.length; k++) {
      const g = part[k]; if (keep[g]) fixed++; if (built[g]) near++; if (C[g] === 0) paved++; top = max(top, H[g] - base[g]);
      for (const o of four) { const q = g + o; if (!seen[q] && inside(q) && C[q] !== 255 && H[q] - base[q] > FOOT) { seen[q] = 1; part.push(q); } }
    }
    if (!near || paved < part.length / 2) { skipped.soft++; continue; }
    if (part.length > BIG) { skipped.big++; for (const g of part) wide[g] = 1; continue; }
    if (fixed > part.length * .25) { skipped.street++; continue; }
    // a hill top: further out the ground lies well below the foot of the mound
    let foot = 0, far = 0, m = 0; for (const g of part) { foot += base[g]; for (const o of ring) if (C[g + o] !== 255) { far += H[g + o]; m++; } }
    if (foot / part.length - far / m > FALL) { skipped.hill++; continue; }
    // on steep ground a knoll or a terrace is as likely as a leftover, and what rises higher than TALL is no leftover of a yard
    let lo = Infinity, hi = -Infinity; for (const g of part) for (const o of disc) if (C[g + o] !== 255) { lo = min(lo, base[g + o]); hi = max(hi, base[g + o]); }
    if (hi - lo > SLOPE || top > TALL) { skipped.steep++; continue; }
    const move = part.filter(g => !keep[g]), Y = new Map(move.map(g => [g, base[g]]));
    if (!move.length) continue;
    for (let it = 0; it < 200; it++) { let d = 0; for (const g of move) { let a = 0; for (const o of four) a += Y.get(g + o) ?? H[g + o]; a /= 4; d = max(d, abs(a - Y.get(g))); Y.set(g, a); } if (d < .05) break; }
    let n = 0, drop = 0; for (const g of move) { let y = round(min(H[g], Y.get(g))); if (shaved.get(g) === y) y++; if (y < H[g]) { drop = max(drop, H[g] - y); H[g] = y; out.set(g, y); n++; } }
    if (n) mounds.push([drop / 10, n, (O.lat - (gz0 + floor(s / nx) * CELL) / O.kz).toFixed(5) + ',' + (O.lon + (gx0 + s % nx * CELL) / O.kx).toFixed(5)]);
  }
  return wide;
}
mounds.sort((a, b) => b[0] - a[0]);
console.log(`[settle-lots] ${mounds.length} mounds, ${out.size} vertices, up to ${mounds[0]?.[0] ?? 0} m lower; left alone: ${JSON.stringify(skipped)}`);
if (LIST) for (const m of mounds) console.log(m.join('  '));
if (CHECK) process.exit(mounds.length ? 1 : 0);

const ovPath = path.join(ROOT, 'public', man.terrain.overview), ov = fs.readFileSync(ovPath);
const oc = ov.readUInt16LE(6), ox = ov.readFloatLE(8), oz = ov.readFloatLE(12), on = ov.readUInt16LE(16), om = ov.readUInt16LE(18); let ovn = 0;
for (const [g, y] of out) {
  const x = gx0 + g % nx * CELL, z = gz0 + floor(g / nx) * CELL, i = (x - ox) / oc, j = (z - oz) / oc;
  if (i !== round(i) || j !== round(j) || i < 0 || j < 0 || i >= on || j >= om) continue;
  const o = 20 + (j * on + i) * 2; if (ov.readInt16LE(o) === H0[g]) { ov.writeInt16LE(y, o); ovn++; }
}
let files = 0;
for (const t of tiles) {
  let dirty = false; const g0 = (t.z0 - gz0) / CELL * nx + (t.x0 - gx0) / CELL;
  for (let q = 0; q < t.n * t.n; q++) { const y = out.get(g0 + floor(q / t.n) * nx + q % t.n); if (y !== undefined) { t.b.writeInt16LE(y, 16 + q * 2); dirty = true; } }
  if (dirty) { fs.writeFileSync(path.join(DIR, t.f), t.b); files++; }
}
if (ovn) fs.writeFileSync(ovPath, ov);
console.log(`[settle-lots] wrote ${files} tiles, ${ovn} overview vertices`);
