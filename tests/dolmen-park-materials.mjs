// Exercise all three variants of the same shader in one process.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { ShaderLib } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { DEFAULT_REGISTRY_REL, sha256Hex, verifyGlbBuffer } from '../scripts/lib/glb-watermark.mjs';
import { prepareLandmarkMaterial } from '../src/surface-highlights.js';

const registry = JSON.parse(readFileSync(DEFAULT_REGISTRY_REL)).assets;
const variants = [
  ['ganghwa-bugeunri-dolmen', 'ganghwa_dolmen_panel', 'GANGHWA'],
  ['hwasun-dolmen-park', 'hwasun_dolmen_park_panel', ''],
  ['gochang-dolmen-park', 'gochang_panel', 'GOCHANG'],
];
for (const [id, name, variant] of variants) {
  const rel = 'models/heroes/' + id + '.glb';
  const buf = readFileSync('public/' + rel);
  const credit = registry.find(record => record.path === rel);
  assert.equal(credit?.license, 'CC-BY-SA-4.0', id);
  assert.equal(credit.sha256, sha256Hex(buf), id);
  for (const blind of [true, false]) assert.ok(verifyGlbBuffer(buf, { blind }).passed, id);

  const stats = inspectGlb(buf);
  assert.equal(stats.drawCalls, 2, id);
  assert.equal(stats.textures.length, 0, id);
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(buf).buffer, '');
  const mesh = scene.children.find(child => child.material?.name === name);
  assert.ok(mesh, id);
  const mat = mesh.material;
  prepareLandmarkMaterial(mat, undefined, null, null, id);
  assert.ok(mat.userData.receiveShadow && mat.emissive.r > mat.emissive.b, id);
  for (const key of ['GANGHWA', 'GOCHANG']) assert.equal(mat.defines[key], variant === key ? 1 : undefined, id);
  const shader = { ...ShaderLib.standard };
  mat.onBeforeCompile(shader);
  assert.match(shader.vertexShader, /vPark\.xyz = position \* metres/, id);
  assert.match(shader.fragmentShader, /normalize\(vParkNormal\)/, id);
  assert.match(shader.fragmentShader, /totalEmissiveRadiance \*= diffuseColor/, id);
  console.log(id, stats.tris, buf.length, gzipSync(buf).length, credit.sha256);
}
