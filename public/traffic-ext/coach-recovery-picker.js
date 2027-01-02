// 대체편 재예약 전용 선택 화면. 목적지 목록과 분리해 결행된 차량을 직접 고른다.
const CSS = `#coach-rebook{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:47;display:flex;flex-direction:column;gap:8px;width:min(380px,calc(100vw - 24px));max-height:min(520px,calc(100dvh - 48px));box-sizing:border-box;padding:12px;border:1px solid #f2bd6b88;border-radius:14px;font:600 14px/1.35 system-ui,sans-serif;color:#fff7e8;background:#241a12f5;box-shadow:0 8px 28px #0008}
#coach-rebook header{display:flex;align-items:center;gap:8px}#coach-rebook header b{flex:1}#coach-rebook small{font-weight:500;font-size:12px;opacity:.84}
#coach-rebook ul{list-style:none;margin:0;padding:0;overflow:auto;display:grid;gap:5px}
#coach-rebook button{width:100%;min-height:44px;padding:6px 12px;border:0;color:#fff;background:#60411f;border-radius:9px;font:inherit;text-align:left;cursor:pointer}
#coach-rebook button.on{background:#a96525}#coach-rebook button:active{filter:brightness(1.22)}`;
function createRecoveryPicker({ tr = s => s, choose, cancel } = {}) {
  let box = null, off = null;
  function close() {
    if (!box) return;
    off?.(); box.remove(); box = off = null;
  }
  function open(list = [], target = '') {
    close();
    const D = document, make = (tag, text) => { const e = D.createElement(tag); if (text != null) e.textContent = text; return e; };
    if (!D.getElementById('coach-rebook-css')) {
      const s = make('style', CSS); s.id = 'coach-rebook-css'; D.head.append(s);
    }
    box = make('div'); box.id = 'coach-rebook'; box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', tr('환승 대체편 선택'));
    const head = make('header'), x = make('button', '✕');
    x.type = 'button'; x.setAttribute('aria-label', tr('닫기')); x.onclick = close;
    head.append(make('b', tr('환승 대체편 선택')), x);
    const note = make('small', target
      ? tr('{to}행 결행 대체편을 고르세요').replace('{to}', target)
      : tr('결행된 편을 제외한 대체편을 고르세요'));
    const ul = make('ul');
    const seen = new Set();\n    const rows = list.filter(candidate => {\n      const id = String(candidate?.bus ?? '');\n      const matchesTarget = !target || !candidate?.target || candidate.target === target;\n      if (!id || candidate.available === false || !matchesTarget || seen.has(id)) return false;\n      seen.add(id);\n      return true;\n    });
    if (!rows.length) {
      ul.append(make('small', tr('지금 선택할 수 있는 대체편이 없어요')));
    } else {
      for (const candidate of rows) {
        const b = make('button');
        const min = Number.isFinite(candidate.min) ? ` · ${Math.max(0, Math.ceil(candidate.min))}${tr('분 뒤')}` : '';
        b.textContent = `${candidate.bus}${min}`;
        b.type = 'button'; b.className = 'on';
        b.setAttribute('aria-label', b.textContent);
        b.onclick = () => { const picked = candidate; close(); choose?.(picked); };
        const li = make('li'); li.append(b); ul.append(li);
      }
    }
    const abort = make('button', tr('여행 취소'));\n    abort.type = 'button'; abort.className = 'cancel';\n    abort.setAttribute('aria-label', tr('여행 취소'));\n    abort.onclick = () => { close(); cancel?.(); };\n    box.append(head, note, ul, abort); D.body.append(box);
    const key = e => {
      if (e.key === 'Escape' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); close(); }
      else if (box?.contains(e.target)) e.stopPropagation();
    };
    const out = e => { if (!box?.contains(e.target)) close(); };
    addEventListener('keydown', key, true); addEventListener('pointerdown', out, true);
    off = () => { removeEventListener('keydown', key, true); removeEventListener('pointerdown', out, true); };
  }
  return { open, close, toggle(list, target) { box ? close() : open(list, target); }, get active() { return !!box; } };
}
export { createRecoveryPicker };
