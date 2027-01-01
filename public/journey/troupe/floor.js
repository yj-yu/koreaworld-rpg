import { button, element } from '../directory-controls.js';
import { arrows, blocked, cellName, cross, directions, neighbor } from './blocking.js';

const symbols = {
  k: ['열쇠', 'Key'],
  K: ['잠긴 문', 'Locked door'],
  '%': ['약한 발판', 'Fragile step'],
  '#': ['가림막', 'Screen wall'],
  '+': ['조명 스위치', 'Lamp switch'],
  '|': ['밝은 문', 'Light gate'],
  '!': ['어두운 문', 'Dark gate'],
  '=': ['홀수 문', 'Odd door'],
  ':': ['짝수 문', 'Even door'],
  '~': ['미끄러운 얼음', 'Ice'],
  '*': ['관객의 별', 'Audience star'],
  '@': ['출발점', 'Entrance'],
  '.': ['무대 바닥', 'Stage floor'],
};
const glyph = { k: '⚿', K: '▣', '%': '⌁', '#': '■', '+': '☼', '|': '☀', '!': '☾', '=': 'Ⅰ', ':': 'Ⅱ', '~': '≈', '*': '★', '@': '◇', '.': '' };
const compass = [['위', 'Up'], ['오른쪽', 'Right'], ['아래', 'Down'], ['왼쪽', 'Left']];

function mark(t, char, state) {
  if (char === 'k' && state.key) return ['✓', t('열쇠 획득', 'Key collected')];
  if (char === 'K' && state.key) return ['□', t('열린 문', 'Unlocked door')];
  if (char === '*' && state.gift) return ['☆', t('받은 별', 'Collected star')];
  if (symbols[char]) return [glyph[char], t(...symbols[char])];
  const wind = '^>v<'.indexOf(char);
  if (wind >= 0) return [arrows[wind], t('바람 ', 'Draft ') + t(...compass[wind])];
  return [char, t('표지 ', 'Mark ') + char];
}

function explain(box, t, board) {
  element('p', box, t('동그라미가 인형입니다. 화살표나 방향키로 움직여 숫자를 순서대로 밟으세요. 번호가 다음 차례가 아니면 그냥 지나갑니다. 마지막 번호를 밟으면 장면이 끝납니다.',
    'Move the circle with the arrow buttons or keys. Visit numbers in order. Out-of-order numbers are ordinary floor. The last number ends the scene.'));
  element('p', box, t('마지막 번호 전에 별을 챙기면 관객 요청을 이룹니다. 별 없이 마치면 한 점, 별과 함께라면 두 점, 권장 동작 수 이내에 별도 챙기면 세 점입니다.',
    'Collect the star before the final number to fulfil a request. Earn one point for finishing, two with the star, and three with the star within the move budget.'));
  element('p', box, t('첫 세 장면에서 별 세 개, 두 개, 하나 이하에 따라 마지막 장면이 달라집니다. 힌트는 남은 최단 경로의 첫 방향만 표시하며 감점은 없습니다.',
    'Three, two, or fewer stars in the first three scenes lead to different finales. Hints reveal just the first direction of a shortest route without penalty.'));
  if (/[<>v^]/.test(board.cells)) element('p', box, t('바람 화살표는 인형을 다음 칸까지 밀어냅니다. 끝이 막힌 바람길은 들어갈 수 없습니다.',
    'Arrows push you into the next cell. A draft that ends in a wall cannot be entered.'));
  if (board.cells.includes('k')) element('p', box, t('⚿ 열쇠를 주우면 ▣ 문이 모두 열립니다. 장면이 끝날 때까지 유지됩니다.',
    'Pick up ⚿ to open all ▣ doors for this scene.'));
  if (board.cells.includes('%')) element('p', box, t('⌁ 발판은 떠날 때 무너집니다. 되돌아갈 길을 먼저 확인하세요.',
    'A ⌁ step collapses once you leave it. Plan a way back.'));
  if (board.cells.includes('~')) element('p', box, t('얼음 위에서는 마른 땅에 닿거나 다음 칸이 막힐 때까지 같은 방향으로 미끄러집니다.',
    'Slide across ice until reaching dry floor or a blocked cell.'));
  if (board.cells.includes('+')) element('p', box, t('☼ 스위치를 밟을 때마다 조명이 바뀝니다. ☀ 문은 불을 켜고, ☾ 문은 불을 끄고 지나갑니다.',
    '☼ toggles the lamp. Cross ☀ gates in light and ☾ gates in darkness.'));
  if (/[=:]/.test(board.cells)) element('p', box, t('Ⅰ 문은 홀수 번째 동작에, Ⅱ 문은 짝수 번째 동작에 열립니다. 여러 칸을 미끄러져도 한 동작입니다.',
    'Ⅰ opens on odd moves and Ⅱ on even moves. Sliding through multiple cells counts as one move.'));
}

export function floor(parent, t, redraw) {
  const box = element('div', parent, null, 'st-floor');
  const instructions = element('details', box);
  element('summary', instructions, t('동선과 결말 규칙', 'Routes and endings'));
  const guide = element('div', instructions);
  const brief = element('div', box, null, 'st-audience');
  const meter = element('output', box);
  const grid = element('div', box, null, 'st-cues');
  const compassBar = element('div', box, null, 'st-arrows');
  const actions = element('div', box, null, 'st-tools st-blocking-tools');
  const notice = element('output', box);
  notice.setAttribute('aria-live', 'polite');
  const undo = button(actions, t('동선 무르기', 'Undo step'), () => change(run.game.undo()));
  const redo = button(actions, t('동선 되살리기', 'Redo step'), () => change(run.game.redo()));
  button(actions, t('별길 힌트', 'Star hint'), () => hint(true));
  button(actions, t('완주 힌트', 'Finish hint'), () => hint(false));
  button(actions, t('이 장면 다시', 'Reset scene'), () => change(run.restart()));
  let run, lastBoard;
  const cells = Array.from({ length: 35 }, (_, at) => {
    const tile = button(grid, '', () => {
      const dir = directions.find(key => neighbor(run.game.status.at, key) === at);
      if (dir) move(dir);
    });
    tile.tabIndex = -1;
    return tile;
  });
  const keys = directions.map((key, i) => {
    const control = button(compassBar, arrows[i], () => move(key));
    control.setAttribute('aria-label', t(...compass[i]));
    return control;
  });
  function hint(gift) {
    const path = run.game.hint(gift);
    if (!path) {
      notice.textContent = run.game.status.complete && (!gift || run.game.status.gift) ?
        t('이미 이 장면을 마쳤습니다.', 'This scene is already complete.') :
        t('이 상태에서는 불가능합니다. 한 수 무르거나 장면을 다시 시작하세요.',
          'No route from here. Undo a move or reset this scene.');
      return;
    }
    const dir = directions.indexOf(path[0]);
    notice.textContent = arrows[dir] + ' ' + t(...compass[dir]) +
      t(' / 남은 최소 동작 ', ' / Minimum moves left ') + path.length;
  }
  function change(ok) {
    notice.textContent = '';
    if (ok) redraw();
  }
  function move(direction) {
    if (!run?.game || box.hidden) return;
    if (!run.game.move(direction)) {
      notice.textContent = t('지금은 이 방향으로 갈 수 없습니다.', 'Cannot move that way now.');
      return;
    }
    change(true);
  }
  box.onkeydown = event => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const dir = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(event.key);
    if (dir < 0) return;
    event.preventDefault();
    move(directions[dir]);
  };
  grid.tabIndex = 0;
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', t('방향키로 움직이는 동선판', 'Route board, use the arrow keys'));
  function present(next) {
    run = next;
    box.hidden = !run.game;
    if (!run.game) return;
    const { board, status } = run.game;
    if (lastBoard !== board) {
      lastBoard = board;
      notice.textContent = '';
      guide.replaceChildren();
      explain(guide, t, board);
    }
    brief.textContent = (status.gift ? t('★ 요청 달성 / ', '★ Granted / ') : t('☆ 관객 요청 / ', '☆ Request / ')) +
      t(...run.scene.request);
    const target = board.stops[status.next];
    meter.textContent = cellName(status.at) + ' / ' + (status.complete ?
      '★'.repeat(status.stars) : t('다음 ', 'Next ') + (status.next + 1) + ' ' + cellName(target)) +
      t(' / 동작 ', ' / Moves ') + status.moves + ' / ' + status.budget +
      (board.cells.includes('+') ? status.light ? ' / ☀' : ' / ☾' : '') +
      (/[=:]/.test(board.cells) ? status.phase ? ' / Ⅱ' : ' / Ⅰ' : '');
    const accessible = new Map();
    for (const [i, dir] of directions.entries()) {
      const step = cross(board, status, dir);
      keys[i].disabled = !step || status.moves >= 120;
      if (!keys[i].disabled) accessible.set(neighbor(status.at, dir), dir);
    }
    for (const [at, tile] of cells.entries()) {
      const char = board.cells[at];
      const [sign, description] = mark(t, char, status);
      const active = at === status.at;
      const shut = blocked(board, status, at);
      const passed = /[1-4]/.test(char) && Number(char) <= status.next;
      tile.textContent = active ? '●' : char === '%' && shut ? '×' : passed ? '✓' : sign;
      tile.className = active ? 'st-here' : shut ? 'st-shut' : target === at ? 'st-target' :
        at === board.request && !status.gift ? 'st-star' : passed ? 'st-passed' : '';
      tile.disabled = !accessible.has(at);
      const name = cellName(at) + ' / ' + description + (active ? t(' / 현재 위치', ' / Current position') : '') +
        (shut ? t(' / 닫힘', ' / Closed') : '');
      tile.setAttribute('aria-label', name);
      tile.title = name;
    }
    undo.disabled = !run.game.canUndo;
    redo.disabled = !run.game.canRedo;
  }
  return { box, present };
}
