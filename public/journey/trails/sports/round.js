import { distance } from '../line.js';

const progress = new WeakMap();
export const goal = 3, radius = 120;

// The game may reuse its object on a new session. Keep only a bounded set
// of coordinates and names, and check the session token as well as owner.
export function round(ctx) {
  const previous = progress.get(ctx.game);
  if (previous?.current() && previous.owner === ctx.active()) return previous;
  const game = { owner: ctx.active(), current: ctx.current, visits: [], target: null };
  progress.set(ctx.game, game);
  return game;
}

export function available(visits, point) {
  // Different pitches within a complex can have separate coordinates.
  // Award one visit for that facility even if another pitch is farther away.
  return !visits.some(v => distance(v, point) <= 2 * radius ||
    (v.province === point.province && v.town === point.town && v.name === point.name));
}

export function confirm(ctx, game, point) {
  if (!ctx.current() || game.owner !== ctx.active() || !game.current() ||
      progress.get(ctx.game) !== game || game.visits.length === goal) return false;
  const pos = ctx.position();
  if (ctx.mode() !== 'foot' || ctx.game.st?.onGround === false || !pos || !(distance(pos, point) <= radius) ||
      !available(game.visits, point)) return false;
  game.visits.push(point);
  game.target = null;
  return true;
}

export function pin(ctx, game, point) {
  if (!ctx.current() || game.owner !== ctx.active() || !game.current() || progress.get(ctx.game) !== game) {
    return false;
  }
  const previous = game.target;
  game.target = game.visits.length < goal && available(game.visits, point) ? point : null;
  if (ctx.navigate(point.lat, point.lon, point.name)) return true;
  game.target = previous;
  return false;
}

// Sort references, not decoded copies of every facility. A result holds no
// reference to its province, so an active target can survive phone closure.
export function nearby(page, { town, sport, free }, pos) {
  const list = [];
  for (const row of page.rows) {
    if (town !== -1 && row[1] !== town) continue;
    const options = row[free ? 5 : 4];
    if (!options || (sport && !(sport & options))) continue;
    const range = pos ? distance(pos, { lat: row[2] / 1e6, lon: row[3] / 1e6 }) : null;
    list.push({ row, range });
  }
  return list.sort((a, b) => a.range - b.range);
}

export function place(page, row) {
  const [name, town, lat, lon, mask, free, park] = row;
  return { name, town: page.towns[town], province: page.province, lat: lat / 1e6, lon: lon / 1e6, mask, free, park };
}
