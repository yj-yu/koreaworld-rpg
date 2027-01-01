// A shader of WebGPU that was built to read a depth picture takes only a depth picture. The river gives its picture back in views without
// a reflection (public/app-ext/han-river.js). A plain colour in its place made WebGPU refuse every frame with the river in it.
// node tests/webgpu-depth-picture.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DepthTexture, Texture } from 'three/webgpu';
import { blankTexture, textureNode } from '../src/webgpu/ports/glsl-to-tsl.js';

const u = { value: null }, node = textureNode(u), depth = new DepthTexture(4, 4), picture = new Texture();
assert.equal(textureNode(u), node, 'one node for each uniform');
assert.equal(node.value, blankTexture(false), 'nothing loaded yet');
u.value = depth; assert.equal(node.value, depth);
u.value = null;
assert.ok(node.value.isDepthTexture, 'a depth picture stands in for a depth picture');
assert.notEqual(node.value, depth, 'the old one is let go');
assert.equal(node.value, node.value, 'one stand-in, not a new one for each draw');
u.value = picture; assert.equal(node.value, picture);
u.value = null; assert.equal(node.value, blankTexture(false), 'colour again');

// The picture of the WebGPU pipeline is never the one that is drawn into, and says so.
assert.match(readFileSync(new URL('../src/webgpu/pipeline.js', import.meta.url), 'utf8'), /const mirror = \{ ready: false, resolved: true, camera,/);
console.log('webgpu-depth-picture: OK');
