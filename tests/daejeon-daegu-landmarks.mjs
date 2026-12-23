// Hanbit Tower: an upright stone shaft with one ring and a pale spire. File, licence and budget are checked by tests/bespoke-landmarks.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';

const read = f => JSON.parse(readFileSync('public/data/' + f, 'utf8')), id = 'daejeon-hanbit-tower';
const [hero] = read('world-static.json').heroLandmarks.filter(h => h.id === id), [meta] = read('landmarks-meta.json').meta.filter(m => m.id === id);
assert.equal(hero.name, '대전 한빛탑');
assert.equal(hero.gu, '대전 유성구');
assert.ok(Math.abs(hero.h - 93) < 1, 'published height of 93 m');
assert.ok(meta.near >= 1600 && meta.approxFacade && meta.approxDims);
const stats = inspectGlb(readFileSync('public/' + meta.glb));
assert.ok(stats.drawCalls === 1 && stats.tris < 10000, `${stats.drawCalls} draws, ${stats.tris} triangles`);
assert.ok(meta.emissiveNight > 0, 'night lights');
console.log('[PASS] Hanbit Tower', stats.tris);
