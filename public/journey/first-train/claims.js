import { fits, permutations } from './lost-property.js';

const empty = -1;

// Indices are local to a single case. Record only placements so clues can
// always be checked again with the current timetable.
function assignment(game, marks) {
  if (!Array.isArray(marks) || marks.length !== game.tray.length) return false;
  const used = new Set();
  for (const ticket of marks) {
    if (ticket === empty) continue;
    if (!Number.isInteger(ticket) || ticket < 0 || ticket >= marks.length || used.has(ticket)) return false;
    used.add(ticket);
  }
  return true;
}

export function check(game, marks) {
  if (!assignment(game, marks)) throw new RangeError('Invalid tray');
  const conflicts = [];
  let pending = 0;
  for (const [index, clue] of game.clues.entries()) {
    if (marks[clue.left] === empty || marks[clue.right] === empty) {
      pending++;
    } else if (!fits(game.tickets, marks, clue)) conflicts.push(index);
  }
  return {
    conflicts, pending,
    solved: !marks.includes(empty) && !conflicts.length && pending === 0
  };
}

// Find an explanation rather than silently correcting a placement. If no
// completion exists, identify a minimal set of the player's assumptions
// that conflicts with the announcements.
export function hint(game, marks) {
  const report = check(game, marks);
  if (report.solved) return null;
  if (report.conflicts.length) return { type: 'clue', index: report.conflicts[0] };
  const numbers = game.tickets.map((_, i) => i);
  const all = [...permutations(numbers)];
  const agrees = (row, chosen) => chosen.every(i => row[i] === marks[i]);
  const satisfies = (row, clues) => clues.every(c => fits(game.tickets, row, c));
  const placed = numbers.filter(i => marks[i] !== empty);
  const possible = all.filter(row => satisfies(row, game.clues));
  if (!possible.some(row => agrees(row, placed))) {
    for (let i = placed.length - 1; i >= 0; i--) {
      const subset = placed.filter((_, j) => j !== i);
      if (!possible.some(row => agrees(row, subset))) placed.splice(i, 1);
    }
    return { type: 'move', items: placed };
  }
  const base = all.filter(row => agrees(row, placed));
  let choices = base;
  const evidence = [];
  for (const [index, clue] of game.clues.entries()) {
    const next = choices.filter(row => fits(game.tickets, row, clue));
    if (next.length < choices.length) evidence.push(index);
    choices = next;
    for (const item of numbers) {
      if (marks[item] !== empty) continue;
      const ticket = choices[0][item];
      if (choices.every(row => row[item] === ticket)) {
        return { type: 'forced', item, ticket, evidence };
      }
    }
  }
  return null;
}

export function investigation(game, storage) {
  const key = 'koop.firstTrain.claims.' + game.id + '.' + game.round;
  const emptyTray = game.tray.map(() => empty);
  let marks = [...emptyTray], history = [], raw = null;
  let warning = null, cleared = false, hints = 0;
  try {
    raw = storage.getItem(key);
    if (raw != null) {
      const saved = JSON.parse(raw);
      if (saved?.v !== 1 || !assignment(game, saved.marks) ||
          !Number.isSafeInteger(saved.hints) || saved.hints < 0) {
        throw new Error('Unsupported claims');
      }
      marks = saved.marks;
      hints = saved.hints;
      cleared = check(game, marks).solved;
    }
  } catch {
    warning = raw == null ? 'temporary' : 'unreadable';
  }

  function save() {
    if (warning && warning !== 'temporary') return;
    try {
      if (storage.getItem(key) !== raw) {
        warning = 'changed';
        return;
      }
      const next = JSON.stringify({ v: 1, marks, hints });
      storage.setItem(key, next);
      raw = next;
      warning = null;
    } catch {
      warning = 'temporary';
    }
  }

  function place(item, ticket) {
    if (cleared || !Number.isInteger(item) || item < 0 || item >= marks.length ||
        marks[item] === ticket) return false;
    const next = [...marks];
    const owner = marks.indexOf(ticket);
    if (ticket !== empty && owner >= 0) next[owner] = marks[item];
    next[item] = ticket;
    if (!assignment(game, next)) return false;
    history.push(marks);
    if (history.length > 30) history.shift();
    marks = next;
    cleared = check(game, marks).solved;
    save();
    return true;
  }

  function undo() {
    if (cleared || !history.length) return false;
    marks = history.pop();
    save();
    return true;
  }

  function ask() {
    if (cleared) return null;
    hints++;
    save();
    return hint(game, marks);
  }

  return {
    game, place, undo, ask,
    get marks() { return [...marks]; },
    get cleared() { return cleared; },
    get canUndo() { return !cleared && history.length > 0; },
    get hints() { return hints; },
    get warning() { return warning; }
  };
}
