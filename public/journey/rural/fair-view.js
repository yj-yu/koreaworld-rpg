import { fairBoard } from './fair-board.js';
import { iso } from './daily.js';
import { km, won } from './view.js';
import { route } from './places.js';

const pageSize = 5;

export function showFairs(ui, root, t, state, env, choice, choose) {
  const { line, row, button, add } = ui;
  const rows = fairBoard(state, env, choice);
  line(root, t('산지 또는 도착항에서 직선 90 km 이내와 기존 거래처입니다.'));
  line(root, t('같은 산지의 오일장 거리 보상은 하루 한 번만 받아요.'));
  const input = add(root, 'input', undefined,
    'font:inherit;box-sizing:border-box;width:100%;min-height:42px;padding:6px;border-radius:8px');
  input.type = 'search';
  input.placeholder = t('시장 이름 검색');
  input.setAttribute('aria-label', input.placeholder);
  const options = row(root);
  const list = add(root, 'div');
  let page = 0, open = false, nearest = false;
  const today = button(options, t('장 열림'), () => { open = !open; reset(); });
  const order = button(options, t('가까운 순'), () => { nearest = !nearest; reset(); });
  function reset() { page = 0; draw(); }
  input.oninput = reset;

  function draw() {
    today.setAttribute('aria-pressed', String(open));
    order.setAttribute('aria-pressed', String(nearest));
    today.style.fontWeight = open ? 'bold' : 'normal';
    order.style.fontWeight = nearest ? 'bold' : 'normal';
    const normalize = s => s.toLowerCase().replace(/\s+/g, '');
    const query = normalize(input.value);
    const matches = rows.filter(({ stop, status }) => (!open || status === 'open') &&
      (!query || [stop.name, t(stop.name), stop.sido || ''].some(name => normalize(name).includes(query))));
    if (nearest) matches.sort((a, b) => a.bill.metres - b.bill.metres);
    list.replaceChildren();
    const pages = Math.ceil(matches.length / pageSize);
    if (!pages) {
      line(list, t('조건에 맞는 장터가 없어요.')).setAttribute('role', 'status');
      return;
    }
    const controls = row(list);
    button(controls, t('이전'), () => { page--; draw(); }, false, !page);
    line(controls, (page + 1) + ' / ' + pages).setAttribute('aria-live', 'polite');
    button(controls, t('다음'), () => { page++; draw(); }, false, page + 1 === pages);
    for (const item of matches.slice(page * pageSize, (page + 1) * pageSize)) {
      const { stop, channel, bill, status, selectable } = item;
      const card = ui.box(list, t(stop.name) + ' / ' + km(bill.metres));
      if (stop.approximate) line(card, t('읍면동 대표점 기준 가상 집하장'));
      const stops = route(choice.region, channel);
      if (stops.length > 1) line(card, stops.slice(0, -1).map(p => t(p.name)).join(' → '));
      line(card, t(bill.open ? '장 열림' : '다음 장날') + ' ' + iso(bill.settlement) +
        ' / ' + bill.start + ':00 ~ ' + bill.end + ':00');
      if (status === 'late') line(card, t('납품 기한') + ' ' + iso(bill.due) + ' / ' + t('기한 안에 거래할 수 없어요.'));
      else if (!selectable) line(card, t('운반 수단이나 남은 물량을 확인해 주세요.'));
      else line(card, won(bill.sale) + ' / +' + bill.points + ' P');
      const active = choice.channel === channel;
      button(row(card), t(active ? '선택한 장터' : '판매처로 선택'), () => choose(channel),
        !active && selectable, active || !selectable);
    }
  }
  draw();
}
