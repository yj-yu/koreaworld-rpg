import { button, element } from '../../directory-controls.js';
import { timeline } from './history.js';
import { notice } from '../journal/archive.js';
import { rays } from './plan.js';
import { miniatures, profile, renderHall } from './hall.js';

const modes = [
  ['첫 배치', 'First layout'],
  ['빈 전시장', 'Empty hall'],
  ['사라진 표지', 'Lost signs'],
];
const edges = [
  ['위', 'Top'], ['오른쪽', 'Right'], ['아래', 'Bottom'], ['왼쪽', 'Left'],
];
const arrows = ['↓', '←', '↑', '→'];
const cellName = id => 'ABCD'[id % 4] + (1 + Math.floor(id / 4));

export function studio(root, t, book, saved) {
  let sprites, game, key, level = 0, focus, edge, rotation;
  let current, pieces, round;
  const levels = element('div', root, null, 'kc-tools');
  const choices = modes.map((label, i) => button(levels, t(...label), () => open(i)));
  element('p', root, t('행과 열마다 1~4층을 한 번씩 놓으세요. 화살표의 숫자는 그쪽에서 보이는 전시대 수입니다. 앞보다 높은 대만 보입니다. 화살표를 누르면 옆모습을 볼 수 있습니다.',
    'Use levels 1 to 4 once in every row and column. Each arrow counts stands seen from that side. Only new record heights are visible. Tap an arrow for a side view.'));
  const grid = element('div', root, null, 'kc-ray-grid');
  const cells = [], views = [];
  function ray(id) {
    views[id] = button(grid, '', () => {
      edge = id;
      draw();
    });
  }
  for (let y = -1; y <= 4; y++) {
    for (let x = -1; x <= 4; x++) {
      if ((x < 0 || x > 3) && (y < 0 || y > 3)) element('span', grid);
      else if (y === -1) ray(x);
      else if (y === 4) ray(8 + x);
      else if (x === -1) ray(12 + y);
      else if (x === 4) ray(4 + y);
      else {
        const id = 4 * y + x;
        cells[id] = button(grid, '', () => {
          focus = id;
          edge = edge % 8 < 4 ? edge - edge % 4 + x : edge - edge % 4 + y;
          draw();
        });
      }
    }
  }
  const readout = element('output', root);
  const tools = element('div', root, null, 'kc-tools kc-heights');
  const values = [1, 2, 3, 4, 0].map(value => button(tools, value ? String(value) : t('비우기', 'Clear'), () => {
    if (game.set(focus, value)) draw(true);
  }));
  const edits = element('div', root, null, 'kc-tools kc-edits');
  const undo = button(edits, t('무르기', 'Undo'), () => { if (game.back(false)) draw(true); });
  const redo = button(edits, t('다시 진행', 'Redo'), () => { if (game.back(true)) draw(true); });
  const help = button(edits, t('한 칸 풀이', 'Solve one cell'), () => {
    const state = game.state;
    const problem = state.wrong >= 0;
    focus = problem ? state.wrong : state.next;
    edge = focus % 4;
    const n = game.plan.solution[focus];
    game.set(focus, n);
    draw(true);
    message.textContent = cellName(focus) + ' → ' + n + ' / ' +
      (problem ? t('완성할 수 없는 높이를 고쳤습니다.', 'Corrected a height that prevents a solution.') :
        state.options[focus].size === 1 ? t('가로와 세로 조건을 모두 만족하는 유일한 높이입니다.',
          'Only this height fits both crossing lines.') :
          t('전체 배치를 완성할 수 있는 높이입니다.', 'This height allows the full grid to be completed.'));
  });
  const message = element('output', root);
  const side = element('canvas', root);
  side.setAttribute('role', 'img');
  const caption = element('small', root);
  const stage = element('canvas', root);
  stage.setAttribute('role', 'img');
  const turn = element('div', root, null, 'kc-tools kc-viewpoint');
  button(turn, t('전시장 회전', 'Rotate hall'), () => {
    rotation = (rotation + 1) % 4;
    draw(true);
  });
  const link = element('a', turn, t('전시장 그림 저장', 'Save hall image'));
  link.download = 'moonware-hall.png';
  const review = timeline(root, t, () => draw(true));
  const storage = element('small', root);
  element('small', root, t('최근 퍼즐 24개를 보관합니다. 각 퍼즐에서 최대 96수를 되돌릴 수 있습니다. 되돌린 뒤 높이를 바꾸면 이후 수가 사라집니다.',
    'Keep up to 24 puzzles and rewind up to 96 moves each. Changing a height after rewinding replaces later moves.'));

  function draw(changed = false) {
    if (changed) {
      round.rotation = rotation;
      book.remember(round);
      saved();
    }
    review(game, sprites, rotation);
    notice(storage, t, book.mode);
    const { row, state, plan } = game;
    choices.forEach((key, i) => key.setAttribute('aria-pressed', String(i === level)));
    cells.forEach((key, i) => {
      key.textContent = row[i] || '-';
      key.className = plan.start[i] ? 'kc-fixed' : 'kc-adjust';
      key.classList.toggle('kc-slice', rays[edge].includes(i));
      key.setAttribute('aria-pressed', String(i === focus));
      key.setAttribute('aria-label', cellName(i) + ' / ' + (row[i] || t('빈칸', 'Empty')) +
        (plan.start[i] ? t(' / 고정', ' / Fixed') : ''));
    });
    function describe(i) {
      return t(...edges[Math.floor(i / 4)]) + ' ' + (1 + i % 4) + ' / ' + (plan.clues[i] || '?');
    }
    views.forEach((key, i) => {
      const invalid = state.blocked.has(i % 8);
      key.className = invalid ? 'kc-ray kc-invalid' : 'kc-ray';
      key.setAttribute('aria-pressed', String(i === edge));
      key.setAttribute('aria-label', describe(i) + (invalid ? t(' / 모순', ' / Conflict') : ''));
      key.textContent = arrows[Math.floor(i / 4)] + (plan.clues[i] || '?');
    });
    values.forEach(key => { key.disabled = !!plan.start[focus]; });
    undo.disabled = !game.undo;
    redo.disabled = !game.redo;
    help.disabled = state.done;
    message.textContent = '';
    readout.textContent = state.done ? t('시야 조건 달성 / 전시장 완성', 'All sightlines met / Hall complete') :
      cellName(focus) + (plan.start[focus] ? t(' / 고정', ' / Fixed') : '') + ' / ' + state.filled + '/16' +
      (state.blocked.size ? t(' / 불가능한 줄 ', ' / Impossible lines ') + state.blocked.size : '');
    const lit = profile(side, row, edge, sprites);
    caption.textContent = describe(edge) + t(' / 지금 보이는 칸 ', ' / Currently visible ') +
      (rays[edge].filter((_, i) => lit[i]).map(cellName).join(', ') || '-');
    side.setAttribute('aria-label', caption.textContent);
    renderHall(stage, row, sprites, rotation, state.done ? -1 : focus, state.done ? -1 : edge);
    stage.setAttribute('aria-label', t('전시장 ', 'Hall ') + (rotation * 90) + '° / ' + row.join(' '));
    link.hidden = !state.done;
    if (state.done) link.href = stage.toDataURL('image/png');
    else link.removeAttribute('href');
  }

  function open(id) {
    round = book.find(current, pieces, id);
    level = round.level;
    game = round.game;
    focus = game.row.findIndex(n => !n);
    if (focus < 0) focus = game.plan.start.indexOf(0);
    edge = focus % 4;
    rotation = round.rotation;
    draw();
  }
  return (theme, line, requestedLevel) => {
    current = theme;
    pieces = line;
    const next = theme + '/' + pieces.map(p => p.key).join('/');
    if (next !== key) sprites = miniatures(pieces);
    key = next;
    open(requestedLevel);
  };
}
