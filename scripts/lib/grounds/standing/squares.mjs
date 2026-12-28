// Things by squares of the land, to ask what lies near a place
const SIDE = 50;

/** put(thing, x0, z0, x1, z1): a thing with its box. near(x, z, r): the things whose box may come within r metres, each once */
export function createSquares() {
  const squares = new Map();
  const each = (x0, z0, x1, z1, f) => {
    for (let i = Math.floor(x0 / SIDE); i <= Math.floor(x1 / SIDE); i++) for (let j = Math.floor(z0 / SIDE); j <= Math.floor(z1 / SIDE); j++) f(i + ',' + j);
  };
  return {
    put(thing, x0, z0, x1, z1) {
      each(x0, z0, x1, z1, k => {
        if (!squares.has(k)) squares.set(k, []);
        squares.get(k).push(thing);
      });
    },
    near(x, z, r) {
      const out = new Set();
      each(x - r, z - r, x + r, z + r, k => {
        for (const t of squares.get(k) || []) out.add(t);
      });
      return out;
    },
  };
}
