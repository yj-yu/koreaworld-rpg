import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { createDongs } from '../public/app-ext/kr-dongs.js';

function sample(...points) {
  const rows = new Uint16Array(points.flatMap(([y, x], i) => [y, x, i]));
  const lookup = createDongs({
    p: Buffer.from(rows.buffer).toString('base64'),
    names: points.map((_, i) => '0|군|' + i),
    sido: ['도'],
  });
  return (y, x) => lookup.at(33 + y / 10000, 124 + x / 8000)?.dong ?? null;
}

test('a closer point two cells away beats the adjacent cell on each axis', () => {
  for (const [y, x, dy, dx] of [
    [1250, 1000, -360, 0], [6250, 1000, 360, 0],
    [1250, 1250, 0, -360], [1250, 1750, 0, 360],
  ]) {
    const at = sample([y - Math.sign(dy) * 370, x - Math.sign(dx) * 370], [y + dy, x + dx]);
    assert.equal(at(y, x), '1', [y, x, dy, dx].join(','));
  }
});

test('the radius is strictly less than 380 in projected units, including diagonal offsets', () => {
  // Both query coordinates are exactly representable to exercise equality.
  for (const [dy, dx] of [[0, 380], [380, 0], [228, 304], [270, 270]]) {
    assert.equal(sample([1250 + dy, 1250 + dx])(1250, 1250), null);
  }
  assert.equal(sample([1250, 871])(1250, 1250), '0');
  assert.equal(sample([1478, 1553])(1250, 1250), '0');
});

test('ties follow cell row, column, then input order within a cell', () => {
  assert.equal(sample([1610, 1250], [890, 1250])(1250, 1250), '1');
  assert.equal(sample([1250, 1610], [1250, 890])(1250, 1250), '1');
  assert.equal(sample([1251, 1250], [1249, 1250])(1250, 1250), '0');
});

test('unsigned coordinate limits allow valid points just inside the radius', () => {
  const at = sample([0, 0], [65535, 65535], [0, 65535], [65535, 0]);
  assert.equal(at(-350, 0), '0');
  assert.equal(at(65535, 65890), '1');
  assert.equal(at(0, 65535), '2');
  assert.equal(at(65535, 0), '3');
  assert.equal(at(65535, 66000), null);
  assert.equal(sample()(0, 0), null);
});

test('invalid coordinates cannot resolve to a valid cell', () => {
  const lookup = createDongs({ p: 'AAAAAAAA', names: ['0|군|면'], sido: ['도'] });
  for (const v of [NaN, Infinity, -Infinity, undefined, null, Symbol()]) {
    assert.equal(lookup.at(v, 124), null);
    assert.equal(lookup.at(33, v), null);
  }
  assert.equal(lookup.at('33', 124), null);
  assert.equal(lookup.at(33, '124'), null);
});

test('rural grid misses agree with a full scan of the published representative points', () => {
  const data = JSON.parse(readFileSync(new URL('../public/data/kr-dong-points.json', import.meta.url)));
  const lookup = createDongs(data);
  const points = Buffer.from(data.p, 'base64');
  for (const [lat, lon, district] of [
    [35.62, 127.5625, '장수읍'], [37.05, 128.125, '청풍면'],
    [34.2225, 126.625, '노화읍'], [34.7425, 128.6875, '남부면'],
    [37.245, 128.125, '신림면'], [35.945, 128.125, '금수강산면'],
  ]) {
    let best = 380, index;
    for (let i = 0; i < points.length; i += 6) {
      const distance = Math.hypot(points.readUInt16LE(i) - (lat - 33) * 10000,
        points.readUInt16LE(i + 2) - (lon - 124) * 8000);
      if (distance < best) {
        best = distance;
        index = points.readUInt16LE(i + 4);
      }
    }
    const [si, gu, dong] = data.names[index].split('|');
    assert.equal(dong, district);
    const result = lookup.at(lat, lon);
    assert.equal(result?.place, [dong, ...gu.split(' ').reverse(), data.sido[si]].join(', '));
  }
});

test('narrow rows, disjoint spans and empty latitudes never alias another row', () => {
  const at = sample([0, 65000], [310, 20], [940, 31500], [1199, 65000], [32000, 32000]);
  assert.equal(at(0, 65000), '0');
  assert.equal(at(320, 0), '1');
  assert.equal(at(720, 31500), '2');
  assert.equal(at(650, 65000), null);
  assert.equal(at(30000, 32000), null);
  assert.equal(at(32000, 32000), '4');
  assert.equal(sample()(0, 0), null);
});

test('point references above 65535 are not truncated to the row offset width', () => {
  const rows = Buffer.alloc(65536 * 6);
  rows.writeUInt16LE(65535, rows.length - 6);
  rows.writeUInt16LE(65535, rows.length - 4);
  rows.writeUInt16LE(1, rows.length - 2);
  const lookup = createDongs({p:rows.toString('base64'), names:['0|A|first','0|B|last'], sido:['P']});
  assert.equal(lookup.at(33 + 65535 / 10000, 124 + 65535 / 8000).dong, 'last');
  assert.equal(lookup.at(33, 124).dong, 'first');
});
