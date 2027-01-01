// SeoulSim autonomy tier: needs-driven utility AI agents for a focus set of citizens.
//
// The population tier (engine.mjs) decides WHERE each citizen is obliged to be (work, school, commute) for
// millions of people at hourly resolution. This tier adds HOW a chosen subset lives through the free time
// in 15 minute ticks, which is what a player sees up close:
//   - motives (hunger, energy, hygiene, bladder, fun, social, comfort) that decay over time (needs-based utility AI)
//   - actions that "advertise" motive gains; a utility function weights low motives more (attenuation curve)
//   - personality traits (five factor style) that bias decay rates and preferences
//   - social interactions with people from the agent's social network who are in the same place,
//     relationship scores (friendship, familiarity) that change with each interaction outcome
//   - an episodic memory per agent with importance scores (Generative Agents style), for later LLM use
//
// Decisions go through a Brain interface. UtilityBrain is deterministic and needs no network.
// LLMBrain sends only salient decisions (social choices, motive crises) to an OpenAI compatible server
// (for example vLLM or SGLang on a GPU box), batches them per tick, and records every request and answer
// so a run can be replayed exactly without the server (ReplayBrain).
import fs from 'node:fs';
import { ACT, daySchedule } from '../../scripts/lib/citizen-sim.mjs';
import { rngFor } from './engine.mjs';

export const MOTIVES = ['hunger', 'energy', 'hygiene', 'bladder', 'fun', 'social', 'comfort'];
const M = MOTIVES.length, TICK = 0.25;
// Base decay per hour (fraction of the full bar). Energy decays slower by day and faster late at night.
const DECAY = [0.085, 0.055, 0.04, 0.12, 0.045, 0.045, 0.05];
// Actions: where (h home, o out, a any), motive gains per hour, min ticks, social flag, hours allowed
export const ACTIONS = {
  sleep:      { at: 'h', gain: [0, 0.16, 0, 0, 0, 0, 0.08], min: 8, hours: [[21, 24], [0, 11]] },
  nap:        { at: 'h', gain: [0, 0.12, 0, 0, 0, 0, 0.06], min: 2, hours: [[12, 18]] },
  eat_home:   { at: 'h', gain: [0.9, 0, 0, 0, 0.05, 0, 0.1], min: 2, hours: [[6, 23]] },
  shower:     { at: 'h', gain: [0, 0, 1.6, 0, 0.05, 0, 0.1], min: 1, hours: [[5, 24]] },
  watch_tv:   { at: 'h', gain: [0, 0.01, 0, 0, 0.3, 0, 0.2], min: 2, hours: [[7, 24]] },
  rest:       { at: 'h', gain: [0, 0.04, 0, 0, 0.05, 0, 0.3], min: 1, hours: [[0, 24]] },
  phone_call: { at: 'a', gain: [0, 0, 0, 0, 0.1, 0.35, 0], min: 1, hours: [[8, 23]], social: 'remote' },
  chat:       { at: 'a', gain: [0, 0, 0, 0, 0.15, 0.6, 0], min: 1, hours: [[7, 23]], social: 'near' },
  eat_out:    { at: 'o', gain: [1.0, 0, 0, 0, 0.15, 0.1, 0.05], min: 2, hours: [[11, 14], [17, 22]] },
  cafe:       { at: 'o', gain: [0.15, 0.05, 0, 0, 0.25, 0.15, 0.2], min: 2, hours: [[8, 22]] },
  park_walk:  { at: 'o', gain: [0, -0.02, 0, 0, 0.35, 0.05, 0.05], min: 2, hours: [[6, 21]] },
  idle:       { at: 'a', gain: [0, 0, 0, 0, 0, 0, 0.02], min: 1, hours: [[0, 24]] },
  shop:       { at: 'o', gain: [0, -0.02, 0, 0, 0.2, 0.05, 0], min: 2, hours: [[10, 22]] },
};
const ACT_NAMES = Object.keys(ACTIONS);
const curve = x => 0.15 + 4 * (1 - x) * (1 - x) * (1 - x);   // low motives weigh far more (convex attenuation curve)
const inHours = (a, h) => a.hours.some(([s, e]) => h >= s && h < e);

// ---- Brains --------------------------------------------------------------------------------------
export class UtilityBrain {
  constructor(o = {}) { this.temperature = o.temperature ?? 0.15; this.name = 'utility'; }
  scoreAll(ctx) {
    const out = [];
    for (const [name, opt] of ctx.options) {
      let u = 0; for (let m = 0; m < M; m++) u += curve(ctx.motives[m]) * Math.max(-0.2, Math.min(1, opt.gain[m] * opt.min * TICK));
      u *= 1 + (ctx.trait.bias[name] || 0);
      if (name === ctx.current) u *= 1.15;                           // inertia, avoids flicker
      out.push([name, u, opt]);
    }
    return out;
  }
  decide(ctx) {
    const s = this.scoreAll(ctx); let best = s[0], tot = 0;
    const w = s.map(([, u]) => Math.exp(u / this.temperature)); for (const v of w) tot += v;
    let x = ctx.rng() * tot; for (let k = 0; k < s.length; k++) { x -= w[k]; if (x <= 0) { best = s[k]; break; } }
    return { action: best[0], partner: best[2].partner ?? -1, reason: 'utility' };
  }
}

// Salient decisions go to a language model. Everything else stays on the utility brain.
export class LLMBrain {
  constructor(o = {}) {
    this.name = 'llm'; this.endpoint = (o.endpoint || 'http://127.0.0.1:8000/v1').replace(/\/+$/, ''); this.model = o.model || 'local-model';
    this.fallback = o.fallback || new UtilityBrain(); this.timeoutMs = o.timeoutMs ?? 20000; this.log = o.record ? fs.openSync(o.record, 'w') : null;
    this.calls = 0; this.failures = 0; this.fetch = o.fetchFn || globalThis.fetch;
  }
  salient(ctx) { return ctx.options.some(([, o]) => o.social) || ctx.motives.some(v => v < 0.15); }
  prompt(ctx) {
    const mot = MOTIVES.map((m, k) => `${m} ${Math.round(ctx.motives[k] * 100)}`).join(', ');
    const opts = ctx.options.map(([n, o]) => n + (o.partnerName ? ` (with ${o.partnerName})` : '')).join(', ');
    return [
      { role: 'system', content: 'You decide the next 15 minute action of a Seoul citizen in a life simulation. Reply with JSON only: {"action": "<one option>", "reason": "<short>"}' },
      { role: 'user', content: `Citizen: ${ctx.persona}. Time ${ctx.hour.toFixed(2)}h, at ${ctx.where}. Needs (0 to 100): ${mot}. Options: ${opts}.` },
    ];
  }
  async decideBatch(ctxs) {
    const res = new Array(ctxs.length), jobs = [];
    ctxs.forEach((c, k) => { if (this.salient(c)) jobs.push(k); else res[k] = this.fallback.decide(c); });
    await Promise.all(jobs.map(async k => {
      const c = ctxs[k], messages = this.prompt(c); let out = null;
      try {
        this.calls++;
        const r = await this.fetch(this.endpoint + '/chat/completions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: this.model, messages, temperature: 0.7, max_tokens: 80 }), signal: AbortSignal.timeout(this.timeoutMs) });
        const txt = (await r.json())?.choices?.[0]?.message?.content || '';
        const j = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
        const opt = c.options.find(([n]) => n === j.action);
        if (opt) out = { action: opt[0], partner: opt[1].partner ?? -1, reason: String(j.reason || '').slice(0, 160) };
      } catch { this.failures++; }
      res[k] = out || this.fallback.decide(c);
      if (this.log) fs.writeSync(this.log, JSON.stringify({ key: c.key, messages, decision: res[k] }) + '\n');
    }));
    return res;
  }
}

// Replays decisions recorded by LLMBrain; unknown keys fall back to the utility brain
export class ReplayBrain {
  constructor(file, fallback = new UtilityBrain()) { this.name = 'replay'; this.map = new Map(); this.fallback = fallback; for (const l of fs.readFileSync(file, 'utf8').split('\n')) if (l) { const j = JSON.parse(l); this.map.set(j.key, j.decision); } }
  decide(ctx) { return this.map.get(ctx.key) || this.fallback.decide(ctx); }
}

// ---- Simulation of the focus set ------------------------------------------------------------------
export function traitsOf(seed, i) {
  const r = rngFor(seed, 31, i), t = () => Math.max(0, Math.min(1, 0.5 + (r() + r() + r() - 1.5) * 0.45));
  const tr = { extraversion: t(), conscientiousness: t(), openness: t(), agreeableness: t(), neuroticism: t() };
  tr.bias = { chat: (tr.extraversion - 0.5) * 0.8, phone_call: (tr.extraversion - 0.5) * 0.5, cafe: (tr.openness - 0.5) * 0.6, park_walk: (tr.openness - 0.5) * 0.4, shop: (tr.openness - 0.5) * 0.3, watch_tv: (0.5 - tr.openness) * 0.4, shower: (tr.conscientiousness - 0.5) * 0.4 };
  return tr;
}

/**
 * Live one day for each focus agent. R: engine run result; focus: agent ids.
 * Returns timelines, motive statistics, interactions and relationship changes.
 */
export async function liveDay(R, focus, opt = {}) {
  const { W, P, E } = R, day = opt.day ?? 0, weekend = opt.weekend ?? false, brain = opt.brain || new UtilityBrain(), seed = P.seed;
  const ticks = Math.round(24 / TICK), F = focus.length, idxOf = new Map(focus.map((i, k) => [i, k]));
  // social ties of focus agents (from the population network)
  const ties = focus.map(() => []); for (let e = 0; e < E.i.length; e++) { const a = idxOf.get(E.i[e]), b = idxOf.get(E.j[e]); if (a !== undefined) ties[a].push(E.j[e]); if (b !== undefined) ties[b].push(E.i[e]); }
  const SV = { cap: W.cap, zOf: W.zOf, zStart: W.zStart, zChunks: W.zChunks, zRetail: W.zRetail, zLeis: W.zLeis, home: P.home, work: P.work, role: P.role, seeds: P.seeds };
  const seg = new Float32Array(70), where = new Int32Array(F * ticks), oblig = new Uint8Array(F * ticks);
  // where everyone (focus and their ties) is, per tick, from the coarse schedule
  const others = new Set(focus); for (const t of ties) for (const j of t) others.add(j);
  const locOf = new Map();
  for (const i of others) {
    const n = daySchedule(SV, i, day, weekend, seg), arr = new Int32Array(ticks), ob = new Uint8Array(ticks);
    for (let t = 0; t < ticks; t++) { const h = (t + 0.5) * TICK; let k = 0; while (k < n - 1 && h >= seg[k * 5 + 1]) k++; const a = seg[k * 5 + 2]; arr[t] = a === ACT.HOME ? -1 - seg[k * 5 + 3] : seg[k * 5 + 3]; ob[t] = a; }
    locOf.set(i, [arr, ob]);
  }
  const mot = new Float32Array(F * M), cur = new Array(F).fill('rest'), left = new Int16Array(F), trait = focus.map(i => traitsOf(seed, i));
  const r0 = rngFor(seed, 32, day); for (let k = 0; k < F * M; k++) mot[k] = 0.55 + r0() * 0.35;
  const rel = new Map(), memory = focus.map(() => []), interactions = [], timeline = focus.map(() => []);
  let toilet = 0; const crisisTicks = new Float64Array(M), motSum = new Float64Array(M), actTicks = {};
  const rkey = (a, b) => a < b ? a + ':' + b : b + ':' + a;
  for (let t = 0; t < ticks; t++) {
    const h = (t + 0.5) * TICK, night = h >= 22 || h < 6, pend = [], ctxs = [];
    for (let k = 0; k < F; k++) {
      const i = focus[k], [arr, ob] = locOf.get(i), a = ob[t], mm = mot.subarray(k * M, k * M + M), tr = trait[k];
      // decay (personality modulated) and obligations
      for (let m = 0; m < M; m++) { let d = DECAY[m]; if (m === 1) d *= night ? 1.6 : 0.8; if (m === 5) d *= 0.6 + tr.extraversion * 0.8; if (m === 4) d *= 0.7 + tr.openness * 0.6; mm[m] = Math.max(0, mm[m] - d * TICK); }
      // bladder is handled inside the tick (a toilet visit takes minutes, not a 15 minute slot)
      if (mm[3] < 0.25) { mm[3] = 1; toilet++; }
      if (a === ACT.WORK || a === ACT.SCHOOL || a === ACT.TRANSIT) {
        if (a !== ACT.TRANSIT && (h > 12 && h < 13)) mm[0] = Math.min(1, mm[0] + 0.5 * TICK * 2); // lunch at work
        mm[5] = Math.min(1, mm[5] + (a === ACT.TRANSIT ? 0 : 0.05 * TICK)); mm[4] = Math.max(0, mm[4] - 0.02 * TICK);
        cur[k] = a === ACT.TRANSIT ? 'commute' : a === ACT.SCHOOL ? 'school' : 'work'; left[k] = 0;
      } else if (left[k] > 0) left[k]--;
      else {
        const atHome = arr[t] < 0, chunk = atHome ? -1 - arr[t] : arr[t], options = [];
        for (const name of ACT_NAMES) {
          const A = ACTIONS[name]; if (!inHours(A, h) || (A.at === 'h' && !atHome) || (A.at === 'o' && atHome)) continue;
          if (A.social === 'near') { // a tie standing in the same cell right now
            let partner = -1; for (const j of ties[k]) { const L = locOf.get(j); const pc = L[0][t] < 0 ? -1 - L[0][t] : L[0][t]; if (pc === chunk && L[1][t] !== ACT.TRANSIT) { partner = j; break; } }
            if (partner < 0) continue; options.push([name, { ...A, partner, partnerName: `${P.age[partner]}-year-old ${['man', 'woman'][P.sex[partner]]}` }]); continue;
          }
          if (A.social === 'remote') { if (!ties[k].length) continue; const j = ties[k][(h32s(seed, i, t)) % ties[k].length]; options.push([name, { ...A, partner: j }]); continue; }
          options.push([name, A]);
        }
        const ctx = { key: `${seed}:${day}:${i}:${t}`, hour: h, where: atHome ? 'home' : 'out in town', motives: Array.from(mm), options, trait: tr, current: cur[k], rng: rngFor(seed, 33, day * 100000 + t, i), persona: `${P.age[i]}-year-old ${['man', 'woman'][P.sex[i]]}, ${['office worker', 'student', 'child', 'retiree', 'homemaker', 'shop owner', 'night shift worker'][P.role[i]]}` };
        pend.push(k); ctxs.push(ctx);
      }
    }
    const dec = brain.decideBatch ? await brain.decideBatch(ctxs) : ctxs.map(c => brain.decide(c));
    pend.forEach((k, q) => {
      const d = dec[q], A = ACTIONS[d.action], i = focus[k]; cur[k] = d.action; left[k] = A.min - 1;
      const mm = mot.subarray(k * M, k * M + M);
      for (let m = 0; m < M; m++) mm[m] = Math.min(1, Math.max(0, mm[m] + A.gain[m] * TICK * A.min));
      if (A.social && d.partner >= 0) {
        // interaction outcome: compatibility from trait similarity and age gap (trait based chemistry)
        const tj = traitsOf(seed, d.partner), ti = trait[k];
        const sim = 1 - (Math.abs(ti.extraversion - tj.extraversion) + Math.abs(ti.agreeableness - tj.agreeableness) + Math.abs(ti.openness - tj.openness)) / 3;
        const p = 0.35 + 0.45 * sim + 0.15 * ti.agreeableness - Math.min(0.25, Math.abs(P.age[i] - P.age[d.partner]) / 160);
        const ok = rngFor(seed, 34, day, t, i)() < p, kk = rkey(i, d.partner), R0 = rel.get(kk) || { friendship: 0, familiarity: 0 };
        R0.friendship = Math.max(-100, Math.min(100, R0.friendship + (ok ? 6 : -4) * (A.social === 'near' ? 1 : 0.6))); R0.familiarity++; rel.set(kk, R0);
        interactions.push({ tick: t, a: i, b: d.partner, kind: d.action, ok, reason: d.reason });
        memory[k].push({ tick: t, text: `${d.action} with ${d.partner} ${ok ? 'went well' : 'was awkward'}`, importance: ok ? 3 : 5 });
      }
      if (mm.some(v => v < 0.1)) memory[k].push({ tick: t, text: `felt ${MOTIVES[mm.findIndex(v => v < 0.1)]} crisis`, importance: 6 });
    });
    for (let k = 0; k < F; k++) { const mm = mot.subarray(k * M, k * M + M); for (let m = 0; m < M; m++) { motSum[m] += mm[m]; if (mm[m] < 0.15) crisisTicks[m]++; } actTicks[cur[k]] = (actTicks[cur[k]] || 0) + 1; timeline[k].push(cur[k]); }
  }
  const tot = F * ticks;
  return {
    brain: brain.name, agents: F, ticks, tickHours: TICK,
    meanMotive: Object.fromEntries(MOTIVES.map((m, k) => [m, +(motSum[k] / tot).toFixed(4)])),
    crisisShare: Object.fromEntries(MOTIVES.map((m, k) => [m, +(crisisTicks[k] / tot).toFixed(4)])),
    toiletVisitsPerAgent: +(toilet / F).toFixed(2), hoursPerAgent: Object.fromEntries(Object.entries(actTicks).sort().map(([a, n]) => [a, +(n * TICK / F).toFixed(3)])),
    interactions, relationships: [...rel].map(([k, v]) => ({ pair: k, ...v })), memory, timeline, focus,
  };
}
function h32s(a, b, c) { let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35) ^ Math.imul(c, 0x27d4eb2f); h ^= h >>> 15; return h >>> 0; }
