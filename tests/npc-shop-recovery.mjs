// Missing shop files can recover while the player stays on the same street.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createLifeGoals } from '../public/npc/life-goal.js';
import { createWill } from '../public/npc/will.js';
import { SECONDS_PER_HOUR } from '../public/npc/daily-life.js';
import { shopTiles } from '../public/npc/shop-tiles.js';

const city = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const original = Object.getOwnPropertyDescriptor(performance, 'now'), game = globalThis.__game;
let now = 0;
try {
  globalThis.__game = { weekday: 3 };
  Object.defineProperty(performance, 'now', { configurable: true, value: () => now });
  const p = { x: 15, z: 0, y: 2 };
  for (const schedule of [true, false]) {
    now = 0;
    let attempts = 0, empty = 0;
    const name = schedule ? '카페가' : '김밥집';
    const g = { st: { mode: 'walk', pos: p }, heightAt: () => p.y, streamer: {
      root: { children: [] }, collider: { push: () => false, kindAt: () => 2 },
      shopsAt(x, z) {
        if (x || z) { empty++; return []; }
        if (++attempts === 1) return null;
        if (attempts === 2) return Promise.reject(Error('offline'));
        return [[p.x, p.z, 0, 0, name]];
      },
    } };
    const goals = createLifeGoals(g, city);
    const ci = { re: [['food', /./]], menu: {}, meal: { food: ['meal', 7000] }, open: { food: [10, 19] } };
    const n = { uuid: 'auto', plan: [[12, 13, 'lunch_local'], [13, 18, 'work_focus']] };
    const will = await createWill({ n, g, ci, secondsPerHour: SECONDS_PER_HOUR });
    const pick = schedule ? () => goals.shop('cafe_break', 15, 0, 14, 15, 0)
      : () => will.choose({ n, b: n.plan[0], h: 12, tx: 0, tz: 0 }, { p, need: { hun: 12 }, won: 20000 })?.do.shop;
    pick();
    pick();
    assert.equal(attempts, 1);
    const neighbours = empty;
    assert.ok(neighbours > 0);
    for (const [time, expected] of [[2999, 1], [3000, 2], [8999, 2], [9000, 3]]) {
      await Promise.resolve();
      now = time;
      assert.equal(pick()?.name, undefined);
      if (schedule) assert.equal(pick(), null, 'retries never hold up the search');
      assert.equal(attempts, expected);
    }
    await Promise.resolve();
    assert.equal(pick()?.name, name);
    now += 120000;
    assert.equal(pick()?.name, name);
    assert.equal(attempts, 3);
    assert.equal(empty, neighbours, 'known empty neighbours stay cached');
  }

  now = 0;
  let outages = 0;
  const down = shopTiles({ streamer: { shopsAt() { outages++; throw Error('unavailable'); } } }, 1);
  for (const delay of [3000, 6000, 12000, 24000, 48000, 60000, 60000]) {
    const entry = down(-2, -1);
    assert.deepEqual(entry.rows, []);
    now += delay - 1;
    assert.equal(down(-2, -1), entry);
    now++;
  }
  assert.equal(outages, 7);

  // Finish an earlier request after eviction and a second visit.
  let finish, calls = 0;
  const tiles = shopTiles({ streamer: { shopsAt(x) {
    if (x) return [];
    if (++calls === 1) return new Promise(resolve => { finish = resolve; });
    return [[0, 0, 0, 0, 'new']];
  } } }, 1);
  assert.equal(tiles(0, 0).rows, null);
  tiles(-1, 0);
  const fresh = tiles(0, 0);
  await Promise.resolve();
  finish([[0, 0, 0, 0, 'old']]);
  await Promise.resolve();
  assert.equal(tiles(0, 0), fresh);
  assert.equal(fresh.rows[0][4], 'new');
  assert.equal(calls, 2);
} finally {
  if (original) Object.defineProperty(performance, 'now', original);
  else delete performance.now;
  if (game === undefined) delete globalThis.__game;
  else globalThis.__game = game;
}
console.log('[PASS] Scheduled cafe and automatic lunch recover on the same street, empty tiles and late replies stay isolated');
