import { element } from '../../directory-controls.js';
import { threshold } from './sale.js';

export function receipt(parent, words, book, frame, index) {
  const { t, curator, name } = words;
  const box = element('div', parent, null, 'kc-sale-receipt');
  element('strong', box, words.round(index));
  for (const [column, lot] of frame.lots.entries()) {
    const line = element('div', box, null, 'kc-hammer');
    element('strong', line, name(book, lot.id));
    const result = curator(book, lot.winner) + (lot.price ? ' / ' + lot.price : '');
    element('span', line, result + (lot.tied ? t(' / 동가 우선', ' / Tie priority') : ''));
    const viewer = words.seat ?? 0;
    if (viewer < 0) continue;
    const floor = threshold(frame, column, viewer);
    element('small', line, frame.bids.map((row, seat) => curator(book, seat) + ' ' + row[column]).join(' / '));
    element('small', line, t('상대 입찰 기준 내 최소 낙찰가 ', 'Least winning bid against these rivals ') + floor);
    if (lot.winner === viewer) {
      const extra = lot.price - floor;
      if (extra > 0) element('small', line, t('같은 결과로 아낄 수 있던 예산 ', 'Possible saving on this lot ') + extra);
    }
  }
  element('small', box, t('회차 종료 예산 ', 'Closing budgets ') + frame.balances.map((n, i) => curator(book, i) + ' ' + n).join(' / '));
}

export function ledger(parent, words, state) {
  const { t } = words;
  if (!state.history.length) return;
  const panel = element('details', parent, null, 'kc-sale-ledger');
  element('summary', panel, t('지난 입찰과 최소 낙찰가', 'Bid history and winning thresholds'));
  element('p', panel, t('다른 작품의 입찰액과 예산 제약을 빼고 작품 하나씩 비교합니다.',
    'Thresholds consider one lot at a time, ignoring other bids and budget constraints.'));
  state.history.forEach((frame, index) => receipt(panel, words, state.book, frame, index));
}

export function catalogueList(parent, words, state) {
  const { t } = words;
  const panel = element('details', parent, null, 'kc-sale-list');
  element('summary', panel, t('전체 출품 목록', 'Full catalogue'));
  for (const lot of state.book.lots) {
    const round = Math.floor(lot.id / 3);
    if (lot.id % 3 === 0) element('strong', panel, words.round(round));
    const block = element('div', panel);
    element('span', block, words.name(state.book, lot.id));
    const sale = state.history[round]?.lots[lot.id % 3];
    element('small', block, t('작품점 ', 'Value ') + lot.value + t(' / 시작가 ', ' / Reserve ') + lot.reserve +
      (sale ? ' / ' + words.curator(state.book, sale.winner) : ''));
  }
}
