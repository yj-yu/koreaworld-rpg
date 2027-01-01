// Yongmun Market (용문시장), Yongsan-gu: the open street with its awnings and the street under the roof of 2023, 107 shop fronts, merchants and customers, the floor, the lamps and the gate.
// The roof belongs to props-ext/market-lanes.js. Lines: yongmun-line.js, signs and sources: yongmun-signs.js, fronts: yongmun-shops.js, floor and gate: yongmun-street.js.
import { COVERED, OPEN, length, place } from './yongmun-line.js';
import { OPEN_SHOPS, ROOFED_SHOPS } from './yongmun-signs.js';
import { GOODS, SHEETS, draw, signs } from './yongmun-shops.js';
import { floorMesh, gateBoards, street } from './yongmun-street.js';
import { goodsMaterial } from './kit/sheets.js';
import { shopRow } from './kit/row.js';
import { WALLS } from './walls.js';
import { merchants } from './merchants.js';
import { buying, standing } from './keepers.js';
import { holdFloor, strip } from './floor.js';
import { table } from './mangwon-eat.js';
import { nightOf } from '../visit/market-table.js';

export const TILES = [[-4, 6]], SHUT = h => h < 8 || h >= 21; // hours: estimate (추정)
/** One row for kit/row.js. shut: all shutters are down */
export const lanes = (shut, y) => { const list = (L, o) => L.map(([side, from, to, sells, sign, more = {}], i) => [side, from, to, more.kind || 'k', { ...sign, no: i }, sells, { ...more, shut: shut && sells !== 'shut' ? 1 : 0 }]), both = { depth: 1.25, along: 1, hold: false, goods: GOODS, draw, signs: (s, put) => [...signs(s, put), ...(y && s.sign.gate ? gateBoards(y) : [])] }; // the words on the gate hang with those of its first shop

  return [{ ...both, id: 'yongmun-open', line: OPEN, half: 8.4, aisle: 2.1, out: 1.25, far: 1.6, walls: WALLS['yongmun-open'], fronts: list(OPEN_SHOPS), fascia: { y: 3.1, h: .8 } }, { ...both, id: 'yongmun', line: COVERED, half: 3.1, aisle: 1.35, depth: 1, out: .85, walls: WALLS.yongmun, fronts: list(ROOFED_SHOPS), fascia: { y: 2.7, h: .66 } }]; };
/** Ground the market has filled itself: nothing of the map stands there */
export const taken = (tests => (x, z, h) => tests.some(t => t(x, z, h)))([strip(OPEN, 6.2, 4.9), strip(COVERED, 4.9, 4.9), strip([[-1569.6, 3371.6], [-1546, 3398.4]], 2.4, 4.9)]);

/** What the counters sell, in the words of mangwon-eat.js: snacks eaten standing there, groceries for the bag. Prices: estimate (추정) */
export const SELLS = { snack: 'bunsik', veg: 'greens', fish: 'fish', meat: 'meat', dried: 'dried', banchan: 'banchan', fruit: 'fruit', shoes: 'shoes', clothes: 'clothes' };
export const sold = s => s.sign?.eat || SELLS[s.trade];
/** A shop of the row as mangwon-eat.js knows shops: at(r, f) is r metres along the counter, and a buyer (f = 1.95) stands .45 m before it */
export const counter = s => ({ q: { id: s.id, trade: sold(s), name: s.sign.name, h: s.h, w: s.w, hours: [8, 21] }, P: { y: s.y, yaw: s.yaw, at: (r, f) => { const d = f - 1.5 + s.out; return [s.x + s.ux * r + s.fx * d, s.z + s.uz * r + s.fz * d]; } } });

export function create(K) {
  const G = K.G, men = merchants(K, { prefix: 'yongmun', most: 16 }); const stalls = [], eat = table(K, stalls, a => men.by(a.q.id)); let dead = false, wares = null, mesh = null, floor = null, row = null, free = null, busy = false, slow = 0, level = null, shut = SHUT(K.hour());
  const y = (L, s, off) => { const p = place(L, s, off), h = K.ground(p.x, p.z); return Number.isFinite(h) ? h : G().heightAt(p.x, p.z); }, marks = () => { const out = []; for (let s = 5; s < 175; s += 12) out.push(y(OPEN, s, s % 2 ? 2 : -2)); for (let s = 5; s < length(COVERED); s += 12) out.push(y(COVERED, s, 0)); return out; };
  const pause = () => new Promise(r => setTimeout(r, 4)), there = () => TILES.every(t => G().streamer?.isChunkLoaded?.(...t) !== false);
  // the typefaces of the signs are fetched by the game itself: wait up to eight seconds for them
  const fonts = async () => { for (let k = 0; k < 40 && !dead; k++) { if ([...document.fonts].some(f => f.family.replaceAll('"', '') === 'sg9' && f.status === 'loaded')) return; await new Promise(r => setTimeout(r, 200)); } };
  function people() { const q = standing(row.shops.filter(s => s.trade !== 'shut' || s.more.stall)), line = row.shops.find(s => s.more.queue), wait = !line || line.shut ? [] : [0, 1, 2, 3].map(i => ({ id: 'q' + i, x: line.x + line.ux * (-1.6 + i * .95) + line.fx * (line.out + .5 + (i % 2) * .25), y: line.y, z: line.z + line.uz * (-1.6 + i * .95) + line.fz * (line.out + .5 + (i % 2) * .25), yaw: line.yaw + Math.PI + (i - 1.5) * .14, trade: 'goods', duty: null, work: [null], age: [67, 58, 72, 34][i] })); men.set([...q, ...buying(row.shops.filter(s => s.trade !== 'shut' && !s.more.queue)).map((p, i) => ({ ...p, work: [null, null, 'shelve'], age: 46 + (i * 17) % 34 })), ...wait]); } // most customers are elderly
  const drop = () => { floor?.removeFromParent(); floor?.geometry.dispose(); floor?.material.map.dispose(); floor?.material.dispose(); floor = null; };
  async function build() {
    if (busy) return; busy = true;
    try {
      await fonts(); wares ||= goodsMaterial(K, SHEETS); await wares.ready; if (dead) return; const now = marks(), M = await street(y, pause), F = await floorMesh(K.THREE, y, pause); if (dead) { F.geometry.dispose(); F.material.map.dispose(); F.material.dispose(); return; } drop(); floor = F; K.scene.add(F); const old = mesh; mesh = K.show ? K.show(M.mesh(K.THREE, wares)) : M.mesh(K.THREE, wares); if (!mesh.parent) K.scene.add(mesh); mesh.name = 'market-yongmun'; if (old) { old.removeFromParent(); old.geometry.dispose(); }
      free ||= holdFloor(K.scene, taken); row?.dispose(); row = shopRow(K, { lanes: lanes(shut, y), sheets: SHEETS, goods: GOODS }); people(); if (!eat.meal) stalls.splice(0, stalls.length, ...row.shops.filter(s => !s.shut && s.sign?.name && sold(s)).map(counter)); level = now;
    } finally { busy = false; }
  }
  const go = () => build().catch(e => console.warn('[yongmun]', e)), api = {
    get on() { return !!row; }, get row() { return row; }, get mesh() { return mesh; }, men, stalls, eat, near(x, z, out) { eat.near(x, z, out, () => !shut); },
    step(dt) {
      if (dead) return; eat.step(dt); row?.step(dt, shut ? .05 : .8 + nightOf() * .6); men.step(dt, !!row && !shut); if ((slow -= dt) > 0) return; slow = .5; if (!there() || busy) return;
      const s = SHUT(K.hour()), q = level && marks(); if (!level || s !== shut || q.some((v, i) => Math.abs(v - level[i]) > .015)) { shut = s; go(); } // the ground settles once the paving has arrived
    },
    dispose() { dead = true; eat.dispose(); men.clear(); free?.(); row?.dispose(); drop(); mesh?.removeFromParent(); mesh?.geometry.dispose(); wares?.release(); },
  };
  return api;
}
