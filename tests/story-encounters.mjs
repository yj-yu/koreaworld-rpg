// Use the same day controller, encounter handoff and quest rewards as the street.
// Keep cards closed and move the clock between the start and end of a meeting.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kday } from '../public/lib/streak.js';

let now = Date.UTC(2027, 0, 2, 0);
const events = new EventTarget(), rewards = [];
const baseURI = new URL('../public/', import.meta.url).href;
const read = url => JSON.parse(readFileSync(new URL(url, baseURI)));
const J = read('data/god/stories.json');
const p = { n: 'Kim', h: [37, 127], w: [37, 127], l: [37, 127] };
const state = { st: {} };
const game = {
  st: { mode: 'walk', pos: { x: 0, z: 0 } },
  npc: { active: [], who: u => ({ uuid: u }) },
  manifest: { origin: { lat: 37, lon: 127, kx: 88000, kz: 111000 } },
  ensureQuests: async () => ({ addXp: (xp, won) => rewards.push([xp, won]) })
};
const doc = Object.assign(new EventTarget(), {
  baseURI, getElementById: id => id === 'god-day-css' ? {} : null,
  querySelector: () => ({})
});
const globals = {
  document: doc, window: globalThis, addEventListener: events.addEventListener.bind(events),
  __game: game, __god: { s: state, sv() {} },
  fetch: async url => ({ ok: true, json: async () => read(url) })
};
const saved = Object.getOwnPropertyDescriptors(globalThis), clock = Date.now;
try {
  Object.assign(globalThis, globals);
  Date.now = () => now;
  const { boot } = await import('../public/god/day.js');
  await boot();
  const day = window.__koopDay;
  async function advance() {
    now += 86400000;
    day.tick();
    for (let i = 0; i < 50 && state.st.player.d !== kday(); i++)
      await new Promise(resolve => setTimeout(resolve, 1));
    assert.equal(state.st.player.d, kday());
  }
  for (const k of ['bookswap', 'portrait', 'supper', 'umbrella', 'scoreboard', 'radio', 'seedling', 'touchline', 'bottle', 'echomap', 'curtain']) {
    const x = state.st.player = { k, p, i: -1, g: [], d: kday() };
    const before = rewards.length;
    for (let i = 0; i < 3; i++) {
      await advance();
      assert.equal(day.here(60, 0), null);
      const scene = day.here(0, 0);
      assert.equal(scene.w, J.k[k].s[i].w);
      if (scene.w === 'fetch') {
        assert.equal(scene.got(), false);
        events.dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'eat' } }));
        assert.equal(scene.got(), true);
      }
      scene.did(scene.pick ? 2 : null);
      scene.did(null);
      await Promise.resolve();
      assert.equal(rewards.length, before + i + 1);
      assert.equal(day.here(0, 0), null);
    }
    await advance();
    assert.equal(x.end, 3);
    assert.deepEqual(rewards.at(-1), J.gift[2]);
    const last = day.here(0, 0);
    assert.ok(last.s1.includes(J.k[k].pick.m[2]));
    last.did();
    assert.equal(day.here(0, 0), null);
  }

  const x = state.st.player = { k: 'bookswap', p, i: -1, g: [], d: kday() };
  await advance();
  const late = day.here(0, 0);
  x.lp = [31, 0];
  x.far = 1;
  x.t = 39;
  await advance();
  // With the NPC data cached, sync can roll the day and sample the new
  // position in the same tick. Take a stationary tick also on cold loads.
  day.tick();
  assert.deepEqual(x.lp, [game.st.pos.x, game.st.pos.z], 'start at today’s position');
  assert.equal(x.t ?? 0, 0, 'no distance carried across midnight');
  assert.equal(x.far, undefined, 'yesterday’s approach cannot count today');
  assert.equal(x.g[0], 0, 'movement after midnight cannot finish yesterday');
  const before = rewards.length;
  late.did(1);
  await Promise.resolve();
  assert.equal(rewards.length, before, 'yesterday cannot complete the new task');
  assert.ok(!x.ok && x.c == null);
  const greeting = day.here(0, 0);
  assert.equal(greeting.w, 'greet');
  const restored = state.st.player = JSON.parse(JSON.stringify(x));
  greeting.did(2);
  assert.ok(!restored.ok && restored.c == null);
  const resumed = day.here(0, 0);
  now += 86400000;
  game.st.pos.x = 4000;
  events.dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'talk' } }));
  resumed.did(2);
  assert.ok(!restored.ok && restored.c == null, 'midnight before the next tick');
  await Promise.resolve();
  assert.equal(rewards.length, before);
} finally {
  Date.now = clock;
  for (const key of [...Object.keys(globals), '__koopDay']) {
    if (saved[key]) Object.defineProperty(globalThis, key, saved[key]);
    else delete globalThis[key];
  }
}
console.log('Street story handoff and rewards passed');
