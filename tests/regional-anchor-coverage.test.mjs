import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { gzipSync } from 'node:zlib';
import { hashString, npkTrait, setNpcTemplates } from '../public/npc/core.js';
import { attachRoutine } from '../public/npc/work-day.js';
import { regionalize, regionPlaces, regionPool, STOP_KM } from '../public/npc/regional-citizen.js';
import { accessible, inWater } from '../scripts/lib/regional-anchors.mjs';

const read = path => JSON.parse(readFileSync(new URL('../public/data/' + path + '.json', import.meta.url)));
const { regions, places } = read('korea-atlas');
const templates = read('npc/templates');
const { dryBearings, ...original } = templates;
const { citizens } = read('npc/seoul-citizens');
const routines = read('npc/routines');
setNpcTemplates(templates);
for (const n of citizens) attachRoutine(n, routines);
const sources = regionPlaces(places.map(([name, , kind, lat, lon]) => ({ name, kind, lat, lon })));
const coordinates = p => p.lat + ',' + p.lon;
const real = new Set(sources.map(coordinates));
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lon - b.lon) * 111 * Math.cos(a.lat * Math.PI / 180));

test('all live profiles keep their identity, radius, land locations and real destinations', t => {
  const changed = { home: 0, work: 0, leisure: 0, shelter: 0 };
  const areas = new Set(), provinces = new Set();
  let people = 0, nearby = 0, named = 0;
  for (const [sido, sigungu, lat, lon] of regions) {
    if (sido === '서울') continue;
    const reg = { sido, sigungu, lat, lon };
    const pool = data => regionPool(citizens, reg, sources, data, hashString, npkTrait);
    const before = pool(original), after = pool(templates);
    assert.equal(after.length, before.length);
    for (let i = 0; i < before.length; i++) {
      const { anchors: old, ...oldIdentity } = before[i];
      const { anchors: next, ...identity } = after[i];
      assert.deepEqual(identity, oldIdentity);
      let moved = false;
      for (const [role, p] of Object.entries(old)) {
        const q = next[role];
        assert.equal(q.label, p.label);
        if (real.has(coordinates(p))) {
          assert.deepEqual(q, p);
          named++;
          if (role === 'shelter') assert(km(p, next.home) <= STOP_KM);
        }
        if (coordinates(q) === coordinates(p)) continue;
        assert(inWater(p), 'an existing land position moved');
        assert(accessible(q), 'a corrected destination lacks dry ground or a nearby road');
        assert(Math.abs(km(reg, p) - km(reg, q)) < .0002, 'the original distance is kept to 6-decimal rounding');
        if (role === 'work' && km(reg, q) <= .65) nearby++;
        changed[role]++;
        moved = true;
      }
      if (moved) {
        people++;
        provinces.add(sido);
        areas.add(sido + ' ' + sigungu);
      }
    }
  }
  assert(people > 1000 && nearby > 50 && named > 1000);
  assert(areas.size >= 40 && provinces.size >= 10);
  assert(Object.values(changed).every(n => n > 0));
  t.diagnostic(JSON.stringify({ changed, people, nearby, named, areas: areas.size, provinces: provinces.size }));
});

test('small sorted corrections are independent of roster order and absent for custom centres', () => {
  const data = JSON.stringify(dryBearings);
  assert(data.length < 15000);
  assert(gzipSync(data).length < 10000);
  for (const row of Object.values(dryBearings)) {
    assert.match(row, /^(?:[0-9a-z]{6})+$/);
    let last = -1;
    for (let i = 0; i < row.length; i += 6) {
      const key = parseInt(row.slice(i, i + 4), 36);
      assert(last < key && key < 5 * 36000);
      assert(parseInt(row.slice(i + 4, i + 6), 36) < 360);
      last = key;
    }
  }
  const [sido, sigungu, lat, lon] = regions.find(r => r[1] === '속초시');
  const reg = { sido, sigungu, lat, lon };
  const list = seq => regionPool(seq, reg, sources, templates, hashString, npkTrait);
  const expected = list(citizens);
  const reversed = list([...citizens].reverse()).reverse();
  for (let i = 0; i < citizens.length; i++) {
    const single = (r, data) => regionalize(citizens[i], r, sources, data, hashString, npkTrait(citizens[i]));
    assert.deepEqual(reversed[i].anchors, expected[i].anchors);
    assert.deepEqual(single(reg, templates).anchors, expected[i].anchors);
    const other = { ...reg, lat: lat + .01 };
    assert.deepEqual(single(other, templates).anchors, single(other, original).anchors);
  }
});
