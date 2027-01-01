// Read an RGBA8 render target into `out`. The production three build strips
// renderer.readRenderTargetPixels to save bundle size (scripts/vite-three-lean.mjs),
// so one-off stills (citizen portraits, the garage turntable, the ID photo) read
// the bound framebuffer through WebGL directly.
// WebGPU can only answer later. There it returns a promise of `out`, see whenRead.
// WebGL2 answers later too: a plain readPixels waits until the graphics card has drawn everything queued, the game's
// frame included (one ID photo held a frame 220 ms in a cloud profile). The pixels are copied into a buffer on the card
// instead, and taken once a fence says the copy is done, a frame or two later. ?rt=sync keeps the old way.
const SYNC = typeof location !== 'undefined' && /[?&]rt=sync/.test(location.search);
const later = f => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => f()) : setTimeout(f, 16));
export function readTarget(renderer, target, width, height, out) {
  if (renderer.readStill) return renderer.readStill(target, width, height, out);
  renderer.setRenderTarget(target);
  const gl = renderer.getContext();
  if (SYNC || !gl.fenceSync || !gl.PIXEL_PACK_BUFFER || !gl.getBufferSubData) {
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, out);
    return out;
  }
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf);
  gl.bufferData(gl.PIXEL_PACK_BUFFER, out.byteLength, gl.STREAM_READ);
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, 0);
  gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), t0 = performance.now();
  gl.flush();
  return new Promise(resolve => {
    const poll = () => {
      if (gl.isContextLost()) return resolve(out);
      // After 2 s take it anyway (the old cost, once) rather than never.
      if (gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - t0 < 2000) return void later(poll);
      gl.deleteSync(sync);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, out);
      gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
      gl.deleteBuffer(buf);
      resolve(out);
    };
    if (!renderer.deferReadback?.(poll)) later(poll);
  });
}
// Calls done with the pictures: at once with WebGL, a moment later with WebGPU. The caller puts the renderer back
// right after readTarget and does not wait for this.
export const whenRead = (shots, done) => shots.some(s => typeof s?.then === 'function') ? Promise.all(shots).then(all => done(...all)) : done(...shots);
