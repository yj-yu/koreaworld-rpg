// A drawn picture leaves main memory once the graphics card has its copy: a 2048x2048 canvas takes 16 MB, its packed file far less.
// If three asks for the picture again (lost graphics context, a changed texture setting), the canvas is filled again
// from the file and sent on a following frame. The pixels are the same, so nothing on screen changes.
// Only for canvases that are drawn once. Code that draws again must redraw everything and call redraw(texture) first.
// paint: draws the whole picture again on the emptied canvas. Then no file is made and the canvas is back at once.
// Loaded on first use from the page's lib/ folder, outside the game bundle (src/streamer.js imports this file; the bundle is at its limit).
let stripsP = null;
const strips = () => (stripsP ||= import(/* @vite-ignore */ typeof document !== 'undefined' && !/\/public\/lib\//.test(import.meta.url) ? new URL('lib/strip-upload.js', document.baseURI).href : new URL('./strip-upload.js', import.meta.url).href));
const controls = new WeakMap();
let packing = false; // one picture at a time

// Reading a GPU-backed canvas into a PNG can stall the main thread even with a toBlob callback.
// Hand the snapshot to a worker instead. packing keeps only one bitmap in flight.
// Chrome can stall the main thread while tearing down an idle worker.
// Release it off screen, after the current snapshot has a reply.
const retry = Symbol();
let encoder;
function release() {
  if (encoder && !encoder.onmessage && globalThis.document?.hidden) {
    encoder.terminate();
    encoder = null;
  }
}
globalThis.document?.addEventListener?.('visibilitychange', release);
async function snapshot(canvas, tried, current) {
  if (encoder !== false && typeof Worker === 'function' && typeof OffscreenCanvas === 'function' && typeof createImageBitmap === 'function') {
    let picture, timer, late = false;
    try {
      picture = await createImageBitmap(canvas);
      const worker = encoder ||= new Worker(new URL('./canvas-encode.js', import.meta.url), { type: 'module' });
      const file = await new Promise((resolve, reject) => {
        timer = setTimeout(() => { late = true; reject(); }, 10000);
        worker.onmessage = e => resolve(e.data);
        worker.onmessageerror = worker.onerror = e => { e.preventDefault(); reject(); };
        worker.postMessage(picture, [picture]);
      });
      if (file) {
        worker.onmessage = worker.onerror = worker.onmessageerror = null;
        release();
        return file;
      }
    } catch { /* keep the original canvas available for toBlob */ }
    finally { clearTimeout(timer); picture?.close(); }
    encoder?.terminate();
    // One slow GPU readback must not put every later sign on the main thread.
    // Give other pictures a turn, then retry this one once on a fresh worker.
    encoder = late ? null : false;
    if (late && !tried) return retry;
  }
  if (!current()) return null;
  return new Promise(resolve => canvas.toBlob(resolve)).catch(() => null);
}

export function restCanvas(texture, { paint = null, after = 5000, renderer = () => globalThis.__game?.renderer } = {}) {
  const canvas = texture?.image, source = texture?.source;
  if (!canvas?.toBlob || !source || controls.has(texture)) return texture;
  const size = { width: canvas.width, height: canvas.height, complete: false }; // three waits for a picture that is not complete
  let file = null, tried = false, resting = false, waking = false, sending = false, banded = false, turn = 0, last = performance.now(), timer = 0, gone = false;
  const arm = (ms = after) => { if (!timer && !gone) timer = setTimeout(rest, ms); };
  const sleep = () => { resting = true; canvas.width = canvas.height = 1; };
  const open = () => { canvas.width = size.width; canvas.height = size.height; resting = false; last = performance.now(); };
  async function wake() {
    if (waking) return;
    waking = true;
    const mine = turn;
    try {
      const picture = await createImageBitmap(file);
      if (mine === turn && resting) { open(); canvas.getContext('2d').drawImage(picture, 0, 0); arm(); }
      picture.close();
    } catch { /* asked again on the next frame */ }
    waking = false;
  }
  function rest() {
    timer = 0;
    const r = renderer(), wait = last + after - performance.now();
    if (resting || gone) return;
    if (wait > 0) return arm(wait + 20);
    if (!r?.initTexture || packing || sending || r.getContext?.()?.isContextLost?.()) return arm(packing || sending ? 200 : after);
    // Not on the card yet (never drawn, or drawn again): the picture goes up in bands over a few frames, then this comes back.
    // Whole, a 2048 x 1024 sign atlas held a phone frame for 15 ms. If bands do not work here, the next turn sends it whole as before.
    if (!banded) {
      banded = sending = true;
      strips().then(m => m.onCard(r, texture) || m.sendInStrips(texture, { renderer: r }), () => {}).then(() => { sending = false; if (!gone) arm(0); });
      return;
    }
    banded = false;
    try { r.initTexture(texture); } catch { return arm(); } // nothing to do when the card has it already
    if (file) return sleep();
    if (paint) { packing = true; setTimeout(() => { packing = false; }, 30); return sleep(); } // one upload at a time here too
    const mine = turn;
    packing = true;
    const current = () => mine === turn && !gone;
    snapshot(canvas, tried, current).then(b => {
      packing = false;
      if (!current()) return arm();
      if (b === retry) { tried = true; return arm(); }
      if (b) { file = b; sleep(); }
    });
  }
  Object.defineProperty(source, 'data', { configurable: true, get() {
    if (resting && paint) { open(); paint(); arm(); }
    if (resting) { wake(); return size; }
    last = performance.now();
    return canvas;
  }, set() {} });
  controls.set(texture, () => { turn++; file = null; tried = false; if (resting) open(); last = performance.now(); arm(); });
  texture.addEventListener('dispose', () => { gone = true; clearTimeout(timer); });
  arm();
  return texture;
}

export const redraw = texture => controls.get(texture)?.();
