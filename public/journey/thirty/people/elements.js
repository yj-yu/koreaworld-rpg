export function add(parent, tag, kind, text) {
  const node = document.createElement(tag);
  if (kind) node.className = 'ts-people-' + kind;
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
}

export function button(parent, kind, text, act) {
  const node = add(parent, 'button', kind, text);
  node.type = 'button';
  node.addEventListener('click', act);
  return node;
}

export function group(parent, kind, label) {
  const node = add(parent, 'div', kind);
  node.setAttribute('role', 'group');
  node.setAttribute('aria-label', label);
  return node;
}

export function pressed(button, yes) {
  button.setAttribute('aria-pressed', String(yes));
}

export const nowLabel = ['바로 출발', 'Leave now'];
export const holdLabel = ['30초 기다리기', 'Wait 30 seconds'];
