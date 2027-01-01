// The count of shaded and visible pixels by material (scripts/shade-count.mjs, scripts/lib/shade-count.mjs).
// The real run needs a build and a browser. Here a stand-in renderer of a few pixels checks the counting itself: what is
// set on the stencil before each draw, how the values are read back, and that the game's state is put back.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { applyOrder, parseOrder, report, shadeCount, summarize } from '../scripts/lib/shade-count.mjs';

assert.deepEqual(parseOrder('gangnam-blocks-glass=-3, facade-relief = 1.5'), [['gangnam-blocks-glass', -3], ['facade-relief', 1.5]]);
assert.deepEqual(parseOrder(''), []);
assert.deepEqual(parseOrder('a=b=2'), [['a=b', 2]], 'the order is what follows the last sign');
for (const bad of ['glass', '=2', 'glass=', 'glass=first']) assert.throws(() => parseOrder(bad), /name=order/, bad);

// Orders go to meshes by the start of their name and come back as they were.
{
  const scene = new THREE.Scene(), mesh = (name, order = 0) => { const m = new THREE.Mesh(); m.name = name; m.renderOrder = order; scene.add(m); return m; };
  const glass = mesh('gangnam-blocks-glass'), stone = mesh('gangnam-blocks-stone', 2), wall = mesh('wall', 1), unnamed = mesh('');
  const group = new THREE.Group(); group.name = 'gangnam-blocks-group'; scene.add(group);
  const undo = applyOrder(scene, [['gangnam-blocks-glass', -3], ['gangnam-blocks', -1], ['', 9]]);
  assert.deepEqual([glass, stone, wall, unnamed, group].map(o => o.renderOrder), [-3, -1, 9, 0, 0], 'first match wins, only named meshes');
  undo();
  assert.deepEqual([glass, stone, wall].map(o => o.renderOrder), [0, 2, 1]);
}

// A picture of 4 x 2 pixels. A draw is a list of [pixel, depth]; smaller depths are nearer.
const W = 4, H = 2, N = W * H;
const gl = (() => {
  const c = { STENCIL_TEST: 1, DEPTH_TEST: 2, BLEND: 3, CULL_FACE: 4, SCISSOR_TEST: 5, KEEP: 10, INCR: 11, REPLACE: 12, ALWAYS: 20, EQUAL: 21, LEQUAL: 22,
    VERTEX_SHADER: 30, FRAGMENT_SHADER: 31, FRAMEBUFFER: 40, COLOR_BUFFER_BIT: 1, TRIANGLES: 50, RGBA: 60, UNSIGNED_BYTE: 61 };
  const s = { on: false, mask: 255, func: c.ALWAYS, ref: 0, pass: c.KEEP, n: 0, stencil: new Uint8Array(N), depth: new Float64Array(N).fill(Infinity), color: new Uint8Array(N), calls: [] };
  const idle = () => {};
  return Object.assign(c, { s,
    createShader: () => ({}), shaderSource: idle, compileShader: idle, createProgram: () => ({}), attachShader: idle, linkProgram: idle, getUniformLocation: () => ({}),
    createVertexArray: () => ({}), bindVertexArray: idle, useProgram: idle, bindFramebuffer: idle, viewport: idle, depthMask: idle, colorMask: idle, clearColor: idle,
    deleteProgram: () => s.calls.push('deleteProgram'), deleteVertexArray: () => s.calls.push('deleteVertexArray'),
    enable: k => { if (k === c.STENCIL_TEST) s.on = true; }, disable: k => { if (k === c.STENCIL_TEST) s.on = false; },
    stencilMask: m => { s.mask = m; }, stencilFunc: (f, ref) => { s.func = f; s.ref = ref; }, stencilOp: (a, b, pass) => { s.pass = pass; },
    clear: () => s.color.fill(0), uniform1f: (at, v) => { s.n = v; },
    // The triangle over the picture: only the stencil test decides.
    drawArrays: () => { for (let i = 0; i < N; i++) if (s.func === c.EQUAL ? s.ref === s.stencil[i] : s.ref <= s.stencil[i]) s.color[i] = Math.round(s.n * 255); },
    readPixels: (x, y, w, h, f, t, out) => { for (let i = 0; i < N; i++) out[i * 4] = s.color[i]; },
  });
})();
const span = (from, to, depth) => Array.from({ length: to - from + 1 }, (_, i) => [from + i, depth]);
const part = (name, material, pixels, renderOrder = 0) => ({ name, material, pixels, renderOrder, type: 'Mesh' });
const road = { name: 'road', isMaterial: true }, wall = { name: 'wall' }, glass = { type: 'MeshStandardMaterial' }, smoke = { name: 'smoke', transparent: true };
// The road under everything, a wall in front of its left half, glass behind the wall and over the road, smoke in front.
const parts = [part('ground', road, span(0, 7, 10)), part('shell', wall, span(0, 3, 5)), part('shell', wall, []), part('panes', glass, span(2, 5, 7)), part('', smoke, span(6, 7, 1))];
const resets = [];
const renderer = {
  domElement: { width: W, height: H }, getContext: () => gl, properties: { get: () => ({ __webglFramebuffer: {} }) },
  setRenderTarget: t => { renderer.target = t; }, resetState: () => resets.push(1),
  clear() { gl.s.depth.fill(Infinity); if (gl.s.mask) gl.s.stencil.fill(0); },
  // As three does: by draw order, then in the order given. Opaque fragments write depth, see-through ones do not.
  render(scene) { for (const o of [...scene.parts].sort((a, b) => a.renderOrder - b.renderOrder)) this.renderBufferDirect(null, scene, null, o.material, o, null); },
  renderBufferDirect(camera, scene, geometry, material, object) {
    for (const [i, depth] of object.pixels) {
      if (depth > gl.s.depth[i]) continue;
      if (!material.transparent) gl.s.depth[i] = depth;
      if (gl.s.on) gl.s.stencil[i] = gl.s.pass === gl.INCR ? gl.s.stencil[i] + 1 : gl.s.pass === gl.REPLACE ? gl.s.ref : gl.s.stencil[i];
    }
  },
};
const direct = renderer.renderBufferDirect, targets = [];
class WebGLRenderTarget { constructor(w, h, o) { Object.assign(this, { w, h, o }); targets.push(this); } dispose() { this.gone = true; } }
const scene = { parts };
globalThis.window = { __game: { THREE: { WebGLRenderTarget }, renderer, scene, camera: {}, streamer: { mats: { road, none: null } } } };

const count = shadeCount();
assert.deepEqual(count.size, [W, H]);
assert.equal(count.pixels, N);
assert.equal(count.opaque, 8 + 4 + 2, 'the road everywhere, the wall, and the glass where the wall is not in front');
assert.equal(count.clear, 2);
const by = Object.fromEntries(count.materials.map(m => [m.name, m]));
assert.deepEqual(Object.keys(by).sort(), ['MeshStandardMaterial', 'smoke', 'streamer.road', 'wall'], 'names: the pool of the map tiles, the material, its type');
assert.deepEqual([by['streamer.road'].shaded, by['streamer.road'].visible], [8, 2], 'the road is seen only where nothing opaque stands on it');
assert.deepEqual([by.wall.shaded, by.wall.visible, by.wall.draws, by.wall.objects], [4, 4, 2, 'shell']);
assert.deepEqual([by.MeshStandardMaterial.shaded, by.MeshStandardMaterial.visible, by.MeshStandardMaterial.objects], [2, 2, 'panes']);
assert.deepEqual([by.smoke.shaded, by.smoke.visible, by.smoke.clear, by.smoke.objects], [2, 0, true, 'Mesh']);
// The game is left as it was found.
assert.equal(renderer.renderBufferDirect, direct);
assert.equal(renderer.target, null);
assert.ok(targets.length === 1 && targets[0].gone && targets[0].o.stencilBuffer && targets[0].o.samples === 0);
assert.equal(resets.length, 2 + 2 * 3 + 1, 'three is told after every run that the state changed: two totals, two for each opaque material, one for the see-through one');
assert.deepEqual(gl.s.calls, ['deleteProgram', 'deleteVertexArray']);
assert.ok(!gl.s.on && gl.s.mask === 255);

const all = summarize(count);
assert.deepEqual([all.opaque, all.clear, all.visible, all.hidden], [14 / 8, 2 / 8, 1, 6 / 8]);
assert.deepEqual(all.rows.map(r => r.name), ['streamer.road', 'wall', 'MeshStandardMaterial', 'smoke'], 'most shaded first, then by name');
assert.deepEqual([all.rows[0].hidden, all.rows[3].hidden, all.rows[3].visible], [6 / 8, null, null]);
const lines = report(all, 2);
assert.equal(lines.length, 4, 'two lines of heading and the rows asked for');
assert.ok(lines[0].includes('shaded 175.0%') && lines[0].includes('visible 100.0%') && lines[0].includes('covered afterwards 75.0%') && lines[0].includes('see-through 25.0%'), lines[0]);
assert.match(lines[2], /^ 100\.0%\s+25\.0%\s+75\.0%\s+1\s+0\s+streamer\.road \[ground\]$/);
assert.match(report(all)[5], /25\.0%\s+-\s+-\s+1\s+0\s+smoke \(see-through\) \[Mesh\]$/);

// What a draw order is worth: with the wall first the road under it is not shaded.
scene.traverse = f => parts.forEach(o => f({ ...o, isMesh: true, get renderOrder() { return o.renderOrder; }, set renderOrder(v) { o.renderOrder = v; } }));
const undo = applyOrder(scene, parseOrder('shell=-1'));
const first = summarize(shadeCount());
assert.deepEqual([first.opaque, first.hidden, first.visible], [(4 + 4 + 2) / 8, 2 / 8, 1], 'the same picture with fewer pixels shaded');
assert.equal(first.rows.find(r => r.name === 'wall').order, '-1');
undo();
assert.equal(summarize(shadeCount()).opaque, 14 / 8);

// An error in the middle still gives the renderer back.
renderer.render = () => { throw Error('lost'); };
assert.throws(() => shadeCount(), /lost/);
assert.equal(renderer.renderBufferDirect, direct);
assert.ok(targets.at(-1).gone);

console.log('[PASS] shaded and visible pixels by material');
