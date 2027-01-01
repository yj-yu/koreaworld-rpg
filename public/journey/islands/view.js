import { counterLocation } from './connections.js';

// Reuse the phone's palette and focus indicators. Nested control labels
// are real text nodes so stop names cannot inject HTML into the handset.
export function controls(root) {
  const node = (tag, label, parent, css) => {
    const el = document.createElement(tag);
    if (label) el.textContent = label;
    if (css) el.style.cssText = css;
    parent.append(el);
    return el;
  };
  const field = 'display:block;box-sizing:border-box;width:100%;min-height:44px;margin:6px 0;' +
    'border:0;border-radius:10px;padding:8px 10px;font:inherit;line-height:1.35;cursor:pointer;' +
    'overflow-wrap:anywhere;color:var(--ink);background:var(--field);';
  return {
    title: label => node('h3', label, root, 'font-size:14px;margin:16px 0 4px'),
    group: (parent = root) => node('section', '', parent, 'background:var(--surface);border-radius:12px;margin:7px 0;padding:10px'),
    text: (label, parent = root) => node('strong', label, parent, 'display:block;overflow-wrap:anywhere'),
    note: (label, parent = root) => node('p', label, parent, 'margin:5px 0;color:var(--dim);overflow-wrap:anywhere'),
    button(label, onClick, parent = root, primary = false) {
      const el = node('button', label, parent, field + (primary ? 'background:#99ecd2;color:#0b3135;font-weight:700' : ''));
      el.type = 'button';
      el.onclick = onClick;
      return el;
    },
    select(options, current, label, change) {
      // Build the pier list off-screen. The phone and its translation
      // observer only need to see the completed selection.
      const el = document.createElement('select');
      el.style.cssText = field;
      el.setAttribute('aria-label', label);
      for (const [value, title] of options) {
        const item = document.createElement('option');
        item.style.cssText = 'color:var(--ink);background:var(--surface)';
        item.textContent = title;
        item.value = value;
        if (value === current) item.selected = true;
        el.append(item);
      }
      el.onchange = () => change(el.value);
      root.append(el);
      return el;
    },
  };
}

// Feed the board directly from the existing physical ships when loaded.
// Their clock is independent of the illustrative fast travel timetable.
const physical = {
  incheon: ['incheon', 'incheon2'], sammok: ['sammok'], jangbong: ['jangbong'],
  jeo: ['jeodong', 'jeodong2'], pohang: ['pohang'], mokpo: ['mokpo'], jeju: ['jeju'],
  yeosu: ['yeosu'], yeokpo: ['yeondo'],
};
export function liveBoard(ctx, origin, note, button, active) {
  const api = ctx.game?.harbours;
  const docks = physical[origin];
  if (!Array.isArray(docks) || !api?.ports || !api.now || !api.goes) return;
  for (const id of docks) {
    const port = api.ports.find(p => p.id === id);
    if (!port || port.ok === false) continue;
    const to = port.e ? port.l.a : port.l.b;
    const other = api.ports.find(p => p.id === to);
    if (!other || other.ok === false) continue;
    showCounter(ctx, api, port, other, docks.length > 1, note, button, active);
  }
}

function showCounter(ctx, api, port, other, shared, note, button, active) {
  const { t } = ctx;
  const state = api.now(port.l);
  const status = !api.goes(port) ? t('운항 중지') :
    state.open ? t('탑승구 열림') : t('다음 출항까지') + ' ' + Math.ceil(state.left) + ' ' + t('초');
  const destination = ' → ' + t(other.name);
  note(t('게임 속 매표소') + destination + ' / ' + status);
  if (button && counterLocation(ctx.game, port)) {
    const label = t('매표소 길 안내');
    button(shared ? label + destination : label, () => {
      if (!active()) return;
      const pos = ctx.game?.harbours === api && api.ports?.includes(port) && api.ports.includes(other) &&
        port.ok !== false && other.ok !== false && counterLocation(ctx.game, port);
      if (!pos) ctx.notify(t('매표소가 보이는 거리에서 다시 시도하세요.'));
      else if (!api.goes(port)) ctx.notify(t('운항 중지'));
      else ctx.navigate(pos.lat, pos.lon, label);
    });
  }
}
