import { button, element, select } from '../../directory-controls.js';
import { brushes, certify, designer, diagram, issue, parse } from './blueprint.js';
import { paint, hit } from './paint.js';
import { sandbox } from './sandbox.js';

export function table(parent, t, game, signal) {
  const panel = element('details', parent, null, 'kc-shipping kc-depot-table');
  element('summary', panel, t('나만의 창고 설계대', 'Warehouse drafting table'));
  let built = false;
  panel.ontoggle = () => {
    if (!panel.open || built) return;
    built = true;
    create(panel, t, game, signal);
  };
}

function create(panel, t, game, signal) {
  const design = designer(game.board.rows);
  const warnings = {
    A: t('상자 A와 출고대 A가 필요합니다.', 'Place crate A and dock A.'),
    B: t('상자 B와 출고대 B를 먼저 짝지으세요.', 'Pair crate B with dock B first.'),
    C: t('상자 C와 출고대 C를 짝지으세요.', 'Pair crate C with dock C.'),
    porter: t('짐꾼을 놓으세요.', 'Place the porter.'),
    blocked: t('모두 출고할 경로가 없습니다. 상자 뒤에 설 공간을 남겨 보세요.',
      'No solution. Leave room to stand behind the crates.'),
    limit: t('탐색 한도에 닿아 판정하지 못했습니다. 공간을 줄이거나 벽을 추가해 보세요.',
      'Undecided at the search limit. Try a smaller space or add walls.'),
    length: t('풀이가 1,500걸음을 넘습니다.', 'Solution exceeds 1,500 steps.'),
  };
  element('p', panel, t('바닥에 도구를 찍으세요. 짐꾼과 같은 글자의 상자나 출고대는 새 위치로 옮겨집니다. 상자는 A부터 세 개까지 놓을 수 있습니다.',
    'Stamp tools on the floor. The porter and each lettered crate or dock move to the new position. Use up to three crates starting with A.'));
  const entry = element('textarea', panel);
  entry.maxLength = 96;
  entry.setAttribute('aria-label', t('받은 창고 설계도', 'Incoming warehouse design'));
  const load = element('div', panel, null, 'kc-tools');
  button(load, t('설계도 불러오기', 'Load design'), () => {
    const rows = parse(entry.value.trim());
    if (!rows) {
      warning.textContent = t('창고 설계도 형식을 확인하세요.', 'Check the design format.');
      return;
    }
    design.change(rows);
    refresh();
  });
  button(load, t('현재 창고 본뜨기', 'Copy current floor'), () => update(design.change(game.board.rows)));
  const dimensions = element('div', panel, null, 'kc-depot-size');
  const sizes = label => select(dimensions, Array.from({ length: 6 }, (_, i) => [i + 4, label + ' ' + (i + 4)]));
  const width = sizes(t('가로 칸', 'Columns'));
  const height = sizes(t('세로 칸', 'Rows'));
  button(dimensions, t('크기 적용', 'Resize'), () => update(design.resize(+width.value, +height.value)));
  element('small', panel, t('줄이면 오른쪽과 아래쪽이 잘립니다. 무르기로 복구할 수 있습니다.',
    'Shrinking crops the right and bottom. Undo to restore them.'));
  const tools = element('div', panel, null, 'kc-tools');
  const labels = [t('빈 바닥', 'Floor'), t('벽돌', 'Wall'), t('짐꾼', 'Porter')];
  for (const ch of 'ABC') labels.push(t('상자 ', 'Crate ') + ch, t('출고대 ', 'Dock ') + ch);
  let tool = '#';
  const palette = brushes.map((symbol, i) => button(tools, labels[i], () => {
    tool = symbol;
    highlight();
  }));
  function highlight() {
    palette.forEach((key, i) => key.setAttribute('aria-pressed', String(brushes[i] === tool)));
  }
  const map = element('canvas', panel);
  map.className = 'kc-depot-map';
  map.tabIndex = 0;
  map.setAttribute('aria-label', t('설계 판, 방향키로 이동하고 엔터로 찍기',
    'Design board, move with arrows and stamp with Enter'));
  let pointer = 0;
  function draw() {
    const board = diagram(design.rows);
    paint(map, board, board.start, { hint: pointer });
  }
  map.onclick = event => {
    const cell = hit(map, diagram(design.rows), event);
    if (cell < 0) return;
    pointer = cell;
    if (!design.mark(pointer, tool)) draw();
    else refresh();
  };
  map.onkeydown = event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const { width, map: cells } = diagram(design.rows);
    const key = event.key;
    if (!['Enter', ' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (key === 'Enter' || key === ' ') return update(design.mark(pointer, tool));
    if (key === 'ArrowLeft' && pointer % width) pointer--;
    if (key === 'ArrowRight' && pointer % width < width - 1) pointer++;
    if (key === 'ArrowUp' && pointer >= width) pointer -= width;
    if (key === 'ArrowDown' && pointer + width < cells.length) pointer += width;
    draw();
  };
  const commands = element('div', panel, null, 'kc-tools');
  const undo = button(commands, t('설계 무르기', 'Undo design'), () => update(design.undo()));
  const redo = button(commands, t('설계 되살리기', 'Redo design'), () => update(design.redo()));
  button(commands, t('오른쪽으로 회전', 'Turn clockwise'), () => update(design.rotate()));
  button(commands, t('좌우 반전', 'Flip horizontally'), () => update(design.flip()));
  button(commands, t('바닥 비우기', 'Clear floor'), () => update(design.change(design.rows.map(row => '.'.repeat(row.length)))));
  const validate = button(panel, t('경로 검사 후 시험 운전', 'Check solution and test'), check);
  const warning = element('output', panel);
  const launch = sandbox(panel, t);
  let job;
  function stop() {
    if (job) cancelAnimationFrame(job.id);
    job = null;
  }
  signal.addEventListener('abort', stop, { once: true });
  function update(didChange) { if (didChange) refresh(); }
  function refresh() {
    stop();
    launch(null);
    const rows = design.rows;
    width.value = rows[0].length;
    height.value = rows.length;
    pointer = Math.min(pointer, rows.length * rows[0].length - 1);
    const problem = issue(rows);
    validate.disabled = !!problem;
    warning.textContent = warnings[problem] ?? '';
    undo.disabled = !design.canUndo;
    redo.disabled = !design.canRedo;
    draw();
  }
  function check() {
    stop();
    launch(null);
    validate.disabled = true;
    const worker = certify(design.rows);
    const token = {};
    job = token;
    function run() {
      if (job !== token || signal.aborted) return;
      if (!panel.open || panel.closest('[hidden]')) return refresh();
      const time = performance.now();
      let step;
      do step = worker.next(); while (!step.done && performance.now() - time < 6);
      if (!step.done) {
        warning.textContent = t('검토한 배치 ', 'Positions checked ') + step.value;
        token.id = requestAnimationFrame(run);
        return;
      }
      job = null;
      validate.disabled = false;
      const result = step.value;
      warning.textContent = warnings[result.problem] ?? t('출고 경로 확인 완료', 'Route verified');
      if (!result.problem) launch(result);
    }
    token.id = requestAnimationFrame(run);
  }
  highlight();
  refresh();
}
