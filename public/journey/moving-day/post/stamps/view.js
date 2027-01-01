import { el, group, selected } from '../../elements.js';
import { arrows, compass, faces } from './cube.js';
import { side } from './boards.js';
import { cube, envelope, keepsake, mark } from './art.js';
import { stamped, eligible } from './game.js';
import { icons, directions, modes } from './words.js';

export function control(id, label, disabled = false, kind = '') {
  const button = el('button', 'st-btn ' + kind, label);
  button.type = 'button';
  button.disabled = disabled;
  button.dataset.stamp = id;
  return button;
}

function accessible(node, label) {
  node.setAttribute('aria-label', label);
  node.title = label;
  return node;
}

export function tabs(mode, book, name) {
  return group('st-tabs', ...modes.map((label, id) => {
    const checked = book.books[id].best ? ' ✓' : '';
    return selected(control('mode' + id, name(label) + checked), id === mode);
  }));
}

function square(sheet, state, id, ctx) {
  const { name, t, path } = ctx;
  const dir = sheet.neighbors[state.cell].indexOf(id);
  const die = faces[state.pose];
  const live = dir >= 0;
  const tile = live ? control('tile' + compass[dir], '', false, 'st-tile') : el('span', 'st-tile');
  const label = [t.row, Math.floor(id / side) + 1, t.column, id % side + 1];
  if (!live) tile.setAttribute('role', 'img');
  const index = sheet.at[id];
  if (sheet.grid[id] === '#') {
    tile.classList.add('st-tear');
    label.push(t.block);
  } else if (id === sheet.end) {
    tile.classList.add('st-destination');
    tile.append(envelope());
    label.push(t.slot);
  } else if (index >= 0) {
    const markId = sheet.targets[index].mark;
    const done = stamped(state, index);
    tile.classList.add('st-target');
    tile.append(mark(markId, done));
    if (sheet.ordered) {
      tile.append(el('span', 'st-order', index + 1));
      label.push(index + 1);
      if (!done && eligible(sheet, state.ink, index)) tile.classList.add('st-current');
    }
    label.push(name(icons[markId]));
    if (done) {
      tile.append(el('span', 'st-check', '✓'));
      label.push(t.printed);
    }
  } else label.push(t.blank);

  if (state.cell === id) {
    tile.classList.add('st-here');
    tile.append(cube(die));
    label.push(t.cube, t.top, name(icons[die[4]]), t.bottom, name(icons[die[5]]));
  }
  if (live) {
    tile.append(el('span', 'st-arrow', arrows[dir]));
    label.push(name(directions[dir]), t.bottom, name(icons[die[dir]]));
    if (path[0] === compass[dir]) tile.classList.add('st-next');
  }
  return accessible(tile, label.join(' '));
}

export function paper(sheet, state, ctx) {
  const board = group('st-paper');
  for (let i = 0; i < sheet.grid.length; i++) board.append(square(sheet, state, i, ctx));
  return group('st-border', board);
}

export function checklist(sheet, state, ctx) {
  const { name, t } = ctx;
  const list = group('st-list');
  for (const [index, item] of sheet.targets.entries()) {
    const done = stamped(state, index);
    const entry = group('st-seal', mark(item.mark, done));
    if (sheet.ordered) entry.append(el('b', '', index + 1));
    if (done) entry.append(el('b', 'st-ok', '✓'));
    entry.setAttribute('role', 'img');
    list.append(accessible(entry, [index + 1, name(icons[item.mark]), done ? t.printed : t.target].join(' ')));
  }
  return list;
}

export function pad(sheet, state, ctx) {
  const { name, t, path } = ctx;
  const die = faces[state.pose];
  const keys = group('st-pad', group('st-center', cube(die)));
  for (let d = 0; d < 4; d++) {
    const dir = compass[d];
    const disabled = sheet.neighbors[state.cell][d] < 0;
    const button = control(dir, '', disabled, 'st-dir st-' + dir);
    const text = name(icons[die[d]]);
    button.append(el('b', '', arrows[d]), mark(die[d]), el('span', '', text));
    if (path[0] === dir) button.classList.add('st-next');
    keys.append(accessible(button, [name(directions[d]), t.bottom, text].join(' ')));
  }
  const status = group('st-faces',
    group('st-face', el('span', '', t.top), mark(die[4]), el('b', '', name(icons[die[4]]))),
    group('st-face', el('span', '', t.bottom), mark(die[5]), el('b', '', name(icons[die[5]]))));
  return group('st-driver', keys, status);
}

export function souvenir(sheet, score, ctx) {
  const { name, t } = ctx;
  return group('st-card', keepsake(sheet), el('strong', '', name(modes[sheet.mode])),
    el('span', '', t.score + ' ' + score.score + ' / ' + t.rolls + ' ' + score.moves));
}
