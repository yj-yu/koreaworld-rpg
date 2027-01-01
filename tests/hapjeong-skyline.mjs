// Exercise Hapjeong as a real streamed road block with podiums and upper
// volumes. A full-height old slab can hide these homes even with correct GLBs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { Box3, Frustum, Matrix4, PerspectiveCamera, Raycaster, Scene, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { decodeChunk, decodeHLOD, decodeTerrainOverview } from '../src/chunk-format.js';
import { WORKER_TABLES } from '../src/worker-tables.js';
import '../scripts/lib/world-static.mjs';

const read = path => readFileSync('public/' + path);
const json = path => JSON.parse(read(path + '.json'));
const file = name => new Uint8Array(read('chunks/' + name + '.bin')).buffer;
const { namedBuildings, chunks } = json('chunks/manifest');
const world = json('data/world-static');
const models = json('data/landmarks-meta');
const bytes = file('c_-12_3');
const { buildings } = decodeChunk(bytes);
const skyline = decodeHLOD(file('hlod'));
const hash = createHash('sha256').update(new Uint8Array(bytes)).digest('hex');
assert.equal(json('data/arch-map/index').chunks['c_-12_3.bin'].chunkSha256, hash);
assert.equal(read('data/arch-inst/-12_3.bin').toString('hex', 16, 48), hash);
assert.equal(chunks['-12,3'].maxH, Math.round(Math.max(...buildings.map(b => b.h))));
const coll = new ChunkCollider();
const workerUrl = new URL('../src/chunk-worker.js', import.meta.url);
let response;
globalThis.self = { postMessage: msg => { response = msg; }, location: { href: workerUrl.href } };
await import(workerUrl.href);
const send = data => self.onmessage({ data });
send({ type: 'init', tables: WORKER_TABLES, overview: decodeTerrainOverview(file('terrain_overview')) });
send({ type: 'build', buffer: bytes, lod: 'near', demBuf: file('height_-6_1'),
  extraDemBufs: [file('height_-7_1'), file('height_-6_2'), file('height_-7_2')] });
assert.equal(response.type, 'built', response.message);
coll.setChunk('-12,3', response.coll);
coll.setRoad('-12,3', response.road);
models.meta = models.meta.filter(m => m.id.startsWith('hapjeong-') || m.id === 'mecenatpolis-hapjeong');
assert.equal(models.meta.length, 7);
assert.ok(models.meta.some(m => m.id === 'hapjeong-mecenat-court'), 'new Mecenat Court block is part of the streamed Hapjeong cluster');
const { fetch, document } = globalThis;
globalThis.fetch = async () => Response.json(models);
globalThis.document = { createElement: () => ({ getContext: () => ({
  fillRect() {}, createLinearGradient: () => ({ addColorStop() {} })
}) }) };
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const shadowMap = { enabled: true };
let terrainReady = false;
const lm = createLandmarkManager({ scene: new Scene(), coll, nearScale: () => .6, shadowMap,
  heightAt: () => 29, hasTerrainAt: () => terrainReady });
globalThis.document = document;
globalThis.fetch = fetch;
try {
  const roof = (x, z, y = Infinity) => coll.roofAt(x, z, y);
  // The two sides of the street share a skyline but have independent roofs.
  // Check the decoded footprints, height flags and the city's far tile too.
  for (const [i, x, z, h, count] of [
    [139, -5637, 1738, 137.4, 30], [140, -5652, 1656, 102.2, 26],
    [147, -5707, 1692, 17.4, 30], [148, -5692, 1807, 12, 10],
    [149, -5712, 1716, 137.4, 30], [383, -5801, 1829, 14.2, 57], [384, -5832, 1712, 12.6, 62]
  ]) {
    const b = buildings[i];
    assert.ok(Math.abs(b.h - h) < .001 && b.pts.length === 2*count, 'site ' + i);
    if (i !== 139 && i !== 148) assert.equal(b.hEst, 1);
    const far = skyline.filter(p => Math.hypot(p.cx - x, p.cz - z) < 1);
    // The 12 m SeAH podium has no stand-alone HLOD, so its tower
    // silhouette needs to reach the ground even when the tile is absent.
    if (i === 148) {
      assert.equal(far.length, 0);
      const g = lm.get('hapjeong-seah-tower').farMesh.geometry;
      g.computeBoundingBox();
      assert.ok(g.boundingBox.min.y < 0);
      continue;
    }
    assert.equal(far.length, 1);
    assert.ok(Math.abs(far[0].h - h) < .001);
  }

  const apartments = [];
  // Nominal building heights are independent of the origin of each GLB.
  // The shopping deck at 383, for instance, sits on the centre elevation
  // but shares a raised pivot (+0.99 m) with its retail skin. Apply it once.
  for (const [id, deck, height, roofOffset, floor, label, samples] of [
    ['hapjeong-seah-tower', 148, 164, 163.6849, 163.6849, '메세나폴리스 오피스', [[-5699, 1813]]],
    ['hapjeong-mapohangang', 383, 122.3, 122.3, 113.64, '마포 한강 푸르지오', [[-5831, 1822], [-5784, 1825]]],
    ['hapjeong-mapohangang-2', 384, 118.2, 116.457, 110.607, '마포 한강 2차 푸르지오', [[-5867, 1679], [-5852, 1737]]]
  ]) {
    const model = lm.get(id), terrain = world.landmarkDemY[id];
    const top = terrain + roofOffset;
    assert.ok(model.walkableRoof && model.far && model.approxDims && model.approxFacade, id);
    assert.equal(model.h, height);
    assert.ok(Math.abs(Math.max(...model.footprints.map(fp => fp.top)) - top) < .01, id);
    for (const { pts } of model.footprints) {
      for (let i = 0; i < pts.length; i += 2) {
        assert.ok(pointInPoly(pts[i], pts[i+1], buildings[deck].pts), id + ' sits on its own roof');
      }
    }
    const g = model.farMesh.geometry;
    g.computeBoundingBox();
    assert.ok(Math.abs(g.boundingBox.max.y + model.farMesh.position.y - top) < .02, id + ' far silhouette');
    const pins = namedBuildings.filter(b => b[3] === label);
    assert.equal(pins.length, 1);
    const [[px, pz, ph]] = pins;
    const landing = terrain + floor;
    if (floor !== roofOffset) apartments.push({ model, deck: floor, samples: [pins[0], ...samples] });
    assert.ok(Math.abs(roof(px, pz) - landing) < .05 && ph === Math.round(height), label);
    for (const [x, z] of samples) {
      assert.ok(Math.abs(roof(x, z) - landing) < .05, id);
      assert.ok(!coll.push({ x, z }, .35, landing + .5));
      assert.ok(coll.push({ x, z }, .35, landing - .5));
    }
  }
  // The pin for the old office sat on a shop, and the original podium
  // centroids were both incorrectly at tower height. The second has a void.
  assert.ok(Math.abs(roof(-5707, 1692) - 38.42) < .04);
  assert.ok(Math.abs(roof(-5801, 1829) - 33.50) < .04);
  assert.equal(roof(-5832, 1712), -Infinity);
  assert.ok(Math.abs(roof(-5867, 1679, 90) - 32.82) < .04);
  assert.ok(Math.abs(roof(-5692, 1807, 90) - 33.16) < .04);
  for (const [x, z, y] of [[-5640, 1739, 157.90], [-5712, 1716, 157.94], [-5652, 1656, 122.80]]) {
    assert.ok(Math.abs(roof(x, z) - y) < .05);
  }
  for (const [x, z] of [[-5748.5, 1785.8], [-5728.35, 1769.05], [-5759.35, 1750.95]]) {
    assert.equal(roof(x, z), -Infinity, 'clear pavement');
    const y = coll.sidewalkAt(x, z);
    assert.ok(Number.isFinite(y) && y === coll.roadAt(x, z));
    assert.equal(coll.kindAt(x, z), 2);
    assert.ok(!coll.push({ x, z }, .5, y + .35));
  }

  // Low-tier landscape view from the pavement between the two blocks.
  // Decode the production GLBs. Only HTTP and image decode are replaced.
  const eye = new PerspectiveCamera(59, 800/390, .1, 16000);
  eye.position.set(-5741.478, 22.485, 1721.511);
  eye.lookAt(-5718.144, 25.845, 1744.845);
  const load = GLTFLoader.prototype.loadAsync;
  try {
    globalThis.document = { baseURI: new URL('../public/', import.meta.url).href };
    GLTFLoader.prototype.loadAsync = function (url) {
      this.register(() => ({ name: 'SkipImageDecode', loadTexture: async () => new Texture() }));
      return this.parseAsync(Uint8Array.from(read(url)).buffer, '');
    };
    await lm.ensureNear(eye.position);
  } finally {
    GLTFLoader.prototype.loadAsync = load;
    globalThis.document = document;
  }
  // Land on the visible deck, the lift housing or the raised vent at
  // each point. Read the shipped triangles independently of the physics
  // data, including the pivot offset and the streamed ground height.
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
  function checkLanding(model, x, z, expected) {
    ray.ray.origin.set(x, 400, z);
    const surface = ray.intersectObject(model.nearGroup, true)[0]?.point.y;
    const actual = roof(x, z);
    const place = model.id + ' at ' + x.toFixed(2) + ', ' + z.toFixed(2);
    assert.ok(Math.abs(surface - actual) < .035, place + ' geometry ' + surface + ' landing ' + actual);
    assert.ok(Math.abs(expected - actual) < .035, place + ' expected ' + expected);
    assert.equal(roof(x, z, actual - .1), actual, place + ' walking height');
    assert.ok(!coll.push({ x, z }, .35, actual - .1, 400), place + ' approach from above');
    assert.ok(coll.push({ x, z }, .12, actual - .1), place + ' solid sides');
  }
  function checkRoofs() {
    for (const { model, deck, samples } of apartments) {
      model.nearGroup.updateMatrixWorld(true);
      for (const [x, z] of samples) checkLanding(model, x, z, model.y + deck);
      const raised = model.footprints.filter(fp => fp.low != null);
      assert.equal(raised.length, model.id.endsWith('-2') ? 48 : 34);
      for (const { pts, low, top } of raised) {
        assert.ok(Math.abs(low - model.y - deck) < .01);
        // A smaller vent can stand on the centre of this housing.
        // Test an exposed point of every lid, including the vents.
        let exposed = false;
        for (const [u, v] of [[.5,.5], [.25,.21], [.75,.79], [.015,.5], [.985,.5], [.3,.92], [.7,.92]]) {
          const mix = k => (pts[k]*(1-u) + pts[k+2]*u)*(1-v) + (pts[k+6]*(1-u) + pts[k+4]*u)*v;
          const x = mix(0), z = mix(1);
          if (raised.some(f => f.top > top && pointInPoly(x, z, f.pts))) continue;
          checkLanding(model, x, z, top);
          exposed = true;
          break;
        }
        assert.ok(exposed, model.id + ' should have an exposed surface at ' + top);
      }
      if (model.id.endsWith('-2')) {
        // The glass in front of this rooftop grille projects 21 mm.
        // A pedestrian on the deck cannot step into that narrow gap.
        const point = { x: model.x - 44.5432, z: model.z - 25.1721 };
        const before = { ...point };
        assert.ok(coll.push(point, .35, model.y + deck + .1));
        assert.ok(Math.hypot(point.x - before.x, point.z - before.z) > .3);
      }
    }
  }
  const update = () => lm.update(eye.position, eye);
  update();
  assert.ok(lm.entries.every(e => e.nearLoaded && e.nearGroup.visible), 'retain potential shadow casters');
  shadowMap.enabled = false;
  update();
  assert.ok(!lm.get('hapjeong-mapohangang-2').nearGroup.visible, 'skip the offscreen tower');
  assert.ok(lm.get('hapjeong-seah-tower').nearGroup.visible, 'keep the office visible');
  shadowMap.enabled = true;
  update();
  assert.ok(lm.get('hapjeong-mapohangang-2').nearGroup.visible, 'restore shadow caster after toggle');
  shadowMap.enabled = false;
  for (const ready of [false, true]) {
    terrainReady = ready;
    update();
    checkRoofs();
    const boxes = lm.entries.map(e => new Box3().setFromObject(e.nearGroup, true));
    for (let i = 0; i < 16; i++) {
      const a = i*Math.PI/8;
      eye.lookAt(eye.position.x + 30*Math.sin(a), 32, eye.position.z - 30*Math.cos(a));
      update();
      const frustum = new Frustum().setFromProjectionMatrix(
        new Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse));
      lm.entries.forEach((e, k) => {
        assert.ok(e.nearGroup.visible || !frustum.intersectsBox(boxes[k]), e.id + ' clipped after pan');
        assert.ok(e.viewBox.containsBox(boxes[k]), e.id + ' bounds follow the live terrain');
      });
    }
  }
  lm.update({ x: eye.position.x + 5000, z: eye.position.z });
  assert.ok(lm.entries.every(e => !e.nearLoaded && !e.viewBox), 'drop near bounds on eviction');
  assert.ok(lm.get('hapjeong-seah-tower').farMesh.visible, 'keep its far silhouette');
} finally {
  lm.dispose();
}
assert.equal(coll.extra.length, 0);
console.log('Hapjeong: four podiums, eight upper roofs, three pins, HLOD and sidewalk clearance');
