import assert from 'node:assert/strict';
import { ROUTES } from '../public/journey/tour-data.js';
import { survey } from '../public/journey/local-quiz/expedition/survey.js';
import { build } from '../public/journey/local-quiz/expedition/map.js';

// Check actual stops whose tour codes also cover other types of places.
assert.equal(survey("전남 신안군", true, () => 0).points[0].label, "A green space");
assert.equal(survey("강원 영월군", true, () => .9).points[0].label, "A cultural venue");

const bearings = ['north', 'east', 'south', 'west'];
const arrows = ['up', 'right', 'down', 'left'];
const turns = new Set();
let runs = 0;
for (const row of ROUTES) {
  const cityId = row[0], n = (row.length - 1) / 4;
  const snapshot = JSON.stringify(row);
  for (let start = 0; start < n; ++start) for (const direction of [-1, 1]) {
    const options = extra => {
      const draws = [(start + .5) / n, direction === 1 ? .9 : .1, ...extra];
      return { cityId, en: true, random: () => draws.shift() };
    };
    const sample = survey(cityId, false, options([]).random);
    assert.equal(sample.points[0].label, 'A ' + row[4 + start * 4]);
    const ids = [0, 1, 2].map(i => (n + start + i * direction) % n);
    const locations = ids.map(i => [row[4 * i + 1] / 1e6, row[4 * i + 2] / 1e6]);
    for (let i = 0; i < 3; i++) {
      const p = sample.points[i];
      assert.deepEqual([p.lat, p.lon], locations[i]);
      const [lat, lon] = locations[i];
      assert.equal(p.east, Math.round((lon - locations[0][1]) * 111000 * Math.cos(locations[0][0] / 180 * Math.PI)));
      assert.equal(p.north, Math.round((lat - locations[0][0]) * 111000));
    }
    for (const axis of ['north', 'east']) assert.equal(sample.legs.reduce((sum, leg) => sum + leg[axis], 0), 0);
    for (let top = 0; top < 4; ++top) {
      runs++;
      const select = (top + .5) / 4;
      const input = [select, select, select, select, select];
      const list = build(options(input));
      assert.equal(list.length, 4);
      assert.doesNotMatch(JSON.stringify(list), /[가-힣]|undefined|NaN/);
      const ko = build({ ...options(input), en: false });
      for (const p of sample.points) assert.ok(ko[0].question.includes(p.label));
      for (const q of [...list, ...ko]) assert.equal(new Set([q.correct, ...q.wrong]).size, 3);
      const [heading, combined, squares, line] = list;
      const { east, north } = sample.legs[top < 2 ? 0 : 1];
      const components = [north, east, -north, -east];
      const dominant = Math.abs(east) === Math.abs(north) ? (east > 0 ? 1 : 3) : components.indexOf(Math.max(...components));
      assert.ok(heading.question.includes('With ' + bearings[top] + ' at the top'));
      assert.equal(heading.correct, arrows[(4 + dominant - top) % 4]);
      turns.add(heading.correct);

      const { east: x, north: y } = sample.points[2];
      const value = top < 2 ? y : x;
      const label = top < 2 ? (y > 0 ? 'north' : 'south') : (x > 0 ? 'east' : 'west');
      assert.equal(combined.correct.replaceAll(',', ''), (value ? label + ' ' : '') + Math.abs(value) + ' m');
      const unit = [25, 50, 100, 200][top];
      const cells = Math.ceil(Math.abs(x) / unit) + Math.ceil(Math.abs(y) / unit);
      assert.equal(Number(squares.correct.replaceAll(',', '')), cells);
      const divisor = [10, 20, 20, 50][top];
      const length = Math.round(Math.hypot(x, y));
      assert.equal(Number.parseInt(line.correct.replaceAll(',', '')), Math.round(length / divisor));
    }
  }
  assert.equal(JSON.stringify(row), snapshot);
}
assert.equal(turns.size, 4);
assert.deepEqual(build({ cityId: 'unknown', random: () => 0 }), []);
console.log('Map orientations verified', { cities: ROUTES.length, runs });
