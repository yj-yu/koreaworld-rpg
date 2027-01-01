import { hash } from '../../journey/busk-core.js';
import { compile, excerpt } from './tape.js';

export const difficulties = [3, 4, 6, 8];

function shuffled(items, seed) {
  const a = items.slice();
  let state = hash(seed);
  for (let i = a.length - 1; i > 0; i--) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    const j = state % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// The A phrase repeats three times. Choose only audibly distinct bars;
// neither the venue nor the bar number can resolve identical performances.
export function fragments(day, shelf, ids) {
  const unique = new Map();
  for (const id of ids) {
    const stop = shelf.get(id);
    if (!stop) continue;
    const score = compile(day, shelf, { bpm: 96, clips: [{ ...excerpt(stop), mask: 1 }] });
    for (const from of [0, 1, 2, 3, 8, 9, 10, 11]) {
      const notes = score.events.filter(e => Math.floor(e.beat / 4) === from);
      const key = JSON.stringify(notes.map(e => [e.beat % 4, e.pitch, e.length, e.level]));
      if (notes.length && !unique.has(key)) {
        unique.set(key, { ...excerpt(stop), from, bars: 1, mask: 1 });
      }
    }
  }
  return [...unique.values()];
}

export function round(day, shelf, ids, size, variant) {
  if (!difficulties.includes(size) || !Number.isInteger(variant) || variant < 0) return null;
  const seed = JSON.stringify([day, ids, size, variant]);
  const cards = shuffled(fragments(day, shelf, ids), seed).slice(0, size);
  if (cards.length !== size) return null;
  const answer = shuffled(cards.map((_, i) => i), 'order:' + seed);
  if (answer.every((v, i) => v === i)) answer.push(answer.shift());
  return assemble(cards, answer, indices => compile(day, shelf, { bpm: 96, clips: indices.map(i => cards[i]) }));
}

// Shared mixes use actual bars from the edit, including instrument choices
// and transposition. Sample every section before taking a second bar.
export function cut(record) {
  const { score, day, shelf, code } = record;
  const unique = new Set(), chosen = [];
  const events = Array.from({ length: score.beats / 4 }, () => []);
  for (const e of score.events) events[Math.floor(e.beat / 4)].push([e.beat % 4, e.part, e.pitch, e.length, e.level]);
  for (let offset = 0; offset < 16 && chosen.length < 8; offset++) {
    for (const section of score.sections) {
      if (chosen.length === 8) break;
      if (offset >= section.clip.bars) continue;
      const bar = section.start / 4 + offset;
      const signature = JSON.stringify(events[bar]);
      if (unique.has(signature)) continue;
      unique.add(signature);
      chosen.push({ bar, clip: { ...section.clip, from: section.clip.from + offset, bars: 1 } });
    }
  }
  if (chosen.length < 3) return null;
  chosen.sort((a, b) => a.bar - b.bar);
  const cards = shuffled(chosen, code);
  if (cards.every((c, i) => c === chosen[i])) cards.push(cards.shift());
  const answer = chosen.map(c => cards.indexOf(c));
  const scoreFor = indices => compile(day, shelf, { bpm: score.bpm, clips: indices.map(i => cards[i].clip) });
  return { size: cards.length, bars: chosen.map(c => c.bar + 1), create: () => assemble(cards, answer, scoreFor) };
}

function assemble(cards, answer, score) {
  const size = cards.length;
  const order = [];
  let attempts = 0, hints = 0, locked = 0, solved = false;

  function choose(i) {
    if (solved || !Number.isInteger(i) || !cards[i] || order.includes(i)) return false;
    order.push(i);
    return true;
  }
  function undo() {
    if (solved || order.length <= locked) return false;
    order.pop();
    return true;
  }
  function hint() {
    if (solved || locked >= size - 1) return false;
    order.length = locked;
    order.push(answer[locked++]);
    hints++;
    return true;
  }
  function check() {
    if (solved || order.length !== size) return null;
    attempts++;
    while (locked < size && order[locked] === answer[locked]) locked++;
    solved = locked === size;
    order.length = locked;
    return { solved, locked, attempts, hints };
  }
  return {
    choose, undo, hint, check, target: () => score(answer),
    preview: i => Number.isInteger(i) && cards[i] ? score([i]) : null,
    listen: () => score(order), get order() { return order.slice(); },
    get locked() { return locked; }, get solved() { return solved; },
    get attempts() { return attempts; }, get hints() { return hints; },
  };
}
