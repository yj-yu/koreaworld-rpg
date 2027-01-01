import { width, height, eachCell } from './shapes.js';
import { palette } from './designs.js';

const ns = 'http://www.w3.org/2000/svg';

function put(parent, tag, attributes, text) {
  const item = document.createElementNS(ns, tag);
  for (const [attr, value] of Object.entries(attributes)) item.setAttribute(attr, value);
  if (text) item.textContent = text;
  parent.append(item);
  return item;
}

function drawing() {
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + width * 10 + ' ' + height * 10);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('shape-rendering', 'crispEdges');
  return svg;
}

function blocks(svg, mask, color) {
  let d = '';
  eachCell(mask, (x, y) => { d += 'M' + x * 10 + ' ' + y * 10 + 'h10v10h-10z'; });
  if (d) put(svg, 'path', { d, fill: color });
}

export function thumbnail(tool) {
  const svg = drawing();
  blocks(svg, tool.mask, '#80e3c5');
  if (tool.partner) blocks(svg, tool.partner, '#ffda88');
  return svg;
}

export function picture(wall, symbols, point) {
  const svg = drawing();
  for (let index = 0; index < wall.length; index++) {
    const color = palette[index];
    blocks(svg, wall[index], color.ink);
    if (index && symbols) eachCell(wall[index], (x, y) => {
      put(svg, 'text', {
        x: x * 10 + 5, y: y * 10 + 5, 'text-anchor': 'middle', 'dominant-baseline': 'central',
        'font-size': 6, fill: [1, 2, 4].includes(index) ? '#fff' : '#14233a'
      }, color.mark);
    });
  }
  let grid = '';
  for (let i = 1; i < height; i++) grid += 'M0 ' + i * 10 + 'h200';
  for (let i = 1; i < width; i++) grid += 'M' + i * 10 + ' 0v160';
  put(svg, 'path', { d: grid, 'stroke-width': .55, stroke: '#101923', opacity: .14 });
  if (point) {
    const x = point.x * 10, y = point.y * 10;
    put(svg, 'rect', { x, y, width: 10, height: 10, fill: 'none', stroke: '#152236', 'stroke-width': 3 });
    put(svg, 'rect', { x, y, width: 10, height: 10, fill: 'none', stroke: '#fff', 'stroke-width': 1 });
  }
  return svg;
}
