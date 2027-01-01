import { button, el } from '../transfer/views.js';
import { signsAt } from './simulation.js';

export const who = i => String.fromCharCode(65 + i);

function point(index) {
  return { x: 50 + (index % 5) * 100, y: 50 + Math.floor(index / 5) * 100 };
}

export function arrow(from, to) {
  const a = point(from), b = point(to);
  const angle = Math.atan2(b.y - a.y, b.x - a.x);
  return ['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(angle / (Math.PI / 4)) + 8) % 8];
}

function svg(tag, attrs, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  if (text != null) node.textContent = text;
  return node;
}

function segment(edge, highlighted, blocked, signed, reverse) {
  const start = point(edge.from), end = point(edge.to);
  const length = Math.hypot(end.y - start.y, end.x - start.x);
  const angle = Math.atan2(end.y - start.y, end.x - start.x) * 180 / Math.PI;
  const layer = svg('g', { transform: 'translate(' + start.x + ' ' + start.y + ') rotate(' + angle + ')' });
  const y = reverse ? 6 : 0;
  const color = blocked ? '#ffa09c' : highlighted ? '#7bf6d0' : signed ? '#ffdb84' : '#849db6';
  layer.append(svg('path', {
    d: 'M 0 ' + y + ' H ' + length, fill: 'none', stroke: color,
    'stroke-width': highlighted ? 6 : 4, 'stroke-dasharray': edge.stairs ? '4 6' : 'none'
  }));
  const middle = length / 2;
  const mark = svg('g', { transform: 'translate(' + middle + ' ' + y + ')' });
  mark.append(svg('path', { d: 'M -6 -8 L 7 0 L -6 8 Z', fill: color, stroke: '#101d2f', 'stroke-width': 1 }));
  if (edge.closes != null) {
    mark.append(svg('path', { d: 'M -10 -10 V 10', stroke: '#ff998c', 'stroke-width': 4 }));
  }
  layer.append(mark);
  return layer;
}

function station(board, node, current) {
  const { x, y } = point(node);
  const rider = board.riders.findIndex(r => r.start === node);
  const goal = board.goals.includes(node);
  const fill = rider >= 0 ? '#83e8cb' : goal ? '#ffd586' : '#2d455e';
  const group = svg('g', { transform: 'translate(' + x + ' ' + y + ')' });
  if (current) group.append(svg('circle', { r: 36, fill: '#255e62', stroke: '#8affdf', 'stroke-width': 3 }));
  if (goal) group.append(svg('rect', { x: -27, y: -24, width: 54, height: 48, rx: 7, fill }));
  else group.append(svg('circle', { r: rider >= 0 ? 26 : 22, fill }));
  group.append(svg('text', {
    y: 8, 'text-anchor': 'middle', fill: rider >= 0 || goal ? '#092739' : '#f3f7fb',
    'font-size': 23, 'font-weight': 700
  }, rider >= 0 ? who(rider) : node + 1));
  return group;
}

function base(board) {
  const art = svg('svg', { viewBox: '0 0 500 300', 'aria-hidden': 'true' });
  art.append(svg('rect', { width: 500, height: 300, fill: '#0c1d30' }));
  for (let x = 0; x < 500; x += 25) {
    art.append(svg('path', { d: 'M ' + x + ' 0 V 300', stroke: '#192c43', fill: 'none' }));
  }
  for (let y = 0; y < 300; y += 25) {
    art.append(svg('path', { d: 'M 0 ' + y + ' H 500', stroke: '#192c43', fill: 'none' }));
  }
  for (const edge of board.edges) {
    const a = point(edge.from), b = point(edge.to);
    art.append(svg('path', {
      d: 'M ' + a.x + ' ' + a.y + ' L ' + b.x + ' ' + b.y, fill: 'none',
      'stroke-width': 23, stroke: '#1b3249', 'stroke-linecap': 'round'
    }));
  }
  return art;
}

export function floorPlan(game, selected, passenger, cursor, t) {
  const { signs, board, report } = game;
  const path = report.paths[passenger];
  const steps = path.steps.slice(0, cursor);
  const current = steps.at(-1)?.edge.to ?? path.rider.start;
  const wrap = el('div', 'wf-floor');
  wrap.setAttribute('role', 'group');
  wrap.setAttribute('aria-label', t(['갈림길 선택', 'Select a fork']));
  const art = base(board);
  for (const edge of board.edges) {
    const signed = signs.some(s => s.node === edge.from && s.to === edge.to);
    const reverse = board.outgoing[edge.to].some(back => back.to === edge.from);
    art.append(segment(edge, steps.some(row => row.edge === edge),
      path.blocked === edge && cursor === path.steps.length, signed, reverse));
  }
  wrap.append(art);
  for (const node of board.nodes) {
    if (!board.forks.includes(node)) {
      art.append(station(board, node, node === current));
      continue;
    }
    const pos = point(node);
    const mark = button('fork-' + node, null, 'wf-fork');
    const entries = signsAt(signs, node);
    const arrows = entries.map(item => arrow(node, item.to)).join('');
    mark.style.left = pos.x / 5 + '%';
    mark.style.top = pos.y / 3 + '%';
    mark.append(el('strong', '', node + 1));
    if (arrows) mark.append(el('span', '', arrows));
    if (node === current) mark.classList.add('wf-here');
    mark.setAttribute('aria-label', t(['갈림길', 'Fork']) + ' ' + (node + 1) + ', '
      + t(['표지판 수', 'Signs']) + ' ' + entries.length);
    mark.setAttribute('aria-pressed', String(selected === node));
    wrap.append(mark);
  }
  return wrap;
}
