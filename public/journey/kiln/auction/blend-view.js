import { button, element, select } from '../../directory-controls.js';
import { budget } from './circuit.js';
import { workshop } from './blend.js';
import { preview } from './hang.js';

const signed = n => (n > 0 ? '+' : '') + n;

function result(words, status, limit) {
  const { t } = words;
  const badge = status.complete ? '★'.repeat(status.stars) : t('미완주', 'Incomplete');
  const money = t('후원금 ', 'Sponsorship ') + status.spend + ' / ' + limit;
  const score = t('점수 차 합계 ', 'Combined lead ') + status.lead;
  const wins = t('역전 ', 'Comebacks ') + status.wins + ' / 3';
  const short = status.short ? t(' / 초과 ', ' / Over by ') + status.short : '';
  return [badge, money, wins, score].join(' / ') + short;
}

function describe(words, puzzle, entry) {
  const { t, name, round } = words;
  if (!entry) return t('후원 미정', 'No sponsorship yet');
  const id = puzzle.turn * 3 + entry.move.column;
  const title = name(puzzle.original.book, id);
  const amount = entry.move.amount || t('포기', 'Pass');
  const score = entry.paused ?
    round(entry.trial.state.round) + t('에서 예산 부족 ', ' shortfall ') + entry.trial.short :
    t('점수 차 ', 'Margin ') + signed(entry.result.margin);
  return [title, amount, score].join(' / ');
}

function exhibits(parent, words, puzzle, entry, letter) {
  if (!entry) return;
  const { t, total, balance } = words;
  const card = element('div', parent, null, 'kc-hammer');
  const { state } = entry.trial;
  const held = state.accounts[0];
  element('strong', card, letter + ' / ' + balance(held.balance));
  if (entry.paused) {
    element('small', card, t('중단 직전 소장품', 'Collection when paused'));
    preview(element('div', card, null, 'kc-auction-line'), words, state.book, held.stock);
    return;
  }
  const player = entry.result.player;
  element('span', card, '#' + player.rank + ' / ' + total(player.total));
  preview(element('div', card, null, 'kc-auction-line'), words, puzzle.original.book, player.ids);
}

function changes(parent, words, puzzle, difference) {
  const { t, curator, name, round } = words;
  const { book } = puzzle.original;
  const details = element('details', parent);
  element('summary', details, t('전시와 후속 입찰 비교', 'Compare displays and later bids'));
  details.ontoggle = () => {
    if (!details.open || details.childElementCount > 1) return;
    exhibits(details, words, puzzle, difference.left, 'A');
    exhibits(details, words, puzzle, difference.right, 'B');
    if (!difference.left || !difference.right) return;
    if (!difference.reactions.length) {
      element('p', details, t('함께 진행한 회차의 낙찰과 상대 입찰이 같습니다.',
        'Both plans have identical purchases and rival bids through their common rounds.'));
    }
    const label = lot => curator(book, lot.winner) + ' ' + lot.price;
    for (const row of difference.reactions) {
      const block = element('div', details, null, 'kc-hammer');
      element('strong', block, round(row.round));
      for (const { seat, from, to } of row.bidders) {
        element('small', block, curator(book, seat) + ' / ' + from.join(' ') + ' → ' + to.join(' '));
      }
      for (const lot of row.lots) {
        element('small', block, name(book, lot.id) + ' / ' + label(lot.from) + ' → ' + label(lot.to));
      }
    }
  };
}

function galleries(parent, words, series, lab, draw) {
  const { t } = words;
  const rows = element('div', parent, null, 'kc-blend-rows');
  const keys = lab.differences.map(diff => {
    const { i, left, right, equal } = diff;
    const { puzzle } = series.solutions[i];
    const card = element('div', rows, null, 'kc-hammer');
    element('strong', card, (i + 1) + '. ' + t(...puzzle.original.book.rules.title));
    element('span', card, 'A / ' + describe(words, puzzle, left));
    if (equal) {
      element('small', card, t('두 안이 같습니다.', 'Both plans agree.'));
      return null;
    }
    element('span', card, 'B / ' + describe(words, puzzle, right));
    element('small', card, 'A → B / ' + t('후원금 변화 ', 'Change in spending ') + signed(diff.delta) +
      (diff.lead === null ? '' : t(' / 점수 차 변화 ', ' / Change in lead ') + signed(diff.lead)));
    const key = button(card, '', () => {
      if (lab.toggle(i)) draw();
    });
    changes(card, words, puzzle, diff);
    return key;
  });
  return () => {
    keys.forEach((key, i) => {
      if (!key) return;
      const first = lab.current.entries[i] === lab.first.entries[i];
      key.textContent = first ? t('A 선택 중 / B로 교체', 'Using A / Switch to B') :
        t('B 선택 중 / A로 교체', 'Using B / Switch to A');
    });
  };
}

function alternatives(parent, words, lab, draw) {
  const { t } = words;
  const panel = element('details', parent);
  element('summary', panel, t('두 안으로 가능한 모든 조합', 'All combinations of both plans'));
  const filter = select(panel, [
    ['all', t('모두 보기', 'Show all')],
    ['complete', t('완주 가능한 조합', 'Completed tours')],
    ['cheap', t('적게 쓴 순서', 'Lowest spending first')],
    ['change', t('적게 바꾼 순서', 'Fewest changes first')],
  ]);
  const list = element('div', panel, null, 'kc-scan-results');
  function refresh() {
    if (!panel.open) return;
    list.replaceChildren();
    let rows = lab.rows.slice();
    if (filter.value === 'complete') rows = rows.filter(item => item.status.complete);
    if (filter.value === 'cheap') rows.sort((a, b) => a.status.spend - b.status.spend);
    if (filter.value === 'change') rows.sort((a, b) => a.changed - b.changed);
    if (!rows.length) element('p', list, t('이 두 안만으로 완주할 수 없습니다.', 'No combination completes the tour.'));
    for (const row of rows) {
      const label = row.entries.map((entry, i) => entry === lab.first.entries[i] ? 'A' : 'B').join(' / ');
      const key = button(list, label, () => {
        if (lab.select(row.code)) draw();
      });
      element('small', key, result(words, row.status, row.limit));
      key.disabled = row.code === lab.current.code;
    }
  }
  panel.ontoggle = filter.onchange = refresh;
  return refresh;
}

function advice(parent, words, lab) {
  const { t } = words;
  const panel = element('details', parent, null, 'kc-blend-advice');
  element('summary', panel, t('예산별 결과와 최소 수정 힌트', 'Budget scenarios and minimal repairs'));
  const body = element('div', panel);
  function draw() {
    if (!panel.open) return;
    body.replaceChildren();
    for (const trial of lab.budgets()) {
      element('p', body, result(words, trial.status, trial.limit));
    }
    const plan = lab.current;
    if (plan.status.complete) {
      element('p', body, t('최대 점수 차까지 ', 'Gap to maximum lead ') +
        (plan.goal.lead - plan.status.lead));
      return;
    }
    element('p', body, t('다른 입찰액도 허용하면 다음 방법으로 완주할 수 있습니다.',
      'If new offers are allowed, these revisions can complete the tour.'));
    for (const fix of lab.fixes()) {
      const message = fix.dropped.length ?
        t('다시 정할 전시장 ', 'Reconsider galleries ') + fix.dropped.map(i => i + 1).join(', ') :
        t('선택을 유지하고 빈 곳만 채우세요.', 'Keep your choices and fill the empty galleries.');
      element('strong', body, message);
      element('p', body, result(words, fix.status, fix.limit));
    }
  }
  panel.ontoggle = draw;
  return draw;
}

export function compare(parent, words, game, archive, render) {
  const { t } = words;
  const { series, level } = game;
  const panel = element('details', parent, null, 'kc-blend');
  element('summary', panel, t('후원안 비교와 조합', 'Compare and combine plans'));
  element('p', panel, t('현재 후원안은 A입니다. 같은 코스의 코드를 B로 넣으세요. 조합은 지금 선택한 후원 한도로 평가합니다.',
    'Your current plan is A. Enter another code for this route as B. Combinations use your current limit.'));
  const input = element('textarea', panel);
  input.maxLength = 30;
  input.setAttribute('aria-label', t('비교할 후원안 B', 'Comparison plan B'));
  const tools = element('div', panel, null, 'kc-tools');
  button(tools, t('두 후원안 대조', 'Compare plans'), () => open(input.value.trim()));
  const saved = select(tools, [0, 1, 2].map(i => [i, t('한도 ', 'Limit ') + budget(series, i)]));
  saved.selectedIndex = level;
  saved.setAttribute('aria-label', t('불러올 최고 기록의 한도', 'Limit for personal best'));
  button(tools, t('최고 기록과 비교', 'Compare with personal best'), () => {
    const prior = archive.retrieve(series, saved.selectedIndex, true);
    if (!prior) {
      notice.textContent = t('이 한도에서 완주한 기록이 없습니다.', 'No completed tour at this limit.');
      return;
    }
    input.value = prior.code();
    open(input.value);
  });
  const notice = element('output', panel);
  const body = element('div', panel);
  let sync;
  function open(code) {
    const lab = workshop(game, code);
    if (!lab) {
      notice.textContent = t('같은 코스의 올바른 후원 코드를 입력하세요.', 'Enter a valid sponsorship code for the same route.');
      return;
    }
    notice.textContent = '';
    body.replaceChildren();
    for (const [i, plan] of [lab.first, lab.second].entries()) {
      element('p', body, (i ? 'B / ' : 'A / ') + result(words, plan.status, budget(series, plan.level)));
    }
    const summary = element('output', body, null, 'kc-tour-total');
    const cards = galleries(body, words, series, lab, draw);
    const controls = element('div', body, null, 'kc-tools kc-blend-controls');
    const undo = button(controls, t('조합 무르기', 'Undo combination'), () => { lab.undo(); draw(); });
    const redo = button(controls, t('조합 되살리기', 'Redo combination'), () => { lab.redo(); draw(); });
    const apply = button(controls, t('현재 후원전에 적용', 'Use in current tour'), () => {
      if (lab.apply()) {
        render();
        open(code);
        notice.textContent = t('적용했습니다. 후원전에서 무를 수 있습니다.', 'Applied. You can undo this in the tour.');
      } else draw();
    });
    const plan = element('textarea', body);
    plan.readOnly = true;
    plan.setAttribute('aria-label', t('조합한 후원 코드', 'Combined sponsorship code'));
    const variants = alternatives(body, words, lab, draw);
    const hints = advice(body, words, lab);
    function draw() {
      cards();
      variants();
      hints();
      undo.disabled = !lab.canUndo;
      redo.disabled = !lab.canRedo;
      apply.disabled = lab.stale || lab.current.code === lab.first.code;
      plan.value = lab.current.code;
      summary.textContent = result(words, lab.current.status, game.limit);
      summary.classList.toggle('kc-over', !!lab.current.status.short);
      if (lab.stale) {
        notice.textContent = t('후원전이 바뀌었습니다. 적용하려면 다시 대조하세요.',
          'The tour changed. Compare again before applying.');
      }
    }
    sync = draw;
    draw();
  }
  return () => sync?.();
}
