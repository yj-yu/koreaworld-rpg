// City files over a real phone network. A request that was open while the phone changed from wifi to mobile data may never
// answer and never fail. Eight of them fill every slot of the streamer and no more city arrives until the page is reloaded.
// Here silence ends a request, not its length: every piece that arrives starts the wait again, so slow lines still finish.
// One fresh try follows by itself after a short pause, which also paces the retries while there is no network at all.
const pause = (ms, signal) => new Promise((done, fail) => {
  const stop = () => { clearTimeout(t); fail(signal.reason); };
  const t = setTimeout(() => { signal?.removeEventListener('abort', stop); done(); }, ms);
  signal?.addEventListener('abort', stop, { once: true });
});

async function read(url, signal, quiet) {
  const ctrl = new AbortController(), stop = () => ctrl.abort(signal.reason);
  let timer = 0;
  // An own error, not AbortError: callers take that one for a request nobody needs any more.
  const wait = () => { clearTimeout(timer); timer = setTimeout(() => ctrl.abort(Error('no answer ' + url)), quiet); };
  signal?.throwIfAborted();
  signal?.addEventListener('abort', stop, { once: true });
  try {
    wait();
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw Object.assign(Error(url), { status: r.status });
    if (!r.body) return await r.arrayBuffer();
    const parts = [], reader = r.body.getReader(); let n = 0;
    for (;;) {
      wait();
      const { done, value } = await reader.read();
      if (done) break;
      parts.push(value); n += value.byteLength;
    }
    if (parts.length === 1 && parts[0].byteLength === parts[0].buffer.byteLength) return parts[0].buffer;
    const out = new Uint8Array(n); let at = 0;
    for (const p of parts) { out.set(p, at); at += p.byteLength; }
    return out.buffer;
  } finally { clearTimeout(timer); signal?.removeEventListener('abort', stop); }
}

export async function steadyBuffer(url, signal, { quiet = 10000, rest = 1200 } = {}) {
  try { return await read(url, signal, quiet); }
  catch (e) {
    // Not wanted any more, or the server has answered: a second request would say the same.
    if (signal?.aborted || (e.status && e.status < 500)) throw e;
  }
  await pause(rest, signal);
  return read(url, signal, quiet);
}
