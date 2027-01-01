#!/usr/bin/env node
/**
 * build-nurseries.mjs: where the neighbourhood nurseries and kindergartens of public/props-ext/nurseries.js stand.
 *   Input: data/social/overture-social-places.json, kind childcare (Overture Maps places, CDLA-Permissive-2.0, partly OpenStreetMap ODbL),
 *   the buildings and roads of public/chunks as the chunk worker builds them.
 *   A place is a real point of the map. Its building is the one the point lies in, or the nearest within NEAR m that fits: one to three storeys,
 *   70 to 1,300 m2, no shop front, no apartment block. A point in a tall block or among shops has none and is left out.
 *   Estimates (추정): which building it is where the point lies outside, the front wall, the size of the yard. The row says so with a 1.
 *   Names are not written: the board says 어린이집 or 유치원 only. Kindergartens that belong to a school stand in its grounds and are left out.
 *   Row: [x, z, ux, uz, W, D, kind, guess]: middle of the front at the foot of the wall, direction along the wall with the street on the side
 *   (uz, -ux), width of the front, depth of the yard (0: none), kind 0 nursery or 1 kindergarten, guess 1 if the building is an estimate.
 * Usage: node scripts/build-nurseries.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), file = p => path.join(ROOT, p), OUT = file('public/props-ext/nurseries-data.js');
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 }, NEAR = 32, STEP = .5;
const { WORKER_TABLES } = await import('../src/worker-tables.js'), { ROOF_PALETTE, decodeTerrainTile } = await import('../src/chunk-format.js'), { ChunkCollider } = await import('../src/streamer.js');
const { isBldg, pip } = await import('../public/props-ext/alley-life.js');

export async function world() {
  let last, up;
  const ready = new Promise(r => { up = r; }), fetched = globalThis.fetch, tiles = new Map(), coll = new ChunkCollider(), ground = new Map();
  globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') up(); } };
  globalThis.postMessage = (...a) => globalThis.self.postMessage(...a);
  globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
  await import('../src/chunk-worker.js');
  const send = globalThis.self.onmessage;
  send({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE } });
  await ready;
  globalThis.fetch = fetched;
  const load = (tx, tz) => {
    const k = tx + ',' + tz;
    if (tiles.has(k)) return tiles.get(k);
    let t = null;
    const p = file(`public/chunks/c_${tx}_${tz}.bin`);
    if (fs.existsSync(p)) {
      const b = fs.readFileSync(p);
      send({ data: { type: 'build', lod: 'near', buffer: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) } });
      if (last?.type !== 'built') throw new Error(k + ' ' + last?.message);
      t = { coll: last.coll, roads: last.roadSegs };
      coll.setChunk(k, last.coll); coll.setRoad(k, last.road, last.roadSegs);
    }
    tiles.set(k, t);
    return t;
  };
  const around = (x, z) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) load(Math.floor((x + i * 60) / 500), Math.floor((z + j * 60) / 500)); };
  const buildings = (x, z, r) => { const out = new Set(); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const b of load(Math.floor((x + i * r) / 500), Math.floor((z + j * r) / 500))?.coll || []) if (isBldg(b) && b.x1 > x - r && b.x0 < x + r && b.z1 > z - r && b.z0 < z + r) out.add(b); return [...out]; };
  const roads = (x, z, r) => { const out = []; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (Math.abs(i * j) < 2) for (const w of load(Math.floor(x / 500) + i, Math.floor(z / 500) + j)?.roads || []) if (w.c <= 7 && !w.bridge) for (let q = 1; q < w.pts.length; q++) { const [ax, az] = w.pts[q - 1], [bx, bz] = w.pts[q]; if (Math.min(ax, bx) < x + r && Math.max(ax, bx) > x - r && Math.min(az, bz) < z + r && Math.max(az, bz) > z - r) out.push([ax, az, bx, bz, w.w / 2, w.c]); } return out; };
  const H = (x, z) => {
    const tx = Math.floor(x / 1000), tz = Math.floor(z / 1000), k = tx + '_' + tz;
    if (!ground.has(k)) { const p = file(`public/chunks/height_${k}.bin`); let t = null; if (fs.existsSync(p)) { const b = fs.readFileSync(p); t = decodeTerrainTile(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); } ground.set(k, t); }
    const t = ground.get(k);
    if (!t) return 0;
    const a = (x - t.x0) / t.cell, b = (z - t.z0) / t.cell, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, h = (p, q) => t.heights[(j + q) * t.n + i + p];
    return (h(0, 0) * (1 - u) + h(1, 0) * u) * (1 - v) + (h(0, 1) * (1 - u) + h(1, 1) * u) * v;
  };
  return { around, buildings, roads, H, coll };
}
export const segD = (x, z, [ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };
export const area = P => { let a = 0; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) a += P[j * 2] * P[i * 2 + 1] - P[i * 2] * P[j * 2 + 1]; return a / 2; };

export function fits(b) {
  const A = Math.abs(area(b.pts)), h = b.top - (b.ridge ? b.ridge[4] : 0);
  return [0, 2, 4, 7].includes(b.k) && !b.tops && !b.gw && !b.pil && !b.open && !b.porch && A > 70 && A < 1300 && h > 3.2 && h < 12.5;
}
// Best front of a building: { x, z, ux, uz, W, D, score }
export function front(b, all, roads, coll, H) {
  const P = b.pts, n = P.length / 2, sg = area(P) < 0 ? -1 : 1;
  const built = (x, z) => all.some(o => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 && pip(x, z, o.pts));
  let best = null;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, L = Math.hypot(dx, dz);
    if (L < 6.4) continue;
    let ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux, x0 = ax, z0 = az;
    if (nx * uz - nz * ux < 0) { x0 = P[j * 2]; z0 = P[j * 2 + 1]; ux = -ux; uz = -uz; } // the street lies on the side (uz, -ux)
    // how deep the ground before the wall is free, every STEP m along it
    const m = Math.floor((L - 1.2) / STEP), depth = [];
    for (let k = 0; k <= m; k++) {
      const s = .6 + (L - 1.2 - m * STEP) / 2 + k * STEP;
      let d = .5;
      for (; d <= 7; d += STEP) {
        const x = x0 + ux * s + nx * d, z = z0 + uz * s + nz * d;
        if (built(x, z) || coll.kindAt(x, z) || roads.some(r => segD(x, z, r) < r[4] + .35)) break;
      }
      depth.push([s, d - STEP]);
    }
    const take = (lo, D) => {
      let from = -1, out = null;
      for (let k = 0; k <= depth.length; k++) {
        const ok = k < depth.length && depth[k][1] >= D + .3;
        if (ok && from < 0) from = k;
        if (!ok && from >= 0) { const w = depth[k - 1][0] - depth[from][0]; if (w >= lo && (!out || w > out[1])) out = [(depth[k - 1][0] + depth[from][0]) / 2, w]; from = -1; }
      }
      return out;
    };
    for (const D of [6, 5, 4.2, 3.4, 0]) {
      const t = take(D ? 7.2 : 5.6, D || 1.4);
      if (!t) continue;
      const W = Math.min(t[1], D ? 13 : 12), x = x0 + ux * t[0], z = z0 + uz * t[0];
      const hs = []; for (const a of [-.5, 0, .5]) for (const d of D ? [.3, D / 2, D] : [.3, 1.2]) hs.push(H(x + ux * W * a + nx * d, z + uz * W * a + nz * d));
      if (Math.max(...hs) - Math.min(...hs) > (D ? .7 : .5)) continue;
      // the way from the gate to the street
      const gx = x + nx * (D + .5), gz = z + nz * (D + .5);
      let far = 99, to = 0;
      for (const r of roads) { const e = segD(gx, gz, r) - r[4]; if (e < far) { far = e; to = (r[0] + r[2] - 2 * gx) * nx + (r[1] + r[3] - 2 * gz) * nz; } }
      if (far > 16) continue;
      const score = (D ? 4 + D * .4 : 0) + W * .15 - far * .35 + (to > 0 ? 1.5 : 0);
      if (!best || score > best.score) best = { x, z, ux, uz, W, D, score };
      break;
    }
  }
  return best;
}

if (process.argv[1] === import.meta.filename) {
  const rows = JSON.parse(fs.readFileSync(file('data/social/overture-social-places.json'), 'utf8')).rows, w = await world(), out = [], used = new Set(), why = {};
  const no = k => { why[k] = (why[k] || 0) + 1; };
  for (const [kind, name, lat, lon] of rows) {
    if (kind !== 'childcare' || !/(어린이집|유치원)$/.test(name)) continue;
    if (/병설|학교|반려|애견/.test(name)) { no('of a school or for pets'); continue; }
    const x = (lon - O.lon) * O.kx, z = -(lat - O.lat) * O.kz;
    w.around(x, z);
    const all = w.buildings(x, z, 90), list = all.map(b => { const inside = pip(x, z, b.pts); let d = 1e9; for (let i = 0, n = b.pts.length / 2, j = n - 1; i < n; j = i++) d = Math.min(d, segD(x, z, [b.pts[j * 2], b.pts[j * 2 + 1], b.pts[i * 2], b.pts[i * 2 + 1]])); return { b, d: inside ? 0 : d }; }).sort((p, q) => p.d - q.d);
    if (!list.length) { no('no building'); continue; }
    // in a flat of an apartment block a nursery has no front of its own. The estate's own nursery stands near by, though.
    if (!list[0].d && !fits(list[0].b) && list[0].b.k !== 1) { no('other building'); continue; }
    const roads = w.roads(x, z, 130);
    let hit = null;
    for (const { b, d } of list) {
      if (d > NEAR) break;
      const id = Math.round(b.x0 * 4) + ',' + Math.round(b.z0 * 4);
      if (used.has(id) || !fits(b)) continue;
      if (d > 12 && b.k === 2) continue; // somebody's home
      const f = front(b, all, roads, w.coll, w.H);
      if (f) { hit = { f, d }; used.add(id); break; }
    }
    if (!hit) { no('no room'); continue; }
    const { f, d } = hit, r = (v, p) => +v.toFixed(p);
    out.push([r(f.x, 2), r(f.z, 2), r(f.ux, 4), r(f.uz, 4), r(f.W, 1), f.D, /유치원$/.test(name) ? 1 : 0, d > 1.5 ? 1 : 0]);
  }
  out.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  fs.writeFileSync(OUT, `// Written by scripts/build-nurseries.mjs. Places: Overture Maps (CDLA-Permissive-2.0, partly OpenStreetMap ODbL). Front walls and yards are estimates (추정).\n// [x, z, ux, uz, width, yard depth or 0, 0 nursery 1 kindergarten, 1 building is a guess]\nexport const NURSERIES = [\n${out.map(r => '  ' + JSON.stringify(r).replaceAll(',', ', ') + ',').join('\n')}\n];\n`);
  console.log(out.length, 'fronts,', out.filter(r => r[5]).length, 'with a yard,', out.filter(r => r[7]).length, 'guessed buildings', why);
  process.exit(0);
}
