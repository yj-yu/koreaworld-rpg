import { element, button, tr } from '../directory-controls.js';
import { practice, eras } from './catalog.js';

export function eraPractice(root, rows, nameOf, toggle) {
  if (!rows.some(row => row[2])) return;
  const controls = element('div', root, null, 'md-actions');
  const start = button(controls, tr('조성 시대 맞히기'), () => ask(null));
  const panel = element('div', root);
  let correct = 0, total = 0;
  function close() {
    panel.replaceChildren();
    toggle(false);
    start.disabled = false;
    start.focus();
  }
  function ask(previous) {
    const round = practice(rows, previous);
    if (!round) return close();
    panel.replaceChildren();
    start.disabled = true;
    toggle(true);
    const { row, choices } = round;
    const question = element('article', panel);
    const heading = element('strong', question, nameOf(row[0]));
    heading.tabIndex = -1;
    element('small', question, tr('이 향토유산의 조성 시대는 언제일까요?'));
    const buttons = element('div', question, null, 'md-filters');
    const result = element('output', question);
    result.setAttribute('aria-live', 'polite');
    for (const value of choices) {
      button(buttons, tr(eras[value]), () => {
        if (!panel.contains(question) || result.textContent) return;
        total++;
        if (value === row[2]) correct++;
        result.textContent = [tr(value === row[2] ? '정답입니다' : '정답'), tr(eras[row[2]]),
          correct + ' / ' + total].join(' ');
        buttons.replaceChildren();
        if (rows.some(other => other !== row && other[2])) {
          button(buttons, tr('다음 문제'), () => ask(row)).focus();
        }
        button(buttons, tr('연습 마치기'), close);
        if (buttons.childElementCount === 1) buttons.firstElementChild.focus();
      });
    }
    button(buttons, tr('연습 마치기'), close);
    heading.focus();
  }
}
