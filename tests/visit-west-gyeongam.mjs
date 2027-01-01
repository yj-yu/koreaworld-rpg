// Gyeongam-dong: the track keeps clear of every wall of the map, a walk on the rail is measured, a dalgona wants the right moment three times.
import assert from 'node:assert/strict';
import { game, mapped, open, sound } from './visit-west-kit.mjs';
import * as R from '../public/visit/west/gyeongam/rules.js';
import { STAND, STORY } from '../public/visit/west/gyeongam/build.js';
import { create } from '../public/visit/west/gyeongam/index.js';

assert.ok(R.LENGTH > 240 && R.LENGTH < 500); let narrow = 9; for (let s = 0; s <= R.LENGTH; s += 2) { const p = R.at(s), m = await mapped(p.x, p.z, 5); narrow = Math.min(narrow, m.clear); assert.ok(m.clear > R.GAUGE / 2 + .04, `${s} m: wall ${m.clear.toFixed(2)} m from the middle`); const f = R.find(p.x, p.z); assert.ok(Math.abs(f.s - s) < .01 && Math.abs(f.off) < .01); }
for (const q of [STAND, STORY]) { const p = R.at(q.s, q.off), m = await mapped(p.x, p.z, 5); assert.ok(m.clear > .1, `${JSON.stringify(q)} ${m.clear}`); } { const p = R.at(50, .7); assert.ok(R.find(p.x, p.z).off > .69 && p.z > R.at(50).z, 'positive is south'); }
// the rail
{ const w = R.createRailWalk(); let got = null; for (let s = 0; s < 12; s += .1) w.step(.07, { s, off: .72 }); assert.ok(Math.abs(w.metres - 11.9) < .2); w.step(.1, { s: 12, off: .3 }); w.step(.1, { s: 12.1, off: .7 }); assert.ok(w.metres > 11, 'a short wobble is forgiven'); for (let i = 0; i < 6; i++) got = w.step(.1, { s: 12, off: 0 }) || got; assert.equal(got, 'off'); assert.equal(w.metres, 0); }
// the sweet: at(seconds) for soda, press and stamp
const make = (soda, press, stamp) => { const d = R.createDalgona(), log = []; for (let t = 0, p = 0, last = 0; t < 60 && d.part !== 'done' && d.part !== 'lost'; t += .05) { const was = d.part; d.step(.05); if (was !== d.part) { last = t; } if (d.part === 'melt' && t >= soda || d.part === 'cool' && t - last >= press || d.part === 'flat' && t - last >= stamp) { if (d.next()) { log.push(d.part); last = t; } } p++; } return d; };
const clear = (R.MELT - 60) / 16; assert.equal(make(clear + .3, 2, 1).stars, 3); assert.equal(make(clear - 1, 2, 1).why, 'gritty'); assert.equal(make(clear + 1.6, 2, 1).why, 'bitter'); assert.equal(make(clear + .3, .4, 1).why, 'sticky'); assert.equal(make(clear + .3, 7, 1).why, 'cracked'); assert.equal(make(99, 1, 1).part, 'lost');
let time = 0; for (let t = 0; t < 14; t += .02) if (make(t, 2, 1).stars === 3) time += .02; assert.ok(time > .8 && time < 2.5, `${time.toFixed(2)} s for the soda`);

const map = (await mapped(-21470, 175874, 140)).buildings.map(b => { const P = b.pts, X = P.filter((_, i) => !(i & 1)), Z = P.filter((_, i) => i & 1); return { pts: P, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), top: b.h }; }), spot = R.at(100);
const g = game({ x: spot.x, z: spot.z, hour: 14 }); g.streamer.collider.byChunk = new Map([['-44,351', map], ['-43,351', map]]); const v = await open('gyeongam', create), S = v.it.c.spots; assert.equal(v.it.people.list.length, 8); v.run(20); for (const q of v.it.people.list) assert.ok(Math.abs(R.find(q.x, q.z).off) < 2.3, 'people stay in the lane');
assert.match(v.destination().label, /달고나 만들기/);
v.go(S.guest.x, S.guest.z); await v.press('달고나 만들기'); assert.match(v.destination().label, /소다/); v.run(clear + .3); await v.press('소다'); v.run(1.8); v.run(2.2); await v.press('누르기'); v.run(.8); await v.press('별'); assert.ok(g.said.at(-1).includes('대장'), g.said.at(-1)); v.run(6);
for (let s = 60; s < 95; s += .25) { const p = R.at(s, .72); g.st.pos.set(p.x, 0, p.z); v.run(.1); } const q = R.at(95, 0); g.st.pos.set(q.x, 0, q.z); v.run(1); assert.ok(globalThis.__god.s.visit.gyeongam.rail >= 30, 'the rail walk is kept'); sound(v, 'gyeongam'); console.log(`visit-west-gyeongam ok: ${R.LENGTH.toFixed(0)} m, walls from ${narrow.toFixed(2)} m, ${v.triangles} triangles`);
