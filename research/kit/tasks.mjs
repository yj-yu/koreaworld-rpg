// Benchmark tracks of the open research kit.
//
// A track fixes everything except the agent: the synthetic population (size, seeds), the sample of people the
// agent plays, the number of days and the full simulation config. Two runs with different agents on the same
// track differ only by the agent, so their metrics can be compared. Changing anything else makes a new track:
// the track hash in every result file says which one was run.
//
// Tracks
//   society  AI society tier: 60 connected people live 3 days; the agent answers persona interviews, writes day
//            plans, holds conversations (news and opinions spread through them), reflects on memories and takes
//            a survey at the start and end (each wave asked twice for test retest).
//   daily    daily life tier: 100 people live one weekday in 15 minute steps; the agent picks the next action
//            at salient moments (a social option is open or a need is in crisis).
//
// What the metrics are, and are not: they describe the behaviour of the simulated society. Only one of them has
// a real world target (sleep hours, Statistics Korea 2024 Time Use Survey). The rest have no ground truth here;
// they are reported next to the rule baseline so that differences between agents are visible, not as accuracy.
import crypto from 'node:crypto';
import { run as runEngine, loadInputs } from '../seoulsim/engine.mjs';
import { liveDay, traitsOf } from '../seoulsim/autonomy.mjs';
import { runSociety, snowball } from '../seoulsim/society/index.mjs';

export const KIT_VERSION = '0.1.0';

export const TRACKS = {
  society: { tier: 'society', world: { agents: 20000, days: 1 }, seeds: [1, 2, 3], config: { agents: { n: 60 }, engine: { days: 3 } } },
  daily: { tier: 'daily', world: { agents: 20000, days: 1 }, seeds: [1, 2, 3], focus: 100, day: 0, weekend: false },
};
// Smaller versions for checking that an agent works end to end (not comparable with the full tracks).
export const QUICK = {
  society: { ...TRACKS.society, seeds: [1], config: { agents: { n: 16 }, engine: { days: 1 } } },
  daily: { ...TRACKS.daily, seeds: [1], focus: 20 },
};
export const trackHash = (name, t) => crypto.createHash('sha256').update(JSON.stringify({ name, kit: KIT_VERSION.split('.')[0], ...t })).digest('hex').slice(0, 12);

const worlds = new Map();
export function world(t, seed, inputs) {
  const k = JSON.stringify([t.world, seed]);
  if (!worlds.has(k)) worlds.set(k, runEngine({ ...t.world, seed, quiet: true }, inputs || loadInputs()));
  return worlds.get(k);
}

// Spearman rank correlation (ties get average ranks)
export function spearman(x, y) {
  const rank = v => { const o = v.map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]), r = new Array(v.length); for (let i = 0; i < o.length;) { let j = i; while (j + 1 < o.length && o[j + 1][0] === o[i][0]) j++; for (let k = i; k <= j; k++) r[o[k][1]] = (i + j) / 2; i = j + 1; } return r; };
  const a = rank(x), b = rank(y), n = a.length, ma = a.reduce((p, q) => p + q, 0) / n, mb = b.reduce((p, q) => p + q, 0) / n;
  let c = 0, da = 0, db = 0; for (let i = 0; i < n; i++) { c += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; }
  return da && db ? c / Math.sqrt(da * db) : 0;
}
const entropy = p => -p.reduce((a, x) => a + (x > 0 ? x * Math.log2(x) : 0), 0);
const r4 = x => (x === null || x === undefined || !Number.isFinite(x) ? null : +x.toFixed(4));

const BFI = [['bfi_e', 'extraversion'], ['bfi_a', 'agreeableness'], ['bfi_c', 'conscientiousness'], ['bfi_n', 'neuroticism'], ['bfi_o', 'openness']];

export async function runSocietyTrack(t, seed, brain, inputs) {
  const R = world(t, seed, inputs), SO = await runSociety(R, t.config, brain), M = SO.metrics;
  const ids = snowball(R, SO.config.agents.n), days = SO.config.engine.days;
  // A. news spread: share of the sample that knows each item at the end of each day
  const reach = Object.values(M.newsReach), fin = reach.map(r => r[r.length - 1]);
  const half = reach.map(r => { const d = r.findIndex(x => x >= 0.5); return d < 0 ? days + 1 : d; });
  // B. survey: test retest agreement (asked twice), trait fidelity (do Big Five answers follow the persona's
  // Big Five, Spearman over people, mean of 5 items), answer entropy (constant answers score 0 bits)
  const w0 = SO.waves.w0, traits = ids.map(i => traitsOf(R.P.seed, i));
  const fid = BFI.map(([item, tr]) => spearman(w0.map(w => w[item]), traits.map(x => x[tr])));
  const items = M.survey.items, ent = items.map(id => entropy(M.survey.distribution[id].start));
  // C. opinions: spread and clustering of each topic, start to end
  const ops = Object.values(M.opinions);
  return {
    seed, agents: SO.agents, configHash: SO.configHash,
    news: { reachFinal: r4(fin.reduce((a, b) => a + b, 0) / fin.length), daysToHalf: r4(half.reduce((a, b) => a + b, 0) / half.length), dialogues: M.dialogues, meanTurns: M.meanTurns },
    survey: { testRetestStart: M.survey.testRetest.start, testRetestEnd: M.survey.testRetest.end, traitFidelity: r4(fid.reduce((a, b) => a + b, 0) / fid.length), answerEntropyBits: r4(ent.reduce((a, b) => a + b, 0) / ent.length) },
    opinions: { sdChange: r4(ops.reduce((a, o) => a + o.end.sd - o.start.sd, 0) / ops.length), meanShift: r4(ops.reduce((a, o) => a + Math.abs(o.end.mean - o.start.mean), 0) / ops.length), assortativityEnd: r4(ops.reduce((a, o) => a + (o.end.assortativity ?? 0), 0) / ops.length), extremeShareEnd: r4(ops.reduce((a, o) => a + o.end.extremeShare, 0) / ops.length) },
    memory: { reflections: M.reflections, replans: M.replans, memoriesPerAgent: M.memoriesPerAgent },
    _transcripts: SO.transcripts.slice(0, 5), _samples: SO.samples.slice(0, 2),
  };
}

export async function runDailyTrack(t, seed, brain, inputs) {
  const R = world(t, seed, inputs), P = R.P, focus = [], step = Math.max(1, Math.floor(P.N0 / t.focus));
  for (let i = 0; i < P.N0 && focus.length < t.focus; i += step) focus.push(i);
  const L = await liveDay(R, focus, { day: t.day, weekend: t.weekend, brain });
  // sleep hours of people aged 10+ (the survey population), compared with the measured national mean
  const adults = L.focus.map((id, k) => [P.age[id], L.timeline[k]]).filter(([a]) => a >= 10);
  const sleep = adults.reduce((s, [, tl]) => s + tl.filter(x => x === 'sleep').length * L.tickHours, 0) / (adults.length || 1);
  const target = inputs?.targets?.timeUse?.sleepHoursMean ?? 8.02, crisis = Object.values(L.crisisShare), mean = Object.values(L.meanMotive);
  const acts = new Set(L.timeline.flat()), social = L.interactions.length;
  return {
    seed, agents: L.agents,
    timeUse: { sleepHours10plus: r4(sleep), sleepTarget: target, sleepAbsError: r4(Math.abs(sleep - target)), distinctActions: acts.size, outOfHomeLeisureHours: r4(['cafe', 'eat_out', 'park_walk', 'shop'].reduce((a, k) => a + (L.hoursPerAgent[k] || 0), 0)) },
    needs: { meanMotive: r4(mean.reduce((a, b) => a + b, 0) / mean.length), crisisShare: r4(crisis.reduce((a, b) => a + b, 0) / crisis.length) },
    social: { interactionsPerAgent: r4(social / L.agents), positiveShare: social ? r4(L.interactions.filter(x => x.ok).length / social) : null },
  };
}

// mean, sd and t interval over seeds for every numeric leaf
export function summarize(per) {
  const leaves = (o, pre = '', out = {}) => { for (const [k, v] of Object.entries(o)) { if (k.startsWith('_') || k === 'seed') continue; const p = pre ? pre + '.' + k : k; if (typeof v === 'number') out[p] = v; else if (v && typeof v === 'object' && !Array.isArray(v)) leaves(v, p, out); } return out; };
  const L = per.map(m => leaves(m)), out = {};
  for (const k of Object.keys(L[0] || {})) {
    const xs = L.map(l => l[k]).filter(Number.isFinite), n = xs.length; if (!n) continue;
    const m = xs.reduce((a, b) => a + b, 0) / n; if (n < 2) { out[k] = { mean: r4(m), n }; continue; }
    const sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (n - 1)), tq = [0, 12.706, 4.303, 3.182, 2.776, 2.571][Math.min(5, n - 1)] || 1.96;
    out[k] = { mean: r4(m), sd: r4(sd), ci95: [r4(m - tq * sd / Math.sqrt(n)), r4(m + tq * sd / Math.sqrt(n))], n };
  }
  return out;
}

// How to read each metric. dir: +1 higher is better, -1 lower is better, 0 descriptive (no right answer here).
export const METRICS = {
  'news.reachFinal': [0, 'share of the sample that heard each news item by the end'],
  'news.daysToHalf': [0, 'days until half the sample knew an item (days + 1 if never)'],
  'news.dialogues': [0, 'conversations held'],
  'survey.testRetestStart': [0, 'same answer when asked twice (start); constant answers also score 1'],
  'survey.testRetestEnd': [0, 'same answer when asked twice (end)'],
  'survey.traitFidelity': [1, 'Spearman r between Big Five survey answers and the persona traits the agent was given'],
  'survey.answerEntropyBits': [0, 'spread of answers per item (0 = everyone the same)'],
  'opinions.sdChange': [0, 'change in opinion spread (negative = convergence, positive = polarisation)'],
  'opinions.meanShift': [0, 'absolute change in mean opinion'],
  'opinions.assortativityEnd': [0, 'opinion similarity across people who met'],
  'memory.reflections': [0, 'reflections written'],
  'timeUse.sleepHours10plus': [0, 'sleep hours, people aged 10+'],
  'timeUse.sleepAbsError': [-1, 'absolute gap to the measured 2024 Time Use Survey mean (8.02 h, nationwide, 10+)'],
  'timeUse.distinctActions': [0, 'distinct actions used in the day'],
  'needs.crisisShare': [-1, 'share of person steps with a need below 15 percent'],
  'social.interactionsPerAgent': [0, 'social actions per person'],
  'social.positiveShare': [0, 'share of social actions that went well'],
  'compliance.validShare': [1, 'share of agent answers that passed validation (invalid ones fall back to rules)'],
};
