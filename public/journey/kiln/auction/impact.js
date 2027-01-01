import { element, button, select } from '../../directory-controls.js';
import { preview, breakdown } from './hang.js';
import { differences, same } from './revision.js';

const signed = n => n > 0 ? '+' + n : String(n);

export function impact(parent, words, original, jump) {
  const { t, curator, round, name } = words;
  const { book } = original;
  const box = element('details', parent, null, 'kc-sale-impact');
  element('summary', box, t('바뀐 낙찰과 상대의 반응', 'Changed sales and rival reactions'));
  const summary = element('div', box, null, 'kc-sale-header');
  const mode = select(box, [
    ['all', t('진행한 회차 전체', 'All played rounds')],
    ['changed', t('낙찰자나 가격이 달라진 회차', 'Changed buyer or price')],
    ['reaction', t('상대가 입찰을 바꾼 회차', 'Rivals changed bids')],
  ]);
  const list = element('div', box, null, 'kc-impact-turns');
  let diff;
  function render() {
    if (!box.open || !diff) return;
    summary.replaceChildren();
    list.replaceChildren();
    element('strong', summary, t('내 입찰 수정 ', 'My revised rounds ') + diff.edited +
      t(' / 상대 반응 ', ' / Rival responses ') + diff.reactions);
    element('span', summary, t('낙찰자 변경 ', 'New buyers ') + diff.changes +
      t(' / 새 소장품 ', ' / Acquired ') + diff.gained.length +
      t(' / 놓친 작품 ', ' / Lost ') + diff.lost.length);
    for (const turn of diff.turns) {
      const { base, frame } = turn;
      const changed = turn.lots.filter(lot => lot.owner || lot.paid);
      if (mode.value === 'changed' && !changed.length) continue;
      if (mode.value === 'reaction' && !turn.changed.slice(1).some(Boolean)) continue;
      const card = element('div', list, null, 'kc-hammer');
      button(card, round(turn.round) + t(' 수정', ' edit'), () => jump(turn.round));
      for (const [seat, bids] of frame.bids.entries()) {
        const was = base.bids[seat];
        const balance = signed(turn.money[seat]);
        const text = curator(book, seat) + ' / ' + (same(was, bids) ? '' : was.join(' ') + ' → ') +
          bids.join(' ') + t(' / 잔액 차이 ', ' / Balance delta ') + balance;
        element('small', card, text, turn.changed[seat] ? 'kc-bid-change' : '');
      }
      for (const { id, was, now } of changed) {
        const label = lot => curator(book, lot.winner) + ' ' + lot.price;
        element('span', card, name(book, id));
        element('small', card, label(was) + ' → ' + label(now));
      }
      if (!changed.length) element('small', card, t('낙찰자와 결제액은 같습니다.', 'Same buyers and prices.'));
    }
    if (!list.childElementCount) element('p', list, t('해당하는 회차가 없습니다.', 'No rounds match this filter.'));
  }
  mode.onchange = render;
  box.ontoggle = render;
  return branch => {
    diff = differences(original, branch);
    render();
  };
}

export function comparisons(parent, words, original) {
  const { book, result } = original;
  const { t, total, balance } = words;
  const block = element('div', parent, null, 'kc-branch-score');
  const status = element('output', block);
  const info = element('div', block, null, 'kc-sale-header');
  const exhibit = element('details', block, null, 'kc-exhibit-diff');
  element('summary', exhibit, t('진열과 순위 대조', 'Compare displays and ranks'));
  const view = select(exhibit, result.rows.slice().sort((a, b) => a.seat - b.seat)
    .map(row => [row.seat, words.curator(book, row.seat)]));
  const scenes = element('div', exhibit);
  let stats;
  function draw() {
    if (!stats || !exhibit.open) return;
    const seat = view.selectedIndex;
    const prior = result.rows.find(row => row.seat === seat);
    const actual = stats.auto.find(row => row.seat === seat);
    scenes.replaceChildren();
    function show(label, row) {
      const card = element('div', scenes, null, 'kc-branch-exhibit');
      element('strong', card, label + ' / #' + row.rank + ' / ' + balance(row.balance));
      const grid = element('div', card, null, 'kc-auction-line');
      preview(grid, words, book, row.ids);
      breakdown(element('div', card, null, 'kc-sale-header'), words, row.score);
    }
    show(t('실제 경매', 'Recorded auction'), prior);
    if (seat === 0) show(t('기존 순서 유지', 'Keep original order'), stats.preserved);
    show(t('새 소장품으로 최고점 진열', 'Best layout with new holdings'), actual);
  }
  view.onchange = draw;
  exhibit.ontoggle = draw;
  function clear(text) {
    stats = null;
    scenes.replaceChildren();
    status.textContent = text;
    info.hidden = exhibit.hidden = true;
  }
  function finish(outcome) {
    stats = outcome;
    const { player, preserved } = outcome;
    status.textContent = '#' + player.rank + ' / ' + total(player.total) + ' (' +
      signed(player.total - result.player.total) + ') / ' + balance(player.balance);
    info.hidden = exhibit.hidden = false;
    info.replaceChildren();
    element('small', info, t('실제 결과 ', 'Recorded result ') + '#' + result.player.rank + ' / ' +
      total(result.player.total) + ' / ' + balance(result.player.balance));
    element('span', info, t('기존 순서 점수 ', 'Original order score ') + preserved.total +
      t(' / 재배치 증가 ', ' / Rearrangement gain ') + signed(player.total - preserved.total));
    element('small', info, t('남은 작품은 원래 순서를 유지하고 빈자리는 낙찰 순서로 채웠습니다. 상단은 최적 배열 기준입니다.',
      'Surviving works retain their order. New works fill gaps by sale order. The headline uses an optimal display.'));
    draw();
  }
  return { clear, finish };
}
