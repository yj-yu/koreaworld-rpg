import { element, button, select } from '../../directory-controls.js';
import { maxCargo, clock } from './district.js';

export function loading(root, t, redraw) {
  const section = element('div', root, null, 'kc-cargo-load');
  element('strong', section, t('아래부터 하나씩 싣기', 'Pack from the bottom up'));
  element('small', section, t('최대 세 개까지 싣고 맨 위 그릇부터 건넵니다. 주문에 쓸 그릇도 팔 수 있으니 수량을 확인하세요.',
    'Carry up to three. Trade the top piece first. Check the quantities you still need for village orders.'));
  let desk, terms, stock;
  const keys = element('div', section, null, 'kc-tools');
  const push = [0, 1, 2].map(i => button(keys, '', () => {
    if (desk.edit(desk.cargo.concat(i))) redraw();
  }));
  const layers = element('div', section, null, 'kc-rack');
  const edits = element('div', section, null, 'kc-tools');
  const pop = button(edits, t('맨 위 내리기', 'Unload top'), () => {
    if (desk.edit(desk.cargo.slice(0, -1))) redraw();
  });
  const flip = button(edits, t('순서 뒤집기', 'Reverse load'), () => {
    if (desk.edit(desk.cargo.reverse())) redraw();
  });
  const clear = button(edits, t('짐 비우기', 'Unload all'), () => {
    if (desk.edit([])) redraw();
  });
  const goals = select(section, [
    ['early', t('가장 이른 귀환', 'Earliest return')], ['coins', t('엽전 우선', 'Most coins')],
    ['wood', t('장작 우선', 'Most wood')], ['clay', t('찰흙 우선', 'Most clay')],
    ['water', t('물 우선', 'Most water')],
  ]);
  goals.setAttribute('aria-label', t('추천 기준', 'Route preference'));
  goals.onchange = () => {
    desk.setGoal(goals.value);
    redraw();
  };
  const list = element('details', section, null, 'kc-load-list');
  element('summary', list, t('귀환 가능한 짐 조합', 'Loads with a route home'));
  const message = element('small', list);
  const catalog = select(list, [['', t('짐 조합', 'Load options')]]);
  const reward = element('output', list);
  const take = button(list, t('이 순서로 싣기', 'Pack this load'), () => {
    const choice = stock[Number(catalog.value)];
    if (choice && !desk.path && desk.edit(choice.rack)) {
      list.open = false;
      redraw();
    }
  });
  function details() {
    const selected = stock[Number(catalog.value)];
    reward.textContent = selected ? terms.goods(selected.gains) + ' / ' + clock(selected.time) +
      t(' / 거래 조합 ', ' / Trade sets ') + selected.count : '';
  }
  catalog.onchange = details;
  function enumerate() {
    if (!list.open || !desk) return;
    stock = desk.sample();
    message.textContent = stock.length ? t('아래부터 나열했습니다. 추천 경로를 따라갈 때의 결과입니다.',
      'Bottom first. Outcomes assume the suggested route.') :
      t('거래할 완성품이 없거나 남은 장터와 맞지 않습니다.', 'No finished pieces match the remaining stalls.');
    catalog.replaceChildren();
    take.hidden = catalog.hidden = !stock.length;
    take.disabled = !!desk.path;
    stock.forEach((entry, i) => {
      const stack = entry.rack.map(n => 'ABC'[n]).join(' → ');
      element('option', catalog, stack + ' / ' + clock(entry.time)).value = i;
    });
    details();
  }
  list.ontoggle = enumerate;
  return (office, words) => {
    desk = office;
    terms = words;
    const cargo = desk.cargo;
    const locked = !!desk.path;
    goals.value = desk.goal;
    push.forEach((key, i) => {
      const left = desk.map.stock[i] - cargo.filter(n => n === i).length;
      key.textContent = terms.item(i) + ' ×' + left;
      key.disabled = locked || left < 1 || cargo.length >= maxCargo;
    });
    pop.disabled = clear.disabled = locked || !cargo.length;
    flip.disabled = locked || cargo.length < 2 || cargo[0] === cargo.at(-1);
    layers.replaceChildren();
    cargo.slice().reverse().forEach((n, i) => {
      const label = (i === 0 ? t('맨 위 ', 'Top ') : '') + terms.item(n);
      element('div', layers, label, 'kc-box-' + n);
    });
    if (!cargo.length) element('small', layers, t('완성품을 먼저 실어 주세요.', 'Load a finished piece first.'));
    enumerate();
  };
}
