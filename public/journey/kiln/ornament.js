// Symbols on each band have no smaller rotational period. The target
// is the same pattern on the vessel and on the unfolded tracing paper.
export const patterns = [
  { name: ['들꽃 무늬', 'Wildflowers'], bands: ['12001020', '30123013', '10200132'] },
  { name: ['연못', 'Lily pond'], bands: ['21020320', '13102130', '30310201'] },
  { name: ['솔바람', 'Pine wind'], bands: ['30032110', '23002131', '20130023'] },
  { name: ['조약돌', 'Pebbles'], bands: ['21200103', '33210310', '22100131'] },
  { name: ['은하수', 'Milky Way'], bands: ['02031121', '31010233', '00310210'] },
  { name: ['나비 무늬', 'Butterfly pattern'], bands: ['31213002', '02121033', '10332310'] },
];
export const pigments = [
  { name: ['청자빛', 'Sea green'], base: [90, 161, 149], ink: [27, 71, 70] },
  { name: ['쪽빛', 'Indigo'], base: [55, 96, 157], ink: [14, 30, 78] },
  { name: ['살구빛', 'Apricot'], base: [218, 151, 106], ink: [117, 52, 46] },
  { name: ['백자빛', 'Ivory'], base: [220, 226, 215], ink: [53, 89, 142] },
  { name: ['매화빛', 'Plum'], base: [168, 100, 126], ink: [76, 31, 64] },
];
const wrap = n => (n % 8 + 8) % 8;
const movements = [
  [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
  [[1, 1, 0], [0, 1, 1], [0, 0, 1]],
  [[1, 1, 0], [0, 1, -1], [1, 0, 2]],
];

export function offsets(order) {
  const out = [0, 3, 6].map(k => (order.seed >> k) & 7);
  if (out.every(n => n === 0)) out[order.shift] = 3;
  return out;
}

export function impact(order, id) {
  if (!Number.isInteger(id) || id < 0 || id > 5) return null;
  return movements[order.shift][id >> 1].map(n => id % 2 ? n : -n);
}

export function turn(order, positions, id) {
  const delta = impact(order, id);
  return delta && positions.map((n, i) => wrap(n + delta[i]));
}

export function rings(order, moves) {
  if (!Array.isArray(moves) || moves.length > 64) return null;
  let current = offsets(order);
  for (const id of moves) {
    current = turn(order, current, id);
    if (!current) return null;
  }
  return current;
}

export function imprint(order, positions) {
  return (order.motif ?? patterns[order.sign]).bands.map((strip, row) => {
    const i = wrap(-positions[row]);
    return strip.slice(i) + strip.slice(0, i);
  });
}

const tables = new Map();
export function steps(order, positions) {
  // A table is shared by every workshop with this gearing. Each move
  // has an exact inverse. Search backwards once, including wraparound.
  const key = order.shift;
  if (!tables.has(key)) {
    const queue = [[0, 0, 0]];
    const table = new Map([['000', []]]);
    for (const state of queue) {
      const tail = table.get(state.join(''));
      for (let id = 0; id < 6; id++) {
        const next = turn(order, state, id);
        const code = next.join('');
        if (table.has(code)) continue;
        table.set(code, [id ^ 1, ...tail]);
        queue.push(next);
      }
    }
    tables.set(key, table);
  }
  return tables.get(key).get(positions.join(''));
}
