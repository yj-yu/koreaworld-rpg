import { button, element, select } from '../../directory-controls.js';
import { notice } from '../journal/archive.js';
import { vessel } from '../vessel.js';
import { heights } from '../blueprint.js';
import { clay, styles } from './clay.js';
import { action, notebook } from './progress.js';
import { diagram, description, slice } from './sheet.js';

export function bench(root, t, storage, name, model, apply) {
  const books = new WeakMap();
  let current, log, game, slot, state, palette, design;
  const location = element('strong', root);
  const tabs = element('div', root, null, 'kc-tools kc-clay-tabs');
  const modes = styles.map((pair, i) => button(tabs, t(...pair), () => open(i)));
  element('p', root, t('세 가지 색흙을 쌓은 막대 여덟 개입니다. 도구로 한 칸씩 돌려 아래 무늬를 위의 견본에 맞추세요. 밑줄은 다른 칸, 화살표는 흙이 움직이는 방향입니다.',
    'Each of the eight rods has three layers of clay. Roll the highlighted rods one layer to match the sample above. Underlines mark differences and arrows show movement.'));
  function canvas(parent, label) {
    const image = element('canvas', parent);
    image.setAttribute('role', 'img');
    image.setAttribute('aria-label', label);
    return image;
  }
  const goal = canvas(root, t('견본', 'Sample'));
  const tray = canvas(root, t('작업대', 'Work surface'));
  const status = element('output', root);
  const menu = select(root, [['', t('흙 막대 도구', 'Rod paddle')]]);
  menu.className = 'kc-paddles';
  const controls = element('div', root, null, 'kc-tools kc-clay-controls');
  const turn = button(controls, t('굴리기', 'Roll'), () => play(Number(menu.value)));
  const hint = button(controls, t('최단 수 힌트', 'Shortest move hint'), () => {
    menu.value = String(game.hint(state));
    showTray();
    explain.textContent = t('선택된 도구로 굴려 보세요.', 'Roll with the selected paddle.');
  });
  const undo = button(controls, t('무르기', 'Undo'), () => play('undo'));
  const redo = button(controls, t('다시 진행', 'Redo'), () => play('redo'));
  const reset = button(controls, t('처음부터', 'Restart'), () => play('reset'));
  const recall = button(controls, t('최단 기록 복원', 'Recall best'), () => play('recall'));
  const free = button(controls, '', () => play('studio'));
  const explain = element('output', root);
  const saved = element('small', root);
  const finish = element('div', root, null, 'kc-clay-slice');
  const label = element('label', finish, t('단면 굴곡', 'Slice curvature'));
  const bend = element('input', label);
  bend.type = 'range';
  bend.min = '0';
  bend.max = '56';
  bend.value = '32';
  const paper = canvas(finish, t('색흙 단면', 'Marbled clay slice'));
  const image = element('a', finish, t('색흙 단면 저장', 'Save clay slice'));
  image.download = 'moonware-marbling.png';
  element('small', finish, t('굴곡은 그림에만 적용됩니다. 세 줄의 색 순서를 현재 도안의 기호로 옮깁니다.',
    'Curvature affects the image only. The three color sequences become symbols on the current design.'));
  const preview = canvas(finish, t('새 띠 미리보기', 'Preview new bands'));
  const transfer = button(finish, t('도안에 세 띠 입히기', 'Apply three bands to design'), () => {
    if (design) apply(design);
  });
  const warning = element('p', finish);
  const maze = element('details', root, null, 'kc-beads');
  element('summary', maze, t('구슬 정원 / 색흙 판 기울이기', 'Bead garden / Tilt your clay tray'));
  const rail = element('div', maze, null, 'kc-bead-game');
  let board, ticket = 0;
  maze.ontoggle = async () => {
    const turn = ++ticket;
    if (!maze.open) return board?.close();
    try {
      if (!board) {
        rail.textContent = t('난간을 놓는 중', 'Setting the rails');
        const { garden } = await import('../beads/garden.js');
        if (ticket !== turn || !rail.isConnected || !maze.open) return;
        rail.replaceChildren();
        board = garden(rail, t, storage, model, apply);
      }
      board.open(current, log.data.mode, state);
    } catch {
      board = null;
      rail.textContent = t('접었다 다시 열어 주세요.', 'Close and reopen to retry.');
    }
  };
  function print() {
    slice(paper, palette, Number(bend.value));
    image.href = paper.toDataURL('image/png');
  }
  bend.oninput = print;
  function showTray() {
    diagram(tray, palette, slot.free === null ? game.goal : null,
      turn.disabled ? null : game.tools[Number(menu.value)]);
    tray.setAttribute('aria-label', t('아래부터 ', 'Base to rim ') + description(palette));
    explain.textContent = '';
  }
  menu.onchange = showTray;
  function draw() {
    maze.open = false;
    const custom = slot.free !== null;
    state = custom ? slot.free : game.play(slot.moves);
    const done = state === 0;
    palette = game.bands(state);
    modes.forEach((key, i) => {
      const best = log.data.slots[i].best;
      key.setAttribute('aria-pressed', String(i === log.data.mode));
      key.textContent = t(...styles[i]) + (best ? ' ✓ ' + best.length : '');
    });
    status.textContent = custom ? t('자유 제작', 'Free creation') :
      t('이동 ', 'Moves ') + slot.moves.length + '/96 / ' +
      t('최단 ', 'Par ') + game.steps(game.opening) + t(' / 남은 수 ', ' / Remaining ') + game.steps(state);
    goal.hidden = custom;
    menu.disabled = turn.disabled = !custom && (done || slot.moves.length === 96);
    hint.disabled = custom || turn.disabled;
    undo.disabled = custom || !slot.moves.length;
    redo.disabled = custom || !slot.redo.length;
    reset.disabled = custom ? done : !slot.moves.length && !slot.redo.length;
    recall.hidden = free.hidden = !slot.best;
    recall.disabled = custom || done && slot.moves.length === slot.best?.length;
    free.textContent = custom ? t('퍼즐로 돌아가기', 'Return to puzzle') : t('자유 제작', 'Free creation');
    showTray();
    if (!custom && !done && slot.moves.length === 96) {
      explain.textContent = t('96수에 도달했습니다. 무르거나 다시 시작하세요.', '96 moves reached. Undo or restart.');
    }
    notice(saved, t, log.commit());
    finish.hidden = !custom && !done;
    if (finish.hidden) return;
    print();
    design = game.transfer(model(), state);
    preview.hidden = transfer.disabled = !design;
    warning.hidden = !!design;
    warning.textContent = t('반복되는 띠가 있습니다. 앞뒤 네 칸이 달라지게 다시 굴리세요.',
      'A band repeats. Roll again so the first and last four cells differ.');
    if (design) {
      vessel(preview, { form: { height: heights[design.size] }, motif: design },
        design.shape, [0, 0, 0], design.paint, 0);
    }
  }
  function play(id) {
    if (action(game, slot, id)) draw();
  }
  function open(mode) {
    log.data.mode = mode;
    slot = log.data.slots[mode];
    game = clay(current.orders[mode]);
    menu.replaceChildren();
    game.tools.forEach((tool, id) => {
      const moves = tool.map(([i, direction]) => (i + 1) + (direction > 0 ? '↓' : '↑'));
      element('option', menu, moves.join(' / ')).value = id;
    });
    diagram(goal, game.goal);
    goal.setAttribute('aria-label', t('견본 ', 'Sample ') + description(game.goal));
    draw();
  }
  return book => {
    current = book;
    location.textContent = name(book.row);
    if (!books.has(book)) books.set(book, notebook(book, storage));
    log = books.get(book);
    open(log.data.mode);
  };
}
