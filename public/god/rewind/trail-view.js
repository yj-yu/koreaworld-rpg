import { time } from './debrief-view.js';
import { directions, adjacent, trace, WIDTH } from './route.js';
import { streets } from './streets.js';
import { action, block, heading, put, stat, detail } from './paper.js';

const keyMap = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];
const arrows = ['↑', '→', '↓', '←'];
const tiles = {
  S: ['S', 'alley'],
  E: ['⚑', 'destination'],
  '1': ['1', 'sighting'],
  '2': ['2', 'sighting'],
  '+': ['▤', 'crossing'],
  ':': ['◩', 'stairs'],
  '~': ['≈', 'water'],
  '#': ['', 'wall'],
  '!': ['!', 'repair'],
  '.': ['', 'road'],
  '^': [arrows[0], 'north'],
  '>': [arrows[1], 'east'],
  v: [arrows[2], 'south'],
  '<': [arrows[3], 'west'],
};

// The route is available after solving. Never reveal the missing
// destination through an early map label, URL or accessible name.
export function trailView(parent, ui) {
  const { s, word, label, go } = ui;
  if (!s.solved) return;
  const plan = streets[s.file.id];
  const phase = (s.file.start + s.slot) % 4;
  const target = label.places[s.timeline[s.slot].place];
  const canAvoid = plan.some(row => row.includes(':'));
  s.trace ||= trace(plan, phase);
  const root = block(parent, 'rw-route');
  heading(root, word('route') + ' / ' + target, word('streetIntro'));
  const grid = block(root, 'rw-route-panes');
  const mapSide = block(grid, 'rw-map-side');
  const board = block(mapSide, 'rw-map');
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', word('routeBoard'));
  board.tabIndex = 0;
  const legend = block(mapSide, 'rw-legend');
  for (const tile of ['S', '1', 'E', '+', ':', '~', '!']) {
    if (!s.trace.map.tiles.includes(tile)) continue;
    const [token, key] = tiles[tile];
    put(legend, 'span', (tile === '1' ? '1 2' : token) + ' ' + word(key));
  }
  const tools = block(grid, 'rw-route-tools');
  const metrics = block(tools, 'rw-row');
  const next = put(tools, 'p');
  const status = put(tools, 'p', '', 'rw-route-status');
  status.setAttribute('role', 'status');
  const review = action(tools, word('reviewWalk'), () => go('debrief'), 'rw-main rw-review');
  const keys = block(tools, 'rw-pad');
  const pad = directions.map((key, dir) => {
    const b = action(keys, arrows[dir], () => move(dir), 'rw-dir-' + dir);
    b.setAttribute('aria-label', word(key));
    return b;
  });
  const row = block(tools, 'rw-row');
  const undo = action(row, word('backStep'), () => {
    s.trace.undo();
    paint();
  });
  const aid = action(row, word('nav'), () => {
    const hint = s.trace.hint();
    if (!hint) return;
    paint(hint.error ? word(hint.error) : arrows[hint.dir] + ' ' + word(directions[hint.dir]));
  });
  const more = block(tools, 'rw-row');
  action(more, word('reset'), () => {
    s.trace.reset();
    paint();
  });
  const switcher = canAvoid && action(more, '', () => {
    const next = trace(plan, phase, !s.trace.options.noStairs);
    if (!next) return;
    s.trace = next;
    paint();
  });
  put(tools, 'p', word('pathKey'), 'rw-muted');
  detail(tools, word('how'), [word('travelRule')]);
  action(root, word('toReport'), () => go('report'), 'rw-main');

  function move(dir) {
    const result = s.trace.step(dir);
    paint(result.error ? word(result.error) : result.wait ? word('wait') + ' ' + time(result.wait) : '');
  }

  function paint(message = '') {
    const path = s.trace;
    const current = path.current();
    const ended = path.complete();
    const visited = new Set(path.trail.map(p => p.index));
    const red = (current.elapsed + phase) % 4 >= 2;
    const hadFocus = board.contains(document.activeElement);
    board.replaceChildren();
    path.map.tiles.forEach((tile, index) => {
      const [token, kind] = tiles[tile];
      const here = current.index === index;
      const dir = directions.findIndex((_, d) => adjacent(current.index, d) === index);
      const pos = [1 + Math.floor(index / WIDTH), 1 + index % WIDTH].join(', ');
      const name = [pos, word(kind)];
      if (tile === '1' || tile === '2') name.push(token);
      if (tile === '+') name.push(word(red ? 'red' : 'green'));
      if (here) name.push(word('here'));
      const tileNode = dir >= 0 && !ended
        ? action(board, token, () => move(dir))
        : put(board, 'span', token);
      tileNode.setAttribute('aria-label', name.join(' / '));
      tileNode.dataset.tile = kind;
      if (tile === '+') tileNode.dataset.signal = red ? 'red' : 'green';
      if (here) tileNode.classList.add('rw-here');
      else if (visited.has(index)) tileNode.classList.add('rw-visited');
      if (tile === ':' && path.options.noStairs) tileNode.classList.add('rw-blocked');
    });
    if (hadFocus) board.focus({ preventScroll: true });
    metrics.replaceChildren();
    stat(metrics, word('elapsed'), time(current.elapsed));
    stat(metrics, word('wait'), time(path.wait()));
    stat(metrics, word('best'), time(path.best));
    next.textContent = ended ? word('arrived') :
      word('nextStop') + ' / ' + (current.seen < 2 ? word('sighting') + ' ' + (current.seen + 1) : target);
    if (ended) {
      status.textContent = (path.best === current.elapsed ? word('efficient') + ' ' : '') +
        word('hints') + ' ' + path.assists();
    } else status.textContent = message;
    for (const b of pad) b.disabled = ended;
    undo.disabled = path.trail.length === 1;
    aid.disabled = ended;
    review.hidden = !ended;
    if (switcher) switcher.textContent = word(path.options.noStairs ? 'regular' : 'free');
  }

  root.addEventListener('keydown', event => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const dir = keyMap.indexOf(event.key);
    if (dir < 0) return;
    event.preventDefault();
    if (!event.repeat) move(dir);
  });
  paint();
}
