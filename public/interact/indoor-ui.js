// 실내 공용 화면 (우리 집 public/home, 가게 안 city-interact): 바깥에서만 되는 버튼과 키(변신, 차, 차고, 경주, 지하철,
// 큰 지도, 자동 비행, 낙하산)를 숨기고 막고, 늘 보이는 아래 줄(어디인지, 밖으로 나가기 등)을 보여 준다.
// critic(): 실내에서 바깥 버튼이 보이거나, 바깥 키로 실내를 벗어나거나, 실내 버튼끼리 겹치면 문제로 적는다 (빈 배열이어야 함).
import { indoorDock } from './indoor-dock.js';
import '../ui/indoor-map.js';
export const OUT_IDS = ['fleet-btn', 'race-btn', 'ui-tips', 'ui-coach', 'keys', 'bigmap', 'mb-btn-car', 'mb-btn-fly', 'mb-btn-power', 'mb-btn-subway', 'mb-btn-auto', 'mb-btn-veh-cycle', 'mb-btn-descend', 'mb-btn-jump', 'mb-btn-boost'];
export const OUT_KEYS = ['KeyF', 'KeyB', 'KeyV', 'KeyY', 'KeyU', 'KeyL', 'KeyG', 'KeyM', 'KeyX', 'KeyP', 'KeyZ', 'Space'];
const vis = el => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && !el.hidden;
// The minimap stays in every room and shows its floor plan (public/ui/indoor-map.js).
// The travel map and its teleport actions stay closed inside.
const over = (a, b) => { const r = a.getBoundingClientRect(), q = b.getBoundingClientRect(); return r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom; };

// cls: 실내일 때 body에 붙는 클래스, id: 아래 줄 요소 id, active(): 지금 실내인가, isBusy(): 실내 메뉴가 열려 키를 써야 하는가
export function indoorUi({ D = document, cls, id, active, isBusy = () => false, toast, noOut, useHere }) {
  if (!D.getElementById('indoor-ui-css')) {
    const css = D.createElement('style'); css.id = 'indoor-ui-css';
    // Cave walks use the indoor bar, but the trail accepts a jump.
    const hide = (c, i) => `body.${c}${c === 'hm-in' && i === 'mb-btn-jump' ? ':not(.cv-in)' : ''} #${i}`;
    css.textContent = ['hm-in', 'ci-inside'].map(c => OUT_IDS.map(i => hide(c, i)).join(',') + `,body.${c} #mb-ctx .mb-ext.mb-cap:not(#mb-btn-view),body.${c} #npc-life .th,body.${c} .mb-ext:not(#mb-btn-view)`).join(',') + `{display:none!important}
.in-ui{position:fixed;left:12px;bottom:12px;display:none;gap:6px;align-items:center;z-index:39;padding:6px;border-radius:14px;background:#111827d0;backdrop-filter:blur(8px);color:#fff;font:600 13px system-ui;max-width:calc(100vw - 24px)}
.in-ui b{padding:0 8px;font-weight:600;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px}.in-ui button{border:0;border-radius:10px;padding:8px 11px;background:#ffffff18;color:#fff;font:600 13px system-ui;cursor:pointer;white-space:nowrap}.in-ui button:hover{background:#ffffff30}.in-ui button.x{background:#2563eb}
body.hm-in #hm-ui,body.ci-inside #ci-ui{display:flex}
/* 33차 비평: 집 안 조작판(z 39)이 사람, 검색, 메뉴, 일 창 위에 남아 창 단추('Accept a delivery call')를 가로챘다. 창이 열린 동안은 숨기고 닫으면 돌아온다 */
body.ui-modal:is(.hm-in,.ci-inside) .in-ui:not(.ui-modal-owner),body.map-open:is(.hm-in,.ci-inside) .in-ui,
body:has(#npc-drawer.open,#sw-srch.open,#ui-menu.open,#quest-modal[style*="flex"],#life-win.on,#ph.on,#bigmap.on,#garage[style*="block"]) .in-ui{visibility:hidden!important}`;
    D.head.appendChild(css);
  }
  const bar = D.createElement('div'); bar.id = id; bar.className = 'in-ui'; D.body.appendChild(bar);
  const life = new AbortController(), { signal } = life;
  const dock = indoorDock(bar, signal);
  let btns = [], probe;
  bar.addEventListener('click', e => { const b = e.target.closest('button[data-u]'); if (b) { e.stopPropagation(); btns[+b.dataset.u]?.[2](); } }, { signal });
  addEventListener('keydown', e => {
    if (!active() || (id !== 'hm-ui' && isBusy()) || !OUT_KEYS.includes(e.code) || e.code === 'Space' || D.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement.tagName)) return;
    // F can operate the current home prompt, never a vehicle outside.
    const here = e.code === 'KeyF' && useHere;
    if (here && (e.target?.isContentEditable || D.activeElement?.isContentEditable)) return;
    if (here && (e.defaultPrevented || e.isComposing || e.keyCode === 229 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)) {
      e.stopImmediatePropagation(); // Keep browser shortcuts, not game shortcuts behind the room.
      return;
    }
    e.preventDefault(); e.stopImmediatePropagation();
    if (e === probe || e.repeat || isBusy()) return;
    if (here && (getComputedStyle(bar).visibility === 'hidden' || useHere())) return;
    if (noOut) toast?.(noOut);
  }, { capture: true, signal });
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  return {
    el: bar,
    dispose() {
      if (signal.aborted) return;
      life.abort(); btns = []; bar.remove();
    },
    // label: 어디인지, list: [[클래스, 글자, 할 일]] (첫 버튼을 '밖으로 나가기'로)
    draw(label, list) { if (signal.aborted) return; btns = list; bar.innerHTML = `<b>${Array.isArray(label) ? esc(label[0]) + ' <span data-ps>' + esc(label[1]) + '</span>' : esc(label || '')}</b>` /* [그림, 가게 이름]: 영어 화면에서 가게 이름을 읽는다 (15차 비평) */ + list.map(([c, t], i) => `<button class="${c}" data-u=${i}>${esc(t)}</button>`).join(''); dock(); },
    critic(extra = []) {
      const bad = [];
      if (signal.aborted || !active()) return ['not inside'];
      if (!D.body.classList.contains(cls)) bad.push('body has no ' + cls);
      for (const i of OUT_IDS) if (!(id === 'cv-ui' && i === 'mb-btn-jump') && vis(D.getElementById(i))) bad.push('visible ' + i);
      if (D.getElementById('mini') && !vis(D.getElementById('mini'))) bad.push('indoor minimap hidden');
      for (const el of D.querySelectorAll('.mb-ext:not(#mb-btn-view)')) if (vis(el)) bad.push('visible .mb-ext ' + (el.id || el.textContent));
      for (const k of OUT_KEYS.filter(k => k !== 'Space')) {
        // Check that the same key is captured, without operating the bed
        // or filling the HUD with outdoor warnings during a review.
        for (const t of ['keydown', 'keyup']) {
          probe = new KeyboardEvent(t, { code: k, key: k.slice(3).toLowerCase(), bubbles: true, cancelable: true });
          try { D.body.dispatchEvent(probe); } finally { probe = null; }
        }
        if (!active()) { bad.push('key ' + k + ' left the room'); break; }
      }
      if (!vis(bar)) bad.push('indoor bar hidden'); else if (!/data-u="?0/.test(bar.innerHTML)) bad.push('indoor bar has no buttons');
      const shown = [bar, ...extra.map(s => D.querySelector(s))].filter(vis);
      for (let i = 0; i < shown.length; i++) for (let j = i + 1; j < shown.length; j++) if (over(shown[i], shown[j])) bad.push(`overlap ${shown[i].id || shown[i].className} / ${shown[j].id || shown[j].className}`);
      return bad;
    },
  };
}
