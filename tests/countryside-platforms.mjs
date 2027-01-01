import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createCountryPeople } from '../public/countryside/people/index.js';
import { inVillages } from '../public/countryside/people/crews/villages.js';
import * as village from '../public/countryside/village/index.js';
import { layCommon } from '../public/countryside/village/plan.js';
import { interruptVisitors } from '../public/lib/visitor.js';
import { sculpt } from '../public/nature/kit.js';
import { testEnv, villagesAt } from './lib/countryside.mjs';

const controller = new AbortController();
const env = await testEnv({ day: 180, hour: 12, year: 2026, H: () => 20, signal: controller.signal });
const places = await villagesAt(env, 35.75, 126.85, 6000);
const data = village.load(env), built = new Map(), handlers = [];
const pos = { x: 0, y: 20, z: 0 }, st = { pos, mode: 'walk' };
const uuid = { uuid: 'a' };
globalThis.__game = {
  st, scene: { userData: { nature: { built } } },
  interact: { register: p => handlers.push(p) }, npc: () => ({ life: { n: uuid } }),
};
let site, platform;
for (const v of places) {
  const s = village.sites(null, v.x, v.z, 200, env).find(t => t.v === v && t.customs.tree?.seat === 'platform' && t.from);
  if (!s) continue;
  const place = { ...s.from, room: 9, yaw: .73 };
  platform = layCommon(place, s.v, s.customs).find(p => p.kind === 'platform' && p.drying);
  if (platform) { site = s; site.place = place; break; }
}
assert(site, 'an existing village plan with a drying platform');
const key = 'village:' + site.k;
const look = () => village.sites(data, site.x, site.z, 240, env);
const rebuild = () => {
  const out = { far: sculpt(), near: sculpt(), coll: [], solid() {}, text() {}, path() {}, crown() {} };
  for (const _ of village.build(site, env, out)) {}
  return { coll: out.coll, version: site.version };
};
const approach = (front = 1.4, side = 0) => {
  const { x, z, yaw } = platform;
  pos.x = x + Math.sin(yaw) * front + Math.cos(yaw) * side;
  pos.z = z + Math.cos(yaw) * front - Math.sin(yaw) * side;
};
const prompt = () => {
  const list = [];
  for (const handler of handlers) handler.near(pos.x, pos.z, list);
  assert(list.length <= 1);
  return list[0];
};
approach();
const first = rebuild();
look();
assert.equal(handlers.length, 0, 'unfinished site');
built.set(key, first);
look();
village.away(data);
await import('../public/countryside/village/rest.js');
await new Promise(r => setImmediate(r));
assert.equal(handlers.length, 0, 'left during import');
const resume = () => {
  const current = village.sites(data, site.x, site.z, 240, env).find(s => s.v === site.v && s.from);
  assert(current);
  current.place = site.place;
  site = current;
  built.set(key, rebuild());
  look();
};
resume();
const seat = prompt();
assert.equal(seat.label, '평상에 앉기');
assert.equal(seat.seatHeight, .44);
assert.equal(seat.seatReady(false), true);
approach(.75);
assert(Math.hypot(pos.x - seat.x, pos.z - seat.z) < 1e-6);
assert.equal(seat.seatReady(true), true);
assert.equal(prompt(), undefined);
approach(.75 + .34);
assert.equal(seat.seatReady(true), true);
for (const [front, side] of [[-1, 0], [1, 1.1], [3, 0]]) {
  approach(front, side);
  assert.equal(prompt(), undefined);
  assert.equal(seat.seatReady(false), false);
}
approach();
const people = createCountryPeople(env, globalThis.__game.scene);
const crew = inVillages(env)(site.x, site.z, 50).find(c => c.key === 'rest:' + site.k + ':0');
assert(crew);
const members = [];
people.crews.set(crew.key, { plan: crew, members, work: {} });
assert.equal(prompt(), undefined, 'villagers are taking their places');
for (const _ of crew.place(p => members.push(p), env, { day: env.day, hour: env.hour })) {}
assert(members.length > 0);
people.crews.get(crew.key).work = null;
assert.equal(prompt(), undefined);
assert.equal(seat.seatReady(true), false);
people.dispose();
assert.equal(env.villageOccupied, undefined);
pos.y += 2;
assert.equal(prompt(), undefined);
pos.y = 20;
uuid.uuid = 'b';
assert.equal(seat.seatReady(true), false);
const stale = prompt();
interruptVisitors(st);
assert.equal(stale.seatReady(false), false);
const replaced = prompt();
built.set(key, rebuild());
assert.equal(replaced.seatReady(true), false);
look();
assert(prompt());
env.day = 230;
assert.equal(prompt(), undefined);
look();
built.set(key, rebuild());
look();
assert.equal(prompt(), undefined);
env.hour = 19;
look();
assert.equal(prompt(), undefined);
built.set(key, rebuild());
look();
assert(prompt());
for (let i = 0; i < 12; i++) {
  village.away(data);
  assert.equal(data.nearby.length, 0);
  assert.equal(prompt(), undefined);
  resume();
  assert(prompt());
}
assert.equal(handlers.length, 1);
const last = prompt();
controller.abort();
assert.equal(last.seatReady(true), false);
village.away(data);
assert.equal(handlers[0].data, null);
assert.equal(handlers[0].env, null);
execFileSync(process.execPath, ['--expose-gc', fileURLToPath(new URL('./lib/village-crews-lifetime.mjs', import.meta.url))]);
console.log('Village platform placement, seasons, occupants, stale prompts and release passed.');
