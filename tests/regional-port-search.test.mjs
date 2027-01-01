import assert from 'node:assert/strict';
import test from 'node:test';
import { findPorts } from '../public/app-ext/regional/ports.js';
import { romanizeKo } from '../src/road-name-roman.js';

const areas = ['전남 해남군', '전남 무안군'];
const pos = { x: 0, z: 0 };
const survey = (name, x, area = 0) => [name, x, 0, area, 2022];

test('equal-distance ports retain survey order at the page limit', () => {
  const rows = Array.from({ length: 17 }, (_, i) => survey('항구' + i, i % 2 ? 5 : -5));
  rows.push(survey('안쪽항', 2));
  const result = findPorts({ areas, rows }, '', { pos });
  assert.deepEqual(result.map(r => r[0]), ['안쪽항', ...rows.slice(0, 13).map(r => r[0])]);
  rows.push(survey('잘못된항', 600000));
  assert.throws(() => findPorts({ areas, rows }, '', { pos }), /Invalid port/);
});

test('district translations are local to one search and a port can match multiple terms', () => {
  const rows = [survey('동암항', 4, 1), survey('북쪽 항구', 5), survey('사포항', 6), survey('남성항', 7)];
  const calls = [];
  const options = { pos, romanize: s => { calls.push(s); return romanizeKo(s); } };
  const text = romanizeKo('해남군') + ' 전남 ㅅㅍ';
  assert.deepEqual(findPorts({ areas, rows }, text, options).map(r => r[0]), ['사포항']);
  assert.equal(calls.filter(s => s === areas[0]).length, 1);
  const swapped = { areas: [...areas].reverse(), rows };
  assert.deepEqual(findPorts(swapped, text, options), []);
  assert.equal(findPorts({ areas, rows }, '해남 항구', { pos })[0][0], '북쪽 항구');
  assert.deepEqual(findPorts({ areas, rows }, 'port', { pos }), []);
});
