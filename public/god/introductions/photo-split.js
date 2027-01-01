import { fingerprint } from './city-chain.js';
import { cameraCase, cheapestProof } from './photo-clock.js';

// A rival mask contains exactly the cards on which it differs from
// the answer. Keep one rival alive in each envelope. Any clue which
// rules out both designated rivals must stay in the darkroom.
export function divideFilm(puzzle) {
  const { answer, rows, cards } = puzzle;
  const masks = rows.map((_, i) => cards.reduce((mask, c, n) =>
    c.values[i] === c.values[answer] ? mask : mask | (1n << BigInt(n)), 0n));
  const rivals = [...new Set(masks.filter((_, i) => i !== answer))];
  if (rivals.includes(0n)) return null;
  let best;
  for (const [i, a] of rivals.entries()) {
    for (let j = i + 1; j < rivals.length; j++) {
      const b = rivals[j];
      if (!(a & ~b) || !(b & ~a)) continue;
      const excluded = a & b;
      if (rivals.some(mask => !(mask & ~excluded))) continue;
      const sides = [[], []], free = [];
      cards.forEach((_, k) => {
        const bit = 1n << BigInt(k);
        if (bit & excluded) return;
        if (bit & a) sides[1].push(k);
        else if (bit & b) sides[0].push(k);
        else free.push(k);
      });
      // Favour multiple independent alternatives on both sides, then
      // spread the remaining readings across the smaller envelopes.
      const required = Math.min(...sides.map(s => s.length));
      for (const n of free) sides[Number(sides[0].length > sides[1].length)].push(n);
      if (Math.min(...sides.map(s => s.length)) < 2) continue;
      const score = Math.min(required, 3) * 100 + sides.flat().length;
      if (!best || score > best.score) best = { score, sides };
      if (score === 300 + cards.length) return sides;
    }
  }
  return best?.sides ?? null;
}

export function splitCase(graph, area, length, edition) {
  if (![area, length, edition].every(Number.isInteger) || area < 0 || area >= 25 ||
      length < 3 || length > 5 || edition < 0 || edition > 2) return null;
  const districts = [...new Set(graph.people.map(p => p.district))];
  const people = graph.people.filter(p => p.district === districts[area]);
  for (const person of people) {
    const base = cameraCase(graph, person.id, length, edition);
    if (!base) continue;
    // Reserve three different itineraries, even where the originally
    // sampled route cannot be split. Never fall back to a solo puzzle.
    const selected = [];
    for (let i = 0; i < base.rows.length && selected.length <= edition; i++) {
      const answer = (base.id + i) % base.rows.length;
      const puzzle = { ...base, answer };
      const sides = divideFilm(puzzle);
      if (sides) selected.push({ puzzle, sides });
    }
    if (!selected[edition]) continue;
    const { puzzle, sides } = selected[edition];
    const proof = cheapestProof({ ...puzzle, cards: sides.flat().map(i => puzzle.cards[i]) });
    if (!proof) continue;
    const minimum = { cost: proof.cost, cards: proof.cards.map(i => sides.flat()[i]) };
    const key = [area, length, edition, fingerprint([puzzle.id, puzzle.answer, sides])].join('.');
    return { puzzle, sides, key, minimum };
  }
  return null;
}

export function narrow(film, indices) {
  const { cards, rows, answer } = film.puzzle;
  return rows.map((_, i) => i).filter(i =>
    indices.every(n => cards[n].values[i] === cards[n].values[answer]));
}

export function developPair(film, picks) {
  if (!Array.isArray(picks) || picks.length !== 2) return null;
  const costs = [];
  for (let side = 0; side < 2; side++) {
    const list = picks[side];
    if (!Array.isArray(list) || list.length > film.sides[side].length ||
        new Set(list).size !== list.length || list.some(n => !film.sides[side].includes(n))) return null;
    costs.push(list.reduce((sum, i) => sum + film.puzzle.cards[i].cost, 0));
  }
  const remaining = narrow(film, picks.flat());
  return { costs, total: costs[0] + costs[1], remaining, unique: remaining.length === 1 };
}

function envelope(key, side, ids) {
  const body = [key, side, ids.join('.')].join('/');
  return 'DARK1/' + body + '/' + fingerprint(body);
}

export function printEnvelope(film, side, ids) {
  if (![0,1].includes(side) || !Array.isArray(ids) || !ids.length ||
      !developPair(film, side ? [[], ids] : [ids, []])) return null;
  return envelope(film.key, side, [...ids].sort((a,b) => a - b));
}

export function readEnvelope(graph, code) {
  if (typeof code !== 'string' || code.length > 220 || !/^DARK1\/[0-9./]+$/.test(code)) return null;
  const parts = code.split('/');
  if (parts.length !== 5 || String(fingerprint(parts.slice(1, 4).join('/'))) !== parts[4]) return null;
  const [area, length, edition] = parts[1].split('.').map(Number);
  const side = Number(parts[2]), ids = parts[3].split('.').map(Number);
  const film = splitCase(graph, area, length, edition);
  if (!film || printEnvelope(film, side, ids) !== code) return null;
  return { area, length, edition, film, side, ids };
}

export function pairSession(film) {
  const picks = [[], []];
  let solved = false, misses = 0;
  function change(side, id) {
    if (solved || ![0,1].includes(side) || !film.sides[side].includes(id)) return false;
    const list = picks[side];
    const n = list.indexOf(id);
    if (n < 0) list.push(id);
    else list.splice(n, 1);
    return true;
  }
  function receive(packet) {
    if (solved || packet?.film?.key !== film.key || ![0,1].includes(packet.side)) return false;
    if (!printEnvelope(film, packet.side, packet.ids)) return false;
    picks[packet.side] = packet.ids.slice();
    return true;
  }
  function confirm(offset) {
    if (solved || !Number.isInteger(offset) || Math.abs(offset) > 60 || offset % 15 ||
        !developPair(film, picks).unique) return false;
    const { rows, answer, frame, printed } = film.puzzle;
    solved = rows[answer].log[frame].begin + offset === printed;
    if (!solved) misses++;
    return true;
  }
  function view() {
    const state = developPair(film, picks);
    return { ...state, picks: picks.map(list => list.slice()), solved, misses };
  }
  return { change, receive, confirm, view };
}
