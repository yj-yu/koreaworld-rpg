// Surveyed street trees outside Seoul, public/data/regional-street-trees/<gx>_<gz>.bin: one file per 16 km square, squares of 25 m
// along the roads the game plants. Built by scripts/bake-regional-street-trees.mjs from open files of data.go.kr.
// 'RGST', u16 version, u16 chunks, then for each 500 m chunk u16 its number (row * 32 + column), u16 n and n times u16 square * 8 + code.
// Codes as in the Seoul grid (src/street-trees.js): 1 ginkgo, 2 broadleaf, 3 conifer, 4 plane, 5 cherry. 7: surveyed, and no tree there.
export const TILE = 16000, CHUNK = 500, SQUARE = 25, NONE = 7, MAGIC = 0x54534752, VERSION = 1;
const ACROSS = TILE / CHUNK, IN = CHUNK / SQUARE;

export const tileId = (x, z) => Math.floor(x / TILE) + '_' + Math.floor(z / TILE);
// [chunk number, square number] of a place inside its tile
export function addressOf(x, z) {
  const tx = Math.floor(x / CHUNK), tz = Math.floor(z / CHUNK), across = ACROSS - 1;
  return [(tz & across) * ACROSS + (tx & across), Math.floor((z - tz * CHUNK) / SQUARE) * IN + Math.floor((x - tx * CHUNK) / SQUARE)];
}

// -> code(x, z) of one tile: 1 to 5, 0 surveyed without a tree, -1 not surveyed. null: not a tile of this version
export function decodeTrees(buffer) {
  const view = new DataView(buffer), chunks = new Map();
  if (buffer.byteLength < 8 || view.getUint32(0, true) !== MAGIC || view.getUint16(4, true) !== VERSION) return null;
  let at = 8;
  for (let left = view.getUint16(6, true); left > 0; left--) {
    const squares = new Uint8Array(IN * IN), n = view.getUint16(at + 2, true);
    chunks.set(view.getUint16(at, true), squares);
    at += 4;
    for (let i = 0; i < n; i++, at += 2) { const v = view.getUint16(at, true); squares[v >> 3] = v & 7; }
  }
  return (x, z) => {
    const [chunk, square] = addressOf(x, z), code = chunks.get(chunk)?.[square];
    return !code ? -1 : code === NONE ? 0 : code;
  };
}
