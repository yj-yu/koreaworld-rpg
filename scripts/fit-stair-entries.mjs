#!/usr/bin/env node
// Lines the villa stair entrances (bake slot 17, a brick tower two storeys high) up with the windows behind them. The placer puts them in the
//   middle of a wall, and there a house with an even number of windows has a pier: the tower cut both windows lengthwise and half windows stuck
//   out on its sides (Haebangchon, 2026-12). Each tower now moves along its wall, at most 2.6 m, and changes its size a little, until it covers
//   whole windows. The windows are those of the game: the chunk worker builds the tile and facade-relief.js names the openings.
//   Position and size are estimates, as before: the maps do not say where a house has its stairs.
// A tower on a wall with shop fronts goes: it stood in the middle of their boards and awnings (about 6 in 100, 2026-12). Such a house has its way
//   up inside, behind a door between the shops (stairOf in shop-frames.js).
// A convenience store (slot 18) goes where its wall has no shop front and looks onto trees or grass: bake-real-shops.mjs keeps such walls closed.
// A tower that cuts nothing stays as it is, so a second run changes nothing. Rerun after new chunks or after bake-props.mjs.
// Usage: node scripts/fit-stair-entries.mjs [--check] [--part i/n (print the changes only)]
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { fileURLToPath } from 'node:url';
import { decodeChunk, decodeTerrainOverview } from '../src/chunk-format.js';
import { wallFaces, faceWindows, FACE, CELL } from '../public/props-ext/facade-relief.js';
import { green } from './lib/green-walls.mjs';
import { shopFronts } from '../public/props-ext/shop-frames.js';

const SLOT = 17, STORE = 18, S = 500, ROOT = path.resolve(import.meta.dirname, '..'), CD = path.join(ROOT, 'public/chunks');
export const TOWER = { half: 1.7, top: 5.45, deep: 1.29, body: .44 }, REACH = 2.6, SX = [1, .95, .9, .85], SY = [1, 1.04, 1.08, 1.12, 1.16, 1.2, .96, .92];

// Area of the windows [s0, s1, y0, y1] that show in part: what the tower at s covers of each, or what it leaves over, the smaller of the two.
export const halfCovered = (windows, s, sx = 1, sy = 1) => {
  const h = TOWER.half * sx, top = TOWER.top * sy; let sum = 0;
  for (const [a, b, c, d] of windows) {
    const w = Math.min(b, s + h) - Math.max(a, s - h), t = Math.min(d, top) - c;
    if (w > .02 && t > .02) sum += Math.min(w * t, (b - a) * (d - c) - w * t);
  }
  return sum;
};
// Best place: [s, sx, sy]. ends: the wall from the present middle of the tower. fits(s): nothing else stands there.
export function place(windows, ends, sx0, sy0, fits = () => true) {
  const now = halfCovered(windows, 0, sx0, sy0);
  if (now < .12) return null;
  let best = null, cost = now * .7 - .05; // it has to be clearly better
  for (const sx of SX) for (const sy of SY) {
    const h = TOWER.half * sx, own = Math.abs(sx - 1) * 1.5 + Math.abs(sy - 1) * 1.2;
    for (let i = 0; i <= REACH * 20; i++) for (const s of i ? [i / 20, -i / 20] : [0]) {
      if (s < 0 && s - h < Math.min(ends[0], -TOWER.half) || s > 0 && s + h > Math.max(ends[1], TOWER.half)) continue;
      const c = halfCovered(windows, s, sx, sy) + own + i * .002;
      if (c < cost - 1e-6 && fits(s, h)) { cost = c; best = [s, sx, sy]; }
    }
  }
  return best;
}
// Does the tower of a row touch a shop front? fronts: shopFronts of its tile.
export const onShop = (fronts, [, x, , z, yaw, sx = 1]) => fronts.some(([X, Z, rx, rz, nx, nz, , , width, , , n]) => {
  const s = (x - X) * rx + (z - Z) * rz, d = (x - X) * nx + (z - Z) * nz, h = TOWER.half * sx - .1;
  return s > -h && s < width * n + h && Math.abs(d) < .6 && Math.sin(yaw) * nx + Math.cos(yaw) * nz > .9;
});
// The wall and windows round a row, in its own frame: s along the wall, heights from the foot of the row
export function wallAt(F, [, x, y, z, yaw]) {
  const nx = Math.sin(yaw), nz = Math.cos(yaw), windows = [], seen = new Set(), ends = [1e9, -1e9];
  const along = (X, Z) => (X - x) * nz - (Z - z) * nx, out = (X, Z) => (X - x) * nx + (Z - z) * nz;
  for (let o = 0; o < F.length; o += FACE) {
    if (Math.abs(F[o] - x) > 90 || Math.abs(F[o + 1] - z) > 90 || F[o + 12] * nx + F[o + 13] * nz < .9 || Math.abs(out(F[o], F[o + 1])) > .6 || Math.abs(out(F[o + 2], F[o + 3])) > .6) continue;
    const a = along(F[o], F[o + 1]), b = along(F[o + 2], F[o + 3]);
    if (Math.max(a, b) < -.3 || Math.min(a, b) > .3) continue;
    ends[0] = Math.min(ends[0], a, b); ends[1] = Math.max(ends[1], a, b);
    const cells = v => [...new Set([Math.floor((v - 6) / CELL), Math.floor((v + 6) / CELL)])];
    for (const cx of cells(x)) for (const cz of cells(z)) faceWindows(F, o, cx * CELL, cz * CELL, (X, Z, dx, dz, y0, y1) => {
      const p = along(X, Z), q = along(X + dx, Z + dz), key = p.toFixed(2) + ',' + y0.toFixed(2);
      if (y1 - y0 < .3 || Math.abs(q - p) < .2 || Math.min(p, q) > 6 || Math.max(p, q) < -6 || seen.has(key)) return; // thin ones are ledges and pipes
      seen.add(key); windows.push([Math.min(p, q), Math.max(p, q), y0 - y, y1 - y]);
    });
  }
  return ends[1] > ends[0] ? { windows, ends } : null;
}

async function changes([part, parts]) {
  const { heightAt } = await import('./bake-props.mjs');
  await import('./lib/world-static.mjs');
  const { nearBuilder } = await import('./lib/near-builder.mjs'), { haloRoadSegs } = await import('../src/streamer.js'), { loadWorkerData } = await import('../src/worker-init-data.js');
  const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  const man = JSON.parse(fs.readFileSync(path.join(CD, 'manifest.json'), 'utf8')), real = globalThis.fetch;
  globalThis.fetch = async u => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(path.join(ROOT, 'public', String(u).replace(/^\/+/, '')), 'utf8')) });
  const { bldgColors, treeClear, tables } = await loadWorkerData(p => p);
  globalThis.fetch = real;
  const build = await nearBuilder(man.grid, decodeTerrainOverview(ab(path.join(ROOT, 'public', man.terrain.overview))), { bldgColors, treeClear, ...(tables && { tables }), haloRoads: haloRoadSegs(man.mapRoads) });
  const all = JSON.parse(fs.readFileSync(path.join(CD, 'bake.json'), 'utf8')), at = (x, z) => Math.floor(x / S) + ',' + Math.floor(z / S), tiles = new Map(), others = new Map();
  for (const r of all) { const k = at(r[1], r[3]); if (r[0] === SLOT || r[0] === STORE) (tiles.get(k) || tiles.set(k, []).get(k)).push(r); (others.get(k) || others.set(k, []).get(k)).push(r); }
  // Under a model of its own a house has other walls than those of the chunk: its entrance was placed by hand.
  const data = f => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data', f), 'utf8')), { meta } = data('landmarks-meta.json'), spot = new Map([...data('world-static.json').heroLandmarks, ...meta].filter(m => m.lat).map(m => [m.id, m]));
  const models = meta.filter(m => m.glb && spot.has(m.id)).map(m => { const { lat, lon } = spot.get(m.id); return [(lon - man.origin.lon) * man.origin.kx, (man.origin.lat - lat) * man.origin.kz, Math.min(m.r || 20, 60) + 6]; });
  const out = [], count = { rows: 0, shop: 0, store: 0, wall: 0, cut: 0, moved: 0, whole: 0 };
  for (const [k, rows] of [...tiles].filter((e, i) => i % parts === part)) {
    const [tx, tz] = k.split(',').map(Number), file = path.join(CD, `c_${tx}_${tz}.bin`);
    if (!fs.existsSync(file)) continue;
    const dem = path.join(ROOT, 'public', man.terrain.template.replace('{tx}', Math.floor(tx / 2)).replace('{tz}', Math.floor(tz / 2)));
    const built = await build(k, ab(file), fs.existsSync(dem) ? ab(dem) : null, { roofParts: man.roofParts?.[k] }), it = wallFaces(built.wall, built.det);
    let v; do v = it.next(); while (!v.done);
    const F = v.value, { roads, buildings } = decodeChunk(ab(file)), near = [];
    for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) near.push(...others.get((tx + i) + ',' + (tz + j)) || []);
    const fronts = built.shop ? shopFronts(built.shop.pos, built.shop.norm, built.shop.uv, (tx + .5) * S, (tz + .5) * S, S) : [];
    for (const r of rows) {
      if (r[0] === STORE) {
        const [, x, , z, yaw] = r, X = Math.sin(yaw), Z = Math.cos(yaw);
        if (!onShop(fronts, r) && green((d, t) => [x + X * d + Z * (t - .5) * 8, z + Z * d - X * (t - .5) * 8])) { count.store++; out.push([JSON.stringify(r), null]); }
        continue;
      }
      count.rows++;
      if (onShop(fronts, r)) { count.shop++; out.push([JSON.stringify(r), null]); continue; }
      const w = wallAt(F, r); if (!w) continue;
      const [, x, y, z, yaw, sx = 1, sy = 1, sz = 1] = r, nx = Math.sin(yaw), nz = Math.cos(yaw), deep = TOWER.deep * sz;
      count.wall++;
      if (models.some(([a, b, m]) => Math.hypot(a - x, b - z) < m) || Object.keys(man.roofParts?.[k] || {}).some(i => { const p = buildings[i]?.pts || []; for (let j = 0; j < p.length; j += 2) if (Math.hypot(p[j] - x, p[j + 1] - z) < 40) return true; return false; })) continue;
      if (halfCovered(w.windows, 0, sx, sy) < .12) continue;
      count.cut++;
      const P = (s, o) => [x + s * nz + o * nx, z - s * nx + o * nz];
      // free edge to the roads in front of the tower
      const kerb = ([a, b]) => { let m = 9; for (const q of roads) for (let i = 2, p = q.pts; i < p.length; i += 2) { const X = p[i] - p[i - 2], Z = p[i + 1] - p[i - 1], L = X * X + Z * Z, t = L && Math.max(0, Math.min(1, ((a - p[i - 2]) * X + (b - p[i - 1]) * Z) / L)); m = Math.min(m, Math.hypot(a - p[i - 2] - t * X, b - p[i - 1] - t * Z) - q.w / 2); } return m; };
      const front = s => Math.min(kerb(P(s - 1.7, deep)), kerb(P(s + 1.7, deep))), was = front(0);
      const inside = ([a, b]) => buildings.some(({ pts: p }) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > b !== p[j + 1] > b && a < (p[j] - p[i]) * (b - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; });
      // the same height rule as the placer (street-props-place.mjs)
      const foot = s => { const h = [[-1.85, 0], [0, 0], [1.85, 0], [-1.85, 1.29], [0, 1.29], [1.85, 1.29]].map(([a, o]) => heightAt(...P(s + a, o))); return [Math.min(Math.max(...h), Math.min(...h) + .35), Math.abs(h[0] - h[2])]; };
      const f0 = foot(0)[0], by = near.filter(q => q !== r && Math.abs(q[1] - x) < 8 && Math.abs(q[3] - z) < 8), known = new Map();
      const fits = (s, h) => {
        const key = Math.round(s * 20); if (known.has(key)) return known.get(key);
        const [a, b] = P(s, 0), [f, tilt] = foot(s);
        const ok = Math.floor(a / 1000) === Math.floor(x / 1000) && Math.floor(b / 1000) === Math.floor(z / 1000) && at(a, b) === k && Math.abs(f - f0) < .6 && tilt <= 1
          && front(s) >= Math.min(.55, was - .05) && ![-h, 0, h].some(e => inside(P(s + e, deep + .5)) && !inside(P(e, deep + .5)))
          && !by.some(q => { const d = Math.hypot(q[1] - a, q[3] - b); return d < 2.8 && d < Math.hypot(q[1] - x, q[3] - z) - .05; });
        known.set(key, ok); return ok;
      };
      const best = place(w.windows, w.ends, sx, sy, fits); if (!best) continue;
      const [s, X, Y] = best, [a, b] = P(s, 0), n = (q, d) => +q.toFixed(d);
      count.moved++; if (halfCovered(w.windows, s, X, Y) < .12) count.whole++;
      out.push([JSON.stringify(r), [SLOT, n(a, 1), n(y + foot(s)[0] - f0, 1), n(b, 1), yaw, ...sz !== 1 ? [X, Y, sz] : Y !== 1 ? [X, Y] : X !== 1 ? [X] : []]]);
    }
  }
  return { out, count };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const i = process.argv.indexOf('--part');
  if (i > 0) { const r = JSON.stringify(await changes(process.argv[i + 1].split('/').map(Number))); await new Promise(done => process.stdout.write(r, done)); process.exit(0); }
  const n = Math.min(availableParallelism(), 8), parts = await Promise.all(Array.from({ length: n }, (_, p) => new Promise((ok, no) => execFile(process.execPath, [fileURLToPath(import.meta.url), '--part', p + '/' + n], { maxBuffer: 1 << 28 }, (e, o) => e ? no(e) : ok(JSON.parse(o.slice(o.indexOf('{"out"'))))))));
  const count = {}, to = new Map();
  for (const p of parts) { for (const k in p.count) count[k] = (count[k] || 0) + p.count[k]; for (const [a, b] of p.out) to.set(a, b); }
  console.log('[stair entries] ' + JSON.stringify(count));
  if (process.argv.includes('--check')) process.exit(count.moved > count.rows * .02 || count.shop > count.rows * .002 ? 1 : 0);
  if (to.size) for (const f of ['bake.json', ...JSON.parse(fs.readFileSync(path.join(CD, 'bake-tiles.json'), 'utf8')).map(k => `bake_${k}.json`)]) {
    const p = path.join(CD, f), old = JSON.parse(fs.readFileSync(p, 'utf8')); let hit = 0;
    const now = old.flatMap(r => {
      const key = (r[0] === SLOT || r[0] === STORE) && JSON.stringify(r);
      if (!key || !to.has(key)) return [r];
      hit++; return to.get(key) ? [to.get(key)] : [];
    });
    if (hit) fs.writeFileSync(p, JSON.stringify(now));
  }
}
