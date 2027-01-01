// Scene-local hospital list for ambulance dispatch and pilot shifts.
// A failed lookup leaves the road service available. Check the simulation
// clock only on demand, without a background timer after the shift ends.
function parse(data) {
  if (!Array.isArray(data?.heli) || !data.heli.length) throw Error('Missing hospital pads');
  const names = new Set();
  return data.heli.map(([name, x, z, kind, all, ex, ez, grade]) => {
    if (typeof name !== 'string' || !name.trim() || names.has(name) ||
        ![x, z, ex, ez].every(Number.isFinite) || ![1, 2].includes(grade) ||
        !['doctor', '119'].includes(kind) || ![0, 1].includes(all)) {
      throw Error('Invalid hospital pad');
    }
    names.add(name);
    return { name, x, z, kind, all: !!all, hospital:{ kind:'hospital', name, x:ex, z:ez, grade } };
  });
}

export function airBases(c, now) {
  let rows = null, pending = null, disposed = false;
  let started = 0, after = 0, delay = 5;
  async function read(request) {
    try {
      const file = 'data/bases/heli.json';
      const url = c.asset ? c.asset(file) : new URL(file, document.baseURI);
      const response = await fetch(url, {signal:request.signal});
      if (request !== pending) return;
      if (response.ok === false || response.status === 206) throw Error('Hospital list unavailable');
      const data = await response.json();
      if (request === pending) rows = parse(data);
    } catch {
      if (request === pending) {
        after = now() + delay;
        delay = Math.min(delay * 2, 120);
      }
    } finally {
      if (request === pending) pending = null;
    }
  }
  function load() {
    if (disposed || rows || now() < after) return;
    if (pending) {
      if (now() - started < 30) return;
      pending.abort();
    }
    started = now();
    pending = new AbortController();
    read(pending);
  }
  function dispose() {
    disposed = true;
    pending?.abort();
    pending = rows = null;
  }
  return { load, dispose, get rows() { return rows; }, get failed() { return !pending && !rows; } };
}
