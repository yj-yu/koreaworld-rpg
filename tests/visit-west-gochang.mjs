// Gochang Eupseong: the wall of the map can be walked all the way round, the stone falls when the player runs, laps count, days of the old calendar.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { game, landmark, open, sound } from './visit-west-kit.mjs';
import * as R from '../public/visit/west/gochang/rules.js';
import { createPath, floors } from '../public/visit/west/gochang/wall.js';
import { create } from '../public/visit/west/gochang/index.js';
import { lunarDate } from '../public/lib/kr-holidays.js';

// the custom: a leap month, most of all its 6th, 16th and 26th day
const on = iso => R.kindOf(lunarDate(Date.parse(iso + 'T03:00Z')));
assert.equal(on('2025-07-30'), 'best'); assert.equal(on('2025-08-01'), 'leap'); assert.equal(on('2026-10-18'), 'feast'); assert.equal(on('2026-12-26'), 'plain');
assert.ok(R.walkers('best', 11).n > R.walkers('plain', 11).n && R.walkers('best', 2).n === 0); assert.ok(R.isOpen(5) && R.isOpen(21.9) && !R.isOpen(22));

// the stone: a walk of ten minutes holds it, a run does not
const hold = (speed, s) => { const b = R.createBalance(); for (let t = 0; t < s; t += .05) if (b.step(.05, { speed })) return t; return null; };
assert.equal(hold(1.4, 600), null); assert.ok(hold(5, 20) > 1 && hold(5, 20) < 5);
{ const b = R.createBalance(); b.step(1, { speed: 5 }); b.step(1, { speed: 5 }); const s = b.shake; for (let i = 0; i < 40; i++) b.step(.1, { speed: 0 }); assert.ok(s > .5 && b.shake === 0, 'standing still calms it'); }

// laps: both ways, not by jumping along the wall
const walk = (lap, from, to, step = 8) => { const got = []; for (let s = from; from < to ? s <= to : s >= to; s += from < to ? step : -step) got.push(lap.step(s)); return got; };
{ const L = R.createLap(1400); assert.equal(walk(L, 2, 1398).filter(g => g === 'lap').length, 1); L.step(1); assert.equal(walk(L, 2, 1398).filter(g => g === 'lap').length, 1, 'over the gate and round again the same way'); assert.ok(walk(L, 1398, 2).includes('lap')); }
{ const L = R.createLap(1400); walk(L, 3, 60); L.step(700); L.step(1390); assert.equal(L.way, 1); assert.ok(L.gone < 70, 'a leap counts for nothing'); }
{ const L = R.createLap(1400), M = (walk(L, 0, 600), R.createLap(1400, L.state())); assert.equal(walk(M, 592, 1398).includes('lap'), true, 'the way done is kept'); }

// the wall itself: floors meet without a step, they lie on the boxes of the landmark, and the ring is long enough
const data = JSON.parse(fs.readFileSync('public/visit/west/gochang/wall.json', 'utf8')), fort = landmark('fort-gochang-eupseong', 60), path = createPath(data, fort.ry, fort.x, fort.z, fort.y);
assert.ok(path.length > 1400 && path.length < R.REAL_M, `${path.length} m`); data.pieces.forEach((p, i) => { assert.deepEqual(fort.coll[18 + i].pts.flat(), p.slice(0, 8)); assert.equal(fort.coll[18 + i].h, Math.min(p[8], p[9])); });
fort.plat = floors(data, fort.ry); const g = game({ ground: () => 0, landmarks: [fort] }); let worst = 0, last = null;
for (let s = 1; s < path.length - 1; s += .25) { const a = path.at(s), y = g.surfaceAt(a.x, a.z, last ?? a.y); if (last != null) worst = Math.max(worst, Math.abs(y - last)); last = y; assert.ok(Math.abs(y - a.y) < .75, `${s} m: floor ${y.toFixed(2)}, path ${a.y.toFixed(2)}`); }
assert.ok(worst <= .5, `highest step on the wall ${worst.toFixed(2)} m, the feet manage half a metre`);

// played: lift the stone, walk along, run, pick it up again
fort.plat = []; game({ x: fort.x, z: fort.z, ground: () => 60, landmarks: [fort], hour: 11 }); const v = await open('gochang', create), G = globalThis.__game, s = v.it.state;
assert.match(v.destination().label, /돌 머리에/);
for (const q of s.spots.stairs) assert.ok(Math.hypot(q.x - fort.x, q.z - fort.z) < 30); v.go(s.spots.pile.x, s.spots.pile.z); await v.press('돌 머리에'); assert.ok(v.it.state.stone.on && G.carried.includes('stone_on_head'));
assert.equal(v.it.destination(), null, 'do not guide the new walker back to drop the stone');
for (let m = 2; m < 140; m += 2) { const a = s.path.at(m); G.st.pos.set(a.x, a.y, a.z); v.run(.4); } assert.ok(v.it.state.lap.best > 110, JSON.stringify(v.it.state.lap)); assert.ok(v.it.people.list.length > 0, 'others are on the wall'); for (const q of v.it.people.list) assert.ok(s.path.find(q.x, q.z).d < 2, 'they stay on the wall');
G.velVec.set(5, 0, 0); v.run(6); assert.equal(v.it.state.stone.lying, true, 'running lets it fall'); G.velVec.set(0, 0, 0);
assert.match(v.destination().label, /다시/); assert.equal(v.destination().x, v.it.state.stone.x);
G.st.pos.set(v.it.state.stone.x, v.it.state.stone.y, v.it.state.stone.z); await v.press('다시'); assert.ok(v.it.state.stone.on);
sound(v, 'gochang'); assert.equal(fort.plat.length, 0, 'the floors go away with the place');
console.log(`visit-west-gochang ok: ${data.pieces.length} pieces, ${path.length.toFixed(0)} m, highest step ${worst.toFixed(2)} m, ${v.triangles} triangles`);
