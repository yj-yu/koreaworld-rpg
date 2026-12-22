// Small fittings (scripts/gen-small-fittings.mjs, scripts/place-small-fittings.mjs): each one stands with the thing it belongs to on the
// world the game really builds, and its three versions share one size within the prop budget of design-principle/static-assets.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../scripts/lib/world-static.mjs';
import { nearWorld } from '../scripts/lib/near-world.mjs';
import { PLACED, REMOVED, PARTNER } from '../scripts/lib/small-fittings.mjs';
import { PROPS, LIMIT, LEVELS, NO_HI } from '../scripts/gen-small-fittings.mjs';
import { parseGlbGeometries } from '../src/glb-lite.js';
import { pip, segD } from '../src/street-props.js';
import { decodeTerrainTile, TERRAIN_TILE_SIZE } from '../src/chunk-format.js';

const json = f => JSON.parse(fs.readFileSync(f, 'utf8')), ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const meta = json('public/data/rooftop-props-meta.json'), sites = json('public/data/seoul-community-props.json'), slot = k => 43 + meta.ck.indexOf(k);

// ── models ──
for (const k of Object.keys(PROPS)) {
  assert.ok(!REMOVED.includes(k), `${k} has a model but no place`);
  let std; const size = {};
  for (const [suffix, L] of [...LEVELS].sort((a, b) => (a[1] !== 1) - (b[1] !== 1))) {
    const f = `public/models/${meta.files[slot(k)]}${suffix}.glb`; if (L === 2 && NO_HI.has(k)) { assert.ok(!fs.existsSync(f)); continue; }
    const geos = Object.values(parseGlbGeometries(ab(f))); assert.equal(geos.length, 1, f); const g = geos[0]; g.computeBoundingBox();
    const n = g.index.count / 3; size[L] = n; assert.ok(n <= LIMIT(k)[L], `${f}: ${n} triangles, limit ${LIMIT(k)[L]}`);
    if (L === 1) std = g.boundingBox;
    else for (const s of ['min', 'max']) for (const a of ['x', 'y', 'z']) assert.ok(Math.abs(g.boundingBox[s][a] - std[s][a]) < .1, `${f}: ${s}.${a} differs from the standard version by ${(g.boundingBox[s][a] - std[s][a]).toFixed(3)} m`);
  }
  assert.ok(size[0] < size[1] && (NO_HI.has(k) || size[1] < size[2]), `${k}: versions must grow, ${JSON.stringify(size)}`);
}

// ── places ──
for (const s of sites) for (const k of REMOVED) assert.ok(!s[k]?.length, `${s.id}: ${k} is back on open ground`);
const W = await nearWorld(), { lat, lon, kx, kz } = W.manifest.origin, all = {};
for (const s of sites) for (const k of PLACED) for (const e of s[k] || []) (all[k] ||= []).push({ site: s.id, x: (e[1] - lon) * kx, z: (lat - e[0]) * kz, yaw: e[2], o: e[3] || 0 });
for (const k of PLACED) assert.ok(all[k]?.length >= 10, `${k}: ${all[k]?.length} places`);
const tiles = new Map(), heightAt = (x, z) => {
  const tx = Math.floor(x / TERRAIN_TILE_SIZE), tz = Math.floor(z / TERRAIN_TILE_SIZE), id = tx + '_' + tz;
  if (!tiles.has(id)) tiles.set(id, decodeTerrainTile(ab(`public/chunks/height_${id}.bin`)));
  const { heights: H, n, x0, z0, cell } = tiles.get(id), fx = Math.min((x - x0) / cell, n - 1.0001), fz = Math.min((z - z0) / cell, n - 1.0001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, a = H[j * n + i], b = H[j * n + i + 1], c = H[(j + 1) * n + i], d = H[(j + 1) * n + i + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
};
const yOf = (k, p) => { const r = meta.cr[slot(k) - 38], c = Math.cos(p.yaw) * r, s = Math.sin(p.yaw) * r; return Math.min(heightAt(p.x, p.z), heightAt(p.x + c, p.z - s), heightAt(p.x - c, p.z + s)) - .015 + p.o; };
for (const k of PLACED) for (const p of all[k]) p.y = yOf(k, p);
const edge = (x, z, P) => { let m = 1e9; for (let i = 0; i < P.length; i += 2) m = Math.min(m, segD(x, z, P[i], P[i + 1], P[(i + 2) % P.length], P[(i + 3) % P.length])); return m; };
const walls = async p => (await W.around(p.x, p.z)).flatMap(c => c.coll).filter(b => !b.bx && !b.tank && !b.in && !b.ledge && b.pts?.length >= 6);
const ground = p => Math.max(heightAt(p.x, p.z), W.coll.roadAt(p.x, p.z, Infinity, 0));
const near = (list, p, r) => list.filter(q => Math.hypot(q.x - p.x, q.z - p.z) < r);

for (const p of all.S2) { // one unbroken rain line from the roof to the ground
  const b = (await walls(p)).find(b => edge(p.x, p.z, b.pts) < .05), at = `${p.site} rain line at ${p.x.toFixed(1)},${p.z.toFixed(1)}`; assert.ok(b, `${at}: no wall`);
  assert.ok(Math.abs(b.top - p.y - .2) < .02, `${at}: outlet ${(b.top - p.y).toFixed(2)} m under the roof`);
  const hop = near(all.A, p, .05), pipes = near(all.F, p, .05).map(q => q.y).sort((a, c) => a - c), shoe = near(all.S8, p, .05), block = near(all.Z, p, .1);
  assert.deepEqual([hop.length, shoe.length, block.length], [1, 1, 1], at);
  const span = [[shoe[0].y, shoe[0].y + .2], ...pipes.map(y => [y + .12, y + 2.5]), [hop[0].y, p.y]];
  for (let i = 1; i < span.length; i++) assert.ok(span[i][0] <= span[i - 1][1] + .005, `${at}: gap of ${(span[i][0] - span[i - 1][1]).toFixed(2)} m between parts ${i - 1} and ${i}`);
  assert.ok(Math.abs(shoe[0].y - ground(p)) < .15 && Math.abs(block[0].y - ground(p)) < .1, `${at}: foot off the ground`);
}
assert.equal(all.A.length, all.S2.length); assert.equal(all.S8.length, all.S2.length); for (const p of [...all.F, ...all.G8, ...all.Z]) assert.ok(near(all.S2, p, .1).length, `${p.site}: loose rain pipe part`);
for (const k of ['H9', 'T9', 'G9', 'R8', 'L8']) for (const p of all[k]) { // on a flat roof, whole footprint
  const b = (await walls(p)).find(b => pip(p.x, p.z, b.pts) && Math.abs(b.top - p.y) < .02); assert.ok(b && !b.ridge && !b.gw, `${p.site}: ${k} is not on a flat roof`);
  for (const [cx, cz, hx, hz] of meta.obstacles[slot(k)]) for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const u = cx + i * hx, v = cz + j * hz; assert.ok(pip(p.x + u * Math.cos(p.yaw) + v * Math.sin(p.yaw), p.z - u * Math.sin(p.yaw) + v * Math.cos(p.yaw), b.pts), `${p.site}: ${k} hangs over the roof edge`); }
}
const bake = new Map(), rows = (p, s, r) => { const out = []; for (let i = Math.floor((p.x - r) / 1e3); i <= Math.floor((p.x + r) / 1e3); i++) for (let j = Math.floor((p.z - r) / 1e3); j <= Math.floor((p.z + r) / 1e3); j++) { const f = `public/chunks/bake_${i}_${j}.json`; if (!bake.has(f)) bake.set(f, fs.existsSync(f) ? json(f) : []); out.push(...bake.get(f).filter(q => q[0] === s && Math.hypot(q[1] - p.x, q[3] - p.z) < r)); } return out; };
for (const k of ['z', 'M7']) for (const p of all[k]) { assert.equal(rows(p, PARTNER[k], 1.1).length >= 1, true, `${p.site}: ${k} has no partner`); assert.notEqual((await W.around(p.x, p.z, 5), W.coll.kindAt(p.x, p.z)), 1, `${p.site}: ${k} is on the carriageway`); assert.ok(Math.abs(p.y - ground(p)) < .3, `${p.site}: ${k} is ${(p.y - ground(p)).toFixed(2)} m off the ground`); }
for (const k of ['W', 'C8', 'P']) for (const p of all[k]) {
  const ok = rows(p, 149, 13).some(([, x, y, z, yaw, sx = 1, , sz = 1]) => { const dx = p.x - x, dz = p.z - z, u = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / sx, v = Math.abs((dx * Math.sin(yaw) + dz * Math.cos(yaw)) / sz); return Math.abs(u) < 9.9 && (k === 'P' ? v > 3 && v < 4 : v > 6.5 && v < 7.7) && Math.abs(p.y - y - .05) < .01; });
  assert.ok(ok, `${p.site}: ${k} is not in a parking bay`);
}
for (const p of all.T6) assert.ok((await W.around(p.x, p.z, 5)).flatMap(c => c.trunks).some(t => Math.hypot(t.x - p.x, t.z - p.z) < .05), `${p.site}: tree stakes without a tree`);
console.log('[PASS] small fittings', Object.keys(PROPS).length, 'models,', PLACED.map(k => `${k}=${all[k].length}`).join(' '));
