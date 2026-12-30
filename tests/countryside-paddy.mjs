// The year of the paddies (public/countryside/paddy): dates by region, colours, which paddy a place belongs to in the game and in the ground shader, the plants
// near the player, and that all other ground is left alone.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { testEnv } from './lib/countryside.mjs';
import { CELL, MARSH, layBlock, probes, DIKE } from '../public/nature/farmland-plan.js';
import { hash } from '../public/nature/kit.js';
import { latitude } from '../public/countryside/field/calendar.js';
import { BARLEY, DRAWS, GRASS, RICE, stageOf, yearOf } from '../public/countryside/paddy/calendar.js';
import { KEPT, codeOf, cropOf, decode, encode, paddyAt } from '../public/countryside/paddy/blocks.js';
import { groundOf, standOf, standsOf } from '../public/countryside/paddy/look.js';
import { secondCrops } from '../public/countryside/paddy/regions.js';
import { MOST, REACH, plantsNear, reachOf } from '../public/countryside/paddy/rows.js';
import { LOOKS, SIDE, firstBlock, readLook, writeLooks, writeMap } from '../public/countryside/paddy/uniforms.js';
import { corners } from '../public/countryside/paddy/plants.js';

const file = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const day = (month, date) => Math.floor((Date.UTC(2026, month - 1, date) - Date.UTC(2026, 0, 1)) / 864e5);
const draws = Array.from({ length: DRAWS }, (_, k) => k);
const drain = g => { let r; do r = g.next(); while (!r.done); return r.value; };
const CHEORWON = 38.2;
const GIMJE = 35.8;
const JINJU = 35.2;

// ---- the calendar ----

for (const lat of [JINJU, GIMJE, 36.6, 37.3, CHEORWON]) {
  for (const crop of [RICE, BARLEY, GRASS]) {
    for (const d of draws) {
      const y = yearOf(crop, lat, d);
      const name = `crop ${crop}, ${lat}, draw ${d}`;
      assert(y.plough < y.flood && y.flood < y.plant && y.plant < y.heading && y.heading < y.harvest && y.harvest < 330, name + ': ' + JSON.stringify(y));
      assert(y.plant - y.flood >= 5 && y.plant - y.flood <= 18, name + ': under water before planting');
      assert(y.heading <= day(8, 29) && y.harvest - y.heading >= 45 && y.harvest - y.heading < 75, name + ': ripens in time');
      if (y.cut !== null) assert(y.cut < y.plough && y.sow > y.harvest, name + ': the second crop has the field to itself');
      // ages run on. Only soil that was ploughed before winter is turned a second time
      for (let k = 1; k < 365; k++) {
        const [a, b] = [stageOf(crop, lat, d, k - 1), stageOf(crop, lat, d, k)];
        assert(b.stage !== a.stage || y.fallow !== null && b.stage === 'soil' && b.age < 1 || Math.abs(b.age - a.age - 1) < 1e-6, `${name}: day ${k}`);
      }
      const [eve, newYear] = [stageOf(crop, lat, d, 364), stageOf(crop, lat, d, 0)];
      assert(eve.stage === newYear.stage && Math.abs(newYear.age - eve.age - 1) < 1e-6, name + ': no jump at New Year');
    }
  }
}
const stages = (crop, lat, when) => draws.map(d => stageOf(crop, lat, d, when).stage);
const count = (list, s) => list.filter(v => v === s).length;
assert(yearOf(RICE, CHEORWON, 0).plant < day(5, 15) && yearOf(RICE, JINJU, 0).plant >= day(6, 1), 'the north plants first');
assert(yearOf(RICE, CHEORWON, 0).harvest < day(9, 10) && yearOf(RICE, JINJU, 0).harvest > day(10, 1), 'and cuts first');
for (const lat of [GIMJE, 37, CHEORWON]) {
  assert(count(stages(RICE, lat, day(1, 15)), 'stubble') >= 7, 'stubble in January');
  assert(count(stages(RICE, lat, day(7, 20)), 'rice') === DRAWS && count(stages(BARLEY, lat, day(7, 20)), 'rice') === DRAWS, 'rice everywhere in July');
}
assert(count(stages(RICE, 37.2, day(4, 25)), 'soil') >= 5, 'ploughed in late April');
assert(count(stages(RICE, 37.2, day(5, 18)), 'water') >= 3, 'under water in May');
for (const [lat, when] of [[37.2, day(5, 22)], [GIMJE, day(6, 5)], [GIMJE, day(10, 12)], [CHEORWON, day(9, 20)]]) {
  assert(new Set(stages(RICE, lat, when)).size > 1, `a patchwork while the work goes on: ${lat}, day ${when}`);
}
assert(yearOf(BARLEY, GIMJE, 0).plant > day(6, 5) && draws.every(d => yearOf(BARLEY, GIMJE, d).flood > yearOf(RICE, GIMJE, d).flood), 'water comes later after barley');
assert(draws.every(d => yearOf(GRASS, GIMJE, d).cut < yearOf(BARLEY, GIMJE, d).cut), 'ryegrass is cut before barley');

// ---- where second crops grow ----

assert(secondCrops('김제시', GIMJE).barley > .1 && secondCrops('영광군', 35.28).barley > .1 && secondCrops('해남군', 34.6).barley > .1);
assert(secondCrops('철원군', CHEORWON).barley === 0 && secondCrops('철원군', CHEORWON).grass === 0 && secondCrops('이천시', 37.27).barley === 0);
const env = await testEnv();
{
  const names = new Set(JSON.parse(file('public/data/nature/farmland.json')).names);
  for (const [, name] of file('public/countryside/paddy/regions.js').matchAll(/['\s]([가-힣]+[시군구])[':]/g)) assert(names.has(name), name + ' is a county of the map');
}
{
  const n = [0, 0, 0, 0];
  for (let i = -60; i < 60; i++) for (let j = 700; j < 820; j++) n[cropOf(i, j, { barley: .2, grass: .15 })]++;
  assert(Math.abs(n[BARLEY] / 14400 - .2) < .03 && Math.abs(n[GRASS] / 14400 - .15) < .03, 'shares are kept: ' + n);
}

// ---- colours ----

const green = ([r, g, b]) => g > r * 1.15 && g > b * 2;
const gold = ([r, g, b]) => r > g * 1.15 && g > b * 2;
for (const crop of [RICE, BARLEY, GRASS]) {
  for (const d of draws) {
    for (let k = 0; k < 365; k++) {
      const g = groundOf(standOf(crop, GIMJE, d, k));
      for (const v of g.colour) assert(v > .02 && v < .55, `colour ${g.colour} on day ${k}`);
      for (const v of [g.water, g.rows, g.swath, g.tall, g.clods]) assert(v >= 0 && v <= 1, `day ${k}: ${JSON.stringify(g)}`);
      const next = groundOf(standOf(crop, GIMJE, d, k + 1 > 364 ? 0 : k + 1));
      const [a, b] = [stageOf(crop, GIMJE, d, k), stageOf(crop, GIMJE, d, (k + 1) % 365)];
      if (a.stage === b.stage && b.age > a.age) for (let q = 0; q < 3; q++) assert(Math.abs(g.colour[q] - next.colour[q]) < .035, `crop ${crop} jumps on day ${k}, draw ${d}`);
    }
  }
}
const at = (crop, lat, when) => draws.map(d => groundOf(standOf(crop, lat, d, when)));
assert(at(RICE, GIMJE, day(7, 25)).every(l => green(l.colour) && l.water < .05), 'dense and green in late July');
assert(at(RICE, 37, day(9, 22)).filter(l => gold(l.colour)).length >= 4, 'gold in late September');
assert(at(BARLEY, GIMJE, day(4, 20)).every(l => green(l.colour)) && at(BARLEY, GIMJE, day(5, 26)).filter(l => gold(l.colour)).length >= 6, 'barley green in April, gold in late May');
assert(at(BARLEY, GIMJE, day(1, 15)).every(l => l.colour[1] > l.colour[0]) && at(RICE, GIMJE, day(1, 15)).every(l => l.colour[0] > l.colour[1]), 'green barley among straw in January');
assert(at(RICE, CHEORWON, day(5, 8)).some(l => l.water > .9 && Math.max(...l.colour) < .1), 'open water over dark mud');
assert(at(RICE, GIMJE, day(10, 25)).some(l => l.swath > .8), 'fresh tracks of the combine');

// ---- which paddy a place belongs to ----

for (const [i, j, angle] of [[-42, 817, .35], [130, 560, -2.9], [-1, -1, 3.1], [9, 1200, 6.2]]) {
  const code = encode(i, j, angle, GRASS);
  const back = decode(code);
  assert(code > KEPT && code < 65536 && back.crop === GRASS && back.draw === Math.floor(hash(i, j, 63) * 8));
  const off = Math.atan2(Math.sin(back.angle - angle), Math.cos(back.angle - angle));
  assert(Math.abs(off) < .0016, 'rows turned by ' + off);
  // the dikes of farmland.js lie on the borders between the paddies
  const turn = [Math.cos(angle), Math.sin(angle)];
  const dikes = layBlock(i, j, 'rice', { straw: 0 }, angle, 200).filter(p => p.kind === DIKE);
  assert(dikes.length > 6);
  for (const p of dikes) for (const [x, z] of probes(p)) assert(paddyAt(i, j, 0, turn, x, z).edge < .01, 'a dike in the middle of a paddy');
  const here = paddyAt(i, j, back.draw, turn, (i + .5) * CELL + 8, (j + .5) * CELL - 9);
  assert(here.look >= 0 && here.look < DRAWS);
}
{
  const seen = new Set();
  for (let u = -90; u < 90; u += 20) for (let v = -90; v < 90; v += 20) seen.add(paddyAt(5, 900, 3, [1, 0], 5.5 * CELL + u, 900.5 * CELL + v).look);
  assert(seen.size >= 3, 'neighbours differ');
}

const [gx, gz] = env.xz(35.83, 126.8);
const [gi, gj] = [Math.floor(gx / CELL), Math.floor(gz / CELL)];
const farms = { blocks: new Map(), direction: () => .4 };
const none = () => ({ barley: 0, grass: 0 });
const set = b => { farms.blocks.set(gi + ',' + gj, b); return codeOf(env, farms, gi, gj, none); };
assert.equal(codeOf(env, farms, gi, gj, none), 0, 'not laid out yet');
for (const farm of ['tunnels', 'spans', 'orchard', 'ginseng', 'film', 'cattle', 'salt', 'racks']) assert.equal(set({ farm, angle: 1 }), KEPT, farm + ' keeps its ground');
assert.equal(decode(set({ farm: 'rice', angle: 1 })).crop, RICE);
assert.equal(decode(set({ farm: '' })).crop, RICE, 'the floor of a narrow valley');
{
  const steep = Object.create(env, { H: { value: x => x * .2 } });
  assert.equal(codeOf(steep, farms, gi, gj, none), KEPT, 'a slope has no paddies');
  const [x0, z0, x1, z1] = MARSH[1];
  const [i, j] = [Math.floor((x0 + x1) / 2 / CELL), Math.floor((z0 + z1) / 2 / CELL)];
  farms.blocks.set(i + ',' + j, { farm: 'rice', angle: 0 });
  assert.equal(codeOf(env, farms, i, j, none), KEPT, 'the reeds of Suncheon Bay stay');
}

// ---- the numbers of the shader, read back as it does ----

const looks = new Uint32Array(56);
const stands = standsOf(GIMJE, day(6, 12));
writeLooks(looks, stands);
stands.forEach((crop, c) => crop.forEach((s, d) => {
  const [a, b] = [groundOf(s), readLook(looks, c + 1, d)];
  a.colour.forEach((v, k) => assert(Math.abs(v - b.colour[k]) < .006));
  for (const k of ['water', 'rows', 'swath', 'tall', 'clods']) assert(Math.abs(a[k] - b[k]) < .003, k);
}));
assert(3 * LOOKS * 2 <= looks.length);
const codes = Array.from({ length: SIDE * SIDE }, (_, k) => (k * 457) & 65535);
const map = new Uint32Array(72);
assert(writeMap(map, codes) && !writeMap(map, codes));
codes.forEach((v, n) => assert.equal(map[(n >> 3) * 4 + ((n >> 1) & 3)] >>> 16 * (n & 1) & 65535, v));
for (let x = 50000; x < 50480; x += 7) {
  const i0 = firstBlock(x, CELL);
  assert(x - i0 * CELL >= 1320 && (i0 + SIDE) * CELL - x >= 1320, 'the map reaches as far as the farms are drawn');
}

const head = file('data/shaders/streamer-shaders/terrain.0.glsl');
const body = file('data/shaders/streamer-shaders/terrain.1.glsl');
const parts = s => [...s.matchAll(/\/\* paddy \*\/([\s\S]*?)\/\* \/paddy \*\//g)].map(m => m[1]);
const [rules] = parts(head);
const [paint, mirror] = parts(body);
assert(parts(head).length === 1 && parts(body).length === 2);
for (const s of [rules, paint, mirror]) {
  for (const [a, b] of ['()', '{}', '[]']) assert.equal(s.split(a).length, s.split(b).length, `${a}${b} in pairs`);
  assert(!/unpackUnorm4x8|bitfield|texture/.test(s), 'GLSL ES 3.00, and no texture');
}
assert(rules.includes(`uPadMap[${map.length / 4}]`) && rules.includes(`uPadLook[${looks.length / 4}]`) && rules.includes(`c.y*${SIDE}+c.x`) && rules.includes(`/${CELL}.`));
assert(rules.includes('/vec2(100.,30.)') && rules.includes('uv+vec2(200.,162.)') && rules.includes(`${CELL / 2 - 4.5}-max(`) && rules.includes('72+int(id.y)*8+int(id.x)'));
assert(rules.includes('(draw*9+int(') && rules.includes('*7)>>4'), 'the draw of a paddy as in blocks.js');
{ // padHash is hash() of kit.js
  const numbers = [...rules.matchAll(/(\d{8})u|0x([0-9a-f]{8})u/g)].map(m => (m[1] ? +m[1] : parseInt(m[2], 16)));
  assert.deepEqual(numbers, [73856093, 19349663, 83492791, 0x2c1b3c6d, 0x297a2d39]);
  const kit = file('public/nature/kit.js');
  for (const v of ['73856093', '19349663', '83492791', '0x2c1b3c6d', '0x297a2d39', 'h >>> 15', 'h >>> 12']) assert(kit.includes(v));
}

// ---- everything else stays as it was ----

const guard = 'if(uPad[0].z>.5&&tFld>.01&&w0<.5&&vTrW.z<430000.&&length(vTrL.xz+uR01O.xz)>13000.){';
assert.equal(paint.replace(/\/\/.*\n/g, '').trim().indexOf('float padK=0.,padW=0.,padTall=0.;\n' + guard), 0, 'nothing is touched outside of the guard: farmland, beyond 13 km of Seoul, off Jeju');
assert.equal(mirror.trim().indexOf('if(padK>0.){'), 0);
{ // the guard closes at the end of the part
  const inner = s => { let depth = 0; for (let k = s.indexOf('{'); k < s.length; k++) { depth += (s[k] === '{') - (s[k] === '}'); if (!depth) return s.slice(k + 1).trim(); } return null; };
  assert.equal(inner(paint.slice(paint.indexOf(guard))), '');
  assert.equal(inner(mirror), '');
}
assert(/__koopPaddy \|\|= \{ uPad: \{ value: new Float32Array\(8\) \}, uPadMap: \{ value: new Uint32Array\(72\) \}, uPadLook: \{ value: new Uint32Array\(56\) \} \}/.test(file('src/streamer.js')), 'zero until somebody leaves Seoul');

// ---- plants near the player ----

assert(reachOf(0) === 0 && reachOf(.1) < reachOf(.3) && reachOf(.9) === REACH);
const code = (i, j) => encode(i, j, .7, RICE);
const place = (x, z, when, open = () => true, near = 1) => drain(plantsNear(x, z, { code, stands: standsOf(GIMJE, when), open, near }));
const triangles = corners().index.length / 3;
assert(MOST * triangles <= 9000, 'budget');
let most = 0;
for (let k = 0; k < 40; k++) {
  const [x, z] = [gx + 37 * k, gz + 23 * k];
  const list = place(x, z, day(8, 5));
  most = Math.max(most, list.length);
  for (const p of list) {
    assert(Math.hypot(p.x - x, p.z - z) < REACH + 5 && p.l > 0 && p.stand.height > .5);
    const [i, j] = [Math.floor(p.x / CELL), Math.floor(p.z / CELL)];
    const { draw, angle } = decode(code(i, j));
    const turn = [Math.cos(angle), Math.sin(angle)];
    const [c, s] = [Math.cos(p.yaw) * p.l / 2, Math.sin(p.yaw) * p.l / 2];
    for (const e of p.single ? [0] : [-1, 0, 1]) assert(paddyAt(i, j, draw, turn, p.x + e * c, p.z - e * s).edge > .3, 'on a dike');
  }
}
assert(most > 700 && most <= MOST, `${most} plants`);
assert.deepEqual(place(gx, gz, day(8, 5)), place(gx, gz, day(8, 5)), 'always the same');
{ // plants keep their places when the player walks on
  const key = p => p.x.toFixed(3) + ',' + p.z.toFixed(3) + ',' + p.l;
  const before = new Set(place(gx, gz, day(8, 5)).map(key));
  const kept = place(gx + 3, gz, day(8, 5)).filter(p => before.has(key(p))).length;
  assert(kept > before.size * .6, `${kept} of ${before.size}`);
}
assert(place(gx, gz, day(5, 1)).every(p => p.stand.height < .2), 'nothing but stubble on the first of May');
assert(place(gx, gz, day(6, 2)).length < place(gx, gz, day(8, 5)).length);
assert.equal(place(gx, gz, day(8, 5), () => false).length, 0, 'none on roads and yards');
assert(place(gx, gz, day(8, 5), undefined, .7).length < most * .75, 'fewer on weak devices');

// ---- the whole thing in a scene ----

const queue = [];
globalThis.requestAnimationFrame = f => queue.push(f);
globalThis.cancelAnimationFrame = () => { queue.length = 0; };
const shared = globalThis.__koopPaddy = { uPad: { value: new Float32Array(8) }, uPadMap: { value: new Uint32Array(72) }, uPadLook: { value: new Uint32Array(56) } };
const theme = await import('../public/countryside/paddy/theme.js');
const scene = new THREE.Scene();
const blocks = new Map();
for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) blocks.set(`${gi + i},${gj + j}`, { farm: 'rice', angle: .7 });
scene.userData.farms = { blocks, direction: () => 0 };
globalThis.__game = { scene, st: { pos: { x: gx, y: 20, z: gz } } };
const inGame = await testEnv({ THREE, day: day(8, 5) });
assert.deepEqual(theme.sites(null, gx, gz, 300, inGame), []);
while (queue.length) queue.shift()();
const mesh = scene.getObjectByName('country-paddy');
assert(mesh && mesh.count > 300 && mesh.count <= MOST, 'rice stands round the player');
assert(shared.uPad.value[2] === 1 && shared.uPadMap.value.every(v => v !== 0), 'the ground knows its blocks');
{
  const p = new THREE.Vector3();
  for (let k = 0; k < mesh.count; k += 9) {
    p.fromArray(mesh.instanceMatrix.array, k * 16 + 12).add(mesh.position);
    assert(Math.abs(p.y - inGame.H(p.x, p.z)) < 1e-3, 'on the ground');
    assert(p.sub(mesh.position).distanceTo(mesh.boundingSphere.center) < mesh.boundingSphere.radius);
  }
}
// A district correction can replace a block at the same coordinates.
const drawHere = () => theme.sites(null, gx, gz, 300, inGame);
const original = new Map(blocks);
theme.sites(null, gx + 12, gz, 300, inGame);
const late = queue[0];
for (const key of blocks.keys()) blocks.set(key, { farm: 'orchard', angle: .7 });
drawHere();
assert.equal(mesh.parent, null, 'no rice left over the orchard');
late();
assert.equal(queue.length, 1, 'the old callback cannot advance the new placement');
while (queue.length) queue.shift()();
assert(!scene.getObjectByName('country-paddy'));
assert(shared.uPadMap.value.every(v => v === KEPT * 65537));
blocks.clear();
drawHere();
while (queue.length) queue.shift()();
assert(shared.uPadMap.value.every(v => v === 0), 'unloaded blocks are unknown');
for (const [key, block] of original) blocks.set(key, block);
drawHere();
while (queue.length) queue.shift()();
assert.equal(mesh.parent, scene);
const distant = (gi + 4) + ',' + (gj + 4);
blocks.set(distant, { farm: 'greenhouse' });
drawHere();
assert.equal(queue.length, 0, 'a distant correction leaves nearby rows alone');
theme.sites(null, gx + 15000, gz, 300, inGame);
assert.equal(mesh.parent, null);
drawHere();
while (queue.length) queue.shift()();
assert.equal(mesh.parent, scene);
// Start another placement but fly up before the next frame can finish it.
theme.sites(null, gx + 12, gz, 300, inGame);
assert(queue.length > 0);
globalThis.__game.st.pos.y = 90;
theme.sites(null, gx, gz, 300, inGame);
assert.equal(queue.length, 0, 'a queued placement cannot restore an airborne crop mesh');
assert(!scene.getObjectByName('country-paddy') && shared.uPad.value[2] === 1, 'from the air the ground alone');
globalThis.__game.st.pos.y = 20;
theme.sites(null, gx, gz, 300, inGame);
while (queue.length) queue.shift()();
assert.equal(scene.getObjectByName('country-paddy'), mesh, 'landing resumes placement with the same mesh');
theme.sites(null, gx, 45e4, 300, inGame);
assert(shared.uPad.value.every(v => v === 0), 'nothing on Jeju');
theme.sites(null, gx, gz, 300, inGame);
theme.away();
assert(shared.uPad.value.every(v => v === 0) && !scene.getObjectByName('country-paddy'), 'nothing is left in Seoul');
assert(latitude(gz) > 35.7 && latitude(gz) < 35.9);

console.log(`[OK] paddies: ${most} plants, ${most * triangles} triangles at most, no texture`);
