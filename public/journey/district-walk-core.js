import { walkRows, walkProvinceHints } from './district-walk-data.js';
import { SCENE_BASE, readWalkSite, signature, walkId, visitedCity } from './district-walk-sites.js';
import { types } from './heritage-directory-core.js';
import { incompatible, readWalkPack } from './district-walk-pack.js';
import { loopLen, REACH_M } from './tour-core.js';

// Use the same arrival boundary as tour.step, without loading adjacent packs.
export function nearbyWalkProvince(position) {
  let best = REACH_M, province;
  for (const [x, z, code] of walkProvinceHints()) {
    const distance = Math.hypot(position.x - x, position.z - z);
    if (distance < best) { best = distance; province = code; }
  }
  return province;
}

// Photo-only walks need no request. Mixed routes include the selected photos.
export async function loadWalks(rows, cities, toXZ, { signal, fetchData = fetch } = {}) {
  if (signal?.aborted || !rows.length) return [];
  const province = rows[0][0].split(' ')[0];
  const needsPack = rows.some(row => row.some((r, i) => i >= 2 && r % 3 !== 2));
  let packs;
  if (needsPack) {
    packs = await readWalkPack(province, fetchData, signal);
    if (signal?.aborted) return [];
  } else {
    const album = rows.some(row => row.some((r, i) => i >= 2 && r < SCENE_BASE * 3));
    // Every current photo-only route uses local scenes. A future album-only
    // route can still resolve without downloading a province pack.
    const photos = album && (await import('./photo-data.js')).regionalPhotoRows();
    if (signal?.aborted) return [];
    packs = { photos };
  }
  return rows.map(([id, expected, ...refs]) => {
    const city = cities.find(c => c.id === id);
    if (!city || !id.startsWith(province + ' ') || refs.length < 2 || refs.length > 3) return incompatible();
    const stops = refs.map(ref => {
      const site = readWalkSite(id, ref, packs);
      if (!site?.name || (site.kind === 'h' && !Object.hasOwn(types, site.type)) ||
          !Number.isFinite(site.lat) || !Number.isFinite(site.lon) ||
          site.lat < 33 || site.lat > 39 || site.lon < 124 || site.lon > 132) return incompatible();
      const [x, z] = toXZ(site.lat, site.lon);
      if (!Number.isFinite(x + z)) return incompatible();
      return { ...site, x, z };
    });
    if (signature(stops) !== expected || new Set(stops.map(s => s.name)).size !== stops.length) return incompatible();
    return { id: walkId(id), district: id, city: city.name, stops, len: loopLen(stops) };
  });
}

// A stalled response (including its body) must release the directory's
// retry action. On restore, reject rather than returning a missing walk:
// the tour core keeps the player's pending progress on network failure.
async function requestWalks(load, rows, cities, toXZ, options = {}) {
  const { signal } = options;
  if (signal?.aborted) return [];
  const controller = new AbortController();
  let timer, cancel;
  const deadline = new Promise((resolve, reject) => {
    cancel = () => {
      resolve([]);
      controller.abort();
    };
    signal?.addEventListener('abort', cancel, { once: true });
    timer = setTimeout(() => {
      reject(Error('Walk data timeout'));
      controller.abort();
    }, 15000);
  });
  try {
    const result = load(rows, cities, toXZ, { ...options, signal: controller.signal });
    return await Promise.race([deadline, result]);
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

export async function resolveWalk(id, cities, toXZ, options) {
  const row = walkRows().find(r => walkId(r[0]) === id);
  if (!row) return null;
  const [walk] = await requestWalks(loadWalks, [row], cities, toXZ, options);
  return walk;
}

export function walkState(id, saved) {
  const key = walkId(id);
  if (Object.hasOwn(saved.done, key)) return 'done';
  if (!visitedCity(id, saved.done)) return 'locked';
  if (saved.active?.id === key) return 'active';
  return saved.paused?.[key]?.length ? 'paused' : 'ready';
}

// Navigate to the first unvisited stop after the most recent one. A stop
// removed by a subsequent bake is not transferred to another index.
export function nextWalkStop(walk, names) {
  const { stops } = walk;
  const indices = names.map(name => stops.findIndex(s => s.name === name)).filter(i => i >= 0);
  for (let n = 1; n <= stops.length; n++) {
    const i = ((indices.at(-1) ?? -1) + n) % stops.length;
    if (!indices.includes(i)) return stops[i];
  }
  return stops[0];
}

// A province or close action invalidates the previous request even if the
// fetch implementation ignores abort. Never retain its parsed catalogues.
export function walkLoader(parent, load = loadWalks) {
  let current;
  parent.addEventListener('abort', () => current?.abort(), { once: true });
  return async (rows, cities, toXZ, publish, failed) => {
    if (parent.aborted) return;
    current?.abort();
    const request = current = new AbortController();
    try {
      const result = await requestWalks(load, rows, cities, toXZ, { signal: request.signal });
      if (!request.signal.aborted) publish(result);
    } catch (error) {
      if (!request.signal.aborted) failed(error);
      request.abort();
    }
  };
}
