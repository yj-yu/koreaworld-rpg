// Near citizens drawn body by body (public/npc/kind-draw.js): each person gets the triangles of their own body, their row of
// values follows the instanced mesh, and a renderer without multi-draw gets the instanced mesh back.
// Run: node tests/npc-kind-draw.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { drawKinds, kindRanges, pullInstances } from '../public/npc/kind-draw.js';

const G = new THREE.BufferGeometry(), kd = [0, 0, 0, 2, 2, 2, 2, 2, 2, 3, 3, 3];
G.setAttribute('position', new THREE.BufferAttribute(new Float32Array(kd.length * 3), 3));
G.setAttribute('aKd', new THREE.BufferAttribute(new Float32Array(kd), 1));
G.setIndex(new THREE.BufferAttribute(new Uint32Array([0, 1, 2, 3, 4, 5, 6, 7, 8, 3, 5, 7, 9, 10, 11]), 1));
assert.deepEqual({ ...kindRanges(G) }, { 0: [0, 3], 2: [3, 9], 3: [12, 3] });

const cap = 4, inst = (n, f) => new THREE.InstancedBufferAttribute(Float32Array.from({ length: cap * n }, (_, i) => f(i / n | 0, i % n)), n);
const bodies = [2, 0, 3, 2];
G.setAttribute('aAnim', inst(3, (i, k) => k === 2 ? bodies[i] + .3 : i));
G.setAttribute('aFade', inst(4, (i, k) => 10 * i + k));
const mesh = new THREE.InstancedMesh(G, new THREE.MeshBasicMaterial(), cap), scene = new THREE.Scene(), camera = new THREE.Camera();
mesh.name = 'npc-near'; mesh.customDepthMaterial = new THREE.MeshDepthMaterial(); mesh.castShadow = true;
for (let i = 0; i < cap; i++) { mesh.setMatrixAt(i, new THREE.Matrix4().setPosition(i, 0, -i)); mesh.setColorAt(i, new THREE.Color(i / 4, 0, 1)); }
mesh.count = 3;
const uRows = { value: null }, draw = drawKinds({ THREE, DataTexture: THREE.DataTexture, mesh, uRows }), gl = { extensions: { has: () => true } };
draw.onBeforeRender(gl); assert.equal(draw._multiDrawCount, 0, 'nothing while the citizens are out of the scene');
scene.add(mesh, draw);
draw.onBeforeShadow(gl);
assert.equal(mesh.layers.test(camera.layers), false, 'the instanced mesh draws nothing itself');
assert.equal(draw.customDepthMaterial, mesh.customDepthMaterial);
assert.equal(draw._multiDrawCount, 3);
assert.deepEqual([...draw._multiDrawStarts].slice(0, 3), [12, 0, 48], 'byte offsets of bodies 2, 0 and 3');
assert.deepEqual([...draw._multiDrawCounts].slice(0, 3), [9, 3, 3]);
const row = i => [...uRows.value.image.data.subarray(i * 32, i * 32 + 32)].map(v => +v.toFixed(2));
assert.deepEqual(row(2).slice(12, 19), [2, 0, -2, 1, .5, 0, 1]);
assert.deepEqual(row(2).slice(20, 23), [2, 2, 3.3]);
assert.deepEqual(row(2).slice(24, 28), [20, 21, 22, 23]);
// One upload per change, none for the second pass of a frame.
const v = uRows.value.version;
draw.onBeforeRender(gl); assert.equal(uRows.value.version, v);
mesh.setMatrixAt(0, new THREE.Matrix4().setPosition(9, 0, 0)); mesh.instanceMatrix.needsUpdate = true;
draw.onBeforeRender(gl); assert.equal(uRows.value.version, v + 1); assert.equal(row(0)[12], 9);
mesh.visible = false; draw.onBeforeRender(gl); assert.equal(draw._multiDrawCount, 0);
mesh.visible = true;
draw.onBeforeRender({ extensions: { has: () => false } });
assert.ok(!draw.visible && mesh.layers.test(camera.layers), 'without multi-draw the instanced mesh is back');

// The shader keeps its text: attributes become row reads for the multi-draw and stay attributes for the instanced draw.
const sh = { uniforms: {}, vertexShader: '#include <common>\nattribute vec3 aAnim; attribute vec4 aFade;\nvoid main() {\nfloat r=float(gl_InstanceID)+aAnim.z+aFade.x;\n}' };
pullInstances(sh, uRows);
assert.equal(sh.uniforms.tKindRow, uRows);
const [pulled, kept] = sh.vertexShader.split('#else');
assert.ok(/\nvec3 aAnim;/.test(pulled) && /\nvec4 aFade;/.test(pulled) && !/aLk/.test(sh.vertexShader));
assert.ok(/attribute vec3 aAnim;\nattribute vec4 aFade;/.test(kept) && kept.match(/attribute/g).length === 2);
assert.ok(/float\(KIND_ROW\)/.test(kept));
console.log('[PASS] near citizens: own body only, rows, uploads, fallback');
