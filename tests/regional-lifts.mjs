import assert from 'node:assert/strict';
import fs from 'node:fs';
import { layout, LIFT, freeSeat, seatAt, behind, liftRound } from '../public/visit/east/ski/plan.js';

const resort = id => layout(JSON.parse(fs.readFileSync(new URL('../public/data/ski/' + id + '.json', import.meta.url))));
const lift = (id, name) => resort(id).lifts.find(l => l.name === name);
const rate = rule => Math.round(3600 * rule.seats * rule.v / rule.gap);
assert.equal(rate(lift('muju', '스쿨버스').rule), 750);
assert.equal(lift('muju', '스쿨버스').rule.v, 1.5);
assert.equal(lift('muju', '하모니').rule.v, 4.2);
assert.equal(rate(lift('muju', '에코').rule), 3200);
assert.equal(lift('yongpyong', '골드').rule.seats, 6);
assert.equal(rate(lift('yongpyong', '레인보우 곤돌라').rule), 1800);
assert.equal(lift('yongpyong', '뉴레드').rule.seats, 3);
assert.equal(lift('yongpyong', '블루').rule.seats, 2);
assert.equal(lift('wellihilli', '브라보').rule, LIFT.chair_lift);
for (const [name, seconds] of [['곤돌라', 285], ['에코', 170], ['알파', 130], ['뉴알파', 125]]) {
  const l = lift('wellihilli', name);
  assert.ok(Math.abs(l.line.length / l.rule.v - seconds) < 1e-6);
}
assert.equal(behind(100, 130, liftRound('muju')), 30);
assert.equal(behind(86399, 1), 2);
assert.equal(behind(1, 86399), -2);
for (const id of ['muju', 'yongpyong', 'wellihilli']) {
  for (const { rule, kind, name } of resort(id).lifts) {
    const periods = liftRound(id) * rule.v / rule.gap;
    assert.ok(Math.abs(periods - Math.round(periods)) < 1e-8, name);
    const taken = [];
    while (taken.length < rule.seats) {
      const seat = freeSeat(rule, taken, 99);
      assert.ok(seat >= 0 && seat < rule.seats && !taken.includes(seat), name);
      const { side, along, turn } = seatAt(rule, seat);
      if (kind === 'chair_lift') {
        assert.equal(turn, 0);
        assert.equal(along, 0);
        assert.ok(Math.abs(side) < rule.seats * .28);
      }
      taken.push(seat);
    }
  }
}
console.log('Muju, Yongpyong and Wellihilli lift intervals and seating ok');
