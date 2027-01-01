import { form, hue } from '../draft/rules.js';
import { capacity } from './catalogue.js';

export function featured(rules, lot) {
  return (rules.axis === 'hue' ? hue : form)(lot.piece) === rules.focus;
}

// A repeated object is not an interesting pairing. Neighbours must share
// exactly one property. The middle triptych needs all forms and all glazes.
export function paired(a, b) {
  return a.piece !== b.piece && (form(a.piece) === form(b.piece) || hue(a.piece) === hue(b.piece));
}

function triptych(items) {
  if (items.length < 4) return false;
  const [a, b, c] = items.slice(1, 4);
  return [form, hue].every(key =>
    key(a.piece) !== key(b.piece) && key(a.piece) !== key(c.piece) && key(b.piece) !== key(c.piece));
}

export function evaluate(book, ids) {
  if (!Array.isArray(ids) || ids.length > capacity || new Set(ids).size !== ids.length) return null;
  const items = Array.from(ids, id => Number.isInteger(id) ? book.lots[id] : null);
  if (items.some(item => !item)) return null;
  const details = items.map((lot, i) => ({
    id: lot.id,
    value: lot.value,
    theme: featured(book.rules, lot) ? (i === 2 ? 8 : 4) : 0,
    link: i && paired(items[i - 1], lot) ? 4 : 0,
  }));
  const base = details.reduce((total, item) => total + item.value, 0);
  const theme = details.reduce((total, item) => total + item.theme, 0);
  const links = details.reduce((total, item) => total + item.link, 0);
  const middle = triptych(items) ? 11 : 0;
  const frame = items.length === capacity && items[0].piece === items[4].piece ? 7 : 0;
  return { details, base, theme, links, middle, frame, total: base + theme + links + middle + frame };
}

export function selection(stock, ids) {
  return Array.isArray(ids) && ids.length <= capacity && new Set(ids).size === ids.length &&
    Array.from(ids).every(id => Number.isInteger(id) && stock.includes(id));
}

// Incremental traversal keeps larger collections responsive. Prefixes let
// the player fix their favourites and optimise just the remaining positions.
export function* arrange(book, stock, prefix = []) {
  if (!selection(stock, prefix) || new Set(stock).size !== stock.length ||
      !Array.from(stock).every(id => Number.isInteger(id) && book.lots[id])) return null;
  const size = Math.min(capacity, stock.length);
  let tested = 0;
  const order = prefix.slice();
  let best = null;
  function* visit() {
    if (order.length === size) {
      const score = evaluate(book, order);
      tested++;
      if (!best || score.total > best.score.total) best = { ids: order.slice(), score, ties: 1 };
      else if (score.total === best.score.total) best.ties++;
      if (tested % 100 === 0) yield tested;
      return;
    }
    for (const id of stock) {
      if (order.includes(id)) continue;
      order.push(id);
      yield* visit();
      order.pop();
    }
  }
  yield* visit();
  return { ...best, tested };
}

export function optimum(book, stock, prefix = []) {
  const worker = arrange(book, stock, prefix);
  let step;
  do step = worker.next(); while (!step.done);
  return step.value;
}

export function display(book, stock, initial = []) {
  if (!selection(stock, initial)) return null;
  const history = [initial.slice()];
  let position = 0;
  function change(ids) {
    if (!selection(stock, ids) || ids.join('/') === history[position].join('/')) return false;
    history.splice(position + 1);
    history.push(ids.slice());
    if (history.length > 100) history.shift();
    position = history.length - 1;
    return true;
  }
  function toggle(id) {
    const row = history[position];
    return change(row.includes(id) ? row.filter(v => v !== id) : [...row, id]);
  }
  function move(from, to) {
    const ids = history[position].slice();
    if (![from, to].every(i => Number.isInteger(i) && i >= 0 && i < ids.length)) return false;
    ids.splice(to, 0, ids.splice(from, 1)[0]);
    return change(ids);
  }
  return {
    get ids() { return history[position].slice(); },
    get score() { return evaluate(book, history[position]); },
    get full() { return history[position].length === Math.min(capacity, stock.length); },
    get canUndo() { return position > 0; },
    get canRedo() { return position < history.length - 1; },
    undo() { if (!position) return false; position--; return true; },
    redo() { if (position + 1 === history.length) return false; position++; return true; },
    toggle, move, change,
  };
}
