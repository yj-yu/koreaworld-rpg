// The page's side of public/sw.js: starts it once play has begun and tells it which files this visit has loaded.
// ?sw=0 deletes the copies and switches it off on this device, ?sw=1 switches it on again. On localhost it runs only with ?sw=1.
const OFF = 'koop.sw.off', TRY = 'koop.sw.try';
const LOCAL = /^(?:localhost|127\.|10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|\[|.*\.local(?:host)?$)/;

export function allowed(W = globalThis) {
  const q = new URLSearchParams(W.location.search).get('sw');
  if (!W.navigator.serviceWorker || !W.caches || W.location.protocol !== 'https:' && !LOCAL.test(W.location.hostname)) return false;
  if (q === '0' || W.__koopApp) return false; // the apps keep the files themselves
  try { if (+W.localStorage.getItem(OFF) > Date.now()) return false; } catch { return false; }
  return q === '1' || !LOCAL.test(W.location.hostname);
}

// Addresses not told yet. Those without a key are left out by the worker.
export const fresh = (entries, base, told) => {
  const out = [];
  for (const { name } of entries) if (name.startsWith(base) && /[?/-]/.test(name) && !told.has(name)) { told.add(name); out.push(name); }
  return out;
};

export async function start(W = globalThis) {
  try { W.localStorage.removeItem(TRY); } catch {} // the page has reached play, see the first script of the page
  if (!allowed(W)) return;
  const base = new URL('./', W.document.baseURI).href, told = new Set();
  await W.navigator.serviceWorker.register(base + 'sw.js', { scope: base });
  const { active } = await W.navigator.serviceWorker.ready;
  const room = W.matchMedia('(pointer: coarse)').matches ? 120e6 : 300e6;
  const tell = () => { const files = fresh(W.performance.getEntriesByType('resource'), base, told); if (files.length) active.postMessage({ files, room }); };
  tell(); setInterval(tell, 12e4);
  W.document.addEventListener('visibilitychange', () => { if (W.document.hidden) tell(); });
}
