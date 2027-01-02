import assert from 'node:assert/strict';
import { lastTrainOptions, selectLastTrain, serializeLastTrainPlan, restoreLastTrainPlan } from '../public/app-ext/regional/access/last-train.js';

const page = {
  v: 1,
  from: ['봉양', 101694, 48441],
  places: [['제천', 1, 1], ['단양', 2, 2], ['부전', 3, 3]],
  trips: [
    [127, 0, 1001, 1330, 0, 1380, 2, 1410],
    [127, 0, 1002, 1400, 0, 1450, 2, 1500],
    [127, 0, 1003, 30, 0, 70, 2, 120],
    [4, 0, 1004, 1250, 0, 1300, 2, 1350],
  ],
};
const destination = page.places[2];
const plan = lastTrainOptions(page, 1, { destination, now: 1350, transferMinutes: 20, limit: 2 });
assert.deepEqual(plan.missed.map(row => row.number), [1001]);
assert.deepEqual(plan.alternatives.map(row => row.number), [1002, 1003]);
assert.equal(plan.alternatives[1].nextDay, true);
const chosen = selectLastTrain(plan, 1);
assert.equal(chosen.selected.number, 1003);
assert.equal(chosen.selected.departure, 1470);
const restored = restoreLastTrainPlan(serializeLastTrainPlan(chosen));
assert.equal(restored.selected.number, 1003);
assert.equal(lastTrainOptions(page, 1, { destination, now: 0, via: ['없는 역'] }).alternatives.length, 0);
console.log('OK: last train, midnight rollover, missed alternative, and save/restore');
