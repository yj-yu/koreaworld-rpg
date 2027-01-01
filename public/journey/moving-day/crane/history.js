import { advance, initial, maxBeats } from './physics.js';

export function empty(scene) {
  return { v: 1, level: scene.level, actions: [], cursor: 0 };
}

export function replay(scene, record, to = record.cursor) {
  let current = initial(scene);
  for (let beat = 0; beat < to; beat++) {
    const move = advance(scene, current, record.actions[beat]);
    if (move.blocked) return null;
    current = move.next;
  }
  return current;
}

export function read(scene, data) {
  if (data == null) return empty(scene);
  if (data.v !== 1 || data.level !== scene.level || !Array.isArray(data.actions) ||
      data.actions.length > maxBeats || !Number.isInteger(data.cursor) ||
      data.cursor < 0 || data.cursor > data.actions.length) return null;
  if (!replay(scene, data, data.actions.length)) return null;
  return { ...empty(scene), actions: data.actions.slice(), cursor: data.cursor };
}

export function seek(record, delta) {
  const cursor = Math.max(0, Math.min(record.cursor + delta, record.actions.length));
  return { ...record, cursor };
}

export function append(record, cmd) {
  const actions = record.actions.slice(0, record.cursor);
  actions.push(cmd);
  return { ...record, actions, cursor: actions.length };
}
