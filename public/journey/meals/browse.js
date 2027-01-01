import { button, element, select, tr } from '../directory-controls.js';
import { filter } from './menu.js';
import { amount, original } from './text.js';

const perPage = 5;

export function browse({ dialog, content, status, controls, panel, valid },rows,name) {
  const visible = () => valid() && !controls.hidden;
  const actions = element('div',content,null,'md-actions');
  const play = button(actions,tr('이 지역 예산 맞추기'),() => start(false));
  const kitchen = button(actions,tr('한 끼 가게 운영'),() => start(true));
  const form = element('div',content,null,'md-filters');
  const search = element('input',form,null,'md-search');
  search.type = 'search';
  search.placeholder = tr('업소명 또는 메뉴를 한글로 검색');
  search.setAttribute('aria-label',search.placeholder);
  search.maxLength = 60;
  const categories = [tr('한식'),tr('중식'),tr('일식'),tr('서양 음식'),tr('기타요식업'),tr('베이커리')];
  const kinds = categories.map((title,n) => [n,title]).filter(([n]) => rows.some(row => row.kind === n));
  const kind = select(form,[['',tr('모든 음식')],...kinds]);
  const amounts = [3000,5000,7000,10000,15000,20000].map(n => [n,amount(n)+' '+tr('이하')]);
  const max = select(form,[['',tr('가격 제한 없음')],...amounts]);
  const nav = element('div',content,null,'md-bar');
  const prev = button(nav,tr('이전'),() => { if (visible() && index > 0) { index--; draw(); } });
  const count = element('small',nav);
  count.setAttribute('role','status');
  const next = button(nav,tr('다음'),() => {
    if (visible() && (index+1)*perPage < found.length) { index++; draw(); }
  });
  const results = element('div',content,null,'meal-results');
  let index = 0, found = rows;
  function draw() {
    results.replaceChildren();
    const first = index*perPage;
    prev.disabled = !first;
    next.disabled = first+perPage >= found.length;
    count.textContent = found.length ? (first+1)+' ~ '+Math.min(first+perPage,found.length)+' / '+found.length :
      tr('검색 결과 없음');
    for (const row of found.slice(first,first+perPage)) {
      const item = element('article',results);
      original(item,'strong',row.dish);
      element('b',item,amount(row.price));
      original(item,'span',row.name);
      element('small',item,categories[row.kind]);
    }
  }
  const refine = () => {
    if (!visible()) return;
    index = 0;
    found = filter(rows,search.value,kind.value,max.value);
    draw();
    window.__i18n?.releaseDetached?.();
  };
  search.oninput = kind.onchange = max.onchange = refine;
  draw();

  async function start(service) {
    if (!visible() || play.disabled) return;
    const trigger = service ? kitchen : play;
    play.disabled = kitchen.disabled = true;
    const note = status.textContent;
    try {
      const render = service ?
        (await import(new URL('./kitchen/view.js',import.meta.url).href)).openKitchen :
        (await import(new URL('./round.js',import.meta.url).href)).renderRound;
      if (!visible()) return;
      const scroll = dialog.scrollTop;
      controls.hidden = true;
      status.textContent = name+' / '+(service ? tr('가상 식당입니다. 게임 돈은 쓰지 않습니다.') :
        tr('가격은 2026년 3분기 기록이며 게임 돈은 쓰지 않습니다.'));
      render(panel,rows,valid,() => {
        panel.replaceChildren();
        controls.hidden = false;
        status.textContent = note;
        dialog.scrollTop = scroll;
        trigger.focus({ preventScroll:true });
      });
      dialog.scrollTop = 0;
    } catch {
      if (!valid()) return;
      panel.replaceChildren();
      controls.hidden = false;
      status.textContent = service ? tr('주방을 불러오지 못했습니다. 다시 시도하세요.') : tr('예산 문제를 불러오지 못했습니다.');
    } finally {
      play.disabled = kitchen.disabled = false;
    }
  }
}
