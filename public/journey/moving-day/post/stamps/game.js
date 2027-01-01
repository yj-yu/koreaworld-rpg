import { compass, faces, roll } from './cube.js';

export const capacity = 240;

export function start(sheet) {
  return { cell: sheet.start, pose: sheet.pose, ink: 0 };
}

export function complete(sheet, state) {
  return state.cell === sheet.end && state.ink === sheet.all;
}

export function stamped(state, index) {
  return Boolean(state.ink & (1 << index));
}

export function eligible(sheet, ink, index) {
  return !sheet.ordered || ink === (1 << index) - 1;
}

export function rollOnto(sheet, state, direction) {
  const cell = sheet.neighbors[state.cell][direction];
  if (cell == null || cell < 0) return null;
  const pose = roll(state.pose, direction);
  const i = sheet.at[cell];
  let ink = state.ink;
  if (i !== -1 && eligible(sheet, ink, i) && sheet.targets[i].mark === faces[pose][5]) {
    ink |= 1 << i;
  }
  return { cell, pose, ink };
}

export function preview(sheet, state, command) {
  if (complete(sheet, state)) return { blocked: 'done' };
  if (typeof command !== 'string' || command.length !== 1) return { blocked: 'invalid' };
  const direction = compass.indexOf(command);
  if (direction < 0) return { blocked: 'invalid' };
  const next = rollOnto(sheet, state, direction);
  if (!next) return { blocked: 'edge' };
  const index = sheet.at[next.cell];
  let event = 'roll';
  if (complete(sheet, next)) event = 'done';
  else if (next.cell === sheet.end) event = 'early';
  else if (next.ink !== state.ink) event = next.ink === sheet.all ? 'return' : 'print';
  else if (index !== -1 && !stamped(state, index)) {
    event = eligible(sheet, state.ink, index) ? 'wrong' : 'order';
  }
  return { next, event, mark: faces[next.pose][5] };
}

export function replay(sheet, path) {
  if (typeof path !== 'string' || path.length > capacity) return null;
  let state = start(sheet);
  for (const command of path) {
    const step = preview(sheet, state, command);
    if (!step.next) return null;
    state = step.next;
  }
  return state;
}
