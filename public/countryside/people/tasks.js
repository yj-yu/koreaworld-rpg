// The people as the crews order them: who does which work, in what shape and clothes, and how a person is written into the table of the shader.
// ESTIMATED: that older women do most of the work close to the ground and men most of that with machines, as pictures of the farming year show it.
import { hash } from '../../nature/kit.js';
import { outfitOf } from './dress.js';
import { COLUMNS } from './motion.js';
import { TASKS, TASK_NAMES } from './poses.js';
import { SPORT_ROLES } from './sport/roles.js';
import { VISITOR_ROLES } from './visitors/roles.js';

/** role: task (poses.js), figure (figures.js), wardrobe (dress.js), size [from, to] of 1.62 m */
const WOMAN = [.91, .98];
const MAN = [.99, 1.06];
export const ROLES = {
  weeder: ['weed', 'weeder', 'farmWoman', WOMAN],
  picker: ['pick', 'picker', 'farmWoman', WOMAN],
  stirrer: ['stir', 'worker', 'farmWoman', WOMAN],
  cook: ['kimjang', 'cook', 'elderWoman', WOMAN],
  puller: ['pull', 'worker', 'farmWoman', WOMAN],
  planter: ['plant', 'planter', 'farmWoman', WOMAN],
  carrier: ['trays', 'carrier', 'farmMan', MAN],
  sweeper: ['sweep', 'sweeper', 'elderMan', [.96, 1.02]],
  raker: ['rake', 'raker', 'farmWoman', WOMAN],
  mower: ['mow', 'mower', 'farmMan', MAN],
  poler: ['pole', 'poler', 'farmMan', MAN],
  plucker: ['reach', 'worker', 'farmWoman', WOMAN],
  climber: ['ladder', 'climber', 'farmWoman', WOMAN],
  stroller: ['stroll', 'stroller', 'elderWoman', [.9, .95]],
  sitter: ['floor', 'granny', 'elderWoman', WOMAN],
  oldman: ['floor', 'farmer', 'elderMan', [.96, 1.02]],
  fanner: ['fan', 'fanner', 'elderWoman', WOMAN],
  percher: ['edge', 'farmer', 'elderMan', [.96, 1.02]],
  mender: ['mend', 'mender', 'fisher', [.96, 1.04]],
  diver: ['haul', 'diver', 'diver', WOMAN],
  sorter: ['pick', 'sorter', 'diver', WOMAN],
  angler: ['angle', 'farmer', 'angler', MAN],
  pupil: ['wait', 'child', 'child', [.77, .92]],
  overseer: ['stand', 'farmer', 'farmMan', MAN],
  ...SPORT_ROLES,
  ...VISITOR_ROLES,
};

/**
 * at: { x, y, z } and, for one who walks, { sx, sz } of the slope. seed: a whole number that stays the same for this person
 * way: half the length of the walk in metres, speed: metres a second.
 * wear: another wardrobe than that of the role, for the season
 */
export function person(role, at, yaw, seed, { way = 0, speed = .4, wear } = {}) {
  const [task, figure, wardrobe, [small, tall]] = ROLES[role];
  const draw = n => hash(seed, n, 23);
  return {
    role, sx: 0, sz: 0, ...at, yaw, way, speed, figure,
    task: TASK_NAMES.indexOf(task),
    seed: .02 + .96 * draw(1),
    size: small + (tall - small) * draw(2),
    dress: outfitOf(wear || wardrobe, draw(3)),
    cycle: TASKS[task].cycle * (.88 + .24 * draw(4)),
    stride: TASKS[task].stride || 1,
    fine: false,
  };
}

/** Writes a person into line i of the table, places counted from [ox, oz]. shape: [pair of lines, first texel] of shapes.js. The order is that of GIVEN in motion.js */
export function writeLine(table, i, a, shape, ox, oz) {
  table.set([
    a.x - ox, a.y, a.z - oz, a.seed,
    a.sx, a.sz, a.way, a.speed,
    a.yaw, a.size, shape[0], a.dress,
    a.task, a.cycle, a.stride, shape[1],
  ], i * COLUMNS * 4);
  if (a.keys) table.set(a.keys, (i * COLUMNS + COLUMNS) * 4 - a.keys.length); // the places of one who plays, sport/play.js
}
