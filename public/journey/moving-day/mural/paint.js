import { all, area, bit, count, width } from './shapes.js';

export const maxCoats = 48;
export const colorCount = 6;

export function blank() {
  return [all, ...Array(colorCount).fill(0n)];
}

// Each bit belongs to exactly one colour. The partner paints only the
// reflected half of paired stencils, at the same time as the player.
export function apply(wall, tool, primary, partner) {
  const covered = tool.mask | tool.partner;
  return wall.map((before, index) => {
    let next = before & ~covered;
    if (index === primary) next |= tool.mask;
    if (index === partner) next |= tool.partner;
    return next;
  });
}

export function mismatch(wall, target) {
  let wrong = 0n;
  for (let i = 0; i < wall.length; i++) wrong |= wall[i] ^ target[i];
  return wrong;
}

export function progress(scene, wall) {
  const total = area - count(scene.target[0]);
  const missing = count(mismatch(wall, scene.target));
  return { total, missing, matched: total - missing };
}

export function effects(scene, wall, move) {
  const preview = apply(wall, scene.tools[move.id], move.primary, move.partner);
  const before = mismatch(wall, scene.target);
  const after = mismatch(preview, scene.target);
  return {
    preview,
    gained: count(before & ~after),
    lost: count(after & ~before),
    changed: count(mismatch(wall, preview))
  };
}

export function cellColor(wall, x, y) {
  const mask = bit(y * width + x);
  return wall.findIndex(color => (color & mask) !== 0n);
}

export function result(scene, wall, moves) {
  if (mismatch(wall, scene.target)) return null;
  return { moves, score: Math.max(40, 100 - Math.max(0, moves - scene.par) * 4) };
}

function validPaint(value) {
  return Number.isInteger(value) && value >= 1 && value <= colorCount;
}

export function validMove(scene, move) {
  const tool = move && Number.isInteger(move.id) && scene.tools[move.id];
  if (!tool || !validPaint(move.primary)) return false;
  return tool.partner ? validPaint(move.partner) : move.partner === 0;
}
