import { fingerprint } from './city-chain.js';
import { checkRadius, fieldBook, fieldCourse } from './field-course.js';

const storageKey = 'koreaworld.field-detectives.tab.v1';
const maximum = 65536;
export const trailId = (area, level, practice) => [area,level,practice].join('/');

function signature(course) {
  return fingerprint([course.district, course.level, course.unit, checkRadius,
    course.stops.map(s => [s.place.lat,s.place.lon]), course.clues, course.path]);
}

function meaningful(s) {
  return !!(s.picks.length || s.tried || s.helped);
}

function location(id, districts) {
  if (typeof id !== 'string' || !/^[0-9]{1,2}\/[012]\/(true|false)$/.test(id)) return null;
  const [a,l,p] = id.split('/');
  const area = Number(a), level = Number(l), practice = p === 'true';
  if (!districts[area] || id !== trailId(area,level,practice)) return null;
  return { area,level,practice };
}

// One tab owns this record. No names, live positions, map pins, movement
// history, avatar details, rewards or references to other saves.
export function packJournal(files, cursor) {
  const pages = [];
  for (const [id,file] of files) {
    const state = file.book.save();
    if (!meaningful(state)) continue;
    const page = [id, signature(file.course), state];
    pages.push([...page, fingerprint(page)]);
  }
  return JSON.stringify({ version: 1, cursor, pages });
}

export function unpackJournal(raw, sites, districts) {
  if (typeof raw !== 'string' || raw.length > maximum) return null;
  let parsed;
  try { parsed = JSON.parse(raw); } catch { return null; }
  if (parsed?.version !== 1 || !Array.isArray(parsed.pages) ||
      parsed.pages.length > districts.length * 6) return null;
  const files = new Map();
  for (const row of parsed.pages) {
    if (!Array.isArray(row) || row.length !== 4) continue;
    const [id, stamp, state, sum] = row;
    const loc = location(id,districts);
    if (!loc || files.has(id) || !state || typeof state !== 'object') continue;
    const { picks, tried, helped, submitted, stamped } = state;
    if (!Array.isArray(picks) || picks.length > 4 || !picks.every(Number.isInteger) ||
        ![tried,helped,stamped,stamp,sum].every(Number.isSafeInteger) || typeof submitted !== 'boolean') continue;
    const snapshot = { picks,tried,helped,submitted,stamped };
    if (fingerprint([id,stamp,snapshot]) !== sum || !meaningful(snapshot)) continue;
    const course = fieldCourse(sites, districts[loc.area],loc.level);
    if (!course || signature(course) !== stamp) continue;
    const book = fieldBook(course,loc.practice,snapshot);
    if (book) files.set(id,{ course,book });
  }
  return { files, cursor: location(parsed.cursor,districts), skipped: parsed.pages.length - files.size };
}

export function tabJournal(access = () => globalThis.sessionStorage) {
  let previous = null;
  let enabled = false, failed = false, skipped = 0, restored = 0;
  function read(sites,districts) {
    try {
      previous = access().getItem(storageKey);
      if (previous === null) return null;
      const result = unpackJournal(previous,sites,districts);
      if (!result) {
        skipped = 1;
        return null;
      }
      skipped = result.skipped;
      restored = result.files.size;
      // Do not overwrite damaged or obsolete pages before the player
      // explicitly accepts keeping only the recoverable part.
      enabled = skipped === 0;
      return result;
    } catch {
      failed = true;
      return null;
    }
  }
  function write(files,cursor) {
    if (!enabled) return;
    try {
      const raw = packJournal(files,cursor);
      if (raw.length > maximum) throw Error('Journal full');
      if (raw !== previous) access().setItem(storageKey,raw);
      previous = raw;
      failed = false;
    } catch {
      failed = true;
      enabled = false;
    }
  }
  function enable() {
    enabled = true;
    skipped = 0;
    previous = null;
  }
  function remove() {
    try {
      access().removeItem(storageKey);
      enabled = false;
      failed = false;
      previous = null;
      skipped = restored = 0;
    } catch {
      failed = true;
      enabled = false;
    }
  }
  const status = () => ({ enabled,failed,skipped,restored,stored: previous !== null });
  return { read, write, enable, remove, status };
}
