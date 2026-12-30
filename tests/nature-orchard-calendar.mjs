import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { launch } from './helpers/webgpu-browser.mjs';
import * as THREE from 'three';
import { createFarmland } from '../public/nature/farmland.js';
import { HEDGE, ripe } from '../public/nature/farmland-plan.js';
import { PIECE_PAINT, TREE_PAINT } from '../public/nature/farmland-shapes.js';
import { landAt, toXZ } from '../scripts/bake-salt-pans.mjs';

// Replay actual land cover and district crops. A uniform slope and empty
// roads isolate the orchard season from terrain and obstacle placement.
const env = {
  THREE, xz: toXZ, H: x => x * .08, free: () => true,
  cover: (x, z) => landAt(x, z)?.cover,
  json: async path => JSON.parse(readFileSync('public/data/' + path, 'utf8')),
};
const queue = [];
globalThis.requestAnimationFrame = fn => queue.push(fn);
globalThis.cancelAnimationFrame = () => {};
globalThis.__game = { streamer: { roadWaysAround: () => [] } };

async function visit(day, x, z, crop) {
  const now = Date.now;
  Date.now = () => Date.UTC(2026, 0, day + 1);
  const farm = createFarmland(env, new THREE.Scene());
  const tick = () => {
    farm.tick(x, z, () => true);
    while (queue.length) queue.shift()();
  };
  // The active scene follows the game calendar at each tick.
  try {
    tick();
    await new Promise(resolve => setImmediate(resolve));
    tick();
  } finally {
    Date.now = now;
  }
  const [pieces] = farm.meshes;
  const { aFrm, aFrmB } = pieces.geometry.attributes;
  let rows = 0;
  for (let i = 0; i < pieces.count; ++i) {
    if (aFrm.getW(i) === HEDGE && aFrmB.getZ(i) === crop) ++rows;
  }
  assert.ok(rows > 0, 'fixture must actually show the affected crop');
  for (const mesh of farm.meshes) {
    const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' };
    mesh.material.onBeforeCompile(shader);
    assert.deepEqual([...shader.uniforms.uFrmRipe.value], [0, 1, 2, 3].map(f => ripe(day, f)));
  }
  farm.dispose();
}

await visit(270, 157233, 194140, 2); // Gyeongsan: apple season, peaches gone
await visit(270, -20703, 324629, 3); // Gangjin: persimmons not ripe yet
await visit(250, -40763, -21478, 1); // Ganghwa: pears before apples

// Render the actual leaf function in four bands. Turn on one crop at a
// time, checking which bands changed rather than assuming exact GPU noise.
const browser = await launch('--enable-unsafe-swiftshader');
try {
  const page = await browser.newPage();
  const results = await page.evaluate(shaders => {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 32;
    const gl = canvas.getContext('webgl2');
    function compile(type, source) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      return shader;
    }
    return shaders.map(paint => {
      const program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, `
        void main() {
          gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.);
        }`));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, `
        // Unused fields from the surrounding paint routines.
        #define varying
        uniform vec3 cameraPosition;
        ${paint}
        out vec4 pixel;
        void main() {
          pixel = vec4(frmLeafCol(gl_FragCoord.xy / 8., floor(gl_FragCoord.x / 32.)), 1.);
        }`));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      function sample(active) {
        gl.uniform4fv(gl.getUniformLocation(program, 'uFrmRipe'), [0, 1, 2, 3].map(i => +(i === active)));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        const pixels = new Uint8Array(canvas.width * canvas.height * 4);
        gl.readPixels(0, 0, canvas.width, canvas.height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        return pixels;
      }
      const off = sample(-1);
      return [0, 1, 2, 3].map(crop => {
        const changed = new Set();
        sample(crop).forEach((v, i) => {
          if (v !== off[i]) changed.add(Math.floor(i / 128) % 4);
        });
        return [...changed];
      });
    });
  }, [PIECE_PAINT, TREE_PAINT]);
  for (const changed of results) assert.deepEqual(changed, [[0], [1], [2], [3]]);
  console.log('[OK] Orchard calendar: 3 district fixtures, 4 independent crops, both WebGL detail levels');
} finally {
  await browser.close();
}
