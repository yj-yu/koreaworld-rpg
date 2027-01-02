import { catalogue, halls } from './catalogue.js';
import { decode, resume, sale } from './session.js';

export const tour = [1, 0, 0, 10, 4, 11];
const store = 'moonware.auction.v1';

function read(storage) {
  try {
    const data = storage?.getItem(store);
    if (data && data.length <= 1600) return JSON.parse(data);
  } catch { /* A broken entry must not prevent starting a new tour. */ }
  return null;
}

function better(next, previous) {
  if (!previous || next.stars > previous.stars) return true;
  if (next.stars !== previous.stars) return false;
  if (next.player.total !== previous.player.total) return next.player.total > previous.player.total;
  return next.player.balance > previous.player.balance;
}

export function passport(storage) {
  const log = read(storage);
  let live = resume(log?.active);
  const records = halls.map((_, i) => {
    const code = log?.records?.[i];
    const entry = decode(code);
    if (!entry?.result || entry.state.book.hall !== i || entry.state.book.seed !== tour[i]) return null;
    return { code, result: entry.result };
  });
  let saved = false;
  function persist() {
    const data = { active: live?.code, records: records.map(row => row?.code ?? null) };
    try {
      if (!storage) return;
      storage.setItem(store, JSON.stringify(data));
      saved = true;
    } catch { saved = false; }
  }
  function start(hall, seed = tour[hall]) {
    const book = catalogue(hall, seed);
    if (!book) return false;
    live = sale(book);
    persist();
    return true;
  }
  function submit(bids) {
    if (!live || !live.bid(bids)) return false;
    persist();
    return true;
  }
  function show(ids) {
    if (!live || !live.hang(ids)) return false;
    const { hall, seed } = live.state.book;
    if (seed === tour[hall] && better(live.result, records[hall]?.result)) {
      records[hall] = { result: live.result, code: live.code };
    }
    persist();
    return true;
  }
  function restore(code) {
    const game = resume(code);
    if (!game) return false;
    live = game;
    persist();
    return true;
  }
  return {
    get game() { return live; },
    get records() { return records.slice(); },
    get saved() { return saved; },
    get stars() { return records.reduce((sum, row) => sum + (row?.result.stars ?? 0), 0); },
    start, submit, show, restore,
  };
}
