// Play each generated itinerary in Korean and English through the real stamp
// engine. Start at a map goal, leave the visit circle and resume after a reload.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readPack } from '../public/journey/regional-pass/heritage-pack.js';
import { createPass, reach } from '../public/journey/regional-pass/progress.js';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { routes as oldWalks } from '../public/journey/regional-pass/trails.js';
import { routes as oldTours } from '../public/journey/regional-pass/tourism.js';

const load = category => JSON.parse(readFileSync(new URL(
  '../public/data/regional-pass/heritage-' + category + '.json', import.meta.url)));
const labels = new Set();
const ids = new Set([...oldWalks, ...oldTours].map(r => r.id));
const visited = new Set();
const positions = [];
let count = 0;
for (const category of ['tourism', 'trails']) {
  const pack = load(category);
  for (const route of readPack(pack, category)) {
    count++;
    assert.ok(!ids.has(route.id));
    ids.add(route.id);
    assert.ok(!labels.has(route.en));
    labels.add(route.en);
    assert.match(route.name, /[가-힣]/);
    assert.doesNotMatch(route.en, /[가-힣]/);
    assert.match(route.area, /^(강원|경남|경북|전남|전북|제주|충남|충북) .+[군시]$/);
    assert.match(route.areaEn, /, [A-Z]/);
    assert.match(route.source, /Korea Heritage Service/);
    visited.add(route.area);
    for (const [name, en, lat, lon] of route.stops) {
      assert.match(name, /[가-힣]/);
      assert.doesNotMatch(en, /[가-힣]/);
      const [x, z] = toWorld(lat, lon);
      for (const p of positions) {
        assert.ok(Math.hypot(x - p.x, z - p.z) > reach * 2, p.name + ' overlaps ' + name);
      }
      positions.push({ x, z, name });
    }
    for (const english of [false, true]) {
      const lang = Number(english);
      const messages = [];
      const previous = { x: 0, z: 0, label: 'home' };
      const map = { dest: previous };
      const seed = { passStamps: ['original-tour'] };
      let writes = 0;
      const game = saved => createPass({
        map: () => map, saved, save: () => { writes++; },
        toXZ: toWorld, toast: message => messages.push(message), english: () => english,
      });
      let pass = game(seed);
      assert.equal(pass.start(category, route), true);
      assert.equal(writes, 1);
      assert.equal(map.dest.label, route.stops[0][lang]);
      // Visiting the final destination early is not a shortcut.
      const final = route.stops.at(-1);
      assert.equal(pass.step(...toWorld(final[2], final[3])), false);
      let saved = seed;
      for (const [index, point] of route.stops.entries()) {
        const [x, z] = toWorld(point[2], point[3]);
        assert.deepEqual(saved.passTrip, { category, id: route.id, index });
        assert.equal(pass.step(x + reach + 1, z), false);
        assert.equal(pass.active.index, index);
        assert.equal(pass.done.has(route.id), false);

        // Simulate a fresh page while the user has another destination set.
        saved = JSON.parse(JSON.stringify(saved));
        map.dest = previous;
        pass = game(saved);
        const { id } = saved.passTrip;
        const resumed = readPack(pack, category, id);
        assert.equal(resumed.length, 1);
        const before = writes;
        assert.equal(pass.start(category, resumed[0], index, true), true);
        assert.equal(writes, before);
        assert.equal(map.dest, previous);
        pass.point(true);
        assert.equal(map.dest.label, point[lang]);
        assert.equal(map.dest.x, x);
        assert.equal(map.dest.z, z);
        assert.equal(pass.step(x, z), true);
        assert.equal(pass.step(x, z), false);
        if (index + 1 < route.stops.length) {
          assert.ok(messages.at(-1).includes(route.stops[index + 1][lang]));
          assert.equal(pass.active.index, index + 1);
        }
      }
      assert.equal(pass.active, null);
      assert.equal(map.dest, previous);
      assert.equal(saved.passTrip, undefined);
      assert.deepEqual(saved.passStamps, ['original-tour', route.id]);
      assert.ok(messages.at(-1).includes(english ? route.en : route.name));
      assert.ok(JSON.stringify(saved).length < 160, 'no locations persisted with the stamp');

      // Replaying a route never adds a duplicate ID.
      pass.start(category, route);
      for (const [,, lat, lon] of route.stops) pass.step(...toWorld(lat, lon));
      assert.deepEqual(saved.passStamps, ['original-tour', route.id]);
    }
  }
}
assert.ok(count >= 80 && visited.size >= 80);
for (const area of [
  '전남 신안군', '충북 증평군', '강원 인제군', '제주 서귀포시',
  '강원 태백시', '경남 통영시', '경북 김천시', '전남 목포시', '전북 전주시', '충남 계룡시',
]) {
  assert.ok(visited.has(area), 'missing region: ' + area);
}
console.log('[PASS]', count, 'regional journeys,', positions.length, 'visits and', visited.size, 'municipalities');
