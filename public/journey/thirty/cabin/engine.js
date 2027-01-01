import { gate, footprint, occupied, pathfinder } from './floor.js';

export function initial(scene) {
  return { turn: 0, elapsed: 0, places: scene.groups.map(() => -1) };
}

export function doors(event) {
  return event.door === '*' ? ['F', 'R'] : [event.door];
}

export function inspect(scene, state, command, route = pathfinder()) {
  const event = scene.events[state.turn];
  if (!event) return { blocked: 'done' };
  if (!command || !doors(event).includes(command.door)) return { blocked: 'door' };
  const group = scene.groups[event.id];
  const place = command.place;
  if (!group.places.includes(place)) return { blocked: 'place' };
  if (!event.board && place !== state.places[event.id]) return { blocked: 'wrong' };
  const mask = occupied(scene, state, event.id);
  if (mask & footprint(place, group.size)) return { blocked: 'taken' };
  const entrance = gate(command.door, group.size);
  const start = event.board ? entrance : place, end = event.board ? place : entrance;
  const path = route(start, end, group.size, mask);
  if (!path) return { blocked: 'path' };
  // One second per cell of translation plus two seconds per tile
  // of the piece. These are deliberately abstract puzzle timings.
  const duration = path.length - 1 + group.size * 2;
  const places = state.places.slice();
  places[event.id] = event.board ? place : -1;
  return {
    event, group, path, duration, command,
    next: { turn: state.turn + 1, elapsed: state.elapsed + duration, places }
  };
}

export function choices(scene, state, route = pathfinder()) {
  const event = scene.events[state.turn];
  if (!event) return [];
  const points = event.board ? scene.groups[event.id].places : [state.places[event.id]];
  const moves = [];
  for (const door of doors(event)) {
    for (const place of points) {
      const move = inspect(scene, state, { door, place }, route);
      if (move.next) moves.push(move);
    }
  }
  return moves.sort((a, b) => a.duration - b.duration);
}

export function replay(scene, commands) {
  if (!Array.isArray(commands) || commands.length > scene.events.length) return null;
  let state = initial(scene);
  const moves = [];
  const route = pathfinder();
  for (const command of commands) {
    const move = inspect(scene, state, command, route);
    if (!move.next) return null;
    moves.push(move);
    state = move.next;
  }
  return { state, moves };
}

export function result(scene, state) {
  if (state.turn < scene.events.length || state.elapsed > scene.target) return null;
  return { moves: state.turn, seconds: state.elapsed + (scene.hold ? 30 : 0) };
}
