import assert from 'node:assert/strict';
import { begin, step, summary, growth, HARVEST } from '../public/grounds/orchards/harvest.js';

let save;
const run = (day, choices) => {
  let m = begin(save, day, false);
  assert.equal(m.id, HARVEST);
  for (const choice of choices) {
    const r = step(save, m, choice, day, false);
    save = structuredClone(r.state);
    if (r.mission) m = r.mission;
    else return r;
  }
  throw new Error('harvest did not finish');
};

for (const [day, choices] of [[0,['careful','premium','crate']], [80,['quick','market','basket']], [180,['careful','market','crate']], [280,['quick','premium','basket']]]) {
  const r = run(day, choices);
  assert.equal(r.xp, 100);
  assert.equal(r.first, true);
  assert.match(r.message, /A|B|C/);
  assert.equal(summary(save, day).done, Math.floor((day === 0 ? 1 : day === 80 ? 2 : day === 180 ? 3 : 4)));
}
const before = structuredClone(save);
const replay = run(0,['careful','premium','crate']);
assert.equal(replay.xp, 0);
assert.equal(replay.first, false);
assert.deepEqual(save.records, before.records);
assert.equal(summary(save, 200).got, true);

let paused = begin(null, 40);
let r = step(null, paused, 'careful', 40);
paused = r.state; paused = structuredClone(paused);
const resumed = begin(paused, 40);
assert.equal(resumed.phase, 'sort');
assert.equal(step(paused, resumed, 'bad', 40).state.active.phase, 'sort');
assert.equal(growth(300).season, 3);
assert.equal(growth(300,true).hint.includes('Pick'), true);
console.log('Seasonal orchard harvest: four seasons, save/resume, sorting and idempotent rewards passed');
