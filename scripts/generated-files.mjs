#!/usr/bin/env node
// Makes the files that scripts make from the shared lists: the landmark sheet of the project page and the repository
// context of the phone (GENERATED in scripts/lib/json-merge.mjs). PRs that add landmarks leave them alone, so that they
// do not conflict with each other in pictures and counts. The files are brought up to date by a PR of their own.
//   node scripts/generated-files.mjs          says which groups are behind this checkout
//   node scripts/generated-files.mjs --make   makes them here and tests them with --fresh. Commit the result on a
//                                             branch from the latest main and open a PR like any other.
// PYTHON and CHROMIUM_PATH choose the Python with Playwright and the browser that draw the sheet (about six minutes).
import { execFileSync, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { GENERATED } from './lib/json-merge.mjs';

const options = { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] };
const git = (...args) => execFileSync('git', args, options).trim();
const lines = out => out.split('\n').filter(Boolean);
const files = group => [...group.whole, ...Object.keys(group.parts)];
// Twice, so that one slow moment on the runner does not count. `show` prints why it failed.
function passes(group, show = false) {
  if (!group.check) return true;
  for (let i = 0, run; i < 2; i++) {
    if ((run = spawnSync('node', group.check, options)).status === 0) return true;
    if (show) console.log(String(run.stderr).slice(-2000));
  }
  return false;
}

// Did what a group is drawn from change between two commits?
export const moved = (group, from, to) => !group.from || lines(git('diff', '--name-only', from, to, '--', ...group.from)).length > 0;

// Behind: an input changed after the group was last made, or its own check fails. Cheap groups are made and compared.
export function behind(group, head = 'HEAD') {
  if (!group.from) return true;
  const last = git('log', '-1', '--format=%H', head, '--', group.whole[0]);
  return !last || moved(group, last, head) || !passes(group);
}

function make(group) {
  for (const [command, ...args] of group.run)
    execFileSync(command === 'python3' ? process.env.PYTHON || 'python3' : command, args, { stdio: 'inherit' });
  if (!passes(group, true)) throw new Error(`${group.check.join(' ')} fails on ${group.name} as it was just made`);
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  if (process.argv.includes('--make')) {
    const groups = GENERATED.filter(group => behind(group));
    groups.forEach(make);
    const changed = lines(git('status', '--porcelain', '--', ...GENERATED.flatMap(files)));
    console.log(changed.length ? `Made again: ${groups.map(g => g.name).join(', ')}.\n${changed.join('\n')}` : 'Nothing is behind.');
  } else for (const group of GENERATED.filter(g => g.from)) console.log(`${group.name}: ${behind(group) ? 'behind. node scripts/generated-files.mjs --make brings it up to date' : 'up to date'}`);
}
