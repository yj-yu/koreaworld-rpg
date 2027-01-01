import { all } from './shapes.js';
import { mismatch } from './paint.js';

// When working backwards, later layers mask every cell below them.
// A candidate last stroke must be monochrome on each visible half.
// An invisible half may use any colour. A stencil can help even when
// it is already correct, by masking another stencil's excess paint.
function visibleColor(target, exposed, fallback) {
  if (!exposed) return fallback;
  for (let tint = 1; tint < target.length; tint++) {
    if (!(exposed & ~target[tint])) return tint;
  }
  return 0;
}

function nextLayer(scene, visible, id) {
  const tool = scene.tools[id];
  const mask = tool.mask & visible, other = tool.partner & visible;
  if (!mask && !other) return null;
  const primary = visibleColor(scene.target, mask, 1);
  if (!primary) return null;
  const partner = tool.partner ? visibleColor(scene.target, other, primary) : 0;
  if (tool.partner && !partner) return null;
  return { move: { id, primary, partner }, remaining: visible & ~(mask | other) };
}

// A breadth-first walk over remaining visible bricks finds the smallest
// number of extra coats. No more than 2^N frontiers for N stencils.
export function plan(scene, wall) {
  const wrong = mismatch(wall, scene.target);
  if (!wrong) return [];
  const queue = [{ visible: all, tail: [] }];
  const visited = new Set([all]);
  for (let k = 0; k < queue.length; k++) {
    const { visible, tail } = queue[k];
    for (let id = 0; id < scene.tools.length; id++) {
      const layer = nextLayer(scene, visible, id);
      if (!layer || visited.has(layer.remaining)) continue;
      const steps = [layer.move, ...tail];
      if (!(wrong & layer.remaining)) return steps;
      visited.add(layer.remaining);
      queue.push({ visible: layer.remaining, tail: steps });
    }
  }
  return null;
}
