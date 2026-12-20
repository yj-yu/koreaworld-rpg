// CLI paths are native filenames. A hand-built file URL can turn a direct
// invocation into a successful no-op on a drive or below a directory with #.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { encodeSignals } from '../scripts/lib/seoul-signals.mjs';

const base = path.resolve(import.meta.dirname, '..');
const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'KO-OP 길 #1 '));
const parked = 'scripts/lib/parked-tiles.mjs';
const intake = 'scripts/asset-intake.mjs';
const signals = 'scripts/build-seoul-signals.mjs';
const personas = 'scripts/bake-korea-personas.mjs';
const gaps = 'scripts/build-osm-signal-gaps.mjs';
const commands = [parked, intake, signals, gaps, personas];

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
    'scripts/lib/approach-links.mjs', 'scripts/lib/seoul-signals.mjs',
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


  // A malformed OSM refresh cannot replace a working combined table.
  fs.mkdirSync(path.join(dir, 'hd'));
  fs.writeFileSync(path.join(dir, 'hd/index.json'), '{}');
  fs.mkdirSync(path.join(scratch, 'public/chunks'));
  fs.writeFileSync(path.join(scratch, 'public/chunks/manifest.json'), JSON.stringify({
    origin: { lat: 37, lon: 127, kx: 80000, kz: 100000 }, mapRoads: [],
  }));
  const city = '서울시 #1.bin', source = '보완 자료.json', out = '신호등.bin';
  const write = (name, data) => fs.writeFileSync(path.join(scratch, name), data);
  const read = name => fs.readFileSync(path.join(scratch, name));
  const data = { cols: ['isSignalNode','lat','lon'], rows: [[1,37.001,127]] };
  write(city, encodeSignals([{ x: 1, z: 2, flags: 8, yawByte: 0 }]));
  write(source, JSON.stringify(data));
  const build = [gaps, '--input', city, '--source', source, '--out', out];
  run(build);
  const combined = read(out);
  assert.equal(combined.readUInt32LE(8), 2);
  assert.equal(combined.readUInt32LE(12), 1);
  run([gaps, '--input', out, '--source', source, '--out', out, '--check']);
  data.rows.push([1,37,127.002]);
  write(source, JSON.stringify(data));
  assert.match(run([...build, '--check'], 1), /Stale SSIG/);
  assert.deepEqual(read(out), combined);
  write(source, JSON.stringify({ ...data, rows: [] }));
  assert.match(run(build, 1), /Invalid Overture/);
  assert.deepEqual(read(out), combined);
  assert.ok(!fs.existsSync(path.join(dir, 'seoul-signals.bin')));

  const bench = path.join(base, 'research/seoulsim/mind-bench.mjs');
  const sample = JSON.parse(run([bench, '--population', '100', '--players', '2', '--view', '3', '--hours', '1']));
  assert.deepEqual([sample.population, sample.players, sample.view, sample.hours], [100, 2, 3, 1]);
} finally {
  fs.rmSync(scratch, { recursive: true, force: true });
}

console.log('[PASS] direct CLI execution, import safety, generated tiles and validation under Unicode and reserved URL characters');
