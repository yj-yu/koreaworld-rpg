// Work the page can wait a few frames for (layouts, meshes, pixels) runs in one shared helper worker instead of the main thread.
//   const out = await aside(new URL('./roof-plan.js', import.meta.url), 'plan', [input], [input.pos.buffer]);
// The named function must be pure: plain data and typed arrays in, plain data and typed arrays out, no THREE, no page.
// Buffers in the last argument move to the worker without a copy and are empty here afterwards.
// The function may return give(value, [buffers]) so that its own buffers move back without a copy.
// Where the worker can't run (old browser, blocked, failed), the same function runs here, so callers need no second path.
// The worker leaves after 10 s without work and starts again when asked.
let worker = null, broken = typeof Worker !== 'function', count = 0, nap = 0;
const waiting = new Map(), REST = 1e4;

const load = new Map();
const here = (url, name, args) => {
  if (!load.has(url)) load.set(url, import(/* @vite-ignore */ url));
  return load.get(url).then(async m => { const r = await m[name](...args); return r?.__give ? r.value : r; });
};
function stop() {
  clearTimeout(nap);
  worker?.terminate();
  worker = null;
}
// The worker itself failed (not one job): whatever still waits runs here. A job whose buffers have moved can't run again.
function fail() {
  broken = true;
  stop();
  const all = [...waiting.values()];
  waiting.clear();
  for (const j of all) j.moved ? j.no(new Error('aside: worker lost')) : here(j.url, j.name, j.args).then(j.ok, j.no);
}
function start() {
  worker = new Worker(new URL('./aside-worker.js', import.meta.url), { type: 'module' });
  worker.onerror = e => { e.preventDefault?.(); fail(); };
  worker.onmessageerror = fail;
  worker.onmessage = ({ data: { i, value, error } }) => {
    const j = waiting.get(i);
    waiting.delete(i);
    if (!waiting.size) { clearTimeout(nap); nap = setTimeout(stop, REST); nap.unref?.(); }
    if (j) error == null ? j.ok(value) : j.no(new Error(error));
  };
}
export function aside(url, name, args = [], move = []) {
  url = String(url);
  if (broken) return here(url, name, args);
  try { if (!worker) start(); } catch { broken = true; return here(url, name, args); }
  clearTimeout(nap);
  return new Promise((ok, no) => {
    const i = ++count;
    waiting.set(i, { url, name, args, ok, no, moved: move.length > 0 });
    // Data that can't be copied is a mistake of the caller: report it, keep the worker.
    try { worker.postMessage({ i, url, name, args }, move); } catch (e) { waiting.delete(i); no(e); }
  });
}
export const give = (value, move) => ({ __give: true, value, move });
// The game's bundled files and modules outside it share this one worker.
globalThis.__koopAside ||= aside;
