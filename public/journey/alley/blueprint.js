import { postDefaults, postMark, postProblem, postCourse, deliveryReport } from './post-design.js';
import { BOAT, floodDefaults, floodFlags, floodMark, floodProblem, rescueCourse, evacuationReport } from './flood-design.js';
import { caseFlags, caseMark, caseProblem, investigation, validateEvidence, suggestChanges } from './case-design.js';
import { compileStreet } from './stride.js';
import { morning, replay } from './day.js';
import { smallStep } from './escort.js';
import { trail } from './trail.js';
import { words } from './words.js';

// A finite vocabulary keeps imported layouts independent of HTML, local
// save keys, URLs and executable code. Coordinates are always grid cells.
export const COLS = 5, ROWS = 4;
export const CELL_COUNT = COLS * ROWS;
export const MAX_PLACES = 16;
export const tiles = [
  { name: 'emptyCell' },
  { name: 'paving', kind: 'yard', y: 0, w: 1.56, d: 1.32 },
  { name: 'box', kind: 'crate', y: .47, w: .98, d: .96 },
  { name: 'stool', kind: 'stool', y: .32, w: .85, d: .81 },
  { name: 'bonnet', kind: 'car', y: .81, w: 1.56, d: 1.18 },
  { name: 'rail', kind: 'wall', y: 1.13, w: .63, d: 1.27 },
  { name: 'fan', kind: 'unit', y: .94, w: 1.12, d: .77 },
  { name: 'quilt', kind: 'mat', y: 1.57, w: 1.36, d: 1.14 },
  { name: 'porch', kind: 'yard', y: 0, w: 1.52, d: 1.32, shelter: true },
];
export const flags = ['noMark', 'adultStart', 'finishSpot', 'warmEarly', 'warmLate', 'warmAll',
  'babyStart', 'lightA', 'lightB', 'walker', ...caseFlags, ...floodFlags, 'letterHere'];
export const weather = ['always', 'earlyRain', 'lateRain', 'twoShowers'];
export const limits = [12, 16, 20, 24];
export const cellName = i => String.fromCharCode(65 + i % COLS) + (1 + Math.floor(i / COLS));
const id = i => 'plot' + i;
const inRange = (n, max) => Number.isInteger(n) && n >= 0 && n < max;

export function blank(night = false) {
  const mode = night === 'post' ? postDefaults : night === 'flood' ? floodDefaults : night === 'search' ? { search: true, night: false } : { night };
  return { ...mode, limit: 2, weather: 0, cells: Array.from({ length: CELL_COUNT }, () => [0, 0]) };
}

export function template(night) {
  const plan = blank(night);
  const rows = plan.post ? [
    [0, 8], [1, 6], [2, 3], [3, 2, 34], [4, 1, 2],
    [5, 2, 34], [6, 5], [7, 3], [8, 5], [9, 2],
    [10, 1, 1], [11, 8], [12, 1], [13, 4], [14, 1],
  ] : plan.flood ? [
    [0, 5], [1, 2], [2, 6], [3, 5, 28], [4, 7, 23],
    [5, 2, 26], [6, 1], [7, 4, 24], [8, 2], [9, 3],
    [10, 1, 1], [11, 8], [12, 2], [13, 3, 33], [14, 1, 9],
  ] : plan.search ? [
    [0, 5], [1, 6], [2, 7], [3, 5], [4, 8], [5, 2, 15], [7, 3, 12], [9, 1],
    [10, 1, 1], [11, 8, 21], [12, 4], [13, 2, 10], [14, 1, 9], [16, 2], [18, 3, 14],
  ] : night ? [
    [0, 1, 6], [1, 1, 7], [2, 2], [4, 1, 2], [5, 2, 1], [7, 4],
    [8, 2, 8], [9, 8], [10, 1], [11, 5], [12, 6], [14, 1, 9], [17, 1], [18, 3],
  ] : [
    [0, 5, 3], [1, 6], [2, 7, 5], [3, 5], [4, 8, 2], [5, 2], [7, 3], [9, 1],
    [10, 1, 1], [11, 8], [12, 4, 4], [13, 2], [14, 1, 9], [16, 1], [18, 3],
  ];
  for (const [index, type, flag = 0] of rows) plan.cells[index] = [type, flag];
  return plan;
}

export function legalFlag(night, flag, search = false, flood = false, post = false) {
  if (post) return postMark(flag);
  if (flood) return floodMark(flag);
  if (search) return caseMark(flag);
  return inRange(flag, 10) && (flag <= 2 || flag === 9 || (night ? flag >= 6 : flag <= 5));
}

export function problem(plan) {
  if (!plan || typeof plan.night !== 'boolean' || !inRange(plan.limit, limits.length) ||
      !inRange(plan.weather, weather.length) || !Array.isArray(plan.cells) ||
      plan.cells.length !== CELL_COUNT) return 'badBlueprint';
  if (plan.search !== undefined && (plan.search !== true || plan.night)) return 'badBlueprint';
  if (plan.flood !== undefined && (plan.flood !== true || plan.night || plan.search)) return 'badBlueprint';
  if (plan.post !== undefined && (plan.post !== true || plan.night || plan.search || plan.flood)) return 'badBlueprint';
  const counts = flags.map(() => 0);
  let size = 0, cars = 0, roofs = 0, walls = 0;
  for (const cell of plan.cells) {
    if (!Array.isArray(cell) || cell.length !== 2) return 'badBlueprint';
    const [type, flag] = cell;
    if (!inRange(type, tiles.length) || !legalFlag(plan.night, flag, plan.search, plan.flood, plan.post) || (!type && flag)) return 'badBlueprint';
    if (!type) continue;
    counts[flag]++;
    size++;
    if (type === 4) cars++;
    if (type === 8) roofs++;
    if (type === 5) walls++;
    if (flag === BOAT && type !== 7) return 'boatQuilt';
    if (flag === 2 && ![1, 8].includes(type)) return 'flatFinish';
  }
  if (size > MAX_PLACES || cars > 3 || roofs > 4 || walls > 4) return 'placeLimit';
  if (counts[9] > 3 || counts[7] + counts[8] > 4) return 'signalLimit';
  if (plan.post) return postProblem(plan, counts);
  if (plan.flood) return floodProblem(plan, counts);
  if (plan.search) return caseProblem(counts);
  if (counts[1] !== 1 || counts[2] !== 1) return 'needEndpoints';
  if (plan.night && counts[6] !== 1) return 'needKitten';
  if (!plan.night && counts[3] + counts[4] + counts[5] !== 3) return 'needSun';
  return null;
}

function rainfall(setting, turns) {
  const early = [2, 5];
  const late = [turns - 7, turns - 4];
  return [[], [early], [late], [early, late]][setting];
}

export function construct(plan) {
  const error = problem(plan);
  if (error) return { error };
  const turns = limits[plan.limit];
  const pads = [], barriers = [], visitors = [];
  const half = Math.floor(turns / 2);
  let start, finish, kitten;
  for (const [i, [type, flag]] of plan.cells.entries()) {
    if (!type) continue;
    const x = (i % COLS - 2) * 1.91;
    const z = (Math.floor(i / COLS) - 1.5) * 1.58 + .12;
    const pad = { ...tiles[type], id: id(i), cell: i, x, z };
    pads.push(pad);
    if (pad.shelter) {
      barriers.push({ kind: 'canopy', id: 'roof' + i, x, z, w: 1.69, d: 1.39, y: 2.24, base: 2.11 });
    }
    if (flag === 1) start = pad.id;
    if (flag === 2) finish = pad.id;
    if (flag === 6) kitten = pad.id;
    if (flag >= 3 && flag <= 5) {
      pad.heat = [flag === 4 ? half - 1 : 0, flag === 3 ? half - 1 : turns - 1];
      pad.scent = words[['earlyScent', 'lateScent', 'longScent'][flag - 3]];
    }
    if (flag === 7 || flag === 8) pad.lamp = { period: 4, phase: flag === 7 ? 0 : 2, duration: 2 };
    if (flag === 9) visitors.push({ at: pad.id, period: 4, phase: plan.post ? 0 : i % 4 });
  }
  const search = plan.search ? investigation(plan, pads, turns) : undefined;
  const post = plan.post ? postCourse(plan, pads) : undefined;
  const flood = plan.flood ? rescueCourse(plan, pads, turns) : undefined;
  if (search) finish = start;
  if (flood) finish = flood.boat;
  const block = compileStreet({
    id: 'workshop', custom: true, post, flood, search, kitten, basket: kitten && finish,
    title: words[post ? 'buildPost' : flood ? 'buildRescue' : search ? 'buildSearch' : kitten ? 'nightBuild' : 'dayBuild'],
    intro: words[post ? 'mailHow' : flood ? 'rescueHow' : search ? 'searchHow' : kitten ? 'howNight' : 'tips3'], ending: words[post ? 'delivered' : flood ? 'evacuated' : search ? 'foundFriend' : kitten ? 'nest' : 'meal'],
    coat: kitten ? 'mackerel' : 'cheese', accent: kitten ? 0x735375 : 0x377564,
    turns, start, pads, visitors, barriers, rain: rainfall(plan.weather, turns),
    guest: { at: finish, start: 0, end: turns - 1 },
  });
  return { block };
}

function reachable(block, little) {
  const seen = new Set([little ? block.kitten : block.start]);
  for (const from of seen) {
    for (const { id: to } of block.pads) {
      if (seen.has(to)) continue;
      const move = little ? smallStep(block, from, to, false) : block.edges[0].get(from).get(to);
      if (move.path) seen.add(to);
    }
  }
  return seen;
}

// Static reachability explains disconnected places, but only a full
// replay verifies weather, light phases, energy and passers-by.
export function assess(plan) {
  const { block, error } = construct(plan);
  if (error) return { error };
  const adult = reachable(block, false);
  const required = new Set([block.guest.at]);
  let details = {};
  if (block.post) for (const letter of block.post.letters) required.add(letter.at);
  if (block.flood) {
    required.add(block.flood.switchAt);
    for (const a of block.flood.animals) required.add(a.at);
  }
  if (block.search) {
    required.add(block.search.hidden);
    for (const station of block.search.stations) required.add(station.at);
    details = validateEvidence(block);
    if (details.error) return { ...details, suggestions: suggestChanges(block) };
  }
  const missing = block.pads.filter(p => !adult.has(p.id) && (p.heat || required.has(p.id)));
  if (missing.length) return { error: 'noLanding', cells: missing.map(p => p.cell) };
  if (block.kitten && !reachable(block, true).has(block.basket)) return { error: 'shortLegs' };
  const steps = trail(block, morning(block));
  const played = steps && replay(block, steps);
  if (played?.state.result !== 'home') return { ...details, error: 'noFinish' };
  if (block.post) details.mail = deliveryReport(block, played);
  if (block.flood) details.rescue = evacuationReport(block, played);
  return { ...details, block, steps, unused: block.pads.filter(p => !adult.has(p.id)).map(p => p.cell) };
}
