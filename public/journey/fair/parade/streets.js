import {draw, shuffle} from './bands.js';

export function neighbours(size, tile) {
  const x = tile % size;
  const y = Math.floor(tile / size);
  const cells = [];
  if (y > 0) cells.push(tile - size);
  if (x > 0) cells.push(tile - 1);
  if (x < size - 1) cells.push(tile + 1);
  if (y < size - 1) cells.push(tile + size);
  return cells;
}

function connected(size, walls) {
  const open = new Set([0]);
  for (const tile of open) {
    for (const next of neighbours(size, tile)) {
      if (!walls.includes(next)) open.add(next);
    }
  }
  return open.size === size * size - walls.length;
}

export function streets(seed, level, order) {
  const random = draw(seed ^ 0x6a745de9);
  const size = level === 1 ? 4 : 5;
  const start = size * (size - 1);
  const gate = size - 1;
  const candidates = shuffle(Array.from({length:size * size}, (_, i) => i)
    .filter(i => i !== start && i !== gate && i !== 0), random);
  const walls = [];
  // Only close a street if every other point can still reach the gate.
  for (const tile of candidates) {
    if (connected(size, [...walls, tile])) walls.push(tile);
    if (walls.length >= level + 1) break;
  }
  const available = shuffle([0, ...candidates.filter(x => !walls.includes(x))], random);
  // Spread stops out, so following their numbers matters more than
  // moving in a straight line to the finish.
  const stops = [];
  let previous = start;
  for (let i = 0; i <= level; i++) {
    const distance = cell => Math.abs(Math.floor(cell / size) - Math.floor(previous / size)) +
      Math.abs(cell % size - previous % size);
    const far = available.findIndex(cell => distance(cell) >= size - 1 && !neighbours(size, gate).includes(cell));
    const [tile] = available.splice(far < 0 ? 0 : far, 1);
    stops.push({tile, lantern:order[i]});
    previous = tile;
  }
  const wet = available.splice(0, level);
  const signals = available.splice(0, level - 1);
  const phase = random(3);
  const map = {size, start, gate, walls, stops, wet, signals, phase};
  const target = shortest(map, depart(map)).at(-1).time;
  return {...map, target, deadline:target + 4 - level};
}

export function depart(map) {
  return {tile:map.start, time:0, stamped:0};
}

export function finished(map, state) {
  return state.tile === map.gate && state.stamped === map.stops.length;
}

export function waitTime(map, time) {
  return (map.phase - time % 3 + 3) % 3;
}

// One minute per block. Mud costs a minute. Marshals hold the group until
// the light turns green, then it still takes one minute to cross.
export function walk(map, from, tile) {
  if (finished(map, from) || !neighbours(map.size, from.tile).includes(tile) ||
      map.walls.includes(tile)) return null;
  const stamped = from.stamped + Number(map.stops[from.stamped]?.tile === tile);
  const waiting = map.signals.includes(tile) ? waitTime(map, from.time) : 0;
  const time = from.time + 1 + waiting + Number(map.wet.includes(tile));
  return {tile, time, stamped};
}

// Signal waits obey FIFO: arriving at the same stop earlier never hurts.
// At most 25 * 5 distinct (position, stamp count) pairs, so scanning the
// frontier avoids heap overhead and deterministic tie-breaking is free.
export function shortest(map, origin) {
  const key = state => state.tile + state.stamped * map.size * map.size;
  const best = new Map([[key(origin), origin.time]]);
  const candidates = [{state:origin, parent:null}];
  while (candidates.length) {
    let index = 0;
    for (let i = 1; i < candidates.length; i++) {
      if (candidates[i].state.time < candidates[index].state.time) index = i;
    }
    const [node] = candidates.splice(index, 1);
    if (node.state.time !== best.get(key(node.state))) continue;
    if (finished(map, node.state)) {
      const path = [];
      for (let here = node; here.parent; here = here.parent) path.push(here.state);
      return path.reverse();
    }
    for (const tile of neighbours(map.size, node.state.tile)) {
      const state = walk(map, node.state, tile);
      if (!state || (best.get(key(state)) ?? Infinity) <= state.time) continue;
      best.set(key(state), state.time);
      candidates.push({state, parent:node});
    }
  }
  return null;
}

export function clock(startMinute, elapsed) {
  const total = startMinute + elapsed;
  return [Math.floor(total / 60) % 24, total % 60].map(n => String(n).padStart(2,'0')).join(':');
}

export function location(map, tile) {
  return String.fromCharCode(65 + tile % map.size) + (1 + Math.floor(tile / map.size));
}
