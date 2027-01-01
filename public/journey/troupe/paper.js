// A rectangular sheet is indexed from the upper left, with every
// layer retaining its coordinates in the unfolded drawing. A fold is
// towards the viewer, so the flap reverses both order and handedness.
export const edges = [
  ['L', ['왼쪽', 'Left']],
  ['R', ['오른쪽', 'Right']],
  ['T', ['위쪽', 'Top']],
  ['B', ['아래쪽', 'Bottom']],
];

export const dies = [
  ['o', ['원', 'Round']],
  ['d', ['마름모', 'Diamond']],
  ['a', ['왼쪽 위 잎', 'Upper left leaf']],
  ['b', ['오른쪽 위 잎', 'Upper right leaf']],
  ['c', ['왼쪽 아래 잎', 'Lower left leaf']],
  ['e', ['오른쪽 아래 잎', 'Lower right leaf']],
  ['h', ['가로 창', 'Horizontal slot']],
  ['v', ['세로 창', 'Vertical slot']],
];
const dieNames = new Set(dies.map(([id]) => id));
const leaves = 'abce';

export function reflectDie(die, layer) {
  if (!dieNames.has(die)) return null;
  const corner = leaves.indexOf(die);
  if (corner < 0) return die;
  return leaves[corner ^ Number(layer.xFlip) ^ (Number(layer.yFlip) << 1)];
}

export function blankPaper(width, height) {
  if (![width, height].every(n => Number.isInteger(n) && n >= 2 && n <= 9)) return null;
  return {
    width, height, left: 0, top: 0, right: width, bottom: height,
    stacks: Array.from({ length: width * height }, (_, cell) =>
      [{ cell, xFlip: false, yFlip: false }]),
  };
}

export function activeCells(sheet) {
  const result = [];
  for (let y = sheet.top; y < sheet.bottom; y++) {
    for (let x = sheet.left; x < sheet.right; x++) {
      result.push(y * sheet.width + x);
    }
  }
  return result;
}

export function edgeLimit(sheet, edge) {
  if (edge === 'L' || edge === 'R') return Math.floor((sheet.right - sheet.left) / 2);
  if (edge === 'T' || edge === 'B') return Math.floor((sheet.bottom - sheet.top) / 2);
  return 0;
}

export function creases(sheet) {
  const result = [];
  for (const [edge] of edges) {
    for (let size = 1; size <= edgeLimit(sheet, edge); size++) result.push({ edge, size });
  }
  return result;
}

export function foldPaper(sheet, edge, size) {
  if (!Number.isInteger(size) || size < 1 || size > edgeLimit(sheet, edge)) return null;
  const next = { ...sheet, stacks: sheet.stacks.slice() };
  const horizontal = edge === 'L' || edge === 'R';
  const positive = edge === 'L' || edge === 'T';
  const bound = { L: 'left', R: 'right', T: 'top', B: 'bottom' }[edge];
  const crease = sheet[bound] + (positive ? size : -size);
  next[bound] = crease;
  for (const index of activeCells(sheet)) {
    const x = index % sheet.width;
    const y = Math.floor(index / sheet.width);
    const coordinate = horizontal ? x : y;
    if (positive ? coordinate >= crease : coordinate < crease) continue;
    const other = 2 * crease - 1 - coordinate;
    const to = horizontal ? y * sheet.width + other : other * sheet.width + x;
    const layers = sheet.stacks[index].map(layer => ({
      cell: layer.cell,
      xFlip: horizontal ? !layer.xFlip : layer.xFlip,
      yFlip: horizontal ? layer.yFlip : !layer.yFlip,
    })).reverse();
    next.stacks[index] = [];
    next.stacks[to] = sheet.stacks[to].concat(layers);
  }
  return next;
}

// Stop collars let a punch stop at a particular depth. Zero means
// all the way through. Existing holes must never be punched twice.
export function through(sheet, cell, depth) {
  const stack = sheet.stacks[cell];
  if (!Number.isInteger(cell) || !stack?.length || !Number.isInteger(depth) ||
      depth < 0 || depth > stack.length) return null;
  return stack.slice(depth ? -depth : 0).reverse();
}

export function cutPaper(sheet, paper, cell, die, depth) {
  const layers = through(sheet, cell, depth);
  if (!layers || !dieNames.has(die) || typeof paper !== 'string' ||
      paper.length !== sheet.stacks.length || layers.some(layer => paper[layer.cell] !== '.')) return null;
  const next = [...paper];
  for (const layer of layers) next[layer.cell] = reflectDie(die, layer);
  return next.join('');
}

export function paperPlan(width, height, target, folds, punches, stops = [0]) {
  const sheet = blankPaper(width, height);
  if (!sheet || typeof target !== 'string' || target.length !== width * height ||
      ![...target].some(c => dieNames.has(c)) ||
      [...target].some(c => c !== '.' && !dieNames.has(c))) return null;
  if (!Number.isInteger(folds) || folds < 0 || folds > 5 ||
      !Number.isInteger(punches) || punches < 1 || punches > 24) return null;
  if (!Array.isArray(stops) || !stops.length || stops.length > 4 ||
      stops.some(stop => ![0, 1, 2, 3].includes(stop)) || new Set(stops).size !== stops.length) return null;
  return { width, height, target, folds, punches, stops: stops.slice(), sheet };
}

export function alignment(plan, pattern) {
  let matching = 0, wrong = 0, missing = 0;
  for (let i = 0; i < plan.target.length; i++) {
    if (pattern[i] === '.') {
      if (plan.target[i] !== '.') missing++;
    } else if (plan.target[i] !== pattern[i]) wrong++;
    else matching++;
  }
  return { matching, wrong, missing, complete: !wrong && !missing };
}

export function startPaper(plan) {
  const pattern = '.'.repeat(plan.target.length);
  return {
    sheets: [plan.sheet], pattern, folded: 0, punched: 0,
    log: [], report: alignment(plan, pattern),
  };
}

export function paperAction(plan, state, action) {
  if (!action || state.report.complete) return null;
  const sheet = state.sheets.at(-1);
  const next = { ...state, log: [...state.log, action] };
  if (action.kind === 'fold') {
    if (state.folded >= plan.folds) return null;
    const after = foldPaper(sheet, action.edge, action.size);
    if (!after) return null;
    next.sheets = state.sheets.concat(after);
    next.folded++;
  } else if (action.kind === 'open') {
    if (state.sheets.length === 1) return null;
    next.sheets = state.sheets.slice(0, -1);
  } else if (action.kind === 'cut') {
    if (state.punched >= plan.punches || !plan.stops.includes(action.depth)) return null;
    const pattern = cutPaper(sheet, state.pattern, action.cell, action.die, action.depth);
    if (!pattern) return null;
    next.pattern = pattern;
    next.punched++;
    next.report = alignment(plan, pattern);
  } else return null;
  return next;
}
