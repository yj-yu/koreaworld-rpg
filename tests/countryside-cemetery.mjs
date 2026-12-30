// Public cemeteries: the list and its bake, terraces on the ground, what stands on them, flowers through the year, sizes and budget
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as cemetery from '../public/countryside/cemetery/index.js';
import { feasts, visits } from '../public/countryside/cemetery/calendar.js';
import { FIELD, LANE, decodeCemetery, encodeCemetery } from '../public/countryside/cemetery/format.js';
import { laneRows } from '../public/countryside/cemetery/lane.js';
import { STAIRS, gravesOn, styleOf, wallsOn } from '../public/countryside/cemetery/plan.js';
import { AT, STEEP, contourLines, edgeAt, treads } from '../public/countryside/cemetery/terrace.js';
import { bake } from '../scripts/bake-country-cemeteries.mjs';
import { landAt } from '../scripts/bake-salt-pans.mjs';
import { groundOf, paint } from '../scripts/paint-cemetery-ground.mjs';
import { cellOf, inPoly } from '../scripts/lib/korea-cells.mjs';
import { lcAt } from '../scripts/lib/korea-landcover.mjs';
import { clear, roadsRound } from '../scripts/lib/country/ground.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

const { places: rows } = JSON.parse(fs.readFileSync(new URL('../public/data/country/cemeteries.json', import.meta.url)));
const places = rows.map(decodeCemetery);
const day = (month, d) => Math.round((Date.UTC(2026, month - 1, d) - Date.UTC(2026, 0, 1)) / 864e5);

// ---- the list ----

const again = bake();
assert.deepEqual(again.rows, rows, 'the bake answers the same list');
assert.equal(again.rows.length + again.without.length, again.places.length, 'every place is in the list or named as left out');
assert(places.length >= 35 && again.without.length > 0);
const sample = { name: '가', memorial: true, lanes: [{ points: [[100, 200], [128, 200]], fields: [[114, 216], [114, 184]] }], stone: { x: 104, z: 204, yaw: 1 }, park: null, office: { P: [0, 0, 10, 0, 10, 8, 0, 8], front: 2, h: 4 } };
const back = decodeCemetery(encodeCemetery(sample));
assert.deepEqual([back.lanes, back.fields, back.office.house.P, back.park], [[sample.lanes[0].points], sample.lanes[0].fields, sample.office.P, 0]);
assert(Math.abs(back.stone.yaw - 1) < .02 && back.office.house.h === 4);

// the game would plant woods on a high or steep meadow; the painted ground keeps the fields open
assert.deepEqual(paint({ check: true }), { points: 0, changed: 0, missing: 0 }, 'run node scripts/paint-cemetery-ground.mjs');
for (const p of places) for (const [x, z] of p.fields) assert(groundOf(p).some(([a, b, r]) => Math.hypot(a - x, b - z) + FIELD < r), `${p.name}: open ground round a field`);

const GRASS = 2;
const fields = [];
for (const p of places) {
  assert(Math.hypot(p.x, p.z) > 13000, `${p.name} in Seoul`);
  assert(p.fields.length >= 3 && p.fields.length <= 10, `${p.name}: ${p.fields.length} fields`);
  for (const [x, z] of p.fields) {
    assert(clear(x, z, FIELD), `${p.name}: a road or building in the field at ${x}, ${z}`);
    assert.equal(landAt(x, z)?.sea, false);
    let green = 0;
    for (let k = 0; k < 8; k++) {
      const [px, pz] = [x + FIELD * Math.cos(k * Math.PI / 4), z + FIELD * Math.sin(k * Math.PI / 4)].map(v => Math.round(v / 10) * 10);
      const cover = lcAt(px, pz); // as the ground of the game is drawn
      assert(cover !== 13, `${p.name}: water in the field at ${x}, ${z}`);
      if (cover === GRASS) green++;
    }
    assert(green >= 4, `${p.name}: ${green} of 8 points in the clearing`);
    for (const q of fields) assert(Math.hypot(q[0] - x, q[1] - z) > 2 * FIELD - 3, `${p.name}: fields in each other`);
    fields.push([x, z]);
  }
  for (const lane of p.lanes) {
    const [x, z] = lane[0];
    assert([...roadsRound(x, z, 2)].length, `${p.name}: a lane begins at a road`);
    for (let i = 0; i + 1 < lane.length; i++) {
      const [[ax, az], [bx, bz]] = [lane[i], lane[i + 1]];
      for (let t = i ? .1 : .4; t < 1; t += .1) {
        const [px, pz] = [ax + (bx - ax) * t, az + (bz - az) * t];
        assert(clear(px, pz, LANE * .8), `${p.name}: a lane over a road or building`);
        for (const f of p.fields) assert(Math.hypot(f[0] - px, f[1] - pz) > FIELD + LANE - .6, `${p.name}: a lane through graves`);
      }
    }
  }
  if (p.park) assert(clear(p.park.x, p.park.z, 8.5), `${p.name}: car park`);
  if (p.stone) assert(clear(p.stone.x, p.stone.z, .6), `${p.name}: stone`);
  if (p.office?.house) {
    const { house } = p.office;
    assert(cellOf(Math.floor(house.x / 500), Math.floor(house.z / 500)).b.concat(...[-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => cellOf(Math.floor(house.x / 500) + a, Math.floor(house.z / 500) + b).b)))
      .some(P => P.length === house.P.length && Math.abs(P[0] - house.P[0]) < .1 && Math.abs(P[1] - house.P[1]) < .1), `${p.name}: the office is a building of the map`);
  }
}
// the city cemetery of Gwangju lies south west of its stop, in the only large clearing there
assert(places.some(p => p.name === '공원묘지' && Math.hypot(p.x + 4000, p.z - 258600) < 700));

// ---- terraces ----

const slopes = {
  even: (rise => (u, v) => 80 - rise * v)(.2),
  steep: (u, v) => 80 - .34 * v + .04 * u,
  bent: (u, v) => 80 - .16 * v + .5 * Math.sin(u / 7),
  ridge: (u, v) => 80 - .2 * v - .012 * u * u,
  hollow: (u, v) => 80 - .22 * v + .01 * u * u,
};
for (const [name, ground] of Object.entries(slopes)) {
  for (const { y, v } of contourLines(ground)) v.forEach((q, i) => assert(q === null || Math.abs(ground(AT[i], q) - y) < .01, `${name}: on the contour`));
  const all = treads(ground, .2);
  assert(all.length >= 2, `${name}: ${all.length} treads`);
  for (const [k, t] of all.entries()) {
    for (let u = AT[t.from]; u <= AT[t.to]; u += .7) {
      const [a, b] = [edgeAt(t.up, u), edgeAt(t.low, u)];
      for (const s of [.05, .3, .6, .95]) {
        const over = t.y - ground(u, a + (b - a) * s);
        assert(over > -.15 && over < t.wall + .4, `${name}: a tread ${over.toFixed(2)} m over the slope`);
      }
      assert(Math.hypot(u, Math.max(Math.abs(a), Math.abs(b))) < FIELD + .1, `${name}: inside the field`);
    }
    if (k) assert(all[k - 1].y > t.y, 'one below the other');
  }
}
assert.equal(treads(() => 5, STEEP + .1).length, 0, 'no graves on a rock face');
assert(treads((u, v) => 5 - .01 * v, .01).every(t => t.flat && t.height(1, 2) - (5 - .02) < .1), 'level ground stays as it is');
assert.equal(treads((u, v) => 80 + 2 * Math.sin(v), .1).filter(t => !t.flat).length, 0, 'no terraces on a heap');

for (const ground of Object.values(slopes)) {
  for (let seed = 1; seed < 30; seed++) {
    for (const t of treads(ground, .2)) {
      const all = gravesOn(t, seed);
      for (const [i, g] of all.entries()) {
        assert(Math.abs(g.u) > STAIRS + 1, 'the stairs are free');
        assert(g.v - 1.2 > edgeAt(t.up, g.u) - .2 && g.v + 1.75 < edgeAt(t.low, g.u), 'a grave lies on its tread');
        for (const q of all.slice(i + 1)) assert(Math.hypot(g.u - q.u, g.v - q.v) > 2.4, 'room between graves');
      }
      for (const { a, b } of wallsOn(t)) assert(a[0] < b[0] && (a[0] > STAIRS || b[0] < -STAIRS), 'walls leave the stairs free');
    }
  }
}
assert.deepEqual([0, 1].map(i => styleOf(true, i, 5)), ['walls', 'walls']);
for (let i = 0; i < 40; i++) assert.notEqual(styleOf(false, i, i * 7), 'walls', 'urn walls stand in memorial parks');

const rowsOfLane = laneRows([[0, 0], [0, 28], [12, 53]], (x, z) => x + z);
for (const row of rowsOfLane) {
  for (const [x, y, z] of row) assert(Math.abs(y - x - z - .1) < 1e-9, 'the lane lies on the ground');
  assert(Math.abs(Math.hypot(row[0][0] - row[2][0], row[0][2] - row[2][2]) - 2 * LANE) < 1e-6);
}

// ---- the year ----

assert.deepEqual(feasts(2026), [day(2, 17), day(4, 5), day(9, 25)]);
assert(feasts(2099).every(Number.isFinite), 'a year beyond the table');
for (const d of [day(2, 15), day(4, 5), day(9, 25)]) assert(visits(d, 2026).fresh);
for (const d of [day(1, 10), day(6, 20), day(11, 20), day(12, 27)]) assert(!visits(d, 2026).fresh);

const now = { day: day(9, 25), year: 2026 };
const clock = Object.fromEntries(Object.keys(now).map(k => [k, { get: () => now[k], enumerable: true }]));
const envWith = async over => Object.defineProperties(await testEnv(over), clock);
const env = await envWith({});
const areas = await cemetery.load(env);
const place = places.find(p => p.memorial && p.fields.length > 7);
const look = () => cemetery.sites(areas, place.x, place.z, 240, env);
const [first, second] = [look(), look()];
assert(first.length > 8 && first.every((s, i) => s === second[i]), 'the same objects as long as nothing changes');
assert(first.some(s => s.kind === 'lane') && first.every(s => typeof s.k === 'string'));
now.day = day(11, 20);
const later = look().filter(s => s.kind === 'field');
for (const s of later) assert(s.was && s.was !== s.k && first.some(q => q.k === s.was), 'the fields change their flowers');

// ---- shapes ----

const most = {};
const colours = new Set();
for (const rise of [.012, .09, .2, .33]) {
  const turn = .6;
  const H = (x, z) => 200 - rise * (Math.sin(turn) * (x - 5000) + Math.cos(turn) * (z - 90000)) + (rise > .05 ? .25 * Math.sin(x / 11) * Math.cos(z / 13) : 0);
  for (const d of [day(1, 10), day(4, 5), day(7, 20)]) {
    now.day = d;
    const ground = await envWith({ H });
    const at = { x: 5000, z: 90000 };
    const shapes = [
      ...['mounds', 'flat', 'walls'].map(style => ({ ...at, kind: 'field', style, r: FIELD, yaw: 1, visits: visits(d, 2026) })),
      { ...at, kind: 'stone', r: 2.2, yaw: .4, name: '팔공산도림사추모공원' }, { ...at, kind: 'stone', r: 2.2, yaw: .4, name: '공원묘지' },
      { ...at, kind: 'office', r: 5.5, yaw: 2 }, { ...at, kind: 'park', r: 13.5, yaw: 1 },
      { ...at, kind: 'lane', r: 32, points: [[5000, 90030], [5004, 90002], [5010, 89974]] },
    ];
    for (const shape of shapes) {
      for (let seed = 1; seed < 5; seed++) {
        const site = { ...shape, seed: seed * 7919, k: `${shape.kind} ${shape.style || ''} ${rise}` };
        const built = checkSite(cemetery, site, ground, { far: 620, near: 1400, high: 5, deep: 2.6 });
        const name = shape.style || shape.kind;
        most[name] = built.tris.map((n, i) => Math.max(n, most[name]?.[i] || 0));
        if (shape.kind === 'field' || shape.kind === 'lane') assert(built.tris[0] > 40, `${site.k}: nothing there`);
        // flowers are blades, lit from above on both sides
        built.shapes.forEach((g, i) => assert(outward(g) >= (i ? .85 : .97), `${site.k}: ${outward(g)}`));
        if (shape.kind === 'stone') {
          assert.deepEqual(built.texts.map(t => t[0]), [shape.name]);
          assert(built.texts[0][5] < 2.2);
        }
        if (shape.kind === 'field') {
          assert.equal(built.texts.length, 0, 'no names on graves');
          assert.equal(built.ways.length > 0, rise > .035, 'treads to walk on');
          for (const [x, z, y, yaw, P] of built.ways) for (const [t, h] of P) {
            const over = y + h - H(x + Math.cos(yaw) * t, z - Math.sin(yaw) * t);
            assert(over > -.6 && over < 2.3, `a way ${over.toFixed(2)} m over the slope`);
          }
        }
        colours.add(name);
      }
    }
  }
}
const wall = await envWith({ H: (x, z) => 50 - .8 * z });
assert.deepEqual(buildSite(cemetery, { x: 5000, z: 90000, r: FIELD, yaw: 0, kind: 'field', style: 'mounds', seed: 1, visits: visits(9, 2026) }, wall).tris, [0, 0], 'nothing on a cliff');
const full = await envWith({ free: () => false });
for (const kind of ['field', 'park', 'office']) assert.deepEqual(buildSite(cemetery, { x: 5000, z: 90000, r: 13.5, yaw: 0, kind, style: 'mounds', seed: 1, visits: visits(9, 2026) }, full).tris, [0, 0], `${kind} on taken ground`);

// A whole cemetery at once, on a slope, from its middle: what would be in view
now.day = day(9, 25);
let heaviest = [0, ''];
const hill = await envWith({ H: (x, z) => 200 - .15 * z + .08 * x });
for (const p of places) {
  for (const [x, z] of [[p.x, p.z], p.fields[0]]) {
    let tris = 0;
    for (const s of cemetery.sites(areas, x, z, cemetery.R, hill)) {
      const { tris: [far, near] } = buildSite(cemetery, s, hill);
      tris += far + (Math.hypot(s.x - x, s.z - z) - s.r < cemetery.FINE ? near : 0);
    }
    if (tris > heaviest[0]) heaviest = [tris, p.name];
  }
}
assert(heaviest[0] <= 9000, `${heaviest}: the shared mesh holds 10,000`);
console.log(`[OK] ${places.length} cemeteries, ${fields.length} fields, at most ${heaviest[0]} triangles in view; far and near by kind:`, JSON.stringify(most));
