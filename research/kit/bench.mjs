#!/usr/bin/env node
// Open research kit: run an agent on the benchmark tracks and write a result folder.
//
//   node research/kit/bench.mjs --agent rule --out out/kit/rule
//   node research/kit/bench.mjs --agent module:research/kit/examples/contrarian-agent.mjs --out out/kit/contrarian
//   node research/kit/bench.mjs --agent "cmd:python3 research/kit/examples/python_agent.py" --out out/kit/py
//   node research/kit/bench.mjs --agent llm --endpoint http://GPU_HOST:8000/v1 --model MODEL --kinds dialogue,survey --record --out out/kit/llm
//   node research/kit/bench.mjs --agent replay:out/kit/llm/record-society-1.jsonl --track society --seeds 1 --out out/kit/llm-replay
//   node research/kit/bench.mjs --agent rule --quick                    (small smoke run, not comparable)
//   node research/kit/compare.mjs out/kit/rule out/kit/llm              (side by side table)
//
// Options: --track society|daily|all (default all), --seeds 1,2,3 (subset of the track's seeds), --quick,
// --record (write every exchange to record-<track>-<seed>.jsonl; with an llm agent this is what makes the run
// reproducible), --record-messages (also store prompts, larger), --all-decisions (daily track: ask the agent
// every step, not only salient ones; makes a new track), --timeout MS.
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { loadInputs } from '../seoulsim/engine.mjs';
import { loadAgent, Meter, societyBrain, autonomyBrain, PROTOCOL_VERSION } from './agent.mjs';
import { TRACKS, QUICK, KIT_VERSION, trackHash, runSocietyTrack, runDailyTrack, summarize, METRICS } from './tasks.mjs';

export function parseArgs(argv) {
  const a = { agent: 'rule', track: 'all', out: null, quick: false, record: false };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i], v = argv[i + 1];
    if (k === '--agent') a.agent = v, i++;
    else if (k === '--track') a.track = v, i++;
    else if (k === '--seeds') a.seeds = v.split(',').map(Number), i++;
    else if (k === '--out') a.out = v, i++;
    else if (k === '--endpoint') a.endpoint = v, i++;
    else if (k === '--model') a.model = v, i++;
    else if (k === '--kinds') a.kinds = v.split(','), i++;
    else if (k === '--temperature') a.temperature = +v, i++;
    else if (k === '--timeout') a.timeoutMs = +v, i++;
    else if (k === '--quick') a.quick = true;
    else if (k === '--record') a.record = true;
    else if (k === '--record-messages') a.record = a.recordMessages = true;
    else if (k === '--all-decisions') a.allDecisions = true;
    else if (k === '--quiet') a.quiet = true;
  }
  return a;
}

export async function bench(args) {
  const log = m => { if (!args.quiet) console.log(m); }, inputs = loadInputs();
  // the API key is read from the environment only, never from arguments or files, and never written out
  const agent = await loadAgent(args.agent, { endpoint: args.endpoint, model: args.model, kinds: args.kinds, temperature: args.temperature, timeoutMs: args.timeoutMs, apiKey: process.env.KIT_API_KEY });
  const out = args.out || path.join('out/kit', agent.name.replace(/[^\w.-]+/g, '_'));
  fs.mkdirSync(out, { recursive: true });
  let commit = 'unknown'; try { commit = execSync('git rev-parse HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch {}
  const names = args.track === 'all' ? Object.keys(TRACKS) : args.track.split(','), result = { kit: KIT_VERSION, protocol: PROTOCOL_VERSION, agent: agent.name, quick: !!args.quick, gitCommit: commit, node: process.version, inputs: inputs.sha, tracks: {} };
  try {
    for (const name of names) {
      const base = (args.quick ? QUICK : TRACKS)[name]; if (!base) throw new Error(`unknown track ${name}`);
      const t = { ...base, seeds: args.seeds ? base.seeds.filter(s => args.seeds.includes(s)) : base.seeds, ...(name === 'daily' && args.allDecisions ? { allDecisions: true } : {}) };
      const { seeds, ...fixed } = t, hash = trackHash(name, fixed) + (args.quick ? '-quick' : ''), per = [], meters = [];
      for (const seed of seeds) {
        const meter = new Meter(agent, { record: args.record && path.join(out, `record-${name}-${seed}.jsonl`), recordMessages: args.recordMessages, header: { track: name, trackHash: hash, seed } });
        const t0 = Date.now();
        const m = name === 'society' ? await runSocietyTrack(t, seed, societyBrain(agent, meter), inputs) : await runDailyTrack(t, seed, autonomyBrain(agent, meter, { all: t.allDecisions }), inputs);
        const ms = meter.summary(); m.compliance = { validShare: ms.validShare, calls: ms.total.calls, used: ms.total.used, invalid: ms.total.invalid, errors: ms.total.errors };
        per.push(m); meters.push(ms);
        log(`[kit] ${name} seed ${seed}: ${Date.now() - t0} ms, agent answers used ${ms.total.used} of ${ms.total.calls} (invalid ${ms.total.invalid}, errors ${ms.total.errors})`);
      }
      fs.writeFileSync(path.join(out, `${name}-examples.json`), JSON.stringify(per.map(p => ({ seed: p.seed, transcripts: p._transcripts, samples: p._samples })), null, 1));
      result.tracks[name] = { trackHash: hash, seeds, definition: fixed, summary: summarize(per), perSeed: per.map(({ _transcripts, _samples, ...m }) => m), agentCalls: meters.map(m => m.byKind) };
      result.agentSeconds = { ...(result.agentSeconds || {}), [name]: meters.map(m => m.seconds) };
    }
  } finally { if (agent.close) await agent.close(); }
  fs.writeFileSync(path.join(out, 'results.json'), JSON.stringify(result, null, 1));
  fs.writeFileSync(path.join(out, 'REPORT.md'), report(result));
  log(`[kit] wrote ${out}/results.json and REPORT.md`);
  return { result, out };
}

export function report(r) {
  const lines = [`# Research kit run: ${r.agent}`, '', `Kit ${r.kit}, protocol ${r.protocol}, commit ${r.gitCommit.slice(0, 10)}${r.quick ? ', QUICK run (smoke test, not comparable)' : ''}.`, 'All people in this run are synthetic. Metrics describe the simulated society; only sleep hours has a real world target.', ''];
  for (const [name, T] of Object.entries(r.tracks)) {
    lines.push(`## Track ${name} (${T.trackHash}, seeds ${T.seeds.join(', ')})`, '', '| Metric | Mean | 95% interval | How to read |', '|---|---:|---|---|');
    for (const [k, s] of Object.entries(T.summary)) { const d = METRICS[k]; if (!d) continue; lines.push(`| ${k} | ${s.mean} | ${s.ci95 ? s.ci95.join(' to ') : 'one seed'} | ${d[0] > 0 ? 'higher is better: ' : d[0] < 0 ? 'lower is better: ' : ''}${d[1]} |`); }
    lines.push('');
  }
  return lines.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) bench(parseArgs(process.argv.slice(2))).catch(e => { console.error(e); process.exit(1); });
