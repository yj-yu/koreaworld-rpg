#!/usr/bin/env node
// Bukchon city hanok, one model per area: public/models/heroes/palace-hanok-bukchon-N.glb
// from data/palaces/bukchon/<area>.json (format: scripts/bukchon/README.md).
//
//   node scripts/bukchon/build.mjs [gahoe|gyedong|samcheong|jaedong ...]   build (all areas without a name)
//   node scripts/bukchon/build.mjs --list <area> <chunk/index> ...         show how houses were planned
//
// It writes the model, its entry in landmarks-meta.json (collision, far shapes) and world-static.json, and the mask of the
// ordinary buildings it stands in for (src/bukchon-mask.js, public/data/worker-tables.json).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { NodeIO, Document, Format } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } from 'meshoptimizer';
import { ROOT, around, building, chunk, heightAt, inPoly, segDist, toLL, toXZ } from './site.mjs';
import { plan, lowest } from './plan.mjs';
import { hall } from './shapes-west.mjs';
import { Mesh, Frame, COL, HW, lin, box, doorway, gateHouse, roof, pent, side, slab, steps, stone, tiledWall, wall } from './kit.mjs';
import { flyingEaves, terrace } from './shapes-south.mjs';
import { village } from './shapes-namsangol.mjs';

export const AREAS = { gahoe: 1, gyedong: 2, samcheong: 3, jaedong: 4, ikseon: 5, eunpyeong: 6, seongbuk: 7, buam: 8, namsangol: 0 };
export const idOf = name => AREAS[name] ? `palace-hanok-bukchon-${AREAS[name]}` : `palace-hanok-${name}`;
const DATA = path.join(ROOT, 'data/palaces/bukchon'), r2 = v => Math.round(v * 100) / 100;
export const load = area => JSON.parse(fs.readFileSync(path.join(DATA, area + '.json'), 'utf8'));
const BAND = .3; // timber band between two storeys
const others = keys => { const s = new Set(keys); return s; };

/** Turns the quarter: a wing whose ridge runs along v is drawn in a frame turned by 90 degrees. */
export const along = (F, w) => w.axis === 'u' ? { f: F, U0: w.u0, U1: w.u1, V0: w.v0, V1: w.v1, lo: 'u0', hi: 'u1' }
  : { f: new Frame(F.x, F.z, F.a + Math.PI / 2), U0: w.v0, U1: w.v1, V0: -w.u1, V1: -w.u0, lo: 'v0', hi: 'v1' };

export function buildArea(name) {
  const A = load(name), [ox, oz] = toXZ(A.center), oy = r2(heightAt(ox, oz)), M = new Mesh(), coll = [], far = [], report = { houses: 0, wings: 0, walls: 0, gates: 0, lane: [], gone: [] };
  const all = Object.keys(AREAS).filter(a => fs.existsSync(path.join(DATA, a + '.json'))).flatMap(a => Object.keys(load(a).houses));
  // `lanes` of the area file stand in for the lanes of the chunks where those run through the houses
  const own = A.lanes?.flatMap(({ w, line }) => { const P = line.map(toXZ); return P.slice(1).map((q, i) => ({ a: P[i], b: q, w })); });
  const hidden = others(all), H0 = Object.entries(A.houses).flatMap(([k, v]) => v.parts ? v.parts.map(q => [k, q]) : [[k, v]]);
  // Fine parts deep inside a block: nobody in a lane looks up at the eaves there
  let open = false; // a house with `parts` has a yard to walk in
  if (A.unseen) {
    const { under, fine } = A.unseen, near = new Map();
    M.unseen = ([x, , z], below) => {
      if (open) return false;
      const k = `${Math.floor(x / 50)},${Math.floor(z / 50)}`, max = below ? under : fine; if (!near.has(k)) near.set(k, around(x - 80, z - 80, x + 80, z + 80).lanes);
      return !near.get(k).some(({ a, b, w }) => { const ex = b[0] - a[0], ez = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1))); return Math.hypot(a[0] + ex * t - x, a[1] + ez * t - z) < max + w / 2; });
    };
  }
  // Collision outline; its lowest ground is where the game will stand the piece (landmark-ground.js)
  const solid = (f, u0, u1, v0, v1, top) => {
    const P = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => { const p = f.p(u, 0, v); return [r2(p[0] - ox), r2(p[2] - oz)]; }), low = lowest(P.map(([x, z]) => [x + ox, z + oz]));
    const c = { pts: P, h: 0 }; coll.push(c); c.set = t => { c.h = r2(t - oy); }; if (top != null) c.set(top); return { low, c };
  };
  const anchor = (f, u, v, low) => M.face('atlas', [f.p(u, low - .4, v), f.p(u + .05, low - .4, v), f.p(u, low - .4, v + .05)], [[.97, .95], [.97, .95], [.97, .95]], COL.stone, [0, -1, 0]);
  const tiled = (f, a, b, opt, open = [true, true]) => {
    // Long walls climb the hill in steps
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), hh = Array.from({ length: 9 }, (_, i) => { const t = f.p(a[0] + (b[0] - a[0]) * i / 8, 0, a[1] + (b[1] - a[1]) * i / 8); return heightAt(t[0], t[2]); });
    const n = Math.max(1, Math.ceil((Math.max(...hh) - Math.min(...hh)) / .4), Math.ceil(L / 14)), P = k => [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n];
    for (let i = 0; i < n; i++) {
      const p = P(i), q = P(i + 1), g = new Frame(f.p(p[0], 0, p[1])[0], f.p(p[0], 0, p[1])[2], f.a + Math.atan2(q[1] - p[1], q[0] - p[0])), l = L / n;
      const { low, c } = solid(g, -.02, l + .02, -.22, .22), hi = Math.max(...[0, .5, 1].map(k => { const t = g.p(l * k, 0, 0); return heightAt(t[0], t[2]); }));
      c.set(tiledWall(M, g, [0, 0], [l, 0], low, hi, { ...opt, caps: [i > 0 || open[0], i < n - 1 || open[1]] })); anchor(g, l / 2, 0, low); report.walls++;
    }
  };
  const gateAt = (f, u, v, opt) => {
    const w = opt.kind === 'soseul' ? 2.8 : 2.2, g = f.p(u, 0, v), y = heightAt(g[0], g[2]) + .12, { low, c } = solid(f, u - w / 2, u + w / 2, v - .5, v + .5), F2 = new Frame(g[0], g[2], f.a);
    c.set(gateHouse(M, F2, Math.max(y, low + .1), low, opt)); anchor(F2, 0, 0, low); report.gates++;
  };

  for (const [key, own1] of H0) {
    const set = { ...A.all, ...own1 };
    if (set.hide) continue;
    const relief = !set.full && (set.relief ?? A.relief); M.bare = !!set.bare; M.close = !!relief; open = !!A.houses[key].parts;
    const b = { ...building(key) }; if (set.outline) b.pts = set.outline.map(toXZ);
    if (set.kind === 'hall') {
      for (const q of hall(M, b.pts, set)) { const { low, c } = solid(q.f, q.u0, q.u1, q.v0, q.v1, q.top); if (!q.body) { anchor(q.f, 0, 0, low); continue; }
        far.push([999, ['b', r2(q.f.x - ox), r2(low - oy), r2(q.f.z - oz), r2(q.u1 - q.u0), r2(q.top - 1.5 - low), r2(q.v1 - q.v0), +(-q.f.a).toFixed(4), 0x50565c]]); }
      report.houses++; continue;
    }
    const xs = b.pts.map(p => p[0]), zs = b.pts.map(p => p[1]), R = around(Math.min(...xs) - 30, Math.min(...zs) - 30, Math.max(...xs) + 30, Math.max(...zs) + 30), mx = (Math.min(...xs) + Math.max(...xs)) / 2, mz = (Math.min(...zs) + Math.max(...zs)) / 2;
    const close = R.buildings.filter(q => q.key !== key && q.pts.some(([x, z]) => Math.hypot(x - mx, z - mz) < 40)).flatMap(q => { const h = A.houses[q.key] ?? {}; return h.hide ? [] : (h.parts ?? [h]).map(v => v.outline?.map(toXZ) ?? q.pts); });
    const p = plan(b, set, { others: close, lanes: (set.lanes === 'map' ? R.lanes : own ?? R.lanes).filter(l => Math.hypot((l.a[0] + l.b[0]) / 2 - mx, (l.a[1] + l.b[1]) / 2 - mz) < 45 + Math.hypot(l.a[0] - l.b[0], l.a[1] - l.b[1]) / 2) });
    if (p.notes.length) report[p.notes[0]].push(key);
    if (!p.wings.length) continue;
    report.houses++;
    if (A.bases && !set.base) p.base = A.bases[p.H % A.bases.length];
    const { F, floor } = p, one = set.hw ?? HW, hw = set.storeys === 2 ? one * 2 + BAND : one, y1 = floor + hw, eave = set.eave ?? .14;
    p.wings.forEach((w, i) => {
      report.wings++;
      const J = along(F, w), D = J.V1 - J.V0, ends = w.ends, cut = w.cut.map((c, n) => c == null ? null : c), U0 = ends[0] === 'join' ? w.reach[J.lo] : J.U0 - eave, U1 = ends[1] === 'join' ? w.reach[J.hi] : J.U1 + eave;
      const inV = J.f === F ? w.w.v0 - w.v0 : w.w.u0 - w.u0, wallIn = Math.max(.2, Math.min(D * .13, .45)) + eave;
      const top = roof(M, J.f, { U0, U1, V0: J.V0 - eave, V1: J.V1 + eave, y: y1 + .2 - i * .02, rise: w.rise, ends, cut, wallIn, lift: D < 3 ? .14 : .26, foot: .22 - i * .02, full: set.full, rafters: !!(set.full || relief) });
      void inV;
      const { low, c } = solid(F, w.w.u0 - .06, w.w.u1 + .06, w.w.v0 - .06, w.w.v1 + .06); c.set(top); anchor(F, (w.w.u0 + w.w.u1) / 2, (w.w.v0 + w.w.v1) / 2, low);
      if (set.terrace) {
        const door = w.sides.filter(s => s.style === 'court').sort((a, b) => b.len - a.len)[0], m = door && F.p((door.a[0] + door.b[0]) / 2 + door.d[0] * 1.8, 0, (door.a[1] + door.b[1]) / 2 + door.d[1] * 1.8);
        terrace(M, F, w.w, floor - i * .01, low, { blocks: set.full, front: door?.k, ground: m ? heightAt(m[0], m[2]) : low }); if (!set.full) flyingEaves(M, F, w, eave, y1 + .2);
      }
      if (set.steps) { const o = .8, q = [[w.w.u0 - o, w.w.v0 - o], [w.w.u1 + o, w.w.v1 + o]], t = solid(F, q[0][0], q[1][0], q[0][1], q[1][1], floor - i * .01); 
        // The game gives a piece to the first outline it lies in, so the anchor needs a spot that only this platform covers
        const [[a0, b0], [a1, b1]] = q, own = [.03, .5, .97].flatMap(k => [[a0 + (a1 - a0) * k, b0 + .1], [a0 + (a1 - a0) * k, b1 - .15], [a0 + .1, b0 + (b1 - b0) * k], [a1 - .15, b0 + (b1 - b0) * k]]).find(([u, v]) => { const g = F.p(u, 0, v); return !coll.some(c => c !== t.c && inPoly(g[0] - ox, g[2] - oz, c.pts)); }) ?? [a0 + .1, b0 + .1];
        anchor(F, ...own, t.low); }
      // The skirt roof turns the corner where two sides of the wing meet with the same corner
      const turns = (s, c) => w.sides.some(q => q !== s && (q.d[0] !== s.d[0] || q.d[1] !== s.d[1]) && [q.a, q.b].some(e => Math.hypot(e[0] - c[0], e[1] - c[1]) < .05));
      if (hw > one && set.pent) for (const s of w.sides) if (s.len > .6) pent(M, F, s.a, s.b, s.d, floor + one + BAND + .3, { open: [turns(s, s.a), turns(s, s.b)] });
      for (const s of w.sides) {
        const L = s.len, P = k => [s.a[0] + (s.b[0] - s.a[0]) * k / L, s.a[1] + (s.b[1] - s.a[1]) * k / L], seed = p.H + i;
        const part = (s0, s1) => { if (s1 - s0 < .1) return; stone(M, F, P(s0), P(s1), low - .4, floor, s.d); 
          // A hall of a public building: doors in the middle, a bay of plaster with a window at both ends
          const cut = set.full && s.style === 'court' && s1 - s0 > 7.5 ? 2 : 0, opt = { base: p.base, seed, hw: one, full: set.full || (relief && 'light'), ...(relief && { ground: low - .4 }) };
          if (cut) for (const [a, b] of [[s0, s0 + cut], [s1 - cut, s1]]) side(M, F, P(a), P(b), s.d, floor, { ...opt, seed: 0, style: 'street' });
          side(M, F, P(s0 + cut), P(s1 - cut), s.d, floor, { ...opt, style: s.style }); };
        // Upper storey: a timber band at the floor, then the same bays again
        if (hw > one) { wall(M, F, s.a, s.b, floor + one, floor + one + BAND, s.d, 'plank', { m0: 2 }); side(M, F, s.a, s.b, s.d, floor + one + BAND, { style: s.style === 'shop' ? 'court' : s.style, base: 'plain', seed: seed + 3, hw: one, full: relief && 'light' }); }
        if (!s.gate) { part(0, L); continue; }
        const at = Math.min(L - 1, Math.max(1, L * (p.H % 2 ? .3 : .7))), a = P(at - .85), e = P(at + .85), m = F.p((a[0] + e[0]) / 2 + s.d[0] * .6, 0, (a[1] + e[1]) / 2 + s.d[1] * .6), y = Math.min(floor, Math.max(low - .1, heightAt(m[0], m[2]) + .12));
        part(0, at - .85); part(at + .85, L); stone(M, F, a, e, low - .4, y, s.d); doorway(M, F, a, e, s.d, y, floor + one); report.gates++;
      }
      // Under the wall plate: a timber beam closes the gap up to the rafters. It starts a little behind and below the wall top:
      // the game stands each piece on the ground by itself, up to 3 cm apart, and light would show between them
      M.fine = true; for (const s of w.sides) { const q = p => [p[0] - s.d[0] * .04, p[1] - s.d[1] * .04]; wall(M, F, q(s.a), q(s.b), y1 - .1, y1 + (set.full ? .7 : .36), s.d, 'plank', { m0: 2 });
        // Purlin on the posts, with a squared beam under it
        if (set.full) for (const [a, b, t] of [[-.02, .1, .15], [.1, .24, .2]]) { const e = p => p === s.a ? -t : t, d = [(s.b[0] - s.a[0]) / s.len, (s.b[1] - s.a[1]) / s.len], g = p => [p[0] + d[0] * e(p), p[1] + d[1] * e(p)]; slab(M, F, g(s.a), g(s.b), y1 + a, y1 + b, s.d, t, null, COL.wood); } } M.fine = false;
      if (area(w) > 42) far.push([area(w), ['b', r2((w.u0 + w.u1) / 2 * F.c - (w.v0 + w.v1) / 2 * F.s + F.x - ox), r2(low - oy), r2((w.u0 + w.u1) / 2 * F.s + (w.v0 + w.v1) / 2 * F.c + F.z - oz), r2(w.u1 - w.u0 - .6), r2(y1 + .6 - low), r2(w.v1 - w.v0 - .6), +(-F.a).toFixed(4), 0x50565c]]);
    });
    for (const q of p.runs) {
      // `openBack`: no wall between two back yards, only along the lanes
      if (A.openBack && !q.gate) { const m = F.p((q.a[0] + q.b[0]) / 2, 0, (q.a[1] + q.b[1]) / 2); if (!(own ?? R.lanes).some(l => segDist(m[0], m[2], l.a, l.b) - l.w / 2 < A.openBack)) continue; }
      const opt = { h: set.wallH ?? 1.85, base: set.wallBase ?? p.base, upper: set.wallTop ?? 'plaster' }, ln = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), dir = [(q.b[0] - q.a[0]) / ln, (q.b[1] - q.a[1]) / ln];
      if (!q.gate) { tiled(F, q.a, q.b, opt, q.open); continue; }
      const gw = q.gate === 'soseul' ? 1.45 : 1.02, mid = ln / 2, P = k => [q.a[0] + dir[0] * k, q.a[1] + dir[1] * k];
      if (mid - gw > .3) { tiled(F, q.a, P(mid - gw), opt, [q.open[0], false]); tiled(F, P(mid + gw), q.b, opt, [false, q.open[1]]); }
      const g = P(mid), out = Math.atan2(-q.d[0], q.d[1]), G = new Frame(F.p(g[0], 0, g[1])[0], F.p(g[0], 0, g[1])[2], F.a + out); gateAt(G, 0, 0, { kind: q.gate, w: Math.min(1.8, ln - .5) });
    }
  }
  M.bare = M.close = false;
  if (A.village) village(M, A.village, { solid, anchor, tiled, toXZ, heightAt, report });
  // Walls and gates that the area file draws by hand
  for (const q of A.walls ?? []) {
    const pts = q.line.map(toXZ), W = new Frame(0, 0, 0);
    for (let i = 0; i + 1 < pts.length; i++) tiled(W, pts[i], pts[i + 1], { h: q.h ?? 1.9, base: q.base ?? 'sago', upper: q.top ?? 'plaster' });
  }
  for (const g of A.gates ?? []) { const [x, z] = toXZ(g.at); gateAt(new Frame(x, z, ((g.heading ?? 180) - 180) * Math.PI / 180), 0, 0, { kind: g.kind ?? 'pyeong', w: g.w ?? 1.8 }); }
  far.sort((a, b) => b[0] - a[0]);
  return { name, A, M, ox, oy, oz, coll: coll.map(({ pts, h }) => ({ pts, h })), far: far.slice(0, 40).map(v => v[1]), report };
}
const area = r => (r.u1 - r.u0) * (r.v1 - r.v0);

/** Joins corners that agree in place and picture. The roof tiles are smooth and also need the same direction. Every other face is flat:
 *  the game works out its normal, so corners are shared round edges and carry no normal. */
function weld(k, flat) {
  const o = { pos: [], nor: [], uv: [], idx: [] }, seen = new Map(), to = [];
  for (let i = 0; i < k.pos.length / 3; i++) {
    const p = k.pos.slice(i * 3, i * 3 + 3), n = k.nor.slice(i * 3, i * 3 + 3), t = k.uv.slice(i * 2, i * 2 + 2), key = [...p.map(v => Math.round(v * 200)), ...t.map(v => Math.round(v * 2000))].join();
    const list = seen.get(key) ?? []; if (!list.length) seen.set(key, list);
    let j = list.find(q => flat || n[0] * o.nor[q * 3] + n[1] * o.nor[q * 3 + 1] + n[2] * o.nor[q * 3 + 2] > .97);
    if (j == null) { j = o.pos.length / 3; o.pos.push(...p); o.nor.push(...n); o.uv.push(...t); list.push(j); }
    to.push(j);
  }
  for (let i = 0; i < k.idx.length; i += 3) { const q = [0, 1, 2].map(m => to[k.idx[i + m]]); if (q[0] !== q[1] && q[1] !== q[2] && q[0] !== q[2]) o.idx.push(...q); }
  return o;
}

/** Fine triangles in strips of STRIP metres across the longer side of the area (z: 1 when they follow each other from north to south).
 *  list: p0 start, w strip width, at first index of every strip and the end, q0 and q1 the two ends of every strip (model space),
 *  most the largest part that 120 m can hold. */
const STRIP = 8;
function strips(d, ox, oz) {
  const n = d.idx.length / 3, mid = (c, o) => Float64Array.from({ length: n }, (_, i) => (d.pos[d.idx[i * 3] * 3 + c] + d.pos[d.idx[i * 3 + 1] * 3 + c] + d.pos[d.idx[i * 3 + 2] * 3 + c]) / 3 - o), low = a => a.reduce((m, v) => Math.min(m, v)), size = a => a.reduce((m, v) => Math.max(m, v)) - low(a);
  const x = mid(0, ox), y = mid(2, oz), z = +(size(y) > size(x)), [p, q] = z ? [y, x] : [x, y], p0 = Math.floor(low(p) / STRIP) * STRIP, of = i => Math.floor((p[i] - p0) / STRIP), order = Array.from(p.keys()).sort((a, b) => of(a) - of(b) || a - b), at = [], q0 = [], q1 = [];
  order.forEach((t, i) => {
    const s = of(t); while (at.length <= s) { at.push(i * 3); q0.push(9999); q1.push(-9999); }
    q0[s] = Math.min(q0[s], Math.floor(q[t])); q1[s] = Math.max(q1[s], Math.ceil(q[t]));
  });
  return { idx: order.flatMap(t => [d.idx[t * 3], d.idx[t * 3 + 1], d.idx[t * 3 + 2]]), list: { z, p0, w: STRIP, at: [...at, n * 3], q0, q1 } };
}
/** Plainer forms of the standard part for the distance: [metres from which one is drawn, error in metres, smallest triangle in square metres].
 *  They use the corners of the standard part, so only the index grows. The error stays near one point of a phone screen. */
const FAR = [[70, .095, .04], [220, .3, .3], [450, .7, 1]], CELL = 48;
/** The standard part and its plain forms, sorted by cells of CELL metres. A house stands in one cell with all its pieces.
 *  std: first index of every cell and the end, far: the same for each plain form (counted from the start of the plain forms), box: x0, z0, x1, z1 of every cell. */
function levels(k, ox, oz, flat) {
  const n = k.pos.length / 3, P = Float32Array.from(k.pos, (v, i) => v - (i % 3 === 1 ? 0 : i % 3 ? oz : ox)), par = Array.from({ length: n }, (_, i) => i), root = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  for (let t = 0; t < k.idx.length; t += 3) { const a = root(k.idx[t]); par[root(k.idx[t + 1])] = a; par[root(k.idx[t + 2])] = a; }
  const sum = new Map(); for (let i = 0; i < n; i++) { const r = root(i); let s = sum.get(r); if (!s) sum.set(r, s = [0, 0, 0]); s[0] += P[i * 3]; s[1] += P[i * 3 + 2]; s[2]++; }
  const cells = new Map(), key = i => { const [x, z, m] = sum.get(root(i)); return Math.floor(x / m / CELL) + ',' + Math.floor(z / m / CELL); };
  for (let t = 0; t < k.idx.length; t += 3) { const c = key(k.idx[t]); if (!cells.has(c)) cells.set(c, [1e9, 1e9, -1e9, -1e9]); const b = cells.get(c); for (let j = 0; j < 3; j++) { const x = P[k.idx[t + j] * 3], z = P[k.idx[t + j] * 3 + 2]; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], z); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], z); } }
  const names = [...cells.keys()], sorted = idx => {
    const by = new Map(names.map(c => [c, []])); for (let t = 0; t < idx.length; t += 3) by.get(key(idx[t])).push(idx[t], idx[t + 1], idx[t + 2]);
    const out = [], at = []; for (const list of by.values()) { at.push(out.length); for (const v of list) out.push(v); } return { idx: out, at: [...at, out.length] };
  };
  const tri = (I, t) => { const [a, b, c] = [0, 1, 2].map(j => P.subarray(I[t + j] * 3, I[t + j] * 3 + 3)), u = [0, 1, 2].map(j => b[j] - a[j]), w = [0, 1, 2].map(j => c[j] - a[j]), m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...m); return [l / 2, m[1] / (l || 1)]; };
  const only = (I, f) => { const o = []; for (let t = 0; t < I.length; t += 3) if (f(...tri(I, t))) o.push(I[t], I[t + 1], I[t + 2]); return o; };
  // The undersides of eaves are out of sight from far away
  const std = sorted(k.idx), open = Uint32Array.from(only(k.idx, (_, y) => y > -.35)), idx = [], far = [];
  for (const [d, error, least] of FAR) { // Walls keep their place in the picture: joined across the edge of a picture they would smear doors and plaster into streaks. Beyond 200 m a wall is a few points high
    const q = sorted(only((flat && d < 200 ? MeshoptSimplifier.simplifyWithAttributes(open, P, 3, Float32Array.from(k.uv), 2, [1, 1], null, 0, error, ['ErrorAbsolute', 'Prune']) : MeshoptSimplifier.simplify(open, P, 3, 0, error, ['ErrorAbsolute', 'Prune', 'Permissive']))[0], a => a > least)); far.push({ d, at: q.at.map(v => v + idx.length) }); for (const v of q.idx) idx.push(v); }
  return { std: std.idx, idx, list: { std: std.at, far, box: [...cells.values()].flatMap(([a, b, c, d]) => [Math.floor(a), Math.floor(b), Math.ceil(c), Math.ceil(d)]) } };
}
/** Two draws: the kit picture and the roof tiles, both shared files in heroes/tex. */
export async function write({ A, M, ox, oy, oz }, id, picture = A?.atlas ?? A?.picture ?? 'bukchon-atlas', glow = null) {
  await MeshoptEncoder.ready; await MeshoptDecoder.ready; await MeshoptSimplifier.ready;
  const doc = new Document(), buf = doc.createBuffer(), scene = doc.createScene(id), tx = {}; let tris = 0, verts = 0, reach = 0;
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const acc = (a, t, n = false) => doc.createAccessor().setBuffer(buf).setType(t).setArray(a).setNormalized(n);
  // Fine parts follow the standard ones, sorted in strips: the game copies only the strips near the camera behind the standard part
  for (const [kind, raw] of Object.entries(M.parts)) {
    const flat = kind !== 'giwa', k = weld(raw.s, flat), d = weld(raw.d, flat), S = k.idx.length, base = k.pos.length / 3, cut = d.idx.length && strips(d, ox, oz), L = levels(k, ox, oz, flat);
    const pos = k.pos.concat(d.pos), uv = k.uv.concat(d.uv), nor = k.nor.concat(d.nor), fine = cut ? cut.idx.map(v => v + base) : [], F = S + fine.length, idx = L.std.concat(fine, L.idx), nv = pos.length / 3;
    let ext = 0; const P = pos.map((v, i) => v - [ox, oy, oz][i % 3]); for (let i = 0; i < P.length; i++) { ext = Math.max(ext, Math.abs(P[i])); if (i % 3 !== 1) reach = Math.max(reach, Math.abs(P[i])); }
    const lo = [Infinity, Infinity], hi = [-Infinity, -Infinity]; uv.forEach((v, i) => { lo[i & 1] = Math.min(lo[i & 1], v); hi[i & 1] = Math.max(hi[i & 1], v); });
    // Whole repeats may be dropped from the offset without a change in the picture
    tx[kind] = { offset: [lo[0] - Math.floor(lo[0]), lo[1] - Math.floor(lo[1])], scale: [hi[0] - lo[0], hi[1] - lo[1]] };
    // An area with its own picture has twice the height of rows
    if (A?.atlas && kind === 'atlas') tx[kind] = { offset: [lo[0] - Math.floor(lo[0]), lo[1] / 2], scale: [hi[0] - lo[0], (hi[1] - lo[1]) / 2] };
    const mat = doc.createMaterial(kind).setRoughnessFactor(kind === 'giwa' ? .74 : .86).setMetallicFactor(0).setDoubleSided(false).setBaseColorFactor(kind === 'giwa' ? [...lin(COL.tile), 1] : [1, 1, 1, 1]);
    const prim = doc.createPrimitive().setMaterial(mat).setIndices(acc(nv > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 'SCALAR'))
      .setAttribute('POSITION', acc(Int16Array.from(P, v => Math.round(v / ext * 32767)), 'VEC3', true))
      .setAttribute('TEXCOORD_0', acc(Uint16Array.from(uv, (v, i) => Math.round((v - lo[i & 1]) / (hi[i & 1] - lo[i & 1]) * 65535)), 'VEC2', true));
    if (kind === 'giwa') prim.setAttribute('NORMAL', acc(Int8Array.from(nor, v => Math.round(v * 127)), 'VEC3', true));
    const node = doc.createNode(`${id}-${kind}`).setScale([ext, ext, ext]).setMesh(doc.createMesh(kind).addPrimitive(prim));
    node.setExtras({ standardCount: S, standardVerts: base, levels: { ...L.list, far: L.list.far.map(q => ({ ...q, at: q.at.map(v => v + F) })) }, ...(cut && { strips: { ...cut.list, ...(A?.reach && { reach: A.reach }), at: cut.list.at.map(v => v + S), most: Math.max(...cut.list.at.map((v, i, t) => t[Math.min(t.length - 1, i + 120 / STRIP + 1)] - v)) } }) });
    scene.addChild(node); tris += idx.length / 3; verts += nv;
  }
  const io = new NodeIO().registerExtensions([KHRMeshQuantization, EXTMeshoptCompression]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
  const { json, resources } = await io.writeJSON(doc, { format: Format.GLTF }), main = json.buffers.findIndex(b => b.uri && resources[b.uri]), bin = Buffer.from(resources[json.buffers[main].uri]);
  // The BIN chunk must be buffer 0
  const order = [main, ...json.buffers.map((_, i) => i).filter(i => i !== main)], map = new Map(order.map((o, n) => [o, n]));
  json.buffers = order.map(i => json.buffers[i]); delete json.buffers[0].uri; json.buffers[0].byteLength = bin.length;
  for (const v of json.bufferViews) { v.buffer = map.get(v.buffer); const m = v.extensions?.EXT_meshopt_compression; if (m) m.buffer = map.get(m.buffer); }
  const files = { atlas: picture, giwa: 'palace-giwa' }, kinds = json.materials.map(m => m.name);
  json.images = kinds.map(k => ({ name: files[k], mimeType: 'image/jpeg', uri: `tex/${files[k]}.jpg` })); json.samplers = [{ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 }]; json.textures = kinds.map((_, i) => ({ source: i, sampler: 0 }));
  json.materials.forEach((m, i) => { m.name = `Bukchon_${kinds[i]}`; m.pbrMetallicRoughness.baseColorTexture = { index: i, extensions: { KHR_texture_transform: tx[kinds[i]] } }; });
  // A picture of what shines at night uses the same places as the kit picture
  if (glow) { json.images.push({ name: glow, mimeType: 'image/jpeg', uri: `tex/${glow}.jpg` }); json.textures.push({ source: json.images.length - 1, sampler: 0 }); const i = kinds.indexOf('atlas'); Object.assign(json.materials[i], { emissiveFactor: [1, 1, 1], emissiveTexture: { index: json.textures.length - 1, extensions: { KHR_texture_transform: tx.atlas } } }); }
  json.extensionsUsed = [...new Set([...json.extensionsUsed, 'KHR_texture_transform'])];
  const pad = (b, c) => Buffer.concat([b, Buffer.alloc((4 - b.length % 4) % 4, c)]), J = pad(Buffer.from(JSON.stringify(json)), 32), B = pad(bin, 0), h = Buffer.alloc(20), k = Buffer.alloc(8);
  h.writeUInt32LE(0x46546c67, 0); h.writeUInt32LE(2, 4); h.writeUInt32LE(28 + J.length + B.length, 8); h.writeUInt32LE(J.length, 12); h.writeUInt32LE(0x4e4f534a, 16); k.writeUInt32LE(B.length, 0); k.writeUInt32LE(0x004e4942, 4);
  const file = `public/models/heroes/${id}.glb`; fs.writeFileSync(path.join(ROOT, file), Buffer.concat([h, J, k, B]));
  execFileSync('node', ['scripts/watermark-assets.mjs', '--register', file], { cwd: ROOT, stdio: ['ignore', 'ignore', 'inherit'] });
  return { tris, standard: Object.values(M.parts).reduce((n, p) => n + p.s.idx.length / 3, 0), verts, reach, bytes: fs.statSync(path.join(ROOT, file)).size };
}

function register({ A, coll, far, oy }, id, reach) {
  const file = path.join(ROOT, 'public/data/landmarks-meta.json'), L = JSON.parse(fs.readFileSync(file, 'utf8')), i = L.meta.findIndex(m => m.id === id), R = Math.ceil(reach);
  L.meta[i] = { ...L.meta[i], r: R, near: R + 700, coll: JSON.parse(JSON.stringify(coll)) }; L.farShapes[id] = JSON.parse(JSON.stringify(far));
  // Other landmarks hold -0, which JSON.stringify alone would turn into 0
  fs.writeFileSync(file, JSON.stringify(L, (_, v) => Object.is(v, -0) ? '__NEG_ZERO__' : v).replaceAll('"__NEG_ZERO__"', '-0'));
  // world-static.json is laid out by hand elsewhere: change only our own values
  const ws = path.join(ROOT, 'public/data/world-static.json'); let s = fs.readFileSync(ws, 'utf8'); const at = s.search(new RegExp(`"id": ?"${id}"`)), end = s.indexOf('}', at); let e = s.slice(at, end);
  const put = (k, v) => { e = e.replace(new RegExp(`("${k}": ?)("[^"]*"|-?[\\d.]+)`), (_, q) => q + JSON.stringify(v)); };
  put('name', A.name); put('lat', A.center[0]); put('lon', A.center[1]); put('h', Math.ceil(Math.max(...coll.map(c => c.h)) * 10) / 10);
  s = s.slice(0, at) + e + s.slice(end); s = s.replace(new RegExp(`("${id}": ?)-?[\\d.]+`), `$1${oy}`); fs.writeFileSync(ws, s);
}
/** The mask over every area: 1 = this ordinary building is replaced by a hanok model. */
export function mask() {
  const M = {};
  for (const a of Object.keys(AREAS)) for (const key of Object.keys(load(a).houses)) { const [id, i] = key.split('/'); (M[id] ??= Array(chunk(id).buildings.length).fill('0')); if (M[id][i] !== '0') throw Error(`${key} is in two areas`); M[id][i] = '1'; }
  return Object.fromEntries(Object.keys(M).sort().map(k => [k, M[k].join('')]));
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const args = process.argv.slice(2);
  if (args[0] === '--list') { for (const key of args.slice(2)) { const b = building(key), p = plan(b, load(args[1]).houses[key] ?? {}, { ...{ lanes: around(...[-40, -40].map((d, i) => b.pts[0][i] + d), ...[40, 40].map((d, i) => b.pts[0][i] + d)).lanes }, others: [] }); console.log(key, 'height', b.h, 'front', p.front, 'floor', p.floor?.toFixed(1), 'notes', p.notes.join(), p.wings.map(w => `\n  ${w.axis} ${(w.u1 - w.u0).toFixed(1)} x ${(w.v1 - w.v0).toFixed(1)} ends ${w.ends}`).join('')); } process.exit(); }
  const want = args.length ? args : Object.keys(AREAS);
  for (const name of want) {
    if (!(name in AREAS)) throw Error(`unknown area ${name}`);
    const id = idOf(name), B = buildArea(name), w = await write(B, id); register(B, id, w.reach);
    const { lane, gone, ...n } = B.report; console.log(name, id, n, { triangles: w.tris, standard: w.standard, vertices: w.verts, colliders: B.coll.length, KB: Math.round(w.bytes / 1024), reach: Math.round(w.reach) }, `lane through the middle: ${lane.length}`, lane.join(' '), gone.length ? `nothing left: ${gone.join(' ')}` : '');
  }
  fs.writeFileSync(path.join(ROOT, 'src/bukchon-mask.js'), `// Built by scripts/bukchon/build.mjs from data/palaces/bukchon/*.json. Do not edit.\n// 1 = this building of the chunk is replaced by a Bukchon hanok model.\nexport default ${JSON.stringify(mask(), null, 1)};\n`);
  execFileSync('node', ['scripts/gen-worker-tables.mjs'], { cwd: ROOT, stdio: 'inherit' });
}
void Frame; void box; void steps; void inPoly; void toLL;
