import { check } from '../journal/archive.js';
import { stories } from './stories.js';

// Store decisions, never a claimed ending or inventory. Ink and thread
// start at two each. Listening costs nothing, including at the last stop.
export function readStory(index, path) {
  if (!Number.isInteger(index) || !stories[index] ||
      typeof path !== 'string' || !/^[012]{0,4}$/.test(path)) return null;
  const { scenes } = stories[index];
  const supplies = [Infinity, 2, 2];
  let trust = 0, detail = 0;
  const replies = [];
  for (const id of path) {
    if (!supplies[id]--) return null;
    const reply = scenes[replies.length].choices[id];
    trust += reply.trust;
    detail += reply.detail;
    replies.push(reply);
  }
  const ending = path.length === scenes.length
    ? Number(trust >= 6) + 2 * Number(detail >= 6) : null;
  return { path, replies, supplies, trust, detail, ending };
}

export function endingsFrom(index, path) {
  const result = new Map();
  function visit(code) {
    const state = readStory(index, code);
    if (!state) return;
    if (state.ending !== null) {
      if (!result.has(state.ending)) result.set(state.ending, code);
      return;
    }
    for (const id of [0, 1, 2]) visit(code + id);
  }
  visit(path);
  return result;
}

export function journal() {
  return { path: '', collection: [null, null, null, null] };
}

export function choose(index, page, id) {
  if (!Number.isInteger(id) || id < 0 || id > 2) return false;
  const next = readStory(index, page.path + id);
  if (!next) return false;
  page.path = next.path;
  if (next.ending !== null) page.collection[next.ending] ??= next.path;
  return true;
}

export const mail = {
  fresh: book => book.orders.map(() => stories.map(journal)),
  fits: () => true,
  encode: pages => pages.map(row => row.map(({ path, collection }) => [path, ...collection])),
  decode(book, rows) {
    check(Array.isArray(rows) && rows.length === book.orders.length);
    return rows.map(row => {
      check(Array.isArray(row) && row.length === stories.length);
      return row.map((item, index) => {
        check(Array.isArray(item) && item.length === 5);
        const [path, ...collection] = item;
        const current = readStory(index, path);
        check(current && (current.ending === null || collection[current.ending] !== null));
        collection.forEach((code, ending) => {
          check(code === null || readStory(index, code)?.ending === ending);
        });
        return { path, collection };
      });
    });
  },
};
