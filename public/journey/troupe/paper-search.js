import { activeCells, through, reflectDie, creases, foldPaper, paperAction } from './paper.js';

export function outlines(plan, pattern, sheet) {
  const choices = [];
  for (const cell of activeCells(sheet)) {
    const used = new Set();
    for (const depth of plan.stops) {
      const layers = through(sheet, cell, depth);
      if (!layers || used.has(layers.length)) continue;
      used.add(layers.length);
      if (layers.some(l => pattern[l.cell] !== '.' || plan.target[l.cell] === '.')) continue;
      const die = reflectDie(plan.target[layers[0].cell], layers[0]);
      if (!layers.every(l => reflectDie(die, l) === plan.target[l.cell])) continue;
      choices.push({
        action: { kind: 'cut', cell, die, depth },
        cells: layers.map(l => l.cell),
      });
    }
  }
  return choices.sort((a, b) => b.cells.length - a.cells.length);
}

// Pick a disjoint set of punches that covers the remaining drawing.
// A fixed folding route can visit each punching position at most once
// per cut. Disjoint cuts commute, even if the folds between them differ.
function cover(choices, remaining, allowance, meter) {
  if (!remaining.size) return [];
  if (!allowance || meter.left-- <= 0) return null;
  const byCell = new Map();
  for (const cell of remaining) byCell.set(cell, []);
  let largest = 0;
  for (const choice of choices) {
    if (!choice.cells.every(cell => remaining.has(cell))) continue;
    for (const cell of choice.cells) byCell.get(cell).push(choice);
    largest = Math.max(largest, choice.cells.length);
  }
  if (remaining.size > allowance * largest) return null;
  let fewest;
  for (const rows of byCell.values()) {
    if (!rows.length) return null;
    if (!fewest || rows.length < fewest.length) fewest = rows;
  }
  for (const choice of fewest) {
    for (const cell of choice.cells) remaining.delete(cell);
    const rest = cover(choices, remaining, allowance - 1, meter);
    for (const cell of choice.cells) remaining.add(cell);
    if (rest) return [choice, ...rest];
    if (meter.left <= 0) break;
  }
  return null;
}

function assemble(route, cuts) {
  const result = [];
  for (let i = 0; i <= route.length; i++) {
    for (const choice of cuts) if (choice.step === i) result.push(choice.action);
    if (route[i]) result.push(route[i]);
  }
  return result;
}

// Explore full-width folds first. Each node retains the surface at
// every step because punches can precede or follow a crease. A stack
// bounds memory by the depth of the route and available creases.
export function* planRoutes(plan, state) {
  const queue = [{ sheets: state.sheets, folded: state.folded, route: [], seen: [state.sheets.at(-1)] }];
  while (queue.length) {
    const node = queue.pop();
    yield node;
    const { sheets, folded, route, seen } = node;
    const last = sheets.at(-1);
    if (sheets.length > 1 && (folded < plan.folds || sheets.length <= state.sheets.length)) {
      queue.push({
        seen: [...seen, sheets.at(-2)], sheets: sheets.slice(0, -1), folded,
        route: [...route, { kind: 'open' }],
      });
    }
    if (folded >= plan.folds) continue;
    const options = creases(last).reverse().sort((a, b) => a.size - b.size);
    for (const { edge, size } of options) {
      const sheet = foldPaper(last, edge, size);
      queue.push({
        seen: [...seen, sheet], sheets: [...sheets, sheet], folded: folded + 1,
        route: [...route, { kind: 'fold', edge, size }],
      });
    }
  }
}

export function paperHint(plan, state, budget = 900) {
  if (state.report.wrong) return { type: 'spoiled' };
  if (state.report.complete) return { type: 'done', steps: [] };
  const allowance = plan.punches - state.punched;
  if (!allowance) return { type: 'stuck' };
  const missing = new Set();
  for (let i = 0; i < plan.target.length; i++) {
    if (plan.target[i] !== '.' && state.pattern[i] === '.') missing.add(i);
  }
  const meter = { left: budget };
  const cache = new WeakMap();
  for (const node of planRoutes(plan, state)) {
    if (--meter.left < 0) return { type: 'limit' };
    const available = new Map();
    for (let step = 0; step <= node.route.length; step++) {
      const top = node.seen[step];
      if (!cache.has(top)) cache.set(top, outlines(plan, state.pattern, top));
      for (const option of cache.get(top)) {
        const key = [...option.cells].sort((a, b) => a - b).join(',');
        if (!available.has(key)) available.set(key, { ...option, step });
      }
    }
    const choices = Array.from(available.values()).sort((a, b) => b.cells.length - a.cells.length);
    const solution = cover(choices, missing, allowance, meter);
    if (solution) {
      const steps = assemble(node.route, solution);
      let test = state;
      for (const step of steps) {
        test = paperAction(plan, test, step);
        if (!test) break;
      }
      if (test?.report.complete) return { type: 'hint', steps };
    }
    if (meter.left <= 0) return { type: 'limit' };
  }
  return { type: 'stuck' };
}
