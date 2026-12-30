// 서울 밖 작은 기차역: 굽는 도구(역사 고르기, 높이 낮추기, 이웃 역), 저장된 자료, 역사 꾸밈과 역명판의 모양.
import './small-stations/names.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import * as THREE from 'three';
import { area, boxOf, frontEdge, heightFor, inside, lowered, pickStation, trackDist } from '../scripts/small-stations/pick-building.mjs';
import { neighbours } from '../scripts/small-stations/neighbours.mjs';
import { alongAxis, decode } from '../public/props-ext/small-stations/data.js';
import { backEdge, buildHouse, pickOf, ROOFS, signSize } from '../public/props-ext/small-stations/house.js';
import { edge, WHITE_UV } from '../public/props-ext/small-stations/mesh.js';
import { createSmallStations, nearestHouse, SHOW } from '../public/props-ext/small-stations/index.js';
import { addNames, nameSites, namesFor, paintNames } from '../public/props-ext/timetable/name-board.js';
const near = (a, b, e, m) => assert.ok(Math.abs(a - b) <= e, `${m}: ${a} vs ${b}`), rect = (x, z, w, d) => [x - w / 2, z - d / 2, x + w / 2, z - d / 2, x + w / 2, z + d / 2, x - w / 2, z + d / 2];
// 1) 역사 고르기: 선로(z = 0) 곁의 건물. 선로 위, 아파트, 온실, 먼 건물은 아니다
const rails = [[-200, 0, 200, 0, 0]], B = (P, kind = 3, h = 5, est = 0) => ({ P, kind, h, est }), yes = B(rect(10, 20, 24, 10));
assert.equal(pickStation(0, 5, [B(rect(0, 0, 30, 12)), B(rect(0, 18, 60, 12), 1), B(rect(0, 18, 60, 12), 6), B(rect(0, 90, 30, 20)), yes], rails).P, yes.P); assert.equal(pickStation(0, 5, [B(rect(0, 15, 6, 6))], rails), null, 'a shed is no station');
near(trackDist(yes.P, rails), 15, .01, 'distance to the track'); assert.equal(trackDist(rect(0, 0, 30, 12), rails), -1); assert.ok(inside(10, 20, yes.P)); assert.equal(Math.abs(area(yes.P)), 240);
{ const i = frontEdge(yes.P, rails), e = edge(yes.P, i); near(e.nz, 1, 1e-9, 'the front looks away from the track'); assert.notEqual(frontEdge(yes.P, rails, [rect(10, 29, 24, 6)]), i, 'not onto a wall'); const b = edge(yes.P, backEdge(yes.P, i)); near(b.nz, -1, 1e-9, 'the back looks to the track'); }
{ const b = boxOf([0, 0, 8, 6, 5, 10, -3, 4]); near(b.hl, 5, .01, 'half length'); near(b.hw, 2.5, .01, 'half width'); near(b.fill, 1, .01, 'fills its box'); }
assert.equal(lowered({ A: 675, h: 36.5, est: 1 }), heightFor(675)); assert.equal(lowered({ A: 675, h: 12, est: 0 }), null, 'a measured height stays'); assert.equal(lowered({ A: 675, h: 33, est: 0 }), 9, 'a default guess without its mark'); assert.equal(lowered({ A: 675, h: 9, est: 1 }), null);
// 2) 이웃 역: 건너뛰는 열차가 있어도 바로 옆 역만
assert.deepEqual(neighbours([[1, 1, 1, [], [[0, 0, 0], [1, 5, 6], [2, 9, 9]]], [0, 2, 1, [], [[0, 0, 0], [2, 5, 5]]], [1, 3, 1, [], [[2, 0, 0], [3, 4, 4]]]], 4), [[1], [0, 2], [1, 3], [2]]);
// 3) 자료: 다시 구워도 같고, 이웃은 서로 이웃이며, 낮출 역사가 남아 있지 않다
execFileSync('node', ['scripts/bake-small-stations.mjs', '--check'], { stdio: 'pipe' });
const S = decode(JSON.parse(fs.readFileSync('public/data/small-stations.json', 'utf8'))), T = JSON.parse(fs.readFileSync('public/data/regional-trains.json', 'utf8')).stations, id = n => S.findIndex(s => s.name === n), H = S.filter(s => s.house);
assert.deepEqual(S.map(s => s.name), T.map(s => s[0]), 'the same numbers as the timetable'); assert.ok(H.length > 150, `${H.length} houses`); assert.ok(H.every(s => s.house.h <= 40 && s.house.front >= 0 && s.house.P.length >= 6)); S.forEach((s, i) => { assert.ok(s.near.length, s.name); assert.ok(/^[A-Za-z]/.test(s.en), s.name + ' ' + s.en); assert.ok(!s.near.includes(i)); });
assert.deepEqual(S[id('구례구')].near.map(i => S[i].name).sort(), ['곡성', '순천']); assert.ok(S[id('안강')].house.h <= 9, 'Angang is no tower');
// 4) 모양: 모든 역사가 예산 안이고, 지붕 윗면은 위를, 글자판은 앞을 본다. 바닥 아래로 내려가지 않는다
let top = 0; const V = (g, i) => new THREE.Vector3(...g.p.slice(3 * i, 3 * i + 3)), normal = (g, t) => { const [a, b, c] = g.ix.slice(3 * t, 3 * t + 3).map(i => V(g, i)); return b.sub(a).cross(c.sub(a)).normalize(); };
for (const s of H) {
  const g = buildHouse(s, 50, () => 50), n = g.ix.length / 3, e = edge(s.house.P, s.house.front), roof = ROOFS[pickOf(s.name, ROOFS.length)]; top = Math.max(top, n); assert.ok(g.p.every(Number.isFinite) && g.c.length === g.p.length && g.uv.length / 2 === g.p.length / 3, s.name); let signs = 0, up = 0;
  for (let t = 0; t < n; t++) { const i = g.ix[3 * t]; if (g.uv[2 * i] !== WHITE_UV[0]) { if (!signs++) near(normal(g, t).dot(new THREE.Vector3(e.nx, 0, e.nz)), 1, 1e-6, s.name + ' sign faces the front'); } if (roof.every((v, k) => g.c[3 * i + k] === v)) { up++; assert.ok(normal(g, t).y > .3, s.name + ' roof faces up'); } }
  assert.ok(signs >= 2, s.name); assert.equal(up, s.house.roof ? 4 : 0, s.name); for (let i = 1; i < g.p.length; i += 3) assert.ok(g.p[i] >= 49.9 && g.p[i] < 50 + s.house.h + 4, `${s.name} at ${g.p[i]}`);
}
assert.ok(top < 700, `${top} triangles`); assert.ok(signSize('구례구', 30, false)[0] > signSize('안강', 30, false)[0] && signSize('진부', 4, false)[0] <= 4);
// 5) 런타임: 가까운 역 하나만 보이고, 멀어지면 숨고, 땅이 바뀌면 다시 놓고, 치우면 없어진다
{
  const words = [], c = new Proxy({}, { get: (_, k) => (k === 'fillText' ? t => words.push(t) : () => {}), set: () => true }), scene = new THREE.Scene(), at = { x: S[id('안강')].x + 100, z: S[id('안강')].z }; let ground = 20;
  const m = createSmallStations({ THREE }, scene, () => ground, { load: async () => S, canvas: () => ({ getContext: () => c }), pos: () => at }); await m.ready; assert.equal(m.stats.shown, '안강'); assert.ok(words.includes('안강역') && words.includes('Angang Station')); assert.equal(scene.children.length, 1);
  const y = () => { m.mesh.geometry.computeBoundingBox(); return m.mesh.geometry.boundingBox.min.y; }, y0 = y(); ground = 22; m.tick(); near(y() - y0, 2, .01, 'follows the ground'); at.x += SHOW * 40; m.tick(); assert.equal(m.mesh.visible, nearestHouse(S, at.x, at.z) >= 0); m.dispose(); assert.equal(scene.children.length, 0);
}
// 6) 역명판: 선로 방향에 맞는 이웃, 뒷면은 좌우가 바뀌고, 두 면이 바깥을 본다
{
  const g = id('구례구'), A = S[g], dn = S[id('순천')], l = Math.hypot(dn.x - A.x, dn.z - A.z), ux = (dn.x - A.x) / l, uz = (dn.z - A.z) / l; assert.deepEqual(alongAxis(S, g, ux, uz).map(s => s.name), ['곡성', '순천']); assert.deepEqual(alongAxis(S, g, -ux, -uz).map(s => s.name), ['순천', '곡성']); assert.equal(namesFor(S, g, []), null);
  const said = [], c = new Proxy({}, { get: (_, k) => (k === 'fillText' ? (t, x, y) => said.push([t, y > 384]) : () => {}), set: () => true }); paintNames(c, 512, 256, A, alongAxis(S, g, ux, uz)); assert.ok(said.some(([t, back]) => t === '◀ 곡성' && !back) && said.some(([t, back]) => t === '곡성 ▶' && back));
  const plat = [0, 0, 1, 0, 200, 5, [-1000, -40, 1000, -40, 1000, 40, -1000, 40]], sites = nameSites([plat], [{ x: 9, y: 5, z: 0, ux: 1, uz: 0 }]); assert.equal(sites.length, 3); const p = [], uv = []; addNames((a, b, d, e, t) => { p.push([a, b, d]); uv.push(t); }, sites.slice(0, 1), [[.25, .5], [0, .25]]);
  for (const [k, z] of [[0, 1], [1, -1]]) { const [a, b, d] = p[k].map(q => new THREE.Vector3(...q)), n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(); near(n.z, z, 1e-6, 'faces outwards'); assert.equal(uv[k][0], 0); }
}
console.log(`[PASS] small stations: ${H.length} stations dressed, at most ${top} triangles, neighbours, heights, signs and platform name boards`);
