import { cameraCase, cheapestProof, drift, splitCost } from './photo-clock.js';
import { fingerprint } from './city-chain.js';

export function cameraDistrict(graph, district, length, edition) {
  for (const person of graph.people) {
    if (person.district !== district) continue;
    const puzzle = cameraCase(graph, person.id, length, edition);
    if (puzzle) return puzzle;
  }
  return null;
}

export function photoDesk(puzzle) {
  const { rows, cards, answer, printed, frame } = puzzle;
  let remaining = rows.map((_, i) => i);
  const opened = [], history = [], errors = [];
  let cost = 0, solved = false, proof;
  function receipt(index) {
    if (!Number.isInteger(index) || !cards[index] || solved) return false;
    const { values, cost: price } = cards[index];
    const next = remaining.filter(i => values[i] === values[answer]);
    if (next.length === remaining.length) return false;
    history.push({ index, before: remaining.length, after: next.length });
    remaining = next;
    opened.push(index);
    cost += price;
    return true;
  }
  function adjust(offset) {
    if (solved || remaining.length !== 1 || !drift.includes(offset) || errors.includes(offset)) return false;
    if (rows[answer].log[frame].begin + offset === printed) {
      solved = true;
      proof = cheapestProof(puzzle);
    } else errors.push(offset);
    return true;
  }
  function view() {
    const available = [];
    if (remaining.length > 1) cards.forEach((card, index) => {
      const split = splitCost(card, remaining);
      if (split.outcomes > 1) available.push({ index, ...split });
    });
    available.sort((a, b) => b.efficiency - a.efficiency || a.worst - b.worst || a.index - b.index);
    return { remaining: remaining.slice(), opened: opened.slice(), cost, available,
      history: history.map(event => ({ ...event })), errors: errors.slice(), solved,
      proof: proof && { cost: proof.cost, cards: proof.cards.slice() } };
  }
  return { view, receipt, adjust };
}

export function proofCode(puzzle, desk) {
  const { solved, opened, errors } = desk.view();
  if (!solved) return null;
  const { rows, answer, frame, printed } = puzzle;
  const offset = printed - rows[answer].log[frame].begin;
  const raw = [puzzle.id, answer, opened.join('.'), [...errors, offset].map(v => drift.indexOf(v)).join('.')].join('/');
  return 'LENS1/' + raw + '/' + fingerprint(raw);
}

export function readProof(puzzle, code) {
  if (typeof code !== 'string' || code.length > 280 || !/^LENS1\/[0-9./]+$/.test(code)) return null;
  const parts = code.split('/');
  if (parts.length !== 6 || String(puzzle.id) !== parts[1]) return null;
  const answer = Number(parts[2]);
  if (!Number.isInteger(answer) || !puzzle.rows[answer]) return null;
  const challenge = { ...puzzle, answer };
  const desk = photoDesk(challenge);
  for (const n of parts[3].split('.')) if (!desk.receipt(Number(n))) return null;
  for (const n of parts[4].split('.')) if (!desk.adjust(drift[Number(n)])) return null;
  return proofCode(challenge, desk) === code ? { challenge, desk } : null;
}

// Compare proofs for the same printed photograph and the same route.
// Alternative editions have identical camera settings but different routes.
export function compareProof(puzzle, desk, code) {
  if (!desk.view().solved) return null;
  const other = readProof(puzzle, code);
  if (!other || other.challenge.answer !== puzzle.answer) return null;
  const a = desk.view(), b = other.desk.view();
  return { cost: a.cost - b.cost, mistakes: a.errors.length - b.errors.length,
    shared: a.opened.filter(i => b.opened.includes(i)),
    mine: a.opened.filter(i => !b.opened.includes(i)), theirs: b.opened.filter(i => !a.opened.includes(i)),
    other: b };
}
