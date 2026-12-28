// 전국 버스터미널 목록을 필요한 시도만 받아 고속버스 행선지에 붙인다.
// Each visit owns its index, province requests and delayed retries.
import { decode, provincesFor, tagPlaces } from './bus-terminals-core.js';

const BASE = '../data/bus-terminals/';
const read = (file, signal) => fetch(new URL(BASE + file, import.meta.url), { signal })
  .then(response => response.ok ? response.json() : null);

function load(get, file, parse, ready) {
  const controller = new AbortController(), { signal } = controller;
  let timer, delay = 1000;
  async function attempt() {
    if (signal.aborted) return;
    let value;
    try {
      const data = await get(file, signal);
      if (!signal.aborted && data) value = parse(data);
    } catch { /* Offline, truncated or incompatible responses can retry during this visit. */ }
    if (signal.aborted) return;
    if (value) { ready(value); return; }
    timer = setTimeout(attempt, delay);
    delay = Math.min(60000, delay * 4);
  }
  attempt();
  return () => { clearTimeout(timer); controller.abort(); };
}

function parseIndex(data) {
  if (Array.isArray(data.p) && data.p.length && data.p.every(row =>
    Array.isArray(row) && row.length >= 8 && typeof row[0] === 'string' &&
    /^[a-z0-9-]+$/.test(row[0]) && typeof row[1] === 'string' &&
    row.slice(4, 8).every(Number.isFinite) && row[4] <= row[6] && row[5] <= row[7])) return data;
}

function parseProvince(data, province) {
  if (!Array.isArray(data.c) || !Array.isArray(data.t)) return;
  const list = decode(data, province);
  if (list.every(t => typeof t.name === 'string' && Number.isFinite(t.x) &&
    Number.isFinite(t.z) && Array.isArray(t.coach) && Array.isArray(t.also))) return list;
}

/** get(file, signal) resolves to JSON or null. changed() refreshes an already open search. */
export function createTerminalPlaces(get = read, changed = () => {}) {
  let index, cancelIndex, all = [], last = [];
  const sets = new Map();
  const rebuild = () => { all = [...sets.values()].flatMap(entry => entry.rows); };

  function reconcile() {
    const needed = provincesFor(index, last);
    let removed = false;
    for (const [slug, entry] of sets) if (!needed.includes(slug)) {
      entry.cancel();
      sets.delete(slug);
      removed = true;
    }
    if (removed) rebuild();
    for (const slug of needed) {
      if (sets.has(slug)) continue;
      const province = index.p.find(p => p[0] === slug)[1];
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

  return {
    tag(places) {
      if (!places.length) { release(); return places; }
      last = places;
      if (!cancelIndex) cancelIndex = load(get, 'index.json', parseIndex, data => {
        index = data;
        reconcile();
      });
      if (index) reconcile();
      return all.length ? tagPlaces(places, all) : places;
    },
    release,
    get loaded() { return [...sets].filter(([, entry]) => entry.loaded).map(([slug]) => slug); },
  };
}
