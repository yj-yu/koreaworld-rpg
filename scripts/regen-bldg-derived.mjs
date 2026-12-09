#!/usr/bin/env node
/**
 * regen-bldg-derived.mjs — [BLDG-A5cr] Regenerate every BLDG build-step artifact (data derived from chunks, terrain and OSM
 *   inputs) in dependency order, or verify them all with --check.
 *   When another loop rebuilds chunks or terrain (hero landmarks, DEM fixes and so on), the playground table hash and the bake rows go stale.
 *   This one command catches them up (A5co, 3674390b and others: three hand regenerations on 2026-12-09 alone).
 *
 * Order (each step reads what the steps before it wrote):
 *   1 build-playgrounds    chunks + terrain (cover 4) + OSM school fields → manifest.playgrounds(+Meta)
 *   2 bake-school-yard     playgrounds + terrain                        → bake slot 31 (school-yard plates)
 *   3 trim-school-cover    bake slot 31                                 → terrain tile cover (trim dirt cover around plates)
 *   3b paint-gyeongui-green data/osm-gyeongui-green.json (OSM)       → terrain tile cover (경의선숲길 park outline cover 0 → 2, [SV-MAPO])
 *   4 bake-school-clock    playgrounds + terrain                        → slot 32
 *   5 bake-alley-hydrants  chunks + terrain                             → slot 11
 *   6 bake-alley-bags      slot 11 (≥ 3 m away) + runtime alley pots (chunk worker) → slots 33–36
 *   7 bake-bike-parks      chunks + subway exits, bus stops, street lights (runtime modules) → slots 13–15, 28–30
 *   8 bake-apt-yards       OSM + playgrounds + chunks                   → apt-playground, bike-rack
 *   9 gen-worker-tables    src/worker-tables.js                         → public/data/worker-tables.json
 *   Every step is idempotent (unchanged input → same bytes, prints "no change"). trim writes terrain and build-playgrounds reads
 *   terrain cover, so after writing, the whole chain runs --check again and the chain is repeated if anything differs (at most 3 passes).
 *   Excluded: flatten-school-yards — it moves terrain heights (up to 4 m, the open A5cj I2 issue), which is a visible change and needs its own decision.
 *     Run it by hand first (node scripts/flatten-school-yards.mjs) and then this script.
 *   Guard: if a scripts/bake-*.mjs that supports --check (other than bake-props and bake-fleet-models) is missing from ORDER, fail and ask for it to be added.
 *
 * Usage:
 *   node scripts/regen-bldg-derived.mjs           regenerate (sequential, writes), then verify with --check
 *   node scripts/regen-bldg-derived.mjs --check   verify only (writes nothing, up to JOBS=6 in parallel). Any difference → exit 1 + the command to run
 *   environment JOBS=<n> (--check parallelism, default min(6, cores)), BAKE_JOBS (tub-bags threads, passed through)
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const ORDER = ['build-playgrounds', 'bake-school-yard', 'trim-school-cover', 'paint-gyeongui-green', 'bake-school-clock', 'bake-alley-hydrants', 'bake-alley-bags', 'bake-bike-parks', 'bake-apt-yards', 'gen-worker-tables'];
const EXCLUDED = new Set(['bake-props', 'bake-fleet-models']); // shared helper, a different format (fleet models)
const CHECK = process.argv.includes('--check'), JOBS = Math.max(1, +(process.env.JOBS || Math.min(6, os.cpus().length)));

const missing = fs.readdirSync(path.join(ROOT, 'scripts')).filter(f => /^bake-.*\.mjs$/.test(f)).map(f => f.slice(0, -4))
  .filter(n => !EXCLUDED.has(n) && !ORDER.includes(n) && fs.readFileSync(path.join(ROOT, 'scripts', n + '.mjs'), 'utf8').includes('--check'));
if (missing.length) { console.error(`[regen] add these to ORDER in scripts/regen-bldg-derived.mjs (in dependency order): ${missing.join(', ')}`); process.exit(2); }
const steps = ORDER.filter(n => fs.existsSync(path.join(ROOT, 'scripts', n + '.mjs')));

const run = (name, check) => new Promise(ok => {
  const t0 = Date.now(), out = [];
  const p = spawn(process.execPath, [path.join(ROOT, 'scripts', name + '.mjs'), ...(check ? ['--check'] : [])], { cwd: ROOT, env: process.env });
  p.stdout.on('data', d => out.push(d)); p.stderr.on('data', d => out.push(d));
  p.on('close', code => {
    const lines = Buffer.concat(out).toString().trim().split('\n'), last = lines.filter(l => /^\[/.test(l)).slice(-2).join(' / ') || lines.slice(-1)[0] || '';
    ok({ name, code, sec: ((Date.now() - t0) / 1e3).toFixed(1), last: last.slice(0, 200), log: lines.slice(-12).join('\n') });
  });
});
const checkAll = async () => {
  const res = [], queue = [...steps];
  await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, async () => { while (queue.length) res.push(await run(queue.shift(), true)); }));
  return steps.map(n => res.find(r => r.name === n));
};
const show = r => console.log(`  ${r.code ? 'DIFF' : 'ok  '} ${r.name.padEnd(20)} ${String(r.sec).padStart(6)}s  ${r.last}`);

if (CHECK) {
  const res = await checkAll(); res.forEach(show);
  const bad = res.filter(r => r.code);
  if (bad.length) {
    console.error(`[regen] --check: ${bad.length}/${res.length} differ (${bad.map(r => r.name).join(', ')}) — chunks, terrain or OSM inputs changed. Regenerate: node scripts/regen-bldg-derived.mjs`);
    process.exit(1);
  }
  console.log(`[regen] --check: all ${res.length} BLDG derived artifacts are current`);
} else {
  for (let pass = 1; ; pass++) {
    console.log(`[regen] pass ${pass}: regenerating (${steps.length} steps in order)`);
    for (const n of steps) { const r = await run(n, false); show(r); if (r.code) { console.error(`[regen] ${n} failed (exit ${r.code}):\n${r.log}`); process.exit(1); } }
    const res = await checkAll(), bad = res.filter(r => r.code);
    if (!bad.length) { console.log(`[regen] done: --check clean on all ${res.length} after pass ${pass}`); break; }
    if (pass >= 3) { res.forEach(show); console.error(`[regen] still differs after 3 passes: ${bad.map(r => r.name).join(', ')} — no fixed point (circular dependency?), needs investigation`); process.exit(1); }
    console.log(`[regen] still differs after pass ${pass}: ${bad.map(r => r.name).join(', ')} — running the chain again`);
  }
}
