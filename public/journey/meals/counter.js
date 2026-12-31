import { button, element, tr } from '../directory-controls.js';
import { amount, original } from './text.js';
import { lunchClub } from './lunch-club.js';
import { requestText, billText } from './order-text.js';

// One district, one session. Retire the previous tray on every deal so a
// queued tap from its last card cannot also select a card on the next one.
export function counter(panel, rows, valid, onLeave, club=lunchClub(rows)) {
  const leave = () => onLeave(club);
  function show() {
    const tray = element('section',panel,null,'meal-club');
    panel.replaceChildren(tray);
    const current = () => valid() && panel.contains(tray);
    const action = (bar,label,run) => button(bar,label,() => {
      if (current()) run();
    });
    const heading = element('strong',tray,null,'meal-total');
    heading.tabIndex = -1;
    const round = club.snapshot();
    if (round) {
      const mode = round.review ? tr('다시 풀기') : tr('점심 모임');
      heading.textContent = mode+' '+round.position+'/'+round.length;
      element('div',tray,requestText(round));
      const receipt = element('div',tray);
      receipt.setAttribute('role','status');
      const choices = element('div',tray,null,'meal-pairs');
      const cards = round.options.map((row,i) => {
        const card = action(choices,null,() => {
          if (club.toggle(i)) refresh();
        });
        original(card,'span',row.dish);
        original(card,'small',row.name);
        element('b',card,amount(row.price));
        return card;
      });
      const bar = element('div',tray,null,'md-actions');
      const next = action(bar,tr('한 장 힌트'),() => {
        if (club.advance()) show();
        else if (club.hint()) refresh();
      });
      action(bar,tr('연습으로'),leave);
      function refresh() {
        const status = club.snapshot();
        receipt.textContent = billText(status);
        cards.forEach((card,i) => {
          card.setAttribute('aria-pressed',String(status.selected.has(i)));
          card.disabled = status.won;
        });
        // Keep the next action enabled after the last correct tap.
        if (status.won) {
          next.textContent = status.position === status.length ? tr('결과 보기') : tr('다음 주문');
          next.disabled = false;
          next.focus({preventScroll:true});
        } else {
          next.disabled = !club.canHint();
        }
      }
      refresh();
    } else {
      const summary = club.summary();
      heading.textContent = summary.review ? tr('복습을 마쳤어요.') : tr('점심 주문을 모두 마쳤어요.');
      element('div',tray,tr('힌트 없이 첫 시도에 성공')+' '+summary.clean+'/'+summary.solved);
      element('div',tray,tr('도전 횟수')+' '+summary.attempts+' / '+tr('힌트 사용')+' '+summary.hints);
      if (summary.review) element('small',tray,tr('복습은 첫 기록을 바꾸지 않아요.'));
      const bar = element('div',tray,null,'md-actions');
      if (summary.missed && !summary.review) {
        action(bar,tr('다시 풀기')+' '+summary.missed,() => { if (club.retry()) show(); });
      }
      action(bar,tr('새 모임'),() => {
        club = lunchClub(rows);
        show();
      });
      action(bar,tr('연습으로'),leave);
    }
    heading.focus({preventScroll:true});
    const dialog = panel.closest('dialog');
    if (dialog) dialog.scrollTop = 0;
    window.__i18n?.releaseDetached?.();
  }
  show();
}
