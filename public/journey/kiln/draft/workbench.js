import { element, button, select } from '../../directory-controls.js';
import { studyOf } from './arrange.js';
import { practice, explorer, recommendation } from './practice.js';
import { portrait, shelf } from './porcelain.js';
import { signed, insights } from './insights.js';

export function workbench(root, game, words, t) {
  const panel = element('details', root, null, 'kc-layout');
  element('summary', panel, t('진열 다시 두기', 'Rearrange the exhibition'));
  element('p', panel, t('번호표, 그릇을 고른 순서, 상대의 진열은 그대로입니다. 그릇을 놓는 칸만 바꿔 보세요. 연습 결과는 대회와 원래 기록에 반영되지 않습니다.',
    'Keep the bids, pick order and opponents’ shelves fixed. Change only where each piece goes. Practice leaves the match and championship untouched.'));
  const player = select(panel, game.table.boards.map((_, i) => [String(i), words.player(i)]));
  player.setAttribute('aria-label', t('다시 진열할 공방', 'Studio to rearrange'));
  const states = new Map();
  const progress = element('output', panel);
  const review = element('details', panel, null, 'kc-ceilings');
  element('summary', review, t('어느 수에서 최고점이 낮아졌나요?', 'Which moves lowered the ceiling?'));
  const notes = element('div', review);
  const editor = element('div', panel, null, 'kc-layout-play');
  const head = element('strong', editor);
  const item = element('div', editor, null, 'kc-layout-piece');
  const summary = element('output', editor);
  const current = element('div', editor, null, 'kc-layout-current');
  const tray = element('div', editor, null, 'kc-tools');
  const back = button(tray, t('한 수 무르기', 'Take back a move'), () => { if (active.moves.undo()) draw(); });
  const again = button(tray, t('한 수 되살리기', 'Redo a move'), () => { if (active.moves.redo()) draw(); });
  button(tray, t('빈 진열장부터', 'Empty shelf'), () => retry(0));
  const hint = button(tray, t('최고점으로 가는 칸', 'Suggest optimal cell'), () => {
    if (!choices) return;
    const path = active.moves.inspect().path;
    const cell = recommendation(active.study, path, choices);
    if (cell !== null) {
      const key = current.querySelectorAll('button')[cell];
      key.classList.add('kc-spot');
      key.focus({ preventScroll: true });
      guidance.textContent = words.cell(cell) + ' / ' + t('도달 가능한 점수 ', 'Reachable score ') + choices.all.total;
    }
  });
  const guidance = element('output', editor);
  const comparisons = element('details', editor, null, 'kc-layout-options');
  element('summary', comparisons, t('지금 얻는 점수와 최종 최고점 비교', 'Compare immediate gains and final ceilings'));
  const options = element('div', comparisons, null, 'kc-layout-turns');
  const reference = element('details', editor);
  element('summary', reference, t('같은 차례의 원래 진열', 'Original shelf at this round'));
  const old = element('div', reference);
  let active, choices;
  function retry(n) {
    active.moves.rewind(n);
    review.open = false;
    draw();
    head.scrollIntoView({ block: 'center' });
  }
  function place(cell) {
    if (!active.moves.move(cell)) return;
    draw();
    head.focus({ preventScroll: true });
    head.scrollIntoView({ block: 'nearest' });
  }
  function calculate(path, callback) {
    const session = active;
    function visible() {
      return panel.isConnected && panel.open && session === active;
    }
    session.engine.search(path, count => {
      if (!visible()) return session.engine.stop();
      progress.textContent = t('확인한 진열 배치 ', 'Layouts examined ') + count;
    }, result => {
      if (!visible()) return;
      progress.textContent = '';
      callback(result);
    });
  }
  function compare(state, result) {
    choices = result;
    const { study } = active;
    hint.disabled = state.completed;
    options.replaceChildren();
    if (state.completed) {
      const total = state.score.total;
      const goal = active.full.all.total;
      const final = total === goal ? t('최고점 달성', 'Optimal shelf') :
        t('최고점까지 ', 'Still available ') + (goal - total);
      guidance.textContent = final + t(' / 내 연습 최고점 ', ' / Practice best ') + state.best.total;
      return;
    }
    guidance.textContent = t('남은 칸으로 가능한 최고점 ', 'Maximum with remaining cells ') + result.all.total;
    for (const [cell, move] of state.options.entries()) {
      if (!move) continue;
      const limit = result.destinations[cell];
      const line = button(options, '', () => place(cell));
      element('span', line, words.cell(cell) + ' / +' + move.gain);
      element('span', line, t('최종 ', 'Final ') + limit.total + ' / ' + t('등수 ', 'Rank ') + study.rank(limit.total));
      if (limit.total === result.all.total) line.className = 'kc-optimal';
    }
  }
  function draw() {
    const { study, moves } = active;
    const state = moves.inspect();
    const n = state.path.length;
    head.tabIndex = -1;
    head.textContent = words.player(study.seat) + ' / ' + n + '/9 / ' + words.theme(study.exhibit);
    item.replaceChildren();
    if (!state.completed) {
      portrait(item, state.piece, words.piece(state.piece));
      element('strong', item, words.piece(state.piece));
      element('small', item, t('원래 칸 ', 'Original cell ') + words.cell(study.cells[n]) +
        t(' / 번호표 ', ' / Ticket ') + study.tickets[n]);
    } else {
      element('strong', item, t('등수 ', 'Rank ') + study.rank(state.original.total) + ' → ' + study.rank(state.score.total));
    }
    summary.textContent = state.score.total + t('점', ' pts') + ' (' + signed(state.score.total - state.fixed.total) +
      ') / ' + words.breakdown(state.score);
    current.replaceChildren();
    const different = state.board.flatMap((piece, i) => piece !== state.reference[i] ? [i] : []);
    shelf(current, state.board, study.exhibit, words, state.completed ? null : place, state.completed ? different : []);
    old.replaceChildren();
    shelf(old, state.reference, study.exhibit, words, null, different);
    element('small', old, words.breakdown(state.fixed));
    back.disabled = !n;
    again.disabled = !state.redoable;
    comparisons.hidden = state.completed;
    options.replaceChildren();
    choices = null;
    hint.disabled = true;
    guidance.textContent = progress.textContent = '';
    active.engine.stop();
    if (!active.full) {
      calculate([], full => {
        active.full = full;
        insights(notes, study, full, words, t, retry);
        draw();
      });
    } else if (!n || state.completed) compare(state, active.full);
    else calculate(state.path, result => compare(state, result));
  }
  function activate() {
    active?.engine.stop();
    if (!panel.open) return;
    const id = player.selectedIndex;
    if (!states.has(id)) {
      const study = studyOf(game, id);
      states.set(id, { study, moves: practice(study), engine: explorer(study), full: null });
    }
    active = states.get(id);
    notes.replaceChildren();
    if (active.full) insights(notes, active.study, active.full, words, t, retry);
    draw();
  }
  player.onchange = activate;
  panel.ontoggle = activate;
}
