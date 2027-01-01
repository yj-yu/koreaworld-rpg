import { advance, commands, complete, maxBeats, offset, position, radius, speed } from './physics.js';

// A coarse lower bound for lifting above all stacks left on the route.
// It ranks candidates only. Acceptance always uses the continuous model.
function rank(scene, s) {
  const [x, y] = position(s);
  const [tx, ty] = scene.to;
  let clearance = Math.min(s.length, ty);
  for (const [centre, top, width] of scene.stacks) {
    if (centre + width / 2 < Math.min(x, tx) || centre - width / 2 > Math.max(x, tx)) continue;
    clearance = Math.min(clearance, Math.floor(top - radius));
  }
  const travel = Math.abs(tx - s.x) + s.length + ty - 2 * clearance;
  const drift = Math.abs(x - tx) + Math.abs(y - ty);
  return travel + 1.25 * Math.abs(offset(scene, s)) + .18 * drift +
    .25 * Math.abs(x - s.x) + .2 * speed(s);
}

function bucket(s) {
  // Discretisation only bounds the search frontier. Nodes retain the
  // original angle and angular velocity for verification and replay.
  return [s.x, s.length, s.trim, Math.round(14 * s.angle), Math.round(10 * s.omega)].join();
}

function unwind(node) {
  const steps = [];
  while (node.parent) {
    steps.push(node.cmd);
    node = node.parent;
  }
  return steps.reverse();
}

export function search(scene, state, width = 24) {
  if (complete(scene, state)) return [];
  let beam = [{ state }];
  const depth = Math.min(36, maxBeats - state.beat);
  for (let i = 0; i < depth && beam.length; i++) {
    const frontier = new Map();
    for (const node of beam) {
      for (const cmd of commands) {
        if (cmd === 'minus' && offset(scene, node.state) <= 0) continue;
        if (cmd === 'plus' && offset(scene, node.state) >= 0) continue;
        const { next } = advance(scene, node.state, cmd);
        if (!next) continue;
        const child = { state: next, parent: node, cmd };
        if (complete(scene, next)) return unwind(child);
        const key = bucket(next);
        child.cost = rank(scene, next);
        if (!frontier.has(key) || child.cost < frontier.get(key).cost) frontier.set(key, child);
      }
    }
    beam = [...frontier.values()].sort((a, b) => a.cost - b.cost).slice(0, width);
  }
  return null;
}
