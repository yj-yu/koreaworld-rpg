// The wall shader cuts window openings out of near walls and public/props-ext/facade-relief.js fills them. A pixel that is cut
// without a pane behind it is a hole through the building, so sample real walls and look for one.
import fs from 'node:fs';
import * as THREE from 'three';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { ROOF_PALETTE } from '../src/chunk-format.js';
import { applyFacadeOpenings } from '../scripts/patches/facade-openings.mjs';
import { createFacadeRelief, BAY, CELL, STRIDE, FACE, FRAME, SILL, LINTEL, TEMPLATE, sample, wallClass, louvre, STOREYS, wallFaces, faceWindows, reach, cladding, cladClass, finish, openWidth } from '../public/props-ext/facade-relief.js';
import { schemeOf } from '../public/structs/house-types.js';
import { bayGuards, GUARD, PROUD } from '../public/props-ext/bay-guards.js';
import { bared } from '../public/props-ext/cafe-fronts.js';

const read = p => readFileSync(new URL('../public/' + p, import.meta.url));
const { wall } = JSON.parse(read('data/streamer-shaders.json'));

// The bake is stable and only the walls are cut, never the glass that replaces them.
const copy = structuredClone(wall);
applyFacadeOpenings(copy);
assert.deepEqual(copy, wall, 'run node scripts/patches/exterior-finishes.mjs');
assert.ok(/#ifndef FACADE_RELIEF\nif\(isR<\.5&&fl<12\.&&wFc>\.5&&vR01D>1\./.test(wall[1][1]));
// Both sides use one table of openings.
const row = (name, re) => {
  const text = wall[1][1].match(new RegExp('float ' + name + '=([^;]*);'))[1], out = [];
  let rest = '';
  for (const part of text.split(':')) {
    const [cond, value] = part.split('?');
    if (value === undefined) rest = +cond;
    else for (const m of cond.matchAll(/wA==(\d)/g)) out[+m[1]] = +(value.match(/^mix\([\d.]+,([\d.]+),estateWide/)?.[1] ?? value.replace(/^aptSide.*/, .12)); // painted blocks: every third bay in tests/house-types.mjs, new apartment towers: the wide living rooms, bedrooms in tests/estate-walls.mjs
  }
  return Array.from({ length: 9 }, (_, i) => out[i] ?? rest);
};
assert.deepEqual(row('frame'), FRAME);
assert.deepEqual(row('sill'), SILL);
assert.deepEqual(row('lintel'), LINTEL);
for (const v of [sample(0, 0, 0), sample(28, 7, -3)]) assert.ok(v >= 0 && v < 1);
assert.ok(TEMPLATE.P.length / 3 < 80 && TEMPLATE.simple < TEMPLATE.I.length);

const manifest = JSON.parse(read('chunks/manifest.json'));
let last, done;
const ready = new Promise(r => { done = r; });
globalThis.self = { location: { href: 'https://example.test/src/chunk-worker.js' }, postMessage(v) { last = v; if (v.type === 'ready') done(); } };
globalThis.postMessage = (...a) => self.postMessage(...a);
globalThis.fetch = async () => ({ json: async () => ({ circles: [] }) });
await import('../src/chunk-worker.js');
self.onmessage({ data: { type: 'init', grid: { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 }, tables: WORKER_TABLES, roofPalette: ROOF_PALETTE,
  structs: new Uint8Array(read('data/road-structures.bin')).buffer, sm: new URL('../public/structs/road-structs.js', import.meta.url).href } });
await ready;

let cut = 0, windows = 0, guards = 0, seed = 7;
const rnd = () => (seed = Math.imul(seed, 48271) & 0x7fffffff) / 0x7fffffff;
// Yeoksam, Sillim, Myeongdong, Bukchon and the painted apartment blocks of Dobong
for (const key of ['9,14', '-9,17', '-1,0', '-1,-4', '11,-22']) {
  if (!manifest.chunks[key]) continue;
  const b = read(`chunks/c_${key.replace(',', '_')}.bin`);
  await self.onmessage({ data: { type: 'build', lod: 'near', buffer: b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) } });
  assert.equal(last.type, 'built', key);
  const pack = last.wall, it = wallFaces(pack, last.det);
  let r; do r = it.next(); while (!r.done);
  const F = r.value, cells = new Map();
  assert.ok(F.length / FACE > 50, key + ' has window walls');
  if (key === '11,-22') { let n = 0; for (let v = 0; v < pack.col.length; v += 3) n += schemeOf(pack.col.subarray(v, v + 3)) >= 0; assert.ok(n > 1000, 'painted blocks: ' + n); }
  // Guards of the parking pillars wrap a real corner of the wall mesh and stand on the ground there.
  const corners = new Set();
  for (let v = 0; v < pack.pos.length; v += 3) corners.add(Math.round(pack.pos[v] * 10) + ',' + Math.round(pack.pos[v + 2] * 10));
  const G = bayGuards(F.bays), inset = GUARD[0] / 2 - PROUD;
  for (let i = 0; i < G.length; i++) {
    const [x, g, z, yaw] = G[i], nx = Math.sin(yaw), nz = Math.cos(yaw), mate = G[i ^ 1];
    const d = Math.hypot(mate[0] - x, mate[2] - z), ux = (mate[0] - x) / d, uz = (mate[2] - z) / d;
    const cx = x + (ux + nx) * inset, cz = z + (uz + nz) * inset;
    let on = false;
    for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) on ||= corners.has(Math.round(cx * 10) + a + ',' + (Math.round(cz * 10) + c));
    assert.ok(on, `${key}: guard ${i} stands at no corner, ${cx.toFixed(2)}, ${cz.toFixed(2)}`);
    assert.ok(d > 2 && Math.abs(ux * nx + uz * nz) < 1e-3 && Number.isFinite(g));
  }
  assert.equal(G.length % 2, 0); assert.equal(F.bays.length % BAY, 0);
  guards += G.length;
  const inCell = (cx, cz) => {
    const k = cx + ',' + cz;
    if (!cells.has(k)) {
      const list = [];
      for (let o = 0; o < F.length; o += FACE) faceWindows(F, o, cx * CELL, cz * CELL, (...w) => list.push(w));
      cells.set(k, list); windows += list.length;
    }
    return cells.get(k);
  };
  const { pos, uv, col, detail, norm, idx } = pack;
  let tries = 0, here = 0;
  while (here < 2500 && tries++ < 60000) {
    const i = Math.floor(rnd() * idx.length / 3) * 3, t = [idx[i], idx[i + 1], idx[i + 2]];
    if (Math.abs(norm[t[0] * 3 + 1]) >= .45) continue;
    let a = rnd(), c = rnd(); if (a + c > 1) { a = 1 - a; c = 1 - c; }
    const mix = (A, n, k) => A[t[0] * n + k] * (1 - a - c) + A[t[1] * n + k] * a + A[t[2] * n + k] * c;
    const us = t.map(v => uv[v * 2]);
    if (Math.max(...us) - Math.min(...us) < 1e-4) continue;
    const x = mix(pos, 3, 0), y = mix(pos, 3, 1), z = mix(pos, 3, 2), u = mix(uv, 2, 0), v = mix(uv, 2, 1), D = mix(detail, 1, 0);
    if (D <= 1 || D === 5000) continue;
    // the shader's test
    const block = Math.floor(v / 512), storey = v - (block > 0 ? block * 512 + 16 : 0), sd = Math.max(0, block - 1) >> 1;
    const [k, ...t0] = wallClass(mix(col, 3, 0), mix(col, 3, 1), mix(col, 3, 2), D, sd, x, z, y - D);
    const fu = u - Math.floor(u), fv = storey - Math.floor(storey), e = .004;
    if (storey >= STOREYS || louvre(k, Math.floor(storey)) || Math.min(fu, 1 - fu) < openWidth(k, Math.floor(u), k === 3 && D < 5000 ? schemeOf(t0) : -1) + e || fv < SILL[k] + e || fv > LINTEL[k] - e) continue;
    here++; cut++;
    const nx = norm[t[0] * 3], nz = norm[t[0] * 3 + 2];
    const found = inCell(Math.floor(x / CELL), Math.floor(z / CELL)).some(w => {
      const L = Math.hypot(w[2], w[3]), s = ((x - w[0]) * w[2] + (z - w[1]) * w[3]) / L, off = Math.abs((x - w[0]) * w[3] - (z - w[1]) * w[2]) / L;
      const same = (-w[3] * nx + w[2] * nz) / L > .9;
      return same && off < .02 && s > -.01 && s < L + .01 && y > w[4] - .01 && y < w[5] + .01;
    });
    assert.ok(found, `hole in ${key} at ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)} (class ${k}, bay ${u.toFixed(3)}, storey ${storey.toFixed(3)}, D ${D.toFixed(2)})`);
  }
}
assert.ok(cut > 3000, 'sampled openings: ' + cut);
assert.ok(guards > 100, "parking pillars with guards: " + guards);
assert.ok(fs.readFileSync('data/shaders/streamer-shaders/wall.1.1.glsl', 'utf8').includes(`&&fl<${STOREYS}.&&wFc>.5`), 'the shader cuts the storeys that get real windows');
console.log(`facade relief: ${cut} cut points all have glass, ${windows} windows, ${guards} pillar guards`);
assert.ok(reach('med', null) < reach('high', null), 'medium quality draws depth over a shorter distance');
assert.equal(reach('high', '1'), reach('high', null), '?relief=1 only switches it on');
assert.deepEqual([reach('high', '40'), reach('high', '900')], [40, 120]);
// Window reveals take their colour from the same table as the wall shader.
const glsl = fs.readFileSync('data/shaders/streamer-shaders/wall.0.1.glsl', 'utf8').match(/vec4 claddingOf[\s\S]*?\n}/)[0];
const finishes = [...glsl.matchAll(/vec4\(([\d.,]+)\)(?:,S\(([\d.]+),([\d.]+),q\))?/g)].map(m => [m[1].split(',').slice(0, 3).map(Number), m[2] ? (+m[2] + +m[3]) / 2 : 0]);
assert.equal(finishes.length, 8);
finishes.forEach(([colour, from], i) => {
  // the middle of the range, moved on until the hue takes no street finish
  let q = (from + (finishes[i + 1]?.[1] ?? 2)) / 2;
  for (; ; q += .0005) { const h = -(q + .55) / 10 * 1733; if (h - Math.floor(h) > .45) break; }
  const half = (q + .55) / 20;
  assert.deepEqual(cladding(1 / 3 - half, 1 / 3, 1 / 3 + half), colour, 'finish ' + i);
});
// Street finishes and window layouts: the shader and this module read the same numbers and give them to the same buildings.
{
  const src = fs.readFileSync('data/shaders/streamer-shaders/wall.0.1.glsl', 'utf8');
  const steps = [...src.match(/vec4 streetFinish[\s\S]*?\n}/)[0].matchAll(/f<([\d.]+)\?vec4\(([\d.,]+)\)/g)].map(m => [+m[1], m[2].split(',').slice(0, 3).map(Number)]);
  const layouts = [...src.match(/int cladClass[\s\S]*?\n}/)[0].matchAll(/f<([\d.]+)\?(\d)/g)].map(m => [+m[1], +m[2]]);
  assert.equal(steps.length, 6);
  assert.equal(layouts.length, 3);
  const part = (h, k) => h * k - Math.floor(h * k), seen = new Set(), rooms = new Set();
  let street = 0;
  for (let i = 0; i < 4000; i++) {
    const h = -.056 - i * .1 / 4000, c = [1 / 3 + h / 2, 1 / 3, 1 / 3 - h / 2], got = cladding(...c), want = steps.find(s => part(h, 1733) < s[0]);
    const near = steps.some(s => Math.abs(part(h, 1733) - s[0]) < 1e-6) || part(h, 1733) < 1e-6;
    if (want && !near) { assert.deepEqual(got, want[1]); street++; }
    // a shaded side of the same building keeps its finish and its layout
    if (!near) assert.deepEqual(cladding(...c.map(v => Math.fround(v * .91))), got);
    seen.add(got.join()); rooms.add(cladClass(h));
    if (layouts.every(l => Math.abs(part(h, 611) - l[0]) > 1e-6)) assert.equal(cladClass(h), layouts.find(l => part(h, 611) < l[0])?.[1] ?? 2);
  }
  assert.ok(seen.size >= 12, seen.size + ' finishes');
  assert.deepEqual([...rooms].sort(), [0, 1, 2, 5]);
  assert.ok(Math.abs(street / 4000 - .4) < .04, 'share of street finishes ' + street / 4000);
}
// The same for the stone, tile and metal finishes of the other shop buildings.
const other = fs.readFileSync('data/shaders/streamer-shaders/wall.0.1.glsl', 'utf8').match(/vec4 finishOf[\s\S]*?\n}/)[0];
const tones = [...other.matchAll(/vec4\(([\d.,]+)\)(?:,S\((-?[\d.]+),(-?[\d.]+),h\))?/g)].map(m => [m[1].split(',').slice(0, 3).map(Number), m[2] ? (+m[2] + +m[3]) / 2 : -.055]);
assert.equal(tones.length, 12);
tones.forEach(([colour, from], i) => {
  const h = (from + (tones[i + 1]?.[1] ?? .125)) / 2, k = 11 / 6;
  finish(k * (1 / 3 + h / 2), k / 3, k * (1 / 3 - h / 2)).forEach((v, j) => assert.ok(Math.abs(v - colour[j]) < 1e-3, 'tone ' + i));
});

// A new tile has CPU walls before its meshes are posted. Check the first
// upload as well as a replacement whose previous walls are still on screen.
{
  const key = '0,0', tx = 0, tz = 0, x = 15, z = 18;
  const walls = [{
    pos: [10, 0, 10, 20, 0, 10, 20, 12, 10, 10, 12, 10],
    norm: Array(4).fill([0, 0, 1]).flat(), col: Array(12).fill(.4), detail: Array(4).fill(6000),
    uv: [0, 0, 3, 0, 3, 4, 0, 4], idx: [0, 1, 2, 0, 2, 3],
  }];
  const tile = { tx, tz, waiting: true, walls };
  const tiles = new Map([[key, tile]]), mask = new Uint32Array(8), scene = new THREE.Scene();
  const wall = new THREE.MeshStandardMaterial(), camera = new THREE.PerspectiveCamera();
  camera.position.set(x, 2, z);
  let drawn = false;
  globalThis.__game = { camera, streamer: { relief: { tiles, wall, mask, at: new THREE.Vector2() } }, zeroHitch: { drawnOnce: () => drawn } };
  globalThis.cancelAnimationFrame = () => {};
  globalThis.__koopLib = { T3: THREE }; // the game also supplies MeshDepthMaterial
  const relief = createFacadeRelief({ THREE }, scene);
  const count = () => scene.children.reduce((n, m) => n + (m.visible ? m.geometry.instanceCount : 0), 0);
  const present = tile => {
    tile.waiting = false;
    relief.tick(1000); // index the faces
    relief.tick(1000); // fill the cells
    if (!drawn) { // Three announces a draw that zero-hitch.js then leaves out, as the shader is still being built
      for (const m of scene.children) if (m.visible) m.onBeforeRender();
      relief.tick(1000);
      assert.ok(!mask.some(Boolean), 'no opening in the wall while its parts are missing');
      assert.ok(scene.children.every(m => m.material.userData.extra === true), 'the loading screen does not wait for the parts');
      drawn = true;
    }
    for (const m of scene.children) if (m.visible) m.onBeforeRender();
    relief.tick(1000); // allow the cut only after drawing the panes
    assert.ok(mask.some(Boolean));
  };
  try {
    relief.tick(1000);
    assert.ok(!relief.faces(key), 'waiting tile cannot supply the panes or signs of a missing wall');
    assert.equal(count(), 0);
    assert.equal(tile.walls, walls, 'leave the buffers for first presentation');
    present(tile);
    const shown = relief.faces(key), panes = count();
    assert.ok(shown?.length && panes, 'the first presented wall gets its windows');
    // Look around a fixed player. Crossing the 9 m update distance
    // changes the set of front-facing windows, not the sun's silhouette.
    const near = scene.getObjectByName('facade-relief-near');
    assert.ok(near.visible && near.geometry.instanceCount > 0);
    for (const dx of [0, 10, -10, 0]) {
      camera.position.x = x + dx;
      relief.tick(1000);
      for (const part of scene.children) {
        assert.ok(part.receiveShadow, 'the wall and the glass receive the same shade');
        assert.equal(part.castShadow, false, 'camera-facing details do not cast onto the street');
        assert.equal(part.userData.still, undefined, 'turning must not invalidate the kept sun map');
        assert.equal(part.customDepthMaterial?.customProgramCacheKey(), 'facade-relief-depth1', 'an explicit shadow still follows the pane');
      }
    }
    assert.equal(tile.walls, null);
    const cafe = [x, z];
    bared.set(key, cafe);
    const next = { tx, tz, walls, waiting: true, back: tile };
    tiles.set(key, next);
    relief.tick(1000);
    assert.equal(relief.faces(key), shown, 'keep the visible predecessor until the swap');
    assert.equal(bared.tiles.get(key), cafe, 'keep the cafe on the visible wall');
    assert.equal(count(), panes);
    present(next);
    assert.ok(!bared.tiles.has(key), 'discard the old cafe on handover');
    assert.notEqual(relief.faces(key), shown);
    assert.equal(count(), panes, 'no second set at handover');
    tiles.clear();
    relief.tick(1000);
    assert.equal(count(), 0);
    assert.ok(!mask.some(Boolean));
  } finally {
    bared.set(key);
    relief.dispose(); wall.dispose();
    delete globalThis.__koopLib;
    delete globalThis.__game;
    delete globalThis.__reliefStats;
    delete globalThis.cancelAnimationFrame;
  }
}
