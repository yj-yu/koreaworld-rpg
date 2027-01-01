import { start, step } from './game.js';

// Ten pickups, ten separate unloads and one bay change before each trip.
// Swapping back immediately is an undo. There is no idle time to farm.
const limit = scene => scene.boxes.length * 3;

export function fresh(scene) {
  return { v: 1, night: scene.night, level: scene.level, commands: [], cursor: 0 };
}

export function replay(scene, log) {
  let state = start();
  for (let i = 0; i < log.cursor; i++) state = step(scene, state, log.commands[i]);
  return state;
}

export function restore(scene, data) {
  if (data == null) return fresh(scene);
  if (data.night !== scene.night || data.v !== 1 || data.level !== scene.level ||
      !Array.isArray(data.commands) || data.commands.length > limit(scene) ||
      !Number.isInteger(data.cursor) || data.cursor < 0 || data.cursor > data.commands.length) return null;

  // Validate the redo branch too. Never trust saved time, positions or score.
  let state = start();
  for (let i = 0; i < data.commands.length; i++) {
    const key = data.commands[i];
    if (typeof key !== 'string' || (key === 'shift' && data.commands[i - 1] === key)) return null;
    try {
      state = step(scene, state, key);
    } catch (error) {
      if (error instanceof RangeError) return null;
      throw error;
    }
  }
  return { ...fresh(scene), cursor: data.cursor, commands: [...data.commands] };
}

export function edit(scene, log, cmd) {
  const { cursor, commands } = log;
  if (cmd === 'undo' || (cmd === 'shift' && commands[cursor - 1] === cmd)) {
    return cursor ? { ...log, cursor: cursor - 1 } : log;
  }
  if (cmd === 'redo') return cursor < commands.length ? { ...log, cursor: cursor + 1 } : log;
  step(scene, replay(scene, log), cmd);
  return { ...log, commands: [...commands.slice(0, cursor), cmd], cursor: cursor + 1 };
}
