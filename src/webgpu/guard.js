// Nobody should end up with a broken or frozen picture because of WebGPU. When it is missing, does not start or stops
// in play, the page hands over to the normal game with the WebGL renderer, at the same place. A failure in play is
// remembered for a day, so the next visit starts there at once. public/lib/come-back.js takes the player back in.
export const FAILED = 'seoulworld-rpg.renderer.v1', BACK = 'seoulworld-rpg.back.v1';
const DAY = 864e5, PATIENCE = 12000; // ms

export function remember(reason, store = localStorage, now = Date.now()) {
  try { store.setItem(FAILED, JSON.stringify({ reason, until: now + DAY })); } catch {}
}
export function failedLately(store = localStorage, now = Date.now()) {
  try { const f = JSON.parse(store.getItem(FAILED)); return f && now < f.until && f.until <= now + DAY ? f.reason : ''; } catch { return ''; }
}
// Why this device should not try, or an empty text.
export async function unfit(gpu = globalThis.navigator?.gpu, patience = PATIENCE) {
  if (!gpu) return 'none';
  let timer;
  const late = new Promise(done => { timer = setTimeout(done, patience, 'late'); });
  try {
    const adapter = await Promise.race([gpu.requestAdapter({ powerPreference: 'high-performance' }), late]);
    if (adapter === 'late') return 'late';
    if (!adapter) return 'no adapter';
    // A processor pretending to be a graphics card is slower than WebGL on the real one.
    if (adapter.isFallbackAdapter || adapter.info?.isFallbackAdapter) return 'software';
    return adapter.limits.maxTextureDimension2D < 8192 || adapter.limits.maxSampledTexturesPerShaderStage < 16 ? 'limits' : '';
  } catch { return 'error'; } finally { clearTimeout(timer); }
}
export function placeOf(G, now = Date.now()) {
  const p = G?.st?.pos;
  if (!p || !(G.worldFrames > 0) || !Number.isFinite(p.x + p.z)) return null;
  return { x: p.x, z: p.z, yaw: G.st.yaw, camYaw: G.st.camYaw, camPitch: G.st.camPitch, at: now };
}

let left = false;
// The address of the normal game is set by scripts/webgpu-page.mjs. Without it, as in tests, nothing is handed over.
const classic = () => globalThis.__koopClassic;
export const guarded = () => !!classic() && !new URLSearchParams(location.search).has('gpu');
export function leave(reason, inPlay = false) {
  if (left || !guarded()) return false;
  left = true;
  console.warn('[webgpu] back to the WebGL renderer: ' + reason);
  if (inPlay) {
    remember(reason);
    const place = placeOf(globalThis.__game);
    if (place) try { sessionStorage.setItem(BACK, JSON.stringify(place)); } catch {}
  }
  const q = new URLSearchParams(location.search);
  for (const k of ['tier', 'time']) q.delete(k);
  location.replace(classic() + (q.size ? '?' + q : '') + location.hash);
  return true;
}
// Resolves when the renderer may start. While the page is being left it never does, so nothing starts twice.
export async function mayStart() {
  if (!guarded()) return;
  // Naming a tier in the address asks for this renderer, whatever happened before.
  const reason = !new URLSearchParams(location.search).has('tier') && failedLately() || await unfit();
  if (reason && leave(reason)) await new Promise(() => {});
}
// After the start: Three may have fallen back by itself, and the device can still go away.
export function watch(renderer) {
  if (!guarded()) return;
  if (!renderer.backend.isWebGPUBackend) { leave('no device'); return; }
  const { onDeviceLost, onError } = renderer;
  renderer.onDeviceLost = info => { onDeviceLost.call(renderer, info); leave('lost ' + (info.message || '').slice(0, 80), true); };
  renderer.onError = info => { onError.call(renderer, info); if (info.type === 'GPUOutOfMemoryError') leave('memory', true); };
}
