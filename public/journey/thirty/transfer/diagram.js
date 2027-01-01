export const lines = {
  B: { name: ['버스', 'Bus'], color: '#62d8be' },
  N: { name: ['심야버스', 'Night bus'], color: '#b09af5' },
  R: { name: ['열차', 'Train'], color: '#ffc77a' },
  S: { name: ['셔틀', 'Shuttle'], color: '#ff99ae' },
  T: { name: ['임시편', 'Replacement'], color: '#fba0de' },
  W: { name: ['도보', 'Walk'], color: '#b5c8dc' }
};

function svg(tag, attributes, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [attr, value] of Object.entries(attributes)) node.setAttribute(attr, value);
  if (text != null) node.textContent = text;
  return node;
}

function stroke(d, color, width, extra = {}) {
  return svg('path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', ...extra });
}

// A folded street grid, a green belt and a river sit behind the line
// diagram. Coordinates are schematic. Stops and edges share one viewBox.
function city(level) {
  const night = level === 4 || level === 7;
  const layer = svg('g', { 'aria-hidden': 'true' });
  layer.append(svg('rect', { width: 540, height: 286, fill: night ? '#10182f' : '#112335' }));
  const blocks = svg('g', { transform: 'rotate(' + (level % 2 ? 15 : -11) + ' 270 143)' });
  for (let i = -1; i < 12; i++) {
    const x = i * 54;
    blocks.append(stroke('M ' + x + ' -90 V 370', '#233951', i % 3 ? 1.5 : 3));
    if (i % 2) {
      const y = (i * 37 + level * 53) % 219;
      blocks.append(svg('rect', { x: x + 6, y, width: 42, height: 25, rx: 5, fill: '#1d383e' }));
      for (const [a, b] of [[14, 8], [31, 14], [22, 17]]) {
        blocks.append(svg('circle', { cx: x + a, cy: y + b, r: 4, fill: '#25504d' }));
      }
    }
  }
  for (let j = -1; j < 10; j++) {
    blocks.append(stroke('M -50 ' + j * 35 + ' H 630', '#24354b', j % 4 ? 1 : 3));
  }
  layer.append(blocks);
  const river = [
    'M 135 -30 C 105 84 405 139 291 323',
    'M 321 -30 Q 221 119 334 323',
    'M -40 217 C 160 280 231 15 585 141',
    'M 436 -40 C 500 186 126 213 75 330'
  ][level % 4];
  layer.append(stroke(river, '#2c4c68', 38), stroke(river, '#163c5b', 33),
    stroke(river, '#34658a', 2, { 'stroke-dasharray': '18 37 4 13' }));
  if (night) {
    for (const [x, y] of [[99, 23], [186, 86], [220, 171], [345, 211], [501, 114], [303, 263]]) {
      layer.append(stroke('M ' + x + ' ' + y + ' h 5 m 4 0 h 1', '#ffd690', 2));
    }
  }
  return layer;
}

// Use quadratic curves and their exact midpoint tangent so the arrow
// points in the direction of service even on a reversing diagonal.
export function geometry(from, to, index) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  const bend = (index % 2 ? 1 : -1) * Math.min(12, length / 10);
  const cx = (from.x + to.x) / 2 - dy * bend / length;
  const cy = (from.y + to.y) / 2 + dx * bend / length;
  return {
    path: 'M ' + from.x + ' ' + from.y + ' Q ' + cx + ' ' + cy + ' ' + to.x + ' ' + to.y,
    x: (from.x + 2 * cx + to.x) / 4,
    y: (from.y + 2 * cy + to.y) / 4,
    angle: Math.atan2(dy, dx) * 180 / Math.PI
  };
}

function route(board, edge, used, proposed, t, cancelled) {
  const from = board.stops[edge.from], to = board.stops[edge.to];
  const { path, x, y, angle } = geometry(from, to, edge.index);
  if (cancelled) {
    const closed = svg('g', {});
    closed.append(stroke(path, '#c06a75', 3, { 'stroke-dasharray': '4 8' }),
      stroke('M -5 -5 L 5 5 M 5 -5 L -5 5', '#ff948f', 4, { transform: 'translate(' + x + ' ' + y + ')' }));
    return closed;
  }
  const line = lines[edge.line[0]];
  const color = used ? '#f6fcff' : proposed ? '#81ffe1' : line.color;
  const group = svg('g', {});
  group.append(svg('title', {}, (edge.metres ? t(line.name) : edge.line) + ' / ' + t(from.name) + ' → ' + t(to.name)));
  if (proposed || used) group.append(stroke(path, proposed ? '#236a63' : '#426e95', 13));
  group.append(stroke(path, '#091827', 8));
  const width = proposed || used ? 6 : 4;
  group.append(stroke(path, color, width, edge.metres ? { 'stroke-dasharray': '5 9' } : {}));
  group.append(svg('path', {
    transform: 'translate(' + x + ' ' + y + ') rotate(' + angle + ')',
    d: 'M -5 -7 L 7 0 L -5 7 Z', fill: color, stroke: '#0c1d2e', 'stroke-width': 1.3
  }));
  if (!edge.metres) {
    group.append(svg('text', {
      x, y: y - 10, 'text-anchor': 'middle', class: 'tt-line-code', fill: color
    }, edge.line));
  }
  return group;
}

function station(stop, name, here, goal, waypoint, other) {
  const marker = svg('g', { transform: 'translate(' + stop.x + ' ' + stop.y + ')' });
  const color = here ? '#7ff2d4' : goal ? '#ffd58d' : waypoint ? '#edbfff' : other ? '#8cbeff' : '#e6f2fb';
  if (here) marker.append(svg('circle', { r: 17, fill: '#14394a', stroke: color, 'stroke-width': 3 }));
  if (goal || waypoint) {
    marker.append(svg('path', { d: 'M 0 -14 L 14 0 L 0 14 L -14 0 Z', fill: color, stroke: '#0d1d2c', 'stroke-width': 3 }));
    marker.append(svg('circle', { r: 4.5, fill: '#0d1d2c' }));
  } else {
    marker.append(svg('circle', { r: here || other ? 10 : 7, fill: color, stroke: '#0c1927', 'stroke-width': 3 }));
    if (other) marker.append(svg('circle', { r: 3.5, fill: '#0c1927' }));
  }
  marker.append(svg('text', { x: 0, y: stop.below ? 36 : -23, fill: color, 'text-anchor': 'middle' }, name));
  return marker;
}

export function diagram(state, highlighted, t, cancelled = []) {
  const { board, plans, traveler } = state;
  const focus = Math.min(traveler, plans.length - 1);
  const rider = board.riders[focus];
  const map = svg('svg', {
    viewBox: '0 0 540 286', class: 'tt-net', role: 'img',
    'aria-label': t(['노선도', 'Network diagram']) + ' / '
      + t(board.stops[plans[focus].stop].name) + ' → ' + t(board.stops[rider.goal].name)
  });
  const visited = new Set(plans.flatMap(p => p.legs.map(l => l.edge.index)));
  const suggested = new Set(highlighted);
  map.append(city(board.level));
  const top = [], bottom = [];
  for (const edge of board.links) {
    const taken = visited.has(edge.index), preview = suggested.has(edge.index);
    const node = route(board, edge, taken, preview, t, cancelled.includes(edge.index));
    (taken || preview ? top : bottom).push(node);
  }
  map.append(...bottom, ...top);
  board.stops.forEach((stop, index) => {
    const other = plans.some((p, i) => i !== focus && p.stop === index);
    map.append(station(stop, t(stop.name), plans[focus].stop === index, rider.goal === index,
      rider.via === index && !plans[focus].task, other));
  });
  return map;
}
