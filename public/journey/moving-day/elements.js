export function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

export function button(label, click, kind = '', disabled = false) {
  const node = el('button', 'md-btn ' + kind, label);
  node.type = 'button';
  node.disabled = disabled;
  node.addEventListener('click', click);
  return node;
}

export function group(className, ...nodes) {
  const box = el('div', className);
  box.append(...nodes.filter(Boolean));
  return box;
}

export function announce(node) {
  node.setAttribute('role', 'status');
  node.setAttribute('aria-live', 'polite');
  return node;
}

export function selected(node, value) {
  node.setAttribute('aria-pressed', String(value));
  return node;
}

// Keep keyboard focus inside a rebuilt board without dragging the page to
// the top after every move. The game controls retain stable data IDs.
export function repaint(root, ...children) {
  const active = root.contains(document.activeElement) && document.activeElement.dataset.moveId;
  root.replaceChildren(...children);
  if (!active) return;
  const next = [...root.querySelectorAll('[data-move-id]')].find(
    node => node.dataset.moveId === active && !node.disabled);
  next?.focus({preventScroll: true});
}

export function action(id, ...args) {
  const node = button(...args);
  node.dataset.moveId = id;
  return node;
}
