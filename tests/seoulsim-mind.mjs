#!/usr/bin/env node
// Mind layer service: promotion with bounded memory, reflection, thoughts, dialogue memory, pooled model calls, HTTP API.
import assert from 'node:assert/strict';
import { MindService, PooledBrain, serve } from '../research/seoulsim/society/mind-service.mjs';
import { LLMBrain } from '../research/seoulsim/society/llm.mjs';
import { bench, LatencyBrain } from '../research/seoulsim/mind-bench.mjs';
import { hasAiPunct } from '../scripts/lib/ai-punct.mjs';

const t0 = Date.now();
// deterministic with the rule brain
const run = async () => { const m = new MindService({ hot: 50 }); for (let k = 0; k < 30; k++) m.observe('sim:' + (k % 7), k, `sim:${(k + 1) % 7}와 길에서 마주쳐 인사했다`, 'meet', ['sim:' + ((k + 1) % 7)], 9); return [m, await m.tick(5, ['sim:0', 'sim:1', 'sim:2'])]; };
const [A, a] = await run(), [, b] = await run();
assert.deepEqual(a, b, 'rule brain thoughts are deterministic');
assert.ok(Object.values(a).every(x => x.thought && !hasAiPunct(x.thought)));
assert.ok(A.hot.get('sim:0').mem.reflections >= 1, 'enough happened, so the mind reflected');
// bounded hot set, cold summary comes back on promotion
const M = new MindService({ hot: 3 });
M.observe('p1', 1, '시장에서 오랜 친구를 만나 반가웠다', 'meet', ['친구'], 8);
for (const id of ['p2', 'p3', 'p4', 'p5']) M.mind(id);
assert.equal(M.hot.size, 3); assert.ok(M.cold.has('p1'), 'demoted to the cold store');
assert.ok(M.mind('p1').mem.items.some(x => x.text.includes('오랜 친구')), 'memories survive demotion');
// dialogue remembers the player
const c1 = await M.chat('p9', 10, '안녕하세요'), c2 = await M.chat('p9', 11, '또 왔어요');
assert.equal(c1.knows, false); assert.equal(c2.knows, true); assert.ok(!hasAiPunct(c1.reply + c2.reply));
// pooled calls: concurrency bound, cache
const P = new PooledBrain(new LatencyBrain(20), { concurrency: 8 }), fb = () => ({ thought: 'x' });
await Promise.all(Array.from({ length: 40 }, (_, i) => P.ask('thought', 'k' + (i % 30), [], fb)));
assert.equal(P.maxInflight, 8, 'never more than the concurrency limit in flight');
await P.ask('thought', 'k1', [], fb); assert.ok(P.hits >= 1, 'cache hit');
// an OpenAI compatible GPU server: valid reply used and cleaned, broken reply falls back
const dash = String.fromCharCode(0x2014);
const fake = async (url, init) => { const m = JSON.parse(init.body).messages; const bad = m[1].content.includes('broken'); return { json: async () => ({ choices: [{ message: { content: bad ? 'not json' : JSON.stringify({ thought: '비 오기 전에 들어가야지' + dash + '우산이 없네' }) } }] }) }; };
const L = new MindService({ brain: new LLMBrain({ fetchFn: fake }) });
const s1 = await L.tick(1, ['x1'], { x1: { name: '김민준', activity: 'out' } }), s2 = await L.tick(1, ['x2'], { x2: { name: 'broken', activity: 'home' } });
assert.equal(s1.x1.thought, '비 오기 전에 들어가야지,우산이 없네'); assert.ok(s2.x2.thought && L.brain.failures >= 1, 'fallback on a broken reply');
// HTTP API
const srv = await serve(new MindService(), 0), base = 'http://127.0.0.1:' + srv.address().port;
const post = (p, o) => fetch(base + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) }).then(r => r.json());
await post('/observe', { id: 'h1', t: 1, text: '버스를 놓쳤다', importance: 5 });
const tk = await post('/tick', { t: 2, ids: ['h1', 'h2'], profiles: { h2: { activity: 'work' } } });
assert.ok(tk.h1.thought && tk.h2.thought);
assert.ok((await (await fetch(base + '/snapshot?ids=h1')).json()).h1.memories >= 1);
assert.ok((await (await fetch(base + '/stats')).json()).hot === 2);
srv.close();
// scale: a million people, only those near players are promoted, memory stays bounded
const B = await bench({ population: 1e6, players: 60, view: 30, hours: 4, hot: 2000 });
assert.ok(B.hot <= 2000 && B.thoughts > 4000 && B.promotions > B.hot, 'bounded hot set at scale');
console.log(`seoulsim-mind ok (${Date.now() - t0} ms, ${B.thoughtsPerSec} thoughts/s with the rule brain)`);
