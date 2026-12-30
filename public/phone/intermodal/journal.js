// The stop numbers belong to one edition of the timetable. A saved visit
// instead identifies the mode and the named physical site, even after sorting.
const KEY = 'koreaworld.intermodal.visits.v1';
const LIMIT = 64, WINDOW = 90 * 60000, RADIUS = 200;
const validTime = time => Number.isSafeInteger(time) && time >= 0 && time <= 8640000000000000;

export function journal({ stops, modes, walks }, storage) {
  // Accessing the localStorage property itself can throw in private webviews.
  if (storage === undefined) {
    try { storage = globalThis.localStorage; } catch { storage = null; }
  }
  const rail = id => id >= modes[1].base;
  const site = id => [rail(id) ? 'rail' : 'coach', ...stops[id]];
  let previous, visits = [];
  function restore(raw) {
    if (!raw || raw.length > 32768) return [];
    let rows;
    try { rows = JSON.parse(raw); } catch { return []; }
    if (!Array.isArray(rows)) return [];
    const out = [];
    for (const row of rows.slice(0, LIMIT)) {
      if (!Array.isArray(row) || row.length !== 5) continue;
      const [mode, name, x, z, when] = row;
      if (!validTime(when) || (mode !== 'coach' && mode !== 'rail')) continue;
      const id = stops.findIndex(([s, a, b], i) =>
        s === name && x === a && z === b && rail(i) === (mode === 'rail'));
      if (id >= 0) out.push({ id, when });
    }
    out.sort((a, b) => b.when - a.when);
    return out.filter(({ id, when }, i) =>
      !out.slice(0, i).some(e => e.id === id && e.when - when <= WINDOW));
  }
  function read() {
    const raw = storage.getItem(KEY);
    if (raw !== previous) {
      visits = restore(raw);
      previous = raw;
    }
    return visits;
  }
  function entries() {
    try { return read().map(({ id, when }) => ({ id, when })); }
    catch { return []; }
  }
  function visit(id, position, when) {
    if (!Number.isInteger(id) || !stops[id] || !validTime(when)) return 'unavailable';
    const [, x, z] = stops[id];
    if (!Number.isFinite(position?.x) || !Number.isFinite(position?.z) ||
        Math.hypot(position.x - x, position.z - z) > RADIUS) return 'far';
    try {
      const list = read();
      if (list.some(e => e.id === id && Math.abs(when - e.when) <= WINDOW)) return 'duplicate';
      const next = [{ id, when }, ...list].sort((a, b) => b.when - a.when).slice(0, LIMIT);
      if (!next.some(e => e.id === id && e.when === when)) return 'unavailable';
      const raw = JSON.stringify(next.map(e => [...site(e.id), e.when]));
      storage.setItem(KEY, raw);
      if (storage.getItem(KEY) !== raw) return 'unavailable';
      previous = raw;
      visits = next;
      return 'ok';
    } catch { return 'unavailable'; }
  }
  function stats() {
    const list = entries(), stations = new Set(), terminals = new Set();
    let changes = 0;
    for (const [i, { id, when }] of list.entries()) {
      (rail(id) ? stations : terminals).add(id);
      const before = list[i + 1];
      if (!before || when - before.when > WINDOW || rail(id) === rail(before.id)) continue;
      if (walks.some(([a, b]) => a === id && b === before.id || b === id && a === before.id)) changes++;
    }
    return { stations: stations.size, terminals: terminals.size, changes };
  }
  function clear() {
    try {
      storage.removeItem(KEY);
      return storage.getItem(KEY) == null;
    } catch { return false; }
  }
  return { entries, visit, stats, clear };
}
