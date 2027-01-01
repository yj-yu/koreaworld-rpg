export function measureAssetFrame(tod) {
  const g = window.__game;
  g.env.applyTod(tod);
  g.tick(2, 1/60);
  const lm = g.landmarks;
  const e = lm.get(window.__a14cur);
  let submitted = 0;
  for (const mesh of e.nearGroup.children) mesh.onBeforeRender = () => { submitted++; };
  g.renderer.render(g.scene, g.camera);
  for (const mesh of e.nearGroup.children) delete mesh.onBeforeRender;
  const gl = g.renderer.getContext();
  const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
  // One readback from the same framebuffer replaces 713 GPU sync points.
  const size = w * h * 4;
  if (window.__a14Pixels?.length !== size) window.__a14Pixels = new Uint8Array(size);
  const px = window.__a14Pixels;
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
  if (gl.isContextLost()) throw new Error('WebGL context lost during asset audit');
  let sum = 0, sum2 = 0, n = 0;
  for (let j = 1; j < 24; j++) for (let i = 1; i < 32; i++) {
    const p = 4 * (Math.floor(h * j / 24) * w + Math.floor(w * i / 32));
    const Y = 0.2126 * px[p] + 0.7152 * px[p + 1] + 0.0722 * px[p + 2];
    sum += Y; sum2 += Y * Y; n++;
  }
  const mean = sum / n;
  return {
    tod, drawCalls: g.renderer.info.render.calls, triangles: g.renderer.info.render.triangles,
    visible: e.nearGroup.visible && submitted > 0, lum: +mean.toFixed(1), lumStd: +Math.sqrt(Math.max(0, sum2 / n - mean * mean)).toFixed(1),
    glow: +lm.mats.glow.emissiveIntensity.toFixed(2), lmTod: lm.stats().tod,
  };
}
