import { dial } from './mechanism.js';

// A dot is a punched window, x is opaque paper. A small library of
// hand-cut sheets can be stacked in different ways on the same frame.
const sheets = {
  wing: [
    '..x..',
    'x...x',
    '...x.',
    '.x...',
    '..xx.'
  ],
  wave: [
    'x...x',
    '..x..',
    '.x...',
    '.x..x',
    '...x.'
  ],
  star: [
    '.x.x.',
    '.....',
    '.x..x',
    'x...x',
    '..x..'
  ],
  gate: [
    '..x.x..',
    'x.....x',
    '.xx..x.',
    '...x...',
    '.x...x.',
    'x...x..',
    '..xx...'
  ],
  leaf: [
    '.x..x..',
    '...x..x',
    'x.x....',
    '.x...x.',
    '..x..x.',
    'x...x..',
    '.x...x.'
  ],
  cloud: [
    'x..x..x',
    '....x..',
    '.x....x',
    '..x..x.',
    'x...x..',
    '.x.x...',
    '..x...x'
  ],
  seed: [
    '....x..',
    '.x..x.x',
    '..x....',
    'x....x.',
    '..x.x..',
    '.x....x',
    '....x..'
  ],
  weave: [
    'x....x.',
    '..x....',
    'x..x..x',
    '..x....',
    '.x..x..',
    '...x..x',
    '.x...x.'
  ]
};

function layer(name, turn, flip = null, gear = 0) {
  return { rows: sheets[name], turn, flip, gear };
}
function design(title, lesson, layers, aligned) {
  return { title, lesson, layers, aligned };
}

export const designs = [
  design(['첫 창호', 'First lattice'],
    ['종이를 오른쪽으로 돌려 보세요. 빈 마름모에는 빛이 필요하고 엑스 표시는 빛이 넘쳐요.',
      'Turn the sheet clockwise. Empty diamonds need light. Crosses mark unwanted light.'],
    [layer('wing', 0)], [1]),
  design(['나비의 날개', 'Butterfly wings'],
    ['두 장을 겹쳐요. 같은 칸에 두 구멍이 다 있어야 빛이 통과해요.',
      'Stack two sheets. Light passes only where both have a hole in the same cell.'],
    [layer('wing', 3), layer('wave', 0)], [1, 3]),
  design(['접은 별', 'Folded star'],
    ['B를 뒤집으면 좌우가 바뀌어요. 먼저 종이를 뒤집고 그다음 회전 각도를 적용해요.',
      'Flip B to exchange left and right. A sheet is flipped before its rotation is applied.'],
    [layer('star', 2), layer('wing', 1, 0)], [0, 2, 1]),
  design(['안뜰의 두 문', 'Courtyard doors'],
    ['큰 종이 두 장이에요. 어두운 칸을 골라 어느 종이에 구멍이 없는지 확인해요.',
      'These are larger sheets. Inspect a dark cell to see which sheet blocks it.'],
    [layer('gate', 1, 0), layer('leaf', 3, 1)], [3, 1, 0, 0]),
  design(['바람에 도는 창', 'Turning in a breeze'],
    ['A를 돌리면 B도 같은 방향으로 돌아요. B 손잡이는 B만 돌려요.',
      'Turning A also turns B with it. The B dial adjusts B alone.'],
    [layer('leaf', 0), layer('cloud', 2, 1, 1), layer('seed', 0)], [2, 1, 0, 3]),
  design(['어긋난 씨앗', 'Scattered seeds'],
    ['B가 회전하면 C는 거꾸로 돌아요. 뒤집기는 다른 종이에 전달되지 않아요.',
      'When B turns, C turns the other way. Flipping a sheet does not affect any other sheet.'],
    [layer('seed', 1, 0), layer('weave', 2, 1), layer('gate', 3, 0, -1)], [3, 1, 0, 0, 1, 1]),
  design(['한 줄에 묶인 구름', 'Clouds on a string'],
    ['A의 회전은 B를 거쳐 C에도 전해져요. D는 따로 움직여요.',
      'A turns B, which in turn drives C. D moves independently.'],
    [layer('cloud', 2, 0), layer('gate', 1, null, -1), layer('weave', 3, 0, 1), layer('leaf', 2)],
    [0, 1, 2, 1, 1, 0]),
  design(['네 겹의 밤', 'Four layers of night'],
    ['A와 B는 같은 방향, C는 B와 반대 방향, D는 C와 같은 방향으로 움직여요.',
      'A and B turn together. C turns against B. D follows C.'],
    [layer('weave', 2, 0), layer('gate', 0, 1, 1), layer('seed', 1, 0, -1), layer('cloud', 3, 1, 1)],
    [0, 1, 3, 0, 3, 1, 1, 0])
];

export function punch(rows, turns, flip) {
  const n = rows.length;
  if (!n || rows.some(row => row.length !== n || /[^.x]/.test(row)) ||
      !Number.isInteger(turns) || turns < 0 || turns > 3 || typeof flip !== 'boolean') {
    throw new RangeError('Invalid stencil');
  }
  let mask = 0n;
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      if (rows[row][col] !== '.') continue;
      let x = flip ? n - col - 1 : col, y = row;
      for (let i = 0; i < turns; i++) [x, y] = [n - 1 - y, x];
      mask |= 1n << BigInt(y * n + x);
    }
  }
  return mask;
}

export function open(mask, index) {
  return !!(mask & (1n << BigInt(index)));
}

export function stack(layers, state) {
  const plates = [];
  let angle = 0;
  for (const { turnId, flipId, gear, masks } of layers) {
    angle = (state[turnId] + gear * angle + 4) % 4;
    const mirrored = flipId >= 0 && state[flipId] === 1;
    plates.push({ angle, mirrored, mask: masks[angle + (mirrored ? 4 : 0)] });
  }
  const lit = plates.map(p => p.mask).reduce((a, b) => a & b);
  return { plates, lit };
}

// Intersect as each layer is added. Once a desired ray is blocked,
// deeper layers cannot restore it. Keep all admissible alignments so
// hints need not undo an alternative correct symmetry.
function align(layers, target, n) {
  const answers = [];
  const position = [];
  function search(i, previous, lit) {
    if (i === layers.length) {
      if (lit === target) answers.push(position.slice());
      return;
    }
    const { masks, gear, turnId, flipId } = layers[i];
    for (let turn = 0; turn < 4; turn++) {
      position[turnId] = turn;
      const angle = (turn + gear * previous + 4) % 4;
      for (let flip = 0; flip <= (flipId < 0 ? 0 : 1); flip++) {
        if (flipId >= 0) position[flipId] = flip;
        const next = lit & masks[angle + flip * 4];
        if ((next & target) === target) search(i + 1, angle, next);
      }
    }
  }
  search(0, 0, (1n << BigInt(n * n)) - 1n);
  return answers;
}

export function lantern(level) {
  const design = designs[level];
  const n = design.layers[0].rows.length;
  const controls = [];
  const layers = design.layers.map(({ rows, turn, flip, gear }, owner) => {
    const turnId = controls.length;
    controls.push(dial(['회전', 'Turn'], 4, turn, 'turn', owner, true));
    const flipId = flip === null ? -1 : controls.length;
    if (flipId !== -1) controls.push(dial(['뒤집기', 'Flip'], 2, flip, 'flip', owner, true));
    const masks = Array.from({ length: 8 }, (_, k) => punch(rows, k % 4, k >= 4));
    return { turnId, flipId, gear, masks };
  });
  const target = stack(layers, design.aligned).lit;
  function read(state) {
    const { plates, lit } = stack(layers, state);
    const missing = [], extra = [];
    for (let i = 0; i < n * n; i++) {
      if (open(target, i) && !open(lit, i)) missing.push(i);
      if (!open(target, i) && open(lit, i)) extra.push(i);
    }
    const total = n * n;
    return {
      plates, lit, missing, extra, count: total - missing.length - extra.length, total,
      solved: lit === target
    };
  }
  return {
    title: design.title, lesson: design.lesson, n, target, layers, read, controls,
    solutions: align(layers, target, n)
  };
}
