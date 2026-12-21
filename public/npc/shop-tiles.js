// Both the schedule and autonomous decisions ask for shops outside the
// sign radius. An empty array is a completed lookup. A missing result can
// mean the map or an individual shop file is temporarily unavailable.
export function shopTiles(g, limit) {
  const cache = new Map();
  return (tx, tz) => {
    const key = tx + ',' + tz;
    const previous = cache.get(key);
    if (previous && (!previous.retry || performance.now() < previous.retry)) return previous;
    // Only the initial read makes a schedule wait. A background retry
    // should not block a reachable alternative on the next street.
    const tile = { rows: previous ? [] : null };
    if (previous) cache.delete(key);
    cache.set(key, tile);
    if (cache.size > limit) cache.delete(cache.keys().next().value);
    const settle = rows => {
      // Complete this object in place. A late read cannot reinsert an
      // evicted tile or replace a fresh request for the same coordinates.
      if (Array.isArray(rows)) tile.rows = rows;
      else {
        tile.rows = [];
        tile.delay = Math.min(60000, (previous?.delay || 1500) * 2);
        tile.retry = performance.now() + tile.delay;
      }
    };
    try { Promise.resolve(g.streamer?.shopsAt?.(tx, tz)).then(settle, () => settle(null)); }
    catch { settle(null); }
    return tile;
  };
}
