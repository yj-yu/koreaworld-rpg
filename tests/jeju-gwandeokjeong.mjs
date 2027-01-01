// 제주 관덕정. KHS 표식, 광장 방향과 지붕 크기 근거는 audit/regional-landmarks/jeju-gwandeokjeong.md.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { decodeChunk, CHUNK_SIZE } from '../src/chunk-decode.js';
import { setSeoulHeroLandmarks } from '../src/districts.js';

const json = file => JSON.parse(fs.readFileSync('public/' + file, 'utf8'));
const id = 'jeju-gwandeokjeong', world = json('data/world-static.json');
const hero = world.heroLandmarks.find(h => h.id === id), asset = json('data/landmarks-meta.json').meta.find(e => e.id === id);
assert.ok(hero.kr && hero.est && asset.approxDims && !asset.far);
assert.equal(hero.gu, '제주 제주시');
assert.equal(world.landmarkDemY[id], 11);
assert.ok(json('data/landmark-tree-clear.json').circles.some(([lat, lon, r]) => lat === hero.lat && lon === hero.lon && r >= asset.r));
const glb = fs.readFileSync('public/' + asset.glb);
const doc = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
const draws = doc.meshes.flatMap(m => m.primitives);
assert.equal(draws.length, 1);
const pos = doc.accessors[draws[0].attributes.POSITION], { scale, translation } = doc.nodes[0];
const size = pos.max.map((v, i) => (v - pos.min[i]) * scale[i]);
assert.ok(Math.abs(size[1] - hero.h) < .01 && Math.hypot(size[0], size[2]) / 2 <= asset.r);
assert.ok(Math.abs(180 - asset.ry * 180 / Math.PI - 98) < 1);
const manifest = json('chunks/manifest.json'), O = manifest.origin;
const x = (hero.lon - O.lon) * O.kx, z = (O.lat - hero.lat) * O.kz;
assert.ok(Math.hypot((hero.lon - 126.521489) * O.kx, (hero.lat - 33.513361) * O.kz) < 3);
// Terrarium z14 (14_13950_6571) at the plinth corners, not the overhanging roof.
// Keep the stone footing seated while preserving the top of the 0.91 m podium.
const base = world.landmarkDemY[id] + asset.yOff;
for (const y of [11, 10.90, 10.52, 10.78]) assert.ok(base <= y && base + .91 > y);
const original = globalThis.fetch;
globalThis.fetch = async url => {
  const file = 'public/' + url;
  return /^(korea|data)\//.test(url) && fs.existsSync(file)
    ? new Response(fs.readFileSync(file)) : new Response(null, { status: 404 });
};
async function load(list) {
  setSeoulHeroLandmarks(list);
  const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p, seoulOv: null, seoulTilesByNum: new Map() });
  await kr.readyP;
  return decodeChunk((await kr.buildChunk(Math.floor(x / CHUNK_SIZE), Math.floor(z / CHUNK_SIZE))).raw);
}
try {
  const before = await load(world.heroLandmarks.filter(h => h.id !== id)), after = await load(world.heroLandmarks);
  const removed = before.buildings.filter(b => !after.buildings.some(q => q.pts[0] === b.pts[0] && q.pts[1] === b.pts[1]));
  assert.equal(removed.length, 1, 'remove only the stock roof at the site');
  const P = removed[0].pts;
  assert.equal(P.length, 8);
  for (const i of [0,1]) assert.ok(Math.abs((P[i]+P[i+2]+P[i+4]+P[i+6])/4 - [x,z][i]) < .15);
  // Sweep the whole road line in model space at 25 cm intervals, including extrema.
  const c = Math.cos(asset.ry), s = Math.sin(asset.ry);
  let gap = Infinity;
  for (const { pts, w } of after.roads) for (let j=2; j<pts.length; j+=2) {
    const dx=pts[j]-pts[j-2], dz=pts[j+1]-pts[j-1], n=Math.max(1,Math.ceil(Math.hypot(dx,dz)*4));
    for (let k=0; k<=n; k++) {
      const u=pts[j-2]+dx*k/n-x, v=pts[j-1]+dz*k/n-z;
      const a=u*c-v*s-translation[0], b=u*s+v*c-translation[2];
      gap=Math.min(gap, Math.hypot(Math.max(0,-a,a-size[0]),Math.max(0,-b,b-size[2])) - w/2);
    }
  }
  assert.ok(Number.isFinite(gap) && gap > 2, 'keep eaves clear of roads');
  console.log('[PASS] Jeju Gwandeokjeong: one stock building replaced, roof to road edge', gap.toFixed(2), 'm');
} finally {
  globalThis.fetch = original;
  setSeoulHeroLandmarks(world.heroLandmarks);
}
