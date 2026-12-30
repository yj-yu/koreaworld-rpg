// Points of tree lines { x, z, code } -> the tiles of public/props/regional-trees/codec.js.
import { MAGIC, NONE, VERSION, addressOf, tileId } from '../../../public/props/regional-trees/codec.js';

// Two sides of a narrow road can share a square: the commoner code wins, and a tree wins over a gap.
const winner = votes => { let best = NONE; for (let code = 1; code < NONE; code++) if (votes[code] > (best === NONE ? 0 : votes[best])) best = code; return best; };

export function createTiles() {
  const tiles = new Map(), get = (m, k, make) => m.get(k) || m.set(k, make()).get(k);
  return {
    add({ x, z, code }) {
      const [chunk, square] = addressOf(x, z);
      get(get(get(tiles, tileId(x, z), () => new Map()), chunk, () => new Map()), square, () => new Uint16Array(8))[code]++;
    },
    // Map id -> bytes, in a fixed order
    pack() {
      const byNumber = (a, b) => a[0] - b[0], out = new Map();
      for (const [id, chunks] of [...tiles].sort((a, b) => a[0] < b[0] ? -1 : 1)) {
        const words = [MAGIC & 0xffff, MAGIC >>> 16, VERSION, chunks.size];
        for (const [chunk, squares] of [...chunks].sort(byNumber)) {
          words.push(chunk, squares.size);
          for (const [square, votes] of [...squares].sort(byNumber)) words.push(square * 8 + winner(votes));
        }
        const bytes = Buffer.alloc(words.length * 2);
        words.forEach((w, i) => bytes.writeUInt16LE(w, i * 2));
        out.set(id, bytes);
      }
      return out;
    },
  };
}
