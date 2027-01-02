import { notice } from '../journal/archive.js';
import { tiles } from '../journal/tiles.js';
import { button, element, select } from '../../directory-controls.js';
import { etched } from './tiles.js';
import { work } from './work.js';
import { grid } from './grid.js';
import { drawTile } from './draw.js';
import { wall } from './preview.js';

export function studio(root, t, name, shelf) {
  let archive;
  let page, current, guest;
  const nav = element('div', root, null, 'kc-tools kc-panels');
  const solve = button(nav, t('벽화 단서 풀기', 'Solve'), () => show('solve'));
  const design = button(nav, t('직접 그리기', 'Draw'), () => show('draw'));
  const collectionTab = button(nav, t('벽화 감상', 'Wall'), () => show('wall'));
  const panel = element('div', root, null, 'kc-tile-panel');
  const designPanel = element('div', root, null, 'kc-tile-panel kc-tile-maker');
  const wallPanel = element('div', root, null, 'kc-tile-panel kc-wall');
  const picker = select(panel, [[0, t('벽화 선택', 'Choose a tile')]]);
  picker.onchange = () => {
    page.selected = Number(picker.value);
    load();
  };
  const saved = element('small', root, null, 'kc-save-state');
  const open = grid(panel, t, (finished, cells) => {
    if (!finished) {
      notice(saved, t, archive.commit());
      ending.textContent = '';
      next.hidden = true;
      return;
    }
    if (!current.done) {
      current.done = true;
      current.cells = cells;
      choices();
    }
    notice(saved, t, archive.commit());
    ending.textContent = current.motif ?
      t(...current.motif.name) + ' / ' + t(...current.motif.text) : t('도안을 되찾았습니다.', 'Design recovered.');
    next.hidden = false;
    next.textContent = page.list.every(item => item.done) ?
      t('전시 보기', 'View wall') : t('다음 벽화', 'Next tile');
  });
  const ending = element('strong', panel, null, 'kc-tile-end');
  ending.setAttribute('role', 'status');
  const next = button(panel, '', () => {
    const list = page.list;
    for (let k = 1; k <= list.length; k++) {
      const index = (page.selected + k) % list.length;
      if (list[index].done) continue;
      page.selected = index;
      load();
      picker.focus();
      return;
    }
    show('wall');
    collectionTab.focus();
  });
  const count = element('strong', wallPanel);
  const canvas = element('canvas', wallPanel);
  canvas.setAttribute('role', 'img');
  const wallTools = element('div', wallPanel, null, 'kc-tools');
  button(wallTools, t('이전 그림', 'Previous'), () => browse(-1));
  button(wallTools, t('다음 그림', 'Next'), () => browse(1));
  const title = element('p', wallPanel, null, 'kc-brief');
  const visit = button(wallPanel, t('선택한 벽화 열기', 'Open selected tile'), () => {
    page.selected = page.focus;
    show('solve');
    picker.focus();
  });
  element('small', wallPanel, t('기본 도안 12개만 전시됩니다. 직접 그리거나 받은 도안은 코드로 보관하세요.',
    'Only the twelve studio tiles go on the wall. Keep a code for your custom designs.'));

  drawTile(designPanel, t, (code, plan) => {
    if (guest?.code !== code) guest = { code, game: work(plan) };
    page.selected = page.list.length;
    show('solve');
    picker.focus();
  });

  function browse(direction) {
    page.focus = (page.focus + direction + page.list.length) % page.list.length;
    const piece = page.list[page.focus];
    const completed = page.list.filter(item => item.done);
    count.textContent = name(page.book.row) + ' / ' + completed.length + '/' + page.list.length;
    wall(canvas, page.list, page.focus);
    canvas.setAttribute('aria-label', count.textContent + ' ' + completed.map(item => t(...item.motif.name)).join(', '));
    title.textContent = (page.focus + 1) + ' / ' + (piece.done ?
      t(...piece.motif.name) + ' / ' + t(...piece.motif.text) :
      t('비어 있는 자리입니다.', 'An empty space on the wall.'));
    visit.textContent = piece.done ? t('완성한 그림 열기', 'Open finished tile') : t('이 그림 풀기', 'Solve this tile');
  }

  function choices() {
    picker.replaceChildren();
    const options = guest ? [...page.list, guest] : page.list;
    options.forEach((item, i) => {
      const n = item.motif?.width ?? item.game.plan.width;
      const label = item.motif ? (i + 1) + ' / ' + (item.done ? t(...item.motif.name) :
        t(...item.order.form.title)) : t('받은 그림', 'Shared design');
      const option = element('option', picker, (item.done ? '✓ ' : '') + label + ' / ' + n + '×' + n);
      option.value = String(i);
    });
    picker.value = String(page.selected);
  }

  function load() {
    current = page.list[page.selected] ?? guest;
    if (!current.game) current.game = work(etched(current.motif));
    if (current.motif) page.focus = page.selected;
    choices();
    open(current.game);
  }
  function show(mode) {
    panel.hidden = mode !== 'solve';
    designPanel.hidden = mode !== 'draw';
    wallPanel.hidden = mode !== 'wall';
    for (const [key, part] of [[solve, panel], [design, designPanel], [collectionTab, wallPanel]]) {
      key.setAttribute('aria-pressed', String(!part.hidden));
    }
    if (!panel.hidden) load();
    if (!wallPanel.hidden) browse(0);
  }

  return (book, mode) => {
    archive = shelf(book, 'mural', tiles);
    page = archive.data;
    if (mode !== undefined) page.selected = mode;
    show('solve');
  };
}
