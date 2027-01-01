import { arrows, colors, names, rgb, tints } from './rays.js';

const svgNamespace = 'http://www.w3.org/2000/svg';
function svg(parent, tag, attrs = {}, text) {
  const el = document.createElementNS(svgNamespace, tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  if (text !== undefined) el.textContent = text;
  parent.append(el);
  return el;
}

function center(tile, plan) {
  return [50 + (tile % plan.width) * 100, 50 + Math.floor(tile / plan.width) * 100];
}

function line(parent, a, b, color, width, alpha = 1) {
  return svg(parent, 'line', {
    x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: color, opacity: alpha,
    'stroke-width': width, 'stroke-linecap': 'round'
  });
}

function disk(parent, radius, fill, stroke, width = 2) {
  return svg(parent, 'circle', { cx: 0, cy: 0, r: radius, fill, stroke, 'stroke-width': width });
}

function label(parent, text, size, color, y = 0) {
  svg(parent, 'text', {
    x: 0, y: y + size * .33, 'text-anchor': 'middle', 'font-size': size,
    'font-family': 'sans-serif', 'font-weight': 'bold', fill: color
  }, text);
}

export function coordinate(plan, tile) {
  return String.fromCharCode(65 + tile % plan.width) + (1 + Math.floor(tile / plan.width));
}

export function toolName(kind, t) {
  const slash = kind === '/' || kind === 'p';
  const angle = slash ? ' ↗' : ' ↘';
  if ('pq'.includes(kind)) return t(['반거울', 'Half mirror']) + angle;
  if ('LJ'.includes(kind)) {
    return kind === 'L' ? t(['프리즘, 빨강 왼쪽', 'Prism, red left']) :
      t(['프리즘, 빨강 오른쪽', 'Prism, red right']);
  }
  if ('123'.includes(kind)) return t(names[1 << (Number(kind) - 1)]) + ' ' + t(['필터', 'Filter']);
  return t(['거울', 'Mirror']) + angle;
}

function device(parent, kind, selected) {
  const accent = selected ? '#ffda88' : '#7898b6';
  svg(parent, 'rect', {
    x: -42, y: -42, width: 84, height: 84, rx: 18,
    fill: selected ? '#584526' : '#233349', stroke: accent, 'stroke-width': selected ? 6 : 3
  });
  if ('123'.includes(kind)) {
    const mask = 1 << (Number(kind) - 1);
    disk(parent, 30, tints[mask], '#f3f7fb', 3);
    label(parent, rgb[mask], 34, '#101923');
    return;
  }
  if ('LJ'.includes(kind)) {
    svg(parent, 'path', {
      d: 'M0 -35 L35 28 L-35 28 Z', stroke: '#f3f7fb',
      'stroke-width': 4, 'stroke-linejoin': 'round', fill: '#172435'
    });
    const side = kind === 'L' ? -1 : 1;
    for (const [x, y, bit] of [[side * 16, 15, 1], [0, -11, 2], [-side * 16, 15, 4]]) {
      svg(parent, 'circle', { cx: x, cy: y, r: 9, fill: tints[bit] });
    }
    return;
  }
  const rise = kind === '/' || kind === 'p' ? 26 : -26;
  const half = kind === 'p' || kind === 'q';
  const mirror = line(parent, [-26, rise], [26, -rise], half ? '#ffda88' : '#f3f7fb', 10);
  if (half) mirror.setAttribute('stroke-dasharray', '5 17');
}

function lantern(parent, target, current, n) {
  const lit = current === target;
  const tone = tints[target] || '#b6c6d8';
  const border = target === 0 ? '#b6c6d8' : tone;
  line(parent, [0, -46], [0, 46], border, 5);
  line(parent, [-14, -34], [14, -34], border, 7);
  line(parent, [-14, 34], [14, 34], border, 7);
  svg(parent, 'ellipse', {
    cx: 0, cy: 0, rx: 38, ry: 32, fill: lit ? tone : '#101923',
    stroke: border, 'stroke-width': 5
  });
  label(parent, target ? rgb[target] : 'Z', target === 7 ? 27 : 32,
    lit && target ? '#101923' : border);
  const number = svg(parent, 'g', { transform: 'translate(31 -31)' });
  disk(number, 16, lit ? '#80e3c5' : '#101923', border);
  label(number, lit ? '✓' : String(n + 1), 22, lit ? '#101923' : '#f3f7fb');
}

// The drawing and hit buttons are separate. Rebuilding just this SVG never
// removes keyboard focus, and devices keep their full square tap target.
export function illustration(parent, plan) {
  const art = svg(parent, 'svg', {
    viewBox: '0 0 ' + plan.width * 100 + ' ' + plan.height * 100,
    'aria-hidden': 'true', focusable: 'false'
  });
  for (let i = 0; i < plan.cells.length; i++) {
    const [x, y] = center(i, plan);
    svg(art, 'rect', {
      x: x - 48, y: y - 48, width: 96, height: 96, rx: 10,
      fill: plan.cells[i] === '#' ? '#3c5368' : '#162436'
    });
    if (plan.cells[i] === '.') svg(art, 'circle', { cx: x, cy: y, r: 3, fill: '#476078' });
  }
  const beams = svg(art, 'g');
  const objects = svg(art, 'g');
  return (board, view, highlighted, filter) => {
    beams.replaceChildren();
    objects.replaceChildren();
    for (const { from, to, mask } of view.edges) {
      const a = center(from, plan), b = center(to, plan);
      const visible = mask & filter;
      const tint = tints[visible || mask];
      line(beams, a, b, tint, 28, visible ? .14 : .02);
      line(beams, a, b, tint, 10, visible ? 1 : .13);
      if (visible) line(beams, a, b, '#ffffff', 2, .45);
    }
    for (let tile = 0; tile < board.length; tile++) {
      const kind = board[tile];
      if (kind === '.' || kind === '#') continue;
      const [x, y] = center(tile, plan);
      const group = svg(objects, 'g', { transform: 'translate(' + x + ' ' + y + ')' });
      if (kind in colors) {
        const n = plan.targets.findIndex(target => target.tile === tile);
        lantern(group, colors[kind], view.light[tile], n);
      } else if (plan.controls.includes(tile)) {
        device(group, kind, tile === highlighted);
      } else {
        const lamp = plan.lamps.find(item => item.tile === tile);
        disk(group, 38, tints[lamp.mask], '#ffffff', 4);
        label(group, arrows[lamp.dir], 52, '#101923');
      }
    }
  };
}
