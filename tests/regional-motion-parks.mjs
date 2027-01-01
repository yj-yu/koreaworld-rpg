// Exercise the actual baked sites so that a rebake cannot silently detach park-specific motion.
import assert from 'node:assert/strict';
import { carousel } from '../public/grounds/motion/machines/rounds.js';
import { drop, ship } from '../public/grounds/motion/machines/tall.js';
import { texelsOf, where } from '../public/grounds/motion/plan.js';
import { shape } from '../public/grounds/motion/shapes.js';
import { towerOf } from '../public/grounds/rides/park/tall.js';
import { checkSite, testEnv } from './lib/countryside.mjs';
import { moduleOf, readRides } from './lib/grounds-rides.mjs';

const sites = new Map(readRides().map(({ site }) => [site.k, site]));
const clock = { day: 150, hour: 12, gust: 3, wet: false, snow: false, storm: false };
function machine(key, kind) {
  const site = sites.get(key);
  assert(site, key);
  assert.equal(kind.mode(site, clock), 'open');
  const plan = kind.plan(site, 'open', { ...site, y: 0 });
  for (const _ of shape(plan));
  assert(plan.corners[0] <= kind.cost.corners);
  assert(texelsOf(plan) <= kind.cost.texels);
  assert(plan.parts.length <= kind.cost.parts);
  const part = { ...plan.parts[0], shift: 0 };
  return { site, plan, at: t => where(plan, part, t) };
}

const tower = machine('drop369532,1412957', drop);
const env = await testEnv({ H: () => 0, day: clock.day, hour: clock.hour });
const still = checkSite(moduleOf('drop'), tower.site, env, { high: 54.01 });
const heights = still.shapes[0].p.filter((_, i) => i % 3 === 1);
assert(Math.abs(Math.max(...heights) - 54) < .01);
assert.equal(towerOf(tower.site).seats, 16);
assert.equal(tower.plan.cycle, 100);
const height = t => tower.at(t).p[1];
assert.equal(height(20), 0);
assert(height(21) > 0 && height(70) > 46 && height(70) < 47);
assert(height(77) > height(78) && height(79) > 0 && height(80) === 0);
assert.equal(height(95), 0);
assert.deepEqual(towerOf(sites.get('drop1399322,1902048')), { mast: 42, seats: 12 });

for (const [key, peak, seconds] of [['ship369532,1412774', 75, 270], ['ship1399816,1902212', 65, 130]]) {
  const { site, plan, at } = machine(key, ship);
  assert.equal(plan.cycle, seconds + 40);
  const angle = t => Math.asin(at(t).q[2]) * 360 / Math.PI;
  const angles = Array.from({ length: seconds * 20 }, (_, i) => angle(i / 20));
  // Uniform clock samples can miss a crest between keys. Check both extremes after interpolation.
  assert(Math.abs(Math.max(...angles) - peak) < .2 && Math.abs(Math.min(...angles) + peak) < .2);
  assert(Math.abs(angle(seconds + 1)) < .001);
  assert.equal(ship.mode(site, { ...clock, gust: 11 }), null);
}

const horses = machine('carousel369715,1412408', carousel);
assert.equal(horses.plan.cycle, 255);
assert.deepEqual(horses.at(210), horses.at(240));
assert.notDeepEqual(horses.at(205), horses.at(210));
const rain = { ...clock, wet: true };
assert.equal(carousel.mode(horses.site, rain), 'open');
for (const change of [{ storm: true }, { snow: true }, { hour: 9 }, { hour: 22 }]) {
  assert.equal(carousel.mode(horses.site, { ...rain, ...change }), null);
}
assert.equal(carousel.mode(sites.get('carousel369350,1412957'), rain), null);
console.log('[PASS] O-World tower, ship and carousel, E-World ship, weather and motion budgets');
