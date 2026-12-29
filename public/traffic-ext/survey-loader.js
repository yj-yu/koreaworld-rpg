// Shared by the two regional street surveys. While the index is in flight the
// existing LRU is the entire queue, even if many different places are visited.
export function surveyLoader(tiles, get, decode) {
  let index, pending = false;

  async function fetchTile(id, entry) {
    entry.started = true;
    try {
      // An unlisted tile is a valid empty result.
      if (!index.has(id)) return;
      const buffer = await get(id + '.bin');
      if (tiles.get(id) === entry) entry.data = decode(id, buffer);
    } catch {
      entry.failed = true;
    } finally {
      entry.settled = true;
    }
  }

  async function drain() {
    try {
      if (!index) {
        const list = await get('index.json');
        if (Array.isArray(list?.tiles)) index = new Set(list.tiles);
      }
    } catch {
      // Mark only the current waiters as retryable below.
    }
    pending = false;
    for (const [id, entry] of tiles) {
      if (entry.started || entry.settled) continue;
      if (index) fetchTile(id, entry);
      else entry.failed = entry.settled = true;
    }
  }

  return (id, t, retry) => {
    const entry = { t, retry, data: null, settled: false };
    tiles.set(id, entry);
    if (!pending) {
      pending = true;
      // Let ready() finish eviction before issuing any request.
      Promise.resolve().then(drain);
    }
    return entry;
  };
}
