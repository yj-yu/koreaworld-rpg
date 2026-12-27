// The model of the fronts on Insadong-gil: rebuilt byte for byte, inside its budget, with the shops of the map kept behind it.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { checkManifestDoc, inspectGlb } from '../public/contribute/asset-checks.mjs';

execFileSync(process.execPath, ['scripts/jongno/gen-insadong.mjs', '--check'], { stdio: 'pipe' });
const read = p => readFileSync(new URL('../' + p, import.meta.url)), json = p => JSON.parse(read(p)), id = 'jongno-insadong-fronts';
const catalog = json('public/data/landmarks-meta.json'), meta = catalog.meta.find(m => m.id === id), glb = read('public/' + meta.glb), stats = inspectGlb(glb), file = `contributions/assets/${id}.json`;
assert.ok(meta.approxDims && meta.approxFacade, 'estimates are marked');
assert.ok(meta.inline && meta.keepShopFronts, 'the shops of the map stay');
assert.equal(json('public/i18n/en.json')[meta.name], 'Insadong-gil building fronts');
assert.equal(catalog.farShapes[id].length, catalog.skyline.walls[id].length);
const { errors, warnings } = checkManifestDoc(json(file), id, file, f => read('public/' + f));
assert.deepEqual([...errors, ...warnings], []);
// Its shadow draws the same triangles once more: together they stay under 20,000.
assert.ok(stats.tris <= 10000 && stats.drawCalls === 2 && glb.length < 1e6, `${stats.tris} triangles, ${stats.drawCalls} draws, ${glb.length} bytes`);
console.log(`jongno insadong fronts: ok, ${stats.tris} triangles, ${glb.length} bytes`);
