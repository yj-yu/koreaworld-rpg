import { button, element } from '../../directory-controls.js';
import { editor, encode, imported } from './folio.js';
import { cellName, keyboard } from './grid.js';

export function drawTile(root, t, play) {
  const art = editor();
  const tools = css => element('div', root, null, 'kc-tools ' + css);
  element('p', root, t('칸을 눌러 그림을 만드세요. 빈 곳과 칠한 곳을 모두 남겨야 합니다. 닫기 전에 도안 코드를 복사해 두세요.',
    'Tap to draw. Leave at least one blank and one painted square. Copy the design code before closing.'), 'kc-brief');
  const sizes = tools('kc-tile-sizes');
  const tabs = [5, 7, 9].map(n => button(sizes, n + '×' + n, () => {
    art.open(n);
    build();
  }));
  const board = element('div', root, null, 'kc-tile-draw');
  const actions = tools('kc-print');
  const back = button(actions, t('뒤로', 'Undo'), () => { art.undo(); paint(); });
  const forward = button(actions, t('다시', 'Redo'), () => { art.redo(); paint(); });
  for (const [op, ko, en] of [
    ['spin', '회전', 'Rotate'], ['mirror', '좌우', 'Reflect'],
    ['invert', '반전', 'Invert'], ['clear', '초기화', 'Clear'],
  ]) button(actions, t(ko, en), () => { art.edit(op); paint(); });
  function input(label) {
    const el = element('input', root);
    el.type = 'text';
    el.maxLength = 40;
    el.autocomplete = 'off';
    el.spellcheck = false;
    el.setAttribute('aria-label', label);
    el.placeholder = label;
    return el;
  }
  const code = input(t('내 벽화 코드', 'My tile code'));
  code.readOnly = true;
  code.onclick = () => code.select();
  const launch = button(root, t('내 도안 풀기', 'Play my design'), () => load(code.value));
  const inbox = input(t('받은 벽화 코드', 'Received tile code'));
  button(root, t('받은 도안 풀기', 'Play shared design'), () => load(inbox.value));
  const warning = element('div', root, null, 'kc-warning');
  warning.setAttribute('role', 'status');
  function load(value) {
    const plan = imported(value);
    if (!plan) {
      warning.textContent = t('벽화 코드를 확인하세요. 작성한 그림은 그대로입니다.',
        'Check the tile code. Your drawing is unchanged.');
      return;
    }
    warning.textContent = '';
    play(value.trim().toUpperCase(), plan);
  }
  let cells;
  function build() {
    board.replaceChildren();
    const n = art.width;
    board.style.setProperty('--squares', n);
    cells = art.cells.map((_, id) => {
      const key = button(board, '', () => { art.edit('flip', id); paint(); });
      key.setAttribute('aria-label', cellName(id, n, t));
      return key;
    });
    tabs.forEach((key, i) => key.setAttribute('aria-pressed', String([5, 7, 9][i] === n)));
    keyboard(board, cells, n);
    paint();
  }
  function paint() {
    const values = art.cells;
    cells.forEach((key, i) => {
      key.classList.toggle('kc-ink', values[i] === 1);
      key.setAttribute('aria-pressed', String(values[i] === 1));
    });
    back.disabled = !art.canUndo;
    forward.disabled = !art.canRedo;
    code.value = encode(values) || '';
    launch.disabled = !code.value;
  }
  build();
}
