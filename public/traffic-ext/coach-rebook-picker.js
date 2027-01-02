// 환승 실패 후 대체 시외버스 선택창.
export function createRebookPicker({ tr = x => x, place = x => x, pick, cancel } = {}) {
  let box = null, off = null;
  const close = () => { if (!box) return; off?.(); box.remove(); box = off = null; };
  function open(list = [], target = '') {
    close();
    const D = document, make = (tag, value) => { const e = D.createElement(tag); if (value != null) e.textContent = value; return e; };
    if (!D.getElementById('coach-rebook-css')) {
      const style = make('style'); style.id = 'coach-rebook-css';
      style.textContent = '#coach-rebook{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:48;display:flex;flex-direction:column;gap:8px;width:min(390px,calc(100vw - 24px));max-height:min(520px,calc(100dvh - 48px));box-sizing:border-box;padding:12px;border:1px solid #f0c36b80;border-radius:14px;font:600 14px/1.35 system-ui,sans-serif;color:#fff;background:#211a0ff5;box-shadow:0 8px 30px #0008}#coach-rebook header{display:flex;align-items:center;gap:8px}#coach-rebook header b{flex:1}#coach-rebook small{font-weight:500;font-size:12px;opacity:.84}#coach-rebook ul{list-style:none;margin:0;padding:0;display:grid;gap:5px;overflow:auto}#coach-rebook button{min-height:44px;padding:5px 10px;border:0;border-radius:9px;color:#fff;background:#604a21;font:inherit;cursor:pointer;text-align:left}#coach-rebook button:active{filter:brightness(1.25)}#coach-rebook .empty{padding:10px;border-radius:9px;background:#0003;font-weight:500}';
      D.head.append(style);
    }
    box = make('div'); box.id = 'coach-rebook'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', tr('대체편 선택'));
    const head = make('header'), x = make('button', '✕'); x.type = 'button'; x.setAttribute('aria-label', tr('닫기')); x.onclick = () => { close(); cancel?.(); };
    head.append(make('b', tr('환승 실패 · 대체편 선택')), x);
    box.append(head, make('small', target ? tr('{0}행 대체편').replace('{0}', place(target)) : tr('현재 정류장의 다음 운행편')));
    const ul = make('ul');
    const seen = new Set();
    const rows = list.filter(row => row?.available !== false && (row?.bus ?? row?.id ?? row?.key) != null).filter(row => {
      const id = String(row.bus ?? row.id ?? row.key);
      if (seen.has(id)) return false;
      seen.add(id); return true;
    });
    if (!rows.length) { const empty = make('div', tr('지금 선택할 수 있는 대체편이 없어요. 잠시 후 다시 확인하세요.')); empty.className = 'empty'; ul.append(empty); }
    for (const row of rows) {
      const id = row.bus ?? row.id ?? row.key;
      const min = Number.isFinite(row.min) ? tr('{0}분 뒤').replace('{0}', Math.max(0, Math.ceil(row.min))) : '';
      const name = row.name || row.no || id;
      const kind = row.kind ? tr(row.kind) : tr('시외버스');
      const b = make('button'); b.type = 'button'; b.append(make('span', `${place(name)} · ${kind}`), make('small', [min, row.target || target].filter(Boolean).join(' · ')));
      b.onclick = e => { e.stopPropagation(); const chosen = { ...row, bus: String(id), target: row.target || target }; close(); pick?.(chosen); };
      ul.append(b);
    }
    box.append(ul); D.body.append(box);
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); close(); cancel?.(); } else if (box?.contains(e.target)) e.stopPropagation(); };
    const out = e => { if (!box?.contains(e.target)) close(); };
    addEventListener('keydown', key, true); addEventListener('pointerdown', out, true);
    off = () => { removeEventListener('keydown', key, true); removeEventListener('pointerdown', out, true); };
  }
  return { open, close, get open() { return !!box; } };
}
