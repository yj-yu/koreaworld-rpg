// Does a green PR result still count after main moved? Compares the changes on
// both sides since the tested merge with the CI selection rules. Reads GitHub
// and fetches commits. Never comments or changes a branch, and merges only with --merge.
//   node tools/review/fresh.mjs PR_NUMBER            say what is missing
//   node tools/review/fresh.mjs PR_NUMBER --run      also repeat it on the combined tree
//   node tools/review/fresh.mjs PR_NUMBER --merge    the same, then merge this head
// A passed repeat is remembered in .cache/fresh. If main moves meanwhile, only what the newer commits touch is repeated.
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { leftToTrain, overlap, plan } from '../../scripts/ci-tests.mjs';
import { tooCostly } from '../../scripts/merge-train.mjs';
import { python } from '../../scripts/lib/python.mjs';
import { checkout, oid } from './checkout.mjs';

const repo = 'repos/yj-yu/koreaworld-rpg/';
// Review pictures and source data that no check reads. ci.yml skips the same folders.
export const checkoutPaths = ['/*', '!/design-principle/changes/', '!/data/npc-4m/', '!/audit/regional-landmarks/'];
const maxAge = 24 * 3600e3;
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] }).trim();

// Read both sides at fixed revisions, with package.json compared by command.
function side(from, to) {
  const files = git('diff', '--name-only', '--no-renames', '-z', from, to, '--').split('\0').filter(Boolean);
  const json = rev => JSON.parse(git('show', rev + ':package.json'));
  const manifests = files.includes('package.json') ? { before: json(from), after: json(to) } : undefined;
  return { files, checks: plan(files, undefined, undefined, manifests) };
}

// tested: first parent of the merge that CI checked. base: main now.
export function decide({ tested, base, age, ours, theirs }) {
  if (tested === base) return { state: 'merge', why: 'tested on the current main', tests: [], build: false };
  if (age > maxAge) return { state: 'rerun', why: 'the result is older than a day', tests: [], build: false };
  const { rerun, tests, build, phases } = overlap(ours, theirs);
  if (rerun.length) return { state: 'rerun', why: rerun.join('; '), tests, build, phases };
  if (tests.length || build) return { state: 'repeat', why: 'main and the PR meet in a few checks', tests, build, phases };
  return { state: 'merge', why: 'main only changed unrelated files', tests, build, phases };
}

// The caller has already fetched every revision.
export function freshness({ tested, base, head, finished }, now = Date.now()) {
  const same = tested === base;
  return decide({
    tested, base, age: now - Date.parse(finished),
    ours: same ? null : side(git('merge-base', tested, head), head),
    theirs: same ? null : side(tested, base),
  });
}

export function fetchPair(number) {
  git('fetch', '--quiet', 'origin', 'main', 'pull/' + number + '/head');
}

function api(path) {
  return execFileSync('gh', ['api', repo + path], { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] });
}

// Descriptions and labels can change without a push. Read them again before merging.
export function requireCost({ body, labels }, files) {
  if (labels.some(l => l.name === 'urgent')) return;
  const reason = tooCostly(body, files);
  if (reason) throw new Error(reason);
}

export function requireCurrent(pr, { head, base, files }) {
  if (pr.state !== 'open' || pr.draft !== false || pr.base.ref !== 'main' ||
      pr.base.sha !== base || pr.head.sha !== head) throw new Error('PR or main changed while checking');
  requireCost(pr, files);
}

export function inspect(number) {
  const pr = JSON.parse(api('pulls/' + number));
  if (pr.state !== 'open' || pr.draft || pr.base.ref !== 'main') throw new Error('Not an open, ready PR to main');
  const head = pr.head.sha;
  const run = JSON.parse(api('actions/workflows/ci.yml/runs?event=pull_request&head_sha=' + head + '&per_page=20')).workflow_runs
    .find(r => r.conclusion !== 'skipped' && !/^Quick, /.test(r.display_title)); // Only a full check counts.
  if (run?.status !== 'completed' || run.conclusion !== 'success') throw new Error('No successful latest Quality Gate CI run for ' + head.slice(0, 10));
  const { jobs } = JSON.parse(api('actions/runs/' + run.id + '/jobs?per_page=100'));
  const merge = checkout(api('actions/jobs/' + jobs.find(j => j.name === 'build').id + '/logs'));
  if (!merge) throw new Error('The run does not show which merge it tested');
  const parents = JSON.parse(api('commits/' + merge)).parents.map(p => p.sha);
  if (parents.length !== 2 || parents[1] !== head || !oid(parents[0])) throw new Error('The run tested another commit');
  fetchPair(number);
  const base = git('ls-remote', 'origin', 'refs/heads/main').slice(0, 40);
  const at = { number, head, base, tested: passed(number, head, base) || parents[0], finished: run.updated_at };
  const files = git('diff', '--name-only', '--no-renames', '-z', base + '...' + head).split('\0').filter(Boolean);
  requireCurrent(pr, { head, base, files });
  const result = freshness(at);
  // The PR's own run left these to the train, and by hand there is no combined check.
  const left = leftToTrain(files, side(git('merge-base', base, head), head).checks);
  if (left.length && at.tested === parents[0] && result.state !== 'rerun') Object.assign(result, { state: 'repeat', why: 'checks that the PR left to the train', build: true,
    tests: [...new Set([...result.tests, ...left.filter(n => n.endsWith('.mjs'))])], phases: [...new Set([...result.phases || [], ...left.filter(n => !n.endsWith('.mjs'))])] });
  return { ...at, files, ...result };
}

// The main commit of the last repeat that passed for this head.
const memory = number => join('.cache/fresh', number + '.json');
export function passed(number, head, base, file = memory(number)) {
  if (!existsSync(file)) return;
  const last = JSON.parse(readFileSync(file, 'utf8'));
  if (last.head !== head || !oid(last.base)) return;
  try { git('merge-base', '--is-ancestor', last.base, base); return last.base; } catch { /* another history */ }
}

// Browser checks use Python Playwright and the installed Chromium.
function browserPython() {
  const works = p => spawnSync(p, ['-c', 'import playwright, numpy'], { stdio: 'ignore' }).status === 0;
  const own = join(tmpdir(), 'koop-fresh-venv'), inner = join(own, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
  if (works(python)) return python;
  if (works(inner)) return inner;
  execFileSync(python, ['-m', 'venv', own], { stdio: 'inherit' });
  execFileSync(inner, ['-m', 'pip', 'install', '--quiet', '--disable-pip-version-check', 'playwright', 'numpy==2.3.5'], { stdio: 'inherit' });
  return inner;
}

// Join both sides in a throwaway tree and run only the shared checks there.
function repeat({ number, base, head, tests, build, phases }) {
  const tree = git('merge-tree', '--write-tree', base, head).split('\n')[0];
  const commit = git('commit-tree', tree, '-p', base, '-p', head, '-m', 'combined');
  const dir = mkdtempSync(join(tmpdir(), 'koop-fresh-'));
  // Cloud machines carry one Chromium that need not match the version Playwright expects.
  const chromium = join(process.env.PLAYWRIGHT_BROWSERS_PATH || '', 'chromium');
  const env = { ...(process.env.PLAYWRIGHT_BROWSERS_PATH && existsSync(chromium) && { CHROMIUM_PATH: chromium }),
    ...process.env, ...((build || phases.length) && { PYTHON: browserPython() }) };
  const inTree = (cmd, ...args) => {
    const r = spawnSync(cmd, args, { cwd: dir, stdio: 'inherit', env });
    if (r.status !== 0) throw new Error('Failed on the combined tree: ' + [cmd, ...args].join(' '));
  };
  git('worktree', 'add', '--detach', '--no-checkout', dir, commit);
  try {
    inTree('git', 'sparse-checkout', 'set', '--no-cone', ...checkoutPaths);
    inTree('git', 'checkout', '--quiet', commit);
    symlinkSync(resolve('node_modules'), join(dir, 'node_modules'));
    if (build) {
      inTree('node', 'tests/i18n-coverage.mjs');
      inTree('npm', 'run', 'perf:quick');
      inTree('npm', 'run', 'smoke');
    }
    if (tests.length) inTree('node', 'scripts/ci-tests.mjs', 'only', ...tests);
    // One at a time, because they measure frames.
    for (const k of phases) inTree('npm', 'run', ...(k === 'ui' ? ['ui:verify'] : ['perf', '--', '--' + k + '-only']));
    mkdirSync('.cache/fresh', { recursive: true });
    writeFileSync(memory(number), JSON.stringify({ head, base }));
  } finally {
    git('worktree', 'remove', '--force', dir);
    rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [number, flag] = process.argv.slice(2);
    if (!/^[1-9]\d*$/.test(number) || (flag && !['--run', '--merge'].includes(flag))) throw new Error('node tools/review/fresh.mjs PR_NUMBER [--run | --merge]');
    let r = inspect(Number(number));
    for (let round = 0; r.state === 'repeat'; round++) {
      console.log('겹치는 검사 / Shared checks:', [r.build && 'build, size and boot', ...r.phases, ...r.tests].filter(Boolean).join(', '));
      if (!flag || round === 4) break;
      repeat(r);
      r = inspect(Number(number)); // main may have moved
    }
    const text = { merge: '병합 가능 / Merge', repeat: '--run으로 겹치는 검사 필요 / Repeat with --run', rerun: '새 CI 필요 / Update the branch' };
    console.log('#' + number, text[r.state] + ':', r.why, { head: r.head, tested: r.tested, main: r.base });
    if (r.state !== 'merge') process.exitCode = 1;
    else if (flag === '--merge') {
      requireCurrent(JSON.parse(api('pulls/' + number)), r);
      const done = JSON.parse(execFileSync('gh', ['api', '-X', 'PUT', repo + 'pulls/' + number + '/merge', '-f', 'merge_method=merge', '-f', 'sha=' + r.head], { encoding: 'utf8' }));
      console.log('병합함 / Merged', done.sha);
    }
  } catch (e) {
    console.error('보류 / Hold', e.message);
    process.exitCode = 1;
  }
}
