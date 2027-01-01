import assert from 'node:assert/strict';
import { sculpt } from '../public/nature/kit.js';
import { framed } from '../public/grounds/stand.js';
import { stateOf } from '../public/grounds/campuses/calendar.js';
import * as garden from '../public/grounds/campuses/green.js';
import { bloomsOn } from '../public/grounds/plots/blooms.js';
import { date } from '../public/countryside/roadside/calendar.js';

const site = (kind, z = 330000, seed = 42) => ({ kind, x: 10, z, seed, look: 2, yaw: 0, long: 2.6, wide: 1.6 });
const at = day => ({ day, winter: day < date(3, 1) || day >= date(12, 1), H: () => 3 });
const version = (item, day) => stateOf(at(day), item);

// Compare the actual vertex buffers when a stored site is reused. Changing
// the day can alter a height, a colour or the presence of a whole planting.
function render(item, env) {
  const out = { far: sculpt(), near: sculpt(), coll: [] };
  for (const _ of garden[item.kind](item, framed(item, env), out, env)) { /* finish the site */ }
  return [out.far.done(item.x, item.z), out.near.done(item.x, item.z)];
}

function transition(item, first, second, changed) {
  const before = render(item, at(first)), after = render(item, at(second));
  const label = item.kind + ' ' + first + ' to ' + second;
  assert.equal(version(item, first) !== version(item, second), changed, label);
  if (changed) assert.notDeepEqual(before, after, label);
  else assert.deepEqual(before, after, label);
  // Returning to an earlier date does not depend on a previously built site.
  assert.deepEqual(render(item, at(first)), before, label);
}

const lawn = site('lawn'), pond = site('pond'), crop = site('crop');
transition(lawn, date(4, 9), date(4, 10), true);
transition(lawn, date(11, 6), date(11, 5), true);
transition(lawn, date(5, 1), date(10, 1), false);
transition(pond, date(11, 30), date(12, 1), true);
transition(pond, date(2, 28), date(3, 1), true);
transition(pond, 365, 0, false);
assert.notEqual(stateOf({ day: 59, winter: true }, pond), stateOf({ day: 59, winter: false }, pond));
transition(crop, date(4, 4), date(4, 5), true);
transition(crop, date(4, 6), date(4, 5), true);
transition(crop, date(7, 1), date(11, 20), false);
transition(crop, date(11, 20), date(11, 21), true);
const first = date(4, 5);
const height = day => Math.max(...render(crop, at(day))[0].p.filter((_, i) => i % 3 === 1));
assert(height(first) > height(first - 1));
assert(height(first + 1) > height(first));
assert(height(first + 58) > height(first + 57));
assert.equal(height(first + 58), height(first + 59));

for (const kind of ['bed', 'pots']) {
  for (const z of [-10000, 165000, 330000, 400000]) {
    const item = site(kind, z);
    const south = Math.max(0, Math.min(1, z / 330000));
    const spring = 70 - 8 * south, winter = 314 + 8 * south;
    for (const day of [spring, 124, 264, winter]) transition(item, day - 1, day, true);
    transition(item, spring, 123, false);
    transition(item, winter, 0, false);
    assert.equal(bloomsOn(spring, item.seed, south).name, 'pansy');
    assert.equal(bloomsOn(winter - 1, item.seed, south).name, 'chrysanthemum');
  }
  const seen = new Set();
  for (let seed = 0; seed < 12; seed++) {
    const changed = bloomsOn(187, seed, 1).name !== bloomsOn(188, seed, 1).name;
    transition(site(kind, 330000, seed), 187, 188, changed);
    seen.add(changed);
  }
  assert.equal(seen.size, 2, 'both repeated and changed summer plantings');
}
console.log('campus seasons: planting, growth, cover and freeze transitions passed');
