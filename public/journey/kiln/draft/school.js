import { button, element, select } from '../../directory-controls.js';
import { exhibits } from './rules.js';
import { lesson, margin } from './endgame.js';

export const scenarios = [
  [0, 2, 'collector', 'weaver'], [1, 37, 'collector', 'weaver'],
  [4, 1, 'collector', 'weaver'], [5, 28, 'weaver', 'rival'],
  [3, 43, 'rival', 'collector'], [0, 17, 'collector', 'weaver'],
  [1, 22, 'collector', 'weaver'], [4, 24, 'rival', 'collector'],
  [5, 2, 'rival', 'collector'], [2, 0, 'collector', 'weaver'],
  [3, 32, 'collector', 'weaver'], [2, 12, 'collector', 'weaver'],
  [0, 9, 'weaver', 'rival'],
];

const signed = n => n > 0 ? '+' + n : String(n);

export function school(lobby, t, words, enter) {
  const entry = element('details', lobby, null, 'kc-endgame');
  const title = element('summary', entry);
  element('p', entry, t('일곱 차례를 마치고 뒤처진 공방을 맡습니다. 남은 두 차례에 역전하면 은별, 가장 큰 점수 차로 이기면 금별입니다.',
    'Take over a trailing studio after seven rounds. Earn silver for a comeback or gold for the largest winning margin.'));
  element('p', entry, t('상대와 그릇 순서는 정해져 있습니다. 추천은 남은 모든 선택을 비교합니다. 연습 중에는 내 선택을 한 수씩 되돌릴 수 있습니다.',
    'The opponent and draw are fixed. Suggestions compare every remaining choice. In practice you can take back your own moves.'));
  const list = select(entry, scenarios.map((_, i) => [String(i), String(i + 1)]));
  list.setAttribute('aria-label', t('역전 연습 문제', 'Comeback puzzle'));
  const records = scenarios.map(() => 0);
  function refresh() {
    title.textContent = t('마지막 두 차례', 'Final two rounds') + ' / ★ ' +
      records.filter(n => n === 2).length + '/' + scenarios.length;
    scenarios.forEach(([theme, , opponent], i) => {
      const icon = ['', '☆ ', '★ '][records[i]];
      list.options[i].text = icon + (i + 1) + ' / ' + t(...exhibits[theme].title) + ' / ' + words.roles[opponent];
    });
  }
  function launch(index) {
    list.selectedIndex = index;
    const session = lesson(scenarios[index]);
    const banner = (root, redraw) => {
      const table = session.game.table;
      const panel = element('div', root, null, 'kc-endgame-panel');
      const end = table.phase === 'done';
      const delta = margin(table);
      element('strong', panel, (index + 1) + '/' + scenarios.length +
        t(' / 시작 격차 ', ' / Starting gap ') + signed(session.initial) +
        t(' / 금별 목표 ', ' / Gold target ') + signed(session.target));
      if (end) {
        const medal = delta === session.target ? 2 : delta > 0 ? 1 : 0;
        records[index] = Math.max(records[index], medal);
        refresh();
        const result = [t('다시 도전하세요', 'Try again'), t('☆ 역전 성공', '☆ Comeback'), t('★ 최고 역전', '★ Best comeback')];
        element('output', panel, result[medal] + ' / ' + signed(delta));
      } else {
        element('p', panel, t('지금부터 가능한 최고 격차 ', 'Best margin still possible ') + signed(session.best));
      }
      const tools = element('div', panel, null, 'kc-tools');
      const undo = button(tools, t('내 선택 무르기', 'Undo my move'), () => {
        if (session.undo()) redraw();
      });
      undo.disabled = !session.depth;
      button(tools, t('역전 연습 처음부터', 'Reset comeback'), () => { session.reset(); redraw(); });
      if (end) button(tools, t('다음 역전 문제', 'Next comeback'), () => launch((index + 1) % scenarios.length));
    };
    enter(session.game, { session, banner });
  }
  button(entry, t('역전 연습 시작', 'Start comeback'), () => launch(list.selectedIndex));
  refresh();
}
