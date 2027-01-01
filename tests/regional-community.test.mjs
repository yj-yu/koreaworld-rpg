import assert from 'node:assert/strict';
import test from 'node:test';
import { community } from '../scripts/regional-services/community.mjs';
import { decodeSigns } from '../scripts/regional-services/signs.mjs';

function sampleTile() {
  const label = Buffer.from('고성약국');
  const header = 4 + 1025 * 4;
  const buildings = Buffer.alloc(2 + 10 + 16);
  buildings.writeUInt16LE(2);
  buildings[12] = 3; // Rectangle, then a three-vertex footprint.
  const record = Buffer.alloc(7);
  record[0] = 1;
  record.writeUInt16LE(251 * 64, 1);
  record.writeUInt16LE(252 * 64, 3);
  record[5] = 2;
  record[6] = label.length;
  const tile = Buffer.concat([Buffer.alloc(header), buildings, record, label]);
  tile.write('SKRB');
  for (let slot = 0; slot <= 1024; slot++) {
    tile.writeUInt32LE(slot <= 33 ? header : tile.length, 4 + slot * 4);
  }
  return tile;
}

test('SKRB mixed building forms, signed tile origin and multibyte labels', () => {
  assert.deepEqual([...decodeSigns(sampleTile(), -1, 2)], [
    { name: '고성약국', category: 2, x: -15499, z: 32502 },
  ]);
});

test('broken SKRB offsets and label lengths cannot consume the next slot', () => {
  const tile = sampleTile();
  tile.writeUInt32LE(tile.length - 1, 4 + 34 * 4);
  assert.throws(() => [...decodeSigns(tile, 0, 0)], /record.*slot 33/);
  assert.throws(() => [...decodeSigns(tile.subarray(0, -1), 0, 0)], /header/);
});

const sign = (name, category = 2, x = 500, z = 20000) => ({ name, category, x, z });
const collect = (...rows) => Array.fromAsync(community(rows));

test('SEMAS categories require a matching sign and industry', async () => {
  const rows = await collect(
    sign('벽제농협로컬푸드직매장', 1),
    sign('장항농협하나로마트', 1),
    sign('민들레문고', 1),
    sign('가나다문구서점', 1),
    sign('제일한의원'),
    sign('동산약국'),
  );
  assert.deepEqual(rows.map(r => r.kind), [
    'market', 'market', 'bookstore', 'bookstore', 'clinic', 'pharmacy',
  ]);
  assert.ok(rows.every(r => r.source === 'semas'));
});

test('branch suffixes, veterinary signs, unnamed labels and invalid fixes are skipped', async () => {
  const rows = await collect(
    sign('씨유이서점', 1), sign('스파오대구성서점', 1), sign('안경강서점', 1),
    sign('원당농협로컬푸드직매장', 0), sign('중앙약국', 0), sign('우리동물약국'),
    sign('식물약국'), sign('약국'), sign('의원'), sign('서점', 1), sign('하나로마트', 1),
    sign('가람약국', 2, NaN), sign('소망의원', 2, 500, Infinity), sign('<b>약국'),
  );
  assert.deepEqual(rows, []);
});

test('deduplicate labels across cells while preserving namesakes in other towns', async () => {
  assert.deepEqual(await collect(
    sign(' 중앙 약국 ', 2, 499),
    sign('중앙약국'.normalize('NFD'), 2, 502),
    sign('중앙약국', 2, 6641),
    sign('중앙의원', 2, 499),
  ), [
    { name: '중앙 약국', kind: 'pharmacy', source: 'semas', x: 499, z: 20000 },
    { name: '중앙약국', kind: 'pharmacy', source: 'semas', x: 6641, z: 20000 },
    { name: '중앙의원', kind: 'clinic', source: 'semas', x: 499, z: 20000 },
  ]);
});
