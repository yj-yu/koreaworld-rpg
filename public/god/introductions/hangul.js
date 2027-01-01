import { fingerprint } from './city-chain.js';

const initials = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const vowels = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const finals = '∅ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';

export function splitName(name) {
  return Array.from(name.normalize('NFC'), char => {
    const offset = char.codePointAt(0) - 0xac00;
    if (offset < 0 || offset >= 11172) return [char, '∅', '∅'];
    return [initials[Math.floor(offset / 588)], vowels[Math.floor(offset / 28) % 21], finals[offset % 28]];
  });
}

export function signatures(person, kind) {
  const letters = splitName(person.name);
  return [...[0, 1, 2].map(i => letters.map(parts => parts[i]).join('')), person.district, kind];
}

// Paths are directed. No repeated witness or parallel copies of the same introduction.
export function trails(graph, start, length) {
  const rows = [];
  const ids = [start], marks = [];
  function search() {
    if (marks.length === length) {
      rows.push({ ids: ids.slice(), marks: marks.slice() });
      return;
    }
    const seen = new Set(ids);
    for (const { to, kind } of graph.links[ids.at(-1)]) {
      if (seen.has(to)) continue;
      seen.add(to);
      ids.push(to);
      marks.push(signatures(graph.people[to], kind));
      search();
      ids.pop();
      marks.pop();
    }
  }
  search();
  return rows;
}

export function mistakes(row, clues) {
  const errors = [];
  clues.forEach(({ step, field, value }, i) => {
    if (row.marks[step][field] !== value) errors.push(i);
  });
  return errors;
}

function ordered(items, seed) {
  const result = items.slice();
  let x = seed;
  for (let i = result.length - 1; i > 0; i--) {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0;
    const j = x % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function evidence(rows, target, damaged, seed) {
  const all = target.marks.flatMap((values, step) => values.map((value, field) => ({ step, field, value })));
  const shuffled = ordered(all, seed);
  let falseClue;
  if (damaged) {
    // Use an actual alternative witness at this step, never an invented spelling.
    for (const c of shuffled) {
      if (c.field > 2) continue;
      const other = rows.find(row => row.marks[c.step][c.field] !== c.value);
      if (!other) continue;
      c.value = other.marks[c.step][c.field];
      falseClue = c;
      break;
    }
    if (!falseClue) return null;
  }
  const unique = clues => !rows.some(row => row !== target && mistakes(row, clues).length === Number(damaged));
  if (!unique(shuffled)) return null;
  // Keep at least one correct spelling clue. With exactly one error,
  // dropping a clue can both admit and eliminate alternatives.
  let clues = shuffled;
  for (const c of shuffled) {
    if (c === falseClue) continue;
    const fewer = clues.filter(entry => entry !== c);
    if (fewer.some(k => k !== falseClue && k.field < 3) && unique(fewer)) clues = fewer;
  }
  return ordered(clues, seed ^ 1401);
}

export function districtPuzzle(graph, district, level, edition = 0) {
  const length = [3, 5, 6][level];
  if (!length || !Number.isSafeInteger(edition) || edition < 0 || edition >= 4) return null;
  const seed = fingerprint([graph.rosterKey, district, level]);
  const people = graph.people.filter(p => p.district === district);
  const choices = [];
  for (const p of ordered(people, seed)) {
    const rows = trails(graph, p.id, length);
    if (rows.length < 4) continue;
    choices.push({ start: p.id, rows, targets: ordered(rows, seed ^ p.id) });
  }
  // Deal from distinct starting witnesses first. If the graph is sparse,
  // keep dealing new paths from the same witnesses without replacing any.
  let remaining = edition;
  while (choices.some(group => group.targets.length)) {
    for (const { start, rows, targets } of choices) {
      const target = targets.pop();
      if (!target) continue;
      const clues = evidence(rows, target, level === 2, fingerprint([seed, target.ids]));
      if (!clues || remaining-- > 0) continue;
      return { rows, clues, start, length, damaged: level === 2 };
    }
  }
  return null;
}

export function investigation(puzzle) {
  const { rows, clues, damaged, start, length } = puzzle;
  const possible = rows.filter(row => mistakes(row, clues).length === Number(damaged));
  if (possible.length !== 1) throw new Error('Ambiguous testimony');
  const answer = possible[0];
  const fault = mistakes(answer, clues)[0] ?? -1;
  let path = [start], flagged = -1, attempts = 0, hints = 0, result = null;
  const matches = row => path.every((id, i) => row.ids[i] === id);
  const done = () => result === 'solved';
  function choices() {
    if (path.length > length) return [];
    return [...new Set(rows.filter(matches).map(row => row.ids[path.length]))];
  }
  function step(id) {
    if (done() || !choices().includes(id)) return false;
    path.push(id);
    result = null;
    return true;
  }
  function rewind(index) {
    if (done() || !Number.isInteger(index) || index < 0 || index >= path.length - 1) return false;
    path.length = index + 1;
    result = null;
    return true;
  }
  function flag(index) {
    if (done() || !damaged || !Number.isInteger(index) || index < 0 || index >= clues.length) return false;
    flagged = index === flagged ? -1 : index;
    result = null;
    return true;
  }
  function submit() {
    if (result || path.length !== length + 1 || (damaged && flagged < 0)) return false;
    attempts++;
    result = matches(answer) && flagged === fault ? 'solved' : 'retry';
    return true;
  }
  function tip() {
    if (done()) return null;
    hints++;
    const first = path.findIndex((id, i) => answer.ids[i] !== id);
    if (first >= 0) return { rewind: first - 1 };
    if (path.length <= length) return { next: answer.ids[path.length] };
    return { fault };
  }
  function view() {
    const candidates = rows.filter(matches);
    return { path: path.slice(), flagged, attempts, hints, result, choices: choices(), count: candidates.length,
      marks: candidates[0].marks.slice(0, path.length - 1) };
  }
  return { step, rewind, flag, submit, tip, view };
}
