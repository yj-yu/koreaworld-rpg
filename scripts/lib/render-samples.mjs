// Each interval ends at a submitted frame. Slowest 1% mean duration, not the reciprocal of p99.
export function summarize(frames) {
  if (!frames.length || frames.some(f => !(f.ms > 0 && f.cpu >= 0 && f.tris > 0 && f.calls > 0)))
    throw new Error('Empty or incomplete frame sample');
  const sorted = key => frames.map(f => f[key]).filter(Number.isFinite).sort((a, b) => a - b);
  const ms = sorted('ms'), cpu = sorted('cpu'), gpu = sorted('gpu'), tris = sorted('tris');
  const pct = (v, p) => v.length ? v[Math.ceil(v.length * p) - 1] : null;
  const fps = v => 1000 * v.length / v.reduce((x, y) => x + y, 0);
  return {
    frames: ms.length, fps: fps(ms), low1: fps(ms.slice(-Math.ceil(ms.length / 100))),
    p95: pct(ms, .95), p99: pct(ms, .99), over33: ms.filter(t => t > 33).length, over50: ms.filter(t => t > 50).length,
    cpu50: pct(cpu, .5), cpu95: pct(cpu, .95), gpuSamples: gpu.length, gpu50: pct(gpu, .5), gpu95: pct(gpu, .95),
    triangles: pct(tris, .5), peakTriangles: tris.at(-1), calls: pct(sorted('calls'), .5)
  };
}

// Never ask for a result before it is available. A clock discontinuity invalidates the entire pending batch.
export function gpuTimer(gl) {
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const pending = [];
  let active;
  function discard() {
    for (const { q } of pending) gl.deleteQuery(q);
    pending.length = 0;
  }
  function poll() {
    if (!pending.length) return;
    if (gl.getParameter(ext.GPU_DISJOINT_EXT)) return discard();
    while (pending.length && gl.getQueryParameter(pending[0].q, gl.QUERY_RESULT_AVAILABLE)) {
      const { q, frame } = pending.shift();
      const ns = gl.getQueryParameter(q, gl.QUERY_RESULT);
      if (ns > 0 && Number.isFinite(ns)) frame.gpu = ns / 1e6;
      gl.deleteQuery(q);
    }
  }
  return {
    supported: !!ext, poll,
    begin(frame) {
      if (!ext || pending.length >= 32) return;
      const q = gl.createQuery();
      if (!q) return;
      active = { q, frame };
      gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    },
    end() {
      if (!active) return;
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      pending.push(active);
      active = null;
    },
    async drain() {
      for (let i = 0; i < 60 && pending.length; i++) {
        await new Promise(resolve => requestAnimationFrame(resolve));
        poll();
      }
      discard();
    }
  };
}
