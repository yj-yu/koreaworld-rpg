import assert from 'node:assert/strict';
import * as THREE from 'three';
import { landAt, toXZ } from '../scripts/bake-salt-pans.mjs';
import { setGameDay } from '../public/lib/game-day.js';
import { createWinterBirds } from '../public/nature/winter-birds.js';
import { createFieldBirds, MOST } from '../public/nature/field-birds.js';
import { SITES, AWAY_S } from '../public/nature/winter-birds-plan.js';

const scene = new THREE.Scene();
const pos = { x: 0, z: 0 };
const game = globalThis.__game = { st: { mode: 'walk', pos }, hour: 13 };
const env = {
  THREE, xz: toXZ, cover: (x, z) => landAt(x, z)?.cover, H: () => 0, free: () => true,
};
let time = 0, seq = 0;
const frames = new Map();
globalThis.performance = { now: () => time };
globalThis.requestAnimationFrame = fn => { frames.set(++seq, fn); return seq; };
globalThis.cancelAnimationFrame = id => frames.delete(id);
function frame(ms) {
  time = ms;
  assert.equal(frames.size, 1);
  const [[id, fn]] = frames;
  frames.delete(id);
  fn(ms);
}
const move = (x, z) => Object.assign(pos, { x, z });

// Find a feeding group on real paddy cover at each site. Terrain and
// roads stay constant so the only change is the four-minute return time.
for (const site of SITES) {
  time = 0;
  const centre = toXZ(...site.field);
  const plan = { site, centre, day: 15, share: 1 };
  const fields = createFieldBirds(env, scene);
  const tick = () => fields.tick(pos.x, pos.z, plan);
  for (let i = 0; i < 25 && !fields.groups.size; i++) {
    move(centre[0] + (i % 5 - 2) * 300, centre[1] + (Math.floor(i / 5) - 2) * 300);
    tick();
  }
  assert.ok(fields.groups.size, site.name);
  const start = [pos.x, pos.z];
  const before = new Set(fields.groups.keys());
  // Each flock takes flight, including one first startled at timestamp 0.
  for (const g of fields.groups.values()) {
    move(g.x, g.z);
    frame(time);
    assert.ok(fields.stats.flying);
    time += 16;
  }
  move(centre[0] + site.field[2] + 500, centre[1]);
  tick();
  frame(time + AWAY_S * 1000);
  assert.equal(fields.groups.size, 0);
  assert.equal(frames.size, 0, 'offscreen birds should not keep requesting frames');
  assert.equal(scene.children.length, 0);

  move(...start);
  tick();
  for (const key of fields.groups.keys()) assert.ok(!before.has(key), 'still away');
  if (frames.size) {
    frame(time + 16);
    assert.ok(fields.stats.birds <= MOST);
  }

  move(centre[0] + site.field[2] + 500, centre[1]);
  tick();
  time += 240000;
  move(...start);
  tick();
  assert.deepEqual(new Set(fields.groups.keys()), before, 'eligible again after the cooldown');
  fields.dispose();
  assert.equal(frames.size, 0);
}

// Start during a real summer, load a winter save, advance a day and
// switch to online time without recreating the nature module.
Date.now = () => Date.parse('2026-07-01T13:00:00+09:00');
const birds = createWinterBirds(env, scene);
const tick = () => birds.tick(pos.x, pos.z);
move(...toXZ(...SITES[0].field));
tick();
assert.equal(birds.stats.site, '');
setGameDay('2027-01-16', true);
tick();
await Promise.all([import('../public/nature/bird-flocks.js'), import('../public/nature/field-birds.js')]);
await new Promise(resolve => setImmediate(resolve));
for (const site of SITES) {
  move(...toXZ(...site.field));
  tick();
  assert.equal(birds.stats.site, site.name);
  if (site.teal) assert.ok(birds.stats.teal > 0);
}
setGameDay('2027-01-17', true);
tick();
assert.equal(birds.stats.site, SITES.at(-1).name);
game.online = { hour: 13 };
tick();
assert.equal(birds.stats.site, '');
assert.equal(scene.children.length, 0);
assert.equal(frames.size, 0);
birds.dispose();
console.log('[OK] bird departures, cooldown and live calendar at', SITES.length, 'winter sites');
