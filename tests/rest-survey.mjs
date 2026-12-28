// Surveyed service areas and rest stops (public/props/rest-survey/): the tiles, bays and buildings clear of roads, lanes and each other,
// the boxes on sloping ground, and visiting traffic that keeps to the surveyed lanes.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeRests, encodeRests, tileOf } from '../public/props/rest-survey/codec.js';
import { ALONG, BAY, BIG, EV, FRONT, SIGN, TOILET, baysOf, middleOf, worldOf } from '../public/props/rest-survey/frame.js';
import { surveyBoxes } from '../public/props/rest-survey/boxes.js';
import { lotOf } from '../public/props/rest-survey/lot.js';
import { signText } from '../public/props/rest-survey/signs.js';
import { createRestStore } from '../public/props/rest-survey/store.js';
import { restNet } from '../public/traffic-ext/rest-net.js';
import { createRestStops, foot } from '../public/traffic-ext/rest-stops.js';
import { restEv } from '../public/lib/ev-charge.js';
import { overlap, rect, spots } from '../scripts/lib/regional-rests/bays.mjs';
import { around } from '../scripts/lib/regional-rests/surroundings.mjs';
import { inside, readName, restSites } from '../scripts/lib/regional-rests/sites.mjs';

// Production loads the signs with a reduced Three.js namespace.
const supplied = fs.readFileSync('src/street-props-bundle.js', 'utf8').match(/const L = { THREE: {([^}]+)}/)[1].split(/, */).map(s => s.trim());
for (const [, key] of fs.readFileSync('public/props/rest-survey/signs.js', 'utf8').matchAll(/THREE\.(\w+)/g))
  assert(supplied.includes(key), 'Missing THREE.' + key + ' in the street props bundle');

// 1. Names and joining of the source
assert.deepEqual(readName('사천휴게소_부산방향'), { name: '사천휴게소', toward: '부산' });
assert.deepEqual(readName('시흥 졸음쉼터 하행'), { name: '시흥졸음쉼터', toward: '' });
for (const s of ['보도', null, '졸음쉼터']) assert.equal(readName(s).name, '');
{
  const R = [[0, 0], [100, 0], [100, 40], [0, 40]], l = (t, ...P) => ({ p: { linktype: t }, P });
  const [s, more] = restSites([{ p: { subtype: '2', name: 'A졸음쉼터', toilet: '1' }, R }, { p: { subtype: '2' }, R: R.map(p => p.map(v => v / 10)) }], [l('10', [-80, 0], [0, 20]), l('11', [0, 20], [100, 20]), l('12', [100, 20], [180, 0]), l('12', [500, 0], [600, 0])]);
  assert.ok(!more && s.toilet && !s.gas); assert.deepEqual(s.paths.map(p => p.role).sort(), ['in', 'out', 'through']);
}
// 2. The tiles
const D = 'public/props/rest-survey/tiles/', index = JSON.parse(fs.readFileSync(D + 'index.json')), all = []; let bytes = 0;
for (const k of index.tiles) { const raw = fs.readFileSync(D + k + '.bin'), S = decodeRests(raw); bytes += raw.length; assert.deepEqual(Buffer.from(encodeRests(S)), raw, k); for (const s of S) assert.equal(tileOf(s.x, s.z), k); all.push(...S); }
const service = all.filter(s => s.kind === 1), stops = all.filter(s => s.kind === 2), listed = service.filter(s => s.id >= 0), rows = JSON.parse(fs.readFileSync('public/props/rest-areas.json')).sites;
assert.ok(service.length > 100 && stops.length > 150 && bytes < 500000, JSON.stringify([service.length, stops.length, bytes]));
assert.equal(new Set(listed.map(s => s.id)).size, listed.length, 'a listed site is replaced once');
assert.equal(rows.filter(s => s.survey).length, service.length - listed.length, 'the list has the new service areas too'); assert.ok(rows.filter(s => !s.survey).every((s, i) => s.id === i), 'ids of the first list stay');
let bays = 0, most = 0, sum = 0; const flat = () => 0;
for (const s of all) {
  const [cx, cz] = middleOf(s), r = Math.max(...s.ring.map(p => Math.hypot(p[0] - cx, p[1] - cz))), near = around(cx, cz, r + 20), B = baysOf(s).map(b => { const [w, l] = BAY[b.kind], a = b.kind === ALONG; return rect(b.x, b.z, Math.sin(b.yaw), Math.cos(b.yaw), (a ? w : l) / 2, (a ? l : w) / 2); });
  assert.ok((cx - s.x) * -s.uz + (cz - s.z) * s.ux > 0, 'right of the traffic it serves');
  bays += B.length;
  for (const b of B) for (const [x, z] of b) assert.ok(near.offRoad(x, z) > .15 && !near.built(x, z), 'bays off roads and buildings');
  for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) assert.ok(!overlap(B[i], B[j], .25), 'bays do not overlap');
  for (const b of s.buildings) if (b.kind !== FRONT) { const Q = rect(b.x, b.z, s.ux, s.uz, b.hu, b.hn); for (const [x, z] of spots(Q)) assert.ok(near.offRoad(x, z) > 1.5 && !near.built(x, z), 'buildings off roads and other buildings'); assert.ok(!B.some(q => overlap(q, Q, .1))); }
  if (s.kind === 1) assert.ok(!s.buildings.some(b => b.kind === TOILET)); else assert.ok(s.toilet || !s.buildings.some(b => b.kind === TOILET), 'toilets only where the survey has one');
  assert.ok(s.ev || !s.runs.some(q => q.kind === EV), 'chargers only where the survey has them');
  const job = surveyBoxes(s, flat); let q; while (!(q = job.next()).done); most = Math.max(most, q.value.items.length); sum += q.value.items.length;
  assert.ok(q.value.items.every(i => [i.x, i.y, i.z, ...i.s].every(Number.isFinite) && i.s.every(v => v > 0)));
  assert.ok(signText(s).every(t => /[가-힣]/.test(t) || t === 'LPG')); 
}
assert.ok(most < 6000, `boxes of the largest ${most}`);
// 3. On a slope the asphalt neither sinks into the ground nor floats
{
  const s = service[5], H = (x, z) => (x - s.x) * .05 - (z - s.z) * .03 + Math.sin(x / 40) * .3, job = surveyBoxes(s, H); let q; while (!(q = job.next()).done);
  const T = q.value.items.filter(i => i.s[1] === .3 && i.g).slice(0, s.strips.length); assert.ok(T.length > 10);
  for (const t of T) for (const [p, r] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const dx = Math.cos(t.yaw), dz = -Math.sin(t.yaw), ox = dx * p * t.s[0] / 2 - dz * r * t.s[2] / 2, oz = dz * p * t.s[0] / 2 + dx * r * t.s[2] / 2, d = t.y + .15 + ox * t.g[0] + oz * t.g[1] - H(t.x + ox, t.z + oz); assert.ok(d > .05 && d < .5, 'asphalt ' + d.toFixed(2)); }
}
// 4. Traffic: routes from a way in to a bay and out again, on the lanes, and a day of visits
let routed = 0, some = 0;
for (const s of all) {
  const job = surveyBoxes(s, flat); let q; while (!(q = job.next()).done); const lot = lotOf(s, q.value.free, () => true), N = restNet(lot.net); if (lot.net.bays.length) some++; if (N.stalls.length) routed++;
  for (const t of N.stalls.filter((_, i) => i % 40 === 0)) for (const w of [...N.wayIn(t), ...N.wayOut(t)]) { assert.ok(w.P.every(p => p.every(Number.isFinite)) && w.L > .5); for (let i = 1; i < w.P.length; i++) assert.ok(Math.hypot(w.P[i][0] - w.P[i - 1][0], w.P[i][1] - w.P[i - 1][1]) < 160, 'no jumps'); }
}
assert.ok(routed > some * .85, `${routed} of ${some} sites with bays can be driven to`);
{
  const s = service.find(s => s.id >= 0 && s.runs.some(q => q.kind === BIG) && s.runs.length > 8), job = surveyBoxes(s, flat); let q; while (!(q = job.next()).done);
  const lot = lotOf(s, q.value.free, () => true), R = createRestStops(), lots = new Map([[lot.id, lot]]); let t = 0;
  const ctx = { unseen: () => true, dist: (x, z) => Math.hypot(x - lot.cx, z - lot.cz) + 100, pose() {} };
  for (; t < 2400; t += .1) { if (Math.round(t * 10) % 20 === 0) for (const a of R.want(lots, lot.cx, lot.cz, t, 12)) a.im = {}; R.frame(.1, t, 12, ctx); }
  assert.ok(R.stats.parks > 5 && R.stats.departures > 5 && R.stats.gone > 3, JSON.stringify(R.stats));
  const P = R.lots.get(lot.id).A.filter(a => a.st === 'parked'); for (const a of P) for (const b of P) if (a !== b) assert.ok(!overlap(foot([a.x, a.z, a.yaw], a.j), foot([b.x, b.z, b.yaw], b.j), .02), 'parked vehicles apart');
}
// 5. Chargers for the car app, and a store that fails without harm
{
  const s = all.find(s => s.runs.some(q => q.kind === EV)), n = all.find(s => !s.ev), L = q => new Map([[1, lotOf(q, [], () => true)]]), [x, z] = L(s).get(1).evAt; assert.ok(restEv(L(s), x, z)); assert.equal(restEv(L(n), ...middleOf(n), 500), null);
  const wait = () => new Promise(r => setTimeout(r, 20)), ok = createRestStore({ base: new URL('file:///x/'), fetcher: async u => { const b = fs.readFileSync(D + u.split('/').at(-1)); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b }; } }), at = [Math.floor(s.x / 500), Math.floor(s.z / 500)];
  assert.equal(ok(...at), undefined); await wait(); ok(...at); await wait(); assert.ok(ok(...at).some(q => q.x === s.x && q.z === s.z));
  // Two places at once, one of them on a corner of four tiles: every tile is fetched once.
  const asked = [], two = createRestStore({ base: new URL('file:///x/'), fetcher: async u => { asked.push(u.split('/').at(-1)); await new Promise(r => setTimeout(r, 5)); const b = fs.readFileSync(D + u.split('/').at(-1)); return { ok: true, json: async () => JSON.parse(b), arrayBuffer: async () => b }; } });
  await Promise.all([two.ready(0, 0), two.ready(...at), two.ready(70, 330)]); assert.equal(new Set(asked).size, asked.length, asked.join());
  const bad = createRestStore({ base: new URL('file:///x/'), fetcher: async () => ({ ok: false }) }); bad(...at); await wait(); assert.equal(bad(...at), null);
}
assert.ok(worldOf(all[0], 0, 0)[0] === all[0].x && all.every(s => s.buildings.filter(b => b.kind === SIGN).length <= 1));
console.log('rest survey checked', { service: service.length, replaced: listed.length, stops: stops.length, bays, bytes, boxesMean: Math.round(sum / all.length), boxesMost: most, routed: routed + '/' + some });
