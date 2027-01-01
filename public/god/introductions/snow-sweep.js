import { createSnow } from '../../journey/snow-core.js';
import { at, cell, pitch, route, cover, validCell } from './snow-alley.js';

export const square = 31;

// Start with the most recent snow splashes, then fill from the walkway.
// Eight stops, two per child. Everybody ends at the same meeting point.
export function sweepBoard(game) {
  if (game.stage !== 'clear') return null;
  const homes = game.kids.map(p => cell(p));
  const spots = new Set();
  for (const i of [...game.impacts].reverse().concat([27, 35, 30, 32, 0, 8, 54, 62, 2, 6, 56, 60, 28, 34])) {
    if (spots.size === 8) break;
    if (validCell(i) && !cover(game.map, i) && !homes.includes(i) && i !== square) spots.add(i);
  }
  const piles = [...spots];
  const paths = new Map();
  for (const i of new Set([...homes, ...piles])) {
    for (const j of [...piles, square]) paths.set(i * 64 + j, route(game.map, i, j));
  }
  return { piles, homes, paths, map: game.map };
}

const validId = n => Number.isInteger(n) && n >= 0 && n < 4;
const blank = () => [[], [], [], []];
export function assignments(history) {
  const picks = blank();
  let mask = 0;
  if (!Array.isArray(history) || history.length > 8) return null;
  for (const entry of history) {
    if (!Array.isArray(entry) || entry.length !== 2) return null;
    const [kid, pile] = entry;
    if (!validId(kid) || !Number.isInteger(pile) || pile < 0 || pile >= 8 ||
        (mask & (1 << pile)) || picks[kid].length === 2) return null;
    picks[kid].push(pile);
    mask |= 1 << pile;
  }
  return picks;
}

function pathFor(board, kid, stops) {
  const cells = [board.homes[kid]];
  const legs = [];
  for (const i of [...stops.map(j => board.piles[j]), square]) {
    const path = board.paths.get(cells.at(-1) * 64 + i);
    cells.push(...path);
    legs.push(path.length * pitch);
  }
  return { cells, legs, metres: (cells.length - 1) * pitch, stops: stops.slice() };
}

export function plan(board, history) {
  const picks = assignments(history);
  if (!picks) return null;
  const routes = picks.map((stops, kid) => pathFor(board, kid, stops));
  return { routes, slowest: Math.max(...routes.map(r => r.metres)), total: routes.reduce((n, r) => n + r.metres, 0) };
}

// Keep all the player's existing picks in order. Minimise the longest
// walk first and combined distance second. At most 8! completions.
export function suggest(board, history) {
  const picks = assignments(history);
  if (!picks) return null;
  const free = board.piles.map((_, i) => i).filter(i => !history.some(h => h[1] === i));
  const options = picks.map((stops, kid) => {
    const menu = [];
    function add(path, mask) {
      if (path.length === 2) {
        menu.push({ path, mask, metres: pathFor(board, kid, path).metres });
        return;
      }
      for (const i of free) if (!(mask & (1 << i))) add([...path, i], mask | (1 << i));
    }
    add(stops, 0);
    return menu.sort((a, b) => a.metres - b.metres);
  });
  const chosen = [];
  let best;
  function search(kid, used, longest, total) {
    if (best && (longest > best.slowest || (longest === best.slowest && total >= best.total))) return;
    if (kid === 4) {
      const more = chosen.flatMap((path, i) => path.slice(picks[i].length).map(j => [i, j]));
      best = { history: history.concat(more), slowest: longest, total };
      return;
    }
    for (const option of options[kid]) {
      if (option.mask & used) continue;
      chosen[kid] = option.path;
      search(kid + 1, used | option.mask, Math.max(longest, option.metres), total + option.metres);
    }
  }
  search(0, 0, 0, 0);
  return best;
}

export function sweepFrame(board, work, step) {
  const cleaned = new Set();
  const people = work.routes.map((path, id) => {
    const t = Math.min(path.cells.length - 1, Math.max(0, step));
    const n = Math.floor(t);
    const a = at(path.cells[n]), b = at(path.cells[Math.ceil(t)]);
    let elapsed = 0;
    for (const [j, pile] of path.stops.entries()) {
      elapsed += path.legs[j] / pitch;
      if (t >= elapsed) cleaned.add(pile);
    }
    return { id, x: a.x + (b.x - a.x) * (t - n), z: a.z + (b.z - a.z) * (t - n) };
  });
  return { cleaned, people, done: cleaned.size === board.piles.length && step * pitch >= work.slowest };
}

// A local snowman made with the same rolling and placement rules as the
// journey activity. No shared save, XP, real weather or day clock writes.
export function snowFigure(board, work) {
  if (!work || work.routes.some(r => r.stops.length !== 2)) return null;
  const snow = createSnow({});
  const centre = at(square);
  snow.start('alley', centre.x, centre.z, 0);
  function roll(i) {
    const path = work.routes[i].cells;
    for (const n of [...path].reverse().concat(path)) {
      const p = at(n);
      snow.move(p.x, p.z, true);
    }
  }
  // Two pairs roll out from the square and gather back at the centre.
  for (const pair of [[0, 1], [2, 3]]) {
    for (const i of pair) roll(i);
    if (!snow.canPlace()) {
      for (const n of [30, 29, 30, 31, 32, 33, 32, 31]) {
        const p = at(n);
        snow.move(p.x, p.z, true);
      }
    }
    snow.place(centre.x, centre.z, 0, 0);
  }
  return snow.saved.men[0] || null;
}
