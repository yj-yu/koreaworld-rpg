import { WIDTH, HEIGHT, pack, ready, replayTruck, dimensions } from './truck.js';
import { floorState, met, rearrange } from './room.js';

// Fill the leftmost lowest opening first. Any completion must eventually
// cover that cell, and a level crate covering it cannot extend further left.
// Reordering independent drops does not change the transmitted weights.
function opening(truck) {
  for (let i = 0; i < truck.grid.length; i++) {
    if (truck.grid[i] === null) return { x: i % WIDTH, y: Math.floor(i / WIDTH) };
  }
  return null;
}

function loadKey(truck) {
  return truck.grid.map(i => i === null ? '-' : String(truck.stack[i].id)).join('');
}

export function finishLoad(plan, truck, budget = 1800) {
  const dead = new Set();
  let visits = 0;
  function search(current) {
    if (++visits > budget) return undefined;
    const hole = opening(current);
    if (!hole) return ready(plan, current) ? null : [];
    const key = loadKey(current);
    if (dead.has(key)) return null;
    const options = [];
    plan.boxes.forEach((box, id) => {
      if (current.stack.some(b => b.id === id)) return;
      for (const turn of box.rotate ? [false, true] : [false]) {
        const [width, height] = dimensions(box, turn);
        if (hole.x + width > WIDTH || hole.y + height > HEIGHT) continue;
        const move = [id, hole.x, turn];
        const next = pack(plan, current, ...move);
        if (next.error) continue;
        const ideal = plan.solution.find(move => move[0] === id);
        const priority = Number(ideal[0] === id && ideal[1] === hole.x && ideal[2] === turn);
        options.push({ move, next: next.truck, priority, mass: box.mass });
      }
    });
    options.sort((a, b) => b.priority - a.priority || b.mass - a.mass);
    for (const { move, next } of options) {
      const tail = search(next);
      if (tail === undefined) return undefined;
      if (tail) return [move, ...tail];
    }
    dead.add(key);
    return null;
  }
  const moves = search(truck);
  return { moves, visits, exhausted: moves === undefined };
}

// If search stops early, offer a known reference fork. Never call an
// unsearched branch impossible, and never erase a player's work on a hint.
export function loadAdvice(plan, moves, budget) {
  const truck = replayTruck(plan, moves);
  if (!truck) return null;
  const reference = plan.solution;
  let same = 0;
  while (same < moves.length && moves[same].every((v, i) => v === reference[same][i])) same++;
  if (same === moves.length) {
    return same === reference.length ? null : { keep: same, move: reference[same] };
  }
  const result = finishLoad(plan, truck, budget);
  if (result.moves) {
    return result.moves.length ? { keep: moves.length, move: result.moves[0] } : null;
  }
  return { keep: same, move: reference[same], limited: result.exhausted };
}

function useful(room, state) {
  return room.wishes.filter(w => met(w, state)).length;
}

// Suggest a legal place for the chosen item. Prefer a requested position,
// then open floor near the entrance. The reference home can be assembled
// in any unloading order because removing items never blocks a path.
export function floorAdvice(room, placed, id) {
  const reference = room.solution[id];
  if (!reference) return null;
  if (!rearrange(room, placed, reference).error) return reference;
  let best = null;
  for (let at = 0; at < room.floor.length; at++) {
    for (const turn of room.sizes[id] === 2 ? [false, true] : [false]) {
      const move = [id, at, turn];
      const result = rearrange(room, placed, move);
      if (result.error) continue;
      const score = useful(room, result.state) * room.floor.length + result.state.access.queue.length;
      if (!best || score > best.score) best = { move, score };
    }
  }
  return best?.move || null;
}

export function referenceHome(room, ids) {
  const items = ids.map(id => room.solution[id].slice());
  if (floorState(room, items).error) return null;
  return items;
}
