import { imprint } from '../ornament.js';

// An unrolled inlay is three rows of eight marks. The kiln's foot is
// drawn at the bottom, so the indexing here is the reverse of imprint.
export const width = 8, height = 3;
const layouts = [
  ['AAABBBCC', 'ADDBEEFC', 'DDDEEFFC'],
  ['AAABCCDD', 'EABBFFGD', 'EEBBFFGG'],
  ['ABBBCCDD', 'ABEFCCDG', 'AEEFFGGG'],
  ['AABBCCCD', 'EAABFFCD', 'EEEGGGGD'],
  ['AABBCCDD', 'EABFFCDG', 'EEBHHGGG'],
  ['AABBBCCD', 'EAABCCDD', 'EEFFFGGG'],
];

function normalize(cells) {
  const minX = Math.min(...cells.map(p => p.x));
  const minY = Math.min(...cells.map(p => p.y));
  return cells.map(({ x, y, mark }) => ({ x: x - minX, y: y - minY, mark }))
    .sort((a, b) => a.y - b.y || a.x - b.x);
}

export function rotate(cells) {
  return normalize(cells.map(({ x, y, mark }) => ({ x: -y, y: x, mark })));
}

function variants(cells) {
  const forms = [normalize(cells)];
  while (forms.length < 4) forms.push(rotate(forms.at(-1)));
  return forms;
}

export function fracture(order) {
  const chart = imprint(order, [0, 0, 0]).reverse().join('');
  const layout = layouts[order.seed % layouts.length];
  const pieces = new Map();
  let seed = order.seed + 37;
  function pick(n) {
    seed = (seed * 48271) % 2147483647;
    return Math.floor(seed * n / 2147483647);
  }
  const mirror = pick(2), flip = pick(2);
  for (let index = 0; index < chart.length; index++) {
    const x = index % width, y = Math.floor(index / width);
    const id = layout[flip ? height - 1 - y : y][mirror ? width - 1 - x : x];
    if (!pieces.has(id)) pieces.set(id, []);
    pieces.get(id).push({ x, y, mark: chart[index] });
  }
  const fragments = Array.from(pieces.values(), cells => variants(variants(cells)[pick(4)]));
  for (let i = fragments.length - 1; i > 0; i--) {
    const j = pick(i + 1);
    [fragments[i], fragments[j]] = [fragments[j], fragments[i]];
  }
  return { chart, fragments };
}

// The cursor attaches to the first occupied cell in the uppermost row.
// Empty corners of L pieces do not require a separate anchor.
export function project(puzzle, id, rotation, anchor) {
  if (![id, rotation, anchor].every(Number.isInteger) || anchor < 0 || anchor >= width * height) return null;
  const shape = puzzle.fragments[id]?.[rotation];
  if (!shape) return null;
  const x0 = anchor % width - shape[0].x;
  const y0 = Math.floor(anchor / width);
  const cells = [];
  let mask = 0, wrong = 0;
  for (const { x, y, mark } of shape) {
    const col = x0 + x, row = y0 + y;
    if (col < 0 || col >= width || row < 0 || row >= height) return null;
    const index = row * width + col;
    mask |= 1 << index;
    cells.push({ index, mark });
    wrong += Number(puzzle.chart[index] !== mark);
  }
  return { id, rotation, anchor, cells, mask, wrong };
}

export function alternatives(puzzle) {
  return puzzle.fragments.map((forms, id) => {
    const seen = new Set(), options = [];
    for (const rotation of [0, 1, 3, 2]) {
      for (let anchor = 0; anchor < width * height; anchor++) {
        const placement = project(puzzle, id, rotation, anchor);
        if (!placement || placement.wrong || seen.has(placement.mask)) continue;
        seen.add(placement.mask);
        options.push(placement);
      }
    }
    return options;
  });
}
