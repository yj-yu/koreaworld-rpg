import { shapes, wood, oak, brass, cream, dark, red, teal, plant } from './shape.js';
import { radio, bakery, garden } from './workshop.js';
import { cinema, stars, sewing } from './studio.js';
import { bike, press } from './street.js';
import { FLOOR } from './raster.js';
import { neighbours, walk, SIDE } from '../room.js';

const sets = { radio, bakery, garden, cinema, stars, sewing, bike, press };
const walls = ['#a4bfad', '#ecc394', '#b2c19d', '#ceaaaa', '#94acc5', '#e5aca0', '#91b5af', '#c4b49d'];

function centre(cell) {
  return [cell % SIDE - 3, Math.floor(cell / SIDE) - 3];
}

function floorBoards(m, tile, active, path) {
  const grain = ['#e8b578', '#f2c588', '#eabc86', '#e4ae76'];
  for (let j = 0; j < 3; j++) {
    const color = grain[(tile + j * 3) % grain.length];
    m.box(0, -.12, (j - 1) / 3, .997, .12, .324, color);
  }
  if (active) m.box(0, .003, 0, .98, .012, .98, '#ffdf6e', true);
  if (path) m.round(0, .016, 0, .105, .018, teal, .105, 'y', true);
}

function windowUnit(m, dusk) {
  m.box(0, .76, 0, 1.92, 1.34, .07, wood);
  m.box(0, .83, .04, 1.8, 1.2, .024, dusk ? '#586890' : '#a6dfee', true);
  m.round(.44, 1.72, .058, .16, .01, dusk ? '#f9efc3' : '#ffde93', .16, 'z', true);
  for (let i = 0; i < 7; i++) {
    const h = .26 + (i * 5 % 4) * .085;
    const x = (i - 3) * .25;
    m.box(x, .83, .06, .24, h, .02, dusk ? '#38456b' : '#8bb5c3');
    if (dusk) m.box(x - .03, .96, .072, .07, .09, .01, cream, true);
  }
  m.box(0, .77, .09, .065, 1.28, .05, wood);
  m.box(0, .7, .07, 2.05, .08, .23, oak);
  plant(m.group(-.65, .78, .12, 0, .47));
}

function wall(m, color) {
  m.box(0, -.12, 0, 7.16, 2.57, .12, color);
  m.box(0, 0, .08, 7.08, .17, .07, wood);
  m.box(0, 2.42, 0, 7.22, .06, .18, cream);
  for (const x of [-3.45, 3.45]) m.box(x, 0, .07, .1, 2.45, .08, oak);
}

function border(m, state, level, view, dusk) {
  const { room } = state;
  for (const [x, z, angle, visible] of [
    [0, -3.56, 0, view.south], [0, 3.56, Math.PI, !view.south],
    [-3.56, 0, -Math.PI / 2, view.east], [3.56, 0, Math.PI / 2, !view.east],
  ]) {
    const side = m.group(x, 0, z, angle);
    if (!visible) {
      side.box(0, -.13, 0, 7.12, .17, .1, wood);
      continue;
    }
    wall(side, walls[level]);
    if (z < 0) windowUnit(side.group(centre(room.window)[0], 0, .08), dusk);
    if (z > 0) {
      side.box(0, 0, .07, 1.15, 2.03, .06, wood);
      side.box(0, 0, .12, .97, 1.94, .06, oak);
      side.round(.36, .94, .15, .05, .06, brass, .05, 'z');
    }
    if (x) {
      const outlet = centre(room.outlet);
      if (Math.sign(x) === Math.sign(outlet[0])) {
        side.box(Math.sign(x) * outlet[1], .26, .07, .24, .15, .05, cream);
      }
      const lamp = side.group(0, 1.64, .18);
      lamp.box(0, 0, 0, .29, .36, .19, dusk ? '#ffe299' : cream, true);
      lamp.box(0, .35, 0, .36, .05, .23, wood);
      lamp.box(0, 0, 0, .36, .05, .23, wood);
    }
  }
}

function visitor(m) {
  for (const x of [-.1, .1]) {
    m.box(x, .01, .04, .15, .1, .25, dark);
    m.box(x, .11, 0, .14, .22, .16, '#374a65');
    m.box(x * 2, .29, 0, .095, .29, .18, red);
  }
  m.box(0, .31, 0, .34, .36, .24, red);
  m.box(0, .59, 0, .4, .09, .29, cream);
  m.box(0, .68, 0, .36, .32, .32, '#f5bb8b');
  m.box(0, .91, -.02, .4, .16, .37, dark);
  for (const x of [-.09, .09]) m.box(x, .81, .16, .034, .051, .02, dark);
  m.round(0, 1.04, 0, .23, .1, brass, .18);
}

export function house(state, person, level, view, options) {
  const polygons = [];
  const shell = shapes(polygons);
  shell.box(0, -.34, 0, 7.14, .21, 7.14, wood);
  border(shell, state, level, view, options.dusk);
  const active = state.floor.placed.get(options.selected) || [];
  for (let i = 0; i < SIDE * SIDE; i++) {
    const [x, z] = centre(i);
    const tile = shapes(polygons, [x, 0, z], FLOOR + i);
    floorBoards(tile, i, active.includes(i), options.path.includes(i));
    if (state.room.floor[i] === '#') {
      tile.box(0, 0, 0, .56, 2.45, .56, cream);
      tile.box(0, 0, 0, .65, .17, .65, oak);
    } else if (state.room.floor[i] === 'd') {
      tile.box(0, .004, .12, .9, .009, .59, teal);
      tile.box(0, .014, .12, .77, .002, .44, '#76b3a2');
    }
  }
  for (const [id, cells] of state.floor.placed) {
    const [x, z] = centre(cells[0]), [x1, z1] = centre(cells.at(-1));
    const turn = z1 !== z ? Math.PI / 2 : 0;
    const group = shapes(polygons, [(x + x1) / 2, .035, (z + z1) / 2], id, turn);
    const width = cells.length - .2;
    group.box(0, -.016, 0, width + .06, .015, .76, options.selected === id ? '#f7cd49' : '#bf8e63');
    sets[person.id][id](group, width);
  }
  const [x, z] = centre(options.at);
  const actor = shapes(polygons, [x, .04, z], FLOOR + options.at, options.turn);
  actor.round(0, 0, 0, .32, .012, '#987455');
  visitor(actor);
  return polygons;
}

// Walk to the closest accessible side of an item, or an empty tile.
// Recalculate from the visitor's current square, not only the entrance.
export function route(state, at, target) {
  const { floor, room } = state;
  const paths = walk({ ...room, door: at }, floor.grid);
  if (target >= FLOOR) return paths.pathTo(target - FLOOR);
  const cells = floor.placed.get(target);
  if (!cells) return [];
  const next = paths.queue.find(cell => neighbours(cell).some(c => cells.includes(c)));
  return next == null ? [] : paths.pathTo(next);
}

export function direction(from, to) {
  const [x, z] = centre(from), [u, v] = centre(to);
  return Math.atan2(x - u, v - z);
}
