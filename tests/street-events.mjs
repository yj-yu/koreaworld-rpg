// What people in the street do about something that happened: public/npc/street-events.js. Run: node tests/street-events.mjs
import assert from 'node:assert/strict';
import { createStreetEvents, respond, away, KINDS } from '../public/npc/street-events.js';
let t = 10; const S = createStreetEvents(() => t);
const b = S.post('blast', 0, 0);
assert.equal(S.post('blast', 0, 0), b, 'the same blast is one event');
assert.equal(S.post('nothing', 0, 0), null); assert.equal(S.post('crash', NaN, 0), null);
assert.equal(S.at(20, 0), b); assert.equal(S.at(500, 0), null); assert.equal(S.at(20, 0, 40), null, 'not from a bridge far above');
const share = (e, d, n = 4000, age = 35, b5) => { const c = {}; for (let i = 0; i < n; i++) { const r = respond(e, i * 7919, d, age, b5), k = r?.act || 'none'; c[k] = (c[k] || 0) + 1 / n; } return c; };
const near = share(b, 12), mid = share(b, 75), far = share(b, 130);
assert.ok(near.duck > .5 && near.duck + near.flee > .999, 'everybody close to a blast ducks or runs');
assert.ok(!mid.flee && mid.film + mid.watch + mid.call > .15 && mid.glance > .2, 'further away some stop, most look and walk on');
assert.ok((far.none || 0) + far.glance > .6, 'far away it is a noise');
const hit = S.post('hit', 100, 0), h = share(hit, 9);
assert.ok(h.help > .03 && h.help < .3 && h.call > .03, 'a few help or call, most look on'); assert.ok(!h.flee);
assert.ok(!share(hit, 9, 4000, 8).help && !share(hit, 9, 4000, 8).film, 'children neither help nor film');
assert.deepEqual(respond(hit, 77, 9), respond(hit, 77, 9), 'same person, same event, same answer');
for (let i = 0; i < 500; i++) { const r = respond(b, i, 10, 75); assert.ok(r.speed < 2.6, 'old people do not sprint'); assert.ok(r.delay > 0 && r.delay < 1.6); }
const boom = share(S.post('boom', 0, 900), 80); assert.ok(boom.glance > .5 && !boom.film && !boom.flee, 'a bang from the sky only turns heads');
const c = S.post('danger', 0, 0, { vx: 0, vz: 12, who: 1 }), a = away(c, .5, 8); assert.ok(a.x > .85 && a.z < .5, 'sideways out of the path of a car, not along it');
const q = away(b, 3, 4); assert.ok(Math.abs(q.x - .6) < 1e-9 && Math.abs(q.z - .8) < 1e-9);
for (let i = 0; i < 40; i++) S.post('crash', i * 50, 500); assert.ok(S.list.length <= 12);
t += 1000; S.live(); assert.equal(S.any, false);
for (const k in KINDS) assert.ok(KINDS[k].run < KINDS[k].r);
console.log('street events ok');
