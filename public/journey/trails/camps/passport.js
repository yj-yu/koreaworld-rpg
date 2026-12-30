import { distance } from '../line.js';

export const seasons = ['봄', '여름', '가을', '겨울'];
export const types = ['일반야영장', '자동차야영장', '글램핑', '카라반'];
export const extras = ['전기', '온수 제공', '산책로', '놀이터', '무선인터넷'];
export const radius = 120;
const sessions = new WeakMap();

export function passport(ctx) {
  const old = sessions.get(ctx.game);
  const owner = ctx.active();
  if (old?.current() && old.owner === owner) return old;
  const book = { owner, current: ctx.current, stamps: [], target: null };
  sessions.set(ctx.game, book);
  return book;
}

export function current(ctx, book) {
  return sessions.get(ctx.game) === book && book.owner === ctx.active() && book.current() && ctx.current();
}

export function site(page, row, season) {
  const [name, town, lat, lon, open, kinds, amenities] = row;
  return { name, district: page.towns[town], region: page.region,
    lat: lat / 1e6, lon: lon / 1e6, open, kinds, amenities, season };
}

export function eligible(book, point) {
  return !!seasons[point.season] && !!(point.open & (1 << point.season)) &&
    !book.stamps.some(s => s.season === point.season ||
      (s.district === point.district && s.region === point.region) || distance(s, point) <= 2 * radius);
}

// Only four stamps and one detached destination survive closing the phone.
// Navigation is still available if a spot cannot earn a new stamp.
export function navigate(ctx, book, point) {
  if (!current(ctx, book)) return false;
  const old = book.target;
  book.target = point;
  if (ctx.navigate(point.lat, point.lon, point.name)) return true;
  book.target = old;
  return false;
}

export function stamp(ctx, book, point) {
  if (!current(ctx, book) || !eligible(book, point) || ctx.mode() !== 'foot' ||
      ctx.game.st?.onGround === false) return false;
  const pos = ctx.position();
  if (!pos || !(distance(pos, point) <= radius)) return false;
  book.stamps.push(point);
  book.target = null;
  return true;
}

export function matches(page, filter, pos, book) {
  const hits = [];
  for (const row of page.rows) {
    if ((filter.town >= 0 && row[1] !== filter.town) || !(row[4] & (1 << filter.season)) ||
        (filter.type && !(row[5] & filter.type)) || (filter.extra && !(row[6] & filter.extra))) continue;
    if (filter.fresh && !eligible(book, site(page, row, filter.season))) continue;
    const range = pos ? distance(pos, { lat: row[2] / 1e6, lon: row[3] / 1e6 }) : null;
    hits.push({ row, range });
  }
  if (pos) hits.sort((a, b) => a.range - b.range);
  return hits;
}
