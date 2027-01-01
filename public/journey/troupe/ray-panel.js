import { element, button } from '../directory-controls.js';
import { views, beadName, address, coordinates } from './box-rays.js';

function lineTitle(t, rule) {
  const column = rule.view === 1 ? rule.u + 1 : String.fromCharCode(65 + rule.u);
  return t(...views[rule.view].title) + ' ' + column + '/' + (rule.v + 1);
}

export function explain(t, box, hint) {
  if (!hint) return t('완성했습니다.', 'Complete.');
  if (hint.type === 'limit') return t('갈림길이 많습니다. 빈칸을 더 표시해 보세요.', 'Many branches remain. Mark more empty spots.');
  if (hint.type === 'inconsistent') return t('현재 배치에서 완성할 방법이 없습니다.', 'No completion from this position.');
  const source = hint.id >= 0 ? lineTitle(t, box.rules[hint.id]) : t('구슬 총수', 'Total bead count');
  if (hint.type === 'conflict') return source + (hint.chain?.length
    ? t(' / 유일한 수를 따라가면 이 조건과 충돌합니다.', ' / Following forced moves breaks this clue.')
    : t(' / 이 조건을 만족할 수 없습니다.', ' / This condition cannot be met.'));
  const target = beadName(box.width, hint.at) + (hint.value === 'o' ? t('에 구슬 놓기', ' add a bead') : t(' 비움 표시', ' mark empty'));
  if (hint.type === 'example') return target + t(' / 가능한 풀이 중 하나입니다.', ' / One possible approach.');
  if (hint.type === 'indirect') return target + t(' / 반대로 놓으면 완성할 수 없습니다.', ' / The opposite choice has no solution.');
  return target + ' / ' + source + (hint.value === 'x'
    ? t('에 필요한 구슬이 모두 있습니다.', ' already has all its beads.')
    : t('의 남은 칸을 모두 채워야 합니다.', ' needs every remaining space.'));
}

export function rayPanel(parent, box, t, look) {
  const group = element('div', parent, null, 'st-projections');
  const cells = [];
  for (const [index, view] of views.entries()) {
    const frame = element('div', group);
    element('strong', frame, t(...view.title));
    const grid = element('div', frame, null, 'st-matrix');
    grid.style.gridTemplateColumns = 'repeat(' + box.width + ', 1fr)';
    for (const line of box.rules) {
      if (line.view !== index) continue;
      const cell = button(grid, '', () => look(line));
      cells.push(cell);
    }
  }
  return (report, focus, ray) => {
    for (const [id, cell] of cells.entries()) {
      const line = box.rules[id];
      const stat = report.lines[id];
      const mark = stat.blocked ? '!' : stat.met && line.token !== '?' ? '✓' : '';
      cell.textContent = stat.filled + '/' + line.token + mark;
      cell.className = stat.blocked ? 'st-over' : mark ? 'st-met' : '';
      cell.classList.toggle('st-cross', box.related[focus].includes(id));
      cell.setAttribute('aria-pressed', String(id === ray));
      cell.setAttribute('aria-label', lineTitle(t, line) + ' ' + cell.textContent);
    }
  };
}

export function beadGrid(parent, box, t, change, move) {
  const grid = element('div', parent, null, 'st-matrix st-slice');
  grid.style.gridTemplateColumns = 'repeat(' + box.width + ', 1fr)';
  const cells = [];
  const n = box.width;
  for (let y = n - 1; y >= 0; y--) for (let x = 0; x < n; x++) {
    const cell = button(grid, '', () => change(Number(cell.dataset.at)));
    cells.push({ cell, x, y });
    cell.onkeydown = event => {
      const step = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowRight: [1, 0], ArrowLeft: [-1, 0] }[event.key];
      if (!step) return;
      event.preventDefault();
      event.stopPropagation();
      const next = cells.find(c => c.x === x + step[0] && c.y === y + step[1]);
      if (next) {
        move(Number(next.cell.dataset.at));
        next.cell.focus();
      }
    };
  }
  return (state, focus, pins) => {
    const layer = coordinates(n, focus).z;
    for (const { cell, x, y } of cells) {
      const at = address(n, x, y, layer);
      cell.dataset.at = String(at);
      const locked = box.base[at] !== '.' || pins.includes(at);
      const token = state[at];
      const caption = token === 'o' ? t('구슬', 'Bead') : token === 'x' ? t('비움', 'Empty') : t('미정', 'Open');
      cell.textContent = (locked ? '◆' : '') + (token === 'o' ? '●' : token === 'x' ? '×' : '+');
      cell.className = token === 'o' ? 'st-met' : '';
      cell.setAttribute('aria-label', beadName(n, at) + ' ' + caption + (locked ? t(' 고정', ' fixed') : ''));
      cell.setAttribute('aria-pressed', String(focus === at));
    }
  };
}
