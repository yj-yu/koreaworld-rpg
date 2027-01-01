// Memory stream with retrieval and reflection (Park et al. 2023, "Generative Agents").
//
// Each observation has a time (hours since start), text, kind, the people involved and an importance 1 to 10.
// retrieve() scores memories by recency (exponential decay per hour), importance and relevance to a query and
// returns the top k, as in the paper (all three normalised to 0..1 and summed with weights).
// Relevance defaults to token overlap (Jaccard), which is deterministic and needs no model; pass opts.embed
// (text -> Float32Array) to use embeddings instead (cosine similarity).
// reflect() runs when the importance of new memories passes a threshold (150 in the paper): it asks for a few
// high level insights with pointers to evidence memories. The rule version counts who and what recurs.
// 받침에 맞는 조사: jo('민수', '와', '과') -> '민수와'
export const jo = (w, a, b) => { const c = String(w).charCodeAt(String(w).length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? b : a); };
const KIND = { chat: '대화', news: '소식', media: '뉴스', meet: '만남' };
const tok = s => new Set((typeof s === 'string' ? s : (typeof s === 'number' && Number.isFinite(s) ? String(s) : '')).toLowerCase().split(/[^0-9a-z가-힣]+/).filter(w => w.length > 1));
const cos = (a, b) => { let d = 0, x = 0, y = 0; for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; x += a[i] * a[i]; y += b[i] * b[i]; } return d / (Math.sqrt(x * y) || 1); };

export class MemoryStream {
  constructor(owner, o = {}) {
    this.owner = owner; this.items = []; this.nextId = 0; this.decay = o.decay ?? 0.995; this.w = o.weights || [1, 1, 1];
    this.threshold = o.reflectThreshold ?? 150; this.acc = 0; this.embed = o.embed || null; this.reflections = 0;
  }
  add(t, text, kind = 'obs', who = [], importance = 3, evidence = null) {
    const m = { id: this.nextId++, t, text, kind, who, importance, evidence, last: t, tok: tok(text), vec: this.embed ? this.embed(text) : null };
    this.items.push(m); if (kind !== 'reflection' && kind !== 'reflection_l2' && kind !== 'belief') this.acc += importance; return m;
  }
  retrieve(query, now, k = 5) {
    if (!this.items.length) return [];
    const q = tok(query), qv = this.embed ? this.embed(query) : null, n = this.items.length;
    const rec = new Float64Array(n), imp = new Float64Array(n), rel = new Float64Array(n);
    this.items.forEach((m, i) => {
      rec[i] = this.decay ** Math.max(0, now - m.last); imp[i] = m.importance / 10;
      if (qv) rel[i] = cos(qv, m.vec); else { let s = 0; for (const w of q) if (m.tok.has(w)) s++; rel[i] = s / ((q.size + m.tok.size - s) || 1); }
    });
    const norm = a => { let lo = Infinity, hi = -Infinity; for (const v of a) { lo = Math.min(lo, v); hi = Math.max(hi, v); } return a.map(v => (hi > lo ? (v - lo) / (hi - lo) : 0.5)); };
    const R = norm(rec), I = norm(imp), L = norm(rel), sc = this.items.map((m, i) => [this.w[0] * R[i] + this.w[1] * I[i] + this.w[2] * L[i], i]);
    sc.sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    const out = sc.slice(0, k).map(([, i]) => this.items[i]); for (const m of out) m.last = now; return out;
  }
  due() { return this.acc >= this.threshold; }
  async reflect(now, brain, name = '') {
    this.acc = 0; this.reflections++;
    const recent = this.items.filter(m => m.kind !== 'reflection' && m.kind !== 'reflection_l2' && m.kind !== 'belief').slice(-100);
    const fb = () => {
      const byWho = new Map(), byKind = new Map();
      for (const m of recent) { for (const w of m.who) byWho.set(w, (byWho.get(w) || 0) + 1); byKind.set(m.kind, (byKind.get(m.kind) || 0) + 1); }
      const ins = [];
      const top = [...byWho].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))).slice(0, 2);
      for (const [w, c] of top) ins.push({ text: `${jo(w, '와', '과')} 자주 시간을 보낸다 (${c}번)`, evidence: recent.filter(m => m.who.includes(w)).slice(-3).map(m => m.id) });
      const k = [...byKind].filter(([x]) => KIND[x]).sort((a, b) => b[1] - a[1])[0]; if (k) ins.push({ text: `요즘 ${jo(KIND[k[0]], '가', '이')} 많았다`, evidence: recent.filter(m => m.kind === k[0]).slice(-3).map(m => m.id) });
      const neg = recent.filter(m => /어색|다퉜|crisis|힘들/.test(m.text)); if (neg.length >= 2) ins.push({ text: '요즘 사람 사이에 마음이 쓰인다', evidence: neg.slice(-3).map(m => m.id) });
      return { insights: ins };
    };
    const out = await brain.ask('reflect', `${this.owner}:${this.reflections}`, [
      { role: 'system', content: 'Given numbered memories of a person, write up to 3 high level insights in Korean with evidence ids. JSON {"insights":[{"text":"","evidence":[ids]}]}' },
      { role: 'user', content: `${name}\n` + recent.map(m => `${m.id}. ${m.text}`).join('\n') },
    ], fb, j => Array.isArray(j.insights));
    return out.insights.slice(0, 3).map(x => this.add(now, String(x.text).slice(0, 200), 'reflection', [], 7, (x.evidence || []).filter(Number.isInteger)));
  }
}
