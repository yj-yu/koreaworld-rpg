// What a player sees, from the real road worker: ends of drawn carriageways (c <= 4) that meet nothing at their own
// height, and crossings where the upper road leaves too little room. The chunk rows alone miss ramps that the
// worker clips at a Han bridge.
// 실제 워커가 그린 도로에서 허공이나 강에서 끝나는 끝, 높이 차가 모자란 교차를 찾는다.
import fs from 'node:fs';
import { decodeTerrainOverview, decodeTerrainTile } from '../../src/chunk-format.js';
import { quadFlip, quadH } from '../../src/chunk-decode.js';
import { bridgeSurfaceAt, getWorkerBridges, inHanBridgeWaterCorridor } from '../../src/han-geo.js';
import { roadTiles } from './road-tiles.mjs';

const { abs, floor, hypot, max, min } = Math, CELL = 20;
const base = new URL('../../public/', import.meta.url);
const read = name => { const b = fs.readFileSync(new URL(name, base)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };

export async function drawnRoads(manifest, keys) {
  const build = await roadTiles(manifest, decodeTerrainOverview(read(manifest.terrain.overview)), getWorkerBridges());
  const roads = [];
  let n = 0;
  for (const key of keys) {
    const [tx, tz] = key.split(',').map(Number);
    if (++n % 200 === 0) process.stderr.write(`\r${n}/${keys.length}`);
    for (const s of (await build(tx, tz))?.roadSegs || []) if (s.c <= 4 && s.pts.length > 1)
      roads.push({ key, c: s.c, w: s.w, pts: s.pts.map(p => [p[0], p[1]]), ys: s.ys ? Array.from(s.ys) : null });
  }
  if (n >= 200) process.stderr.write('\n');
  return roads;
}

const tiles = new Map();
function ground(x, z) {
  const k = floor(x / 1000) + '_' + floor(z / 1000);
  if (!tiles.has(k)) tiles.set(k, fs.existsSync(new URL(`chunks/height_${k}.bin`, base)) ? decodeTerrainTile(read(`chunks/height_${k}.bin`), 1) : null);
  const t = tiles.get(k);
  if (!t) return [0, false];
  const fx = (x - t.x0) / t.cell, fz = (z - t.z0) / t.cell, i = floor(fx), j = floor(fz), n = t.n, o = j * n + i, H = t.heights;
  return [quadH(H[o], H[o + 1], H[o + n], H[o + n + 1], fx - i, fz - j, quadFlip(H, t.cover, o, n)), t.cover[Math.round(fz) * n + Math.round(fx)] === 3];
}

function index(roads) {
  const grid = new Map();
  roads.forEach((s, id) => {
    for (let i = 1; i < s.pts.length; i++) {
      const [a, b] = s.pts[i - 1], [c, d] = s.pts[i], p = s.w / 2 + 2;
      for (let u = floor((min(a, c) - p) / CELL); u <= floor((max(a, c) + p) / CELL); u++)
        for (let v = floor((min(b, d) - p) / CELL); v <= floor((max(b, d) + p) / CELL); v++) {
          const k = u * 1e5 + v;
          (grid.get(k) || grid.set(k, []).get(k)).push([id, i]);
        }
    }
  });
  return (x, z) => grid.get(floor(x / CELL) * 1e5 + floor(z / CELL)) || [];
}

// air: nothing under the end. water: it stops on the river or a stream. step: it meets a road at another height.
export function openEnds(roads, manifest) {
  const at = index(roads), out = [];
  roads.forEach((s, id) => {
    for (const end of [0, 1]) {
      const n = s.pts.length, [x, z] = s.pts[end ? n - 1 : 0], [px, pz] = s.pts[end ? n - 2 : 1], L = hypot(x - px, z - pz) || 1;
      // the packaged map itself ends here and the regional roads go on
      if ([[x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]].some(([a, b]) => !manifest.chunks[floor(a / 500) + ',' + floor(b / 500)])) continue;
      const [g, wet] = ground(x, z), y = s.ys ? s.ys[end ? n - 1 : 0] : g + .1;
      let gap = null;
      const meet = h => { gap = min(gap ?? Infinity, abs(h - y)); };
      for (const [ax, az] of [[x, z], [x + (x - px) / L * 1.5, z + (z - pz) / L * 1.5]]) {
        for (const [o, i] of at(ax, az)) {
          if (o === id && abs(i - (end ? n - 1 : 1)) < 6) continue;
          const r = roads[o], [a, b] = r.pts[i - 1], [c, d] = r.pts[i], dx = c - a, dz = d - b;
          const t = max(0, min(1, ((ax - a) * dx + (az - b) * dz) / (dx * dx + dz * dz || 1)));
          if (hypot(ax - a - dx * t, az - b - dz * t) <= r.w / 2 + 1) meet(r.ys ? r.ys[i - 1] + (r.ys[i] - r.ys[i - 1]) * t : g + .1);
        }
        const h = bridgeSurfaceAt(ax, az, 1);
        if (h != null) meet(h);
      }
      const air = y - g, clipped = inHanBridgeWaterCorridor(x, z, 30);
      if (gap != null && gap <= .6 || air < .8 && !clipped && (gap != null || !wet)) continue;
      out.push({ kind: gap != null ? 'step' : air < .8 ? 'water' : 'air', x, z, c: s.c, w: s.w, chunk: s.key, air: +air.toFixed(1), step: gap == null ? null : +gap.toFixed(1) });
    }
  });
  return out.sort((a, b) => (b.step ?? b.air) - (a.step ?? a.air));
}

// Two roads that cross in plan with less than `room` metres between their surfaces, away from their own ends.
export function tightCrossings(roads, room = 3.2) {
  const at = index(roads), out = [], seen = new Set();
  roads.forEach((s, id) => {
    if (!s.ys) return;
    const near = (r, x, z) => min(hypot(r.pts[0][0] - x, r.pts[0][1] - z), hypot(r.pts.at(-1)[0] - x, r.pts.at(-1)[1] - z));
    for (let i = 1; i < s.pts.length; i++) {
      const [a, b] = s.pts[i - 1], [c, d] = s.pts[i], list = new Set([...at(a, b), ...at(c, d), ...at((a + c) / 2, (b + d) / 2)]);
      for (const [o, j] of list) {
        const r = roads[o];
        if (o === id || r.ys && o < id) continue;
        const [A, B] = r.pts[j - 1], [C, D] = r.pts[j], q = (c - a) * (D - B) - (d - b) * (C - A);
        if (!q || abs(q) < .3 * hypot(c - a, d - b) * hypot(C - A, D - B)) continue;
        const t = ((A - a) * (D - B) - (B - b) * (C - A)) / q, u = ((A - a) * (d - b) - (B - b) * (c - a)) / q;
        if (t < 0 || t >= 1 || u < 0 || u >= 1) continue;
        const x = a + t * (c - a), z = b + t * (d - b), k = id + ',' + o + ',' + i;
        if (seen.has(k)) continue;
        seen.add(k);
        const gap = abs(s.ys[i - 1] + t * (s.ys[i] - s.ys[i - 1]) - (r.ys ? r.ys[j - 1] + u * (r.ys[j] - r.ys[j - 1]) : ground(x, z)[0] + .1));
        if (gap >= room || gap < .8 && min(near(s, x, z), near(r, x, z)) < 25) continue;
        out.push({ kind: 'tight', x, z, c: s.c, over: r.c, room: +gap.toFixed(1), chunk: s.key });
      }
    }
  });
  return out.sort((a, b) => a.room - b.room);
}
