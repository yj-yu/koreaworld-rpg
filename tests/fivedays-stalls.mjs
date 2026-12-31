// Five-day markets, the shapes: every kind of stall in every month and state is sound, small enough, open to the lane, and a whole market fits the shared mesh
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { dayOf } from '../public/fivedays/calendar.js';
import { offers } from '../public/fivedays/shop.js';
import { goodsOf } from '../public/fivedays/goods.js';
import { BEHIND, KINDS } from '../public/fivedays/kinds.js';
import { createMarkets, wake } from '../public/fivedays/markets.js';
import { SHAPES } from '../public/fivedays/stalls/index.js';
import * as theme from '../public/fivedays/theme.js';
import { CAP, LOW } from '../public/nature/kit.js';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

/** Leaves are drawn from both sides with a normal that points up: they are left out where the winding is looked at */
function withoutBlades(g) {
  const keep = [];
  for (let i = 0; i < g.n / 3; i++) if ([0, 4, 8].some(k => g.v[i * 12 + k] || g.v[i * 12 + k + 1] !== 127)) keep.push(i);
  return { p: Float32Array.from(keep.flatMap(i => [...g.p.subarray(i * 9, i * 9 + 9)])), v: Int8Array.from(keep.flatMap(i => [...g.v.subarray(i * 12, i * 12 + 12)])) };
}

const env = await testEnv();
assert.deepEqual(Object.keys(SHAPES).sort(), Object.keys(KINDS).sort(), 'every kind has a shape');

const [x, z] = env.xz(36.6, 126.66);
const market = { no: 0, name: '홍성전통시장', days: [1, 6], sido: '충남', county: '홍성군', town: '홍성읍', x, z, now: null };
const pitch = { no: 0, x, z, yaw: .7 };
const worst = { far: [0], near: [0] };
let n = 0;
for (const kind of Object.keys(KINDS)) {
  for (let month = 1; month <= 12; month++) {
    if (!goodsOf(kind, month).length) continue;
    market.now = dayOf(Date.UTC(2026, month - 1, 6, 1));
    const seed = month * 7919 + kind.length;
    for (const [phase, goods] of [['open', 2], ['open', 1], ...(month === 1 ? [['unload', 0], ['frame', 0], ['pack', 0]] : [])]) {
      const site = { k: `${kind} ${month} ${phase}${goods}`, x, z, r: 1.6, pitch, market, trader: { no: 0, kind, seed }, state: { phase, goods } };
      const built = checkSite(theme, site, env, { far: 150, near: 1250, high: 3, deep: .8 });
      n++;
      for (const [i, part] of ['far', 'near'].entries()) {
        assert(outward(withoutBlades(built.shapes[i])) === 1, `${site.k}: a face is wound the wrong way`);
        if (built.tris[i] > worst[part][0]) worst[part] = [built.tris[i], site.k];
      }
      assert(built.tris[0] > 0, `${site.k} shows nothing from the road`);
      if (phase === 'open') {
        if (kind === 'soup') {
          const first = offers(site.trader, market, month)[0];
          assert(built.texts.some(([name]) => name === first.name), 'the board must match the first dish');
        }
        // the seller has a place behind the counter: nothing solid where he stands
        const [a0, b0] = KINDS[kind].stand || BEHIND;
        const [sx, sz] = [x + Math.cos(.7) * a0 + Math.sin(.7) * b0, z - Math.sin(.7) * a0 + Math.cos(.7) * b0];
        for (const [a, b, r] of built.solids) assert(Math.hypot(a - sx, b - sz) > r + .02, `${site.k}: something solid where the trader stands`);
      }
      for (const [words] of built.texts) assert(words.length <= 10, `${words} is too long for its card`);
    }
  }
}

// ---- whole markets on a market day ----

const file = f => JSON.parse(fs.readFileSync(new URL('../public/data/country/' + f, import.meta.url)));
const markets = createMarkets(file('fivedays.json'), async () => file('fivedays-pitches.json'));
markets.near(0, 0, 9e5);
await new Promise(r => setTimeout(r, 20));
const noon = date => Date.UTC(2026, 9, date, 1.5);
let most = [0];
for (const m of markets.list.filter((_, i) => i % 9 === 0 || markets.list[i].name === '홍성전통시장')) {
  wake(m, noon(20 + m.days[0] % 10), '');
  assert(m.traders.length >= 5, `${m.name}: ${m.traders.length} traders`);
  let far = 0;
  m.traders.forEach((trader, i) => {
    if (m.states[i]) far += buildSite(theme, { k: 't', x: 0, z: 0, pitch: m.pitches[trader.no], market: m, trader, state: m.states[i] }, env).tris[0];
  });
  if (far > most[0]) most = [far, m.name, m.traders.length];
}
assert(most[0] * 3 < CAP * .55, `the far parts of ${most[1]} leave no room for the near ones: ${most[0]} triangles`);
console.log(`[PASS] five-day market stalls: ${n} stalls, at most ${worst.far.join(' ')} and ${worst.near.join(' ')} triangles; ${most[1]} with ${most[2]} stalls has ${most[0]} far triangles (cap ${CAP / 3}, low ${LOW / 3})`);
