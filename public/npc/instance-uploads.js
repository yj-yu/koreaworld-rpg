// Each batch rewrites slots [0, count) before drawing. A culled mesh can
// miss a frame, so replace any pending range with the latest complete prefix.
// The first WebGL allocation still uploads the whole typed array.
export function uploadInstances(attribute, count) {
  attribute.clearUpdateRanges();
  if (count < attribute.count) attribute.addUpdateRange(0, count * attribute.itemSize);
  attribute.needsUpdate = true;
}

export function uploadTransforms(mesh, count) {
  uploadInstances(mesh.instanceMatrix, count);
  if (mesh.instanceColor) uploadInstances(mesh.instanceColor, count);
}
