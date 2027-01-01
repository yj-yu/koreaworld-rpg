import { uploadTransforms } from '../npc/instance-uploads.js';

// Only for onRebuild handlers that rewrite every occupied slot and
// never expand a batch between placements. createStreetProps uploads
// the first mesh's final prefix after onRebuild returns. Marking it
// dirty here would select its full-buffer fallback for dynamic layers.
export function placedBatches(meshes, counts) {
  meshes.forEach((mesh, i) => {
    mesh.count = counts[i];
    if (!mesh.count) return;
    if (i) uploadTransforms(mesh, mesh.count);
    if (mesh.morphTexture) mesh.morphTexture.needsUpdate = true;
    mesh.computeBoundingSphere();
  });
}
