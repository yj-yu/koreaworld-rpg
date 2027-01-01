import { replay } from './engine.js';

export function fresh(scene) {
  return { v: 1, level: scene.level, hold: scene.hold, commands: [], cursor: 0 };
}

export function restore(scene, data) {
  if (data == null) return fresh(scene);
  if (data.v !== 1 || data.level !== scene.level || data.hold !== scene.hold ||
      !Number.isInteger(data.cursor) || data.cursor < 0 || !Array.isArray(data.commands) ||
      data.cursor > data.commands.length || !replay(scene, data.commands)) return null;
  const commands = data.commands.map(({ door, place }) => ({ door, place }));
  return { ...fresh(scene), cursor: data.cursor, commands };
}

export function edit(scene, log, command) {
  const { commands, cursor } = log;
  if (command === 'redo' || command === 'undo') {
    const next = cursor + (command === 'redo' ? 1 : -1);
    return next >= 0 && next <= commands.length ? { ...log, cursor: next } : log;
  }
  const branch = [...commands.slice(0, cursor), command];
  if (!replay(scene, branch)) return log;
  return { ...log, commands: branch, cursor: cursor + 1 };
}

export function read(scene, log) {
  return replay(scene, log.commands.slice(0, log.cursor));
}
