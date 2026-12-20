#!/usr/bin/env node
// Mind layer scale benchmark (society/mind-service.mjs): a population of millions where only the people near players
// are promoted. Each game hour every player sees about `view` people (ids drawn near the player's place in the id
// space, so the same street gives the same people), some of them meet (memories), and every visible person forms one
// thought. The brain is the rule brain, or a fake GPU server with a fixed latency to measure what pooling buys.
//   node research/seoulsim/mind-bench.mjs [--population 5000000] [--players 300] [--view 30] [--hours 24] [--latency 0]
//        [--concurrency 256] [--hot 20000]
import { pathToFileURL } from 'node:url';
import { MindService, PooledBrain } from './society/mind-service.mjs';
import { RuleBrain } from './society/llm.mjs';
import { rngFor } from './engine.mjs';

// stands in for an OpenAI compatible GPU server: answers after `ms`, like a batched vLLM step
export class LatencyBrain {
  constructor(ms) { this.name = 'latency' + ms; this.ms = ms; this.failures = 0; }
  ask(kind, key, messages, fallback) { return new Promise(r => setTimeout(() => r(fallback()), this.ms)); }
}

export async function bench(o = {}) {
  const N = o.population ?? 5e6, players = o.players ?? 300, view = o.view ?? 30, hours = o.hours ?? 24, lat = o.latency ?? 0;
  const inner = lat ? new LatencyBrain(lat) : new RuleBrain();
  const ms = new MindService({ brain: new PooledBrain(inner, { concurrency: o.concurrency ?? 256 }), hot: o.hot ?? 20000 });
  const r = rngFor(o.seed ?? 1, 'mind-bench'), pos = Array.from({ length: players }, () => Math.floor(r() * N)), rows = [];
  const t0 = Date.now();
  for (let h = 0; h < hours; h++) {
    const t1 = Date.now(), ids = new Set(), chats = [];
    for (let p = 0; p < players; p++) {
      if (r() < 0.3) pos[p] = Math.floor(r() * N); else pos[p] = (pos[p] + Math.floor((r() - 0.5) * 400) + N) % N; // move along or teleport
      const seen = []; for (let k = 0; k < view; k++) { const id = 'sim:' + ((pos[p] + Math.floor(r() * 200)) % N); ids.add(id); seen.push(id); }
      for (let k = 0; k + 1 < seen.length; k += 6) { ms.observe(seen[k], h, `${seen[k + 1]}와 길에서 마주쳐 인사했다`, 'meet', [seen[k + 1]], 3); ms.observe(seen[k + 1], h, `${seen[k]}와 길에서 마주쳐 인사했다`, 'meet', [seen[k]], 3); }
      if (p % 10 === 0) chats.push(ms.chat(seen[0], h, '안녕하세요, 이 근처에 맛집 있어요?'));
    }
    await Promise.all([...chats, ms.tick(h, [...ids])]);
    rows.push({ hour: h, active: ids.size, ms: Date.now() - t1 });
  }
  const wall = Date.now() - t0, st = ms.stats(), thoughts = st.thoughts;
  return { population: N, players, view, hours, latencyMs: lat, wallMs: wall, thoughtsPerSec: Math.round(thoughts / (wall / 1000)), meanActivePerHour: Math.round(rows.reduce((a, x) => a + x.active, 0) / hours), msPerHour: Math.round(wall / hours), ...st };
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) {
  const argv = process.argv.slice(2), arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 ? +argv[i + 1] : d; };
  console.log(JSON.stringify(await bench({ population: arg('--population', 5e6), players: arg('--players', 300), view: arg('--view', 30), hours: arg('--hours', 24), latency: arg('--latency', 0), concurrency: arg('--concurrency', 256), hot: arg('--hot', 20000) }), null, 1));
}
