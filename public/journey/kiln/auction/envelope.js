import { element, button, select } from '../../directory-controls.js';
import { capacity, rounds } from './catalogue.js';
import { offering, priority, valid } from './sale.js';
import { plan } from './curators.js';
import { receipt, catalogueList, ledger } from './ledger.js';

export function accounts(parent, words, state) {
  const { t, balance, curator, traits } = words;
  const list = element('div', parent, null, 'kc-seller-list');
  state.accounts.forEach((account, seat) => {
    const line = element('details', list);
    const name = curator(state.book, seat);
    element('summary', line, name + ' / ' + balance(account.balance) +
      t(' / 소장 ', ' / Held ') + account.stock.length);
    const role = words.role ? words.role(seat) : state.book.rules.curators[seat - 1];
    if (role) element('p', line, traits[role]);
    for (const id of account.stock) element('div', line, words.name(state.book, id));
    if (!account.stock.length) element('small', line, t('아직 소장품이 없습니다.', 'No acquisitions yet.'));
  });
}

export function envelope(root, words, state, submit) {
  const { t, curator, tile } = words;
  const { book, round, history } = state;
  const seat = words.seat ?? 0;
  const account = state.accounts[seat];
  const left = Math.max(0, capacity - account.stock.length);
  const lots = offering(state);
  const header = element('div', root, null, 'kc-sale-header');
  element('strong', header, words.round(round) + ' / ' + rounds + '   ' + words.balance(account.balance));
  element('small', header, words.pricing(book));
  const tiles = element('div', root, null, 'kc-auction-lots');
  const controls = lots.map((lot, column) => {
    const block = element('div', tiles);
    tile(block, book, lot.id);
    element('strong', block, t('시작가 ', 'Reserve ') + lot.reserve);
    const bids = [[0, t('포기', 'Pass')]];
    for (let i = lot.reserve; i <= account.balance; i++) bids.push([i, String(i)]);
    const control = select(block, bids);
    control.className = 'kc-bid';
    control.setAttribute('aria-label', words.name(book, lot.id) + t(' 입찰액', ' bid'));
    control.disabled = bids.length === 1;
    const first = priority(state, column);
    const sequence = [0, 1, 2].map(i => curator(book, (i + first) % 3));
    element('small', block, t('동가 우선 ', 'Tie order ') + sequence.join(' → '));
    return control;
  });
  const info = element('output', root, null, 'kc-sale-budget');
  const hint = element('small', root);
  const confirm = button(root, '', () => {
    const values = read();
    if (!confirm.isConnected || !valid(state, seat, values)) return;
    confirm.disabled = true;
    submit(values);
  });
  confirm.className = 'kc-open-bids';
  const tools = element('div', root, null, 'kc-tools');
  button(tools, t('입찰 비우기', 'Clear bids'), () => set([0, 0, 0]));
  if (!words.manual) {
    button(tools, t('짝 수집 전략 채우기', 'Suggest matching bids'), () => set(plan(state, seat, 'match')));
    button(tools, t('아끼는 전략 채우기', 'Suggest saving bids'), () => set(plan(state, seat, 'saver')));
    element('small', root, t('추천은 내 소장품과 공개 목록만 봅니다. 금액을 바꾼 뒤 확정할 수 있습니다.',
      'Suggestions use only your collection and the public catalogue. Edit the amounts before confirming.'));
  }
  function read() { return controls.map(control => Number(control.value)); }
  function set(bids) {
    controls.forEach((control, i) => { control.value = bids[i]; });
    refresh();
  }
  function refresh() {
    const bids = read();
    const total = bids.reduce((a, b) => a + b, 0);
    const rest = account.balance - total;
    const missing = Math.max(0, left - bids.filter(Boolean).length);
    const legal = valid(state, seat, bids);
    confirm.disabled = !legal;
    confirm.textContent = total ? t('이 금액으로 입찰 확정', 'Submit these bids') :
      t('세 점 모두 포기하고 진행', 'Pass on all three');
    info.textContent = t('입찰 합계 ', 'Bids placed ') + total + ' / ' + account.balance +
      (legal ? t(' / 최소 잔액 ', ' / Minimum left ') + rest : t(' / 예산 초과 ', ' / Over by ') + -rest);
    info.classList.toggle('kc-over', !legal);
    const future = book.lots.slice((round + 1) * 3).map(lot => lot.reserve).sort((a, b) => a - b);
    const needed = future.slice(0, missing).reduce((sum, n) => sum + n, 0);
    if (!legal) hint.textContent = t('입찰액을 줄이세요.', 'Lower your bids.');
    else if (missing > future.length) hint.textContent = t('지금 선택으로는 다섯 칸을 채울 수 없습니다.',
      'These bids cannot fill five positions.');
    else if (missing && rest < needed) hint.textContent = t('잔액이 최소라면 나머지 칸을 채우기 어렵습니다.',
      'With the minimum balance, you cannot fill the remaining places.');
    else hint.textContent = t('남은 전시 칸 ', 'Places still to fill ') + left;
  }
  controls.forEach(control => { control.onchange = refresh; });
  refresh();
  if (history.length) receipt(root, words, book, history.at(-1), round - 1);
  accounts(root, words, state);
  catalogueList(root, words, state);
  ledger(root, words, state);
}
