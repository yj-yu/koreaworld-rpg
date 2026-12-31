import { SIDE, parcelCells } from './room.js';
import { LETTERS, accessible } from './truck.js';
import { floorAdvice } from './coach.js';
import { truckScene } from './truck-view.js';
import {
  make, div, row, button, paint, note, heading, item, select, tools, instructions, showError, rotate, arrows,
} from './paper.js';

const features = { d: ['door', '⇧'], w: ['window', '☀'], o: ['outlet', 'ϟ'], '#': ['pillar', '▨'] };

function position(ui, index) {
  return ui.t('row') + ' ' + (1 + Math.floor(index / SIDE)) + ' / ' + ui.t('col') + ' ' + (1 + index % SIDE);
}

function place(ui, at) {
  const id = ui.selected;
  const result = ui.game.place(id, at, ui.turn);
  if (result.error) return showError(ui, result);
  ui.reset();
  ui.redraw('cell-' + at);
  ui.say(item(ui, id) + ' / ' + ui.tr(ui.person.items[id][1]));
}

function diagram(parent, ui, state) {
  const { room, floor } = state;
  const grid = div(parent, 'mv-floor');
  grid.setAttribute('aria-label', ui.t('floor'));
  grid.setAttribute('role', 'group');
  const path = floor.paths.get(ui.selected) || [];
  const targets = ui.advice ? parcelCells(room, ...ui.advice) : [];
  const locked = state.stage === 'settled';

  function preview(index) {
    for (const node of grid.children) node.classList.remove('mv-preview');
    if (locked || ui.selected == null) return;
    const result = ui.game.preview(ui.selected, index, ui.turn);
    if (result.error) return;
    for (const i of result.state.placed.get(ui.selected)) grid.children[i].classList.add('mv-preview');
  }
  for (let i = 0; i < room.floor.length; i++) {
    const id = floor.grid[i];
    const feature = features[room.floor[i]];
    const key = 'cell-' + i;
    const text = feature ? feature[1] : id !== null ? LETTERS[id] : path.includes(i) ? '•' : '';
    const desc = feature ? ui.t(feature[0]) : id !== null ? item(ui, id) : ui.t('empty');
    const label = position(ui, i) + ' / ' + desc;
    const b = button(grid, text, key, () => {
      if (id !== null && (locked || ui.selected !== id)) {
        select(ui, id, key);
        ui.say(item(ui, id) + ' / ' + ui.tr(ui.person.items[id][1]));
      } else if (!locked && ui.selected != null) place(ui, i);
      else ui.say(label);
    });
    b.title = label;
    b.setAttribute('aria-label', label);
    if (feature) b.dataset.tile = feature[0];
    if (id !== null) paint(b, id);
    if (id !== null && ui.selected === id) b.classList.add('mv-active');
    if (targets.includes(i)) b.classList.add('mv-suggest');
    if (path.includes(i)) b.classList.add('mv-path');
    for (const event of ['focus', 'pointerenter']) b.addEventListener(event, () => preview(i));
    for (const event of ['blur', 'pointerleave']) b.addEventListener(event, () => preview(-1));
  }
  arrows(grid, SIDE);
  const legend = div(parent, 'mv-legend');
  for (const [key, token] of Object.values(features)) make(legend, 'span', token + ' ' + ui.t(key));
  if (path.length) make(legend, 'span', '• ' + ui.t('path'));
}

function requests(parent, ui, state) {
  const { t } = ui;
  const panel = div(parent, 'mv-requests');
  heading(panel, t('wishes'), state.wishes.filter(Boolean).length + ' / ' + state.wishes.length);
  state.room.wishes.forEach((wish, i) => {
    const line = make(panel, 'p', '', state.wishes[i] ? 'mv-met' : '');
    make(line, 'strong', state.wishes[i] ? '✓ ' : '○ ');
    const first = item(ui, wish.id);
    const text = wish.type === 'pair' ? first + ' + ' + item(ui, wish.other) + ' / ' + t('pair')
      : wish.type === 'wall' ? first + ' / ' + t('wall')
        : first + ' → ' + t(wish.type) + ' / ' + wish.range + ' ' + t('within');
    make(line, 'span', text);
  });
}

function pickFurniture(parent, ui, state) {
  const { t, game, selected } = ui;
  const size = state.room.sizes[selected];
  if (!size) return;
  const panel = div(parent, 'mv-choice');
  make(panel, 'strong', item(ui, selected));
  make(panel, 'p', ui.turn ? '1 × ' + size : size + ' × 1');
  const buttons = row(panel);
  if (size > 1) rotate(buttons, ui, true);
  button(buttons, t('hint'), 'hint', () => {
    const move = floorAdvice(state.room, state.data.delivery, selected);
    if (!move) return ui.say(t('nothing'), true);
    ui.advice = move;
    ui.turn = move[2];
    ui.redraw('apply');
  });
  if (ui.advice) {
    const at = ui.advice[1];
    note(panel, position(ui, at));
    button(panel, t('apply'), 'apply', () => place(ui, at), 'mv-primary mv-wide');
  }
  if (game.state.removed.has(selected)) note(panel, ui.tr(ui.person.items[selected][1]));
}

function furnitureList(parent, ui, state, placed) {
  const ids = state.plan.boxes.map((_, id) => id).filter(id => placed ? state.removed.has(id)
    : accessible(state.truck, state.removed, id));
  if (!ids.length) return;
  heading(parent, ui.t(placed ? 'arranged' : 'available'), ids.length);
  const line = div(parent, 'mv-shelf');
  for (const id of ids) {
    const k = 'furniture-' + id;
    const b = paint(button(line, item(ui, id), k, () => select(ui, id, k)), id);
    b.setAttribute('aria-pressed', String(id === ui.selected));
  }
}

function finish(parent, ui) {
  const { t, game } = ui;
  heading(parent, t('meal'));
  note(parent, t('mealHelp'));
  const meal = button(parent, t('meal'), 'meal', () => {
    const result = game.eat(ui.selected);
    if (result.error) return showError(ui, result);
    ui.reset();
    ui.redraw();
  }, 'mv-primary mv-wide');
  meal.disabled = ui.selected == null;
}

function visit(parent, ui, state) {
  const { t, tr, person, game } = ui;
  const panel = div(parent, 'mv-table');
  make(panel, 'strong', '★'.repeat(state.stars) + '☆'.repeat(3 - state.stars));
  heading(panel, t('thanks'));
  if (state.shift) note(panel, t('lifting') + ' / ' + t('ticks') + ' ' + state.shift.pos.tick +
    ' / ' + t('trips') + ' ' + state.shift.pos.trips);
  make(panel, 'p', tr(person.ending));
  const remembered = ui.selected ?? state.data.meal;
  make(panel, 'small', t('memory'));
  make(panel, 'strong', item(ui, remembered));
  make(panel, 'p', tr(person.items[remembered][1]));
  if (!ui.visiting) {
    button(panel, t('retry'), 'restart', () => {
      game.restart();
      ui.reset();
      ui.redraw();
    });
  }
}

export function roomView(parent, ui, state) {
  const { t, game } = ui;
  const panes = div(parent, 'mv-panes');
  const left = div(panes, 'mv-left');
  const right = div(panes, 'mv-right');
  const locked = state.stage === 'settled';
  if (locked) button(left, t('walkIn') + ' →', 'tour', () => ui.tour(state), 'mv-primary mv-wide');
  heading(left, t('floor'), state.removed.size + ' / 10');
  diagram(left, ui, state);
  if (!locked) {
    tools(left, ui);
    pickFurniture(left, ui, state);
    if (state.removed.size === 10) finish(left, ui);
    if (state.removed.size && !state.wishes.every(Boolean)) {
      button(left, t('tidy'), 'tidy', () => {
        game.tidy();
        ui.reset();
        ui.redraw('undo');
      }, 'mv-wide');
    }
    if (state.removed.size < 10) {
      truckScene(right, ui, false);
      furnitureList(right, ui, state, false);
      note(right, t('unloadHelp'));
    }
    furnitureList(right, ui, state, true);
  } else visit(right, ui, state);
  requests(right, ui, state);
  if (!locked) instructions(right, ui, ['pathHelp', 'wishHelp']);
}
