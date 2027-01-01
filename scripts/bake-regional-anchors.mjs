// node scripts/bake-regional-anchors.mjs [--write]
// Reuse the existing NPC templates request. Only generated bearings are
// published, with no runtime land-cover, building or road reads.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { hashString, npkTrait, setNpcTemplates } from '../public/npc/core.js';
import { regionPool, regionPlaces } from '../public/npc/regional-citizen.js';
import { attachRoutine } from '../public/npc/work-day.js';
import { syntheticPoints, inWater, dryBearing } from './lib/regional-anchors.mjs';

const file = new URL('../public/data/npc/templates.json', import.meta.url);
const read = name => JSON.parse(readFileSync(new URL('../public/data/' + name + '.json', import.meta.url)));
const text = readFileSync(file, 'utf8');
const templates = JSON.parse(text);
delete templates.dryBearings;
setNpcTemplates(templates);
const { regions, places } = read('korea-atlas');
const choices = regionPlaces(places.map(([name, , kind, lat, lon]) => ({ name, kind, lat, lon })));
const { citizens } = read('npc/seoul-citizens');
const routines = read('npc/routines');
for (const citizen of citizens) attachRoutine(citizen, routines);

const fixed = {}, missed = {}, table = {};
const digits = (n, width) => n.toString(36).padStart(width, '0');
for (const [sido, sigungu, lat, lon] of regions) {
  if (sido === '서울') continue;
  const reg = { sido, sigungu, lat, lon };
  const fixes = new Map();
  for (const n of regionPool(citizens, reg, choices, templates, hashString, npkTrait)) {
    const h = hashString(sido + '|' + sigungu + '|' + n.base) >>> 0;
    const specs = syntheticPoints(n, reg, h);
    const stop = specs.some(s => s.role === 'shelter') ? null : n.anchors.shelter;
    for (const spec of specs) {
      if (!inWater(spec.point)) continue;
      const { key, role } = spec;
      const angle = dryBearing(reg, spec, role === 'home' && stop);
      const count = angle === undefined ? missed : fixed;
      count[role] = (count[role] || 0) + 1;
      if (angle === undefined) continue;
      if (fixes.has(key)) assert.equal(fixes.get(key), angle);
      fixes.set(key, angle);
    }
  }
  if (fixes.size) {
    const id = lat + ',' + lon;
    assert(!table[id], 'ambiguous atlas centre ' + id);
    table[id] = [...fixes].sort(([a], [b]) => a - b).map(([k, a]) => digits(k, 4) + digits(a, 2)).join('');
  }
}
assert(fixed.home && fixed.work && Object.keys(table).length > 1);
const plain = text.replace(/^  "dryBearings": \{[^\n]*\},\r?\n/m, '');
const output = plain.replace(/^(\{\r?\n)/, '$1  "dryBearings": ' + JSON.stringify(table) + ',\n');
assert.deepEqual(JSON.parse(output), { ...templates, dryBearings: table });
if (process.argv.includes('--write')) writeFileSync(file, output);
else assert(output === text, 'Run node scripts/bake-regional-anchors.mjs --write');
console.log({ regions: Object.keys(table).length, fixed, missed,
  bytes: output.length - plain.length, gzip: gzipSync(output).length - gzipSync(plain).length });
