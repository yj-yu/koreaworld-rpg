const keyFor = actor => 'seoulworld-rpg.journey.trails.v1.' + encodeURIComponent(actor);
const object = o => o && typeof o === 'object' && !Array.isArray(o);
const validKey = key => /^\d{1,12}-\d{1,4}-\d{1,4}$/.test(key);
export const finished = (row, entry) => entry?.revision === row.revision &&
  Number.isSafeInteger(entry.day) && entry.day > 0 && entry.day < 1000000 &&
  Number.isSafeInteger(entry.at) && entry.at <= row.length && row.length - entry.at <= 1;
export function readJournal(actor, storage) {
  try {
    const raw = (storage ?? globalThis.localStorage).getItem(keyFor(actor));
    if (raw == null) return { version: 1, legs: {} };
    if (raw.length > 160000) return null;
    const book = JSON.parse(raw);
    if (book?.version !== 1 || !object(book.legs) || book.recent != null && !validKey(book.recent)) return null;
    for (const [id, entry] of Object.entries(book.legs)) {
      if (!validKey(id) || !object(entry) || !/^[a-f0-9]{12}$/.test(entry.revision) ||
          !Number.isSafeInteger(entry.at) || entry.at < 0 || entry.at > 14000 ||
          entry.day != null && (!Number.isSafeInteger(entry.day) || entry.day < 1) ||
          entry.day >= 1000000 || !Array.isArray(entry.seen) || entry.seen.length > 512 || !entry.seen.every(Number.isSafeInteger)) return null;
    }
    return book;
  } catch { return null; }
}

// Never replace a newer tab's certificate, unknown schema or other legs.
// A change in the survey gets a fresh start after the player's confirmation.
export function saveLeg(actor, key, entry, previous, storage) {
  if (!validKey(key)) return false;
  try {
    const book = readJournal(actor, storage);
    if (!book) return false;
    const old = book.legs[key];
    if (old && old.revision !== entry.revision && old.revision !== previous) return false;
    if (old?.revision === entry.revision && (old.day != null || old.at > entry.at)) return false;
    const seen = old?.revision === entry.revision ? [...new Set([...old.seen, ...entry.seen])] : entry.seen;
    if (seen.length > 512) return false;
    book.legs[key] = { ...old, ...entry, seen };
    book.recent = key;
    const data = JSON.stringify(book);
    if (data.length > 160000) return false;
    (storage ?? globalThis.localStorage).setItem(keyFor(actor), data);
    return true;
  } catch { return false; }
}

// A return trip may add a missing lookout, never replace the certificate
// or move the checkpoint of the walk currently in progress.
export function revisit(actor, row, id, storage) {
  if (!validKey(row.key) || !Number.isSafeInteger(id)) return false;
  try {
    const book = readJournal(actor, storage);
    const entry = book?.legs[row.key];
    if (!finished(row, entry)) return false;
    if (entry.seen.includes(id)) return true;
    if (entry.seen.length >= 512) return false;
    entry.seen.push(id);
    const data = JSON.stringify(book);
    if (data.length > 160000) return false;
    (storage ?? globalThis.localStorage).setItem(keyFor(actor), data);
    return true;
  } catch { return false; }
}

// Schedule preferences share the character's existing journal lifecycle.
// Removing them never touches certificates or the recent checkpoint.
export function saveSchedule(actor, next, previous, storage) {
  try {
    const book = readJournal(actor, storage);
    if (!book || JSON.stringify(book.schedule ?? null) !== JSON.stringify(previous)) return false;
    if (next == null) delete book.schedule;
    else {
      if (next.version !== 1 || !validKey(next.key) || JSON.stringify(next).length > 512) return false;
      book.schedule = next;
    }
    const data = JSON.stringify(book);
    if (data.length > 160000) return false;
    (storage ?? globalThis.localStorage).setItem(keyFor(actor), data);
    return true;
  } catch { return false; }
}


const validFieldId = value => typeof value === 'string' && /^[a-z]+$/.test(value);
const validFieldChoices = choices => choices && typeof choices === 'object' && !Array.isArray(choices) &&
  Object.entries(choices).every(([key, value]) =>
    /^[a-z]+:\\d$/.test(key) && validFieldId(value));
const validFieldEndings = endings => Array.isArray(endings) && endings.length <= 9 &&
  new Set(endings).size === endings.length && endings.every(validFieldId);

// Field observations are intentionally an additive journal record. They never
// replace a walking certificate and remain safe when an older save is opened.
export function saveExpedition(actor, expedition, storage) {
  if (!expedition || expedition.version !== 1 ||
      !validFieldChoices(expedition.choices) || !validFieldEndings(expedition.endings)) return false;
  try {
    const book = readJournal(actor, storage);
    if (!book) return false;
    const next = {
      version: 1,
      choices: {...expedition.choices},
      endings: [...expedition.endings],
    };
    const data = JSON.stringify({...book, expedition: next});
    if (data.length > 160000) return false;
    (storage ?? globalThis.localStorage).setItem(keyFor(actor), data);
    return true;
  } catch { return false; }
}
