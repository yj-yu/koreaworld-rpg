// Hair of the realistic people: it trails while walking, swings on after a stop, comes to rest, and never flies off.
import assert from 'node:assert/strict';
import { createSwing } from '../public/people/swing.js';

const run = (fps, plan) => { const s = createSwing(3); let z = 0, yaw = 0, most = 0; const marks = []; for (const [sec, v, spin] of plan) { for (let k = 0, n = Math.round(sec * fps); k < n; k++) { z += v / fps; yaw += spin / fps; const o = s.step(1 / fps, 0, z, yaw); assert(o.every(Number.isFinite)); most = Math.max(most, Math.hypot(o[0], o[2])); } marks.push([...s.out]); } return { marks, most, s }; };

for (const fps of [20, 30, 60, 120]) {
  const { marks: [still, walk, stop, rest, turn, calm], most } = run(fps, [[2, 0, 0], [3, 1.3, 0], [.2, 0, 0], [4, 0, 0], [.4, 0, 3], [4, 0, 0]]);
  assert(Math.hypot(still[0], still[2]) < .02, 'hair hangs still'); assert(walk[2] < -.02 && walk[2] > -.09, `trails behind: ${walk[2]}`); assert(stop[2] > .02, 'swings on after a stop');
  assert(Math.hypot(rest[0], rest[2]) < .02, 'comes to rest'); assert(turn[3] < -.2, 'lags behind a turn'); assert(Math.abs(calm[3]) < .01); assert(most <= .16, 'stays near the body');
}
{ const { s } = run(60, [[1, 1.3, 0]]); s.step(1 / 60, 500, 900, 2); assert(s.out.every(x => Math.abs(x) < 1e-4), 'a jump across the city does not throw the hair'); assert.equal(s.step(0, 1, 1, 0), s.out); }
console.log('people-swing: ok');
