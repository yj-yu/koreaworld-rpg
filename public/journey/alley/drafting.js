import { mirrorLights, postSettings } from './post-design.js';
import { BOAT, PUMP, floodSettings } from './flood-design.js';
import { HIDE, isClue, periodOf, readings, setPeriod } from './case-design.js';
import { blank, template, legalFlag, tiles, weather, limits, COLS, ROWS, CELL_COUNT } from './blueprint.js';
import { share, readPlan } from './plan-code.js';

function copy(plan) {
  return { ...plan, cells: plan.cells.map(cell => cell.slice()) };
}

const valid = (n, count) => Number.isInteger(n) && n >= 0 && n < count;
const exclusive = flag => flag === 1 || flag === 2 || flag === 6 || flag === HIDE || flag === BOAT || flag === PUMP;
const memory = new WeakMap();

// A tab has its own scratch pad. Export is explicit, so previewing a
// puzzle cannot write foreign records into a player's city passport.
export function studioFor(city) {
  if (!memory.has(city)) memory.set(city, drafting());
  return memory.get(city);
}

export function drafting() {
  let plan = template(false);
  let selected = 0;
  let before = [], after = [], verified;
  const slots = [null, null, null];
  function snapshot() {
    return { plan: copy(plan), selected };
  }
  function load(value) {
    plan = copy(value.plan);
    selected = value.selected;
    verified = undefined;
  }
  function commit(next, index = selected) {
    if (JSON.stringify(plan) === JSON.stringify(next)) return false;
    before.push(snapshot());
    if (before.length > 64) before.shift();
    after = [];
    load({ plan: next, selected: index });
    return true;
  }
  function travel(from, to) {
    if (!from.length) return false;
    to.push(snapshot());
    load(from.pop());
    return true;
  }
  function focus(index) {
    if (!valid(index, CELL_COUNT)) return false;
    selected = index;
    return true;
  }
  function paint(type, index = selected) {
    if (!valid(index, CELL_COUNT) || !valid(type, tiles.length)) return false;
    const next = copy(plan);
    next.cells[index] = [type, type ? next.cells[index][1] : 0];
    return commit(next, index);
  }
  function mark(flag) {
    if (!legalFlag(plan.night, flag, plan.search, plan.flood, plan.post) || !plan.cells[selected][0]) return false;
    const next = copy(plan);
    if (exclusive(flag)) {
      for (const cell of next.cells) if (cell[1] === flag) cell[1] = 0;
    }
    next.cells[selected][1] = flag;
    return commit(next);
  }
  function revise(cell, kind) {
    if (!plan.search || !valid(cell, CELL_COUNT) || !isClue(plan.cells[cell][1])) return false;
    if (!verified?.suggestions?.some(s => s.cell === cell && s.kind === kind)) return false;
    const next = copy(plan);
    next.cells[cell][1] = setPeriod(HIDE + 1 + readings.indexOf(kind), periodOf(plan.cells[cell][1]));
    return commit(next, cell);
  }
  function swap(index) {
    if (!valid(index, CELL_COUNT)) return false;
    const next = copy(plan);
    [next.cells[index], next.cells[selected]] = [next.cells[selected], next.cells[index]];
    return commit(next, index);
  }
  function mirror(horizontal) {
    const next = copy(plan);
    function flip(i) {
      const x = i % COLS, y = Math.floor(i / COLS);
      return horizontal ? y * COLS + COLS - 1 - x : (ROWS - 1 - y) * COLS + x;
    }
    if (plan.post) mirrorLights(next, horizontal);
    next.cells = plan.cells.map((_, i) => plan.cells[flip(i)]);
    return commit(next, flip(selected));
  }
  function change(key, value) {
    const options = key === 'weather' ? weather : key === 'limit' ? limits :
      plan.post && Object.hasOwn(postSettings, key) ? postSettings[key] :
      plan.flood && Object.hasOwn(floodSettings, key) ? floodSettings[key] : null;
    if (!options || typeof key !== 'string' || !valid(value, options.length)) return false;
    return commit({ ...plan, [key]: value });
  }
  function save(index) {
    if (!valid(index, slots.length)) return false;
    slots[index] = snapshot();
    return true;
  }
  function restore(index) {
    if (!valid(index, slots.length) || !slots[index]) return false;
    return commit(slots[index].plan, slots[index].selected);
  }
  function importCode(text) {
    const result = readPlan(text);
    if (result.error) return result;
    const { plan: incoming, ...info } = result;
    commit(incoming, 0);
    verified = info;
    return info;
  }
  return {
    focus, paint, mark, revise, swap, mirror, change, save, restore, importCode,
    reset: (night, empty = false) => commit(empty ? blank(night) : template(night), 0),
    undo: () => travel(before, after),
    redo: () => travel(after, before),
    inspect: () => verified ??= share(plan),
    get selected() { return selected; },
    get plan() { return copy(plan); },
    get slots() { return slots.map(s => s ? copy(s.plan) : null); },
    get canUndo() { return before.length > 0; },
    get canRedo() { return after.length > 0; },
  };
}
