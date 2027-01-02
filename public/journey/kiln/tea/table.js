import { notice } from '../journal/archive.js';
import { teas, teaRound } from '../journal/tea.js';
import { button, element } from '../../directory-controls.js';
import { moves, ready, services } from './pour.js';
import { tray } from './tray.js';

const ids = 'ABCD';
const label = move => ids[move.from] + ' → ' + ids[move.to] + '  (' + move.amount + ')';

export function table(root, t, name, shelf) {
  const tabs = element('div', root, null, 'kc-tools kc-orders kc-teas');
  const choices = services.map((recipe, i) => button(tabs, t(...recipe.name), () => open(book, i)));
  const venue = element('strong', root);
  const rule = element('p', root, null, 'kc-brief');
  const canvas = element('canvas', root);
  canvas.width = 640;
  canvas.height = 412;
  canvas.setAttribute('role', 'img');
  element('small', root, t('현재 / 용량, 점선 ◎ 목표량. 한쪽이 비거나 가득 찰 때까지 따릅니다.',
    'Current / capacity. Dotted line ◎ target. Pour until empty or full.'));
  const numbers = element('div', root, null, 'kc-status');
  numbers.setAttribute('aria-live', 'polite');
  const actions = element('div', root, null, 'kc-pours');
  const controls = element('div', root, null, 'kc-tools kc-tea-tools');
  const back = button(controls, t('한 수 전', 'Undo'), () => {
    if (round.path.length === 1) return;
    round.redo.push(round.path.pop());
    draw();
  });
  const forward = button(controls, t('다시 두기', 'Redo'), () => {
    if (!round.redo.length) return;
    round.path.push(round.redo.pop());
    draw();
  });
  const hint = button(controls, t('다음 수', 'Hint'), () => draw(true));
  const reset = button(controls, t('처음부터', 'Restart'), () => {
    round.path = [round.game.start];
    round.redo = [];
    draw();
  });
  const message = element('div', root, null, 'kc-status kc-served');
  message.setAttribute('role', 'status');
  const contents = element('div', root, null, 'kc-card');
  const history = element('details', root);
  const summary = element('summary', history);
  const record = element('ol', history);
  let book, round;
  const saved = element('small', root, null, 'kc-save-state');
  let archive;
  function open(current, mode) {
    book = current;
    archive = shelf(book, 'tea', teas);
    const page = archive.data;
    page.mode = mode ?? page.mode;
    round = page.slots[page.mode] ??= teaRound(book, page.mode);
    venue.textContent = name(book.row);
    rule.textContent = t(...round.game.recipe.rule);
    contents.replaceChildren();
    element('strong', contents, t('오늘의 찻상', 'On the tray'));
    element('div', contents, t('A / 공방 주전자', 'A / House pitcher'));
    book.orders.forEach((order, i) => {
      const own = book.state.pages[i].best;
      element('div', contents, ids[i + 1] + ' / ' + t(...order.form.title) +
        (own ? t(' (내 작품)', ' (mine)') : t(' (대여)', ' (loan)')));
    });
    element('small', contents, t('지역 주문을 완성하면 내 작품으로 교체됩니다. 수첩에서 최고 기록을 복기할 수 있습니다.',
      'Finish local orders to replace loans. Replay your personal best in the journal.'));
    draw();
  }

  function draw(guide = false) {
    const { game, path, redo } = round;
    const state = path.at(-1);
    const steps = path.length - 1;
    const done = ready(game, state);
    const plan = game.hint(state);
    if (done && steps < round.best) {
      round.best = steps;
      round.record = path.slice();
    }
    notice(saved, t, archive.commit());
    choices.forEach((el, i) => {
      el.setAttribute('aria-pressed', String(i === game.mode));
      const best = archive.data.slots[i]?.best;
      el.textContent = t(...services[i].name) + (Number.isFinite(best) ? ' ✓ ' + best : '');
    });
    tray(canvas, book, game, state, guide ? plan?.move?.from : null);
    canvas.setAttribute('aria-label', state.map((v, i) =>
      ids[i] + ' ' + v + '/' + game.cap[i] + t(' 목표 ', ' target ') + game.goal[i]).join(', '));
    numbers.textContent = t('따른 횟수 ', 'Pours ') + steps + t(' / 최단 ', ' / Par ') + game.par +
      (plan ? t(' / 남은 수 ', ' / Remaining ') + plan.left : '');
    actions.replaceChildren();
    back.disabled = reset.disabled = !steps;
    forward.disabled = !redo.length;
    hint.disabled = done || !plan;
    message.textContent = done ? (steps === game.par ? '★★★ ' : '✓ ') + t(...game.recipe.end) :
      !plan ? t('이 배치에선 목표에 닿지 못합니다. 한 수 전으로 돌아가세요.',
        'No route from here. Undo a pour.') :
        guide ? t('이렇게 따라 보세요  ', 'Try  ') + label(plan.move) : '';
    if (!done) {
      for (const move of moves(game, state)) {
        const key = button(actions, label(move), () => {
          if (state !== round.path.at(-1)) return;
          path.push(move.next);
          redo.length = 0;
          draw();
          (actions.querySelector('button') || back).focus({ preventScroll: true });
        });
        if (guide && plan?.move?.from === move.from && plan.move.to === move.to) key.classList.add('kc-guide');
      }
    }
    summary.textContent = t('따른 순서 ', 'Pour log ') + steps;
    record.replaceChildren();
    if (history.open) fillLog();
    history.ontoggle = () => { if (history.open) fillLog(); };
    function fillLog() {
      record.replaceChildren();
      for (let i = 1; i < path.length; i++) {
        const before = path[i - 1], after = path[i];
        const from = before.findIndex((n, j) => n > after[j]);
        const to = before.findIndex((n, j) => n < after[j]);
        element('li', record, label({ from, to, amount: before[from] - after[from] }) + ' / ' + after.join(', '));
      }
    }
  }
  return open;
}
