import { button, element, muted } from '../widgets.js';

export const types = ['종류 미상', '자전거전용도로', '자전거보행자겸용도로', '자전거우선도로', '자전거전용차로'];
export const style = 'border:0;border-radius:8px;box-sizing:border-box;width:100%;background:var(--field);color:var(--ink);padding:8px;font-size:16px;min-height:44px;margin:4px 0';
export const place = name => globalThis.__i18n?.on ? globalThis.__i18n.place?.(name) ?? name : name;

export function controls(root, t, live) {
  function action(label, fn, primary = false) {
    const b = button(label, () => { if (live() && root.contains(b)) fn(); }, primary);
    return b;
  }
  function replace(...nodes) {
    root.replaceChildren(...nodes);
    if (root.parentElement) root.parentElement.scrollTop = 0;
  }
  function field(label, value, set) {
    const input = element('input', '', style);
    input.type = 'search';
    input.setAttribute('aria-label', label);
    input.placeholder = label;
    input.maxLength = 60;
    input.value = value;
    input.oninput = input.oncompositionend = e => {
      if (!e.isComposing && live() && root.contains(input)) set(input.value);
    };
    return input;
  }
  function pager(panel, total, first, draw) {
    if (!total) panel.append(muted(t('검색 결과가 없어요.')));
    if (total <= 5) return;
    const line = element('div', '', 'display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px;align-items:center;white-space:nowrap');
    const change = next => {
      draw(next);
      if (root.parentElement) root.parentElement.scrollTop = 0;
    };
    const prev = action(t('이전'), () => change(first - 5));
    const next = action(t('다음'), () => change(first + 5));
    prev.disabled = !first;
    next.disabled = first + 5 >= total;
    line.append(prev, String(first / 5 + 1) + '/' + Math.ceil(total / 5), next);
    panel.append(line);
  }
  return { action, replace, field, pager };
}
