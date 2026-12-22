// 비행기, 헬기, 여객기의 연료와 정비: 엔진을 돌린 시간만큼 줄고, 10 % 아래에서 알리고, 떨어지면 엔진이 멈춰 활공한다.
// 많이 부서지면 힘이 줄고, 공항에서는 급유와 정비를, 다른 곳에서는 연료가 거의 없을 때만 급유차를 부를 수 있다.
// Run: node tests/aircraft-fuel.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import { AIR_FUEL } from '../public/app-ext/fleet-aircraft.js';
import { AIR_COST, TRUCK, onField, services } from '../public/interact/air-service.js';
import { airports } from '../public/airports/layout.js';

const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url)), store = new Map();
globalThis.fetch = async url => new Response(url instanceof URL ? fs.readFileSync(url) : read(url.replace('fleet-core', 'fleet-pack')));
globalThis.document = { baseURI: 'file:///', getElementById: () => null, createElement: () => ({ getContext: () => new Proxy({ getTransform: () => ({ e: 0 }) }, { get: (o, k) => o[k] || (() => {}) }) }) };
Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) } });
const { createFleetManager, setFleetSpecs, loadFleetPack } = await import('../src/fleet/index.js');
setFleetSpecs(JSON.parse(read('data/world-static.json')).fleetSpecs); await loadFleetPack('models/fleet-pack.fmb');
const saved = id => JSON.parse(store.get('seoulworld-rpg.fuel-by.v1') || '{}')[id];

function game(id) {
  const st = { mode: 'drive', pos: new T.Vector3(), yaw: 0, car: { pos: new T.Vector3(), yaw: 0 } }, said = [];
  const fleet = createFleetManager({ scene: new T.Scene(), st, coll: { push: () => null, solids: null }, heightAt: () => 0, surfaceAt: () => 0, clampWorld() {}, onToast: t => said.push(t), onModeChange() {} });
  fleet.selectVehicle(id, true); const c = st.car;
  return { c, fleet, said, run(s, keys = [], fps = 30) { for (let i = 0; i < s * fps; i++) fleet.update(1 / fps, new Set(keys), new T.Vector3()); } };
}
for (const [id, F] of Object.entries(AIR_FUEL)) {
  store.clear(); const g = game(id), c = g.c; g.run(.1); assert.equal(c.tank, F.tank); assert.equal(c.vid, id);
  c.pos.y = 900; c.speed = 70; const f0 = c.fuel; g.run(60, ['KeyW']); const used = f0 - c.fuel, want = F.Lh / 60;
  assert.ok(used > want * .8 && used < want * 1.1, `${id} burns ${used.toFixed(2)} L a minute, about ${want.toFixed(2)}`);
  assert.ok(Math.abs(saved(id) - c.fuel) < want / 5, 'kept for the next flight');
  c.fuel = c.tank * .1 + .001; g.run(3, ['KeyW']); assert.equal(g.said.filter(t => t.includes('10 %')).length, 1, id + ' warns once');
  // 엔진이 멈춘 뒤: 힘을 줘도 오르지 못하고, 조종해 멀쩡히 내린다
  c.fuel = .0001; c.pos.y = 300; c.speed = id === 'airliner' ? 110 : 50; g.run(1, ['KeyW']); assert.equal(c.fuel, 0); assert.ok(g.said.at(-1).includes('엔진이 멈췄'));
  const v = c.speed; g.run(5, ['KeyW', 'ShiftLeft', ...(id === 'heli' ? ['Space'] : [])]); assert.ok(c.speed <= v + 1e-6 && c.pos.y < 300, `${id} has no thrust, height ${c.pos.y}`);
  if (id === 'heli') { g.run(50); assert.equal(c.pos.y, 0); assert.equal(c.hp, 100, 'autorotation lands safely'); }
  const y = c.pos.y; c.fuel = F.tank; c.hp = 100; c.wrecked = false; g.run(4, ['KeyW', 'Space']); assert.ok(c.fuel < F.tank && (c.speed > 5 || c.pos.y > y), 'flies again after refuelling');
}
{ // 많이 부서진 기체는 힘이 준다
  const top = hp => { const g = game('plane_4s'); g.c.fuel = 100; g.c.pos.y = 900; g.c.hp = hp; g.run(8, ['KeyW']); return g.c.speed; };
  assert.ok(top(29) < top(100) * .7);
}
{ // 차와 기체의 연료통은 따로다
  store.clear(); const g = game('sedan_c'); g.run(.5, ['KeyW']); g.fleet.selectVehicle('heli', true); g.run(.1); assert.equal(g.c.tank, 900); g.c.fuel = 123; g.fleet.selectVehicle('sedan_c', true); g.run(.1); assert.ok(g.c.tank === 50 && g.c.fuel > 49); assert.equal(saved('heli'), 123);
}
{ // 급유와 정비
  const gmp = airports.find(a => a.code === 'GMP'), r = gmp.strips[0], at = { x: r.x + r.u * 500, z: r.z + r.v * 500 }, away = { x: 0, z: 0 };
  assert.equal(onField(at.x, at.z), gmp); assert.equal(onField(0, 0), null);
  const car = (o = {}) => ({ vid: 'heli', pos: at, tank: 900, fuel: 300, hp: 60, agl: 0, speed: 0, ...o });
  const [fuel, fix] = services(car()); assert.deepEqual([fuel.kind, fuel.amount, fuel.won], ['fuel', 600, 600 * AIR_COST.heli.L]); assert.deepEqual([fix.kind, fix.amount, fix.won], ['fix', 40, 40 * AIR_COST.heli.fix]);
  const part = services(car(), 30000)[0]; assert.ok(part.won <= 30000 && part.amount === 20, 'buys what the wallet allows');
  assert.equal(services(car({ agl: 5 })).length, 0); assert.equal(services(car({ speed: 9 })).length, 0); assert.equal(services(car({ wrecked: true })).length, 0); assert.equal(services(car({ vid: 'sedan_c' })).length, 0);
  assert.equal(services(car({ pos: away })).length, 0, 'no truck while there is fuel left');
  const t = services(car({ pos: away, fuel: 0 })); assert.equal(t.length, 1); assert.equal(t[0].won, TRUCK + 900 * AIR_COST.heli.L);
  assert.equal(services(car({ vid: 'airliner', tank: 23500, fuel: 0, pos: away }))[0].won, 0, 'the airline pays');
}
console.log('aircraft fuel: burn, warning, engine out, damage, refuelling and repair OK');
process.exit(0);
