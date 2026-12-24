// Files of the people, fetched with patience: a phone in a lift or a server that hiccups must not cost anybody their clothes.
// What still fails is a PackError; whoever asked for the file asks again later (switch.js, trouble). Runs in the page and in the worker.
const wait = ms => new Promise(ok => setTimeout(ok, ms));
const online = () => new Promise(ok => { const t = setTimeout(ok, 5000); globalThis.addEventListener?.('online', () => { clearTimeout(t); ok(); }, { once: true }); });

export async function get(url, as = 'arrayBuffer', { tries = 4, pause = 700, limit = 45e3, fetcher = globalThis.fetch } = {}) {
  for (let n = 1; ; n++) {
    let why;
    try {
      // a second look skips the cache, in case it is the cached copy that is broken
      const r = await fetcher(url, { signal: AbortSignal.timeout(limit), ...(n > 1 && { cache: 'reload' }) });
      if (r.ok) return await r[as]();
      why = r.status;
    } catch (e) { why = e?.message || e; }
    if (globalThis.navigator?.onLine === false) { n--; await online(); continue; }
    const gone = why === 404 || why === 403 || why === 410;
    if (n >= (gone ? 2 : tries)) { const e = new Error(`PackError ${String(url).split('/').pop()} ${why}`); e.name = 'PackError'; throw e; }
    await wait(pause * 2 ** (n - 1));
  }
}
