// Surveyed street trees outside Seoul, public/data/regional-street-trees/<gx>_<gz>.bin: one file per 16 km square, squares of 25 m
// along the roads the game plants. Built by scripts/bake-regional-street-trees.mjs from open files of data.go.kr.
// 'RGST', u16 version, u16 chunks, then for each 500 m chunk u16 its number (row * 32 + column), u16 n and n times u16 square * 8 + code.
// Codes as in the Seoul grid (src/street-trees.js): 1 ginkgo, 2 broadleaf, 3 conifer, 4 plane, 5 cherry. 7: surveyed, and no tree there.
export const TILE = 16000, CHUNK = 500, SQUARE = 25, NONE = 7, MAGIC = 0x54534752, VERSION = 1;
const ACROSS = TILE / CHUNK, IN = CHUNK / SQUARE;
const chunkId = (tx, tz) => (tz & (ACROSS - 1)) * ACROSS + (tx & (ACROSS - 1));
const squareId = (x, z, tx, tz) =>
  Math.floor((z - tz * CHUNK) / SQUARE) * IN + Math.floor((x - tx * CHUNK) / SQUARE);

export const tileId = (x, z) => Math.floor(x / TILE) + '_' + Math.floor(z / TILE);
// [chunk number, square number] of a place inside its tile
export function addressOf(x, z) {
  const tx = Math.floor(x / CHUNK), tz = Math.floor(z / CHUNK);
  return [chunkId(tx, tz), squareId(x, z, tx, tz)];
}

// -> code(x, z) of one tile: 1 to 5, 0 surveyed without a tree, -1 not surveyed. null: not a tile of this version
export function decodeTrees(buffer) {
  const view = new DataView(buffer);
  if (buffer.byteLength < 8 || view.getUint32(0, true) !== MAGIC || view.getUint16(4, true) !== VERSION) return null;
  // Store two surveys per byte in a single allocation per tile. A
  // zero slot means no survey. Tiny tiles need less than a full grid.
  const count = view.getUint16(6, true), capacity = ACROSS * ACROSS;
  if (count > capacity || buffer.byteLength < 8 + count * 4) return null;
  const slots = count < 6 ? null : count < 256 ? new Uint8Array(capacity) : new Uint16Array(capacity);
  const sparse = slots ? null : new Map();
  const width = IN * IN / 2;
  const codes = new Uint8Array(count * width);
  let at = 8, previousChunk = -1;
  for (let slot = 1; slot <= count; slot++) {
    if (at + 4 > buffer.byteLength) return null;
    const chunk = view.getUint16(at, true), n = view.getUint16(at + 2, true);
    at += 4;
    if (chunk <= previousChunk || chunk >= capacity || !n || n > IN * IN || at + 2 * n > buffer.byteLength) return null;
    previousChunk = chunk;
    if (slots) slots[chunk] = slot;
    else sparse.set(chunk, slot);
    const base = (slot - 1) * width;
    let previousSquare = -1;
    for (let i = 0; i < n; i++, at += 2) {
      const v = view.getUint16(at, true);
      // Survey files have one ordered entry per square. In particular,
      // never combine two duplicate species codes into a different tree.
      const square = v >> 3;
      if (square <= previousSquare || square >= IN * IN || !(v & 7) || (v & 7) === 6) return null;
      previousSquare = square;
      codes[base + (v >> 4)] |= (v & 7) << ((v & 8) >> 1);
    }
  }
  if (at !== buffer.byteLength) return null;
  return (x, z) => {
    const tx = Math.floor(x / CHUNK), tz = Math.floor(z / CHUNK);
    const chunk = chunkId(tx, tz);
    const slot = slots ? slots[chunk] : sparse.get(chunk);
    if (!slot) return -1;
    const square = squareId(x, z, tx, tz);
    const byte = codes[(slot - 1) * width + (square >> 1)];
    const code = (byte >> ((square & 1) * 4)) & 7;
    return !code ? -1 : code === NONE ? 0 : code;
  };
}
