import { area, x, y, footprint, occupied } from './floor.js';
import { doors } from './engine.js';

export function el(tag, kind, text) {
  const item = document.createElement(tag);
  if (kind) item.className = 'cb-' + kind;
  if (text != null) item.textContent = text;
  return item;
}

export function group(cls, ...nodes) {
  const box = el('div', cls);
  box.append(...nodes.filter(Boolean));
  return box;
}

export function button(key, text, disabled = false, cls = '') {
  const item = el('button', 'button', text);
  item.type = 'button';
  item.disabled = disabled;
  item.dataset.cabin = key;
  if (cls) item.classList.add('cb-' + cls);
  return item;
}

export function selected(item, yes) {
  item.setAttribute('aria-pressed', String(yes));
  return item;
}

export const code = id => 'ABCDEFGH'[id];
export const sec = (n, t) => n + t.sec;
export const doorName = (door, t) => door === '*' ? t.either : t[door];

function tileType(scene, cell) {
  if (scene.walls.includes(cell)) return 'wall';
  if ([0, 1, 4, 5].includes(cell)) return 'bay';
  if (y(cell) === 0 || y(cell) === 3) return 'seat';
  if (cell === 14 || cell === 15) return 'standby';
  return 'aisle';
}

function floorTile(scene, state, cmd, cell, ctx) {
  const { name, t } = ctx;
  const event = scene.events[state.turn];
  const group = scene.groups[event.id];
  const type = tileType(scene, cell);
  const occupant = scene.groups.find(item => {
    const at = state.places[item.id];
    return at >= 0 && cell >= at && cell < at + item.size;
  });
  const destination = group.places.find(at => cell >= at && cell < at + group.size);
  const open = event.board && destination !== undefined &&
    !(occupied(scene, state) & footprint(destination, group.size));
  const tile = open ? button('cell-' + destination, '', false, 'tile') : el('span', 'tile');
  tile.classList.add('cb-' + type);
  const label = [t.seatNo, cell + 1, t[type]];
  if (!open) tile.setAttribute('role', 'img');
  if (occupant) {
    const part = cell - state.places[occupant.id];
    tile.classList.add('cb-occupied');
    if (occupant.id === event.id) tile.classList.add('cb-leaving');
    label.push(code(occupant.id), name(occupant.name));
    tile.append(el('strong', '', part ? '↔' : code(occupant.id)));
  } else if (type !== 'aisle') {
    if (type !== 'wall') tile.append(el('b', '', cell + 1));
    if (type === 'bay' || type === 'standby') tile.append(el('span', '', t[type]));
  }
  if (open) {
    selected(tile, destination === cmd.place);
    tile.classList.add('cb-open');
    if (cell !== destination) {
      tile.tabIndex = -1;
      label.push(t.seatNo, destination + 1);
    }
  }
  tile.title = label.join(' ');
  tile.setAttribute('aria-label', tile.title);
  return tile;
}

function pathOverlay(move) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'cb-path');
  svg.setAttribute('viewBox', '0 0 600 400');
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  const points = move.path.map(cell => [(x(cell) + move.group.size / 2) * 100, y(cell) * 100 + 50]);
  const polyline = document.createElementNS(ns, 'polyline');
  polyline.setAttribute('points', points.map(pair => pair.join(',')).join(' '));
  polyline.setAttribute('stroke', '#ffda85');
  polyline.setAttribute('stroke-linejoin', 'round');
  polyline.setAttribute('stroke-width', '9');
  polyline.setAttribute('stroke-dasharray', '14 8');
  polyline.setAttribute('fill', 'none');
  svg.append(polyline);
  const [cx, cy] = points[0];
  const dot = document.createElementNS(ns, 'circle');
  dot.setAttribute('cx', cx);
  dot.setAttribute('cy', cy);
  dot.setAttribute('r', '11');
  dot.setAttribute('fill', '#ffda85');
  svg.append(dot);
  return svg;
}

export function floor(scene, state, cmd, move, ctx) {
  const { t } = ctx;
  const event = scene.events[state.turn];
  const grid = group('grid');
  for (let cell = 0; cell < area; cell++) grid.append(floorTile(scene, state, cmd, cell, ctx));
  if (move?.path) grid.append(pathOverlay(move));
  const openings = ['F', 'R'].map(key =>
    selected(button('door-' + key, t[key], !doors(event).includes(key)), cmd.door === key));
  return group('outline', group('windows'), grid, group('doors', ...openings));
}

export function description(scene, event, ctx) {
  const { name, t } = ctx;
  const group = scene.groups[event.id];
  return [name(scene.stops[event.stop]), event.board ? t.board : t.alight, code(event.id),
    name(group.name), group.extra ? t.late : ''].filter(Boolean).join(' / ');
}

export function queue(scene, record, ctx) {
  const { t, name } = ctx;
  const list = el('ol', 'queue');
  scene.events.forEach((event, i) => {
    const action = record.moves[i];
    const item = el('li', i === record.state.turn ? 'current' : '');
    const location = action ? t.seatNo + ' ' + (action.command.place + 1) + ' / ' + sec(action.duration, t) :
      doorName(event.door, t);
    item.append(el('strong', '', code(event.id) + ' ' + name(scene.groups[event.id].name)),
      el('span', '', name(scene.stops[event.stop]) + ' ' + (event.board ? t.board : t.alight)),
      el('span', '', location));
    list.append(item);
  });
  return list;
}
