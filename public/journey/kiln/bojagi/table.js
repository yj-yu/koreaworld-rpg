import { element, button } from '../../directory-controls.js';
import { swatches, arrows as symbols } from './cloth.js';
import { pigments } from '../ornament.js';
import { fold, face, spread, wrapping } from './fold.js';

export function wrappingTable(parent, t, send) {
  const panel = element('details', parent, null, 'kc-cloth');
  element('summary', panel, t('조각보로 포장하기', 'Wrap in patchwork cloth'));
  const body = element('div', panel);
  let current;
  panel.ontoggle = () => {
    if (panel.open && !body.childElementCount) play(body, t, current, send);
  };
  return order => {
    if (order === current) return;
    current = order;
    panel.open = false;
    body.replaceChildren();
  };
}

function play(root, t, order, send) {
  const color = swatches(order);
  const ink = pigments[order.glaze].ink;
  root.style.setProperty('--seam', 'rgb(' + ink.join(',') + ')');
  const arrows = [
    t('왼쪽을 오른쪽으로', 'Left over right'), t('오른쪽을 왼쪽으로', 'Right over left'),
    t('위를 아래로', 'Top over bottom'), t('아래를 위로', 'Bottom over top'),
  ];
  element('p', root, t('반씩 네 번 접어 견본의 숫자와 뒷면(−)을 맞추세요. 접힌 조각은 순서와 부호가 뒤집힙니다.',
    'Fold in half four times. Match the numbers and reverse sides (−) in the sample. Each fold reverses both stack order and signs.'));
  const title = element('strong', root);
  const samples = element('div', root, null, 'kc-swatches');
  const board = element('div', root, null, 'kc-patches');
  const layers = element('div', root, null, 'kc-tools');
  const history = element('p', root);
  const keys = element('div', root, null, 'kc-tools kc-flaps');
  const moves = arrows.map((label, id) => {
    const b = button(keys, symbols[id] + ' ' + label, () => {
      const next = fold(stack.at(-1), id);
      if (!next) return;
      stack.push(next);
      path.push(id);
      render();
    });
    return b;
  });
  const actions = element('div', root, null, 'kc-tools');
  const undo = button(actions, t('한 번 펴기', 'Unfold once'), () => {
    if (!path.length) return;
    stack.pop();
    path.pop();
    render();
  });
  const help = button(actions, t('접는 순서 힌트', 'Folding hint'), () => {
    const step = puzzle.hint(path);
    status.textContent = step.undo
      ? t('먼저 펼 횟수 ', 'Unfold first, times ') + step.undo
      : arrows[step.move];
  });
  const ship = button(actions, t('포장한 그릇 싣기', 'Load wrapped piece'), () => {
    if (puzzle.matches(stack.at(-1))) send(order, { round, code: path.join('') });
  });
  const again = button(actions, t('다른 견본', 'Another sample'), () => start((round + 1) % 96));
  const status = element('p', root);
  status.setAttribute('role', 'status');
  let round, puzzle, stack, path, depth;

  function paint(grid, sheet, layer) {
    grid.replaceChildren();
    grid.style.gridTemplateColumns = 'repeat(' + sheet[0].length + ', 1fr)';
    for (const patch of face(sheet, layer)) {
      const n = Math.abs(patch) - 1;
      const tile = element('span', grid, patch < 0 ? '−' + (n + 1) : n + 1);
      tile.style.backgroundColor = color(patch);
      if (patch < 0) tile.className = 'back';
    }
  }
  function start(index) {
    round = index;
    puzzle = wrapping(order, round);
    stack = [spread()];
    path = [];
    samples.replaceChildren();
    title.textContent = t('포장 견본 ', 'Wrapping sample ') + (round + 1);
    for (const d of puzzle.depths) {
      const swatch = element('div', samples);
      element('div', swatch, t('위에서 ', 'Layer from top ') + (d + 1));
      paint(element('div', swatch, null, 'kc-patches'), puzzle.target, d);
    }
    render();
  }
  function showLayer() {
    paint(board, stack.at(-1), depth);
    for (const b of layers.children) b.setAttribute('aria-pressed', String(Number(b.value) === depth));
  }
  function render() {
    const sheet = stack.at(-1);
    const win = puzzle.matches(sheet);
    depth = 0;
    layers.replaceChildren();
    if (puzzle.depths.length > 1) {
      for (const d of puzzle.depths) {
        const b = button(layers, t('위에서 ', 'Layer from top ') + (d + 1), () => {
          depth = d;
          showLayer();
        });
        b.value = d;
        b.disabled = d >= sheet[0][0].length;
      }
    }
    showLayer();
    history.textContent = path.length + '/4 ' + path.map(i => symbols[i]).join(' ');
    moves.forEach((b, i) => b.disabled = (i < 2 ? sheet[0].length : sheet.length) <= 2);
    undo.disabled = !path.length;
    help.disabled = win;
    ship.hidden = again.hidden = !win;
    status.textContent = win ? t('매듭 완성! ', 'Parcel tied! ') + t(...order.form.title)
      : path.length === 4 ? t('견본과 다른 층이 있어요. 한 번 펴 보세요.', 'A layer differs. Unfold and try again.') : '';
  }
  start(0);
}
