// A shadow cabinet contains a lattice of wooden beads on invisible
// threads. Orthographic views count beads along each light ray.
// World coordinates are east, away from the audience, and up.
export const views = [
  { id: 'front', title: ['객석', 'Audience'], axes: ['x', 'z', 'y'] },
  { id: 'side', title: ['오른쪽 날개', 'Right wing'], axes: ['y', 'z', 'x'] },
  { id: 'plan', title: ['천장', 'Overhead'], axes: ['x', 'y', 'z'] },
];

export function address(width, x, y, z) {
  if (![x, y, z].every(c => Number.isInteger(c) && c >= 0 && c < width)) return -1;
  return (z * width + y) * width + x;
}
export function coordinates(width, index) {
  if (!Number.isInteger(index) || index < 0 || index >= width ** 3) return null;
  return {
    x: index % width,
    y: Math.floor(index / width) % width,
    z: Math.floor(index / (width * width)),
  };
}
export function beadName(width, at) {
  const p = coordinates(width, at);
  return p ? String.fromCharCode(65 + p.x) + (p.y + 1) + '/' + (p.z + 1) : '';
}

export function lineOf(width, view, u, v) {
  const axes = views[view].axes;
  const point = { [axes[0]]: u, [axes[1]]: v };
  return Array.from({ length: width }, (_, i) => {
    point[axes[2]] = i;
    return address(width, point.x, point.y, point.z);
  });
}

const layouts = new Map();
export function lattice(width) {
  if (!Number.isInteger(width) || width < 2 || width > 5) return null;
  if (layouts.has(width)) return layouts.get(width);
  const lines = [];
  const related = Array.from({ length: width ** 3 }, () => []);
  for (let view = 0; view < views.length; view++) {
    for (let v = width - 1; v >= 0; v--) for (let u = 0; u < width; u++) {
      const cells = lineOf(width, view, u, v);
      const id = lines.length;
      lines.push({ view, u, v, cells, id });
      for (const at of cells) related[at].push(id);
    }
  }
  const layout = { width, lines, related, size: width ** 3 };
  layouts.set(width, layout);
  return layout;
}

export function readTarget(width, token) {
  if (token === '?') return [0, width];
  if (token === '*') return [1, width];
  if (typeof token !== 'string' || !/^[0-5]$/.test(token) || Number(token) > width) return null;
  return [Number(token), Number(token)];
}

export function cabinetPuzzle(width, pattern, count, anchors = '') {
  const layout = lattice(width);
  if (!layout || !Number.isInteger(count) || count < 1 || count >= layout.size ||
      typeof pattern !== 'string' || pattern.length !== layout.lines.length) return null;
  const hints = [...pattern].map(c => readTarget(width, c));
  if (hints.includes(null)) return null;
  const base = anchors || '.'.repeat(layout.size);
  if (typeof base !== 'string' || !/^[.xo]+$/.test(base) || base.length !== layout.size) return null;
  const free = base.split('').filter(c => c === '.').length;
  const given = base.split('').filter(c => c === 'o').length;
  if (given >= count || given + free < count) return null;
  const rules = layout.lines.map((line, i) => {
    const [low, high] = hints[i];
    return { ...line, low, high, token: pattern[i] };
  });
  return { ...layout, pattern, count, base, rules };
}

export function validBox(box, state) {
  if (typeof state !== 'string' || state.length !== box.size || /[^.xo]/.test(state)) return false;
  for (let i = 0; i < state.length; i++) {
    if (box.base[i] !== '.' && box.base[i] !== state[i]) return false;
  }
  return true;
}

export function inspectLine(rule, state) {
  let filled = 0, free = 0;
  for (const i of rule.cells) {
    if (state[i] === 'o') filled++;
    if (state[i] === '.') free++;
  }
  return {
    filled, free, met: filled >= rule.low && filled <= rule.high,
    blocked: filled > rule.high || filled + free < rule.low,
  };
}

export function inspectBox(box, state) {
  if (!validBox(box, state)) return null;
  const lines = box.rules.map(rule => inspectLine(rule, state));
  let filled = 0, free = 0, known = 0, matched = 0;
  for (const c of state) {
    if (c === 'o') filled++;
    if (c === '.') free++;
  }
  const errors = [];
  for (const [i, line] of lines.entries()) {
    if (box.pattern[i] === '?') continue;
    known++;
    if (line.met) matched++;
    if (line.blocked) errors.push(i);
  }
  const shortage = filled + free < box.count;
  const excess = filled > box.count;
  return {
    lines, filled, free, known, matched, errors, shortage, excess,
    complete: filled === box.count && matched === known,
  };
}

export function shadowPattern(width, solid, style = 'number') {
  const layout = lattice(width);
  if (!layout || typeof solid !== 'string' || solid.length !== layout.size || /[^xo]/.test(solid)) return null;
  return layout.lines.map(line => {
    const depth = line.cells.reduce((n, i) => n + Number(solid[i] === 'o'), 0);
    return depth > 0 && style === 'shape' ? '*' : String(depth);
  }).join('');
}

export function shiftBead(box, state, at, value) {
  if (!Number.isInteger(at) || box.base[at] !== '.' || !['o', 'x', '.'].includes(value) ||
      !validBox(box, state) || state[at] === value) return null;
  return state.slice(0, at) + value + state.slice(at + 1);
}
