// Tandem skydiving at the drop zone in Chungju: the day, the climb of the aircraft, the fall, the parachute and the landing, and the module itself in a world without a page.
import assert from 'node:assert/strict';
import { visit } from './helpers/east-world.mjs';
import { EAST } from '../public/visit/east/list.js';
import { PLACES } from '../public/visit/places.js';
import * as R from '../public/visit/east/dive/plan.js';

assert.equal(PLACES.filter(p => p.id === 'dive').length, 1);
assert.ok(R.jumping(9, false, false) && R.jumping(17.9, false, false) && !R.jumping(8.5, false, false) && !R.jumping(18, false, false) && !R.jumping(12, true, false) && !R.jumping(12, false, true));
assert.deepEqual(R.JUMPS.map(j => [j.alt, j.won]), [[2300, 440000], [3300, 550000]], 'heights and prices as listed'); assert.equal(R.PULL, 1000);
{ const e = EAST.find(e => e[0] === 'dive'); assert.ok(Math.abs(e[1] - R.SITE.at[0]) < 1e-6 && Math.abs(e[2] - R.SITE.at[1]) < 1e-6 && e[3] >= 5000); }
// ---- a whole jump over flat ground at 100 m, for both heights
const flat = () => 100;
for (const { alt } of R.JUMPS) {
  const j = R.createJump(0, 0, flat, alt), seen = {}; let maxFall = 0, far = 0, tOpen = 0, vsOpen = 0, low = Infinity;
  for (let i = 0; i < 4e5 && j.phase !== 'landed'; i++) {
    const was = j.phase; j.step(.05, 0, j.phase === 'canopy' && j.agl < 5 ? -1 : 0); seen[j.phase] = (seen[j.phase] || 0) + .05; assert.ok(Number.isFinite(j.x + j.y + j.z + j.yaw)); assert.ok(j.y >= 100 - 1e-6, 'never under the ground');
    if (j.phase === 'climb') { far = Math.max(far, Math.hypot(j.x, j.z)); assert.ok(j.speed <= R.PLANE.v + 1e-9 && j.vs <= R.PLANE.climb + 1e-9); }
    if (j.phase === 'fall') maxFall = Math.max(maxFall, -j.vs); if (was === 'fall' && j.phase === 'canopy') { tOpen = j.fallT; vsOpen = j.agl; } if (j.phase === 'canopy') low = Math.min(low, -j.vs);
  }
  assert.equal(j.phase, 'landed'); assert.ok(!j.rough, 'a flared landing is soft');
  // the climb takes as long as the rate says, and stays within a few kilometres of the field
  assert.ok(Math.abs(seen.climb - (R.PLANE.roll + alt / R.PLANE.climb)) < 60, `climb ${seen.climb.toFixed(0)} s`); assert.ok(far < 3500, `${far.toFixed(0)} m from the field`);
  // the fall: to about 190 km/h, never faster, and as long as the height says (about 28 s from 2,300 m, about 47 s from 3,300 m)
  assert.ok(maxFall > 50 && maxFall <= R.TERMINAL + 1e-6, `${(maxFall * 3.6).toFixed(0)} km/h`); const expect = (alt - R.PULL) / R.TERMINAL + 3; assert.ok(Math.abs(tOpen - expect) < 5, `fell ${tOpen.toFixed(0)} s`); assert.ok(Math.abs(j.fell - (alt - R.PULL)) < 40);
  assert.ok(vsOpen <= R.PULL && vsOpen > R.PULL - 5, 'opens at one kilometre over the ground');
  // under the parachute: three to four minutes down from one kilometre, at the sink of a tandem parachute
  assert.ok(seen.canopy > 150 && seen.canopy < 300, `${seen.canopy.toFixed(0)} s under the parachute`); assert.ok(low > 0);
}
// the first second of the fall is close to free fall without air; the throw of the aircraft dies away; W tracks across the sky; A turns left
{ const up = () => { const j = R.createJump(0, 0, flat, 2300); while (j.phase === 'climb') j.step(.05, 0, 0, true); return j; }, j = up(), y = j.y; assert.ok(j.speed === R.PLANE.v || Math.abs(Math.hypot(j.vx, j.vz) - R.PLANE.v) < 1e-6); for (let i = 0; i < 20; i++) j.step(.05); assert.ok(Math.abs(y - j.y - 4.9) < .7, `fell ${(y - j.y).toFixed(1)} m in the first second`);
  for (let i = 0; i < 200; i++) j.step(.05); assert.ok(j.speed < 2, 'the throw is gone'); const k = up(); for (let i = 0; i < 240; i++) k.step(.05, 0, 1); assert.ok(Math.abs(k.speed - R.TRACK) < 1.5, `tracking at ${k.speed.toFixed(1)} m/s`); const yaw = k.yaw; k.step(.05, 1, 0); assert.ok(k.yaw > yaw);
  // hurrying the climb changes the time, not the way
  const a = R.createJump(0, 0, flat, 2300), b = R.createJump(0, 0, flat, 2300); let ta = 0, tb = 0; while (a.phase === 'climb') { a.step(.05); ta += .05; } while (b.phase === 'climb') { b.step(.05, 0, 0, true); tb += .05; } assert.ok(tb < ta / (R.HURRY - 1)); assert.ok(Math.abs(a.y - b.y) < 1 && Math.hypot(a.x - b.x, a.z - b.z) < 30); }
// a landing without a flare is rough
{ const j = R.createJump(0, 0, flat, 2300); while (j.phase !== 'landed') j.step(.05, 0, 0, true); assert.ok(j.rough); const y = j.y; j.step(.05, 1, 1); assert.equal(j.y, y); }

// ---- the module: built, light, sold at the board, flown up, jumped, landed, and put away
const [, lat, lon, , load] = EAST.find(e => e[0] === 'dive'), w = await visit('dive', load, lat, lon, {}), [bx, bz] = w.K.xz(lat, lon); w.go(bx + 20, bz + 20).set(2026, 12, 27, 13).run(8);
assert.ok(w.mesh(), 'built'); const tri = [...w.shown].reduce((n, o) => n + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, 0), mb = [...w.shown].reduce((n, o) => n + Object.values(o.geometry.attributes).reduce((a, b) => a + b.array.byteLength, 0) + (o.geometry.index?.array.byteLength || 0), 0) / 1e6;
assert.equal(w.shown.size, 1, 'one mesh'); assert.ok(tri <= 2500, `${tri} triangles`); assert.ok(mb <= .3, `${mb} MB`);
w.go(w.P.spot.board.x + 1, w.P.spot.board.z); assert.equal(w.offers().filter(o => o.icon === '🎫').length, 2, 'two heights on sale'); w.go(w.P.spot.plane.x, w.P.spot.plane.z); assert.ok(!w.offers().some(o => o.icon === '🛩️'));
w.P.boardPlane(); assert.equal(w.P.jump, null, 'no seat without a jump paid'); assert.ok(/신청하세요/.test(w.said.at(-1)));
const real = document.createElement, made = []; document.createElement = () => { const e = { style: {}, textContent: '', remove() { e.gone = true; } }; made.push(e); return e; };
await w.P.pay(R.JUMPS[0]); assert.equal(w.won, 1e6 - 440000); assert.ok(w.offers().some(o => o.icon === '🛩️')); w.P.boardPlane(); const j = w.P.jump; assert.ok(j && w.G.st.seat, 'aboard');
const sit = (s, keys = []) => { w.G.keys = new Set(keys); for (let t = 0; t < s && w.G.st.seat; t += .05) { w.G.st.seat(.05); w.run(.05); } w.G.keys = new Set(); };
sit(30); assert.equal(j.phase, 'climb'); assert.ok(j.agl > 60 && Math.abs(w.pos.y + 1.15 - j.y) < 1e-6, `climbing: ${j.agl.toFixed(0)} m up`); assert.ok(!w.offers().length); assert.ok(/\d/.test(made[0].textContent), 'the gauge shows numbers');
sit(80, ['KeyW']); assert.notEqual(j.phase, 'climb', 'W hurries the climb'); assert.ok(/뛰었습니다/.test(w.said.join(' '))); sit(400); assert.equal(j.phase, 'landed'); assert.equal(w.P.jump, null); assert.equal(w.G.st.seat, null); assert.ok(/자유낙하했습니다/.test(w.said.at(-1)), w.said.at(-1)); assert.ok(made[0].gone);
assert.ok(w.mesh().skeleton.boneMatrices.every(Number.isFinite), 'bones');
// a jump on the map during the climb lets go; nothing flies in the evening
w.go(w.P.spot.plane.x, w.P.spot.plane.z); await w.P.pay(R.JUMPS[1]); w.P.boardPlane(); assert.ok(w.P.jump); sit(5); const far = w.pos.x + 900; w.G.st.pos.x = far; w.G.st.seat?.(.05); assert.equal(w.P.jump, null); assert.equal(w.G.st.pos.x, far);
w.set(2026, 12, 27, 20).run(1); await w.P.pay(R.JUMPS[0]); assert.ok(/지금은 강하하지 않습니다/.test(w.said.at(-1)));
w.go(w.pos.x + 9000, w.pos.z).run(1); assert.equal(w.shown.size, 0, 'put away'); w.P.dispose(); document.createElement = real;
console.log('visit-east-dive ok:', tri, 'triangles');
