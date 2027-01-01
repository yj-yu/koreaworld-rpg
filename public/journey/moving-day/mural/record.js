import { blank, effects, result, validMove, maxCoats } from './paint.js';

export function fresh(scene) {
  return { v: 1, level: scene.level, coats: [], cursor: 0 };
}

export function replay(scene, record, limit = record.cursor) {
  let wall = blank();
  for (let i = 0; i < limit; i++) {
    const move = record.coats[i];
    if (!validMove(scene, move) || result(scene, wall, i)) return null;
    const { preview, changed } = effects(scene, wall, move);
    if (!changed) return null;
    wall = preview;
  }
  return wall;
}

export function load(scene, data) {
  if (data == null) return fresh(scene);
  if (data.v !== 1 || data.level !== scene.level || !Array.isArray(data.coats) ||
      data.coats.length > maxCoats || !Number.isInteger(data.cursor) ||
      data.cursor < 0 || data.cursor > data.coats.length) return null;
  if (!replay(scene, data, data.coats.length)) return null;
  const coats = data.coats.map(({ id, primary, partner }) => ({ id, primary, partner }));
  return { ...fresh(scene), coats, cursor: data.cursor };
}

export function stroke(scene, record, move) {
  if (record.cursor >= maxCoats || !validMove(scene, move)) return record;
  const wall = replay(scene, record);
  if (result(scene, wall, record.cursor) || !effects(scene, wall, move).changed) return record;
  return {
    ...record, coats: [...record.coats.slice(0, record.cursor), { ...move }],
    cursor: record.cursor + 1
  };
}

export function seek(record, delta) {
  const cursor = Math.max(0, Math.min(record.coats.length, record.cursor + delta));
  return { ...record, cursor };
}
