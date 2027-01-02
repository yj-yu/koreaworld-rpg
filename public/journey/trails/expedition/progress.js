import { fieldProgress } from './fieldbook.js';
import { finished } from '../journal.js';

// A viewpoint may sit on two surveyed paths. It counts on both legs
// but adds just one discovery to the chapter.
function discoveries(leg, row, entry, visited) {
  if (!row.views || !Array.isArray(entry.seen)) return 0;
  const ids = new Set();
  for (const id of entry.seen) {
    if (!Number.isSafeInteger(id) || id <= 0 || leg.viewIds && !leg.viewIds.includes(id)) continue;
    ids.add(id);
    visited.add(id);
    if (ids.size >= row.views) break;
  }
  return ids.size;
}

// Derive rewards from the actor's existing certificates on every open.
// No separate claim flags survive a slot switch or a replaced survey.
export function progress(chapters, rows, book) {
  const results = chapters.map(chapter => {
    const visited = new Set();
    let done = 0;
    const legs = chapter.legs.map(leg => {
      const row = rows.find(r => r.key === leg.key) ?? null;
      const entry = book?.legs[leg.key];
      if (!row || !entry || entry.revision !== row.revision ||
          !Number.isSafeInteger(entry.at) || entry.at < 0 || entry.at > row.length) {
        return { leg, row, done: false, at: 0, seen: 0 };
      }
      const complete = finished(row, entry);
      if (complete) ++done;
      return { leg, row, done: complete, at: entry.at, seen: discoveries(leg, row, entry, visited) };
    });
    const seen = visited.size;
    const field = fieldProgress(chapter, book, done);
    return { chapter, legs, done, seen, earned: done === legs.length && seen > 0, field };
  });
  const earned = results.filter(result => result.earned).length;
  return { chapters: results, earned, complete: earned > 0 && earned === results.length };
}
