// Where the herb street (서울약령시, 약령중앙로) stands: its middle line, the walls of the shops along it, and what stands in front of each.
//   Walls are the map's own. Names, widths, colours and awnings of the shops follow road views of July 2026, read one by one (gyeongdongmore-signs.js). What lies before each shop is an estimate (추정).
import { HERB_SIGNS, HERB_HIGH } from './gyeongdongmore-signs.js';
import { sign } from './gyeongdong-boards.js';
import { onWalls } from './gyeongdong-gates-plan.js';
export const LINE = [[5188.7, -1301.7], [5189.2, -1310.7], [5194.1, -1363.6], [5195.6, -1380.3], [5198.2, -1409.7], [5201.2, -1444.9], [5204.9, -1488.2], [5206.6, -1507.6], [5209.3, -1538.3], [5211.2, -1560.4], [5214, -1593.4], [5217.9, -1638.4], [5221.9, -1683.7], [5225.9, -1729.2], [5229.5, -1770.8], [5231.4, -1793.8], [5233.4, -1816.8]];
// x, z of the left and of the right end seen from the street, height of the house
export const WALLS = [
  [5180.7,-1317.3,5183.2,-1345.3,59],
  [5186.1,-1359.1,5187.7,-1377.1,21],
  [5188.5,-1386.2,5189.3,-1400.4,4],
  [5189.7,-1400.7,5190,-1408,4],
  [5191.4,-1416.5,5192.2,-1428.8,7],
  [5191.3,-1433.3,5191.6,-1439.4,14],
  [5192.4,-1440.5,5192.7,-1447.6,11],
  [5194.4,-1451.7,5195.1,-1460.8,4],
  [5195.4,-1461.7,5195.9,-1468.2,14],
  [5195.4,-1471.6,5195.7,-1480.3,12],
  [5196.6,-1482.7,5197.3,-1491.5,10],
  [5198.1,-1494.7,5198.6,-1503.6,15],
  [5199.2,-1515.4,5200.6,-1521.7,11],
  [5200.7,-1521.8,5201.2,-1529.2,8],
  [5201.1,-1531.1,5201,-1538.5,4],
  [5200.4,-1540.5,5200.6,-1545.6,11],
  [5201.8,-1549.6,5201.9,-1557.1,13],
  [5203.8,-1560.8,5203.8,-1570.9,4],
  [5204.5,-1572.9,5204.9,-1582.9,11],
  [5205,-1584.5,5205.2,-1590.5,4],
  [5207.2,-1593.2,5207.6,-1600.6,4],
  [5207.5,-1603.8,5208,-1615.3,7],
  [5207.9,-1617.1,5208.3,-1626.9,4],
  [5209.9,-1633.6,5210.2,-1637.4,4],
  [5210.1,-1641.4,5210.2,-1648.2,11],
  [5211.8,-1650.3,5212.5,-1659.5,6],
  [5211.8,-1661.7,5212.1,-1667.6,4],
  [5211.3,-1667.7,5211.7,-1671.8,4],
  [5211.9,-1674.9,5213.2,-1691.9,11],
  [5216.2,-1716.6,5217,-1725.9,7],
  [5217.4,-1725.9,5218.2,-1734.5,6],
  [5217.2,-1737.5,5217.8,-1742.7,10],
  [5217.2,-1746.4,5219.2,-1753,12],
  [5219.4,-1755.2,5220.3,-1761.3,8],
  [5219.2,-1765.5,5219.9,-1773.9,4],
  [5222.1,-1776.3,5222.3,-1783.4,14],
  [5222.9,-1789.5,5223.4,-1794.3,4],
  [5222.2,-1795.2,5223,-1802.7,4],
  [5199.2,-1327.3,5199.5,-1324,7],
  [5201.1,-1340.5,5200,-1327.3,7],
  [5202.7,-1350.5,5202.2,-1343.4,20],
  [5203.5,-1355,5202.7,-1350.5,20],
  [5204.2,-1373.9,5203.1,-1370.7,7],
  [5204,-1377.6,5203.5,-1374.1,4],
  [5204.9,-1394.1,5203.6,-1378.6,14],
  [5205.6,-1401.5,5205.2,-1395.1,14],
  [5207.1,-1425.8,5206.4,-1416.3,9],
  [5207.9,-1430.5,5207.6,-1426.7,15],
  [5208,-1437.9,5207.9,-1430.9,14],
  [5210.7,-1463.9,5209.9,-1451.7,11],
  [5211.7,-1479.4,5210.6,-1469.3,14],
  [5213.1,-1501.2,5212.7,-1495.5,14],
  [5214.1,-1518.4,5212.9,-1504.9,4],
  [5214.8,-1528.1,5214.1,-1519,4],
  [5220.1,-1585.8,5219,-1575.2,4],
  [5223.4,-1624,5221.2,-1599,14],
  [5223.7,-1634.1,5222.9,-1624.3,7],
  [5227.4,-1666.6,5225.2,-1642.9,10],
  [5228.3,-1677.3,5227.9,-1671.6,10],
  [5229.7,-1700.2,5228.9,-1691.5,12],
  [5230.4,-1709.2,5229.7,-1701.8,9],
  [5232.9,-1721.7,5232.1,-1711.1,11],
  [5233.4,-1749.1,5232.6,-1739,7],
  [5234,-1760.1,5233.9,-1750.7,18],
  [5237.2,-1798.2,5236.5,-1786.7,4],
  [5238.7,-1802.3,5238.6,-1798.6,5]
];
export const GATE = { x: 5191.2, z: -1321.2, yaw: Math.atan2(5188.9 - 5190.6, 28) + .02 };        // looks south, to Wangsan-ro

const { sin, cos, atan2, hypot, round, PI, min, max } = Math;
export const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ h >>> 13) >>> 0; };
const lin = h => [h >> 16, h >> 8, h].map(v => { v = (v & 255) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const GIFT = [0xa8231f, 0xc9a23a, 0x7a1a24, 0x3a2418, 0xd8cdb4].map(lin), PAPER = [[1, .72, .12], [.95, .16, .3], [1, .72, .12], [.92, .2, .38]];
/** the herbs of the pictures, in their order: name, won for a bag of 600 g (추정) */
export const HERBS = [['감초', 14000], ['당귀', 18000], ['황기', 20000], ['작약', 17000], ['백출', 16000], ['구기자', 24000], ['산수유', 25000], ['오미자', 26000], ['대추', 12000], ['맥문동', 28000], ['결명자', 8000], ['영지버섯', 32000], ['계피', 9000], ['수삼', 38000], ['진피', 9000]];

/** the point at `d` metres along the street, and its direction */
export function along(d) {
  for (let i = 0; i + 1 < LINE.length; i++) { const [a, b] = LINE[i], [c, e] = LINE[i + 1], l = hypot(c - a, e - b); if (d <= l || i + 2 === LINE.length) { const t = d / l; return { x: a + (c - a) * t, z: b + (e - b) * t, ux: (c - a) / l, uz: (e - b) / l }; } d -= l; }
}
export const LENGTH = LINE.slice(1).reduce((n, p, i) => n + hypot(p[0] - LINE[i][0], p[1] - LINE[i][1]), 0);

/** Everything of the street. Shapes: what gyeongdong-draw.js sets out. open: shops and goods, or shutters and covers. Same for every player. */
export function lay() {
  const shapes = [], people = [], solids = [], shops = [], fronts = [], signs = []; let nr = 0;
  const put = (F, s, x, z, y = 0, o = {}) => { const c = cos(F.yaw), n = sin(F.yaw); shapes.push({ s, x: F.x + c * x + n * z, z: F.z - n * x + c * z, y, yaw: F.yaw + (o.turn || 0), ...o }); };
  const at = (F, x, z) => [F.x + cos(F.yaw) * x + sin(F.yaw) * z, F.z - sin(F.yaw) * x + cos(F.yaw) * z];
  const solid = (F, x, z, w, d, top, when) => solids.push({ pts: [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].flatMap(([a, b]) => at(F, x + a, z + b)), top, when });
  put(GATE, 'gate', 0, 0, 0, { seen: 400 }); for (const x of [-4.35, 4.35]) solid(GATE, x, 0, 1.62, 1.62, 6);
  for (const [j, { q, x, z, yaw, W: span }] of onWalls(WALLS, LINE, HERB_SIGNS, 12).entries()) {
    const n = max(1, round(span / 4.3)), w = span / n / 3.6, B = { x, z, yaw }, P = !!q.o.P, [bx, bz] = at(B, 0, P ? .83 : .8); if (z > -1334) continue; // the gate stands there
    signs.push({ x: bx, z: bz, y: 3.06, yaw, parts: sign(P ? 'P' : 'H', q, span) });
    for (let k = 0; k < n; k++) {
      const [fx, fz] = at(B, (k + .5 - n / 2) * span / n, 0), F = { x: fx, z: fz, yaw }, r = hash('herb' + j + '/' + k), id = 'herb' + nr++, kind = q.sold === '-' ? 'closed' : q.sold === 'x' ? 'other' : q.sold === 'g' ? 'ginseng' : q.sold === 'b' ? 'brew' : ['sacks', 'stand'][r & 1], W = 3.6 * w;
      const shut = kind === 'closed'; fronts.push([F.x, F.z, yaw, W / 2 + .3, -1.2, 3.4, 3.8]);
      put(F, 'shut', 0, .02, 0, { w, when: shut ? undefined : 0, seen: 170 }); if (!shut) put(F, kind === 'other' || r >>> 20 & 1 && kind !== 'brew' ? 'glass' : 'shop', 0, .02, 0, { w, when: 1, seen: 170 });
      if (q.o.awn && !shut) put(F, 'awning', 0, .8, 2.6, { tint: lin(parseInt(q.o.awn.slice(1), 16)), w, seen: 130 });
      if (kind === 'other') { if (r >>> 4 & 1) put(F, 'boxes', -W / 2 + .8, 1.4, 0, { when: 1, tint: GIFT[4], turn: .05, k: .9 }); if (r >>> 5 & 1) put(F, 'cart', W / 2 - .7, 1.35, 0, { turn: PI + .2 }); continue; }
      if (shut) { if (r >>> 16 & 1) put(F, 'cart', .9, 1.3, 0, { turn: PI + .2 }); continue; }
      const pick = j => (r + j * 7 + (j * j) % 5) % 15, g = { when: 1 };
      if (kind === 'sacks') {
        for (let a = 0; a < 6; a++) for (let b = 0; b < 2; b++) put(F, 'sack', -W / 2 + .62 + a * .5 * w, 1.42 + b * .52, 0, { ...g, pick: pick(a + b * 6), turn: ((r >>> a) % 7 - 3) * .06, k: .94 + ((r >>> (a + b)) % 5) * .025 });
        solid(F, .05, 1.68, W - .5, 1.05, .6, 1);
      } else if (kind === 'stand') {
        put(F, 'stand', -W / 2 + 1.15, 1.87, 0, g); for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) put(F, 'crate', -W / 2 + .55 + a * .6, 1.87 + .42 - b * .42, .42 + b * .2, { ...g, pick: pick(a + b * 3) });
        solid(F, -W / 2 + 1.15, 1.87, 1.92, 1.3, .9, 1); for (let a = 0; a < 2; a++) { put(F, 'sack', W / 2 - .95 + a * .52, 2.17, 0, { ...g, pick: pick(9 + a) }); put(F, 'boxes', W / 2 - .7, 1.54, a * .42, { ...g, tint: GIFT[(r >>> 4) % 5], turn: .03 * a }); }
        solid(F, W / 2 - .7, 1.92, 1.05, 1.05, .8, 1);
      } else if (kind === 'ginseng') {
        put(F, 'stand', -W / 2 + 1.15, 1.87, 0, g); for (let a = 0; a < 3; a++) { put(F, 'tray', -W / 2 + .52 + a * .63, 2.29, .42, { ...g, pick: a === 1 ? 8 : 13 }); put(F, 'boxes', -W / 2 + .5 + a * .64, 1.45, .82, { ...g, tint: GIFT[(r + a) % 5], k: .52 }); for (let b = 0; b < 3; b++) put(F, 'jar', -W / 2 + .34 + a * .62 + b * .19, 1.87, .62, g); }
        solid(F, -W / 2 + 1.15, 1.87, 1.92, 1.3, .9, 1); put(F, 'boxes', W / 2 - .75, 1.72, 0, { ...g, tint: GIFT[r % 5] }); put(F, 'antlers', W / 2 - .75, 1.72, .44, { ...g, k: .95 }); solid(F, W / 2 - .75, 1.72, 1.05, .5, 1, 1);
      } else {
        put(F, 'shelf', -W / 2 + 1.0, 1.05, 0, g); solid(F, -W / 2 + 1.0, 1.05, 1.6, .5, 1.7, 1); put(F, 'stand', .85, 1.92, 0, { ...g, w: .82 });
        for (let a = 0; a < 5; a++) put(F, 'pot', .2 + a * .33, 2.34, .42, { ...g, turn: a * 1.9 }); for (let a = 0; a < 4; a++) put(F, 'pot', .3 + a * .36, 1.92, .62, { ...g, turn: a * 2.3 + 1, k: 1.1 }); for (let a = 0; a < 2; a++) put(F, 'crate', .5 + a * .7, 1.5, .82, { ...g, pick: pick(a) });
        solid(F, .85, 1.92, 1.6, 1.3, .9, 1);
      }
      if (r >>> 7 & 1) { put(F, 'tarp', -.2, 1.5, 0, { when: 0, tint: lin(r >>> 8 & 1 ? 0x1f6b45 : 0x5a6a72), seen: 90 }); solid(F, -.2, 1.5, 2.1, 1.05, .8, 0); }
      const px = kind === 'stand' || kind === 'ginseng' ? .42 : kind === 'brew' ? -.1 : ((r >>> 6) % 5 - 2) * .45, pz = kind === 'stand' || kind === 'ginseng' ? 1.05 : .98, [mx, mz] = at(F, px, pz), [sx, sz] = at(F, px, kind === 'sacks' ? 2.75 : 3);
      people.push({ id, x: mx, z: mz, yaw, trade: 'dried' }); shops.push({ id, kind, x: sx, z: sz, face: [mx, mz], yaw, herbs: [...new Set(kind === 'ginseng' ? [13, 8] : [0, 1, 2, 3, 4].map(pick))] });
    }
  }
  // boards high on the walls
  for (const [side, text] of HERB_HIGH) for (const l of text.split('\n')) {
    const [at4, name, sub, bg, ink] = l.split(';'), [d, W, up, H] = at4.split(',').map(Number), [o] = onWalls(WALLS, LINE, [[side, `${d - W / 2}-${d + W / 2};x;;;x`]], 12); if (!o) continue; const X = o.x + sin(o.yaw) * .06, Z = o.z + cos(o.yaw) * .06, w = min(W, o.l - .1), two = !!sub, h = H * (two ? .52 : bg ? .66 : .9), dot = sub.replaceAll('|', '\u00b7');
    signs.push({ x: X, z: Z, y: up + H / 2, yaw: o.yaw, parts: [...(bg ? [['box', 0, 0, w, H, .12, bg, 2.62, '#6d6a62']] : [['box', 0, -H * .6, w, .12, .1, '#7f98ac', .3]]), bg ? ['print', name, 0, two ? H * .14 : 0, w * .9, h, .126, ink, 9, .12, 2.62] : ['raise', name, 0, 0, w * .9, h, .04, .1, ink, '#5d6164', .7, 9, .12], ...(two ? [['print', dot, 0, -H * .3, w * .84, H * .2, .126, ink, 9, .1, 2.62]] : [])] });
  }
  // lamp posts on both kerbs in turn, stone posts between, lanterns on wires over the street
  for (let d = 44, k = 0; d < LENGTH - 8; d += 15, k++) { const P = along(d), s = k & 1 ? 1 : -1, nx = -P.uz, nz = P.ux, F = { x: P.x + nx * 3.55 * s, z: P.z + nz * 3.55 * s, yaw: atan2(P.ux, P.uz) }; put(F, 'lamp', 0, 0, 0, { seen: 150 }); solid(F, 0, 0, .26, .26, 4); for (const e of [-6, 6]) { put(F, 'bollard', 0, e, 0, { seen: 60 }); solid(F, 0, e, .36, .36, .4); }
    if (k % 3 === 1) for (const e of [-3.6, -2.5, 3.2].slice(k % 2)) { put(F, 'plant', .1, e, 0, { seen: 110, turn: e, k: .9 + (k * 7 + e * 10) % 5 * .05 }); solid(F, .1, e, .5, .5, 1.5); } }
  for (let d = 38, k = 0; d < LENGTH - 6; d += 13, k++) {
    const P = along(d), nx = -P.uz, nz = P.ux, A = k & 1 ? 1.5 : -1.5, p = t => ({ x: P.x + nx * (t * 2 - 1) * 6.4 + P.ux * A * (t * 2 - 1), z: P.z + nz * (t * 2 - 1) * 6.4 + P.uz * A * (t * 2 - 1), y: 6.3 - 4 * .55 * t * (1 - t) });
    for (let i = 0; i < 6; i++) { const a = p(i / 6), b = p((i + 1) / 6); shapes.push({ s: 'wire', over: P, x: a.x, y: a.y, z: a.z, to: [b.x, b.y, b.z], seen: 80 }); }
    for (let i = 0; i < 5; i++) { const a = p((i + .5) / 5); shapes.push({ s: 'lantern', over: P, x: a.x, y: a.y, z: a.z, yaw: i, tint: PAPER[(k + i) % 4], seen: 120, k: 1.1 }); }
  }
  return { shapes, people, solids, shops, fronts, signs };
}
