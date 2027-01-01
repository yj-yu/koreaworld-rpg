#!/usr/bin/env node
/**
 * level-rail-yards.mjs, even ground under railway yards and station tracks in Seoul's terrain tiles (heights only, runtime JS 0 B).
 *   The 10 m elevation data holds bridges, trains and sheds as humps of 1 to 3 m, so tracks climbed over them and every rail had a kink.
 *   Real yards are graded: under .5 % in depots, up to about 3 % on main lines.
 *   Input: railway areas of data/overture-yards.json (OSM via Overture, ODbL), ballast points (cover 33, paint-yards-seoul.mjs), chunks.
 *   Rule: inside each railway area with at least 20 ballast points every point moves onto a plane fitted to the area around it
 *   (Gaussian weight, 60 m), where points far off the plane count little. So humps go and the real slope along the line stays.
 *   Never moved: points near a road, a landmark, the Han levee or a placed prop, and points whose fit is more than MAXD away (cuttings and banks). Points just outside follow by half.
 *   estimated: the elevation of real yards is not published, the level comes from the surrounding data.
 * Usage: node scripts/level-rail-yards.mjs [--audit] [--near=lat,lon,radius]
 *   Then node scripts/restore-hills.mjs, which owns the foot of Eungbongsan.
 *   --audit only prints how uneven the ballast is. Run once per fresh terrain, then resnap-baked-ground --from=<rev before>, build-playgrounds.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { decodeChunk, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { stationUnderpassItems } from './lib/station-underpasses.mjs';
import { trackPoints } from './lib/track-points.mjs';
import { propTerrainVertices } from './lib/prop-terrain-protect.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), PUB = path.join(ROOT, 'public');
const SIGMA = 60, REACH = 13, MAXD = 4, PAD = 10, STATION = 180, BALLAST = 33;
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const man = read('public/chunks/manifest.json'), { origin: O, terrain: { template, tiles } } = man, { x0, z0, nx, nz, cell } = man.grid;

// Calls f(tile file, bytes, byte offset of the height, index in the city grid) for every point of every tile, copies on tile edges included
function eachPoint(f, done) {
  for (const key of tiles) {
    const [tx, tz] = key.split(',').map(Number), file = path.join(PUB, template.replace('{tx}', tx).replace('{tz}', tz)), b = fs.readFileSync(file);
    const step = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const gi = Math.round((tx * 1000 + (i - halo) * step - x0) / cell), gj = Math.round((tz * 1000 + (j - halo) * step - z0) / cell);
      if (gi >= 0 && gj >= 0 && gi < nx && gj < nz) f(b, 16 + 2 * (j * n + i), gj * nx + gi, 16 + 2 * n * n + j * n + i);
    }
    done?.(file, b);
  }
}

export function readGround() {
  const H = new Float32Array(nx * nz).fill(NaN), cover = new Uint8Array(nx * nz);
  eachPoint((b, at, k, c) => { H[k] = b.readInt16LE(at) / 10; cover[k] = b[c]; });
  return { H, cover };
}

const inside = (x, z, rings) => {
  let c = false;
  for (const p of rings) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, az] = p[i], [bx, bz] = p[j];
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) c = !c;
  }
  return c;
};

/** Railway areas as lists of grid points, only those with enough ballast. Tracks that leave an area belong to it for another 60 m. */
export function yardAreas(cover) {
  const out = [], track = trackPoints(PUB, man.grid);
  for (const [kind, raw] of read('data/overture-yards.json').rows) {
    if (kind !== 'r') continue;
    const rings = raw.map(r => r.reduce((o, v, i) => (i % 2 ? o.at(-1).push(-(v - O.lat) * O.kz) : o.push([(v - O.lon) * O.kx]), o), []));
    const xs = rings[0].map(p => p[0]), zs = rings[0].map(p => p[1]), q = [];
    for (let j = Math.max(1, Math.ceil((Math.min(...zs) - z0) / cell)); j <= Math.min(nz - 2, (Math.max(...zs) - z0) / cell); j++)
      for (let i = Math.max(1, Math.ceil((Math.min(...xs) - x0) / cell)); i <= Math.min(nx - 2, (Math.max(...xs) - x0) / cell); i++)
        if (inside(x0 + i * cell, z0 + j * cell, rings)) q.push(j * nx + i);
    if (q.filter(k => cover[k] === BALLAST).length < 20) continue;
    const has = new Set(q);
    for (let ring = 0, edge = q; ring < 6; ring++) {
      const more = [];
      for (const k of edge) for (const m of [k - 1, k + 1, k - nx, k + nx]) if (track[m] && !has.has(m)) { has.add(m); more.push(m); }
      edge = more;
    }
    out.push([...has]);
  }
  return out;
}

/** Points of a road on the ground and its shoulder, and of everything else placed on its ground, which stays */
export function keptPoints() {
  const M = new Uint8Array(nx * nz), dir = path.join(PUB, 'chunks');
  for (const f of fs.readdirSync(dir).filter(f => /^c_-?\d+_-?\d+\.bin$/.test(f))) {
    const b = fs.readFileSync(path.join(dir, f));
    for (const { pts: p, w, flags } of decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).roads) for (let k = flags & RFLAG_BRIDGE ? p.length : 0; k + 3 < p.length; k += 2) {
      const r = w / 2 + PAD, dx = p[k + 2] - p[k], dz = p[k + 3] - p[k + 1], l = dx * dx + dz * dz || 1;
      const lim = (a, c, base, n) => [Math.max(0, Math.ceil((Math.min(a, c) - r - base) / cell)), Math.min(n - 1, Math.floor((Math.max(a, c) + r - base) / cell))];
      const [i0, i1] = lim(p[k], p[k + 2], x0, nx), [j0, j1] = lim(p[k + 1], p[k + 3], z0, nz);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const x = x0 + i * cell - p[k], z = z0 + j * cell - p[k + 1], t = Math.max(0, Math.min(1, (x * dx + z * dz) / l));
        if (Math.hypot(x - t * dx, z - t * dz) <= r) M[j * nx + i] = 1;
      }
    }
  }
  const point = (x, z, r = 0) => {
    for (let j = Math.ceil((z - r - cell / 2 - z0) / cell); j <= (z + r + cell / 2 - z0) / cell; j++) for (let i = Math.ceil((x - r - cell / 2 - x0) / cell); i <= (x + r + cell / 2 - x0) / cell; i++)
      if (i >= 0 && j >= 0 && i < nx && j < nz && (!r || Math.hypot(x0 + i * cell - x, z0 + j * cell - z) <= r)) M[j * nx + i] = 1;
  };
  // Placed props, the Han levee, station buildings modelled on their ground, underpasses below station houses
  const v = propTerrainVertices(ROOT), levee = path.join(os.tmpdir(), 'levee-protect.json');
  execFileSync(process.execPath, [path.join(ROOT, 'scripts/raise-han-levee.mjs'), `--protect-out=${levee}`], { stdio: 'ignore' });
  v.push(...JSON.parse(fs.readFileSync(levee, 'utf8')));
  for (let i = 0; i < v.length; i += 2) point(v[i], v[i + 1]);
  const meta = read('public/data/landmarks-meta.json').meta, size = new Map(meta.map(m => [m.id, m.r]));
  for (const m of [...meta, ...read('public/data/world-static.json').heroLandmarks]) if (Number.isFinite(m.lat)) point((m.lon - O.lon) * O.kx, (O.lat - m.lat) * O.kz, Math.max(60, Math.min(size.get(m.id) || 0, STATION)));
  for (const { P } of stationUnderpassItems(() => 0)) for (const [x, z] of P) point(x, z, 60);
  return M;
}

/** Share of ballast points inside the areas (kept points left out) that stand more than .3 m off the middle of their two neighbours, along either axis */
export function humps(H, cover, areas, kept) {
  let n = 0, off = 0;
  const free = k => cover[k] === BALLAST && !kept[k];
  for (const q of areas) for (const k of q) if (free(k)) for (const m of [1, nx]) if (free(k - m) && free(k + m)) { n++; if (Math.abs(H[k] - (H[k - m] + H[k + m]) / 2) > .3) off++; }
  return { n, share: off / n };
}

// Plane through the points around k, iterated so that points far off it lose weight. Returns its height at k.
function fit(H, member, k) {
  const ci = k % nx, cj = (k - ci) / nx, P = [];
  for (let j = Math.max(0, cj - REACH); j <= Math.min(nz - 1, cj + REACH); j++) for (let i = Math.max(0, ci - REACH); i <= Math.min(nx - 1, ci + REACH); i++) {
    const m = j * nx + i, x = i - ci, z = j - cj, d = (x * x + z * z) * cell * cell;
    if (member[m] && !Number.isNaN(H[m]) && d <= (REACH * cell) ** 2) P.push(x, z, H[m], Math.exp(-d / (2 * SIGMA * SIGMA)));
  }
  let a = 0, b = 0, c = H[k];
  for (let pass = 0; pass < 12; pass++) {
    let n = 1e-9, sx = 0, sz = 0, sh = 0, xx = 2, zz = 2, xz = 0, xh = 0, zh = 0;
    for (let i = 0; i < P.length; i += 4) {
      const x = P[i], z = P[i + 1], h = P[i + 2], w = P[i + 3] / (pass ? .15 + Math.abs(h - a * x - b * z - c) : 1);
      n += w; sx += w * x; sz += w * z; sh += w * h; xx += w * x * x; zz += w * z * z; xz += w * x * z; xh += w * x * h; zh += w * z * h;
    }
    const mx = sx / n, mz = sz / n, mh = sh / n, A = xx - n * mx * mx, B = xz - n * mx * mz, D = zz - n * mz * mz, E = xh - n * mx * mh, F = zh - n * mz * mh, det = A * D - B * B;
    a = (E * D - F * B) / det; b = (F * A - E * B) / det; c = mh - a * mx - b * mz;
  }
  return c;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const nearArg = process.argv.find(a => a.startsWith('--near='))?.slice(7).split(',').map(Number);
  const { H, cover } = readGround(), road = keptPoints(), areas = yardAreas(cover), show = u => `${(u.share * 100).toFixed(1)} % of ${u.n} track points stand over .3 m off their neighbours`;
  console.log(`[level-rail-yards] ${areas.length} areas, before: ${show(humps(H, cover, areas, road))}`);
  if (!process.argv.includes('--audit')) {
    const member = new Uint8Array(nx * nz), next = Float32Array.from(H), delta = new Float32Array(nx * nz), kept = { far: 0 };
    const reach = k => !nearArg || Math.hypot(x0 + (k % nx) * cell - (nearArg[1] - O.lon) * O.kx, z0 + Math.floor(k / nx) * cell + (nearArg[0] - O.lat) * O.kz) < nearArg[2];
    for (const q of areas) {
      for (const k of q) member[k] = 1;
      for (const k of q) if (!road[k] && !Number.isNaN(H[k]) && reach(k)) { const d = fit(H, member, k) - H[k]; if (Math.abs(d) > MAXD) kept.far++; else delta[k] = d; }
      for (const k of q) member[k] = 0;
    }
    const own = new Uint8Array(nx * nz); for (const q of areas) for (const k of q) own[k] = 1;
    let moved = 0, most = 0;
    for (let k = nx; k < nx * (nz - 1); k++) {
      let d = delta[k];
      if (!own[k] && !road[k]) { let s = 0; for (const m of [k - 1, k + 1, k - nx, k + nx]) if (own[m] && Math.abs(delta[m]) > Math.abs(s)) s = delta[m]; d = s / 2; }
      if (Math.abs(d) < .05 || Number.isNaN(H[k])) continue;
      next[k] = Math.round((H[k] + d) * 10) / 10; moved++; most = Math.max(most, Math.abs(d));
    }
    // Points of the city overview that held the old height follow
    const ovFile = path.join(PUB, man.terrain.overview), ov = fs.readFileSync(ovFile), oc = ov.readUInt16LE(6), ox = ov.readFloatLE(8), oz = ov.readFloatLE(12), on = ov.readUInt16LE(16), om = ov.readUInt16LE(18);
    for (let j = 0; j < om; j++) for (let i = 0; i < on; i++) {
      const gi = (ox + i * oc - x0) / cell, gj = (oz + j * oc - z0) / cell, k = gj * nx + gi, at = 20 + 2 * (j * on + i);
      if (Number.isInteger(gi) && Number.isInteger(gj) && gi >= 0 && gj >= 0 && gi < nx && gj < nz && next[k] !== H[k] && ov.readInt16LE(at) === Math.round(H[k] * 10)) ov.writeInt16LE(Math.round(next[k] * 10), at);
    }
    fs.writeFileSync(ovFile, ov);
    let files = 0, dirty = false;
    eachPoint((b, at, k) => { const v = Math.round(next[k] * 10); if (next[k] !== H[k] && b.readInt16LE(at) !== v) { b.writeInt16LE(v, at); dirty = true; } },
      (file, b) => { if (dirty) { fs.writeFileSync(file, b); files++; } dirty = false; });
    console.log(`[level-rail-yards] ${moved} points in ${files} tiles moved, at most ${most.toFixed(1)} m, ${kept.far} left (over ${MAXD} m off), after: ${show(humps(next, cover, areas, road))}, estimated`);
  }
}
