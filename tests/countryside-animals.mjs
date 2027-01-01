// Farm and village animals outside Seoul: ranches on real grass, who is out at which season and hour, herds on free ground, hoofs and mouths on the ground in the
// formulas of the shader itself, and what it costs near and far
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import * as THREE from 'three';
import { setGameDay } from '../public/lib/game-day.js';
import { landAt } from '../scripts/bake-salt-pans.mjs';
import { share, stopsOf } from '../scripts/bake-country-ranches.mjs';
import { layYard } from '../public/countryside/yard/layout.js';
import { doing, grazing, lying, outside, sunAt } from '../public/countryside/animals/calendar.js';
import { coatIndex, coatOf } from '../public/countryside/animals/coats.js';
import { goatHerd } from '../public/countryside/animals/goats.js';
import { lean, scatter } from '../public/countryside/animals/ground.js';
import { HEAD, LEG_FL, LEG_HR, TRUNK } from '../public/countryside/animals/loft.js';
import { change, wayTime } from '../public/countryside/animals/member.js';
import { STANDS, TURN } from '../public/countryside/animals/motion.js';
import { drawnOf } from '../public/countryside/animals/ranches.js';
import { CORNERS, FAR, shapes } from '../public/countryside/animals/shapes.js';
import { shedHerd, shedsOf } from '../public/countryside/animals/sheds.js';
import { MOST, REACH, choose, fill } from '../public/countryside/animals/slots.js';
import { BREEDS, KINDS, KIND_NAMES, isThing, tallOf } from '../public/countryside/animals/species.js';
import { clearOf, coopPlace, yardHerds } from '../public/countryside/animals/yards.js';
import { FARAWAY, box, farmMesh, pass, posed, world } from './lib/country-animals.mjs';
import { testEnv, villagesAt } from './lib/countryside.mjs';

const { abs, hypot, max, min } = Math;
const read = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url)));
const day = (m, d) => Math.round((Date.UTC(2027, m - 1, d) - Date.UTC(2027, 0, 1)) / 864e5);

// ---- ranches ----

execFileSync(process.execPath, ['scripts/bake-country-ranches.mjs', '--check'], { cwd: new URL('..', import.meta.url) });
const table = read('data/country-animals/ranches.json');
const { ranches } = read('public/data/country/ranches.json');
assert(ranches.length >= 20);
for (const r of ranches) {
  const row = table.ranches.find(q => q.ko === r.ko);
  assert(table.sources[row.source], `${r.ko}: no source`);
  assert.equal(r.est, +(row.source === 'name'), `${r.ko}: a guess has to be marked`);
  assert(hypot(r.x, r.z) > 13000 + r.r, `${r.ko} lies outside Seoul`);
  assert(share(r.x, r.z, r.r, l => l?.cover === 2 || l?.cover === 11) >= .92, `${r.ko}: no grass`);
  if (row.stop) assert(stopsOf(row.stop).some(([x, z]) => hypot(x - r.x, z - r.z) <= row.km * 1000), `${r.ko}: far from its stop`);
  if (r.home) assert(hypot(r.home[0] - r.x, r.home[1] - r.z) <= r.r + 90 && landAt(...r.home).cover !== 1);
  for (const h of r.herds) assert(BREEDS[h.breed] && drawnOf(h.count) <= h.count);
}
const ranch = ko => ranches.find(r => r.ko === ko);
assert(ranch('제주마방목지').herds[0].breed === 'horse' && ranch('제주마방목지').z > 43e4, 'Jeju horses on Jeju');

// ---- season and hours ----

const sun = { rise: 6, set: 19 };
assert(outside('sheep', day(7, 1), 12, sun) && !outside('sheep', day(1, 10), 12, sun) && !outside('sheep', day(7, 1), 23, sun), 'sheep are in the barn at night and in winter');
assert(!grazing('sheep', day(5, 1)) && grazing('sheep', day(5, 20)) && !grazing('sheep', day(11, 5)));
assert(outside('horse', day(10, 20), 2, sun) && !outside('horse', day(1, 5), 12, sun));
assert(lying('hanwoo', 13.5, sun) > lying('hanwoo', 8, sun) && lying('hanwoo', 1, sun) > .8 && lying('horse', 1, sun) < .4, 'cattle lie at night, horses doze on their feet');
assert.equal(doing({ breed: 'hanwoo', place: 'rail', draw: .9 }, 7.5, sun).down, 1, 'fed in the morning');
{
  const a = sunAt(0, 0, day(6, 21));
  const b = sunAt(0, 0, day(12, 21));
  assert(a.rise < 5.5 && a.set > 19.7 && b.rise > 7.5 && b.set < 17.5, 'the sun of June and of December');
}

// ---- shapes ----

for (const [k, r] of shapes().rows.entries()) {
  if (!k) { assert.equal(r.tris, 0, 'the first row is empty'); continue; }
  assert(r.tris * r.share <= CORNERS / 3 && Number.isInteger(CORNERS / r.share), `${r.kind}: ${r.tris} triangles`);
  if (k % 2) assert.equal(r.share, FAR, `${r.kind}: from afar four share an instance`);
  for (const c of r.corners) assert([...c.p, ...c.n].every(Number.isFinite) && abs(hypot(...c.n) - 1) < 1e-6 && c.part <= 8 && c.colour <= 4, r.kind);
}
for (const [kind, tall] of [['hanwoo', 1.25], ['dairy', 1.42], ['horse', 1.2], ['sheep', .7], ['goat', .6], ['dog', .5]]) {
  assert(abs(tallOf(kind) - tall) < .03, `${kind}: ${tallOf(kind)} m at the shoulder`);
}
assert(abs(box('hen', 'near')[1][1] - .37) < .04 && abs(box('cat', 'near')[1][1] - .42) < .02);
for (const kind of KIND_NAMES.filter(k => !isThing(k))) {
  const [a, b] = [box(kind, 'near'), box(kind, 'far')];
  assert(abs(a[1][0]) < 1e-6, `${kind}: stands at ${a[1][0]}`);
  for (const i of [0, 1, 2]) assert(abs(a[i][0] - b[i][0]) < .2 * tallOf(kind) + .12 && abs(a[i][1] - b[i][1]) < .2 * tallOf(kind) + .12, `${kind}: jumps when it gets its fine shape`);
}

// ---- the shader, in JavaScript ----

const beasts = KIND_NAMES.filter(k => !isThing(k));
for (const kind of beasts) {
  const corners = KINDS[kind].near();
  const lowest = (f, t, man, some = () => true) => min(...corners.filter(some).map(c => f(c, t, ...man).p[1]));
  const highest = (f, t, man) => max(...corners.map(c => f(c, t, ...man).p[1]));
  const tall = box(kind, 'near')[1][1];

  // grazing: the mouth gets to the grass and never under it
  const eats = posed(kind, { aDown0: 1, aDown1: 1, aFree: 0 });
  let [lo, hi] = [1e9, -1e9];
  for (let t = 0; t < 60; t += .5) {
    const y = lowest(eats, t, FARAWAY, c => c.part === HEAD);
    [lo, hi] = [min(lo, y), max(hi, y)];
    assert(lowest(eats, t, FARAWAY) > -.03, `${kind}: ${lowest(eats, t, FARAWAY).toFixed(3)} m, under the ground at ${t} s`);
  }
  if (!['dog', 'cat', 'runner'].includes(kind) && !KINDS[kind].bow) assert(lo < .06 && hi > .3 * tall, `${kind}: mouth between ${lo.toFixed(2)} and ${hi.toFixed(2)} m`);

  // lying: the belly on the ground, nothing under it, lower than standing
  if (KINDS[kind].drop) {
    for (const down of [0, .5, 1]) {
      const rests = posed(kind, { aLie0: 1, aLie1: 1, aDown0: down, aDown1: down });
      assert(lowest(rests, 3, FARAWAY) > -.08 * tall, `${kind}: lies ${lowest(rests, 3, FARAWAY).toFixed(2)} m deep`);
      assert(lowest(rests, 3, FARAWAY, c => c.part === TRUNK) < .09, `${kind}: floats when it lies`);
      if (!down) assert(highest(rests, 3, FARAWAY) < tall - .8 * KINDS[kind].drop);
    }
  }

  // a person: it looks up and at them
  const man = [4, 1.5].map(v => v * KINDS[kind].notice / 9);
  const tip = f => {
    const head = corners.filter(c => c.part === HEAD);
    const front = head.reduce((a, b) => (b.p[2] > a.p[2] ? b : a));
    return f(front, 3, ...man).p;
  };
  assert(tip(eats)[1] > .45 * tall, `${kind}: keeps its head down when somebody comes`);
  assert(tip(eats)[0] > .02 * tall, `${kind}: looks away`);
}

// ---- walking ----

for (const breed in BREEDS) {
  const { kind, roam, size: [size] } = BREEDS[breed];
  if (!roam) continue;
  const K = KINDS[kind];
  const foot = K.near().filter(c => c.part >= LEG_FL && c.part <= LEG_HR && c.p[1] < 1e-6);
  for (const aSeed of [.03, .31, .52, .97]) {
    const f = posed(kind, { aRoam: roam, aSeed, aSize: size, aDown0: 1, aDown1: 1, aSince: 0, aSlopeX: .1, aSlopeZ: -.2 });
    let walked = 0;
    let fastest = 0;
    for (let t = 0; t < K.cycle * 6; t += .1) {
      const [a, b] = [f(foot[0], t, ...FARAWAY), f(foot[0], t + .1, ...FARAWAY)];
      const v = hypot(b.x - a.x, b.z - a.z) / .1;
      fastest = max(fastest, v);
      walked += v * .1;
      if ((t / K.cycle) % 1 > STANDS && (t / K.cycle) % 1 < .99) assert.equal(a.go, 0, `${breed}: still walks at ${(t / K.cycle % 1).toFixed(2)} of its cycle`);
      const plane = p => .1 * p[0] - .2 * p[2];
      const feet = foot.map(c => f(c, t, ...FARAWAY).p).map(p => p[1] - plane(p));
      assert(min(...feet) > -1e-3 && min(...feet) < .012, `${breed}: ${min(...feet).toFixed(3)} m over the ground`);
      assert(max(...feet) < .16 * K.hip * size + .01);
    }
    assert(walked > 3 * roam && fastest < 4 * K.speed, `${breed}: ${walked.toFixed(1)} m, ${fastest.toFixed(1)} m/s`);
    const reach = K.near().map(c => [0, 7, 14].map(t => f(c, t, ...FARAWAY).p)).flat();
    assert(max(...reach.map(p => hypot(p[0], p[2]))) < roam + BREEDS[breed].reach + .25, `${breed}: reaches further than its place`);
  }
  // in the middle of a walk the hoof that carries stands still
  const f = posed(kind, { aRoam: roam, aDown0: 1, aDown1: 1, aSince: 0 });
  let held = 0;
  for (let t = TURN * K.cycle; t < K.cycle * STANDS; t += .02) {
    const now = foot.map(c => f(c, t, ...FARAWAY));
    if (now[0].go < 1) continue;
    const then = foot.map(c => f(c, t + .02, ...FARAWAY));
    if (then[0].go < 1) continue;
    const slides = now.map((q, i) => [q.p[1] + then[i].p[1], hypot(q.p[0] - then[i].p[0], q.p[2] - then[i].p[2]) / .02]).filter(([y]) => y < 1e-6);
    assert(slides.length >= 3, `${breed}: no foot on the ground`);
    assert(slides.every(([, v]) => v < .02), `${breed}: a hoof slides at ${max(...slides.map(s => s[1])).toFixed(2)} m/s`);
    held++;
  }
  assert(held > 3, `${breed}: hardly walks`);
}
{
  // hens scatter, cattle in a pen stay
  const hen = posed('hen', { aRoam: .5, aDown0: 1, aDown1: 1 });
  const c = KINDS.hen.near()[0];
  const away = hen(c, 5, .4, 0);
  const calm = hen(c, 5, ...FARAWAY);
  assert(hypot(away.x - .4, away.z) > hypot(calm.x - .4, calm.z) + .5, 'hens run from a person');
  const cow = posed('hanwoo', { aRoam: .4, aFree: 0 });
  assert.equal(cow(c, 5, 1, 0).x, cow(c, 5, ...FARAWAY).x);
}

// ---- lying down and getting up ----

{
  const a = { kind: 'hanwoo', roam: 1.9, seed: .4, draw: .5, pose: null, tau: 0, since: 0 };
  const [graz, rest] = [{ lie: 0, down: 1, run: 1 }, { lie: 1, down: 0, run: 0 }];
  assert(change(a, graz, 10) && !change(a, graz, 11));
  let t = 10;
  while (wayTime(a, t) / KINDS.hanwoo.cycle % 1 > STANDS) t += .5;
  assert(!change(a, rest, t + .5), 'it ends its walk first');
  while (!change(a, rest, t)) t += .5;
  const frozen = wayTime(a, t);
  assert(t < 10 + 2 * KINDS.hanwoo.cycle && wayTime(a, t + 100) === frozen);
  assert(change(a, graz, t + 60) && abs(wayTime(a, t + 60) - frozen) < 1e-9, 'and goes on where it stopped');
  assert.equal(a.was.lie, 1);
}

// ---- ground ----

{
  const slope = lean({ H: (x, z) => 5 + .2 * x - .1 * z }, 3, 4, 2);
  assert(abs(slope.sx - .2) < 1e-9 && abs(slope.sz + .1) < 1e-9 && abs(slope.y - 5.2) < 1e-9);
  assert.equal(lean({ H: x => (x > 0 ? 1 : 0) }, 0, 0, 1), null, 'no cow on a step');
  assert.equal(lean({ H: () => NaN }, 0, 0, 1), null);
  const P = [...scatter(0, 0, 20, 30, 4, 7)];
  assert(P.length > 20 && P.every(([x, z], i) => hypot(x, z) <= 20 && P.every(([a, b], j) => i === j || hypot(a - x, b - z) >= 4)));
}

// ---- farmyards ----

const env = await testEnv();
{
  const count = { jindo: [0, 0], else: [0, 0], hens: 0, cats: 0, yards: 0 };
  for (const [lat, lon, who] of [[34.45, 126.25, 'jindo'], [36.42, 128.1, 'else'], [34.65, 127.3, 'else']]) {
    for (const v of await villagesAt(env, lat, lon, 6000)) {
      const town = env.villages.town(v);
      for (const y of v.yards) {
        const herds = yardHerds(y, town);
        assert.deepEqual(herds.map(h => h.key), yardHerds(y, town).map(h => h.key));
        count[who][0]++;
        count.yards++;
        for (const h of herds) {
          if (h.key.startsWith('dog')) count[who][1]++;
          if (h.key.startsWith('cat')) count.cats++;
          if (!h.key.startsWith('hens')) continue;
          count.hens++;
          const things = layYard(y, town);
          const c = coopPlace(y, things);
          assert(clearOf(things, c.x, c.z, 1.4, 1.3) && abs(c.x) < y.half, 'the coop stands in something');
          const members = [];
          [...h.place('day', a => members.push(a), env)];
          const birds = members.filter(a => a.breed);
          for (const b of birds) assert(hypot(b.x - y.x, b.z - y.z) < y.half * 1.42, 'a hen outside its yard');
          assert(birds.filter(b => b.breed === 'rooster').length <= 1);
          const asleep = [];
          [...h.place('night', a => asleep.push(a), env)];
          assert.deepEqual(asleep.map(a => a.kind), ['coop'], 'at night only the coop is to be seen');
        }
      }
    }
  }
  const part = ([n, k]) => k / n;
  assert(part(count.jindo) > .7 && part(count.else) > .1 && part(count.else) < .5, `dogs: ${part(count.jindo).toFixed(2)} in Jindo, ${part(count.else).toFixed(2)} elsewhere`);
  assert(count.hens > count.yards * .01 && count.cats > count.yards * .08, `${count.hens} coops and ${count.cats} cats in ${count.yards} yards`);
}

// ---- goats ----

{
  const share = async (lat, lon) => {
    const list = await villagesAt(env, lat, lon, 5000);
    return list.filter(v => goatHerd(v, env.villages.town(v))).length / list.length;
  };
  const [south, north] = [await share(34.75, 127.1), await share(37.75, 127.6)];
  assert(south > 2 * north, `goats at ${south.toFixed(2)} of the villages in the south, ${north.toFixed(2)} in the north`);
  const hill = Object.create(env, { H: { value: (x, z) => 40 + .2 * x } });
  const v = (await villagesAt(env, 34.75, 127.1, 5000)).find(q => goatHerd(q, env.villages.town(q)));
  const herd = goatHerd(v, env.villages.town(v));
  const goats = [];
  [...herd.place('day', a => goats.push(a), hill)];
  assert(goats.length >= 4 && goats.every(g => g.kind === 'goat' && abs(g.sx - .2) < 1e-6 && abs(g.y - 40 - .2 * g.x) < 1e-6));
  const flat = [];
  [...herd.place('day', a => flat.push(a), Object.create(env, { H: { value: () => 3 } }))];
  assert.equal(flat.length, 0, 'goats keep to slopes');
  assert.equal(herd.state(day(1, 10), 12, sun), '');
}

// ---- sheds ----

const [BI, BJ] = [160, 420];
const { mesh: farm, sheds } = farmMesh(BI, BJ, .7);
new THREE.Scene().add(farm);
{
  const found = shedsOf(farm, sheds[0].x, sheds[0].z, 300);
  assert.equal(found.length, sheds.length);
  found.forEach((p, k) => assert(hypot(p.x - sheds[k].x, p.z - sheds[k].z) < .01 && abs(p.yaw - sheds[k].yaw) < 1e-5 && p.l === Math.fround(sheds[k].l)));
  const herd = shedHerd(found[0], env);
  const members = [];
  const run = herd.place('day', a => members.push(a), env);
  let r;
  do r = run.next(); while (!r.done);
  assert.equal(r.value.length, 4, 'a pen has four sides');
  const p = found[0];
  const into = a => { const [x, z] = [a.x - p.x, a.z - p.z]; return [Math.cos(p.yaw) * x - Math.sin(p.yaw) * z, Math.sin(p.yaw) * x + Math.cos(p.yaw) * z]; };
  const rail = members.filter(a => a.place === 'rail');
  assert(rail.length > 4);
  for (const a of rail) {
    const [u, v] = into(a);
    const cow = posed(a.kind, { aX: a.x, aY: a.y, aZ: a.z, aYaw: a.yaw, aSize: a.size });
    const all = KINDS[a.kind].near().map(c => ({ c, v: abs(into(((q) => ({ x: q[0], z: q[2] }))(cow(c, 0, ...FARAWAY).p))[1]) }));
    assert(abs(u) < p.l / 2 && abs(v) < .42 * p.w, 'the body is inside');
    assert(all.filter(q => q.c.part === HEAD).some(q => q.v > .42 * p.w + .4) && all.filter(q => q.c.part === LEG_HR).every(q => q.v < .42 * p.w), 'the head looks out over the rails');
    assert(all.every(q => q.v < p.w / 2 + .7), 'under the eaves');
  }
  // the animals in the pen stay between its fences
  const [a, b, c, d] = r.value;
  const fence = q => { const s = [q[0] - (a.x + c.x) / 2, q[1] - (a.z + c.z) / 2]; return [abs(Math.cos(a.yaw) * s[0] - Math.sin(a.yaw) * s[1]), abs(Math.sin(a.yaw) * s[0] + Math.cos(a.yaw) * s[1])]; };
  const penned = members.filter(q => q.place === 'pen');
  assert(penned.length >= 4);
  for (const q of penned) {
    const cow = posed(q.kind, { aX: q.x, aZ: q.z, aSeed: q.seed, aRoam: q.roam, aFree: 0, aSize: q.size, aDown0: 1, aDown1: 1, aSince: 0 });
    for (let t = 0; t < 80; t += 4) for (const e of KINDS[q.kind].near()) {
      const w = cow(e, t, ...FARAWAY).p;
      const [u, v] = fence([w[0], w[2]]);
      assert(u < a.l / 2 && v < b.l / 2, `${q.breed}: through the fence`);
    }
  }
  assert(hypot((a.x + c.x) / 2 - p.x, (a.z + c.z) / 2 - p.z) > p.w / 2 + b.l / 2 && d.l === b.l);
  const pieces = members.filter(q => q.kind === 'pipes').length;
  assert.equal(pieces * 3, 2 * (a.l + b.l), 'the fence is closed');
}

// ---- slots ----

{
  const many = (kind, n, r) => Array.from({ length: n }, (_, i) => ({ kind, breed: isThing(kind) ? '' : kind, x: r * i / n, z: 0 }));
  const list = [...many('hanwoo', 90, 250), ...many('hen', 40, 60), ...many('pipes', 200, 150)];
  for (const most of [MOST, MOST / 2]) {
    const chosen = choose(list, 0, 0, most);
    const { lines, slots } = fill(chosen);
    assert(slots.length <= most, `${slots.length} instances`);
    assert.equal(lines.filter(Boolean).length, chosen.length);
    assert(chosen.some(c => c.near && c.a.kind === 'hanwoo'));
    slots.forEach(([first, n]) => { for (let k = 0; k < n; k++) if (lines[first + k]) assert.equal(shapes().rows[lines[first + k].shape].share, n); });
  }
  assert(MOST * CORNERS / 3 <= 9000);
  assert.equal(choose(many('hanwoo', 5, 0).map(a => ({ ...a, x: REACH.hanwoo[1] + 1 })), 0, 0).length, 0);
  const edge = [{ kind: 'sheep', breed: 'sheep', x: REACH.sheep[0] * 1.08, z: 0 }];
  assert(!choose(edge, 0, 0)[0].near && choose([{ ...edge[0], fine: true }], 0, 0)[0].near, 'a sheep at the edge does not flicker');
}
for (const breed in BREEDS) for (const q of [0, .5, .999]) assert(coatIndex(coatOf(breed, q)) >= 0);

// ---- running ----

const camera = new THREE.PerspectiveCamera();
for (const r of ranches) {
  const w = await world('2027-06-20', 10);
  const s = w.run(r.x, r.z, 25);
  const out = [...w.animals.herds.values()].filter(h => h.plan.key.startsWith('ranch:' + r.ko));
  assert(out.length === r.herds.length && out.every(h => h.state === 'out' && h.members.length > .5 * drawnOf(3)), `${r.ko}: ${out.map(h => h.members.length)}`);
  const want = r.herds.reduce((n, h) => n + drawnOf(h.count), 0);
  const have = out.reduce((n, h) => n + h.members.length, 0);
  assert(have > .5 * want, `${r.ko}: ${have} of ${want} found a place`);
  assert(s.triangles > 0 && s.triangles <= 9000 && s.ms < 4, JSON.stringify(s));
  for (const h of out) for (const a of h.members) assert(abs(a.y - (20 + 1.5 * Math.sin(a.x / 90) + 1.2 * Math.cos(a.z / 110))) < .15, 'stands on the ground');

  const m = w.mesh();
  const data = () => { const u = { uniforms: {}, vertexShader: '', fragmentShader: '' }; m.material.onBeforeCompile(u); return u.uniforms; };
  assert(data().uAnTable.value.image.data.every(Number.isFinite) && data().uAnShapes.value.image.data.every(Number.isFinite));
  const { version } = data().uAnTable.value;
  for (let i = 0; i < 20; i++) { pass(16); m.onBeforeRender({}, w.scene, camera); }
  assert.equal(data().uAnTable.value.version, version, 'a frame writes no animal');
  assert(data().uAnMan.value.length() < 1.5, 'it knows where the player is');
  w.animals.dispose();
  assert(w.scene.children.length === 0 && w.extra.length === 0);
}
{
  const r = ranch('제주마방목지');
  const w = await world('2027-06-20', 10);
  const full = w.run(r.x, r.z, 25).drawn;
  const weak = (await world('2027-06-20', 10, { low: true })).run(r.x, r.z, 25);
  assert(weak.triangles <= 4500 && weak.drawn < .7 * full, `${weak.drawn} of ${full} on a weak device`);
  assert.equal((await world('2027-01-10', 12)).run(r.x, r.z, 10).triangles, 0, 'no horses on the high pasture in winter');
  // nobody near any more
  w.run(r.x, r.z - 700, 2);
  assert(![...w.animals.herds.keys()].some(k => k.startsWith('ranch')));
}
{
  // sheep in winter are in the yard, with a fence that stops walkers
  const r = ranch('대관령양떼목장');
  const w = await world('2027-01-10', 12);
  w.run(r.x, r.z, 20);
  const h = [...w.animals.herds.values()].find(q => q.plan.key.startsWith('ranch:대관령'));
  assert(h.state === 'home' && h.members.filter(a => a.breed === 'sheep').length > 5 && h.members.some(a => a.kind === 'boards'));
  assert(w.extra.length >= 4);
  // while somebody stands there they do not vanish at dusk
  const s = await world('2027-06-20', 18);
  s.run(r.x, r.z, 20);
  const flock = [...s.animals.herds.values()].find(q => q.plan.key.startsWith('ranch:대관령'));
  for (let hour = 18; hour < 23; hour += .25) { __game.hour = hour; s.run(r.x, r.z, 1); }
  assert.equal(flock.state, 'out');
  s.run(r.x + 170, r.z, 5);
  assert.equal(flock.state, 'home', 'they go in once nobody is near');
}
{
  const r = ranch('대관령양떼목장');
  const requests = [];
  // only the ranches are counted: the zoos ask for a list of their own once
  const json = (file, signal) => file === 'country/ranches.json' ? new Promise((resolve, reject) => requests.push({ signal, resolve, reject })) : Promise.resolve({ places: [] });
  const w = await world('2027-01-10', 12, { over: { json } });
  const visit = seconds => w.run(r.x, r.z, seconds);
  const herd = () => [...w.animals.herds.values()].find(h => h.plan.key.startsWith('ranch:대관령'));
  requests[0].reject(Error('offline'));
  await Promise.resolve();
  visit(4);
  assert.equal(requests.length, 1);
  visit(1);
  requests[1].resolve({ ranches: [{ ...r, home: [null, 5] }] });
  await Promise.resolve();
  visit(10);
  assert.equal(requests.length, 3);
  visit(30);
  assert(requests[2].signal.aborted);
  visit(20);
  requests[3].resolve({ ranches });
  await Promise.resolve();
  requests[2].resolve({ ranches: [ranch('제주마방목지')] });
  await Promise.resolve();
  visit(20);
  assert.equal(herd().state, 'home');
  assert.equal(herd().solids.length, 4);
  // Standing right at the fence at noon. Changing only the saved day
  // must let the sheep out, then put them back when returning online.
  const fence = herd().solids[0];
  setGameDay('2027-06-20', true);
  w.run(fence.x0, fence.z0, 12);
  assert.equal(herd().state, 'out');
  assert(!w.extra.includes(fence));
  __game.online = { hour: 12 };
  visit(12);
  assert.equal(herd().state, 'home');
  assert.equal(requests.length, 4);
  setGameDay(null, true);
  const other = await world('2027-01-10', 12, { over: { json } });
  other.extra.push({ wall: true });
  w.animals.dispose();
  assert.equal(w.extra.length, 0);
  assert.deepEqual(other.extra, [{ wall: true }]);
  other.animals.dispose();
  assert(requests.at(-1).signal.aborted);
}
{
  // cattle at a shed, and the shed gone
  const { mesh } = farmMesh(BI, BJ, .7);
  const [x, z] = [sheds[0].x, sheds[0].z];
  const w = await world('2027-01-10', 12, { mesh, over: { cover: () => 11 } });
  const s = w.run(x, z + 40, 25);
  assert(s.animals > 8 && s.triangles <= 9000, JSON.stringify(s));
  const nothing = await world('2027-01-10', 12, { mesh, over: { cover: () => 11, free: () => false } });
  assert.equal(nothing.run(x, z + 40, 25).triangles, 0, 'nothing where the ground is taken');
}
console.log(`[OK] countryside animals: ${ranches.length} ranches, ${KIND_NAMES.length} shapes, at most ${MOST * CORNERS / 3} triangles`);
