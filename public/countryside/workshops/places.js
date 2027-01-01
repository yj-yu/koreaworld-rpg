import { pointIndex } from '../compact.js';

// The yards of public/data/country/workshops.json: what is made there, how they are written down and which are near.
// A row is ['sido|county', x, z, numbers, signs]: the middle of a group of yards, then three whole numbers for every yard, metres east and south of that middle and, in one
// number, its kind and the way it looks (256 steps, as sculpt() turns +z). The front looks away from the wall behind it, or at the road where there is none.
// signs: the names on the boards of the entrances in the group, in their order.
const STEPS = 256;
const TURN = Math.PI * 2;
const CELL = 1000; // metres: side of the squares the yards are kept in

/** What is made or handled in a yard, and the free ground round its middle in metres. The order is part of the file format */
export const KINDS = [
  { id: 'goods', r: 8 },     // any workshop: wrapped goods, empty pallets, a rack, the office in a container
  { id: 'metal', r: 8 },     // steel and machine parts: dust collector, pipes, beams, bin for turnings
  { id: 'rice', r: 10 },     // rice processing complex: silos and elevator
  { id: 'mix', r: 11 },      // ready-mixed concrete
  { id: 'saw', r: 8.5 },     // saw mill
  { id: 'stone', r: 9 },     // stone yard
  { id: 'block', r: 8 },     // cement blocks, pavers and rings for shafts
  { id: 'onggi', r: 7.5 },   // pottery
  { id: 'fruit', r: 8.5 },   // sorting centre for apples
  { id: 'brine', r: 7 },     // salted seafood
  { id: 'ginseng', r: 7 },   // washing and drying of ginseng
  { id: 'scrap', r: 8 },     // scrap dealer
  { id: 'gate', r: 4.5 },    // entrance of an industrial park
  { id: 'scale', r: 8.5 },   // weighbridge
];
export const kindOf = id => KINDS.findIndex(k => k.id === id);

/** groups: [{ area, places: [{ x, z, yaw, kind, sign }] }] with kind an id of KINDS, x and z whole metres */
export function encodeWorks(groups) {
  return groups.map(({ area, places }) => {
    const x = Math.round(places.reduce((s, p) => s + p.x, 0) / places.length);
    const z = Math.round(places.reduce((s, p) => s + p.z, 0) / places.length);
    const numbers = places.flatMap(p => {
      // Check the packed index format at bake time, before a typed array could truncate a value.
      const kind = kindOf(p.kind);
      if (p.x !== (p.x | 0) || p.z !== (p.z | 0)) throw new RangeError(area + ': expected signed 32-bit metre coordinates');
      if (kind < 0 || kind * STEPS >= 65536 || !Number.isFinite(p.yaw)) throw new RangeError(area + ': invalid workshop kind or heading');
      const turn = Math.round((p.yaw % TURN + TURN) % TURN / TURN * STEPS) % STEPS;
      return [p.x - x, p.z - z, kind * STEPS + turn];
    });
    const signs = places.filter(p => p.kind === 'gate').map(p => p.sign);
    return signs.length ? [area, x, z, numbers, signs] : [area, x, z, numbers];
  });
}

function yard(area, x, z, code, sign) {
  const split = area.indexOf('|');
  const sido = area.slice(0, split), county = area.slice(split + 1);
  const kind = KINDS[Math.floor(code / STEPS)];
  const p = { x, z, yaw: code % STEPS / STEPS * TURN, kind: kind.id, r: kind.r, sido, county };
  if (kind.id === 'gate') p.sign = sign;
  return p;
}

export function decodeWorks(rows) {
  const out = [];
  for (const [area, x, z, numbers, signs] of rows) {
    let gate = 0;
    for (let i = 0; i < numbers.length; i += 3) {
      const p = yard(area, x + numbers[i], z + numbers[i + 1], numbers[i + 2], signs?.[gate]);
      if (p.kind === 'gate') gate++;
      out.push(p);
    }
  }
  return out;
}

/** The game keeps only recent yards and their hourly layouts. Inventory tools
 * use the default limit so all and near share the same objects throughout. */
export function createWorks(rows, limit = Infinity) {
  const count = rows.reduce((n, row) => n + row[3].length / 3, 0);
  // Keep the integer world coordinates, kind and heading without holding
  // on to every nested JSON row. Only industrial entrances carry a sign.
  const xy = new Int32Array(count * 2), code = new Uint16Array(count);
  const group = rows.length <= 65536 ? new Uint16Array(count) : new Uint32Array(count);
  const areas = new Array(rows.length), signs = new Map();
  const entrance = kindOf('gate');
  for (let g = 0, n = 0; g < rows.length; g++) {
    const row = rows[g], numbers = row[3];
    areas[g] = row[0];
    let gate = 0;
    for (let i = 0; i < numbers.length; i += 3, n++) {
      group[n] = g;
      xy[n * 2] = row[1] + numbers[i];
      xy[n * 2 + 1] = row[2] + numbers[i + 1];
      code[n] = numbers[i + 2];
      if (Math.floor(code[n] / STEPS) === entrance) signs.set(n, row[4]?.[gate++]);
    }
  }
  // A group can straddle several cells. Index individual yards in file
  // order and check their radius before allocating any layout or strings.
  const xAt = n => xy[n * 2], zAt = n => xy[n * 2 + 1];
  // Surveying the ground checks hundreds of collisions. Preserve that
  // first answer across trips, independently of the disposable layout.
  const ground = [];
  const index = pointIndex(count, CELL, xAt, zAt, n => {
    const sign = Math.floor(code[n] / STEPS) === entrance ? signs.get(n) : undefined;
    const p = yard(areas[group[n]], xAt(n), zAt(n), code[n], sign);
    if (limit !== Infinity) {
      const bits = ground[n];
      if (bits) {
        const side = bits[0], free = new Uint8Array(side * side);
        for (let i = 0; i < free.length; i++) free[i] = bits[1 + (i >> 3)] >> (i & 7) & 1;
        p.grid = { n: (side - 1) / 2, side, free };
      } else {
        p.remember = ({ side, free }) => {
          const bits = ground[n] = new Uint8Array(1 + Math.ceil(free.length / 8));
          bits[0] = side;
          for (let i = 0; i < free.length; i++) bits[1 + (i >> 3)] |= free[i] << (i & 7);
          p.remember = null;
        };
      }
    }
    return p;
  }, limit);
  const widest = Math.max(...KINDS.map(k => k.r));
  return {
    get all() { return Array.from({ length: count }, (_, i) => index.get(i)); },
    clear: index.clear, retained: index.retained,
    near(x, z, r) {
      const out = [];
      const far = r + widest;
      for (let i = Math.floor((x - far) / CELL); i <= Math.floor((x + far) / CELL); i++) {
        for (let j = Math.floor((z - far) / CELL); j <= Math.floor((z + far) / CELL); j++) {
          for (let n = index.first(i, j); n >= 0; n = index.next(n)) {
            const dx = xAt(n) - x, dz = zAt(n) - z;
            if (Math.abs(dx) >= far || Math.abs(dz) >= far) continue;
            const kind = KINDS[Math.floor(code[n] / STEPS)];
            if (Math.hypot(dx, dz) < r + kind.r) out.push(index.get(n));
          }
        }
      }
      return out;
    },
  };
}
