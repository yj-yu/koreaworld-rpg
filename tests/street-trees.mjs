// Detailed street trees near the viewer (public/props-ext/street-trees.js, tree-grow.js).
// Run: node tests/street-trees.mjs
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import sharp from 'sharp';
import { growTree, readTrees, LEVELS, BARE } from '../public/props-ext/tree-grow.js';
import { createStreetTrees, sprayCell } from '../public/props-ext/street-trees.js';
import { fillClear, leafTone, paintLeaves, treeWork } from '../public/props-ext/street-tree-work.js';
import { parseStreetTrees } from '../src/street-trees.js';
import { markCherry, SWAY_K, SWAY_MAX_MS } from '../src/tree-wind.js';
import { CHERRY_SHARE } from '../src/season.js';
import { lampPatch } from '../scripts/patches/tree-lamps.mjs';

const file = 'public/models/street-trees.bin', trees = readTrees(new Uint8Array(readFileSync(file)));
assert.deepEqual(trees.heads.map(h => h.name), ['gink', 'zelk', 'plan', 'chry', 'pine', 'plan-cut']);

// 1. Every level is a sound tree of the same height, and each is much lighter than the last.
const budget = { close: 12500, street: 4600, avenue: 3700, block: 1000 }, size = { plan: 1.15 }; // the plane is the largest crown
for (const head of trees.heads.filter(h => h.name !== 'plan-cut')) {
  let reach;
  for (const [name, level] of Object.entries(LEVELS)) {
    const { wood, sprays } = growTree(trees, head, level), tris = (wood.index.length + sprays.index.length) / 3;
    assert.ok(tris > 300 && tris <= budget[name] * (size[head.name] || 1), head.name + ' ' + name + ' ' + tris);
    let top = 0, foot = 9, wide = 0;
    for (const part of [wood, sprays]) {
      const n = part.position.length / 3;
      assert.equal(part.normal.length, n * 4); assert.equal(part.uv.length, n * 2); assert.equal(part.shade.length, n);
      assert.ok(part.position.every(Number.isFinite));
      assert.ok(part.index.every(i => i < n));
      for (let i = 0; i < n; i++) {
        const [x, y, z] = part.position.subarray(i * 3, i * 3 + 3);
        top = Math.max(top, y); foot = Math.min(foot, y); wide = Math.max(wide, Math.hypot(x, z));
      }
    }
    assert.ok(Math.abs(top / head.high - 1) < .08, 'height ' + top / head.high);
    assert.ok(foot / head.high < -.01 && foot / head.high > -.1, 'roots under the paving');
    assert.ok(wide / head.high < (head.name === 'chry' ? .7 : .55), 'crown width ' + wide / head.high);
    reach ||= wide;
    assert.ok(Math.abs(wide / reach - 1) < .12, 'the outline stays when the level changes: ' + wide / reach);
  }
}

// Sheltered shoots fork at their parent stem without extra faces or a second leaf-drop date.
for (const head of trees.heads.filter(h => !['pine', 'plan-cut'].includes(h.name))) {
  const { sprays } = growTree(trees, head, LEVELS.close);
  assert.equal(sprays.index.length, 12 * head.sprays);
  let forks = 0;
  for (let i = 0; i < sprays.index.length; i += 12) {
    const a = sprays.index[i], b = sprays.index[i + 6];
    if (b !== a + 4) continue; // folded
    forks++;
    assert.equal(sprays.order[a], sprays.order[b]);
    assert.ok(sprays.shade[b + 2] <= sprays.shade[a + 2]);
    for (let k = 0; k < 3; k++) {
      const foot = v => (sprays.position[3 * v + k] + sprays.position[3 * v + k + 3]) / 2;
      assert.ok(Math.abs(foot(a) - foot(b)) < .00001);
    }
  }
  assert.ok(forks > 0 && forks < head.sprays);
}

// 1b. Bare trees: branches hold every twig card at every level, for no more than a few hundred triangles over the crown in leaf.
const bareBudget = { close: 12500, street: 6100, avenue: 4000, block: 1130 };
// share of the cards whose stem starts away from the drawn wood (further than the thickest branch is wide)
function loose({ wood, sprays }) {
  const p = wood.position, edges = [];
  for (let i = 0; i < wood.index.length; i += 3) for (let k = 0; k < 3; k++) edges.push(wood.index[i + k] * 3, wood.index[i + (k + 1) % 3] * 3);
  let n = 0, off = 0;
  for (let i = 0; i < sprays.position.length / 3; i += 4 * 7, n++) { // one card in seven
    const f = [0, 1, 2].map(k => (sprays.position[i * 3 + k] + sprays.position[i * 3 + 3 + k]) / 2);
    let best = 9;
    for (let e = 0; e < edges.length; e += 2) {
      const a = edges[e], b = edges[e + 1], d = [0, 1, 2].map(k => p[b + k] - p[a + k]), v = f.map((c, k) => c - p[a + k]);
      const t = Math.min(1, Math.max(0, (d[0] * v[0] + d[1] * v[1] + d[2] * v[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1)));
      best = Math.min(best, Math.hypot(v[0] - d[0] * t, v[1] - d[1] * t, v[2] - d[2] * t));
    }
    if (best > .15) off++;
  }
  return off / n;
}
for (const head of trees.heads.filter(h => h.name !== 'pine')) {
  for (const [name, level] of Object.entries(BARE)) {
    const grown = growTree(trees, head, level), { wood, sprays } = grown, tris = (wood.index.length + sprays.index.length) / 3;
    assert.ok(tris > 300 && tris <= bareBudget[name] * (head.name === 'plan' ? 1.15 : 1), 'bare ' + head.name + ' ' + name + ' ' + tris);
    let top = 0;
    for (const part of [wood, sprays]) { assert.ok(part.position.every(Number.isFinite)); for (let i = 1; i < part.position.length; i += 3) top = Math.max(top, part.position[i]); }
    assert.ok(Math.abs(top / head.high - 1) < .13, 'bare height ' + head.name + ' ' + name + ' ' + top / head.high);
    if (name === 'block' || name === 'avenue') assert.equal(loose(grown), 0, 'no loose twigs: ' + head.name + ' ' + name);
  }
}
assert.ok(loose(growTree(trees, trees.heads[0], LEVELS.block)) > .5, 'the measure sees the loose cards of a crown in leaf');
// The leaf light is taken off bark and bare twigs by these two anchors.
const crownShader = JSON.parse(readFileSync('public/data/streamer-shaders.json', 'utf8')).misc.fol.map(p => p[1]).join('\n');
for (const anchor of ['float thin=', 'diffuseColor.rgb*vec3(.09,.13,.06)']) assert.equal(crownShader.split(anchor).length, 2, anchor);

// 2. Seasons: bare in winter apart from a few zelkova sprays, all in leaf in summer, thinning in late autumn.
const share = (season, species) => { let n = 0; for (let o = 0; o < 256; o++) n += sprayCell(season, species, { gink: 13, plan: 6, pine: 23 }[species] ?? 20, 1, o) > 2; return n / 256; };
assert.equal(share({ k: 'bare' }, 'gink'), 0);
assert.ok(share({ k: 'bare' }, 'zelk') > 0 && share({ k: 'bare' }, 'zelk') < .05);
assert.equal(share({ k: 'summer' }, 'zelk'), 1);
assert.ok(share({ k: 'autumn', a: 1 }, 'gink') < 1 && share({ k: 'autumn', a: 1 }, 'gink') > .6);
for (const s of ['gink', 'zelk']) { const [[r, g, b], mix] = leafTone({ k: 'summer' }, s); assert.ok(mix === 1 && g > r && r > b); assert.equal(leafTone({ k: 'autumn', a: 1 }, s)[1], 0); }

// 3. The atlas: leaves turn green in summer, twigs stay as photographed.
const { data, info } = await sharp('public/textures/street_twigs.webp').raw().toBuffer({ resolveWithObject: true });
assert.deepEqual([info.width, info.height, info.channels], [2048, 2048, 4]);
const mean = (d, c) => { const s = [0, 0, 0, 0]; for (let y = 0; y < 512; y += 2) for (let x = 0; x < 512; x += 2) { const o = ((y + (c >> 2) * 512) * 2048 + x + c % 4 * 512) * 4; if (d[o + 3] > 200) { for (let k = 0; k < 3; k++) s[k] += d[o + k]; s[3]++; } } return s.slice(0, 3).map(v => v / s[3]); };
const yellow = mean(data, 3), twig = mean(data, 1), summer = Uint8ClampedArray.from(data);
assert.ok(yellow[0] > yellow[1]);
paintLeaves(summer, 2048, { k: 'summer', a: 0 });
assert.deepEqual(mean(summer, 11), mean(data, 11), 'pine needles stay as photographed');
assert.equal(share({ k: 'bare' }, 'pine'), 1);
for (let c = 3; c < 11; c++) { const [r, g, b] = mean(summer, c); assert.ok(g > r * 1.1 && r > b, 'green leaves in cell ' + c); }
assert.deepEqual(mean(summer, 1), twig);
// Clear texels take the colour of their cell, or the small mips darken the crown with distance.
for (let i = 0; i < summer.length; i += 4) if (!summer[i + 3]) summer[i] = summer[i + 1] = summer[i + 2] = 0; // as a canvas returns them
const drawn = mean(summer, 5); fillClear(summer, 2048);
assert.deepEqual(mean(summer, 5), drawn, 'the leaves themselves keep their colour');
{ const o = (512 * 2048 + 512 + 2) * 4; assert.equal(summer[o + 3], 0); for (let k = 0; k < 3; k++) assert.ok(Math.abs(summer[o + k] - drawn[k]) < 4, 'clear texel ' + summer.slice(o, o + 3)); }

// 4. In the scene: near trees move to the detailed meshes, and the shader circle covers exactly those.
let run;
const old = { document: globalThis.document, setInterval, fetch: globalThis.fetch, createImageBitmap: globalThis.createImageBitmap, __game: globalThis.__game };
globalThis.setInterval = f => (run = f, 0);
globalThis.fetch = async u => ({ ok: true, arrayBuffer: async () => { const b = readFileSync(file); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, blob: async () => u });
const live = new Set();
const bitmap = (width, height) => {
  const img = { width, height, close() { assert(live.delete(img), 'close a tree picture once'); } };
  live.add(img); return img;
};
{ // WebKit can copy an entire ImageData for each crop. Every coloured source must fit one cell.
  const work = treeWork(), season = { k: 'summer', a: 0 }, source = new Uint8ClampedArray(8 * 8 * 4);
  for (let i = 0; i < 64; i++) if (i % 3) source.set([160 + i, 101, 17, 255], i * 4);
  const tile = (all, col, row) => {
    const o = (row * 8 + col) * 4;
    return new Uint8ClampedArray([...all.slice(o, o + 8), ...all.slice(o + 32, o + 40)]);
  };
  const coloured = source.slice(); paintLeaves(coloured, 8, season); fillClear(coloured, 8);
  let at, i, fail;
  globalThis.document = { createElement: () => ({ getContext: () => ({
    drawImage(img, x, y) { at = tile(source, x, y); },
    getImageData(x, y, w, h) { return { data: w === 8 ? source.slice() : at, width: w, height: h }; },
  }) }) };
  globalThis.createImageBitmap = async (src, ...args) => {
    if (src === 'twigs') return bitmap(8, 8);
    if (src.data) {
      assert.equal(src.data.length, 16, 'only this cell is copied');
      assert.deepEqual(src.data, tile(coloured, (i % 4) * 2, (i >> 2) * 2));
    }
    assert.equal(args.at(-1).imageOrientation, 'flipY');
    if (++i === fail) throw Error('decode');
    return bitmap(2, 2);
  };
  for (const k of ['summer', 'bare']) {
    fail = 6; i = 0;
    await assert.rejects(work.run('cells', 'twigs', { k, a: 0 }), /decode/);
    assert.equal(live.size, 0, 'no partial sheet after a failed cell');
    fail = 0; i = 0;
    const pictures = await work.run('cells', 'twigs', { k, a: 0 });
    assert.equal(pictures.length, 16); assert.equal(live.size, 16);
    for (const img of pictures) img.close();
  }
  work.close();
}
let sheets = 0;
globalThis.createImageBitmap = async src => {
  if (typeof src === 'string' && src.endsWith('/street_twigs.webp')) sheets++;
  return bitmap(8, 4);
};
globalThis.document = { createElement: () => ({ getContext: () => ({ drawImage() {}, putImageData() {}, getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) }) }) };
const scene = new THREE.Scene(), root = new THREE.Group(), camera = new THREE.PerspectiveCamera(), near = { value: new Float32Array(3) };
root.name = 'chunk-streamer'; scene.add(root);
const crown = new THREE.MeshStandardMaterial({ vertexColors: true, map: new THREE.Texture() }), trunk = new THREE.MeshStandardMaterial();
crown.color.setRGB(1.5, .7, 1.5);
trunk.userData = { near, season: () => ({ k: 'bare', a: 0 }) };
const at = [[2, 0], [30, 0], [59, 0], [61, 0], [200, 0], [0, 10]];
for (const slot of ['ginkC', 'ginkT']) {
  const im = new THREE.InstancedMesh(new THREE.BufferGeometry(), slot.endsWith('C') ? crown : trunk, at.length);
  im.treeSlot = slot;
  at.forEach(([x, z], i) => im.setMatrixAt(i, new THREE.Matrix4().makeScale(8, 9, 8).setPosition(x, 0, z)));
  root.add(im);
}
// The pooled pines read a sharper mip, or every card of needles becomes one round pad.
const pines = new THREE.MeshStandardMaterial({ vertexColors: true, map: new THREE.Texture() });
pines.onBeforeCompile = s => { s.hooked = true; s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + fol); };
pines.customProgramCacheKey = () => 'pine';
const fol = JSON.parse(readFileSync('public/data/streamer-shaders.json')).misc.fol.map(v => v[1]).join('\n');
{ const im = new THREE.InstancedMesh(new THREE.BufferGeometry(), pines, 1); im.treeSlot = 'pineC'; im.count = 0; root.add(im); } // without trunks it is never grown
globalThis.__game = { camera };
const poolPicture = crown.map, poolBuffers = root.children.map(m => m.geometry), poolHooks = root.children.map(m => m.onBeforeRender);
const trees3d = createStreetTrees({ THREE }, scene);
run();
for (let i = 0; i < 200 && !scene.getObjectByName('street-trees'); i++) await new Promise(r => setTimeout(r, 10));
const render = () => scene.onBeforeRender(null, null, camera);
render();
{
  const s = { uniforms: {}, vertexShader: '', fragmentShader: '#include <map_fragment>\n#include <color_fragment>\n#include <aomap_fragment>' };
  pines.onBeforeCompile(s); const f = s.fragmentShader;
  assert.ok(s.hooked && f.includes('texture2D(map,vMapUv,-1.5)') && f.includes('float thin=.2*') && f.includes('*=1.+smoothstep(.012,.05,shrunk)') && !f.includes('.42*smoothstep'), f);
  assert.equal(pines.customProgramCacheKey(), 'pine-pool-needles');
}
assert.ok(root.children[0].geometry.attributes.aNear.array.every(v => v === 0), 'the pool draws the tree until its twigs are here');
for (let i = 0; i < 300 && !trees3d.stats.gink; i++) await new Promise(r => setTimeout(r, 10));
render();
assert.deepEqual(trees3d.stats, { gink: [2, 2] });
assert.deepEqual([...near.value], [0, 0, 60]);
const crowns = root.children[0], close = scene.getObjectByName('street-tree-gink-close');
// Planting a small pruned tree beside another tree only changes its own detail.
scene.userData.prunedTree = (species, x, z) => species === 'gink' && x === 2 && z === 0;
crowns.instanceMatrix.needsUpdate = true;
render();
assert.deepEqual(trees3d.stats.gink, [1, 3]);
delete scene.userData.prunedTree;
crowns.instanceMatrix.needsUpdate = true;
render();
assert.deepEqual(trees3d.stats.gink, [2, 2]);
assert.ok(crowns.geometry.attributes.aNear.array.every(v => v === 1), 'pooled trees with a detailed twin can fold away');
// The two detail levels share the same world variant. A mirror, the canvas
// and the WebGPU renderer must not consume the pending warmup.
{
  const calls = [], target = {};
  const renderer = {
    isWebGLRenderer: true, worldPass: true, extensions: { has: name => name === 'KHR_parallel_shader_compile' },
    getRenderTarget: () => target, compile: (...args) => calls.push(args),
  };
  const prepare = (r = renderer, cam = camera) => scene.onBeforeRender(r, scene, cam);
  prepare(renderer, new THREE.PerspectiveCamera());
  prepare({ ...renderer, isWebGLRenderer: false, drawsLists: true });
  prepare({ ...renderer, worldPass: false });
  prepare({ ...renderer, getRenderTarget: () => null });
  prepare({ ...renderer, getRenderTarget: () => ({ isXRRenderTarget: true }) });
  prepare({ ...renderer, extensions: { has: () => false } });
  assert.equal(calls.length, 0);
  prepare(); prepare();
  assert.equal(calls.length, 1);
  const [mesh, eye, world] = calls[0];
  assert.equal(mesh, scene.getObjectByName('street-tree-gink-street'));
  assert.equal(mesh.material, close.material);
  assert.equal(eye, camera);
  assert.equal(world, scene);
}
// The shadow is drawn from the wood only: the sprays come after it in the index.
assert.ok(close.castShadow && close.customDepthMaterial);
{
  const shader = { uniforms: {}, vertexShader: THREE.ShaderLib.depth.vertexShader, fragmentShader: THREE.ShaderLib.depth.fragmentShader };
  close.customDepthMaterial.onBeforeCompile(shader);
  assert.equal(close.customDepthMaterial.customProgramCacheKey(), 'street-tree-shadow');
  assert.equal(shader.uniforms.uWoodRadius.value, Number((.022 / trees.heads.find(h => h.name === 'gink').high).toFixed(6)));
  assert.ok(shader.vertexShader.includes('uniform float uWoodRadius;') && shader.vertexShader.includes('transformed+=normal*uWoodRadius;'));
  assert.ok(!shader.fragmentShader.includes('#include <map_fragment>') && !shader.fragmentShader.includes('#include <alphatest_fragment>'));
}
close.onBeforeShadow(); const cast = close.geometry.drawRange.count; close.onAfterShadow();
assert.ok(cast > 0 && cast < close.geometry.index.count && close.geometry.drawRange.count === Infinity);
assert.ok(close.geometry.index.array.subarray(0, cast).every(i => close.geometry.attributes.aBark.array[i]));
assert.ok(!close.geometry.attributes.aNear);
// Only trees in view are drawn, the casters come next, and other cameras get every tree.
{
  const far = scene.getObjectByName('street-tree-gink-street'), look = (x, z) => { camera.lookAt(x, 0, z); camera.updateMatrixWorld(); render(); return [close.count, far.count]; };
  camera.position.set(15, 1.7, 0);
  const at = m => Array.from({ length: m.userData.all }, (_, i) => m.instanceMatrix.array[i * 16 + 12]), held = () => [close, far].map(m => at(m).sort((a, b) => a - b).join());
  assert.deepEqual(look(60, 0), [1, 2]); const both = held();
  // The high detail branches cast different shadows from the pooled
  // trees. Looking around in flight can change visibility, not detail.
  const pilot = new THREE.Vector3(15, 32, 0);
  globalThis.__game.st = { mode: 'fly', pos: pilot };
  for (const distance of [13, 24, 45]) for (let k = 0; k < 36; k++) {
    const a = k * Math.PI / 18;
    camera.position.set(15 + Math.sin(a) * distance, 38, Math.cos(a) * distance);
    look(15, 0);
    assert.deepEqual([...near.value], [15, 0, 60]);
    assert.deepEqual(held(), both, 'each tree casts with the same branches at every heading');
  }
  pilot.x = 48;
  look(48, 0);
  assert.deepEqual([...near.value], [48, 0, 60]);
  assert.notDeepEqual(held(), both);
  globalThis.__game.st.mode = 'walk';
  camera.position.set(15, 1.7, 0);
  assert.deepEqual(look(60, 0), [1, 2]);
  assert.deepEqual([...near.value], [15, 0, 60]);
  delete globalThis.__game.st;
  assert.deepEqual([at(close)[0], both], [30, ['0,2,30', '59,61']]);
  assert.deepEqual(look(-60, 0), [2, 0]);
  assert.deepEqual(at(close).slice(0, 2).sort(), [0, 2], 'the trees in view come first');
  close.onBeforeShadow(); far.onBeforeShadow(); assert.deepEqual([close.count, far.count], [3, 2]); close.onAfterShadow(); far.onAfterShadow(); assert.deepEqual([close.count, far.count], [2, 0]);
  assert.deepEqual(held(), both, 'no tree lost or doubled');
  scene.onBeforeRender(null, null, new THREE.PerspectiveCamera()); assert.deepEqual([close.count, far.count], [3, 2]);
  // At 15 m, the tree at x=30 is inside the old 9.65 m sphere test but its
  // branches lie beyond the side plane. It must still be in the shadow list.
  for (const { geometry } of [close, far]) {
    const { x, y, z } = geometry.userData.treeBox, p = geometry.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      const sway = SWAY_K * SWAY_MAX_MS ** 2 * Math.max(0, p[i + 1] - .3) ** 2;
      assert.ok(Math.abs(p[i]) + sway <= x && Math.abs(p[i + 1] - .5) <= y && Math.abs(p[i + 2]) + 1.05 * sway <= z);
    }
  }
  camera.lookAt(16, 1.7, 1.5); camera.updateMatrixWorld(); render();
  assert.equal(close.count, 0);
  close.onBeforeShadow(); assert.equal(close.count, 3); close.onAfterShadow();
  assert.equal(close.count, 0);
  look(-60, 0);
  // WebGPU draws the shadows before the picture and asks no mesh for a shadow count: whole lists between pictures, the trees in view within one.
  const gpu = { drawsLists: true }, counts = () => [close.count, far.count], picture = () => { scene.onBeforeRender(gpu, null, camera); const n = counts(); scene.onAfterRender(gpu, null, camera); return n; };
  assert.deepEqual([picture(), counts()], [[2, 0], [3, 2]], 'every tree casts');
  assert.deepEqual([picture(), counts(), held()], [[2, 0], [3, 2], both], 'the second picture of a camera at rest too');
  scene.onBeforeRender(gpu, null, new THREE.PerspectiveCamera()); assert.deepEqual(counts(), [3, 2], 'a mirror gets every tree'); scene.onAfterRender(gpu);
  assert.deepEqual(picture(), [2, 0]);
  // Its picture is shifted by another part of a pixel each time. For a camera at rest nothing is sorted or sent, wherever the edge of the view is.
  {
    const lists = [close, far, ...['C', 'T'].map(h => scene.getObjectByName('street-tree-pool-gink' + h))], sent = () => lists.map(m => m.instanceMatrix.version).join();
    const aim = a => { camera.clearViewOffset(); camera.lookAt(15 + Math.cos(a), 1.7, Math.sin(a)); camera.updateMatrixWorld(); return picture().join(); };
    camera.aspect = 16 / 9; // as the shift sets it
    let changes = 0, edges = 0;
    for (let step = 0; step < 40; step++) {
      let lo = step * Math.PI / 20, hi = lo + Math.PI / 20; const one = aim(lo);
      if (aim(hi) === one) continue;
      edges++;
      for (let i = 0; i < 18; i++) { const mid = (lo + hi) / 2; if (aim(mid) === one) lo = mid; else hi = mid; }
      const n = aim(lo), was = sent();
      for (const [x, y] of [[-.37, .21], [.44, -.48], [.02, .33]]) { camera.setViewOffset(320, 180, x, y, 320, 180); if (picture().join() !== n || sent() !== was) changes++; }
    }
    camera.aspect = 1; camera.clearViewOffset(); assert.ok(edges > 3); assert.equal(changes, 0, 'nothing to upload for a jittered camera at rest');
    for (let i = 0; i < 60; i++) { camera.lookAt(i & 1 ? 60 : -60, 1.7, 0); camera.updateMatrixWorld(); picture(); }
    assert.ok(close.instanceMatrix.updateRanges.length < 10, 'the list of ranges does not grow'); assert.deepEqual(held(), both);
  }
  // The pooled trees: a small twin draws those in view that no detailed tree stands in for, the pool keeps its rows for shadow and collisions.
  look(60, 0); const pool = root.children[0], twin = scene.getObjectByName('street-tree-pool-ginkC'), rows = pool.count;
  assert.deepEqual([rows, twin.count, twin.instanceMatrix.array[12], twin.castShadow], [6, 1, 200, false]);
  assert.equal(twin.geometry, pool.geometry); assert.equal(twin.material, pool.material);
  pool.onBeforeRender(); assert.equal(pool.count, 0); pool.onAfterRender(); assert.equal(pool.count, rows);
  look(-60, 0); assert.equal(twin.count, 0); pool.onBeforeRender(); assert.equal(pool.count, 0); pool.onAfterRender();
  scene.onBeforeRender(null, null, new THREE.PerspectiveCamera()); assert.equal(twin.visible, false);
  pool.onBeforeRender(); assert.equal(pool.count, rows, 'another camera draws the pool itself'); pool.onAfterRender();
  look(60, 0); scene.onBeforeRender(gpu, null, camera); pool.onBeforeRender(); const wide = scene.getObjectByName('street-tree-pool-ginkC');
  assert.deepEqual([wide.visible, wide.count, wide.castShadow, pool.count], [true, 1, false, 0], 'WebGPU too draws the pooled trees in view'); pool.onAfterRender();
  scene.onAfterRender(gpu); pool.onBeforeRender(); assert.deepEqual([wide.visible, pool.count], [false, rows], 'and the pool itself in the shadows'); pool.onAfterRender();
  // Casters: a tree behind the viewer still casts when the sun is behind it too, and not when its shadow falls away from the picture.
  const sun = new THREE.DirectionalLight(), cone = new THREE.PerspectiveCamera(), shine = (x, y, z) => { sun.position.set(x, y, z); look(60, 0); };
  sun.castShadow = true; sun.shadow.camera.layers.mask = 1 | 1 << 29; scene.add(sun);
  let drop = () => 0; globalThis.__game.heightAt = (x, z) => drop(x, z);
  const cast = m => { m.onBeforeShadow(); const n = m.count; m.onAfterShadow(); return n; };
  for (const im of root.children) { let full; im.castShadow = true; im.onBeforeShadow = () => { full = im.count; im.count = 4; }; im.onAfterShadow = () => { im.count = full; }; }
  camera.position.set(15, 1.7, 0);
  shine(100, 100, 0); const shade = slot => scene.getObjectByName('street-tree-shade-' + slot);
  assert.deepEqual([cast(close), cast(far)], [1, 2], 'shadows of the trees behind fall away from the picture');
  assert.deepEqual([shade('ginkC').count, shade('ginkT').count, cast(pool), pool.count], [3, 3, 0, 6], 'the pool casts through its twin');
  assert.equal(shade('ginkC').layers.mask, 1 << 29, 'on the layer of the sun alone');
  assert.deepEqual([...Array(3)].map((_, i) => shade('ginkC').instanceMatrix.array[i * 16 + 12]), [30, 59, 61]);
  shine(-100, 100, 0); assert.deepEqual([close.count, cast(close), shade('ginkC').count], [1, 3, 4], 'they fall into it');
  assert.deepEqual(held(), both, 'no tree lost or doubled');
  // A tree 17 m behind the viewer: its shadow ends short of the picture at a high sun, on a hillside that drops away it runs on.
  camera.position.set(47, 1.7, 0); shine(-10, 100, 0); assert.equal(shade('ginkC').count, 2);
  drop = x => -2 * x; shine(-10, 100, 1); assert.equal(shade('ginkC').count, 3);
  drop = () => 0; camera.position.set(15, 1.7, 0); shine(-100, 100, 0);
  // A low sun reaches further than the ground is followed: everything on its side stays.
  shine(-100, 5, 0); assert.deepEqual([cast(close), shade('ginkC').count], [3, 4]);
  // At rest nothing is written; a turned sun is followed.
  shine(100, 100, 0); const sent = shade('ginkC').instanceMatrix.version; render(); assert.equal(shade('ginkC').instanceMatrix.version, sent);
  // A mirror that borrows the map of the last picture gets it with every tree, and so do other cameras and WebGPU.
  scene.onBeforeRender({ shadowMap: { autoUpdate: false } }, null, cone); render(); assert.deepEqual([cast(close), cast(pool), shade('ginkC').visible], [3, 4, false]);
  const clock = performance.now; performance.now = () => clock.call(performance) + 5000; render(); assert.deepEqual([cast(close), cast(pool)], [1, 0]);
  scene.onBeforeRender(null, null, cone); assert.deepEqual([cast(close), cast(pool)], [3, 4]);
  scene.onBeforeRender({ drawsLists: true }, null, camera); assert.deepEqual([cast(close), cast(pool)], [3, 4]);
  sun.shadow.camera.layers.mask = 1; render(); assert.deepEqual([cast(close), cast(pool)], [3, 4], 'no layer for the twin, so the pool casts');
  sun.shadow.camera.layers.mask = 1 | 1 << 29; delete performance.now;
  camera.position.set(0, 0, 0); look(60, 0);
}
// A knocked-down tree: the pool rewrites its row, the detailed tree follows in the same frame.
const fallen = new THREE.Matrix4().makeRotationZ(1.5).scale(new THREE.Vector3(8, 9, 8)).setPosition(2, 0, 0);
crowns.setMatrixAt(0, fallen); crowns.instanceMatrix.needsUpdate = true;
render();
assert.deepEqual([...close.instanceMatrix.array.subarray(0, 16)], [...fallen.elements].map(Math.fround));
camera.position.x = 100; render();
assert.deepEqual(trees3d.stats, { gink: [0, 2] });
assert.equal(near.value[0], 100);
{
  const domElement = new EventTarget(), pending = [...live], atlas = crown.map;
  let strips = 0, released = 0, disposed = 0;
  atlas.addEventListener('dispose', () => released++);
  globalThis.__game.renderer = {
    domElement, initTexture() {},
    copyTextureToTexture(strip) {
      strip.addEventListener('dispose', () => disposed++);
      if (++strips === 1) throw Error('upload interrupted');
    },
  };
  render();
  const refill = () => domElement.dispatchEvent(new Event('webglcontextrestored'));
  assert.equal(sheets, 1); assert.equal(pending.length, 2, 'only the unseen bark and normal map');
  refill(); refill(); refill();
  await new Promise(ok => setImmediate(ok));
  assert.equal(sheets, 2, 'one decode across three restores');
  assert.deepEqual([strips, disposed], [1, 1]);
  assert.deepEqual([...live], pending, 'close the failed strip and the rest of the sheet, reuse pending bark');
  refill(); await new Promise(ok => setImmediate(ok)); // a strip in flight when the scene closes
  assert.equal(strips, 2);
  trees3d.dispose(); trees3d.dispose(); refill();
  await new Promise(ok => setTimeout(ok, 32));
  assert.equal(live.size, 0); assert.equal(sheets, 3);
  assert.equal(released, 1);
  assert.equal(crown.map, poolPicture);
  assert.deepEqual(root.children.map(m => m.geometry), poolBuffers);
  assert.deepEqual(root.children.map(m => m.onBeforeRender), poolHooks);
  assert.equal(pines.customProgramCacheKey(), 'pine');
}
assert.equal(near.value[2], 0, 'the pooled trees come back');
Object.assign(globalThis, old);

// 5. The fold sits after the projection, only for instanced meshes, and never in the shadow pass.
const [[, [, vertex]]] = lampPatch([1, 1, 1]);
assert.match(vertex, /#ifdef USE_INSTANCING\nif\(aNear>\.5&&distance\(instanceMatrix\[3\]\.xz,uTreeNear\.xy\)<uTreeNear\.z\)gl_Position=vec4\(2\.,2\.,2\.,1\.\);\n#endif$/);

// 6. Species: the 4 bit grid names plane and cherry, the 2 bit one does not, and the shader reads cherry from the tree's place.
const grid = (ver, bytes) => { const b = new ArrayBuffer(20 + bytes.length), v = new DataView(b); v.setUint32(0, 0x47545353, true); v.setUint16(4, ver, true); v.setUint16(6, 50, true); v.setUint16(16, 4, true); v.setUint16(18, 1, true); new Uint8Array(b, 20).set(bytes); return parseStreetTrees(b); };
const v2 = grid(2, [0x14, 0x50]), v1 = grid(1, [0b00111001]);
assert.deepEqual([v2.species, ...[0, 1, 2, 3].map(i => v2.at(i * 50 + 9, 9))], [true, 4, 1, 1, 5]);
assert.deepEqual([v1.species, ...[0, 1, 2, 3].map(i => v1.at(i * 50 + 9, 9))], [false, 1, 2, 3, 3]);
for (let i = 0; i < 4000; i++) for (const cherry of [true, false]) {
  const x = (Math.sin(i * 7.7) * 21000), at = Math.fround(markCherry(x, cherry)), f = at * 8 + .03;
  assert.ok(Math.abs(at - x) < .07);
  assert.equal(f - Math.floor(f) < CHERRY_SHARE, cherry);
}

// 7. Loaded after the start, so it stays small.
const bytes = [file, ...['street_twigs', 'bark_gink', 'bark_gink_n', 'bark_zelk', 'bark_zelk_n', 'bark_plan', 'bark_plan_n', 'bark_pine', 'bark_pine_n'].map(n => `public/textures/${n}.webp`)].reduce((n, f) => n + statSync(f).size, 0);
assert.ok(bytes < 830e3, bytes);
console.log('[PASS] street trees: 5 species, 4 levels, 4 seasons, ' + Math.round(bytes / 1e3) + ' KB');
// A dense wood gives fewer trees all their branches, a street row loses none, and the number never jumps
{
  const { woodRoom, woodClose, phoneRoom, phoneClose, parkClose, groveNear, groveLeast } = await import('../public/props-ext/street-trees.js');
  for (let n = 0; n <= 80; n++) assert.ok(woodRoom(n) >= n && woodClose(n) === 24, 'a row of ' + n);
  for (let n = 81; n < 400; n++) { const was = Math.min(n - 1, woodRoom(n - 1)); assert.ok(woodRoom(n) >= 48 && was - woodRoom(n) <= 1 && woodClose(n) >= 16 && woodClose(n - 1) - woodClose(n) <= .25, 'a jump at ' + n); }
  // Phones with the High setting count what stands within 24 m: a street keeps every tree, a wood goes down to 24, step by step.
  for (let m = 0; m <= 20; m++) assert.ok(phoneRoom(m) === Infinity && phoneClose(m) === 24, 'a street on a phone, ' + m);
  assert.ok(phoneRoom(21) > 128, 'more than a street has');
  for (let m = 22; m < 200; m++) assert.ok(phoneRoom(m) >= 24 && phoneRoom(m - 1) - phoneRoom(m) <= 6 && phoneClose(m) >= 8 && phoneClose(m - 1) - phoneClose(m) <= .71, 'a jump on a phone at ' + m);
  assert.ok(phoneRoom(43) === 24 && phoneClose(43) === 8, 'a wood on a phone');
  assert.ok(parkClose(60) === 24 && parkClose(22) === 10, 'every twig within 10 m in a park');
  assert.ok(groveNear(-317, -1470) === 0 && groveNear(-396, -1470) === 44 && groveNear(-92, -960) > 60, 'the groves of Gyeongbokgung are a park, the streets round it are not');
  assert.ok(groveNear(1330, -1920, true) === 0 && groveNear(1330, -1920) > 60, 'the Secret Garden is one on a phone only');
  assert.deepEqual([[true, 0], [true, 4], [true, 50], [false, 0]].map(a => groveLeast(...a)), [[14, 7], [18, 8.5], [22, 24], [22, 24]], 'closer in on a phone within the palace');
  for (let r = 22; r < 60; r += .5) assert.ok(parkClose(r + .5) - parkClose(r) >= 0 && parkClose(r + .5) - parkClose(r) <= .5, 'no jump on the way into a park');
}
