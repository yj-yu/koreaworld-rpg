// The baked turn restrictions outside Seoul (public/data/regional-turns): format, licence, size budget, coverage by province,
// the same bytes from the same sources, and Seoul's own file and streets left alone.
// Run: node --max-old-space-size=6000 tests/regional-turns.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { decodeSnapshot } from '../scripts/lib/regional-turns/snapshot.mjs';
import { validateTile, validateIndex, validateCoverage } from '../scripts/lib/regional-turns/schema.mjs';

const root = new URL('../', import.meta.url), dir = new URL('public/data/regional-turns/', root), json = f => JSON.parse(readFileSync(new URL(f, root), 'utf8'));
const files = readdirSync(dir), index = json('public/data/regional-turns/index.json'), report = json('data/roads/regional-turns-coverage.json');
validateIndex(index, files); validateCoverage(report);
let rules = 0, bytes = 0, largest = 0;
for (const id of index.tiles) {
  const b = readFileSync(new URL(id + '.bin', dir));
  for (const r of validateTile(id, b)) assert.ok(!existsSync(new URL(`public/chunks/c_${Math.floor(r.x / 500)}_${Math.floor(r.z / 500)}.bin`, root)), 'a rule inside the Seoul map');
  rules += (b.length - 4) / 6; bytes += b.length; largest = Math.max(largest, b.length);
}
assert.ok(rules <= report.total.kept && rules > report.total.kept * .9, `${rules} rules in the tiles, ${report.total.kept} kept (the same movement named twice is written once)`);
console.log(`[PASS] 1. ${index.tiles.length} tiles, ${rules} forbidden movements, all outside the Seoul map`);

// A player is over four tiles at most and asks for no other
assert.ok(largest < 12e3 && bytes < 250e3, `largest ${largest}, all ${bytes} bytes`);
console.log(`[PASS] 2. budget: largest tile ${largest} bytes, all together ${bytes}`);

const { note, rules: source } = decodeSnapshot(readFileSync(new URL('data/roads/osm-turns-kr.json.gz', root)));
assert.equal(note.license, 'ODbL-1.0');
assert.equal(source.length, report.total.movements);
const { 서울: seoul, ...rest } = report.provinces;
for (const [name, r] of Object.entries(rest)) assert.ok(r.kept > 0, name + ' has rules');
assert.ok(report.total.closed < report.total.matched * .1, 'few rules had to be dropped to keep a road open');
console.log(`[PASS] 3. every province has some: ${Object.entries(rest).map(([k, r]) => `${k} ${r.kept}`).join(', ')} (dropped to keep a road open: ${report.total.closed})`);

// Junctions named in OpenStreetMap: relation id -> what the sign there says
const kept = new Set(index.tiles.flatMap(id => validateTile(id, readFileSync(new URL(id + '.bin', dir)))).map(r => [r.x, r.z, r.in, r.out].join()));
for (const [relation, kind, where] of [
  [15511928, 'no_left_turn', 'Suwon, Gwonseon-ro into Jeongjo-ro'], [10184182, 'no_left_turn', 'Gwangju, Sangmu-daero into Uncheon-ro'],
  [15820471, 'no_left_turn', 'Gwangju, Sangmusimin-ro into Sicheong-ro 60beon-gil'],
]) assert.ok(source.some(r => r.id === relation && r.kind === kind && kept.has([r.x, r.z, r.in, r.out].join())), where);
console.log('[PASS] 4. three named junctions carry their rule');

assert.equal(createHash('sha256').update(readFileSync(new URL('public/data/turn-bans.json', root))).digest('hex').slice(0, 16), '933d5bbef3a7de48', 'Seoul has its own file');
execFileSync(process.execPath, ['--max-old-space-size=6000', 'scripts/bake-regional-turns.mjs', '--check'], { cwd: root, stdio: ['ignore', 'ignore', 'inherit'] });
console.log('[PASS] 5. the bake gives the same bytes, Seoul\'s file is as it was');
