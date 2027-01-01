import { measure, positions } from './balance.js';

// Tilt is shown with a travel stop to keep pegs visible. For a pin a
// distance h above the centre of mass, tan(tilt) = moment / (h * mass).
export function rests(rig, state) {
  const result = measure(rig, state);
  if (!result) return null;
  return result.bars.map(({ torque, inertia }, i) => {
    const mass = rig.masses[i];
    const drop = 1.6;
    const target = Math.atan2(torque, drop * mass);
    const angle = Math.min(.42, Math.max(-.42, target));
    const omega = Math.sqrt(124 * Math.hypot(torque, drop * mass) / (inertia + mass * drop * drop));
    return { angle, omega };
  });
}

// Exact underdamped small-angle step, sampled by elapsed time rather
// than by frame count. Preserve angular velocity during quick edits.
export function response(previous, target, seconds) {
  if (seconds > 2.5) return { angle: target.angle, speed: 0 };
  const damping = 2.65;
  const rate = Math.sqrt(Math.max(.01, target.omega ** 2 - damping ** 2));
  const a = previous.angle - target.angle;
  const b = (previous.speed + a * damping) / rate;
  const envelope = Math.exp(-damping * seconds);
  const c = Math.cos(rate * seconds), s = Math.sin(rate * seconds);
  const displacement = envelope * (a * c + b * s);
  const speed = envelope * rate * (b * c - a * s) - damping * displacement;
  const angle = target.angle + displacement;
  if (Math.abs(angle) > .46) return { angle: Math.sign(angle) * .46, speed: 0 };
  return { angle, speed };
}

export function suspension(rig, initial) {
  let targets = rests(rig, initial);
  let start = targets.map(item => ({ angle: item.angle, speed: 0 }));
  let since = 0;
  const sample = time => start.map((entry, i) =>
    response(entry, targets[i], Math.max(0, (time - since) / 1000)));
  function update(state, time) {
    const next = rests(rig, state);
    if (!next) return false;
    start = sample(time);
    since = time;
    targets = next;
    return true;
  }
  return { update, sample, get until() { return since + 2501; } };
}

// Use progressively shorter rods on lower tiers. Each child's string
// starts at the transformed pin on its parent, never a fixed screen point.
export function geometry(rig, state, angles, root = 0) {
  const rods = [], slots = [];
  const hooks = new Map();
  function visit(index, cx, cy, pitch, tier) {
    const angle = angles[index].angle;
    const dx = pitch * Math.cos(angle), dy = pitch * Math.sin(angle);
    const point = r => ({ x: cx + dx * r, y: cy + dy * r });
    const pegs = positions.map(r => ({ ...point(r), r }));
    hooks.set(index, pegs);
    rods.push({ index, cx, cy, angle, tier, pitch, first: point(-4.32), last: point(4.32) });
    const branches = rig.bars[index].ids.filter(id => rig.slots[id].child !== null);
    // Bars within a tier share a scale so that the nearer two anchors
    // never receive rods wider than the gap. Zoom resets the scale.
    let factor = .46;
    if (branches.length > 1) {
      const anchors = branches.map(id => state[id]).sort((a, b) => a - b);
      for (let j = 1; j < anchors.length; j++) {
        factor = Math.min(factor, (anchors[j] - anchors[j - 1]) * .091);
      }
    }
    for (const id of rig.bars[index].ids) {
      const slot = rig.slots[id];
      const pin = point(state[id]);
      const child = slot.child !== null;
      const distance = child ? 108 : 51;
      const end = { x: pin.x, y: pin.y + distance };
      slots.push({ id, index, tier, pin, end, pitch });
      if (child) visit(slot.child, end.x, end.y, pitch * factor, tier + 1);
    }
  }
  visit(root, 0, 0, 62, 0);
  return { rods, slots, hooks };
}

export function bounds(layout) {
  const points = layout.rods.flatMap(rod => [rod.first, rod.last]);
  for (const row of layout.slots) points.push(row.end);
  const xs = points.map(point => point.x), ys = points.map(point => point.y);
  const left = Math.min(...xs) - 39, top = Math.min(...ys) - 55;
  const width = Math.max(...xs) + 39 - left, height = Math.max(...ys) + 45 - top;
  return { left, top, width, height };
}
