// Opinions and information spread over the encounter network.
//
// Opinions: each topic is a value in [-1, 1]. Encounters update both sides with the bounded confidence model
// (Deffuant et al. 2000): if |x_a - x_b| < eps they move toward each other by mu (scaled by agreeableness;
// stubborn people move less). An optional media source with a fixed bias reaches people who use media and
// pulls them the same way if they are within eps (the biased news agent of the Silicon Society Cookbook,
// Bueck-Kaeffer et al. 2026). LLM brains may replace the update with stances stated in the dialogue.
// Information: discrete news items spread by telling (independent cascade, Kempe et al. 2003) inside dialogues.
// Initial opinions come from simple assumed age and trait gradients plus noise: they are placeholders flagged
// estimated, to be replaced by survey based priors (for example Korean General Social Survey items).
export const TOPICS = [
  { id: 'redevelop', label: '재개발과 재건축 확대', age: -0.012, open: -0.6 },
  { id: 'bike', label: '자전거 도로 확대', age: -0.015, open: 0.8 },
  { id: 'remote', label: '재택근무 확대', age: -0.02, open: 0.5 },
];
export const NEWS = [
  { id: 'festival', text: '이번 주말 동네 축제가 열린다' },
  { id: 'construction', text: '지하철역 앞 공사로 버스 정류장이 옮겨졌다' },
  { id: 'sale', text: '시장에서 김장 재료를 싸게 판다' },
];
const cl = x => Math.max(-1, Math.min(1, x));

export function initialOpinion(a, topic, r) { return +cl(topic.age * (a.age - 45) + topic.open * (a.traits.openness - 0.5) + (r() - 0.5) * 0.8).toFixed(4); }

export function deffuant(xa, xb, ta, tb, o = {}) {
  const eps = o.eps ?? 0.5, mu = o.mu ?? 0.3; if (Math.abs(xa - xb) >= eps) return [xa, xb, false];
  const ma = mu * (0.5 + ta.agreeableness) * (1 - 0.5 * ta.conscientiousness), mb = mu * (0.5 + tb.agreeableness) * (1 - 0.5 * tb.conscientiousness);
  return [cl(xa + ma * (xb - xa)), cl(xb + mb * (xa - xb)), true];
}

export function mediaPull(x, bias, ta, o = {}) { const eps = o.eps ?? 0.5, mu = (o.muMedia ?? 0.1) * (1 - 0.5 * ta.conscientiousness); return Math.abs(x - bias) < eps ? cl(x + mu * (bias - x)) : x; }

export function opinionStats(xs, edges) {
  const n = xs.length, m = xs.reduce((a, b) => a + b, 0) / (n || 1), v = xs.reduce((a, b) => a + (b - m) ** 2, 0) / (n || 1);
  const sd = Math.sqrt(v), sk = n && sd ? xs.reduce((a, b) => a + ((b - m) / sd) ** 3, 0) / n : 0, ku = n && sd ? xs.reduce((a, b) => a + ((b - m) / sd) ** 4, 0) / n : 3;
  const bc = (sk * sk + 1) / (ku || 1); // bimodality coefficient (> 0.555 suggests two camps)
  // opinion clusters: groups of sorted values with gaps < 0.1
  const s = [...xs].sort((a, b) => a - b); let clusters = s.length ? 1 : 0; for (let i = 1; i < s.length; i++) if (s[i] - s[i - 1] > 0.1) clusters++;
  // network assortativity of opinion: Pearson correlation across encounter edges
  let r = null; if (edges?.length > 2) { const A = edges.map(e => xs[e[0]]), B = edges.map(e => xs[e[1]]), X = [...A, ...B], Y = [...B, ...A], mx = X.reduce((p, q) => p + q, 0) / X.length; let c = 0, d = 0; for (let i = 0; i < X.length; i++) { c += (X[i] - mx) * (Y[i] - mx); d += (X[i] - mx) ** 2; } r = d ? +(c / d).toFixed(4) : null; }
  return { mean: +m.toFixed(4), sd: +sd.toFixed(4), bimodality: +bc.toFixed(4), clusters, extremeShare: +(xs.filter(x => Math.abs(x) > 0.7).length / (n || 1)).toFixed(4), assortativity: r };
}
