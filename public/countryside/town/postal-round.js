import { element, button, tr } from '../../journey/directory-controls.js';
import { deal } from './postal-order.js';

export function showCards(parent, offices, active) {
  const score = element('p',parent);
  score.setAttribute('role','status');
  const picks = element('div',parent,null,'post-sort');
  const bar = element('div',parent,null,'md-actions');
  const hint = button(bar,tr('다음 번호 힌트'),() => {
    if (!active() || round.done) return;
    const index = round.hint();
    picks.children[index].focus();
    report(tr('다음 번호')+' '+round.cards[index][1]);
  });
  button(bar,tr('다시 분류하기'),() => { if (active()) reset(); });
  let round;
  function report(message) {
    score.textContent = message+' / '+round.count+' '+tr('완료')+' / '+tr('다시 시도한 횟수')+' '+round.misses;
  }
  function reset() {
    round = deal(offices);
    picks.replaceChildren();
    for (const [index,[name,code]] of round.cards.entries()) {
      const card = button(picks,null,() => {
        if (!active() || card.parentElement !== picks) return;
        const matched = round.pick(index);
        if (matched === undefined) return;
        if (!matched) return report(tr('더 작은 번호가 남아 있어요.'));
        card.disabled = true;
        number.textContent = '✓ '+code;
        hint.disabled = round.done;
        report(round.done ? tr('분류 완료!') : tr('알맞은 순서입니다.'));
        (picks.querySelector('button:enabled') || bar.lastChild).focus({ preventScroll:true });
      });
      const number = element('b',card,code);
      const label = window.__i18n?.place(name) || name;
      element('span',card,label);
    }
    hint.disabled = false;
    report(tr('작은 번호부터 누르세요.'));
  }
  reset();
}
