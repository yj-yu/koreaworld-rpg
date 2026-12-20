// CLI paths are native filenames. A hand-built file URL can turn a direct
// invocation into a successful no-op on a drive or below a directory with #.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const base = path.resolve(import.meta.dirname, '..');
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'KO-OP 길 #1 '));
const parked = 'scripts/lib/parked-tiles.mjs';
const intake = 'scripts/asset-intake.mjs';
const signals = 'scripts/build-seoul-signals.mjs';
const personas = 'scripts/bake-korea-personas.mjs';
const commands = [parked, intake, signals, personas];

function run(args, expected = 0) {
  const r = spawnSync(process.execPath, args, { cwd: scratch, encoding: 'utf8', timeout: 30000 });
  if (r.error) throw r.error;
  assert.equal(r.status, expected, args[0] + ' ' + r.stderr + r.stdout);
  return r.stdout + r.stderr;
}

try {
  // Copy just these self-contained modules. No symlinks or shell quoting,
  // no production writes and no network access are needed.
  for (const file of [...commands, 'public/contribute/asset-checks.mjs',
    'scripts/import-nemotron-personas.mjs', 'public/npc/core.js',
    'public/npc/citizen-ties.js', 'src/districts.js']) {
    const dst = path.join(scratch, file);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(path.join(base, file), dst);
  }
  fs.writeFileSync(path.join(scratch, 'package.json'), '{"type":"module"}');
  const modules = commands.map(f => pathToFileURL(path.join(scratch, f)).href);
  const load = modules.map(url => 'await import(' + JSON.stringify(url) + ');').join('\n');
  assert.equal(run(['--input-type=module', '-e', load]), '', 'imports must stay quiet');

  const dir = path.join(scratch, 'public/data');
  fs.mkdirSync(path.join(dir, 'parking'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'parking/p_-2_3.bin'), '');
  assert.match(run([parked, '--check'], 1), /MISMATCH/);
  assert.match(run([parked]), /written/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(dir, 'parked-tiles.json'))).parking, '-2_3');
  assert.match(run([parked, '--check']), /same/);

  const event = '자료 #2.json';
  fs.writeFileSync(path.join(scratch, event), '{"issue":{"body":"No attachment"}}');
  assert.match(run([intake, '--event', event]), /no zip attachment/);
  run([intake, '--event', event, '--out', 'result.json']);
  const result = JSON.parse(fs.readFileSync(path.join(scratch, 'result.json')));
  assert.equal(result.skip, 'no zip attachment');
  assert.deepEqual(result.files, []);

  assert.match(run([signals, 'missing.xlsx'], 1), /Missing source xlsx: missing\.xlsx/);
  assert.match(run([personas, '--check'], 2), /usage: --input/);

  const bench = path.join(base, 'research/seoulsim/mind-bench.mjs');
  const sample = JSON.parse(run([bench, '--population', '100', '--players', '2', '--view', '3', '--hours', '1']));
  assert.deepEqual([sample.population, sample.players, sample.view, sample.hours], [100, 2, 3, 1]);
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}

console.log('[PASS] direct CLI execution, import safety, generated tiles and validation under Unicode and reserved URL characters');
