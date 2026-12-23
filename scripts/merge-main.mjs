#!/usr/bin/env node
// Merges main into this branch and settles the conflicts that need no decision:
// lists where both sides added entries, and files that a script makes from those lists.
// Anything else is left as a normal git conflict. Nothing is pushed.
// The landmark sheet of the project page takes some minutes and needs Python with Playwright (PYTHON and CHROMIUM_PATH choose them).
// Usage: node scripts/merge-main.mjs [ref, default origin/main]
// On a branch that does not have it yet:
// git fetch origin main && mkdir -p /tmp/koop && git archive origin/main scripts/merge-main.mjs scripts/lib/json-merge.mjs | tar -x -C /tmp/koop && node /tmp/koop/scripts/merge-main.mjs
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { mergeJsonText } from './lib/json-merge.mjs';

// The branch you stand in, so that a branch older than this script can run a copy from elsewhere.
const ROOT = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim(), ref = process.argv[2] || 'origin/main';
const LISTS = ['public/data/landmarks-meta.json', 'public/data/world-static.json', 'public/i18n/en.json', 'public/i18n/keep-ko.json', 'scripts/project-atlas/labels.json',
  'data/asset-watermark-registry.json', 'public/data/landmark-tree-clear.json'];
const isList = file => LISTS.includes(file) || /^scripts\/regional-landmarks\/reusable\/[\w-]+\.json$/.test(file);
const PYTHON = process.env.PYTHON || 'python3';
// Each step: the files it writes, the inputs that make it necessary, the commands.
const STEPS = [
  { writes: ['data/real-shops.json', 'public/data/worker-tables.json'], after: [],
    run: [['node', 'scripts/bake-real-shops.mjs'], ['node', 'scripts/gen-worker-tables.mjs']] },
  { writes: ['public/project/atlas.js', 'public/project/index.html', 'public/project/tour.html', 'public/project/img/landmarks.webp', 'public/project/img/landmarks-full.webp'],
    after: ['public/data/landmarks-meta.json'], run: [[PYTHON, 'scripts/project-atlas/render.py']] },
  { writes: ['public/data/repo-context.json'], after: ['public/data/landmarks-meta.json'], run: [['node', 'scripts/build-repo-context.mjs']] },
];
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
const lines = out => out.split('\n').filter(Boolean);

if (git('status', '--porcelain', '--untracked-files=no')) throw new Error('Commit or set aside your changes first.');
if (ref.startsWith('origin/')) git('fetch', '-q', 'origin', ref.slice(7));
const base = git('merge-base', 'HEAD', ref).trim(), branch = git('rev-parse', 'HEAD').trim(), main = git('rev-parse', ref).trim();
const onMain = new Set(lines(git('diff', '--name-only', base, main)));
const both = new Set(lines(git('diff', '--name-only', base, branch)).filter(file => onMain.has(file)));
let clean = true;
try { git('merge', '--no-commit', '--no-ff', main); } catch { clean = false; }
const open = new Set(lines(git('diff', '--name-only', '--diff-filter=U')));

for (const file of [...open].filter(isList)) {
  const [old, theirs, ours] = [base, main, branch].map(commit => git('show', `${commit}:${file}`));
  const { conflicts, text } = mergeJsonText(old, theirs, ours);
  if (conflicts.length) { console.log(`${file}: both sides changed ${conflicts.slice(0, 5).join(', ')}`); continue; }
  fs.writeFileSync(path.join(ROOT, file), text);
  git('add', file);
  open.delete(file);
  console.log(`${file}: entries of both sides kept`);
}

const blocked = [...open].filter(file => !STEPS.some(step => step.writes.includes(file)));
for (const step of STEPS) {
  const stale = step.writes.filter(file => open.has(file));
  if (!stale.length && !step.after.some(file => both.has(file))) continue;
  if (stale.length) git('checkout', main, '--', ...stale);
  if (blocked.length) { console.log(`Later, run: ${step.run.map(command => command.join(' ')).join(' && ')}`); continue; }
  for (const [command, ...args] of step.run) try { execFileSync(command, args, { cwd: ROOT, stdio: 'inherit' }); } catch {
    console.log(`\n${command} ${args.join(' ')} failed. The merge is not committed: repair the cause, then \`git merge --abort\` and start again.`);
    process.exit(1);
  }
  git('add', ...step.writes);
  console.log(`${step.writes.join(', ')}: made again`);
}
if (blocked.length) {
  console.log(`These need you:\n${blocked.join('\n')}`);
  process.exit(1);
}
const merging = fs.existsSync(path.resolve(ROOT, git('rev-parse', '--git-path', 'MERGE_HEAD').trim()));
if (merging) git('commit', '-q', '--no-edit');
console.log(merging ? `Merged ${ref}${clean ? '' : ', all conflicts settled'}. Run the tests of your change, then push.` : 'Already up to date.');
