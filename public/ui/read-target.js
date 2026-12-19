// Read an RGBA8 render target into `out`. The production three build strips
// renderer.readRenderTargetPixels to save bundle size (scripts/vite-three-lean.mjs),
// so one-off stills (citizen portraits, the garage turntable, the ID photo) read
// the bound framebuffer through WebGL directly.
export function readTarget(renderer, target, width, height, out) {
  renderer.setRenderTarget(target);
  const gl = renderer.getContext();
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, out);
  return out;
}
