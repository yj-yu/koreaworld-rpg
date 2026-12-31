// Road surfaceDetail encodes half-width in decimetres, flags and an optional
// lane count per direction. Estimate regular traffic even outside the NPC radius.
export function busyRoad(detail) {
  const tag = Math.round(detail), lanes = Math.round((detail - tag) * 32);
  return tag >= 10 && (!!(tag & 8) || (lanes >= 2 && lanes <= 11) ||
    (tag >> 4) >= (tag & 1 ? 30 : 55));
}

// Shared by the road shader and tyre contact. Two vec4s per swept segment:
// start xyz and remaining clearance, end xyz and inverse squared length.
export const ploughPaths = { value: new Float32Array(16 * 8) };
export function sweptAt({ x, y, z }, paths = ploughPaths.value) {
  for (let i = 0; i < paths.length && paths[i+3]; i += 8) {
    const dx = paths[i+4]-paths[i], dz = paths[i+6]-paths[i+2];
    const rx = x-paths[i], rz = z-paths[i+2];
    const t = Math.max(0, Math.min(1, (rx*dx+rz*dz)*paths[i+7]));
    const past = ((rx-dx)*(dx+.47*dz)+(rz-dz)*(dz-.47*dx))*Math.sqrt(paths[i+7]);
    if (past < .08 && paths[i+3] > .5 && Math.abs(y-paths[i+1]-t*(paths[i+5]-paths[i+1])) < 1.25 &&
        (rx-t*dx)**2 + (rz-t*dz)**2 < 2.1) return true;
  }
  return false;
}
