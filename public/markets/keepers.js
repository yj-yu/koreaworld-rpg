// The shops along the covered streets of a market and the merchants behind them, with the hours of the street.
//   keepers(K, 'gyeongdong')   every lane of props-ext/market-lanes.js whose id begins with that name and that has a row in rows.js. { rows: [...ids] } takes only those, none: [].
import { LANES } from '../props-ext/market-lanes.js';
import { shopRow } from './kit/row.js';
import { merchants, WORK } from './merchants.js';
import { ROWS } from './rows.js';
import { WALLS } from './walls.js';
/** What kit/row.js needs for the lanes of a market. The front may stand a little further out than the edge of the roof, the way stays 2.4 m wide or more */
export const lanesOf = (name, only) => LANES.filter(l => (l.id === name || l.id.startsWith(name + '-')) && ROWS[l.id] && (!only || only.includes(l.id)))
  .map(l => ({ id: l.id, line: l.line, half: l.w / 2 + .3, walls: WALLS[l.id], depth: 1.2, aisle: l.w < 6 ? 1.2 : 1.5, eave: l.eave - .1, ...ROWS[l.id] }));
/** Where they stand: [{ id, x, y, z, yaw, trade, work }] */
export const standing = shops => shops.filter(s => !s.shut).map(s => ({ id: s.id, x: s.place[0], y: s.place[1], z: s.place[2], yaw: s.yaw, trade: s.who, work: WORK[s.who]?.filter(w => w !== 'sit') })); // on a stool nobody would see them over the goods
/** Customers before the tables of rows whose signs were read one by one: every third shop or so has one, some two (추정) */
export const buying = shops => shops.filter(s => s.sign && !s.shut).flatMap(s => [0, 1].filter(i => s.r('buy' + i) < (i ? .12 : .4)).map(i => { const a = (s.r('bx' + i) - .5) * (s.w - 1.2), f = s.out + .42; return { id: s.id + '-b' + i, x: s.x + s.ux * a + s.fx * f, y: s.y, z: s.z + s.uz * a + s.fz * f, yaw: s.yaw + Math.PI + (s.r('by' + i) - .5) * .8, trade: 'goods', duty: null, age: 32 + Math.floor(s.r('ba' + i) * 45), col: [0x3a4050, 0x6a3b48, 0x55604a, 0x7a7468, 0x2c2f36, 0x8a5a44][Math.floor(s.r('bc' + i) * 6)], work: [null, null, 'shelve'] }; }));
/** open(hour): the lamps of the roof burn from 6:30 to 22:30, the shops are kept 8 to 21 (추정) */
export function keepers(K, name, { open = h => h >= 8 && h < 21, rows, ...o } = {}) {
  const men = merchants(K, { prefix: name, ...o }), lanes = lanesOf(name, rows); let t = 0, row = null;
  return {
    men, get row() { return row; },
    step(dt) {
      if (!row && lanes.length && (t -= dt) < 0) { t = 1; const S = K.G().streamer; if (lanes.every(l => l.line.every(([x, z]) => S.isChunkLoaded(Math.floor(x / 500), Math.floor(z / 500))))) { row = shopRow(K, { lanes, sheets: ['raw', 'shop', 'dried', 'seafood'] }); men.set([...standing(row.shops), ...buying(row.shops)]); } }
      const on = open(K.hour()); men.step(dt, !!row && on); row?.step(dt, on ? 1 : .12);
    },
    dispose() { men.clear(); row?.dispose(); },
  };
}
