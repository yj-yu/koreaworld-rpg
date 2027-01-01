import { createJournal } from './journal.js';

// The discovery module owns this slot. Save only the relay field into
// the latest durable city snapshot, and mirror it into the live game
// only after a successful write. Other city progress can change mid-trip.
export function cityJournal(saved, storage) {
  const key = 'koreaCityStamps';
  function snapshot() {
    const raw = storage.getItem(key);
    if (raw == null) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('Invalid city record');
    return data;
  }
  return createJournal(
    () => {
      const data = snapshot();
      if (data?.libraryRelay == null && saved?.libraryRelay != null) throw Error('City save removed');
      return data?.libraryRelay ?? null;
    },
    (next, expected) => {
      if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return false;
      // An immutable city mirror must not produce a durable handoff that
      // the game reports as failed. Check before calling setItem.
      const field = Object.getOwnPropertyDescriptor(saved, 'libraryRelay');
      if (field ? !field.writable || !field.enumerable : !Object.isExtensible(saved)) return false;
      // Re-use the latest unrelated city progress, but reject changes to
      // this journal between the optimistic check and this final read.
      const data = snapshot() ?? saved;
      if (JSON.stringify(data.libraryRelay ?? null) !== expected) return false;
      storage.setItem(key, JSON.stringify({ ...data, libraryRelay: next }));
      saved.libraryRelay = next;
      return true;
    }
  );
}
