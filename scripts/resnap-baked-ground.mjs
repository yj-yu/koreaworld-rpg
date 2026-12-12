#!/usr/bin/env node
/**
 * resnap-baked-ground.mjs, move baked props (public/chunks/bake.json rows [slot, x, y, z, ...]) with the ground after a terrain step.
 *
 * Baked rows store an absolute y (heightAt at bake time + the prop's own offset). Terrain data steps that run after the bakes
 * (grade-road-terrain, smooth-road-profiles, raise-han-levee, fix-stream-crossings) move the ground under them, so street trees,
 * stairs, hydrants and benches float or sink. This step compares the ground at each row in an older tree (git rev) with the
 * current ground and shifts rows that stood on the old ground (y within ON m of it, and nearer to it than to the new ground) by
 * the same amount. Rows on roofs, decks or
 * bridges (higher above the old ground) stay. Writes bake.json, bake_{tx}_{tz}.json tiles and bake-tiles.json like bakeSlot.
 * Usage: node scripts/resnap-baked-ground.mjs --from=<git rev with the old terrain tiles> [--check]
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..'), D = path.join(ROOT, 'public/chunks');
const arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.split('=')[1], CHECK = process.argv.includes('--check');
const FROM = arg('from'), ON = .6, MIN = .02;
if (!FROM) throw new Error('--from=<git rev> is required');
const OLD = fs.mkdtempSync(path.join(os.tmpdir(), 'resnap-'));
const files = execSync(`git ls-tree --name-only ${FROM} public/chunks/`, { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(f => /height_|terrain_overview|manifest\.json$/.test(f));
execSync(`git archive ${FROM} ${files.join(' ')} | tar -x -C ${OLD}`, { cwd: ROOT, maxBuffer: 1e9 });
const { heightAt } = await import('./bake-props.mjs');
const { heightAt: oldAt } = await import('./bake-props.mjs?old');
const OLDDIR = path.join(OLD, 'public/chunks');
const rd = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const bake = rd(path.join(D, 'bake.json'));
let moved = 0, maxD = 0;
for (const r of bake) {
  const ho = oldAt(r[1], r[3], OLDDIR);
  if (Math.abs(r[2] - ho) > ON) continue;
  const hn = heightAt(r[1], r[3]), d = hn - ho;
  // rows baked later on the new ground already follow it
  if (Math.abs(d) < MIN || Math.abs(r[2] - hn) <= Math.abs(r[2] - ho)) continue;
  r[2] = Math.round((r[2] + d) * 10) / 10; moved++; maxD = Math.max(maxD, Math.abs(d));
}
fs.rmSync(OLD, { recursive: true, force: true });
console.log(`[resnap-baked-ground] ${bake.length} rows, ${moved} moved with the ground (max ${maxD.toFixed(1)} m)`);
if (CHECK) { if (moved) { console.error('[resnap-baked-ground] --check: rows off the ground, run without --check'); process.exit(1); } process.exit(0); }
if (!moved) process.exit(0);
const put = (f, v) => { fs.writeFileSync(f + '.tmp', JSON.stringify(v)); fs.renameSync(f + '.tmp', f); };
const bare = r => typeof r[r.length - 1] == 'string' ? r.slice(0, -1) : r;
const T = new Map();
for (const r of bake) { const k = Math.floor(r[1] / 1e3) + '_' + Math.floor(r[3] / 1e3); (T.get(k) || T.set(k, []).get(k)).push(bare(r)); }
put(path.join(D, 'bake.json'), bake);
for (const [k, rows] of T) put(path.join(D, `bake_${k}.json`), rows);
