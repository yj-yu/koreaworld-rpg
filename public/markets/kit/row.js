// A continuous row of open market shops along both sides of a lane: fascia with signboards, louvres over it, shutters, awnings, lamps, tables full of goods, merchants' places.
//   const row = shopRow(K, { id, line, half, ... });  row.shops -> [{ place: [x, y, z], yaw, trade, ... }] for merchants(K).set();  row.step(dt), row.dispose()
//   line: [[x, z], ...] the middle of the lane. half: metres from there to the front of the shops (their tables reach `out` further in), depth: from the front back to the wall.
//   Several lanes of one market: shopRow(K, { lanes: [{ id, line, ... }, ...], what they share }), then all of them together are one mesh of goods, and boards a lane.
//   Draws: 1 for all shops of the row (those near the player in full, the others plain), 1 for all boards. Which shop sells what, widths, colours and wear are estimates (추정).
//   walls: [left, right], how far the houses stand (../walls.js, or profile() of scripts/markets/lane-walls.mjs): then every shop stands before its own wall, none before a side street,
//   and half is the furthest a front may be from the middle. aisle: metres from the middle that stay free.
//   While it stands, the boards, windows, awnings and clutter that the game makes up for any street keep off the strip (../floor.js); boards of upper floors stay.
import { goodsMaterial } from './sheets.js';
import { geometryOf, maker } from './build.js';
import { boards } from './signs.js';
import { cloth, octagon, strip as printed, wood } from './real-signs.js';
import { hash } from '../merchants.js';
import { holdFloor, strip } from '../floor.js';
import { STEP, wallAt } from './walls-code.js';
import { dropTurn, nextTurn } from '../../lib/build-turn.js';
const NEAR = 22, FAR = 130, MOVE = 6, { sin, cos, atan2, hypot, max, min, floor, abs, PI } = Math;
export const lin = h => [1, 3, 5].map(i => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
// goods: cells of the sheets, most common first. boards: what a shop calls itself, by its goods. low: metres the tables stand
export const TRADES = {
  veg: { back: 'back-produce', goods: ['cabbage', 'radish', 'scallion', 'lettuce', 'spinach', 'cucumber', 'carrot', 'potato', 'onion', 'greenchilli', 'mushroom', 'sweetpotato', 'garlic', 'redchilli', 'sprout'], boards: ['채소', '야채 도매', '나물 채소', '배추 무', '쌈채소', '마늘 양파', '햇감자', '고추 대파'], who: 'greens' },
  fruit: { back: 'back-produce', goods: ['apple', 'tangerine', 'pear', 'persimmon', 'strawberry', 'apple', 'tangerine'], boards: ['과일', '청과', '제철 과일', '사과 배', '과일 도매', '감귤 딸기'], who: 'fruit' },
  fish: { back: 'back-fish', goods: ['mackerel', 'squid', 'hairtail', 'pollack', 'croaker', 'shrimp', 'clams', 'mackerel'], boards: ['생선', '수산물', '고등어 갈치', '오징어 조개', '생물 생선'], who: 'fish', foam: 1 },
  dried: { back: 'back-produce', goods: ['anchovy', 'laver', 'seaweed', 'pollack', 'jujube', 'walnut', 'drychilli', 'bean', 'redbean', 'anchovy'], boards: ['건어물', '멸치 김', '황태 북어', '견과류', '미역 다시마', '건고추 참깨', '잡곡'], who: 'dried' },
};
const TINT = [[.03, .16, .42], [.55, .05, .035], [.05, .22, .08], [.5, .3, .04], [.45, .45, .42]], CLOTH = ['#1d5fa8', '#c7452f', '#2f7a46', '#e7e3d6', '#d98a2b'].map(lin), WOOD = [.2, .125, .065], STEEL = [.36, .37, .38];

/** Splits a line into shops: [{ x, z, y, ux, uz, fx, fz, w, at, side, h }], (x, z) the middle of the front, (ux, uz) along it, (fx, fz) into the lane */
export function cut({ id = 'row', line, half: most, wide = [2.7, 4.1], from = 0, to = Infinity, gaps = {}, sides = [-1, 1], walls, depth = 1.3, out: reach = .9, aisle = 1.3, far = 4.6, fronts, along }) {
  const out = []; let s0 = 0;
  if (fronts) return real({ id, line, most, fronts, along, walls, depth, reach, aisle, far });
  for (let k = 1; k < line.length; k++) {
    const [ax, az] = line[k - 1], dx = line[k][0] - ax, dz = line[k][1] - az, L = hypot(dx, dz), ux = dx / L, uz = dz / L;
    for (const side of sides) {
      const no = (Array.isArray(gaps) ? gaps : gaps[side] || []).filter(([a, b]) => b > s0 && a < s0 + L).sort((a, b) => a[0] - b[0]), free = []; let p = max(from, s0);
      for (const [a, b] of no) { if (a > p) free.push([p, a]); p = max(p, b); } if (min(to, s0 + L) > p) free.push([p, min(to, s0 + L)]);
      if (walls) { // pieces of street with a wall of one depth behind them
        const W = walls[side < 0 ? 0 : 1], runs = []; let run = null;
        for (const [a, b] of free) { run = null; for (let q = a; q < b - .01; q += .5) { const d = wallAt(W[Math.min(W.length - 1, Math.round(q / STEP))]); if (d > most + far || d < aisle + .5) { run = null; continue; } if (!run || abs(run[2] - d) > .7) runs.push(run = [q, q, d]); run[1] = min(b, q + .5); run[2] = min(run[2], d); } }
        free.length = 0; free.push(...runs);
      }
      // on the inside of a bend the shops of two pieces would stand in each other
      const turn = q => { const a = line[q - 1], b = line[q], c = line[q + 1]; if (!a || !c) return 0; const t = atan2(c[1] - b[1], c[0] - b[0]) - atan2(b[1] - a[1], b[0] - a[0]); return max(-1.2, min(1.2, atan2(sin(t), cos(t)))) * side; };
      for (let [a, b, wall] of free) { const half = most + (wall ? max(0, far - 2.6) : 0);
        if (a === s0) a += (wall ? min(half, wall) : half) * Math.tan(max(0, turn(k - 1)) / 2); if (b === s0 + L) b -= (wall ? min(half, wall) : half) * Math.tan(max(0, turn(k)) / 2);
        if (b - a < 1.8) continue;
        const front = wall ? min(half, max(aisle + .25, min(wall - .45, max(wall - depth - .15, aisle + reach)))) : half, D = wall ? min(2, wall - front - .2) : depth, spread = wall ? min(reach, front - aisle) : reach;
        const h0 = hash(`${id}/${side}/${floor(a)}`), mean = wide[0] + (wide[1] - wide[0]) * .5, n = max(1, Math.round((b - a) / mean)), parts = [...Array(n)].map((_, i) => 1 + ((hash(h0 + '/' + i) % 100) / 100 - .5) * (wide[1] - wide[0]) / mean), sum = parts.reduce((x, y) => x + y, 0); let q = a;
        parts.forEach((v, i) => {
          const w = v / sum * (b - a), m = q + w / 2 - s0; q += w;
          const nx = -uz * side, nz = ux * side; // from the middle to this side
          out.push({ x: ax + ux * m + nx * front, z: az + uz * m + nz * front, ux: -ux * side, uz: -uz * side, fx: -nx, fz: -nz, yaw: atan2(-nx, -nz), w, front, depth: D, out: spread, at: s0 + m, side, h: hash(`${id}:${side}:${out.length}`) });
        });
      }
    }
    s0 += L;
  }
  return out;
}

// The shops of a lane whose signs were read one by one (../gyeongdong-signs.js): each stands where its sign hangs. A run of them shares one straight front, as the band of boards does
function real({ id, line, most, fronts, along, walls, depth, reach, aisle, far }) {
  const at = along ? s => { let s0 = 0; for (let k = 1; ; k++) { const [ax, az] = line[k - 1], [bx, bz] = line[k], L = hypot(bx - ax, bz - az), t = (s - s0) / L; if (t <= 1 || k === line.length - 1) return { s, x: ax + (bx - ax) * t, z: az + (bz - az) * t, ux: (bx - ax) / L, uz: (bz - az) / L }; s0 += L; } } : x => { let s0 = 0; for (let k = 1; ; k++) { const [ax, az] = line[k - 1], [bx, bz] = line[k], L = hypot(bx - ax, bz - az), t = (x - ax) / (bx - ax); if (t <= 1 || k === line.length - 1) return { s: s0 + t * L, x, z: az + (bz - az) * t, ux: (bx - ax) / L, uz: (bz - az) / L }; s0 += L; } };
  const list = fronts.map(([side, a, b, kind, sign, trade, more = {}], i) => { const m = at((a + b) / 2), W = walls?.[side < 0 ? 0 : 1], D = []; if (W) for (let q = at(a).s; q < at(b).s; q += .5) { const d = wallAt(W[max(0, min(W.length - 1, Math.round(q / STEP)))]); if (d > aisle + .5 && d < most + far) D.push(d); }
    return { ...m, i, side, w: b - a, kind, sign, trade, more, wall: D.length ? min(...D) : 0, a, b }; });
  const run = []; for (const s of list) { const p = run.at(-1)?.at(-1); if (p && p.side === s.side && p.kind === s.kind && s.a - p.b < 3) run.at(-1).push(s); else run.push([s]); }
  return run.flatMap(R => { const seen = R.filter(s => s.wall), front = seen.length ? min(most, ...seen.map(s => max(aisle + .25, min(s.wall - .5, max(s.wall - depth - .15, aisle + reach + .3))))) : most - .8;
    return R.map(s => { const { side, ux, uz } = s, nx = -uz * side, nz = ux * side; return { x: s.x + nx * front, z: s.z + nz * front, ux: -ux * side, uz: -uz * side, fx: -nx, fz: -nz, yaw: atan2(-nx, -nz), w: s.w, front, depth: s.wall ? min(2, max(.4, s.wall - front - .2)) : depth, out: min(reach, front - aisle), at: s.s, side, h: hash(`${id}:${side}:${s.sign.name}${s.i}`), sign: s.sign, kind: s.kind, sells: s.trade, more: s.more, wall: s.wall }; }); });
}

export function shopRow(K, spec) {
  const { THREE } = K, G = () => K.G?.() || globalThis.__game, base = { depth: 1.3, out: .9, eave: 5.2, shut: .1, trades: { veg: 1 }, sheets: ['raw', 'shop'], ...spec }, FASCIA = { y: 2.62, h: .72, kind: 'letters', col: '#3b2417', deep: .34 };
  const lanes = (spec.lanes || [spec]).map((l, i) => ({ id: 'row' + i, ...base, ...l, fascia: { ...FASCIA, ...spec.fascia, ...l.fascia } }));
  const scene = K.scene || G().scene, m = goodsMaterial(K, base.sheets), names = base.sheets, shops = lanes.flatMap(l => cut(l).map((s, i) => ({ ...s, S: l, id: l.id + '/' + i, n: i + 1 })));
  const ground = (x, z) => (K.ground ? K.ground(x, z) : G().heightAt(x, z)), O = { x: shops[0]?.x || 0, y: 0, z: shops[0]?.z || 0 };
  let dead = false, mesh = null, signs = [], parts = new Map(), full = new Map(), shown = '', px = NaN, pz = NaN, raf = 0, solids = [], ready = false, free = [];
  for (const s of shops) {
    const { S } = s, total = Object.values(S.trades).reduce((a, b) => a + b, 0), r = k => (hash(s.h + '/' + k) % 1000) / 1000; s.r = r;
    // two or three shops side by side often sell the same
    let v = (hash(`${S.id}|${s.side}|${floor(s.at / 7.5)}`) % 1000) / 1000 * total;
    for (const t in S.trades) if ((v -= S.trades[t]) < 0) { s.trade = t; break; } s.trade = s.sells || s.trade || Object.keys(S.trades)[0];
    s.shut = s.sign ? !!s.more.shut : r('shut') < S.shut; s.y = ground(s.x + s.fx * .5, s.z + s.fz * .5); s.who = (S.goods?.[s.trade] || TRADES[s.trade])?.who || 'goods';
    // where the merchant stands: between the tables and the wall, or beside the tables where the shop is shallow
    const deep = s.depth > .75, a = deep ? (r('who') - .5) * (s.w - 1.2) : (r('who') < .5 ? -1 : 1) * (s.w / 2 - .3), f = deep ? -min(s.depth * .5, .62) : s.out * .5; s.gate = deep ? 0 : Math.sign(a);
    s.place = [s.x + s.ux * a + s.fx * f, s.y, s.z + s.uz * a + s.fz * f];
  }
  O.y = shops[0]?.y || 0;
  // the sides where no shop follows
  for (const s of shops) s.bare = [-1, 1].filter(q => { const x = s.x + s.ux * q * (s.w / 2 + .6), z = s.z + s.uz * q * (s.w / 2 + .6); return !shops.some(o => o !== s && abs((x - o.x) * o.ux + (z - o.z) * o.uz) < o.w / 2 + .1 && abs((x - o.x) * o.fx + (z - o.z) * o.fz) < .4); });

  // One shop. r to the right seen from the lane, u up, f towards the lane; the front is f = 0. far: the plain form
  function build(s, far) {
    const { S } = s, F = S.fascia, M = maker(O, names), at = (r, u, f) => [s.x + s.ux * r + s.fx * f, s.y + u, s.z + s.uz * r + s.fz * f], { yaw, w, r } = s, C = M.cells, D = s.depth, a = w / 2, room = s.gate ? .55 : 0, mid = -s.gate * room / 2, has = n => C[n];
    const box = (x, u, f, bw, h, d, col, o) => M.box(...at(x, u, f), yaw, bw, h, d, col, o), T = S.goods?.[s.trade] || TRADES[s.trade] || TRADES.veg, goods = T.goods.filter(has);
    const panel = (x0, x1, y0, y1, f, o) => M.face(at(x0, y0, f), at(x1, y0, f), at(x1, y1, f), at(x0, y1, f), o), top = F.y, wall = s.sign ? [.40, .40, .39] : [[.42, .37, .3], [.48, .43, .35], [.32, .31, .27], [.4, .3, .2]][floor(r('wall') * 4)];
    if (S.draw) return S.draw(s, M, { at, box, panel, far }) || M; // a market that draws its fronts itself (yeongcheon-shops.js)
    // one leaf of a sliding door: eight sorts, from two pictures of two leaves each, either way round
    const leaf = (x0, x1, t, key, lit, dim = 1) => { const v = floor(r(key) * 8), c = v & 1 && has('door2') ? 'door2' : 'door', u = v & 2 ? [0, .5] : [.5, 1]; panel(x0, x1, 0, t, -.05, has(c) ? { cell: c, part: v & 4 ? [u[1], u[0]] : u, lit, col: [.95 * dim, .97 * dim, dim] } : { col: [.42, .43, .43] }); };
    // the fascia: one deep band along the whole row, its lower side lit by the lamps
    const band = lin(F.cols ? F.cols[floor(r('band') * F.cols.length)] : F.col);
    if (s.kind === 'wood') { // dark planks one over the other with a gap between them, lamps on short arms below
      const n = max(1, Math.round(w / 1.7)); for (let i = 0; i < n; i++) panel(-a + w * i / n, -a + w * (i + 1) / n, top, top + F.h, .02, has('plank') ? { cell: 'plank', col: [1, 1, 1].map(() => .95 + r('pl' + i) * .25), lit: .3 } : { col: band });
      if (!far) { const k = max(2, Math.round(w / 1.7)); for (let i = 0; i < k; i++) { const x = -a + w * (i + .5 + (r('fl' + i) - .5) * .3) / k; const lamp = s.shut ? 0 : 1, y = top + .06; box(x, y, .07, .1, .1, .06, [.7, .7, .7]); box(x, y + .04, .2, .02, .02, .26, [.7, .7, .7]); const q = [at(x - .11, y - .02, .30), at(x + .11, y - .02, .30), at(x + .11, y + .06, .42), at(x - .11, y + .06, .42)]; M.face(q[1], q[0], q[3], q[2], { col: [.75, .75, .73] }); M.face(q[0], q[1], q[2], q[3], { col: r('warm' + i) < .4 ? [1, .86, .6] : [.95, .98, 1], lit: lamp }); } }
    } else if (s.kind) M.face(at(-a, top, .02), at(a, top, .02), at(a, top + F.h, .02), at(-a, top + F.h, .02), { col: STEEL });
    else M.face(at(-a, top, .02), at(a, top, .02), at(a, top + F.h, .02), at(-a, top + F.h, .02), { col: F.wood && has('slats') ? band.map(v => min(1, v * 9 + .08)) : band, cell: F.wood && has('slats') ? 'slats' : undefined });
    M.face(at(-a, top, .02), at(-a, top, -D), at(a, top, -D), at(a, top, .02), { col: [.34, .31, .27], lit: s.shut ? 0 : .3 });
    M.face(at(-a, top + F.h, .02), at(a, top + F.h, .02), at(a, top + F.h, -F.deep), at(-a, top + F.h, -F.deep), { col: STEEL });
    // over it, up to the eaves of the roof: louvres, corrugated sheet or film between steel posts
    if (S.upper && S.eave > top + F.h + .3) {
      const U = S.upper, y0 = top + F.h, y1 = S.eave, n = s.sign ? max(1, Math.round(w / 1.12)) : far ? 1 : max(1, Math.round(w / 1.6)), cols = (U.cols || [U.col || '#8d959b']).map(lin), stripes = U.stripes?.map(lin);
      for (let i = 0; i < n; i++) panel(-a + w * i / n, -a + w * (i + 1) / n, y0, y1, -.12, { lit: s.sign ? .26 : 0, cell: has(U.cell || 'louvre') ? U.cell || 'louvre' : undefined, col: cols[(floor(s.at / 3) + i) % cols.length].map(v => min(1, v * 1.5)) });
      stripes?.forEach((c, i) => { const y = y1 - .16 - i * .24; if (y > y0 + .1) panel(-a, a, y - .1, y, -.105, { col: c }); });
      if (!s.sign) for (let i = 0; i <= (far ? 0 : n - 1); i++) box(-a + w * i / n, y0, -.08, .06, y1 - y0, .06, STEEL);
    }
    // the end of a row: grey sheet metal on the outside
    for (const q of s.bare) { const x = q * (a + .005), e = [at(x, 0, .02), at(x, 0, -D), at(x, top + F.h, -D), at(x, top + F.h, .02)]; if (q < 0) e.splice(0, 4, e[1], e[0], e[3], e[2]); M.face(...e, { cell: has('louvre') ? 'louvre' : undefined, col: [.72, .72, .69] }); if (q > 0) box(a - .05, 0, -D / 2 + .03, .1, top, D, wall); }
    // the wall between two shops and the shutter's box
    box(-a + .06, 0, -D / 2 + .03, .12, top, D, wall);
    if (!far) box(0, top - .3, -.2, w - .14, .28, .28, [.5, .5, .48]);
    if (s.shut && s.sign) { const t = top - .42, k = max(2, Math.round(w / .95)); for (let i = 0; i < k; i++) leaf(-a + w * i / k, -a + w * (i + 1) / k, t, 'dl' + i, 0, .42); panel(-a, a, t, top, -.05, { col: [.16, .17, .17] }); box(0, t, -.03, w, .05, .06, [.42, .43, .43]); return M; }
    if (s.shut) {
      M.face(at(-a + .12, 0, -.08), at(a, 0, -.08), at(a, top - .28, -.08), at(-a + .12, top - .28, -.08), { cell: 'shutter', col: [[1, 1, 1], [.62, .75, .86], [.8, .78, .7]][floor(r('c') * 3)] });
      if (!far && r('left') < .7) { for (let i = 0; i < 3; i++) box(-a + .6 + (i % 2) * .5, floor(i / 2) * .32, .26, .46, .31, .36, [.36, .23, .12], { cell: 'carton', tint: [1, 1, 1] }); if (r('tarp') < .6 && has('tarp')) panel(-.1, a - .3, 0, .85, .5, { cell: 'tarp' }), M.face(at(-.1, .85, .5), at(a - .3, .85, .5), at(a - .3, .95, 0), at(-.1, .95, 0), { cell: 'tarp' }); }
      return M;
    }
    if (s.sign) { // sliding glass doors in aluminium, a row of small panes over them, part of the front pushed open
      const AL = [.42, .43, .43], t = top - .42, n = s.more.green?.length || max(2, Math.round(w / 1.05)), open = w < 2.6 || s.more.green ? 0 : min(w * .5, 2.2), side = r('open') < .5 ? 1 : -1, d0 = side > 0 ? -a : -a + open, d1 = side > 0 ? a - open : a, k = max(1, Math.round((d1 - d0) / 1.9));
      const m = k * 2, x = i => d0 + (d1 - d0) * i / m; for (let i = 0; i < m; i++) leaf(x(i), x(i + 1), t, 'dl' + i, .16);
      if (!far) { box(0, t, -.03, w, .05, .08, AL); for (const x of [-a + .04, a - .04, side > 0 ? d1 : d0]) box(x, 0, -.03, .08, top, .08, AL); }
      for (let i = 0; i < (far ? 1 : n); i++) { const q = far ? 1 : n; panel(-a + w * i / q + .03, -a + w * (i + 1) / q - .03, t + .05, top - .02, -.05, { col: s.more.green ? [.05, .24, .11] : [[.30, .33, .33], [.42, .45, .44], [.2, .23, .24]][floor(r('tp' + i) * 3)], lit: .3 }); if (!far && !s.more.green && r('tube' + i) < .4) panel(-a + w * i / q + .1, -a + w * (i + 1) / q - .1, t + .24, t + .27, -.045, { col: [.95, 1, 1], lit: 1 }); if (i && !far) box(-a + w * i / n, t, -.03, .045, .4, .06, AL); }
    }
    // inside: a lit wall with shelves, darker towards the ceiling
    const warm = [.62, .56, .46], back = -D + .06;
    panel(-a + .12, a, 0, top, back, { col: wall.map((v, i) => v * warm[i]), lit: .26 });
    M.face(at(-a + .12, .01, back), at(-a + .12, .01, 0), at(a, .01, 0), at(a, .01, back), { col: [.16, .155, .15] });
    const inside = S.back?.[s.trade] || T.back;
    if (has(inside)) panel(-a + .12, a, .86, top - .04, back + .02, { cell: inside, lit: .3, col: [[1, 1, 1], [1, .9, .74], [.86, .92, .98], [.8, .76, .68]][floor(r('shade') * 4)] });
    if (s.sign && !far && has(inside)) for (const q of [-1, 1]) { const x = q * (a - (q > 0 ? .01 : .13)), p = [at(x, .86, back), at(x, .86, -.08), at(x, top - .3, -.08), at(x, top - .3, back)]; M.face(...(q > 0 ? p : [p[1], p[0], p[3], p[2]]), { cell: inside, part: [.1, .1 + min(.8, D / 2)], lit: .24, col: [.9, .9, .9] }); }
    if (!far) {
      if (has('bags') && (!s.sign || r('bg') < .4)) M.card('bags', ...at(a - .35, 1.55, -.3), yaw, { back: true });
    }
    // tables: crates in three steps on legs or boxes, the lowest in front, then goods on the floor of some
    const trays = S.trays || [.5, .42], cols = max(2, floor((w - .3 - room) / (trays[0] + .03))), step = (w - .3 - room) / cols, low = .28 + r('low') * .24, rise = .09 + r('rise') * .1, rows = far ? 2 : 3, deep = max(.24, (s.out + min(.32, D * .3)) / rows), edge = s.out - r('out') * .18, foam = T.foam;
    const kind = floor(r('kind') * 3), crateCol = TINT[floor(r('tint') * 5)];
    for (let j = 0; j < rows; j++) {
      const f = edge - deep * (j + .5), y = low + rise * j * (far ? 1.5 : 1);
      // the stand itself: a board on a skirt
      if (j === 0 || !far) box(mid, 0, f - .02, w - .3 - room, y - .1, deep - .03, kind ? WOOD : [.12, .2, .32], j === 0 && kind === 1 && !far ? { } : {});
      for (let i = 0; i < cols; i++) {
        const x = mid - (w - .3 - room) / 2 + step * (i + .5), q = r(`g${j}${far ? i - i % 2 : i}`), pick = goods[floor(r(`h${far ? floor(j * 1.5) : j}${floor(i / 2)}`) * goods.length)], own = q < .72 ? pick : goods[floor(q * 7919) % goods.length];
        if (far) { if (i % 2) continue; const ww = min(step * 2, step * (cols - i)); M.tray(own, ...at(mid - (w - .3 - room) / 2 + step * i + ww / 2, y - .03, f), yaw, { w: ww, d: deep, far: true, tilt: .1, up: .8 }); continue; }
        const tint = foam ? [.92, .93, .92] : q < .5 ? crateCol : q < .8 ? [.4, .26, .14] : TINT[floor(q * 131) % 5];
        box(x, y - .1, f, step - .025, .13, deep - .02, tint, { cell: j === 0 ? foam ? 'foam' : q >= .5 && q < .8 ? 'carton' : 'crate' : undefined, tint: foam || q >= .5 && q < .8 ? [1, 1, 1] : tint.map(v => min(1, v * 1.7 + .05)), open: true });
        M.tray(own, ...at(x, y, f), yaw, { w: step - .05, d: deep - .05, tilt: .07, up: .9 });
        if (r(`p${j}${i}`) < .42) M.card('card' + (1 + floor(q * 53) % 4), ...at(x + .06, y + .15, f - deep * .22), yaw, { w: .19, h: .14, lean: .04 });
      }
    }
    if (!far) {
      if (r('sack') < (s.sign ? .8 : .5) && has('sack')) { const f = edge + .12; for (let i = 0; i < 1 + floor(r('sn') * 2); i++) { M.card(r('sk' + i) < .5 ? 'sack' : 'netbag', ...at((r('sx') < .5 ? -1 : 1) * (a - .36 - i * .5), 0, f + i * .04), yaw + (r('sy' + i) - .5) * .4, { w: .44, h: .56 }); if (s.sign) M.card(r('sk' + i) < .5 ? 'sack' : 'netbag', ...at((r('sx') < .5 ? -1 : 1) * (a - .36 - i * .5), 0, f + i * .04), yaw + (r('sy' + i) - .5) * .4 + PI / 2, { w: .36, h: .56, back: true }); } }
      if (s.sign) { if (r('stack') < .5) { const n = 2 + floor(r('stn') * 3), x = (r('stx') < .5 ? -1 : 1) * (a - .36); let y = 0; for (let i = 0; i < n; i++) { const v = r('sb' + i), f = v < .3, h = .17 + r('sh' + i) * .14, [bx, by, bz] = at(x + (v - .5) * .07, y, edge + .16); M.box(bx, by, bz, yaw + (r('sj' + i) - .5) * .26, .36 + r('sw' + i) * .16, h, .34, f ? [.8, .81, .8] : v < .5 ? [.62, .6, .55] : [.4, .27, .15], { cell: f ? 'foam' : v < .5 ? 'crate' : 'carton', tint: v >= .3 && v < .5 ? TINT[floor(v * 97) % 5].map(q => min(1, q * 1.7 + .05)) : [1, 1, 1], all: true }); y += h; } } }
      else if (r('stack') < .45) { const n = 2 + floor(r('stn') * 4), x = (r('stx') < .5 ? -1 : 1) * (a - .3); for (let i = 0; i < n; i++) box(x + (r('sj' + i) - .5) * .04, i * .3, edge + .16, .44, .295, .34, foam ? [.8, .81, .8] : [.4, .27, .15], { cell: foam ? 'foam' : 'carton', tint: [1, 1, 1] }); }
      if (r('scale') < .4 && has('scale')) M.card('scale', ...at((r('scx') - .5) * w * .5, low + rise * 2 + .12, edge - deep * 2.7), yaw, { back: true });
      // lamps on wires under the fascia
      const lamps = s.sign ? 0 : max(2, floor(w / 1.1)); for (let i = 0; i < lamps; i++) { const x = -a + w * (i + .5) / lamps, u = top - .42 - r('l' + i) * .12; box(x, u + .1, .12, .012, top - u - .1, .012, [.05, .05, .05]); box(x, u, .12, .09, .11, .09, [1, .93, .78], { lit: 1 }); }
    } else box(0, top - .42, .12, w * .6, .05, .06, [1, .93, .78], { lit: .9 });
    // an awning or a sheet drawn out over the tables
    const cover = r('cover'), A = S.awning ?? .35;
    if (cover < A && !s.sign) { const o = .75 + r('ao') * .5, u = top - .02, d = .3 + r('ad') * .14, sheet = r('as') < (S.stripe ?? .5) ? 'awning' : 'tarp', c = sheet === 'awning' ? [1, 1, 1] : CLOTH[floor(r('ac') * 5)].map(v => min(1, v * 1.5 + .1));
      const p = [at(-a + .05, u - d, o), at(a - .05, u - d, o), at(a - .05, u, .03), at(-a + .05, u, .03)]; M.face(...p, { cell: sheet, col: c }); M.face(p[1], p[0], p[3], p[2], { cell: sheet, col: c.map(v => v * .6), lit: .1 }); panel(-a + .05, a - .05, u - d - .14, u - d, o, { col: c.map(v => v * .8), cell: far ? undefined : sheet }); if (!far) box(0, u - d - .01, o - .02, w - .1, .03, .03, STEEL); }
    return M;
  }

  // A sign as it was read in the street, and what hangs by it
  const signOf = s => {
    const F = s.S.fascia, W = s.w, mid = F.y + F.h / 2, put = (r, u, f, turn, b) => ({ x: s.x + s.ux * r + s.fx * f, z: s.z + s.uz * r + s.fz * f, y: s.y + u, yaw: s.yaw + turn, ...b }); if (s.S.signs) return s.S.signs(s, put);
    const M = s.more, out = [put(0, mid + (s.kind === 'wood' ? .05 : 0), s.kind === 'wood' ? .045 : .02, 0, (s.kind === 'wood' ? wood : printed)(s.sign, W, F.h))];
    if (M.cloth) { const [name, bg, ink] = M.cloth, w = min(W - .5, 3); out.push(put(0, F.y - .16, .1, 0, cloth(w, .4, bg, [[name, .02, .02, .5, .5, ink, 7, .05]]))); }
    if (M.green) M.green.forEach((t, i, L) => { const w = W / L.length; out.push(put(-W / 2 + w * (i + .5), F.y - .2, -.04, 0, { w, h: .3, parts: [['print', t, 0, 0, w * .5, .15, .012, '#dfeee0', 9, .1, .5], ['band', -w * .36, 0, w * .16, .012, .012, '#dfeee0', .4], ['band', w * .36, 0, w * .16, .012, .012, '#dfeee0', .4]] })); });
    if (M.oct) out.push(put(W / 2 - .3, F.y + F.h + .5, .62, PI / 2, octagon(...M.oct)));
    return out;
  };
  const boardsOf = l => shops.filter(s => s.S === l).flatMap(s => {
    if (s.sign) return signOf(s);
    const { S } = s, F = S.fascia, T = S.goods?.[s.trade] || TRADES[s.trade] || TRADES.veg, look = F.looks ? F.looks[floor(s.r('look') * F.looks.length)] : F, w = min(s.w - .12, (look.w || .94) * s.w), word = T.boards[floor(s.r('word') * T.boards.length)], num = `${s.n}호`, p = (r, f) => [s.x + s.ux * r + s.fx * f, s.z + s.uz * r + s.fz * f];
    const one = (r, f, o) => { const [x, z] = p(r, f); return { x, z, y: s.y + F.y + F.h / 2, yaw: s.yaw, w, h: F.h * (look.full ? 1 : .86), text: word, sub: look.sub === false ? '' : s.r('sub') < .5 ? num : '도매 소매', kind: look.kind, ...o }; }, pickC = v => (Array.isArray(v) ? v[floor(s.r('ink') * v.length)] : v);
    const out = [one(0, .03, { bg: pickC(look.bg), ink: pickC(look.ink), strip: pickC(look.strip), face: pickC(look.face) })];
    if (F.blade && s.r('blade') < (F.blade.share ?? .5)) { const B = F.blade, [x, z] = p(s.w / 2 - .1, B.out ?? .55); out.push({ x, z, y: s.y + (B.y ?? F.y + F.h + .55), yaw: s.yaw + PI / 2, w: B.w || .8, h: B.h || .8, text: word.split(' ')[0], sub: num, kind: 'round', ...B, y: s.y + (B.y ?? F.y + F.h + .55) }); }
    return out;
  });

  const put = () => {
    const list = shops.map((s, i) => full.get(i) || parts.get(i)).filter(Boolean); if (!list.length) { if (mesh) mesh.visible = false; return; }
    const g = geometryOf(THREE, list);
    if (!mesh) { mesh = new THREE.Mesh(g, m); mesh.name = 'market-row'; mesh.position.set(O.x, O.y, O.z); mesh.receiveShadow = true; mesh.updateMatrix(); mesh.matrixAutoUpdate = false; scene.add(mesh); } else { mesh.geometry.dispose(); mesh.geometry = g; mesh.visible = true; }
  };
  function work(todo, done) { const t0 = performance.now(); raf = 0; if (dead) return; while (todo.length && performance.now() - t0 < 3) todo.shift()(); if (todo.length) raf = nextTurn(() => work(todo, done)); else done(); }
  function near() {
    const P = G()?.st?.pos || G()?.camera?.position; if (!P || raf || hypot(P.x - px, P.z - pz) < MOVE) return; px = P.x; pz = P.z;
    const todo = [], fine = new Set(), plain = new Set();
    shops.forEach((s, i) => { const d = hypot(s.x - px, s.z - pz); if (d < NEAR) fine.add(i); else if (d < FAR) plain.add(i); });
    for (const i of full.keys()) if (!fine.has(i)) full.delete(i); for (const i of parts.keys()) if (!plain.has(i) && !fine.has(i)) parts.delete(i);
    for (const i of fine) if (!full.has(i)) todo.push(() => full.set(i, build(shops[i], false).packed()));
    for (const i of plain) if (!parts.has(i)) todo.push(() => parts.set(i, build(shops[i], true).packed()));
    const key = [...fine].join() + '|' + [...plain].join(); if (key === shown) return; shown = key; work(todo, put);
    for (const q of signs) if (q.board.mesh) q.board.mesh.visible = q.shops.some(s => hypot(s.x - px, s.z - pz) < 170);
  }
  if (shops.length) Promise.all([m.ready, m.painted]).then(() => {
    if (dead) return; ready = true; if (shops.length) signs.push({ shops, board: boards(K, lanes.flatMap(boardsOf)) }); for (const l of lanes) { const mine = shops.filter(s => s.S === l); if (!mine.length) continue; if (l.hold !== false) free.push(holdFloor(scene, strip(l.line, max(...mine.map(s => s.front + s.depth)) + .9, l.fascia.y + l.fascia.h + 1.5))); }
    solid(); near();
  });
  function solid() {
    const c = G()?.streamer?.collider; if (!c?.addExtra) return;
    solids = shops.map(s => { if (s.shut) return null; const a = s.w / 2, pts = [[-a, s.out * .8], [a, s.out * .8], [a, -.02], [-a, -.02]].map(([r, f]) => [s.gate && r * s.gate > 0 ? r - s.gate * .55 : r, f]).flatMap(([r, f]) => [s.x + s.ux * r + s.fx * f, s.z + s.uz * r + s.fz * f]), X = pts.filter((_, i) => !(i % 2)), Z = pts.filter((_, i) => i % 2); return { pts, x0: min(...X), z0: min(...Z), x1: max(...X), z1: max(...Z), top: s.y + .95, market: 1 }; }).filter(Boolean); c.addExtra(solids);
  }
  return {
    shops, build, get mesh() { return mesh; }, get boards() { return signs.map(q => q.board.mesh).filter(Boolean); }, get ready() { return ready; },
    /** call each frame: the goods near the player are worked out in full. lit: 0 to 1, how bright the lamps of the shops are */
    step(dt, lit = 1) { if (ready) near(); m.userData.shop.value = lit; },
    dispose() { dead = true; for (const f of free) f(); dropTurn(raf); const c = G()?.streamer?.collider; if (solids.length) c?.removeExtra?.(solids); mesh?.removeFromParent(); mesh?.geometry.dispose(); signs.forEach(q => q.board.dispose()); m.release(); full.clear(); parts.clear(); },
  };
}
