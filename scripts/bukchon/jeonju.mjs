#!/usr/bin/env node
// Houses of Jeonju Hanok Village: public/models/heroes/palace-kr-hanok-jeonju-N.glb (N = 1, 2, 4 to 9; block 3 has a script of its own).
//   node scripts/bukchon/jeonju.mjs [N ...]
// The Bukchon kit draws them (kit.mjs, plan.mjs): the village is the same kind of 1930s city hanok, hipped gables, sago walls, plaster.
// What differs here: whole houses along the visitor streets are shops with glazed fronts and wooden signs (jeonju-signs.mjs).
// Input: data/palaces/jeonju/village.json. blocks[N][i] goes with the collision outline i of the block in landmarks-meta.json,
// which stays as it is (lanes, walls and gates of public/props/hanok-lanes.js follow it). Forms, fronts and signs are estimates.
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, level, toXZ, segDist } from './site.mjs';
import { plan } from './plan.mjs';
import { Mesh, Frame, COL, HW, box, doorway, gateHouse, pictureRows, roof, side, stone, tiledWall, wall } from './kit.mjs';
import { along, write } from './build.mjs';
import { WIDE, TALL, wide, tall } from './jeonju-signs.mjs';

const V = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/palaces/jeonju/village.json'), 'utf8')), r2 = v => Math.round(v * 100) / 100;
const META = path.join(ROOT, 'public/data/landmarks-meta.json'), L = JSON.parse(fs.readFileSync(META, 'utf8'));
const WORLD = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8'));
// Streets that visitors walk, where a house is a shop
const MAIN = /^(태조로|은행로|경기전길|최명희길|한지길|전동성당길|향교길)$/;
const seg = V.streets.flatMap(s => s.p.slice(1).map((b, i) => ({ a: s.p[i], b, w: s.w, main: MAIN.test(s.n) && (/^(residential|unclassified)$/.test(s.c) || /^(향교길|최명희길|은행로|태조로)$/.test(s.n) && s.c === 'living_street'), foot: s.c === 'footway' })));
const area = r => (r.u1 - r.u0) * (r.v1 - r.v0);
pictureRows(1024);

/** Sign on a street side. The board hangs under the eaves, a tall one stands beside the glass. */
function sign(M, F, s, y, n) {
  const L = s.len, P = k => [s.a[0] + (s.b[0] - s.a[0]) * k / L, s.a[1] + (s.b[1] - s.a[1]) * k / L], out = q => [q[0] + s.d[0] * .16, q[1] + s.d[1] * .16];
  // Reading direction: left to right for someone who looks at the wall
  const A = P(0), B = P(L), flip = (B[0] - A[0]) * s.d[1] - (B[1] - A[1]) * s.d[0] < 0;
  const board = (k0, k1, y0, y1, [u0, v0, u1, v1]) => {
    let p = out(P(k0)), q = out(P(k1)); if (flip) [p, q] = [q, p];
    M.face('atlas', [F.p(p[0], y0, p[1]), F.p(q[0], y0, q[1]), F.p(q[0], y1, q[1]), F.p(p[0], y1, p[1])], [[u0, v1], [u1, v1], [u1, v0], [u0, v0]], COL.white, F.d(...s.d));
    const back = c => [c[0] - s.d[0] * .1, c[1] - s.d[1] * .1], e = [(q[0] - p[0]) / Math.hypot(q[0] - p[0], q[1] - p[1]), (q[1] - p[1]) / Math.hypot(q[0] - p[0], q[1] - p[1])];
    wall(M, F, back(p), p, y0, y1, [-e[0], -e[1]], 'plain', { hex: COL.woodDark }); wall(M, F, q, back(q), y0, y1, e, 'plain', { hex: COL.woodDark });
  };
  const w = Math.min(2.4, L - .5), h = w * .375 * .82, t = n % WIDE.length;
  if (L > 2.2) board(L / 2 - w / 2, L / 2 + w / 2, y + HW - .36 - h / 2, y + HW - .36 + h / 2, wide(t));
  if (L > 4.6 && n % 3 === 0) board(.2, .68, y + .42, y + 1.86, tall(n % TALL.length));
}

export function buildBlock(n) {
  const id = `palace-kr-hanok-jeonju-${n}`, m = L.meta.find(e => e.id === id), h = WORLD.heroLandmarks.find(e => e.id === id), [ox, oz] = toXZ([h.lat, h.lon]), oy = 0;
  const M = new Mesh(), far = [], tops = [], report = { houses: 0, wings: 0, shops: 0, signs: 0, gates: 0, through: 0 };
  const P0 = m.coll.map(c => c.pts.map(([x, z]) => [x + ox, z + oz])), mid = P0.map(p => [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length]);
  // Fine parts everywhere, no M.unseen: most lots have no wall to keep people out, and without the head rail and the underside of its eaves a roof floats over the house
  m.coll.forEach((c, i) => {
    const low = V.blocks[n][i].base + .4, [mx, mz] = mid[i], pts = V.blocks[n][i].outline?.map(([x, z]) => [x + ox, z + oz]) ?? P0[i];
    const near = seg.filter(s => segDist(mx, mz, s.a, s.b) < 34), main = near.filter(s => s.main), seed = Math.round(Math.abs(mx * 7 + mz * 13));
    level.y = low;
    const street = main.some(s => P0[i].some(([x, z]) => segDist(x, z, s.a, s.b) < s.w / 2 + 6));
    const e = P0[i], short = Math.min(Math.hypot(e[1][0] - e[0][0], e[1][1] - e[0][1]), Math.hypot(e[2][0] - e[1][0], e[2][1] - e[1][1]));
    const set = { base: ['sago', 'sago', 'brick'][seed % 3], floor: .1, hw: street ? 2.5 : HW };
    // Double depth houses under one large roof are common here, above all as shops
    if (short < (street ? 10 : 7.4 + seed % 3 * .7)) set.form = 'block';
    if (street) { set.court = short > 10; set.gate = false; }
    const others = P0.filter((_, j) => j !== i && Math.hypot(mid[j][0] - mx, mid[j][1] - mz) < 40);
    const make = lanes => plan({ key: `jeonju/${n}/${i}`, pts }, set, { others, lanes });
    // A mapped path right through an outline: the house stays, its collision outline does too
    let p = make(near.filter(s => !s.foot).map(s => ({ a: s.a, b: s.b, w: s.w * .7 }))); if (!p.wings.length) { p = make([]); report.through++; }
    M.face('atlas', [[mx, low - .4, mz], [mx + .05, low - .4, mz], [mx, low - .4, mz + .05]], Array(3).fill([.97, .475]), COL.stone, [0, -1, 0]);
    report.houses++;
    const { F, floor } = p, hw = set.hw, y1 = floor + hw, world = q => { const t = F.p(q[0], 0, q[1]); return [t[0], t[2]]; }; let top = -Infinity;
    // Shop sides: they look at a main street, nothing between
    if (street) for (const w of p.wings) for (const s of w.sides) {
      const c = world([(s.a[0] + s.b[0]) / 2 + s.d[0], (s.a[1] + s.b[1]) / 2 + s.d[1]]), f = world([(s.a[0] + s.b[0]) / 2 + s.d[0] * 5, (s.a[1] + s.b[1]) / 2 + s.d[1] * 5]), d = q => Math.min(...main.map(k => segDist(q[0], q[1], k.a, k.b) - k.w / 2));
      if (s.len > 2 && d(c) < 8 && d(f) < d(c) - 1) { s.style = 'shop'; s.gate = false; s.sign = true; report.shops++; }
    }
    p.wings.forEach((w, q) => {
      report.wings++;
      const eave = .3, J = along(F, w), D = J.V1 - J.V0, ends = w.ends, U0 = ends[0] === 'join' ? w.reach[J.lo] : J.U0 - eave, U1 = ends[1] === 'join' ? w.reach[J.hi] : J.U1 + eave;
      top = Math.max(top, roof(M, J.f, { U0, U1, V0: J.V0 - eave, V1: J.V1 + eave, y: y1 + .2 - q * .02, rise: w.rise, ends, cut: w.cut, wallIn: Math.max(.2, Math.min(D * .13, .45)) + eave, lift: D < 3 ? .16 : .34, foot: .22 - q * .02 }));
      for (const s of w.sides) {
        const len = s.len, P = k => [s.a[0] + (s.b[0] - s.a[0]) * k / len, s.a[1] + (s.b[1] - s.a[1]) * k / len];
        const part = (s0, s1) => { if (s1 - s0 < .1) return; stone(M, F, P(s0), P(s1), low - .4, floor, s.d); side(M, F, P(s0), P(s1), s.d, floor, { style: s.style, base: p.base, seed: p.H + q, hw }); };
        if (!s.gate) part(0, len);
        else {
          const at = Math.min(len - 1, Math.max(1, len * (p.H % 2 ? .3 : .7))), a = P(at - .85), b = P(at + .85), y = low + .05;
          part(0, at - .85); part(at + .85, len); stone(M, F, a, b, low - .4, y, s.d); doorway(M, F, a, b, s.d, y, y1); report.gates++;
        }
        if (s.sign && (p.H + q) % 8) { M.fine = true; sign(M, F, s, floor, seed + q * 3); M.fine = false; report.signs++; }
        // A step before the shop door, and the beam under the eaves
        if (s.style === 'shop') { const k = len / 2, a = P(k - .8), b = P(k + .8), g = v => [v[0] + s.d[0] * .34, v[1] + s.d[1] * .34], u = [a[0], b[0], g(a)[0], g(b)[0]], v = [a[1], b[1], g(a)[1], g(b)[1]]; box(M, F, Math.min(...u), Math.max(...u), Math.min(...v), Math.max(...v), low - .3, floor - .14, COL.step); }
        M.fine = true; const g = v => [v[0] - s.d[0] * .04, v[1] - s.d[1] * .04]; wall(M, F, g(s.a), g(s.b), y1 - .1, y1 + .36, s.d, 'plank', { m0: 2 }); M.fine = false;
      }
      if (area(w) > 36) far.push([area(w), w, F, low, y1]);
    });
    for (const q of p.runs) {
      const opt = { h: 1.75, base: p.base, upper: 'plaster' }, len = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), dir = [(q.b[0] - q.a[0]) / len, (q.b[1] - q.a[1]) / len], P = k => [q.a[0] + dir[0] * k, q.a[1] + dir[1] * k], g = len / 2, half = 1.02;
      if (!q.gate) { tiledWall(M, F, q.a, q.b, low, low, { ...opt, caps: q.open }); continue; }
      if (g - half > .3) { tiledWall(M, F, q.a, P(g - half), low, low, { ...opt, caps: [q.open[0], false] }); tiledWall(M, F, P(g + half), q.b, low, low, { ...opt, caps: [false, q.open[1]] }); }
      const c = F.p(P(g)[0], 0, P(g)[1]); gateHouse(M, new Frame(c[0], c[2], F.a + Math.atan2(-q.d[0], q.d[1])), low + .12, low, { kind: 'pyeong', w: Math.min(1.8, len - .5) }); report.gates++;
    }
    tops[i] = top;
  });
  level.y = null;
  far.sort((a, b) => b[0] - a[0]);
  // Far away: a wall box and a roof, each a frustum the renderer already knows
  const shapes = far.slice(0, 20).flatMap(([, w, F, low, y1]) => {
    const c = F.p((w.u0 + w.u1) / 2, 0, (w.v0 + w.v1) / 2), x = r2(c[0] - ox), z = r2(c[2] - oz), u = w.u1 - w.u0, v = w.v1 - w.v0, a = +(-F.a).toFixed(4), k = w.axis === 'u';
    return [['b', x, r2(low - .4), z, r2(u - .9), r2(y1 + .6 - low), r2(v - .9), a, 0x86695c], ['f', x, r2(y1 + .15), z, r2(u + .5), r2(v + .5), r2(k ? u - v * .45 : .5), r2(k ? .5 : v - u * .45), r2(w.rise + .2), 4, a, 0x4b5159]];
  });
  return { id, m, h, M, ox, oy, oz, tops, shapes, report };
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(V.blocks);
  let ws = fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8');
  for (const n of want) {
    const B = buildBlock(n), w = await write(B, B.id, 'jeonju-atlas', 'jeonju-glow');
    B.m.coll.forEach((c, i) => { c.h = r2(B.tops[i]); }); L.farShapes[B.id] = B.shapes;
    const at = ws.indexOf(`"id": "${B.id}"`), end = ws.indexOf('}', at), high = Math.ceil(Math.max(...B.tops) * 10) / 10; ws = ws.slice(0, at) + ws.slice(at, end).replace(/("h": )-?[\d.]+/, `$1${high}`) + ws.slice(end);
    console.log(B.id, B.report, { triangles: w.tris, standard: w.standard, KB: Math.round(w.bytes / 1024), reach: Math.round(w.reach) });
  }
  // Other landmarks hold -0, which JSON.stringify alone would turn into 0
  fs.writeFileSync(META, JSON.stringify(L, (_, v) => Object.is(v, -0) ? '__NEG_ZERO__' : v).replaceAll('"__NEG_ZERO__"', '-0'));
  fs.writeFileSync(path.join(ROOT, 'public/data/world-static.json'), ws);
}
