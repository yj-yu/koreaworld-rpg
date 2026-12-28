// People and animals of the countryside are there soon after the player arrives: the work begun at a look goes on between the looks, a little at a time, and
// ends when the player leaves
import assert from 'node:assert/strict';
import { GAP, between } from '../public/countryside/between.js';
import { createCountryAnimals } from '../public/countryside/animals/index.js';
import * as village from '../public/countryside/village/index.js';
import { landOn, world } from './lib/country-people.mjs';
import { buildSite, villagesAt } from './lib/countryside.mjs';

const wait = ms => new Promise(done => { setTimeout(done, ms); });

// the slices are to be as long as in the game, so the clock of the tests of people, which counts calls, is no use here
Object.defineProperty(globalThis.performance, 'now', { value: () => Number(process.hrtime.bigint()) / 1e6, configurable: true });

// ---- the clockwork ----

let left = 4;
const work = between(() => --left > 0, 2);
work.go();
work.go();
assert.equal(left, 4, 'nothing is done at once');
await wait(60);
assert.equal(left, 0, 'asked twice, done once, and no step after the last');
work.go();
work.stop();
await wait(20);
assert.equal(left, 0, 'stopped before it began');

/** Looks twice as the game does when the player has just come, then lets time pass without a look, up to `limit` steps. Answers the steps it took */
async function arrival(look, ready, limit) {
  look();
  await wait(5); // tiles of villages arrive
  look();
  let n = 0; // counted, as the clock of these tests stands still
  while (!ready() && n < limit) {
    n++;
    await wait(GAP);
  }
  return n;
}

// ---- people under a village tree on a summer afternoon ----

const w = await world('2026-08-01', 17);
const kinds = [36.29, 126.778];
// the shapes are made only once for all, so this is the first and only arrival that has to wait for them
const [seated] = (await villagesAt(w.env, ...kinds, 1500)).filter(v => {
  for (const s of village.sites(null, v.x, v.z, 60, w.env)) if (!s.place) buildSite(village, s, w.env);
  return Math.hypot(v.x + 17618, v.z - 141607) < 2;
});
assert(seated, 'the village');

const seenAt = () => [...w.people.crews.values()].some(c => c.members.length);
const look = () => { for (let k = 0; k < 4; k++) w.people.tick(seated.x, seated.z, 0); }; // four, as the sources of the crews take turns
const steps = await arrival(look, seenAt, 200);
assert(seenAt(), 'somebody sits there without a further look');
assert(steps < 160, `${steps} steps of ${GAP} ms`);
w.people.tick(seated.x, seated.z, 0);
assert(w.people.stats.drawn > 0);
w.people.dispose();
assert.equal(w.people.crews.size, 0);

// ---- animals ----

const env = await landOn('2026-08-01', 10);
const scene = globalThis.__game.scene;
const animals = createCountryAnimals(env, scene);
const [x, z] = env.xz(...kinds);
const [home] = (await villagesAt(env, ...kinds, 4000)).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
const herds = () => animals.stats.herds > 0;
animals.tick(home.x, home.z, 0);
await arrival(() => animals.tick(home.x, home.z, 0), () => false, 160);
animals.tick(home.x, home.z, 0);
assert(herds() && animals.stats.drawn > 0, JSON.stringify(animals.stats));
animals.dispose();
await wait(GAP * 3);
assert.equal(animals.stats.drawn, 0, 'nothing comes back after the player has left');

console.log(`countryside-between: people after ${steps} steps, ${animals.stats.ms.toFixed(1)} ms at most in one look`);
