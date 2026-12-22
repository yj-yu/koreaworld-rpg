import assert from 'node:assert/strict';
import { inspect, checkout } from '../tools/review/check.mjs';

const main = 'a'.repeat(40), head = 'b'.repeat(40), merge = 'c'.repeat(40);
const checkoutLog = oid => '2026-03-12T03:05:17.001Z [command]/usr/bin/git log -1 --format=%H\r\n' +
  '2026-03-12T03:05:17.004Z ' + oid + '\r\n';
const review = state => ({ author: { login: 'reader' }, state });
const ok = { status: 'completed', conclusion: 'success' };
const run = { ...ok, event: 'pull_request', path: '.github/workflows/ci.yml', head_sha: head,
  pull_requests: [{number: 42}], id: 77, run_attempt: 1 };
const steps = ['Run actions/checkout@v7', 'Run ./.github/actions/verify'].map(name => ({ ...ok, name }));
const job = (id, name) => ({ ...ok, id, name, steps });
const build = job(11, 'build');
const verify = { ...job(12, 'verify'), steps: [job(13, 'Require every selected check')] };
const skipped = { ...job(14, 'checks'), conclusion: 'skipped' };
const ui = job(15, 'checks (ui)');
const flight = job(16, 'checks (flight)');
const listed = jobs => '2026-03-12T03:05:17.001Z   JOBS: ' + JSON.stringify(jobs) + '\r\n';
const pr = {
  state: 'OPEN', number: 42, baseRefName: 'main', headRefOid: head, isDraft: false,
  mergeable: 'MERGEABLE', mergeStateStatus: 'CLEAN', reviewDecision: null,
  potentialMergeCommit: { oid: merge, parents: { nodes: [{oid: main}, {oid: head}] } },
  reviews: { pageInfo: { hasPreviousPage: false }, nodes: [] },
  reviewThreads: { pageInfo: { hasNextPage: false }, nodes: [] }
};

function check({ change = {}, jobs = [build, verify, skipped], runs = [run], log, current = main,
  second, again, count = jobs.length, gate = listed([]) } = {}) {
  let reads = 0, calls = 0;
  return inspect(42, {
    pr: () => ({ ref: { target: { oid: current } },
      pullRequest: { ...pr, ...change, ...(++reads === 2 && second) } }),
    runs: () => ({ workflow_runs: ++calls === 2 && again ? again : runs }),
    jobs: () => ({ total_count: count, jobs }),
    log(id) {
      if (id === verify.id) return gate;
      assert.ok([build.id, ui.id, flight.id].includes(id));
      return log ? log(id) : checkoutLog(merge);
    }
  });
}
assert.equal(check().merge, merge);
const pair = [ui, build, verify, flight], both = listed(['flight', 'ui']);
assert.equal(check({ jobs: pair, gate: both }).run, 77);
for (const gate of ['', 'JOBS: null', 'JOBS: [', both + both, listed([]), listed(['ui']),
  listed(['ui', 'ui']), listed(['ui', 'extra']), listed(['flight', 'ui', 'remaining'])])
  assert.throws(() => check({ jobs: pair, gate }));
assert.throws(() => check({ gate: both }), /Selected jobs/);
assert.throws(() => check({ jobs: [build, verify, ui], gate: both }), /Selected jobs/);
assert.throws(() => check({ jobs: [...pair.slice(0, 3), { ...flight, id: ui.id }], gate: both }), /duplicate job ID/);
for (const bad of [[], [steps[0]], [...steps].reverse(), [steps[0], { ...steps[1], conclusion: 'skipped' }]])
  assert.throws(() => check({ jobs: [{ ...build, steps: bad }, verify, skipped] }), /step/);
assert.equal(checkout(checkoutLog(main) + checkoutLog(merge)), main);
assert.equal(checkout('echo ' + merge), null);
assert.throws(() => check({ current: head }), /out of date/);
assert.throws(() => check({ log: () => checkoutLog(main) + merge }), /checkout/);
assert.throws(() => check({ jobs: pair, gate: both, log: i => checkoutLog(i === ui.id ? head : merge) }), /checkout/);
for (const jobs of [[build], [verify, skipped], [build, verify], [ui, build, verify, skipped],
  [build, verify, ui, ui], [build, { ...verify, steps: [] }, skipped]]) assert.throws(() => check({jobs}));
assert.throws(() => check({ jobs: [build, verify, flight, { ...ui, conclusion: 'cancelled' }], gate: both }), /did not pass/);
assert.throws(() => check({ count: 101 }), /Missing/);
for (const change of [{ state: 'CLOSED' }, { isDraft: true }, { baseRefName: 'dev' }, { mergeable: 'CONFLICTING' },
  { reviewDecision: 'REVIEW_REQUIRED' }, { mergeStateStatus: 'BLOCKED' },
  { reviewThreads: { ...pr.reviewThreads, nodes: [{ isResolved: false }] } },
  { reviews: { pageInfo: { hasPreviousPage: true }, nodes: [] } }]) assert.throws(() => check({change}));
const changes = (...states) => ({ reviews: { ...pr.reviews, nodes: states.map(review) } });
assert.throws(() => check({ change: changes('CHANGES_REQUESTED', 'COMMENTED') }), /Changes requested/);
assert.equal(check({ change: changes('CHANGES_REQUESTED', 'APPROVED') }).head, head);
const revised = (...nodes) => ({ reviews: { ...pr.reviews, nodes } });
const prior = { ...review('CHANGES_REQUESTED'), commit: { oid: main } };
const currentRequest = { ...prior, commit: { oid: head } };
const other = { ...currentRequest, author: { login: 'second-reader' } };
const recheck = /Recheck requested changes a{10} -> b{10}/;
assert.throws(() => check({ change: revised(prior, review('COMMENTED')) }), recheck);
assert.throws(() => check({ change: revised(prior, currentRequest) }), /Changes requested/);
assert.throws(() => check({ change: revised(other, prior) }), recheck);
assert.throws(() => check({ change: revised(prior, other, review('APPROVED')) }), /Changes requested/);
assert.throws(() => check({ change: revised({ ...prior, commit: null }) }), /Changes requested/);
assert.throws(() => check({ second: revised(prior) }), recheck);
assert.equal(check({ change: revised(prior, review('APPROVED')) }).head, head);
for (const patch of [{ status: 'queued' }, { conclusion: 'failure' }, { head_sha: main },
  { event: 'push' }, { path: 'some-other-file' }, { pull_requests: [{ number: 43 }] }])
  assert.throws(() => check({ runs: [{ ...run, ...patch }] }), /current/);
assert.throws(() => check({ runs: [{ ...run, status: 'in_progress' }, run] }), /current/);
assert.throws(() => check({ second: { isDraft: true } }), /Draft/);
assert.throws(() => check({ second: { headRefOid: main } }), /date/);
assert.throws(() => check({ again: [{ ...run, run_attempt: 2 }] }), /changed/);
console.log('[PASS] PR state, reviews, checkout, required jobs and stale results');
