import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { assess, construct, problem, template } from '../public/journey/alley/blueprint.js';
import { replay, morning } from '../public/journey/alley/day.js';
import { lightAt } from '../public/journey/alley/lamplight.js';
import { postSettings, LETTER } from '../public/journey/alley/post-design.js';
import { compareSweeps, timetable } from '../public/journey/alley/post-preview.js';
import { describe, readPlan, share } from '../public/journey/alley/plan-code.js';
import { drafting } from '../public/journey/alley/drafting.js';
import { openPostcard, postcard } from '../public/journey/alley/challenge.js';
import { buildScene } from '../public/journey/alley/scene.js';
import { compactRenderer } from '../public/journey/alley/batch.js';

for (const [tower, side] of postSettings.tower.entries()) {
  test('mail design round-trip and verified race on ' + side, () => {
    const plan = { ...template('post'), tower };
    const { block, steps, code, mail } = share(plan);
    assert.match(code, /^CAT4-[0-9A-Z]{47}$/);
    const copy = readPlan(' ' + code.toLowerCase() + ' ');
    assert.deepEqual(copy.plan, plan);
    assert.deepEqual(copy.steps, steps);
    const played = replay(copy.block, steps);
    assert.equal(played.state.result, 'home');
    assert.equal(mail.sightings, played.state.exposure);
    assert.equal(mail.spare, block.turns - steps.length);
    assert.equal(mail.hidden, steps.filter(k => k === 'duckLow').length);
    assert.equal(block.post.lamps.length, tower < 4 ? 1 : 2);
    const { frames, totals } = timetable(block);
    for (const p of block.pads) {
      assert.equal(totals.get(p.cell), frames.filter(row => row[p.cell] === 'lit').length);
    }
    for (const [i, action] of mail.route.entries()) {
      assert.equal(action.light, frames[i][action.cell]);
      assert.equal(action.exposure, played.events[i].next.exposure);
      assert.equal(action.energy, played.events[i].next.energy);
    }
    const race = openPostcard(postcard(block, steps, 'raceEffort', code));
    assert.equal(race.layout, code);
    assert.deepEqual(race.keys, steps);
    assert.deepEqual(race.steps.at(-1).state, played.state);
  });
}

test('a sweep change can recover a timed-out delivery without changing the board', () => {
  const plan = { ...template('post'), tower: 4, limit: 0, span: 2 };
  const untouched = structuredClone(plan);
  const rows = [...compareSweeps(plan)];
  assert.equal(rows.length, 12);
  assert.deepEqual(plan, untouched);
  assert.equal(rows[0].error, 'noFinish');
  assert.equal(share(plan).code, undefined);
  for (const row of rows.filter(r => !r.error)) {
    const result = assess({ ...plan, offset: row.offset });
    assert.equal(result.steps.length, row.turns);
    assert.equal(result.mail.sightings, row.sightings);
  }
  assert.equal(rows[10].turns, 11);
});

test('light and shadow follow a mirror operation for each wall and both sweep directions', () => {
  const draft = drafting();
  draft.reset('post');
  draft.focus(14);
  draft.mark(9);
  for (const [tower] of postSettings.tower.entries()) {
    draft.change('tower', tower);
    draft.change('offset', tower + 1);
    draft.change('pace', tower % 3);
    for (const horizontal of [true, false]) {
      const plan = draft.plan;
      const a = construct(plan).block;
      assert.ok(draft.mirror(horizontal));
      const b = construct(draft.plan).block;
      assert.equal(a.visitors[0].phase, b.visitors[0].phase);
      for (const p of a.pads) {
        const x = p.cell % 5, y = Math.floor(p.cell / 5);
        const dest = horizontal ? 5 * y + 4 - x : 5 * (3 - y) + x;
        const q = b.pads.find(tile => tile.cell === dest);
        for (let turn = 0; turn <= a.turns; turn++) {
          assert.equal(lightAt(a, p.id, turn), lightAt(b, q.id, turn));
        }
      }
      draft.mirror(horizontal);
      assert.deepEqual(draft.plan, plan);
    }
  }
});

test('mail-specific constraints are enforced before search and cannot leak into other rules', () => {
  const plan = template('post');
  for (const [key, values] of Object.entries(postSettings)) {
    for (const value of [undefined, null, 1.2, -1, values.length]) {
      assert.equal(problem({ ...plan, [key]: value }), 'badBlueprint');
    }
  }
  for (const key of ['search', 'night', 'flood']) {
    assert.equal(describe({ ...plan, [key]: true }), null);
  }
  for (const mode of [true, false, 'search', 'flood']) {
    const other = template(mode);
    other.cells[0] = [1, LETTER];
    assert.equal(problem(other), 'badBlueprint');
  }
  plan.cells[4][1] = 0;
  assert.equal(problem(plan), 'postEndpoints');
  plan.cells[4][1] = 2;
  plan.cells[0][1] = plan.cells[1][1] = LETTER;
  assert.equal(problem(plan), 'needLetters');
  for (const c of plan.cells) if (c[1] === LETTER) c[1] = 0;
  assert.equal(problem(plan), 'needLetters');
});

test('undo, shelf, malformed input and imported blueprints retain the right lighting configuration', () => {
  const draft = drafting();
  assert.equal(draft.change('tower', 1), false);
  draft.reset('post');
  draft.change('offset', 11);
  draft.change('tower', 7);
  const first = draft.inspect();
  assert.ok(first.code);
  draft.save(0);
  draft.change('tower', 0);
  draft.undo();
  assert.equal(draft.inspect().code, first.code);
  draft.redo();
  assert.notEqual(draft.inspect().code, first.code);
  draft.reset('flood');
  const before = draft.plan;
  for (const value of [first.code.slice(0, -1), first.code.replace('CAT4', 'CAT3'), first.code + 'X']) {
    assert.equal(draft.importCode(value).error, 'badBlueprint');
    assert.deepEqual(draft.plan, before);
  }
  draft.restore(0);
  assert.equal(draft.inspect().code, first.code);
});

test('two moving lights, three letters and a busy custom map fit the packed scene', () => {
  const plan = template('post');
  plan.tower = 5;
  plan.cells[2] = [8, LETTER];
  plan.cells[15] = [4, 9];
  plan.cells[12] = [4, 9];
  plan.cells[7] = [8, 9];
  const { block } = construct(plan);
  const packed = compactRenderer(T, { render() {}, setSize() {} });
  const view = buildScene(T, packed, block);
  try {
    view.resize(720, 500);
    for (let turn = 0; turn < 12; turn++) {
      view.draw({ ...morning(block), turn });
      assert.ok(packed.bytes < 1_700_000, String(packed.bytes));
    }
  } finally {
    view.dispose();
    packed.dispose();
  }
});
