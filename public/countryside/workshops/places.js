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
      const turn = Math.round((p.yaw % TURN + TURN) % TURN / TURN * STEPS) % STEPS;
      return [p.x - x, p.z - z, kindOf(p.kind) * STEPS + turn];
    });
    const signs = places.filter(p => p.kind === 'gate').map(p => p.sign);
    return signs.length ? [area, x, z, numbers, signs] : [area, x, z, numbers];
  });
}

export function decodeWorks(rows) {
  const out = [];
  for (const [area, x, z, numbers, signs = []] of rows) {
    const [sido, county] = area.split('|');
    let gates = 0;
    for (let i = 0; i < numbers.length; i += 3) {
      const kind = KINDS[Math.floor(numbers[i + 2] / STEPS)];
      const p = { x: x + numbers[i], z: z + numbers[i + 1], yaw: numbers[i + 2] % STEPS / STEPS * TURN, kind: kind.id, r: kind.r, sido, county };
      if (kind.id === 'gate') p.sign = signs[gates++];
      out.push(p);
    }
  }
  return out;
}

/** near(x, z, r) answers the yards whose circle comes within r metres, always the same objects */
export function createWorks(rows) {
  const all = decodeWorks(rows);
  const cells = new Map();
  const widest = Math.max(...KINDS.map(k => k.r));
  for (const p of all) {
    const k = Math.floor(p.x / CELL) + ',' + Math.floor(p.z / CELL);
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(p);
  }
  return {
    all,
    near(x, z, r) {
      const out = [];
      const far = r + widest;
      for (let i = Math.floor((x - far) / CELL); i <= Math.floor((x + far) / CELL); i++) {
        for (let j = Math.floor((z - far) / CELL); j <= Math.floor((z + far) / CELL); j++) {
          for (const p of cells.get(i + ',' + j) || []) if (Math.hypot(p.x - x, p.z - z) < r + p.r) out.push(p);
        }
      }
      return out;
    },
  };
}
