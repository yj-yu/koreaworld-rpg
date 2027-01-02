import { compile, coordinate } from './boards.js';
import { trace } from './trace.js';
import { patterns, opticalPlan } from './search.js';

const raw = '.#oxy>v<^*123456';
const alphabet = '0123456789ABCDEF';
export const template = {
  cells: [
    '.........',
    '..o.2o..*',
    '..1......',
    '..o.#o...',
     '.........',
    '>.o..o...',
    '.........'
  ].join(''),
  limit: 4
};

export function compileScene(scene) {
  return compile(0, 8, {
    rows: scene.cells.match(/.{9}/g), limit: scene.limit,
    name: ['나만의 달빛 편지', 'Custom moonlight letter'],
    clue: ['별에서 거꾸로 따라가며 마지막 거울 자리를 찾아보세요.',
      'Trace backward from the star to find the last socket.']
  });
}

// Enforce editor constraints even for unfinished drafts. Spacing leaves
// room for large controls when played on the narrowest supported screen.
function invalid({ cells, limit }) {
  if (!Number.isInteger(limit) || limit < 1 || limit > 10 ||
      typeof cells !== 'string' || cells.length !== 63 || [...cells].some(c => !raw.includes(c))) return 'invalid';
  const board = compileScene({ cells, limit });
  if (board.emitters.length > 1 || board.goals.length > 1 ||
      '123456'.split('').some(d => cells.indexOf(d) !== cells.lastIndexOf(d))) return 'invalid';
  if (board.controls.length > 10) return 'many';
  if (board.start.filter(Boolean).length > limit) return 'quota';
  const sockets = board.controls.map(c => coordinate(c.id));
  if (sockets.some((p,i) => sockets.some((q,j) =>
    i < j && Math.abs(p.x - q.x) < 2 && Math.abs(p.y - q.y) < 2))) return 'close';
  return null;
}

export function encode(scene) {
  if (!scene || invalid(scene)) return null;
  return 'MP1-' + alphabet[scene.limit] + '-' + [...scene.cells].map(c => alphabet[raw.indexOf(c)]).join('');
}

export function decode(code) {
  if (typeof code !== 'string' || code.length !== 69 || !/^MP1-[1-9A]-[0-9A-F]{63}$/.test(code)) return null;
  const scene = {
    limit: alphabet.indexOf(code[4]),
    cells: [...code.slice(6)].map(c => raw[alphabet.indexOf(c)]).join('')
  };
  return invalid(scene) ? null : scene;
}

export function edit(scene, id, tile) {
  if (!Number.isInteger(id) || id < 0 || id >= 63 || typeof tile !== 'string' ||
      tile.length !== 1 || !raw.includes(tile)) return { error: 'invalid' };
  const cells = [...scene.cells];
  const unique = '>v<^'.includes(tile) ? '>v<^' : '*123456'.includes(tile) ? tile : '';
  for (let i = 0; i < cells.length; i++) if (unique.includes(cells[i])) cells[i] = '.';
  cells[id] = tile;
  return revise({ cells: cells.join(''), limit: scene.limit });
}

export function revise(scene) {
  const error = invalid(scene);
  return error ? { error } : { scene };
}

export function verify(scene) {
  if (!scene || invalid(scene)) return { error: 'invalid' };
  const board = compileScene(scene);
  if (!board.emitters.length || !board.goals.length || !board.controls.length) return { error: 'missing' };
  if (Array.from(board.stamps).includes(undefined)) return { error: 'order' };
  if (trace(board, board.start).complete) return { error: 'ready' };
  const all = patterns({ ...board, limit: 10 });
  if (!all.length) return { error: 'blocked' };
  const count = row => row.filter(n => n > 0).length;
  const answers = all.filter(a => count(a) <= scene.limit);
  if (!answers.length) return { error: 'short', need: Math.min(...all.map(count)) };
  const plan = opticalPlan(board, board.start, answers);
  return { board, clicks: plan.length, routes: answers.length };
}

export function restoreStudio(data) {
  if (data?.v !== 1 || !Array.isArray(data.undo) || data.undo.length > 40 ||
      Object.keys(data).some(k => !['v','undo','current'].includes(k))) return null;
  const scene = decode(data.current);
  const undo = Array.from(data.undo, decode);
  return scene && undo.every(Boolean) ? { scene, undo } : null;
}
