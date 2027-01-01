export const cyan = '#83f0dc';
export const amber = '#ffcd7e';
export const ink = '#0e1a2d';
export const ivory = '#fff8df';
export const blue = '#83bdea';
export const coral = '#ff958d';

export function svg(tag, attributes, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text != null) node.textContent = text;
  return node;
}

export function group(x, y, rotate = 0) {
  return svg('g', { transform: 'translate(' + x + ' ' + y + ') rotate(' + rotate + ')' });
}

export function path(d, stroke, width = 1, fill = 'none', extra = {}) {
  return svg('path', {
    d, fill, stroke, 'stroke-width': width, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', ...extra
  });
}

export function rect(x, y, width, height, fill, rx = 0, stroke = 'none') {
  return svg('rect', { x, y, width, height, fill, rx, stroke });
}

export function circle(cx, cy, r, fill, stroke = 'none', width = 1) {
  return svg('circle', { cx, cy, r, fill, stroke, 'stroke-width': width });
}

export function text(x, y, value, fill, size = 19) {
  return svg('text', {
    x, y, fill, 'font-size': size, 'text-anchor': 'middle',
    'font-family': 'system-ui,sans-serif', 'font-weight': '700'
  }, value);
}

export function glint(x, y, color, factor = 1) {
  const star = group(x, y);
  star.append(path('M0 -9 Q1 -1 8 0 Q1 1 0 9 Q-1 1 -8 0 Q-1 -1 0 -9 Z',
    color, 1, color, { transform: 'scale(' + factor + ')' }));
  return star;
}

export function sheet(width, height, label) {
  const image = svg('svg', {
    class: 'lm-drawing', viewBox: '0 0 ' + width + ' ' + height,
    role: 'img', 'aria-label': label
  });
  image.append(svg('title', {}, label), rect(0, 0, width, height, '#0a1729', 18));
  return image;
}

export function beam(layer, d, color, width) {
  layer.append(
    path(d, color, width + 13, 'none', { opacity: 0.065 }),
    path(d, color, width + 5, 'none', { opacity: 0.18 }),
    path(d, color, width),
    path(d, ivory, Math.max(1, width / 3), 'none', {
      class: 'lm-pulse', 'stroke-dasharray': '8 23', opacity: 0.85
    })
  );
}
