// Citizens stay on the street while the player drives past, at any speed.
// Every citizen used to be hidden above 24 m/s (86 km/h), so the pavements emptied as soon as a car got going.
//  1. npc.js folds the street only high in the air (flying, or in an aircraft), never for the speed of a car;
//  2. the far crowd (ambient-crowd.js) keeps the people beside a passing car when its target drops, as it does for a moment
//     while the tiles ahead are linked, and still thins out when nobody is driving.
// Run: node tests/citizens-while-driving.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createAmbientSim } from '../public/npc/ambient-crowd.js';

const src = fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8');
const def = name => { const m = src.match(new RegExp(`const ${name} = (.*);\\n`)); assert.ok(m, name); return m[1]; };
const make = (name, st, game) => new Function('st', 'heightAt', 'abs', 'globalThis', `return ${def(name)};`)(st, () => 10, Math.abs, { __game: game });
const aloft = (mode, y, speed = 0, isAircraft = false, seat = null) => new Function('st', 'heightAt', 'globalThis', ['AIR', 'craft', 'height'].map(n => `const ${n} = ${def(n)};`).join('\n') + `return ${def('aloft')};`)({ mode, seat, car: { speed } }, () => 10, { __game: { fleet: { isAircraft } } })({ x: 0, y, z: 0 });
for (const kmh of [0, 50, 87, 120, 250]) assert.equal(aloft('drive', 10, kmh / 3.6), false, `street visible at ${kmh} km/h`);
assert.equal(aloft('drive', 75, 30), false, 'a car on a high bridge');
assert.equal(aloft('drive', 75, 60, true), true, 'an aircraft in the air');
assert.equal(aloft('drive', 10, 60, true), false, 'an aircraft on the runway');
assert.equal(aloft('fly', 75), true); assert.equal(aloft('fly', 60), false, 'near citizens thin out up to 55 m above the ground'); assert.equal(aloft('fly', 30), false); assert.equal(aloft('walk', 75), false);
assert.equal(aloft('walk', 75, 0, false, { air: true }), true, 'carried in a helicopter'); assert.equal(aloft('walk', 10, 0, false, { air: true }), false, 'the helicopter on the ground');
const gate = src.slice(src.indexOf('  function update(dt, playerPos')).match(/\n    if \(inNorth \|\| guestOnly[^\n]*/)[0];
assert.match(gate, /aloft\(playerPos\)/); assert.doesNotMatch(gate, /speed/);
const driving = (mode, speed, riding) => make('driving', { mode, car: { speed } }, { traffic: { riding } })();
assert.equal(driving('drive', 14), true); assert.equal(driving('drive', 1), false);
assert.equal(driving('walk', 14), false, 'a car left rolling'); assert.equal(driving('walk', 0, {}), true, 'a passenger');
console.log('[PASS] 1. the street stays at every driving speed and folds only in the air');

function run(passing) {
  let seed = 7; const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const chs = [];
  for (let k = -4; k <= 4; k++) chs.push({ p: [-150, k * 20, 150, k * 20], u: [0, 300], l: 300, c: 1, v: 1, zn: 'commercial', x: 0, z: k * 20, y0: 0, y1: 0, tx: 0, tz: 0, n0: [], n1: [] });
  const sim = createAmbientSim(300, rand);
  let rho = .1;
  const E = { nets: [{ chs }], px: 0, pz: 0, ok: () => true, density: () => rho, ground: () => 0, walk: () => true, passing };
  for (let f = 0; f < 90; f++) sim.frame(1 / 30, E);
  const ids = () => { const s = new Set(); for (let i = 0; i < sim.N; i++) if (sim.ch[i] && Math.hypot(sim.x[i], sim.z[i]) < 60) s.add(i + ':' + sim.seed[i]); return s; };
  const before = ids(); rho = .01; E.netsChanged = true; sim.frame(1 / 30, E); E.netsChanged = false;
  for (let f = 0; f < 60; f++) sim.frame(1 / 30, E);
  const left = new Set(); for (let i = 0; i < sim.N; i++) if (sim.ch[i]) left.add(i + ':' + sim.seed[i]);
  return [before.size, [...before].filter(k => left.has(k)).length];
}
const [near, kept] = run(true), [near0, kept0] = run(false);
assert.ok(near > 40 && near === near0, `people near the car: ${near}`);
assert.ok(kept >= near * .95, `beside a passing car: kept ${kept} of ${near}`);
assert.ok(kept0 < near0 * .5, `on foot the crowd still thins: ${kept0} of ${near0}`);
console.log(`[PASS] 2. beside a passing car ${kept} of ${near} stay (on foot ${kept0} after the same drop)`);
