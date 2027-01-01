import { button, element, select } from '../../directory-controls.js';
import { medal, play, check, receipt } from './puzzle.js';
import { intervals } from './revision.js';
import { breakdown, preview } from './hang.js';

export function facts(parent, words, solution) {
  const { t, round, curator, total, balance } = words;
  const { puzzle, baseline } = solution;
  const { original, state, turn } = puzzle;
  const { book, bids } = original;
  const info = element('div', parent, null, 'kc-sale-header');
  element('strong', info, t(...book.rules.title) + ' / ' + round(turn));
  element('span', info, t(...book.rules.brief));
  element('span', info, balance(state.accounts[0].balance));
  const records = element('details', parent, null, 'kc-puzzle-record');
  element('summary', records, t('기존 순위와 봉투 확인', 'Original standings and envelopes'));
  for (const row of baseline.auto) {
    element('strong', records, '#' + row.rank + ' ' + curator(book, row.seat) + ' / ' +
      total(row.total) + ' / ' + balance(row.balance));
    preview(element('div', records, null, 'kc-auction-line'), words, book, row.ids);
  }
  for (const [index, row] of bids.entries()) {
    const entry = element('div', records, null, 'kc-hammer');
    element('strong', entry, round(index) + (turn === index ? t(' / 수정 가능', ' / Editable') : ''));
    for (const [seat, offer] of original.state.history[index].bids.entries()) {
      element('small', entry, curator(book, seat) + ' / ' + offer.join(' / '));
    }
    for (const lot of original.state.history[index].lots) {
      element('small', entry, words.name(book, lot.id) + ' → ' + curator(book, lot.winner) + ' ' + lot.price);
    }
    if (index > turn) element('small', entry, t('필요 예산 ', 'Budget required ') + row.reduce((x, y) => x + y, 0));
  }
}

export function envelope(parent, words, solution, choose) {
  const { t, tile, name, curator } = words;
  const { state, moves, original, turn } = solution.puzzle;
  const { book } = original;
  const board = element('div', parent, null, 'kc-auction-lots kc-puzzle-offers');
  const cards = intervals(state).map(({ lot, opponent, rivalBid }, column) => {
    const card = element('div', board);
    tile(card, book, lot.id);
    element('small', card, t('원래 입찰 ', 'Original bid ') + original.bids[turn][column]);
    element('small', card, t('최고 상대 ', 'Best rival ') + curator(book, opponent) + ' ' + rivalBid);
    const choices = moves.filter(move => move.column === column);
    if (!choices.length) {
      element('small', card, t('바꿀 수 있는 금액이 없습니다.', 'No legal change here.'));
      return null;
    }
    const amount = select(card, choices.map(move => [move.amount, move.amount ? String(move.amount) : t('포기', 'Pass')]));
    amount.setAttribute('aria-label', name(book, lot.id) + t(' 수정 금액', ' revised offer'));
    const send = button(card, t('이 금액으로 도전', 'Try this bid'), () => choose(column, Number(amount.value)));
    send.setAttribute('aria-label', name(book, lot.id) + ' / ' + send.textContent);
    return amount;
  });
  return ({ column, amount }) => {
    cards[column].value = amount;
    cards.forEach((key, i) => key?.parentElement.classList.toggle('kc-puzzle-picked', column === i));
  };
}

function reaction(parent, words, solution, entry) {
  const { t, curator, round, name } = words;
  const { original, turn } = solution.puzzle;
  const { book } = original;
  const { change, item } = entry;
  const label = lot => curator(book, lot.winner) + ' ' + lot.price;
  element('p', parent, name(book, item.id) + ' / ' + label(item.was) + ' → ' + label(item.now));
  if (!change.reactions) {
    element('p', parent, t('이후 상대 입찰은 그대로입니다.', 'Neither rival changed later bids.'));
    return;
  }
  const panel = element('details', parent);
  element('summary', panel, t('상대가 대응한 회차 ', 'Rivals responded in rounds: ') + change.reactions);
  for (const row of change.turns.slice(turn + 1)) {
    if (!row.changed.slice(1).some(Boolean)) continue;
    const line = element('div', panel, null, 'kc-hammer');
    element('strong', line, round(row.round));
    row.changed.forEach((changed, seat) => {
      if (!changed || !seat) return;
      element('small', line, curator(book, seat) + ' / ' + row.base.bids[seat].join(' ') +
        ' → ' + row.frame.bids[seat].join(' '));
    });
    for (const lot of row.lots) {
      if (!lot.owner && !lot.paid) continue;
      element('small', line, name(book, lot.id) + ' / ' + label(lot.was) + ' → ' + label(lot.now));
    }
  }
}

export function outcome(parent, words, solution, entry) {
  const { t, round, total, balance, curator } = words;
  const { book } = solution.puzzle.original;
  const { trial, result } = entry;
  parent.replaceChildren();
  const headline = element('output', parent);
  if (entry.paused) {
    headline.textContent = round(trial.state.round) + t('에서 예산 부족 ', ' shortfall ') + trial.short;
    const row = trial.bids[trial.state.round];
    element('p', parent, balance(trial.state.accounts[0].balance) + ' / ' +
      t('고정 입찰 ', 'Locked bids ') + row.join(' + '));
    reaction(parent, words, solution, entry);
    return;
  }
  const stars = medal(solution, entry);
  headline.textContent = entry.win ? '★'.repeat(stars) + '☆'.repeat(3 - stars) +
    t(' 역전 성공', ' Comeback') : result.margin === 0 ?
    t('점수 동률입니다. 단독 선두를 노려 보세요.', 'Tied on points. Aim for a clear lead.') :
    t('아직 뒤지고 있습니다.', 'Still behind.');
  element('p', parent, t('선두 상대와의 점수 차 ', 'Margin against the best rival ') + result.margin +
    ' / ' + balance(result.player.balance));
  reaction(parent, words, solution, entry);
  const details = element('details', parent);
  element('summary', details, t('재배치한 전시와 채점표', 'Rearranged displays and scores'));
  for (const row of result.auto) {
    element('strong', details, '#' + row.rank + ' ' + curator(book, row.seat) + ' / ' + total(row.total));
    preview(element('div', details, null, 'kc-auction-line'), words, book, row.ids);
    breakdown(element('div', details, null, 'kc-sale-header'), words, row.score);
  }
}

function exchange(parent, words, solution) {
  const { t, name, balance } = words;
  const { book } = solution.puzzle.original;
  const panel = element('details', parent, null, 'kc-shipping kc-answer-exchange');
  element('summary', panel, t('해법 교환과 비교', 'Share and compare solutions'));
  const mine = element('textarea', panel);
  mine.readOnly = true;
  mine.setAttribute('aria-label', t('내 최고 해법', 'My best solution'));
  const theirs = element('textarea', panel);
  theirs.maxLength = 114;
  theirs.setAttribute('aria-label', t('받은 역전 해법', 'Incoming solution'));
  const status = element('output', panel);
  let best;
  button(panel, t('두 수 비교', 'Compare decisions'), () => {
    const other = check(solution, theirs.value.trim());
    if (!other || !best) {
      status.textContent = t('같은 문제의 성공 코드가 필요합니다.', 'Enter a winning receipt for this puzzle.');
      return;
    }
    const label = entry => name(book, solution.puzzle.turn * 3 + entry.move.column) + ' / ' +
      entry.move.amount + t(' / 점수 차 ', ' / Margin ') + entry.result.margin + ' / ' + balance(entry.result.player.balance);
    status.replaceChildren();
    element('p', status, t('내 수 ', 'Mine ') + label(best));
    element('p', status, t('받은 수 ', 'Theirs ') + label(other));
  });
  return entry => {
    best = entry;
    panel.hidden = !entry;
    mine.value = receipt(solution, entry) ?? '';
    status.textContent = '';
  };
}

export function board(parent, words, solution, book, update) {
  const { t, name } = words;
  const { puzzle } = solution;
  const game = play(solution);
  facts(parent, words, solution);
  const focus = envelope(parent, words, solution, choose);
  const tools = element('div', parent, null, 'kc-tools');
  const hint = element('output', parent);
  const result = element('div', parent, null, 'kc-puzzle-result');
  const records = element('details', parent);
  const count = element('summary', records);
  const history = element('div', records, null, 'kc-scan-results');
  const sync = exchange(parent, words, solution);
  const prior = book.verify(solution);
  let best = prior;
  const replay = button(tools, t('최고 기록 재현', 'Replay personal best'), () => choose(best.move.column, best.move.amount));
  button(tools, t('단계별 힌트', 'Progressive hint'), () => {
    const next = game.reveal();
    hint.textContent = name(puzzle.original.book, puzzle.turn * 3 + next.column);
    if (next.direction) hint.textContent += next.direction > 0 ? t(' / 더 높게', ' / Higher') : t(' / 더 낮게', ' / Lower');
    if (next.amount !== undefined) hint.textContent += ' / ' + next.amount;
  });
  button(tools, t('시도 목록 비우기', 'Clear attempts'), () => {
    game.reset();
    hint.textContent = '';
    result.replaceChildren();
    history.replaceChildren();
    records.hidden = true;
  });
  function show() {
    focus(game.current.move);
    outcome(result, words, solution, game.current);
    result.scrollIntoView({ block: 'nearest' });
  }
  function choose(column, amount) {
    if (!game.choose(column, amount)) return;
    if (game.current.win) {
      if (book.remember(solution, game.current)) update();
      best = book.verify(solution) ?? game.best;
      replay.disabled = false;
      sync(best);
    }
    show();
    records.hidden = false;
    count.textContent = t('서로 다른 시도 ', 'Distinct attempts ') + game.history.length + ' / ' + puzzle.moves.length;
    history.replaceChildren();
    game.history.forEach((entry, index) => {
      const label = entry.paused ? t('예산 부족', 'Shortfall') : t('점수 차 ', 'Margin ') + entry.result.margin;
      button(history, entry.move.row.join(' / ') + ' → ' + label, () => {
        game.recall(index);
        show();
      });
    });
  }
  records.hidden = true;
  replay.disabled = !best;
  sync(best);
  update();
}
