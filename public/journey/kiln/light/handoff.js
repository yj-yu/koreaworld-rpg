import { button, element, select } from '../../directory-controls.js';
import { ticket, readTicket } from './exchange.js';
import { at } from './grid.js';

export function handoff(root, t, getRound, visit) {
  const area = element('details', root, null, 'kc-light-share');
  element('summary', area, t('친구와 이어 풀기', 'Solve with a friend'));
  element('p', area, t('아래 번호에는 도안과 지금까지 표시한 칸만 담겨요. 번호를 복사해 번갈아 풀어 보세요.',
    'This code holds just the design and your marks. Copy it to take turns.'));
  const out = element('textarea', area);
  out.readOnly = true;
  out.setAttribute('aria-label', t('보낼 창 번호', 'Window code to send'));
  out.onclick = () => out.select();
  const input = element('textarea', area);
  input.placeholder = t('받은 번호 LC1-…', 'Received code LC1-…');
  input.setAttribute('aria-label', input.placeholder);
  input.maxLength = 100;
  input.spellcheck = false;
  input.oninput = clear;
  button(area, t('두 기록 비교', 'Compare progress'), preview);
  const status = element('output', area);
  const changes = element('div', area, null, 'kc-light-diff');
  function clear() {
    changes.replaceChildren();
    status.textContent = '';
  }
  function preview() {
    clear();
    const packet = readTicket(input.value);
    if (!packet) {
      status.textContent = t('창 번호를 다시 확인하세요.', 'Check the window code.');
      return;
    }
    const round = getRound();
    const diff = round.preview(packet);
    if (!diff) {
      status.textContent = t('다른 창입니다. 받은 창을 열면 그 창의 내 기록과 비교할 수 있어요.',
        'Different window. Open it to compare with your progress on that window.');
      button(changes, t('받은 창에서 비교', 'Compare on received window'), () => {
        visit(packet.game);
        preview();
      });
      return;
    }
    const { additions, conflicts } = diff;
    if (!additions.length && !conflicts.length) {
      status.textContent = t('추가할 칸이 없어요.', 'No new marks.');
      return;
    }
    status.textContent = t('새로 채울 칸 ', 'New marks ') + additions.length +
      t(' / 서로 다른 칸 ', ' / Disagreements ') + conflicts.length;
    const choices = new Map();
    const mark = value => value === '1' ? '◆' : '×';
    for (const i of conflicts) {
      const pick = select(changes, [
        ['', at(i) + t(' 선택', ' Choose')],
        ['mine', at(i) + t(' 내 표시 ', ' Mine ') + mark(round.marks[i])],
        ['theirs', at(i) + t(' 친구 표시 ', ' Friend ') + mark(packet.marks[i])],
        ['clear', at(i) + t(' 비워 두기', ' Clear')],
      ]);
      pick.onchange = () => {
        if (pick.value) choices.set(i, pick.value);
        else choices.delete(i);
        update();
      };
    }
    const take = button(changes, t('선택한 칸 합치기', 'Merge selected marks'), () => {
      if (getRound() !== round || !diff.accept(choices)) return preview();
      input.value = '';
      visit(round.game);
      status.textContent = t('합쳤습니다. 한 번에 무를 수 있어요.', 'Merged. Undo in one step.');
    });
    function update() {
      const next = diff.resolve(choices);
      take.disabled = !next || next === round.marks;
    }
    update();
  }
  return () => {
    const { game, marks } = getRound();
    out.value = ticket(game, marks);
    clear();
  };
}
