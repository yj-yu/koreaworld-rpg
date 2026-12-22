// Detailed street trees near the viewer (public/props-ext/street-trees.js, tree-grow.js).
// Run: node tests/street-trees.mjs
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import * as THREE from 'three';
import sharp from 'sharp';
import { growTree, readTrees, LEVELS } from '../public/props-ext/tree-grow.js';
import { createStreetTrees, leafTone, paintLeaves, sprayCell } from '../public/props-ext/street-trees.js';
import { lampPatch } from '../scripts/patches/tree-lamps.mjs';

const file = 'public/models/street-trees.bin', trees = readTrees(new Uint8Array(readFileSync(file)));
assert.deepEqual(trees.heads.map(h => h.name), ['gink', 'zelk']);

// 1. Every level is a sound tree of the same height, and each is much lighter than the last.
const budget = { close: 12500, street: 4600, block: 1000 };
for (const head of trees.heads) {
  let reach;
  for (const [name, level] of Object.entries(LEVELS)) {
    const { wood, sprays } = growTree(trees, head, level), tris = (wood.index.length + sprays.index.length) / 3;
    assert.ok(tris > 300 && tris <= budget[name], head.name + ' ' + name + ' ' + tris);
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
    assert.ok(wide / head.high < .55, 'crown width ' + wide / head.high);
    reach ||= wide;
    assert.ok(Math.abs(wide / reach - 1) < .12, 'the outline stays when the level changes: ' + wide / reach);
  }
}

// 2. Seasons: bare in winter apart from a few zelkova sprays, all in leaf in summer, thinning in late autumn.
const share = (season, species) => { let n = 0; for (let o = 0; o < 256; o++) n += sprayCell(season, species, species === 'gink' ? 13 : 20, 1, o) > 2; return n / 256; };
assert.equal(share({ k: 'bare' }, 'gink'), 0);
assert.ok(share({ k: 'bare' }, 'zelk') > 0 && share({ k: 'bare' }, 'zelk') < .05);
assert.equal(share({ k: 'summer' }, 'zelk'), 1);
assert.ok(share({ k: 'autumn', a: 1 }, 'gink') < 1 && share({ k: 'autumn', a: 1 }, 'gink') > .6);
for (const s of ['gink', 'zelk']) { const [[r, g, b], mix] = leafTone({ k: 'summer' }, s); assert.ok(mix === 1 && g > r && r > b); assert.equal(leafTone({ k: 'autumn', a: 1 }, s)[1], 0); }

// 3. The atlas: leaves turn green in summer, twigs stay as photographed.
const { data, info } = await sharp('public/textures/street_twigs.webp').raw().toBuffer({ resolveWithObject: true });
assert.deepEqual([info.width, info.height, info.channels], [2048, 1024, 4]);
const mean = (d, c) => { const s = [0, 0, 0, 0]; for (let y = 0; y < 512; y += 2) for (let x = 0; x < 512; x += 2) { const o = ((y + (c >> 2) * 512) * 2048 + x + c % 4 * 512) * 4; if (d[o + 3] > 200) { for (let k = 0; k < 3; k++) s[k] += d[o + k]; s[3]++; } } return s.slice(0, 3).map(v => v / s[3]); };
const yellow = mean(data, 3), twig = mean(data, 1), summer = Uint8ClampedArray.from(data);
assert.ok(yellow[0] > yellow[1]);
paintLeaves(summer, 2048, { k: 'summer', a: 0 });
for (let c = 3; c < 8; c++) { const [r, g, b] = mean(summer, c); assert.ok(g > r * 1.1 && r > b, 'green leaves in cell ' + c); }
assert.deepEqual(mean(summer, 1), twig);

// 4. In the scene: near trees move to the detailed meshes, and the shader circle covers exactly those.
let run;
const old = { document: globalThis.document, setInterval, fetch: globalThis.fetch, createImageBitmap: globalThis.createImageBitmap, __game: globalThis.__game };
globalThis.setInterval = f => (run = f, 0);
globalThis.fetch = async u => ({ ok: true, arrayBuffer: async () => { const b = readFileSync(file); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, blob: async () => u });
globalThis.createImageBitmap = async () => ({ width: 8, height: 4, close() {} });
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
globalThis.__game = { camera };
const trees3d = createStreetTrees({ THREE }, scene);
run();
for (let i = 0; i < 200 && !scene.getObjectByName('street-trees'); i++) await new Promise(r => setTimeout(r, 10));
const render = () => scene.onBeforeRender(null, null, camera);
render();
assert.deepEqual(trees3d.stats, { gink: [2, 2], zelk: [0, 0] });
assert.deepEqual([...near.value], [0, 0, 60]);
const crowns = root.children[0], close = scene.getObjectByName('street-tree-gink-close');
assert.ok(crowns.geometry.attributes.aNear.array.every(v => v === 1), 'pooled trees with a detailed twin can fold away');
assert.equal(close.castShadow, false, 'the pooled trees cast the shadow');
assert.ok(!close.geometry.attributes.aNear);
// A knocked-down tree: the pool rewrites its row, the detailed tree follows in the same frame.
const fallen = new THREE.Matrix4().makeRotationZ(1.5).scale(new THREE.Vector3(8, 9, 8)).setPosition(2, 0, 0);
crowns.setMatrixAt(0, fallen); crowns.instanceMatrix.needsUpdate = true;
render();
assert.deepEqual([...close.instanceMatrix.array.subarray(0, 16)], [...fallen.elements].map(Math.fround));
camera.position.x = 100; render();
assert.deepEqual(trees3d.stats, { gink: [0, 2], zelk: [0, 0] });
assert.equal(near.value[0], 100);
trees3d.dispose();
assert.equal(near.value[2], 0, 'the pooled trees come back');
Object.assign(globalThis, old);

// 5. The fold sits after the projection, only for instanced meshes, and never in the shadow pass.
const [[, [, vertex]]] = lampPatch([1, 1, 1]);
assert.match(vertex, /#ifdef USE_INSTANCING\nif\(aNear>\.5&&distance\(instanceMatrix\[3\]\.xz,uTreeNear\.xy\)<uTreeNear\.z\)gl_Position=vec4\(2\.,2\.,2\.,1\.\);\n#endif$/);

// 6. Loaded after the start, so it stays small.
const bytes = [file, ...['street_twigs', 'bark_gink', 'bark_gink_n', 'bark_zelk', 'bark_zelk_n'].map(n => `public/textures/${n}.webp`)].reduce((n, f) => n + statSync(f).size, 0);
assert.ok(bytes < 420e3, bytes);
console.log('[PASS] street trees: 2 species, 3 levels, 4 seasons, ' + Math.round(bytes / 1e3) + ' KB');
