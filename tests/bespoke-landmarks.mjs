// Every place in scripts/regional-landmarks/bespoke: file, licence, budget, registration and fit.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { heroLandmarkExclusion } from '../src/districts.js';
import { pip } from '../src/street-props.js';
import { validateBytes } from 'gltf-validator';
import { checkGlbStats, inspectGlb } from '../public/contribute/asset-checks.mjs';
import { bespokeSites, BESPOKE_DIR } from '../scripts/lib/bespoke-sites.mjs';
import { checkManifest } from '../scripts/validate-assets.mjs';

const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const world = read('public/data/world-static.json'), marks = read('public/data/landmarks-meta.json'), en = read('public/i18n/en.json');
const atlas = read('public/data/korea-atlas.json');
const { circles } = read('public/data/landmark-tree-clear.json');
// Centres found by scripts/audit-landmark-yards.mjs on the released map.
// They lie beyond the capped tree circle. Check the edge street as
// well as the mask on both wings.
const origin = read('public/chunks/manifest.json').origin;
for (const [id, inside, outside] of [
  ['terminal-cheonan', [[-112.98, -11.31], [88, -4.48], [-26.81, 55.22], [48.4, 43.56], [100.98, -31.47], [113.19, 5.23]], [22, 65]],
  ['terminal-cheongju', [[-69.39, 102.44], [-76.45, 119.65]], [64, 0]],
  ['terminal-daejeon', [[-98.84, 27.65], [12.39, -93.82], [-6.59, 98.70]], [109, 0]],
]) {
  const h = world.heroLandmarks.find(e => e.id === id);
  const { x, z, poly } = heroLandmarkExclusion(h, lon => (lon - origin.lon) * origin.kx, lat => (origin.lat - lat) * origin.kz);
  assert.ok(h.excludeYards && poly, id + ': keep procedural yards off the building');
  for (const [u, v] of inside) assert.ok(pip(x + u, z + v, poly), id + ': exposed hall at ' + [u, v]);
  assert.ok(!pip(x + outside[0], z + outside[1], poly), id + ': oversized yard exclusion');
}

const sites = bespokeSites(), seen = new Set();
for (const { file, hero, demY, meta, farShapes, treeClear, moreTrees = [], pads = [], i18n } of sites) {
  const id = hero.id;
  assert.equal(file, id + '.json');
  assert.ok(!/[\u2014\u2013\u00b7]/.test(fs.readFileSync(path.join(BESPOKE_DIR, file), 'utf8')), id + ': punctuation');
  assert.ok(!seen.has(hero.name), id + ': name used twice');
  seen.add(hero.name);
  assert.ok(hero.lat > 33 && hero.lat < 38.7 && hero.lon > 124 && hero.lon < 132, id + ': position');
  assert.ok(hero.kr === 1 && hero.est === 1 && meta.approxDims && meta.approxFacade, id + ': estimates are marked');
  assert.ok(Number.isFinite(demY) && Number.isFinite(meta.ry ?? 0) && !meta.scale, id + ': placed at its real size');

  // The tables hold what the file says.
  assert.deepEqual(world.heroLandmarks.filter(h => h.id === id), [hero], id + ': run register-bespoke.mjs');
  assert.equal(world.landmarkDemY[id], demY, id);
  assert.deepEqual(marks.meta.filter(m => m.id === id), [meta], id + ': run register-bespoke.mjs');
  assert.deepEqual(marks.farShapes[id], farShapes, id + ': far shape');
  assert.equal(!!meta.far, !!farShapes, id + ': far shape');
  for (const c of moreTrees) assert.ok(circles.some(o => o.every((v, i) => v === c[i])), id + ': trees');
  for (const { level } of pads) assert.ok(atlas.cfg.pads.some(p => p[7] === level), id + ': level ground');
  if (treeClear) assert.ok(circles.some(c => c.every((v, i) => v === treeClear[i])), id + ': trees');
  for (const ko of [hero.name, hero.gu]) assert.ok(en[ko] && i18n[ko] && !/[가-힣]/.test(en[ko]), id + ': English for ' + ko);

  // Its cleared ground must not reach the middle of another place.
  const at = h => [(h.lon - hero.lon) * 88237, (hero.lat - h.lat) * 110950], P = hero.exclusionOutline;
  for (const h of world.heroLandmarks) if (h.id !== id) {
    const [x, z] = at(h);
    if (Math.hypot(x, z) > hero.exclusionRadius) continue;
    let inside = !P;
    for (let i = 0, j = P ? P.length - 1 : 0; P && i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) inside = !inside;
    assert.ok(!inside, `${id}: covers ${h.id}`);
  }

  const bytes = fs.readFileSync('public/' + meta.glb), stats = inspectGlb(bytes);
  assert.equal(meta.glb, `models/heroes/${id}.glb`);
  const manifest = `contributions/assets/${id}.json`, doc = read(manifest);
  assert.deepEqual(checkManifest(path.resolve(manifest), doc).errors, [], id);
  assert.ok(doc.ownWork && doc.noBrands && doc.license === 'CC-BY-SA-4.0', id + ': licence');
  const report = await validateBytes(new Uint8Array(bytes));
  assert.equal(report.issues.numErrors + report.issues.numWarnings, 0, id + ': ' + JSON.stringify(report.issues.messages.slice(0, 3)));
  assert.deepEqual(checkGlbStats(stats, 'landmark', id).errors, [], id);
  // It takes the place of a shared model of two draws, so it stays close to that.
  assert.ok(stats.drawCalls <= 3 && stats.tris >= 1500 && stats.tris <= 20000, `${id}: ${stats.drawCalls} draws, ${stats.tris} triangles`);
  assert.ok(Math.abs(stats.max[1] + (meta.yOff || 0) - hero.h) < 1.5, `${id}: height ${hero.h}, model ${stats.max[1]}`);
  assert.ok(stats.min[1] + (meta.yOff || 0) <= -.5, id + ': no foundation below the ground');
  // A fortress wall or a stone bridge has no lamps of its own.
  assert.equal(meta.emissiveNight > 0, bytes.includes('emissiveFactor'), id + ': night lights');

  // Collision stays inside the model and leaves no part standing in the air.
  assert.ok(meta.coll?.length, id + ': collision');
  for (const c of meta.coll) {
    const xs = c.pts ? c.pts.map(p => p[0]) : [c[0], c[1]], zs = c.pts ? c.pts.map(p => p[1]) : [c[2], c[3]], h = c.pts ? c.h : c[4];
    assert.ok(Math.min(...xs) >= stats.min[0] - 1 && Math.max(...xs) <= stats.max[0] + 1 && Math.min(...zs) >= stats.min[2] - 1 && Math.max(...zs) <= stats.max[2] + 1, id + ': collision outside the model');
    assert.ok(h > 0 && h <= stats.max[1] + 1, id + ': collision height');
  }
}
console.log('[PASS] Places with their own model:', sites.length);
