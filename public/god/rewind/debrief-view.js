import { put, block, heading, action, stat } from './paper.js';
import { directions, WIDTH } from './route.js';
import { analyse, compareSignals, retryFrom } from './debrief.js';

export function time(ticks) {
  return Math.floor(ticks / 6) + ':' + String(ticks % 6 * 10).padStart(2, '0');
}

function signalTable(root, word, path, moves) {
  heading(root, word('signals'), word('signalHelp'));
  const table = put(root, 'table', '', 'rw-offsets');
  const head = put(put(table, 'thead'), 'tr');
  for (const key of ['delay', 'elapsed', 'wait', 'best']) {
    put(head, 'th', word(key)).scope = 'col';
  }
  const body = put(table, 'tbody');
  const rows = compareSignals(path, moves);
  for (let i = 0; i < 4; i++) {
    const { elapsed, wait, best } = rows[(path.options.phase + i) % 4];
    const row = put(body, 'tr', '', i ? '' : 'rw-tip');
    put(row, 'th', '+' + time(i)).scope = 'row';
    for (const ticks of [elapsed, wait, best]) put(row, 'td', time(ticks));
  }
}

export function debrief(parent, ui) {
  const { word, s, go } = ui;
  const path = s.trace;
  const summary = analyse(path);
  if (!summary) return;
  const { moves, largest, lost, waiting, stairs } = summary;
  const root = block(parent, 'rw-debrief');
  action(root, '← ' + word('route'), () => go('route'));
  heading(root, word('reviewWalk'), word('walkHelp'));
  const row = block(root, 'rw-row');
  stat(row, word('lost'), time(lost));
  stat(row, word('wait'), time(waiting));
  stat(row, word('stairs'), stairs);
  const frame = block(root, 'rw-two');
  const side = block(frame, 'rw-map-side');
  const grid = block(side, 'rw-map');
  grid.setAttribute('aria-hidden', 'true');
  put(side, 'p', word('playKey'), 'rw-muted');
  const panel = block(frame, 'rw-panel');
  const status = block(panel, 'rw-output');
  status.setAttribute('role', 'status');
  const dial = put(panel, 'input');
  dial.type = 'range';
  dial.min = '0';
  dial.max = String(moves.length - 1);
  dial.setAttribute('aria-label', word('chooseStep'));
  dial.oninput = () => paint(Number(dial.value));
  const nav = block(panel, 'rw-row');
  const prev = action(nav, word('previousStep'), () => paint(Number(dial.value) - 1));
  const next = action(nav, word('nextStep'), () => paint(Number(dial.value) + 1));
  if (largest) action(panel, word('turning'), () => paint(largest.from), 'rw-jump');
  action(panel, word('branch'), () => {
    if (retryFrom(path, Number(dial.value))) go('route');
  }, 'rw-main rw-jump');
  signalTable(root, word, path, moves);

  function paint(cursor) {
    const move = moves[cursor];
    const from = path.trail[cursor];
    const to = path.trail[cursor + 1];
    const visited = new Set(path.trail.slice(0, cursor).map(p => p.index));
    grid.replaceChildren();
    path.map.tiles.forEach((tile, index) => {
      const mark = index === from.index ? '●' : index === to.index ? '◆' :
        tile === '.' ? (visited.has(index) ? '•' : '') : tile;
      const node = put(grid, 'span', mark);
      if (index === from.index) node.className = 'rw-here';
      else if (index === to.index) node.dataset.tile = 'sighting';
      else if (tile === '#') node.dataset.tile = 'wall';
      else if (tile === '~') node.dataset.tile = 'water';
    });
    const position = index => '(' + (1 + Math.floor(index / WIDTH)) + ', ' + (index % WIDTH + 1) + ')';
    const direction = word(directions[move.dir]);
    status.replaceChildren();
    put(status, 'strong', (cursor + 1) + ' / ' + moves.length + '   ' + direction);
    put(status, 'p', position(from.index) + ' → ' + position(to.index));
    put(status, 'p', time(from.elapsed) + ' → ' + time(move.elapsed));
    put(status, 'p', word('wait') + '   ' + time(move.wait));
    put(status, 'p', word('lost') + '   ' + time(move.loss), move.loss ? 'rw-tip' : '');
    dial.value = String(cursor);
    dial.setAttribute('aria-valuetext', (cursor + 1) + ' / ' + moves.length + ' ' + direction);
    prev.disabled = cursor === 0;
    next.disabled = cursor === moves.length - 1;
  }
  paint(largest?.from ?? 0);
}
