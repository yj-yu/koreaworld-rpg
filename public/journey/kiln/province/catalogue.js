import { button, element, select } from '../../directory-controls.js';
import { themes } from './selection.js';

export function recent(root, t, name, items, book, resume) {
  const drawer = element('details', root, null, 'kc-shows-recent');
  const title = element('summary', drawer);
  const menu = select(drawer, [['', t('저장한 전시장', 'Saved halls')]]);
  const list = element('ol', drawer);
  element('small', drawer, t('불러오면 해당 주제의 배치가 바뀝니다. 완성한 그릇은 유지됩니다.',
    'Loading replaces the layout for that theme. Your finished pieces are kept.'));
  const recall = button(drawer, t('이 배치 이어 하기', 'Resume this layout'), () => {
    const round = book.data.rounds.find(r => id(r) === menu.value);
    if (round && book.recover(round)) {
      drawer.open = false;
      resume(round);
    }
  });
  const index = new Map(items.map(item => [item.key, item]));
  const id = round => round.key + ':' + round.level;
  function preview() {
    list.replaceChildren();
    const round = book.data.rounds.find(r => id(r) === menu.value);
    recall.disabled = !round;
    if (!round) return;
    for (const key of round.keys) {
      const item = index.get(key);
      element('li', list, name(item.row) + ' / ' + t(...item.order.form.title));
    }
  }
  menu.onchange = preview;
  return () => {
    const { rounds } = book.data;
    drawer.hidden = !rounds.length;
    title.textContent = t('최근 시야 퍼즐 ', 'Recent sightline puzzles ') + rounds.length + '/24';
    const selected = menu.value;
    menu.replaceChildren();
    for (const round of rounds) {
      const { theme, level, game } = round;
      const status = game.row.every((n, i) => n === game.plan.solution[i]) ? '✓' :
        game.row.filter(Boolean).length + '/16';
      const label = t(...themes[theme]) + ' / ' + t('난도 ', 'Level ') + (level + 1) + ' / ' + status;
      element('option', menu, label, '').value = id(round);
    }
    if (rounds.some(r => id(r) === selected)) menu.value = selected;
    preview();
  };
}
