import { players } from './players.js';
import { adjust, controls, inBetween } from './rig.js';
import { decode, encode, maxCues, opening, track, validCue } from './score.js';

const clone = object => structuredClone(object);

function midpoint(a, b) {
  const pose = inBetween(a, b, .5);
  return Object.fromEntries(controls.map(key => [key, Math.round(pose[key])]));
}

// Commands never mutate history. Each snapshot includes the selection
// so undoing a deletion restores the cue under the operator's hands.
export function director(initial = opening()) {
  let score = decode(encode(initial));
  if (!score) throw new Error('Invalid starting cues');
  let index = 0;
  let clipboard;
  const past = [], future = [];
  const current = () => score.cues[index];
  const snapshot = () => ({ score, index });

  function commit(next, cursor) {
    if (!next.cues.every(validCue) || !next.cast.every(id => players.some(p => p.id === id))) return false;
    const valid = decode(encode(next));
    if (!valid || !valid.cues[cursor] || encode(score) === encode(valid)) return false;
    past.push(snapshot());
    if (past.length > 80) past.shift();
    future.length = 0;
    score = valid;
    index = cursor;
    return true;
  }
  function seek(i) {
    if (!Number.isInteger(i) || !score.cues[i]) return false;
    index = i;
    return true;
  }
  function patch(values) {
    const next = clone(score);
    next.cues[index] = { ...current(), ...values };
    return commit(next, index);
  }
  function move(side, key, amount) {
    if (side !== 'left' && side !== 'right') return false;
    const pose = adjust(current()[side], key, amount);
    return !!pose && patch({ [side]: pose });
  }
  function recast(i, id) {
    if (![0, 1].includes(i)) return false;
    const next = clone(score);
    next.cast[i] = id;
    return commit(next, index);
  }
  function insert(rows) {
    if (!rows.length || rows.length + score.cues.length > maxCues) return false;
    const next = clone(score);
    next.cues.splice(index + 1, 0, ...rows);
    return commit(next, index + 1);
  }
  function split() {
    const a = current(), b = score.cues[index + 1];
    if (!b || a.beats < 2 || score.cues.length === maxCues) return false;
    const next = clone(score);
    const beats = Math.floor(a.beats / 2);
    next.cues[index].beats -= beats;
    next.cues.splice(index + 1, 0, {
      ...a, beats, anchor: Math.round((a.anchor + b.anchor) / 2),
      left: midpoint(a.left, b.left), right: midpoint(a.right, b.right),
    });
    return commit(next, index + 1);
  }
  function remove() {
    if (score.cues.length === 1) return false;
    const next = clone(score);
    next.cues.splice(index, 1);
    return commit(next, Math.min(index, next.cues.length - 1));
  }
  function shift(delta) {
    const at = index + delta;
    if (![-1, 1].includes(delta) || !score.cues[at]) return false;
    const next = clone(score);
    [next.cues[index], next.cues[at]] = [next.cues[at], next.cues[index]];
    return commit(next, at);
  }
  function undo(from, into) {
    if (!from.length) return false;
    into.push(snapshot());
    ({ score, index } = from.pop());
    return true;
  }
  function copy(to = index) {
    if (!Number.isInteger(to) || to < index || to >= score.cues.length) return false;
    clipboard = score.cues.slice(index, to + 1);
    return true;
  }
  function load(text) {
    const valid = decode(text);
    return !!valid && commit(valid, 0);
  }
  return {
    seek, patch, move, recast, split, shift, remove, copy, load,
    drape: curtain => commit({ ...score, curtain }, index),
    lightScreen: screen => commit({ ...score, screen }, index),
    suspend: hanging => commit({ ...score, hanging }, index),
    duplicate: () => insert([current()]),
    paste: reverse => !!clipboard && insert(reverse ? clipboard.slice().reverse() : clipboard),
    undo: () => undo(past, future), redo: () => undo(future, past),
    get canUndo() { return !!past.length; },
    get canRedo() { return !!future.length; },
    get copied() { return clipboard?.length || 0; },
    get index() { return index; },
    get cue() { return clone(current()); },
    get score() { return clone(score); },
    get timeline() { return track(clone(score)); },
    get code() { return encode(score); },
  };
}
