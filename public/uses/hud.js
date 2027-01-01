// The little that is on the screen while something is done: a line of text at the top, a meter, and at most three buttons over the prompt of the E key. For touch, mouse and
// keyboard alike: a button says its key, on a phone it does not.
const CSS = `.uses-line{position:fixed;left:50%;top:max(54px,calc(env(safe-area-inset-top) + 8px));transform:translateX(-50%);z-index:5;box-sizing:border-box;max-width:min(560px,calc(100vw - 24px));padding:5px 14px;border-radius:14px;background:#10131cc8;color:#fff;font:600 13px/1.4 Pretendard Variable,system-ui,sans-serif;text-align:center;word-break:keep-all;pointer-events:none}
body.mb-touch .uses-line{top:calc(var(--mb-t,0px) + 122px);max-width:calc(100vw - 150px)}
.uses-line:empty{display:none}
.uses-tools{position:fixed;left:50%;bottom:172px;transform:translateX(-50%);z-index:6;display:flex;gap:8px;align-items:center;justify-content:center}
body.mb-touch .uses-tools{bottom:calc(232px + var(--mb-b,0px))}
.uses-tools button{all:unset;box-sizing:border-box;min-height:44px;min-width:44px;padding:0 14px;display:flex;align-items:center;gap:6px;border-radius:22px;background:#10131cc8;border:1px solid #ffffff3d;color:#fff;font:700 13px Pretendard Variable,system-ui,sans-serif;white-space:nowrap;cursor:pointer;touch-action:none;user-select:none;-webkit-user-select:none}
.uses-tools button.down{background:#0284c7;border-color:#bae6fd}
.uses-tools button:focus-visible{outline:2px solid #7dd3fc}
.uses-tools kbd{padding:1px 6px;border-radius:5px;background:#ffffff2b;font:800 11px inherit}
body.mb-touch .uses-tools kbd{display:none}
.uses-meter{position:fixed;left:50%;bottom:226px;transform:translateX(-50%);z-index:6;width:min(240px,56vw);height:12px;border-radius:6px;background:#10131cc8;border:1px solid #ffffff3d;overflow:hidden;pointer-events:none}
body.mb-touch .uses-meter{bottom:calc(286px + var(--mb-b,0px))}
.uses-meter i{position:absolute;inset:0;transform-origin:0 50%;background:linear-gradient(90deg,#86efac,#fde047 65%,#f87171)}
.uses-meter b{position:absolute;top:0;bottom:0;width:3px;margin-left:-1px;background:#fff}
.uses-scope{position:fixed;inset:0;z-index:3;pointer-events:none;background:radial-gradient(circle at 50% 50%,#0000 min(40vh,40vw),#05070b min(41vh,41vw))}
.uses-card{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:8;box-sizing:border-box;width:min(400px,calc(100vw - 32px));max-height:min(70vh,560px);overflow:auto;padding:16px 18px;border-radius:16px;background:#f7f4ea;color:#26231c;box-shadow:0 8px 32px #0006;font:500 14px/1.55 Pretendard Variable,system-ui,sans-serif;word-break:keep-all}
.uses-card h3{margin:0 0 8px;font-size:17px;line-height:1.35}
.uses-card p{margin:0;padding:4px 0;display:flex;justify-content:space-between;gap:12px;border-top:1px solid #0001}
.uses-card p b{white-space:nowrap}
.uses-card small{display:block;margin-top:8px;color:#5d574a;line-height:1.45}
.uses-card button{all:unset;box-sizing:border-box;display:block;width:100%;min-height:44px;margin-top:12px;border-radius:12px;background:#26231c;color:#fff;font-weight:700;text-align:center;line-height:44px;cursor:pointer}
.uses-card button:focus-visible{outline:3px solid #0284c7}`;

export function createHud() {
  const D = globalThis.document;
  const made = [];
  const down = new Set();
  let line = null;
  let tools = null;
  let bar = null;
  let mask = null;
  let sheet = null;
  let text = '';
  let shape = '';
  const el = (tag, cls, to) => {
    const e = D.createElement(tag);
    if (cls) e.className = cls;
    to.append(e);
    return e;
  };
  function start() {
    if (line) return;
    const style = el('style', '', D.head);
    style.textContent = CSS;
    line = el('div', 'uses-line', D.body);
    line.setAttribute('role', 'status');
    line.translate = false;
    tools = el('div', 'uses-tools', D.body);
    made.push(style, line, tools);
  }
  const free = () => {
    down.clear();
    for (const b of tools?.children || []) b.classList.remove('down');
  };
  const drop = e => e?.remove();
  return {
    /** Whether the button with this id is held */
    down: id => down.has(id),
    say(t) {
      start();
      if (t !== text) line.textContent = text = t;
    },
    /** [{ id, icon, label, key, run }] run: at the press; without it the button is one to hold */
    buttons(list) {
      start();
      const now = list.map(b => b.id + b.icon + b.label).join();
      if (now === shape) return;
      shape = now;
      free();
      tools.replaceChildren();
      for (const { id, icon, label, key, run } of list) {
        const b = el('button', '', tools);
        b.type = 'button';
        b.tabIndex = -1; // the space bar belongs to the throw, not to a button that was pressed before
        b.append(icon + ' ' + label);
        b.translate = false;
        if (key) el('kbd', '', b).textContent = key;
        const up = () => {
          down.delete(id);
          b.classList.remove('down');
        };
        b.addEventListener('pointerdown', e => {
          e.preventDefault();
          e.stopPropagation();
          b.classList.add('down');
          if (run) return run();
          down.add(id);
          try { b.setPointerCapture?.(e.pointerId); } catch { /* the finger is already gone */ }
        });
        for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, up);
        b.addEventListener('contextmenu', e => e.preventDefault());
      }
    },
    /** v: 0 to 1 or null, mark: where a line stands, or null */
    meter(v, mark = null) {
      if (v === null) {
        drop(bar?.box);
        bar = null;
        return;
      }
      start();
      if (!bar) {
        const box = el('div', 'uses-meter', D.body);
        bar = { box, fill: el('i', '', box), mark: el('b', '', box) };
      }
      bar.fill.style.transform = `scaleX(${v.toFixed(3)})`;
      bar.mark.style.display = mark === null ? 'none' : '';
      if (mark !== null) bar.mark.style.left = (Math.max(0, Math.min(1, mark)) * 100).toFixed(1) + '%';
    },
    scope(on) {
      if (on && !mask) mask = el('div', 'uses-scope', D.body);
      if (!on) {
        drop(mask);
        mask = null;
      }
    },
    /** A card to read: title, [[text, value] ...], a small line below. close: label of its button */
    card(title, rows, note, close, closed) {
      this.shut();
      start();
      const box = el('div', 'uses-card', D.body);
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-label', title);
      box.translate = false;
      el('h3', '', box).textContent = title;
      for (const [a, b] of rows) {
        const p = el('p', '', box);
        el('span', '', p).textContent = a;
        if (b) el('b', '', p).textContent = b;
      }
      if (note) el('small', '', box).textContent = note;
      const b = el('button', '', box);
      b.type = 'button';
      b.textContent = close;
      sheet = { box, closed };
      b.onclick = () => this.shut();
    },
    get open() { return !!sheet; },
    shut() {
      const s = sheet;
      sheet = null;
      drop(s?.box);
      s?.closed?.();
    },
    /** Everything but a card, which stays until it is closed */
    clear() {
      free();
      this.meter(null);
      this.scope(false);
      if (line) line.textContent = '';
      tools?.replaceChildren();
      text = shape = '';
    },
    dispose() {
      this.shut();
      this.clear();
      made.splice(0).forEach(drop);
      line = tools = null;
    },
  };
}
