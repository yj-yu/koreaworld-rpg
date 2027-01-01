// Inheon Market (인헌시장), Gwanak-gu: the open lane with its striped awnings, 53 shop fronts with their goods, merchants and customers, paving, poles and the board at the north mouth.
// Line: inheon-line.js, shops, boards and sources: inheon-signs.js, fronts: inheon-shops.js, floor and the rest: inheon-street.js.
import { CROSS, LINE, along, length, place } from './inheon-line.js';
import { SHOPS } from './inheon-signs.js';
import { GOODS, SHEETS, draw, signs } from './inheon-shops.js';
import { floorMesh, street, streetBoards } from './inheon-street.js';
import { counter, sold } from './yongmun.js';
import { goodsMaterial } from './kit/sheets.js';
import { shopRow } from './kit/row.js';
import { WALLS } from './walls.js';
import { merchants } from './merchants.js';
import { buying, standing } from './keepers.js';
import { holdFloor, strip } from './floor.js';
import { table } from './mangwon-eat.js';
import { nightOf } from '../visit/market-table.js';

export const TILES = [[-3, 20]], SHUT = h => h < 8 || h >= 21; // hours: estimate (추정)
/** One row for kit/row.js. shut: all shutters are down. y: height of the ground, for the words on the board of the market */
export const lanes = (shut, y) => { const no = { 1: 0, [-1]: 0 }, fronts = SHOPS.map(([side, from, to, house, sells, sign, more = {}], i) => [side, along(from), along(to), house, { ...sign, no: ++no[side] }, sells, { ...more, first: i === 0, shut: shut && sells !== 'shut' ? 1 : 0 }]);
  return [{ id: 'inheon', line: LINE, half: 3.9, aisle: 1.75, depth: 1.25, out: 1.15, far: 1.9, along: 1, hold: false, walls: WALLS.inheon, goods: GOODS, draw, signs: (s, put) => [...signs(s, put), ...(y && s.more.first ? streetBoards(y) : [])], fronts, fascia: { y: 2.5, h: .58 } }]; };
/** Ground the market has filled itself: nothing of the map stands there. The street that crosses it stays as it is */
export const taken = (test => (x, z, h) => (z < CROSS[0] + .4 || z > CROSS[1] - .4) && test(x, z, h))(strip(LINE, 5.4, 5));

export function create(K) {
  const G = K.G, men = merchants(K, { prefix: 'inheon', most: 16 }), stalls = [], eat = table(K, stalls, a => men.by(a.q.id)); let dead = false, wares = null, mesh = null, floor = null, row = null, free = null, busy = false, slow = 0, level = null, shut = SHUT(K.hour());
  const y = (s, off) => { const p = place(LINE, s, off), h = K.ground(p.x, p.z); return Number.isFinite(h) ? h : G().heightAt(p.x, p.z); }, marks = () => { const out = []; for (let s = 5; s < length(LINE); s += 12) out.push(y(s, s % 2 ? 2 : -2)); return out; };
  const pause = () => new Promise(r => setTimeout(r, 4)), there = () => TILES.every(t => G().streamer?.isChunkLoaded?.(...t) !== false);
  // the typefaces of the signs are fetched by the game itself: wait up to eight seconds for them
  const fonts = async () => { for (let k = 0; k < 40 && !dead; k++) { if ([...document.fonts].some(f => f.family.replaceAll('"', '') === 'sg9' && f.status === 'loaded')) return; await new Promise(r => setTimeout(r, 200)); } };
  const people = () => men.set([...standing(row.shops.filter(s => s.trade !== 'shut')), ...buying(row.shops.filter(s => s.trade !== 'shut')).map((p, i) => ({ ...p, work: [null, null, 'shelve'], age: 44 + (i * 17) % 34 }))]); // most customers are elderly
  const drop = () => { floor?.removeFromParent(); floor?.geometry.dispose(); floor?.material.map.dispose(); floor?.material.dispose(); floor = null; };
  async function build() {
    if (busy) return; busy = true;
    try {
      await fonts(); wares ||= goodsMaterial(K, SHEETS); await wares.ready; if (dead) return; const now = marks(), M = await street(y, pause), F = await floorMesh(K.THREE, y, pause); if (dead) { F.geometry.dispose(); F.material.map.dispose(); F.material.dispose(); return; }
      drop(); floor = F; K.scene.add(F); const old = mesh; mesh = K.show ? K.show(M.mesh(K.THREE, wares)) : M.mesh(K.THREE, wares); if (!mesh.parent) K.scene.add(mesh); mesh.name = 'market-inheon'; if (old) { old.removeFromParent(); old.geometry.dispose(); }
      free ||= holdFloor(K.scene, taken); row?.dispose(); row = shopRow(K, { lanes: lanes(shut, y), sheets: SHEETS, goods: GOODS }); people(); if (!eat.meal) stalls.splice(0, stalls.length, ...row.shops.filter(s => !s.shut && s.sign?.name && sold(s)).map(counter)); level = now;
    } finally { busy = false; }
  }
  const go = () => build().catch(e => console.warn('[inheon]', e));
  return {
    get on() { return !!row; }, get row() { return row; }, get mesh() { return mesh; }, men, stalls, eat, near(x, z, out) { eat.near(x, z, out, () => !shut); },
    step(dt) {
      if (dead) return; eat.step(dt); row?.step(dt, shut ? .05 : .8 + nightOf() * .6); men.step(dt, !!row && !shut); if ((slow -= dt) > 0) return; slow = .5; if (!there() || busy) return;
      const s = SHUT(K.hour()), q = level && marks(); if (!level || s !== shut || q.some((v, i) => Math.abs(v - level[i]) > .015)) { shut = s; go(); } // the ground settles once the paving has arrived
    },
    dispose() { dead = true; eat.dispose(); men.clear(); free?.(); row?.dispose(); drop(); mesh?.removeFromParent(); mesh?.geometry.dispose(); wares?.release(); },
  };
}
