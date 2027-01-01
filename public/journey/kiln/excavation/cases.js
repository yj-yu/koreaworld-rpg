import { catalogue, decodeExhibit, encodeExhibit, inventory } from './curation.js';
import { site } from './sites.js';
import { session } from './rim.js';
import { fragments, solutions } from './joins.js';

// The office has the full list of lenders but lost the original positions.
// The positions in a case are independent of the exhibition's visitor route.
export const sets = [
  { title: ['찻상의 빈칸', 'The tea table'], ids: [0, 3, 4] },
  { title: ['돌담 밖의 빗방울', 'Rain beyond the wall'], ids: [6, 7, 9, 10] },
  { title: ['언덕을 넘은 도공', 'Crossing the hill'], ids: [4, 9, 12, 13, 14] },
  { title: ['달이 뜨기 전에', 'Before moonrise'], ids: [6, 10, 14, 15, 16, 17] },
];

export function loan(index) {
  const set = sets[index];
  if (!set) return null;
  const records = set.ids.map(id => {
    const item = catalogue.find(entry => entry.id === id);
    const puzzle = fragments(site(item.index, 0), item.depth);
    const game = session(puzzle);
    const [layout] = solutions(puzzle);
    for (let i = 1; i < layout.length; i++) game.act(i, layout[i]);
    return game;
  });
  return inventory(records).filter(item => item.game);
}

function* allOrders(keys, prefix = []) {
  if (!keys.length) yield prefix;
  for (const key of keys) {
    yield* allOrders(keys.filter(other => key !== other), prefix.concat(key));
  }
}

export function agrees(order, clue) {
  const i = order.indexOf(clue.a);
  const j = order.indexOf(clue.b);
  if (i < 0) return null;
  if (clue.kind === 'ends') return i === 0 || i === order.length - 1;
  if (clue.kind === 'odd') return i % 2 === 0;
  if (clue.kind === 'middle') return i > 0 && i < order.length - 1;
  if (j < 0) return null;
  if (clue.kind === 'before') return i < j;
  if (clue.kind === 'adjacent') return Math.abs(i - j) === 1;
  if (clue.kind === 'spaced') return Math.abs(i - j) === 2;
  if (clue.kind === 'apart') return Math.abs(i - j) > 1;
  return false;
}

function evidence(order) {
  const choices = [];
  for (const [i, a] of order.entries()) {
    choices.push({ kind: i && i < order.length - 1 ? 'middle' : 'ends', a });
    if (!(i % 2)) choices.push({ kind: 'odd', a });
    for (let j = i + 1; j < order.length; j++) {
      const b = order[j];
      choices.push({ kind: 'before', a, b });
      choices.push({ kind: j === i + 1 ? 'adjacent' : 'apart', a, b });
      if (j === i + 2) choices.push({ kind: 'spaced', a, b });
    }
  }
  return choices;
}

export function challenge(items, number) {
  if (!Array.isArray(items) || items.length < 3 || items.length > 6 ||
      !Number.isInteger(number) || number < 1 || number > 9999) return null;
  const cards = [...items].sort((a, b) => a.id - b.id);
  const keys = cards.map(card => card.id);
  if (new Set(keys).size !== keys.length) return null;
  let state = keys.reduce((hash, id) => ((hash * 31) ^ id) >>> 0, number);
  const draw = length => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor(state / 4294967296 * length);
  };
  const orders = [...allOrders(keys)];
  const answer = orders[1 + draw(orders.length - 1)];
  const options = evidence(answer);
  for (const clue of options) {
    if (clue.b != null && clue.kind !== 'before' && draw(2)) [clue.a, clue.b] = [clue.b, clue.a];
  }
  let pool = orders;
  const clues = [];
  while (pool.length > 1) {
    const clue = options.splice(draw(options.length), 1)[0];
    const narrowed = pool.filter(row => agrees(row, clue));
    if (narrowed.length === pool.length) continue;
    clues.push(clue);
    pool = narrowed;
  }
  // Discard redundant testimony. Every remaining statement must rule
  // out at least one arrangement consistent with all the other clues.
  for (let i = clues.length - 1; i >= 0; i--) {
    const rest = clues.filter((_, j) => j !== i);
    if (!orders.some(row => row !== answer && rest.every(clue => agrees(row, clue)))) {
      clues.splice(i, 1);
    }
  }
  return { cards, number, orders, clues };
}

export function invite(items, number) {
  if (!challenge(items, number)) return null;
  const record = encodeExhibit(items, 0);
  return record && 'KEL1:' + number + ':' + record;
}

export function openCase(text) {
  if (typeof text !== 'string' || text.length > 1940) return null;
  const match = /^KEL1:([1-9]\d{0,3}):(.+)$/.exec(text);
  if (!match) return null;
  const show = decodeExhibit(match[2]);
  if (!show || show.theme !== 0) return null;
  return challenge(show.items, Number(match[1]));
}

// Check a partially filled desk. A statement can contradict known facts,
// agree, or still be undecidable. If no single clue is violated but the
// position is untenable, find a minimal subset explaining the conflict.
export function analysis(puzzle, row) {
  const agreesWithSlots = order => row.every((key, i) => key == null || key === order[i]);
  const possibilities = puzzle.orders.filter(agreesWithSlots);
  const checks = puzzle.clues.map(clue => agrees(row, clue));
  const candidates = possibilities.filter(order => puzzle.clues.every(clue => agrees(order, clue)));
  const filled = !row.includes(null);
  const conflict = [];
  if (!candidates.length) {
    const subset = puzzle.clues.map((_, i) => i);
    for (let i = subset.length - 1; i >= 0; i--) {
      if (!possibilities.some(order => subset.every(k => k === subset[i] || agrees(order, puzzle.clues[k])))) {
        subset.splice(i, 1);
      }
    }
    conflict.push(...subset);
  }
  return { checks, filled, conflict, complete: filled && checks.every(Boolean) };
}

export function desk(puzzle) {
  const size = puzzle.cards.length;
  let rows = [Array(size).fill(null)];
  let turn = 0, hints = 0, reviews = 0;
  const here = () => rows[turn];
  const valid = index => Number.isInteger(index) && index >= 0 && index < size;
  function place(index, id) {
    if (!valid(index) || id === here()[index] ||
        (id !== null && !puzzle.cards.some(card => card.id === id))) return false;
    const next = here().slice();
    const existing = id == null ? -1 : next.indexOf(id);
    if (existing >= 0) next[existing] = next[index];
    next[index] = id;
    rows.splice(++turn, Infinity, next);
    if (rows.length > 100) {
      rows.shift();
      turn--;
    }
    return true;
  }
  function help(index) {
    if (!valid(index)) return false;
    const answer = puzzle.orders.find(row => puzzle.clues.every(clue => agrees(row, clue)));
    if (!place(index, answer[index])) return false;
    hints++;
    return true;
  }
  function review() {
    const report = analysis(puzzle, here());
    if (!report.complete) reviews++;
    return report;
  }
  return {
    get row() { return here().slice(); },
    get hints() { return hints; },
    get reviews() { return reviews; },
    get canUndo() { return turn > 0; },
    get canRedo() { return turn + 1 < rows.length; },
    get stars() {
      if (here().includes(null) || !puzzle.clues.every(clue => agrees(here(), clue))) return 0;
      return hints ? 1 : reviews ? 2 : 3;
    },
    undo() { if (!turn) return false; turn--; return true; },
    redo() { if (turn + 1 === rows.length) return false; turn++; return true; },
    place, help, review,
  };
}
