import { width, height } from './fragments.js';

const stride = width + 1;
export const point = id => ({ x: id % stride, y: Math.floor(id / stride) });
export const position = id => 'ABCDEFGHI'[id % stride] + (1 + Math.floor(id / stride));

// Follow the player's actual joins, including alternative valid assemblies.
// The outside of the vessel has no join and must never consume gold.
export function seams(mounts) {
  const owner = Array(width * height).fill(-1);
  for (const piece of mounts) {
    if (!piece || piece.wrong) return null;
    for (const { index } of piece.cells) {
      if (owner[index] !== -1) return null;
      owner[index] = piece.id;
    }
  }
  if (owner.includes(-1)) return null;
  const lines = [];
  for (const [i, id] of owner.entries()) {
    const x = i % width, y = Math.floor(i / width);
    const corner = x + stride * y;
    if (x && owner[i - 1] !== id) lines.push([corner, corner + stride]);
    if (y && owner[i - width] !== id) lines.push([corner, corner + 1]);
  }
  return lines;
}

function network(lines) {
  const links = new Map();
  function connect(a, b) {
    if (!links.has(a)) links.set(a, []);
    links.get(a).push(b);
  }
  for (const [a, b] of lines) {
    connect(a, b);
    connect(b, a);
  }
  return links;
}

// Pairing the odd vertices closes each connected component into a tour.
// Cutting those artificial pairs back out gives the minimum number of
// strokes. An already wet brush saves one start only at a legal endpoint.
export function starts(lines, wet = null) {
  const links = network(lines);
  const todo = new Set(links.keys());
  let total = 0;
  for (const first of todo) {
    const group = new Set([first]);
    let odd = 0;
    for (const id of group) {
      todo.delete(id);
      odd += links.get(id).length % 2;
      for (const next of links.get(id)) group.add(next);
    }
    total += Math.max(1, odd / 2);
    if (group.has(wet) && (!odd || links.get(wet).length % 2)) total--;
  }
  return total;
}

export function workshop(lines) {
  const par = starts(lines);
  let remaining = lines.slice();
  const strokes = [], past = [], future = [];
  let tip = null;

  function inspect() {
    const links = network(remaining);
    const choices = links.get(tip) ?? [];
    const estimate = strokes.length + starts(remaining, tip);
    const done = !remaining.length;
    let hint = null;
    if (choices.length) {
      hint = choices.find(next => {
        const rest = remaining.filter(pair => !(pair.includes(tip) && pair.includes(next)));
        return strokes.length + starts(rest, next) === estimate;
      });
    } else if (!done) {
      hint = [...links.keys()].find(id => starts(remaining, id) === estimate - strokes.length - 1);
    }
    return {
      par, done, estimate, hint, tip,
      choices: choices.length ? choices.slice() : [...links.keys()],
      fresh: !choices.length, remaining: remaining.slice(),
      strokes: strokes.map(path => path.slice()),
      undo: !!past.length, redo: !!future.length,
    };
  }

  function apply(id) {
    const nearby = remaining.filter(pair => pair.includes(tip));
    if (!nearby.length) {
      if (!remaining.some(pair => pair.includes(id))) return false;
      strokes.push([id]);
    } else {
      const edge = nearby.find(pair => pair.includes(id) && id !== tip);
      if (!edge) return false;
      remaining = remaining.filter(pair => pair !== edge);
      strokes.at(-1).push(id);
    }
    tip = id;
    past.push(id);
    return true;
  }

  function reset() {
    remaining = lines.slice();
    strokes.length = past.length = future.length = 0;
    tip = null;
  }

  return {
    inspect, reset,
    play(id) {
      if (!apply(id)) return false;
      future.length = 0;
      return true;
    },
    undo() {
      if (!past.length) return false;
      const replay = past.slice(0, -1);
      const saved = [...future, past.at(-1)];
      reset();
      for (const id of replay) apply(id);
      future.push(...saved);
      return true;
    },
    redo() { return future.length > 0 && apply(future.pop()); },
  };
}
