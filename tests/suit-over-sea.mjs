// The sky suit over water that is not the Han (src/autofly.js). Every water cell had the Han's level, 3.55 m: over the sea at Haeundae
// the suit could not come lower than 4.5 m over the water, rose 3.3 m in one frame where the sand ends, and its spray was made 3.5 m
// up in the air. The water below is now where the swimmer finds it (public/swim/swim.js waterAt).
// Run: node tests/suit-over-sea.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Vector3 } from 'three';
import { createFlightStep } from '../src/autofly.js';

const coll = { roofAt: () => -1e9, roadCeilAt: () => Infinity, push() {}, slideFlight: () => false };
// a beach: sand that falls from 2.5 m to 0.5 m towards the water, the sea from x = 0 at 0 m
const sand = x => x >= 0 ? 0 : Math.min(2.5, .5 - x * .02), isSea = x => x >= 0;
const world = { ground: (x, z) => sand(x), cover: (x, z) => isSea(x) ? 3 : 8 };
function suit(start, v, { ground = world.ground, cover = world.cover } = {}) {
  const pos = new Vector3(...start), flyVel = new Vector3(...v), st = { pos, flyVel, camPitch: 0, camYaw: 0 };
  const step = createFlightStep(st, new Vector3(), coll, ground, cover, ground, () => {});
  return { pos, flyVel, step: (keys = [0, 0, false, 0], dt = 1 / 60) => step(dt, keys, pos.y - ground(pos.x, pos.z)) };
}
const down = [0, 0, false, -1];
// what swim.js answers: the sea lies at the ground height, the Han at its own level over a bed that is lower, a mountain lake where it is
const sea = { waterAt: (x, z) => isSea(x) ? { S: 0, deep: true, f: null, han: false } : null };
assert.match(readFileSync(new URL('../public/swim/swim.js', import.meta.url), 'utf8'), /return \{ S: g, deep: true, f: null, han: false \};/, 'swim.js still puts open water at the ground height');
assert.match(readFileSync(new URL('../public/swim/swim.js', import.meta.url), 'utf8'), /const S = G\.hanRiver\.waterY \?\? 3\.55; return \{ S, deep: g < S - \.1/, 'and the Han at its own level');

{ // out over the sea, holding "down": as low as over land, and in at the water's own height
  globalThis.__game = { swim: sea };
  const s = suit([40, 12, 0], [0, 0, 0]); let low = 99, f;
  for (let i = 0; i < 600; i++) { f = s.step(down); low = Math.min(low, s.pos.y); if (f.touch === 3 || f.land !== null) break; }
  assert.ok(low < 1.06, `the suit comes down to a metre over the sea, not 4.5 m: ${low.toFixed(2)}`);
  assert.equal(f.touch, 3, 'held down on the water it goes in'); assert.ok(Math.abs(s.pos.y) < 1e-9, `at the water's height: ${s.pos.y}`);
}
{ // low over the sand and out to sea at 12 m/s: no step up where the water begins, and the spray is made on the water
  globalThis.__game = { swim: sea };
  const s = suit([-60, sand(-60) + 1, 0], [12, 0, 0]); let rise = 0, last = s.pos.y, f, wet = 0, over = 99;
  for (let i = 0; i < 600; i++) { s.flyVel.set(12, -1, 0); f = s.step(); rise = Math.max(rise, s.pos.y - last); last = s.pos.y; if (f.wet) { wet++; over = Math.min(over, s.pos.y); } }
  assert.ok(wet > 100, 'it came over the water'); assert.ok(rise < .05, `no step up at the waterline: ${rise.toFixed(2)} m in one frame`);
  assert.ok(over < 1.06, `and it flies on a metre over the sea: ${over.toFixed(2)}`);
  const fast = suit([30, 2, 0], [40, 0, 0]); f = fast.step([1, 0, false, 0]);
  assert.equal(f.skim, 0, 'skimming at speed: the spray is asked for at the height of the sea');
}
{ // the Han as before, a lake in the hills at its own height, a tidal flat (cover says water, nobody swims: no answer) at the ground
  globalThis.__game = { swim: { waterAt: () => ({ S: 3.55, deep: true, han: true }) } };
  const han = suit([0, 8, 0], [0, 0, 0], { ground: () => 3.2, cover: () => 3 }); let f; for (let i = 0; i < 600; i++) { f = han.step(down); if (f.touch === 3) break; }
  assert.ok(f.touch === 3 && Math.abs(han.pos.y - 3.55) < 1e-9, `the Han: ${han.pos.y}`);
  globalThis.__game = { swim: { waterAt: () => ({ S: 120, deep: true, han: false }) } };
  const lake = suit([0, 126, 0], [0, 0, 0], { ground: () => 120, cover: () => 3 }); for (let i = 0; i < 600; i++) { f = lake.step(down); if (f.touch === 3) break; }
  assert.ok(f.touch === 3 && Math.abs(lake.pos.y - 120) < 1e-9, `a lake at 120 m: ${lake.pos.y}`);
  globalThis.__game = { swim: { waterAt: () => null } };
  const flat = suit([0, 6, 0], [0, 0, 0], { ground: () => .3, cover: () => 3 }); let low = 99; for (let i = 0; i < 300; i++) { flat.step(down); low = Math.min(low, flat.pos.y); }
  assert.ok(low < 1.4, `over a flat that is no water to swim in the floor is the ground: ${low.toFixed(2)}`);
}
{ // before the swim module is in (it loads a moment after the start) every water is the Han, as it was
  globalThis.__game = {};
  const s = suit([40, 12, 0], [0, 0, 0]); let f; for (let i = 0; i < 600; i++) { f = s.step(down); if (f.touch === 3) break; }
  assert.ok(f.touch === 3 && Math.abs(s.pos.y - 3.55) < 1e-9, `no module yet: ${s.pos.y}`);
  delete globalThis.__game;
  const t = suit([40, 12, 0], [0, 0, 0]); for (let i = 0; i < 600; i++) { f = t.step(down); if (f.touch === 3) break; }
  assert.ok(f.touch === 3 && Math.abs(t.pos.y - 3.55) < 1e-9, 'and with no game object at all (the PC session, the tests)');
}
console.log('suit-over-sea: OK (the sea at 0 m, the Han at 3.55 m, a lake at 120 m, a flat at its ground)');
process.exit(0);
