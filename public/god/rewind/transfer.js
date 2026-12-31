// A portable puzzle uses small numeric cards, never actor IDs, names, world
// coordinates, dates or RNG seeds. Only a routine used by a clue travels.
// Version 1 pins opcode and activity order; append rather than reorder.
import { files } from './cases.js';
import { possibilities, consistent } from './deduction.js';
import { startInvestigation } from './investigation.js';
import { streets } from './streets.js';
import { trace } from './route.js';

const prefix = 'RW1.';
const ops = ['absent', 'before', 'next', 'beside', 'apart', 'visit', 'avoid', 'during'];
const activities = ['commute', 'work', 'meal', 'cafe', 'shop', 'chat', 'walk', 'rest'];
export const maxLength = 4096;

function requireValid(ok) {
  if (!ok) throw Error('invalid case card');
}

function index(value, size) {
  requireValid(Number.isInteger(value) && value >= 0 && value < size);
  return value;
}

function list(items, limit) {
  requireValid(Array.isArray(items) && items.length <= limit);
  return items;
}

function distinct(items, size) {
  list(items, size);
  requireValid(new Set(items).size === items.length);
  return items.map(i => index(i, size));
}

function packClue(c, source) {
  const args = c.op === 'during' ? [c.witness, activities.indexOf(c.activity), c.times] : [c.b];
  return [source.slot, source.person, ops.indexOf(c.op), c.a, ...args];
}

function readClue(row, n) {
  list(row, 7);
  const [slot, person, opcode, a, b, activity, slots] = row;
  index(slot, n);
  index(person, n);
  const op = ops[index(opcode, ops.length)];
  index(a, n * 2);
  if (op === 'during') {
    requireValid(row.length === 7 && a < n && b === person && a !== b);
    const times = distinct(slots, n);
    requireValid(times.length >= 2 && times.length < n && times.includes(slot));
    return { op, a, witness: b, activity: activities[index(activity, activities.length)], times };
  }
  requireValid(row.length === 5);
  if (op === 'absent') index(b, n);
  else if (op === 'visit' || op === 'avoid') {
    index(b, 2 * n);
    requireValid(a < n && b >= n);
  } else {
    index(b, 2 * n);
    requireValid(a !== b && (a < n) === (b < n));
  }
  return { op, a, b };
}

function packProgress(game) {
  const s = game.state;
  const report = s.solved ? s.timeline[s.slot] : null;
  const walk = s.trace ? [
    s.trace.options.noStairs,
    s.trace.trail.slice(1).map(step => step.dir),
    s.trace.assists(),
  ] : null;
  return {
    at: s.time, seen: [...s.inspected], notes: [...s.notes.keys()],
    board: game.board.read(), pinned: game.board.saved() ?? null,
    proof: !!s.reconstructed && game.checkBoard().status === 'verified', hints: [...s.hints], assisted: [...(s.assisted || [])],
    errors: s.errors, report: report && [report.person, report.place], walk,
  };
}

export function exportCard(game, fresh = false) {
  const s = game.state;
  const data = {
    id: s.file.id, sites: s.sites.map(pair => s.file.leads.indexOf(pair)),
    slot: s.slot, facts: s.clues.map((c, i) => packClue(c, s.sources[i])),
    progress: fresh ? null : packProgress(game),
  };
  const code = prefix + btoa(JSON.stringify(data));
  requireValid(code.length <= maxLength);
  return code;
}

function restoreBoard(board, values, n) {
  requireValid(list(values, 2 * n).length === 2 * n);
  for (const track of [0, 1]) {
    const entries = values.slice(track * n, (track + 1) * n);
    distinct(entries.filter(t => t !== null), n);
    entries.forEach((t, i) => {
      if (t !== null) board.assign(track, t, i);
    });
  }
}

function restoreProgress(game, p) {
  const s = game.state;
  const { n } = s;
  for (const key of distinct(p.seen, n * n)) {
    game.seek(Math.floor(key / n));
    const person = key % n;
    requireValid(game.interviewsAt(s.time, person).length > 0);
    game.inspect(person);
  }
  game.seek(index(p.at, n));
  for (const key of distinct(p.notes, n * n * 2)) {
    game.toggleNote(Math.floor(key / n), key % n);
  }
  s.edits.length = 0;
  const board = game.board;
  if (p.pinned !== null) {
    restoreBoard(board, p.pinned, n);
    board.save();
    board.clear();
  }
  restoreBoard(board, p.board, n);
  board.forgetHistory();
  s.errors = index(p.errors, Number.MAX_SAFE_INTEGER);
  s.hints = new Set(distinct(p.hints, s.clues.length));
  s.assisted = new Set(distinct(p.assisted, n * 2));
  requireValid(typeof p.proof === 'boolean');
  if (p.proof) requireValid(game.checkBoard().status === 'verified');
  if (p.report !== null) {
    requireValid(list(p.report, 2).length === 2);
    requireValid(game.report(...p.report).status === 'solved');
  }
  if (p.walk !== null) {
    requireValid(s.solved && list(p.walk, 3).length === 3);
    const [stepFree, steps, hints] = p.walk;
    requireValid(typeof stepFree === 'boolean');
    const phase = (s.file.start + s.slot) % 4;
    const path = trace(streets[s.file.id], phase, stepFree, index(hints, Number.MAX_SAFE_INTEGER));
    requireValid(path);
    for (const dir of list(steps, 146)) requireValid(!path.step(index(dir, 4)).error);
    s.trace = path;
  }
}

// Validate and replay in isolation. A malformed code cannot partially change
// the current notebook. Never trust a saved answer or a claimed walking time.
export function importCard(input) {
  requireValid(typeof input === 'string' && input.length <= maxLength);
  const code = input.trim();
  requireValid(code.startsWith(prefix));
  const data = JSON.parse(atob(code.slice(prefix.length)));
  const file = files.find(f => f.id === data.id);
  requireValid(file);
  const sites = distinct(data.sites, file.leads.length).map(i => file.leads[i]);
  const n = sites.length;
  const rows = possibilities(n);
  const slot = index(data.slot, n);
  const clues = list(data.facts, n * n).map(row => readClue(row, n));
  const sources = data.facts.map(([slot, person]) => ({ slot, person }));
  const results = consistent(rows, clues);
  requireValid(results.length === 1);
  const people = sites.map((_, extra) => ({ extra, day: [] }));
  for (const c of clues) {
    if (c.op !== 'during') continue;
    for (const t of c.times) people[c.witness].day[file.start + t] = c.activity;
  }
  const scene = { area: '', day: '', cast: people, imported: true };
  const game = startInvestigation({
    file, scene, n, round: 0, people, sites, slot, clues, sources,
  }, rows, results[0]);
  if (data.progress !== null) restoreProgress(game, data.progress);
  return game;
}
