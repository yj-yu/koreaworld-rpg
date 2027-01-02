import { delivered, choices, walks } from './floor.js';

// Pull a crate backwards from its own dock on an otherwise empty floor.
// Each reverse move also needs a second free cell for the porter.
export function approach(board, dock) {
  const distance = new Map([[dock, 0]]);
  for (const [cell, cost] of distance) {
    board.links[cell].forEach((near, direction) => {
      if (near < 0 || distance.has(near) || board.links[near][direction] < 0) return;
      distance.set(near, cost + 1);
    });
  }
  return distance;
}

export function navigator(board) {
  const distances = board.docks.map(dock => approach(board, dock));
  function trapped(state) {
    return state.boxes.findIndex((cell, i) => !distances[i].has(cell));
  }
  // Push-count BFS. Positions reachable without pushing are equivalent.
  // A hard stop reports unknown, never a false deadlock.
  function* plan(start, budget = 18000) {
    if (delivered(board, start)) return { path: '', pushes: 0, visited: 0 };
    if (trapped(start) >= 0) return { blocked: true, visited: 0 };
    const queue = [{ state: start, path: '' }];
    const seen = new Set();
    for (let i = 0; i < queue.length; i++) {
      const { state, path } = queue[i];
      const paths = walks(board, state);
      const key = state.boxes.join('/') + ':' + Math.min(...paths.keys());
      if (seen.has(key)) continue;
      if (seen.size >= budget) return { exhausted: true, visited: seen.size };
      seen.add(key);
      for (const action of choices(board, state, paths)) {
        if (trapped(action.state) >= 0) continue;
        const route = path + action.path;
        if (delivered(board, action.state)) {
          return {
            path: route, pushes: action.state.pushes - start.pushes,
            first: choices(board, start).find(item => route.startsWith(item.path)),
            visited: seen.size,
          };
        }
        queue.push({ state: action.state, path: route });
      }
      queue[i] = null;
      yield seen.size;
    }
    return { blocked: true, visited: seen.size };
  }
  return { plan, trapped, distances };
}
