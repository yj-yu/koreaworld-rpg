// A jump across the northern line whose files never answer gives the world back and can be tried again (src/region-travel.js).
import assert from 'node:assert/strict';
import { regionTravel } from '../src/region-travel.js';

const says = [];
let calls = 0, answer = false;
const good = { crossing: async () => ({ needed: () => false, travel: async () => true }) };
const load = () => (calls++, answer ? Promise.resolve(good) : new Promise(() => {}));
const region = regionTravel({}, () => {}, message => says.push(message), load, 50);
const first = region.travel(0, -300000);
assert.equal(region.busy, true);
assert.equal(await Promise.race([first, new Promise(r => setTimeout(r, 2000, 'stuck'))]), false);
assert.equal(region.busy, false, 'the world runs again');
assert.equal(says.length, 1, 'the player is told');
answer = true;
assert.equal(await region.travel(0, -300000), true, 'a second try asks again');
assert.equal(calls, 2);
console.log('region no answer ok');
