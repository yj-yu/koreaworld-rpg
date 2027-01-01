import { equals } from './spectra.js';

export const windowSize = 128;

export function fresh(game) {
  return {
    v: 1, mode: game.mode, level: game.level, base: game.stage.initial.slice(),
    offset: 0, steps: [], cursor: 0
  };
}

export function replay(game, log, end = log.cursor) {
  let state = log.base;
  for (let i = 0; i < end; i++) {
    if (game.won(state)) return null;
    state = game.move(state, log.steps[i]);
    if (!state) return null;
  }
  return state;
}

export function restoreLog(game, value) {
  if (value == null) return fresh(game);
  const { v, mode, level, base, offset, steps, cursor } = value;
  if (v !== 1 || mode !== game.mode || level !== game.level ||
      !Array.isArray(steps) || steps.length > windowSize ||
      !Number.isInteger(cursor) || cursor < 0 || cursor > steps.length ||
      !Number.isSafeInteger(offset) || offset < 0 || offset % (windowSize / 2) ||
      offset > 10000000 - windowSize || !game.valid(base)) return null;
  if (!offset && !equals(base, game.stage.initial)) return null;
  // Validate the redo branch too. Completion is never a resumable save.
  const end = replay(game, value, steps.length);
  if (!end || game.won(end)) return null;
  return { v, mode, level, base: [...base], offset, steps: [...steps], cursor };
}

export function update(game, log, command) {
  if (command === 'undo' || command === 'redo') {
    const cursor = log.cursor + (command === 'undo' ? -1 : 1);
    if (cursor < 0 || cursor > log.steps.length) return log;
    return { ...log, cursor };
  }
  const current = replay(game, log);
  if (game.won(current) || !game.move(current, command)) return log;
  let { base, offset } = log;
  const steps = [...log.steps.slice(0, log.cursor), command];
  // Keep long explorations bounded without forcing a puzzle reset.
  if (steps.length > windowSize) {
    const trim = windowSize / 2;
    base = replay(game, log, trim);
    steps.splice(0, trim);
    offset += trim;
  }
  return { ...log, base, offset, steps, cursor: steps.length };
}
