// Bus signs around a selected rail or coach stop. The national survey is
// tiled by its original coordinates. As in props-ext/korea-stops.js, include
// a small margin for the shelter's displacement onto the pavement.
export const RADIUS = 650, EXTENDED = 1500;
const TILE = 16000, MARGIN = 64, LIMIT = 12;
const gap = (v, cell) => Math.max(cell * TILE - v, v - (cell + 1) * TILE, 0);

function check(signal) {
  if (signal?.aborted) throw signal.reason ?? new DOMException('Canceled', 'AbortError');
}

async function read(url, signal) {
  check(signal);
  try {
    const response = await fetch(url, { signal });
    if (!response.ok) return null;
    check(signal);
    return await response.json();
  } catch {
    // An offline pack may have one side of a boundary. Still return the
    // available signs. Cancellation, unlike a missing tile, ends the visit.
    check(signal);
    return null;
  }
}

// Rank by unrounded distance. Stable geographic tie breaks prevent the
// order of two requests finishing from changing which signs are shown.
function compare(a, b) {
  return a.d2 - b.d2 || a.x - b.x || a.z - b.z || a.tx - b.tx || a.tz - b.tz ||
    (a.name < b.name ? -1 : a.name > b.name ? 1 : 0) ||
    (a.ref < b.ref ? -1 : a.ref > b.ref ? 1 : 0) ||
    (a.routes < b.routes ? -1 : a.routes > b.routes ? 1 : 0);
}

function collect(best, row, px, pz) {
  if (!Array.isArray(row)) return false;
  const [sx, sz, tx, tz, name, ref = '', routes = ''] = row;
  if (!Number.isSafeInteger(sx) || !Number.isSafeInteger(sz) ||
      !Number.isFinite(tx) || !Number.isFinite(tz) || !(tx || tz) ||
      typeof name !== 'string' || typeof ref !== 'string' || typeof routes !== 'string') return false;
  const x = sx / 10, z = sz / 10, d2 = (x - px) ** 2 + (z - pz) ** 2;
  if (d2 > EXTENDED ** 2 || (best.length === LIMIT && d2 > best[LIMIT - 1].d2)) return true;
  // Exact repeats alone are duplicates. Opposite directions can have
  // identical coordinates and labels. Leading zeroes in IDs are meaningful.
  const candidate = { x, z, tx, tz, d2, name, ref, routes };
  let i = best.length;
  while (i && compare(candidate, best[i - 1]) < 0) i--;
  if (i === LIMIT || (i && compare(candidate, best[i - 1]) === 0)) return true;
  best.splice(i, 0, candidate);
  if (best.length > LIMIT) best.pop();
  return true;
}

export async function nearby({ x, z }, signal) {
  check(signal);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return { stops: [], partial: true };
  const index = await read(new URL('../../data/korea-bus-stops.json', import.meta.url), signal);
  check(signal);
  if (!Array.isArray(index?.k)) return { stops: [], partial: true };
  const keys = new Set(), best = [];
  let outer;
  let partial = false;
  for (let i = 0; i < index.k.length; i += 2) {
    const gx = index.k[i], gz = index.k[i + 1];
    if (!Number.isSafeInteger(gx) || !Number.isSafeInteger(gz)) {
      partial = true;
      continue;
    }
    const dx = gap(x, gx), dz = gap(z, gz), d2 = dx ** 2 + dz ** 2;
    if (d2 <= (RADIUS + MARGIN) ** 2) keys.add(gx + '_' + gz);
    else if (d2 <= (EXTENDED + MARGIN) ** 2) {
      // Lower bound for any sign, even one displaced toward us on both axes.
      outer ??= new Map();
      outer.set(gx + '_' + gz, Math.max(0, dx - MARGIN) ** 2 + Math.max(0, dz - MARGIN) ** 2);
    }
  }
  // At most four 16 km cells can intersect this disk. Process each as it
  // arrives and retain no tile, response or national list between visits.
  async function load(key) {
    const rows = await read(new URL('../../korea/bs_' + key + '.json', import.meta.url), signal);
    check(signal);
    if (!Array.isArray(rows)) { partial = true; return; }
    for (const row of rows) if (!collect(best, row, x, z)) partial = true;
  }
  // Retain the closest signs from the first pass, including those just
  // outside the usual radius. Only visit new cells for an empty result.
  await Promise.all([...keys].map(load));
  check(signal);
  const extended = !best.length || best[0].d2 > RADIUS ** 2;
  if (extended && outer) {
    // A tie can still displace the last sign through the geographic tie break.
    if (best.length === LIMIT) {
      for (const [key, min2] of outer) if (min2 > best[LIMIT - 1].d2) outer.delete(key);
    }
    await Promise.all([...outer.keys()].map(load));
    check(signal);
  }
  const visible = extended ? best : best.filter(sign => sign.d2 <= RADIUS ** 2);
  const stops = visible.map(({ name, x, z, d2, ref, routes }) =>
    ({ name, x, z, meters: Math.round(Math.sqrt(d2)), ref, routes }));
  return extended ? { stops, partial, extended } : { stops, partial };
}
