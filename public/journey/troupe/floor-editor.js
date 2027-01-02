import { showFloors } from './floor-album.js';
import { button, element, select } from '../directory-controls.js';
import { galleryPlan } from './exhibition.js';
import {
  blankFloor, floorHistory, floorFault, paint, stamp, transformFloor, resizeFloor,
  rowsOf, survey, readInvite, invite,
} from './floor-draft.js';
import { trialRoom } from './floor-trial.js';

const errors = {
  entrance: ['입구를 놓으세요.', 'Place an entrance.'],
  exit: ['출구를 놓으세요.', 'Place an exit.'],
  switch: ['문과 같은 소문자 스위치가 필요합니다.', 'Add the matching lowercase switch.'],
  order: ['작품은 1부터 빠짐없이 놓으세요.', 'Number exhibits consecutively from 1.'],
  colour: ['칸을 번갈아 칠하면 양 끝의 색이 맞지 않습니다. 입구나 출구를 옆으로 옮겨 보세요.',
    'Endpoints do not fit the alternating colours. Try moving an endpoint one tile.'],
  stranded: ['외딴 칸이나 막다른 구간이 있습니다.', 'Look for isolated tiles or dead ends.'],
  blocked: ['입구를 막는 장치를 옮기세요.', 'Clear a path from the entrance.'],
};
const symbols = { '.': '□', '#': '■', '@': '◎', '!': '⚑', '^': '↑', '>': '→', v: '↓', '<': '←' };

export function floorEditor(parent, t, current, archive) {
  const history = floorHistory(blankFloor(3, 3));
  const root = element('details', parent, null, 'st-drafter');
  element('summary', root, t('내 전시장 설계', 'Design a gallery'));
  element('small', root, t('도구를 고르고 칸을 누르세요. 입구, 출구와 기존 번호는 자리를 맞바꿉니다. 완주 후 코드를 나눌 수 있습니다.',
    'Choose a tool and tap a tile. Endpoints and existing numbers swap places. Finish a walk to share it.'));
  const tools = element('div', root, null, 'st-tools');
  const size = Array.from({ length: 7 }, (_, i) => [i + 2, String(i + 2)]);
  function dimension(label) {
    const wrap = element('label', tools, label);
    const input = select(wrap, size);
    input.setAttribute('aria-label', label);
    input.onchange = () => change(resizeFloor(history.rows, +width.value, +height.value));
    return input;
  }
  const width = dimension(t('가로 칸', 'Columns'));
  const height = dimension(t('세로 칸', 'Rows'));
  button(tools, t('빈 전시장', 'Blank gallery'), () => change(blankFloor(+width.value, +height.value)));
  button(tools, t('도시 도면 복사', 'Trace city layout'), () => change(rowsOf(current().plan)));
  const edits = element('div', root, null, 'st-tools');
  const undo = button(edits, t('수정 취소', 'Undo edit'), () => { history.undo(); render(); });
  const redo = button(edits, t('수정 복구', 'Redo edit'), () => { history.redo(); render(); });
  button(edits, t('오른쪽 회전', 'Rotate right'), () => change(transformFloor(history.rows, false)));
  button(edits, t('좌우 반전', 'Reflect'), () => change(transformFloor(history.rows, true)));
  const workspace = element('div', root, null, 'st-cabinet');
  const palette = element('div', workspace, null, 'st-matrix st-inks');
  palette.style.gridTemplateColumns = 'repeat(5, minmax(0,1fr))';
  let ink = '#', revision = 0;
  const labels = {
    '.': t('통로', 'Passage'), '#': t('기둥', 'Column'), '@': t('입구', 'Entrance'), '!': t('출구', 'Exit'),
  };
  const brushes = paint.map(mark => {
    const b = button(palette, symbols[mark] || mark, () => { ink = mark; highlight(); });
    b.setAttribute('aria-label', labels[mark] || b.textContent);
    return b;
  });
  const board = element('div', workspace, null, 'st-matrix st-tiles');
  const cue = element('small', root);
  const status = element('output', root);
  const buttons = element('div', root, null, 'st-tools');
  const analyse = button(buttons, t('경로 분석', 'Analyse routes'), run);
  const tryIt = button(buttons, t('직접 걸어 보기', 'Try walking'), () => trial.load(galleryPlan(history.rows)));
  const share = element('textarea', root);
  share.maxLength = 150;
  share.placeholder = t('전시장 도전 코드', 'Gallery challenge code');
  share.setAttribute('aria-label', share.placeholder);
  share.onfocus = () => share.select();
  const exchange = element('div', root, null, 'st-tools');
  button(exchange, t('도전 열기', 'Open challenge'), () => {
    const parsed = readInvite(share.value);
    if (!parsed) {
      status.textContent = t('도면이나 완주 기록이 올바르지 않습니다.', 'Invalid floor plan or walk.');
      return;
    }
    change(rowsOf(parsed.plan));
    trial.load(parsed.plan, parsed.example);
  });
  const trial = trialRoom(root, t, (plan, walk, assisted) => {
    share.value = invite(plan, walk.path);
    if (archive.record(share.value, assisted)) refresh();
  });
  const refresh = showFloors(root, t, archive, code => {
    share.value = code;
    change(rowsOf(readInvite(code).plan));
    trial.importCode(code);
    trial.root.scrollIntoView({ block: "nearest" });
  });
  function highlight() {
    brushes.forEach((b, i) => b.setAttribute('aria-pressed', String(ink === paint[i])));
    cue.textContent = t('사용 중인 도구 ', 'Selected tile ') + (labels[ink] || symbols[ink] || ink);
  }
  function change(rows) {
    history.change(rows);
    render();
  }
  function render() {
    revision++;
    trial.clear();
    const rows = history.rows;
    width.value = rows[0].length;
    height.value = rows.length;
    undo.disabled = !history.canUndo;
    redo.disabled = !history.canRedo;
    board.replaceChildren();
    board.style.gridTemplateColumns = 'repeat(' + width.value + ', minmax(0,1fr))';
    [...rows.join('')].forEach((mark, i) => {
      const key = button(board, symbols[mark] || mark, () => {
        change(stamp(history.rows, i, ink));
        board.children[i].focus({ preventScroll: true });
      });
      const x = i % rows[0].length, y = Math.floor(i / rows[0].length);
      key.className = mark === '#' ? 'st-over' : '@!'.includes(mark) ? 'st-met' : '';
      key.setAttribute('aria-label', [x + 1, y + 1, labels[mark] || key.textContent].join(' '));
    });
    const fault = floorFault(rows);
    status.textContent = fault ? t(...errors[fault]) : t('기초 검사 통과. 경로를 확인하세요.', 'Basic checks passed. Test the route.');
    analyse.disabled = tryIt.disabled = Boolean(fault);
    highlight();
  }
  function run() {
    const id = ++revision;
    const plan = galleryPlan(history.rows);
    const next = survey(plan);
    analyse.disabled = true;
    function update() {
      if (id !== revision) return;
      if (!root.open || !root.isConnected) {
        analyse.disabled = false;
        return;
      }
      const report = next();
      if (!report.finished) {
        status.textContent = t('탐색한 지점 ', 'Positions searched ') + report.examined;
        requestAnimationFrame(update);
        return;
      }
      analyse.disabled = false;
      status.textContent = report.exact ? t('전체 경로 수 ', 'Total routes ') : t('탐색 한도 도달 / 발견한 경로 ', 'Search limit / Routes found ');
      status.textContent += report.count;
      if (!report.best) return;
      status.textContent += t(' / 회전 범위 ', ' / Turn range ') + report.best.turns + ' ~ ' + report.longest.turns;
      for (const i of report.forks) board.children[i].classList.add('st-cross');
      if (report.forks.length) status.textContent += t(' / 금색 테두리는 갈림길입니다.', ' / Gold borders mark forks.');
    }
    update();
  }
  render();
  return root;
}
