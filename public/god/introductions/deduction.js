import { contradictions, journeys } from './evidence.js';
import { requests } from './neighbours.js';

function bitCount(mask) {
  let bits = 0;
  while (mask) {
    bits++;
    mask &= mask - 1;
  }
  return bits;
}

// One bit per testimony, followed by one bit per route choice. The
// largest case has eight testimonies and six legs. Keep the evidence
// checks separate from the player's assumptions about the route.
export function caseIndex(file) {
  const rows = journeys(requests[file.request]);
  const width = rows[0].path.length;
  const n = file.claims.length;
  const errors = rows.map(row => contradictions(row, file.claims)
    .reduce((mask, i) => mask | (1 << i), 0));
  const moves = rows.map(row => row.path.map(leg => leg.from + '/' + leg.key));
  const menus = Array.from({ length: width }, (_, step) => {
    const unique = new Map();
    for (const [i, row] of rows.entries()) unique.set(moves[i][step], row.path[step]);
    return [...unique].map(([key, leg]) => ({
      key, from: leg.from, to: leg.to, talk: leg.talk, ride: leg.ride,
    }));
  });
  function empty() {
    return { marks: Array(n).fill(0), legs: Array(width).fill(null) };
  }

  function select(board) {
    let believed = 0, disputed = 0;
    board.marks.forEach((v, j) => {
      if (v === 1) believed |= 1 << j;
      if (v === -1) disputed |= 1 << j;
    });
    const candidates = [];
    const tally = Array(n).fill(0);
    const choices = menus.map(() => new Map());
    let least = Infinity;
    const repairs = new Map();
    rows.forEach((_, i) => {
      let wrong = (believed & errors[i]) | (disputed & ~errors[i]);
      for (let step = 0; step < width; step++) {
        if (board.legs[step] && board.legs[step] !== moves[i][step]) wrong |= 1 << (n + step);
      }
      // The route menus show the effect of changing one selection,
      // including when the current pins rule out every complete trip.
      if (!wrong || !(wrong & (wrong - 1))) {
        for (let step = 0; step < width; step++) {
          if (wrong && wrong !== 1 << (n + step)) continue;
          const key = moves[i][step];
          choices[step].set(key, (choices[step].get(key) || 0) + 1);
        }
      }
      if (wrong) {
        if (candidates.length) return;
        const count = bitCount(wrong);
        if (count < least) {
          repairs.clear();
          least = count;
        }
        if (count === least) repairs.set(wrong, (repairs.get(wrong) || 0) + 1);
        return;
      }
      candidates.push(i);
      for (let j = 0; j < n; j++) if (!(errors[i] & (1 << j))) tally[j]++;
    });
    const fixes = candidates.length ? [] : [...repairs].map(([mask, count]) => ({
      count,
      claims: board.marks.flatMap((_, j) => mask & (1 << j) ? [j] : []),
      legs: board.legs.flatMap((_, j) => mask & (1 << (n + j)) ? [j] : []),
    })).sort((a, b) => b.count - a.count);
    // Prefer a report that splits the remaining candidates most evenly.
    let pivot = null, balance = 0;
    tally.forEach((yes, i) => {
      const smaller = Math.min(yes, candidates.length - yes);
      if (!board.marks[i] && smaller > balance) {
        pivot = i;
        balance = smaller;
      }
    });
    return { candidates, choices, tally, fixes, pivot };
  }

  function judge(board) {
    const { candidates } = select(board);
    if (!candidates.length) return 'conflict';
    if (candidates.length > 1) return 'ambiguous';
    const suspect = board.marks.indexOf(-1);
    if (suspect < 0) return 'accuse';
    return errors[candidates[0]] === 1 << suspect ? 'solved' : 'contradiction';
  }

  // After a successful report, expose the closest counterexample for
  // each witness. Removing that report makes the alternative plausible.
  function counterexample(board, j) {
    if (judge(board) !== 'solved' || !Number.isInteger(j) || j < 0 || j >= n) return null;
    const correct = select(board).candidates[0];
    let result = null;
    for (const [i, wrong] of errors.entries()) {
      if (!(wrong & (1 << j)) || bitCount(wrong) !== 2) continue;
      const changed = moves[i].flatMap((key, step) => key === moves[correct][step] ? [] : [step]);
      if (!result || changed.length < result.changed.length) {
        const remaining = wrong & ~(1 << j);
        result = { index: i, changed, suspect: Math.log2(remaining) };
      }
    }
    return result;
  }
  return { rows, menus, empty, select, judge, counterexample };
}

// Store just player inputs between visits, never copies of thousands of
// itineraries. A fresh index can be attached when the case is reopened.
export function investigation(resume = null, source = null) {
  let history = [], cursor = 0;
  let solution = null;
  if (resume !== null) {
    const [frames, position, proof] = resume;
    if (!source || !Array.isArray(frames) || !frames.length || frames.length > 81 ||
        !Number.isInteger(position) || position < 0 || position >= frames.length) {
      throw new RangeError('Invalid investigation history');
    }
    const template = source.empty();
    function decode(frame) {
      if (!Array.isArray(frame) || frame.length !== 2) throw new RangeError('Invalid investigation frame');
      const [marks, legs] = frame;
      if (!Array.isArray(marks) || marks.length !== template.marks.length ||
          marks.some(v => ![-1, 0, 1].includes(v)) || marks.filter(v => v === -1).length > 1 ||
          !Array.isArray(legs) || legs.length !== template.legs.length ||
          legs.some((key, j) => key !== null && !source.menus[j].some(m => m.key === key))) {
        throw new RangeError('Unknown clue or route choice');
      }
      return { marks: [...marks], legs: [...legs] };
    }
    history = frames.map(decode);
    cursor = position;
    if (proof !== null) {
      solution = decode(proof);
      if (source.judge(solution) !== 'solved') throw new RangeError('Unverified correction');
    }
  }
  function attach(index) {
    if (!history.length) history.push(index.empty());
    const read = () => history[cursor];
    function push(board) {
      history.splice(cursor + 1);
      history.push(board);
      if (history.length > 81) history.shift();
      cursor = history.length - 1;
      return true;
    }
    function snapshot() {
      const board = read();
      return {
        marks: [...board.marks], legs: [...board.legs], solved: !!solution,
        undo: cursor > 0, redo: cursor + 1 < history.length,
        ...index.select(board),
      };
    }
    function mark(j, value) {
      const { marks, legs } = read();
      if (!Number.isInteger(j) || j < 0 || j >= marks.length || ![-1, 0, 1].includes(value)) return false;
      if (marks[j] === value) return false;
      const next = marks.map(v => value === -1 && v === -1 ? 0 : v);
      next[j] = value;
      return push({ marks: next, legs });
    }
    function choose(j, key) {
      const { marks, legs } = read();
      if (!Number.isInteger(j) || !index.menus[j] || legs[j] === key) return false;
      if (key !== null && !index.menus[j].some(m => m.key === key)) return false;
      return push({ marks, legs: legs.with(j, key) });
    }
    function repair(i) {
      if (!Number.isInteger(i)) return false;
      const { marks, legs } = read();
      const fix = index.select(read()).fixes[i];
      if (!fix) return false;
      return push({
        marks: marks.map((v, j) => fix.claims.includes(j) ? 0 : v),
        legs: legs.map((v, j) => fix.legs.includes(j) ? null : v),
      });
    }
    function submit() {
      const verdict = index.judge(read());
      if (verdict === 'solved') solution = read();
      return verdict;
    }
    return {
      snapshot, mark, choose, repair, submit,
      clear: () => push(index.empty()),
      undo() { if (!cursor) return false; cursor--; return true; },
      redo() { if (cursor + 1 === history.length) return false; cursor++; return true; },
    };
  }
  function save() {
    const record = board => [[...board.marks], [...board.legs]];
    return [history.map(record), cursor, solution ? record(solution) : null];
  }
  return { attach, completed: () => !!solution, save };
}
