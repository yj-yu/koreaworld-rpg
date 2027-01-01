// 별빛남문시장 (Starlight Nam-Mun Market), Doksan-dong: the shops under its roof of 257 m, merchants and customers, and the blue gates at both ends.
//   The roof with its coloured slats belongs to props-ext/market-lanes.js (lane `nammun`). Shops and sources: nammun-signs.js, fronts drawn by yongmun-shops.js, buying by mangwon-eat.js.
import { LANES } from '../props-ext/market-lanes.js';
import { SHOPS, gateWords } from './nammun-signs.js';
import { GOODS, SHEETS, draw, lin, signs } from './yongmun-shops.js';
import { counter, sold } from './yongmun.js';
import { goodsMaterial } from './kit/sheets.js';
import { maker } from './kit/build.js';
import { boards } from './kit/signs.js';
import { shopRow } from './kit/row.js';
import { WALLS } from './walls.js';
import { merchants } from './merchants.js';
import { buying, standing } from './keepers.js';
import { holdFloor, strip } from './floor.js';
import { table } from './mangwon-eat.js';
import { nightOf } from '../visit/market-table.js';
const { sin, cos, PI, atan2, hypot, floor } = Math;
export const LINE = LANES.find(l => l.id === 'nammun').line, HOURS = [8, 21]; // hours: estimate (추정)
export const isOpen = h => h >= HOURS[0] && h < HOURS[1];
export const TILES = [...new Set(LINE.map(([x, z]) => floor(x / 500) + ',' + floor(z / 500)))].map(k => k.split(',').map(Number));
export const lane = shut => ({ id: 'nammun', line: LINE, half: 4.2, aisle: 1.45, depth: 1, out: .9, far: 4.6, along: 1, hold: false, walls: WALLS.nammun, goods: GOODS, draw, signs, fascia: { y: 2.7, h: .78 }, fronts: SHOPS.map(([side, a, b, sells, sign], i) => [side, a, b, 'k', { ...sign, no: i }, sells, { shut: shut && sells !== 'shut' ? 1 : 0 }]) });
export const taken = strip(LINE, 5, 4.9);
/** The gates: [middle, where they look, number]. Their boards hang 1.4 m before the roof */
export const GATES = [0, 1].map(e => { const [a, b] = e ? [LINE.at(-1), LINE.at(-2)] : [LINE[0], LINE[1]], l = hypot(a[0] - b[0], a[1] - b[1]), ux = (a[0] - b[0]) / l, uz = (a[1] - b[1]) / l; return { x: a[0] + ux * 1.4, z: a[1] + uz * 1.4, yaw: atan2(ux, uz), no: e ? 1 : 6 }; });
const HALF = 3.7, LOW = 4.35, TOP = 5.75, RISE = .95, BLUE = lin('#1b3c9c'), TEAL = lin('#1f8f96'), GOLD = lin('#f2b52a'), mul = (c, k) => c.map(v => v * k);
export function gate(M, g, y) {
  const s = sin(g.yaw), c = cos(g.yaw), at = (r, u, f) => [g.x + c * r + s * f, y + u, g.z - s * r + c * f], n = 18, arc = i => { const t = i / n * 2 - 1; return [t * (HALF + .25), TOP + RISE * Math.sqrt(Math.max(0, 1 - t * t * .97))]; };
  for (const e of [-1, 1]) { const k = 12, R = .17, P = (q, u, r = R) => { const a = q / k * 2 * PI; return at(e * HALF + cos(a) * r, u, -sin(a) * r); }; for (let i = 0; i < k; i++) { M.face(P(i, 0), P(i + 1, 0), P(i + 1, LOW + .2), P(i, LOW + .2), { col: mul(TEAL, .9 + .2 * ((i % 3) / 2)) }); M.face(P(i, 0, .26), P(i + 1, 0, .26), P(i + 1, .5, .26), P(i, .5, .26), { col: lin('#8f9290') }); M.face(P(i, .5, .26), P(i + 1, .5, .26), P(i + 1, .56, .17), P(i, .56, .17), { col: lin('#8f9290') }); } }
  for (const f of [.2, -.2]) for (let i = 0; i < n; i++) { const [a, u] = arc(i), [b, v] = arc(i + 1), q = [at(a, LOW, f), at(b, LOW, f), at(b, v, f), at(a, u, f)]; M.face(...(f > 0 ? q : [q[1], q[0], q[3], q[2]]), { col: BLUE, lit: .25 }); }
  for (let i = 0; i < n; i++) { const [a, u] = arc(i), [b, v] = arc(i + 1); M.face(at(a, u, .22), at(b, v, .22), at(b, v, -.22), at(a, u, -.22), { col: TEAL }); } M.face(at(-HALF - .25, LOW, -.2), at(HALF + .25, LOW, -.2), at(HALF + .25, LOW, .2), at(-HALF - .25, LOW, .2), { col: mul(BLUE, .5) });
  for (const e of [-1, 1]) { const a = e * (HALF + .25), q = [at(a, LOW, .2), at(a, LOW, -.2), at(a, TOP + .2, -.2), at(a, TOP + .2, .2)]; M.face(...(e > 0 ? q : [q[1], q[0], q[3], q[2]]), { col: TEAL }); }
  const star = (r, u, R, f, lit) => { const P = k => { const a = PI / 2 + k * PI / 5, d = k % 2 ? R * .5 : R; return at(r + cos(a) * d, u + sin(a) * d, f); }, C = at(r, u, f + R * .16); for (let k = 0; k < 10; k++) M.face(P(k), P(k + 1), C, C, { col: mul(GOLD, k % 2 ? 1 : .82), lit }); };
  star(0, TOP + RISE + .12, .62, .24, .6); for (const [r, u, R] of [[-3, 5.5, .12], [-2.5, 5.95, .09], [-1.7, 6.2, .13], [1.6, 6.15, .1], [2.5, 5.9, .13], [3.2, 5.45, .09], [-3.3, 4.75, .09], [3.35, 4.95, .1], [1.1, 5.75, .07], [-.9, 5.8, .08]]) star(r, u, R, .215, .6);
  M.box(...at(0, 3.45, .05), g.yaw, 4.3, .84, .16, lin('#25282b'));
}
/** The words on a gate, outside and in */
export function gateBoards(g, y) {
  const s = sin(g.yaw), c = cos(g.yaw), put = (r, u, f, w, h, parts, back) => ({ x: g.x + c * r + s * f, y: y + u, z: g.z - s * r + c * f, yaw: g.yaw + (back ? PI : 0), w, h, text: '', parts });
  return gateWords(g.no).map(([r, u, f, w, h, parts, back]) => put(r, u, f, w, h, parts, back));
}

export function create(K) {
  const G = K.G, men = merchants(K, { prefix: 'nammun', most: 16 }), stalls = [], eat = table(K, stalls, a => men.by(a.q.id)); let dead = false, wares = null, mesh = null, words = null, row = null, free = null, busy = false, slow = 0, level = null, shut = !isOpen(K.hour()), solids = [];
  const y = (x, z) => { const h = K.ground(x, z); return Number.isFinite(h) ? h : G().heightAt(x, z); }, marks = () => [...LINE, ...GATES.map(g => [g.x, g.z])].map(([x, z]) => y(x, z)), there = () => TILES.every(t => G().streamer?.isChunkLoaded?.(...t) !== false), coll = () => G().streamer?.collider;
  const drop = () => { if (solids.length) coll()?.removeExtra?.(solids); solids = []; words?.dispose(); mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = words = null; };
  async function make() {
    if (busy) return; busy = true;
    try {
      wares ||= goodsMaterial(K, SHEETS); await wares.ready; if (dead) return; const now = marks(), O = { x: LINE[3][0], y: y(...LINE[3]), z: LINE[3][1] }, M = maker(O, SHEETS), B = []; drop();
      for (const g of GATES) { const h = y(g.x, g.z); gate(M, g, h); B.push(...gateBoards(g, h)); for (const e of [-1, 1]) { const x = g.x + cos(g.yaw) * HALF * e, z = g.z - sin(g.yaw) * HALF * e; solids.push({ pts: [[-.2, -.2], [.2, -.2], [.2, .2], [-.2, .2]].map(([a, b]) => [x + a, z + b]), top: h + LOW }); } }
      mesh = M.mesh(K.THREE, wares); mesh.name = 'market-nammun-gates'; K.scene.add(mesh); words = boards(K, B); coll()?.addExtra?.(solids); free ||= holdFloor(K.scene, taken);
      row?.dispose(); row = shopRow(K, { lanes: [lane(shut)], sheets: SHEETS, goods: GOODS }); const open = row.shops.filter(s => s.trade !== 'shut'); men.set([...standing(open), ...buying(open)]);
      if (!eat.meal) stalls.splice(0, stalls.length, ...row.shops.filter(s => !s.shut && s.sign?.name && sold(s)).map(counter)); level = now;
    } finally { busy = false; }
  }
  const go = () => make().catch(e => console.warn('[nammun]', e));
  return {
    get on() { return !!row; }, get row() { return row; }, get mesh() { return mesh; }, men, stalls, eat, near(x, z, out) { eat.near(x, z, out, () => !shut); },
    step(dt) {
      if (dead) return; eat.step(dt); row?.step(dt, shut ? .05 : .8 + nightOf() * .6); men.step(dt, !!row && !shut); if ((slow -= dt) > 0) return; slow = .5; if (!there() || busy) return;
      const s = !isOpen(K.hour()); if (!level || s !== shut || marks().some((v, i) => Math.abs(v - level[i]) > .015)) { shut = s; go(); } // the ground settles once the paving has arrived
    },
    dispose() { dead = true; eat.dispose(); men.clear(); free?.(); row?.dispose(); drop(); wares?.release(); },
  };
}
