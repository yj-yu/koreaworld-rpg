// Survey response emulation and evaluation (Argyle et al. 2023 "silicon samples"; Park et al. 2024 1,000 people).
// An instrument is a list of 5 point items. The rule respondent maps the agent's latent state (traits, opinions,
// recent memories) to an answer with a little response noise, so asking twice gives a test retest baseline.
// An LLM respondent answers in character from the agent's grounding document and retrieved memories.
// normalizedAccuracy() follows the 1,000 people paper: agreement between simulated and real answers divided
// by the real person's own two week test retest agreement. Real answers are not in this repository; the hook
// takes them from a file when a study collects them (opts.truth), otherwise only self consistency is reported.
import { TOPICS } from './diffusion.mjs';

export const instrumentFor = (topics = TOPICS) => [
  { id: 'bfi_e', text: '나는 사람들과 어울리기를 좋아한다', f: s => s.a.traits.extraversion * 2 - 1 },
  { id: 'bfi_a', text: '나는 남을 잘 믿고 배려한다', f: s => s.a.traits.agreeableness * 2 - 1 },
  { id: 'bfi_c', text: '나는 일을 꼼꼼하게 끝낸다', f: s => s.a.traits.conscientiousness * 2 - 1 },
  { id: 'bfi_n', text: '나는 쉽게 걱정하고 불안해진다', f: s => s.a.traits.neuroticism * 2 - 1 },
  { id: 'bfi_o', text: '나는 새로운 경험을 좋아한다', f: s => s.a.traits.openness * 2 - 1 },
  { id: 'trust', text: '우리 동네 사람들은 믿을 만하다', f: s => (s.a.traits.agreeableness - s.a.traits.neuroticism) + Math.min(0.4, s.mem.items.filter(m => m.kind === 'chat').length * 0.02) },
  { id: 'lonely', text: '요즘 외롭다고 느낀다', f: s => 0.6 - s.a.traits.extraversion - Math.min(0.6, s.mem.items.filter(m => m.kind === 'chat').length * 0.03) },
  ...topics.map((tp, k) => ({ id: 'op_' + tp.id, text: `${tp.label}에 찬성한다`, f: s => s.op[k] })),
];
export const INSTRUMENT = instrumentFor(TOPICS);
const toLikert = x => Math.max(1, Math.min(5, Math.round(3 + 2 * Math.max(-1, Math.min(1, x)))));

export async function ask(s, instrument, brain, ctx) {
  const out = {};
  for (const it of instrument) {
    const noise = (ctx.rng() - 0.5) * (ctx.noise ?? 0.5), fb = () => ({ answer: toLikert(it.f(s) + noise) });
    const r = await brain.ask('survey', `${ctx.key}:${s.id}:${it.id}`, [
      { role: 'system', content: 'You are the person described below answering a survey. Reply JSON {"answer": 1-5} where 1 strongly disagree and 5 strongly agree.' },
      { role: 'user', content: `${s.doc}\n최근 기억: ${s.mem.retrieve(it.text, ctx.t, 3).map(m => m.text).join(' / ')}\n문항: ${it.text}` },
    ], fb, j => Number.isInteger(j.answer) && j.answer >= 1 && j.answer <= 5);
    out[it.id] = r.answer;
  }
  return out;
}

const agree = (a, b, ids) => ids.reduce((n, k) => n + (a[k] === b[k] ? 1 : 0), 0) / (ids.length || 1);
export function normalizedAccuracy(sim, truth, retest) { const ids = Object.keys(truth); const acc = agree(sim, truth, ids), self = agree(retest, truth, ids); return { accuracy: +acc.toFixed(4), selfConsistency: +self.toFixed(4), normalized: self ? +(acc / self).toFixed(4) : null }; }
export function testRetest(w1, w2) { const ids = Object.keys(w1[0] || {}); let s = 0; for (let i = 0; i < w1.length; i++) s += agree(w1[i], w2[i], ids); return +(s / (w1.length || 1)).toFixed(4); }
export function distribution(waves, id) { const c = [0, 0, 0, 0, 0]; for (const w of waves) c[w[id] - 1]++; const n = waves.length || 1; return c.map(x => +(x / n).toFixed(4)); }
// total variation distance between two answer distributions (for comparing with a real survey's marginals)
export const tvd = (p, q) => +(p.reduce((a, x, i) => a + Math.abs(x - (q[i] || 0)), 0) / 2).toFixed(4);
