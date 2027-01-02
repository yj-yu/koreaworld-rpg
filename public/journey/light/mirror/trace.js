import { address, coordinate, height, width } from './boards.js';

export const delta = [[1,0], [0,1], [-1,0], [0,-1]];
export const inputPower = 8;

// Directions are clockwise from east in screen coordinates. A slash
// turns east to north, a backslash turns east to south.
export function reflect(dir, slope) {
  return dir ^ (slope === 1 ? 3 : 1);
}

export function scatter(type, slope, dir, color, power) {
  if (!slope || (type === 'cyan' && color === 1) || (type === 'amber' && color === 0)) {
    return [{ dir, power }];
  }
  const turned = reflect(dir, slope);
  if (type === 'split') {
    return [{ dir, power: power / 2 }, { dir: turned, power: power / 2 }];
  }
  return [{ dir: turned, power }];
}

// Incoherent geometric rays add at receivers. The visual model stops
// following a branch below 1/64 of a unit. Its energy remains accounted
// for as residual, never rounded into a successful receiver reading.
export const minPower = 1 / 64;
export function trace(board, values) {
  const received = board.goals.map(() => [0, 0]);
  const source = [0, 0];
  const lost = [0, 0];
  const residual = [0, 0];
  const visits = [];
  const segments = [];
  const controlsHit = new Set();
  const events = [];
  const queue = board.emitters.map(e => {
    source[e.color] += inputPower;
    return { ...e, power: inputPower };
  });
  let pending = null;
  let wrong = false;

  function stop(ray, at, kind) {
    const counter = kind === 'residual' ? residual : lost;
    counter[ray.color] += ray.power;
    events.push({ ...ray, at, kind });
  }

  while (queue.length) {
    const ray = queue.pop();
    if (ray.power < minPower) {
      stop(ray, ray.id, 'residual');
      continue;
    }
    const seen = new Set();
    let id = ray.id;
    for (;;) {
      // Test a directed cell, not just a position. Ordinary crossings
      // must not be mistaken for feedback loops.
      const key = id * 4 + ray.dir;
      if (seen.has(key)) {
        stop(ray, id, 'loop');
        break;
      }
      seen.add(key);
      const current = coordinate(id);
      const [dx, dy] = delta[ray.dir];
      const x = current.x + dx, y = current.y + dy;
      const outside = x < 0 || y < 0 || x >= width || y >= height;
      segments.push({
        from: id, dir: ray.dir, color: ray.color, power: ray.power, outside
      });
      if (outside) {
        stop(ray, id, 'edge');
        break;
      }
      id = address(x, y);
      const cell = board.cells[id];
      if (cell.kind === 'wall' || cell.kind === 'source') {
        stop(ray, id, cell.kind);
        break;
      }
      if (cell.kind === 'goal') {
        received[cell.index][ray.color] += ray.power;
        events.push({ ...ray, at: id, kind: 'goal', index: cell.index });
        break;
      }
      if (cell.kind === 'stamp') {
        if (cell.number !== visits.length + 1) wrong = true;
        visits.push(cell.number);
        events.push({ ...ray, at: id, kind: 'stamp', number: cell.number });
      }
      if (cell.kind !== 'control') continue;
      const index = cell.index;
      controlsHit.add(index);
      const slope = values[index];
      if (slope === -1) {
        pending ??= index;
        break;
      }
      const type = board.controls[index].type;
      const next = scatter(type, slope, ray.dir, ray.color, ray.power);
      events.push({ ...ray, at: id, index, kind: next.length === 2 ? 'split' : next[0].dir === ray.dir ? 'pass' : 'turn' });
      if (next.length === 1) ray.dir = next[0].dir;
      else {
        for (const part of next) queue.push({ ...part, id, color: ray.color });
        break;
      }
    }
  }
  const checks = board.goals.map((goal, index) =>
    goal.required.every((n, color) => received[index][color] === n));
  const complete = pending == null && checks.every(Boolean) && !wrong &&
    visits.length === board.stamps.length && !residual.some(Boolean) && !lost.some(Boolean);
  return {
    received, checks, source, lost, residual, segments, events, visits, wrong,
    controlsHit, pending, complete
  };
}

export function validOptics(board, values) {
  if (!Array.isArray(values) || values.length !== board.controls.length) return false;
  const choices = board.mode ? [1, 2] : [0, 1, 2];
  for (const value of values) if (!choices.includes(value)) return false;
  return board.mode === 1 || values.filter(Boolean).length <= board.limit;
}

export function adjustOptics(board, values, action) {
  if (!Number.isInteger(action) || action < 0 || action >= values.length) return { error: 'invalid' };
  if (!board.mode && !values[action] && values.filter(Boolean).length >= board.limit) return { error: 'limit' };
  const next = [...values];
  next[action] = board.mode ? 3 - next[action] : (next[action] + 1) % 3;
  return { next };
}
