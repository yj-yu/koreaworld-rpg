// Coordinates in cloth space, x right and y down. Orientation is a
// reflection in the original cloth followed by clockwise quarter turns.
export const pigments = ['r', 'b', 'g', 'y', 'w'];
export const palette = {
  r: ['홍색 천', 'Crimson', '#d85149'],
  b: ['쪽빛 천', 'Indigo', '#45599a'],
  g: ['비취색 천', 'Jade', '#25847d'],
  y: ['치자색 천', 'Gardenia', '#e6a639'],
  w: ['미색 천', 'Ivory', '#e4d7b8'],
};

export function silhouette(points, angle) {
  const cells = points.map(([x, y]) => {
    if (angle >= 4) x = -x;
    for (let i = 0; i < angle % 4; i++) [x, y] = [-y, x];
    return [x, y];
  });
  const left = Math.min(...cells.map(p => p[0]));
  const top = Math.min(...cells.map(p => p[1]));
  return cells.map(([x, y]) => [x - left, y - top]).sort(([x, y], [a, b]) => y - b || x - a);
}

export function orientations(points, reversible) {
  const unique = new Map();
  for (let angle = 0; angle < (reversible ? 8 : 4); angle++) {
    const cells = silhouette(points, angle);
    const signature = cells.flat().join('');
    if (!unique.has(signature)) unique.set(signature, { angle, cells });
  }
  return [...unique.values()];
}

function connected(cells) {
  const seen = new Set([cells[0]]);
  for (const [x, y] of seen) {
    for (const p of cells) if (Math.abs(x - p[0]) + Math.abs(y - p[1]) === 1) seen.add(p);
  }
  return seen.size === cells.length;
}

export function cutCloth(rows, dyes, fixed = '') {
  if (!Array.isArray(rows) || rows.length < 2 || rows.length > 7 ||
      typeof dyes !== 'string' || !/^[rbgyw]{2,14}$/.test(dyes) ||
      typeof fixed !== 'string' || /[^a-n]/.test(fixed)) return null;
  const width = rows[0]?.length;
  if (!(width >= 2 && width <= 7) || rows.some(r =>
    typeof r !== 'string' || r.length !== width || /[^a-n#]/.test(r))) return null;
  const map = rows.join('');
  const pieces = [...dyes].map((dye, i) => {
    const letter = String.fromCharCode(i + 97);
    const points = [];
    for (let j = 0; j < map.length; j++) {
      if (map[j] === letter) points.push([j % width, Math.floor(j / width)]);
    }
    if (!points.length || points.length > 9 || !connected(points)) return null;
    const reversible = !fixed.includes(letter);
    const forms = orientations(points, reversible);
    return { i, letter, dye, reversible, forms, size: points.length, points: forms[0].cells };
  });
  if (pieces.includes(null) || [...fixed].some(id => !map.includes(id))) return null;
  if (pieces.reduce((n, p) => n + p.size, 0) !== map.replaceAll('#', '').length) return null;
  return { pieces, width, height: rows.length, map };
}

export function makePattern(cloth, guide, seams = [], joins = []) {
  if (!cloth || !Array.isArray(guide) || guide.length !== cloth.height ||
      guide.some(row => typeof row !== 'string' || row.length !== cloth.width || /[^.rbgyw#]/.test(row))) return null;
  const marks = guide.join('');
  if ([...marks].some((m, i) => (m === '#') !== (cloth.map[i] === '#'))) return null;
  const edges = [];
  for (const [list, split] of [[seams, true], [joins, false]]) {
    if (!Array.isArray(list)) return null;
    for (const pair of list) {
      if (!Array.isArray(pair) || pair.length !== 2 || pair.some(i =>
        !Number.isInteger(i) || !marks[i] || marks[i] === '#')) return null;
      const [a, b] = pair;
      if (Math.abs(a % cloth.width - b % cloth.width) +
          Math.abs(Math.floor(a / cloth.width) - Math.floor(b / cloth.width)) !== 1) return null;
      if (edges.some(e => (a === e.a && b === e.b) || (a === e.b && b === e.a))) return null;
      edges.push({ a, b, split });
    }
  }
  const slots = [...marks].flatMap((m, i) => m === '#' ? [] : [i]);
  const pattern = { ...cloth, marks, slots, edges };
  const byPiece = cloth.pieces.map(piece => {
    const list = [];
    for (const form of piece.forms) for (const at of slots) {
      const placement = locate(pattern, piece.i, form.angle, at);
      if (!placement.error) list.push(placement);
    }
    return list;
  });
  const byTile = Array.from(marks, () => []);
  for (const placement of byPiece.flat()) for (const i of placement.cells) byTile[i].push(placement);
  return { ...pattern, byPiece, byTile };
}

// The anchor is the first occupied cell in reading order, even if
// the bounding rectangle has an empty corner.
export function locate(pattern, i, angle, at) {
  if (!Number.isInteger(i) || !Number.isInteger(at) || !pattern.marks[at]) return { error: 'bounds' };
  const piece = pattern.pieces[i];
  const form = piece?.forms.find(f => f.angle === angle);
  if (!form) return { error: 'angle' };
  const x = at % pattern.width - form.cells[0][0];
  const y = Math.floor(at / pattern.width);
  const cells = [];
  for (const [dx, dy] of form.cells) {
    const pos = (y + dy) * pattern.width + x + dx;
    if (x + dx < 0 || x + dx >= pattern.width || !pattern.marks[pos] || pattern.marks[pos] === '#') return { error: 'bounds' };
    if (pattern.marks[pos] !== '.' && pattern.marks[pos] !== piece.dye) return { error: 'dye' };
    cells.push(pos);
  }
  for (const { a, b, split } of pattern.edges) {
    const first = cells.includes(a), second = cells.includes(b);
    if (split && first && second) return { error: 'seam' };
    if (!split && first !== second) return { error: 'join' };
  }
  return { i, angle, at, cells };
}

export function layout(pattern, placements) {
  if (!Array.isArray(placements) || placements.length > pattern.pieces.length) return null;
  const board = Array(pattern.map.length).fill(-1);
  const used = new Set();
  const rows = [];
  for (const item of placements) {
    if (!item || used.has(item.i)) return null;
    const next = locate(pattern, item.i, item.angle, item.at);
    if (next.error || next.cells.some(c => board[c] >= 0)) return null;
    used.add(item.i);
    for (const c of next.cells) board[c] = item.i;
    rows.push(next);
  }
  return { rows, board, used, complete: used.size === pattern.pieces.length };
}

export function turnPiece(piece, angle, reflect) {
  const next = reflect ? (4 - angle % 4) % 4 + (angle < 4 ? 4 : 0) :
    (angle + 1) % 4 + (angle >= 4 ? 4 : 0);
  if (reflect && !piece.reversible) return angle;
  const shape = silhouette(piece.points, next).flat().join('');
  return piece.forms.find(f => f.cells.flat().join('') === shape).angle;
}

export function templateSolution(pattern) {
  return layout(pattern, pattern.pieces.map(piece => ({
    i: piece.i, at: pattern.map.indexOf(piece.letter), angle: 0,
  })));
}
