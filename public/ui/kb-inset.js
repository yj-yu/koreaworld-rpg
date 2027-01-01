// 32차: 화상 키보드. 창 안 입력 칸에 포커스한 채 보이는 칸(visualViewport)이 줄면 키보드가 뜬 것으로 보고
// body.kb-open과 --kb(레이아웃 칸 아래가 가려진 높이)를 둔다. iOS Safari는 레이아웃 칸을 그대로 두고 보이는 칸만 줄이고,
// 안드로이드는 레이아웃 칸까지 줄인다. 둘 다 포커스 때 높이와 비교해 90 px 넘게 줄면 연 것으로 본다.
const WIN = '#npc-drawer,#sw-srch,#bigmap,#ui-menu,#quest-modal,#phone-root';
let h0 = 0, field = null, raf = 0;
const typing = e => e?.matches?.('input:not([type=button]):not([type=checkbox]):not([type=radio]):not([type=range]),textarea,[contenteditable=true]') && e.closest(WIN);

function update() {
  raf = 0;
  const vv = globalThis.visualViewport, b = document.body, root = document.documentElement;
  if (!b) return;
  const vh = vv ? vv.height : innerHeight, top = vv ? vv.offsetTop : 0;
  const open = !!field && h0 - vh > 90;
  const inset = open ? Math.max(0, Math.round(innerHeight - vh - top)) : 0;
  root.style.setProperty('--kb', inset + 'px');
  if (b.classList.contains('kb-open') !== open) b.classList.toggle('kb-open', open);
  if (open) requestAnimationFrame(() => {
    // 판 배치가 바뀐 뒤 칸이 여전히 보이는 칸 밖이면 가장 가까운 자리로 끌어온다
    const r = field?.getBoundingClientRect();
    if (r && (r.bottom > top + vh || r.top < top)) field.scrollIntoView({ block: 'nearest' });
  });
}
const later = () => { if (!raf) raf = requestAnimationFrame(update); };

export function watchKeyboard() {
  if (globalThis.__kbInset || typeof document?.addEventListener !== 'function') return;
  globalThis.__kbInset = update;
  document.addEventListener('focusin', e => {
    if (!typing(e.target)) return;
    if (!field || !h0) h0 = Math.max(innerHeight, globalThis.visualViewport?.height || 0);
    field = e.target; later();
  });
  document.addEventListener('focusout', () => setTimeout(() => { if (!typing(document.activeElement)) { field = null; later(); } }, 0));
  globalThis.visualViewport?.addEventListener('resize', later);
  globalThis.visualViewport?.addEventListener('scroll', later);
  globalThis.addEventListener?.('resize', later);
  globalThis.addEventListener?.('orientationchange', () => { h0 = 0; later(); }); // 돌린 뒤에는 다음 포커스 때 다시 잰다
}
