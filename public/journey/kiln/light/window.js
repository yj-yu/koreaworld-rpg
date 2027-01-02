import { button, element, select } from '../../directory-controls.js';
import { notice } from '../journal/archive.js';
import { recipe, unpack } from '../blueprint.js';
import { at, height, width, puzzle, options } from './grid.js';
import { notebook } from './log.js';
import { draw, hit, reveal } from './panes.js';
import { handoff } from './handoff.js';
import { keepsake } from './keepsake.js';

export function windowBench(root, t, storage, apply) {
  const logs = new WeakMap();
  let log, current, round, focus, tip, paint;
  element('p', root, t('숫자는 이어진 빛의 길이입니다. 가로는 왼쪽부터, 세로는 위부터 읽고 빛 덩어리 사이는 한 칸 이상 어둡게 두세요. 0은 모두 어둠입니다.',
    'Numbers give runs of light from left to right or top to bottom. Separate runs with at least one dark pane. Zero means all dark.'));
  element('small', root, t('모서리가 금색인 칸은 고정입니다. 칸을 누르면 빈칸, 빛, 어둠 순서로 바뀝니다.',
    'Gold corners are fixed. Tap to cycle through unknown, light and dark.'));
  const top = element('div', root, null, 'kc-tools');
  const turns = select(top, Array.from({ length: width }, (_, i) => [String(i), t('창 방향 ', 'Window turn ') + (i + 1)]));
  turns.onchange = () => visit(puzzle(round.game.id, Number(turns.value)));
  button(top, t('내 도안으로 돌아가기', 'Use my current design'), () => visit(puzzle(current, 0)));
  const recent = select(root, [['', t('최근 빛살 창', 'Recent windows')]]);
  recent.onchange = () => {
    const item = log.list[Number(recent.value)];
    if (recent.value && item) visit(puzzle(item.id, item.turn));
  };
  const report = element('output', root);
  const zoom = button(root, t('단서 확대', 'Enlarge clues'), () => {
    const large = frame.classList.toggle('kc-light-large');
    zoom.setAttribute('aria-pressed', String(large));
    zoom.textContent = large ? t('한눈에 보기', 'Fit window') : t('단서 확대', 'Enlarge clues');
    reveal(board, focus);
  });
  zoom.className = 'kc-light-zoom';
  zoom.setAttribute('aria-pressed', 'false');
  const frame = element('div', root, null, 'kc-light-scroll');
  const board = element('canvas', frame, null, 'kc-light-board');
  board.tabIndex = 0;
  board.setAttribute('role', 'img');
  board.onclick = event => {
    const i = hit(board, event);
    if (i !== null) cycle(i);
  };
  board.onkeydown = event => {
    const d = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(event.key);
    if (d >= 0) {
      event.preventDefault();
      const a = focus % width, b = Math.floor(focus / width);
      const x = (a + [0, 1, 0, -1][d] + width) % width;
      const y = (b + [-1, 0, 1, 0][d] + height) % height;
      choose(y * width + x);
    } else if ([' ', 'Enter'].includes(event.key)) {
      event.preventDefault();
      if (!event.repeat) cycle(focus);
    }
  };
  const address = element('output', root);
  const row = element('div', root, null, 'kc-tools kc-light-select');
  const rows = select(row, Array.from({ length: height }, (_, i) => [String(i), t('가로줄 ', 'Row ') + (i + 1)]));
  const columns = select(row, Array.from({ length: width }, (_, i) => [String(i), t('세로줄 ', 'Column ') + at(i)[0]]));
  rows.onchange = columns.onchange = () => choose(Number(rows.value) * width + Number(columns.value));
  const brush = element('div', root, null, 'kc-tools kc-light-brush');
  const stamps = [t('◆ 빛', '◆ Light'), t('× 어둠', '× Dark'), t('비우기', 'Clear')];
  const values = ['1', '0', '?'];
  const keys = stamps.map((name, k) => button(brush, name, () => write(values[k])));
  const actions = element('div', root, null, 'kc-tools kc-light-actions');
  const undo = button(actions, t('무르기', 'Undo'), () => { if (round.undo()) refresh(); });
  const redo = button(actions, t('다시 진행', 'Redo'), () => { if (round.redo()) refresh(); });
  const reset = button(actions, t('처음부터', 'Restart'), () => { if (round.reset()) refresh(); });
  const help = button(actions, t('한 칸 추론', 'Explain a pane'), explain);
  const reason = element('output', root);
  const cases = element('div', root, null, 'kc-light-cases');
  const confirm = button(root, t('이 추론 적용', 'Apply deduction'), () => {
    if (tip) write(tip.value);
  });
  confirm.className = 'kc-light-accept';
  const warning = element('small', root);
  const share = handoff(root, t, () => round, visit);
  const gift = keepsake(root, t, apply);

  function label(n) {
    return n < height ? t('가로줄 ', 'Row ') + (n + 1) : t('세로줄 ', 'Column ') + at(n - height)[0];
  }
  function explain() {
    const next = round.game.hint(round.marks);
    if (!next) return;
    choose(next.i);
    tip = next;
    confirm.hidden = false;
    if (!tip.line) {
      reason.textContent = at(focus) + t('의 표시가 정답과 달라요. 먼저 지워 볼까요?',
        ' differs from the solution. Clear it first?');
      return;
    }
    reason.textContent = label(tip.line.n) + ' / ' + tip.valid.length +
      t('가지 배치에서 모두 같은 칸 ', ' placements agree on ') + at(focus) + ' ' + stamps[values.indexOf(tip.value)];
    const j = tip.line.ids.indexOf(focus);
    for (const bits of tip.valid) {
      const pattern = element('div', cases);
      for (const [i, bit] of [...bits].entries()) {
        element(i === j ? 'strong' : 'span', pattern, bit === '1' ? '◆' : '×');
      }
    }
  }
  function write(value) {
    if (round.mark(focus, value)) refresh();
    else choose(focus);
  }
  function cycle(i) {
    focus = i;
    write({ '?': '1', '1': '0', '0': '?' }[round.marks[i]]);
  }
  function choose(i) {
    focus = i;
    tip = null;
    reason.textContent = '';
    confirm.hidden = true;
    cases.replaceChildren();
    const { game, marks } = round;
    const x = i % width, y = Math.floor(i / width);
    rows.value = String(y);
    columns.value = String(x);
    const locked = game.initial[i] !== '?';
    keys.forEach((key, k) => {
      key.disabled = locked || values[k] === marks[i];
      key.setAttribute('aria-pressed', String(values[k] === marks[i]));
    });
    const describe = n => label(n) + ' [' + game.clues[n].label + ']';
    address.textContent = at(i) + ' ' + (marks[i] === '?' ? t('빈칸', 'Unknown') : stamps[values.indexOf(marks[i])]) +
      (locked ? t(' 고정', ' Fixed') : '') + ' / ' + describe(y) + ' / ' + describe(height + x);
    board.setAttribute('aria-label', address.textContent);
    draw(board, game, marks, focus, paint);
    reveal(board, focus);
  }
  function refresh() {
    const { marks, game } = round;
    choose(focus);
    turns.value = String(game.turn);
    undo.disabled = !round.undoable;
    redo.disabled = !round.redoable;
    reset.disabled = marks === game.initial;
    help.disabled = marks === game.solution;
    const broken = game.clues.filter(c => !options(c, marks).length);
    report.textContent = (help.disabled ? '✓ ' : '') + marks.replaceAll('?', '').length + '/' + marks.length +
      (broken.length ? t(' / 모순 ', ' / Conflict ') + broken.map(c => label(c.n)).join(', ') : '');
    recent.replaceChildren();
    element('option', recent, t('최근 빛살 창', 'Recent windows')).value = '';
    log.list.forEach((item, i) => {
      const text = '#' + (i + 1) + ' / ' + item.id.slice(-4) + ' / ' + (item.turn + 1);
      element('option', recent, text).value = i;
    });
    recent.hidden = !log.list.length;
    notice(warning, t, round.mode);
    share();
    gift(round);
  }
  function visit(game) {
    round = log.visit(game);
    paint = unpack(game.id).paint;
    focus = Math.max(0, round.marks.indexOf('?'));
    refresh();
  }
  return (book, model) => {
    if (!logs.has(book)) logs.set(book, notebook(book, storage));
    log = logs.get(book);
    current = recipe(model);
    visit(puzzle(current, 0));
  };
}
