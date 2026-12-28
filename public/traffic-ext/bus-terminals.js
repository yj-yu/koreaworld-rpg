// 전국 버스터미널 목록을 필요한 시도만 받아 고속버스 행선지에 붙인다.
// Each visit owns its index, province requests and delayed retries.
import { decode, provincesFor, tagPlaces } from './bus-terminals-core.js';

const BASE = '../data/bus-terminals/';
const read = (file, signal) => fetch(new URL(BASE + file, import.meta.url), { signal })
  .then(response => response.ok ? response.json() : null);

// Each attempt owns its signal and deadline through JSON decoding.
// The deadline also schedules recovery when a transport ignores abort.
const REQUEST_MS = 6000;
function load(get, file, parse, ready) {
  let current, timer, delay = 1000, closed = false;
  function retry() {
    current = null;
    timer = setTimeout(attempt, delay);
    timer?.unref?.();
    delay = Math.min(60000, delay * 4);
  }
  async function attempt() {
    if (closed) return;
    const job = current = new AbortController();
    timer = setTimeout(() => {
      if (job !== current) return;
      retry();
      job.abort();
    }, REQUEST_MS);
    timer?.unref?.();
    let value;
    try {
      const data = await get(file, job.signal);
      if (job === current && data) value = parse(data);
    } catch { /* Offline, truncated or incompatible responses can retry during this visit. */ }
    if (job !== current) return;
    clearTimeout(timer);
    if (value) ready(value);
    else retry();
  }
  attempt();
  return () => {
    closed = true;
    clearTimeout(timer);
    const job = current;
    current = null;
    job?.abort();
  };
}

function parseIndex(data) {
  if (Array.isArray(data.p) && data.p.length && data.p.every(row =>
    Array.isArray(row) && row.length >= 8 && typeof row[0] === 'string' &&
    /^[a-z0-9-]+$/.test(row[0]) && typeof row[1] === 'string' &&
    Number.isSafeInteger(row[3]) && row[3] >= 0 &&
    row.slice(4, 8).every(Number.isFinite) && row[4] <= row[6] && row[5] <= row[7])) return data;
}

function parseProvince(data, [, province, , count, x0, z0, x1, z1]) {
  // A page can be valid JSON but belong to a different province or release.
  // Reject it before publishing aliases and let the existing backoff retry.
  if (!Array.isArray(data.c) || !Array.isArray(data.t) || data.t.length !== count) return;
  const list = decode(data, province);
  if (list.every(t => typeof t.name === 'string' && Number.isFinite(t.x) &&
    Number.isFinite(t.z) && t.x >= x0 && t.x <= x1 && t.z >= z0 && t.z <= z1 &&
    Array.isArray(t.coach) && Array.isArray(t.also))) return list;
}

/** get(file, signal) resolves to JSON or null. changed() refreshes an already open search. */
export function createTerminalPlaces(get = read, changed = () => {}) {
  let index, cancelIndex, all = [], last = [];
  const sets = new Map();
  const rebuild = () => { all = [...sets.values()].flatMap(entry => entry.rows); };

  function reconcile(places) {
    const needed = provincesFor(index, places);
    let removed = false;
    for (const [slug, entry] of sets) if (!needed.includes(slug)) {
      entry.cancel();
      sets.delete(slug);
      removed = true;
    }
    if (removed) rebuild();
    for (const slug of needed) {
      if (sets.has(slug)) continue;
      const province = index.p.find(p => p[0] === slug);
      const entry = { rows: [] };
      sets.set(slug, entry);
      entry.cancel = load(get, slug + '.json', data => parseProvince(data, province), rows => {
        entry.rows = rows;
        entry.loaded = true;
        rebuild();
        changed();
      });
    }
  }

  function release() {
    cancelIndex?.();
    for (const entry of sets.values()) entry.cancel();
    sets.clear();
    index = cancelIndex = null;
    all = [];
    last = [];
  }

  // Warming the menu only loads its provinces. Keep matching work for
  // the caller actually requesting the destination names.
  function prefetch(places) {
    if (!places.length) { release(); return; }
    if (!index) {
      last = places;
      if (!cancelIndex) cancelIndex = load(get, 'index.json', parseIndex, data => {
        index = data;
        reconcile(last);
        last = [];
      });
    } else reconcile(places);
  }

  return {
    prefetch,
    tag(places) {
      prefetch(places);
      return all.length ? tagPlaces(places, all) : places;
    },
    release,
    get loaded() { return [...sets].filter(([, entry]) => entry.loaded).map(([slug]) => slug); },
  };
}
