// Shared language model access for the AI society tier (optional, never required).
//
// Every component (persona interviews, reflection, planning, dialogue, opinion updates, survey answers) asks the
// brain through one call: ask(kind, key, messages, fallback). The rule brain always returns fallback(), so a run
// needs no network and is deterministic. The LLM brain sends the request to an OpenAI compatible server
// (vLLM, SGLang, llama.cpp server on a GPU box), parses a JSON reply, validates it with the caller's check, and
// records {kind, key, messages, out} as JSONL. The replay brain answers from such a record, so an LLM run can be
// reproduced exactly without the server (recorded runs are the unit of reproducibility, as EASE recommends).
import fs from 'node:fs';

export class RuleBrain {
  constructor() { this.name = 'rule'; this.calls = 0; this.failures = 0; }
  async ask(kind, key, messages, fallback) { return fallback(); }
}

export class LLMBrain {
  constructor(o = {}) {
    this.name = 'llm'; this.endpoint = (o.endpoint || 'http://127.0.0.1:8000/v1').replace(/\/+$/, ''); this.model = o.model || 'local-model';
    this.temperature = o.temperature ?? 0.7; this.maxTokens = o.maxTokens ?? 300; this.timeoutMs = o.timeoutMs ?? 30000;
    this.kinds = o.kinds ? new Set(o.kinds) : null; // only these components use the LLM (others use rules)
    this.fetch = o.fetchFn || globalThis.fetch; this.log = o.record ? fs.openSync(o.record, 'w') : null; this.calls = 0; this.failures = 0;
  }
  async ask(kind, key, messages, fallback, check = x => x && typeof x === 'object') {
    if (this.kinds && !this.kinds.has(kind)) return fallback();
    let out = null;
    try {
      this.calls++;
      const r = await this.fetch(this.endpoint + '/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: this.model, messages, temperature: this.temperature, max_tokens: this.maxTokens }), signal: AbortSignal.timeout(this.timeoutMs) });
      const txt = (await r.json())?.choices?.[0]?.message?.content || '', j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
      if (check(j)) out = j;
    } catch { /* fall through */ }
    if (!out) { this.failures++; out = fallback(); }
    if (this.log) fs.writeSync(this.log, JSON.stringify({ kind, key, messages, out }) + '\n');
    return out;
  }
}

export class ReplayBrain {
  constructor(file) { this.name = 'replay'; this.calls = 0; this.failures = 0; this.map = new Map(); for (const l of fs.readFileSync(file, 'utf8').split('\n')) if (l) { const j = JSON.parse(l); this.map.set(j.kind + '|' + j.key, j.out); } }
  async ask(kind, key, messages, fallback) { const v = this.map.get(kind + '|' + key); if (v === undefined) { this.failures++; return fallback(); } this.calls++; return v; }
}

export const brainFrom = o => o.brain === 'llm' ? new LLMBrain(o) : o.brain === 'replay' ? new ReplayBrain(o.replay) : new RuleBrain();
