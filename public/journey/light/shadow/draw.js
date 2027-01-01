const namespace = 'http://www.w3.org/2000/svg';
let id = 0;
export const mint = '#83f0dc';
export const gold = '#ffcd7e';
export const cream = '#f8f4e8';
export const ink = '#101828';

export function svg(parent, tag, attrs, value) {
  const el = document.createElementNS(namespace, tag);
  for (const [key, val] of Object.entries(attrs)) el.setAttribute(key, val);
  if (value !== undefined) el.textContent = value;
  parent.append(el);
  return el;
}

export function surface(parent, w, h, description) {
  const view = svg(parent, 'svg', {
    viewBox: '0 0 ' + w + ' ' + h, role: 'img', focusable: 'false',
    'aria-label': description, 'font-family': 'system-ui, sans-serif'
  });
  svg(view, 'title', {}, description);
  return view;
}

export function gradient(parent, stops, radial = false) {
  const key = 'kw-shade-' + ++id;
  const defs = svg(parent, 'defs', {});
  const grad = radial ? svg(defs, 'radialGradient', { id: key }) :
    svg(defs, 'linearGradient', { id: key, x1: 0, y1: 0, x2: 0, y2: 1 });
  stops.forEach((fill, index) => {
    svg(grad, 'stop', { offset: index / (stops.length - 1), 'stop-color': fill });
  });
  return 'url(#' + key + ')';
}

export function line(parent, x1, y1, x2, y2, stroke, width = 1, dash = '') {
  const path = svg(parent, 'line', {
    x1, y1, x2, y2, stroke, 'stroke-width': width, 'stroke-linecap': 'round'
  });
  if (dash) path.setAttribute('stroke-dasharray', dash);
  return path;
}

export function box(parent, x, y, width, height, fill, radius = 0) {
  return svg(parent, 'rect', { x, y, width, height, fill, rx: radius });
}

export function circle(parent, cx, cy, r, fill, stroke = 'none', weight = 1) {
  return svg(parent, 'circle', { cx, cy, r, fill, stroke, 'stroke-width': weight });
}

export function shape(parent, d, fill, stroke = 'none', weight = 1) {
  return svg(parent, 'path', {
    d, fill, stroke, 'stroke-width': weight,
    'stroke-linejoin': 'round', 'stroke-linecap': 'round'
  });
}

export function text(parent, x, y, content, size = 14, fill = cream, anchor = 'middle') {
  return svg(parent, 'text', {
    x, y, 'font-size': size, 'text-anchor': anchor, 'font-weight': 650, fill
  }, content);
}

export function group(parent, transform) {
  return svg(parent, 'g', { transform });
}

export function code(column) {
  return String.fromCharCode(65 + column);
}

export function cellName(n, tile) {
  return code(tile % n) + (1 + Math.floor(tile / n));
}
