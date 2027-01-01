import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { launchRegionalBrowser } from './regional/browser.mjs';
import * as THREE from 'three';
import { createWindFarms, SEEN, FINE, CLOSE, MOST, SOLID } from '../public/nature/wind-farms.js';

const data = JSON.parse(readFileSync('public/data/nature/wind-farms.json'));
const sites = [];
for (let i = 0; i < data.at.length; i += 4) sites.push(data.at.slice(i, i + 4));
const scene = new THREE.Scene();
const collider = { extra: [] };
globalThis.__game = { streamer: { collider } };
const env = { THREE, json: async () => data, H: () => 100 };
const farms = createWindFarms(env, scene);
farms.tick(...sites[0].slice(0, 2));
await Promise.resolve();

// Check the filtered search against a direct distance scan. Trigger a
// fresh observation even for two turbines less than the move threshold apart.
for (const [px, pz] of sites) {
  farms.tick(0, 0);
  farms.tick(px, pz);
  const expected = sites.map(([x, z, c, sea]) => ({ x, z, c, sea, d: Math.hypot(x - px, z - pz) }))
    .filter(t => t.d < SEEN).sort((a, b) => a.d - b.d).slice(0, MOST);
  const close = Math.min(CLOSE, expected.filter(t => t.d < FINE).length);
  assert.equal(collider.extra.length, expected.filter(t => t.d < SOLID).length);
  for (const [mesh, group] of [[farms.near, expected.slice(0, close)], [farms.far, expected.slice(close)]]) {
    assert.equal(mesh.count, group.length);
    const { aAt, aDim } = mesh.geometry.attributes;
    group.forEach(({ x, z, c, sea }, i) => {
      assert.equal(mesh.position.x + aAt.getX(i), x);
      assert.equal(mesh.position.z + aAt.getZ(i), z);
      assert.equal(aAt.getY(i), sea ? 1 : 100);
      assert.equal(aAt.getW(i), sea);
      assert.equal(aDim.getW(i), c);
    });
  }
}
farms.tick(0, 0);
farms.tick(500, 0);
assert.equal(collider.extra.length, 0);
assert.equal(scene.children.length, 0);

// Compile the real vertex placement and read back the transformed lamp
// centre and rotor tip with WebGL 2 transform feedback.
const sources = [farms.near, farms.far].map(mesh => {
  const shader = {
    uniforms: {}, fragmentShader: '',
    vertexShader: `
      in vec3 position;
      out vec3 result;
      void main() {
        #include <begin_vertex>
        result = transformed;
        gl_Position = vec4(0., 0., 0., 1.);
      }`,
  };
  mesh.material.onBeforeCompile(shader);
  return shader.vertexShader;
});
farms.dispose();
assert.equal(sources[0], sources[1]);
const browser = await launchRegionalBrowser();
try {
  const page = await browser.newPage();
  const checks = await page.evaluate(({ source, sizes }) => {
    const gl = document.createElement('canvas').getContext('webgl2');
    const program = gl.createProgram();
    function attach(type, text) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, '#version 300 es\nprecision highp float;\n' + text);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    }
    attach(gl.VERTEX_SHADER, '#define varying out\n#define attribute in\n' + source);
    attach(gl.FRAGMENT_SHADER, 'out vec4 colour; void main() { colour = vec4(1.); }');
    gl.transformFeedbackVaryings(program, ['result'], gl.INTERLEAVED_ATTRIBS);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const attr = name => gl.getAttribLocation(program, name);
    const yaw = gl.getUniformLocation(program, 'uWndYaw');
    const spin = gl.getUniformLocation(program, 'uWndSpin[0]');
    const out = gl.createBuffer();
    gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, out);
    gl.bufferData(gl.TRANSFORM_FEEDBACK_BUFFER, 12, gl.STREAM_READ);
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, out);
    gl.enable(gl.RASTERIZER_DISCARD);
    gl.vertexAttrib4f(attr('aAt'), 0, 0, 0, 0);
    function point(part, rotation) {
      gl.vertexAttrib1f(attr('aPart'), part);
      gl.vertexAttrib3f(attr('position'), 0, part === 2 ? 1 : 0, 0);
      gl.uniform1fv(spin, new Float32Array(sizes.length).fill(rotation));
      gl.beginTransformFeedback(gl.POINTS);
      gl.drawArrays(gl.POINTS, 0, 1);
      gl.endTransformFeedback();
      const p = new Float32Array(3);
      gl.getBufferSubData(gl.TRANSFORM_FEEDBACK_BUFFER, 0, p);
      return [...p];
    }
    return sizes.map(([, h, r], i) => {
      gl.vertexAttrib4f(attr('aDim'), h, r, 0, i);
      gl.uniform1f(yaw, 0);
      const lamp = point(3, 0), turned = point(3, Math.PI);
      const blade = point(2, 0), bladeDown = point(2, Math.PI);
      gl.uniform1f(yaw, Math.PI / 2);
      return { lamp, turned, blade, bladeDown, crosswind: point(3, Math.PI / 2) };
    });
  }, { source: sources[0], sizes: data.size });
  checks.forEach(({ lamp, turned, blade, bladeDown, crosswind }, i) => {
    const [, h, radius] = data.size[i];
    assert.deepEqual(turned, lamp);
    assert.ok(Math.abs(lamp[1] - (h + 2.6 * h / 80)) < .001);
    assert.ok(Math.abs(crosswind[0] - lamp[2]) < .001 && Math.abs(crosswind[2]) < .001);
    assert.ok(Math.abs(blade[1] - bladeDown[1] - 2 * radius) < .001);
  });
  console.log('[OK] Wind farm visibility and fixed nacelle lights', { turbines: sites.length, classes: checks.length });
} finally {
  await browser.close();
}
