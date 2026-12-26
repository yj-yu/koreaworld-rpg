// K.clear() must also release the last frame or timeout when this place stops stepping.
// Always settle the caller, even on exit. A landmark finishing early can wake the wait.
export function defer(signal, ms, end) {
  const frame = ms === 'frame';
  let id;
  function finish() {
    if (!end) return;
    const done = end; end = null;
    signal?.removeEventListener('abort', finish);
    if (id != null) { if (frame) cancelAnimationFrame(id); else clearTimeout(id); }
    done(!signal?.aborted);
  }
  if (signal?.aborted) finish();
  else {
    signal?.addEventListener('abort', finish, { once:true });
    id = frame ? requestAnimationFrame(finish) : setTimeout(finish, ms);
  }
  return finish;
}
export const pause = (signal, ms = 0) => new Promise(done => defer(signal, ms, done));
