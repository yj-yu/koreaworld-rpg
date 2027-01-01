// Use the game loader and real compressed buffers in Node. Only image decoding
// and the canvas used by the material factory need a browser substitute.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../../public/lib/meshopt_decoder.js';

const base = new URL('../../public/', import.meta.url);
export function localLandmarkFiles() {
  const prev = new Map(['document', 'self', 'fetch', 'Request', 'ProgressEvent', 'createImageBitmap']
    .map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]));
  const fetch = globalThis.fetch;
  globalThis.document = {
    baseURI: base.href,
    createElement: () => ({ getContext: () => ({ fillRect() {}, createLinearGradient: () => ({ addColorStop() {} }) }) }),
  };
  globalThis.self = globalThis;
  globalThis.ProgressEvent ??= class extends Event { constructor(type, init) { super(type); Object.assign(this, init); } };
  globalThis.Request = class { constructor(url) { this.url = String(url); } };
  globalThis.createImageBitmap = async blob => {
    assert.ok(blob.size > 0);
    return { width: 1, height: 1, close() {} };
  };
  globalThis.fetch = async input => {
    const path = input.url ?? input;
    if (path.startsWith('blob:')) return fetch(path);
    assert.match(path, /^(?:data\/landmarks-meta\.json|models\/heroes\/[\w.-]+\.glb)$/);
    return new Response(await readFile(new URL(path, base)));
  };
  return () => {
    for (const [k, value] of prev) {
      if (value) Object.defineProperty(globalThis, k, value);
      else delete globalThis[k];
    }
  };
}

// Include node transforms and placement yaw. Leave the anchor at the origin
// so existing ray and footprint checks stay in the same world-oriented frame.
export async function landmarkMeshes(meta) {
  assert.equal(meta.glb, 'models/heroes/' + meta.id + '.glb');
  const restore = localLandmarkFiles();
  try {
    const { scene } = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(meta.glb);
    scene.rotateY(meta.ry || 0);
    scene.scale.multiplyScalar(meta.scale || 1);
    scene.updateMatrixWorld(true);
    const meshes = [];
    scene.traverse(obj => {
      if (!obj.isMesh) return;
      for (const attr of Object.values(obj.geometry.attributes)) assert.ok(attr.array.every(Number.isFinite));
      meshes.push(obj);
    });
    assert.ok(meshes.length);
    return meshes;
  } finally {
    restore();
  }
}
