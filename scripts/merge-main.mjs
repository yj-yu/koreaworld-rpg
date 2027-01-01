#!/usr/bin/env node
// Merges main into this branch and settles the conflicts that need no decision:
// lists where both sides added entries, and files that a script makes from those lists.
// Anything else is left as a normal git conflict. Nothing is pushed.
// The landmark sheet of the project page and the repository context are not made again here: main's copy is kept, and
// a PR of their own brings them up to date (scripts/generated-files.mjs). --make makes them here as well (the sheet takes
// some minutes and needs Python with Playwright; PYTHON and CHROMIUM_PATH choose them).
// Usage: node scripts/merge-main.mjs [ref, default origin/main] [--make]
// On a branch that does not have it yet:
// git fetch origin main && mkdir -p /tmp/koop && git archive origin/main scripts/merge-main.mjs scripts/lib/json-merge.mjs | tar -x -C /tmp/koop && node /tmp/koop/scripts/merge-main.mjs
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { alignShaderKeys, DICTIONARY, sayOnce, GENERATED, groupOf, isSharedList as isList, keepParts, mergeShared, recountRegistry, REGISTRY } from './lib/json-merge.mjs';

// The branch you stand in, so that a branch older than this script can run a copy from elsewhere.
const ROOT = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
const make = process.argv.includes('--make'), ref = process.argv.slice(2).find(arg => !arg.startsWith('--')) || 'origin/main';
const PYTHON = process.env.PYTHON || 'python3';
// Each step: the files it writes, the inputs that make it necessary, the commands.
const playgrounds = { writes: ['public/chunks/manifest.json'], after: [], run: [['node', 'scripts/build-playgrounds.mjs']] };
const STEPS = [
  { writes: ['public/data/han-park-trees.bin'], after: [], run: [['node', 'scripts/build-han-park-trees.mjs']] },
  playgrounds,
  { writes: ['data/real-shops.json', 'data/annexes.json', 'public/data/worker-tables.json'], after: [],
    run: [['node', 'scripts/bake-real-shops.mjs'], ['node', 'scripts/gen-worker-tables.mjs']] },
  ...(make ? GENERATED.map(group => ({ writes: [...group.whole, ...Object.keys(group.parts)], after: ['public/data/landmarks-meta.json'],
    run: group.run.map(([command, ...args]) => [command === 'python3' ? PYTHON : command, ...args]) })) : []),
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
  const [old, theirs, ours] = [base, main, branch].map(commit => execFileSync('git', ['show', `${commit}:${file}`], { cwd: ROOT, maxBuffer: 1 << 28 }));
  const { conflicts, data } = mergeShared(file, old, theirs, ours);
  // Only the table of school grounds is in question, and its script makes it again from the merged chunks.
  if (conflicts.length && file === playgrounds.writes[0] && conflicts.every(place => /^\/playgrounds(?:Meta)?\//.test(place))) playgrounds.due = true;
  else if (conflicts.length) { console.log(`${file}: both sides changed ${conflicts.slice(0, 5).join(', ')}`); continue; }
  fs.writeFileSync(path.join(ROOT, file), data);
  git('add', file);
  open.delete(file);
  console.log(`${file}: entries of both sides kept`);
}

// Both sides counted up the name of a shader (SHADER_KEY in scripts/lib/json-merge.mjs): main's name, and the rest merged by lines.
for (const file of [...open].filter(file => /\.m?js$/.test(file) && !groupOf(file))) {
  const show = commit => { try { return git('show', `${commit}:${file}`); } catch { return null; } }, texts = [main, base, branch].map(show);
  const sides = texts.includes(null) ? null : alignShaderKeys(...texts), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-merge-'));
  try {
    if (!sides) continue;
    sides.forEach((side, i) => fs.writeFileSync(path.join(dir, String(i)), side));
    fs.writeFileSync(path.join(ROOT, file), execFileSync('git', ['merge-file', '-p', '0', '1', '2'], { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 28 }));
    git('add', file);
    open.delete(file);
    console.log(`${file}: both sides renamed a shader, main's name kept`);
  } catch { /* more than the name conflicts */ } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

// A made group that both sides changed: main's copy, whole. In files that are partly written by hand, only the made parts.
for (const group of make ? [] : GENERATED.filter(group => [...open].some(file => groupOf(file) === group))) {
  const left = [];
  for (const file of group.whole) { git('checkout', main, '--', file); open.delete(file); }
  for (const [file, patterns] of Object.entries(group.parts)) {
    const theirs = git('show', `${main}:${file}`), target = path.join(ROOT, file);
    let text;
    if (!open.has(file)) text = keepParts(fs.readFileSync(target, 'utf8'), theirs, patterns);
    else {
      // With the made parts alike on all three sides, what is left to merge was written by hand.
      const sides = [keepParts(git('show', `${branch}:${file}`), theirs, patterns), keepParts(git('show', `${base}:${file}`), theirs, patterns), theirs];
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'koop-merge-'));
      try {
        if (!sides.includes(null)) {
          sides.forEach((side, i) => fs.writeFileSync(path.join(dir, String(i)), side));
          text = execFileSync('git', ['merge-file', '-p', '0', '1', '2'], { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 28 });
        }
      } catch { /* what was written by hand conflicts too */ } finally { fs.rmSync(dir, { recursive: true, force: true }); }
    }
    if (text == null) { left.push(file); continue; }
    fs.writeFileSync(target, text);
    git('add', file);
    open.delete(file);
  }
  console.log(`${group.name}: main's copy kept${left.length ? ', except in ' + left.join(', ') : ''}. A PR of its own brings it up to date (scripts/generated-files.mjs).`);
}

// Distant insertions in en.json can be a semantic conflict even after a clean Git merge.
if (both.has(DICTIONARY) && !open.has(DICTIONARY) && git('ls-files', '--stage', '--', DICTIONARY).startsWith('100644 ')) {
  const data = git('show', ':' + DICTIONARY), once = sayOnce(data);
  if (once.clash !== undefined) {
    console.log(`${DICTIONARY}: two translations for ${JSON.stringify(once.clash)}. Resolve the duplicates, run node tests/i18n-dictionary.mjs and stage the file before committing.`);
    open.add(DICTIONARY);
  } else if (once.text !== data) {
    fs.writeFileSync(path.join(ROOT, DICTIONARY), once.text);
    git('add', DICTIONARY);
  }
}

// Git can merge two equal header increments as one while keeping both new rows.
if (both.has(REGISTRY) && !open.has(REGISTRY) && git('ls-files', '--stage', '--', REGISTRY).startsWith('100644 ')) {
  const data = git('show', ':' + REGISTRY), counted = recountRegistry(data);
  if (counted !== data) {
    fs.writeFileSync(path.join(ROOT, REGISTRY), counted);
    git('add', REGISTRY);
  }
}

const blocked = [...open].filter(file => !STEPS.some(step => step !== playgrounds && step.writes.includes(file)));
for (const step of STEPS) {
  const stale = step === playgrounds ? [] : step.writes.filter(file => open.has(file));
  if (!step.due && !stale.length && !step.after.some(file => both.has(file))) continue;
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
