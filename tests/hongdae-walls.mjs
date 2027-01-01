// Hongdae's walls, storeys and fronts read from road view: the lists agree with the map and with the files the game reads.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { AREAS, registry } from '../scripts/hongdae/build.mjs';
import { buildingsOf } from '../scripts/snu-station/build.mjs';
import { raiseRows } from '../scripts/lib/raise-rows.mjs';
const json = p => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url)));

const { text, n } = registry();
assert.equal(text, fs.readFileSync(new URL('../public/data/building-colors.json', import.meta.url), 'utf8'), 'run node scripts/hongdae/build.mjs');
assert.equal(raiseRows({ file: 'data/hongdae/heights.json', tag: 'hongdae-heights', check: true }), 0, 'run node scripts/hongdae/heights.mjs');

const seen = new Set();
for (const a of AREAS) for (const e of json(`data/hongdae/walls/${a}.json`).buildings) {
  assert(!seen.has(e.id), `${e.id}: listed twice`); seen.add(e.id);
  assert(e.source && e.estimated.includes('wall'), `${e.id}: a colour read by eye is an estimate, with its source`);
  const [tile, i] = e.id.split('/'), storey = buildingsOf(tile)[+i].h / e.floors;
  assert(storey > 2.3 && storey < 6.3, `${e.id} ${e.n}: ${e.floors} storeys of ${storey.toFixed(1)} m`);
  assert(!['frames', 'columns', 'stripe'].includes(e.windows), `${e.id}: ${e.windows} paints the columns of a new apartment tower`);
  // A bluish wall that is not glass is drawn in another colour: the wall shader takes it for cladding.
  const [r, g, b] = [1, 3, 5].map(k => (parseInt(e.wall.slice(k, k + 2), 16) / 255) ** 2.2);
  if (e.style !== 'glass') assert((b - r) / (r + g + b) < .055, `${e.id}: ${e.wall} is too blue`);
}
assert.equal(seen.size, n);

let seenFronts = 0;
for (const a of ['red-road', 'station', 'club']) for (const w of json(`data/hongdae/fronts/hongdae-${a}.json`).walls) {
  assert(w.note, `${w.at}: ${w.note}`);
  if (w.note.startsWith('road view of June 2026')) seenFronts += w.bays.filter(Boolean).length;
}
assert(seenFronts > 400);
// A registered wall keeps its own material above the top windows, instead of the brick or cladding its colour would get.
const worker = fs.readFileSync(new URL('../src/chunk-worker.js', import.meta.url), 'utf8');
assert(worker.includes('eq(wallB, facadeTop, top, cc, plainDet)') && worker.includes('y0, y1, ac, plainDet)'));
assert(fs.readFileSync(new URL('../data/shaders/streamer-shaders/wall.1.1.glsl', import.meta.url), 'utf8').includes('>=.125&&!(vR01D>5500.&&vR01D<7500.)'), 'red panels turn into brick');
console.log('hongdae walls:', n, 'buildings,', seenFronts, 'fronts seen in road view');
