import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as core from '../public/economy/econ-core.js';
import { compareWeeks, createRecovery } from '../public/economy/recovery.js';

const B = JSON.parse(readFileSync('public/data/economy/national.json'));
const timeline = [{ week: 11, patch: { smallBizSubsidy: 10000 } }];
const current = core.runTo(B, 9, timeline, 0, 'korea').st;
const before = structuredClone({ B, current, timeline });
const compare = cfg => Array.from(compareWeeks(B, current, timeline, cfg));
const rows = compare({});
assert.equal(rows.length, 52);
assert.deepEqual(compare({}), rows);
assert.deepEqual({ B, current, timeline }, before);
assert.deepEqual(rows.map(r => r.week), Array.from({ length: 52 }, (_, i) => i + 1));
for (const { week, policy, control } of rows) {
  if (week < 5) assert.deepEqual(policy, control);
  else assert.equal(policy.rate, control.rate - 1);
  for (const x of [policy, control]) {
    assert.equal(x.jobs.length, 17);
    assert(x.jobs.every(n => Number.isFinite(n) && n > 0));
    assert(x.unemployment > 0 && x.unemployment < 100);
    assert(x.closure > 0 && x.closure < 100);
    assert(Number.isFinite(x.cpi) && x.cpi > 0);
  }
}
assert.notDeepEqual(rows.at(-1).control.jobs, rows.at(-1).policy.jobs);
const neutral = compare({ drop: 0, consumption: 0, rate: 0 });
const baseline = structuredClone(current);
for (const { control, policy } of neutral) {
  const prior = core.indicators(B, baseline);
  const closures = baseline.closed.slice();
  core.step(B, baseline, core.policyAt(B, timeline, baseline.week), 'korea');
  assert.deepEqual(control, policy);
  assert.equal(control.unemployment, core.indicators(B, baseline).unemployment);
  assert.equal(control.cpi, 100 * baseline.cpi / current.cpi);
  const delta = baseline.closed.reduce((v, n, i) => v + n - closures[i], 0);
  assert(Math.abs(control.closure - delta * 100 / prior.shops) < 1e-9);
}
assert(rows[0].control.closure > neutral[0].control.closure);
assert.notDeepEqual(compare({ sector: 'MFG' })[0], rows[0]);
assert.notDeepEqual(compare({ consumption: 0 })[0], rows[0]);
assert.deepEqual(compare({ rate: 1 }).map(r => r.control), rows.map(r => r.control));
assert.throws(() => compare({ sector: 'invalid' }), RangeError);
assert.throws(() => compare({ consumption: NaN }), RangeError);
assert.throws(() => compare({ drop: -1 }), RangeError);
assert.throws(() => compare({ rate: Infinity }), RangeError);

// Check that a new choice cancels an in-flight result and never pairs stale numbers with new labels.
const render = createRecovery(new AbortController().signal);
let html, actions;
const ui = {
  A: fn => actions.push(fn) - 1,
  refresh() {
    actions = [];
    const output = render(ui, B, current, timeline);
    html = output.entry || output.panel;
  },
};
const click = label => {
  const id = html.match(new RegExp('data-k="(\\d+)">' + label + '</button>'))?.[1];
  assert.notEqual(id, undefined, label);
  return actions[id]();
};
ui.refresh();
click('위기와 회복');
const abandoned = click('52주 비교');
click('제조');
await abandoned;
assert.doesNotMatch(html, /data-recovery-results/);
await click('52주 비교');
assert.match(html, /data-recovery-results/);
assert.equal(html.match(/<svg /g).length, 3);
assert.equal(html.match(/scope="row"/g).length, 17);
assert.doesNotMatch(html, /NaN|undefined|Infinity/);
click('전국 현황으로');
assert.doesNotMatch(html, /data-recovery-results/);
console.log('[PASS] National downturn, rate counterfactual, 52 weeks, 17 regions and phone controls');
