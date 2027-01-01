import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inspect, checkout } from '../tools/review/check.mjs';
import { decide, passed, requireCurrent } from '../tools/review/fresh.mjs';

// Importing inspect() misses cycles that only occur in the executable entry point.
// A valid invocation with no GitHub CLI must reach the API and hold the PR.
const cli = fileURLToPath(new URL('../tools/review/check.mjs', import.meta.url));
const offline = spawnSync(process.execPath, [cli, '1'], {
  encoding: 'utf8', env: { PATH: cli }, timeout: 10000,
});
assert.ifError(offline.error);
assert.equal(offline.status, 1, offline.stderr);
assert.match(offline.stderr, /Could not read graphql with gh/);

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
const planJob = { ...ok, id: 17, name: 'plan', steps: [] };
const verify = { ...job(12, 'verify'), steps: [job(13, 'Require every selected check')] };
const skipped = { ...job(14, 'checks'), conclusion: 'skipped' };
const ui = job(15, 'checks (ui)');
const flight = job(16, 'checks (flight)');
const listed = jobs => '2026-03-12T03:05:17.001Z   JOBS: ' + JSON.stringify(jobs) + '\r\n';
const pr = {
  state: 'OPEN', number: 42, baseRefName: 'main', headRefOid: head, isDraft: false,
  body: '', labels: { nodes: [] }, changedFiles: 1,
  mergeable: 'MERGEABLE', mergeStateStatus: 'CLEAN', reviewDecision: null,
  potentialMergeCommit: { oid: merge, parents: { nodes: [{oid: main}, {oid: head}] } },
  reviews: { pageInfo: { hasPreviousPage: false }, nodes: [] },
  reviewThreads: { pageInfo: { hasNextPage: false }, nodes: [] }
};

function check({ change = {}, jobs = [planJob, build, verify, skipped], runs = [run], log, current = main,
  second, again, count = jobs.length, gate = listed([]), parents = [main, head], fresh, files = [['docs/PR-REVIEW.md', null]] } = {}) {
  let reads = 0, calls = 0;
  return inspect(42, {
    pr: () => ({ ref: { target: { oid: current } },
      pullRequest: { ...pr, ...change, ...(++reads === 2 && second) } }),
    runs: () => ({ workflow_runs: ++calls === 2 && again ? again : runs }),
    jobs: () => ({ total_count: count, jobs }),
    files: () => files,
    log(id) {
      if (id === verify.id) return gate;
      assert.ok(jobs.some(j => j.id === id && j !== skipped && j !== verify));
      return log ? log(id) : checkoutLog(merge);
    },
    parents: () => parents,
    fresh: at => fresh ? fresh(at) : assert.fail('No freshness check expected')
  });
}
assert.equal(check().merge, merge);

// Both review commands must hold an otherwise green PR above the train's budget.
const files = [['src/ship.js', null]];
const costly = { body: 'Cost: 8-16 draws' }, urgent = { labels: { nodes: [{ name: 'urgent' }] } };
assert.throws(() => check({ files }), /Cost:/);
assert.throws(() => check({ files, change: costly }), /16 draws/);
assert.throws(() => check({ files: [['docs/a', 'public/a.js']] }), /Cost:/);
assert.throws(() => check({ change: { changedFiles: 101 } }), /Incomplete list/);
assert.equal(check({ files, change: { body: 'Cost: +3 draws, -1 draw (PR 42)' } }).head, head);
assert.equal(check({ files, change: { ...urgent, ...costly } }).head, head);
assert.throws(() => check({ files, change: { body: 'Cost: none' }, second: costly }), /16 draws/);
assert.throws(() => check({ files, change: urgent, second: { labels: pr.labels } }), /Cost:/);

const ready = { state: 'open', draft: false, head: { sha: head }, base: { ref: 'main', sha: main }, labels: [], body: 'Cost: none' };
const reviewed = { head, base: main, files: ['.github/workflows/ci.yml', 'data/shaders/scene.glsl'] };
requireCurrent(ready, reviewed);
requireCurrent({ ...ready, ...costly, labels: urgent.labels.nodes }, reviewed);
assert.throws(() => requireCurrent({ ...ready, ...costly }, reviewed), /16 draws/);
for (const update of [{ state: 'closed' }, { draft: true }, { head: { sha: merge } },
  { base: { ref: 'main', sha: head } }, { base: { ref: 'other', sha: main } }]) {
  assert.throws(() => requireCurrent({ ...ready, ...update }, reviewed), /changed/);
}
const pair = [planJob, ui, build, verify, flight], both = listed(['flight', 'ui']);
assert.equal(check({ jobs: pair, gate: both }).run, 77);
{
  const names = Array.from({ length: 8 }, (_, i) => 'tests-' + (i + 1));
  const groups = names.map((name, i) => job(20 + i, 'checks (' + name + ')'));
  const gate = listed(['flight', 'ui', ...names]);
  assert.equal(check({ jobs: [...pair, ...groups], gate }).run, 77);
  for (const group of groups) {
    const missing = groups.filter(j => j !== group);
    assert.throws(() => check({ jobs: [...pair, ...missing], gate }), /Selected jobs/);
    assert.throws(() => check({ jobs: [...pair, ...missing, { ...group, conclusion: 'cancelled' }], gate }));
  }
  assert.throws(() => check({ jobs: [...pair, ...groups.slice(1)], gate: listed(['flight', 'ui', ...names.slice(1)]) }),
    /Missing or out-of-order/);
  assert.throws(() => check({ jobs: [...pair, ...groups, job(28, 'checks (tests-9)')],
    gate: listed(['flight', 'ui', ...names, 'tests-9']) }), /Unexpected verify/);
}
for (const gate of ['', 'JOBS: null', 'JOBS: [', both + both, listed([]), listed(['ui']),
  listed(['ui', 'ui']), listed(['ui', 'extra']), listed(['flight', 'ui', 'tests-1']), listed(['flight', 'ui', 'tests-4'])])
  assert.throws(() => check({ jobs: pair, gate }));
assert.throws(() => check({ gate: both }), /Selected jobs/);
assert.throws(() => check({ jobs: [planJob, build, verify, ui], gate: both }), /Selected jobs/);
assert.throws(() => check({ jobs: [...pair.slice(0, 4), { ...flight, id: ui.id }], gate: both }), /duplicate job ID/);
for (const bad of [[], [steps[0]], [...steps].reverse(), [steps[0], { ...steps[1], conclusion: 'skipped' }]])
  assert.throws(() => check({ jobs: [planJob, { ...build, steps: bad }, verify, skipped] }), /step/);
assert.equal(checkout(checkoutLog(main) + checkoutLog(merge)), main);
assert.equal(checkout('echo ' + merge), null);
assert.throws(() => check({ current: head }), /out of date/);
// main moved after the run: the older merge counts only when the changes do not meet.
const older = 'd'.repeat(40), oldMain = 'e'.repeat(40), moved = { log: () => checkoutLog(older), parents: [oldMain, head] };
let asked;
assert.equal(check({ ...moved, fresh: at => { asked = at; return { state: 'merge' }; } }).tested, older);
assert.ok(asked.tested === oldMain && asked.base === main && asked.head === head);
assert.throws(() => check({ ...moved, fresh: () => ({ state: 'rerun', why: 'same game files' }) }), /Update the branch: same/);
assert.throws(() => check({ ...moved, fresh: () => ({ state: 'repeat', why: 'x' }) }), /Repeat/);
assert.throws(() => check({ ...moved, parents: [oldMain, main] }), /another commit/);
assert.throws(() => check({ ...moved, parents: [oldMain] }), /another commit/);
const side = (files, checks) => ({ files, checks: { docsOnly: false, selected: new Map(), ...checks } });
const picks = (...names) => ({ selected: new Map(names.map(n => [n + '.mjs', 1])) });
const judge = (ours, theirs, age = 0) => decide({ tested: oldMain, base: main, age, ours, theirs });
const phone = side(['public/phone/phone.js'], picks('phone'));
assert.equal(decide({ tested: main, base: main }).state, 'merge');
assert.equal(judge(phone, side(['public/north/a.bin'], picks('north-map'))).state, 'merge');
// Both sides edit one file: its tests, the build and the boot, and the HUD route when both reach it.
const samePhone = judge(phone, side(['public/phone/phone.js'], picks('phone')));
assert.deepEqual([samePhone.state, samePhone.build, samePhone.tests], ['repeat', true, ['phone.mjs']]);
assert.deepEqual(judge(side(['public/ui/a.js'], { ui: true }), side(['public/ui/a.js'], { ui: true })).phases, ['ui']);
assert.deepEqual(judge(side(['public/ui/a.js'], { ui: true }), side(['public/ui/b.js'], { ui: true })).phases, []);
assert.equal(judge(phone, side(['vite.config.js'])).build, true);
assert.equal(judge(phone, side(['package-lock.json'])).state, 'rerun');
assert.equal(judge(phone, side(['README.md'], { docsOnly: true })).state, 'merge');
assert.equal(judge(phone, side(['public/x.js'], picks('x')), 25 * 3600e3).state, 'rerun');
assert.deepEqual(judge(phone, side(['public/data/phone.json'], picks('phone', 'x'))).tests, ['phone.mjs']);
assert.equal(judge(side(['src/a.js']), side(['src/b.js'])).build, true);
assert.equal(judge(side(['src/a.js']), side(['src/b.js'])).state, 'repeat');
for (const probe of ['render', 'flight']) {
  const both = judge(side(['src/a.js'], { [probe]: true }), side(['public/b.js'], { [probe]: true }));
  assert.deepEqual([both.state, both.build, both.phases], ['repeat', true, [probe]]);
}
// A repeat that passed counts from the main commit it used, for the same head only.
const [older1, newer1] = execFileSync('git', ['rev-list', '-2', 'HEAD'], { encoding: 'utf8' }).trim().split('\n').reverse();
const note = join(mkdtempSync(join(tmpdir(), 'fresh-')), '1.json');
assert.equal(passed(1, newer1, newer1, note), undefined);
writeFileSync(note, JSON.stringify({ head: newer1, base: older1 }));
assert.equal(passed(1, newer1, newer1, note), older1);
assert.equal(passed(1, older1, newer1, note), undefined);
writeFileSync(note, JSON.stringify({ head: newer1, base: newer1 }));
assert.equal(passed(1, newer1, older1, note), undefined, 'main without that commit');
rmSync(dirname(note), { recursive: true });
assert.throws(() => check({ log: () => 'echo ' + merge }), /checkout/);
assert.throws(() => check({ jobs: pair, gate: both, log: i => checkoutLog(i === ui.id ? head : merge) }), /checkout/);
for (const jobs of [[build], [planJob, verify, skipped], [planJob, build, verify], [build, verify, skipped],
  [planJob, ui, build, verify, skipped], [planJob, build, verify, ui, ui], [planJob, build, { ...verify, steps: [] }, skipped]]) assert.throws(() => check({jobs}));
assert.throws(() => check({ jobs: [planJob, build, verify, flight, { ...ui, conclusion: 'cancelled' }], gate: both }), /did not pass/);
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
