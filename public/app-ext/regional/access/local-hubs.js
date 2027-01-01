import { checkAbort } from '../abort.js';
import { read, readBytes } from '../lookup.js';
import { copyStop } from './plan.js';
import { directory } from './local-search.js';
import { transferPlanner } from './local-cells.js';
import { findTransfer } from './local-transfer.js';

export const LIMIT = 49152, PAGES = 96, CENTRES = 12;
// The world fits within 128 north-south cells. Hash the origin alone so
// any search, including one across operator boundaries, needs one page.
export function cell(x, z) {
  if (!Number.isFinite(x) || Math.abs(x) > 450000 || !Number.isFinite(z) || Math.abs(z) > 510000) {
    throw Error('Invalid bus search location');
  }
  return Math.floor(x / 8000) * 128 + Math.floor(z / 8000);
}
export const pageFor = id => ((id * 31 + Math.floor(id / 128)) % PAGES + PAGES) % PAGES;

// A lookup owns its own cache. Keep bounded response bytes, never a
// collection of decoded route tables or references from a previous trip.
const exhausted = Symbol('tile limit'), unavailable = Symbol('missing tile');
function tileReader(signal) {
  const cache = new Map();
  let remaining = 384 * 1024, requests = 0, missing;
  const decoder = new TextDecoder();
  return async url => {
    checkAbort(signal);
    const key = String(url);
    if (key === missing) throw unavailable;
    let bytes = cache.get(key);
    if (!bytes) {
      if (++requests > 12) throw exhausted;
      try {
        bytes = await readBytes(url, signal, 163840);
      } catch (error) {
        // A failed tile may belong only to this centre. Skip every centre
        // that needs it. Stop on a second failure instead of probing an outage.
        checkAbort(signal);
        if (missing !== undefined || error?.name === 'AbortError') throw error;
        missing = key;
        throw unavailable;
      }
      checkAbort(signal);
      if (bytes.length <= remaining) {
        cache.set(key, bytes.buffer.byteLength === bytes.length ? bytes : bytes.slice());
        remaining -= bytes.length;
      }
    }
    return JSON.parse(decoder.decode(bytes));
  };
}

function centres(page, origin, target) {
  if (page.v !== 2 || !page.cells || typeof page.cells !== 'object' || Array.isArray(page.cells)) {
    throw Error('Invalid hub page');
  }
  const entry = page.cells[origin];
  if (entry === undefined) return [];
  if (!Array.isArray(entry) || entry.length !== 2) throw Error('Invalid hub list');
  const [points, groups] = entry;
  if (!Array.isArray(points) || points.length % 2 || !Array.isArray(groups)) throw Error('Invalid hub data');
  for (const group of groups) {
    if (!Array.isArray(group) || group.length !== 2 || !Array.isArray(group[0])) throw Error('Invalid destinations');
    if (!group[0].includes(target)) continue;
    const ids = group[1];
    if (!Array.isArray(ids) || !ids.length || ids.length > CENTRES) throw Error('Invalid hub count');
    return ids.map(id => {
      if (!Number.isSafeInteger(id) || id < 0 || id >= points.length / 2) throw Error('Invalid hub index');
      const x = points[id * 2], z = points[id * 2 + 1];
      if (!Number.isInteger(x) || !Number.isInteger(z)) throw Error('Invalid hub point');
      cell(x, z);
      return ['환승 후보지', '', 'p', x, z];
    });
  }
  return [];
}

// A stop across a cell boundary can be reachable on foot even when
// the two endpoint cells have no shared hub. Extra hints belong to
// exact directed endpoint pairs, never to the surrounding cell.
function stationCentre(page, start, end) {
  const rows = page.stationLinks;
  if (rows === undefined) return;
  if (!Array.isArray(rows) || rows.length % 6) throw Error('Invalid station hints');
  for (let i = 0; i < rows.length; i += 6) {
    if (rows[i] !== start[3] || rows[i + 1] !== start[4] ||
        rows[i + 2] !== end[3] || rows[i + 3] !== end[4]) continue;
    const x = rows[i + 4], z = rows[i + 5];
    if (!Number.isInteger(x) || !Number.isInteger(z)) throw Error('Invalid station hub');
    cell(x, z);
    return ['환승 후보지', '', 'p', x, z];
  }
}

export async function automatic(a, b, context) {
  const { signal, assetUrl } = context;
  checkAbort(signal);
  const start = copyStop(a), end = copyStop(b);
  const origin = cell(start[3], start[4]), target = cell(end[3], end[4]);
  const file = 'korea/bus-hubs/' + pageFor(origin) + '.json';
  const url = assetUrl ? assetUrl(file) : new URL('../../../' + file, import.meta.url);
  const page = await read(url, signal, LIMIT);
  checkAbort(signal);
  const candidates = centres(page, origin, target);
  const station = stationCentre(page, start, end);
  if (station) {
    if (candidates.length === CENTRES) candidates.pop();
    candidates.unshift(station);
  }
  if (!candidates.length) return { pairs: [], partial: true };
  if (candidates.length === 1) return findTransfer(start, candidates[0], end, context);
  const grid = await read(directory, signal, 24576);
  checkAbort(signal);
  const plan = transferPlanner(grid, start, end);
  const search = { ...context, readTile: tileReader(signal) };
  let incomplete = false;
  for (const centre of candidates) {
    try {
      const result = await findTransfer(start, centre, end, search, plan);
      checkAbort(signal);
      if (result.pairs.length) return incomplete ? { ...result, partial: true } : result;
    } catch (error) {
      checkAbort(signal);
      if (error === unavailable) { incomplete = true; continue; }
      if (error !== exhausted) throw error;
      break;
    }
  }
  // Preserve the retry action when no complete connection was verified.
  if (incomplete) throw Error('Incomplete regional bus search');
  return { pairs: [], partial: true };
}
