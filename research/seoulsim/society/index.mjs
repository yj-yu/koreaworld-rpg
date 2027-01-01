// SeoulSim AI society tier: generative agents living on top of the calibrated population.
//
// The population tier (engine.mjs) decides where everyone is, hour by hour, from data. This tier takes a
// connected sample of K people from the social network and gives each one an interview grounded persona,
// a memory stream with reflection, a day plan, conversations with the people they actually meet, opinions and
// news that spread through those conversations, and survey waves that measure them. Every component asks one
// brain (rule, LLM or replay) and can be switched off, so a study can ablate one mechanism at a time.
// The configuration follows EASE (Environment, Agents, Simulation engine, Evaluation; Sarangi et al. 2026)
// and is hashed into the output so each result traces back to its full design.
import crypto from 'node:crypto';
import { ACT, daySchedule } from '../../../scripts/lib/citizen-sim.mjs';
import { rngFor } from '../engine.mjs';
import { attributes, interview, expertReflections, toMarkdown } from './persona.mjs';
import { MemoryStream, jo } from './memory.mjs';
import { outline, planDay, replan } from './plan.mjs';
import { converse } from './dialogue.mjs';
import { TOPICS as TOPICS0, NEWS as NEWS0, initialOpinion, mediaPull, opinionStats } from './diffusion.mjs';
import { instrumentFor, ask, testRetest, distribution } from './survey.mjs';
import { RuleBrain } from './llm.mjs';

export const SOCIETY_VERSION = '0.1.0';
export const DEFAULT_CONFIG = {
  environment: { layers: ['household', 'work', 'school', 'community'], pMeet: [0.9, 0.5, 0.6, 0.3], media: { on: true, topic: 0, bias: 0.6, reachUnder40: 0.4, reach40plus: 0.7 }, news: { seeds: 3 }, weekendDays: [5, 6] },
  agents: { n: 120, sampling: 'snowball', persona: 'interview', memory: { on: true, reflectThreshold: 60, decay: 0.995 }, planning: true, dialogue: true, opinions: { on: true, eps: 0.5, mu: 0.3, muMedia: 0.1 }, pTell: 0.6, pOpinion: 0.5 },
  engine: { days: 3, order: 'sorted-edges', hourStep: 1 },
  evaluation: { surveyWaves: ['start', 'end'], retest: true, noise: 0.5, keepTranscripts: 20 },
};
const merge = (a, b) => { const o = Array.isArray(a) ? [...a] : { ...a }; for (const [k, v] of Object.entries(b || {})) o[k] = v && typeof v === 'object' && !Array.isArray(v) && a?.[k] ? merge(a[k], v) : v; return o; };
export const configHash = c => crypto.createHash('sha256').update(JSON.stringify(c)).digest('hex').slice(0, 16);

const SUR = '김이박최정강조윤장임한오서신권황안송', G1 = '민서지현도준영성하예주수은유채', G2 = '준호우진훈수빈아은윤연서희경';
const nameOf = (seed, i) => { const r = rngFor(seed, 51, i); return SUR[Math.floor(r() * SUR.length)] + G1[Math.floor(r() * G1.length)] + G2[Math.floor(r() * G2.length)]; };

// Connected sample: breadth first from evenly spaced seeds over the tie network, so the sampled people know each other.
export function snowball(R, n, seeds = 4) {
  const { P, E } = R, adj = new Map(); const add = (a, b, l) => { (adj.get(a) || adj.set(a, []).get(a)).push([b, l]); };
  for (let e = 0; e < E.i.length; e++) { add(E.i[e], E.j[e], E.layer[e]); add(E.j[e], E.i[e], E.layer[e]); }
  const out = [], seen = new Set(), q = []; const step = Math.max(1, Math.floor(P.N0 / seeds));
  for (let s = 0; s < seeds; s++) { const i = s * step; if (!seen.has(i)) { seen.add(i); q.push(i); } }
  while (q.length && out.length < n) { const i = q.shift(); out.push(i); for (const [j] of (adj.get(i) || []).sort((x, y) => x[0] - y[0])) if (!seen.has(j)) { seen.add(j); q.push(j); } }
  return out.sort((a, b) => a - b);
}

export async function runSociety(R, cfgIn = {}, brain = new RuleBrain(), o = {}) {
  // o.topics: [{ id, label, prior?(attributes, rng) }], o.news: [{ id, text }] replace the defaults (for example from the coupled loop)
  const TOPICS = o.topics || TOPICS0, NEWS = o.news || NEWS0, INSTRUMENT = instrumentFor(TOPICS);
  const cfg = merge(DEFAULT_CONFIG, cfgIn), { P, W, E } = R, seed = P.seed, A = cfg.agents, Env = cfg.environment, Ev = cfg.evaluation;
  const ids = snowball(R, A.n), idx = new Map(ids.map((i, k) => [i, k])), K = ids.length;
  // 1. persona grounding
  const S = [];
  for (const i of ids) {
    const name = nameOf(seed, i), a = { ...attributes(R, i), name }, iv = await interview(a, brain, o), ex = await expertReflections(a, iv, brain);
    const mem = new MemoryStream(i, A.memory); if (A.memory.on) for (const x of iv.transcript) mem.add(0, `${x.text} ${x.a}`, 'interview', [], 4);
    const r = rngFor(seed, 52, i), op = Float64Array.from(TOPICS, tp => (tp.prior ? Math.max(-1, Math.min(1, tp.prior(a, r))) : initialOpinion(a, tp, r)));
    S.push({ id: i, name, a, iv, ex, doc: toMarkdown(a, iv, ex), mem, op, op0: Float64Array.from(op), know: new Set(), plan: [], replans: 0 });
  }
  // ties among the sample (the environment decides who can meet; Li and Tao 2026)
  const ties = []; for (let e = 0; e < E.i.length; e++) { const a = idx.get(E.i[e]), b = idx.get(E.j[e]); if (a !== undefined && b !== undefined) ties.push([a, b, E.layer[e]]); }
  ties.sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  // news seeds
  const rn = rngFor(seed, 53); for (const nw of NEWS) for (let s = 0; s < Env.news.seeds; s++) { const k = Math.floor(rn() * K); S[k].know.add(nw.id); S[k].mem.add(0, nw.text, 'news', [], 5); }
  const waves = {}, rs = rngFor(seed, 54), survey = async (tag, t) => { const w = []; for (const s of S) w.push(await ask(s, INSTRUMENT, brain, { key: tag, rng: rs, noise: Ev.noise, t })); waves[tag] = w; };
  await survey('w0', 0); if (Ev.retest) await survey('w0r', 0);
  const SV = { cap: W.cap, zOf: W.zOf, zStart: W.zStart, zChunks: W.zChunks, zRetail: W.zRetail, zLeis: W.zLeis, home: P.home, work: P.work, role: P.role, seeds: P.seeds };
  const seg = new Float32Array(70), dialogs = [], reach = NEWS.map(nw => [S.filter(s => s.know.has(nw.id)).length]), encEdges = [], perLayer = [0, 0, 0, 0];
  let reflections = 0, mediaHits = 0;
  for (let d = 0; d < cfg.engine.days; d++) {
    const weekend = Env.weekendDays.includes((d + (o.startDow || 0)) % 7);
    // where each sampled person is every hour, and their plan
    const loc = [];
    for (const s of S) {
      const n = daySchedule(SV, s.id, d, weekend, seg), bl = outline(seg, n), h24 = new Int32Array(24), act = new Uint8Array(24);
      for (let h = 0; h < 24; h++) { const b = bl.find(x => h + 0.5 < x.e) || bl[bl.length - 1]; act[h] = b.act; h24[h] = b.act === ACT.HOME ? -1 - P.home[s.id] : b.at; }
      loc.push([h24, act]);
      if (A.planning) s.plan = await planDay(s.a, bl, brain, `${seed}:${d}:${s.id}`);
    }
    // encounters: a tie meets at most once a day, at the first hour both are in the same place (not commuting)
    for (const [ka, kb, layer] of ties) {
      const r = rngFor(seed, 55, d, S[ka].id, S[kb].id); if (r() >= Env.pMeet[layer]) continue;
      let hit = -1; for (let h = 7; h < 23 && hit < 0; h++) { const [la, aa] = loc[ka], [lb, ab] = loc[kb]; if (aa[h] !== ACT.TRANSIT && ab[h] !== ACT.TRANSIT && la[h] === lb[h] && (layer !== 0 || aa[h] === ACT.HOME)) hit = h; }
      if (hit < 0) continue;
      const t = d * 24 + hit, sa = S[ka], sb = S[kb]; perLayer[layer]++; encEdges.push([ka, kb]);
      if (!A.dialogue) { if (A.memory.on) { sa.mem.add(t, `${jo(sb.name, '를', '을')} 만났다`, 'meet', [sb.name], 2); sb.mem.add(t, `${jo(sa.name, '를', '을')} 만났다`, 'meet', [sa.name], 2); } continue; }
      const c = await converse(sa, sb, { t, layer, rng: r, key: `${seed}:${d}:${sa.id}:${sb.id}`, topics: TOPICS, news: NEWS, opts: { ...A.opinions, pTell: A.pTell, pOpinion: A.pOpinion } }, brain);
      for (const [w, n] of c.share) { const to = w === 'A' ? sb : sa, from = w === 'A' ? sa : sb; if (!to.know.has(n)) { to.know.add(n); if (A.memory.on) to.mem.add(t, `${from.name}에게 들었다: ${NEWS.find(x => x.id === n).text}`, 'news', [from.name], 5); } }
      let moved = 0;
      if (A.opinions.on && c.topic >= 0) { moved = Math.abs(c.stanceA - sa.op[c.topic]) + Math.abs(c.stanceB - sb.op[c.topic]); sa.op[c.topic] = c.stanceA; sb.op[c.topic] = c.stanceB; }
      if (A.memory.on) { const last = c.turns[c.turns.length - 1]?.say || ''; sa.mem.add(t, `${jo(sb.name, '와', '과')} 이야기했다: ${last}`, 'chat', [sb.name], 3 + (c.share.length ? 1 : 0) + (moved > 0.05 ? 2 : 0)); sb.mem.add(t, `${jo(sa.name, '와', '과')} 이야기했다: ${last}`, 'chat', [sa.name], 3 + (c.share.length ? 1 : 0) + (moved > 0.05 ? 2 : 0)); }
      // a friendly evening chat between outgoing people turns into a shared plan (re planning)
      if (A.planning && (layer === 3 || layer === 1) && hit < 18 && sa.a.traits.extraversion + sb.a.traits.extraversion > 1.15) { if (replan(sa.plan, 19, 1.5, `${jo(sb.name, '와', '과')} 저녁`)) sa.replans++; if (replan(sb.plan, 19, 1.5, `${jo(sa.name, '와', '과')} 저녁`)) sb.replans++; }
      dialogs.push({ day: d, hour: hit, a: sa.id, b: sb.id, layer: Env.layers[layer], turns: c.turns, share: c.share, topic: c.topic >= 0 ? TOPICS[c.topic].id : null });
    }
    // media exposure in the evening
    if (Env.media.on && A.opinions.on) for (const s of S) { const r = rngFor(seed, 56, d, s.id); if (r() < (s.a.age < 40 ? Env.media.reachUnder40 : Env.media.reach40plus)) { const k = Math.min(Env.media.topic, TOPICS.length - 1), x = s.op[k]; s.op[k] = mediaPull(x, Env.media.bias, s.a.traits, A.opinions); if (s.op[k] !== x) mediaHits++; if (A.memory.on) s.mem.add(d * 24 + 21, `뉴스에서 ${TOPICS[k].label} 이야기를 봤다`, 'media', [], 2); } }
    // nightly reflection
    if (A.memory.on) for (const s of S) if (s.mem.due()) { await s.mem.reflect(d * 24 + 23, brain, s.name); reflections++; }
    NEWS.forEach((nw, j) => reach[j].push(S.filter(s => s.know.has(nw.id)).length));
  }
  const tEnd = cfg.engine.days * 24; await survey('w1', tEnd); if (Ev.retest) await survey('w1r', tEnd);
  const opinions = Object.fromEntries(TOPICS.map((tp, k) => [tp.id, { start: opinionStats(S.map(s => s.op0[k]), encEdges), end: opinionStats(S.map(s => s.op[k]), encEdges) }]));
  const items = INSTRUMENT.map(x => x.id);
  return {
    version: SOCIETY_VERSION, configHash: configHash(cfg), config: cfg, brain: brain.name, llmCalls: brain.calls ?? 0, llmFailures: brain.failures ?? 0, agents: K,
    metrics: {
      tiesInSample: ties.length, encounters: encEdges.length, encountersByLayer: Object.fromEntries(Env.layers.map((l, k) => [l, perLayer[k]])), dialogues: dialogs.length,
      meanTurns: dialogs.length ? +(dialogs.reduce((a, x) => a + x.turns.length, 0) / dialogs.length).toFixed(3) : 0,
      newsReach: Object.fromEntries(NEWS.map((nw, j) => [nw.id, reach[j].map(x => +(x / K).toFixed(4))])),
      opinions, mediaShifts: mediaHits, reflections, replans: S.reduce((a, s) => a + s.replans, 0), memoriesPerAgent: +(S.reduce((a, s) => a + s.mem.items.length, 0) / K).toFixed(2),
      survey: { items, testRetest: { start: waves.w0r ? testRetest(waves.w0, waves.w0r) : null, end: waves.w1r ? testRetest(waves.w1, waves.w1r) : null }, distribution: Object.fromEntries(items.map(id => [id, { start: distribution(waves.w0, id), end: distribution(waves.w1, id) }])) },
    },
    samples: S.slice(0, 5).map(s => ({ id: s.id, name: s.name, doc: s.doc, plan: s.plan, memories: s.mem.items.slice(-8).map(m => ({ t: m.t, kind: m.kind, text: m.text, importance: m.importance, evidence: m.evidence })), opinions: Array.from(s.op).map(x => +x.toFixed(4)) })),
    transcripts: dialogs.slice(0, Ev.keepTranscripts), waves,
  };
}
