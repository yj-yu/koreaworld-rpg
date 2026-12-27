// Skiing at Yongpyong and the other mapped resorts: the mapped runs and lifts, the calendar, how a ski glides, and the module itself in a world without a page.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { visit } from './helpers/east-world.mjs';
import { EAST } from '../public/visit/east/list.js';
import { PLACES } from '../public/visit/places.js';
import * as W from '../public/visit/east/when.js';
import * as R from '../public/visit/east/ski/plan.js';
import { CELL, HALF } from '../public/visit/east/ski/snow.js';

const day = (y, m, d, h = 12) => ({ ...W.dateOf(W.dayNumber(y, m, d)), h }), D = JSON.parse(fs.readFileSync(new URL('../public/data/ski/yongpyong.json', import.meta.url), 'utf8'));
assert.equal(PLACES.filter(p => p.id === 'ski').length, 1);

// ---- the data: every run falls, every lift climbs, the pylons stand on their lifts
assert.ok(D.runs.length >= 30 && D.lifts.length >= 12 && /OpenStreetMap/.test(D.src));
for (const r of D.runs) assert.ok(r.top >= r.low && r.length >= 60 && r.pts.length >= 4, r.name);
for (const l of D.lifts) assert.ok(l.top > l.low && R.LIFT[l.kind], l.name);
const { runs, lifts } = R.layout(D);
for (const r of runs) assert.ok(Math.abs(r.line.length - r.length) < r.length * .01 + 2, `${r.name}: ${r.line.length} m in the game, ${r.length} m on the map`);
for (const l of lifts) { assert.ok(l.name, 'a lift takes the name of its run'); assert.ok(l.posts.length >= 3 && l.posts.every((p, i) => !i || p.s > l.posts[i - 1].s), l.name + ' pylons in order'); }
assert.ok(lifts.reduce((n, l) => n + l.posts.filter(p => !p.est).length, 0) > 100, 'mapped pylons');
{ const red = runs.find(r => r.name === '레드'), p = red.line.at(300); assert.equal(R.runAt(runs, p.x + 10, p.z).name.slice(0, 1), '레'); assert.equal(R.runAt(runs, p.x + 4000, p.z), null); assert.ok(['중급', '상급'].includes(R.gradeOf(red))); assert.equal(R.gradeOf(runs.find(r => r.name === '옐로우')), '초급'); }
// the circles that keep the forest off the runs are in the list of the worker
{ const T = JSON.parse(fs.readFileSync(new URL('../public/data/landmark-tree-clear.json', import.meta.url), 'utf8')), mine = T.circles.filter(c => /스키 슬로프/.test(c[3])); assert.ok(mine.length > 3000 && mine.length < 4000, `${mine.length} circles`); }
// ---- the other resorts: one data file and one place each, mapped runs that fall and lifts that climb, a base and a reach inside the place
const OTHER = fs.readdirSync(new URL('../public/data/ski/', import.meta.url)).map(f => f.slice(0, -5)).filter(id => id !== R.HOME);
assert.deepEqual(EAST.filter(e => e[0].startsWith('ski-')).map(e => e[0].slice(4)).sort(), OTHER.sort()); assert.ok(OTHER.length >= 9);
for (const id of OTHER) {
  const d = JSON.parse(fs.readFileSync(new URL(`../public/data/ski/${id}.json`, import.meta.url), 'utf8')), [, lat, lon, reach] = EAST.find(e => e[0] === 'ski-' + id), L = R.layout(d);
  assert.ok(d.id === id && d.name && d.runs.length >= 5 && d.lifts.length >= 3 && /OpenStreetMap/.test(d.src), id); assert.ok(Math.abs(lat - d.mid[0]) < 1e-4 && Math.abs(lon - d.mid[1]) < 1e-4 && reach >= d.reach + 2000, id + ' place');
  assert.ok(Math.hypot((d.base[0] - lat) * 110950, (d.base[1] - lon) * 88237) < d.reach, id + ' base'); for (const r of d.runs) assert.ok(r.top >= r.low && r.length >= 60, id); for (const l of d.lifts) assert.ok(l.top > l.low && R.LIFT[l.kind], id);
  for (const l of L.lifts) assert.ok(l.name && l.posts.length >= 2 && l.posts.every((p, i) => !i || p.s > l.posts[i - 1].s), id + ' ' + l.name);
  assert.equal(R.first(2026, id), W.dayNumber(2026, 11, 27), 'the announced day is that of Yongpyong only');
}

// ---- the season as announced, the hours of the day and of the night
assert.ok(!R.inSeason(day(2026, 11, 21)) && R.inSeason(day(2026, 11, 22)) && R.inSeason(day(2027, 3, 31)) && !R.inSeason(day(2027, 4, 1)) && !R.inSeason(day(2026, 7, 15)));
assert.equal(R.session(day(2026, 12, 27, 13)), 'day'); assert.equal(R.session(day(2026, 12, 27, 17)), ''); assert.equal(R.session(day(2026, 12, 27, 19)), 'night'); assert.equal(R.session(day(2026, 12, 27, 23)), '');
assert.equal(R.session(day(2026, 11, 25, 19)), '', 'no night skiing before 4 December'); assert.equal(R.session(day(2026, 12, 4, 19)), 'night'); assert.equal(W.dateOf(R.first(2027)).dow, 5);

// ---- the glide on a plane of 15 degrees
const plane = deg => (x, z) => -Math.tan(deg * Math.PI / 180) * z, go = (g, s, steer = 0, pedal = 0, soft = 0) => { for (let t = 0; t < s; t += 1 / 60) g.step(1 / 60, steer, pedal, soft); return g; };
for (const kind of ['ski', 'board']) {
  const a = go(R.createGlide(kind, 0, 0, 0, plane(15)), 60), kmh = a.v * 3.6; assert.ok(kmh > 60 && kmh < 100, `${kind} straight down: ${kmh} km/h`);
  assert.ok(Math.abs(a.drop - a.z * Math.tan(15 * Math.PI / 180)) < 1 && a.y === plane(15)(a.x, a.z) && !a.falls, 'stays on the ground');
  const tuck = go(R.createGlide(kind, 0, 0, 0, plane(15)), 60, 0, 1); assert.ok(tuck.v > a.v * 1.25, 'a tuck is faster');
  assert.equal(go(tuck, 12, 0, -1).v, 0, 'the brake stops it on the slope'); assert.equal(go(R.createGlide(kind, 0, 0, 0, plane(1)), 20).v, 0, 'nothing slides on 1 degree');
  const up = go(R.createGlide(kind, 0, 0, Math.PI, plane(15)), 20); assert.ok(up.v === 0 && up.z > -.01, 'never uphill by itself');
  const deep = go(R.createGlide(kind, 0, 0, 0, plane(15)), 60, 0, 0, .3); assert.ok(deep.v < 1, 'deep snow under the trees holds it');
  // a turn held to the left comes round across the hill and the edge holds no more than it can
  const turn = R.createGlide(kind, 0, 0, 0, plane(15)); go(turn, 6); const v = turn.v; go(turn, 1.2, 1); assert.ok(turn.yaw > .15 && turn.lean > .2 && turn.lean < Math.atan(R.GEAR[kind].grip) + .01 && turn.v < v + 2, `${kind} turn ${turn.yaw} ${turn.lean}`);
  const flat = go(R.createGlide(kind, 0, 0, 0, plane(0)), 15, 0, 1); assert.ok(flat.v > 1 && flat.v <= R.GEAR[kind].push + .01, 'pushing along the flat');
}
// over an edge: off the ground, down again, and on a hard landing into the snow
{ const cliff = h => (x, z) => (z < 60 ? -.25 * z : -15 - h - .25 * (z - 60)), g = R.createGlide('ski', 0, 0, 0, cliff(1.5)); let flew = 0; for (let t = 0; t < 30 && g.z < 120; t += 1 / 60) { g.step(1 / 60); if (g.air) flew++; assert.ok(g.y >= cliff(1.5)(g.x, g.z) - 1e-6); } assert.ok(flew > 5 && !g.falls && g.hang > .2, `in the air for ${g.hang} s`);
  const hard = R.createGlide('ski', 0, 0, 0, cliff(14)); for (let t = 0; t < 30 && hard.z < 120 && !hard.falls; t += 1 / 60) hard.step(1 / 60); assert.equal(hard.falls, 1); assert.equal(go(hard, 1).v, 0); go(hard, 6); assert.ok(hard.v > 1, 'up and on again'); }
{ const g = go(R.createGlide('ski', 0, 0, 0, plane(15)), 5); assert.equal(g.bump(0, 0), true); assert.ok(g.fell > 0 && g.v === 0 && g.z === 0); }

// ---- the module: built in season and out of it, light, and put away
const real = { fetch: globalThis.fetch, make: document.createElement, base: document.baseURI }, ctx = new Proxy({}, { get: (t, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : typeof k === 'string' && /^[a-z]/.test(k) ? () => {} : undefined), set: () => true });
globalThis.fetch = async u => ({ ok: true, json: async () => JSON.parse(fs.readFileSync(new URL('../public/data/ski/' + String(u).split('/').pop(), import.meta.url), 'utf8')) }); document.baseURI = 'http://x/'; document.createElement = t => (t === 'canvas' ? { width: 0, height: 0, getContext: () => ctx } : real.make(t));
const [, lat, lon, reach, load] = EAST.find(e => e[0] === 'ski');
for (const at of [[2026, 12, 27, 13], [2026, 7, 15, 13]]) {
  const w = await visit('ski', load, lat, lon, { at: W.xz ? undefined : null }), [bx, bz] = w.K.xz(R.LAT, R.LON), winter = at[1] === 12; w.go(bx + 40, bz + 40).set(...at).run(8);
  assert.ok(w.mesh(), 'built'); const tri = [...w.shown].reduce((n, o) => n + (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3, 0), mb = [...w.shown].reduce((n, o) => n + Object.values(o.geometry.attributes).reduce((a, b) => a + b.array.byteLength, 0) + (o.geometry.index?.array.byteLength || 0), 0) / 1e6;
  assert.equal(w.shown.size, winter ? 2 : 1, 'the mesh, and the sheet of snow in season'); assert.ok(tri <= 20000, `${tri} triangles`); assert.ok(mb <= 2, `${mb} MB`); assert.equal(!!w.P.snow, winter); assert.ok((2 * HALF) ** 2 * 2 <= 12000 && CELL === 10);
  if (process.env.SHOW) console.log(at.join(' '), tri, mb.toFixed(2), w.offers().map(o => o.label));
  const label = () => w.offers().map(o => o.icon).join('');
  w.go(w.P.spot.board.x + 1, w.P.spot.board.z); assert.ok(label().includes('🎿'), 'the board'); assert.equal(label().includes('🎫'), winter);
  if (winter) {
    // nothing rides without a ticket; a ticket and a board, then up the Yellow lift and down again
    const l = w.P.lifts.find(l => l.name === '레드'), a = l.line.at(1); w.go(a.x, a.z); w.P.lift1(l); assert.equal(w.P.lift, null); assert.ok(/리프트권이 없습니다/.test(w.said.at(-1)));
    await w.P.pass(); await w.P.rent('board'); assert.equal(w.won, 1e6 - R.PRICE.pass - R.PRICE.rent); w.P.lift1(l); assert.ok(w.P.lift && w.G.st.seat, 'on the chair');
    const sit = s => { for (let t = 0; t < s; t += .05) { w.G.st.seat?.(.05); w.run(.05); } }; sit(l.length / l.rule.v * .5); assert.ok(Math.abs(w.P.lift.s - l.length / 2) < l.rule.gap + 1, `half way after half the time: ${w.P.lift.s}`);
    sit(l.length / l.rule.v * .5 + 4); await new Promise(r => setTimeout(r, 5)); assert.equal(w.P.lift, null); const top = l.line.at(l.length); assert.ok(Math.hypot(w.pos.x - top.x, w.pos.z - top.z) < 60 && !w.G.streamer.collider.hits(w.pos, .35), 'set down on open ground at the upper station');
    assert.equal(w.P.glide?.kind, 'board', 'the board goes on by itself'); w.G.keys = new Set(['KeyW']); sit(5); assert.ok(w.P.glide.v > 1 && w.P.glide.v <= R.GEAR.board.push + .01, `pushing: ${w.P.glide.v} m/s, falls ${w.P.glide.falls}, far ${w.P.glide.far}`); w.G.keys.clear(); sit(8);
    const off = w.offers().find(o => o.icon === '🧦'); assert.ok(off, 'the board comes off when it stands'); off.run(); assert.equal(w.P.glide, null); assert.equal(w.G.st.seat, null);
    // a jump on the map while gliding: the ride lets go and does not pull the player back
    w.P.wear('board'); assert.ok(w.P.glide); const far = [w.pos.x + 500, w.pos.z]; w.G.st.pos.x = far[0]; w.G.st.seat?.(.05); assert.equal(w.P.glide, null, 'let go'); assert.equal(w.G.st.pos.x, far[0]); assert.equal(w.G.st.seat, null); w.go(a.x, a.z);
    assert.ok(w.mesh().skeleton.boneMatrices.every(Number.isFinite), 'bones'); assert.equal(R.session(day(2026, 12, 27, 3)), ''); w.set(2026, 12, 27, 3).run(1); w.P.lift1(l); assert.equal(w.P.lift, null, 'no lift at night');
  }
  w.go(w.pos.x + 9000, w.pos.z).run(1); assert.equal(w.shown.size, 0, 'put away'); assert.equal(w.G.streamer.collider.extra.length, 0); assert.equal(w.P.snow, null); w.P.dispose();
}
// every other resort: wakes at its own base, sells and rents, carries up its first lift, sets down on open ground, and is put away
for (const id of OTHER) {
  const [, lat, lon, , load] = EAST.find(e => e[0] === 'ski-' + id), d = JSON.parse(fs.readFileSync(new URL(`../public/data/ski/${id}.json`, import.meta.url), 'utf8'));
  const w = await visit('ski-' + id, load, lat, lon, { at: W.xz ? undefined : null }), [bx, bz] = w.K.xz(...d.base); w.go(bx + 30, bz + 30).set(2026, 12, 27, 13).run(8);
  assert.ok(w.mesh() && w.P.snow, id + ' built'); assert.equal(w.shown.size, 2); w.go(w.P.spot.board.x + 1, w.P.spot.board.z); assert.ok(w.offers().some(o => o.icon === '🎫'), id + ' sells a pass at the board');
  const l = w.P.lifts[w.P.lifts.length - 1], a = l.line.at(1); await w.P.pass(); await w.P.rent('ski'); w.go(a.x, a.z); w.P.lift1(l); assert.ok(w.P.lift, id + ' lift');
  for (let t = 0; t < l.length / l.rule.v + 6; t += .05) { w.G.st.seat?.(.05); w.run(.05); } await new Promise(r => setTimeout(r, 5)); assert.equal(w.P.lift, null, id + ' arrives'); assert.equal(w.P.glide?.kind, 'ski', id + ' skis on at the top');
  assert.ok(w.mesh().skeleton.boneMatrices.every(Number.isFinite), id + ' bones'); w.G.st.seat = null; w.go(w.pos.x + 9000, w.pos.z).run(1); assert.equal(w.shown.size, 0, id + ' put away'); w.P.dispose();
}
globalThis.fetch = real.fetch; document.createElement = real.make;
console.log('visit-east-ski ok:', runs.length, 'runs', lifts.length, 'lifts');
