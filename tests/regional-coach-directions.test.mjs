import assert from 'node:assert/strict';
import test from 'node:test';
import { checkDirections, directions, terminalAliases } from '../tools/regional-transit/coach-directions.mjs';
import { connections, nearbyConnections } from '../public/phone/transit/connections.js';

test('coach directions require a single boarding bay and a confirmed onward run', () => {
  const point = { name: 'A', x: 11, z: 22 };
  const places = [['A'], ['B'], ['C'], ['D'], ['E', 0, 0, 0, 3]];
  const run = (end, type = 9, estimated = 0) => [type, '', 11, 22, [[1], [end]], estimated];
  const rows = [run(2), run(3, 8), run(3), run(1, 6), run(1, 9, 1), run(4), run(0)];
  assert.deepEqual(directions([point], places, [rows]), { A: [11, 22, '→ D, C'] });
  assert.deepEqual(directions([point], places, [rows, [run(1)]]), {});
  assert.deepEqual(directions([point, { ...point, x: 5000 }], places, [rows]), {});
  assert.deepEqual(directions([point], places, [[run(1, 6), run(2, 8, 1)]]), {});
});

test('Yeongdeok has direct destinations only at its own kerb and keeps its walk limit', () => {
  checkDirections();
  const name = '영덕버스터미널';
  const project = (x, z) => [x, z];
  const hall = (dx, kind = 'coach') => connections(project, [
    [kind, name, 211265 + dx, 127836, 1, 180]
  ]).at(-1);
  const point = hall(0);
  assert.equal(point.detail, '→ 영해, 포항, 경북도청');
  assert.equal(hall(90).detail, point.detail);
  assert.equal(hall(91).detail, '');
  assert.equal(hall(0, 'port').detail, '');
  assert.deepEqual(nearbyConnections({ x: 211445, z: 127836 }, [point]), [{ point, meters: 180 }]);
  assert.deepEqual(nearbyConnections({ x: 211446, z: 127836 }, [point]), []);
});

test('municipal terminal aliases require unambiguous names, towns and nearby boarding points', () => {
  const bay = [0, 0, '→ 서울남부'];
  const original = '주문진고속버스종합터미널', name = '주문진 버스 터미널';
  const verified = { [original]: bay, '주문진공용터미널': [2, 3, '→ 강릉'] };
  const row = (x, labels, title = name) => [title, x, 0, 0, 0, 0, [original], 0, [], labels];
  const match = (...rows) => terminalAliases(verified, rows);
  const exact = row(90, [original]);
  assert.deepEqual(match(exact)[name], bay);
  assert.deepEqual(match(row(91, [original])), verified);
  assert.deepEqual(match(row(0, [])), verified);
  assert.deepEqual(match(row(0, [original], '강릉터미널')), verified);
  assert.deepEqual(match(row(0, [original, '주문진공용터미널'])), verified);
  assert.deepEqual(match(exact, row(10, [original])), verified);
  assert.deepEqual(match(row(0, [original], '주문진공용터미널')), verified);
});
