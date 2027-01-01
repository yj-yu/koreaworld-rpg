import { advance, initial, replay } from './engine.js';

export function fresh(scene) {
  return { v: 1, level: scene.level, hold: scene.hold, commands: [], cursor: 0 };
}

export function restore(scene, data) {
  if (data == null) return fresh(scene);
  if (data.v !== 1 || data.level !== scene.level || data.hold !== scene.hold ||
      !Array.isArray(data.commands) || data.commands.length > scene.fleet.length ||
      !Number.isInteger(data.cursor) || data.cursor < 0 || data.cursor > data.commands.length) return null;
  // Replay the entire redo branch. A spent signal pass may not be
  // resurrected by forging the number of remaining passes.
  if (!replay(scene, data.commands)) return null;
  return { ...fresh(scene), commands: data.commands.slice(), cursor: data.cursor };
}

export function history(scene, journal) {
  return replay(scene, journal.commands.slice(0, journal.cursor));
}

export function edit(scene, journal, command) {
  const { commands, cursor } = journal;
  if (command === 'undo' || command === 'redo') {
    const next = cursor + (command === 'undo' ? -1 : 1);
    return next < 0 || next > commands.length ? journal : { ...journal, cursor: next };
  }
  if (!advance(scene, history(scene, journal).state, command)) return journal;
  return { ...journal, commands: [...commands.slice(0, cursor), command], cursor: cursor + 1 };
}

export function fork(scene, journal, index) {
  // Keep the old future available for redo until a replacement bus
  // actually leaves. Selecting a preview does not discard work.
  if (!Number.isInteger(index) || index < 0 || index >= journal.cursor) return journal;
  return { ...journal, cursor: index };
}

export function stateAt(scene, record, index) {
  return index > 0 ? record.trips[index - 1].next : initial(scene);
}
