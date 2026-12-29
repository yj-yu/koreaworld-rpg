// The shadow of a street tree in winter on the WebGPU renderer. The wood of a tree stands in the picture of its twigs, and Three
// cuts the shadow of a material with its picture, so the branches had none (src/webgpu/ports.js, renderer.js).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DataTexture, MeshDepthMaterial, MeshLambertMaterial } from 'three';
import { portShadow, whole } from '../src/webgpu/ports.js';

// The shadow material as public/props-ext/street-trees.js makes it, taken from its own text.
const text = fs.readFileSync(new URL('../public/props-ext/street-trees.js', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const made = text.match(/ {4}m\.onBeforeCompile = s => \{\n {6}s\.uniforms\.uWoodRadius[\s\S]*?m\.customProgramCacheKey = \(\) => 'street-tree-shadow';/)?.[0];
assert.ok(made, 'the shadow material of the wood');
const wood = () => { const m = new MeshDepthMaterial(); new Function('m', 'radius', made)(m, .002); return m; };
const shown = () => new MeshLambertMaterial({ map: new DataTexture(new Uint8Array(4), 1, 1), alphaTest: .4 });

const bark = shown(); portShadow({ customDepthMaterial: wood() }, bark, null);
assert.ok(bark.castShadowPositionNode?.isNode, 'the shadow is thicker than the wood, as in WebGL');
assert.ok(whole.has(bark), 'the picture of the twigs cuts nothing out of it');

// A shadow that reads the picture itself (leaves, signs with holes) is still cut by it.
const cut = new MeshDepthMaterial(); cut.customProgramCacheKey = () => 'signal-pole-shadow'; cut.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y+=.1;'); };
const leaf = shown(); portShadow({ customDepthMaterial: cut }, leaf, null);
assert.ok(leaf.castShadowPositionNode?.isNode && !whole.has(leaf));
// One without a rule here keeps what Three does.
const other = new MeshDepthMaterial(); other.customProgramCacheKey = () => 'another'; const plain = shown(); portShadow({ customDepthMaterial: other }, plain, null);
assert.ok(!plain.castShadowPositionNode && !whole.has(plain));
assert.match(fs.readFileSync(new URL('../src/webgpu/renderer.js', import.meta.url), 'utf8'), /whole\.has\(material\) \? \{ \.\.\.nodes, colorNode: null \} : nodes/);
console.log('[PASS] webgpu-tree-shadow');
