// Merge train: who may board, how a failing group is narrowed down, and that joined commits keep every PR.
import assert from 'node:assert/strict';
import childProcess, { execFileSync } from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { judge, lastGood } from '../scripts/live-check.mjs';
import { stalledCheckout } from '../scripts/merge-train.mjs';
import { admit, answered, assemble, lostUpdates, blame, failedTests, left, missing, nextTrials, onward, publishing, rank, repeatTests, settled, shuttle, split, tooCostly, withdrawn, within, sayOnce, reserve, clashes } from '../scripts/merge-train.mjs';
import { narrow, plan, splitChecks } from '../scripts/ci-tests.mjs';

const home = { full_name: 'a/b' };
const pr = { draft: false, base: { ref: 'main', repo: home }, head: { sha: 'x', repo: home } };
const run = { status: 'completed', conclusion: 'success', html_url: 'u', created_at: '2026-01-01T10:00:00Z' };
assert.deepEqual(admit(pr, [run]), { go: true });
assert.ok(admit({ ...pr, draft: true }, [run]).wait);
assert.ok(admit(pr, []).wait);
assert.ok(admit(pr, [{ ...run, status: 'in_progress', conclusion: null }]).wait);
assert.ok(admit(pr, [{ ...run, conclusion: 'cancelled' }]).out, 'a check that ran out of time does not wait forever');
assert.ok(admit(pr, [{ ...run, conclusion: 'failure' }]).out);
assert.ok(admit({ ...pr, base: { ...pr.base, ref: 'other' } }, [run]).out);
// Only the full check counts, and a label that started nothing hides nothing.
const quick = { ...run, display_title: 'Quick, Title' }, full = { ...run, display_title: 'Full, Quick, a title' };
assert.ok(admit(pr, [quick]).wait);
assert.ok(admit(pr, [{ ...run, conclusion: 'skipped' }, full, quick]).go);
assert.ok(admit(pr, [{ ...run, conclusion: 'skipped' }, quick]).wait);
assert.ok(admit(pr, [{ ...full, status: 'queued', conclusion: null }, full]).go, 'the same commit does not wait for a second pass');
assert.match(admit({ ...pr, mergeable: false }, []).out, /conflicts/, 'a conflict starts no checks (PR 749)');
assert.ok(admit({ ...pr, mergeable: null }, []).wait);
// A group is judged when its jobs have ended, before `verify` finds a runner, and never sooner or more kindly.
{
  const job = (name, conclusion) => ({ name, conclusion, status: conclusion ? 'completed' : 'queued' });
  const good = [job('plan', 'success'), job('build', 'success'), job('checks (ui)', 'success')], verify = job('verify');
  assert.equal(settled([...good, verify]), 'success');
  const stuck = {
    ...job('checks (tests-5)', 'cancelled'), id: 161975169422,
    started_at: '2026-12-28T19:28:44Z', completed_at: '2026-12-28T19:43:47Z',
    steps: [job('Run actions/checkout@v7', 'cancelled'), job('Run ./.github/actions/verify', 'skipped')],
  };
  const first = { run_attempt: 1, conclusion: 'failure' };
  const retry = (change = {}, attempt = {}, extra = []) =>
    stalledCheckout({ ...first, ...attempt }, [...good, { ...stuck, ...change }, ...extra, verify]);
  assert.equal(retry({}, { conclusion: null }), stuck.id, 'wait for verify before requesting a rerun');
  assert.equal(retry(), stuck.id);
  assert.equal(retry({ name: 'build', conclusion: 'timed_out' }), stuck.id);
  assert.equal(retry({}, { conclusion: 'cancelled' }), undefined);
  assert.equal(retry({}, { run_attempt: 2 }), undefined);
  assert.equal(retry({ completed_at: '2026-12-28T19:30:00Z' }), undefined);
  assert.equal(retry({ steps: [job('Run actions/checkout@v7', 'success'), job('Run ./.github/actions/verify', 'cancelled')] }), undefined);
  assert.equal(retry({ steps: undefined }), undefined);
  assert.equal(retry({}, {}, [job('checks (render)', 'failure')]), undefined);
  assert.equal(retry({}, {}, [{ ...stuck, id: 2 }]), undefined);
  assert.equal(settled(good), undefined, 'without verify in the list more jobs may follow');
  assert.equal(settled([...good, job('checks (render)'), verify]), undefined);
  assert.equal(settled([...good, job('verify', 'success')]), undefined, 'then the run itself tells');
  assert.equal(settled([job('plan', 'success'), job('build', 'success'), job('checks', 'skipped'), verify]), 'success');
  for (const bad of ['failure', 'cancelled', 'timed_out', 'skipped']) {
    assert.equal(settled([...good, job('checks (render)', bad), verify]), 'failure', bad);
    assert.equal(settled([job('plan', 'success'), job('build', bad), verify]), 'failure', 'build ' + bad);
  }
}
const stopped = { ...full, conclusion: 'cancelled' };
assert.ok(admit(pr, [stopped, { ...full, status: 'in_progress', conclusion: null }]).wait, 'a cancelled twin decides nothing (PR 789)');
{ // The last job of a PR's own run only reads the others. The PR does not wait for a runner to do that.
  const job = (name, conclusion) => ({ name, status: conclusion ? 'completed' : 'queued', conclusion }), going = { ...full, id: 7, status: 'in_progress', conclusion: null };
  const see = (...jobs) => admit(pr, answered([stopped, going, quick], id => { assert.equal(id, 7); return jobs; }));
  const good = [job('plan', 'success'), job('build', 'success'), job('checks (tests-1)', 'success')];
  assert.ok(see(...good, job('verify')).go);
  assert.ok(see(...good).wait);
  assert.ok(see(...good, job('checks (tests-2)'), job('verify')).wait);
  assert.match(see(...good, job('checks (tests-2)', 'failure'), job('verify')).out, /failed/);
  assert.match(see(...good, job('checks (tests-2)', 'cancelled'), job('verify')).out, /failed/);
  const done = [{ ...full, id: 8 }, going];
  assert.equal(answered(done, () => assert.fail('a commit that passed needs no second look')), done);
}
assert.match(admit(pr, [stopped, { ...full, conclusion: 'failure' }]).out, /failed/);
const fork = { ...pr, head: { sha: 'x', repo: { full_name: 'c/b' } } };
assert.ok(admit(fork, [run], '2026-01-01T09:00:00Z').out, 'a push after the label needs a new look');
assert.ok(admit(fork, [run], undefined).out);
assert.ok(admit(fork, [{ ...run, created_at: '2026-01-01T11:00:05Z' }, run], '2026-01-01T11:00:00Z').go, 'the label itself starts a run');

// Drive the same steps as `run` with a pretend check. Everyone good lands, and only the bad ones leave.
function drive(prs, fails) {
  let queue = [...prs], suspects = [], rounds = 0;
  const landed = [], dropped = [];
  while (queue.length) {
    assert.ok(++rounds < 60, 'the train must end');
    const next = nextTrials(queue, suspects);
    suspects = next.later;
    assert.ok(next.trials.length && next.trials.length <= 2);
    const before = [...landed];
    for (const group of next.trials) {
      if (!fails([...before, ...group])) {
        // A second pass in one round met the old main, so it rides again.
        if (landed.length === before.length) { landed.push(...group); queue = queue.filter(n => !group.includes(n)); }
        continue;
      }
      const s = split(group);
      suspects.push(...s.suspects);
      if (s.drop) { dropped.push(s.drop); queue = queue.filter(n => n !== s.drop); }
    }
  }
  return { landed: landed.sort((a, b) => a - b), dropped, rounds };
}
const ten = Array.from({ length: 10 }, (_, i) => i + 1);
assert.equal(drive(ten, () => false).rounds, 1, 'ten good PRs need one check');
const one = drive(ten, set => set.includes(7));
assert.deepEqual(one.dropped, [7]);
assert.deepEqual(one.landed, ten.filter(n => n !== 7));
assert.ok(one.rounds <= 8, 'one bad PR in ten took ' + one.rounds + ' rounds');
const two = drive(ten, set => set.includes(2) || set.includes(9));
assert.deepEqual(two.dropped.sort(), [2, 9]);
const pair = drive(ten, set => set.includes(3) && set.includes(8));
assert.equal(pair.dropped.length, 1, 'two that only clash with each other lose one');
assert.equal(pair.landed.length, 9);

// Urgent PRs ride in a group of their own, ahead of everyone else.
assert.deepEqual(nextTrials([1, 2, 3, 4], [], 2, [2, 4]), { trials: [[2, 4], [1, 3]], later: [] });
assert.deepEqual(nextTrials([1, 2, 3, 4, 5], [[3], [5]], 2, [2]), { trials: [[2], [3]], later: [[5]] }, 'the rest comes back by itself');
assert.deepEqual(nextTrials([1, 2], [], 1, [2]), { trials: [[2]], later: [] });
assert.deepEqual(nextTrials([2], [], 2, [2]).trials, [[2]]);
// A long queue rides in groups of fifteen, first come first, and the second group behind the first
{ const q = Array.from({ length: 40 }, (_, k) => k + 1), t = nextTrials(q, []);
  assert.deepEqual(t.trials, [q.slice(0, 15), q.slice(15, 30)]); assert.deepEqual(t.later, [], 'those who wait are free to ride with newcomers');
  assert.deepEqual(nextTrials(q, [[38, 39]]).trials, [q.slice(0, 15), [38, 39]], 'a group that failed before still gets its turn');
  assert.deepEqual(nextTrials(q, [q.slice(0, 20)], 3).trials, [q.slice(20, 35), q.slice(0, 15), q.slice(15, 20)], 'a larger group that failed is cut as well');
  assert.deepEqual(nextTrials(q, [], 2, [], 100).trials, [q]); }

// The real loop with pretend PRs. A result is the list of PRs in it, a check takes some ticks, and time only moves when everybody waits.
async function world({ arrive, takes = 10, behind = takes, breaks = () => false, leave = {}, names = true, urgent = [], leaving = () => false, broken = false }) {
  let now = 0, main = [], sleepers = [];
  const gone = new Set(), landedAt = {}, sent = [], checks = [];
  const sleep = ticks => new Promise(done => sleepers.push({ at: now + ticks, done }));
  const open = () => Object.keys(arrive).map(Number).filter(n => arrive[n] <= now && !main.includes(n) && !gone.has(n) && !(leave[n] <= now));
  const same = (a, b) => a.join() === b.join();
  const io = {
    say() {}, idle: () => now > 300, wait: () => sleep(1), base: () => main, leaving: () => leaving(now, main),
    within: pr => main.includes(pr.number),
    ready: () => new Map(open().map(n => [n, { number: n, head: { sha: 's' + n }, labels: urgent.includes(n) ? [{ name: 'urgent' }] : [] }])),
    sendBack: pr => { sent.push(pr.number); gone.add(pr.number); },
    assemble: (base, prs) => ({ tip: [...base, ...prs.map(p => p.number)], aboard: prs, alone: [] }),
    async check(lane, t) {
      const record = { lane, at: now, prs: t.aboard.map(p => p.number), base: t.base, tip: t.tip, behind: !!t.lead };
      checks.push(record);
      for (let i = 0; i < (t.lead ? behind : takes); i++) {
        await sleep(1);
        const left = record.prs.filter(n => leave[n] <= now);
        if (left.length || t.lead && (t.lead.failed || t.lead.over && !t.lead.over.landed)) { record.stopped = now; return { cancelled: true, gone: left }; }
      }
      return { ok: !breaks(t.tip) };
    },
    async blame(lane, t) {
      await sleep(5);
      if (broken) return { main: ['tests/x.mjs'] };
      return names ? { bad: t.aboard.map(p => p.number).filter(n => breaks([n])).map(number => ({ number, tests: ['tests/x.mjs'], beside: [] })) } : {};
    },
    land(t) {
      if (!same(t.base, main) || t.aboard.some(p => leave[p.number] <= now)) return false;
      for (const n of t.tip.slice(main.length)) landedAt[n] = now;
      main = t.tip;
      return true;
    },
    onward: t => same(t.base, main) ? undefined : { aboard: t.aboard, base: main, tip: [...main, ...t.aboard.map(p => p.number)] },
  };
  let end, error;
  shuttle(io).then(() => { end = true; }, e => { end = true; error = e; });
  while (!end) {
    for (let i = 0; i < 50; i++) await null;
    if (end) break;
    assert.ok(sleepers.length && now < 1000, 'the train must end');
    now = Math.min(...sleepers.map(s => s.at));
    const due = sleepers.filter(s => s.at <= now);
    sleepers = sleepers.filter(s => s.at > now);
    due.forEach(s => s.done());
  }
  assert.equal(new Set(main).size, main.length, 'nobody lands twice');
  return { landedAt, sent, checks, main, error };
}
{
  const late = { 1: 0, 2: 0, 3: 0, 4: 2, 5: 2, 6: 2 };
  // Those who come during a check follow at once, on top of it, and land without another check.
  const good = await world({ arrive: late });
  assert.deepEqual(good.main, [1, 2, 3, 4, 5, 6]);
  assert.equal(good.checks.length, 2);
  assert.deepEqual([good.checks[1].base, good.checks[1].behind], [[1, 2, 3], true]);
  assert.ok(good.landedAt[4] <= 13, 'not 20: ' + good.landedAt[4]);
  // Two latecomers are not worth eight runners.
  const two = await world({ arrive: { 1: 0, 2: 2, 3: 2 } });
  assert.deepEqual(two.checks.map(c => [c.prs, c.behind]), [[[1], false], [[2, 3], false]]);
  // The one ahead breaks something: the followers are never blamed, start again at once, and land.
  for (const names of [true, false]) {
    const bad = await world({ arrive: late, names, breaks: set => set.includes(2) });
    assert.deepEqual(bad.sent, [2]);
    assert.deepEqual([...bad.main].sort(), [1, 3, 4, 5, 6]);
    assert.ok(bad.checks.filter(c => c.behind)[0].stopped <= 12, 'stopped before the names are known');
  }
  // Also when the follower fails first: that result says nothing about its own PRs.
  const early = await world({ arrive: late, behind: 3, names: false, breaks: set => set.includes(2) });
  assert.deepEqual(early.checks.filter(c => c.prs.includes(4)).map(c => c.prs), [[4, 5, 6], [4, 5, 6]]);
  // A follower that breaks something is judged once the group ahead has landed.
  const tail = await world({ arrive: late, breaks: set => set.includes(5) });
  assert.deepEqual(tail.sent, [5]);
  assert.deepEqual([...tail.main].sort(), [1, 2, 3, 4, 6]);
  // Somebody leaves the group ahead: the others do not wait for the other lane.
  const quit = await world({ arrive: late, leave: { 1: 6 } });
  assert.deepEqual([...quit.main].sort(), [2, 3, 4, 5, 6]);
  assert.ok(Math.max(...Object.values(quit.landedAt)) <= 18, JSON.stringify(quit.landedAt));
  // An urgent PR never rides behind anybody.
  const hurry = await world({ arrive: { 1: 0, 2: 0, 3: 0, 9: 3 }, urgent: [9] });
  assert.deepEqual([hurry.checks[1].prs, hurry.checks[1].behind], [[9], false]);
  assert.deepEqual([...hurry.main].sort(), [1, 2, 3, 9]);
  // A new script: whoever is on the way lands first, and nobody else starts.
  const over = await world({ arrive: { ...late, 7: 14, 8: 14, 9: 14 }, leaving: t => t >= 5 && 'new script' });
  assert.deepEqual(over.main, [1, 2, 3, 4, 5, 6]);
  // Many PRs, some bad, some arriving late: every good one lands, every bad one is sent back.
  for (let seed = 1; seed <= 40; seed++) {
    let x = seed; const rnd = () => (x = x * 16807 % 2147483647) / 2147483647;
    const arrive = {}, bad = new Set();
    for (let n = 1; n <= 24; n++) { arrive[n] = Math.floor(rnd() * 80); if (rnd() < .15) bad.add(n); }
    const all = await world({ arrive, names: rnd() < .7, breaks: set => set.some(n => bad.has(n)) });
    assert.deepEqual(all.sent.sort((a, b) => a - b), [...bad].sort((a, b) => a - b), 'seed ' + seed);
    assert.deepEqual([...all.main].sort((a, b) => a - b), Object.keys(arrive).map(Number).filter(n => !bad.has(n)), 'seed ' + seed);
  }
  // Main itself is broken: the train stops with the reason and blames nobody.
  const broken = await world({ arrive: late, breaks: () => true, broken: true });
  assert.match(broken.error.message, /main itself fails tests\/x\.mjs/);
  assert.deepEqual(broken.sent, []);
}

// A missing or stale dist used to make both the PR and main fail scene-cost before any measurement.
{
  const scene = 'tests/scene-cost.mjs', other = 'tests/module-versions.mjs', plain = 'tests/a.mjs --webgpu';
  const calls = [], all = () => true;
  const run = (cmd, args, options) => {
    assert.equal(options.stdio, 'ignore');
    calls.push([cmd, ...args].join(' '));
    return { status: Number(args[0] === scene) };
  };
  assert.deepEqual(repeatTests([scene, other, plain], run, all), [scene]);
  assert.deepEqual(calls, ['node scripts/shaders.mjs', 'npm run build', 'node ' + scene, 'node ' + scene, 'node ' + other, 'node ' + plain]);
  calls.length = 0;
  assert.deepEqual(repeatTests([scene], run, all), [scene]);
  assert.equal(calls[1], 'npm run build', 'main must also build when the PR left dist behind');
  calls.length = 0;
  assert.deepEqual(repeatTests([scene, plain], run, f => f !== scene), []);
  assert.deepEqual(calls, ['node scripts/shaders.mjs', 'node ' + plain]);
  assert.throws(() => repeatTests([scene], run, f => f !== 'dist/index.html'), /build/);
  assert.throws(() => repeatTests([scene], cmd => ({ status: Number(cmd === 'npm') }), all), /build/);
  assert.throws(() => repeatTests([plain], () => ({ status: 1 }), all), /shader/);
  assert.throws(() => repeatTests([plain], (_, args) => ({ status: args[0].startsWith('tests/') ? null : 0 }), all), /finish/);
}

// Tests name every bad PR in one go, including one that only clashes with an earlier one.
const breaks = (set, bad) => bad.some(b => b.every(n => set.includes(n))) ? ['tests/x.mjs'] : [];
const x = ['tests/x.mjs'], y = 'tests/y.mjs';
assert.deepEqual(blame(ten, x, set => breaks(set, [[2], [3, 8]])).bad.map(b => b.number), [2, 8]);
assert.deepEqual(blame(ten, x, () => []), { main: [], bad: [] });
assert.deepEqual(blame(ten, x, set => breaks(set, [[1], [10]])).bad.map(b => b.number), [1, 10]);
let runs = 0;
blame(ten, x, set => (runs++, breaks(set, [[7]])));
assert.ok(runs <= 7, 'one bad PR in ten took ' + runs + ' runs');
// What main fails by itself is held against nobody, and hides nobody who breaks something else.
assert.deepEqual(blame(ten, x, () => x), { main: x, bad: [] });
assert.deepEqual(blame(ten, [...x, y], (set, tests) => tests.filter(t => t !== y || set.includes(4))), { main: x, bad: [{ number: 4, tests: [y], beside: [1, 2, 3] }] });
// A run is stopped as soon as somebody aboard is closed or loses the label.
assert.deepEqual(left([{ number: 1 }, { number: 2 }], [{ number: 1 }, { number: 9 }]), [2]);
assert.deepEqual(left([{ number: 1 }], [{ number: 1 }]), []);
const jobs1 = [{ id: 1, name: 'checks (tests-1)', conclusion: 'failure' }, { id: 2, name: 'checks (ui)', conclusion: 'success' }, { id: 3, name: 'verify', conclusion: 'failure' }];
assert.deepEqual(failedTests(jobs1, () => 'z Failed tests: tests/a.mjs, tests/b-c.mjs\n'), ['tests/a.mjs', 'tests/b-c.mjs']);
assert.deepEqual(failedTests([...jobs1, { id: 4, name: 'checks (render)', conclusion: 'failure' }], id => id === 1 ? 'Failed tests: tests/a.mjs\n' : 'too many draw calls'), ['tests/a.mjs'], 'a named test counts beside a failure without a name');
assert.equal(failedTests([{ id: 4, name: 'checks (render)', conclusion: 'failure' }], () => 'too many draw calls'), null);
assert.deepEqual(failedTests(jobs1, () => 'Failed tests: tests/a.mjs --webgpu\n'), ['tests/a.mjs --webgpu'], 'only the mode that failed runs again');
assert.equal(failedTests(jobs1, () => 'Failed tests: tests/a.mjs; rm x\n'), null);

// A pass counts on a newer main only if no check could see both sides.
const side = (...files) => ({ files, checks: plan(files) });
assert.equal(missing(side('src/streamer.js'), side('docs/VISION.md')).done, true);
assert.equal(missing(side('src/streamer.js'), side('package-lock.json')), null, 'new dependencies need every check');
const both = missing(side('src/streamer.js', 'public/phone/phone.js'), side('src/streamer.js'));
assert.equal(both.done, false);
// The workflow then plans only those checks, and everything when no list is given.
const all = plan(['src/streamer.js', 'public/phone/phone.js']);
const less = narrow(all, 'Merge train check\n\nOnly: ' + JSON.stringify({ phases: both.phases, tests: both.tests }));
assert.ok(both.phases.includes('flight') && less.flight);
assert.ok(less.selected.size < all.selected.size && [...less.selected.keys()].every(n => both.tests.includes(n)));
assert.ok(all.ui && !less.ui && !splitChecks(less).includes('ui'));
assert.equal(narrow(all, 'Merge train check'), all);
{ // A workflow and a test change on main (PR 1284) made two passed groups build and boot again.
  const inert = side('.github/workflows/full.yml', 'scripts/nightly-issue.mjs', 'tests/nightly-issue.mjs');
  const group = side('src/streamer.js', 'vite.config.js', 'scripts/ci-tests.mjs'), rest = missing(group, inert);
  assert.deepEqual([rest.done, rest.build, rest.tests, rest.phases], [false, false, ['ci-tests.mjs', 'merge-train.mjs'], []]);
  assert.equal(missing(side('src/streamer.js', 'vite.config.js'), side('scripts/nightly-issue.mjs')).done, true);
  for (const [a, b] of [['vite.config.js', 'src/streamer.js'], ['public/npc/npc.js', 'scripts/pack-chunks-v2.mjs'], ['vite.config.js', 'scripts/shaders.mjs']])
    for (const [x, y] of [[a, b], [b, a]]) assert.equal(missing(side(x), side(y)).build, true, x + ' and ' + y);
  const only = o => narrow(group.checks, 'Merge train check\n\nOnly: ' + JSON.stringify(o));
  assert.equal(only({ phases: [], tests: [], build: false }).testsOnly, true);
  assert.ok(!only({ phases: [], tests: [], build: true }).testsOnly && !only({ phases: [], tests: [] }).testsOnly);
}

// Real git objects: order, parents, and conflicts with main or with another PR.
// A hook or another worktree can export GIT_DIR, GIT_INDEX_FILE and friends.
// chdir alone would then reinitialize and commit into the caller's repository.
const local = execFileSync('git', ['rev-parse', '--local-env-vars'], { encoding: 'utf8' }).trim().split(/\r?\n/);
const inherited = Object.fromEntries(local.filter(k => k in process.env).map(k => [k, process.env[k]]));
const dir = mkdtempSync(join(tmpdir(), 'koop-train-')), start = process.cwd();
try {
  for (const key of Object.keys(inherited)) delete process.env[key];
  process.chdir(dir);
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  git('init', '-q', '-b', 'main');
  assert.equal(realpathSync(git('rev-parse', '--absolute-git-dir')), realpathSync(join(dir, '.git')));
  git('config', 'user.name', 't'); git('config', 'user.email', 't@example.com');
  const commit = files => { for (const [f, v] of Object.entries(files)) writeFileSync(f, v); git('add', '-A'); git('commit', '-qm', 'c'); return git('rev-parse', 'HEAD'); };
  const old = commit({ a: '1', b: '1', c: '1' });
  const branch = (number, files) => { git('checkout', '-q', '--detach', old); return { number, title: 'T' + number, head: { sha: commit(files), label: 'o:b' + number } }; };
  const p1 = branch(1, { a: '2' }), p2 = branch(2, { b: '2' }), p3 = branch(3, { a: '3' }), p4 = branch(4, { c: '4' });
  git('checkout', '-q', 'main');
  const base = commit({ c: '9' });
  const t = assemble(base, [p1, p2, p3, p4]);
  assert.deepEqual([t.aboard, t.later, t.alone].map(l => l.map(p => p.number)), [[1, 2], [3], [4]]);
  assert.equal(git('show', t.tip + ':a') + git('show', t.tip + ':b') + git('show', t.tip + ':c'), '229');
  assert.equal(git('rev-parse', t.tip + '^2'), p2.head.sha);
  assert.equal(git('rev-parse', t.tip + '~2'), base, 'main only moves forward');
  assert.deepEqual([within(p1.head.sha, t.tip), within(p3.head.sha, t.tip)], [true, false], 'a landed PR does not ride again');
  assert.match(git('log', '-1', '--format=%s', t.tip), /^Merge pull request #2 from o\/b2$/);
  { // A feature integrated newer main, then someone merged that result
    // onto an older main and used the old tree. Git sees no conflict.
    const wrong = git('commit-tree', p1.head.sha + '^{tree}', '-p', old, '-p', t.tip, '-m', 'stale');
    const child = (parent, tree) => git('commit-tree', tree + '^{tree}', '-p', parent, '-m', 'follow-up');
    const loss = { merge: wrong, old, shared: base, count: 1 };
    assert.deepEqual(lostUpdates(base, wrong), loss);
    assert.deepEqual(lostUpdates(base, child(wrong, p2.head.sha)), loss, 'one further commit still lost c');
    assert.equal(lostUpdates(base, child(wrong, t.tip)), undefined, 'the author restored c');
    assert.equal(lostUpdates(base, p1.head.sha), undefined, 'a branch behind main');
    assert.equal(lostUpdates(base, t.tip), undefined, 'a normal merge');
    const good = git('commit-tree', t.tip + '^{tree}', '-p', old, '-p', t.tip, '-m', 'correct');
    assert.equal(lostUpdates(base, child(good, p1.head.sha)), undefined, 'a separate revert');
    const intentional = child(t.tip, p1.head.sha);
    const explicit = git('commit-tree', p1.head.sha + '^{tree}', '-p', old, '-p', intentional, '-m', 'keep topic');
    assert.equal(lostUpdates(base, explicit), undefined, 'the topic itself changed c');
  }
  // A PR that git cannot join in the partial clone (two merge bases) stays behind alone. Any other failure still stops the train.
  // A shell script named git on PATH does not intercept git.exe on Windows.
  // Fail only the specified merge-tree call. All other git commands run normally.
  const execute = childProcess.execFileSync;
  function withFailure(stderr) {
    try {
      childProcess.execFileSync = (command, args, options) => {
        if (command === 'git' && args.includes('merge-tree') && args.at(-1) === p1.head.sha) {
          throw Object.assign(new Error(stderr), { status: 128, stderr });
        }
        return execute(command, args, options);
      };
      syncBuiltinESMExports();
      return assemble(base, [p1, p2]);
    } finally {
      childProcess.execFileSync = execute;
      syncBuiltinESMExports();
    }
  }
  const rest = withFailure('fatal: remote error: upload-pack: not our ref 88f729cc');
  assert.deepEqual([rest.aboard, rest.alone].map(l => l.map(p => p.number)), [[2], [1]]);
  assert.throws(() => withFailure('fatal: unable to access GitHub'), /unable to access/);
  assert.equal(execFileSync, execute);

  // A younger PR waits for an older one that it would send back, but not when it is urgent, joins beside it, or the older one stands still.
  assert.deepEqual([clashes(base, p1, p3), clashes(base, p1, p2), clashes(base, p4, p1), clashes(base, p1, p3)], [true, false, false, true]);
  {
    const pr = (p, ...names) => ({ ...p, labels: names.map(name => ({ name })) }), clash = (a, b) => clashes(base, a, b), now = 1e9;
    const held = (list, waits, age = 60e3) => [...reserve(list, waits.map(w => ({ pr: w, since: now - age })), clash, now)];
    assert.deepEqual(held([pr(p2), pr(p3)], [p1]), [[3, 1]]);
    assert.deepEqual(held([pr(p3, 'urgent')], [p1]), []);
    assert.deepEqual(held([pr(p1)], [p3]), [], 'the older one does not wait');
    assert.deepEqual(held([pr(p3)], [p1], 50 * 60e3), []);
  }

  // Shared lists keep the entries of both PRs. A made group that both changed stays as the earlier one has it, whole.
  const list = entries => JSON.stringify({ version: 1, meta: entries }).replace('"Z"', '-0'), meta = 'public/data/landmarks-meta.json';
  const page = (count, stamp, hand = '') => `<h1>${hand}</h1>\n<p>one\n<p>two\n<span data-atlas-count>${count}</span>\n<script src="atlas.js?v=${stamp}"></script>\n`;
  const sheet = (names, cols, hand = 'old') => `// ${hand}\nconst names = ${JSON.stringify(names)};\nconst cols = ${cols};\nconst rows = 1;\n`;
  const made = (names, cols, stamp, hand) => ({ 'public/project/img/landmarks.webp': 'small' + stamp, 'public/project/img/landmarks-full.webp': 'full' + stamp,
    ...Object.fromEntries(Array.from({ length: 25 }, (_, i) => ['public/project/img/landmarks-' + i + '.webp', 'crop' + i + stamp])),
    'public/project/atlas.js': sheet(names, cols), 'public/project/index.html': page(names.length, stamp, hand), 'public/project/tour.html': page(names.length, stamp),
    'public/data/repo-context.json': '{"n":' + names.length + '}' });
  for (const folder of ['public/data', 'public/project/img']) mkdirSync(folder, { recursive: true });
  git('checkout', '-q', 'main');
  const first = { id: 'a', y: 'Z' }, lists = commit({ [meta]: list([first]), ...made(['a'], 1, 'aa') });
  const add = (number, files) => { git('checkout', '-q', '--detach', lists); return { number, title: 'T' + number, head: { sha: commit(files), label: 'o:b' + number } }; };
  const p5 = add(5, { [meta]: list([first, { id: 'b', r: 1 }]), ...made(['a', 'b'], 2, 'bb') });
  const p6 = add(6, { [meta]: list([first, { id: 'c' }]), ...made(['a', 'c'], 3, 'cc', 'by hand') });
  const p7 = add(7, { [meta]: list([{ id: 'a', y: 1 }, { id: 'b', r: 2 }]) }), p8 = add(8, { 'public/project/atlas.js': sheet(['a'], 1, 'new') });
  const p9 = add(9, { [meta]: list([first, { id: 'd' }]), 'public/project/index.html': page(1, 'aa', 'other') });
  const joined = assemble(lists, [p5, p6, p7, p8, p9]);
  assert.deepEqual([joined.aboard, joined.later, joined.alone].map(l => l.map(p => p.number)), [[5, 6, 8], [7, 9], []]);
  const at = file => execFileSync('git', ['show', joined.tip + ':' + file], { encoding: 'utf8' });
  assert.equal(at(meta), '{"version":1,"meta":[{"id":"a","y":-0},{"id":"b","r":1},{"id":"c"}]}', 'both entries, digits as written');
  for (const [file, text] of Object.entries(made(['a', 'b'], 2, 'bb', 'by hand')))
    assert.equal(at(file), file.endsWith('atlas.js') ? sheet(['a', 'b'], 2, 'new') : text, file + ' is the first PR\'s, with what the others wrote by hand');

  // Two changes to one shader file both counted up its name: the train keeps the tip's name and joins the rest. More than the name waits.
  const shader = (top, key, foot, more = '') => `${top}\nvoid a() {}\nvoid b() {}\nvoid c() {}\nm.customProgramCacheKey = () => 'box-surface-${key}';\n${foot}\n${more}`;
  git('checkout', '-q', '--detach', old);
  const glsl = commit({ 's.js': shader('top', 8, 'foot') });
  const sBranch = (number, files) => { git('checkout', '-q', '--detach', glsl); return { number, title: 'T' + number, head: { sha: commit(files), label: 'o:b' + number } }; };
  const s1 = sBranch(20, { 's.js': shader('top one', 9, 'foot') }), s2 = sBranch(21, { 's.js': shader('top', 12, 'foot two') });
  const s3 = sBranch(22, { 's.js': shader('top three', 9, 'foot') }), s4 = sBranch(23, { 's.js': shader('top', 9, 'foot', "n.customProgramCacheKey = () => 'other-1';\n") });
  const s5 = sBranch(24, { 'n.txt': 'top one\nkey 9\n' }), s6 = sBranch(25, { 'n.txt': 'top\nkey 12\n' });
  const keyed = assemble(glsl, [s1, s2, s3, s4, s5, s6]);
  assert.deepEqual([keyed.aboard, keyed.later, keyed.alone].map(l => l.map(p => p.number)), [[20, 21, 24], [22, 23, 25], []]);
  assert.equal(git('show', keyed.tip + ':s.js'), shader('top one', 9, 'foot two').trim(), 'both changes, the name of the first aboard');
  // Two distant insertions both increment the header by one. Git accepts that line once.
  const registry = 'data/asset-watermark-registry.json';
  const models = names => ({ [registry]: JSON.stringify({
    totalAssets: names.length, layer2Assets: names.length, unitArchAssets: 0,
    assets: [...names].map(path => ({ path, mode: 'layer1+layer2' })),
  }, null, 2) + '\n' });
  git('checkout', '-q', '--detach', old); mkdirSync('data', { recursive: true });
  const origin = commit(models('bdfhjlnp'));
  const left = commit(models('bdefhjlnp'));
  git('checkout', '-q', '--detach', origin);
  const right = commit(models('bdfhjlnop'));
  const raw = git('merge-tree', '--write-tree', left, right);
  assert.equal(JSON.parse(git('show', raw + ':' + registry)).totalAssets, 9);
  const both = assemble(left, [{ number: 32, head: { sha: right, label: 'o:models' }, title: 'new' }]);
  const want = models('bdefhjlnop')[registry].trim();
  assert.equal(git('show', both.tip + ':' + registry), want);
  execFileSync(process.execPath, [join(start, 'scripts/merge-main.mjs'), left]);
  assert.equal(git('show', 'HEAD:' + registry), want);

  // The same new text from two PRs, on two lines git joins without a conflict, stays once. With another English text the second PR waits.
  assert.deepEqual(sayOnce('{\n "a": "1",\n "b": "2",\n "a": "1"\n}\n'), { text: '{\n "a": "1",\n "b": "2"\n}\n', clash: undefined });
  assert.equal(sayOnce('{\n "a": "1",\n "a": "2"\n}\n').clash, 'a');
  git('checkout', '-q', '--detach', old); mkdirSync('public/i18n', { recursive: true });
  const words = (top, foot) => ({ 'public/i18n/en.json': ['{', top, ...'abcdefgh'].map((s, i) => i > 1 ? `  "${s}": "${s}",` : s).filter(Boolean).concat(foot || [], '  "z": "z"', '}\n').join('\n') });
  const spoken = commit(words()), say = (number, ...lines) => { git('checkout', '-q', '--detach', spoken); return { number, title: 'T' + number, head: { sha: commit(words(...lines)), label: 'o:b' + number } }; };
  const said = assemble(spoken, [say(30, '  "산": "Mountain",'), say(31, '', '  "산": "Hill",'), say(32, '', '  "산": "Mountain",')]);
  assert.deepEqual([said.aboard, said.later, said.alone].map(l => l.map(p => p.number)), [[30, 32], [31], []]);
  assert.equal(execFileSync('git', ['show', said.tip + ':public/i18n/en.json'], { encoding: 'utf8' }), words('  "산": "Mountain",')['public/i18n/en.json'], 'once, and the rest as it was');
  // Main already landed the first translation. The conflicting PR must leave even at the front of a fresh group.
  const onto = said.aboard[0].head.sha, conflict = said.later[0], same = said.aboard[1];
  for (const queue of [[conflict, same], [same, conflict]]) {
    const group = assemble(onto, queue);
    assert.deepEqual([group.aboard, group.later, group.alone].map(l => l.map(p => p.number)), [[32], [], [31]]);
    assert.equal(git('show', group.tip + ':public/i18n/en.json'), words('  "산": "Mountain",')['public/i18n/en.json'].trim());
  }
  assert.equal(clashes(onto, conflict, same), false, 'a PR that conflicts with main cannot hold another PR');
  assert.equal(sayOnce('{\n "a": "one",\n "\\u0061": "two"\n}\n').clash, 'a');
  assert.deepEqual(sayOnce('{\n "a": "one",\n "\\u0061": "\\u006fne"\n}\n'), { text: '{\n "a": "one"\n}\n', clash: undefined });
  // A local merge uses the same rule. Matching translations leave one entry. A conflict stays visible for review.
  const mergeOnto = pr => {
    git('checkout', '-q', '--detach', pr.head.sha);
    return execFileSync(process.execPath, [join(start, 'scripts/merge-main.mjs'), onto], { encoding: 'utf8' });
  };
  mergeOnto(same);
  assert.equal(git('show', 'HEAD:public/i18n/en.json'), words('  "산": "Mountain",')['public/i18n/en.json'].trim());
  assert.throws(() => mergeOnto(conflict), e => e.status === 1 && e.stdout.includes('two translations for "산"'));
  assert.equal(git('rev-parse', 'HEAD'), conflict.head.sha);
  assert.equal(git('rev-parse', 'MERGE_HEAD'), onto);
  assert.equal(git('show', ':public/i18n/en.json'), words('  "산": "Mountain",', '  "산": "Hill",')['public/i18n/en.json'].trim());
  git('merge', '--abort');
  // Main moved under a group that passed: it rides on from the new main at once, and only when nobody aboard conflicts.
  const d1 = branch(5, { 'x.md': '1' }), d2 = branch(6, { 'y.md': '1' }), docs = assemble(old, [d1, d2]);
  git('checkout', '-q', '--detach', old);
  const moved = commit({ 'z.md': '1' }), clash = commit({ 'y.md': '2' });
  const next = onward({ ...docs, base: old }, moved);
  assert.deepEqual([next.base, next.aboard.map(p => p.number), next.only.done], [moved, [5, 6], true]);
  assert.equal(git('rev-parse', next.tip + '~2'), moved);
  assert.equal(onward({ ...docs, base: old }, clash), undefined, 'a conflict waits for the next train');
  assert.equal(onward({ ...docs, base: old }, old), undefined, 'somebody was withdrawn, main is the same');
} finally {
  Object.assign(process.env, inherited);
  process.chdir(start);
  rmSync(dir, { recursive: true, force: true });
}

// The site changes at most every 20 minutes, except for an urgent fix, and nothing that landed is forgotten.
const at = m => new Date(m * 60e3).toISOString(), site = (m, head_sha, conclusion) => ({ created_at: at(m), head_sha, conclusion, status: conclusion ? 'completed' : 'in_progress' });
assert.equal(publishing([], 'b', 0), 'now');
assert.equal(publishing([site(0, 'a', 'success')], 'b', 19 * 60e3), 'later');
assert.equal(publishing([site(0, 'a', 'success')], 'b', 19 * 60e3, true), 'now');
assert.equal(publishing([site(0, 'a', 'success')], 'b', 20 * 60e3), 'now');
assert.equal(publishing([site(9, 'b', 'cancelled'), site(0, 'a', 'success')], 'b', 21 * 60e3), 'now', 'a cancelled deploy does not count');
for (const done of ['success', null]) assert.equal(publishing([site(0, 'b', done)], 'b', 60 * 60e3, true), 'done');
assert.equal(publishing([site(0, 'b', 'failure')], 'b', 20 * 60e3), 'now', 'a failed deploy is tried again');
assert.equal(publishing([site(30, 'b', 'failure'), site(0, 'b', 'failure')], 'b', 90 * 60e3), 'done', 'a build that failed twice waits for a repair');
assert.equal(lastGood([{ id: 9, conclusion: 'success' }, { id: 5, conclusion: 'success' }, { id: 6, conclusion: 'failure' }, { id: 3, conclusion: 'success' }], 7).id, 5);
assert.equal(lastGood([{ id: 9, conclusion: 'success' }], 7), null);
// A fault of the server is waited out and never puts an older build back. Two failures of the page itself do.
const verdict = async (...runs) => { let i = 0; const waits = []; return [await judge(() => ({ ok: runs[i] === 'ok', output: runs[i++] ?? assert.fail('one start too many') }), async ms => { waits.push(ms / 1e3); }), waits.join()]; };
const fault = 'console.error: Failed to load resource: the server responded with a status of 503 ()';
assert.deepEqual(await verdict('ok'), ['starts', '']);
assert.deepEqual(await verdict(fault, fault, 'ok'), ['starts', '60,60']);
assert.deepEqual(await verdict('TypeError', fault, 'TypeError'), ['broken', '10,60']);
assert.deepEqual(await verdict('status of 404 ()', 'status of 404 ()'), ['broken', '10']);
assert.deepEqual(await verdict(fault, fault, fault, fault, fault), ['server', '60,60,60,60']);
assert.deepEqual([{ labels: [{ name: 'urgent' }], body: '' }, { labels: [], body: 'x\n**Cost:** +1 draw, -170 MB' }, { labels: [], body: 'Cost: none' }, { labels: [], body: null }].map(rank), [0, 1, 2, 2]);
assert.doesNotMatch(readFileSync('.github/workflows/pages.yml', 'utf8'), /^  push:/m, 'only the train publishes');
// A change to what players run states its cost, and a large one waits.
const page = ['src/main.js'];
assert.equal(tooCostly('', ['tests/a.mjs', 'docs/a.md', 'public/i18n/en.json']), null);
assert.match(tooCostly(null, page), /no `Cost:` line/);
for (const ok of ['Cost: none', 'Text\r\n\r\n**Cost:** none, shader constants only\r\n', '- Cost: +1 draw, +5k triangles, +0.05 ms, +1 MB', 'Cost: -3 draws, -0.4 ms', 'Cost: +5 draws, -6 draws (PR 749)', '비용: 없음']) assert.equal(tooCostly(ok, page), null, ok);
assert.match(tooCostly('Cost: +12 draws, +0.1 ms', page), /adds 12 draws\./);
assert.match(tooCostly('Cost: +9 draws, -4 draws', page), /adds 5 draws\./);
assert.equal(tooCostly('Cost: +1.2M triangles', page), null);
assert.match(tooCostly('Cost: +2M triangles, +3 draws', page), /adds 3 draws/);
assert.match(tooCostly('Cost: -2M triangles, +0.2 ms, +3 MB', page), /adds 0.2 ms, 3 MB/);
assert.match(tooCostly(readFileSync('.github/PULL_REQUEST_TEMPLATE.md', 'utf8'), page), /no `Cost:` line/, 'an unfilled template states nothing');
assert.match(tooCostly('Cost: not measured', page), /neither/);
// PR 915 cited the spread across quality tiers in PR 785 after stating its actual credit.
const credit = '-32 MB (PR 785, which took a colour picture of 16 to 64 MB out of the shadow maps)';
assert.equal(tooCostly('Cost: -17 draws, +32 MB on High, ' + credit, page), null);
assert.match(tooCostly('Cost: +35 MB, ' + credit, page), /adds 3 MB/);
assert.match(tooCostly('Cost: +32 MB, ' + credit + ', +3 MB', page), /adds 3 MB/);
for (const line of [
  'Cost: 16-64 MB', '비용: 16~64 MB', 'Cost: 16 MB - 64 MB', 'Cost: 16 MB to 64 MB', 'Cost: +16 MB-64 MB', 'Cost: 64 to 16 MB', 'Cost: +32 MB, -32 MB (16 to 64 MB)',
  'Cost: +32 MB, -32 MB (PR 785, +16 to 64 MB)', 'Cost: +3 MB, -3 MB (PR 785, 16 to 64 MB)',
  'Cost: -32 draws (PR 785, 16 to 64 MB)', 'Cost: 16 to 64 MB (PR 785)'
]) assert.match(tooCostly(line, page), /adds 64 MB/, line);
assert.match(tooCostly('Cost: 8-16 draws', page), /adds 16 draws/);
assert.equal(tooCostly('Cost: 19-21k triangles', page), null);
assert.equal(tooCostly('Cost: 0.05-0.1 ms, 1-2 draws, 1-2 MB', page), null);
for (const bound of ['20-21K', '20k-21k', '19.5k to 21k', '21,000-12,000']) {
  assert.match(tooCostly('Cost: ' + bound + ' triangles, +3 MB', page), /adds 3 MB/, bound);
}
assert.match(tooCostly('Cost: .05-.15 ms', page), /adds 0\.15 ms/);
assert.match(tooCostly('Cost: -' + '9'.repeat(350) + ' MB', page), /finite/);
assert.equal(tooCostly('Cost: 1 MB to 2 MB', page), null);
assert.equal(tooCostly('Cost: +32 MB -32 MB (PR 785)', page), null);
assert.equal(rank({ labels: [], body: 'Cost: 1-2 draws' }), 2);
assert.equal(rank({ labels: [], body: 'Cost: about -4.6% of script time, 0 MB' }), 1);
// PR 774 landed although its label was taken off during the checks. The train looks again right before it lands a group.
{
  const L = (...names) => names.map(name => ({ name })), ready = 'ready to merge', now = o => ({ state: 'open', labels: L(ready), body: 'Cost: none', ...o });
  const out = o => withdrawn([{ number: 7 }], [now(o)], [page]);
  assert.deepEqual(out({}), []);
  assert.deepEqual(out({ labels: [] }), [7]);
  assert.deepEqual(out({ state: 'closed' }), [7]);
  assert.deepEqual(out({ body: 'Cost: +9 draws' }), [7]);
  assert.deepEqual(out({ body: 'Cost: 1-9 draws' }), [7]);
  assert.deepEqual(out({ body: '', labels: L(ready, 'urgent') }), []);
  assert.deepEqual(withdrawn([{ number: 1 }, { number: 2 }], [now(), now({ labels: [] })], [page, page]), [2]);
}
// The job that can write must take its code from main only.
const yml = readFileSync('.github/workflows/merge-train.yml', 'utf8');
assert.match(yml, /ref: main/);
assert.match(yml, /^  push:\n    branches: \[main\]/m, 'a PR merged by hand is published too');
assert.doesNotMatch(yml, /head\.(ref|sha)|npm (ci|install|run)/);
const blamer = readFileSync('.github/workflows/merge-train-blame.yml', 'utf8');
assert.match(blamer, /permissions:\n  contents: read\n/);
assert.doesNotMatch(blamer, /secrets\.|GH_TOKEN/);
const checks = readFileSync('.github/workflows/checks.yml', 'utf8');
assert.match(checks, /workflow_dispatch:[\s\S]*permissions:\n  contents: read\n/);
assert.doesNotMatch(checks, /secrets\./);
// A PR and a train must pass the same jobs, or a check could be lost on the way to main.
const ci = readFileSync('.github/workflows/ci.yml', 'utf8');
assert.match(ci, /^run-name: \$\{\{ .+ && 'Quick' \|\| 'Full' \}\}, /m);
// A label-only run must neither cancel the real run nor publish a skipped verify.
const trigger = "github.event.action != 'labeled' || github.event.label.name == 'full check' || " +
  "(github.event.label.name == 'ready to merge' && startsWith(github.head_ref, 'claude/') && !contains(github.event.pull_request.labels.*.name, 'full check'))";
assert.ok(ci.includes("group: ci-${{ github.ref }}${{ !(" + trigger + ") && github.run_id || '' }}"));
assert.ok(ci.includes('if: ${{ ' + trigger + ' }}'));
assert.ok(ci.includes("name: ${{ needs.plan.result == 'skipped' && 'label only' ||"));
const quickRule = /github\.event_name == 'pull_request' && startsWith\(github\.head_ref, 'claude\/'\)(?: && !contains\(github\.event\.pull_request\.labels\.\*\.name, '[\w ]+'\))+/g;
assert.equal(new Set(ci.match(quickRule)).size, 1, 'the name and the plan of a run must agree');
assert.equal(ci.match(quickRule).length, 2);
const jobs = text => text.slice(text.indexOf('\njobs:')).replace(/^ *#.*\n/gm, '');
assert.equal(jobs(checks), jobs(readFileSync('.github/workflows/ci.yml', 'utf8')), 'checks.yml must match ci.yml');
console.log('[PASS] Merge train boarding, splitting, joined commits and trust boundary');
