import { possibilities, satisfies } from './deduction.js';

// Each bit stands for a testimony in this hearing. An alternative history
// survives precisely when its disagreements miss every cited testimony.
// Keep one example per disagreement pattern so a closed notebook never
// retains all 14,400 expert histories.
function examine(rows, claim, size, witness) {
  const expected = satisfies(witness, claim);
  const examples = new Map();
  for (const { path, mask } of rows) {
    if (satisfies(path, claim) === expected) continue;
    if (!mask) return null; // The available witnesses do not settle this question.
    if (!examples.has(mask)) examples.set(mask, path);
  }
  if (!examples.size) return null;
  // The hearing admits at most six statements. Search all 63 subsets,
  // including proofs that do not use the case's original decisive clues.
  let proof = [];
  for (let subset = 1; subset < (1 << size); subset++) {
    let sufficient = true;
    for (const mask of examples.keys()) {
      if (!(mask & subset)) {
        sufficient = false;
        break;
      }
    }
    if (!sufficient) continue;
    const ids = [];
    for (let i = 0; i < size; i++) if (subset & (1 << i)) ids.push(i);
    if (!proof.length || ids.length < proof.length) proof = ids;
    if (proof.length === 1) break;
  }
  return { claim, expected, examples, proof };
}

// Vary affirmative and negative formulations independently of the answer.
// Otherwise most proposed hours in a five-person hearing would be false.
function questions(n, phase) {
  const claims = [];
  for (let offset = 0; offset < n; offset++) {
    for (let a = 0; a < n; a++) {
      const b = (a + offset) % n;
      const negative = (phase + a + offset) % 2;
      const visit = negative ? 'avoid' : 'visit';
      const time = negative ? 'at' : 'absent';
      claims.push({ op: visit, a, b: b + n }, { op: time, a, b }, { op: time, a: a + n, b });
      if (a === b) continue;
      for (const track of [0, n]) {
        const pair = { a: a + track, b: b + track };
        claims.push({ op: 'before', ...pair }, { op: 'next', ...pair });
        if (a < b) claims.push({ op: 'apart', ...pair }, { op: 'beside', ...pair });
      }
    }
  }
  return claims;
}

function rotate(items, by) {
  const start = by % items.length;
  return items.slice(start).concat(items.slice(0, start));
}

function docket(state, round) {
  const { n, clues, reason, found } = state;
  const ids = rotate([...new Set([...reason, ...found])], round).slice(0, 6);
  const facts = ids.map(i => clues[i]);
  const rows = possibilities(n).map(path => ({
    path, mask: facts.reduce((m, clue, i) => satisfies(path, clue) ? m : m | (1 << i), 0),
  }));
  const witness = rows.find(row => !row.mask);
  if (!witness) return null;
  const picks = [];
  const backups = [];
  const pool = questions(n, state.slot + round);
  const pairs = new Set();
  // Vary the person and kind of claim before returning to the same topic.
  for (const claim of rotate(pool, 7 * round + state.slot)) {
    if (facts.some(c => c.op === claim.op && c.a === claim.a && c.b === claim.b)) continue;
    // For instance, a verdict on 'an hour apart' also answers 'two or
    // more hours apart'. Ask about each pair only once per hearing.
    const pair = claim.op === 'at' || claim.op === 'absent' ? 'time-' + claim.a :
      [claim.a, claim.b].sort().join('-');
    if (pairs.has(pair)) continue;
    const item = examine(rows, claim, ids.length, witness.path);
    if (!item) continue;
    pairs.add(pair);
    if (item.proof.length === 1 || picks.some(p => p.claim.a === claim.a)) {
      if (backups.length < 4) backups.push(item);
    } else picks.push(item);
    if (picks.length === 4) break;
  }
  const deck = rotate(picks.concat(backups).slice(0, 4), round);
  return { ids, deck, witness: witness.path };
}

// This is an exercise on the testimony the player actually heard. It never
// reads the secret itinerary, notes, or the uncollected part of the puzzle.
export function hearing(state, round = 0) {
  if (!state.solved || !Number.isSafeInteger(round) || round < 0) return null;
  const file = docket(state, round);
  if (!file?.deck.length) return null;
  const { ids, deck, witness } = file;
  let index = 0;
  let selection = 0;
  let feedback = null;
  let attempts = 0;
  let assisted = false;
  const history = [];
  const finished = () => index === deck.length;
  const open = () => !finished() && feedback?.kind !== 'accepted';
  const selected = () => ids.filter((_, i) => selection & (1 << i));
  function read() {
    return structuredClone({
      round, index, total: deck.length, done: finished(),
      ids, selected: selected(), claim: deck[index]?.claim,
      feedback, history, assisted,
    });
  }
  function toggle(id) {
    const i = ids.indexOf(id);
    if (!open() || i < 0) return false;
    selection ^= 1 << i;
    feedback = null;
    return true;
  }
  // A counterexample explains a gap in this particular selection. Test
  // the objection against that schedule, not the hidden case solution.
  function challenge(id) {
    if (feedback?.kind !== 'insufficient' || !ids.includes(id) || selected().includes(id)) return false;
    const clue = state.clues[id];
    const { path } = feedback;
    const slots = [path[clue.a]];
    if (!['during', 'at', 'absent'].includes(clue.op)) slots.push(path[clue.b]);
    feedback.objection = {
      id, contradicts: !satisfies(path, clue),
      slots: [...new Set(slots)].sort((a, b) => a - b),
    };
    return true;
  }
  function verdict(support) {
    if (!open() || !selection || typeof support !== 'boolean') return false;
    const current = deck[index];
    attempts++;
    if (support !== current.expected) {
      feedback = { kind: 'reversed', path: witness };
      return true;
    }
    for (const [mask, path] of current.examples) {
      if (selection & mask) continue;
      feedback = { kind: 'insufficient', path };
      return true;
    }
    const result = {
      claim: current.claim, support, citations: selected(),
      proof: current.proof.map(i => ids[i]), attempts, assisted,
    };
    history.push(result);
    feedback = { kind: 'accepted', result };
    return true;
  }
  function hint() {
    if (!open()) return false;
    const current = deck[index];
    const missing = current.proof.find(i => !(selection & (1 << i)) &&
      (!feedback?.path || feedback.kind !== 'insufficient' ||
        !satisfies(feedback.path, state.clues[ids[i]])));
    assisted = true;
    feedback = missing == null
      ? { kind: 'direction', support: current.expected }
      : { kind: 'recall', id: ids[missing] };
    return true;
  }
  function advance() {
    if (feedback?.kind !== 'accepted') return false;
    index++;
    selection = 0;
    attempts = 0;
    feedback = null;
    assisted = false;
    return true;
  }
  return { read, toggle, challenge, verdict, hint, advance };
}
