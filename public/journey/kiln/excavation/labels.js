import { element, button, select } from '../../directory-controls.js';
import { sets, loan, challenge, invite, openCase, desk } from './cases.js';
import { printShow } from './plinth.js';

function description(t, puzzle, clue) {
  const name = id => '「' + t(...puzzle.cards.find(card => card.id === id).name) + '」';
  const a = name(clue.a);
  if (clue.kind === 'ends') return a + t(' 표는 양 끝 중 한 곳에 있었습니다.', ' was at either end.');
  if (clue.kind === 'middle') return a + t(' 표는 양 끝에 없었습니다.', ' was not at either end.');
  if (clue.kind === 'odd') return a + t(' 표는 홀수 번호였습니다.', ' had an odd number.');
  const b = name(clue.b);
  if (clue.kind === 'before') return a + t(' 표가 먼저, 그 뒤에 ', ' came before ') + b + t(' 표가 있었습니다.', '.');
  const pair = a + ' / ' + b;
  if (clue.kind === 'adjacent') return pair + t(' 두 표는 이웃했습니다.', ' were neighbors.');
  if (clue.kind === 'spaced') return pair + t(' 사이에는 표 하나가 있었습니다.', ' had exactly one label between them.');
  return pair + t(' 두 표는 서로 떨어져 있었습니다.', ' were not neighbors.');
}

export function labelOffice(parent, t, current) {
  const office = element('details', parent, null, 'kc-label-office');
  element('summary', office, t('사라진 전시 번호', 'The missing display numbers'));
  element('p', office, t('밤새 설명표가 섞였습니다. 당직자들의 기억을 읽고 원래 관람 순서를 복원하세요. 작품이나 전시 번호를 눌러 표를 배치합니다.',
    'The labels got mixed up overnight. Use the night staff’s memories to recover the original route. Pick a display number and then a work.'));
  const help = element('details', office);
  element('summary', help, t('추리 방법과 별', 'Deductions and stars'));
  element('p', help, t('번호는 1부터 시작합니다. 이웃한 표는 번호가 연속입니다. 먼저 나왔다는 말은 바로 앞일 필요가 없습니다. 이미 붙인 표를 선택하면 둘이 바뀝니다.',
    'Numbers start at one. Neighbors have consecutive numbers. Before need not mean immediately before. Choosing an assigned label swaps the two.'));
  element('p', help, t('아무 도움 없이 맞히면 별 셋, 중간 검토를 쓰면 둘, 한 자리를 알려 달라고 하면 하나입니다. 무르기로 도움 기록은 지워지지 않습니다.',
    'Earn three stars unassisted, two after a check, or one after revealing a slot. Undo does not remove assistance.'));
  element('p', help, t('대여 작품은 정규 소장 기록을 바꾸지 않습니다. 전시 중인 작품을 세 점 이상 선택했다면 그 작품으로도 문제를 만들 수 있습니다.',
    'Loans do not affect your collection. With at least three works on display you can make a case from them too.'));
  const menu = element('div', office, null, 'kc-tools');
  const group = select(menu, sets.map((set, i) => [i, (i + 3) + ' / ' + t(...set.title)]));
  group.setAttribute('aria-label', t('대여 작품 묶음', 'Loan set'));
  const number = element('input', menu);
  number.setAttribute('aria-label', t('사건 번호', 'Case number'));
  number.type = 'number';
  number.min = 1;
  number.max = 9999;
  number.value = 1;
  button(menu, t('대여 작품으로 시작', 'Start with loans'), () => start(loan(Number(group.value))));
  button(menu, t('내 전시로 문제 만들기', 'Use my exhibition'), () => start(current()));
  const notice = element('output', office);
  notice.setAttribute('aria-live', 'polite');
  const shift = element('div', office, null, 'kc-night-shift');
  const exchange = element('details', office, null, 'kc-label-share');
  element('summary', exchange, t('같은 사건 나누기', 'Share this case'));
  const code = element('textarea', exchange);
  code.readOnly = true;
  code.setAttribute('aria-label', t('지금 푸는 사건', 'Current case'));
  const input = element('textarea', exchange);
  input.maxLength = 1944;
  input.setAttribute('aria-label', t('받은 사건 코드', 'Incoming case code'));
  const warning = element('output', exchange);
  button(exchange, t('받은 사건 열기', 'Open incoming case'), () => {
    const next = openCase(input.value.trim());
    if (!next) {
      warning.textContent = t('사건 코드를 다시 확인하세요.', 'Check the case code.');
      return;
    }
    number.value = next.number;
    warning.textContent = input.value = '';
    exchange.open = false;
    open(next);
  });
  let puzzle, game, target = 0, report;
  function start(items) {
    const next = challenge(items, number.valueAsNumber);
    if (!next) {
      notice.textContent = t('작품 세 점 이상과 1부터 9999 사이의 정수 번호가 필요합니다.',
        'Choose at least three works and a whole number from 1 to 9999.');
      return;
    }
    open(next);
  }
  function open(next) {
    puzzle = next;
    game = desk(next);
    target = 0;
    report = null;
    code.value = invite(next.cards, next.number);
    render();
  }
  function placed(changed, advance) {
    if (!changed) return;
    report = null;
    if (advance) {
      const blank = game.row.indexOf(null);
      if (blank >= 0) target = blank;
    }
    render();
  }
  function render() {
    const row = game.row;
    const stars = game.stars;
    notice.textContent = t('사건 번호 ', 'Case ') + puzzle.number +
      t(' / 검토 ', ' / Checks ') + game.reviews + t(' / 공개 ', ' / Reveals ') + game.hints;
    shift.replaceChildren();
    const testimony = element('ol', shift);
    for (const [i, clue] of puzzle.clues.entries()) {
      const text = description(t, puzzle, clue);
      const badge = report?.conflict.includes(i) ? t('재검토 / ', 'Review / ') :
        report?.checks[i] ? '✓ ' : '';
      element('li', testimony, badge + text);
    }
    if (report && !stars) {
      element('output', shift, report.conflict.length ?
        t('재검토로 표시한 증언과 지금 배치는 동시에 성립할 수 없습니다.',
          'The statements marked for review cannot all fit your current labels.') :
        t('현재 표는 그대로 두고 빈칸을 채울 수 있습니다.', 'The remaining spaces can be filled without changing these labels.'));
    }
    const find = id => puzzle.cards.find(item => item.id === id);
    if (stars) {
      const line = element('strong', shift, '★'.repeat(stars) + t(' / 관람 순서 복원 완료', ' / Visitor route restored'));
      line.setAttribute('role', 'status');
      const picture = element('canvas', shift);
      printShow(picture, t, row.map(find), 0);
      button(shift, t('같은 작품으로 다음 사건', 'Next case with these works'), () => {
        number.value = puzzle.number % 9999 + 1;
        start(puzzle.cards);
      });
    } else {
      const slots = element('div', shift, null, 'kc-kiln-cards kc-label-slots');
      for (const [i, id] of row.entries()) {
        const key = button(slots, (i + 1) + '. ' + (id == null ? '-' : t(...find(id).name)), () => {
          target = i;
          render();
        });
        key.setAttribute('aria-pressed', String(i === target));
      }
      element('strong', shift, t('표를 놓을 번호 ', 'Assign a label to ') + (target + 1));
      const choices = element('div', shift, null, 'kc-kiln-cards kc-label-choices');
      for (const item of puzzle.cards) {
        const i = row.indexOf(item.id);
        const tag = (i < 0 ? '' : (i + 1) + ' / ') + t(...item.name);
        const key = button(choices, tag, () => placed(game.place(target, item.id), true));
        key.disabled = i === target;
      }
      const tools = element('div', shift, null, 'kc-tools kc-label-tools');
      const clear = button(tools, t('표 떼기', 'Lift label'), () => placed(game.place(target, null), false));
      clear.disabled = row[target] == null;
      button(tools, t('증언 대조', 'Check statements'), () => { report = game.review(); render(); });
      button(tools, t('이 번호 공개', 'Reveal this slot'), () => {
        if (!game.help(target)) {
          notice.textContent = t('이 표는 이미 제자리입니다.', 'This label is already correct.');
          return;
        }
        placed(true, true);
      });
    }
    const actions = element('div', shift, null, 'kc-tools');
    const undo = button(actions, t('설명표 무르기', 'Undo label'), () => placed(game.undo(), false));
    undo.disabled = !game.canUndo;
    const redo = button(actions, t('설명표 되살리기', 'Redo label'), () => placed(game.redo(), false));
    redo.disabled = !game.canRedo;
  }
  office.ontoggle = () => { if (office.open && !game) start(loan(0)); };
}
