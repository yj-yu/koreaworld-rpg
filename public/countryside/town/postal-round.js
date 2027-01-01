import { element, button, tr } from '../../journey/directory-controls.js';
import { deal } from './postal-order.js';
import { startShift } from './postal-shift.js';
import { progress, explain, nextLabel } from './postal-drills.js';

export function showCards(parent, offices, active) {
  const score = element('p',parent);
  score.setAttribute('role','status');
  const picks = element('div',parent,null,'post-sort');
  const bar = element('div',parent,null,'md-actions');
  // Training replaces the disabled hint only after a completed sort.
  // New round always returns to the original, smallest-first game.
  const hint = button(bar,tr('다음 번호 힌트'),() => {
    if (!active() || !parent.contains(bar)) return;
    if (shift?.preview) {
      shift.hide();
      return render();
    }
    if (round.done) {
      if (!shift || !(shift.next() || shift.retry())) shift = startShift(offices);
      round = shift;
      return render();
    }
    const index = round.hint();
    picks.children[index].focus();
    const clue = tr('다음 번호')+' '+round.cards[index][1];
    if (shift) score.textContent = clue + ' / ' + progress(shift);
    else report(clue);
  });
  button(bar,tr('다시 분류하기'),() => {
    if (active() && parent.contains(bar)) reset();
  });
  let round, shift;
  function report(message) {
    score.textContent = message+' / '+round.count+' '+tr('완료')+' / '+tr('다시 시도한 횟수')+' '+round.misses;
  }
  function reset() {
    shift = null;
    round = deal(offices);
    render();
  }
  function render() {
    picks.replaceChildren();
    for (const [index,[name,code]] of round.cards.entries()) {
      const card = button(picks,null,() => {
        if (!active() || !parent.contains(picks) || card.parentElement !== picks) return;
        const matched = round.pick(index);
        if (matched === undefined) return;
        if (!matched) {
          if (shift) score.textContent = explain(shift,code)+' / '+progress(shift);
          else report(tr('더 작은 번호가 남아 있어요.'));
          return;
        }
        card.disabled = true;
        number.textContent = '✓ '+code;
        if (shift) score.textContent = progress(shift);
        else report(round.done ? tr('분류 완료!') : tr('알맞은 순서입니다.'));
        if (round.done) hint.textContent = nextLabel(shift);
        (picks.querySelector('button:enabled') || hint).focus({ preventScroll:true });
      });
      const hidden = shift?.mode === 'recall' && !shift.preview;
      const number = element('b',card,hidden ? '?????' : code);
      const label = window.__i18n?.place(name) || name;
      element('span',card,label);
      if (shift?.preview) card.disabled = true;
    }
    if (shift) {
      hint.textContent = nextLabel(shift);
      score.textContent = progress(shift);
      if (!shift.preview) picks.firstChild.focus({ preventScroll:true });
    } else {
      hint.textContent = tr('다음 번호 힌트');
      report(tr('작은 번호부터 누르세요.'));
    }
  }
  reset();
}
