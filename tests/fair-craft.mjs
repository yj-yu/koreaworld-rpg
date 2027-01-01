import assert from 'node:assert/strict';
import {order, begin, craft, solved, help} from '../public/journey/fair/craft/studio.js';
import {wheel, borrow, stroke, lack} from '../public/journey/fair/craft/wheel.js';
import {slips, mix, pigment, matches, ladle} from '../public/journey/fair/craft/glaze.js';
import {actions, initial, fire, move, onTrack, schedule} from '../public/journey/fair/craft/kiln.js';
import {contour} from '../public/journey/fair/craft/vessel.js';

const sum = values => values.reduce((a,b) => a+b, 0);
let legalTransfers = 0;
function wheelCheck(shape) {
  const {start, target, height} = shape;
  const total = sum(target);
  assert.equal(sum(start), total);
  assert.ok(lack(start, target) > 0);
  assert.notEqual(contour(start, height), contour(target, height));
  assert.doesNotMatch(contour(target, height), /NaN|undefined|Infinity/);
  assert.equal(borrow(start, -1, 0), start);
  assert.equal(borrow(start, 1, 1), start);
  assert.equal(borrow(start, 0, start.length), start);
  for (const i of start.keys()) for (const j of start.keys()) {
    const next = borrow(start, i, j);
    if (i === j || start[i] === 2 || start[j] === 10) {
      assert.equal(next, start);
    } else {
      legalTransfers++;
      assert.equal(sum(next), total);
      assert.ok(next.every(x => x >= 2 && x <= 10));
      assert.deepEqual(borrow(next, j, i), start);
    }
  }
  let current = start;
  for (let i = 0; i < lack(start, target); i++) {
    const action = stroke(current, target);
    current = borrow(current, action.from, action.to);
    assert.equal(lack(current, target), lack(start, target) - i - 1);
  }
  assert.equal(stroke(current, target), null);
  assert.deepEqual(current, target);
}

// Exhaustively try legal spoons in order, independently of the production
// combination enumerator. Test prompts also on discarded mixtures.
function glazeCheck(request) {
  const valid = new Set();
  const tray = [];
  function visit() {
    if (tray.length < request.capacity) {
      for (let id = 0; id < request.count; id++) {
        tray.push(id);
        visit();
        tray.pop();
      }
      return;
    }
    const marks = [0, 0, 0];
    for (const id of tray) slips[id].forEach((n, i) => { marks[i] += n; });
    assert.equal(sum(marks), request.capacity * 3);
    const ok = marks.every((n,i) => n === request.goal[i]);
    if (ok) valid.add(tray.slice().sort().join(''));
    assert.equal(matches(request, tray), ok);
    if (ok) assert.equal(ladle(request, tray), null);
    else assert.equal(ladle(request, tray).type, 'undo');
  }
  visit();
  assert.deepEqual(valid, new Set(request.recipes.map(r => r.join(''))));
  assert.ok(valid.size > 0);
  for (const recipe of request.recipes) {
    assert.deepEqual(mix(recipe), request.goal);
    assert.equal(pigment(mix(recipe)), pigment(request.goal));
  }
}

// Enumerate backward viability on the complete turn/heat/ember lattice.
// No use of the game's recursive search during the calculation.
function firingCheck(oven) {
  let later = new Set();
  for (let turn = oven.turns; turn >= 0; turn--) {
    const can = new Set();
    for (let heat = 0; heat <= oven.limit; heat++) for (const ember of [0, 1]) {
      const state = {turn, heat, ember};
      const goal = oven.goals.get(turn);
      const hold = turn > oven.riseEnd && turn <= oven.soakEnd;
      const ok = (goal == null || goal === heat) && (!hold || heat === oven.peak);
      assert.equal(onTrack(oven, state), ok);
      const options = [[heat + 2 + ember,1], [heat + ember,0], [heat - 1,0], [heat - 2,0]];
      const reaches = ok && (turn === oven.turns || options.some(([h,e]) => later.has(h * 2 + e)));
      if (reaches) can.add(heat * 2 + ember);
      const plan = schedule(oven, state);
      assert.equal(!!plan, reaches);
      if (!plan) continue;
      assert.equal(plan.length, oven.turns - turn);
      let current = state;
      for (const action of plan) {
        current = move(oven, current, action);
        assert.ok(current && onTrack(oven, current));
      }
      assert.equal(current.heat, 0);
      assert.equal(move(oven, current, 'bank'), null);
    }
    later = can;
  }
  assert.ok(later.has(0));
  assert.equal(fire(initial(), 'bad'), null);
}

function journey(job, assisted) {
  let state = begin(job);
  for (let act = 1; act <= 3; act++) {
    assert.equal(state.act, act);
    assert.equal(craft(job, state, {type:'next'}), state);
    assert.equal(craft(job, state, {type:'take'}), state);
    const invalid = [{type:'borrow', from:-1, to:0}, {type:'add',id:999}, {type:'fire', action:'bad'}];
    for (const action of invalid) assert.equal(craft(job, state, action), state);
    if (assisted && act === 2) {
      state = craft(job, state, {type:'motif', id:2});
      for (let i = 0; i < job.request.capacity; i++) state = craft(job, state, {type:'add', id:0});
    }
    if (assisted && act === 3) {
      const close = {type:'fire', action:actions[1]};
      state = craft(job, craft(job, state, close), close);
      assert.equal(craft(job, state, close), state);
      assert.equal(help(job, state).type, 'undo');
    }
    for (let i = 0; i < 32 && !solved(job, state); i++) {
      const prior = state;
      if (assisted) {
        state = craft(job, state, {type:'hint'});
        assert.equal(craft(job, state, {type:'hint'}), state);
        state = craft(job, state, {type:'take'});
      } else state = craft(job, state, help(job, state));
      assert.notEqual(prior, state);
      assert.equal(craft(job, state, {type:'reset'}).hints, state.hints);
      if (!assisted) assert.deepEqual(craft(job, state, {type:'undo'}), prior);
    }
    assert.equal(solved(job, state), true);
    assert.equal(help(job, state), null);
    state = craft(job, state, {type:'next'});
  }
  if (assisted) assert.equal(state.motif, 2);
  assert.equal(state.hints > 0, assisted);
}

const shapes = new Set();
const cycles = new Set();
for (const level of [1, 2, 3]) for (let month = 1; month <= 12; month++) {
  const seed = month * 39147;
  const job = order(seed, level, month);
  assert.deepEqual(order(seed, level, month), job);
  shapes.add(job.shape.type);
  wheelCheck(job.shape);
  glazeCheck(job.request);
  const id = level + '/' + job.oven.peak;
  if (!cycles.has(id)) firingCheck(job.oven);
  cycles.add(id);
  journey(job, false);
  journey(job, true);
}
assert.equal(shapes.size, 12);
for (const n of [0, 1, 2, 0xffffffff]) wheelCheck(wheel(n, 3, 12));
console.log({shapes:shapes.size, cycles:cycles.size, legalTransfers, journeys:72});
