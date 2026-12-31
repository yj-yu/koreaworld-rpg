// Shared by local craft activities. The player and the site must still match on each action.
export function panel(K, hall, valid, title) {
  const { L, kept } = K;
  const d = document.createElement('dialog');
  d.style.cssText = 'box-sizing:border-box;width:min(94vw,440px);max-height:90dvh;margin:auto;overflow:auto;overscroll-behavior:contain;background:#faf4e7;color:#202f32;border:0;border-radius:16px;padding:16px;font:15px/1.45 system-ui;pointer-events:auto;overflow-wrap:anywhere';
  const el = (parent, tag, text, css = '') => {
    const n = document.createElement(tag);
    n.textContent = text;
    n.style.cssText = css;
    parent.append(n);
    return n;
  };
  const row = parent => el(parent, 'div', '', 'display:flex;gap:6px;align-items:center;justify-content:space-between');
  const header = row(d);
  const body = el(d, 'section', '');
  const active = () => d.open && valid() && K.kept === kept;
  const button = (parent, text, fn, main = false) => {
    const b = el(parent, 'button', text, 'font:inherit;cursor:pointer;min-height:44px;border:0;padding:7px 10px;border-radius:9px;white-space:normal;overflow-wrap:anywhere;' +
      (main ? 'background:#17554d;color:white;width:100%;margin-top:8px' : 'background:#e8dfcc;color:#253337'));
    b.type = 'button';
    b.onclick = () => active() ? fn() : d.close();
    return b;
  };
  const note = text => el(body, 'p', text, 'margin:8px 0;word-break:keep-all');
  const reset = title => {
    body.replaceChildren();
    el(body, 'h2', title, 'font:600 19px/1.3 system-ui;margin:10px 0');
    d.scrollTop = 0;
    body.focus({ preventScroll: true });
  };
  body.tabIndex = -1;
  body.style.outline = 'none';
  el(header, 'strong', L(hall.name));
  button(header, L('닫기'), () => d.close()).style.flexShrink = '0';
  d.setAttribute('aria-label', L(title));
  for (const event of ['keydown', 'keyup', 'pointerdown', 'touchstart', 'wheel']) d.addEventListener(event, e => e.stopPropagation());
  d.onclose = () => d.remove();
  document.exitPointerLock?.();
  document.body.append(d);
  d.showModal();
  const handle = { active, close: () => d.close() };
  return { el, row, body, button, note, reset, handle };
}
