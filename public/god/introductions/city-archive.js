import { teamBook } from './city-team-book.js';
import { playChain, fingerprint } from './city-chain.js';
import { dayBook } from './city-calendar.js';
import { encodeBook, decodeBook, maxLetters } from './book-code.js';

const prefix = 'CITY1-';
// A team can carry several complete paths and an invitation follow-up.
// Keep new exports comfortably under the uncompressed byte limit.
export const pageSize = 200;
const legacyPageSize = 400;
const invalid = () => new RangeError('Invalid Seoul notebook');

function revision(graph, group) {
  return fingerprint([graph.rosterKey, graph.links, graph.people.map(p =>
    [p.district, p.places, group < 4 ? null : p.windows[group % 2]])]);
}

export function occupied(library) {
  const result = [];
  for (const [index, book] of library.books) {
    const data = book.save();
    if (data) result.push([index, data]);
  }
  return result.sort((a, b) => a[0] - b[0]);
}

export async function cityCode(graph, rows, signal) {
  const revisions = new Map();
  const data = rows.map(([group, index, saved]) => {
    if (!revisions.has(group)) revisions.set(group, revision(graph, group));
    return [group, revisions.get(group), index, saved];
  });
  if (data.length > pageSize) throw invalid();
  const code = await encodeBook(data, signal);
  return prefix + code.slice(6);
}

// A preview owns detached books. No local route changes until the
// player accepts the preview, even if its last row is corrupt.
export async function inspectCity(graph, input, libraryAt, { signal, pause } = {}) {
  if (typeof input !== 'string' || input.length > maxLetters || !input.trim().startsWith(prefix)) throw invalid();
  const data = await decodeBook('BOOK1-' + input.trim().slice(prefix.length), signal);
  if (data.length > legacyPageSize) throw invalid();
  const seen = new Set();
  const revisions = new Map();
  const libraries = new Map();
  const preview = [];
  for (const row of data) {
    signal?.throwIfAborted();
    if (!Array.isArray(row) || row.length !== 4) throw invalid();
    const [group, stamp, index, saved] = row;
    if (!Number.isInteger(group) || group < 0 || group > 7 ||
        !Number.isInteger(index) || index < 0 || !Array.isArray(saved)) throw invalid();
    const key = group + '/' + index;
    if (seen.has(key)) throw invalid();
    seen.add(key);
    if (!revisions.has(group)) revisions.set(group, revision(graph, group));
    if (stamp !== revisions.get(group)) throw invalid();
    if (!libraries.has(group)) libraries.set(group, await libraryAt(group, signal));
    const { rows, books, done } = libraries.get(group);
    const mission = rows[index];
    if (!mission) throw invalid();
    const restore = group < 4 ? playChain : group < 6 ? dayBook : teamBook;
    const book = restore(graph, mission, saved);
    if (!book) throw invalid();
    const completed = group < 4 ? book.snapshot().best != null : book.snapshot().records.length > 0;
    const busy = () => done.has(index) || Boolean(books.get(index)?.save());
    const blocked = busy();
    function install() {
      if (signal?.aborted || blocked || busy()) return false;
      books.set(index, book);
      if (completed) done.add(index);
      return true;
    }
    preview.push({ group, index, mission, completed, blocked, install });
    if (pause && preview.length % 10 === 0) await pause(preview.length, data.length);
  }
  signal?.throwIfAborted();
  return preview;
}
