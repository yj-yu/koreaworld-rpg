// Run the PC version's own checks once a night. Most changes that break them are made for the browser, in files no rule in
// scripts/ci-tests.mjs connects with the PC, so without this they stay broken unseen. About six minutes, therefore not on PRs.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { npm } from '../scripts/lib/npm.mjs';

const elsewhere = new Set(['world', 'weather', 'cyclists', // these have a file of their own in tests/
  'native']); // needs the Godot editor, which the runners do not have
const system = '/usr/bin/google-chrome'; // GitHub's runners
const CHROME_PATH = process.env.CHROME_PATH || process.env.CHROMIUM_PATH || (existsSync(system) ? system : '');
const { scripts } = JSON.parse(readFileSync('package.json'));
const failed = [], names = Object.keys(scripts).filter(k => k.startsWith('test:pc-') && !elsewhere.has(k.slice(8)));
if (names.length < 20) throw Error('The PC checks moved: ' + names.join());
for (const name of names) {
  const from = Date.now(), run = spawnSync(npm[0], [...npm[1], 'run', '-s', name], { encoding: 'utf8', maxBuffer: 64 << 20, env: { ...process.env, CHROME_PATH } });
  console.log(run.status === 0 ? 'ok  ' : 'FAIL', name, ((Date.now() - from) / 1000).toFixed(0) + ' s');
  if (run.status !== 0) { failed.push(name); console.error((run.stdout + run.stderr).slice(-3000)); }
}
if (failed.length) { console.error('Broken for the PC version: ' + failed.join(', ')); process.exit(1); }
console.log(`PASS ${names.length} checks of the PC version`);
