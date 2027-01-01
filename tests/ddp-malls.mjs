// Two upper façades on existing buildings. Keep the mapped shops and rooftops.
// Exercise actual Meshopt geometry, including the exported node transforms.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../public/lib/meshopt_decoder.js';
import { decodeChunk, decodeTerrainTile } from '../src/chunk-decode.js';
import { sampleTri } from '../src/streamer.js';

const read = rel => readFileSync('public/' + rel);
const json = rel => JSON.parse(read(rel + '.json'));
const { origin } = json('chunks/manifest');
const { meta } = json('data/landmarks-meta'), names = json('data/tower-names'), en = json('i18n/en');
const { heroLandmarks, landmarkDemY } = json('data/world-static');
const tiles = [0, -1].map(z => decodeTerrainTile(read('chunks/height_2_' + z + '.bin'), 1));
function ground(x, z) {
  const t = tiles[z < 0 ? 1 : 0];
  return sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
}
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  .register(() => ({ name: 'SkipImageDecode', loadTexture: async () => new Texture() }));

for (const [id, tz, height, n, fronts, limit] of [
  ['dundun-dongdaemun', 0, 67.7, 41, [1, 6, 9], 8000],
  ['goodmorning-city', -1, 56, 13, [0, 2, 4], 4800]
]) {
  const buildings = decodeChunk(read('chunks/c_5_' + tz + '.bin')).buildings;
  const match = buildings.filter(b => b.h === height && b.pts.length === 2*n);
  assert.equal(match.length, 1, id + ': map footprint changed');
  const ring = Array.from({ length: n }, (_, i) => match[0].pts.slice(2*i, 2*i+2));
  const entries = meta.filter(m => m.id === id);
  assert.equal(entries.length, 1, id);
  const [m] = entries;
  assert.ok(m.inline && m.approxDims && m.approxFacade && !m.far && !m.coll.length && en[m.name]);
  assert.ok(!heroLandmarks.some(h => h.id === id), id + ': keep the original building');
  const x = (m.lon - origin.lon)*origin.kx, z = (origin.lat - m.lat)*origin.kz;
  const center = ground(x, z), floor = Math.min(center, ring.reduce((s,p) => s + ground(...p)/n, 0));
  assert.ok(Math.abs(landmarkDemY[id] - center) < .02 && Math.abs(center + m.yOff - floor) < .02, id);
  assert.ok(!names.some(t => t[7] === '던던' && Math.hypot(t[0]-x, t[1]-z)<40), id + ': duplicate sign');

  const bytes = read(m.glb);
  const { scene, parser } = await loader.parseAsync(new Uint8Array(bytes).buffer, '');
  assert.equal(parser.json.images.length, 2, 'one daytime and one night map');
  const box = new Box3().setFromObject(scene, true);
  assert.ok(box.max.y < height-.3, id + ': clear roof');
  if (tz === 0) assert.ok(box.min.y >= 5, id + ': clear four shop signs');
  let triangles = 0, calls = 0, lights = 0;
  scene.traverse(o => {
    if (!o.isMesh) return;
    if (o.material.emissiveMap) lights++;
    triangles += o.geometry.index.count / 3;
    calls++;
    if (tz === 0) return;
    // Goodmorning has four active shop walls to the north and west. Only
    // three empty street faces may carry a flush vestibule, with no step.
    const pos = o.geometry.attributes.position, v = new Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
      if (v.y >= 5.63) continue;
      assert.ok(fronts.some(j => {
        const [a,b] = ring[j], [u,w] = ring[j+1], dx = u-a, dz = w-b;
        const t = ((v.x+x-a)*dx+(v.z+z-b)*dz)/(dx*dx+dz*dz);
        return t >= -.001 && t <= 1.001 && Math.hypot(v.x+x-a-dx*t, v.z+z-b-dz*t) < .28;
      }), id + ': preserve sidewalks, entrances and generated shops');
    }
  });
  assert.ok(calls <= 2 && lights === 1 && triangles <= limit && bytes.length < 150000, id);

  // An uncovered patch of wall would leak the original procedural windows.
  // The middle height includes the transition from plaster to the upper truss.
  for (const edge of fronts) {
    const [ax, az] = ring[edge+1], [bx, bz] = ring[edge];
    const inward = new Vector3(bz-az, 0, ax-bx).normalize();
    const cast = (u, y) => new Raycaster(
      new Vector3(ax + (bx-ax)*u-x, y, az + (bz-az)*u-z).addScaledVector(inward,-5),
      inward, 0, 4.94
    ).intersectObject(scene, true);
    for (const u of [.035, .25, .5, .75, .965]) {
      for (const y of [6.38, 18.2, 33.8, 45.11, height-3]) {
        assert.ok(cast(u, y).length, id + ' edge ' + edge + ' at ' + u + ', ' + y);
      }
    }
    if (tz === -1) {
      for (const u of [.07, .37, .5, .81, .97]) {
        const y = ground(ax + (bx-ax)*u, az + (bz-az)*u) - floor;
        for (const h of [.06, 1.63, 2.5])
          assert.ok(cast(u, y+h).length, 'floating or missing shopfront on wall ' + edge);
      }
    }
    if (edge === 6) {
      // The silver lattice previously glinted through the display at an angle.
      for (const u of [.24, .33, .42, .51]) for (const y of [23, 25, 27]) {
        const hits = cast(u, y);
        assert.ok(hits[0].object.material.emissiveMap);
        assert.ok(!hits.some(hit => hit.distance > 3.95 && hit.distance < 4.2), 'uncut lattice');
      }
    }
  }
  console.log(id, { calls, triangles, bytes: bytes.length });
}
