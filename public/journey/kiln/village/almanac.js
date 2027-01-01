import { archive, check } from '../journal/archive.js';
import { calendar, villages } from './stories.js';
import { compareYears, replay, months, shifts } from './year.js';
import { forecast } from './steward.js';

const length = months * shifts;
function fresh() {
  return { mode: 0, books: villages.map(() => ({
    turns: [], cursor: 0, queue: [], best: null, bookmark: null,
  })) };
}

function decode(book, raw) {
  const { mode, books } = raw;
  check(calendar(book, mode) && Array.isArray(books) && books.length === villages.length);
  const pages = books.map(({ turns, cursor, queue, best, bookmark }, i) => {
    const plan = calendar(book, i);
    const year = replay(plan, turns);
    check(year && Number.isInteger(cursor) && cursor >= 0 && cursor <= turns.length);
    check(forecast(plan, year.frames[cursor], queue));
    check(best === null || (Array.isArray(best) && best.length === length && replay(plan, best)));
    check(bookmark === null || (Array.isArray(bookmark) && bookmark.length && replay(plan, bookmark)));
    if (turns.length === length) check(best && compareYears(plan, best, turns) >= 0);
    if (bookmark?.length === length) check(best && compareYears(plan, best, bookmark) >= 0);
    return { turns, cursor, queue, best, bookmark };
  });
  return { mode, books: pages };
}

export function almanac(book, storage) {
  const store = archive(storage, book, 'village', {
    fresh, decode, encode: data => data, fits: () => true,
  });
  const data = store.data;
  const plans = villages.map((_, i) => calendar(book, i));
  const page = () => data.books[data.mode];
  const plan = () => plans[data.mode];
  function current() {
    const { turns, cursor, queue } = page();
    const past = replay(plan(), turns.slice(0, cursor));
    const draft = forecast(plan(), past.state, queue);
    return { past, draft };
  }
  function save() {
    store.commit();
    return true;
  }
  function enqueue(action) {
    const { past } = current();
    const queue = page().queue.concat([action]);
    if (!forecast(plan(), past.state, queue)) return false;
    page().queue = queue;
    return save();
  }
  function drop() {
    if (!page().queue.length) return false;
    page().queue.pop();
    return save();
  }
  function commit() {
    const p = page();
    if (!p.queue.length) return false;
    const next = p.turns.slice(0, p.cursor).concat(p.queue);
    if (!replay(plan(), next)) return false;
    p.turns = next;
    p.cursor = next.length;
    p.queue = [];
    if (p.cursor === length && (!p.best || compareYears(plan(), next, p.best) > 0)) p.best = next.slice();
    return save();
  }
  function seek(cursor) {
    const p = page();
    if (p.queue.length || !Number.isInteger(cursor) || cursor < 0 || cursor > p.turns.length || cursor === p.cursor) return false;
    p.cursor = cursor;
    return save();
  }
  function mark() {
    const p = page();
    if (!p.cursor || p.queue.length) return false;
    p.bookmark = p.turns.slice(0, p.cursor);
    return save();
  }
  // Loading a snapshot keeps the current timeline in the spare slot.
  // Starting over is just a rewind until the first new action is committed.
  function restore(key) {
    const p = page();
    if (!['best', 'bookmark'].includes(key) || !p[key] || p.queue.length) return false;
    const next = p[key].slice();
    if (p.cursor) p.bookmark = p.turns.slice(0, p.cursor);
    p.turns = next;
    p.cursor = next.length;
    return save();
  }
  function open(mode) {
    if (!Number.isInteger(mode) || !plans[mode] || mode === data.mode) return false;
    data.mode = mode;
    return save();
  }
  return {
    get plan() { return plan(); }, get page() { return page(); },
    get storageMode() { return store.mode; },
    get records() { return data.books.map((p, i) => p.best && replay(plans[i], p.best).state); },
    open, current, enqueue, drop, commit, seek, mark, restore,
  };
}
