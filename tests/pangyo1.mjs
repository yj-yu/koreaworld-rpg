// First Pangyo Techno Valley: every area model fits one pull request, stands on its ground, keeps the roads free,
// and the shared catalogue holds exactly what scripts/pangyo1/out records.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { checkManifestDoc, inspectGlb } from '../public/contribute/asset-checks.mjs';
import '../scripts/lib/world-static.mjs';
import { heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import { ground } from '../scripts/pangyo1/site.mjs';

const read = f => JSON.parse(readFileSync(f)), data = f => read(`public/data/${f}.json`), dir = 'scripts/pangyo1/out/';
const world = data('world-static'), catalog = data('landmarks-meta'), english = read('public/i18n/en.json'), { origin } = read('public/chunks/manifest.json');
const X = lon => (lon - origin.lon) * origin.kx, Z = lat => (origin.lat - lat) * origin.kz, exclusions = [];
const files = readdirSync(dir).filter(f => f.endsWith('.json'));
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
// Centre lines of the streets through the district (OpenStreetMap contributors, ODbL).
const streets = [[[11190, 18117], [11620, 18117], [11830, 18116]], [[11300, 18033], [11620, 18032], [11700, 18025]], [[11336, 18205], [11620, 18207], [11803, 18203]], [[11336, 18033], [11336, 18205]], [[11620, 18032], [11617, 18480]], [[11803, 18203], [11803, 18480]], [[10880, 18488], [11620, 18490], [11890, 18490]]];
for (const path of streets) path.slice(1).forEach(([x, z], i) => {
  const [u, v] = path[i], n = Math.ceil(Math.hypot(x - u, z - v) / 10), at = k => [u + (x - u) * k / n, v + (z - v) * k / n];
  for (let k = 0; k <= n; k++) for (const [id, lot] of exclusions) assert.ok(!inHeroLandmarkExclusion(lot, ...at(k)), `${id} covers the street at ${at(k)}`);
});
// The hill that was cut away for the district stays away: Pangyo-ro and the streets beside it climb no steeper than 8%.
for (const path of streets.slice(0, 6)) path.slice(1).forEach(([x, z], i) => {
  const [u, v] = path[i], n = Math.floor(Math.hypot(x - u, z - v) / 40);
  for (let k = 1; k <= n; k++) { const g = Math.abs(ground(u + (x - u) * k / n, v + (z - v) * k / n) - ground(u + (x - u) * (k - 1) / n, v + (z - v) * (k - 1) / n)) / 40; assert.ok(g < .1, `slope ${g.toFixed(3)} near ${x}, ${z}`); }
});
console.log(`pangyo1: ${files.length} areas, ${exclusions.length} buildings`);
