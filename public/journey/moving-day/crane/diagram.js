import { position, offset, radius, wind } from './physics.js';

const ns = 'http://www.w3.org/2000/svg';
const scale = 50;
const railY = 50;
const X = x => x * scale;
const Y = y => railY + y * scale;

function draw(parent, tag, attrs, text) {
  const element = document.createElementNS(ns, tag);
  for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, String(value));
  if (text != null) element.textContent = text;
  parent.append(element);
  return element;
}

function line(g, x1, y1, x2, y2, stroke, width = 2) {
  return draw(g, 'line', { x1, y1, x2, y2, stroke, 'stroke-width': width });
}

function rect(g, x, y, width, height, fill, rx = 0) {
  return draw(g, 'rect', { x, y, width, height, fill, rx });
}

function dot(g, cx, cy, r, fill) {
  return draw(g, 'circle', { cx, cy, r, fill });
}

function text(g, x, y, value, fill, size = 15) {
  return draw(g, 'text', {
    x, y, fill, 'font-size': size, 'font-weight': 700,
    'text-anchor': 'middle', 'dominant-baseline': 'middle'
  }, value);
}

function skyline(svg, level) {
  rect(svg, 0, 0, 550, 405, '#17283d', 14);
  for (let i = 0; i < 34; i++) {
    dot(svg, 10 + (i * 83 + 13 * level) % 530, 68 + (i * 71) % 205, 1 + i % 3 / 2, '#627c98');
  }
  const moon = 480 - level * 51;
  dot(svg, moon, 104, 21, '#ffebba');
  dot(svg, moon - 8, 99, 19, '#17283d');
  for (let i = 0; i < 14; i++) {
    const top = 258 + ((i * 73 + 23 * level) % 110);
    rect(svg, i * 40, top, 36, 390 - top, '#253e56', 3);
    for (let y = top + 13; y < 375; y += 18) {
      rect(svg, i * 40 + 6, y, 8, 7, y % 3 ? '#385975' : '#826b52');
      rect(svg, i * 40 + 21, y, 8, 7, '#3a5772');
    }
  }
  rect(svg, 0, 387, 550, 12, '#132334', 6);
}

function towers(svg, scene) {
  for (const [centre, top, width] of scene.stacks) {
    const x = X(centre - width / 2), y = Y(top), w = X(width);
    rect(svg, x, y, w, 390 - y, '#904a47', 3);
    rect(svg, x, y, w, 7, '#ffb68b', 2);
    for (let row = y + 17; row < 372; row += 26) {
      rect(svg, x + 5, row, w - 10, 15, '#603743', 2);
      line(svg, x + 7, row + 2, x + w - 7, row + 13, '#d68472');
    }
  }
}

function track(svg, scene, s) {
  line(svg, 24, railY, 526, railY, '#91b1c9', 6);
  for (let i = 1; i <= 10; i++) {
    const active = scene.to[0] === i;
    text(svg, X(i), 21, i, active ? '#80e3c5' : '#d0deef', active ? 22 : 16);
    line(svg, X(i), 37, X(i), 48, active ? '#80e3c5' : '#91b1c9', active ? 5 : 2);
  }
  for (let i = 2; i <= 6; i++) {
    text(svg, 12, Y(i), i, i === scene.to[1] ? '#80e3c5' : '#d0deef');
  }
  const x = X(s.x);
  rect(svg, x - 19, railY - 11, 38, 22, '#ffda88', 5);
  dot(svg, x, railY, 8, '#122438');
  dot(svg, x, railY, 4, '#dce7f2');
  const gust = wind(scene, s.beat);
  if (gust) {
    const width = 9 + 22 * Math.abs(gust);
    const g = draw(svg, 'g', { transform: 'translate(' + (gust > 0 ? 14 : 536) + ' 86) scale(' + Math.sign(gust) + ' 1)' });
    line(g, 0, 0, width, 0, '#a6deff', 4);
    line(g, width, 0, width - 8, -7, '#a6deff', 4);
    line(g, width, 0, width - 8, 7, '#a6deff', 4);
  }
}

const ornaments = [
  'M-13 -5 Q-1 6 11 -10 Q12 7 1 10 Q-11 10 -13 -5Z',
  'M-10 -3 L-5 -10 H5 L10 -3 V9 H-10Z M-5 0 V5 H5 V0Z',
  'M-12 -10 Q0 -12 0 1 Q0 -11 12 -9 Q11 0 2 1 V9 H-2 V1 Q-12 1 -12 -10Z',
  'M-11 6 Q-7 3 -7 -4 Q0 -16 7 -4 Q7 3 11 6Z M-3 8 H3 Q0 14 -3 8Z',
  'M0 -12 L4 -4 L12 -3 L6 3 L8 11 L0 7 L-8 11 L-6 3 L-12 -3 L-4 -4Z',
  'M-10 -10 H10 V-6 H6 V6 H10 V10 H-10 V6 H-6 V-6 H-10Z',
  'M-12 -9 Q-4 -11 0 -6 Q4 -11 12 -9 V8 Q4 6 0 11 Q-4 6 -12 8Z',
  'M-11 -7 H11 V-4 H8 V2 H11 V9 H4 V2 H6 V-4 H-5 V0 H-3 V7 H-11 V0 H-7 V-4 H-11Z'
];

function cargo(svg, scene, s) {
  const [cx, cy] = position(s);
  const x = X(cx), y = Y(cy);
  line(svg, X(s.x), railY, x, y, '#f4f7fa', 3);
  const tilt = offset(scene, s) * 10 - s.angle * 30;
  const g = draw(svg, 'g', { transform: 'translate(' + x + ' ' + y + ') rotate(' + tilt + ')' });
  dot(g, 0, 0, X(radius), scene.color);
  draw(g, 'path', { d: ornaments[scene.level], fill: '#162637', 'fill-rule': 'evenodd' });
  line(g, -15, 14, 15, 14, '#21384d');
  dot(g, 6 * s.trim, 14, 4, '#21384d');
}

function target(svg, scene) {
  const [x, y] = scene.to;
  const g = draw(svg, 'g', { transform: 'translate(' + X(x) + ' ' + Y(y) + ')' });
  draw(g, 'circle', { r: X(radius) + 3, fill: '#123e48', stroke: '#80e3c5', 'stroke-width': 3, 'stroke-dasharray': '6 3' });
  draw(g, 'path', { d: ornaments[scene.level], fill: '#80e3c5', 'fill-rule': 'evenodd' });
}

export function diagram(scene, state, trace, alt) {
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 550 405');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', alt);
  skyline(svg, scene.level);
  towers(svg, scene);
  target(svg, scene);
  track(svg, scene, state);
  if (trace?.frames.length) {
    const color = trace.blocked ? '#ff9e86' : '#80e3c5';
    const points = trace.frames.map(([x, y]) => X(x) + ',' + Y(y)).join(' ');
    draw(svg, 'polyline', { points, stroke: color, fill: 'none', 'stroke-width': 3 });
    const [x, y] = trace.frames.at(-1);
    draw(svg, 'circle', { cx: X(x), cy: Y(y), r: X(radius), stroke: color, fill: 'none',
      'stroke-width': 2, 'stroke-dasharray': '4 3' });
  }
  cargo(svg, scene, state);
  return svg;
}
