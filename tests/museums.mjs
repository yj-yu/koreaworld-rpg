// Museums outside Seoul: every fact names its source, sizes on the labels are those of the shapes, doors stand on open ground before the right building, and the days
// of rest follow their rules.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { wings } from '../public/museums/seoul/collection.js';
import { seoul } from '../public/museums/seoul.js';
import { PLACES } from '../public/museums/places.js';
import { hoursOn, restsOn, stateOf } from '../public/museums/rules.js';
import { SHAPES } from '../public/museums/shapes/index.js';
import { AGES } from '../public/museums/shapes/clay.js';
import { boardLines, closedText, deskLines, hallLines, pieceLines } from '../public/museums/text.js';
import { dateOf, dayNumber } from '../public/visit/east/when.js';
import { cellOf, inPoly } from '../scripts/lib/korea-cells.mjs';
import { createGround } from '../scripts/lib/retreats/ground.mjs';

const read = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));
execFileSync(process.execPath, ['scripts/bake-museums.mjs', '--check'], { cwd: new URL('..', import.meta.url), stdio: 'pipe' });
const sources = read('data/museums/sources.json'), en = read('public/i18n/en.json'), table = PLACES.map(([id]) => read(`data/museums/${id}.json`)), baked = PLACES.map(([id]) => read(`public/data/museums/${id}.json`)), byId = id => baked.find(m => m.id === id);
const pieces = m => [...m.halls.flatMap(h => h.show), ...(m.yard || [])];
assert.equal(fs.readdirSync(new URL('../public/data/museums/', import.meta.url)).length, PLACES.length, 'a file for every door and no other');

const used = new Set(table.flatMap(m => m.at));
for (const s of Object.keys(sources)) assert(used.has(s) && /https:\/\//.test(sources[s]), `source ${s}`);
const L = s => { assert(en[s], `${s}: no English`); return s; };
const told = (id, lines) => { for (const [text, slots] of lines) { L(text); for (const [, k] of text.matchAll(/\{(\w+)\}/g)) assert(slots[k] != null && slots[k] !== '', `${id}: ${text} lacks ${k}`); } };
for (const m of table) {
  assert(m.at.length >= 2 && m.at.every(a => sources[a]), `${m.id}: sources`);
  assert(m.est.length >= 2, `${m.id}: says what is estimated`);
  assert(m.halls.length >= 2 && m.halls.length <= 5 && m.halls.some(h => h.show.length), m.id);
  for (const h of m.halls) { assert(AGES.includes(h.age), h.ko); L(h.ko); told(m.id, hallLines(h)); }
  for (const q of pieces(m)) {
    told(m.id, pieceLines(q, L));
    if (!q.dims.length) assert(m.est.some(e => /크기/.test(e)), `${q.ko}: a size without a source is named as an estimate`);
    if (!q.k) continue;
    assert(SHAPES[q.k], `${q.ko}: ${q.k}`);
    for (const need of SHAPES[q.k][1].split(' ')) assert(q.size[need] > 0, `${q.ko}: ${need}`);
    // the first published size is that of the shape
    if (q.dims.length && q.k !== 'face') assert(Object.values(q.size).some(v => Math.abs(v * 100 - q.dims[0][1]) < .11), `${q.ko}: ${q.dims[0]} is not in ${JSON.stringify(q.size)}`);
  }
  told(m.id, [...boardLines(m, m.hours, L), ...deskLines(m, L)]);
}
for (const s of ['rest', 'early', 'late', 'shut']) told(s, [closedText(s, [9, 18])]);
assert.equal(new Set(table.flatMap(pieces).map(q => q.ko)).size, table.flatMap(pieces).length, 'no piece is in two museums');

// ---- doors: on open ground, near the model or the building of the museum, with a road in reach
const heroes = read('public/data/world-static.json').heroLandmarks, metas = read('public/data/landmarks-meta.json').meta, O = read('public/chunks/manifest.json').origin;
const walls = m => { // walls of the museum's model that rise from the ground, as outlines on the map
  const h = heroes.find(q => q.id === m.gate.hero), t = metas.find(q => q.id === m.gate.hero), ry = t.ry || 0, x = (h.lon - O.lon) * O.kx, z = -(h.lat - O.lat) * O.kz;
  return t.coll.flatMap(c => { const [pts, high, low] = Array.isArray(c) ? [[[c[0], c[2]], [c[1], c[2]], [c[1], c[3]], [c[0], c[3]]], c[4], c[6]] : [c.pts, c.h, c.low]; return high > 2.6 && !low ? [pts.flatMap(([u, v]) => [x + Math.cos(ry) * u + Math.sin(ry) * v, z - Math.sin(ry) * u + Math.cos(ry) * v])] : []; });
};
table.forEach((m, i) => {
  const { gate: g } = baked[i], [, px, pz] = PLACES[i];
  assert(Math.hypot(px - g.x, pz - g.z) < 1);
  assert(createGround(g.x, g.z).roads(g.x, g.z, 260).length, `${m.id}: no road`);
  if (m.gate.hero) {
    const W = walls(m);
    assert(!W.some(P => inPoly(g.x, g.z, P)), `${m.id}: the door is inside a wall`);
    let hit = false;
    for (let d = 0; d < 22; d += .5) hit ||= W.some(P => inPoly(g.x - Math.sin(g.yaw) * d, g.z - Math.cos(g.yaw) * d, P));
    assert(hit, `${m.id}: the door does not lead into the building`);
    for (const q of baked[i].yard || []) if (q.k) assert(!W.some(P => inPoly(q.x, q.z, P)), `${q.ko}: in a wall`);
  } else {
    const inside = d => { const x = g.x - Math.sin(g.yaw) * d, z = g.z - Math.cos(g.yaw) * d; return cellOf(Math.floor(x / 500), Math.floor(z / 500)).b.some(P => inPoly(x, z, P)); };
    assert(!inside(0) && inside(3), `${m.id}: the porch stands at the wall`);
    assert(g.portal);
  }
});

// ---- days of rest and hours
const day = (y, m, d, h = 12) => ({ ...dateOf(dayNumber(y, m, d)), h }), rests = (id, ...d) => restsOn(byId(id), day(...d));
assert(rests('gongju', 2026, 12, 28) && !rests('gongju', 2026, 12, 29), 'a Monday and the day after');
assert(!rests('gongju', 2026, 5, 25) && rests('gongju', 2026, 5, 26), 'a holiday on Monday moves the rest to Tuesday');
assert(!rests('daegu', 2026, 8, 17) && rests('daegu', 2026, 8, 18), 'the substitute for Liberation Day');
assert(!rests('gyeongju', 2026, 12, 28) && rests('gyeongju', 2026, 11, 9) && !rests('gyeongju', 2026, 11, 2) && rests('gyeongju', 2027, 3, 8), 'second Mondays of March and November');
assert(!rests('gwangju', 2026, 12, 28) && !rests('jeonju', 2026, 12, 28));
for (const m of baked) {
  for (const d of [[2027, 1, 1], [2027, 2, 7], [2026, 9, 25]]) assert(rests(m.id, ...d), `${m.id}: open on ${d}`);
  let n = 0;
  for (let k = 0; k < 365; k++) n += restsOn(m, dateOf(dayNumber(2026, 1, 1) + k));
  assert(m.rest.week ? n > 48 && n < 58 : n >= 3 && n <= 5, `${m.id}: ${n} days of rest in a year`);
}
L(seoul.welcome);
assert.equal(seoul.roomCount, 35);
for (const room of wings.flat(2)) {
  for (const item of room.pieces) {
    told(seoul.id, [['{room} / {name}', { room: L(room.room), name: L(item.ko) }], [item.note]]);
  }
}
told(seoul.id, boardLines(seoul, seoul.hours, L));
told(seoul.id, deskLines(seoul, L));
for (const h of seoul.halls) told(seoul.id, hallLines(h));
for (const q of pieces(seoul)) told(seoul.id, pieceLines(q, L));
assert.equal(stateOf(seoul, day(2026, 12, 7)), 'rest');
assert.equal(stateOf(seoul, day(2026, 12, 14, 17)), 'late');
assert.equal(stateOf(seoul, day(2026, 12, 30, 20)), 'open');
assert.equal(stateOf(seoul, day(2026, 12, 26, 20.5)), 'late');
const state = (id, h, ...d) => stateOf(byId(id), day(...(d.length ? d : [2026, 12, 30]), h));
assert.deepEqual([8.9, 9, 17.4, 17.5, 18].map(h => state('buyeo', h)), ['early', 'open', 'open', 'late', 'shut']);
assert.deepEqual([9.5, 10].map(h => state('jeonju', h)), ['early', 'open']);
assert.deepEqual(hoursOn(byId('gyeongju'), day(2026, 6, 6)), [10, 20], 'a Saturday in June');
assert.deepEqual(hoursOn(byId('gyeongju'), day(2026, 12, 5)), [10, 18]);
console.log(`museums: ${baked.length}, ${baked.flatMap(m => m.halls).length} halls, ${baked.flatMap(pieces).length} pieces`);
