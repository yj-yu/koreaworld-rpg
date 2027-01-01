export function element(tag, parent, text, className) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (className) el.className = className;
  parent.appendChild(el);
  return el;
}

export function button(parent, text, click) {
  const el = element('button', parent, text);
  el.type = 'button';
  el.onclick = click;
  return el;
}

export function select(parent, choices) {
  const el = element('select', parent);
  el.setAttribute('aria-label', choices[0][1]);
  for (const [value, label] of choices) element('option', el, label).value = value;
  return el;
}

export function checkbox(parent, text) {
  const label = element('label', parent);
  const el = element('input', label);
  el.type = 'checkbox';
  element('span', label, text);
  return el;
}

export const tr = s => window.__i18n?.tr(s) || s;

// The element owns all listeners. Closing releases the result rows and cancels pending requests.
export function openDirectory(id, title, loading) {
  const previous = document.getElementById(id);
  if (previous?.open) return null;
  // close() clears open synchronously but delivers the close event on a later frame.
  previous?.remove();
  const dialog = element('dialog', document.body, null, 'regional-directory');
  dialog.id = id;
  dialog.setAttribute('aria-label', tr(title));
  const style = element('link', dialog);
  style.rel = 'stylesheet';
  style.href = new URL('./market-directory.css', import.meta.url).href;
  const bar = element('div', dialog, null, 'md-bar md-header');
  element('strong', bar, tr(title));
  button(bar, tr('닫기'), () => dialog.close());
  const status = element('p', dialog, tr(loading));
  status.setAttribute('role', 'status');
  const controller = new AbortController();
  dialog.onclose = () => {
    controller.abort();
    dialog.remove();
    window.__i18n?.releaseDetached?.();
  };
  dialog.onkeydown = event => event.stopPropagation();
  dialog.showModal();
  return { dialog, status, controller };
}

export function navigation(dialog, item, row, name, { mark, travel }) {
  const actions = element('div', item, null, 'md-actions');
  for (const [label, go] of [[tr('지도에 표시'), mark], [tr('바로 이동'), travel]]) {
    if (!go) continue;
    button(actions, label, () => {
      // A direction, line or hub change can retire the button before a queued click.
      if (!dialog.open || !dialog.contains(actions)) return;
      dialog.close();
      go(row.x, row.z, row.name);
    }).setAttribute('aria-label', label + ' ' + name);
  }
}
