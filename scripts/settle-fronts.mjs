#!/usr/bin/env node
/**
 * settle-fronts.mjs, take the banks off the walls of Seoul's larger buildings (data step, heights only, runtime JS 0 B).
 *
 * Problem: the elevation source saw buildings, and the block behind a street kept a step where the road steps had levelled only the street.
 *   The paving climbed up to 3 m within one 10 m cell and covered the ground floor windows (Daebang-dong, 37.5088,126.9247).
 *   settle-lots.mjs looks for free-standing mounds and cannot see such a step.
 * Rule: along each side of a building at least SIDE long the ground should run evenly from corner to corner, the way a floor meets a slope.
 *   Where it bulges 1.2 m or more above that line, the terrain points that carry the bulge come down to 0.3 m above it. Nothing ever rises.
 * Yards: a small yard with streets all around (at least 90 % of its edge, at most YARD points) should lie on the smooth surface those
 *   streets span. A hump of 1 m or more above it that touches a long wall comes down to 0.3 m above the surface. The rule for walls misses
 *   it when the hump sits on a corner of the building or reaches further into the yard (Garak-dong, 37.4933,127.1182). Humps of more
 *   than BIG points or 4.5 m and yards on a slope of more than 12 % stay.
 * Verges: beside a street the ground should stay near the street's height for the width of a pavement. Where it climbs more than 0.5 m
 *   within 2.5 m of the edge (Changsin-dong, 37.5783,127.0113), the next terrain points come down until it climbs 0.3 m. The bank then
 *   begins behind that strip, where a hill city has its walls. Points come down at most 7 m,
 *   and never below a street that lies on them.
 * Left alone: walls with rising ground in front, walls on a slope of more than 12 %, banks higher than 4.5 m and ground that is not paved (hills).
 * Never moved: points that carry a street or water, the levee, the ground of modelled buildings and of placed props.
 * This is an ESTIMATE, no survey of the ground at the walls.
 * Writes: int16 heights in every tile that holds the point (halo copies) and the same points of terrain_overview.bin.
 * Afterwards: raise-han-levee, grade-road-terrain, resnap-baked-ground --from=<rev before>, resnap-street-props, build-playgrounds, then restore-hills --check.
 * Usage: node scripts/settle-fronts.mjs [--check] [--list]
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { decodeChunk, quadFlip } from '../src/chunk-decode.js';
import { shavedHills, streetPins } from './lib/street-pins.mjs';
import { propTerrainVertices } from './lib/prop-terrain-protect.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), CHECK = process.argv.includes('--check'), LIST = process.argv.includes('--list');
const CELL = 10, SIDE = 12, AHEAD = 12, OVER = 12, LOW = 3, TALL = 45, FALL = 1.2, HUMP = 10, YARD = 400, BIG = 45, VERGE = 5, KERB = 3, DEEP = 70, BALLAST = 33; // metres, then heights in decimetres
const { floor, ceil, round, min, max, hypot } = Math;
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

const street = new Uint8Array(N), sides = [], lanes = [];
function mark(M, ax, az, bx, bz, r) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
  for (let z = ceil((min(az, bz) - r - gz0) / CELL); z <= (max(az, bz) + r - gz0) / CELL; z++) for (let x = ceil((min(ax, bx) - r - gx0) / CELL); x <= (max(ax, bx) + r - gx0) / CELL; x++) {
    const X = gx0 + x * CELL - ax, Z = gz0 + z * CELL - az, t = max(0, min(1, (X * dx + Z * dz) / L));
    if (x >= 0 && z >= 0 && x < nx && z < nz && hypot(X - t * dx, Z - t * dz) <= r) M[z * nx + x] = 1;
  }
}
// The four sides of the tightest rectangle around a footprint: jogs and bays of a wall do not count as corners.
function rectangle(p) {
  let best;
  for (let k = 0, m = p.length; k < m; k += 2) {
    const ex = p[(k + 2) % m] - p[k], ez = p[(k + 3) % m] - p[k + 1], l = hypot(ex, ez); if (l < 2) continue;
    const u = ex / l, v = ez / l; let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (let i = 0; i < m; i += 2) { const a = p[i] * u + p[i + 1] * v, b = p[i + 1] * u - p[i] * v; a0 = min(a0, a); a1 = max(a1, a); b0 = min(b0, b); b1 = max(b1, b); }
    const area = (a1 - a0) * (b1 - b0); if (!best || area < best.area) best = { area, q: [[a0, b0], [a1, b0], [a1, b1], [a0, b1]].map(([a, b]) => [a * u - b * v, a * v + b * u]) };
  }
  return best;
}
for (const f of fs.readdirSync(DIR).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f))) {
  const ch = decodeChunk(fs.readFileSync(path.join(DIR, f)));
  // A point carries the street when it lies within one cell of the carriageway.
  for (const { pts: p, w, c } of ch.roads) if (c < 6) for (let k = 0; k + 3 < p.length; k += 2) mark(street, p[k], p[k + 1], p[k + 2], p[k + 3], w / 2 + CELL - 1);
  for (const { pts: p, w, c, flags } of ch.roads) if (c < 6) for (let k = 0; k + 3 < p.length; k += 2) lanes.push([p[k], p[k + 1], p[k + 2], p[k + 3], w / 2, c, flags & 1]);
  for (const { pts: p } of ch.buildings) {
    let area = 0; for (let k = 0, m = p.length; k < m; k += 2) area += p[k] * p[(k + 3) % m] - p[(k + 2) % m] * p[k + 1];
    const r = rectangle(p); if (!r || Math.abs(area) / 2 < r.area * .7) continue; // an L or a ring: its rectangle is not where the walls are
    for (let k = 0; k < 4; k++) if (hypot(r.q[k][0] - r.q[(k + 1) % 4][0], r.q[k][1] - r.q[(k + 1) % 4][1]) >= SIDE) sides.push([...r.q[k], ...r.q[(k + 1) % 4], r.q[k][0] - r.q[(k + 3) % 4][0], r.q[k][1] - r.q[(k + 3) % 4][1]]);
  }
}
const keep = new Uint8Array(N);
{
  const tmp = path.join(ROOT, 'node_modules/.cache/settle-levee.json'); fs.mkdirSync(path.dirname(tmp), { recursive: true });
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts/raise-han-levee.mjs'), `--protect-out=${tmp}`], { encoding: 'utf8' });
  if (r.status) throw new Error('raise-han-levee --protect-out failed: ' + r.stderr);
  for (const P of [JSON.parse(fs.readFileSync(tmp, 'utf8')), propTerrainVertices(ROOT)]) for (let i = 0; i < P.length; i += 2) { const g = at(P[i], P[i + 1]); if (g >= 0) keep[g] = 1; }
}
// Modelled buildings stand at a height of their own (landmarkDemY), so the ground around them stays. Street models are set down again afterwards.
{
  const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data', f), 'utf8')), W = read('world-static.json'), site = new Map(W.heroLandmarks.map(l => [l.id, l]));
  for (const m of read('landmarks-meta.json').meta) {
    const { lat, lon } = m.lat ? m : site.get(m.id) || {}; if (!lat || /-street$/.test(m.id)) continue;
    const x = (lon - O.lon) * O.kx, z = (O.lat - lat) * O.kz; mark(keep, x, z, x, z, min(m.r || 60, 160) + CELL);
  }
}
// Ground under a street moves for its verges only, and not where it was fitted by hand.
const pinned = await streetPins({ ROOT, O, gx0, gz0, nx, nz, C, keep, mark });
for (let g = 0; g < N; g++) if (street[g] || C[g] === 3 || C[g] === 255) keep[g] = 1;


const H0 = H.slice(), out = new Map(), spots = new Map(); let held = new Set(), found;
const corners = (x, z) => { const u = (x - gx0) / CELL, v = (z - gz0) / CELL, i = floor(u), j = floor(v), p = u - i, q = v - j, g = j * nx + i; return i < 0 || j < 0 || i > nx - 2 || j > nz - 2 ? null : [[g, (1 - p) * (1 - q)], [g + 1, p * (1 - q)], [g + nx, (1 - p) * q], [g + nx + 1, p * q]]; };
const ground = c => { let y = 0; for (const [g, k] of c) { if (C[g] === 255) return NaN; y += H[g] * k; } return y; };
// The terrain triangle at a point: its three grid points with their weights, cut the way the game cuts the cell.
const facet = (x, z) => {
  const u = (x - gx0) / CELL, v = (z - gz0) / CELL, i = floor(u), j = floor(v), p = u - i, q = v - j, g = j * nx + i;
  if (i < 0 || j < 0 || i > nx - 2 || j > nz - 2) return null;
  if (!quadFlip(H, C, g, nx)) return p + q <= 1 ? [[g, 1 - p - q], [g + 1, p], [g + nx, q]] : [[g + nx + 1, p + q - 1], [g + nx, 1 - p], [g + 1, 1 - q]];
  return p > q ? [[g, 1 - p], [g + 1, p - q], [g + nx + 1, q]] : [[g, 1 - q], [g + nx, q - p], [g + nx + 1, p]];
};
// A point that carries streets may come down to the highest of them, no further. Under tunnels and bridges (flag) it stays.
const low = new Float32Array(N);
// restore-hills.mjs lifts every point that still has the height of the shaved hill, so no point may land on exactly that height.
const shaved = shavedHills(ROOT, at);
let verges = 0, steep = 0;
// After the first pass only what lies near a moved point is looked at again: 100 m blocks, and nothing reaches further than one block.
const BLOCK = 10, mx = ceil(nx / BLOCK), mz = ceil(nz / BLOCK), left = new Int32Array(lanes.length);
const blockOf = g => floor(floor(g / nx) / BLOCK) * mx + floor(g % nx / BLOCK);
const wider = B => { const W = new Uint8Array(B.length); for (let k = 0; k < B.length; k++) if (B[k]) for (let j = max(0, floor(k / mx) - 1); j <= min(mz - 1, floor(k / mx) + 1); j++) for (let i = max(0, k % mx - 1); i <= min(mx - 1, k % mx + 1); i++) W[j * mx + i] = 1; return W; };
const touches = (B, [ax, az, bx, bz]) => {
  const c = CELL * BLOCK;
  for (let j = max(0, floor((min(az, bz) - gz0) / c)); j <= min(mz - 1, floor((max(az, bz) - gz0) / c)); j++) for (let i = max(0, floor((min(ax, bx) - gx0) / c)); i <= min(mx - 1, floor((max(ax, bx) - gx0) / c)); i++) if (B[j * mx + i]) return true;
  return false;
};
let fresh = new Uint8Array(mx * mz).fill(1);
for (let pass = 0; pass < 40; pass++) {
  const next = new Map(), look = wider(fresh), around = wider(look);
  for (let g = 0; g < N; g++) if (look[blockOf(g)]) low[g] = -Infinity;
  for (const lane of lanes) {
    if (!touches(around, lane)) continue;
    const [ax, az, bx, bz, half, , raised] = lane, r = half + CELL - 1, dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
    for (let z = ceil((min(az, bz) - r - gz0) / CELL); z <= (max(az, bz) + r - gz0) / CELL; z++) for (let x = ceil((min(ax, bx) - r - gx0) / CELL); x <= (max(ax, bx) + r - gx0) / CELL; x++) {
      const X = gx0 + x * CELL - ax, Z = gz0 + z * CELL - az, t = max(0, min(1, (X * dx + Z * dz) / L)), g = z * nx + x;
      if (x < 0 || z < 0 || x >= nx || z >= nz || !look[blockOf(g)] || hypot(X - t * dx, Z - t * dz) > r) continue;
      const c = facet(ax + t * dx, az + t * dz); low[g] = max(low[g], raised || !c ? Infinity : ground(c));
    }
  }
  for (const [n, lane] of lanes.entries()) {
    const [ax, az, bx, bz, half, kind, raised] = lane;
    if (kind > 4 || raised || !touches(look, lane)) continue;
    left[n] = 0;
    const L = hypot(bx - ax, bz - az), u = (bx - ax) / L, v = (bz - az) / L; if (L < 3) continue;
    for (let d = 2; d < L; d += 4) for (const s of [1, -1]) {
      const X = ax + u * d, Z = az + v * d, e = facet(X - v * s * half, Z + u * s * half); if (!e) continue;
      const base = ground(e);
      for (const far of [1.25, 2.5]) {
        const c = facet(X - v * s * (half + far), Z + u * s * (half + far)), over = c ? ground(c) - base : 0;
        if (!(over > VERGE * far / 2.5)) continue;
        left[n]++;
        const loose = c.filter(([g, k]) => k > .02 && !pinned[g] && ![3, BALLAST, 255].includes(C[g]) && H[g] > max(base, low[g]) + 1), sum = loose.reduce((a, [g, k]) => a + k * k, 0); if (!sum) continue;
        for (const [g, k] of loose) {
          const y = max(round(H[g] - (over - KERB * far / 2.5) * k / sum), round(base), ceil(low[g]), H0[g] - DEEP);
          if (y < H[g]) next.set(g, min(next.get(g) ?? 32767, y));
        }
      }
    }
  }
  steep = left.reduce((a, b) => a + b, 0);
  if (!pass) verges = steep;
  let moved = 0; fresh = new Uint8Array(mx * mz);
  for (const [g, y0] of next) { const y = shaved.get(g) === y0 ? y0 + 1 : y0; if (y < H[g]) { H[g] = y; out.set(g, y); fresh[blockOf(g)] = 1; moved++; } }
  if (!moved) break;
}
let yards = 0;
{
  const free = g => C[g] === 0 && !keep[g], near = new Uint8Array(N), seen = new Uint8Array(N), bump = new Uint8Array(N), M = Float32Array.from(H), D = [1, -1, nx, -nx];
  for (const [ax, az, bx, bz] of sides) for (let k = 0, n = ceil(hypot(bx - ax, bz - az) / 5); k <= n; k++) { const g = at(ax + (bx - ax) * k / n, az + (bz - az) * k / n); if (g >= 0) near[g] = 1; }
  for (let s = nx; s < N - nx; s++) {
    if (seen[s] || !free(s)) continue;
    const q = [s], edge = new Set(); let on = 0; seen[s] = 1;
    for (let i = 0; i < q.length; i++) for (const d of D) {
      const g = q[i] + d; if (g < nx || g >= N - nx) continue;
      if (free(g)) { if (!seen[g]) { seen[g] = 1; q.push(g); } } else if (!edge.has(g)) { edge.add(g); on += street[g]; }
    }
    if (q.length > YARD || on < .9 * edge.size) continue;
    // the smooth surface between the streets
    for (let i = 0; i < 20 + q.length * 3; i++) {
      let step = 0;
      for (const g of q) { const v = ((M[g + 1] + M[g - 1] + M[g + nx] + M[g - nx]) / 4 - M[g]) * 1.5; M[g] += v; step = max(step, Math.abs(v)); }
      if (step < .05) break;
    }
    for (const g of q) bump[g] = H[g] - M[g] > LOW;
    for (const g0 of q) {
      if (!bump[g0]) continue;
      const b = [g0]; let top = 0, wall = 0, slope = 0; bump[g0] = 0;
      for (let i = 0; i < b.length; i++) {
        const g = b[i], over = H[g] - M[g]; top = max(top, over); if (near[g]) wall = max(wall, over);
        slope = max(slope, hypot(M[g + 1] - M[g - 1], M[g + nx] - M[g - nx]) / 2 / CELL);
        for (const d of D) if (bump[g + d]) { bump[g + d] = 0; b.push(g + d); }
      }
      if (wall < HUMP || top > TALL || slope > FALL || b.length > BIG) continue;
      yards++; for (const g of b) { const y = min(H[g], round(M[g] + LOW)); if (y < H[g]) { H[g] = y; out.set(g, y); } }
      if (LIST) console.log('yard', (top / 10).toFixed(1), b.length, (O.lat - (gz0 + floor(g0 / nx) * CELL) / O.kz).toFixed(5) + ',' + (O.lon + (gx0 + g0 % nx * CELL) / O.kx).toFixed(5));
    }
  }
}
for (let pass = 0; pass < 6; pass++) {
  found = 0; held = new Set(); const next = new Map();
  for (const [s, [ax, az, bx, bz, ox, oz]] of sides.entries()) {
    const A = corners(ax, az), B = corners(bx, bz); if (!A || !B) continue;
    const a = ground(A), b = ground(B), L = hypot(bx - ax, bz - az), n = ceil(L / 3); let most = 0, moved = false; const next1 = [];
    // on a slope of more than 12 % a knoll is as likely as a leftover
    if (Math.abs(a - b) > FALL * L) continue;
    for (let k = 1; k < n; k++) {
      const t = k / n, c = corners(ax + (bx - ax) * t, az + (bz - az) * t); if (!c) continue;
      const line = a + (b - a) * t, over = ground(c) - line; if (!(over >= OVER)) continue;
      // The ground in front must be lower again. Where it keeps rising a hill faces the wall, and digging along it would leave a trench.
      const m = AHEAD / hypot(ox, oz), front = corners(ax + (bx - ax) * t + ox * m, az + (bz - az) * t + oz * m);
      if (!front || !(ground(front) - line < OVER / 2)) continue;
      most = max(most, over);
      for (const [g, k] of c) if (k > .05 && H[g] > round(line + LOW)) {
        if (!keep[g] && C[g] === 0) next1.push([g, round(line + LOW)]);
      }
    }
    // Higher than TALL is no leftover of a yard: a hill or a cut stands behind this wall.
    if (most > TALL) continue;
    for (const [g, y] of next1) if (H0[g] - y <= TALL) { next.set(g, min(next.get(g) ?? 32767, y)); moved = true; }
    if (most) { found++; if (moved) spots.set(s, max(spots.get(s) ?? 0, most)); else held.add(s); }
  }
  for (const [g, y] of next) { H[g] = y; out.set(g, y); }
  if (!next.size) break;
}
const list = [...spots].sort((a, b) => b[1] - a[1]);
console.log(`[settle-fronts] ${sides.length} sides, ${spots.size} with a bank, up to ${((list[0]?.[1] ?? 0) / 10).toFixed(1)} m, ${yards} yards with a hump, ${verges} steep verge samples (${steep} left); ${out.size} points come down; ${held.size} left (carry a street or a model)`);
if (LIST) for (const [s, m] of list) { const [ax, az, bx, bz] = sides[s], x = (ax + bx) / 2, z = (az + bz) / 2; console.log((m / 10).toFixed(1), (O.lat - z / O.kz).toFixed(5) + ',' + (O.lon + x / O.kx).toFixed(5), round(x), round(z)); }
if (CHECK) process.exit(spots.size || yards ? 1 : 0);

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
console.log(`[settle-fronts] wrote ${files} tiles, ${ovn} overview vertices`);
