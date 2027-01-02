import { element, button } from '../../directory-controls.js';
import { facts, envelope, outcome } from './puzzle-board.js';
import { frontier } from './circuit.js';

function forecast(parent, words, game, jump) {
  const { t } = words;
  const box = element('details', parent);
  element('summary', box, t('완주 가능성과 수정할 곳', 'Check feasibility and possible repairs'));
  const lines = element('div', box, null, 'kc-scan-results');
  function draw() {
    if (!box.open) return;
    lines.replaceChildren();
    const { possible, fixes } = game.outlook();
    element('p', lines, possible ?
      t('지금 선택을 유지한 최대 점수 차 합계 ', 'Best combined lead with these choices ') + possible.lead :
      t('현재 선택으로 완주할 수 없습니다.', 'These choices cannot complete the tour.'));
    fixes.forEach((row, i) => {
      if (!row) return;
      const caption = t('전시장 ', 'Gallery ') + (i + 1) +
        t(' 수정 시 최대 ', ' if revised, up to ') + row.lead;
      button(lines, caption, () => jump(i));
    });
    if (!possible && !fixes.some(Boolean)) {
      element('small', lines, t('두 곳 이상을 바꿔야 합니다. 실패한 전시장부터 다시 살펴보세요.',
        'Revise at least two galleries. Start with unsuccessful bids.'));
    }
  }
  box.ontoggle = draw;
  return draw;
}

function debrief(parent, words, game, jump) {
  const { t, name } = words;
  const box = element('details', parent, null, 'kc-tour-review');
  element('summary', box, t('완주 분석과 후원금별 최고 기록', 'Tour analysis and best results by budget'));
  const list = element('div', box);
  function draw() {
    box.hidden = !game.status().complete;
    if (box.hidden || !box.open) return;
    list.replaceChildren();
    const entries = game.entries;
    for (const [i, solution] of game.series.solutions.entries()) {
      const card = element('div', list, null, 'kc-hammer');
      const { original, turn } = solution.puzzle;
      button(card, t(...original.book.rules.title), () => jump(i));
      for (const [j, entry] of [entries[i], game.goal.entries[i]].entries()) {
        const label = j ? t('최적안 ', 'Optimal ') : t('나의 선택 ', 'My choice ');
        const lot = name(original.book, turn * 3 + entry.move.column);
        element('span', card, label + lot + ' / ' + entry.move.amount +
          t(' / 점수 차 ', ' / Margin ') + entry.result.margin);
      }
    }
    element('p', list, t('더 많은 지원으로 최고 기록이 바뀌는 지점입니다.',
      'These are the budgets at which the best possible result improves.'));
    for (const row of frontier(game.series)) {
      const text = t('후원금 ', 'Sponsorship ') + row.cost + t(' / 점수 차 합계 ', ' / Combined lead ') + row.lead;
      element('small', list, (row.cost === game.goal.cost ? '★ ' : '') + text);
    }
  }
  box.ontoggle = draw;
  return draw;
}

export function routeBoard(root, words, game, save) {
  const { t } = words;
  let index = game.entries.findIndex(entry => !entry?.win);
  if (index < 0) index = 0;
  const summary = element('output', root, null, 'kc-tour-total');
  const stops = element('div', root, null, 'kc-scan-results kc-tour-stops');
  const buttons = game.series.solutions.map((_, i) => button(stops, '', () => jump(i)));
  const tools = element('div', root, null, 'kc-tools');
  const undo = button(tools, t('후원 변경 무르기', 'Undo sponsorship'), () => { game.undo(); draw(); });
  const redo = button(tools, t('후원 변경 되살리기', 'Redo sponsorship'), () => { game.redo(); draw(); });
  const reset = button(tools, t('세 곳 모두 비우기', 'Clear all galleries'), () => { game.reset(); draw(); });
  const plan = forecast(root, words, game, jump);
  const recap = debrief(root, words, game, jump);
  const stage = element('div', root, null, 'kc-tour-gallery');
  const report = element('div', root, null, 'kc-puzzle-result');
  const commands = element('div', root, null, 'kc-tools');
  const clear = button(commands, t('이곳 후원 취소', 'Withdraw this offer'), () => {
    game.clear(index);
    draw();
  });
  button(commands, t('다음 전시장으로', 'Go to next gallery'), () => jump((index + 1) % buttons.length));
  function jump(i) {
    index = i;
    draw();
    stage.scrollIntoView({ block: 'start' });
  }
  function bid(column, amount) {
    game.pick(index, column, amount);
    draw();
    summary.scrollIntoView({ block: 'nearest' });
  }
  function draw() {
    const status = game.status();
    const entries = game.entries;
    const solution = game.series.solutions[index];
    const lead = t('점수 차 합계 ', 'Combined lead ') + status.lead + ' / ' + game.goal.lead;
    const money = t('후원금 ', 'Sponsorship ') + status.spend + ' / ' + game.limit;
    const count = t('역전 ', 'Comebacks ') + status.wins + ' / ' + entries.length;
    summary.textContent = (status.complete ? '★'.repeat(status.stars) + ' ' : '') +
      money + ' / ' + count + ' / ' + lead + (status.short ? t(' / 초과 ', ' / Over by ') + status.short : '');
    summary.classList.toggle('kc-over', !!status.short);
    buttons.forEach((key, i) => {
      const entry = entries[i];
      const title = t(...game.series.solutions[i].puzzle.original.book.rules.title);
      const result = !entry ? t('미정', 'Undecided') : entry.win ? '+' + entry.result.margin :
        entry.paused ? t('예산 부족', 'Shortfall') : t('역전 실패', 'Not leading');
      key.textContent = (i + 1) + '. ' + title + ' / ' + result +
        (entry ? t(' / 후원 ', ' / Backing ') + entry.move.amount : '');
      key.setAttribute('aria-pressed', String(index === i));
    });
    undo.disabled = !game.canUndo;
    redo.disabled = !game.canRedo;
    reset.disabled = !status.chosen;
    clear.disabled = !entries[index];
    const open = stage.querySelector('.kc-puzzle-record')?.open ?? false;
    stage.replaceChildren();
    facts(stage, words, solution);
    stage.querySelector('.kc-puzzle-record').open = open;
    const mark = envelope(stage, words, solution, bid);
    report.replaceChildren();
    if (entries[index]) {
      mark(entries[index].move);
      outcome(report, words, solution, entries[index]);
    }
    plan();
    recap();
    save(game);
  }
  draw();
}
