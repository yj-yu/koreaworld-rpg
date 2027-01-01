// What citizens make of the player and of sirens: public/npc/sirens.js, dread.js, greet-back.js and public/life/greet.js. Run: node tests/citizen-answers.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createSirens, wails, LOOK } from '../public/npc/sirens.js';
import { createDread, fear, WEEK, LINES as FEAR } from '../public/npc/dread.js';
import { createGreetBack, answer, MOST, LINES as HELLO } from '../public/npc/greet-back.js';
import { createGreet, GESTURES, HELP } from '../public/life/greet.js';
const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8')), seed = i => Math.imul(i + 1, 48271) >>> 0;

// ---- sirens: a vehicle at 15 m/s along +z on x = 0 ----
{
  const m = new Float64Array(9), ag = { active: true, sr: 1, motion: m }; m[1] = 15; m[8] = 1; m[6] = -60; let list = [ag];
  const S = createSirens({ agents: () => list }); assert.ok(!S.on); S.frame(0, .1, 0, 0); assert.ok(S.on);
  assert.ok(S.near(4, 0), 'about to pass'); assert.ok(!S.near(4, 60) && !S.near(4, -80), 'far ahead, or behind it'); assert.ok(!S.near(60, 0), 'another street'); m[1] = 0; S.frame(.1, .1, 0, 0); assert.ok(!S.near(4, -50), 'a parked one holds nobody'); m[1] = 15;
  const all = Array.from({ length: 200 }, (_, i) => ({ hs0: seed(i), x: 8, z: i % 40 - 20, npc: { age: i % 9 ? 35 : 8 } })); let t = .1; const looked = new Set(), stood = new Set();
  for (; t < 12; t += .1) { m[6] += 1.5; S.frame(t, .1, 0, 0); for (const a of all) { S.step(a, true); if (a.snT > t) looked.add(a); if (a.wt > 0) stood.add(a); } }
  assert.ok(looked.size > 110 && looked.size < 180, 'most look ' + looked.size); assert.ok(stood.size > 8 && stood.size < 60, 'few stop ' + stood.size); assert.ok(all.every(a => !(a.wt > 3)) && LOOK < 60);
  list = []; S.frame(t, .3, 0, 0); assert.ok(!S.on && !S.near(4, 100));
  assert.ok(!wails({ active: true, sr: 1, quiet: true }) && !wails({ active: true }) && wails({ active: true, pursuit: true }));
  const O = createSirens({ own: () => ({ x: 0, z: 0, fx: 0, fz: 1, v: 12 }) }); O.frame(0, .1, 0, 0); assert.ok(O.near(3, 30), 'the siren of the player counts too');
}
// ---- somebody the player has hurt ----
{
  const now = 1e12, n = [0, 0, 0]; for (let i = 0; i < 3000; i++) n[fear(['f', '', now - 1e6], seed(i), 35, null, now)]++;
  assert.ok(n[0] > 900 && n[0] < 1600 && n[1] > 600 && n[2] > 400, 'some are angry, some walk off, some run ' + n); assert.equal(fear(['f', '', now - 1e6], 5, 9, null, now) > 0, true, 'children are afraid');
  assert.equal(fear(['f', '', now - WEEK - 1], 5, 9, null, now), 0); assert.equal(fear(['b', '', now], 5, 9, null, now), 0, 'a bump frightens nobody');
  const calls = [], D = createDread({ deed: u => (u === 'k' ? ['x', '', Date.now()] : null), avoid: (a, f, o) => (calls.push(o), true), foe: { x: 0, z: 0, on: () => true } });
  const kid = { hs0: 7, x: 0, z: 5, yaw: Math.PI, npc: { uuid: 'k', age: 9 } }; assert.ok(!D.step({ ...kid, yaw: 0 }, 5, 1), 'not behind their back'); assert.ok(D.step(kid, 5, 1)); assert.ok(!D.step(kid, 5, 9), 'once'); assert.ok(D.step(kid, 5, 40)); assert.equal(calls.length, 2);
  assert.ok(!D.step({ ...kid, npc: { uuid: 'z', age: 9 } }, 5, 1));
}
// ---- a greeting is answered ----
{
  const n = {}; for (let i = 0; i < 4000; i++) { const r = answer('wave', seed(i), 1); n[r.act] = (n[r.act] || 0) + 1; assert.ok(!r.line || HELLO[r.line]); }
  assert.ok(n.wave > 1500 && n.wave < 2500 && n.look > 800 && n.pass > 400, JSON.stringify(n)); assert.equal(answer('bow', 9, 1, { known: true }).act, 'bow'); assert.ok(['look', 'pass'].includes(answer('wave', 9, 1, { known: true, times: 3 }).act), 'not again and again');
  let kids = 0; for (let i = 0; i < 100; i++) if (answer('wave', seed(i), 1, { age: 8 }).act === 'wave') kids++; assert.ok(kids > 75);
  const w = { what: 'wave', x: 0, y: 0, z: 0, yaw: 0 }, P = (x, z, o = {}) => ({ hs0: seed(x * 7 + z * 13 + 99), x, z, y: 0, yaw: Math.PI, npc: { uuid: x + ':' + z, age: 8 }, ...o }), afraid = [];
  const front = [P(0, 3), P(1, 5), P(-1, 6), P(0, 7)], back = P(0, -3), away = P(0, 4, { yaw: 0 }), busy = P(.5, 3, { re: {} }), hurt = P(-.5, 2, { hurt: 1 });
  const B = createGreetBack({ free: a => !a.re, frighten: a => a.hurt && !!afraid.push(a) });
  assert.equal(B.waved([...front, back, away, busy, hurt], w, 10), MOST); assert.deepEqual(afraid, [hurt]); assert.ok(B.busy); for (let t = 10; t < 13; t += .1) B.frame(t); assert.ok(!B.busy);
  assert.ok(front.filter(a => a.ntL > 10).length >= 1 && front.some(a => a.wv > 0), 'a child waves back'); for (const a of [back, away, busy, hurt]) assert.ok(!(a.ntL > 0) && !(a.wv > 0));
}
// ---- the gestures of the player: only on foot, not while something else is going on ----
{
  const st = { mode: 'walk', pos: { x: 0, y: 0, z: 0 }, yaw: 1, camYaw: Math.PI }, got = [], played = []; let free = true; globalThis.__koopGreet = new Set([w => got.push(w)]);
  const g = createGreet({ st, free: () => free, people: () => [{ x: 1, z: 3, y: 0 }], G: () => ({ avatar: { gesture: k => played.push(k) } }) }); g.step(1);
  assert.ok(g.act(0)); assert.equal(got[0].what, 'wave'); assert.ok(Math.abs(st.yaw - Math.atan2(1, 3)) < 1e-9, 'turns to the person greeted'); assert.ok(!g.act(0), 'not at once again'); g.step(1); assert.ok(g.act(2)); assert.equal(got.length, 1, 'laughing asks for no answer');
  g.step(1); free = false; assert.ok(!g.act(0)); free = true; st.mode = 'drive'; assert.ok(!g.act(0)); assert.equal(played.join(), 'wave,laugh'); assert.equal(GESTURES.length, 8); delete globalThis.__koopGreet;
}
for (const l of [...FEAR, ...Object.values(HELLO).flat(), ...HELP.map(h => h[0])]) assert.ok(en[l], 'English for ' + l);
console.log('citizen answers ok: sirens, fear, greetings');
