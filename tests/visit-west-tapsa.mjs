// Tapsa: when spikes of ice grow and melt, the bowl of the player from one day to the next, the small tower.
import assert from 'node:assert/strict';
import { ChunkCollider, walkSupport } from '../src/streamer.js';
import { game, landmark, mapped, open, sound } from './visit-west-kit.mjs';
import * as R from '../public/visit/west/tapsa/rules.js';
import { lot } from '../public/visit/west/kit/calendar.js';
import { create } from '../public/visit/west/tapsa/index.js';
import { CAIRN, FEET, OWN, turned } from '../public/visit/west/tapsa/build.js';

// the night: 5 degrees colder at three in the morning than at nine, the same night from any hour
assert.ok(Math.abs(R.nightLow(-10, 3) - -10) < 1e-9 && R.nightLow(0, 15) === -10);
// laboratory and mountain: the most near -7, none in a mild night, still some at -10
assert.equal(R.chance(-3), 0); assert.ok(R.chance(-7.5) > R.chance(-5) && R.chance(-7.5) > R.chance(-12) && R.chance(-10) > .02);
const days = low => { let n = 0, tall = 0; for (let d = 0; d < 600; d++) for (const s of R.spikes('d' + d, low, lot)) { n++; tall = Math.max(tall, s.size); } return [n / 600, tall]; };
{ const [n, tall] = days(-9); assert.ok(n > .6 && n < 2.2, `${n} spikes a morning`); assert.ok(tall > .2 && tall <= R.TALLEST); assert.equal(days(-2)[0], 0); }
assert.equal(R.left(-3, 12), 1); assert.equal(R.left(6, 13), 0); assert.ok(R.left(2, 11) < R.left(1, 11));
assert.equal(R.ownBowl('a', 3, lot).state, 'water'); { const s = new Set(Array.from({ length: 60 }, (_, i) => R.ownBowl('x' + i, -8, lot).state)); assert.ok(s.has('ice') && s.has('spike')); }

// the tower: straight up it stands, always to the same side it falls, and the time to let go is long enough to hit
{ const T = R.createTower(); let r; for (let i = 0; i < R.STONES; i++) r = T.put(.01 * (i % 2 ? 1 : -1)); assert.equal(r, 'done'); T.clear(); r = 'stands'; for (let i = 0; i < R.STONES && r === 'stands'; i++) r = T.put(.05); assert.equal(r, 'falls'); }
for (let i = 0; i < R.STONES; i++) { let ok = 0, run = 0; for (let t = 0; t < 20; t += .01) { if (Math.abs(R.swing(t, i)) < .03) { run += .01; ok = Math.max(ok, run); } else run = 0; } assert.ok(ok > .14, `stone ${i}: ${ok.toFixed(2)} s`); }

const e = landmark('jinan-maisan-tapsa', 400); game({ x: e.x, z: e.z, ground: () => 400, landmarks: [e], hour: 8.5, tempC: -7 }); const coll = globalThis.__game.streamer.collider = new ChunkCollider(() => 400);
const v = await open('tapsa', create), G = globalThis.__game, B = v.it.c.bowls;
assert.equal(B.length, R.BOWLS); for (const q of B) { const c = Math.cos(e.ry), s = Math.sin(e.ry), lx = (q.x - e.x) * c - (q.z - e.z) * s, lz = (q.x - e.x) * s + (q.z - e.z) * c; for (const [x0, x1, z0, z1] of e.coll.filter(b => Array.isArray(b))) assert.ok(!(lx > x0 && lx < x1 && lz > z0 && lz < z1), 'no bowl inside a tower or a wall'); }
assert.match(v.destination().label, /역고드름 보기|맑은 물/);
function landing({ x, z, y }) {
  const ground = G.surfaceAt(x, z);
  const st = { pos: { x, z, y: y + .1 }, onGround: false };
  assert.ok(Math.abs(walkSupport(coll, st, x, z, 0, ground, -Infinity) - y) < .001, 'land on the stone at ' + y);
}
landing(B.own);
landing(B.cairn);
for (const [i, [a, b]] of FEET.entries()) {
  const [x, z] = turned(e, a, b + .28);
  landing({ x, z, y: B[i * R.BOWLS / FEET.length].y });
}
const events = [];
G.life = { act: kind => events.push(kind) };
v.go(B.own.x + .6, B.own.z);
const gesture = G.hands.do;
G.hands.do = async () => false;
await v.press('맑은 물');
assert.deepEqual(events, [], 'no water, no fun');
G.hands.do = gesture;
const pour = await v.press('맑은 물');
const bowl = globalThis.__god.s.visit.tapsa.bowl;
assert.ok(bowl.day);
assert.deepEqual(events, ['fun'], 'finishing the pour gives fun now');
await pour.run();
assert.equal(globalThis.__god.s.visit.tapsa.bowl, bowl, 'a stale offer cannot replace the water');
await v.press('내가 떠');
assert.ok(G.said.at(-1).includes('밤이'));
assert.deepEqual(events, ['fun'], 'no repeat for peeking before morning');
bowl.day = '2026-01-01'; v.run(1); assert.ok(bowl.state, 'another day decides'); assert.match(v.destination().label, /내가 떠/); await v.press('내가 떠'); assert.equal(globalThis.__god.s.visit.tapsa.bowl, undefined);
v.go(B.cairn.x + .6, B.cairn.z); await v.press('돌탑'); assert.match(v.destination().label, /내려놓기/); let n = 0; for (let k = 0; k < 4000 && !G.said.at(-1).includes('일곱 층') && !G.said.at(-1).includes('와르르'); k++) { v.run(.01, .01); if (Math.abs(v.it.mesh.skeleton.boneMatrices[(v.it.c.stage.pieces.get('stone' + n)?.bone ?? 1) * 16 + 12] + v.it.mesh.position.x - B.cairn.x) < .008) { await v.press('내려놓기'); n++; } }
assert.ok(G.said.at(-1).includes('일곱 층'), G.said.at(-1)); assert.ok(G.purse.xp > 0); assert.equal(v.it.people.list.length, 4); G.hour = 20; v.run(1); assert.equal(v.it.people.list.length, 0);
sound(v, 'tapsa'); console.log(`visit-west-tapsa ok: ${v.triangles} triangles`);

// the slabs with the bowls keep off the mapped path and the paving beside it
{ const e = landmark('jinan-maisan-tapsa', 400); for (const [x, z] of [...FEET, OWN, CAIRN]) { const at = turned(e, x, z), { road } = await mapped(...at, 10); assert.ok(road > 4, `a slab ${road.toFixed(1)} m from the path`); } }
