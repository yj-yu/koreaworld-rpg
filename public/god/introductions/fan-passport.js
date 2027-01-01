import { encodeBook, decodeBook, maxLetters } from './book-code.js';
import { fanJobs, readFan } from './fan-pass.js';
import { stages } from './fan-stages.js';

function check(ok) {
  if (!ok) throw new RangeError('Invalid festival passport');
}
const entries = map => [...map].sort(([a], [b]) => a - b);
const rows = map => entries(map).map(([i, trip]) => [i, trip.code]);

// Keep a fixed proof at the instant the stamp was earned. A later stage
// may be only partly played, or the player may change the entire route.
export function award(book, trip) {
  const last = trip.shows.at(-1);
  if (!last) return false;
  const old = book.stamps.get(last.id);
  if (old && !old.restored && old.points >= last.stats.points) return false;
  book.stamps.set(last.id, {
    code: trip.code, points: last.stats.points, restored: false, index: trip.index,
  });
  return true;
}

export function passportData(db, book) {
  return [['pass', db.sample, db.hash], rows(book.stamps), rows(book.active)];
}

export async function exportPass(db, book, signal) {
  const data = passportData(db, book);
  check(data[1].length + data[2].length > 0);
  const code = await encodeBook(data, signal);
  return code.replace(/^BOOK1-/, 'PASS1-');
}

function pairs(items, limit) {
  check(Array.isArray(items) && items.length <= limit);
  let prev = -1;
  for (const item of items) {
    check(Array.isArray(item) && item.length === 2 && Number.isInteger(item[0]) &&
      item[0] > prev && item[0] < limit && typeof item[1] === 'string');
    prev = item[0];
  }
  return items;
}

export async function importPass(db, map, input, signal) {
  signal?.throwIfAborted();
  check(typeof input === 'string' && input.length <= maxLetters && input.trim().startsWith('PASS1-'));
  const data = await decodeBook(input.trim().replace(/^PASS1-/, 'BOOK1-'), signal);
  const [header, proofs, ongoing] = data;
  check(data.length === 3 && Array.isArray(header) && header.length === 3 &&
    header[0] === 'pass' && header[1] === db.sample && header[2] === db.hash);
  const stamps = new Map(), active = new Map();
  function read(code) {
    const trip = readFan(db, map, code);
    check(trip && trip.code === code);
    return trip;
  }
  for (const [id, code] of pairs(proofs, stages.length)) {
    const trip = read(code);
    const last = trip.shows.at(-1);
    check(last && last.id === id);
    stamps.set(id, { code, points: last.stats.points, index: trip.index, restored: true });
  }
  for (const [i, code] of pairs(ongoing, fanJobs.length)) {
    const trip = read(code);
    check(trip.index === i && !trip.complete);
    trip.imported = trip.shows.length > 0;
    active.set(i, trip);
  }
  check(stamps.size + active.size > 0);
  return { stamps, active };
}

export function passPreview(db, book, incoming) {
  const conflicts = [], additions = [], selected = new Set();
  const original = { stamps: book.stamps, active: book.active };
  const fingerprint = () => JSON.stringify([passportData(db, book),
    entries(book.stamps).map(([, s]) => s.restored), entries(book.active).map(([, t]) => !!t.imported)]);
  const before = fingerprint();
  let after;
  for (const [i, trip] of incoming.active) {
    const current = book.active.get(i);
    if (current && current.code !== trip.code) conflicts.push(i);
  }
  for (const id of incoming.stamps.keys()) if (!book.stamps.has(id)) additions.push(id);
  function apply() {
    check(after === undefined && before === fingerprint());
    const stamps = new Map(book.stamps);
    for (const id of additions) stamps.set(id, incoming.stamps.get(id));
    const active = new Map(book.active);
    for (const [i, trip] of incoming.active) {
      if (!active.has(i) || (conflicts.includes(i) && selected.has(i))) active.set(i, trip);
    }
    Object.assign(book, { stamps, active });
    after = fingerprint();
  }
  function undo() {
    check(after !== undefined && fingerprint() === after);
    Object.assign(book, original);
    after = undefined;
  }
  return { additions, conflicts, selected, apply, undo };
}
