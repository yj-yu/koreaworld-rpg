import assert from 'node:assert/strict';
import { begin, step, cancel, summary, growth, weather, choiceText, HARVEST } from '../public/grounds/orchards/harvest.js';

let save;
const best = { sunny:'careful', rain:'shelter', wind:'steady', frost:'warm' };
const run = (day, choices) => {
  let m = begin(save, day, false);
  assert.equal(m.id, HARVEST);
  for (const choice of [best[m.weather], ...choices]) {
    const r = step(save, m, choice, day, false);
    save = structuredClone(r.state);
    if (r.mission) m = r.mission;
    else return r;
  }
  throw new Error('harvest did not finish');
};

for (const [day, choices] of [[0,['careful','premium','crate']], [80,['shelter','market','basket']], [180,['steady','market','crate']], [280,['warm','premium','basket']]]) {
  const r = run(day, choices);
  assert.equal(r.xp, 100);
  assert.equal(r.first, true);
  assert.match(r.message, /A|B|C/);
}
assert.equal(summary(save, 200).done, 4);
assert.equal(summary(save, 200).farm.visits, 4);
assert.equal(summary(save, 200).farm.history.length, 4);
assert.equal(summary(save, 200).nextSeason, null);
assert.equal(weather(80).id, 'rain');
assert.deepEqual(weather(80, true).choices, ['Pick under shelter','Wait for a break']);
assert.equal(choiceText('warm', false), '서리 난 열매를 덥히기');

let orders;
for (const [day, pick, sort, pack] of [
  [0, 'careful', 'premium', 'crate'], [80, 'shelter', 'market', 'basket'],
  [180, 'steady', 'market', 'crate'], [280, 'warm', 'premium', 'basket'],
]) {
  const deliver = packaging => {
    let result;
    for (const action of [pick, pick, sort, packaging]) {
      const mission = begin(orders, day, true);
      assert.deepEqual(mission.order.requirements, [pick, sort, pack]);
      result = step(orders, mission, action, day, true);
      orders = JSON.parse(JSON.stringify(result.state));
      if (mission.phase === 'pack') {
        const stale = step(orders, mission, action, day, true);
        assert.deepEqual(stale.state, orders);
        assert.equal(stale.xp, undefined);
      }
    }
    return result;
  };
  const missed = deliver(pack === 'crate' ? 'basket' : 'crate');
  assert.equal(missed.xp, 100);
  assert.equal(missed.delivered, false);
  assert.ok(missed.message.includes('Retry with ' + choiceText(pack, true)));
  const retry = deliver(pack);
  assert.equal(retry.xp, 0);
  assert.equal(retry.delivered, true);
  assert.equal(deliver(pack).delivered, false);
}
assert.equal(summary(orders, 0).order.progress, 4);
assert.match(summary(orders, 80).tip, /사계절 농장 달인/);
assert.equal(summary(orders, 0).nextSeason, null);
const old = structuredClone(orders);
delete old.farm.orders;
assert.equal(summary(old, 0).order.progress, 0);
assert.equal(summary(old, 0).done, 4);
console.log('Four orders, failed packing, retry, stale input and legacy saves passed');
assert.equal(begin(null, 160, true).weatherName, 'Wind');
assert.equal(growth(300).season, 3);
assert.equal(growth(300,true).hint.includes('Pick'), true);

const before = structuredClone(save);
const replay = run(0,['careful','premium','crate']);
assert.equal(replay.xp, 0);
assert.equal(replay.first, false);
assert.equal(save.records[0].grade, before.records[0].grade);
assert.equal(save.farm.visits, 5);
assert.equal(save.farm.history.length, 5);
assert.equal(summary(save, 200).farm.history.at(-1).reward, 0);
assert.equal(save.farm.quality >= before.farm.quality, true);
for (let i = 0; i < 12; i++) run(0,['careful','premium','crate']);
assert.equal(save.farm.history.length, 15);
assert.equal(summary(save, 200).journal.length, 15);

let paused = begin(null, 40);
let r = step(null, paused, best[paused.weather], 40);
paused = structuredClone(r.state);
const resumed = begin(paused, 40);
assert.equal(resumed.phase, 'pick');
assert.equal(resumed.weather, weather(40).id);
assert.equal(step(paused, resumed, 'bad', 40).state.active.phase, 'pick');
const cancelled = cancel(paused, resumed, false);
assert.equal(cancelled.state.active.phase, 'pick');
assert.match(cancelled.message, /저장/);
assert.match(cancel(paused, resumed, true).message, /saved/);
assert.equal(step(paused, resumed, 'careful', 80).message.includes('계절'), true);
console.log('Weather-aware harvest: four seasons, save/resume, quality, farm records and idempotent rewards passed');
