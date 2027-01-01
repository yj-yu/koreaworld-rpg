import { inspect, replay } from './engine.js';

export function fresh(scene) {
  return { version: 1, level: scene.level, hold: scene.hold, bookings: [], cursor: 0 };
}

function clean({ bus, port, start, slots }) {
  return { bus, port, start, slots };
}

export function restore(scene, draft) {
  if (draft == null) return fresh(scene);
  if (draft.version !== 1 || draft.level !== scene.level || draft.hold !== scene.hold ||
      !Array.isArray(draft.bookings) || draft.bookings.length > scene.duties.length ||
      !Number.isInteger(draft.cursor) || draft.cursor < 0 || draft.cursor > draft.bookings.length) return null;
  if (!replay(scene, draft.bookings)) return null;
  return { ...fresh(scene), cursor: draft.cursor, bookings: draft.bookings.map(clean) };
}

export function read(scene, journal) {
  return replay(scene, journal.bookings.slice(0, journal.cursor));
}

export function assign(scene, journal, command) {
  const { state } = read(scene, journal);
  if (!inspect(scene, state, command).next) return journal;
  const bookings = [...journal.bookings.slice(0, journal.cursor), clean(command)];
  return { ...journal, bookings, cursor: bookings.length };
}

export function seek(journal, cursor) {
  if (!Number.isInteger(cursor) || cursor < 0 || cursor > journal.bookings.length) return journal;
  return { ...journal, cursor };
}
