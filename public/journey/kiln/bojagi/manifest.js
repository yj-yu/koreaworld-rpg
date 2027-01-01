import { check } from '../journal/archive.js';
import { course } from '../carriage/road.js';
import { truck, restore } from '../carriage/garage.js';
import { swatches } from './cloth.js';
import { fold, spread, face, wrapping } from './fold.js';

// Each new direction of the seam braces one more side. A crosswise
// seam gives extra padding, while a lengthwise one saves pushing effort.
export function parcelRoute(order, code) {
  if (typeof code !== 'string' || !/^[0-3]{4}$/.test(code)) return null;
  const path = [...code].map(Number);
  let sheet = spread();
  for (const move of path) {
    sheet = fold(sheet, move);
    if (!sheet) return null;
  }
  const turns = path.slice(1).filter((m, i) => (m >> 1) !== (path[i] >> 1)).length;
  const index = (order.shift + turns - 1) % 3;
  const road = course(order, index);
  const settings = road.setting;
  const color = swatches(order);
  const top = face(sheet, 0);
  const extra = { pads: turns - 1, energy: 3 - turns };
  road.setting = { ...settings, pads: settings.pads + extra.pads, energy: settings.energy + extra.energy };
  road.parcel = { code, top, extra, colors: top.map(color), turns };
  // The exposed side catches a crosswind on alternate open stretches.
  // Keep the base course immutable for the ordinary cart and its records.
  road.stops = road.stops.map((stop, i) => {
    if (!i || i % 3 !== 0) return stop;
    return { ...stop, wind: path[(i / 3 - 1) % 4] % 2 ? 1 : -1 };
  });
  return road;
}

export function loadParcel(routes, order, round, code) {
  const road = parcelRoute(order, code);
  if (!road || !Number.isInteger(round) || round < 0 || round >= 96) return null;
  const sheet = [...code].map(Number).reduce(fold, spread());
  if (!wrapping(order, round).matches(sheet)) return null;
  if (!routes.has(code)) routes.set(code, { round, run: truck() });
  return road;
}

// At most 96 physical folds per order, each with at most 14 moves,
// 14 record digits and a redo suffix sharing the current 14-move budget.
export const manifest = {
  fresh: book => book.orders.map(() => new Map()),
  fits: rows => rows.every(routes => routes.size <= 96),
  encode: rows => rows.map(routes => Array.from(routes, ([code, { round, run }]) => [
    code, round, run.moves.join(''), run.later.slice().reverse().join(''), run.record.join(''),
  ])),
  decode(book, rows) {
    check(Array.isArray(rows) && rows.length === book.orders.length);
    return rows.map((items, slot) => {
      check(Array.isArray(items) && items.length <= 96);
      const routes = new Map();
      for (const item of items) {
        check(Array.isArray(item) && item.length === 5);
        const [code, round, ...timeline] = item;
        check(!routes.has(code));
        const road = loadParcel(routes, book.orders[slot], round, code);
        check(road);
        routes.get(code).run = restore(road, timeline);
      }
      return routes;
    });
  },
};
