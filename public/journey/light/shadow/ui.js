import { el, button } from '../dom.js';
import { cellName } from './draw.js';

export function make(parent, tag, cls, value) {
  return el(parent, tag, cls ? 'kw-sh-' + cls : '', value);
}

export function key(parent, label, action, cls) {
  return button(parent, label, action, cls ? 'kw-sh-' + cls : '');
}

export function pressed(node, active) {
  node.setAttribute('aria-pressed', String(active));
}

export function heading(parent, title, content) {
  const line = make(parent, 'div', 'heading');
  make(line, 'span', '', title);
  return make(line, 'strong', '', content);
}

export function instructions(parent, label, steps, t) {
  const details = make(parent, 'details', 'details');
  make(details, 'summary', '', t(label));
  for (const step of steps) make(details, 'p', '', t(step));
}

// One tab stop for the whole grid. Button elements retain focus while
// the drawing behind them is replaced. Space or Enter cuts a window.
export function cells(parent, n, label, choose) {
  const glass = make(parent, 'div', 'glass');
  glass.setAttribute('role', 'group');
  glass.setAttribute('aria-label', label);
  glass.style.setProperty('--count', n);
  let focused = Math.floor(n * n / 2);
  function setFocus(i) {
    keys[focused].tabIndex = -1;
    focused = i;
    keys[i].tabIndex = 0;
  }
  const keys = Array.from({ length: n * n }, (_, i) => {
    const hit = key(glass, '', () => {
      setFocus(i);
      choose(i);
    }, 'window');
    hit.tabIndex = focused === i ? 0 : -1;
    return hit;
  });
  glass.addEventListener('keydown', event => {
    const { key } = event;
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const x = focused % n, y = Math.floor(focused / n);
    const arrow = {
      ArrowLeft: x > 0 ? -1 : 0, ArrowRight: x + 1 < n ? 1 : 0,
      ArrowUp: y > 0 ? -n : 0, ArrowDown: y + 1 < n ? n : 0
    };
    if (!Object.hasOwn(arrow, key)) return;
    event.preventDefault();
    setFocus(focused + arrow[key]);
    keys[focused].focus();
  });
  return (describe, isPressed) => {
    keys.forEach((hit, i) => {
      hit.setAttribute('aria-label', cellName(n, i) + ' / ' + describe(i));
      if (isPressed) pressed(hit, isPressed(i));
    });
  };
}
