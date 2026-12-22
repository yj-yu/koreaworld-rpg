// Read an RGBA8 render target into `out`. The production three build strips
// renderer.readRenderTargetPixels to save bundle size (scripts/vite-three-lean.mjs),
// so one-off stills (citizen portraits, the garage turntable, the ID photo) read
// the bound framebuffer through WebGL directly.
// WebGPU can only answer later. There it returns a promise of `out`, see whenRead.
export function readTarget(renderer, target, width, height, out) {
  if (renderer.readStill) return renderer.readStill(target, width, height, out);
  renderer.setRenderTarget(target);
  const gl = renderer.getContext();
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, out);
  return out;
}
// Calls done with the pictures: at once with WebGL, a moment later with WebGPU. The caller puts the renderer back
// right after readTarget and does not wait for this.
export const whenRead = (shots, done) => shots.some(s => typeof s?.then === 'function') ? Promise.all(shots).then(all => done(...all)) : done(...shots);
