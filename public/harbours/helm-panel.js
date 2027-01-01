// Mounted only while the passenger has the wheel. Pointer capture lets a
// second finger change speed without cancelling the rudder.
export function helmPanel(tr, release) {
  const panel = document.createElement('div');
  panel.id = 'harbour-helm';
  panel.role = 'group';
  panel.setAttribute('aria-label', tr('조타'));
  panel.style.cssText = 'position:fixed;z-index:32;top:max(18%,env(safe-area-inset-top));left:50%;transform:translateX(-50%);box-sizing:border-box;width:min(310px,95vw);padding:9px;border-radius:14px;background:var(--task-bg,#0a111cef);color:var(--task-text,#f6f9fd);border:var(--task-rule,1px solid #d1e6ff29);font:600 13px/1.3 var(--task-font,system-ui);box-shadow:var(--task-shadow);user-select:none;pointer-events:auto';
  const row = () => {
    const el = document.createElement('div');
    el.style.cssText = 'display:flex;gap:6px;align-items:center;justify-content:space-between';
    panel.append(el);
    return el;
  };
  const top = row(), dial = document.createElement('span');
  dial.style.cssText = 'font-variant-numeric:tabular-nums;font-size:15px;color:var(--task-sky,#a8deff);white-space:nowrap';
  top.append(dial);
  const button = (parent, text) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.style.cssText = 'min-height:44px;min-width:44px;border-radius:9px;border:1px solid #ffffff40;background:#ffffff14;font:inherit;color:inherit;cursor:pointer;touch-action:none;padding:3px 6px';
    b.textContent = text;
    parent.append(b);
    return b;
  };
  button(top, tr('선장에게 맡기기')).onclick = release;
  const help = document.createElement('div');
  help.textContent = tr('항로 안에서 방향키로 조타하세요.');
  help.style.cssText = 'margin:5px 0 7px;text-align:center;font-size:12px;color:var(--task-soft,#bfcee1)';
  panel.append(help);
  const controls = row(), keys = new Set(), pointers = new Map(), buttons = new Map();
  function held(key) {
    if (keys.has(key)) return true;
    for (const value of pointers.values()) if (value === key) return true;
    return false;
  }
  const paint = () => {
    for (const [key, b] of buttons) {
      const on = held(key);
      b.style.background = on ? '#a8deff' : '#ffffff14';
      b.style.color = on ? '#081322' : 'inherit';
      b.setAttribute('aria-pressed', String(on));
    }
  };
  for (const [key, arrow, label] of [
    ['ArrowLeft', '←', tr('좌현')], ['ArrowDown', '↓', tr('감속')],
    ['ArrowUp', '↑', tr('가속')], ['ArrowRight', '→', tr('우현')],
  ]) {
    const b = button(controls, label);
    b.style.flex = '1 1 0';
    b.style.fontSize = '12px';
    const symbol = document.createElement('span');
    symbol.style.cssText = 'display:block;font-size:18px;line-height:1.1';
    symbol.textContent = arrow;
    b.prepend(symbol);
    buttons.set(key, b);
    b.onpointerdown = e => {
      if (e.button !== 0) return;
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, key);
      paint();
    };
    b.onlostpointercapture = b.onpointercancel = b.onpointerup = e => {
      if (pointers.delete(e.pointerId)) paint();
    };
  }
  panel.onpointerdown = panel.ontouchstart = panel.oncontextmenu = e => {
    e.stopPropagation();
    if (e.type === 'contextmenu') e.preventDefault();
  };
  function keydown(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing ||
        e.target?.isContentEditable || e.target?.matches?.('input,textarea,select')) return;
    if (!buttons.has(e.key) && e.key !== 'Escape') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.key === 'Escape') return release();
    if (!keys.has(e.key)) { keys.add(e.key); paint(); }
  }
  function keyup(e) { if (keys.delete(e.key)) paint(); }
  const stop = new AbortController(), options = { capture: true, signal: stop.signal };
  window.addEventListener('keydown', keydown, options);
  window.addEventListener('keyup', keyup, options);
  window.addEventListener('blur', release, options);
  document.addEventListener('visibilitychange', () => { if (document.hidden) release(); }, options);
  document.body.append(panel);
  const unit = tr('노트');
  let last = '';
  return {
    get rudder() { return +held('ArrowLeft') - +held('ArrowRight'); },
    get throttle() { return +held('ArrowUp') - +held('ArrowDown'); },
    reading(yaw, speed) {
      // North is -Z. Port is +X when looking toward the bow at +Z.
      const heading = (Math.round(180 - yaw * 180 / Math.PI) % 360 + 360) % 360;
      const text = String(heading).padStart(3, '0') + '°   ' + (speed * 3600 / 1852).toFixed(1) + ' ' + unit;
      if (text !== last) dial.textContent = last = text;
    },
    dispose() { stop.abort(); panel.remove(); },
  };
}
