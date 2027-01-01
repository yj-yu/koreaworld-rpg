// Agent adapters for the open research kit.
//
// A researcher's agent model plugs into the simulation through one small object (see README.md, "Agent contract"):
//
//   {
//     name: 'my-agent',
//     async ask({ kind, key, messages, fallback }) { ... }   // AI society tier (persona interview, plans, dialogue,
//                                                            // reflection, survey); return a JSON object or null
//     async decide({ key, persona, hour, where, motives, options, fallback }) { ... }  // optional, daily life tier;
//                                                            // return { action, reason } or null
//   }
//
// `fallback` is what the built in rule model would answer, so an agent can change only what it cares about and
// return null for everything else. Every answer is validated with the same check the simulation uses; an invalid
// answer is replaced by the fallback and counted, so a run never breaks but the result reports how often it
// happened (format compliance is part of the score).
//
// Ways to provide an agent:
//   rule                      the built in rule model (baseline, deterministic, no network)
//   module:path/to/agent.mjs  a JavaScript module whose default export is the object above
//   cmd:<command line>        any program (Python, Rust, ...) speaking JSON lines on stdin and stdout
//   llm                       an OpenAI compatible chat server (vLLM, SGLang, llama.cpp server, Ollama, ...)
//   replay:path/to/run.jsonl  answers recorded by an earlier run, so a run can be reproduced without the model
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { spawn } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { UtilityBrain } from '../seoulsim/autonomy.mjs';

export const PROTOCOL_VERSION = 1;

const clone = x => (x === undefined ? null : JSON.parse(JSON.stringify(x)));

// ---- Agents ---------------------------------------------------------------------------------------

// The baseline: always the rule model's answer.
export const ruleAgent = () => ({ name: 'rule', ask: async () => null, decide: async () => null });

// OpenAI compatible chat completions server. Only the components listed in `kinds` are sent to the model.
export function llmAgent(o = {}) {
  const endpoint = (o.endpoint || 'http://127.0.0.1:8000/v1').replace(/\/+$/, ''), model = o.model || 'local-model', f = o.fetchFn || globalThis.fetch;
  const kinds = o.kinds ? new Set(o.kinds) : null, timeoutMs = o.timeoutMs ?? 60000;
  const chat = async (messages, maxTokens) => {
    const r = await f(endpoint + '/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json', ...(o.apiKey ? { authorization: 'Bearer ' + o.apiKey } : {}) }, body: JSON.stringify({ model, messages, temperature: o.temperature ?? 0.7, max_tokens: maxTokens, seed: o.seed }), signal: AbortSignal.timeout(timeoutMs) });
    const txt = (await r.json())?.choices?.[0]?.message?.content || '';
    return JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
  };
  return {
    name: 'llm:' + model,
    async ask({ kind, messages }) { if (kinds && !kinds.has(kind)) return null; return chat(messages, o.maxTokens ?? 400); },
    async decide(q) {
      if (kinds && !kinds.has('decide')) return null;
      const mot = Object.entries(q.motives).map(([k, v]) => `${k} ${Math.round(v * 100)}`).join(', ');
      return chat([
        { role: 'system', content: 'You decide the next 15 minute action of a Seoul citizen in a life simulation. Reply with JSON only: {"action": "<one option>", "reason": "<short>"}' },
        { role: 'user', content: `Citizen: ${q.persona}. Time ${q.hour.toFixed(2)}h, at ${q.where}. Needs (0 to 100): ${mot}. Options: ${q.options.join(', ')}.` },
      ], 80);
    },
  };
}

// Any external program. One JSON object per line each way:
//   kit -> agent  {"v":1,"id":7,"type":"ask","kind":"dialogue","key":"...","messages":[...],"fallback":{...}}
//   agent -> kit  {"id":7,"out":{...}}            (or "out": null to accept the fallback)
// The first line sent is {"v":1,"id":0,"type":"hello"}; the program may answer {"id":0,"out":{"name":"..."}}.
// The kit closes stdin at the end of the run. Requests are sent one at a time, so a simple loop is enough.
export async function cmdAgent(command, o = {}) {
  const proc = spawn(command, { shell: true, stdio: ['pipe', 'pipe', 'inherit'], cwd: o.cwd });
  const rl = readline.createInterface({ input: proc.stdout }), waiting = new Map(), timeoutMs = o.timeoutMs ?? 60000;
  let next = 0, dead = null;
  rl.on('line', l => { let j; try { j = JSON.parse(l); } catch { return; } const w = waiting.get(j.id); if (w) { waiting.delete(j.id); clearTimeout(w.t); w.ok(j.out ?? null); } });
  proc.on('exit', c => { dead = new Error(`agent process exited (${c})`); for (const w of waiting.values()) { clearTimeout(w.t); w.no(dead); } waiting.clear(); });
  proc.stdin.on('error', () => {});
  const call = msg => new Promise((ok, no) => {
    if (dead) return no(dead);
    const id = next++, t = setTimeout(() => { waiting.delete(id); no(new Error('agent timeout')); }, timeoutMs);
    waiting.set(id, { ok, no, t }); proc.stdin.write(JSON.stringify({ v: PROTOCOL_VERSION, id, ...msg }) + '\n');
  });
  let name = 'cmd';
  try { const h = await call({ type: 'hello' }); if (h && typeof h.name === 'string') name = h.name; } catch (e) { if (dead) throw e; }
  return {
    name, ask: q => call({ type: 'ask', ...q }), decide: q => call({ type: 'decide', ...q }),
    close: () => new Promise(res => { if (dead) return res(); proc.on('exit', () => res()); proc.stdin.end(); setTimeout(() => { proc.kill(); res(); }, 3000).unref(); }),
  };
}

export async function moduleAgent(file, o = {}) {
  const m = await import(pathToFileURL(path.resolve(file)).href), a = m.default || m;
  const agent = typeof a === 'function' ? await a(o) : a;
  if (!agent || (typeof agent.ask !== 'function' && typeof agent.decide !== 'function')) throw new Error(`${file}: default export needs ask() or decide()`);
  return { name: agent.name || path.basename(file, path.extname(file)), ...agent, ask: agent.ask ? q => agent.ask(q) : async () => null, decide: agent.decide ? q => agent.decide(q) : async () => null };
}

// Answers from a recording; anything not recorded gets the fallback (and is counted as a miss).
export function replayAgent(file) {
  const map = new Map(); let name = 'replay';
  for (const l of fs.readFileSync(file, 'utf8').split('\n')) { if (!l) continue; const j = JSON.parse(l); if (j.header) { name = 'replay:' + j.agent; continue; } map.set(j.tier + '|' + j.key, j.out); }
  const get = (tier, key) => (map.has(tier + '|' + key) ? map.get(tier + '|' + key) : undefined);
  return { name, replay: true, ask: async q => get('ask', q.key), decide: async q => get('decide', q.key) };
}

export async function loadAgent(spec = 'rule', o = {}) {
  if (spec === 'rule') return ruleAgent();
  if (spec === 'llm') return llmAgent(o);
  if (spec.startsWith('module:')) return moduleAgent(spec.slice(7), o);
  if (spec.startsWith('cmd:')) return cmdAgent(spec.slice(4), o);
  if (spec.startsWith('replay:')) return replayAgent(spec.slice(7));
  if (/\.(mjs|js)$/.test(spec)) return moduleAgent(spec, o);
  throw new Error(`unknown agent "${spec}" (use rule, llm, module:FILE, cmd:COMMAND or replay:FILE)`);
}

// ---- Bridges into the simulation -----------------------------------------------------------------

// Counts answers per component: used (valid model answer), invalid (failed the check), declined (null),
// errors (exception or timeout), and records every exchange when `record` is a file path.
export class Meter {
  constructor(agent, o = {}) {
    this.agent = agent; this.by = {}; this.ms = 0; this.log = o.record ? fs.openSync(o.record, 'w') : null; this.keepMessages = !!o.recordMessages;
    if (this.log) fs.writeSync(this.log, JSON.stringify({ header: true, protocol: PROTOCOL_VERSION, agent: agent.name, ...(o.header || {}) }) + '\n');
  }
  count(kind, what) { const b = this.by[kind] || (this.by[kind] = { calls: 0, used: 0, invalid: 0, declined: 0, errors: 0 }); b.calls++; b[what]++; }
  write(tier, key, kind, out, messages) { if (this.log) fs.writeSync(this.log, JSON.stringify({ tier, kind, key, out, ...(this.keepMessages && messages ? { messages } : {}) }) + '\n'); }
  summary() {
    const t = { calls: 0, used: 0, invalid: 0, declined: 0, errors: 0 };
    for (const b of Object.values(this.by)) for (const k in t) t[k] += b[k];
    return { agent: this.agent.name, total: t, validShare: t.used + t.invalid ? +(t.used / (t.used + t.invalid)).toFixed(4) : null, byKind: this.by, seconds: +(this.ms / 1000).toFixed(2) };
  }
}

// Society tier brain (research/seoulsim/society/llm.mjs interface: ask(kind, key, messages, fallback, check)).
export function societyBrain(agent, meter) {
  return {
    name: agent.name, calls: 0, failures: 0,
    async ask(kind, key, messages, fallback, check = x => x && typeof x === 'object') {
      const fb = fallback(); let out = null, what = 'declined';
      const t0 = performance.now();
      try { const r = await agent.ask({ kind, key, messages, fallback: clone(fb) }); if (r !== null && r !== undefined) { if (typeof r === 'object' && check(r)) { out = r; what = 'used'; } else what = 'invalid'; } } catch { what = 'errors'; }
      meter.ms += performance.now() - t0;
      if (what === 'used') this.calls++; else if (what !== 'declined') this.failures++;
      meter.count(kind, what); const res = out || fb; meter.write('ask', key, kind, out === null ? null : res, messages); return res;
    },
  };
}

// Daily life tier brain (research/seoulsim/autonomy.mjs interface: decideBatch(ctxs)). Only salient moments go to
// the agent (a social option is open or a need is in crisis), as in the original LLM brain; set all to ask always.
export function autonomyBrain(agent, meter, o = {}) {
  const util = new UtilityBrain(), salient = c => o.all || c.options.some(([, x]) => x.social) || c.motives.some(v => v < 0.15);
  const MOT = ['hunger', 'energy', 'hygiene', 'bladder', 'fun', 'social', 'comfort'];
  return {
    name: agent.name,
    async decideBatch(ctxs) {
      const out = [];
      for (const c of ctxs) {
        const fb = util.decide(c);
        if (!salient(c)) { out.push(fb); continue; }
        let d = null, what = 'declined'; const t0 = performance.now();
        try {
          const r = await agent.decide({ key: c.key, persona: c.persona, hour: c.hour, where: c.where, motives: Object.fromEntries(MOT.map((m, k) => [m, +c.motives[k].toFixed(3)])), options: c.options.map(([n]) => n), partners: Object.fromEntries(c.options.filter(([, x]) => x.partnerName).map(([n, x]) => [n, x.partnerName])), fallback: { action: fb.action } });
          if (r !== null && r !== undefined) { const opt = r && c.options.find(([n]) => n === r.action); if (opt) { d = { action: opt[0], partner: opt[1].partner ?? -1, reason: String(r.reason || '').slice(0, 160) }; what = 'used'; } else what = 'invalid'; }
        } catch { what = 'errors'; }
        meter.ms += performance.now() - t0; meter.count('decide', what); meter.write('decide', c.key, 'decide', d && { action: d.action, reason: d.reason });
        out.push(d || fb);
      }
      return out;
    },
  };
}
