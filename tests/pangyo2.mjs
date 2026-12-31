// Pangyo 2nd Techno Valley: every area model fits one pull request, stands on its ground, keeps the roads free,
// and the shared catalogue holds exactly what scripts/pangyo2/out records.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { checkManifestDoc, inspectGlb } from '../public/contribute/asset-checks.mjs';
import '../scripts/lib/world-static.mjs';
import { Scene } from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import { ground, gradePads, ownsTile } from '../scripts/pangyo2/site.mjs';

const read = f => JSON.parse(readFileSync(f)), data = f => read(`public/data/${f}.json`), dir = 'scripts/pangyo2/out/';
const world = data('world-static'), catalog = data('landmarks-meta'), english = read('public/i18n/en.json'), { origin } = read('public/chunks/manifest.json');
const X = lon => (lon - origin.lon) * origin.kx, Z = lat => (origin.lat - lat) * origin.kz, exclusions = [];
const files = readdirSync(dir).filter(f => f.endsWith('.json')); assert.ok(files.length);
for (const f of files) {
  const a = read(dir + f), meta = catalog.meta.filter(m => m.id === a.id), path = `contributions/assets/${a.id}.json`, glb = readFileSync(`public/models/heroes/${a.id}.glb`), stats = inspectGlb(glb);
  assert.deepEqual([stats.tris, stats.drawCalls, glb.length], [a.stats.full, a.stats.drawCalls, a.stats.bytes], `${a.id}: model differs from the build record`);
  assert.equal(meta.length, 1, a.id); assert.ok(meta[0].approxDims && meta[0].approxFacade && meta[0].walkableRoof);
  assert.ok(stats.tris <= 20000 && stats.drawCalls <= 2 && glb.length < 2e6, `${a.id}: ${stats.tris} triangles, ${stats.drawCalls} draws, ${glb.length} bytes`);
  const { errors, warnings } = checkManifestDoc(read(path), a.id, path, p => readFileSync('public/' + p)); assert.deepEqual([...errors, ...warnings], []);
  const { issues } = await validateBytes(new Uint8Array(glb)); assert.equal(issues.numErrors + issues.numWarnings, 0);
  assert.ok(Math.abs(world.landmarkDemY[a.id] - ground(...a.origin)) < .02, `${a.id} was built on other ground, build it again`);
  assert.deepEqual([meta[0].r, meta[0].coll, catalog.farShapes[a.id], catalog.skyline.walls[a.id]], [a.r, a.coll, a.far, a.finish]);
  assert.equal(english[a.name], a.title);
  for (const b of a.buildings) {
    const hero = world.heroLandmarks.filter(h => h.id === b.id); assert.equal(hero.length, 1, b.id); assert.equal(english[b.name], b.title); assert.ok(hero[0].est && hero[0].excludeYards);
    const lot = heroLandmarkExclusion(hero[0], X, Z), c = b.lot.reduce((s, p) => [s[0] + p[0] / b.lot.length, s[1] + p[1] / b.lot.length], [0, 0]); exclusions.push([b.id, lot]);
    assert.ok(Math.hypot(X(hero[0].lon) - c[0], Z(hero[0].lat) - c[1]) < .1);
  }
}
// Compare the game's landing query with points on the standard meshes.
// Measurements are local to the model, independent of terrain loading.
// Optional fourth height is the floor below the covered walkway.
const surfaces = {
  'pangyo1-southwest': [[-109.3, -3, 26.3], [-107, -3, 25.3]],
  'pangyo2-east-hub': [
    [15.2, 68, 26], [16, 66, 24.3], [19.5, -6.5, 20.45, 2.5], [6.5, 41, 16.25, 12.05], // stacked balconies
  ],
  'pangyo1-square': [
    [91, -72, 45.83], [113, -50, 47.43], [-115, -44, 48.5], [108, -34, 12.63],
    [-90, -52, 46.4], [-106, 23, 43.11], // raised beds on the two roof gardens
  ],
  'pangyo1-avenue-hill': [[51, -115, 27.6], [33, -99, 31], [46, -77, 10.4], [80, -44, 29.5]],
  'pangyo1-campus': [[-214, -189, 26.6], [-201, -187, 28.2], [266, 112.5, 11.9]],
  'pangyo1-innovalley': [[-124.5, 6.5, 33.8, 12.7]],
  'pangyo1-seven': [
    [-82, -46.5, 4.8], [-53.5, 34, .4], [-45, 62, 6.7, 5.6], // link, sunken bed and skylight
    [-103.5, 46.5, 46.95, 45.2], [-35, -53, 50.2, 46.6], // pergola and stair head
  ],
  'pangyo1-avenue-south': [[-254.5, -27, 44.99, 41.19]],
  'pangyo2-loop': [[-7.92, -49.45, 43.5, 7.9], [127, -67.5, 10.4, 9.4]],
  'pangyo2-south': [[83, -257.5, 19.2, 10.6], [-23.5, 90.5, -7.4], [-26, 83.5, -.4, -7.4]],
  'pangyo2-west': [[6, 64, 33.7]],
  'pangyo2-east-c1': [
    [-7, -77, 42.85], [-8, -62, 45.85], [-12.5, -37, 16.6], [-3, 17, 16.6], [-21, 24.5, 5.8, .4],
  ],
  'pangyo2-east-c2': [[7, -24, 36.7, 5.8], [-54.5, -9.5, 46.4, 5.8], [-56.5, -6.5, 46.4, .4]],
  'pangyo3-a2': [[48, -36.5, 38.3, 34.7], [-88, -11.5, 34.9, 31.3]],
  'pangyo3-a3': [[-49.5, 7, 62.9, 57.9], [-36, -45.5, 67.9, 67.1]],
  'pangyo3-school': [[-50, 0, 12.7], [-45, -5, 13.73], [-46, -13, 14.5]],
  'pangyo3-core': [[-41, -79, 13.95, 10.4], [45, -13, 13.95, 10.4]],
};
const { document, fetch } = globalThis;
try {
  const meta = catalog.meta.filter(m => Object.hasOwn(surfaces, m.id));
  globalThis.fetch = async () => Response.json({ ...catalog, meta });
  globalThis.document = { createElement: () => ({ getContext: () => ({
    fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }),
  }) }) };
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  const coll = new ChunkCollider();
  const manager = createLandmarkManager({ scene: new Scene(), coll, heightAt: () => 29, hasTerrainAt: () => false });
  for (const [id, points] of Object.entries(surfaces)) {
    const m = manager.get(id);
    for (const [x, z, roof, floor] of points) {
      const at = (y = Infinity) => coll.roofAt(m.x + x, m.z + z, m.y + y) - m.y;
      assert.ok(Math.abs(at() - roof) < .02, `${id} roof at ${x}, ${z}`);
      if (floor !== undefined) assert.ok(Math.abs(at(floor) - floor) < .02, `${id} walkway at ${x}, ${z}`);
    }
  }
  // The far box spans the recess at the end of the white truss.
  // Test the walking radius too. The correct floor alone used to throw
  // the walker off the side when passing the flats.
  const m = manager.get('pangyo2-east-c1');
  for (const y of [.4, 5.8]) for (let z = 29.5; z >= 23; z -= .25) {
    const p = { x: m.x - 21.7, z: m.z + z };
    assert.ok(Math.abs(coll.roofAt(p.x, p.z, m.y + y) - m.y - y) < .02, `C1 walkway at ${z}, level ${y}`);
    assert.ok(!coll.push(p, .35, m.y + y + .5), `C1 wall at ${z}, level ${y}`);
  }
} finally {
  globalThis.document = document;
  globalThis.fetch = fetch;
}
// Centre lines of the two streets through the district (OpenStreetMap contributors, ODbL).
for (const p of [[10289, 17274], [10256, 17268], [10229, 17254], [10200, 17229], [10174, 17208], [10156, 17177], [10176, 17119], [10201, 17101], [10248, 17074], [10283, 17062], [10316, 17068], [10343, 17089], [10383, 17128],
  [10359, 17150], [10340, 17174], [10322, 17209], [10313, 17244], [10312, 17276], [10420, 17109], [10479, 17085], [10529, 17065], [10595, 17057], [10647, 17070], [10694, 17097],
  // New Dallaenae-ro through the third valley, its side street and the road beside the expressway (official road-name map).
  [9423, 17047], [9465, 17075], [9507, 17103], [9544, 17132], [9585, 17171], [9626, 17217], [9672, 17278], [9517, 17145], [9502, 17168], [9487, 17192], [9525, 16927], [9560, 16971], [9593, 17013], [9626, 17059], [9669, 17112], [9712, 17165]]) {
  for (const [id, lot] of exclusions) assert.ok(!inHeroLandmarkExclusion(lot, ...p), `${id} covers the road at ${p}`);
}
// Earthworks: the terrain pads are the ones the grade files give, and the loop road climbs no steeper than 13%.
const own = data('korea-atlas').cfg.pads.filter(p => ownsTile(p[0], p[1]));
assert.deepEqual(own, gradePads());
const road = [[10289, 17274], [10256, 17268], [10229, 17254], [10200, 17229], [10174, 17208]];
road.slice(1).forEach((p, i) => { const q = road[i], g = Math.abs(ground(...p) - ground(...q)) / Math.hypot(p[0] - q[0], p[1] - q[1]); assert.ok(g < .13, `slope ${g.toFixed(2)} at ${p}`); });
console.log(`pangyo2: ${files.length} areas, ${exclusions.length} buildings`);
