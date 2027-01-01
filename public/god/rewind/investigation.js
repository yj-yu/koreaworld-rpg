import { routineClues } from './routines.js';
import { reconstruction, review, implication } from './reconstruction.js';
import { possibilities, makeClues, consistent, answers, answerOf, proof, nextLead, conflict } from './deduction.js';

function generator(text) {
  let seed = 2166136261;
  for (const c of text) seed = Math.imul(seed ^ c.codePointAt(0), 16777619);
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function sample(values, n, random) {
  const copy = values.slice();
  for (let i = 0; i < n; i++) {
    const j = i + Math.floor(random() * (copy.length - i));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}

// Put a lead at each distinct person/hour pair before reusing a pair.
// Even a witness who has no clue at a particular time has a schedule.
function interviews(clues, n, random) {
  const sources = [];
  for (let slot = 0; slot < n; slot++) {
    for (let person = 0; person < n; person++) sources.push({ person, slot });
  }
  const shuffled = sample(sources, sources.length, random);
  // Speak to the resident whose routine anchors the testimony.
  const i = clues.findIndex(c => c.op === 'during');
  if (i >= 0) {
    const { witness, times } = clues[i];
    const j = shuffled.findIndex(s => s.person === witness && times.includes(s.slot));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return clues.map((_, index) => shuffled[index % shuffled.length]);
}

export function openCase(file, scene, n, round = 0) {
  const rows = possibilities(n);
  const random = generator([scene.day, scene.area, file.id, n, round].join('|'));
  const people = scene.cast.slice(0, n);
  while (people.length < n) people.push({ extra: people.length, day: [] });
  const sites = sample(file.leads, n, random);
  const slot = Math.floor(random() * n);
  const truth = rows[Math.floor(random() * rows.length)];
  const clues = makeClues(rows, truth, random, routineClues(people, file.start, truth));
  const sources = interviews(clues, n, random);
  return startInvestigation({ file, scene, n, round, people, sites, slot, clues, sources }, rows, truth);
}

// A resumed case has a validated puzzle but no connection to the original
// citizens. Both modes use the same rules for every action and claim.
export function startInvestigation(puzzle, rows, truth) {
  const { file, scene, n, round, people, sites, slot, clues, sources } = puzzle;
  const state = {
    file, scene, n, round, people, sites, slot, clues, sources,
    time: n - 1, found: new Set(), inspected: new Set(),
    notes: new Map(), edits: [], hints: new Set(),
    solved: false, errors: 0, visits: 0,
  };
  // Keep the solution private until a report can be proven. Neither a guessed
  // identity nor a correct guess with an impossible itinerary can solve a case.
  const board = reconstruction(n);
  const facts = () => [...state.found].map(i => clues[i]);
  function checkBoard() {
    const result = review(rows, facts(), board.read());
    if (result.status === 'verified') state.reconstructed = true;
    return result;
  }
  function explainBoard() {
    const result = implication(rows, facts(), board.read());
    if (result) {
      state.assisted ??= new Set();
      state.assisted.add(result.point.a);
    }
    return result;
  }
  let left = rows;
  function inspect(person) {
    if (state.solved || !Number.isInteger(person) || !people[person]) return [];
    const key = state.time * n + person;
    if (!state.inspected.has(key)) state.visits++;
    state.inspected.add(key);
    const added = [];
    sources.forEach((s, id) => {
      if (s.slot !== state.time || s.person !== person || state.found.has(id)) return;
      state.found.add(id);
      left = consistent(left, [clues[id]]);
      added.push(id);
    });
    return added;
  }
  function seek(time) {
    if (!Number.isInteger(time) || time < 0 || time >= n || state.solved) return false;
    state.time = time;
    return true;
  }
  function interviewsAt(time, person) {
    return sources.flatMap((source, i) =>
      source.slot === time && source.person === person ? [i] : []);
  }
  function unread(time, person) {
    return sources.some((source, i) => source.slot === time &&
      (person == null || source.person === person) && !state.found.has(i));
  }
  function lead() {
    const id = nextLead(rows, slot, clues, state.found);
    if (id == null) return null;
    state.hints.add(id);
    return sources[id];
  }
  function toggleNote(a, b) {
    if (state.solved || !Number.isInteger(a) || a < 0 || a >= 2 * n ||
        !Number.isInteger(b) || b < 0 || b >= n) return false;
    const key = a * n + b;
    const old = state.notes.get(key);
    state.edits.push([key, old]);
    if (state.edits.length > 100) state.edits.shift();
    if (old) state.notes.delete(key);
    else state.notes.set(key, { op: 'absent', a, b });
    return true;
  }
  function undo() {
    if (!state.edits.length || state.solved) return false;
    const [key, old] = state.edits.pop();
    if (old) state.notes.set(key, old);
    else state.notes.delete(key);
    return true;
  }
  function audit() {
    const notes = [...state.notes.values()];
    const remaining = consistent(left, notes);
    if (remaining.length) return { remaining: remaining.length, conflict: [] };
    return { remaining: 0, conflict: conflict(rows, [...state.found].map(i => clues[i]).concat(notes)) };
  }
  function report(person, place) {
    if (state.solved) return { status: 'closed' };
    if (!Number.isInteger(person) || !people[person] ||
        !Number.isInteger(place) || !sites[place]) return { status: 'incomplete' };
    const options = answers(left, slot);
    if (!options.some(a => a.person === person && a.place === place)) {
      state.errors++;
      return { status: 'contradiction' };
    }
    if (options.length > 1) return { status: 'unproven' };
    state.solved = true;
    state.reason = proof(rows, slot, clues, state.found);
    state.timeline = Array.from({ length: n }, (_, i) => answerOf(truth, i));
    return { status: 'solved' };
  }
  return {
    board, checkBoard, explainBoard,
    state, inspect, seek, interviewsAt, unread, lead, toggleNote, undo, audit, report,
    options: () => answers(left, slot),
    histories: () => left.length,
  };
}
