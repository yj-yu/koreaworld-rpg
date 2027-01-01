// Schematic lanes share stop columns. Solid markers show the teams
// now, dashed arrows show the next round, including half-way walks.
export function drawShuttles(parent, stage, view, tr, name) {
  const node = (root, tag, attrs, text) => {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    if (text != null) el.textContent = text;
    root.append(el);
    return el;
  };
  const width = 344;
  const height = 86 + 34 * view.state.teams.length;
  const svg = node(parent, 'svg', {
    viewBox: '0 0 ' + width + ' ' + height, width: '100%', role: 'img',
    'aria-label': tr('구간별 현재 위치와 다음 이동', 'Current positions and next movements by block'),
  });
  svg.style.display = 'block';
  const x = i => 48 + i * (width - 76) / (stage.stops.length - 1);
  function label(cx, cy, message, color = '#edf7ff', size = 13) {
    node(svg, 'text', { x: cx, y: cy, fill: color, 'font-size': size, 'text-anchor': 'middle',
      'font-weight': 650 }, message);
  }
  const colors = ['#8af1cf', '#ffc66c', '#8ccaff', '#e7a5ff'];
  stage.stops.forEach((_, i) => {
    const cx = x(i);
    node(svg, 'line', { x1: cx, y1: 28, x2: cx, y2: height - 15, stroke: '#456570', 'stroke-dasharray': '2 4' });
    node(svg, 'circle', { cx, cy: 17, r: 12, fill: '#315462' });
    label(cx, 22, i + 1);
    if (view.state.stock[i]) label(cx, 47, '🚲 ' + view.state.stock[i], '#ffda8b');
  });
  const position = (team, i) => team.walking === null ? x(team.at) : x(i + 0.5);
  view.state.teams.forEach((team, i) => {
    const cy = 74 + i * 34;
    const color = colors[i];
    label(14, cy + 5, String.fromCharCode(65 + i), color);
    const track = node(svg, 'line', { x1: x(i), x2: x(i + 1), y1: cy, y2: cy, stroke: '#496972',
      'stroke-width': 5, 'stroke-linecap': 'round' });
    if (stage.stairs?.includes(i)) track.setAttribute('stroke-dasharray', '4 5');
    const start = position(team, i);
    const next = view.preview?.next?.teams[i];
    if (next) {
      const end = position(next, i);
      const dir = Math.sign(end - start);
      if (dir) {
        node(svg, 'line', { x1: start, x2: end, y1: cy, y2: cy, stroke: color,
          'stroke-width': 2, 'stroke-dasharray': '4 3' });
        node(svg, 'polygon', { points: [[end, cy], [end - dir * 7, cy - 5], [end - dir * 7, cy + 5]].join(' '), fill: color });
      }
    }
    node(svg, 'circle', { cx: start, cy, r: 7, fill: color, stroke: '#102126', 'stroke-width': 2 });
    const load = view.preview?.moves?.[i].load ?? team.walking;
    if (load != null && load >= 0) label(x(i + 0.5), cy - 10, '#' + (load + 1), color, 12);
  });
  const key = document.createElement('small');
  key.textContent = stage.stops.map((_, i) => name(i)).join(' / ');
  parent.append(key);
}
