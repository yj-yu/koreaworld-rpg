// node --test tests/capacity-ages.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { ageRegister, capacityAges } from '../scripts/lib/capacity-ages.mjs';
import { capacityDistricts } from '../scripts/lib/capacity-districts.mjs';
import { O } from '../scripts/lib/korea-cells.mjs';
import { ROLE, ROLE_MIX } from '../public/npc/citizen-sim.js';
import { buildKR, packedKCap, regionPopulation, tilesFor } from '../public/npc/region-pop.js';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const json = name => JSON.parse(read('public/data/' + name + '.json'));
const records = [json('gov/korea-gov'), json('economy/national'), json('korea-demography')];
const idx = json('npc/korea-capacity');
const { ages, ...legacy } = idx;
const model = buildKR(...records, idx);
const previous = buildKR(...records, legacy);
const toLL = (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx];
const approx = (a, b) => assert.ok(Math.abs(a - b) < 1e-10, a + ' != ' + b);

test('MOIS ages distinguish homonymous counties and retain the actual Seoul comparison', () => {
  const source = JSON.parse(read('data/social/korea-sigungu-age-2026-11.json'));
  source.rows.reverse();
  const { byName, seoul } = ageRegister(source);
  assert.deepEqual(seoul, [9267084, 787559, 1974574]);
  assert.deepEqual(ages.seoul, seoul);
  assert.notDeepEqual(byName.get('경남 고성군'), byName.get('강원 고성군'));
  assert.equal(byName.get('인천 옹진군').senior, 7388 / 19228);
  assert.equal(byName.get('인천 영종구').young, 18975 / 140323);
  const row = source.rows.find(r => r[0] === '28720');
  source.rows.push(row);
  assert.throws(() => ageRegister(source), /Invalid age code/);
  source.rows.pop();
  row[source.cols.indexOf('age65p')] = row[2];
  assert.throws(() => ageRegister(source), /Invalid age counts/);
});

test('a ward with a neighbouring housing anchor uses its own age register', () => {
  const units = [{ short: '인천', name: '서해구', lat: O.lat, lon: O.lon }];
  const areas = { names: ['', '인천 검단구'], at: x => x < 500 ? 1 : 0 };
  const choose = capacityDistricts(units, ['인천 검단구'], { areas });
  const cell = {};
  assert.equal(choose(0, 0, cell), 0);
  assert.equal(cell.district, '인천 검단구');
  assert.equal(choose(1, 0, cell), 0);
  assert.equal(cell.district, undefined, 'a centre estimate cannot turn into a verified age match');
});

test('district shares use rounded occupied capacity and preserve unverified weight', () => {
  const byName = new Map([
    ['a', { young: .2, senior: .1 }],
    ['b', { young: .04, senior: .5 }],
  ]);
  const groups = capacityAges({ byName, seoul: ages.seoul });
  groups.add('-1_0', 'a', 100);
  groups.add('-1_0', 'b', 300);
  groups.add('-1_0', 'unknown', 100);
  groups.add('1_0', 'unknown', 50);
  groups.add('2_0', 'a', 0);
  const index = [2, 0, -1, 0, 1, 0], audit = {};
  const block = groups.encode(index, audit);
  assert.deepEqual([...Buffer.from(block.data, 'base64')], [0, 0, 0, 20, 102, 204, 0, 0, 0]);
  assert.equal(audit.knownResidents, 400);
  assert.equal(audit.unverifiedResidents, 150);
  const partial = buildKR(...records, { tiles: index, ages: block });
  const pi = records[2].provinces.indexOf('경기');
  const at = partial.mixOf(pi, 500, 500 * 204, 500 * 204 * 20, 500 * 204 * 102);
  const ratio = (weights, role) => weights[role] / weights[ROLE.WORKER] * ROLE_MIX[ROLE.WORKER] / ROLE_MIX[role];
  const fallback = previous.mixOf(pi);
  approx(ratio(at, ROLE.CHILD), .8 * 20 / 255 / partial.ages.young + .2 * ratio(fallback, ROLE.CHILD));
  approx(ratio(at, ROLE.RETIREE), .8 * 102 / 255 / partial.ages.senior + .2 * ratio(fallback, ROLE.RETIREE));
  approx(at.reduce((a, b) => a + b, 0), 1);
});

test('invalid optional metadata cannot block the provincial or kernel fallback', () => {
  for (const bad of [undefined, { ...ages, v: 2 }, { ...ages, seoul: [100, 0, 20] },
    { ...ages, data: ages.data.slice(4) }, { ...ages, data: '?'.repeat(ages.data.length) }]) {
    const kr = buildKR(...records, { ...legacy, ages: bad });
    assert.equal(kr.ages, undefined);
    assert.deepEqual(kr.mixOf(3), previous.mixOf(3));
  }
  assert.deepEqual(model.mixOf(3, 100, 0, 0, 0), previous.mixOf(3));
  assert.deepEqual(buildKR(...records).mixOf(3), previous.mixOf(3));
  assert.deepEqual(buildKR(records[0], records[1], { provinces: [] }).mixOf(-1), ROLE_MIX);
});

function visit(kr, cx, cz) {
  const keys = tilesFor(kr, cx, cz, 28);
  const cache = new Map(keys.map(k => {
    const bytes = inflateRawSync(read('public/korea/cp_' + k + '.bin'));
    return [k, packedKCap(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length))];
  }));
  return regionPopulation(kr, cx, cz, { RW: 28, toLL, tile: key => cache.get(key) });
}

test('real island windows change roles in both directions without changing capacity or agent count', () => {
  assert.ok(Buffer.byteLength(JSON.stringify(ages)) < 2500);
  assert.ok(model.ages.cells.byteLength <= 6 * 1024);
  assert.equal(ages.data.length, 2 * idx.tiles.length);
  for (const [x, z, sign] of [[-224, -24, 1], [-272, 640, 1], [-120, 808, -1]]) {
    const before = visit(previous, x, z), after = visit(model, x, z);
    assert.equal(after.N, before.N);
    assert.equal(after.realPerAgent, before.realPerAgent);
    assert.deepEqual(after.cap, before.cap);
    assert.deepEqual(after.region.unitOf, before.region.unitOf);
    const seniors = p => p.role.filter(role => role === ROLE.RETIREE).length;
    const kids = p => p.role.filter(role => role === ROLE.STUDENT || role === ROLE.CHILD).length;
    assert.ok((seniors(after) - seniors(before)) * sign > 0);
    assert.ok((kids(after) - kids(before)) * sign < 0);
    assert.deepEqual(visit(model, x, z).role, after.role);
  }
});
