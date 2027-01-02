// Dongwon traditional market: where its shops stand. Names and boards: dongwon-signs.js, goods by trade: mangwon-plan.js, lines: ../props-ext/market-lanes.js, house walls: walls.js.
import { TRADE, frame, hash } from './mangwon-plan.js';
import { REAL } from './dongwon-signs.js';
import { WALLS } from './walls.js';
import { STEP, wallAt } from './kit/walls-code.js';
const { min, max, round } = Math;
export const IDS = ['dongwon', 'dongwon-s'];
/** Where the roof ends, metres along the lane: on the pavement of the road it meets */
export const END = Object.fromEntries(IDS.map(id => [id, frame(id).length]));
/** Side streets that come in under the roof: spans [from, to] along the lane, south side (off > 0), then north side */
export const MOUTHS = { dongwon: [[[100.5, 108], [243.4, 248]], [[173.6, 180], [226.6, 232.6]]], 'dongwon-s': [[], []] };
/** The raised roofs of the crossings, metres along the main lane, seen on an aerial picture; the last is small */
export const DOMES = { dongwon: [55, 102.5, 177, 229.6], 'dongwon-s': [] };
/** Metres from the middle of a lane to the nearest house between s0 and s1. side 1: the south side of the main lane, the west side of the other */
export function house(id, side, s0, s1) { const W = WALLS[id][side > 0 ? 1 : 0]; let d = 12; for (let s = s0; s < s1; s += STEP) d = min(d, wallAt(W[max(0, min(W.length - 1, round(s / STEP)))])); return d; }
let made = null;
/** Every shop as mangwon-shops.js wants it */
export function shops() {
  if (made) return made; made = [];
  for (const id of IDS) for (const [k, side] of [['north', -1], ['south', 1]]) {
    let i = 0;
    for (const [from, to, rows] of REAL[id][k]) {
      const share = rows.reduce((a, r) => a + (r[3]?.wide || 1), 0); let at = from;
      for (const [name, trade, sign, more = {}] of rows) {
        const w = (to - from) * (more.wide || 1) / share, s = at + w / 2, T = TRADE[trade], key = `${id}/${k[0]}${i++}`, h = hash(key), late = T[0] === 'food', wall = house(id, side, at + .4, at + w - .4); at += w;
        made.push({ id: key, lane: id, s, side, w, wall, back: max(3.15, min(4.35, wall)), open: 1, trade, kind: T[0], pic: more.pic || T[1], goods: T[2], name, sign, disc: more.disc, h, hours: [T[0] === 'fish' || T[0] === 'greens' || trade === 'tteok' ? 8 : 9 + (h >>> 9) % 2, late ? 20.5 + ((h >>> 11) % 2) * .5 : 19.5 + ((h >>> 11) % 3) * .5], rest: (h >>> 13) % 9 === 0 });
      }
    }
  }
  return made;
}
