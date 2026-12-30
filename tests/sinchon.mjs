// Sinchon: wall entries on their own buildings, the model of Yonsei-ro rebuilt byte for byte, two blocks of the map behind it gone.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { checkManifestDoc, inspectGlb } from '../public/contribute/asset-checks.mjs';
import { FILES } from '../public/props-ext/storefronts.js';
import { AREAS, registry } from '../scripts/sinchon/build.mjs';
import { buildingsOf, centre } from '../scripts/snu-station/build.mjs';
import { areaOf } from '../scripts/snu-station/fronts.mjs';
import { isHiddenFootprint } from '../scripts/lib/carriageway-buildings.mjs';

const read = p => readFileSync(new URL('../' + p, import.meta.url)), json = p => JSON.parse(read(p)), id = 'sinchon-yonsei-ro';
assert.equal(registry().text, read('public/data/building-colors.json').toString(), 'run node scripts/sinchon/build.mjs');
const FIELDS = ['roof', 'accent', 'wall', 'style', 'floors', 'bayWidth', 'windows'], seen = new Set(), ours = json('public/data/building-colors.json').buildings, O = json('public/chunks/manifest.json').origin;
for (const a of AREAS) for (const e of json(`data/sinchon/${a}.json`).buildings) {
  const [chunk, i] = e.id.split('/'), all = buildingsOf(chunk), b = all[+i], [x, z] = centre(b.pts);
  assert.ok(!seen.has(e.id), `${e.id} twice`); seen.add(e.id);
  assert.ok(e.source && (e.estimated || []).every(k => FIELDS.includes(k) && e[k] !== undefined), `${e.n}: source and estimates`);
  if (e.floors) assert.ok(b.h / e.floors > 2.3 && b.h / e.floors < 6.5, `${e.n}: ${e.floors} storeys in ${b.h.toFixed(1)} m`);
  assert.equal(all.filter(q => { const [u, v] = centre(q.pts); return Math.hypot(u - x, v - z) < 2; }).length, 1, `${e.n}: another building has the same centre`);
  // the game takes the first entry that fits, so no older one may lie over it
  assert.equal(ours.find(q => q.lat && Math.hypot((q.lon - O.lon) * O.kx - x, (O.lat - q.lat) * O.kz - z) < q.r).n, e.n, `${e.n}: covered by another entry`);
}
assert.equal(areaOf(-3617, 1100), 'sinchon-yonsei'); assert.equal(areaOf(-3750, 980), 'sinchon-myeongmul'); assert.equal(areaOf(-3640, 1360), 'sinchon-south'); assert.equal(areaOf(-3995, 1000), 'seogang');
assert.equal(FILES.filter(f => f.startsWith('sinchon-')).length, 3);

execFileSync(process.execPath, ['scripts/sinchon/gen-yonsei-ro.mjs', '--check'], { stdio: 'pipe' });
for (const [chunk, rows] of Object.entries(json('data/sinchon/outlines.json').hidden)) for (const { index } of rows) assert.ok(isHiddenFootprint(buildingsOf(chunk)[index].pts), `${chunk}/${index}: the plain block still stands in the model`);
const catalog = json('public/data/landmarks-meta.json'), meta = catalog.meta.find(m => m.id === id), glb = read('public/' + meta.glb), stats = inspectGlb(glb), file = `contributions/assets/${id}.json`;
assert.ok(meta.approxDims && meta.approxFacade && meta.inline && meta.keepShopFronts, 'estimates are marked and the shops of the map stay');
assert.equal(json('public/i18n/en.json')[meta.name], 'Buildings on Yonsei-ro, Sinchon');
assert.equal(catalog.farShapes[id].length, catalog.skyline.walls[id].length);
const { errors, warnings } = checkManifestDoc(json(file), id, file, f => read('public/' + f));
assert.deepEqual([...errors, ...warnings], []);
assert.ok(stats.tris <= 17000 && stats.drawCalls === 2 && glb.length < 6e5, `${stats.tris} triangles, ${stats.drawCalls} draws, ${glb.length} bytes`);
// Church and culture centre are solid: a point inside each lies in one of the model's outlines.
const X = (meta.lon - O.lon) * O.kx, Z = (O.lat - meta.lat) * O.kz, inside = (x, z, p) => p.reduce((c, [a, b], i) => { const [u, v] = p[(i + p.length - 1) % p.length]; return b > z !== v > z && x < (u - a) * (z - b) / (v - b) + a ? !c : c; }, false);
for (const [x, z, what] of [[-3560, 812, 'church'], [-3578.8, 804.5, 'north tower'], [-3578.2, 823, 'south tower'], [-3780, 1070, 'culture centre']]) assert.ok(meta.coll.some(c => inside(x - X, z - Z, c.pts)), what + ' can be walked through');
console.log(`sinchon: ok, ${seen.size} buildings, ${stats.tris} triangles, ${glb.length} bytes`);
