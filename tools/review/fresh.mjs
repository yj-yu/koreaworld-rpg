// Does a green PR result still count after main moved? Compares the changes on
// both sides since the tested merge with the CI selection rules. Reads GitHub
// and fetches commits. Never merges, comments or changes a branch.
//   node tools/review/fresh.mjs PR_NUMBER          say what is missing
//   node tools/review/fresh.mjs PR_NUMBER --run    also repeat it on the combined tree
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { overlap, plan } from '../../scripts/ci-tests.mjs';
import { checkout } from './check.mjs';

const repo = 'repos/yj-yu/koreaworld-rpg/';
// Review pictures and source data that no check reads. ci.yml skips the same folders.
export const checkoutPaths = ['/*', '!/design-principle/changes/', '!/data/npc-4m/', '!/audit/regional-landmarks/'];
const maxAge = 24 * 3600e3;
const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const oid = v => /^[0-9a-f]{40}$/.test(v);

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
  const { rerun, tests, build } = overlap(ours, theirs);
  if (rerun.length) return { state: 'rerun', why: rerun.join('; '), tests, build };
  if (tests.length || build) return { state: 'repeat', why: 'main and the PR meet in a few checks', tests, build };
  return { state: 'merge', why: 'main only changed unrelated files', tests, build };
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

export function inspect(number) {
  const pr = JSON.parse(api('pulls/' + number));
  if (pr.state !== 'open' || pr.draft || pr.base.ref !== 'main') throw new Error('Not an open, ready PR to main');
  const head = pr.head.sha;
  const run = JSON.parse(api('actions/workflows/ci.yml/runs?event=pull_request&head_sha=' + head + '&per_page=20')).workflow_runs[0];
  if (run?.status !== 'completed' || run.conclusion !== 'success') throw new Error('No successful latest Quality Gate CI run for ' + head.slice(0, 10));
  const { jobs } = JSON.parse(api('actions/runs/' + run.id + '/jobs?per_page=100'));
  const merge = checkout(api('actions/jobs/' + jobs.find(j => j.name === 'build').id + '/logs'));
  if (!merge) throw new Error('The run does not show which merge it tested');
  const parents = JSON.parse(api('commits/' + merge)).parents.map(p => p.sha);
  if (parents.length !== 2 || parents[1] !== head || !oid(parents[0])) throw new Error('The run tested another commit');
  fetchPair(number);
  const base = git('ls-remote', 'origin', 'refs/heads/main').slice(0, 40);
  const at = { number, head, base, tested: parents[0], finished: run.updated_at };
  return { ...at, ...freshness(at) };
}

// Join both sides in a throwaway tree and run only the shared checks there.
function repeat({ base, head, tests, build }) {
  const tree = git('merge-tree', '--write-tree', base, head).split('\n')[0];
  const commit = git('commit-tree', tree, '-p', base, '-p', head, '-m', 'combined');
  const dir = mkdtempSync(join(tmpdir(), 'koop-fresh-'));
  const inTree = (cmd, ...args) => {
    const r = spawnSync(cmd, args, { cwd: dir, stdio: 'inherit' });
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
    }
    for (const name of tests) inTree('node', 'tests/' + name);
  } finally {
    git('worktree', 'remove', '--force', dir);
    rmSync(dir, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  try {
    const [number, flag] = process.argv.slice(2);
    if (!/^[1-9]\d*$/.test(number) || (flag && flag !== '--run')) throw new Error('node tools/review/fresh.mjs PR_NUMBER [--run]');
    let r = inspect(Number(number));
    if (r.state === 'repeat') {
      console.log('겹치는 검사 / Shared checks:', [r.build && 'build and size', ...r.tests].filter(Boolean).join(', '));
      if (flag) {
        repeat(r);
        r = { ...r, state: 'merge', why: 'shared checks passed on the combined tree' };
      }
    }
    const text = { merge: '병합 가능 / Merge', repeat: '--run으로 겹치는 검사 필요 / Repeat with --run', rerun: '새 CI 필요 / Update the branch' };
    console.log('#' + number, text[r.state] + ':', r.why, { head: r.head, tested: r.tested, main: r.base });
    if (r.state !== 'merge') process.exitCode = 1;
  } catch (e) {
    console.error('보류 / Hold', e.message);
    process.exitCode = 1;
  }
}
