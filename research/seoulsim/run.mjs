#!/usr/bin/env node
// SeoulSim command line runner.
//
//   node research/seoulsim/run.mjs --agents 200000 --days 7 --seeds 1,2,3 --out out/seoulsim
//   node research/seoulsim/run.mjs --agents 50000 --days 7 --seeds 1,2,3 --wfh 0.3 --out out/wfh30
//   node research/seoulsim/run.mjs --agents 50000 --days 2 --seeds 1 --no-calibrate --out out/uncal
//   node research/seoulsim/run.mjs --agents 50000 --days 2 --seeds 1 --live 500 --out out/live
//   node research/seoulsim/run.mjs ... --live 200 --brain llm --endpoint http://gpu-box:8000/v1 --model <name> --record out/llm.jsonl
//   node research/seoulsim/run.mjs ... --live 200 --brain replay --replay out/llm.jsonl
//   node research/seoulsim/run.mjs ... --society 200 --society-days 3 [--ablate dialogue,memory,opinions,media,planning]
//   node research/seoulsim/run.mjs ... --society 200 --society-brain llm --endpoint ... --society-kinds dialogue,survey --society-record out/soc.jsonl
//   node research/seoulsim/run.mjs ... --society 200 --society-brain replay --society-replay out/soc.jsonl
//
// Outputs (in --out): manifest.json (inputs, SHA-256, parameters, git commit, timing), summary.json (mean and
// 95% interval over seeds), per seed metrics-<seed>.json, presence-<seed>.csv, od-<seed>.csv, contacts-<seed>.csv,
// optional edges-<seed>.csv and agents-<seed>.csv (--export-network), live-<seed>.json (--live),
// society-<seed>.json (--society: AI society tier, research/seoulsim/society), REPORT.md.
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { run, loadInputs, ENGINE_VERSION, AGE_BANDS, LAYERS, ROLE_NAMES } from './engine.mjs';
import { liveDay, UtilityBrain, LLMBrain, ReplayBrain } from './autonomy.mjs';
import { runSociety } from './society/index.mjs';
import { brainFrom } from './society/llm.mjs';

export function parseArgs(argv) {
  const a = { agents: 100000, days: 7, seeds: [1], out: 'out/seoulsim', decay: 16, wfh: 0, calibrate: true, exportNetwork: false, live: 0, brain: 'utility', startDow: 0, society: 0, societyDays: 3, ablate: [] };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i], v = argv[i + 1];
    if (k === '--agents') a.agents = +v, i++;
    else if (k === '--days') a.days = +v, i++;
    else if (k === '--seeds') a.seeds = v.split(',').map(Number), i++;
    else if (k === '--seed') a.seeds = [+v], i++;
    else if (k === '--out') a.out = v, i++;
    else if (k === '--decay') a.decay = +v, i++;
    else if (k === '--wfh') a.wfh = +v, i++;
    else if (k === '--start-dow') a.startDow = +v, i++;
    else if (k === '--no-calibrate') a.calibrate = false;
    else if (k === '--no-external') a.external = false;
    else if (k === '--out-share') a.outShare = +v, i++;
    else if (k === '--export-network') a.exportNetwork = true;
    else if (k === '--live') a.live = +v, i++;
    else if (k === '--brain') a.brain = v, i++;
    else if (k === '--endpoint') a.endpoint = v, i++;
    else if (k === '--model') a.model = v, i++;
    else if (k === '--record') a.record = v, i++;
    else if (k === '--replay') a.replay = v, i++;
    else if (k === '--society') a.society = +v, i++;
    else if (k === '--society-days') a.societyDays = +v, i++;
    else if (k === '--society-config') a.societyConfig = v, i++;
    else if (k === '--society-brain') a.societyBrain = v, i++;
    else if (k === '--society-kinds') a.societyKinds = v.split(','), i++;
    else if (k === '--society-record') a.societyRecord = v, i++;
    else if (k === '--society-replay') a.societyReplay = v, i++;
    else if (k === '--ablate') a.ablate = v.split(','), i++;
    else if (k === '--quiet') a.quiet = true;
  }
  return a;
}

const csv = rows => rows.map(r => r.map(v => typeof v === 'string' && /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v).join(',')).join('\n') + '\n';
function stats(xs) {
  const n = xs.length, m = xs.reduce((a, b) => a + b, 0) / n;
  if (n < 2) return { mean: +m.toFixed(5), n };
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)), t = [0, 12.706, 4.303, 3.182, 2.776, 2.571, 2.447, 2.365, 2.306, 2.262][Math.min(9, n - 1)] || 1.96;
  return { mean: +m.toFixed(5), sd: +sd.toFixed(5), ci95: [+(m - t * sd / Math.sqrt(n)).toFixed(5), +(m + t * sd / Math.sqrt(n)).toFixed(5)], n };
}
// flatten numeric leaves for the summary (skip big arrays)
function leaves(o, pre = '', out = {}) {
  for (const [k, v] of Object.entries(o)) {
    if (k.startsWith('_') || k === 'timing' || k === 'matrixByLayer' || k === 'weekdayOdPersons' || k === 'hourlyCpc' || k === 'log' || k === 'degreeHistogram' || k === 'attraction') continue;
    const p = pre ? pre + '.' + k : k;
    if (typeof v === 'number') out[p] = v; else if (Array.isArray(v)) { if (v.length <= 24 && v.every(x => typeof x === 'number')) v.forEach((x, i) => { out[p + '[' + i + ']'] = x; }); } else if (v && typeof v === 'object') leaves(v, p, out);
  }
  return out;
}

export async function main(args) {
  fs.mkdirSync(args.out, { recursive: true });
  const inputs = loadInputs(), per = [], log = m => { if (!args.quiet) console.log(m); };
  let commit = 'unknown'; try { commit = execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch {}
  for (const seed of args.seeds) {
    log(`[seoulsim] seed ${seed}: ${args.agents} resident agents, ${args.days} days`);
    const R = run({ ...args, seed }, inputs), M = R.M;
    const { _rows, ...metrics } = M;
    fs.writeFileSync(path.join(args.out, `timing-${seed}.json`), JSON.stringify({ ...R.timing, agents: R.P.N, heapMB: Math.round(process.memoryUsage().heapUsed / 1048576), rssMB: Math.round(process.memoryUsage().rss / 1048576) }));
    if (args.live > 0) {
      const focus = [], step = Math.max(1, Math.floor(R.P.N0 / args.live)); for (let i = 0; i < R.P.N0 && focus.length < args.live; i += step) focus.push(i);
      const brain = args.brain === 'llm' ? new LLMBrain({ endpoint: args.endpoint, model: args.model, record: args.record }) : args.brain === 'replay' ? new ReplayBrain(args.replay) : new UtilityBrain();
      const L = await liveDay(R, focus, { day: 0, weekend: false, brain });
      metrics.live = { brain: L.brain, agents: L.agents, meanMotive: L.meanMotive, crisisShare: L.crisisShare, hoursPerAgent: L.hoursPerAgent, toiletVisitsPerAgent: L.toiletVisitsPerAgent, interactions: L.interactions.length, positiveInteractionShare: L.interactions.length ? +(L.interactions.filter(x => x.ok).length / L.interactions.length).toFixed(4) : null, sleepHoursPerAgent: L.hoursPerAgent.sleep || 0, sleepTarget: inputs.targets.timeUse.sleepHoursMean, llmCalls: brain.calls ?? 0, llmFailures: brain.failures ?? 0 };
      fs.writeFileSync(path.join(args.out, `live-${seed}.json`), JSON.stringify({ ...L, timeline: L.timeline.slice(0, 50), memory: L.memory.slice(0, 50) }));
    }
    if (args.society > 0) {
      // EASE config: file (--society-config) merged with command line sizes and ablations
      const cfg = args.societyConfig ? JSON.parse(fs.readFileSync(args.societyConfig, 'utf8')) : {};
      cfg.agents = { ...(cfg.agents || {}), n: args.society }; cfg.engine = { ...(cfg.engine || {}), days: args.societyDays };
      const ab = new Set(args.ablate);
      if (ab.has('dialogue')) cfg.agents.dialogue = false; if (ab.has('planning')) cfg.agents.planning = false;
      if (ab.has('memory')) cfg.agents.memory = { ...(cfg.agents.memory || {}), on: false }; if (ab.has('opinions')) cfg.agents.opinions = { ...(cfg.agents.opinions || {}), on: false };
      if (ab.has('media')) cfg.environment = { ...(cfg.environment || {}), media: { ...(cfg.environment?.media || {}), on: false } };
      const sb = brainFrom({ brain: args.societyBrain, endpoint: args.endpoint, model: args.model, record: args.societyRecord && args.societyRecord.replace('.jsonl', `-${seed}.jsonl`), replay: args.societyReplay && args.societyReplay.replace('.jsonl', `-${seed}.jsonl`), kinds: args.societyKinds });
      const SO = await runSociety(R, cfg, sb, { startDow: args.startDow });
      const om = SO.metrics, fin = a => a[a.length - 1];
      metrics.society = { agents: SO.agents, configHash: SO.configHash, brain: SO.brain, llmCalls: SO.llmCalls, llmFailures: SO.llmFailures, encounters: om.encounters, dialogues: om.dialogues, meanTurns: om.meanTurns, newsReachFinal: +(Object.values(om.newsReach).reduce((x, r) => x + fin(r), 0) / Object.keys(om.newsReach).length).toFixed(4), opinionSdChange: Object.fromEntries(Object.entries(om.opinions).map(([k, v]) => [k, +(v.end.sd - v.start.sd).toFixed(4)])), opinionAssortativityEnd: Object.fromEntries(Object.entries(om.opinions).map(([k, v]) => [k, v.end.assortativity])), reflections: om.reflections, replans: om.replans, memoriesPerAgent: om.memoriesPerAgent, surveyTestRetestEnd: om.survey.testRetest.end };
      fs.writeFileSync(path.join(args.out, `society-${seed}.json`), JSON.stringify(SO, null, 1));
    }
    fs.writeFileSync(path.join(args.out, `metrics-${seed}.json`), JSON.stringify(metrics, null, 1));
    fs.writeFileSync(path.join(args.out, `presence-${seed}.csv`), csv([['gu_code', 'gu', 'day_type', 'hour', 'simulated', 'observed'], ..._rows.map(r => [r.gu, r.name, r.day, r.hour, r.sim, r.obs])]));
    fs.writeFileSync(path.join(args.out, `od-${seed}.csv`), csv([['origin', ...R.W.guName], ...metrics.mobility.weekdayOdPersons.map((row, a) => [R.W.guName[a], ...row])]));
    const crow = [['layer', 'age_from', 'age_to', 'contacts_per_person_day']]; for (const ly of LAYERS) metrics.contacts.matrixByLayer[ly].forEach((row, a) => row.forEach((v, b) => crow.push([ly, AGE_BANDS[a], AGE_BANDS[b], v])));
    fs.writeFileSync(path.join(args.out, `contacts-${seed}.csv`), csv(crow));
    if (args.exportNetwork) {
      const E = R.E, er = [['source', 'target', 'layer', 'days']]; for (let e = 0; e < E.i.length; e++) er.push([E.i[e], E.j[e], ['household', 'work', 'school', 'community'][E.layer[e]], E.w[e]]);
      fs.writeFileSync(path.join(args.out, `edges-${seed}.csv`), csv(er));
      const P = R.P, ar = [['id', 'age', 'sex', 'role', 'household', 'home_gu', 'work_gu', 'inbound_commuter']];
      for (let i = 0; i < P.N; i++) ar.push([i, P.age[i], P.sex[i] ? 'F' : 'M', ROLE_NAMES[P.role[i]], P.hh[i], R.W.guName[R.W.gu[P.home[i]]] ?? '', P.work[i] !== 0xffff ? (R.W.guName[R.W.gu[P.work[i]]] ?? '') : '', P.ext[i]]);
      fs.writeFileSync(path.join(args.out, `agents-${seed}.csv`), csv(ar));
    }
    per.push(metrics);
    log(`[seoulsim] seed ${seed}: holdout presence r=${M.presence.holdout?.pearson} nrmse=${M.presence.holdout?.nrmse}, contacts/day=${M.contacts.meanPerPersonDay}, mean degree=${M.network.meanDegree}, ${R.timing.totalMs} ms, rss ${Math.round(process.memoryUsage().rss / 1048576)} MB`);
  }
  const keys = Object.keys(leaves(per[0])), summary = {};
  for (const k of keys) { const xs = per.map(m => leaves(m)[k]).filter(v => typeof v === 'number' && Number.isFinite(v)); if (xs.length) summary[k] = stats(xs); }
  const params = { ...args }; delete params.quiet;
  const manifest = { engine: 'seoulsim', engineVersion: ENGINE_VERSION, gitCommit: commit, node: process.version, params, inputs: inputs.sha, createdBy: 'research/seoulsim/run.mjs' };
  const summaryJson = JSON.stringify(summary, null, 1);
  manifest.summarySha256 = crypto.createHash('sha256').update(summaryJson).digest('hex');
  fs.writeFileSync(path.join(args.out, 'summary.json'), summaryJson);
  fs.writeFileSync(path.join(args.out, 'manifest.json'), JSON.stringify(manifest, null, 1));
  fs.writeFileSync(path.join(args.out, 'REPORT.md'), report(args, summary, per[0]));
  log(`[seoulsim] wrote ${args.out} (summary sha256 ${manifest.summarySha256.slice(0, 16)})`);
  return { summary, manifest, per };
}

function report(args, S, m0) {
  const g = k => S[k] ? (S[k].ci95 ? `${S[k].mean} (95% CI ${S[k].ci95[0]} to ${S[k].ci95[1]})` : `${S[k].mean}`) : 'n/a';
  return `# SeoulSim run report

Parameters: ${args.agents} resident agents, ${args.days} days, seeds ${args.seeds.join(', ')}, gravity decay ${args.decay} cells, remote work share ${args.wfh}, calibration ${args.calibrate ? 'on' : 'off'}.
Intervals are t intervals over seeds (seed to seed variation only, not structural uncertainty).

## Presence vs Seoul living population (OA-15439, 2025)
| Cells | Pearson r | R squared | NRMSE |
|---|---:|---:|---:|
| Calibration (weekday 14:00, 25 districts) | ${g('presence.calibration.pearson')} | ${g('presence.calibration.r2')} | ${g('presence.calibration.nrmse')} |
| Held out (other hours, weekends) | ${g('presence.holdout.pearson')} | ${g('presence.holdout.r2')} | ${g('presence.holdout.nrmse')} |

Day to night ratio (14:00 over 03:00) across districts, Pearson r: ${g('presence.dayNightRatioPearson')}.
Median per district correlation of the 24 hour curve: ${g('presence.hourlyShapePearsonMedian')}.
Change from 03:00 (held out cells), Pearson r: ${g('presence.deltaPearson')}.

## Mobility
Trips per person per day: ${g('mobility.tripsPerPersonDay')}. Mean straight line trip length (km): ${g('mobility.meanTripKm')}.
Radius of gyration (km), median: ${g('mobility.radiusOfGyrationKm.p50')}, 90th percentile: ${g('mobility.radiusOfGyrationKm.p90')}.

## Contacts
Mean distinct contacts per person per day: ${g('contacts.meanPerPersonDay')}.
By layer: household ${g('contacts.meanByLayer.household')}, work ${g('contacts.meanByLayer.work')}, school ${g('contacts.meanByLayer.school')}, community ${g('contacts.meanByLayer.community')}, transit ${g('contacts.meanByLayer.transit')}.

## Social network
Mean degree ${g('network.meanDegree')}, clustering ${g('network.clustering')}, giant component share ${g('network.giantComponentShare')}, age assortativity ${g('network.ageAssortativity')}.
${m0.live ? `
## Autonomy tier (${m0.live.agents} agents, brain: ${m0.live.brain})
Sleep hours per agent: ${g('live.sleepHoursPerAgent')} (2024 Time Use Survey mean ${m0.live.sleepTarget}).
Positive interaction share: ${g('live.positiveInteractionShare')}. Fun crisis share: ${g('live.crisisShare.fun')}.
` : ''}
${m0.society ? `
## AI society tier (${m0.society.agents} agents, brain: ${m0.society.brain}, config ${m0.society.configHash})
Encounters ${g('society.encounters')}, dialogues ${g('society.dialogues')}, final news reach ${g('society.newsReachFinal')}, reflections ${g('society.reflections')}, re plans ${g('society.replans')}.
Survey test retest agreement (end): ${g('society.surveyTestRetestEnd')}. Opinion sd change (redevelopment, media biased topic): ${g('society.opinionSdChange.redevelop')}.
` : ''}
Inputs and their SHA-256 are in manifest.json. Methods: docs/research/SEOULSIM-ODD.md.
`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(parseArgs(process.argv.slice(2))).catch(e => { console.error(e); process.exit(1); });
