// Mind layer service: memory, reflection, thoughts and dialogue for the people players are near, on top of a
// population of millions whose movement runs elsewhere (research/nationsim on the GPU, or SeoulSim / npc-sim).
// This is level L1 promotion and L3 dialogue memory of docs/research/NATION-SIM-GPU.md.
//
// Cost model (OASIS, AgentSociety): LLM cost scales with the active set, not the population. So:
//   - every person has a stable id; a profile is derived on demand from the id (or passed in), nothing is stored
//     for the millions who are never promoted
//   - a person is promoted when a client reports them on screen (or a player talks to them); a promoted mind holds a
//     MemoryStream (society/memory.mjs: recency, importance, relevance, reflection)
//   - at most `hot` minds stay in memory (LRU); demoted minds are folded to a short summary (top memories and
//     reflections) in a bounded cold store, and come back with that summary when promoted again
//   - every tick, each active mind may reflect (when enough has happened) and forms one short thought about what it
//     is doing; all model calls go through PooledBrain: bounded concurrency so an OpenAI compatible GPU server
//     (vLLM, SGLang) batches them, a response cache, and the rule fallback on any failure
// With the rule brain everything is deterministic and needs no network.
//
//   node research/seoulsim/society/mind-service.mjs --port 8787 [--brain llm --endpoint http://gpu:8000/v1 --model ...]
//   API (JSON, CORS open, no secrets): POST /observe {id, t, text, kind?, who?, importance?, profile?}
//        POST /tick {t, ids, profiles?}   POST /chat {id, t, text, profile?}   GET /snapshot?ids=a,b   GET /stats
import { pathToFileURL } from 'node:url';
import http from 'node:http';
import fs from 'node:fs';
import { MemoryStream } from './memory.mjs';
import { RuleBrain, brainFrom } from './llm.mjs';

const h32 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const pick = (arr, h) => arr[h % arr.length];
// en dash, em dash, middle dot (built from char codes so this file stays clean for the repo punctuation check)
const AI_P = new RegExp('[' + String.fromCharCode(0x2013, 0x2014, 0xb7) + ']', 'g');

// Bounded concurrency + cache around any brain. Concurrency is what lets a GPU server batch: many requests in
// flight at once, never an unbounded burst.
export class PooledBrain {
  constructor(inner = new RuleBrain(), o = {}) {
    this.inner = inner; this.name = 'pooled:' + inner.name; this.limit = o.concurrency ?? 64; this.cacheMax = o.cache ?? 50000;
    this.q = []; this.inflight = 0; this.maxInflight = 0; this.cache = new Map(); this.calls = 0; this.hits = 0;
  }
  ask(kind, key, messages, fallback, check) {
    const ck = kind + '|' + key;
    if (this.cache.has(ck)) { this.hits++; return Promise.resolve(this.cache.get(ck)); }
    return new Promise(res => { this.q.push([kind, key, messages, fallback, check, ck, res]); this.pump(); });
  }
  pump() {
    while (this.inflight < this.limit && this.q.length) {
      const [kind, key, messages, fallback, check, ck, res] = this.q.shift();
      this.inflight++; this.maxInflight = Math.max(this.maxInflight, this.inflight); this.calls++;
      Promise.resolve(this.inner.ask(kind, key, messages, fallback, check)).catch(() => fallback()).then(out => {
        this.inflight--; this.cache.set(ck, out); if (this.cache.size > this.cacheMax) this.cache.delete(this.cache.keys().next().value);
        res(out); this.pump();
      });
    }
  }
  get failures() { return this.inner.failures || 0; }
}

// Thought templates for the rule fallback, by activity
const TH = {
  home: ['오늘은 일찍 쉬어야지', '저녁 뭐 먹지', '내일 일정을 다시 봐야겠다'],
  work: ['이 일만 끝내면 한숨 돌리겠다', '점심 메뉴가 벌써 궁금하다', '회의 전에 자료를 한 번 더 보자'],
  school: ['오늘 숙제가 많네', '쉬는 시간이 기다려진다'],
  transit: ['차가 오늘따라 막히네', '내릴 역을 지나치면 안 되지'],
  out: ['날씨가 괜찮아서 걷기 좋다', '이 근처에 새 가게가 생겼네'],
};
const ACTS = Object.keys(TH);

export class MindService {
  constructor(o = {}) {
    this.brain = o.brain instanceof PooledBrain ? o.brain : new PooledBrain(o.brain || new RuleBrain(), o.pool || {});
    this.hotMax = o.hot ?? 20000; this.coldMax = o.cold ?? 500000; this.profileOf = o.profileOf || (id => defaultProfile(id));
    this.hot = new Map(); this.cold = new Map(); this.promotions = 0; this.demotions = 0; this.ticks = 0; this.thoughts = 0;
  }
  // promote (or touch) a mind; profile from the caller, the cold summary, or derived from the id
  mind(id, profile) {
    let m = this.hot.get(id);
    if (m) { this.hot.delete(id); this.hot.set(id, m); if (profile) m.p = { ...m.p, ...profile }; return m; }
    const p = { ...this.profileOf(id), ...(profile || {}) };
    m = { id, p, mem: new MemoryStream(id, { reflectThreshold: 40 }), thought: '', mood: 0, last: -1 };
    const c = this.cold.get(id);
    if (c) { this.cold.delete(id); m.mood = c.mood; for (const x of c.mem) m.mem.add(x[0], x[1], x[2], x[3] || [], x[4]); m.mem.acc = 0; }
    this.hot.set(id, m); this.promotions++;
    while (this.hot.size > this.hotMax) this.demote(this.hot.keys().next().value);
    return m;
  }
  demote(id) {
    const m = this.hot.get(id); if (!m) return; this.hot.delete(id); this.demotions++;
    const keep = m.mem.items.slice().sort((a, b) => b.importance - a.importance || b.t - a.t).slice(0, 12).map(x => [x.t, x.text, x.kind, x.who, x.importance]);
    this.cold.set(id, { mood: m.mood, mem: keep });
    while (this.cold.size > this.coldMax) this.cold.delete(this.cold.keys().next().value);
  }
  observe(id, t, text, kind = 'obs', who = [], importance = 3, profile) {
    const m = this.mind(id, profile); m.mem.add(t, String(text).slice(0, 200), kind, who, importance);
    m.mood = Math.max(-1, Math.min(1, m.mood * 0.9 + (/좋|반갑|고마|즐거/.test(text) ? 0.2 : /힘들|싸|화나|막혀/.test(text) ? -0.2 : 0)));
    return m;
  }
  // one tick for the active set: reflection when due, then one thought each (all model calls pooled)
  async tick(t, ids, profiles = {}) {
    this.ticks++;
    const ms = ids.map(id => this.mind(id, profiles[id]));
    await Promise.all(ms.map(async m => {
      if (m.mem.due()) await m.mem.reflect(t, this.brain, m.p.name);
      const act = m.p.activity && TH[m.p.activity] ? m.p.activity : pick(ACTS, h32(m.id + ':' + Math.floor(t)));
      const top = m.mem.retrieve(act + ' ' + (m.p.place || ''), t, 3), hb = h32(m.id + ':' + Math.floor(t));
      const fb = () => ({ thought: top[0] && top[0].importance >= 5 && hb % 3 === 0 ? `${top[0].text.slice(0, 40)}${top[0].kind === 'reflection' ? '' : '... 생각나네'}` : pick(TH[act], hb) });
      const out = await this.brain.ask('thought', `${m.id}:${Math.floor(t)}`, [
        { role: 'system', content: 'You are a Korean city resident. Given your profile, what you are doing and memories, write one short inner thought in casual Korean (max 30 characters). Use commas, never dashes. JSON {"thought":""}' },
        { role: 'user', content: `${m.p.name || ''}, ${m.p.age || ''}세 ${m.p.job || ''}. 지금 ${act} ${m.p.place || ''}. 기억: ${top.map(x => x.text).join(' / ')}` },
      ], fb, j => typeof j.thought === 'string' && j.thought.length > 0 && j.thought.length <= 60);
      m.thought = String(out.thought).replace(AI_P, ','); m.last = t; this.thoughts++;
    }));
    return this.snapshot(ids);
  }
  // L3: a player talks to this person; the reply draws on retrieved memories, and both lines become memories
  async chat(id, t, text, profile) {
    const m = this.mind(id, profile), top = m.mem.retrieve(text, t, 4), hb = h32(id + ':' + text);
    m.mem.add(t, `플레이어가 "${String(text).slice(0, 80)}"라고 말했다`, 'chat', ['player'], 5);
    const knows = m.mem.items.some(x => x.who.includes('player') && x.t < t);
    const fb = () => ({ reply: knows ? pick(['또 만났네요. 지난번 얘기 기억해요.', '어, 반가워요. 요즘 어떻게 지내요?'], hb) : pick(['안녕하세요. 이 동네 처음이세요?', '네, 무슨 일이세요?'], hb) });
    const out = await this.brain.ask('chat', `${id}:${t}:${h32(text)}`, [
      { role: 'system', content: `You are ${m.p.name || 'a resident'}, ${m.p.age || ''} year old ${m.p.job || ''} in Korea. Reply in natural polite Korean in one or two sentences, consistent with your memories. Use commas, never dashes. JSON {"reply":""}` },
      { role: 'user', content: `기억: ${top.map(x => x.text).join(' / ') || '없음'}\n플레이어: ${text}` },
    ], fb, j => typeof j.reply === 'string' && j.reply.length > 0);
    const reply = String(out.reply).replace(AI_P, ',');
    m.mem.add(t, `플레이어에게 "${reply.slice(0, 80)}"라고 답했다`, 'chat', ['player'], 4);
    return { reply, knows, memories: top.map(x => x.text) };
  }
  snapshot(ids) { const o = {}; for (const id of ids) { const m = this.hot.get(id); if (m) o[id] = { thought: m.thought, mood: +m.mood.toFixed(2), memories: m.mem.items.length, reflections: m.mem.reflections }; } return o; }
  stats() { return { hot: this.hot.size, cold: this.cold.size, promotions: this.promotions, demotions: this.demotions, ticks: this.ticks, thoughts: this.thoughts, brain: this.brain.name, calls: this.brain.calls, cacheHits: this.brain.hits, maxInflight: this.brain.maxInflight, failures: this.brain.failures, heapMB: Math.round(process.memoryUsage().heapUsed / 1048576) }; }
  save(file) { for (const id of [...this.hot.keys()]) this.demote(id); fs.writeFileSync(file, [...this.cold].map(([id, c]) => JSON.stringify([id, c])).join('\n') + '\n'); }
  load(file) { for (const l of fs.readFileSync(file, 'utf8').split('\n')) if (l) { const [id, c] = JSON.parse(l); this.cold.set(id, c); } }
}

// Profile derived only from the id (deterministic), for ids the caller never described
const SUR = '김이박최정강조윤장임', GIV = ['민준', '서연', '도윤', '지우', '하준', '서윤', '은우', '지민', '현우', '수아'], JOBS = ['회사원', '자영업', '학생', '은퇴', '간호사', '배달 기사', '교사'];
export function defaultProfile(id) { const h = h32(String(id)); return { name: SUR[h % 10] + GIV[(h >>> 4) % 10], age: 18 + (h >>> 8) % 62, job: pick(JOBS, h >>> 12), estimated: true }; }

// Minimal HTTP API around a MindService (no dependencies)
export function serve(ms, port = 8787) {
  const body = req => new Promise(r => { let s = ''; req.on('data', d => { s += d; if (s.length > 1e6) req.destroy(); }); req.on('end', () => { try { r(JSON.parse(s || '{}')); } catch { r({}); } }); });
  const srv = http.createServer(async (req, res) => {
    const send = (code, o) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' }); res.end(JSON.stringify(o)); };
    try {
      const u = new URL(req.url, 'http://x');
      if (req.method === 'OPTIONS') return send(204, {});
      if (req.method === 'GET' && u.pathname === '/stats') return send(200, ms.stats());
      if (req.method === 'GET' && u.pathname === '/snapshot') return send(200, ms.snapshot((u.searchParams.get('ids') || '').split(',').filter(Boolean).slice(0, 500)));
      if (req.method === 'POST') {
        const b = await body(req);
        if (u.pathname === '/observe' && b.id) { ms.observe(String(b.id), +b.t || 0, b.text || '', b.kind, b.who || [], b.importance ?? 3, b.profile); return send(200, { ok: true }); }
        if (u.pathname === '/tick' && Array.isArray(b.ids)) return send(200, await ms.tick(+b.t || 0, b.ids.map(String).slice(0, 2000), b.profiles || {}));
        if (u.pathname === '/chat' && b.id) return send(200, await ms.chat(String(b.id), +b.t || 0, String(b.text || '').slice(0, 300), b.profile));
      }
      send(404, { error: 'not found' });
    } catch (e) { send(500, { error: 'failed' }); }
  });
  return new Promise(r => srv.listen(port, () => r(srv)));
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : d; };
  const brain = brainFrom({ brain: arg('--brain', 'rule'), endpoint: arg('--endpoint'), model: arg('--model'), kinds: arg('--kinds')?.split(','), record: arg('--record'), replay: arg('--replay') });
  const ms = new MindService({ brain: new PooledBrain(brain, { concurrency: +arg('--concurrency', 64) }), hot: +arg('--hot', 20000) });
  if (arg('--load')) ms.load(arg('--load'));
  const srv = await serve(ms, +arg('--port', 8787));
  console.log(`mind service on :${srv.address().port} (${ms.brain.name})`);
}
