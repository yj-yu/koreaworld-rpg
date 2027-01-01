// The year of the dry fields (public/countryside/dryfield): dates and regions, the numbers for the ground shader read back, which field a place belongs to, the plants
// near the player within the budget they share with the paddies, and that paddies, Jeju and all other farms stay as they were.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { testEnv } from './lib/countryside.mjs';
import { CELL } from '../public/nature/farmland-plan.js';
import { KEPT, decode, encode } from '../public/countryside/paddy/blocks.js';
import { RICE } from '../public/countryside/paddy/calendar.js';
import { standsOf } from '../public/countryside/paddy/look.js';
import { MOST, REACH, plantsNear } from '../public/countryside/paddy/rows.js';
import { corners } from '../public/countryside/paddy/plants.js';
import { CROPS, FLOWERS, HEADS, MOUND } from '../public/countryside/dryfield/crops.js';
import { stateOf, yearOf } from '../public/countryside/dryfield/calendar.js';
import { SOILS, dryGround, dryStand } from '../public/countryside/dryfield/look.js';
import { HIGH, MIXES, PLACES, SLOTS, mixAt, slotsOf } from '../public/countryside/dryfield/regions.js';
import { decodeDry, dryAt, dryGroundIn, encodeDry, idOf, isDry, mainSlot, slotOf } from '../public/countryside/dryfield/blocks.js';
import { FAR, FROM, LENGTH, SETS, chooseSets, knownPitch, readLook, writeLook } from '../public/countryside/dryfield/palette.js';
import { dryNear } from '../public/countryside/dryfield/rows.js';

const file = p => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const day = (month, date) => Math.floor((Date.UTC(2026, month - 1, date) - Date.UTC(2026, 0, 1)) / 864e5);
const drain = g => { let r; do r = g.next(); while (!r.done); return r.value; };
const DRAWS = [0, .25, .5, .75, 1];
const SOUTH = 34.9;
const MUAN = [34.99, 126.48];
const NORTH = 37.5;
const env = await testEnv();
const programmes = [...new Set(Object.values(MIXES).flatMap(m => Object.keys(m.grow)))];

// ---- the calendar ----

for (const p of programmes) {
  for (const lat of [34.3, SOUTH, 36.2, NORTH, 38.4]) {
    for (const t of DRAWS) {
      const terms = yearOf(p, lat, t);
      const name = `${p} at ${lat}, ${t}`;
      for (const { crop, set, cut } of terms) {
        assert(cut - set > 60 && cut - set <= 365, `${name}: ${crop} stands ${cut - set} days`);
      }
      // two crops never stand on one field, and there is time to clear it
      const taken = Array(365).fill(0);
      for (const { set, cut } of terms) for (let d = Math.ceil(set); d < cut; d++) taken[d % 365]++;
      assert(Math.max(...taken) === 1, name + ': two crops at once');
      if (terms.length > 1) assert(taken.filter(v => !v).length >= 10, name + ': no time between the crops');
    }
  }
}
const shares = (mix, lat, when) => {
  const n = {};
  for (const { programme, t } of slotsOf(mix)) {
    const { crop } = stateOf(programme, lat, t, when);
    n[crop] = (n[crop] || 0) + 1;
  }
  return n;
};
assert(shares('muan', 35, day(4, 20)).onion >= 4 && !shares('muan', 35, day(7, 5)).onion, 'onions of Muan are gone in July');
assert(shares('changnyeong', 35.5, day(6, 1)).onion >= 4 && !shares('changnyeong', 35.5, day(6, 30)).garlic, 'the harvest of June');
assert(shares('highland', 37.3, day(8, 5)).highCabbage === 6 && !shares('highland', 37.3, day(10, 15)).highCabbage && shares('highland', 37.3, day(1, 20)).null === SLOTS, 'highlands: cabbage in summer, bare in winter');
assert(shares('haenam', 34.5, day(10, 20)).cabbage === 3 && shares('haenam', 34.5, day(1, 10)).winterCabbage >= 1 && !shares('haenam', 34.5, day(1, 10)).cabbage, 'Haenam');
assert(shares('jindo', 34.45, day(1, 20)).scallion >= 3 && shares('yeongyang', 36.7, day(8, 1)).pepper >= 6 && shares('tea', 35.2, day(1, 10)).tea === SLOTS);
assert(yearOf('garlic', SOUTH, .5)[0].cut + 14 < yearOf('garlic', NORTH, .5)[0].cut, 'northern garlic is lifted later');

// ---- the look of a day ----

const green = ([r, g, b]) => g > r * 1.2 && g > b * 1.7;
for (const p of programmes) {
  for (const t of DRAWS) {
    let before = null;
    for (let d = 0; d < 366; d++) {
      const when = d % 365;
      const s = dryStand(p, 36, t, when, 'brown');
      const g = dryGround(s);
      const name = `${p}, draw ${t}, day ${when}`;
      for (const v of [...g.colour, ...s.plant]) assert(v > .015 && v < .75, `${name}: ${g.colour}`);
      for (const v of [g.tall, g.ridge, g.film, s.cover]) assert(v >= 0 && v <= 1, name);
      assert(g.pitch >= .28 && g.pitch <= FAR && s.height >= 0 && s.height < 2.4, name);
      const { crop } = stateOf(p, 36, t, when);
      if (before && before.crop === crop) before.colour.forEach((v, k) => assert(Math.abs(v - g.colour[k]) < (CROPS[crop]?.flower ? .1 : .07), `${name}: jumps from ${v} to ${g.colour[k]}`));
      before = { crop, colour: g.colour };
    }
  }
}
const ground = (p, lat, when, soil = 'brown') => dryGround(dryStand(p, lat, .5, when, soil));
assert(green(ground('garlic', SOUTH, day(4, 15)).colour) && green(ground('onion', SOUTH, day(4, 25)).colour), 'green in April');
{
  const [south, north] = [SOUTH, NORTH].map(lat => dryStand('garlic', lat, .5, day(1, 15), 'red'));
  assert(south.cover > .2 && north.cover === 0, 'garlic shows leaves in winter in the south alone');
}
{
  const bloom = dryStand('buckwheat', 37.6, .5, day(9, 8), 'brown');
  assert(bloom.shape === FLOWERS && Math.min(...dryGround(bloom).colour) > .4 && green(ground('buckwheat', 37.6, day(8, 15)).colour), 'white in the second week of September');
  const rape = ground('rapeseed', 37.4, day(4, 18)).colour;
  assert(rape[0] > .4 && rape[1] > .3 && rape[2] < .1 && green(ground('rapeseed', 37.4, day(3, 29)).colour), 'yellow in April');
}
for (const month of [1, 4, 7, 10]) assert(green(ground('tea', 35.2, day(month, 10)).colour), 'tea is evergreen');
assert(ground('tea', 35.2, day(5, 1)).colour[1] > ground('tea', 35.2, day(7, 20)).colour[1] * 1.2, 'fresh leaves at the first picking');
{
  const bare = ground('pepper', 36.7, day(1, 20), 'red');
  assert(bare.tall === 0 && bare.ridge > .4 && bare.film === 0 && bare.colour[0] > bare.colour[1] * 1.8, 'bare red ridges in winter');
  assert(ground('pepper', 36.7, day(5, 6)).film > .6 && ground('pepper', 36.7, day(8, 1)).film < .3, 'black film until the leaves close');
}

// ---- where what grows ----

{
  const names = new Set(JSON.parse(file('public/data/nature/farmland.json')).names);
  for (const [, name] of file('public/countryside/dryfield/regions.js').matchAll(/'([가-힣]+[시군구])'/g)) assert(names.has(name), name + ' is a county of the map');
}
for (const [name, { soil, grow }] of Object.entries(MIXES)) {
  assert(SOILS[soil], name);
  for (const p of Object.keys(grow)) for (const c of p.split('+')) assert(CROPS[c], `${name}: ${c}`);
  const slots = slotsOf(name);
  assert.equal(slots.length, SLOTS, name);
  for (const p of Object.keys(grow)) assert(slots.some(s => s.programme === p), `${name}: ${p} has no field`);
}
const mix = (lat, lon, y = 60) => {
  const [x, z] = env.xz(lat, lon);
  return mixAt(env.county(x, z).name, lat, x, z, y, env.xz);
};
assert.equal(mix(...MUAN), 'muan');
assert.equal(mix(34.57, 126.6), 'haenam');
assert.equal(mix(37.615, 128.375, 580), 'buckwheat');
assert.equal(mix(35.225, 127.645), 'tea');
assert.equal(mix(34.7, 127.083), 'tea');
assert.equal(mix(37.22, 128.97, HIGH + 500), 'highland', 'Maebongsan in Taebaek');
assert.notEqual(mix(37.75, 128.88, 20), 'highland', 'Gangneung by the sea');
for (const [name, , , r, m] of PLACES) assert(MIXES[m] && r <= 6000, name);

// ---- numbers of the blocks and which field a place is in ----

for (const [i, j, set, angle] of [[-42, 817, 0, .35], [130, 560, 1, 2.9], [-1, -1, 1, 3.1415], [9, 1200, 0, 0], [77, 900, 1, -1.2]]) {
  const main = mainSlot(i, j);
  const code = encodeDry(set, main, angle);
  const back = decodeDry(code);
  assert(isDry(code) && code < 1 << 14 && code >= 512 && !decode(code).crop, 'never a paddy, never KEPT');
  assert(back.set === set && back.main === main);
  assert(Math.abs(Math.sin(back.angle - angle)) < .0032, 'rows turned by more than a hair');
}
assert(!isDry(0) && !isDry(KEPT) && !isDry(encode(3, 900, 1, RICE)));
{
  // sixteen thousand fields use all slots alike, and tracts hold together
  const n = Array(SLOTS).fill(0);
  let main = 0;
  for (let i = -20; i < 20; i++) for (let j = 800; j < 840; j++) {
    for (let col = 2; col < 6; col++) for (let row = 3; row < 6; row++) {
      const slot = slotOf(i, j, mainSlot(i, j), idOf(col, row));
      n[slot]++;
      if ((slot - mainSlot(i, j) + SLOTS) % SLOTS <= 1) main++;
    }
  }
  const sum = n.reduce((a, b) => a + b);
  for (const v of n) assert(Math.abs(v / sum - 1 / SLOTS) < .035, 'shares are kept: ' + n);
  assert(main / sum > .4 && main / sum < .65, 'neighbours grow alike, not the same');
}
{
  const place = [(5 + .5) * CELL + 10, (900 + .5) * CELL + 8];
  const at = dryAt(5, 900, 3, [1, 0], ...place);
  assert.equal(at.slot, slotOf(5, 900, 3, idOf(Math.floor(210 / 50), Math.floor(170 / 30))));
  assert(at.edge > 0 && at.edge <= 15);
}
{
  const dry = farm => dryGroundIn(env, farm, 10, 900);
  assert(dry('') && dry('film'));
  for (const farm of ['rice', 'tunnels', 'spans', 'orchard', 'ginseng', 'cattle', 'salt', 'racks']) assert(!dry(farm), farm + ' keeps its ground');
  assert(!dryGroundIn(Object.create(env, { cover: { value: () => 1 } }), '', 10, 900), 'woods are no fields');
  assert(!dryGroundIn(env, '', Math.floor(9416 / CELL), Math.floor(316508 / CELL)), 'the tea garden with hedges of its own');
}

// ---- the looks as the shader reads them ----

{
  const pad = new Float32Array(LENGTH);
  pad.set([1, 2, 3, 4, 5, 6, 7, 8]);
  for (let set = 0; set < SETS; set++) {
    slotsOf(['haenam', 'buckwheat'][set]).forEach(({ programme, t }, slot) => {
      const g = dryGround(dryStand(programme, 35, t, day(9, 8), 'red'));
      writeLook(pad, set, slot, g);
      const b = readLook(pad, set, slot);
      g.colour.forEach((v, k) => assert(Math.abs(v - b.colour[k]) < .006));
      for (const k of ['tall', 'ridge', 'film']) assert(Math.abs(g[k] - b[k]) < .009, k);
      assert(Math.abs(b.pitch - knownPitch(g.pitch)) < 1e-9 && Math.abs(b.pitch - g.pitch) < .02, 'plants stand on the ridges of the shader');
    });
  }
  writeLook(pad, 1, SLOTS - 1, { colour: [1, 1, 1], tall: 1, ridge: 1, film: 1, pitch: FAR });
  assert(pad[LENGTH - 1] === 2 ** 24 - 1 && pad[LENGTH - 2] === 2 ** 24 - 1, 'whole numbers that a float holds');
  assert.deepEqual([...pad.subarray(0, FROM)], [1, 2, 3, 4, 5, 6, 7, 8], 'the numbers of the paddies are not touched');
}
{
  const near = o => new Map(Object.entries(o));
  assert.deepEqual(chooseSets([null, null], near({ a: 900, b: 100, c: 500 })), ['b', 'c']);
  assert.deepEqual(chooseSets(['a', 'b'], near({ b: 100, a: 700, c: 600 })), ['a', 'b'], 'fields do not change at the first step over a border');
  assert.deepEqual(chooseSets(['a', 'b'], near({ b: 900, a: 100, c: 300 })), ['a', 'c'], 'a mix never moves to the other set');
  assert.deepEqual(chooseSets(['a', 'b'], near({ b: 900 })), [null, 'b']);
}

const head = file('data/shaders/streamer-shaders/terrain.0.glsl');
const body = file('data/shaders/streamer-shaders/terrain.1.glsl');
const part = s => s.match(/\/\* paddy \*\/([\s\S]*?)\/\* \/paddy \*\//)[1];
const rules = part(head);
const paint = part(body);
assert(rules.includes(`uPad[${LENGTH / 4}]`) && LENGTH / 4 - 2 <= 12, 'twelve vectors more');
assert(rules.includes(`28+set*${SLOTS}+(first+((h*h)>>2))%${SLOTS}`) && rules.includes('vec2(dry?50.:100.,30.)') && rules.includes('uPad[1].w'));
assert(Math.abs(+rules.match(/code&511u\)\*([.\d]+)/)[1] - Math.PI / 512) < 1e-9 && Math.abs(+rules.match(/>>8u\)\*([\d.e-]+)\)/)[1] - SLOTS / 2 ** 24) < 1e-12);
assert(paint.includes('uPad[2+(look>>1)]') && paint.includes(`b.w*${FAR}`) && paint.includes('if(look>27)'));
{
  // the numbers of a block as the shader takes them apart
  const code = encodeDry(1, 11, 1.3);
  assert.deepEqual([(code >>> 9 & 15) - 1, code >>> 13 & 1, code >>> 14], [11, 1, 0]);
}

// ---- plants near the player ----

const [gx, gz] = env.xz(...MUAN);
const TRIANGLES = corners().index.length / 3;
const slotted = (name, lat, when) => slotsOf(name).map(({ programme, t }) => dryStand(programme, lat, t, when, MIXES[name].soil));
const field = (i, j) => encodeDry(0, mainSlot(i, j), .7);
const plants = (name, lat, when, x = gx, z = gz, open = () => true, near = 1, code = field) => drain(dryNear(x, z, { code, stands: [slotted(name, lat, when), null], open, near }));
let most = 0;
let worst = '';
for (const name of Object.keys(MIXES)) {
  for (const when of [day(1, 15), day(4, 20), day(6, 1), day(7, 25), day(9, 8), day(10, 5)]) {
    for (let k = 0; k < 4; k++) {
      const list = plants(name, 36, when, gx + 331 * k, gz + 173 * k);
      if (list.length > most) [most, worst] = [list.length, `${name}, day ${when}`];
      for (const p of list) assert(Math.hypot(p.x - gx - 331 * k, p.z - gz - 173 * k) < REACH + 8 && p.l > 0 && p.stand.height >= .06);
    }
  }
}
assert(most > 500 && most <= MOST && MOST * TRIANGLES <= 9000, `${most} plants: ${worst}`);
{
  const list = plants('highland', 37.3, day(8, 5));
  assert(list.length > 100 && list.some(p => p.stand.shape === HEADS && p.single));
  for (const p of list) {
    const [i, j] = [Math.floor(p.x / CELL), Math.floor(p.z / CELL)];
    const { main, angle } = decodeDry(field(i, j));
    const turn = [Math.cos(angle), Math.sin(angle)];
    const at = dryAt(i, j, main, turn, p.x, p.z);
    assert(at.edge > .7, 'on the bank of a field');
    const pitch = knownPitch(p.stand.pitch);
    const off = at.v / pitch - .5;
    assert(Math.abs(off - Math.round(off)) < 1e-6, 'beside the ridge');
    for (const e of [-.5, .5]) assert.equal(dryAt(i, j, main, turn, p.x + e * p.l * turn[0], p.z - e * p.l * turn[1]).slot, at.slot, 'grows into the next field');
  }
  assert.deepEqual(list.map(p => p.seed), plants('highland', 37.3, day(8, 5)).map(p => p.seed), 'always the same');
}
assert(plants('tea', 35.2, day(1, 10)).every(p => p.stand.shape === MOUND && p.stand.wide > 1 && p.stand.wide < 1.8 && !p.single), 'hedges with a path between them');
assert.equal(plants('highland', 37.3, day(1, 15)).length, 0, 'nothing on the bare highlands');
assert.equal(plants('muan', 35, day(4, 20), gx, gz, () => false).length, 0, 'none on roads and yards');
assert(plants('buckwheat', 37.6, day(9, 8), gx, gz, undefined, .7).length < plants('buckwheat', 37.6, day(9, 8)).length * .75, 'fewer on weak devices');
{
  // a border between a paddy block and a dry one: together they stay within the one mesh
  const edge = Math.floor(gx / CELL) * CELL;
  const half = (i, j) => (i * CELL < edge ? encode(i, j, .7, RICE) : field(i, j));
  const open = () => true;
  const rice = drain(plantsNear(edge, gz, { code: half, stands: standsOf(35, day(8, 5)), open }));
  const dry = plants('hongcheon', 37.7, day(7, 5), edge, gz, open, 1, half);
  assert(rice.length > 200 && dry.length > 50 && rice.length + dry.length <= MOST, `${rice.length} + ${dry.length}`);
  assert(rice.every(p => p.x < edge + .5) && dry.every(p => p.x > edge - .5), 'each on its own side');
}

// ---- in a scene, with the clock of the paddies ----

const queue = [];
globalThis.requestAnimationFrame = f => queue.push(f);
globalThis.cancelAnimationFrame = () => { queue.length = 0; };
const shared = globalThis.__koopPaddy = { uPad: { value: new Float32Array(8) }, uPadMap: { value: new Uint32Array(72) }, uPadLook: { value: new Uint32Array(56) } };
const { createPaddies } = await import('../public/countryside/paddy/index.js');
async function visit(farm, lat, lon, when, over = {}) {
  const scene = new THREE.Scene();
  const [x, z] = env.xz(lat, lon);
  scene.userData.farms = { blocks: { get: () => ({ farm, angle: .7 }) }, direction: () => 0 };
  const inGame = await testEnv({ THREE, day: when, ...over });
  const paddies = createPaddies(inGame, scene);
  paddies.tick(x, z, null, 20);
  while (queue.length) queue.shift()();
  const codes = [...shared.uPadMap.value].flatMap(v => [v & 65535, v >>> 16]);
  return { scene, paddies, x, z, codes, mesh: scene.getObjectByName('country-paddy') };
}
{
  const { scene, paddies, mesh, x, z, codes } = await visit('film', ...MUAN, day(4, 20));
  assert.equal(shared.uPad.value.length, LENGTH, 'room for the looks');
  assert(codes.every(isDry) && shared.uPad.value[7] === .5 && shared.uPad.value.subarray(FROM, FROM + 2 * SLOTS).every(v => v > 0));
  assert(mesh && mesh.count > 200 && mesh.count <= MOST);
  const meshes = [];
  scene.traverse(o => o.isMesh && meshes.push(o));
  assert.equal(meshes.length, 1, 'one draw call for paddies and dry fields together');
  assert([...mesh.geometry.attributes.aTint.array.subarray(0, mesh.count * 4), ...mesh.geometry.attributes.aKind.array.subarray(0, mesh.count * 4)].every(Number.isFinite));
  const looks = shared.uPad.value.slice();
  const other = await visit('rice', ...MUAN, day(4, 20));
  assert(shared.uPad.value.subarray(7).every(v => v === 0), 'a new visit drops the previous dry fields');
  paddies.tick(x, z, null, 20);
  other.paddies.dispose();
  assert.deepEqual(shared.uPad.value, looks, 'returning restores the same-day dry fields even when the rice scene closes later');
  paddies.tick(x, 45e4, null, 20);
  assert(shared.uPad.value.every(v => v === 0) && !scene.getObjectByName('country-paddy'), 'nothing on Jeju');
  paddies.tick(x, z, null, 20);
  assert(shared.uPad.value[FROM] > 0, 'the looks are back after the way home');
  paddies.dispose();
  assert(shared.uPad.value.every(v => v === 0));
}
{
  const { paddies, codes } = await visit('rice', ...MUAN, day(4, 20));
  assert(codes.every(c => decode(c).crop) && shared.uPad.value.subarray(7).every(v => v === 0), 'a plain of rice sends nothing but its paddies');
  paddies.dispose();
}
{
  const { scene, paddies, codes, x, z } = await visit('orchard', ...MUAN, day(4, 20));
  assert(codes.every(c => c === KEPT) && shared.uPad.value.subarray(7).every(v => v === 0), 'orchards keep their ground');
  for (const farm of ['film', 'orchard', 'film']) {
    const blocks = new Map();
    scene.userData.farms.blocks = { get(key) {
      if (!blocks.has(key)) blocks.set(key, { farm, angle: .3 });
      return blocks.get(key);
    } };
    paddies.tick(x, z, null, 20);
    while (queue.length) queue.shift()();
    const fresh = [...shared.uPadMap.value].flatMap(v => [v & 65535, v >>> 16]);
    assert(fresh.every(c => farm === 'film' ? isDry(c) : c === KEPT), farm);
    assert.equal(!!scene.getObjectByName('country-paddy'), farm === 'film');
  }
  paddies.dispose();
}
{
  const { paddies } = await visit('', 37.22, 128.97, day(8, 5), { H: x => 1100 + x * .12 % 40 });
  const cabbage = dryGround(slotted('highland', 37.2, day(8, 5))[0]);
  cabbage.colour.forEach((v, k) => assert(Math.abs(readLook(shared.uPad.value, 0, 0).colour[k] - v) < .006, 'cabbages on the ridges of Taebaek'));
  paddies.dispose();
}

console.log(`[OK] dry fields: ${programmes.length} programmes, ${most} plants, ${most * TRIANGLES} triangles at most (${worst}), ${LENGTH / 4 - 2} uniform vectors`);
