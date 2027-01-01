import assert from 'node:assert/strict';
import {aim, course} from '../public/journey/skip-course.js';
import {createSkips, MAX_SKIPS, skipsFor} from '../public/journey/skip-core.js';

const east = {dx: 3, dz: 0};
const lake = () => true;
for (let angle = 0; angle < 8; angle++) {
  const x = Math.cos(angle * Math.PI / 4);
  const z = Math.sin(angle * Math.PI / 4);
  for (const d of [3, 6, 10]) {
    const ray = {dx: x * d, dz: z * d};
    assert.equal(aim(12, -30, ray, lake, MAX_SKIPS), ray);
    for (const pw of [0, .25, .6, .75, 1]) {
      const n = skipsFor(pw, () => .99);
      let calls = 0;
      const route = course(12, -30, ray, pw, n, () => { calls++; return true; });
      assert.equal(route.length, n + 1);
      assert.ok(calls <= 5 * n);
      const speed = 10 + 7 * pw;
      let distance = d;
      for (const [i, contact] of route.entries()) {
        if (i) {
          const dt = contact.time - route[i - 1].time;
          assert.ok(dt > 0 && Math.abs(dt - (.25 + .08 * pw) * .9 ** (i - 1)) < 1e-10);
          distance += dt * speed * .85 ** i;
        }
        assert.ok(Math.abs(contact.x - 12 - x * distance) < 1e-8);
        assert.ok(Math.abs(contact.z + 30 - z * distance) < 1e-8);
      }
    }
  }
}

// A causeway shorter than a full-strength hop can be invisible if
// only the landing points are sampled. Stop at the last wet impact.
const island = x => x < 5 || x > 7;
assert.equal(course(0, 0, east, 1, 12, island).length, 1);
const pond = (x, z) => x >= 1 && (x < 5 || z > 1);
const lane = aim(0, 0, east, pond, MAX_SKIPS);
assert.ok(lane.dz > 0);
assert.equal(course(0, 0, lane, 1, 12, pond).length, 13);
assert.equal(aim(0, 0, east, (x,z) => z === 0 && x <= 4, MAX_SKIPS), east);

const saved = {};
let rolls = 0;
const api = createSkips(saved, () => { rolls++; return .99; });
let now = 0;
function run(bank, rough = 0) {
  now += 2000;
  const before = rolls;
  assert.deepEqual(api.press('lake', now), { wind: true });
  const result = api.press('lake', now + 600, rough,
    (pw, n) => course(0, 0, east, pw, n, x => x < bank));
  assert.equal(result.n, result.contacts.length - 1);
  assert.equal(rolls, before + 1);
  return result;
}
assert.equal(run(5).n, 0);
assert.deepEqual(saved.skips.best, {});
assert.equal(run(9).n, 1);
assert.equal(run(100, 1).n, 11);
assert.equal(run(9).rec, false);
assert.equal(run(100).n, 12);
assert.deepEqual(saved.skips, { best: { lake: 12 }, throws: 5 });
assert.equal(createSkips(JSON.parse(JSON.stringify(saved))).best('lake'), 12);
console.log('Skip contact distances, bank clipping, aim and stored records verified');
