// A run on uneven frames. The contact check after the player's step measures how fast the ground went by: the distance of
// this step over a time. Given the time of the frame before, a short frame after a long one read as about half speed, the
// check cut the speed, and the body fell from the run to a walk and back on every other frame: the legs stood still.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createContact } from '../public/interact/contact.js';

const V = (x = 0, y = 0, z = 0) => ({ x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; return this; } });
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// ---- the check keeps a free run at its speed when it is told the time of the step it measures
const SPEED = 6.2, FRAMES = [1 / 60, 1 / 60 + .014];           // every other frame held up, as on a busy street
function run(timeOf) {
  const st = { pos: V(), yaw: 0, mode: 'walk', onGround: true, vy: 0 }, velVec = V(), contact = createContact({ st, velVec, coll: null, G: () => ({}) });
  let slow = 0, last = FRAMES[1];
  for (let i = 0; i < 240; i++) {
    const dt = FRAMES[i & 1]; velVec.set(0, 0, SPEED); st.pos.z += SPEED * dt; contact.walked(timeOf(dt, last)); contact.step(dt); last = dt;
    if (i > 2 && Math.hypot(velVec.x, velVec.z) < SPEED * .99) slow++;
  }
  return slow;
}
assert.equal(run(dt => dt), 0, 'nothing in the way: the run keeps its speed on every frame');
assert.ok(run((dt, last) => last) > 100, 'which is why the time matters: timed by the frame before, every short frame reads as slow');
// the same run at a steady rate and at a low one
for (const dt of [1 / 120, 1 / 60, 1 / 30, 1 / 20]) { FRAMES[0] = FRAMES[1] = dt; assert.equal(run(d => d), 0, `steady ${Math.round(1 / dt)} fps`); }

// ---- everybody who moves the player on foot hands the time of that step on
for (const [file, call] of [
  ['src/walking.js', 'st.onWalk?.(person, mv, dt, pY, fall)'],
  ['public/traffic-ext/bus-boarding.js', 'st.onWalk?.(person, mv, dt)'],
  ['public/places/forest-park.js', 'st.onWalk?.(g.getPerson(), v > .1, dt)'],
  ['public/interact/hands.js', 'st.onWalk?.(person, !!(vx || vz), dt)'],
]) assert.ok(read(file).includes(call), `${file} passes the time of its step`);

// ---- and the street contact uses it: never the time of the frame before
{
  const src = read('public/carjack/carjack.js'), at = src.indexOf('function onWalk(person, mv, dt, fromY, fall)');
  assert.ok(at > 0, 'onWalk takes the time of the step');
  const body = src.slice(at, src.indexOf('\n', at));
  assert.ok(/const step = dt > 0 \?/.test(body), 'the step time comes first, the last frame only when none was given');
  assert.ok(body.includes('contact?.walked(step)') && body.includes('fight?.walked(step, person)') && body.includes('otherWalk?.(person, mv, step)'), 'contact, fight and the bicycle all get that time');
  assert.ok(!/walked\(lastDt/.test(body) && !/bikeDt = lastDt/.test(body), 'nothing after the step is timed by the frame before');
}
console.log('run-step-time: ok');
