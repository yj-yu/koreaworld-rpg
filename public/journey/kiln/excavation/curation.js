import { grounds } from './sites.js';
import { resume } from './rim.js';
import { oriented } from './joins.js';

export const catalogue = grounds.flatMap((ground, index) =>
  ground.finds.map((name, depth) => ({
    index, depth, name, origin: ground.title, size: ground.counts[depth],
    id: index * 3 + depth,
  })));

export function inventory(records) {
  return catalogue.map(entry => {
    const game = records.find(({ puzzle }) =>
      puzzle.index === entry.index && !puzzle.variant && puzzle.depth === entry.depth);
    if (!game?.status.complete) return { ...entry };
    const marks = game.layout.map(value => oriented(game.puzzle, value).right);
    return { ...entry, game, marks };
  });
}

// Visitors follow a serpentine path, turning around at the far end.
// The first three plinths fill from the left. The fourth is below the third.
export const trail = [0, 1, 2, 5, 4, 3];
export const themes = [
  ['가마터 순례', 'Kiln pilgrimage'],
  ['꽃잎과 균열', 'Petals and cracks'],
  ['땅속의 시간', 'Time beneath the soil'],
];

export function relation(a, b, theme) {
  const common = a.marks.filter(mark => b.marks.includes(mark));
  const contrast = a.index !== b.index;
  const level = b.depth - a.depth;
  const gap = Math.abs(b.size - a.size);
  const petals = a.index + a.depth === b.index + b.depth;
  const bonuses = [
    [contrast ? 2 : 0, gap === 1 ? 2 : 0],
    [petals ? 3 : 0, gap >= 2 ? 2 : 0],
    [level === 1 ? 4 : 0, !contrast ? 2 : 0],
  ][theme];
  const bridge = Math.min(2, common.length);
  return { common, bonuses, bridge, points: bridge + bonuses[0] + bonuses[1] };
}

function values(items, theme) {
  return items.map(a => items.map(b => relation(a, b, theme)));
}

function evaluate(order, table) {
  const links = [];
  let points = 0;
  for (let i = 1; i < order.length; i++) {
    const edge = table[order[i - 1]][order[i]];
    links.push(edge);
    points += edge.points;
  }
  return { points, links };
}

// Find a best route preserving pinned plinths. On a tie prefer moving
// fewer pieces, so a hint will leave an optimal display untouched.
export function plan(items, theme, pinned = []) {
  const n = items.length;
  if (!n || n > trail.length || !themes[theme] || !Number.isInteger(theme) ||
      items.some(item => !item?.game || !item.marks) ||
      new Set(items.map(item => item.id)).size !== n ||
      pinned.some(i => !Number.isInteger(i) || i < 0 || i >= n)) return null;
  const table = values(items, theme);
  const order = items.map((_, i) => i);
  const actual = evaluate(order, table);
  const fixed = new Set(pinned);
  const path = [];
  let peak = -1, count = 0, changes = Infinity, best;
  function visit(used, score, moved) {
    const index = path.length;
    if (index === n) {
      if (score < peak) return;
      if (score > peak) {
        peak = score;
        count = 0;
        changes = Infinity;
      }
      count++;
      if (moved < changes) {
        changes = moved;
        best = path.slice();
      }
      return;
    }
    for (const i of order) {
      if (used & (1 << i)) continue;
      if (i !== index && (fixed.has(index) || fixed.has(i))) continue;
      const extra = index ? table[path[index - 1]][i].points : 0;
      path.push(i);
      visit(used | (1 << i), score + extra, moved + Number(i !== index));
      path.pop();
    }
  }
  visit(0, 0, 0);
  const first = best.findIndex((i, at) => i !== at);
  return {
    ...actual, peak, count, changes, order: best,
    hint: first < 0 ? null : [first, best[first]],
  };
}

export function encodeExhibit(items, theme) {
  if (!plan(items, theme)) return null;
  return ['KEG1', theme, ...items.map(item => item.game.code)].join('|');
}

// Guest shows are read-only. Replay the original moves for every object,
// keeping even an imported perfect score out of the local collection.
export function decodeExhibit(code) {
  if (typeof code !== 'string' || code.length > 1920) return null;
  const [tag, raw, ...codes] = code.split('|');
  if (tag !== 'KEG1' || !codes.length || codes.length > trail.length) return null;
  const theme = Number(raw);
  const games = codes.map(resume);
  if (games.some(game => !game?.status.complete || game.puzzle.variant)) return null;
  const list = inventory(games);
  const items = games.map(game => list.find(item => item.game === game));
  if (encodeExhibit(items, theme) !== code) return null;
  return { items, theme };
}

export function arrangement() {
  let sequence = [], fixed = [], cursor = 0;
  const frames = [{ sequence, fixed }];
  function save(next, locks) {
    if (sequence.length === next.length && sequence.every((item, i) => item === next[i]) && fixed.join() === locks.join()) return false;
    sequence = next;
    fixed = locks;
    frames.splice(++cursor, Infinity, { sequence, fixed });
    if (frames.length > 64) {
      frames.shift();
      cursor--;
    }
    return true;
  }
  function seek(index) {
    if (!frames[index]) return false;
    cursor = index;
    ({ sequence, fixed } = frames[cursor]);
    return true;
  }
  function reorder(order) {
    if (order.length !== sequence.length || new Set(order).size !== sequence.length ||
        order.some(i => !Number.isInteger(i) || !sequence[i]) ||
        fixed.some(i => order[i] !== i)) return false;
    return save(order.map(i => sequence[i]), fixed);
  }
  return {
    get items() { return sequence.slice(); },
    get pinned() { return fixed.slice(); },
    get canUndo() { return cursor > 0; },
    get canRedo() { return cursor + 1 < frames.length; },
    undo: () => seek(cursor - 1),
    redo: () => seek(cursor + 1),
    add(item) {
      if (!item?.game || sequence.length >= trail.length ||
          sequence.some(old => old.id === item.id)) return false;
      return save([...sequence, item], fixed);
    },
    remove(index) {
      if (!Number.isInteger(index) || !sequence[index] || fixed.some(i => i >= index)) return false;
      return save(sequence.filter((_, i) => i !== index), fixed);
    },
    pin(index) {
      if (!Number.isInteger(index) || !sequence[index]) return false;
      return save(sequence, fixed.includes(index) ? fixed.filter(i => i !== index) : [...fixed, index]);
    },
    swap(a, b) {
      if (![a, b].every(i => Number.isInteger(i) && sequence[i])) return false;
      const order = sequence.map((_, i) => i);
      [order[a], order[b]] = [b, a];
      return reorder(order);
    },
    reorder,
    clear: () => save([], []),
  };
}
