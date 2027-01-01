// Naver in Jeongja-dong and the towers around Pangyo Station: every model keeps to its budget, stands on its ground,
// keeps the roads free, and the shared catalogue holds exactly what scripts/pangyo-towers/out records.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { checkManifestDoc, inspectGlb } from '../public/contribute/asset-checks.mjs';
import '../scripts/lib/world-static.mjs';
import { heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import { ground, gradePads } from '../scripts/pangyo-towers/site.mjs';

const read = f => JSON.parse(readFileSync(f)), data = f => read(`public/data/${f}.json`), dir = 'scripts/pangyo-towers/out/';
const world = data('world-static'), catalog = data('landmarks-meta'), english = read('public/i18n/en.json'), { origin } = read('public/chunks/manifest.json');
const X = lon => (lon - origin.lon) * origin.kx, Z = lat => (origin.lat - lat) * origin.kz, exclusions = [];
const files = readdirSync(dir).filter(f => f.endsWith('.json')); assert.ok(files.length);
for (const f of files) {
  const a = read(dir + f), meta = catalog.meta.filter(m => m.id === a.id), path = `contributions/assets/${a.id}.json`, glb = readFileSync(`public/models/heroes/${a.id}.glb`), stats = inspectGlb(glb);
  assert.equal(meta.length, 1, a.id); assert.ok(meta[0].approxDims && meta[0].approxFacade && meta[0].walkableRoof);
  assert.ok(stats.tris <= 24000 && stats.drawCalls <= 2 && glb.length < 2e6, `${a.id}: ${stats.tris} triangles, ${stats.drawCalls} draws, ${glb.length} bytes`);
  const { errors, warnings } = checkManifestDoc(read(path), a.id, path, p => readFileSync('public/' + p)); assert.deepEqual([...errors, ...warnings], []);
  const { issues } = await validateBytes(new Uint8Array(glb)); assert.equal(issues.numErrors + issues.numWarnings, 0);
  assert.ok(Math.abs(world.landmarkDemY[a.id] - ground(...a.origin)) < .02, `${a.id} was built on other ground, build it again`);
  assert.deepEqual([meta[0].coll, catalog.farShapes[a.id], catalog.skyline.walls[a.id]], [a.coll, a.far, a.finish]);
  assert.equal(english[a.name], a.title);
  for (const b of a.buildings) {
    const hero = world.heroLandmarks.filter(h => h.id === b.id); assert.equal(hero.length, 1, b.id); assert.equal(english[b.name], b.title); assert.ok(hero[0].est && hero[0].excludeYards);
    const lot = heroLandmarkExclusion(hero[0], X, Z); exclusions.push([b.id, lot]);
    for (const p of b.lot) assert.ok(Math.hypot(X(hero[0].lon) - p[0], Z(hero[0].lat) - p[1]) <= hero[0].exclusionRadius, b.id);
  }
}
// Centre lines of the streets beside the towers (OpenStreetMap contributors, ODbL).
for (const p of [[11165, 22922], [11200, 22922], [11278, 22923], [11135, 22957], [11138, 23110], [11158, 23000], [11294, 22960], [11294, 23060], [11757, 19165]])
  for (const [id, lot] of exclusions) assert.ok(!inHeroLandmarkExclusion(lot, ...p), `${id} covers the street at ${p}`);
// Earthworks: the terrain pads are the ones the grade file gives, and the avenue beside Naver climbs gently.
const pads = gradePads(), own = data('korea-atlas').cfg.pads.filter(p => pads.some(q => q[0] === p[0] && q[1] === p[1]));
assert.deepEqual(own, pads);
for (let z = 22910; z < 23170; z += 20) { const g = Math.abs(ground(11150, z + 20) - ground(11150, z)) / 20; assert.ok(g < .06, `slope ${g.toFixed(2)} at ${z}`); }
// The walks without cars reach the yard layer, and the trees on them stand on the pavement, not on the hill of the old elevation data.
const { PANGYO_WALKS } = await import('../public/props/pangyo-walks-data.js');
assert.equal(PANGYO_WALKS.length, files.flatMap(f => read(dir + f).walks ?? []).length);
for (const f of files) { const a = read(dir + f); for (const [x, z, , , y] of a.trees ?? []) assert.ok(Math.abs(y - .4 - ground(a.origin[0] + x, a.origin[1] + z)) < .05); }
console.log(`pangyo-towers: ${files.length} models, ${exclusions.length} buildings`);
