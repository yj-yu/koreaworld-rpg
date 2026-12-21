import assert from 'node:assert/strict';
import { inspect, checkout } from '../tools/review/check.mjs';

const main = 'a'.repeat(40), head = 'b'.repeat(40), merge = 'c'.repeat(40);
const checkoutLog = oid => '2026-03-12T03:05:17.001Z [command]/usr/bin/git log -1 --format=%H\r\n' +
  '2026-03-12T03:05:17.004Z ' + oid + '\r\n';
const review = state => ({ author: { login: 'reader' }, state });
const ok = { status: 'completed', conclusion: 'success' };
const run = { ...ok, event: 'pull_request', path: '.github/workflows/ci.yml', head_sha: head,
  pull_requests: [{number: 42}], id: 77, run_attempt: 1 };
const job = (id, name) => ({ ...ok, id, name });
const build = job(11, 'build');
const verify = { ...job(12, 'verify'), steps: [job(13, 'Require every selected check')] };
const skipped = { ...job(14, 'checks'), conclusion: 'skipped' };
const ui = job(15, 'checks (ui)');
const pr = {
  state: 'OPEN', number: 42, baseRefName: 'main', headRefOid: head, isDraft: false,
  mergeable: 'MERGEABLE', mergeStateStatus: 'CLEAN', reviewDecision: null,
  potentialMergeCommit: { oid: merge, parents: { nodes: [{oid: main}, {oid: head}] } },
  reviews: { pageInfo: { hasPreviousPage: false }, nodes: [] },
  reviewThreads: { pageInfo: { hasNextPage: false }, nodes: [] }
};

function check({ change = {}, jobs = [build, verify, skipped], runs = [run], log, current = main,
  second, again, count = jobs.length } = {}) {
  let reads = 0, calls = 0;
  return inspect(42, {
    pr: () => ({ ref: { target: { oid: current } },
      pullRequest: { ...pr, ...change, ...(++reads === 2 && second) } }),
    runs: () => ({ workflow_runs: ++calls === 2 && again ? again : runs }),
    jobs: () => ({ total_count: count, jobs }),
    log: log || (id => {
      assert.ok([build.id, ui.id].includes(id));
      return checkoutLog(merge);
    })
  });
}
assert.equal(check().merge, merge);
assert.equal(check({ jobs: [ui, build, verify] }).run, 77);
assert.equal(checkout(checkoutLog(main) + checkoutLog(merge)), main);
assert.equal(checkout('echo ' + merge), null);
assert.throws(() => check({ current: head }), /out of date/);
assert.throws(() => check({ log: () => checkoutLog(main) + merge }), /checkout/);
assert.throws(() => check({ jobs: [build, verify, ui], log: i => checkoutLog(i === ui.id ? head : merge) }), /checkout/);
for (const jobs of [[build], [verify, skipped], [build, verify], [ui, build, verify, skipped],
  [build, verify, ui, ui], [build, { ...verify, steps: [] }, skipped],
  [build, verify, { ...ui, conclusion: 'cancelled' }]]) assert.throws(() => check({jobs}));
assert.throws(() => check({ count: 101 }), /Missing/);
for (const change of [{ state: 'CLOSED' }, { isDraft: true }, { baseRefName: 'dev' }, { mergeable: 'CONFLICTING' },
  { reviewDecision: 'REVIEW_REQUIRED' }, { mergeStateStatus: 'BLOCKED' },
  { reviewThreads: { ...pr.reviewThreads, nodes: [{ isResolved: false }] } },
  { reviews: { pageInfo: { hasPreviousPage: true }, nodes: [] } }]) assert.throws(() => check({change}));
const changes = (...states) => ({ reviews: { ...pr.reviews, nodes: states.map(review) } });
assert.throws(() => check({ change: changes('CHANGES_REQUESTED', 'COMMENTED') }), /Changes requested/);
assert.equal(check({ change: changes('CHANGES_REQUESTED', 'APPROVED') }).head, head);
for (const patch of [{ status: 'queued' }, { conclusion: 'failure' }, { head_sha: main },
  { event: 'push' }, { path: 'some-other-file' }, { pull_requests: [{ number: 43 }] }])
  assert.throws(() => check({ runs: [{ ...run, ...patch }] }), /current/);
assert.throws(() => check({ runs: [{ ...run, status: 'in_progress' }, run] }), /current/);
assert.throws(() => check({ second: { isDraft: true } }), /Draft/);
assert.throws(() => check({ second: { headRefOid: main } }), /date/);
assert.throws(() => check({ again: [{ ...run, run_attempt: 2 }] }), /changed/);
console.log('[PASS] PR state, reviews, checkout, required jobs and stale results');
