// Hot springs: the list and its bake, real buildings and free ground, words on the signs, steam and cold, shapes and budget
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import * as springs from '../public/countryside/springs/index.js';
import { frontWall } from '../public/countryside/compact.js';
import { wordsOf } from '../public/countryside/springs/bathhouse.js';
import { ROOM, decodeSpring } from '../public/countryside/springs/format.js';
import { onRoof, roofPlan } from '../public/countryside/springs/roof.js';
import { REACH, steamOf } from '../public/countryside/springs/steam.js';
import { plume } from '../public/industry/rules.js';
import { bake } from '../scripts/bake-country-springs.mjs';
import { cellOf } from '../scripts/lib/korea-cells.mjs';
import { isFree, isWet } from '../scripts/lib/country/town-ground.mjs';
import { roadsRound } from '../scripts/lib/country/ground.mjs';
import { buildSite, checkSite, outward, testEnv } from './lib/countryside.mjs';

const { places: rows } = JSON.parse(fs.readFileSync(new URL('../public/data/country/springs.json', import.meta.url)));
const env = await testEnv();
const areas = await springs.load(env);
const all = areas.all;
const of = role => all.filter(s => s.role === role);

// ---- the list ----

const again = bake();
assert.deepEqual(again.rows, rows, 'the bake answers the same list');
assert.equal(again.rows.length + again.without.length + again.resorts.length, again.places.length, 'every place is in the list or named as left out');
assert(rows.length >= 30 && of('bath').length === rows.length && of('tower').length >= 30 && of('foot').length >= 15 && of('well').length >= 25);

for (const s of all) {
  assert(Math.hypot(s.x, s.z) > 13000);
  if (s.house) {
    // a real building of the map, with a side that leads out of it
    const near = [-1, 0, 1].flatMap(a => [-1, 0, 1].flatMap(b => cellOf(Math.floor(s.x / 500) + a, Math.floor(s.z / 500) + b).b));
    assert(near.some(P => P.length === s.house.P.length && Math.abs(P[0] - s.house.P[0]) < .1 && Math.abs(P[1] - s.house.P[1]) < .1), `${s.name}: no building of the map`);
    const w = frontWall(s.house, () => 0);
    assert(w.long >= 5 && !onRoof(s.house.P, w.x + w.nx, w.z + w.nz, .1) && onRoof(s.house.P, w.x - w.nx, w.z - w.nz, .1), `${s.name}: the front looks out`);
    continue;
  }
  assert(isFree(s.x, s.z, s.r - .1) && !isWet(s.x, s.z), `${s.name}: ${s.role} on taken ground`);
  assert([...roadsRound(s.x + Math.sin(s.yaw) * (s.r + 3), s.z + Math.cos(s.yaw) * (s.r + 3), 4)].length, `${s.name}: ${s.role} looks at the road`);
  for (const q of areas.near(s.x, s.z, 12)) if (q !== s && !q.house) assert(Math.hypot(q.x - s.x, q.z - s.z) > q.r + s.r, `${s.name}: ${s.role} in ${q.role}`);
}
// the barber and the canteen of Hakgasan spring are in the bath house
assert(again.known.includes('학가산온천'));
const hakga = decodeSpring(rows.find(r => r[0] === '학가산온천'))[0];
assert(Math.hypot(hakga.x - 147268, hakga.z - 108543) < 260);

// ---- signs ----

const GENERAL = new Set(['온천탕', '대중탕', '가족탕']);
for (const s of [...of('bath'), ...of('inn')]) for (const word of Object.values(wordsOf(s))) assert(GENERAL.has(word));

// ---- steam ----

const cold = [plume(-8), plume(12), plume(28)];
assert(cold[0] > cold[1] && cold[1] > cold[2]);
for (const role of ['bath', 'foot', 'well']) {
  const s = of(role).find(q => steamOf(q, env.H, 1).length);
  const [winter, summer] = [cold[0], cold[2]].map(c => steamOf(s, env.H, c));
  assert(winter[0][5] > 1.5 * summer[0][5] && winter[0][7] > summer[0][7], `${role}: denser and longer in the cold`);
  for (const p of winter) assert(p.every(Number.isFinite) && p[2] > env.H(s.x, s.z), `${role}: over the ground`);
}
assert.deepEqual(steamOf(of('tower')[0], env.H, 1), []);
for (const s of of('bath')) {
  const { chimney, cooler } = roofPlan(s, frontWall(s.house, env.H));
  for (const p of [chimney, cooler]) if (p) assert(onRoof(s.house.P, ...p, .8), `${s.name}: over the edge of the roof`);
}

// one mesh near a spring, none elsewhere
const scene = new THREE.Scene();
const weather = { liveOn: true, liveData: { tempC: -5, windSpeedMs: 2, windDirDeg: 270 } };
globalThis.__game = { scene, weather };
const live = await testEnv({ THREE });
const town = decodeSpring(rows.find(r => r[6] && r[7]))[0];
springs.sites(areas, town.x, town.z, 250, live);
const [mesh] = scene.children;
assert(scene.children.length === 1 && mesh.count > 0 && mesh.count <= 48, 'at most 48 puffs');
const strong = mesh.geometry.getAttribute('aHow').getZ(0);
weather.liveData.tempC = 27;
springs.sites(areas, town.x, town.z, 250, live);
assert(scene.children.length === 1 && mesh.geometry.getAttribute('aHow').getZ(0) < strong * .7, 'thin steam on a warm day');
springs.sites(areas, town.x + 9e4, town.z + 9e4, 250, live);
assert.equal(scene.children.length, areas.near(town.x + 9e4, town.z + 9e4, REACH).length ? 1 : 0, 'gone with the spring');
springs.sites(areas, town.x, town.z, 250, live);
springs.away();
assert.equal(scene.children.length, 0);
delete globalThis.__game;

// ---- shapes ----

const most = {};
for (const H of [env.H, (x, z) => 60 + 8 * Math.sin(x / 160) + 6 * Math.cos(z / 150)]) {
  const ground = await testEnv({ H });
  for (const s of all) {
    const built = checkSite(springs, s, ground, { far: 420, near: 900, high: s.house ? s.house.h + 12 : 10, deep: 2.4 });
    most[s.role] = built.tris.map((n, i) => Math.max(n, most[s.role]?.[i] || 0));
    for (const g of built.shapes) assert(outward(g) >= .97, `${s.name} ${s.role}: ${outward(g)}`);
    if (s.role === 'tower') assert(built.texts.length >= 4, 'read from both sides');
    if (s.role === 'well') assert.deepEqual(built.texts.map(t => t[0]), ['온천공']);
    for (const [text] of built.texts) assert(!/[0-9℃도성분]/.test(text), `${text}: no claims about the water`);
  }
}
for (const role of ['foot', 'well']) {
  const s = of(role)[0];
  assert.deepEqual(buildSite(springs, s, await testEnv({ free: () => false })).tris, [0, 0], `${role} on taken ground`);
  assert.deepEqual(buildSite(springs, s, await testEnv({ H: x => x * .5 })).tris, [0, 0], `${role} on a slope`);
}
assert(ROOM.foot >= 5);

let heaviest = [0, ''];
for (const s of all) {
  let tris = 0;
  for (const q of springs.sites(areas, s.x, s.z, springs.R, env)) {
    const { tris: [far, near] } = buildSite(springs, q, env);
    tris += far + (Math.hypot(q.x - s.x, q.z - s.z) - q.r < springs.FINE ? near : 0);
  }
  if (tris > heaviest[0]) heaviest = [tris, s.name];
}
assert(heaviest[0] < 5000, `${heaviest}`);
console.log(`[OK] ${rows.length} springs, at most ${heaviest[0]} triangles and one more draw call; far and near by kind:`, JSON.stringify(most));
