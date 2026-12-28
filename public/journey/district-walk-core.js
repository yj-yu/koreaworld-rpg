import { walkRows, walkProvinceHints } from './district-walk-data.js';
import { SCENE_BASE, readWalkSite, signature, walkId, visitedCity } from './district-walk-sites.js';
import { provinces, types } from './heritage-directory-core.js';
import { treeProvinces } from './tree-directory-core.js';
import { regionalPhotoRows } from './photo-data.js';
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

function incompatible() {
  globalThis.dispatchEvent?.(new Event('koop:skew'));
  throw Error('Unexpected walk catalogue');
}

async function readPack(sources, province, fetchData, signal) {
  const [, , url] = sources.find(s => s[0] === province) || [];
  if (!url) return incompatible();
  const response = await fetchData(url, { signal });
  if (signal?.aborted) return;
  if (!response.ok) throw Error('Walk data ' + response.status);
  const data = await response.json();
  // A previous province must not trigger a catalogue refresh after a switch.
  if (signal?.aborted) return;
  if (data?.province !== province || data.v !== 1 || !Array.isArray(data.rows) ||
      !data.rows.length || data.rows.length > 2000) return incompatible();
  return data.rows;
}

// Only unpack the province being viewed. Single-route recovery requests no
// catalogue if the selected stops do not reference it.
export async function loadWalks(rows, cities, toXZ, { signal, fetchData = fetch } = {}) {
  if (signal?.aborted || !rows.length) return [];
  const province = rows[0][0].split(' ')[0];
  const needs = source => rows.some(row => row.some((r, i) => i >= 2 && r % 3 === source));
  const [trees, heritage] = await Promise.all([
    needs(0) && readPack(treeProvinces, province, fetchData, signal),
    needs(1) && readPack(provinces, province, fetchData, signal),
  ]);
  if (signal?.aborted) return [];
  const album = rows.some(row => row.some((r, i) => i >= 2 && r % 3 === 2 && r < SCENE_BASE * 3));
  const packs = { trees, heritage, photos: album && regionalPhotoRows() };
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

export async function resolveWalk(id, cities, toXZ, options) {
  const row = walkRows().find(r => walkId(r[0]) === id);
  if (!row) return null;
  const [walk] = await loadWalks([row], cities, toXZ, options);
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
      const result = await load(rows, cities, toXZ, { signal: request.signal });
      if (!request.signal.aborted) publish(result);
    } catch (error) {
      if (!request.signal.aborted) failed(error);
      request.abort();
    }
  };
}
