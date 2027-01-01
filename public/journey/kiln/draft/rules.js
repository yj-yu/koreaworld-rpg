// Piece numbers encode a silhouette (row) and glaze (column).
export const form = piece => Math.floor(piece / 3);
export const hue = piece => piece % 3;
export const axes = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
];
export const edges = axes.flatMap(([a, b, c]) => [[a, b], [b, c]]);
export const exhibits = [
  { title: ['새벽 창가', 'Dawn window'], focus: [0, 4, 8], kind: hue, match: 0 },
  { title: ['저녁 가마', 'Evening kiln'], focus: [2, 4, 6], kind: hue, match: 1 },
  { title: ['연잎 연못', 'Lotus pond'], focus: [1, 4, 7], kind: hue, match: 2 },
  { title: ['국수 잔치', 'Noodle feast'], focus: [3, 4, 5], kind: form, match: 0 },
  { title: ['들꽃 세 송이', 'Three wildflowers'], focus: [0, 2, 7], kind: form, match: 1 },
  { title: ['겨울 곳간', 'Winter pantry'], focus: [1, 6, 8], kind: form, match: 2 },
];

export function harmonious(pieces, kind) {
  const count = new Set(pieces.map(kind)).size;
  return count === 1 || count === 3;
}

export function points(board, exhibit) {
  const bonds = [], lines = [], featured = [];
  for (const [a, b] of edges) {
    const x = board[a], y = board[b];
    if (x === null || y === null) continue;
    const value = Number(form(x) === form(y)) + Number(hue(x) === hue(y));
    if (value) bonds.push({ cells: [a, b], value });
  }
  for (const cells of axes) {
    const pieces = cells.map(i => board[i]);
    if (pieces.includes(null)) continue;
    const shapes = harmonious(pieces, form);
    const colors = harmonious(pieces, hue);
    if (shapes || colors) lines.push({ cells, shapes, colors, value: 3 * (Number(shapes) + Number(colors)) });
  }
  for (const i of exhibit.focus) {
    if (board[i] !== null && exhibit.kind(board[i]) === exhibit.match) featured.push(i);
  }
  const sum = rows => rows.reduce((n, row) => n + row.value, 0);
  const links = sum(bonds), sets = sum(lines), stars = featured.length * 4;
  return { bonds, lines, featured, links, sets, stars, total: links + sets + stars };
}

export function preview(board, exhibit, cell, piece) {
  if (!Number.isInteger(cell) || board[cell] !== null ||
      !Number.isInteger(piece) || piece < 0 || piece > 8) return null;
  const next = board.slice();
  next[cell] = piece;
  const before = points(board, exhibit);
  const after = points(next, exhibit);
  return {
    next, after, gain: after.total - before.total,
    links: after.links - before.links, sets: after.sets - before.sets,
    stars: after.stars - before.stars,
  };
}
