// The zoos outside Seoul: the data is what the bake makes, everything stands inside its pen, every site keeps to the rules of the countryside, and the animals
// are out in the opening hours of their zoo.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BREEDS } from '../public/countryside/animals/species.js';
import { usesGardenPens } from '../public/gardens/places.js';
import { createZoos } from '../public/gardens/zoo/herds.js';
import * as gardenPens from '../public/gardens/zoo/theme.js';
import * as theme from '../public/zoos/theme.js';
import { decodeZoo } from '../public/zoos/format.js';
import { sculpt } from '../public/nature/kit.js';
import { zooHerds } from '../public/zoos/herds.js';
import { isClosed, isOut } from '../public/zoos/hours.js';
import { sitesOf } from '../public/zoos/sections.js';
import { penYards } from '../public/zoos/yards.js';
import { bakeZoos, text } from '../scripts/bake-regional-zoos.mjs';
import { depth } from '../scripts/lib/zoos/geometry.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const source = JSON.parse(read('data/regional-zoos/zoos.json'));
const raw = read('public/data/country/zoos.json');
assert.equal(raw, text(bakeZoos(source)), 'run node scripts/bake-regional-zoos.mjs');
const data = JSON.parse(raw);
const zoos = data.zoos.map(decodeZoo);

// ---- the pens ----
let animals = 0;
zoos.forEach((zoo, i) => zoo.pens.forEach((pen, j) => {
  const where = `${zoo.ko} ${pen.name || j}`;
  for (const t of pen.things) assert(depth(pen.outline, t.x, t.z) > .6, `${where}: ${t.t} at the fence`);
  if (pen.name) assert(pen.board, `${where}: no board`);
  if (pen.board) {
    assert(Math.abs(Math.hypot(pen.board.nx, pen.board.nz) - 1) < .01);
    assert(depth(pen.outline, pen.board.x + pen.board.nx * .5, pen.board.z + pen.board.nz * .5) < 0, `${where}: the board looks into the pen`);
  }
  const wanted = source.zoos[i].pens[j].animals;
  assert.deepEqual(pen.herds.map(h => [h.breed, h.spots.length]), wanted, where);
  const all = pen.herds.flatMap(h => h.spots.map(s => ({ ...s, breed: h.breed })));
  for (const s of all) {
    const d = depth(pen.outline, s.x, s.z);
    assert(d > s.roam + .5, `${where}: ${s.breed} walks through the fence`);
    assert(d > BREEDS[s.breed].reach * .75, `${where}: ${s.breed} stands in the fence`);
    for (const t of pen.things) if (t.t === 'shelter') assert(Math.hypot(t.x - s.x, t.z - s.z) > t.b, `${where}: ${s.breed} in the wall`);
  }
  animals += all.length;
}));
assert(animals > 100, `${animals} animals`);

const yards = penYards(data);
assert.equal(yards.length, zoos.reduce((s, z) => s + z.pens.length, 0));
assert(yards.every(y => y.length >= 8 && y.every(Number.isFinite)), 'outlines for the layer of park paths');

// ---- every site ----
const env = await testEnv({ day: 200 });
// Mapped pens and their herds replace the estimates together. Daejeon and
// Cheongju retain their garden enclosures.
const gardens = await gardenPens.load(env);
const plansAt = createZoos(env, usesGardenPens);
const mappedNames = new Set(zoos.map(z => z.ko));
for (const place of (await env.json('country/gardens.json')).places.filter(p => p.kind === 'zoo')) {
  const expected = !mappedNames.has(place.name);
  assert.equal(gardens.all.some(p => p.name === place.name), expected, place.name);
  assert.equal(plansAt(place.x, place.z).length > 0, expected, place.name);
}

// blades of reeds are lit from above on both sides, so only they have no outer side
/** The shapes counted from their own middle: 32 bit numbers of the map move in steps of 3 cm in the south */
function shapesNear(site) {
  const out = { far: sculpt(), near: sculpt(), solid() {}, text() {} };
  for (const _ of theme.build(site, env, out));
  return [out.far, out.near].map(S => S.done(site.x, site.z));
}
const items = await theme.load(env);
let [count, far, near] = [0, 0, 0];
for (const zoo of zoos) {
  const keys = new Set();
  for (const site of theme.sites(items, zoo.x, zoo.z, zoo.r + 60, env)) {
    assert(!keys.has(site.k), `twice: ${site.k}`);
    keys.add(site.k);
    const a = checkSite(theme, site, env, { far: 480, near: 900, high: 9 });
    if (site.t !== 'reeds') shapesNear(site).forEach(g => assert(outward(g) > .97, `${site.k}: faces turned inside out`));
    assert(a.tris[0] > 0, `${site.k}: empty`);
    count++;
    far += a.tris[0];
    near += a.tris[1];
  }
  assert.equal(keys.size, sitesOf(zoo).length, `${zoo.ko}: sites missing`);
}

// where the map has something already nothing is built, and nothing breaks
const full = await testEnv({ free: () => false });
for (const site of theme.sites(items, zoos[0].x, zoos[0].z, 200, full)) assert.equal(buildSite(theme, site, full).solids.length, 0, site.k);

// a board stands clear of the solids of its own fence, which the game counts as taken ground
for (const zoo of zoos) {
  const near = theme.sites(items, zoo.x, zoo.z, zoo.r + 60, env);
  const solids = near.filter(s => s.kind === 'fence').flatMap(s => buildSite(theme, s, env).solids);
  const strict = Object.create(env, { free: { value: (x, z, r) => solids.every(q => Math.hypot(q[0] - x, q[1] - z) > q[2] + r + .1) } });
  const boards = near.filter(s => s.kind === 'board');
  const hidden = boards.filter(s => !buildSite(theme, s, strict).texts.length);
  assert(hidden.length <= boards.length * .15, `${zoo.ko}: no room for the boards of ${hidden.map(s => s.name)}`);
}

// ---- hours ----
const [jeonju, , , jinju, tigers] = zoos;
assert(isOut(jeonju, 'deer', 200, 18.5) && !isOut(jeonju, 'deer', 340, 18.5), 'shorter hours in winter');
assert(isOut(jeonju, 'giraffe', 200, 9.5) && !isOut(jeonju, 'giraffe', 10, 9.5) && isOut(jeonju, 'giraffe', 10, 13), 'giraffes in the warm house');
assert(!isOut(tigers, 'tiger', 200, 9) && isOut(tigers, 'tiger', 200, 10));
const monday = Date.parse('2026-12-28');
assert(isClosed(tigers, monday) && !isClosed(jeonju, monday) && isClosed(jinju, monday + 864e5));
const boards = day => theme.sites(items, tigers.x, tigers.z, 300, Object.create(env, { dayMs: { value: day } })).filter(s => s.kind === 'board');
assert(boards(monday).every(s => s.k.endsWith('closed')) && boards(monday + 864e5).every(s => s.k.endsWith('open')));
assert(buildSite(theme, boards(monday)[0], Object.create(env, { dayMs: { value: monday } })).texts.some(t => t[0] === '오늘 휴원'));

// ---- herds ----
const plans = zooHerds(data);
assert.equal(new Set(plans.map(p => p.key)).size, plans.length);
let placed = 0;
for (const p of plans) {
  assert.equal(p.state(200, 13), 'out');
  assert.equal(p.state(200, 22), '');
  const got = [];
  for (const _ of p.place('out', a => got.push(a), env));
  for (const a of got) assert(a.place === 'zoo' && a.breed === p.breed && Math.hypot(a.x - p.x, a.z - p.z) <= p.r);
  placed += got.length;
}
assert.equal(placed, animals);
console.log(`[OK] regional zoos: ${zoos.length} zoos, ${zoos.reduce((s, z) => s + z.pens.length, 0)} pens, ${animals} animals, ${count} sites, ${far} + ${near} triangles`);
