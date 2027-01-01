// Direction signs outside Seoul in play (public/props-ext/road-signs/): nothing is asked for on the Seoul map and its mesh stays
// as it was, a provincial town reads the names and numbers of its tile, in the one mesh that is drawn there already, capped,
// with the board above the lanes on the driver's side. Drawn by mastSign, the renderer of the Seoul signs.
// Run: node tests/guide-boards-live.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import makeGuides from '../public/app-ext/guide-signs.js';
import { signPlates } from '../public/props-ext/sign-plates.js';
import { createRouteShields } from '../public/props-ext/route-shields.js';
import { guideBoard, scaleFor, GUIDE_CAP, GUIDE_REACH, VERGE_MAX } from '../public/props-ext/road-signs/guide-boards.js';
import { decodeGuides } from '../public/props-ext/road-signs/guide-codec.js';
import { VERGE } from '../scripts/lib/guide-boards/place.mjs';

const settle = () => new Promise(r => setTimeout(r, 30));
let texts = [];
const atlas = { glyph: c => { texts.push(c); return c === ' ' ? null : 1; }, adv: () => .8, uv: (t, o) => { o[0] = o[1] = 0; o[2] = o[3] = 1; return o; }, solidUv: o => { o[0] = o[1] = .5; return o; }, flush() {} };
const kit = makeGuides({ THREE, masts: null, getSignAtlas: () => atlas, getSignMaterial: () => new THREE.MeshBasicMaterial(), J: {} });
const line = (at, uv, P, U, I, s) => { texts.push(s); const v = P.length / 3; for (const _ of s) { P.push(...Array(12).fill(0)); U.push(...Array(8).fill(0)); I.push(v, v + 1, v + 2, v, v + 2, v + 3); } };
const legendMesh = (at, P, U, I, name) => {
  const g = new THREE.BufferGeometry(), n = P.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('aSgEm', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setIndex(I);
  return Object.assign(new THREE.Mesh(g), { name });
};
const deps = { atlas, line, legendMesh, mastSign: kit.mastSign };

// one sign: a driver going east on a road 13 m to each side
{
  const B = signPlates(deps), s = { x: 0, z: 0, ux: 1, uz: 0, hw: 13, ahead: [['진주', 'Jinju']], left: ['사천', 'Sacheon'], right: null, routes: ['n3', 'p1005', ''], signed: 0 };
  guideBoard(B, deps.mastSign, s, null, () => 2);
  const m = B.mesh('t'), P = m.geometry.attributes.position.array, C = m.geometry.attributes.color.array, high = [], post = [];
  for (let i = 0; i < P.length; i += 3) if (P[i] || P[i + 2]) (P[i + 1] > 7 ? high : post).push([P[i], P[i + 1], P[i + 2]]);
  assert.ok(post.length && post.every(p => p[2] > 13), 'nothing but air over the lanes below five metres');
  assert.ok(Math.min(...high.map(p => p[2])) > 0, 'the board stays on the right of the middle line');
  assert.ok(C.every(Number.isFinite) && C.length === P.length && m.geometry.attributes.aSgEm.array.every(Number.isFinite), 'every corner has a colour');
  const all = texts.join('');
  for (const w of ['진주', 'Jinju', '사천', 'Sacheon', '3', '1005']) assert.ok(all.includes(w), w);
  assert.ok(m.geometry.index.count / 3 < 500, m.geometry.index.count / 3 + ' triangles');
}
assert.equal(scaleFor(20), 1); assert.equal(scaleFor(3), .75); assert.ok(5.1 - 1.1 - 4.8 * scaleFor(5.1) >= -1e-9, 'a narrow road: the board ends at the middle line');
assert.ok(VERGE_MAX <= VERGE.at(-1), 'the post stands in the strip that the bake found free');

// the layer, with the real files
const root = new URL('../public/', import.meta.url), asked = [];
globalThis.document = { baseURI: 'http://game/' };
globalThis.fetch = async u => { const f = new URL(u).pathname.slice(1); asked.push(f); return { ok: true, json: async () => JSON.parse(fs.readFileSync(new URL(f, root))) }; };
const { origin: O, chunks } = JSON.parse(fs.readFileSync(new URL('chunks/manifest.json', root)));
globalThis.__game = { manifest: { chunks }, streamer: { committedCount: 0 } };
const layer = async (mast, places) => {
  const shown = new Set(), api = createRouteShields({ ...deps, mastSign: mast }, { add: m => shown.add(m) }, () => 0), out = [];
  await settle();
  for (const [x, z] of places) { for (let i = 0; i < 5; i++) { texts = []; __game.streamer.committedCount += 8; api.update(x, z); await settle(); } const m = [...shown].at(-1); out.push({ tris: m.geometry.index.count / 3, pos: Array.from(m.geometry.attributes.position.array), text: texts.join('') }); }
  api.dispose();
  return out;
};
const seoul = [0, 0], guides = () => asked.filter(f => f.startsWith('data/guide-boards/'));
const [a] = await layer(kit.mastSign, [seoul]), [b] = await layer(undefined, [seoul]);
assert.ok(a.tris > 0); assert.deepEqual(a, b, 'Seoul draws what it drew before'); assert.deepEqual(guides(), [], 'and asks for nothing');

// the busiest spot of the country, and what it costs
const tiles = JSON.parse(fs.readFileSync(new URL('data/guide-boards/index.json', root))).tiles, all = tiles.flatMap(id => decodeGuides(id, JSON.parse(fs.readFileSync(new URL(`data/guide-boards/${id}.json`, root)))));
const grid = new Map(), key = (x, z) => Math.floor(x / GUIDE_REACH) + ',' + Math.floor(z / GUIDE_REACH);
for (const s of all) { const k = key(s.x, s.z); grid.set(k, [...grid.get(k) || [], s]); }
const crowd = [...grid.values()].sort((p, q) => q.length - p.length)[0], spot = [crowd[0].x, crowd[0].z];
const [on] = await layer(kit.mastSign, [spot]), [off] = await layer(undefined, [spot]);
assert.ok(on.tris > off.tris && on.tris - off.tris < 9000, on.tris - off.tris + ' triangles more');
assert.ok(on.text.includes(crowd[0].left?.[0] || crowd[0].right[0]), 'the names of the tile');
assert.ok(guides().length <= 10, guides().join());
console.log(`[PASS] guide boards in play: Seoul untouched, at the busiest spot ${on.tris - off.tris} triangles for at most ${GUIDE_CAP} signs in the mesh of the route signs`);
