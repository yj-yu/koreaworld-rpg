// Run from the repository root with node tests/sharosu-101.mjs.
// Check the emitted mesh against the playable shop block and the planned
// signs, including the blade projecting immediately left of the round pane.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { Raycaster, Scene, Vector3 } from 'three';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { checkLocalGlb } from '../scripts/validate-assets.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
import { sharosu101Site } from '../scripts/gen-sharosu-101.mjs';
import '../scripts/lib/world-static.mjs';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { planChunkSigns } from '../src/signs.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const read = f => readFileSync(new URL('../public/' + f, import.meta.url));
const bin = key => Uint8Array.from(read('chunks/' + key + '.bin')).buffer;
const id = 'sharosu-101', path = 'models/heroes/' + id + '.glb';
const { x, z, dem, p, top } = sharosu101Site();
const { meta, farShapes } = JSON.parse(read('data/landmarks-meta.json'));
const rows = meta.filter(m => m.id === id || m.glb === path || m.name === '관악로14길 101');
assert.equal(rows.length, 1);
const [hero] = rows;
assert.equal(hero.gu, '관악구');
assert.ok(hero.inline && hero.approxDims && hero.approxFacade && !hero.far && !farShapes[id]);
assert.deepEqual(hero.coll, []);
assert.ok(!JSON.parse(read('data/world-static.json')).heroLandmarks.some(m => m.id === id));
assert.equal(JSON.parse(read('i18n/en.json'))[hero.name], '101 Gwanak-ro 14-gil');

const glb = read(path), stats = inspectGlb(glb);
// The retail generator packs the mesh for the landmark decoder. Validate
// every buffer view with the actual browser decoder as well as the budgets.
const file = new URL('../public/' + path, import.meta.url);
assert.deepEqual((await checkLocalGlb(glb, fileURLToPath(file), 'landmark')).errors, []);
assert.equal(stats.drawCalls, 1);
assert.equal(stats.materials, 1);
assert.ok(stats.tris <= 6000 && stats.bytes < 100 * 1024);
assert.deepEqual(stats.textures.map(t => [t.w, t.h]), [[512, 256]]);
const meshes = await landmarkMeshes(hero);
const [mesh] = meshes;
assert.equal(meshes.length, 1);
assert.equal(mesh.material.map.source, mesh.material.emissiveMap.source);
assert.equal(mesh.material.emissiveMap.channel, 1);
const restore = localLandmarkFiles();
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const coll = new ChunkCollider();
const manager = createLandmarkManager({ scene: new Scene(), coll });
restore();
const entry = manager.get(id);
assert.ok(Math.hypot(entry.x - x, entry.y - dem, entry.z - z) < .003);
assert.equal(entry.footprints.length, 0);

// Ask the real worker for the registered shop faces. The landmark should
// never replace the chunk's body or add another solid across the alley.
let result;
const worker = new URL('../src/chunk-worker.js', import.meta.url);
globalThis.self = { location: { href: worker.href }, postMessage: data => { result = data; } };
await import(worker.href);
async function send(data) {
  await self.onmessage({ data });
  assert.notEqual(result.type, 'error', result.message);
  return result;
}
await send({ type: 'init', overview: decodeTerrainOverview(bin('terrain_overview')),
  grid: JSON.parse(read('chunks/manifest.json')).grid, tables: WORKER_TABLES });
const baked = await send({ type: 'build', lod: 'near', buffer: bin('c_-4_19'), demBuf: bin('height_-2_9') });
coll.setChunk('-4,19', baked.coll);
const bodies = baked.coll.filter(b => b.pts && !b.in && pointInPoly(x, z, b.pts));
assert.equal(bodies.length, 1);
const [body] = bodies;
assert.deepEqual(Array.from(body.pts), p.flat());
assert.equal(coll.roofAt(x, z, Infinity), body.top);
assert.ok(Math.abs(body.top - dem - top) < .003);
const around = baked.coll.filter(b => b !== body && b.pts && !b.in &&
  b.x0 < x + 10 && b.x1 > x - 10 && b.z0 < z + 10 && b.z1 > z - 10);
const { position, uv, uv1 } = mesh.geometry.attributes;
const pos = new Vector3();
let headroom = Infinity;
for (let i = 0; i < position.count; i++) {
  pos.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
  assert.ok(Math.hypot(pos.x, pos.z) < hero.r && pos.y <= hero.h + .003);
  const a = x + pos.x, b = z + pos.z, y = dem + pos.y;
  headroom = Math.min(headroom, y - heightAt(a, b));
  assert.ok(!around.some(q => q.top >= y && pointInPoly(a, b, q.pts)), 'overlapping neighbour');
  assert.ok(uv.getX(i) < .5 && Math.abs(uv1.getX(i) - uv.getX(i) - .5) < .00003);
  assert.equal(uv.getY(i), uv1.getY(i));
}
assert.ok(headroom > 4, 'overhead clearance ' + headroom);

const ray = (o, d) => new Raycaster(o, d).intersectObject(mesh, false)[0];
const local = (a, h, b) => new Vector3(a - x, h, b - z);
// The ray ends at the shop plane. A hit on the opposite side of this
// irregular footprint is behind the shop and does not hide it.
const inward = (u, y, v, nx, nz) => new Raycaster(local(u + 2 * nx, y - dem, v + 2 * nz),
  new Vector3(-nx, 0, -nz), 0, 2.01).intersectObject(mesh, false)[0];
const fronts = baked.shop.pos;
let faces = 0;
for (let i = 0; i < fronts.length; i += 12) {
  const [a, h, b, c, , d] = fronts.subarray(i, i + 6);
  if (!p.some(([u, v], j) => Math.hypot(a - u, b - v, c - p[(j + 1) % p.length][0],
    d - p[(j + 1) % p.length][1]) < .01)) continue;
  const dx = c - a, dz = d - b, len = Math.hypot(dx, dz);
  faces++;
  for (const t of [.04, .25, .5, .75, .96]) for (const y of [h + 1, h + 2.4, fronts[i + 7] - .016]) {
    assert.ok(!inward(a + t * dx, y, b + t * dz, dz / len, -dx / len), 'shop face hidden');
  }
}
assert.equal(faces, 3);
let signCount;
for (const maxSigns of [400, 1200]) {
  const signs = planChunkSigns(JSON.parse(read('chunks/s_-4_19.json')),
    { blds: baked.coll, shop: baked.shop, pip: pointInPoly, heightAt, maxSigns })
    .filter(([f, t]) => pointInPoly(f[0] + t * f[8] - f[6] * .5, f[1] + t * f[9] - f[7] * .5, body.pts));
  const names = signs.map(s => s[8]);
  assert.ok(names.includes('큰형제곱창') && names.includes('플로래빗'));
  signCount = signs.length;
  if (maxSigns === 1200) assert.ok(names.includes('온고지신') && signs.some(row => row[6] === 5));
  for (const [f, t, width, , lo, hi, kind, , name] of signs) {
    const half = kind === 5 ? .09 : width;
    for (const q of [t - half, t, t + half]) for (const y of [lo, (hi + lo) / 2, hi]) {
      const hit = inward(f[0] + f[8] * q, y, f[1] + f[9] * q, f[6], f[7]);
      // On the vertical sign the inside of the projecting box is 12 cm
      // out. Its two brackets intentionally pass through to the old wall.
      if (kind === 5) assert.ok(hit && hit.distance > 1.885, 'blade hidden ' + name);
      else assert.ok(!hit, 'sign hidden ' + name);
    }
  }
}

// Read the PNG the client actually decodes. Verify one cool reflection,
// its warmer narrow band at night and the physical depth of the reveals.
const end = 20 + glb.readUInt32LE(12);
const gltf = JSON.parse(glb.toString('utf8', 20, end));
const view = gltf.bufferViews[gltf.images[0].bufferView];
const offset = end + 8 + (view.byteOffset ?? 0);
const { data, info } = await sharp(glb.subarray(offset, offset + view.byteLength)).removeAlpha()
  .raw().toBuffer({ resolveWithObject: true });
function colour(coord) {
  const k = info.channels * (Math.floor(coord.x * info.width) + info.width * Math.floor(coord.y * info.height));
  return Array.from(data.subarray(k, k + 3));
}
const [left, right] = [p[2], p[1]], w = Math.hypot(right[0] - left[0], right[1] - left[1]);
const tx = (right[0] - left[0]) / w, tz = (right[1] - left[1]) / w;
const at = (u, y, d) => local(left[0] + tx * u - tz * d, y, left[1] + tz * u + tx * d);
const cast = (u, y) => ray(at(u, y, 2), new Vector3(tz, 0, -tx));
const centre = cast(5.96, 5.35), lamp = cast(5.96, 5.85);
const day = colour(centre.uv), dark = colour(centre.uv1), glow = colour(lamp.uv1);
assert.ok(day[2] > day[0] + 36 && dark[2] < 55 && glow[0] > 190 && glow[2] < glow[0] * .64);
for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
  const rim = cast(5.96 + Math.cos(angle) * .99, 5.35 + Math.sin(angle) * .99);
  assert.ok(rim && centre.distance - rim.distance > .082, 'shallow round window');
}
assert.ok(cast(4.57, 8.05).distance > 2.1, 'arched light');
const down = new Vector3(0, -1, 0), up = new Vector3(0, 1, 0);
const roof = u => 10 - ray(at(u, 10, -1.6), down).distance;
assert.ok(roof(4.57) > roof(.2) + 1.4 && roof(4.57) > roof(w - .2) + 1.4);
for (const u of [-.19, w + .13]) assert.ok(ray(at(u, 5, -1.6), up), 'open underside of eaves');
console.log(id, stats.drawCalls, 'draw', stats.tris, 'triangles', stats.bytes, 'bytes',
  faces, 'shop faces', signCount, 'signs', headroom.toFixed(2), 'm headroom');
