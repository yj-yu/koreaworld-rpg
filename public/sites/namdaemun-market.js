// Namdaemun Market: goods before the shop fronts and down the middle of the main street, awnings, parasols, hand carts, numbered
//   gates, signs and bulbs, instead of the 60 bare carts of the street model, which are hidden while this stands. One visits stalls,
//   haggles once a day at each, looks for the bargain of the day and keeps what one bought.
// The streets come from the loaded map: walls from the building outlines, so that stalls line the fronts and at least 3 m stay free.
// Facts: gates 1 to 8 are the ways in, 2, 4, 5, 6 and 8 with pillars (m.go.seoul.co.kr/news/2015/03/31/20150331015009); gate 2 is the main
//   street, gate 5 is at Hoehyeon station (asoview.com/note/6804); a roof of membrane shaped like hanok eaves covers 135 m of the main
//   street since November 2025 (mediahub.seoul.go.kr/archives/2016212). Which stall sells what, sizes and
//   prices are estimates (추정). The roof, the gate pillars and the boards: namdaemun-arcade.js. Who stands there: markets/namdaemun.js.
// Hours: shops about 9 to 18, many closed on Sunday (trvlogue.com/ko/namdaemun-market-guide), children's wear again 22:30 to 5:00 on weekday
//   nights (yugacrew.com, 2016). Which stall stays till 21:30 or opens on Sunday is an estimate.
// Draws: 1. Each stall has the triangles of its goods and of its blue cover, and the hour decides which of the two is in the index.
import { streetStallHours } from '../lib/shop-hours.js';
import { gameNow } from '../lib/game-day.js';
import { kstDate } from '../lib/kr-holidays.js';
import { KINDS, BULK, BARGAIN_WON, ASKS, LATE, hash, phase, isOpen, goodsOf, EATEN, bulk, mood, reasons, haggle, bargain } from './namdaemun-market-rules.js';
import { paint } from './namdaemun-market-art.js';
import { paintArcade } from './namdaemun-arcade-art.js';
import { arcade, marks } from './namdaemun-arcade.js';
import { shops, USED } from './namdaemun-shops.js';
import { fronts, SHOPS, SPAN, USED as SHOWN, EDGE, spot as place } from './namdaemun-fronts.js';
import { BLADES, BLADE_INK as INK } from './namdaemun-words.js';
import { lettering } from './namdaemun-signs.js';
import { pack, canPack } from '../markets/relief/pack.js';
import { load as loadGoods } from '../markets/relief/draw.js';
import { MAIN, CROSS } from '../markets/namdaemun-line.js';
const { sin, cos, PI, hypot, min, max, abs, floor, atan2, round } = Math;
const LANE = 3, FULL = [92000, 112000]; // triangles after the main street and after the cross street
const MIX = { north: ['ginseng', 'heap', 'dolls', 'gim', 'hats', 'camera', 'scarf', 'bags'], mid: ['hats', 'bags', 'rack', 'snack', 'gim', 'heap', 'shoes', 'glasses', 'kids', 'scarf', 'ginseng', 'toys', 'bags', 'shoes', 'socks', 'rack'], south: ['kitchen', 'glasses', 'toys', 'heap', 'gim', 'kitchen', 'ginseng', 'socks', 'rack'], cross: ['rack', 'snack', 'kitchen', 'camera', 'kids', 'heap', 'bags', 'dolls', 'glasses'], centre: ['heap', 'socks', 'hats', 'scarf', 'heap', 'bags', 'glasses', 'socks'] };
const OLD = ['heap', 'hats', 'bags', 'kids', 'garA', 'garB', 'scarf', 'socks', 'glasses', 'camera', 'ginseng', 'gim', 'dolls', 'tools', 'jar']; // pictures that the 3D goods replaced
const CARD = { heap: 0, socks: 1, rack: 2, kids: 2, hats: 3 };
const FACE = ['계산기를 세게 두드리고 있어요.', '물건을 개고 있어요.', '콧노래를 부르고 있어요.'];

export async function create(kit) {
  const { THREE, st, g, coll } = kit, G = () => globalThis.__game, renderer = () => g.renderer || G()?.renderer, pause = () => new Promise(r => requestAnimationFrame(r)), tr = kit.tr;
  // Keep the saved Seoul day number, including when the game clock advances
  // during a visit. A shared world uses the real date again.
  const marketDay = () => floor(gameNow() / 864e5 + .375), month = () => G()?.month ?? kstDate().m;
  let dead = false, mesh = null, words = null, busy = false, now = '', wait = 0, unglow = null, unsolid = null, unsight = null, hid = [], s = null, f = null, flags = null, frames = null, finds = [], under = () => null, lamps = [], boards = [];
  const stalls = [], solids = [], sellers = [], buyers = [];
  const boxes = []; // buildings near the market: walls to stand before
  const inside = (x, z) => { for (const b of boxes) if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) { const p = b.pts, n = p.length; let c = false; for (let i = 0, j = n - 2; i < n; j = i, i += 2) if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; if (c) return true; } return false; };
  const ground = (x, z) => { const y = coll.sidewalkAt?.(x, z); return y > -1e8 ? y : kit.ground(x, z); };
  const wall = (x, z, nx, nz) => { for (let d = 1; d < 13; d += .2) if (inside(x + nx * d, z + nz * d)) return d; return 13; };

  /** boxes that only the walking camera minds: cells of 64 m, as structs/walk-camera.js reads them */
  function sight(boxes) {
    const cells = new Map(); for (const b of boxes) {
      const c = cos(b.yaw), q = sin(b.yaw), pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, j]) => { const a = i * b.w / 2, d = j * b.d / 2; return [b.x + a * c + d * q, b.z - a * q + d * c]; }), xs = pts.filter((_, i) => !(i & 1)), zs = pts.filter((_, i) => i & 1), o = { pts, x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), low: b.y0, top: b.y1 };
      for (let i = floor(o.x0 / 64); i <= floor(o.x1 / 64); i++) for (let j = floor(o.z0 / 64); j <= floor(o.z1 / 64); j++) { const k = i * 65536 + j; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(o); }
    }
    coll.siteWalls = [...(coll.siteWalls || []), cells]; return () => { const rest = (coll.siteWalls || []).filter(q => q !== cells); if (rest.length) coll.siteWalls = rest; else delete coll.siteWalls; };
  }

  /** builds everything in slices; false while the streets are not loaded yet */
  async function build() {
    const sr = G()?.streamer; if (!sr?.isChunkLoaded?.(-1, 1) || !sr.isChunkLoaded(0, 1) || coll.warmAt?.(-62, 770, 2) === false) return false;
    for (const k of ['-1,1', '0,1']) for (const b of coll.byChunk.get(k) || []) if (!b.tank && !b.ledge && b.bx === undefined && b.x1 > -190 && b.x0 < 30 && b.z1 > 620 && b.z0 < 970) boxes.push(b);
    if (!boxes.length) return false;
    const taken = [], markets = await fetch(new URL('data/seoul-markets.json', document.baseURI)).then(r => r.json(), () => []);
    const m0 = markets.find(m => m.id === 'namdaemun'); if (m0) for (const k of ['a', 'm', 's']) for (const [la, lo] of m0[k] || []) if (k !== 'a') taken.push([...kit.xz(la, lo), 2]);
    // the hotteok cart with its queue and the ways into the two food alleys (namdaemun-alleys-food.js) stay free
    taken.push([-106.7, 714.7, 3.2], [-109.5, 713.4, 2.6], [-113, 714.2, 2.6], [-95.2, 711.8, 3.4], [-61.5, 869, 4.2]);
    const goods = await loadGoods(['dry', 'dry2', 'dry3']), arts = await Promise.all(['', '2'].map(n => fetch(new URL(`../markets/fronts/namdaemun${n}.webp`, import.meta.url)).then(r => r.blob()).then(b => createImageBitmap(b)).catch(() => null))); if (dead) return true;
    s = new kit.Shape(THREE, { w: 2048, h: 2048, lit: .6, px: !canPack(renderer()) && globalThis.matchMedia?.('(pointer: coarse)').matches ? .5 : 1 }); const C = await paint(s, pause, OLD); await paintArcade(s, C, pause, ['shoes', 'toys']); await goods.into(s, C, pause, .9, [...new Set([...USED, ...SHOWN])]); goods.close(); await pause(); if (dead) return true;
    const letters = lettering(THREE), fill = shops({ THREE, s, C, goods, letters }); f = new kit.Shape(THREE, { w: 16, h: 16 }); let real = null;
    let t0 = performance.now(); const breathe = async () => { if (performance.now() - t0 > 5) { await pause(); t0 = performance.now(); } };
    const frameI = [], into = a => { s.i = a; }; let shown = 0; const count = () => (frameI.length + shown) / 3; // shown: goods of all stalls
    let rnd = 5; const R = () => (rnd = rnd * 16807 % 2147483647) / 2147483647, pick = a => a[floor(R() * a.length)];
    const tint = ['#ffffff', '#f3ece0', '#e8eef2'];

    // ---- a place to build at: u along the street, v out into it, h over y0
    const frame = (x, z, nx, nz) => { const yaw = atan2(nx, nz), c = cos(yaw), q = sin(yaw), F = { x, z, yaw, c, q, X: (u, v) => x + u * c + v * q, Z: (u, v) => z - u * q + v * c }; F.G = (u, v) => ground(F.X(u, v), F.Z(u, v)); F.y = max(F.G(-1.2, 0), F.G(1.2, 0), F.G(0, .4)); F.P = (u, h, v) => [F.X(u, v), F.y + h, F.Z(u, v)]; return F; };
    const box = (F, u, h, v, w, t, d, o = {}) => s.box(F.X(u, v), F.y + h, F.Z(u, v), w, t, d, { ...o, yaw: F.yaw + (o.turn || 0) });
    // a thin bar as two crossed strips: 4 triangles
    const stick = (a, b, r = .022, color = 0x9aa1a6) => { const up = abs(b[1] - a[1]) > hypot(b[0] - a[0], b[2] - a[2]), d = up ? [[r, 0, 0], [0, 0, r]] : (() => { const l = hypot(b[0] - a[0], b[2] - a[2]) || 1; return [[0, r, 0], [-(b[2] - a[2]) / l * r, 0, (b[0] - a[0]) / l * r]]; })(); for (const [x, y, z] of d) s.quad([a[0] - x, a[1] - y, a[2] - z], [a[0] + x, a[1] + y, a[2] + z], [b[0] + x, b[1] + y, b[2] + z], [b[0] - x, b[1] - y, b[2] - z], { color, normal: [0, 1, 0] }); };
    const post = (F, u, v, h, r, color) => stick([F.X(u, v), F.G(u, v) - .05, F.Z(u, v)], F.P(u, h, v), r, color);
    const sheet = (F, u0, u1, h0, h1, v0, v1, cell, n = 1, color) => { for (let i = 0; i < n; i++) { const a = u0 + (u1 - u0) * i / n, b = u0 + (u1 - u0) * (i + 1) / n, w = n > 1 ? (i & 1 ? .05 : -.04) : 0, A = cell[0] + (cell[2] - cell[0]) * i / n, B = cell[0] + (cell[2] - cell[0]) * (i + 1) / n; s.quad(F.P(a, h0, v0 + w), F.P(b, h0, v0 - w), F.P(b, h1, v1), F.P(a, h1, v1), { cell: [A, cell[1], B, cell[3]], color }); } };
    // Keep each stripe continuous over its seam. The rail carries the edge,
    // the fabric between the ties falls a few cm and the binding curls out.
    function awning(F, cell, front, edge, back, peak) {
      const x = i => (i - 6) * (2.8 / 12);
      const lip = i => F.P(x(i), edge - (i % 2 ? .026 : 0), front);
      const hem = i => F.P(x(i), 2.01 - (i % 2 ? .064 : 0), front + Math.sign(front) * (i % 2 ? .038 : .012));
      for (let i = 0; i < 12; i++) {
        const u = cell[0] + (cell[2] - cell[0]) * (i % 4) / 4;
        const stripe = [u, cell[1], u + (cell[2] - cell[0]) / 4, cell[3]];
        s.quad(lip(i), lip(i + 1), F.P(x(i + 1), peak, back), F.P(x(i), peak, back),
          { cell: stripe, normal: [0, 1, 0] });
        s.quad(hem(i), hem(i + 1), lip(i + 1), lip(i), { cell: stripe, color: 0xe3ddcf });
      }
      stick(F.P(-1.39, edge - .04, front), F.P(1.39, edge - .04, front), .018, 0x686764);
    }
    // a table: board, cloth in front that follows the slope, legs
    function table(F, w, d, h, v = 0, skirt = '#5a6f8c', cell) {
      box(F, 0, h - .04, v, w, .04, d, { cell: C.wood, color: 0xb3a28e, skip: 'b' });
      const lo = u => F.G(u, v + d / 2) - F.y + .07;
      const fabric = cell || C.cloth, edge = v + d / 2;
      const pleat = i => {
        const x = (i / 10 - .5) * w;
        return F.P(x, lo(x) + (i % 2) * .018, edge + (i % 2) * .052);
      };
      for (let i = 0; i < 10; i++) {
        const head = j => F.P((j / 10 - .5) * w, h - .04, edge);
        const u = j => fabric[0] + (fabric[2] - fabric[0]) * j / 10;
        s.quad(pleat(i), pleat(i + 1), head(i + 1), head(i),
          { color: skirt, cell: [u(i), fabric[1], u(i + 1), fabric[3]] });
      }
      for (const u of [-1, 1]) { s.quad(F.P(u * w / 2, F.G(u * w / 2, v - d / 2) - F.y + .07, v - d / 2), F.P(u * w / 2, lo(u * w / 2), v + d / 2), F.P(u * w / 2, h - .04, v + d / 2), F.P(u * w / 2, h - .04, v - d / 2), { color: skirt, cell: C.cloth, normal: [u * F.c, 0, -u * F.q] }); }
    }
    const ball = new THREE.SphereGeometry(1, 7, 4), pot = new THREE.CylinderGeometry(1, .9, 1, 9, 1, true), lid = new THREE.CircleGeometry(1, 9), bulb = new THREE.SphereGeometry(.06, 7, 5), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
    lid.rotateX(-PI / 2);
    const put = (geo, p, sx, sy, sz, o, rx = 0, ry = 0) => s.add(geo, M.compose(V.set(...p), Q.setFromEuler(E.set(rx, ry, 0, 'YXZ')), S.set(sx, sy, sz)), o);
    const sack = (F, u, h, v, r) => put(ball, F.P(u, h + r * .62, v), r * (1 + R() * .3), r * .68, r, { cell: C.sack }, 0, R() * 3);
    const crate = (F, u, h, v, w, t, d, turn = 0) => box(F, u, h, v, w, t, d, { cell: C.carton, turn });
    const tag = (F, u, h, v, i, k = 1, foot = h - .3) => {
      stick(F.P(u, foot, v - .01), F.P(u, h + .06, v - .01), .01, 0x594837);
      // The stall mesh is double sided. Separate the printed faces so a
      // shopper approaching from either aisle reads the price left to right.
      for (const side of [-1, 1]) {
        const p = (e, t) => F.P(u + e * .27 * k * side, h + .38 * k * t, v - .05 * t + side * .007);
        s.quad(p(-1, 0), p(1, 0), p(1, 1), p(-1, 1), { cell: C['c' + i], normal: [F.q * side, 0, F.c * side] });
      }
    };

    // ---- goods of a stall (w 2.6 along the front, d deep). back: a wall stands behind it
    const GOODS = {
      snack(F, d) { box(F, 0, .72, 0, 2.5, .06, d - .06, { color: 0xb7bcbf, top: C.snack }); s.quad(F.P(-1.2, .78, d / 2 - .06), F.P(1.2, .78, d / 2 - .06), F.P(1.2, 1.1, d / 2 - .16), F.P(-1.2, 1.1, d / 2 - .16), { color: 0xb7bcbf, cell: C.pot }); const c = C.b_snack; s.quad(F.P(-.62, .2, d / 2 + .03), F.P(.62, .2, d / 2 + .03), F.P(.62, .58, d / 2 + .03), F.P(-.62, .58, d / 2 + .03), { cell: c, color: 0xffc9b8 }); put(pot, F.P(.95, .95, -.18), .2, .34, .2, { cell: C.pot }); },
    };
    const crates = [];
    // a shop of the stretch that stands as it is: its own width and depth
    function shopOf(q, no) {
      const zc = (q.z[0] + q.z[1]) / 2, w = q.z[1] - q.z[0], [mx, mz] = place(zc, 0), [ux, uz] = place(zc + 1, 0), l = hypot(ux - mx, uz - mz), nx = -q.e * (uz - mz) / l, nz = q.e * (ux - mx) / l;
      let v = EDGE + .9; const [ax, az] = place(q.z[0] + .3, 0), [bx, bz] = place(q.z[1] - .3, 0), hit = v => [[ax, az], [mx, mz], [bx, bz]].some(([a, b]) => inside(a - nx * v, b - nz * v)); while (v < 5.8 && !hit(v)) v += .1;
      const D = max(1.3, v - .4 - EDGE + .1), off = EDGE - .1 + D / 2, F = frame(mx - nx * off, mz - nz * off, nx, nz), goods = [], cover = []; F.y = ground(mx - nx * EDGE, mz - nz * EDGE); F.P = (u, h, v) => [F.X(u, v), F.y + h, F.Z(u, v)]; F.e = q.e; F.zc = zc;
      if (!q.kind) { into(frameI); real.shop(F, q, w / 2, D); solids.push({ x: F.x, z: F.z, w, d: D, yaw: F.yaw, y0: F.y - .4, y1: F.y + 2.5 }); return; }
      into(goods); real.shop(F, q, w / 2, D); shown += goods.length; into(cover); for (let i = 0; i < 2; i++) for (let j = 0, n = Math.ceil(w / 3.4); j < n; j++) s.quad(F.P(-w / 2 + w * j / n - .05, .02 + i * 1.62, D / 2 - .12), F.P(-w / 2 + w * (j + 1) / n + .05, .02 + i * 1.62, D / 2 - .12), F.P(-w / 2 + w * (j + 1) / n + .05, 1.64 + i * 1.62, D / 2 - .12), F.P(-w / 2 + w * j / n - .05, 1.64 + i * 1.62, D / 2 - .12), { color: [0xb9bdbf, 0xa9b3b8, 0xc4c0b6][no % 3], cell: C.shutter });
      solids.push({ x: F.x, z: F.z, w, d: D, yaw: F.yaw, y0: F.y - .4, y1: F.y + 2.5 }); stalls.push({ arcade: true, real: true, w, no, kind: q.kind, x: F.x, z: F.z, y: F.y, nx, nz, d: D, centre: false, night: BULK.kinds.includes(q.kind), goods, cover, F, late: hash('late' + no) % 100 < 35, sun: hash('sun' + no) % 100 < 45 });
    }
    function stall(x, z, nx, nz, kind, no, centre) {
      const d = centre ? 1.4 : .95, F = frame(x, z, nx, nz), goods = [], cover = [], night = BULK.kinds.includes(kind) && !centre, w = 2.6, back = !centre;
      into(frameI);
      const arc = under(x, z), shop = arc && !centre, high = kind === 'heap' || kind === 'kids' ? .6 : .68; if (kind !== 'rack' && (!shop || kind === 'snack')) table(F, w, d, kind === 'snack' ? .72 : high, 0, pick(['#41566f', '#7c2f33', '#3f5f4c', '#8c7a5e', '#c9c2b2']));
      const roof = shop ? 'arc' : centre ? (no % 3 === 0 ? 'sun' : 'tent') : no % 4 === 3 ? '' : 'lean', cs = C[pick(['stred', 'stblue', 'stgreen', 'stred'])];
      if (roof === 'tent') { // a cart roof on four posts
        for (const u of [-1.28, 1.28]) for (const v of [-.62, .62]) post(F, u, v, 2.27);
        for (const e of [-1, 1]) awning(F, cs, e * .95, 2.18, 0, 2.52);
      } else if (roof === 'sun') { // a parasol of eight panels
        const c0 = pick([0xc4252c, 0x2458a6, 0x2f7a4c, 0xe0942a]); post(F, 0, 0, 2.75, .025, 0xd8d8d4); for (let i = 0; i < 8; i++) { const a = i * PI / 4, b = a + PI / 4, r = 1.5; s.quad(F.P(cos(a) * r, 2.2, sin(a) * r), F.P(cos(b) * r, 2.2, sin(b) * r), F.P(0, 2.72, 0), F.P(0, 2.72, 0), { color: i & 1 ? 0xf2ede2 : c0, normal: [0, 1, 0] }); s.quad(F.P(cos(a) * r, 2.06, sin(a) * r), F.P(cos(b) * r, 2.06, sin(b) * r), F.P(cos(b) * r, 2.2, sin(b) * r), F.P(cos(a) * r, 2.2, sin(a) * r), { color: i & 1 ? 0xf2ede2 : c0 }); }
      } else if (roof === 'lean') { // an awning that leans from the shop
        for (const u of [-1.28, 1.28]) post(F, u, d / 2 + .05, 2.26);
        awning(F, cs, d / 2 + .3, 2.2, -d / 2 - .1, 2.62);
      } else if (!arc) for (const u of [-1.25, 1.25]) post(F, u, -d / 2 + .05, 2.1);
      if (!shop) stick(F.P(-1.28, 2.05, 0), F.P(1.28, 2.05, 0), .018); // the rail that things hang on
      if (kind === 'rack' && !shop) for (const u of [-1.28, 1.28]) post(F, u, 0, 2.05);
      if (!shop) for (const u of centre ? [-.7, .7] : [0]) {
        stick(F.P(u, 2.05, 0), F.P(u, 2.05, .28), .012, 0x544942);
        stick(F.P(u, 2.05, .28), F.P(u, 1.98, .28), .031, 0x393638);
        put(bulb, F.P(u, 1.93, .28), 1, 1.2, 1, { cell: C.bulb });
      }
      into(goods); if (shop) fill.shop(F, kind, d, no); if (kind === 'snack') GOODS.snack(F, d); else if (!shop) fill.table(F, kind, d, no, centre, high);
      // Low raised dividers follow the slope of the two display trays.
      // They and their price clips are packed away under the night cover.
      if (!shop && kind !== 'rack' && kind !== 'snack') {
        const v = d / 2 + .04, depth = centre ? .98 : .9, tilt = centre ? .2 : .32;
        const r = depth * cos(tilt), rise = depth * sin(tilt);
        const wood = { cell: C.wood, color: no % 2 ? 0xc7bcae : 0xf0d4a2 };
        for (const u of [-1.29, 0, 1.29]) {
          s.quad(F.P(u, high, v), F.P(u, high, v - r), F.P(u, high + rise + .034, v - r), F.P(u, high + .034, v), wood);
          stick(F.P(u, high + .034, v), F.P(u, high + rise + .034, v - r), .014, 0xb4aca0);
        }
        box(F, 0, high - .025, v, 2.6, .102, .028, { ...wood, skip: 'b' });
        if (kind === 'glasses' || kind === 'camera') {
          // Spectacles and lenses rest on shallow stepped display stands.
          for (let j = 1; j < 4; j++) {
            const y = high + rise * j / 4, z = v - r * j / 4;
            box(F, 0, y, z, 2.56, .021, .022, { color: 0x7c6c54, skip: 'b' });
          }
        }
        if (no % 3 !== 1) tag(F, no & 1 ? -.81 : .81, high + .24, v, CARD[kind] ?? 4, .66, high);
      } else if (!shop && no % 3 === 0) tag(F, no & 1 ? -.6 : .6, 1, d / 2 - .06, CARD[kind] ?? 4, .7);
      // boxes and sacks at the side
      if (no % 4 === 0) { const u = 1.62; crates.push([F.X(u, -.1), F.Z(u, -.1)]); crate(F, u, F.G(u, -.1) - F.y, -.1, .5, .4, .42, .2); if (R() < .6) crate(F, u, F.G(u, -.1) - F.y + .4, -.1, .44, .32, .36, -.3); }
      shown += goods.length; into(cover); if (shop) { // a roller shutter
        const v = d / 2 + .16; for (let i = 0; i < 2; i++) s.quad(F.P(-1.56, .02 + i * 1.6, v), F.P(1.56, .02 + i * 1.6, v), F.P(1.56, 1.62 + i * 1.6, v), F.P(-1.56, 1.62 + i * 1.6, v), { color: [0xb9bdbf, 0xa9b3b8, 0xc4c0b6][no % 3], cell: C.shutter });
      } else { // straight down from over the table's edge, drawn in above it
        const h = kind === 'rack' ? 1.95 : 1.12, o = { cell: C.tarp }, a = 1.38, e = d / 2 + .09, p = [[-a, e], [a, e], [a, -e], [-a, -e]], lo = q => F.P(q[0], F.G(...q) - F.y + .06, q[1]), mid = q => F.P(q[0], .8, q[1]), hi = (q, i) => F.P(q[0] * .9, h - .1 * ((i + 1 >> 1) & 1), q[1] * .72), t = C.tarp, m = t[1] + (t[3] - t[1]) * .7;
        for (let i = 0; i < 4; i++) { const k = (i + 1) % 4, A = p[i], B = p[k]; s.quad(lo(A), lo(B), mid(B), mid(A), { cell: [t[0], t[1], t[2], m] }); s.quad(mid(A), mid(B), hi(B, k), hi(A, i), { cell: [t[0], m, t[2], t[3]] }); } s.quad(...p.map(hi), o); }
      solids.push({ x, z, w, d, yaw: F.yaw, y0: F.y - .4, y1: F.y + (kind === 'rack' ? 2 : 1), });
      stalls.push({ arcade: !!arc, no, kind, x, z, y: F.y, nx, nz, d, centre, night, goods, cover, F, late: centre || hash('late' + no) % 100 < 35, sun: hash('sun' + no) % 100 < 45 });
    }

    // ---- walk the streets
    const along = (L, step, from, to, fn) => { let s0 = 0; const len = []; for (let i = 1; i < L.length; i++) len.push(hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const T = len.reduce((a, b) => a + b, 0), out = []; for (let q = from; q < min(to, T); q += step) { s0 = q; let i = 0; while (s0 > len[i]) s0 -= len[i++]; const a = L[i], b = L[i + 1], f = s0 / len[i], ux = (b[0] - a[0]) / len[i], uz = (b[1] - a[1]) / len[i]; out.push([a[0] + ux * s0, a[1] + uz * s0, ux, uz, q]); } return out.map(fn); };
    const free = (x, z, r) => !taken.some(t => hypot(t[0] - x, t[1] - z) < r * .2 + t[2]) && !coll.hits({ x, z }, .1);
    const clear = (x, z, ux, uz) => [-1.3, -.65, 0, .65, 1.3].every(q => free(x + ux * q, z + uz * q, 1.2) && !inside(x + ux * q, z + uz * q));
    let no = 0; const plates = [], both = (x, z, ux, uz) => [wall(x, z, -uz, ux), wall(x, z, uz, -ux)];
    const last = [[], [], []], kindOf = (list, row) => { const l = last[row]; let j = hash('kind' + no) % list.length; while (l.includes(list[j])) j = (j + 1) % list.length; l.push(list[j]); if (l.length > 2) l.shift(); return list[j]; };
    const apart = (x, z) => stalls.every(q => hypot(q.x - x, q.z - z) > 3.1);
    async function street(L, step, zone, centre, full) {
      for (const p of along(L, step, 3, 1e9, p => p)) {
        await breathe(); if (dead) return; const [x, z, ux, uz, q] = p, D = both(x, z, ux, uz), D1 = both(x - ux * 1.3, z - uz * 1.3, ux, uz), D2 = both(x + ux * 1.3, z + uz * 1.3, ux, uz), W = [0, 1].map(i => min(D[i], D1[i], D2[i])), flat = [0, 1].map(i => max(D[i], D1[i], D2[i]) - W[i] < .7 && W[i] < 9.5), wide = min(9.5, W[0]) + min(9.5, W[1]);
        // middle row: beside the line that the citizens walk on (it lies on the map's way, half a metre to both sides), on the roomier side,
        //   with its face to the lane of three metres and more and a narrow passage behind it
        if (centre && max(W[0], W[1]) < 9.5) {
          const e = W[0] >= W[1] ? 1 : -1, big = max(W[0], W[1]), roof = under(x, z), [cx, cz] = roof ? place(z, .75) : [x - uz * e * 1.85, z + ux * e * 1.85];
          if (big - 1.2 - 2.55 > 1.4 && min(W[0], W[1]) - 1.2 + 1.15 >= LANE) { if ((roof ? floor(q / step) % 6 === 2 && (z < SPAN[0] || z > SPAN[1]) : no % 6 !== 5) && clear(cx, cz, ux, uz) && apart(cx, cz)) { if (count() < full) stall(cx, cz, uz * e, -ux * e, kindOf(MIX.centre, 2), no, true); } no++; }
        }
        for (const i of [0, 1]) if (flat[i]) {
          const e = i ? -1 : 1, nx = uz * e, nz = -ux * e, off = W[i] - .1 - .95 / 2, sx = x - nx * off, sz = z - nz * off, name = zone(x, z);
          if (under(sx, sz) && sz > SPAN[0] - 1.6 && sz < SPAN[1] + 1.6) continue;
          if (wide - 2.4 < LANE || W[i] < 2.2) continue; const roofed = under(sx, sz), has = roofed || floor(q / step + i * 2) % 9 !== 8;
          const o = has ? (roofed ? [0, .4, -.4, .8, -.8, 1.2, -1.2, 1.6, -1.6] : [0, .4, -.4, .8, -.8]).find(o => clear(sx + ux * o, sz + uz * o, ux, uz) && apart(sx + ux * o, sz + uz * o)) : undefined; if (o !== undefined && count() < full) stall(sx + ux * o, sz + uz * o, nx, nz, kindOf(MIX[name], i), no++, false);
          if (floor(q / step) % 2 === i) plates.push([x - nx * (W[i] - .42), z - nz * (W[i] - .42), nx, nz, name]);
        }
      }
    }
    const zone = (x, z) => abs(z - 697 - (x + 59) * -.3) < 9 && abs(x + 59) > 8 ? 'cross' : z < 697 ? 'north' : z < 838 ? 'mid' : 'south';

    // posts, gates and boards first, so that stalls keep clear of them
    const roof25 = arcade({ s, C, letters, THREE, ground, paved: (x, z) => { const y = coll.sidewalkAt?.(x, z); return max(y > -1e8 ? y + .02 : -1e9, kit.ground(x, z) + .1); }, inside, solids, taken, blocked: (x, z) => coll.hits({ x, z }, .1) || inside(x, z) }), spot = (x, z, r) => { for (let q = 0; q < 3.2; q += .4) for (let i = 0; i < (q ? 12 : 1); i++) { const a = x + sin(i * PI / 6) * q, b = z + cos(i * PI / 6) * q; if (!coll.hits({ x: a, z: b }, r) && !inside(a, b)) return [a, b]; } return null; };
    into(frameI); unsight = sight(roof25.sight); under = roof25.covers; lamps = roof25.lamps;
    boards = marks({ s, C, ground, spot, solids, taken, lit: lamps, facing: (x, z) => x > 15 ? PI / 2 : x < -150 ? -PI / 2 : z > 900 ? 0 : PI }).boards;
    // carts, a carrying frame and sacks waiting to be moved
    async function load(x, z, nx, nz, type) {
      const F = frame(x, z, nx, nz); into(frameI);
      if (type === 0) { box(F, 0, .5, 0, 1.7, .06, .85, { cell: C.wood, skip: '' }); for (const v of [-.47, .47]) s.quad(F.P(-.34, .02, v), F.P(.34, .02, v), F.P(.34, .7, v), F.P(-.34, .7, v), { cell: C.wheel }); for (const v of [-.4, .4]) { stick(F.P(.8, .53, v), F.P(1.75, .85, v), .025, 0x3d6b8f); stick(F.P(-.85, .53, v), F.P(-.85, 1.1, v), .02, 0x3d6b8f); } stick(F.P(1.75, .85, -.4), F.P(1.75, .85, .4), .025, 0x3d6b8f); into(frameI); for (const [u, h, v, r] of [[-.5, .56, 0, .4], [.3, .56, .08, .42], [-.1, 1.0, 0, .38]]) sack(F, u, h, v, r); solids.push({ x, z, w: 1.8, d: 1, yaw: F.yaw, y0: F.y - .3, y1: F.y + 1.2 }); }
      else if (type === 1) { // a wooden A frame for the back, leaning on its stick
        const w = 0x7d5a34; for (const e of [-1, 1]) { stick(F.P(e * .34, 0, .05), F.P(e * .1, 1.35, -.2), .03, w); stick(F.P(e * .27, .5, -.05), F.P(e * .25, .62, .48), .025, w); } for (const h of [.3, .55, .95, 1.2]) stick(F.P(-.3 + h * .16, h, -.02 - h * .1), F.P(.3 - h * .16, h, -.02 - h * .1), .022, w); stick(F.P(0, 0, -.75), F.P(0, 1.0, -.16), .02, w); into(frameI); crate(F, 0, .6, .2, .62, .42, .42); sack(F, 0, 1.02, .2, .3); }
      else { into(frameI); for (const [u, h, v, r] of [[-.42, 0, 0, .4], [.4, 0, .05, .38], [0, .46, 0, .36]]) sack(F, u, h, v, r); solids.push({ x, z, w: 1.6, d: .8, yaw: F.yaw, y0: F.y - .3, y1: F.y + .9 }); }
      taken.push([x, z, 1.9]);
    }
    for (const [L, a, i, type] of [[MAIN, 22, 0, 0], [MAIN, 57, 1, 2], [MAIN, 146, 0, 0], [MAIN, 152, 1, 1], [MAIN, 188, 0, 2], [MAIN, 232, 1, 0], [CROSS, 52, 1, 1], [CROSS, 84, 0, 0], [CROSS, 118, 0, 2]]) { const [x, z, ux, uz] = along(L, 1, a, a + .5, p => p)[0], W = both(x, z, ux, uz)[i], e = i ? -1 : 1, nx = uz * e, nz = -ux * e, o = W - .75; if (W < 9 && free(x - nx * o, z - nz * o, 1)) await load(x - nx * o, z - nz * o, nx, nz, type); }
    real = fronts({ THREE, s, f, C, goods, P: roof25.P }); for (const q of SHOPS) { await breathe(); if (dead) return true; shopOf(q, no); if (q.kind) no++; }
    await street(MAIN, 3.2, zone, true, FULL[0]); await street(CROSS, 3.7, zone, false, FULL[1]);
    into(frameI); await roof25.build(stalls, breathe, real); real.close(); if (dead) return true;
    // signs in rows over the fronts, and bulbs on wires across the open part of the streets
    into(frameI);
    plates.forEach(([x, z, nx, nz, name], i) => { if (under(x, z)) return; const F = frame(x, z, nx, nz), words = BLADES[name][i % 4], h = 3.8 + (i % 3) * .14, H = words.length * .36 + .2, [bg, ink] = INK[(i * 3) % 5]; stick(F.P(0, h + H - .1, -.4), F.P(0, h + H - .1, .3), .02, 0x55595d); box(F, 0, h, 0, .09, H, .52, { color: bg, cell: C.sign, skip: '' });
      if (letters) for (const e of [-1, 1]) [...words].forEach((c, j) => letters.word(c, F.P(e * .048, h + H - .28 - j * .36, 0), [e * -F.q, e * -F.c], [e * F.c, e * -F.q], { size: .3, face: ['heavy', 'black', 'dohyeon'][i % 3], ink, em: .7, age: .25 })); });
    for (const [L, a, b] of [[MAIN, 14, 60], [MAIN, 212, 292], [CROSS, 20, 168]]) for (const [x, z, ux, uz] of along(L, 11, a, b, p => p)) { const [p, q] = both(x, z, ux, uz); if (p > 9 || q > 9) continue; const y = ground(x, z) + 4.3, A = [x - uz * (p - .1), y + .5, z + ux * (p - .1)], B = [x + uz * (q - .1), y + .5, z - ux * (q - .1)]; let o = A; for (let i = 1; i <= 6; i++) { const t = i / 6, n = [A[0] + (B[0] - A[0]) * t, y + .5 - 2 * t * (1 - t) * 1, A[2] + (B[2] - A[2]) * t]; stick(o, n, .008, 0x222426); if (i < 6) put(bulb, [n[0], n[1] - .06, n[2]], 1.2, 1.4, 1.2, { cell: C.bulb }); o = n; } }
    for (const x of [ball, pot, lid, bulb]) x.dispose(); fill.close();
    await pause(); if (dead) return true;
    // who stands there: the seller beside the table or behind it, somebody who looks at the goods before it
    const hitStall = (x, z, m) => stalls.some(q => { const a = x - q.x, b = z - q.z; return abs(a * q.nz - b * q.nx) < (q.w || 2.6) / 2 + m && abs(a * q.nx + b * q.nz) < q.d / 2 + m; }) || crates.some(c => hypot(c[0] - x, c[1] - z) < .5);
    into(frameI); const stool = a => { const c = [0x2458c8, 0xc8322c, 0x2458c8, 0xe9e7e0][a.id & 3]; s.box(a.x, a.y + .38, a.z, .29, .035, .29, { color: c, yaw: a.yaw }); for (const e of [-1, 1]) { s.box(a.x, a.y + .27, a.z + e * .12, .24, .1, .02, { color: c, skip: 'tb' }); s.box(a.x + e * .12, a.y + .27, a.z, .02, .1, .24, { color: c, skip: 'tb' }); for (const k of [-1, 1]) s.box(a.x + e * .12, a.y, a.z + k * .12, .04, .38, .04, { color: c, skip: 'tb' }); } };
    for (const q of stalls) {
      const F = q.F, h = hash('who' + q.no), at = (list, more) => { const p = list.map(([u, v]) => [F.X(u, v), F.Z(u, v), u, v]).find(([x, z]) => !hitStall(x, z, .16) && !inside(x, z) && !coll.hits({ x, z }, .2) && !solids.some(o => hypot(o.x - x, o.z - z) < .45 && o.w < 1.3)); return p && { x: p[0], z: p[1], y: ground(p[0], p[1]), ...more }; };
      // the one who sells: beside the table, or on a plastic stool in front of the shop, as on the pictures; behind a cart
      const low = !q.centre && !['snack', 'rack'].includes(q.kind) && h % 5 < 2, a = at(q.centre ? [[.4, -1.15], [-.6, -1.15]] : q.arcade ? ((h & 1 ? [-1, 1, 0] : [1, -1, 0]).map(k => [k * ((q.w || 2.6) / 2 - .1), q.d / 2 + (k ? .63 : .68)])) : low ? [[-1.72, .42], [1.72, .42]] : [[-1.7, .1], [1.7, .1]], { id: q.no, q, kind: q.kind, yaw: F.yaw + (q.centre ? 0 : .3), stool: low });
      if (a) { sellers.push(a); if (low) stool(a); }
      if (hash('look' + q.no) % 100 < 45) { const u = h % 2 ? .6 : -.6, b = at(q.arcade && !q.centre ? [[h & 1 ? .35 : -.35, q.d / 2 + .8]] : [[u, q.d / 2 + .5], [-u, q.d / 2 + .5]]); if (b) buyers.push({ q, d: 0, g: { id: 'ndk-b' + q.no, uid: 'ndk-b' + q.no, age: 20 + h % 46, sex: h % 5 < 3 ? '여자' : '남자', x: b.x, z: b.z, y: b.y, yaw: F.yaw + PI, mode: 'stand', p: (h % 97) / 97 } }); }
      delete q.F;
    }
    // the index has room for the fullest hour
    finds = stalls.filter(q => q.late && q.sun && !EATEN.includes(q.kind)); if (!finds.length) finds = stalls;
    for (const i of roof25.floor) frameI.push(i); frames = frameI;
    s.i = [...frameI]; for (const q of stalls) for (const i of q.goods.length > q.cover.length ? q.goods : q.cover) s.i.push(i);
    const coarse = globalThis.matchMedia?.('(pointer: coarse)').matches, dim = coarse && canPack(renderer()) && document.createElement('canvas'); if (dim) { dim.width = s.lit.canvas.width / 2; dim.height = s.lit.canvas.height / 2; dim.getContext('2d')?.drawImage(s.lit.canvas, 0, 0, dim.width, dim.height); } // a phone keeps the glow in half the size
    const map = await pack(THREE, renderer(), s.day.canvas), emissiveMap = map && await pack(THREE, renderer(), dim || s.lit.canvas); if (dim) dim.width = dim.height = 0; if (dead) { map?.dispose(); emissiveMap?.dispose(); return true; }
    if (map) s.day.canvas.width = s.day.canvas.height = 0; if (emissiveMap) s.lit.canvas.width = s.lit.canvas.height = 0;
    // daylight falls through the white roof from above, the same on both sides, so walls and goods below it look up a little (the signs do not: their letters would shine)
    { const q = s; for (let i = 0; i < q.p.length; i += 3) { if (q.n[i + 1] < -.4 || !under(q.p[i], q.p[i + 2])) continue; const a = q.n[i] * .45, b = max(0, q.n[i + 1]) * .45 + .85, c = q.n[i + 2] * .45, l = hypot(a, b, c); q.n[i] = a / l; q.n[i + 1] = b / l; q.n[i + 2] = c / l; } }
    mesh = s.mesh({ ...map && { map }, ...emissiveMap && { emissiveMap }, side: THREE.DoubleSide, alphaTest: .45, roughness: .88 }); mesh.name = 'site-namdaemun-market'; mesh.updateMatrix();
    // the floor lies on a road that is pulled forward itself (-2, -4), so the whole market is drawn a little nearer still
    Object.assign(mesh.material, { polygonOffset: true, polygonOffsetFactor: -2.5, polygonOffsetUnits: -8 });
    { const k = coarse ? .5 : 1, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 4096 * k; c.height = 2048 * k; arts.forEach((art, i) => { if (art) x?.drawImage(art, i * 2048 * k, 0, art.width * k, art.height * k); art?.close?.(); });
      let tex = await pack(THREE, renderer(), c); if (tex) c.width = c.height = 0; else { tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; } if (dead) { tex.dispose(); return true; }
      flags = f.mesh({ map: tex, emissiveMap: tex, side: THREE.DoubleSide, alphaTest: .4, roughness: 1 }); flags.castShadow = false; flags.name = 'site-namdaemun-signs'; flags.updateMatrix(); mesh.add(flags); }
    kit.scene.add(mesh); kit.scene.userData.namdaemun = me;
    if (letters) letters.mesh(pause).then(m => { if (!m) return; if (dead) return m.geometry.dispose(); kit.scene.add(words = m); }).catch(e => console.warn('namdaemun letters', e));
    { const a = kit.glow(mesh.material, .8, .8), c = kit.glow(flags.material, .62, .8); unglow = () => { a(); c(); }; } unsolid = kit.solid(solids); return true;
  }

  /** goods on the open stalls, covers on the others */
  function dress(p) { const I = mesh.geometry.index, a = I.array, g = mesh.geometry; let n = frames.length; a.set(frames); for (const q of stalls) { const l = isOpen(q, p) ? q.goods : q.cover; a.set(l, n); n += l.length; } I.needsUpdate = true; g.setDrawRange(0, n);
    // bulbs of the open stalls, and a lamp under the roof every 15 m that stays on all night
    const L = stalls.filter(q => isOpen(q, p)).map(q => ({ x: q.x, y: q.y + 2.2, z: q.z, k: 1, r: 7.5 })); L.push(...lamps);
    spill(false, L); }
  /** what markets/namdaemun.js, which stands the merchants and the customers there, asks for */
  const me = { sellers, buyers, open: q => isOpen(q, now), get state() { return now; }, wet: () => wet(), serve: null };
  // ---- the bare carts of the street model go while this stands
  function hide() { const q = kit.scene.getObjectByName('lm-near-namdaemun-street'); if (q) for (const o of q.children) if (o.visible) { o.visible = false; hid.push(o); } if (hid.length > 8) hid = hid.filter(o => o.parent); }

  // ---- play
  const hours = () => streetStallHours(-62, 770), dow = () => { const w = G()?.weekday; return Number.isInteger(w) ? w : kstDate().wd; };
  const spill = kit.spill([]);
  const state = () => phase(kit.hour(), hours(), dow()), wet = () => ['rain', 'snow'].includes((g.weather?.() ?? G()?.weather)?.mode);
  const bag = () => kit.note('bag') || {}, mine = () => { const day = marketDay(), d = kit.note('today'); return d?.day === day ? d : { day, tried: {}, asked: [] }; }, keep = d => kit.note('today', d);
  const visits = () => {
    const day = marketDay();
    return (kit.note('days') || []).filter(d => d < day).length;
  };
  const till = q => state() === 'sun' || !q.late ? LATE : 21.5, special = () => finds[bargain(finds.length, marketDay())], kindsKept = () => { const b = bag(); return Object.keys(KINDS).filter(k => KINDS[k].slice(2).some(q => b[q[0]])).length; };
  async function bought(q, name, n, won) {
    if (!await kit.pay(won, '')) return false; me.serve?.(q, '감사합니다, 또 오세요!');
    const b = { ...bag() }; b[name] = (b[name] || 0) + n; kit.note('bag', b); const day = marketDay(), d = kit.note('days') || []; if (!d.includes(day)) kit.note('days', [...d, day].slice(-30));
    kit.act(EATEN.includes(q.kind) ? 'eat' : 'gift', KINDS[q.kind][0]); const k = kindsKept();
    if (k === Object.keys(KINDS).length && await kit.once('all', 60)) kit.toast('시장 한 바퀴 완성! 열여섯 가지 가게의 물건이 장바구니에 모였어요.'); else if (await kit.once('first', 10)) kit.toast('첫 장보기! {s}, 까만 봉지에 담아 주셨어요.', { s: tr(name) }); else if (EATEN.includes(q.kind)) kit.toast('{s}, 서서 뜨끈하게 먹었어요.', { s: tr(name) }); else kit.toast('{s}, 까만 봉지에 담아 주셨어요. 열여섯 가게 중 {n}곳의 물건을 모았어요.', { s: tr(name), n: k });
    return true;
  }
  function basket(back) { const b = bag(), names = Object.keys(b); kit.menu('시장 장바구니', names.length ? [kit.fill('열여섯 가게 중 {n}곳의 물건을 모았어요.', { n: kindsKept() }), ...names.slice(-10).map(k => kit.fill('{s} {n}개', { s: tr(k), n: b[k] }))] : ['아직 비어 있어요. 마음에 드는 물건을 하나 골라 보세요.'], [['다시 구경하기', null, () => { back(); return true; }]]); }
  function tip(q) {
    const d = mine(), t = special(); if (!t) return; if (!d.asked.includes(q.no)) { d.asked.push(q.no); keep(d); }
    if (t === q) return kit.toast('그 집이 바로 여기예요! 떨이 물건부터 보세요.');
    if (d.asked.length > 1) return kit.toast('두 집 말을 맞춰 보니 {s} 파는 집이래요. 여기서 {n}m쯤이요.', { s: tr(KINDS[t.kind][1]), n: round(hypot(t.x - q.x, t.z - q.z) / 10) * 10 });
    const dx = t.x - q.x, dz = t.z - q.z; kit.toast(abs(dz) > abs(dx) ? dz > 0 ? '회현역 쪽 어느 집이 오늘 천 원짜리를 푼대요. 한 집 더 물어보세요.' : '큰길 2번 게이트 쪽 어느 집이 오늘 천 원짜리를 푼대요. 한 집 더 물어보세요.' : dx > 0 ? '동쪽 골목 어느 집이 오늘 천 원짜리를 푼대요. 한 집 더 물어보세요.' : '숭례문 쪽 골목 어느 집이 오늘 천 원짜리를 푼대요. 한 집 더 물어보세요.');
  }
  // A price or an offer can still be on screen when the day changes or
  // wholesale hours begin. Show the current stock before accepting a new choice.
  function quote(q, title, sub, rows) {
    const day = marketDay(), period = state();
    kit.menu(title, sub, rows.map(([label, price, act]) => [label, price, () => {
      if (marketDay() === day && state() === period) return act();
      browse(q);
      return true;
    }]));
  }
  function browse(q) {
    const p = state();
    if (!isOpen(q, p)) return kit.toast(hours() ? p === 'sun' ? '이 집은 일요일에 쉬어요. 천막을 걷은 집을 찾아보세요.' : p === 'eve' ? '이 집은 저녁 6시에 닫았어요. 길 가운데 노점은 밤 9시 반까지 해요.' : q.night ? '도매는 평일 밤 10시 반, 소매는 아침 9시 반에 열어요.' : '밤이라 천막으로 덮어 두었어요. 아침 9시 반에 열어요.' : '명절이라 오늘은 시장이 쉬어요.');
    me.serve?.(q);
    const night = p === 'night', [icon, name] = KINDS[q.kind], goods = goodsOf(q.kind, month()), low = !night && special() === q, title = kit.fill('{i} {s}', { i: icon, s: tr(name) });
    const rows = goods.map(([n, won], i) => night ? [kit.fill('{s} 다섯 개 묶음', { s: tr(n) }), bulk(won), () => bought(q, n, BULK.n, bulk(won))]
      : low && !i && !mine().got && !EATEN.includes(q.kind) ? [kit.fill('오늘의 떨이! {s}', { s: tr(n) }), BARGAIN_WON, async () => { if (!await bought(q, n, 1, BARGAIN_WON)) return false; const d = mine(); d.got = 1; keep(d); kit.note('finds', (kit.note('finds') || 0) + 1); if (await kit.once('bargain', 40)) kit.toast('숨은 떨이를 찾았어요! 내일은 다른 집이에요.'); return true; }]
      : EATEN.includes(q.kind) ? [tr(n), won, () => bought(q, n, 1, won)] : [tr(n), won.toLocaleString() + '원', () => { deal(q, n, won, 1, true); return true; }]);
    if (!night) rows.push(['오늘 싸게 파는 집 물어보기', null, () => { tip(q); return true; }]);
    rows.push(['장바구니 보기', null, () => { basket(() => browse(q)); return true; }]);
    quote(q, title, night ? ['새벽 도매 시간이에요. 같은 물건 다섯 개부터 팔고, 도매값은 이미 깎은 값이에요.'] : [low && !mine().got ? '한쪽에 빨간 글씨로 떨이라고 적어 두었어요.' : kit.fill('사장님이 {m}', { m: tr(FACE[mood(q.no, marketDay())]) }), EATEN.includes(q.kind) ? '고르면 그 자리에서 담아 줘요.' : '물건을 고르면 값을 물어볼 수 있어요.'], rows);
  }
  function deal(q, name, won, n, cash) {
    const list = won * n, why = reasons({ hour: kit.hour(), open: [9.5, till(q)], n, cash, days: visits(), wet: wet() }), tried = mine().tried[q.no];
    const sub = [kit.fill('{s} {n}개, 부르는 값 {w}원', { s: tr(name), n, w: list.toLocaleString() })];
    if (tried !== undefined) sub.push('이 집 흥정은 오늘 한 번 했어요. 내일 또 물어봐 주세요.');
    else sub.push(kit.fill('깎을 이유: {r}', { r: why.map(([a, p]) => tr(a) + ' ' + p + '%').join(', ') }), kit.fill('사장님이 {m}', { m: tr(FACE[mood(q.no, marketDay())]) }), '이유를 더한 만큼, 기분이 좋으면 8%까지 더 깎아 줘요. 너무 세게 부르면 그날은 끝이에요.');
    const rows = [[n > 1 ? '한 개만 살게요' : '세 개 살게요', null, () => { deal(q, name, won, n > 1 ? 1 : 3, cash); return true; }], [cash ? '카드로 낼게요' : '현금으로 낼게요', null, () => { deal(q, name, won, n, !cash); return true; }]];
    if (tried === undefined) for (const a of ASKS) rows.push([kit.fill('{p}% 깎아 주세요', { p: a }), null, () => { offer(q, name, won, n, cash, a, list, why); return true; }]);
    rows.push(['부르는 값에 사기', list, () => bought(q, name, n, list)]); quote(q, kit.fill('{s} 흥정', { s: tr(name) }), sub, rows);
  }
  function offer(q, name, won, n, cash, ask, list, why) {
    const r = haggle(ask, list, why, mood(q.no, marketDay())), d = mine(); d.tried[q.no] = r.pct; keep(d);
    const say = !r.ok ? '아이고, 그 값엔 저도 못 떼 와요. 부르는 값이면 드릴게요.' : r.met ? kit.fill('그건 안 되고, 딱 {p}%까지는 맞춰 드릴게요!', { p: r.pct }) : r.fit ? '아휴, 흥정 잘하시네! 남는 것도 없어요.' : '좋아요! 조금 더 부르셨어도 됐는데, 하하.';
    if (r.ok) kit.sfx('chime');
    quote(q, kit.fill('{s} 흥정', { s: tr(name) }), [say, kit.fill('{a}원이 {b}원이 됐어요.', { a: list.toLocaleString(), b: r.won.toLocaleString() })].slice(0, r.ok ? 2 : 1), [[r.ok ? '이 값에 사기' : '부르는 값에 사기', r.won, async () => { if (!await bought(q, name, n, r.won)) return false; if (r.ok) { kit.note('saved', (kit.note('saved') || 0) + list - r.won); if (r.fit && await kit.once('haggler', 20)) kit.toast('흥정의 달인! 사장님 마음을 딱 맞췄어요.'); } return true; }], ['다음에 올게요', null, () => true]]);
  }

  // ---- the map board: alleys and gates with their distance; a press shows the way there
  const WAYS = [['흰 지붕 거리', -60.9, 768], ['갈치조림 골목', -95.2, 711.8], ['칼국수 골목', -61.5, 869], ['숭례문 수입상가', -171.5, 740], ['2번 게이트', -56, 650], ['5번 게이트, 회현역 쪽', -69, 936], ['6번 게이트, 남산 쪽', 24, 861], ['7번 게이트, 서울역 쪽', -157, 878]];
  function board() {
    const P = st.pos, rows = WAYS.map(([n, x, z]) => [n, x, z, hypot(x - P.x, z - P.z)]).filter(r => r[3] > 12).sort((a, b) => a[3] - b[3]);
    kit.menu('남대문시장 안내도', ['가고 싶은 골목을 누르면 길을 보여 줘요.', '가게는 보통 아침 9시 반에 열고 저녁 6시에 닫아요. 일요일에는 쉬는 집이 많아요.'], rows.map(([n, x, z, d]) => [tr(n), round(d) + 'm', () => { Promise.resolve(G()?.phone?.()).then(p => p?.setNav?.({ name: tr(n), x, z, route: true })); kit.sfx('chime'); return true; }]));
  }

  return {
    near(x, z, out) {
      if (mesh) for (const b of boards) if (hypot(b.x - x, b.z - z) < 3) kit.point(out, x, z, { x: b.x, z: b.z, y: b.y, r: 2.4, low: -1, icon: '🗺️', label: '시장 안내도 보기', run: board });
      if (!mesh || z < 625 || z > 970 || x < -185 || x > 25) return;
      const p = state(); let best = null, bd = 2.3;
      for (const q of stalls) { const vx = x - q.x, vz = z - q.z, v = vx * q.nx + vz * q.nz, u = abs(vx * q.nz - vz * q.nx), d = hypot(max(0, u - (q.w || 2.6) / 2 + .1), (q.centre ? abs(v) : v < 0 ? 9 : v) - q.d / 2); if (d < bd && d > -1) { bd = d; best = q; } }
      if (!best || abs(st.pos.y - best.y) > 2.5) return; const q = best, open = isOpen(q, p);
      kit.point(out, x, z, { x, z, y: q.y, placeId: kit.id, r: 2.4, low: 0, icon: open ? KINDS[q.kind][0] : '🌙', label: open ? kit.fill('{s} 구경하기', { s: tr(KINDS[q.kind][1]) }) : '천막으로 덮어 둔 가판', run: () => browse(q) });
    },
    step(dt) {
      if ((wait -= dt) > 0) return; wait = .5;
      if (!mesh) { if (s || dead || busy) return; busy = true; build().then(() => { busy = false; }, e => console.warn('[namdaemun-market]', e)); return; }
      hide(); const p = state(); if (p !== now) { now = p; dress(p); } spill(kit.night() > .3);
    },
    get info() { return { boards, stalls, sellers, buyers, state: state(), special: special() }; },
    dispose() { dead = true; spill(false); for (const o of hid) o.visible = true; hid = []; unglow?.(); unsolid?.(); unsight?.(); if (kit.scene.userData.namdaemun === me) delete kit.scene.userData.namdaemun; f?.dispose(); flags = null; s?.dispose(); mesh = null; words?.removeFromParent(); words?.geometry.dispose(); words = null; },
  };
}
