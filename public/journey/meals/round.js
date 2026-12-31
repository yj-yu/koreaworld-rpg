import { button, element, tr } from '../directory-controls.js';
import { counter } from './counter.js';
import { challenge } from './budget.js';
import { amount, original } from './text.js';

export function renderRound(panel,rows,active,back) {
  const area = element('section',panel);
  const current = () => active() && panel.contains(area) && !area.hidden;
  const head = element('strong',area,null,'meal-total');
  const total = element('div',area);
  total.setAttribute('role','status');
  const choices = element('div',area,null,'meal-pairs');
  const bar = element('div',area,null,'md-actions');
  const hint = button(bar,tr('한 장 힌트'),() => {
    if (!current() || round.won) return;
    round.hint();
    paint();
  });
  button(bar,tr('새 문제'),() => { if (current()) deal(); });
  button(bar,tr('목록으로'),() => { if (current()) back(); });
  let resume;
  const clubBar = element('div',area,null,'md-actions');
  const club = button(clubBar,tr('점심 모임 12문제'),() => {
    if (!current()) return;
    area.hidden = true;
    const host = element('div',panel);
    counter(host,rows,() => active() && panel.contains(host),session => {
      resume = session;
      host.remove();
      area.hidden = false;
      club.focus({preventScroll:true});
      window.__i18n?.releaseDetached?.();
    },resume);
  });
  let round;
  function deal() {
    round = challenge(rows);
    head.textContent = tr('두 장으로 맞출 금액')+' '+amount(round.goal);
    choices.replaceChildren();
    for (const [i,row] of round.options.entries()) {
      const card = button(choices,null,() => {
        if (current() && card.parentElement === choices && round.toggle(i)) paint();
      });
      original(card,'span',row.dish);
      original(card,'small',row.name);
      element('b',card,amount(row.price));
    }
    paint();
    choices.firstChild.focus({ preventScroll:true });
  }
  function paint() {
    const price = round.total();
    const status = round.won ? tr('예산 일치!') : round.selected.size < 2 ?
      tr('메뉴 두 장을 고르세요.') : price > round.goal ? tr('예산 초과') : tr('예산 남음');
    total.textContent = status+' '+amount(price)+' / '+tr('도전 횟수')+' '+round.attempts;
    hint.disabled = round.won;
    for (const [index,card] of [...choices.children].entries()) {
      card.setAttribute('aria-pressed',String(round.selected.has(index)));
      card.disabled = round.won;
    }
  }
  deal();
}
