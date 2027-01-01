import { el, group, selected } from '../elements.js';
import { floors, width, street } from './levels.js';
import { inReach, directions, ground, cycle, windy } from './route.js';
import { pick, ready, sortYard } from './game.js';

export function control(key, label, disabled = false, kind = '') {
  const button = el('button', 'lf-button ' + kind, label);
  button.type = 'button';
  button.dataset.action = key;
  button.disabled = disabled;
  return button;
}

export const number = id => '#' + (id + 1);
const span = (kind, text) => el('span', kind, text);

function boxCell(scene, state, item, ctx) {
  const { name, t, key } = ctx;
  const cmd = pick(item.id);
  const button = selected(control(cmd, '', false, 'lf-window lf-packed'), cmd === key);
  const floor = floors - Math.floor(item.cell / width);
  const column = item.cell % width + 1;
  button.dataset.cell = item.cell;
  const text = [number(item.id), name(item.name), t.slots, item.size, t.floor, floor, t.column, column];
  if (item.direct) text.push(t.direct);
  if (item.id === sortYard(state).delivered) {
    text.push(t.next);
    button.classList.add('lf-next');
  }
  if (!inReach(scene, state.bay, item.cell)) {
    text.push(t.change);
    button.classList.add('lf-out');
  }
  const box = span('lf-parcel', (item.direct ? '★' : '') + (item.id + 1));
  button.append(box, span('lf-size', '▪'.repeat(item.size)));
  button.setAttribute('aria-label', text.join(' '));
  button.title = text.join(' ');
  return button;
}

function frame(scene, state, cell, ctx) {
  const { t } = ctx;
  const item = scene.boxes.find(box => box.cell === cell);
  if (item && ready(state, item.id)) return boxCell(scene, state, item, ctx);
  if (scene.walls.includes(cell)) return span('lf-window lf-sign', t.wall);
  const gate = scene.gates.find(([tile]) => tile === cell);
  if (gate) {
    const closed = state.clock % cycle === gate[1];
    const panel = span('lf-window lf-awning' + (closed ? ' lf-shut' : ''), closed ? t.shut : t.open);
    panel.setAttribute('aria-label', t.gate + ' ' + panel.textContent);
    return panel;
  }
  const win = span('lf-window', '');
  if (cell === state.cell) {
    win.classList.add('lf-here');
    win.append(span('lf-platform', t.lift));
  } else if (item) {
    win.append(span('lf-cleared', '✓'));
  }
  return win;
}

function mark(node, cell, arrows) {
  const route = arrows.get(cell);
  if (route) {
    const arrow = span('lf-arrow', route);
    arrow.setAttribute('aria-hidden', 'true');
    node.append(arrow);
  }
  return node;
}

function floorLabel(scene, state, level, t) {
  const label = span('lf-floor', (floors - level) + 'F');
  if (!scene.gusts.some(([row]) => row === level)) return label;
  const active = windy(scene, level, state.clock);
  const wind = span('lf-wind' + (active ? ' lf-gust' : ''), '≋');
  wind.setAttribute('aria-label', active ? t.gust : t.calm);
  label.append(wind);
  return label;
}

export function facade(scene, state, ctx, path) {
  const board = group('lf-board' + (scene.night ? ' lf-night' : ''));
  const arrows = directions(state.cell, path);
  for (let i = 0; i < street; i++) {
    if (i % width === 0) board.append(floorLabel(scene, state, i / width, ctx.t));
    board.append(mark(frame(scene, state, i, ctx), i, arrows));
  }
  board.append(span('lf-floor', 'G'));
  const truck = span('lf-truck', '');
  truck.setAttribute('role', 'img');
  truck.setAttribute('aria-label', ctx.t.truck);
  for (let i = 0; i < width; i++) {
    const road = span('lf-road', '');
    if (street + i === ground(state.bay)) road.append(truck);
    board.append(mark(road, street + i, arrows));
  }
  return board;
}
