// Read an RGBA8 render target into `out`. The production three build strips
// renderer.readRenderTargetPixels to save bundle size (scripts/vite-three-lean.mjs),
// so one-off stills (citizen portraits, the garage turntable, the ID photo) read
// the bound framebuffer through WebGL directly.
// WebGPU and the deferred WebGL ID photo return a promise of `out`, see whenRead.
export function readTarget(renderer, target, width, height, out, deferRead) {
  if (renderer.readStill) return renderer.readStill(target, width, height, out);
  renderer.setRenderTarget(target);
  const gl = renderer.getContext();
  if (deferRead && gl.fenceSync && gl.getBufferSubData) {
    const buffer = gl.createBuffer();
    if (buffer) return readLater(gl, buffer, width, height, out, deferRead);
  }
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, out);
  return out;
}

// Queue the copy while the studio is still bound. The caller can restore the
// actor and dispose the render target immediately. Collect before drawing a
// later world frame, not behind the expensive scene commands on an idle timer.
async function readLater(gl, buffer, width, height, out, deferRead) {
  const pack = gl.PIXEL_PACK_BUFFER;
  let fence;
  try {
    gl.bindBuffer(pack, buffer);
    try {
      gl.bufferData(pack, out.byteLength, gl.STREAM_READ);
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, 0);
    } finally { gl.bindBuffer(pack, null); }
    fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    let tries = 0;
    function collect() {
      if (gl.isContextLost()) throw Error('Context lost during portrait');
      // A paused loop still services the request via the portrait timer.
      // Bound retries if the fence never signals, then let WebGL wait.
      if (fence && ++tries < 6 && gl.clientWaitSync(fence, 0, 0) === gl.TIMEOUT_EXPIRED) return deferRead(collect);
      gl.bindBuffer(pack, buffer);
      try { gl.getBufferSubData(pack, 0, out); }
      finally { gl.bindBuffer(pack, null); }
      return out;
    }
    return await deferRead(collect);
  } finally {
    if (fence) gl.deleteSync(fence);
    gl.deleteBuffer(buffer);
  }
}

export const whenRead = (shots, done) => shots.some(s => typeof s?.then === 'function') ? Promise.all(shots).then(all => done(...all)) : done(...shots);
