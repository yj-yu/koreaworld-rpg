import { journal } from './sweep-journal.js';
import { sweep } from './sweep.js';
import { adjacent, directions, WIDTH } from './route.js';
import { time } from './debrief-view.js';
import { action, block, detail, heading, put, stat } from './paper.js';

const sessions = new WeakMap();
const keys = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'];
const arrows = ['↑', '→', '↓', '←'];
const marks = {
  S: ['S', 'alley'], E: ['⚑', 'destination'], '1': ['1', 'sighting'], '2': ['2', 'sighting'],
  '+': ['▤', 'crossing'], ':': ['◩', 'stairs'], '~': ['≈', 'water'], '#': ['', 'wall'],
  '!': ['!', 'repair'], '.': ['', 'road'],
  '^': ['↑', 'north'], '>': ['→', 'east'], v: ['↓', 'south'], '<': ['←', 'west'],
};

// One notebook may hold several cases, including a guest's copy of a case.
// Keep the eight possible walks with the investigation, out of shared codes.
export function collectEvidence(sheet, ui) {
  const { s, game, word } = ui;
  if (!s.solved) return;
  const session = sessions.get(game) || { phase: 0, free: false, walks: new Map() };
  sessions.set(game, session);
  const format = (key, ...values) => word(key).replace(/\{(\d+)\}/g, (_, i) => values[i]);
  const position = index => format('sweepMoved', 1 + Math.floor(index / WIDTH), 1 + index % WIDTH);
  function currentWalk() {
    const key = session.phase + (session.free ? 4 : 0);
    if (!session.walks.has(key)) session.walks.set(key, sweep(s.file.id, session.phase, session.free));
    return session.walks.get(key);
  }

  let walk = currentWalk();
  sheet.replaceChildren();
  sheet.scrollTop = 0;
  const root = block(sheet, 'rw-sweep rw-route');
  const top = block(root, 'rw-sweep-top');
  action(top, '← ' + word('report'), () => ui.go('report')).dataset.key = 'leave-sweep';
  heading(top, word('sweep'));
  put(root, 'p', word('sweepIntro'), 'rw-muted');
  const grid = block(root, 'rw-route-panes');
  const board = block(grid, 'rw-map rw-map-side');
  board.dataset.key = 'sweep-map';
  board.setAttribute('role', 'group');
  board.tabIndex = 0;
  const tools = block(grid, 'rw-route-tools');
  const metrics = block(tools, 'rw-row');
  const status = put(tools, 'p', '', 'rw-route-status');
  status.dataset.key = 'sweep-status';
  status.setAttribute('role', 'status');
  const pad = block(tools, 'rw-pad');
  const buttons = directions.map((key, dir) => {
    const btn = action(pad, arrows[dir], () => move(dir), 'rw-dir-' + dir);
    btn.dataset.key = 'sweep-dir-' + dir;
    btn.setAttribute('aria-label', word(key));
    return btn;
  });
  const controls = block(tools, 'rw-row');
  const undo = action(controls, word('backStep'), () => {
    if (walk.undo()) paint();
  });
  undo.dataset.key = 'sweep-undo';
  const guide = action(controls, word('nav'), () => {
    const dir = walk.hint();
    if (dir != null) paint(word('sweepGuide') + ' ' + arrows[dir] + ' ' + word(directions[dir]), dir);
  });
  guide.dataset.key = 'sweep-hint';
  const options = block(tools, 'rw-row');
  action(options, word('reset'), () => {
    walk.reset();
    paint();
  }).dataset.key = 'sweep-reset';
  const stairs = walk.map.tiles.includes(':') && action(options, word('sweepStairs'),
    () => select(session.phase, !session.free));
  if (stairs) stairs.dataset.key = 'sweep-step-free';
  const phases = [];
  if (walk.map.tiles.includes('+')) {
    put(tools, 'small', word('sweepDelay'));
    const picker = block(tools, 'rw-row');
    picker.setAttribute('role', 'group');
    picker.setAttribute('aria-label', word('sweepDelay'));
    for (let i = 0; i < 4; i++) {
      const choice = action(picker, '+' + time(i), () => select(i, session.free));
      choice.dataset.key = 'sweep-phase-' + i;
      phases.push(choice);
    }
  }
  const legend = block(root, 'rw-legend');
  for (const tile of ['S', '1', 'E', '+', ':']) {
    if (!walk.map.tiles.includes(tile)) continue;
    const [token, key] = marks[tile];
    put(legend, 'span', (tile === '1' ? '1 2' : token) + ' ' + word(key));
  }
  put(legend, 'span', '✓ ' + word('sweepTaken'));
  detail(root, word('sweepHelp'), [word('sweepRules'), word('pathKey'), word('travelRule'), word('sweepModes')]);

  const log = block(root, 'rw-sweep-log');

  function select(phase, free) {
    session.phase = phase;
    session.free = free;
    walk = currentWalk();
    paint();
    board.scrollIntoView?.({ block: 'nearest' });
  }

  function move(dir) {
    const before = walk.read();
    if (before.complete) return;
    const error = walk.move(dir);
    if (error) return paint(word(error === 'deadline' ? 'sweepLate' : error));
    const after = walk.read();
    const gain = after.points - before.points;
    paint(gain ? format('sweepFound', gain) : after.wait ? word('wait') + ' ' + time(after.wait) : '');
  }

  function paint(note = '', hint = null) {
    const state = walk.read();
    const { index, seen, elapsed, points, complete } = state;
    Object.assign(root.dataset, {
      complete: String(complete), points: String(points), elapsed: String(elapsed), best: String(walk.best),
    });
    if (hint == null) delete root.dataset.hint;
    else root.dataset.hint = String(hint);
    const signal = (elapsed + session.phase) % 4 < 2 ? 'green' : 'red';
    const refocus = board.contains?.(document.activeElement);
    board.replaceChildren();
    board.setAttribute('aria-label', word('routeBoard') + ' / ' + position(index));
    const neighbours = directions.map((_, dir) => adjacent(index, dir));
    walk.map.tiles.forEach((tile, i) => {
      const dir = neighbours.indexOf(i);
      const [token, kind] = marks[tile];
      const site = walk.sites.findIndex(place => place.index === i);
      const taken = site >= 0 && !!(state.mask & (1 << site));
      const mark = site < 0 ? token : taken ? '✓' : '+' + walk.sites[site].value;
      const cell = dir >= 0 && !complete ? action(board, mark, () => move(dir)) : put(board, 'span', mark);
      const name = [position(i), word(kind)];
      if (kind === 'sighting') name.push(token);
      if (site >= 0) {
        name.push(taken ? word('sweepTaken') : format('sweepValue', walk.sites[site].value));
        cell.dataset.clue = taken ? 'taken' : 'open';
      }
      if (tile === '+') {
        name.push(word(signal));
        cell.dataset.signal = signal;
      }
      if (tile === ':' && session.free) {
        cell.classList.add('rw-blocked');
        name.push(word('noStairs'));
      }
      if (index === i) {
        cell.classList.add('rw-here');
        name.push(word('here'));
      }
      cell.dataset.tile = kind;
      cell.setAttribute('aria-label', name.join(' / '));
    });
    if (refocus) board.focus({ preventScroll: true });
    metrics.replaceChildren();
    stat(metrics, word('sweepLeft'), time(walk.budget - elapsed));
    stat(metrics, word('sweepScore'), points + ' / ' + walk.best);
    stat(metrics, word('nextStop'), complete ? '✓' : seen === 2 ? '⚑' : seen + 1);
    status.textContent = complete ? word(points === walk.best ? 'sweepPerfect' : 'sweepDone')
      : note || (state.steps ? position(index) : word('pathKey'));
    buttons.forEach((btn, dir) => {
      btn.disabled = complete;
      btn.classList.toggle('rw-main', dir === hint);
    });
    guide.disabled = complete;
    undo.disabled = !state.steps;
    phases.forEach((btn, i) => btn.setAttribute('aria-pressed', String(i === session.phase)));
    if (stairs) stairs.setAttribute('aria-pressed', String(session.free));
    journal(log, ui, state);
  }

  root.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const dir = keys.indexOf(event.key);
    if (dir < 0) return;
    event.preventDefault();
    if (!event.repeat) move(dir);
  });
  paint();
  board.focus({ preventScroll: true });
}
