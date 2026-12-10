#!/usr/bin/env node
/**
 * regen-bldg-derived.mjs, [BLDG-A5cr,A5cu,A5cw] Regenerate BLDG build-step artifacts (data derived from chunks, terrain and OSM inputs):
 *   only the stale ones, plus everything that depends on them, and independent steps in parallel. --check only verifies.
 *   When another loop rebuilds chunks or terrain, the playground table hash and the bake rows go stale.
 *
 * Dependency graph (DEPS, read from each script's inputs; "A: B" = A reads what B writes):
 *   fix-dem-seams        terrain tiles + overview → same files (one-cell spike vertices only, [A5cw]), first: every step below reads terrain
 *   smooth-stream-banks  terrain tiles + overview + chunk roads,buildings → same files (stream bank profile beside cover 3, idempotent) : fix-dem-seams
 *   paint-gyeongui-green data/osm-gyeongui-green.json (OSM) → terrain tile cover 0 → 2 inside 경의선숲길 ([SV-MAPO]) : fix-dem-seams
 *   paint-han-revetment  terrain tile cover → cover 6 on the waterline of the Han and other wide rivers (stone revetment) : smooth-stream-banks
 *   build-playgrounds    chunks + terrain (cover 4) + OSM → manifest.playgrounds(+Meta)   : fix-dem-seams, paint-gyeongui-green (terrain hash) ← reads the cover trim writes (cycle, see below)
 *   bake-school-yard     playgrounds + terrain cover → slot 31                        : build-playgrounds
 *   trim-school-cover    slot 31 → terrain tile cover                                 : bake-school-yard
 *   bake-school-clock    playgrounds → slot 32                                        : build-playgrounds
 *   bake-alley-hydrants  chunks + terrain heights → slot 11                           : fix-dem-seams
 *   bake-alley-bags      slot 11 + runtime alley pots → slots 33~36                  : bake-alley-hydrants
 *   bake-bike-parks      chunks + cover + runtime modules + apt-yards lib (B98 benches/pavilions) → slots 13~15, 28~30 : trim-school-cover, paint-gyeongui-green (cover), build-playgrounds
 *   bake-apt-yards       OSM + playgrounds + chunks → apt-playground, bike-rack       : build-playgrounds
 *   gen-worker-tables    src/worker-tables.js → public/data/worker-tables.json        : (none)
 *   Each bake replaces only its own slot rows in bake.json (bakeSlot), so its --check differs only when its own slot differs.
 *   Parallel writers are serialized by the bakeSlot file lock (bake-props.mjs, [A5cu]).
 *
 * Default run (A5cu, measured): every step runs once in write mode, in parallel and in dependency order (≤ JOBS at once).
 *   Each step's --check does the same full computation as a write and writes nothing when the result is unchanged ("no change"),
 *   so 'check first, regenerate only the stale ones + dependents' gives the same result at about twice the cost (T1: check 477s + regenerate 165s, 642s total).
 *   Here a step that is current is a no-op, and dependents rerun anyway because they come later in the order; the steps that changed are listed at the end.
 *   Cycle: if trim changed the cover, re-check the readers that ran before it (build-playgrounds, bake-school-yard) → if they differ, repeat with them and their dependents (at most 3 passes).
 *   --stale-first: the literal form, --check everything in parallel first, then regenerate only the stale ones + dependents (for listing what is stale first).
 *   --verify: --check every step once more at the end.
 *   --check: verify only (writes nothing). Any difference → exit 1 + the command to run.
 *   Excluded: flatten-school-yards (moves terrain heights and is a run-once step, its --check is not clean even on a current tree; run it by hand,
 *   after node scripts/fix-dem-seams.mjs, then this script).
 *   Guard: a scripts/bake-*.mjs that supports --check (other than bake-props and bake-fleet-models) but is missing from DEPS → exit 2.
 *   environment JOBS=<n> (concurrency, default min(6, cores)), BAKE_JOBS (if set by hand, passed through as is)
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';

const ROOT = path.resolve(import.meta.dirname, '..');
const DEPS = {
  'fix-dem-seams': [], 'smooth-stream-banks': ['fix-dem-seams'], 'paint-gyeongui-green': ['fix-dem-seams'], 'paint-han-revetment': ['smooth-stream-banks'], 'build-playgrounds': ['fix-dem-seams', 'paint-gyeongui-green', 'smooth-stream-banks', 'paint-han-revetment'], 'bake-school-yard': ['build-playgrounds'], 'trim-school-cover': ['bake-school-yard'],
  'bake-school-clock': ['build-playgrounds'], 'bake-alley-hydrants': ['fix-dem-seams', 'smooth-stream-banks', 'paint-han-revetment'], 'bake-alley-bags': ['bake-alley-hydrants'],
  'bake-bike-parks': ['trim-school-cover', 'paint-gyeongui-green', 'paint-han-revetment', 'build-playgrounds'], 'bake-apt-yards': ['build-playgrounds'], 'gen-worker-tables': [],
};
const COVER_READERS = ['build-playgrounds', 'bake-school-yard']; // read the cover trim writes but run before it (cycle)
const EXCLUDED = new Set(['bake-props', 'bake-fleet-models', 'bake-zone-models']); // shared helper, a different format (fleet models), 다른 루프 산출물(zone models, 서울대 정문 광장, 753963320)
const argv = process.argv.slice(2), CHECK = argv.includes('--check'), STALE_FIRST = argv.includes('--stale-first'), VERIFY = argv.includes('--verify');
const JOBS = Math.max(1, +(process.env.JOBS || Math.min(6, os.cpus().length)));

const missing = fs.readdirSync(path.join(ROOT, 'scripts')).filter(f => /^bake-.*\.mjs$/.test(f)).map(f => f.slice(0, -4))
  .filter(n => !EXCLUDED.has(n) && !(n in DEPS) && fs.readFileSync(path.join(ROOT, 'scripts', n + '.mjs'), 'utf8').includes('--check'));
if (missing.length) { console.error(`[regen] add these to DEPS in scripts/regen-bldg-derived.mjs (with what they read): ${missing.join(', ')}`); process.exit(2); }
const steps = Object.keys(DEPS).filter(n => fs.existsSync(path.join(ROOT, 'scripts', n + '.mjs')));
const deps = n => DEPS[n].filter(d => steps.includes(d));

// did a write-mode step change anything: bakeSlot prints "N rows, M total" when it wrote ("no change" when not), trim prints tiles > 0 ,
//   gen-worker-tables prints "no change", fix-dem-seams prints "N vertices" (0 when clean), build-playgrounds always rewrites the manifest → manifest.json hash before and after (nothing running alongside writes the manifest)
const MAN = path.join(ROOT, 'public/chunks/manifest.json'), hash = f => fs.existsSync(f) ? createHash('sha1').update(fs.readFileSync(f)).digest('hex') : '';
const wrote = (name, text, h0) => name === 'fix-dem-seams' ? /\] [1-9]\d* vertices/.test(text) : name === 'smooth-stream-banks' ? /\] [1-9]\d* bank vertices/.test(text) : name === 'build-playgrounds' ? hash(MAN) !== h0 : name === 'trim-school-cover' || name === 'paint-gyeongui-green' || name === 'paint-han-revetment' ? /tiles [1-9]/.test(text)
  : name === 'gen-worker-tables' ? !/변화 없음/.test(text) : /\[bake\][^\n]*행, 전체/.test(text);
const run = (name, check) => new Promise(ok => {
  const t0 = Date.now(), out = [], h0 = !check && name === 'build-playgrounds' ? hash(MAN) : '';
  // BAKE_JOBS is not split: splitting starved the long pole (apt-yards 2 threads 251s vs 6 threads 133~148s), each threaded step keeps its default (6)
  const p = spawn(process.execPath, [path.join(ROOT, 'scripts', name + '.mjs'), ...(check ? ['--check'] : [])], { cwd: ROOT, env: process.env });
  p.stdout.on('data', d => out.push(d)); p.stderr.on('data', d => out.push(d));
  p.on('close', code => {
    const lines = Buffer.concat(out).toString().trim().split('\n'), last = lines.filter(l => /^\[/.test(l)).slice(-2).join(' / ') || lines.slice(-1)[0] || '';
    ok({ name, code, changed: !check && !code && wrote(name, lines.join('\n'), h0), sec: ((Date.now() - t0) / 1e3).toFixed(1), last: last.slice(0, 200), log: lines.slice(-12).join('\n') });
  });
});
const show = (r, tag) => console.log(`  ${tag ?? (r.code ? 'DIFF' : 'ok  ')} ${r.name.padEnd(20)} ${String(r.sec).padStart(6)}s  ${r.last}`);
const checkSet = async names => {
  const res = new Map(), queue = [...names];
  await Promise.all(Array.from({ length: Math.min(JOBS, queue.length) }, async () => { while (queue.length) { const n = queue.shift(); res.set(n, await run(n, true)); } }));
  return names.map(n => res.get(n));
};
// the given steps + everything that depends on them (transitively)
const closure = set => { const s = new Set(set); for (let grew = true; grew;) { grew = false; for (const n of steps) if (!s.has(n) && deps(n).some(d => s.has(d))) { s.add(n); grew = true; } } return steps.filter(n => s.has(n)); };
// run the set in parallel, respecting dependencies inside the set (a dependency outside the set counts as already current)
const regen = names => new Promise((ok, bad) => {
  const todo = new Set(names), done = new Set(), active = new Set(), results = [];
  const pump = () => {
    if (!todo.size && !active.size) return ok(results);
    for (const n of [...todo]) {
      if (active.size >= JOBS) break;
      if (deps(n).some(d => names.includes(d) && !done.has(d))) continue;
      todo.delete(n); active.add(n);
      run(n, false).then(r => {
        active.delete(n); results.push(r); show(r, r.code ? 'FAIL' : 'done');
        if (r.code) return bad(Object.assign(new Error(`${n} failed (exit ${r.code})`), { log: r.log }));
        done.add(n); pump();
      });
    }
  };
  pump();
});

const t0 = Date.now(), el = () => ((Date.now() - t0) / 1e3).toFixed(0) + 's';
if (CHECK) {
  const res = await checkSet(steps); res.forEach(r => show(r));
  const bad = res.filter(r => r.code);
  if (bad.length) {
    console.error(`[regen] --check: ${bad.length}/${res.length} differ (${bad.map(r => r.name).join(', ')}), chunks, terrain or OSM inputs changed. Regenerate (only the stale ones + their dependents): node scripts/regen-bldg-derived.mjs`);
    process.exit(1);
  }
  console.log(`[regen] --check: all ${res.length} BLDG derived artifacts are current (${el()})`);
} else {
  let stale, changed = new Set();
  if (!STALE_FIRST) stale = steps;
  else {
    console.log(`[regen] checking ${steps.length} steps in parallel (JOBS ${JOBS})`);
    const res = await checkSet(steps); res.forEach(r => show(r));
    stale = res.filter(r => r.code).map(r => r.name);
  }
  for (let pass = 1; stale.length; pass++) {
    if (pass > 3) { console.error(`[regen] still differs after 3 passes: ${stale.join(', ')}, no fixed point (circular dependency?), needs investigation`); process.exit(1); }
    const set = closure(stale);
    console.log(pass === 1 && !STALE_FIRST ? `[regen] running ${set.length} steps in dependency order (JOBS ${JOBS}; a current step writes nothing)` : `[regen] pass ${pass}: stale ${stale.join(', ')} → regenerating ${set.length} (with dependents): ${set.join(', ')}`);
    try { for (const r of await regen(set)) if (r.changed) changed.add(r.name); } catch (e) { console.error(`[regen] ${e.message}:\n${e.log}`); process.exit(1); }
    // cycle: trim rewrites the terrain cover → re-check the readers that ran before it in this pass
    stale = set.includes('trim-school-cover') ? (await checkSet(COVER_READERS.filter(n => steps.includes(n)))).filter(r => r.code).map(r => r.name) : [];
    if (stale.length) console.log(`[regen] trim changed the cover → stale again: ${stale.join(', ')}`);
  }
  if (VERIFY) {
    const res = await checkSet(steps), bad = res.filter(r => r.code); res.forEach(r => show(r));
    if (bad.length) { console.error(`[regen] --verify: ${bad.map(r => r.name).join(', ')} still differ`); process.exit(1); }
  }
  console.log(`[regen] done (${el()})${VERIFY ? ', --verify clean' : ''}, changed: ${[...changed].join(', ') || 'none (everything was current)'}`);
}
