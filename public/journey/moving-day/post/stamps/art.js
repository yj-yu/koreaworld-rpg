const ns = 'http://www.w3.org/2000/svg';
const hues = ['#ffca4d', '#a5b8fa', '#ff9b64', '#ff91aa', '#e5a5f9', '#74d9ae'];

function draw(parent, tag, attrs, text) {
  const node = document.createElementNS(ns, tag);
  for (const [attr, value] of Object.entries(attrs)) node.setAttribute(attr, value);
  if (text != null) node.textContent = text;
  parent.append(node);
  return node;
}

function root(className, bounds) {
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', bounds);
  svg.setAttribute('class', className);
  svg.setAttribute('aria-hidden', 'true');
  return svg;
}

function circle(parent, cx, cy, r, fill) {
  draw(parent, 'circle', { cx, cy, r, fill });
}

function path(parent, d, fill) {
  draw(parent, 'path', { d, fill });
}

function symbol(parent, id, transform, color = '#162539') {
  const g = draw(parent, 'g', { transform });
  if (id === 0) {
    circle(g, 0, 0, 6, color);
    for (let i = 0; i < 8; i++) {
      draw(g, 'rect', { x: -1.35, y: -12, width: 2.7, height: 4, rx: 1, fill: color, transform: 'rotate(' + 45 * i + ')' });
    }
  } else if (id === 1) {
    path(g, 'M4 -11 A11.5 11.5 0 1 0 11 5 A10 10 0 0 1 4 -11Z', color);
  } else if (id === 2) {
    path(g, 'M0 -12 L3.8 -4 L12 -3 L6 3 L7.5 11 L0 7 L-7.5 11 L-6 3 L-12 -3 L-3.8 -4Z', color);
  } else if (id === 3) {
    path(g, 'M0 11 C-21 -2 -8 -16 0 -7 C8 -16 21 -2 0 11Z', color);
  } else if (id === 4) {
    for (let i = 0; i < 5; i++) {
      draw(g, 'ellipse', { cx: 0, cy: -7, rx: 4, ry: 5, fill: color, transform: 'rotate(' + 72 * i + ')' });
    }
    circle(g, 0, 0, 2, color);
  } else {
    path(g, 'M-10 11 L-7 6 Q-17 -8 11 -11 Q12 14 -5 8 L6 -5 L-9 12Z', color);
  }
}

export function mark(id, inked = false) {
  const svg = root('st-mark', '-16 -16 32 32');
  circle(svg, 0, 0, 15, inked ? '#20334a' : hues[id]);
  symbol(svg, id, 'scale(.92)', inked ? hues[id] : '#162539');
  return svg;
}

export function envelope() {
  const svg = root('st-mail', '0 0 44 36');
  draw(svg, 'rect', { x: 2, y: 4, width: 40, height: 29, rx: 3, fill: '#fffef4', stroke: '#273d55', 'stroke-width': 3 });
  draw(svg, 'path', { d: 'M4 6 L22 20 L40 6 M3 31 L17 17 M41 31 L27 17', stroke: '#384963', 'stroke-width': 2, fill: 'none' });
  circle(svg, 22, 18, 5, '#cd5549');
  return svg;
}

// Three projected faces. Each icon shares the same affine basis as
// its rhombus so the orientation matches the physical roll table.
export function cube(faces) {
  const svg = root('st-die', '-34 -33 68 68');
  const panels = [
    [faces[2], 'M-30 -12 L0 2 V32 L-30 17Z', 'matrix(.96 .46 0 1 -15 10)'],
    [faces[1], 'M0 2 L30 -12 V17 L0 32Z', 'matrix(.96 -.46 0 1 15 10)'],
    [faces[4], 'M-30 -12 L0 -27 L30 -12 L0 2Z', 'matrix(1.35 0 0 .7 0 -12)']
  ];
  for (const [face, d, transform] of panels) {
    draw(svg, 'path', { d, fill: hues[face], stroke: '#13243b', 'stroke-width': 2, 'stroke-linejoin': 'round' });
    symbol(svg, face, transform);
  }
  return svg;
}

export function keepsake(sheet) {
  const svg = root('st-keepsake', '0 0 150 100');
  const tint = ['#698f9e', '#736998', '#ab5a51'][sheet.mode];
  draw(svg, 'rect', { x: 0, y: 0, width: 150, height: 100, fill: '#f7ecd5' });
  draw(svg, 'rect', { x: 7, y: 7, width: 136, height: 86, fill: tint });
  for (let i = 0; i < 15; i++) {
    circle(svg, 5 + i * 10, 0, 2.4, '#101923');
    circle(svg, 5 + i * 10, 100, 2.4, '#101923');
  }
  for (let i = 0; i < 10; i++) {
    circle(svg, 0, 5 + i * 10, 2.4, '#101923');
    circle(svg, 150, 5 + i * 10, 2.4, '#101923');
  }
  const icon = sheet.targets[sheet.level % sheet.targets.length].mark;
  circle(svg, 75, 48, 31, '#f7ecd5');
  circle(svg, 75, 48, 28, hues[icon]);
  symbol(svg, icon, 'translate(75 48) scale(1.8)');
  for (let i = 0; i < 4; i++) {
    draw(svg, 'path', {
      d: 'M10 0 Q28 -5 46 0 T82 0 T118 0 T140 0',
      transform: 'translate(0 ' + (65 + 5 * i) + ')',
      stroke: '#18293b', opacity: '.7', 'stroke-width': 1.8, fill: 'none'
    });
  }
  draw(svg, 'text', { x: 14, y: 26, fill: '#fff', 'font-size': 15, 'font-weight': 800 }, '0' + (sheet.level + 1));
  draw(svg, 'text', { x: 135, y: 26, fill: '#fff', 'font-size': 13, 'font-weight': 800, 'text-anchor': 'end' }, ['I', 'II', 'III'][sheet.mode]);
  return svg;
}
