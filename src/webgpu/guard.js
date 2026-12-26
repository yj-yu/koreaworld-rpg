// Nobody should end up with a broken or frozen picture because of WebGPU. When it is missing, does not start or stops
// in play, the page hands over to the normal game with the WebGL renderer, at the same place. A failure in play is
// remembered for a day, so the next visit starts there at once. public/lib/come-back.js takes the player back in.
// A phone may take the graphics device away from a page in the background. That is no fault of the device: the same page
// opens again when the player returns, at most twice in ten minutes.
// In play none of this happens by itself: the player presses a card first, see ask().
// A memory error alone does not end the page: the quality goes one step down in place, see easing().
export const FAILED = 'seoulworld-rpg.renderer.v1', BACK = 'seoulworld-rpg.back.v1';
export const LOG = 'seoulworld-rpg.gpu.v1', WHY = 'seoulworld-rpg.gpu.why'; // the speed card shows the reason
const DAY = 864e5, PATIENCE = 12000, SHORTLY = 10 * 60e3, OFTEN = 3; // ms, and bad endings within SHORTLY
const readLog = store => { try { return JSON.parse(store.getItem(LOG)) || {}; } catch { return {}; } };
const writeLog = (store, log) => { try { store.setItem(LOG, JSON.stringify(log)); return true; } catch { return false; } };

// Counts one bad ending of this page. True while another try is reasonable.
export function mayRetry(store = sessionStorage, now = Date.now()) {
  const log = readLog(store), bad = [...(log.bad || []).filter(t => now - t < SHORTLY), now];
  return writeLog(store, { ...log, bad }) && bad.length < OFTEN;
}
// A browser short of memory closes a page without a word and loads it again. True when that happened so often in play
// that the normal game is the better choice.
export function keepsClosing(store = sessionStorage, now = Date.now()) {
  const { open, hidden } = readLog(store);
  return !!open && !hidden && !mayRetry(store, now);
}
export function noteOpen(open, hidden, store = sessionStorage) { writeLog(store, { ...readLog(store), open, hidden }); }

export function remember(reason, store = localStorage, now = Date.now()) {
  try { store.setItem(FAILED, JSON.stringify({ reason, until: now + DAY })); } catch {}
}
export function failedLately(store = localStorage, now = Date.now()) {
  try { const f = JSON.parse(store.getItem(FAILED)); return f && now < f.until && f.until <= now + 7 * DAY ? f.reason : ''; } catch { return ''; }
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
const keepPlace = extra => {
  const place = placeOf(globalThis.__game);
  if (place) try { sessionStorage.setItem(BACK, JSON.stringify({ ...place, ...extra })); } catch {}
  return !!place;
};
export function leave(reason, inPlay = false) {
  if (left || !guarded()) return false;
  left = true;
  try { sessionStorage.setItem(WHY, reason); } catch {}
  console.warn('[webgpu] back to the WebGL renderer: ' + reason);
  // Also when it never started, so that the next visit does not open two pages.
  remember(reason);
  // Before play there is no place yet. A page on its way back to one (index.html) hands that on.
  if (!(inPlay && keepPlace())) try {
    if (globalThis.__koopResume) sessionStorage.setItem('koop.resume', JSON.stringify(__koopResume));
    if (globalThis.__koopBack) sessionStorage.setItem(BACK, JSON.stringify({ ...__koopBack, why: '' }));
  } catch {}
  const q = new URLSearchParams(location.search);
  for (const k of ['tier', 'time']) q.delete(k);
  q.set('gl', 1); // where both renderers share one address, see scripts/webgpu-page.mjs
  globalThis.__koopGo?.();
  location.replace(classic() + '?' + q + location.hash);
  return true;
}
// Opens this page again at the same place, once somebody looks at it.
function reopen() {
  if (left) return;
  left = true;
  const go = () => {
    if (document.hidden) return;
    document.removeEventListener('visibilitychange', go);
    keepPlace({ again: true });
    globalThis.__koopGo?.();
    location.reload();
  };
  document.addEventListener('visibilitychange', go);
  go();
}
// In play no other page opens by itself, because loading from the start loses the player. The picture stays as it is and a card
// (index.html) offers to go on at the same place. Only a press there takes `go`. Before play, and in tests without the card, `go` runs.
const ask = go => { const offer = globalThis.__koopOffer; if (offer && placeOf(globalThis.__game)) offer(go); else go(); };
// Resolves when the renderer may start. While the page is being left it never does, so nothing starts twice.
export async function mayStart() {
  if (!guarded()) return;
  // Naming a tier in the address asks for this renderer, whatever happened before.
  const reason = !new URLSearchParams(location.search).has('tier') && failedLately() || await unfit();
  if (reason && leave(reason)) await new Promise(() => {});
  if (keepsClosing() && leave('closed by the browser', true)) await new Promise(() => {});
  const note = () => noteOpen(true, document.hidden);
  note();
  addEventListener('visibilitychange', note); addEventListener('pageshow', note);
  addEventListener('pagehide', () => noteOpen(false, false));
}
// Runs the start itself. The graphics card may still refuse or stay silent after it said yes. Whole seconds are counted, so a
// script that blocks the page for long counts as one.
export async function begin(start, patience = PATIENCE) {
  if (!guarded()) return start();
  let timer, seconds = 0;
  const late = new Promise((_, no) => { timer = setInterval(() => { if (++seconds * 1000 >= patience) no(Error('late')); }, 1000); });
  try { return await Promise.race([start(), late]); }
  catch (e) {
    console.error('[webgpu] start', e);
    if (!leave('start ' + String(e?.message || e).slice(0, 80)) && !left) throw e;
    await new Promise(() => {});
  } finally { clearInterval(timer); }
}
// The graphics card refused memory. The game goes on one quality step lower. True when the page has to be left after all: nothing
// lower is left, memory runs out again within a minute, or the refused part keeps breaking the picture.
// lower() takes the step and tells the player, and is false when there is none.
const BURST = 2000, AGAIN = 60e3, BROKEN = 3000; // ms: refusals that belong together, a second shortage, errors without a pause
export function easing(lower, now = () => performance.now()) {
  let eased = -Infinity, from = 0, last = -Infinity;
  return type => {
    const t = now();
    if (type === 'GPUOutOfMemoryError') {
      if (t - eased < BURST) return false;
      if (t - eased < AGAIN || !lower()) return true;
      eased = t; last = -Infinity;
      return false;
    }
    if (t - eased > AGAIN) return false;
    if (t - last > 1000) from = t;
    last = t;
    return t - from > BROKEN;
  };
}
const STEPS = ['cinematic', 'high', 'med', 'low'];
function lowerQuality() {
  const G = globalThis.__game, env = G?.env, at = STEPS.indexOf(env?.quality === 'ultra' ? 'cinematic' : env?.quality);
  if (at < 0 || at === STEPS.length - 1 || !(G.worldFrames > 0)) return false;
  try { env.setQuality(STEPS[at + 1], true); } catch (e) { console.warn('[webgpu] quality', e); return false; }
  console.warn('[webgpu] short of graphics memory, quality ' + STEPS[at + 1]);
  G.toast?.('⚙️ 그래픽 메모리가 모자라 화질을 한 단계 낮췄습니다', true);
  return true;
}
// After the start: Three may have fallen back by itself, and the device can still go away.
export function watch(renderer) {
  if (!guarded()) return;
  if (!renderer.backend.isWebGPUBackend) { leave('no device'); return; }
  const { onDeviceLost, onError } = renderer;
  // The news of a loss in the background may only arrive after the return.
  let seen = document.hidden ? Infinity : -Infinity;
  document.addEventListener('visibilitychange', () => { seen = document.hidden ? Infinity : performance.now(); });
  renderer.onDeviceLost = info => {
    onDeviceLost.call(renderer, info);
    if (performance.now() - seen < 5000 && mayRetry()) ask(reopen);
    else ask(() => leave('lost ' + (info.message || '').slice(0, 80), true));
  };
  const over = easing(lowerQuality);
  renderer.onError = info => { onError.call(renderer, info); if (over(info.type)) ask(() => leave('memory', true)); };
}
