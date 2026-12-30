// In a dense 16 km tile, index the offsets of the rows in each square. Only
// visiting the square creates its sites, shared until the store drops the tile.
import { tileReader } from './format.js';

const BATCH = 4096; // just scanning numbers, no geometry, keys or site objects

/** For store.js. The reach must cover every site (checked against the baked tiles).
 * decode must not retain its input: the same scratch row is reused throughout. */
export function squareIndex(most, valid) {
  return (bytes, x, z, squareOf, decode, current) => scan(bytes, x, z, squareOf, decode, current, most, valid);
}

async function scan(bytes, x, z, squareOf, decode, current, most, valid) {
  let reader = tileReader(bytes);
  const squares = new Map();
  const row = [];
  for (let i = 0; i < reader.count; i++) {
    if (i && i % BATCH === 0) {
      await new Promise(done => { setTimeout(done); });
      if (!current()) return;
    }
    const offset = reader.offset();
    reader.row(row);
    if (!valid(row)) throw new Error('invalid ground row');
    const key = squareOf(x + row[0] / 10, z + row[1] / 10);
    if (!squares.has(key)) squares.set(key, []);
    squares.get(key).push(offset);
  }
  reader.finish();
  let remaining = squares.size;

  function get(key) {
    const list = squares.get(key);
    if (list && typeof list[0] === 'number') {
      for (let i = 0; i < list.length; i++) {
        reader.row(row, list[i]);
        list[i] = decode(row, x + row[0] / 10, z + row[1] / 10);
      }
      if (--remaining === 0) reader = null; // All squares visited: the buffer can go.
    }
    return list;
  }
  return { of: { get }, most };
}
