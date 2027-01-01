// A tree of massless bamboo slats suspended from frictionless pins.
// Ranks on each slat are integer distances from its centre. The units
// are stage props, so a zero first moment can be tested exactly.
export const ornaments = {
  seed: { weight: 1, title: ['씨앗', 'Seed'], color: '#eeaa74' },
  fan: { weight: 2, title: ['부채', 'Fan'], color: '#58c5c1' },
  drop: { weight: 3, title: ['물방울', 'Raindrop'], color: '#91c3ef' },
  gourd: { weight: 4, title: ['호리병', 'Gourd'], color: '#eb915b' },
  carp: { weight: 5, title: ['잉어', 'Carp'], color: '#f47060' },
  drum: { weight: 6, title: ['장구', 'Hourglass drum'], color: '#bd98ea' },
  ship: { weight: 7, title: ['돛단배', 'Sailboat'], color: '#a4dc99' },
  cloud: { weight: 8, title: ['구름', 'Cloud'], color: '#b1d4e7' },
  moon: { weight: 9, title: ['보름달', 'Full moon'], color: '#ffcf6f' },
};
export const shapes = Object.keys(ornaments);
export const arm = 4;
const rank = n => Number.isInteger(n) && n !== 0 && Math.abs(n) <= arm;
export const positions = [-4, -3, -2, -1, 1, 2, 3, 4];

// A positive payload denotes an ornament weight, a negative one the
// index of a dependent slat. Children must come after their parents.
export function assemble(rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 7) return null;
  const slots = [], bars = [], parents = new Map();
  for (const [index, row] of rows.entries()) {
    if (!Array.isArray(row) || row.length < 2 || row.length > 5) return null;
    const ids = [], used = new Set();
    for (const token of row) {
      if (!Array.isArray(token) || token.length < 2 || token.length > 3) return null;
      const [payload, initial, rail = positions] = token;
      if (!Number.isInteger(payload) || !payload || payload > shapes.length ||
          !rank(initial) || used.has(initial) || !Array.isArray(rail) || !rail.includes(initial) ||
          rail.some(value => !rank(value)) || new Set(rail).size !== rail.length) return null;
      used.add(initial);
      const id = slots.length;
      if (payload < 0) {
        const child = -payload;
        if (child <= index || child >= rows.length || parents.has(child)) return null;
        parents.set(child, id);
      }
      slots.push({
        id, bar: index, child: payload < 0 ? -payload : null,
        shape: payload > 0 ? shapes[payload - 1] : null,
        initial, rail: rail.slice().sort((a, b) => a - b),
      });
      ids.push(id);
    }
    bars.push({ index, ids });
  }
  if (parents.size !== bars.length - 1 || slots.length > 24) return null;
  const masses = new Array(bars.length).fill(0);
  const levels = new Array(bars.length).fill(0);
  for (let i = bars.length - 1; i >= 0; i--) {
    for (const id of bars[i].ids) {
      const slot = slots[id];
      slot.mass = slot.child === null ? ornaments[slot.shape].weight : masses[slot.child];
      masses[i] += slot.mass;
    }
  }
  for (const bar of bars) {
    for (const id of bar.ids) {
      const slot = slots[id];
      if (slot.child !== null) levels[slot.child] = levels[bar.index] + 1;
    }
  }
  return { bars, slots, masses, levels, parents, initial: slots.map(slot => slot.initial) };
}

export function validRig(rig, state) {
  if (!Array.isArray(state) || state.length !== rig.slots.length ||
      !rig.slots.every(slot => slot.rail.includes(state[slot.id]))) return false;
  return rig.bars.every(bar => new Set(bar.ids.map(id => state[id])).size === bar.ids.length);
}

export function measure(rig, state) {
  if (!validRig(rig, state)) return null;
  const bars = rig.bars.map(bar => {
    let left = 0, right = 0, inertia = 0;
    for (const id of bar.ids) {
      const mass = rig.slots[id].mass;
      const r = state[id];
      if (r < 0) left -= mass * r;
      else right += mass * r;
      inertia += mass * r * r;
    }
    return { left, right, torque: right - left, inertia, level: left === right };
  });
  const count = bars.filter(bar => bar.level).length;
  return { bars, count, complete: count === bars.length };
}

export function rehang(rig, state, id, to) {
  if (!Number.isInteger(id) || !rig.slots[id] || !validRig(rig, state)) return null;
  const slot = rig.slots[id];
  if (!slot.rail.includes(to) || state[id] === to) return null;
  const next = state.slice();
  // A move to an occupied pin is a swap and both travel restrictions
  // still apply. A fixed decoration therefore cannot be displaced.
  const other = rig.bars[slot.bar].ids.find(item => state[item] === to);
  if (other !== undefined) {
    if (!rig.slots[other].rail.includes(state[id])) return null;
    next[other] = state[id];
  }
  next[id] = to;
  return next;
}

export function rodName(index) {
  return String.fromCharCode(65 + index);
}

export function pegName(n) {
  return (n > 0 ? '+' : '') + n;
}
