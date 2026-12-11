#!/usr/bin/env node
// Builds the public research dataset for Hugging Face into out/hf-dataset (not committed; upload with upload.py or the web UI).
//   node --max-old-space-size=8000 research/hf/build-dataset.mjs [--agents 200000] [--days 7] [--seed 1] [--out out/hf-dataset]
// Everything written here is either (a) synthetic output of the simulation, generated from aggregate statistics,
// or (b) an aggregate public statistic table that the simulation is calibrated or validated against.
// No row describes a real person. Building level data (footprints, per chunk capacities) is NOT included.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { run, loadInputs, ENGINE_VERSION, AGE_BANDS, LAYERS, ROLE_NAMES, ROOT } from '../seoulsim/engine.mjs';
import { traitsOf } from '../seoulsim/autonomy.mjs';
import { daySchedule, ACT } from '../../scripts/lib/citizen-sim.mjs';
import { TRACKS, QUICK, trackHash, KIT_VERSION } from '../kit/tasks.mjs';

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const AGENTS = +arg('--agents', 200000), DAYS = +arg('--days', 7), SEED = +arg('--seed', 1);
const OUT = path.resolve(ROOT, arg('--out', 'out/hf-dataset'));
const esc = v => typeof v === 'string' && /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
const line = r => r.map(esc).join(',') + '\n';
const files = [];

function writeCsv(rel, header, rows, gz = false) {
  const p = path.join(OUT, rel); fs.mkdirSync(path.dirname(p), { recursive: true });
  const parts = [line(header)]; let n = 0;
  for (const r of rows) { parts.push(line(r)); n++; }
  const buf = Buffer.from(parts.join(''));
  fs.writeFileSync(p, gz ? zlib.gzipSync(buf, { level: 9 }) : buf);
  files.push({ path: rel, rows: n }); return n;
}
function copy(src, rel) {
  const p = path.join(OUT, rel); fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.copyFileSync(path.join(ROOT, src), p); files.push({ path: rel, from: src });
}

fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const t0 = Date.now(), inputs = loadInputs();
const R = run({ agents: AGENTS, days: DAYS, seed: SEED, quiet: true }, inputs);
const { W, P, E, M } = R, guOf = c => (c === 0xffff ? '' : W.guName[W.gu[c]] ?? '');
console.log(`[hf] engine ${AGENTS} agents x ${DAYS} days seed ${SEED}: ${Date.now() - t0} ms, ${P.N} people incl. inbound commuters`);

// 1. synthetic population ------------------------------------------------------------------------
const TR = ['extraversion', 'agreeableness', 'conscientiousness', 'neuroticism', 'openness'];
const hhSize = h => P.hhStart[h + 1] - P.hhStart[h];
writeCsv('synthetic_population/agents.csv.gz',
  ['id', 'age', 'age_band', 'sex', 'role', 'household_id', 'household_size', 'home_gu', 'work_or_school_gu', 'inbound_commuter', ...TR],
  (function* () {
    for (let i = 0; i < P.N; i++) {
      const t = traitsOf(P.seed, i), a = P.age[i], inbound = !!P.ext[i];
      yield [i, a, AGE_BANDS[Math.min(AGE_BANDS.length - 1, a < 10 ? 0 : a < 15 ? 1 : Math.floor((a - 15) / 5) + 2)], P.sex[i] ? 'F' : 'M', ROLE_NAMES[P.role[i]],
        inbound ? '' : P.hh[i], inbound ? '' : hhSize(P.hh[i]), inbound ? 'outside_seoul' : guOf(P.home[i]), guOf(P.work[i]), inbound ? 1 : 0, ...TR.map(k => +t[k].toFixed(3))];
    }
  })(), true);
writeCsv('synthetic_population/ties.csv.gz', ['source', 'target', 'layer', 'days_met'],
  (function* () { for (let e = 0; e < E.i.length; e++) yield [E.i[e], E.j[e], LAYERS[E.layer[e]], E.w[e]]; })(), true);
// one weekday and one weekend day of activity segments for every resident
const ACTS = Object.fromEntries(Object.entries(ACT).map(([k, v]) => [v, k.toLowerCase()]));
const SV = { cap: W.cap, zOf: W.zOf, zStart: W.zStart, zChunks: W.zChunks, zRetail: W.zRetail, zLeis: W.zLeis, home: P.home, work: P.work, role: P.role, seeds: P.seeds };
writeCsv('synthetic_population/schedules.csv.gz', ['id', 'day_type', 'start_h', 'end_h', 'activity', 'gu'],
  (function* () {
    const seg = new Float32Array(70);
    for (const [dt, day, we] of [['weekday', 0, false], ['weekend', 5, true]]) for (let i = 0; i < P.N0; i++) {
      const n = daySchedule(SV, i, day, we, seg);
      for (let k = 0; k < n; k++) yield [i, dt, +seg[k * 5].toFixed(2), +seg[k * 5 + 1].toFixed(2), ACTS[seg[k * 5 + 2]], W.guName[W.gu[seg[k * 5 + 3]]] ?? ''];
    }
  })(), true);

// 2. simulation outputs vs observed ---------------------------------------------------------------
const { _rows, ...metrics } = M;
writeCsv('simulation/presence_by_gu_hour.csv', ['gu_code', 'gu', 'day_type', 'hour', 'simulated_share', 'observed_share'], _rows.map(r => [r.gu, r.name, r.day, r.hour, r.sim, r.obs]));
writeCsv('simulation/od_weekday_by_gu.csv', ['origin_gu', 'destination_gu', 'persons'],
  metrics.mobility.weekdayOdPersons.flatMap((row, a) => row.map((v, b) => [W.guName[a], W.guName[b], v])));
writeCsv('simulation/contacts_by_age.csv', ['layer', 'age_from', 'age_to', 'contacts_per_person_day'],
  LAYERS.flatMap(ly => (metrics.contacts.matrixByLayer[ly] || []).flatMap((row, a) => row.map((v, b) => [ly, AGE_BANDS[a], AGE_BANDS[b], v]))));
fs.mkdirSync(path.join(OUT, 'simulation'), { recursive: true });
fs.writeFileSync(path.join(OUT, 'simulation/metrics.json'), JSON.stringify(metrics, null, 1)); files.push({ path: 'simulation/metrics.json' });

// projections and policy models that the game also uses (all estimated)
for (const [src, rel] of [
  ['public/data/demography.json', 'projections/seoul_demography.json'],
  ['public/data/korea-demography.json', 'projections/korea_demography.json'],
  ['public/data/economy/base.json', 'projections/seoul_economy_base.json'],
  ['public/data/economy/national.json', 'projections/korea_economy_national.json'],
  ['public/data/gov/seoul-gov.json', 'projections/seoul_governance.json'],
  ['public/data/gov/korea-gov.json', 'projections/korea_governance.json'],
  ['public/data/social/seoul-social.json', 'projections/seoul_social_problems.json'],
  ['public/data/social/korea-social.json', 'projections/korea_social_problems.json'],
]) if (fs.existsSync(path.join(ROOT, src))) copy(src, rel);

// 3. benchmark (research kit) ----------------------------------------------------------------------
for (const f of fs.readdirSync(path.join(ROOT, 'research/kit/baselines/rule'))) copy(`research/kit/baselines/rule/${f}`, `benchmark/baselines/rule/${f}`);
for (const f of fs.readdirSync(path.join(ROOT, 'research/kit/data'))) copy(`research/kit/data/${f}`, `benchmark/tracks/society_seed1/${f}`);
fs.writeFileSync(path.join(OUT, 'benchmark/tracks.json'), JSON.stringify({ kit: KIT_VERSION, tracks: Object.fromEntries(Object.entries(TRACKS).map(([k, t]) => [k, { ...t, hash: trackHash(k, t) }])), quick: QUICK }, null, 1));
files.push({ path: 'benchmark/tracks.json' });

// 4. aggregate targets the model is calibrated or validated against ------------------------------
for (const f of fs.readdirSync(path.join(ROOT, 'research/seoulsim/data'))) copy(`research/seoulsim/data/${f}`, `targets/${f}`);

// 5. reports ------------------------------------------------------------------------------------------
for (const f of fs.readdirSync(path.join(ROOT, 'docs/research'))) if (f.endsWith('.md')) copy(`docs/research/${f}`, `reports/${f}`);

// card and manifest -------------------------------------------------------------------------------
let commit = ''; try { commit = execSync('git rev-parse HEAD', { cwd: ROOT }).toString().trim(); } catch {}
for (const f of files) { const b = fs.readFileSync(path.join(OUT, f.path)); f.bytes = b.length; f.sha256 = crypto.createHash('sha256').update(b).digest('hex'); }
const manifest = { dataset: 'KO-OP research dataset', engine: 'seoulsim', engineVersion: ENGINE_VERSION, kit: KIT_VERSION, gitCommit: commit, params: { agents: AGENTS, days: DAYS, seed: SEED }, people: P.N, residents: P.N0, ties: E.i.length, inputs: inputs.sha, files };
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1));
const card = fs.readFileSync(path.join(ROOT, 'research/hf/CARD.md'), 'utf8')
  .replaceAll('{{AGENTS}}', AGENTS.toLocaleString('en-US')).replaceAll('{{AGENTS_RAW}}', String(AGENTS)).replaceAll('{{DAYS}}', String(DAYS)).replaceAll('{{SEED}}', String(SEED))
  .replaceAll('{{PEOPLE}}', P.N.toLocaleString('en-US')).replaceAll('{{SCHED}}', (files.find(f => f.path.endsWith('schedules.csv.gz')).rows / 1e6).toFixed(1) + 'M').replaceAll('{{TIES}}', E.i.length.toLocaleString('en-US'))
  .replaceAll('{{COMMIT}}', commit.slice(0, 9)).replaceAll('{{R_HOLDOUT}}', String(M.presence.holdout?.pearson ?? 'n/a'));
fs.writeFileSync(path.join(OUT, 'README.md'), card);
const total = files.reduce((s, f) => s + f.bytes, 0);
console.log(`[hf] wrote ${files.length + 2} files, ${(total / 1048576).toFixed(1)} MB to ${path.relative(ROOT, OUT)} in ${Date.now() - t0} ms`);
