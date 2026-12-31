// The older west part of Yeongdeungpo market, three lanes under the cream tent of props-ext/market-lanes.js: which shop stands where (WEST in yeongdeungpo-signs.js).
//   The fronts stand before the walls of the houses, cut by ./kit/row.js; every one of them is built by this market.
import { lanesOf } from './keepers.js';
import { cut } from './kit/row.js';
import { WEST } from './yeongdeungpo-signs.js';
import { hash } from './yeongdeungpo-plan.js';
const { abs } = Math;
export const WEST_ROWS = Object.keys(WEST), WEST_LANES = lanesOf('yeongdeungpo', WEST_ROWS);
/** all fronts, in the words of bays() */
export const WEST_BAYS = WEST_LANES.flatMap(l => { const shops = cut({ ...l, gaps: {}, wide: [4, 6.5] }); return [-1, 1].flatMap(side => {
  const mine = shops.filter(s => s.side === side).sort((a, b) => a.at - b.at); return mine.map((s, i) => { const [trade, from, sign, look = {}] = WEST[l.id][side][i] || [null, null, null, { wall: 1 }], s0 = s.at - s.w / 2, s1 = s.at + s.w / 2;
    // in walking order the right end of a front on side 1 is its lower one
    const next = e => mine.some(q => q !== s && abs((e > 0) === (side > 0) ? q.at + q.w / 2 - s0 : q.at - q.w / 2 - s1) < .3 && abs(q.front - s.front) < .2);
    return { id: `${l.id.slice(13)}${side > 0 ? 'S' : 'N'}${i}`, k: 'w', row: l.id, side, s0, s1, f: s.front, deep: s.depth, x: s.x, z: s.z, yaw: s.yaw, w: s.w - .04, trade, name: sign?.name ?? null, from, sign, look, seed: hash(i * 5.3 + 2 + side + l.id.length * 3 + s0), ends: [-1, 1].filter(e => !next(e)) }; }); }); });
