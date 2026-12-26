// Entrances of the villages: what a village has by region and size, where it stands, and the shapes themselves on real villages of six provinces
import assert from 'node:assert/strict';
import * as village from '../public/countryside/village/index.js';
import { customsOf, regionOf } from '../public/countryside/village/customs.js';
import { ROOMS, findPlace, guess, layCommon, layGate, towards } from '../public/countryside/village/plan.js';
import { azaleas, latitude, litter, papers, peppers } from '../public/countryside/village/season.js';
import { crownOf } from '../public/countryside/village/crowns.js';
import { sizeOf } from '../public/countryside/village/trees.js';
import { flagsOf, streaming } from '../public/countryside/village/flags.js';
import { face } from '../public/countryside/village/forms.js';
import { sculpt } from '../public/nature/kit.js';
import { buildSite, checkSite, outward, testEnv, villagesAt } from './lib/countryside.mjs';

const PLACES = { 전북: [35.75, 126.85], 경북: [36.4, 128.65], 충북: [36.3, 127.65], 강원: [37.6, 128.45], 제주: [33.4, 126.3], 경남: [35.3, 128.35] };
const run = it => { let r = it.next(); while (!r.done) r = it.next(); return r.value; };

// ---- customs, over a whole invented country ----

const count = (sido, county = '', houses = 20, n = 6000) => {
  const c = { hackberry: 0, trees: 0, pavilions: 0, mojeong: 0, jangseung: 0, cairns: 0, bangsatap: 0, gates: 0, hall: 0, ropes: 0 };
  for (let i = 0; i < n; i++) {
    const v = { x: 50000 + i * 37, z: 90000 + (i * 7919) % 50000, houses };
    const got = customsOf(v, { sido, county, town: '' });
    c.trees += !!got.tree;
    c.hackberry += got.tree?.species === 'hackberry';
    c.ropes += !!got.tree?.rope;
    c.pavilions += !!got.pavilion;
    c.mojeong += got.pavilion?.style === 'mojeong';
    c.jangseung += got.gate?.kind === 'guardians';
    c.cairns += got.gate?.kind === 'cairn';
    c.bangsatap += got.gate?.kind === 'bangsatap';
    c.gates += !!got.gate;
    c.hall += got.hall.length;
  }
  for (const k in c) c[k] /= n;
  return c;
};
{
  const jeonnam = count('전남');
  const gyeongbuk = count('경북');
  const jeju = count('제주');
  const gangwon = count('강원');
  assert(jeonnam.mojeong > .4 && gyeongbuk.mojeong === 0 && jeju.mojeong === 0, 'mojeong belong to Honam');
  assert(jeju.hackberry / jeju.trees > .8 && gangwon.hackberry === 0, 'hackberries grow in the south');
  assert(jeju.bangsatap > .03 && jeju.cairns === 0 && jeonnam.bangsatap === 0);
  assert(jeju.jangseung === 0);
  // 540 jangseung were counted for some 50,000 villages of today's list: rare everywhere
  for (const c of [jeonnam, gyeongbuk, gangwon]) assert(c.jangseung > .002 && c.jangseung < .035 && c.ropes < .1, JSON.stringify(c));
  assert(count('충북', '옥천군').cairns > 5 * count('충북', '음성군').cairns, 'cairns on the upper Geum');
  assert(count('경기', '', 50).hall > 1.4 * count('경기', '', 9).hall, 'a large village has more');
  for (let i = 0; i < 300; i++) assert.notEqual(customsOf({ x: i * 97, z: i, houses: 40 }, { sido: '충북', county: '청주시', town: '용담.명암.산성동' }).gate?.kind, 'stone');
  assert(regionOf('광주') === 'honam' && regionOf('울산') === 'yeongnam');
}

// ---- seasons ----

{
  const env = await testEnv();
  assert(Math.abs(latitude(env, env.xz(35.2, 128)[1]) - 35.2) < 1e-6);
  const day = (m, d) => (Date.UTC(2026, m - 1, d) - Date.UTC(2026, 0, 1)) / 864e5;
  for (const s of ['zelkova', 'hackberry', 'ginkgo']) {
    assert.equal(litter(s, day(7, 20), 36).carpet, 0, `${s} drops its leaves in summer`);
    assert(litter(s, day(11, 22), 37.5).carpet > .3, `${s} has leaves under it in late autumn`);
    for (let d = 1; d < 366; d++) assert(Math.abs(litter(s, d, 35).carpet - litter(s, d - 1, 35).carpet) < .12, `${s} jumps on day ${d}`);
  }
  assert(litter('pine', day(7, 20), 36).carpet > 0, 'needles lie under a pine all year');
  assert(litter('zelkova', day(11, 18), 38).carpet > litter('zelkova', day(11, 18), 34).carpet, 'autumn comes from the north');
  assert(papers(day(3, 1)) && !papers(day(8, 1)));
  assert(peppers(day(9, 1), 13) && !peppers(day(9, 1), 22) && !peppers(day(1, 5), 13));
  assert(azaleas(day(4, 28), 37.5) && !azaleas(day(4, 28), 33.4), 'over on Jeju by then');
}

// ---- layout ----

/** Metres between the feet of two pieces: circles, a pavilion is a rectangle */
function gap(a, b) {
  if (b.kind === 'pavilion') return gap(b, a);
  if (a.kind !== 'pavilion') return Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r;
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const u = Math.abs(Math.cos(a.yaw) * dx - Math.sin(a.yaw) * dz) - a.w / 2;
  const v = Math.abs(Math.sin(a.yaw) * dx + Math.cos(a.yaw) * dz) - a.d / 2;
  return Math.hypot(Math.max(0, u), Math.max(0, v)) - b.r;
}

const HALL = ['speaker', 'board', 'bins', 'flags', 'exercise', 'bicycle'];
{
  const at = { x: 0, z: 0, yaw: .7 };
  const v = { x: 0, z: 0, houses: 40, gate: { x: 0, z: 0, yaw: .7, half: 3 }, yards: [] };
  const seats = ['platform', 'ring', 'none'];
  const pavilions = [null, { style: 'round', sides: 6 }, { style: 'mojeong', bays: 2, deep: 1 }, { style: 'mojeong', bays: 3, deep: 2 }, { style: 'jeongja', bays: 2, deep: 2 }];
  for (const room of ROOMS) for (const seat of [null, ...seats]) for (const pavilion of pavilions) for (const mirror of [false, true]) {
    const tree = seat && { species: 'zelkova', age: 1, seat };
    const list = layCommon({ ...at, room }, v, { region: 'honam', size: 2, tree, pavilion, hall: HALL, mirror });
    const name = JSON.stringify({ room, seat, pavilion, mirror });
    for (const p of list) assert(Math.hypot(p.x, p.z) + (p.kind === 'pavilion' ? 0 : p.r) <= room + .5, `${p.kind} leaves the free ground: ${name}`);
    // everything stands apart, but for the seats that belong to the tree
    const own = new Set(['tree', 'ring', 'platform']);
    list.forEach((a, i) => list.slice(i + 1).forEach(b => {
      if (own.has(a.kind) && own.has(b.kind)) return;
      assert(gap(a, b) > -.05, `${a.kind} stands in ${b.kind}: ${name}`);
    }));
  }
  const pair = layGate(v, { gate: { kind: 'guardians', birds: 3 }, mirror: false });
  assert.equal(pair.filter(p => p.kind === 'jangseung' && p.male).length, 1);
  assert.equal(pair.filter(p => p.kind === 'sotdae').length, 3);
  for (const p of pair) assert(Math.hypot(p.x, p.z) < 2.6);
  // a way east of the place: +z of a piece, (sin yaw, cos yaw), looks east
  assert(Math.abs(Math.sin(towards([[10, -50], [10, 50]], 0, 0)) - 1) < 1e-9);
}

// ---- search ----

{
  const v = { x: 100, z: 0, r: 80, houses: 20, gate: { x: 0, z: 0, yaw: 0, half: 3 }, yards: [{ x: 20, z: 0, half: 3.5 }] };
  const from = guess(v, { byHall: false });
  assert(Math.abs(from.x - 20) < 1e-9, 'twenty metres into the village');
  const env = await testEnv({ H: () => 5 });
  const place = run(findPlace(v, from, env));
  assert.equal(place.room, 9);
  assert(Math.hypot(place.x - 20, place.z) >= 12.5, 'keeps off the yard');
  const narrow = await testEnv({ H: () => 5, free: (x, z, r) => r < 7 });
  assert.equal(run(findPlace(v, from, narrow)).room, 6.5);
  assert.equal(run(findPlace(v, from, await testEnv({ free: () => false }))), null);
  assert.equal(run(findPlace(v, from, await testEnv({ cover: () => 1 }))), null, 'not in the woods');
  assert.equal(run(findPlace(v, from, await testEnv({ H: x => x * .4 }))), null, 'not on a steep slope');
  const lane = { way: { pts: [[-200, 30], [200, 30]] }, d: 4 };
  const beside = await testEnv({ H: () => 5, road: (x, z, r) => (Math.abs(z - 30) - 2 < r ? lane : null), free: (x, z, r) => Math.abs(z - 30) - 2 > r });
  const near = run(findPlace(v, from, beside));
  assert(Math.abs(near.z - 30) < 18.1 && Math.cos(near.yaw) * Math.sign(30 - near.z) > .99, 'beside the lane, looking at it');
}

// ---- shapes ----

/** Volume enclosed by the triangles round a point, positive when they look outwards */
function volume(g, [ox, oy, oz]) {
  let sum = 0;
  for (let q = 0; q < g.p.length; q += 9) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = g.p.subarray(q, q + 9).map((v, i) => v - [ox, oy, oz][i % 3]);
    sum += (ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)) / 6;
  }
  return sum;
}
{
  const S = sculpt();
  face(S, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [1, 1, 1], [0, 1, 0]);
  assert(S.done().v[1] > 100, 'turned to the asked side');

  for (const s of ['zelkova', 'hackberry', 'ginkgo', 'pine']) {
    for (const crown of [4, 6.2]) {
      const { h, r } = sizeOf(s, crown, 1);
      assert(h > 7 && h < 20 && r > .2 && r < .9, `${s}: ${h} m high, ${r} m`);
      const pool = { zelkova: 'zelk', hackberry: 'zelk', ginkgo: 'gink', pine: 'pine' }[s];
      const stems = crownOf(s, 500, 20, 900, h, r, 3);
      for (const [kind, x, y, z, tall, , , a, b] of stems) {
        assert(kind === pool && y === 20 && Math.hypot(x - 500, z - 900) < r, `${s}: a stem beside the bole`);
        assert(tall <= h && tall > h * .6 && Math.hypot(a, b) * tall < crown, `${s}: a stem leans out of the crown`);
      }
    }
  }
  // the national flag is the left one of two and the middle one of three
  assert.deepEqual(flagsOf(false), ['national', 'saemaul']);
  assert.equal(flagsOf(true)[1], 'national');
  for (let a = 0; a < 7; a += .1) {
    // along the row and along the flag as x, z in the world
    const across = Math.abs(Math.cos(a) * -Math.sin(streaming(a)) + Math.sin(a) * Math.cos(streaming(a)));
    assert(across > .7, 'flags do not lie across their neighbours');
  }
}

// ---- real villages ----

const most = {};
let built = 0;
let empty = 0;
const kinds = new Set();
for (const [sido, [lat, lon]] of Object.entries(PLACES)) {
  for (const day of [35, 240, 312]) {
    const env = await testEnv({ day, hour: 13 });
    const near = await villagesAt(env, lat, lon, 4000);
    assert(near.length > 10, sido);
    const [x, z] = env.xz(lat, lon);
    const list = village.sites(null, x, z, 4000, env);
    assert.equal(new Set(list.map(s => s.k)).size, list.length);
    assert(list.length > near.length * .8 && list.length <= near.length * 2);
    for (const s of list) {
      const name = s.customs.gate && s.k[0] === 'g' ? s.customs.gate.kind : 'shared place';
      buildSite(village, s, env); // finds the place
      const a = checkSite(village, s, env, { near: 900 });
      built++;
      if (!a.tris[0]) empty++;
      kinds.add(name);
      const m = most[name] ||= [0, 0];
      a.tris.forEach((t, i) => { m[i] = Math.max(m[i], t); });
      if (name === 'cairn' || name === 'bangsatap') assert(volume(a.shapes[0], [s.x, env.H(s.x, s.z), s.z]) > 3, 'a heap of stones');
      if (name === 'stone') {
        assert(a.texts.length >= 1 && a.texts.map(t => t[0]).join('').includes(s.town.town), 'the name of the town');
        for (const [, tx, tz, nx, nz] of a.texts) assert((tx - s.x) * nx + (tz - s.z) * nz > .2, 'letters in front of the stone');
      }
      if (name === 'stone' || name === 'guardians') assert(outward(a.shapes[0]) >= .97, name);
      assert(a.solids.length || !a.tris[0], 'something to bump into');
    }
    // the same village answers with the same sites
    const inner = sites => sites.filter(s => Math.hypot(s.x - x, s.z - z) < 3900).map(s => s.k);
    assert.deepEqual(inner(village.sites(null, x, z, 4000, env)), inner(list));
  }
}
assert(kinds.has('stone') && kinds.has('shared place'));
assert.equal(empty, 0);

// ---- one of each rare thing ----

{
  const env = await testEnv({ day: 45, hour: 12 });
  const town = { sido: '전남', county: '화순군', town: '도암면' };
  const v = { x: 1000, z: 3e5, houses: 40, yards: [], gate: { x: 1050, z: 3e5, yaw: 1, half: 3 } };
  const gate = g => ({ k: 'x', x: v.gate.x, z: v.gate.z, r: 3, v, town, customs: { region: 'honam', size: 2, gate: g } });
  for (const g of [{ kind: 'guardians', birds: 3 }, { kind: 'guardians', stone: true, birds: 0 }, { kind: 'birds', birds: 2 }, { kind: 'cairn' }, { kind: 'bangsatap', figure: true }, { kind: 'bangsatap' }]) {
    const a = checkSite(village, gate(g), env);
    const words = a.texts.map(t => t[0]).join('');
    assert.equal(words, g.kind === 'guardians' && !g.stone ? '천하대장군지하여장군' : '');
    // the longest 5 m pole, no bird higher than 6 m
    for (const s of a.shapes) for (let q = 1; q < s.p.length; q += 3) assert(s.p[q] - env.H(v.gate.x, v.gate.z) < 6);
  }
  const place = { x: v.x, z: v.z, room: 9, yaw: 0 };
  const shared = (tree, pavilion, hall) => ({ k: 'y', x: v.x, z: v.z, r: 9, from: v, place, v, town, customs: { region: 'honam', size: 2, tree, pavilion, hall } });
  const old = buildSite(village, shared({ species: 'zelkova', age: 1, seat: 'ring' }, null, []), env);
  assert.equal(old.planted.length, 5, 'five stems with the leaves of the game');
  assert(old.planted.every(([, x, , z]) => Math.hypot(x - v.x, z - v.z) < 4) && old.solids.length > 0);
  for (const roof of ['hip', 'hipgable', 'gable']) {
    const a = buildSite(village, shared(null, { style: 'mojeong', bays: 2, deep: 1, roof }, []), env);
    assert.equal(a.solids.length, 6, 'six posts');
    assert.equal(a.ways.length, 1, 'a floor to stand on');
    // the roof is closed: seen as a body it has the volume of a low prism
    assert(volume(a.shapes[0], [v.x, env.H(v.x, v.z), v.z - 2.6]) > 8, roof);
  }
}
console.log(`[OK] ${built} sites of villages, triangles far/near at most ${Object.entries(most).map(([k, [f, n]]) => `${k} ${f}/${n}`).join(', ')}`);
