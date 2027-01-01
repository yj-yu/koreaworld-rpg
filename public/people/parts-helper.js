// The worker that builds people keeps 40 to 54 MB of clothes and motion between jobs. A phone closes hidden pages that hold
// much memory, so the worker leaves once the page is hidden and its last answer is in. The next question brings it back.
// It stays while the page is seen: ending a worker can hold up a frame in Chrome (see pictures.js).
export function createHelper({ worker, start, failed = () => {}, page = globalThis.document }) {
  const asked = new Map(); let w = null, ready = null, count = 0, gone = false;
  const leave = () => { if (w) { w.onmessage = w.onerror = null; w.terminate(); } w = ready = null; };
  const rest = () => { if (page?.hidden && !asked.size) leave(); };
  const lose = error => { const all = [...asked.values()]; asked.clear(); leave(); for (const a of all) a.no(error); };
  const send = m => new Promise((ok, no) => { const id = ++count; asked.set(id, { ok, no }); try { w.postMessage({ ...m, id }); } catch (e) { asked.delete(id); no(e); } });
  // The worker takes questions only after its start is answered, so everything asked before waits for that.
  function open() {
    if (gone) return Promise.reject(new Error('people: the helper is closed'));
    if (ready) return ready;
    try { w = worker(); } catch (e) { return Promise.reject(e); }
    w.onmessage = ({ data }) => { const a = asked.get(data.id); asked.delete(data.id); if (data.error) a?.no(new Error(data.error)); else a?.ok(data.out); queueMicrotask(() => queueMicrotask(rest)); };
    w.onerror = e => { const x = new Error('PackError worker ' + (e.message || '')); lose(x); failed(x); };
    const mine = ready = send(start); mine.catch(() => { if (ready === mine) leave(); });
    return mine;
  }
  page?.addEventListener?.('visibilitychange', rest);
  return {
    start: open,
    ask: async m => { await open(); return w ? send(m) : Promise.reject(new Error('people: the helper left')); },
    get open() { return !!w; },
    dispose() { gone = true; page?.removeEventListener?.('visibilitychange', rest); lose(new Error('people: the helper is closed')); },
  };
}
