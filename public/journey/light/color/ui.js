import { channels, ink, paint, primary, report } from './spectra.js';

export function el(tag, cls, text) {
  const node = document.createElement(tag);
  if (cls) node.className = 'co-' + cls;
  if (text != null) node.textContent = text;
  return node;
}

export function box(kind, ...children) {
  const node = el('div', kind);
  node.append(...children.filter(Boolean));
  return node;
}

export function button(key, label, cls = '', disabled = false) {
  const item = el('button', cls, label);
  item.type = 'button';
  item.dataset.color = key;
  item.disabled = disabled;
  return item;
}

export function selected(item, yes) {
  item.setAttribute('aria-pressed', String(yes));
  return item;
}

export function labelled(item, caption) {
  item.setAttribute('aria-label', caption);
  item.title = caption;
  return item;
}

export function swatch(rgb, scale, text = '') {
  const node = el('span', 'swatch', text);
  node.style.backgroundColor = paint(rgb, scale);
  node.style.color = ink(rgb, scale);
  node.setAttribute('aria-hidden', 'true');
  return node;
}

export function channelKey(c) {
  const item = el('b', 'channel', channels[c]);
  item.style.color = primary[c];
  return item;
}

export function readout(rgb, scale, text = '') {
  return box('reading', swatch(rgb, scale), el('span', '', text), el('b', '', report(rgb)));
}

export function svg(parent, tag, attributes, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, value);
  if (text != null) node.textContent = text;
  parent.append(node);
  return node;
}

export function drawing(cls, width, height, caption = '') {
  const image = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  image.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
  image.setAttribute('class', 'co-' + cls);
  if (caption) {
    image.setAttribute('aria-label', caption);
    image.setAttribute('role', 'img');
  } else image.setAttribute('aria-hidden', 'true');
  return image;
}

export const rect = (parent, x, y, width, height, fill, rx = 0) =>
  svg(parent, 'rect', { x, y, width, height, fill, rx });
export const circle = (parent, cx, cy, r, fill) =>
  svg(parent, 'circle', { cx, cy, r, fill });
export const path = (parent, d, fill) => svg(parent, 'path', { d, fill });
export const text = (parent, x, y, value, fill, size = 16) =>
  svg(parent, 'text', {
    x, y, fill, 'font-size': size, 'font-weight': 700,
    'text-anchor': 'middle', 'dominant-baseline': 'central'
  }, value);

export function gradient(parent, id, stops, radial = false) {
  const shape = radial ? 'radialGradient' : 'linearGradient';
  const attrs = radial ? { id } : { id, x1: '0%', y1: '0%', x2: '0%', y2: '100%' };
  const ramp = svg(parent, shape, attrs);
  for (const [offset, color, opacity = 1] of stops) {
    svg(ramp, 'stop', { offset, 'stop-color': color, 'stop-opacity': opacity });
  }
  return 'url(#' + id + ')';
}

export function scope(root, css) {
  const wrap = el('section');
  wrap.className = 'kw-color';
  const live = el('p', 'live');
  live.setAttribute('role', 'status');
  live.setAttribute('aria-live', 'polite');
  const body = box('body');
  wrap.append(el('style', '', css), body, live);
  root.replaceChildren(wrap);

  function find(key) {
    return [...body.querySelectorAll('button[data-color]')].find(b => b.dataset.color === key);
  }

  function draw(children, focus, fallback) {
    body.replaceChildren(...children.filter(Boolean));
    if (!focus) return;
    const current = find(focus);
    const target = current && !current.disabled ? current : find(fallback);
    target?.focus({ preventScroll: true });
  }

  return { wrap, body, live, find, draw };
}
