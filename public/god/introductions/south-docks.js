// A-D are pickups, a-d their matching stalls. A narrow lane (:) fits
// just one load. All layouts are fictional and independent of world meshes.
export const docks = {
  seoul: ['꽃시장', 'Flower market', '물통', 'Bucket', [
    '@.A..a', '.##.#.', 'B....b', '..##..',
  ]],
  sejong: ['복숭아밭', 'Peach orchard', '수확 상자', 'Fruit crate', [
    'A...#b', '.##.#.', '@..:..', '.##.#.', 'B...#a',
  ]],
  daejeon: ['역 앞 빵집', 'Station bakery', '빵 바구니', 'Bread tray', [
    '...#..', '@A.:.b', '#.##.a', '.B.:..', 'C....c',
  ]],
  iksan: ['쌀 창고', 'Rice depot', '쌀 포대', 'Rice sack', [
    'A.#..a', '..:.#.', 'c#@.B.', '.#:#.#', 'C..b..',
  ]],
  jeonju: ['콩나물 시장', 'Sprout market', '채반', 'Strainer', [
    'a..B.c', '#.##.#', '..A:@.', '.#..#.', 'b.:.C.',
  ]],
  gwangju: ['골목 떡집', 'Rice cake shop', '떡 상자', 'Cake box', [
    '..a#B.', 'A#.:.c', '.#.#..', '..@.#.', 'C#.:.b', '...#..',
  ]],
  naju: ['배 과수원', 'Pear orchard', '배 상자', 'Pear crate', [
    'a.#.Db', '..:..#', 'C#.#.c', '.A@.B.', '.#:#.#', 'd.....',
  ]],
  mokpo: ['그물 부두', 'Fishing quay', '그물 꾸러미', 'Net bundle', [
    'A...#d', '.##.:.', 'a.B.##', '.#@.C.', 'D.:##.', '.c...b',
  ]],
  haenam: ['고구마밭', 'Sweet potato field', '수확 자루', 'Harvest bag', [
    'A..#b.', '.#D:.a', 'B.:#..', '.#@.#C', 'c..:#.', '.#..d.',
  ]],
};

export const moves = ['U', 'R', 'D', 'L'];
export const maxActions = 160;
const letters = 'ABCD';
export function layout(town, second = false) {
  const source = docks[town]?.[4];
  if (!source) return null;
  // At the afternoon handover the return loads go back the other way.
  const tiles = source.join('').replace(/[a-dA-D]/g, c => !second ? c :
    c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase());
  const goods = Array.from(letters).filter(c => tiles.includes(c)).join('');
  return { tiles, width: source[0].length, start: tiles.indexOf('@'), goods, town, second };
}

export const newCart = board => ({ pos: board.start, stack: '', delivered: '' });
export const finished = (board, s) => board.goods.length === s.delivered.length;

export function neighbour(board, pos, move, height) {
  const { width, tiles } = board;
  const col = pos % width;
  if (move === 'L' && !col || move === 'R' && col === width - 1) return -1;
  const next = pos + ({ U: -width, D: width, L: -1, R: 1 })[move];
  if (!Number.isInteger(next) || !tiles[next] || tiles[next] === '#') return -1;
  return height >= 2 && tiles[next] === ':' ? -1 : next;
}

export function interact(board, s) {
  const tile = board.tiles[s.pos];
  if (board.goods.includes(tile)) {
    if (s.stack.includes(tile) || s.delivered.includes(tile)) return 'gone';
    if (s.stack.length === 2) return 'full';
    return 'load';
  }
  if (board.goods.includes(tile.toUpperCase())) {
    const item = tile.toUpperCase();
    if (s.delivered.includes(item)) return 'done';
    if (s.stack.at(-1) === item) return 'drop';
    return s.stack.includes(item) ? 'buried' : 'missing';
  }
  return 'floor';
}

export function roll(board, s, key) {
  if (finished(board, s)) return null;
  if (key === 'X') {
    const kind = interact(board, s);
    if (kind === 'load') return { ...s, stack: s.stack + board.tiles[s.pos] };
    if (kind === 'drop') return { ...s, stack: s.stack.slice(0, -1),
      delivered: s.delivered + s.stack.at(-1) };
    return null;
  }
  if (!moves.includes(key)) return null;
  const pos = neighbour(board, s.pos, key, s.stack.length);
  return pos < 0 ? null : { ...s, pos };
}

export function cartReplay(board, code) {
  if (!board || typeof code !== 'string' || code.length > maxActions) return null;
  let s = newCart(board);
  for (const key of code) {
    s = roll(board, s, key);
    if (!s) return null;
  }
  return s;
}

// A tap moves the cart but never picks up a crate on the way.
export function reach(board, s) {
  const paths = new Map([[s.pos, '']]);
  for (const [pos, path] of paths) {
    for (const key of moves) {
      const next = neighbour(board, pos, key, s.stack.length);
      if (next >= 0 && !paths.has(next)) paths.set(next, path + key);
    }
  }
  return paths;
}

// Every interaction permanently advances one parcel. Shortest routes
// between successive interactions therefore give an acyclic search.
const memo = new WeakMap();
export function route(board, s) {
  if (finished(board, s)) return '';
  if (!memo.has(board)) memo.set(board, new Map());
  const answers = memo.get(board);
  const key = [s.pos, s.stack, [...s.delivered].sort().join('')].join('/');
  if (answers.has(key)) return answers.get(key);
  let best = null;
  for (const [pos, path] of reach(board, s)) {
    const next = roll(board, { ...s, pos }, 'X');
    if (!next) continue;
    const suffix = route(board, next);
    if (suffix === null) continue;
    const code = path + 'X' + suffix;
    if (best === null || code.length < best.length) best = code;
  }
  answers.set(key, best);
  return best;
}

export function receipt(board, code) {
  const s = cartReplay(board, code);
  if (!s || !finished(board, s)) return null;
  const par = route(board, newCart(board)).length;
  const extra = code.length - par;
  const bonus = extra === 0 ? 1200 : extra <= 5 ? 900 : 600;
  return { par, extra, bonus, code };
}
