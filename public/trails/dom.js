// Keep all source names as text, including OSM punctuation.
export function node(tag, cls = '', text = '') {
  const el = document.createElement(tag);
  if (cls) el.className = cls;
  if (text !== '') el.textContent = text;
  return el;
}

export function button(label, click, cls = '') {
  const el = node('button', cls, label);
  el.type = 'button';
  el.addEventListener('click', click);
  return el;
}

export function select(label, options, value, onChange) {
  const input = node('select');
  input.setAttribute('aria-label', label);
  for (const [key, text] of options) {
    const option = node('option', '', text);
    option.value = key;
    input.append(option);
  }
  input.value = value;
  input.onchange = () => onChange(input.value);
  return input;
}

export function row(cls, ...items) {
  const el = node('div', cls);
  el.append(...items);
  return el;
}

export function language(en, romanize) {
  function name(ko, tagged) {
    if (!en || !/[가-힣]/.test(ko)) return ko;
    if (tagged && tagged !== ko) return tagged;
    const localized = globalThis.__i18n?.name?.(ko, 'place');
    if (localized && localized !== ko) return localized;
    return romanize(ko) + ' (' + ko + ')';
  }
  return {
    en, name,
    t: (ko, english) => en ? english : ko,
    area: ([province, district]) => [province, district].filter(Boolean).map(s => name(s)).join(' '),
    distance: m => m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1) + ' km',
    duration: minutes => Math.floor(minutes / 60) + ' h ' + minutes % 60 + ' min',
    mode: route => route.kind === 'bicycle' ? en ? 'Cycling' : '자전거' : en ? 'Walking' : '걷기',
  };
}

export function live() {
  const el = node('div', 'tr-note');
  el.setAttribute('role', 'status');
  return el;
}

export function trapTab(root, e) {
  if (e.key !== 'Tab') return;
  const items = [...root.querySelectorAll('input, select, button, a[href], summary')]
    .filter(el => !el.disabled && el.getClientRects().length);
  const from = e.shiftKey ? items[0] : items.at(-1);
  if (document.activeElement !== from) return;
  e.preventDefault();
  (e.shiftKey ? items.at(-1) : items[0])?.focus();
}
