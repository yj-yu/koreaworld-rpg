// Rooftops, archetypes and far landmarks fill a mesh's multi-draw list themselves
// instead of using BatchedMesh. WebGPU has no multi-draw, so it reads merged lists.
import { Mesh } from 'three/webgpu';

Mesh.prototype._updateDrawParameters = function (camera, geometry, material, format) {
  // Some keep a second list for their shadow. WebGLRenderer asks for it, the node renderer does not. Distances count from the viewer.
  if (material.isShadowPassMaterial) this.onBeforeShadow(globalThis.__koopRenderer, this, camera.viewer || camera, camera, geometry, material);
  this._multiDrawBytesPerElement = geometry.index ? (geometry.index.kind || geometry.index.array).BYTES_PER_ELEMENT : 1;
  if (format !== 'merged') return;
  const S = this._multiDrawStarts, C = this._multiDrawCounts;
  const s = this._mergedDrawStarts ||= [], c = this._mergedDrawCounts ||= [], n = this._mergedDrawInstanceCounts ||= [];
  let k = 0;
  for (let i = 0; i < this._multiDrawCount; i++) {
    if (k && s[k - 1] === S[i] && c[k - 1] === C[i]) n[k - 1]++;
    else { s[k] = S[i]; c[k] = C[i]; n[k++] = 1; }
  }
  this._mergedDrawCount = k;
};
