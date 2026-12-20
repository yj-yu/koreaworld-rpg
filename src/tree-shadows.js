// Keep one instance buffer for collision, color and shadow passes. Only the
// prefix within the shadow footprint needs to reach the depth renderer.
export function packTreeShadows(array, end, x, z) {
  let next = 0;
  for (let i = 0; i < end; i += 16) {
    const dx = array[i + 12] - x, dz = array[i + 14] - z;
    if (dx * dx + dz * dz > 96 * 96) continue;
    if (i !== next) for (let j = 0; j < 16; j++) {
      const tmp = array[next + j];
      array[next + j] = array[i + j];
      array[i + j] = tmp;
    }
    next += 16;
  }
  return next >> 4;
}
