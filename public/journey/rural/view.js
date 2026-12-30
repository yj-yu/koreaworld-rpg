// Small DOM helpers scoped to the host's scroll panel. No globals, per-frame
// work, external styles or HTML from local storage.
export function view(root, t) {
  function add(parent, tag, text, style = '') {
    const element = root.ownerDocument.createElement(tag);
    if (text !== undefined) element.textContent = text;
    element.style.cssText = style;
    parent.append(element);
    return element;
  }
  function row(parent) {
    return add(parent, 'div', undefined, 'display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0');
  }
  function line(parent, text, strong = false) {
    return add(parent, 'div', text, 'margin:4px 0;line-height:1.5;overflow-wrap:anywhere;' +
      (strong ? 'font-weight:700' : 'font-size:13px'));
  }
  function box(parent, label) {
    const section = add(parent, 'section', undefined,
      'padding:10px;margin:8px 0;border-radius:12px;border:1px solid #91b2a955;background:#62bca00b');
    line(section, label, true);
    return section;
  }
  function button(parent, text, action, primary = false, disabled = false) {
    const element = add(parent, 'button', text,
      'min-height:42px;flex:1 1 auto;padding:7px 10px;border-radius:10px;font:inherit;cursor:pointer;' +
      'border:1px solid #8eaebd70;' + (primary ? 'color:white;background:#116954;' : 'color:inherit;background:#89a5b613;') +
      (disabled ? 'opacity:.55;cursor:default' : ''));
    element.type = 'button';
    element.disabled = disabled;
    element.onclick = action;
    return element;
  }
  function select(parent, label, entries, value, change) {
    const wrapper = add(parent, 'label', t(label), 'display:grid;gap:4px;flex:1 1 100px;font-size:13px;min-width:0');
    const input = add(wrapper, 'select', undefined,
      'width:100%;min-height:42px;border-radius:8px;padding:4px;background:#f2faf7;color:#17332f;font:inherit');
    for (const [id, name] of entries) {
      const opt = add(input, 'option', name);
      opt.value = id;
      opt.selected = String(value) === String(id);
    }
    input.onchange = () => change(input.value);
    return input;
  }
  return { add, row, line, box, button, select };
}

export const won = amount => '₩' + amount.toLocaleString('en-US');
export const km = metres => Number.isFinite(metres) ? (metres / 1000).toFixed(1) + ' km' : '?';

export function calendar(ui, parent, product, month, t) {
  const grid = ui.add(parent, 'div', undefined, 'display:grid;grid-template-columns:repeat(12,1fr);gap:2px;margin-top:8px');
  for (let m = 1; m <= 12; m++) {
    const active = product.start <= product.end ? m >= product.start && m <= product.end :
      m >= product.start || m <= product.end;
    const day = ui.add(grid, 'span', String(m),
      'font-size:11px;text-align:center;line-height:26px;border-radius:3px;' +
      (active ? 'background:#116954;color:#fff;' : 'background:#8baaba21;') +
      (m === month ? 'outline:2px solid #e49531;' : ''));
    day.setAttribute('aria-label', m + ', ' + t(active ? '생산철' : '저장 출하'));
  }
  ui.line(parent, t('생산철') + ' ' + product.start + ' → ' + product.end + ' / ' + t('이번 달') + ' ' + month);
}
