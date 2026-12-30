// The surveyed street trees as the game plants them: real roads and buildings of provincial towns, the real placer, the tiles that ship.
// Run: node tests/regional-street-tree-places.mjs
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { TERRAIN_TILE_SIZE, decodeTerrainTile } from '../src/chunk-decode.js';
import { decodeChunk } from '../src/chunk-format.js';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { BV_SP, placeBoulevardTrees } from '../src/props/sidewalk-props-placement.js';
import { hash, pip } from '../src/street-props.js';
import { make } from '../public/props/regional-trees.js';
import { createSurvey } from '../public/props/regional-trees/around.js';
import { parseStreetTrees } from '../src/street-trees.js';
import { inPoly, segD, xz } from '../scripts/lib/korea-cells.mjs';
import { unpackSquares } from '../scripts/lib/regional-trees/reduced.mjs';

const buffer = f => { const b = readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const manifest = JSON.parse(readFileSync('public/chunks/manifest.json')), before = globalThis.fetch;
globalThis.fetch = async url => {
  const f = 'public/' + String(url).split('?')[0];
  return existsSync(f) ? { ok: true, status: 200, arrayBuffer: async () => buffer(f), json: async () => JSON.parse(readFileSync(f)) } : { ok: false, status: 404 };
};
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const RT = make({ hash }), at = v => Math.floor(v / 500);
const read = async f => f.endsWith('.json') ? JSON.parse(readFileSync('public/data/regional-street-trees/' + f)) : buffer('public/data/regional-street-trees/' + f);

// the ground of the national terrain tiles: height between four posts, cover of the nearest
async function terrain(x0, z0, x1, z1) {
  const tiles = new Map(), n = v => Math.floor(v / TERRAIN_TILE_SIZE);
  for (let a = n(x0); a <= n(x1); a++) for (let b = n(z0); b <= n(z1); b++) { const raw = await kr.buildTerrain(a, b); if (raw) tiles.set(a + ',' + b, decodeTerrainTile(raw)); }
  const tile = (x, z) => tiles.get(n(x) + ',' + n(z));
  return {
    heightAt(x, z) {
      const t = tile(x, z); if (!t) return 0;
      const u = (x - t.x0) / t.cell, v = (z - t.z0) / t.cell, i = Math.floor(u), j = Math.floor(v), h = (a, b) => t.heights[b * t.n + a];
      return (h(i, j) * (1 - u + i) + h(i + 1, j) * (u - i)) * (1 - v + j) + (h(i, j + 1) * (1 - u + i) + h(i + 1, j + 1) * (u - i)) * (v - j);
    },
    coverAt(x, z) { const t = tile(x, z); return t ? t.cover[Math.round((z - t.z0) / t.cell) * t.n + Math.round((x - t.x0) / t.cell)] : 0; },
  };
}
// what the streamer hands to the placer (src/streamer.js bvArgs)
async function ground(lat, lon, R = 360) {
  const [cx, cz] = xz(lon, lat), roads = [], blds = [], count = new Map();
  for (let tx = at(cx - R - 60); tx <= at(cx + R + 60); tx++) for (let tz = at(cz - R - 60); tz <= at(cz + R + 60); tz++) {
    const d = decodeChunk(manifest.chunks[tx + ',' + tz] ? buffer(`public/chunks/c_${tx}_${tz}.bin`) : (await kr.buildChunk(tx, tz)).raw);
    for (const r of d.roads) roads.push({ c: r.c, w: r.w, o: r.flags >> 1 & 1, bridge: !!(r.flags & 1), pts: Array.from({ length: r.pts.length / 2 }, (_, k) => [r.pts[k * 2], r.pts[k * 2 + 1]]) });
    for (const { pts } of d.buildings) { const X = pts.filter((_, i) => i % 2 === 0), Z = pts.filter((_, i) => i % 2); blds.push({ pts, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z) }); }
    count.set(tx + ',' + tz, d.buildings.length);
  }
  return { roads, blds, cx, cz, R, ...await terrain(cx - R - 60, cz - R - 60, cx + R + 60, cz + R + 60), pointInPoly: pip, realTrees: { at: (x, z) => count.get(at(x) + ',' + at(z)) > 25 ? -1 : 0 } };
}
const surveyed = ['forest', 'daegu'].flatMap(id => unpackSquares(readFileSync(`data/regional-street-trees/${id}.bin`)));

// k: the species most of the road has in the survey. bare: a road that had few estimated trees or none, for want of buildings
const SITES = [
  { id: 'Yeosu Sandan 1-ro', at: [34.83934, 127.65647], k: 2, share: .9, bare: true },          // metasequoia
  { id: 'Sicheong-ro, Cheonan', at: [36.81615, 127.11419], k: 2, share: .7, bare: true },       // metasequoia
  { id: 'Dosin-gobok-ro, Sejong', at: [36.600967, 127.259476], k: 4, share: .8, bare: true },   // cherry
  { id: 'Jebang-ro, Yangsan', at: [35.30185, 129.01529], k: 2, share: .9 },                     // metasequoia
  { id: 'Cheongchun-ro, Yanggu', at: [38.09866, 127.98964], k: 2, share: .4 },                  // pine, then cherry
  { id: 'Dangsan-ro, Daegu', at: [35.878212, 128.546998], k: 3, share: .3 },                    // plane
];
const lines = [];
for (const s of SITES) {
  const args = await ground(...s.at), survey = createSurvey({ read }), ctx = { manifest, regions: kr.regions, macroCoverAt: kr.macroCoverAt, survey };
  survey.follow(args.cx, args.cz);
  for (let i = 0; i < 50 && !survey.held().length; i++) await new Promise(r => setTimeout(r));
  const now = RT.wrap(placeBoulevardTrees, ctx)(args).filter(t => !t.campus), old = RT.wrap(placeBoulevardTrees, { ...ctx, survey: null })(args).filter(t => !t.campus);
  const real = now.filter(t => !t.e), of = k => real.filter(t => t.k === k).length;
  assert.ok(real.length >= 20, `${s.id}: ${real.length} surveyed trees`);
  assert.ok(of(s.k) >= real.length * s.share, `${s.id}: species ${[0, 1, 2, 3, 4].map(of)}`);
  assert.ok(now.length <= 700);
  // every surveyed tree has a tree of its species in the survey close by, and every other one is still marked as an estimate
  const near = surveyed.filter(q => Math.abs(q.x - args.cx) < 420 && Math.abs(q.z - args.cz) < 420);
  const same = real.filter(t => near.some(q => q.code === t.k + 1 && Math.hypot(q.x - t.x, q.z - t.z) < 40)).length;
  assert.ok(same >= real.length * .97, `${s.id}: ${same} of ${real.length} agree with the survey`);
  assert.ok(real.every(t => !!t.soil === (args.realTrees.at(t.x, t.z) === 0)), `${s.id}: iron grates in town only`);
  if (s.bare) assert.ok(old.length < real.length, `${s.id}: had ${old.length} trees and has ${real.length}`);
  // off the carriageways and out of the buildings, by the placer's own margins
  for (const t of now) {
    for (const r of args.roads) if (r.c <= 5) for (let i = 1; i < r.pts.length; i++) assert.ok(segD(t.x, t.z, ...r.pts[i - 1], ...r.pts[i]) >= r.w / 2 + .69, `${s.id}: on a road`);
    for (const b of args.blds) if (t.x > b.x0 && t.x < b.x1 && t.z > b.z0 && t.z < b.z1) assert.ok(!inPoly(t.x, t.z, b.pts), `${s.id}: in a building`);
    assert.ok(!real.some(q => q !== t && Math.hypot(q.x - t.x, q.z - t.z) < Math.min(...BV_SP.slice(1)) / 2), `${s.id}: two trees in one place`);
  }
  lines.push(`${s.id} ${old.length} -> ${now.length} trees, ${real.length} surveyed (ginkgo, broadleaf, conifer, plane, cherry: ${[0, 1, 2, 3, 4].map(of)})`);
  survey.dispose();
}

// Seoul: same trees with the survey as without it, by its own grid
{
  const args = await ground(37.5172, 127.0473), grid = parseStreetTrees(buffer('public/data/seoul-street-trees.bin'));
  args.realTrees = grid;
  const survey = createSurvey({ read }), ctx = { manifest, regions: kr.regions, macroCoverAt: kr.macroCoverAt, survey };
  survey.follow(args.cx, args.cz); await new Promise(r => setTimeout(r, 20));
  const plain = placeBoulevardTrees(args);
  assert.ok(plain.length > 50);
  assert.deepEqual(RT.wrap(placeBoulevardTrees, ctx)(args), plain);
  lines.push(`Seoul unchanged (${plain.length} trees)`);
}
globalThis.fetch = before;
console.log('[PASS] regional-street-tree-places | ' + lines.join(' | '));
