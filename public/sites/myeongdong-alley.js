// Myeongdong's missing fronts. The map data lacks 27 small buildings of the street grid, so lanes two cars wide opened into empty
//   squares. This file stands them up from the outlines of the map: shop windows on the street, walls, stacks of upright signs,
//   solid walls, and three beauty shops that hand out samples. When the chunks get a building on such a lot, the lot is left out.
// Looks, names and floors where the map has none are estimates (추정). Cost: one mesh, one draw.
import { LOTS, BEAUTY, GROUND, heightOf, wallOf, onLot, openNow, feel, lipOf, sheets } from './myeongdong-alley-rules.js';
import { hash } from './myeongdong-stalls-rules.js';
import { paint, KINDS } from './myeongdong-alley-art.js';
import { inTurns } from '../lib/paint-turns.js';
import { kstDate } from '../lib/kr-holidays.js';
const { max, min, round, floor } = Math, STEP = 3.3, IN = -.32; // storey, and how far the glass stands back
const ORDER = [0, 3, 2, 5, 6, 0, 4, 3, 7, 1, 6, 2, 3, 4, 0, 7]; // the mix of shops along a wall
const TINT = { g: 0x55636d, s: 0xcfc9bc, p: 0x47484b, b: 0x7a5a4c }; // bare walls
const GIFT = { mask: ['🎁', '무료 마스크팩 샘플 받기'], cream: ['🧴', '손등에 크림 발라 보기'], lip: ['💄', '오늘의 입술 색 발라 보기'] };

export async function create(kit) {
  const pause = () => new Promise(r => requestAnimationFrame(r)), G = () => globalThis.__game;
  const s = new kit.Shape(kit.THREE, { w: 1024, h: 1024 }), C = await inTurns(paint(s)); await pause();
  // a later chunk build may fill a lot: its building wins
  const have = (l) => { const T = kit.coll.byChunk; for (const [i, k] of [[0, 0], [1, 0], [0, 1], [1, 1]]) for (const b of T?.get?.(i + ',' + k) || []) if (b.k !== undefined && b.pts && l.x > b.x0 && l.x < b.x1 && l.z > b.z0 && l.z < b.z1 && hits(b.pts, l.x, l.z)) return true; return false; };
  const lots = LOTS.map((l, i) => ({ ...l, i })).filter(l => !have(l)), solids = [], glow = [], stands = [];
  const kindAt = (l, side, i, n) => { const b = BEAUTY.find(q => q.lot === l.i && q.side === side); if (b && i === floor(b.at * n)) return b.gift === 'mask' ? 'mask' : 'beauty'; return KINDS[ORDER[(l.i * 3 + i + side.charCodeAt(0)) % ORDER.length]]; };
  const WIDE = { beauty: 7, mask: 1, socks: 2, clothes: 3, noodle: 4, money: 5, cafe: 6, stairs: 9 };

  let turn = 0;
  for (const l of lots) {
    const sides = 'snew'.split('').map(k => ({ k, ...wallOf(l, k), shop: l.shops.includes(k) })), at = (w, u, y, out) => [w.ax + w.rx * u + w.nx * out, y, w.az + w.rz * u + w.nz * out], land = (w, u, out = .4) => kit.ground(w.ax + w.rx * u + w.nx * out, w.az + w.rz * u + w.nz * out);
    let base = -1e9, low = 1e9; for (const w of sides) for (let u = 0; u <= 4; u++) { const y = land(w, w.len * u / 4); if (w.shop) base = max(base, y); low = min(low, y); }
    base += .1; const top = base + heightOf(l), eave = top + .7, trim = TINT[l.look];
    solids.push({ x: l.x, z: l.z, w: l.w, d: l.d, yaw: l.yaw, y0: low - 1, y1: top, roof: true });
    s.box(l.x, top - .02, l.z, l.w, .02, l.d, { yaw: l.yaw, color: 0x7d7f7c, skip: 'nsewb' });
    { const c = Math.cos(l.yaw), q = Math.sin(l.yaw), a = l.w * .18, b = -l.d * .16; s.box(l.x + a * c + b * q, top, l.z - a * q + b * c, min(3.4, l.w * .5), 2.5, min(3.6, l.d * .5), { yaw: l.yaw, color: 0xb9b5ab }); }
    for (const w of sides) {
      const face = (u0, u1, y0, y1, out, o) => s.quad(at(w, u0, y0, out), at(w, u1, y0, out), at(w, u1, y1, out), at(w, u0, y1, out), o);
      // a board that stands off the wall: face, both ends, underside
      const board = (u0, u1, y0, y1, out, o, under = true) => { face(u0, u1, y0, y1, out, o); const e = { color: 0x3a3a3c }; s.quad(at(w, u0, y0, 0), at(w, u0, y0, out), at(w, u0, y1, out), at(w, u0, y1, 0), e); s.quad(at(w, u1, y0, out), at(w, u1, y0, 0), at(w, u1, y1, 0), at(w, u1, y1, out), e); if (under) s.quad(at(w, u0, y0, 0), at(w, u1, y0, 0), at(w, u1, y0, out), at(w, u0, y0, out), e); };
      if (!w.shop) { const y = l.plain.includes(w.k) ? base + 2.6 : eave; face(0, w.len, low - .5, y, 0, { color: trim }); if (y < eave) s.wall(at(w, 0, y, 0), at(w, w.len, y, 0), at(w, w.len, eave, 0), at(w, 0, eave, 0), { cell: C.wall[l.look], tile: 6.4, tileY: 6.6 }); continue; }
      const n = max(1, round(w.len / 3.7)), b = w.len / n, seed = l.i * 7 + w.k.charCodeAt(0);
      for (let i = 0; i < n; i++) {
        const kind = kindAt(l, w.k, i, n), u0 = i * b, y0 = min(land(w, u0), land(w, u0 + b), land(w, u0 + b / 2)) - .12;
        face(u0 + .16, u0 + b - .16, y0, base + 3.1, IN, { cell: C.shop[kind] });
        // piers between the shops and the soffit over the glass
        for (let k = i ? 1 : 0; k < 2; k++) {
          const a = k ? u0 + b - .16 : u0, e = k && i < n - 1 ? a + .32 : a + .16, o = { color: 0x4c4a46 }; face(a, e, y0, base + 3.1, .04, { color: trim });
          if (e < w.len - .01) s.quad(at(w, e, y0, .04), at(w, e, y0, IN), at(w, e, base + 3.1, IN), at(w, e, base + 3.1, .04), o); if (a > .01) s.quad(at(w, a, y0, IN), at(w, a, y0, .04), at(w, a, base + 3.1, .04), at(w, a, base + 3.1, IN), o);
        }
        s.quad(at(w, u0, base + 3.09, IN), at(w, u0 + b, base + 3.09, IN), at(w, u0 + b, base + 3.09, .05), at(w, u0, base + 3.09, .05), { color: 0x6b6863 }); s.quad(at(w, u0, y0 + .2, .04), at(w, u0 + b, y0 + .2, .04), at(w, u0 + b, y0 + .2, IN), at(w, u0, y0 + .2, IN), { color: 0x77746d });
        const own = BEAUTY.find(q => q.lot === l.i && q.side === w.k && i === floor(q.at * n));
        board(u0 + .06, u0 + b - .06, base + 3.08, base + 3.86, .2, { cell: C.wide[own ? { mask: 0, cream: 7, lip: 8 }[own.gift] : kind === 'stairs' ? 9 + (seed + i) % 2 : kind === 'beauty' && hash(seed + i) > .5 ? 11 : WIDE[kind]] });
        if (own) { // a table of goods in front with the sample basket on it
          const u = u0 + b * .2, [x, , z] = at(w, u, 0, .45), y = kit.ground(x, z), yaw = Math.atan2(w.nx, w.nz); s.box(x, y, z, 1.1, .86, .5, { yaw, cell: C.shop.mask, color: 0xffffff }); solids.push({ x, z, w: 1.1, d: .5, yaw, y0: y - .2, y1: y + .9 });
          for (let k = 0; k < 5; k++) { const [gx, , gz] = at(w, u - .4 + k * .2, 0, .4 + .12 * (k & 1)); s.box(gx, y + .86, gz, .13, .1 + .07 * hash(k + l.i), .1, { yaw, color: [0xf3a6bb, 0xffffff, 0x8fc7b2, 0xe8d3a8, 0xd64d73][k] }); }
          const [px, , pz] = at(w, u, 0, 1.1); stands.push({ ...own, n: BEAUTY.findIndex(q => q.name === own.name), x: px, z: pz });
        } else if (hash(seed + i * 3) > .55 && kind !== 'stairs') { const a = at(w, u0 + .1, base + 3.05, .02), e = at(w, u0 + b - .1, base + 3.05, .02), f = at(w, u0 + b - .1, base + 2.62, .85), g = at(w, u0 + .1, base + 2.62, .85), color = [0xa52a2a, 0x1d5a44, 0x22324f, 0xd9b23a][(seed + i) & 3]; s.quad(g, f, e, a, { color }); s.quad(a, e, f, g, { color: 0x4a4440 }); }
        if (!(i & 1)) glow.push([...at(w, u0 + b, 0, 0).filter((_, k) => k !== 1), base + 2.9, '', 0, w.nx, w.nz, 1, 1]);
      }
      // the floors above
      const y1 = base + GROUND - .1, nx = max(1, round(w.len / 6.4)), ny = max(1, round((top - y1) / 6.6));
      s.wall(at(w, 0, y1, 0), at(w, w.len, y1, 0), at(w, w.len, top, 0), at(w, 0, top, 0), { cell: C.wall[l.look], tile: w.len / nx, tileY: (top - y1) / ny });
      face(0, w.len, base + 3.08, y1, 0, { color: trim }); board(0, w.len, top - .05, eave, .16, { color: trim }); s.quad(at(w, 0, eave, .16), at(w, w.len, eave, .16), at(w, w.len, eave, -.1), at(w, 0, eave, -.1), { color: trim });
      for (const u of [0, w.len - .34]) board(u, u + .34, y1, top, .1, { color: trim }, false);
      // upright signs stick out at both ends and between shops, one over the other, as in the real lanes
      const posts = [.55]; if (w.len > 7) posts.push(w.len - .55); if (w.len > 12) posts.push(w.len * .5);
      for (const u of posts) {
        let y = base + 4.15; const wide = .78 + .2 * hash(turn + 3), end = min(top - .3, base + 11.5);
        while (y + 1.5 < end) {
          const h = min(end - y, [2.5, 1.9, 3][turn % 3]), cell = C.tall[(turn * 5 + l.i) % C.tall.length], a = .06, z = a + wide, th = .1; turn++;
          const P = (o, v, up) => at(w, u + v, up, o);
          s.quad(P(a, -th, y), P(z, -th, y), P(z, -th, y + h), P(a, -th, y + h), { cell }); s.quad(P(z, th, y), P(a, th, y), P(a, th, y + h), P(z, th, y + h), { cell });
          s.quad(P(z, -th, y), P(z, th, y), P(z, th, y + h), P(z, -th, y + h), { color: 0xd8d8d4 }); y += h + .16;
        }
      }
      if (l.floors > 3 && w.len > 5) for (let f = 0; f < 2; f++) { const u = w.len * (.3 + .32 * f); board(u - 1.3, u + 1.3, base + 7.02 + f * STEP - .05, base + 7.5 + f * STEP, .12, { cell: C.wide[(seed + f * 5) % 9 + 1] }); }
    }
    await pause();
  }
  const triangles = s.triangles, mesh = s.mesh({ roughness: .7 }), dim = kit.glow(mesh.material, .95, .06), open = kit.solid(solids);
  mesh.name = 'site-myeongdong-alley'; kit.scene.add(mesh);

  // ---- light of the shop windows on the paving
  let spill = false; const light = on => { const l = G()?.streetlights; if (!l || on === spill) return; spill = on; if (on) (l.areaFronts ||= new Map()).set(kit.id, glow); else l.areaFronts?.delete(kit.id); };

  // ---- samples: once a day in each of the three shops
  const today = () => floor(Date.now() / 864e5 + .375), air = () => ({ month: G()?.month ?? kstDate(Date.now()).m, weather: G()?.weather?.mode || 'clear', hour: kit.hour(), day: today() });
  const got = () => { const g = kit.note('got'); return g?.day === today() ? g.list : []; };
  async function take(q) {
    const list = got(); if (list.includes(q.n)) { kit.toast('오늘은 벌써 받았어요. 내일 또 오래요.'); return false; }
    list.push(q.n); kit.note('got', { day: today(), list }); kit.sfx('tap'); kit.act('gift', GIFT[q.gift][0]);
    if (q.gift === 'lip') kit.toast('오늘의 색은 {color}. {say}', { color: kit.tr(lipOf(today())[0]), say: kit.tr(feel('lip', air())) }); else kit.toast(feel(q.gift, air()));
    if (list.length === 3) { await kit.once('three', 30); setTimeout(() => kit.toast('세 가게 샘플을 다 모았어요. 주머니가 두둑해요!'), 2600); }
  }
  function menu(q) {
    const n = sheets(kit.hour()), rows = [[GIFT[q.gift][1], null, () => take(q)]];
    if (q.gift === 'mask') rows.push([n > 10 ? kit.fill('마스크팩 10장, 문 닫기 전이라 {n}장', { n }) : '마스크팩 10장 묶음', 10000, async () => { if (!await kit.pay(10000, '마스크팩 한 묶음을 샀어요')) return false; kit.act('gift', '🎁'); }]);
    kit.menu(kit.tr(q.name), kit.fill('오늘 모은 샘플 {n} / 3', { n: got().length }), rows);
  }
  return {
    triangles, lots,
    near(x, z, out) { if (openNow(kit.hour())) for (const q of stands) kit.point(out, x, z, { x: q.x, z: q.z, icon: GIFT[q.gift][0], label: GIFT[q.gift][1], run: () => menu(q) }); },
    step() { light(kit.night() > .3); },
    dispose() { light(false); dim(); open(); s.dispose(); },
  };
}
const hits = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
