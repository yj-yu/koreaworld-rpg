import { laboratory } from './laboratory.js';
import { workbench } from './workbench.js';
import { element, button, select } from '../../directory-controls.js';
import { shelf } from './porcelain.js';
import { rankings } from './match.js';

export function standings(parent, table, words, t) {
  const list = element('div', parent, null, 'kc-draft-scores');
  for (const entry of rankings(table)) {
    const card = element('details', list);
    const name = words.player(entry.id);
    element('summary', card, entry.rank + '. ' + name + ' / ' + entry.total + t('점', ' pts'));
    element('p', card, words.breakdown(entry));
    const display = element('div', card);
    const board = table.boards[entry.id];
    const light = cells => {
      display.replaceChildren();
      shelf(display, board, table.exhibit, words, null, cells);
    };
    const choices = [[[], t('전체 진열', 'Entire shelf')]];
    for (const group of [...entry.lines, ...entry.bonds]) {
      const reason = [group.colors && t('무늬', 'Pattern'), group.shapes && t('형태', 'Form')].filter(Boolean).join(' + ');
      choices.push([group.cells, group.cells.map(words.cell).join('-') + ' ' + reason + ' +' + group.value]);
    }
    if (entry.featured.length) choices.push([entry.featured, '★ +' + entry.stars]);
    const picker = select(card, choices.map(([, label], i) => [String(i), label]));
    picker.setAttribute('aria-label', name + t(' 점수 해설', ' score detail'));
    picker.onchange = () => light(choices[picker.selectedIndex][0]);
    card.ontoggle = () => {
      if (card.open) picker.onchange();
    };
  }
}

export function playback(root, game, words, t, resume) {
  const start = element('div', root, null, 'kc-draft-replay');
  const final = rankings(game.table);
  const winners = final.filter(row => row.rank === 1).map(row => words.player(row.id));
  element('strong', start, t('전시회 우승 ', 'Exhibition winners ') + winners.join(', ') + ' / ' + final[0].total);
  const code = element('textarea', start);
  code.value = game.code;
  code.readOnly = true;
  code.setAttribute('aria-label', t('완주 대국 코드', 'Completed match code'));
  button(start, t('기록 코드 선택', 'Select match code'), () => { code.focus(); code.select(); });
  element('small', start, t('코드를 복사해 두면 다시 볼 수 있습니다. 닫으면 대국 기록은 사라집니다.',
    'Copy the code to watch again. Closing the studio clears this match.'));
  const position = element('output', start);
  const bar = element('input', start);
  bar.type = 'range';
  bar.min = '0';
  bar.max = bar.value = String(game.size);
  bar.setAttribute('aria-label', t('대국 복기 순서', 'Match replay step'));
  const tools = element('div', start, null, 'kc-tools');
  const prev = button(tools, t('한 수 전', 'Previous move'), () => show(Number(bar.value) - 1));
  const next = button(tools, t('한 수 뒤', 'Next move'), () => show(Number(bar.value) + 1));
  const players = element('div', start);
  if (resume) {
    const round = select(start, Array.from({ length: 9 }, (_, i) => [String(i), t('다시 둘 차례 ', 'Retry round ') + (i + 1)]));
    button(start, t('이 차례부터 다시 두기', 'Branch from round'), () => resume(game.branch(round.selectedIndex)));
  }
  function show(i) {
    bar.value = String(i);
    prev.disabled = i === 0;
    next.disabled = i === game.size;
    const frame = game.frame(i);
    position.textContent = i + '/' + game.size + ' / ' + words.event(frame);
    const opened = Array.from(players.querySelectorAll('details[open]')).map(row => row.dataset.player);
    players.replaceChildren();
    standings(players, frame.table, words, t);
    const scores = rankings(frame.table);
    players.querySelectorAll('details').forEach((row, j) => {
      row.dataset.player = String(scores[j].id);
      row.open = opened.length ? opened.includes(row.dataset.player) : scores[j].id === (frame.actor ?? final[0].id);
    });
  }
  bar.oninput = () => show(Number(bar.value));
  show(game.size);
  workbench(root, game, words, t);
  laboratory(root, game, words, t);
}
