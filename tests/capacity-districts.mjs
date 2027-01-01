// node --test tests/capacity-districts.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { inflateRawSync } from 'node:zlib';
import { capacityDistricts } from '../scripts/lib/capacity-districts.mjs';
import { O } from '../scripts/lib/korea-cells.mjs';
import { decodeKCap } from '../public/npc/region-pop.js';

const read = file => readFileSync(new URL('../public/' + file, import.meta.url));
const gov = JSON.parse(read('data/gov/korea-gov.json'));
const districts = gov.units.filter(u => u.short !== '서울');
const meta = JSON.parse(read('data/npc/korea-capacity.json'));
const centre = (short, name, dx = 0) => ({
  short, prov: short, name, lat: O.lat - 250 / O.kz, lon: O.lon + (250 + dx) / O.kx,
});
const choices = names => ({ names: ['', ...names], at: x => Math.floor(x / 500) + 1 });

test('cell centre, province and administrative status determine the district', () => {
  const units = [
    centre('경남', '고성군'), centre('강원', '고성군'),
    centre('경기', '수원시'), centre('세종', '세종특별자치시'),
    { ...centre('전남광주', '동구'), prov: '광주' },
  ];
  const names = ['강원 고성군', '경기 수원시 장안구', '세종시', '전남광주 동구'];
  const areas = choices(names);
  const coordinates = [];
  const choose = capacityDistricts(units, [], {
    areas: { names: areas.names, at(x, z) { coordinates.push([x, z]); return areas.at(x); } }
  });
  assert.deepEqual(names.map((_, i) => choose(i, -1)), [1, 2, 3, 4]);
  assert.deepEqual(coordinates[0], [250, -250]);
  assert.throws(() => capacityDistricts(units.slice(1), [], { areas: choices(['경남 고성군']) }), /Unmapped/);
  assert.throws(() => capacityDistricts([...units, units[0]], [], { areas }), /distinct/);
});

test('new wards without population borrow an anchor only in their own province', () => {
  const units = [centre('경기', '김포시'), centre('인천', '서해구', 3000)];
  const areas = { names: ['', '인천 검단구'], at: () => 1 };
  const audit = {};
  const choose = capacityDistricts(units, ['인천 검단구'], { areas, audit });
  assert.equal(choose(0, 0), 1);
  assert.equal(choose(-200, 0), -1);
  assert.equal(audit.proxy, 1);
  assert.equal(audit.crossProvince, 1);
  assert.equal(audit.dropped, 1);
});

test('unidentified land keeps the distance limit and earns no island hint', () => {
  const islands = new Map();
  const areas = { names: [''], at: () => 0 };
  const choose = capacityDistricts([centre('강원', '철원군')], [], { areas, islands });
  assert.equal(choose(0, 0), 0);
  assert.equal(choose(0, 86), 0); // outside the normal NPC window but within 45 km
  assert.equal(choose(0, 100), -1);
  assert.equal(islands.size, 0);
});

test('conflicting isolated districts must not silently overwrite a tile owner', () => {
  const units = [centre('전남광주', '여수시'), centre('전남광주', '고흥군')];
  const islands = new Map();
  const areas = choices(['전남광주 여수시', '전남광주 고흥군']);
  const choose = capacityDistricts(units, [], { areas, islands });
  choose(0, 300);
  assert.throws(() => choose(1, 300), /Ambiguous/);
});

test('real SGIS districts restore western islands and correct mainland assignments', () => {
  const audit = {}, islands = new Map();
  const choose = capacityDistricts(districts, gov.noPop, { audit, islands });
  function owner(gx, gz, slot) {
    const i = choose(gx * 32 + (slot & 31), gz * 32 + (slot >> 5));
    return districts[i].short + ' ' + districts[i].name;
  }
  assert.equal(owner(-7, -1, 256), '인천 옹진군');
  assert.equal(owner(-9, 19, 1009), '전남광주 신안군');
  assert.equal(owner(6, 17, 259), '경남 사천시');
  assert.equal(owner(8, 6, 876), '경북 안동시');
  assert.equal(audit.restored, 2);
  assert.equal(audit.moved, 2);
  assert.equal(islands.size, 2);
  for (const expected of islands.values()) {
    assert.deepEqual(meta.islands.find(([x, z]) => x === expected[0] && z === expected[1]), expected);
  }
});

test('published index matches every decoded v1 row and retains bounded tile sizes', () => {
  const listed = new Set();
  let chunks = 0, residents = 0, jobs = 0;
  assert.equal(meta.schema, 'koop.korea-capacity.v1');
  assert.equal(meta.est, true);
  assert.equal(meta.tiles.length % 2, 0);
  for (let i = 0; i < meta.tiles.length; i += 2) {
    const key = meta.tiles[i] + '_' + meta.tiles[i + 1];
    assert.ok(!listed.has(key));
    listed.add(key);
    const tile = inflateRawSync(read('korea/cp_' + key + '.bin'));
    const rows = decodeKCap(tile.buffer.slice(tile.byteOffset, tile.byteOffset + tile.byteLength));
    assert.ok(rows.size > 0 && rows.size <= 1024);
    assert.equal(tile.length, 8 + 16 * rows.size);
    assert.equal(tile.readUInt16LE(6), 0);
    for (const [slot, [res, work]] of rows) {
      assert.ok(slot >= 0 && slot < 1024);
      chunks++;
      residents += res;
      jobs += work;
    }
  }
  assert.deepEqual([chunks, residents, jobs], [meta.chunks, meta.residents, meta.jobs]);
  const islands = new Set();
  assert.ok(Buffer.byteLength(JSON.stringify(meta.islands)) <= 1024);
  for (const [x, z, short, name] of meta.islands) {
    const key = x + '_' + z;
    assert.ok(listed.has(key) && !islands.has(key));
    assert.ok(districts.some(u => u.short === short && u.name === name));
    islands.add(key);
  }
});
