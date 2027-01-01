import { cases } from './comebacks.js';
import { check, medal, receipt, challengeCode } from './puzzle.js';

const key = 'moonware.comebacks.v1';
const id = item => ['KAP1', item.turn, item.record].join('|');

function read(storage) {
  const known = new Set(cases.map(id));
  const entries = new Map();
  try {
    const raw = storage?.getItem(key);
    if (!raw || raw.length > 4096) return entries;
    const rows = JSON.parse(raw);
    if (!Array.isArray(rows)) return entries;
    for (const row of rows) {
      if (!known.has(row?.id) || typeof row.code !== 'string' ||
          !row.code.startsWith(row.id + '|') || row.code.length > 112 ||
          ![1, 2, 3].includes(row.stars)) continue;
      entries.set(row.id, { id: row.id, code: row.code, stars: row.stars });
    }
  } catch { /* In-memory play remains available. */ }
  return entries;
}

// List badges are a local preview. Opening a puzzle validates its stored
// decision against the full search before it can appear in a replay.
export function album(storage) {
  const entries = read(storage);
  let saved = true;
  function persist() {
    saved = false;
    if (!storage) return;
    try {
      storage.setItem(key, JSON.stringify([...entries.values()]));
      saved = true;
    } catch { /* Keep all session results when storage is full. */ }
  }
  function verify(solution) {
    const name = challengeCode(solution.puzzle);
    const row = entries.get(name);
    if (!row) return null;
    const entry = check(solution, row.code);
    if (!entry) {
      entries.delete(name);
      persist();
    } else if (row.stars !== medal(solution, entry)) {
      row.stars = medal(solution, entry);
      persist();
    }
    return entry;
  }
  function remember(solution, entry) {
    const name = challengeCode(solution.puzzle);
    if (!cases.some(item => id(item) === name) || !solution.wins.includes(entry)) return false;
    const prior = verify(solution);
    if (prior && (prior.result.margin > entry.result.margin ||
        (prior.result.margin === entry.result.margin && prior.result.player.balance >= entry.result.player.balance))) return false;
    entries.set(name, { id: name, code: receipt(solution, entry), stars: medal(solution, entry) });
    persist();
    return true;
  }
  return {
    get saved() { return saved; },
    get stars() { return [...entries.values()].reduce((sum, item) => sum + item.stars, 0); },
    get cleared() { return entries.size; },
    badge(item) { return entries.get(id(item))?.stars ?? 0; },
    verify, remember,
  };
}

export function nextCase(current, book) {
  const index = cases.indexOf(current);
  const cycle = cases.map((_, step) => cases[(index + 1 + step) % cases.length]);
  return cycle.find(item => !book.badge(item)) ?? cycle.find(item => book.badge(item) < 3) ?? cycle[0];
}
