export function transferControls(add, placeholder) {
  function button(parent, key, label, fn) {
    const b = add(parent, 'button', label);
    b.type = 'button';
    b.dataset.key = key;
    b.onclick = fn;
    return b;
  }
  function area(parent, key, label) {
    const field = add(parent, 'textarea');
    field.dataset.key = key;
    field.rows = 3;
    field.setAttribute('aria-label', label);
    field.placeholder = placeholder;
    field.spellcheck = false;
    field.autocomplete = 'off';
    field.style.cssText = 'width:100%;padding:8px;border-radius:8px;resize:vertical;font:14px/1.4 monospace';
    return field;
  }
  function tick(parent, label, checked, disabled, update) {
    const wrap = add(parent, 'label');
    wrap.style.cssText = 'display:flex;align-items:center;gap:8px;min-height:40px';
    const field = add(wrap, 'input');
    field.type = 'checkbox';
    field.checked = checked;
    field.disabled = disabled;
    field.style.cssText = 'width:20px;height:20px;flex-shrink:0;accent-color:#91d9bd';
    field.onchange = update;
    add(wrap, 'span', label);
    return field;
  }
  return { button, area, tick };
}
