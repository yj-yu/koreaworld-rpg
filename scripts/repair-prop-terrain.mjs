#!/usr/bin/env node
// [BLDG-A] V50 idempotent repair of the ground under placed Seoul props, re-runnable on any main (binary terrain data races between
//   sessions, so the repair ships as this script, not as data). Runs, in order:
//   1. scripts/restore-prop-terrain.mjs --from=<rev>: puts back the pre-grading height (default e53a12ebd, before acdcb61b6 and
//      4f567ecd7 lowered it) at the vertices of scripts/lib/prop-terrain-protect.mjs (community props, stream stones and lamps).
//   2. scripts/grade-road-terrain.mjs --near=<lat>,<lon>,300 --only=<restored>,<r> for each 500 m cell holding restored vertices:
//      restored heights change neighbour means, so road pokes within r m (default 30) of a restored vertex are graded again. Only
//      those: a full or chunk-wide regrade would also carry other sessions' unfinished grading (on f59abddf3 it lowered a road by
//      3.8 m and opened a new stream dip, tests/road-terrain.mjs fix-stream-crossings --check). Protected vertices are never lowered.
//   3. scripts/bake-alley-parking.mjs (chunks or terrain changed), 4. scripts/build-playgrounds.mjs --dir public/chunks (fingerprint).
//   Then verifies restore-prop-terrain --check and build-playgrounds --check. A second run restores 0 vertices, regrades nothing and
//   re-bakes to the same bytes. Exit 1 when a step or check fails.
// Usage: node scripts/repair-prop-terrain.mjs [--from=e53a12ebd] [--r=30]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const opt = (k, d) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const FROM = opt('from', 'e53a12ebd'), R = Number(opt('r', 30)), t0 = Date.now();
const run = (args, label) => {
  const r = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 });
  const last = (r.stdout || '').trim().split('\n').at(-1) || '';
  if (r.status) { console.error(`[repair-prop-terrain] ${label} failed (exit ${r.status}):\n${(r.stderr || r.stdout || '').slice(-2000)}`); process.exit(1); }
  return last;
};
const tmp = path.join(ROOT, 'node_modules/.cache/repair-prop-terrain.json');
fs.mkdirSync(path.dirname(tmp), { recursive: true });

const sum = [];
sum.push(run(['scripts/restore-prop-terrain.mjs', `--from=${FROM}`, `--out=${tmp}`], 'restore-prop-terrain'));
const V = JSON.parse(fs.readFileSync(tmp, 'utf8')), cl = new Map();
for (let i = 0; i < V.length; i += 2) {
  const k = Math.floor(V[i] / 500) + ',' + Math.floor(V[i + 1] / 500), c = cl.get(k) || cl.set(k, [0, 0, 0]).get(k);
  c[0] += V[i]; c[1] += V[i + 1]; c[2]++;
}
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
let lowered = 0;
for (const [, [x, z, n]] of [...cl].sort()) {
  const la = (O.lat - z / n / O.kz).toFixed(5), lo = (O.lon + x / n / O.kx).toFixed(5);
  const last = run(['scripts/grade-road-terrain.mjs', `--near=${la},${lo},300`, `--only=${tmp},${R}`], `grade-road-terrain --near=${la},${lo},300`);
  lowered += Number(last.match(/\] (\d+) vertices lowered/)?.[1] || 0);
}
sum.push(`[grade-road-terrain] ${cl.size} local regrades (within ${R} m of restored vertices), ${lowered} vertices lowered`);
sum.push(run(['scripts/bake-alley-parking.mjs'], 'bake-alley-parking'));
sum.push(run(['scripts/build-playgrounds.mjs', '--dir', 'public/chunks'], 'build-playgrounds'));
sum.push(run(['scripts/restore-prop-terrain.mjs', `--from=${FROM}`, '--check'], 'restore-prop-terrain --check'));
sum.push(run(['scripts/build-playgrounds.mjs', '--dir', 'public/chunks', '--check'], 'build-playgrounds --check'));
fs.rmSync(tmp, { force: true });
console.log('[repair-prop-terrain] summary:\n  ' + sum.join('\n  ') + `\n[repair-prop-terrain] done in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
