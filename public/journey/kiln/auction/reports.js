import { element, button, select } from '../../directory-controls.js';
import { accountReport, rivalry, awards } from './audit.js';
import { preview, breakdown } from './hang.js';

export function accountsView(parent, words, state) {
  const { t, curator } = words;
  const panel = element('details', parent, null, 'kc-table-audit');
  element('summary', panel, t('참가자별 예산 장부', 'Budgets by bidder'));
  const picker = select(panel, state.accounts.map((_, i) => [i, curator(state.book, i)]));
  picker.setAttribute('aria-label', t('장부를 볼 참가자', 'Select a bidder'));
  element('small', panel, t('최소 낙찰가는 한 작품의 입찰만 바꾼 경우입니다. 다른 입찰을 유지할 수 없으면 예산 부족으로 표시합니다.',
    'Thresholds assume only this bid changes. A budget warning means the remaining bids would no longer fit.'));
  const box = element('div', panel);
  function draw() {
    box.replaceChildren();
    const report = accountReport(state, picker.selectedIndex);
    const banner = element('div', box, null, 'kc-sale-header');
    element('strong', banner, t('입찰 수 ', 'Bids ') + report.offers + t(' / 낙찰 수 ', ' / Won ') + report.bought);
    element('small', banner, t('지출 ', 'Spent ') + report.spent + ' / ' + words.balance(report.balance));
    element('small', banner, t('동가로 놓친 작품 ', 'Lost ties ') + report.missedTies);
    for (const entry of report.entries) {
      const line = element('details', box);
      element('summary', line, words.round(entry.round) + ' / ' + entry.before + ' → ' + entry.balance);
      for (const lot of entry.lots) {
        const block = element('div', line, null, 'kc-hammer');
        element('strong', block, words.name(state.book, lot.id));
        element('span', block, t('입찰 ', 'Bid ') + lot.bid + t(' / 결제 ', ' / Paid ') + lot.paid);
        element('small', block, t('최소 낙찰가 ', 'Winning threshold ') + lot.required);
        if (!lot.canWin) element('small', block, t('다른 입찰 유지 시 예산 부족', 'Over budget with other bids unchanged'));
        if (lot.tieLost) element('small', block, t('동가 우선순위로 패배', 'Lost the tie break'));
        if (lot.loss) element('small', block, t('낙찰까지 부족한 금액 ', 'Short by ') + lot.loss);
        if (lot.saving) element('small', block, t('절약 가능 금액 ', 'Possible saving ') + lot.saving);
      }
    }
  }
  picker.onchange = draw;
  panel.ontoggle = () => { if (panel.open) draw(); };
}

export function headToHead(parent, words, state) {
  const { t, curator } = words;
  const panel = element('details', parent, null, 'kc-table-contests');
  element('summary', panel, t('같은 작품에 도전한 두 사람', 'Head-to-head bids'));
  const pairs = [[0, 1], [1, 2], [2, 0]];
  const names = state.accounts.map((_, i) => curator(state.book, i));
  const picker = select(panel, pairs.map(([a, b], i) => [i, names[a] + ' / ' + names[b]]));
  const report = element('div', panel);
  function draw() {
    report.replaceChildren();
    const [a, b] = pairs[picker.selectedIndex];
    const { together, wins, outside } = rivalry(state, a, b);
    if (!together.length) {
      element('p', report, t('두 사람이 함께 입찰한 작품이 없습니다.', 'These bidders never bid on the same work.'));
      return;
    }
    element('strong', report, names[a] + ' ' + wins[0] + ' / ' + names[b] + ' ' + wins[1] +
      t(' / 제삼자 낙찰 ', ' / Third bidder wins ') + outside);
    for (const item of together) {
      const box = element('div', report, null, 'kc-hammer');
      element('strong', box, words.name(state.book, item.id));
      element('span', box, names[a] + ' ' + item.a + ' / ' + names[b] + ' ' + item.b);
      element('small', box, t('낙찰 ', 'Won by ') + names[item.winner] + t(' / 결제 ', ' / Paid ') + item.price);
    }
  }
  picker.onchange = draw;
  panel.ontoggle = () => { if (panel.open) draw(); };
}

export function finalReport(root, words, game) {
  const { t, person } = words;
  const { book } = game.state;
  const prizes = awards(game);
  const header = element('div', root, null, 'kc-sale-header');
  for (const [field, title] of [
    ['value', t('작품 가치상', 'Collection value')],
    ['theme', t('주제 해석상', 'Theme award')],
    ['coordination', t('배열 구성상', 'Arrangement award')],
  ]) {
    const winners = prizes[field];
    if (winners.length) element('span', header, title + ' / ' + winners.map(person).join(', '));
  }
  if (!header.childElementCount) element('span', header, t('이번 전시에는 수상작이 없습니다.', 'No awards for this exhibition.'));
  game.results.forEach((row, i) => {
    const panel = element('details', root, null, 'kc-sale-result');
    panel.open = i === 0;
    const card = prizes.cards[i];
    element('summary', panel, '#' + row.rank + ' ' + person(row.person) + ' / ' + words.total(row.total));
    const gallery = element('div', panel, null, 'kc-auction-line');
    preview(gallery, words, book, row.ids);
    breakdown(element('div', panel, null, 'kc-sale-header'), words, row.score);
    element('p', panel, words.balance(row.balance) + t(' / 전시작 구입비 ', ' / Display cost ') + card.cost);
    for (const item of row.score.details) {
      element('small', panel, words.name(book, item.id) + ' +' + (item.value + item.link + item.theme));
    }
    if (card.stored.length) {
      element('p', panel, t('미전시 구입비 ', 'Reserve collection cost ') + (card.spent - card.cost));
      card.stored.forEach(id => element('small', panel, words.name(book, id)));
    }
  });
  accountsView(root, words, game.state);
  headToHead(root, words, game.state);
}

export function seriesReport(root, room, wordsFor) {
  const games = room.games;
  const words = wordsFor(games.at(-1).match);
  const { t, person } = words;
  const standings = element('div', root, null, 'kc-table-standing');
  element('strong', standings, t('순회전 종합 순위', 'Tour standings'));
  for (const row of room.standings) {
    const card = element('div', standings, null, 'kc-sale-header');
    element('strong', card, '#' + row.rank + ' ' + person(row.person) + t(' / 승점 ', ' / League points ') + row.points);
    element('span', card, t('회별 순위 ', 'Placements ') + row.ranks.join(' → '));
    element('small', card, words.total(row.total) + ' / ' + words.balance(row.balance));
  }
  if (room.config.length === 3) {
    element('p', standings, t('각 전시에서 1위 2점, 2위 1점, 3위 0점입니다. 동순위는 같은 승점을 받습니다. 승점이 같으면 총 전시 점수, 총 잔여 예산 순으로 비교합니다.',
      'Each hall awards 2, 1 and 0 league points by rank, with equal points for ties. Total exhibit score and then total remaining budget break league ties.'));
  }
  const tabs = element('div', root, null, 'kc-tools');
  const body = element('div', root, null, 'kc-table-gallery');
  const keys = games.map((game, i) => button(tabs, t(...game.match.book.rules.title), () => draw(i)));
  function draw(index) {
    keys.forEach((key, i) => key.setAttribute('aria-pressed', String(i === index)));
    body.replaceChildren();
    finalReport(body, wordsFor(games[index].match), games[index]);
  }
  draw(games.length - 1);
}
