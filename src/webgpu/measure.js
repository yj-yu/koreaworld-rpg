// Open the page with ?time=1 and run `await __koopTimes()` in the console for a picture of where a frame goes.
// script: ms of the page in render(). gpu: ms by pass, where the browser hands out GPU clocks. gap: ms between frames.
export const timed = new URLSearchParams(globalThis.location?.search || '').get('time') === '1';

export function installMeasure(renderer) {
  const { backend } = renderer, names = new Map(), begin = backend.beginRender;
  backend.beginRender = function (context) {
    names.set(this.getTimestampUID(context), context.textures?.[0]?.name || 'canvas');
    return begin.call(this, context);
  };
  let on = null, depth = 0; // passes call render() again from inside render()
  const render = renderer.render;
  renderer.render = function (...args) {
    const t = performance.now(); depth++;
    try { return render.apply(this, args); } finally { if (!--depth && on) on.script += performance.now() - t; }
  };
  globalThis.__koopTimes = async (frames = 120) => {
    const next = () => new Promise(requestAnimationFrame), gpu = {}, gaps = [];
    on = { script: 0 };
    let last = await next(), calls = 0, triangles = 0;
    for (let i = 0; i < frames; i++) {
      const now = await next(); gaps.push(now - last); last = now;
      calls += renderer.info.render.drawCalls; triangles += renderer.info.render.triangles;
    }
    const script = on.script / frames; on = null;
    // Waiting for the clocks slows the page, so the GPU has a turn of its own.
    const pool = backend.timestampQueryPool?.render, turns = 40;
    if (pool) {
      pool.timestamps.clear();
      for (let i = 0; i < turns; i++) {
        await next(); await renderer.resolveTimestampsAsync('render');
        for (const [uid, ms] of pool.timestamps) { const n = names.get(uid) || '?'; gpu[n] = (gpu[n] || 0) + ms / turns; }
        pool.timestamps.clear();
      }
      names.clear();
    }
    gaps.sort((a, b) => a - b);
    const r = v => +v.toFixed(2);
    return {
      gap: r(gaps.reduce((a, b) => a + b, 0) / frames), p99: r(gaps[Math.floor(frames * .99)]), script: r(script), calls: Math.round(calls / frames), triangles: Math.round(triangles / frames),
      gpu: Object.fromEntries(Object.entries(gpu).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, r(v)])), gpuSum: r(Object.values(gpu).reduce((a, b) => a + b, 0)),
      tier: renderer.picture?.tier, scale: renderer.picture?.scale, objects: renderer._objects._renderObjects?.size, heapMB: Math.round((performance.memory?.usedJSHeapSize || 0) / 1e6),
    };
  };
}
