// Yeongcheon Market (영천시장), Seodaemun-gu: the lane under its cream and amber roof with both gates, the shops with their own signs, the twisted doughnuts and the
// snack counter. The roof belongs to props-ext/market-lanes.js. Numbers and sources: yeongcheon-plan.js.
import * as Y from './yeongcheon-plan.js';
import { sheet, paint, builder } from './yeongcheon-mesh.js';
import { street } from './yeongcheon-street.js';
import { mouths } from './yeongcheon-mouth.js';
import { goodsMaterial } from './kit/sheets.js';
import { shopRow } from './kit/row.js';
import { CLOTH, SHOPS as LIST } from './yeongcheon-signs.js';
import { GOODS, SHEETS, draw, signs } from './yeongcheon-shops.js';
import { people, play } from './yeongcheon-play.js';
import { merchants } from './merchants.js';
import { holdFloor } from './floor.js';
import { crowd, nightOf, solids, underRoof } from '../visit/market-table.js';

const rest = () => new Promise(r => setTimeout(r, 4));
export function create(K) {
  const G = K.G, U = { lit: { value: .5 } }, men = merchants(K, { prefix: 'yeongcheon', most: 16 }), folk = crowd(), roof = underRoof(K.scene, Y.LINE); let dead = false, mesh = null, mat = null, built = '', fruit = null, wares = null, row = null, slow = 0, S = null, level = null, busy = false, act = null, all = null, unblock = null, free = null, open = Y.marketOpen(K.hour()), twist = Y.twistOpen(K.hour(), K.kst().getUTCDay()), near0 = 1e9;
  const y = (s, off) => { const p = Y.at(s, off), h = K.ground(p.x, p.z); return Number.isFinite(h) ? h : G().heightAt(p.x, p.z); };
  // the typefaces of the shop signs (data/sign-fonts) are fetched by the game itself: wait up to eight seconds for them
  async function fonts() { for (let k = 0; k < 40 && !dead; k++) { if ([...document.fonts].some(f => f.family.replaceAll('"', '') === 'sg9' && f.status === 'loaded')) return; await new Promise(r => setTimeout(r, 200)); } }
  // the paving of the lane arrives after the first build: look again at places along it and lay everything anew once it has moved
  const marks = () => { const out = []; for (let q = 4; q < Y.LONG + 8; q += 11) out.push(y(q, 0), y(q, q % 2 ? 2.4 : -2.4)); return out; };
  function stand() { act?.dispose(); unblock?.(); act = play(K, men, y); unblock = solids(act.solids()); free ||= holdFloor(K.scene, Y.taken); const P = people(y); all = P; sort(); }
  const sort = () => { if (!all) return; men.set([...all.men.filter(q => q.twist ? twist : open), ...(open && row ? row.shops.filter(q => !q.shut).map(q => ({ id: 'r' + q.side + Math.round(q.at), x: q.place[0], y: q.place[1], z: q.place[2], yaw: q.yaw, trade: q.who })) : [])]); folk.set([...all.guests.filter(q => q.twist ? twist : open), ...(open && row ? row.shops.filter(q => !q.shut && q.h % 5 < 3).map(buyer) : [])]); };
  // three shops in five have somebody before the tables (estimate). Who they are comes from the shop, so every player sees the same people
  const buyer = q => { const a = (q.h % 11 / 11 - .5) * (q.w - 1), f = 1.55 + q.h % 4 * .06, x = q.x + q.ux * a + q.fx * f, z = q.z + q.uz * a + q.fz * f; return { id: 'yeongcheon-b' + q.side + Math.round(q.at), x, y: y(q.at, 1.5 * q.side), z, yaw: q.yaw + Math.PI + (q.h % 7 - 3) * .09, age: 24 + q.h % 52, sex: q.h & 32 ? '남자' : '여자', turn: 1 }; };
  // both sides of the lane. After closing time every shutter is down
  function shops() { row?.dispose(); row = shopRow(K, { ...Y.ROW, sheets: SHEETS, goods: GOODS, draw, signs: (s, put) => [...signs(s, put), ...(s.sign === LIST[0] ? Y.across(CLOTH, y) : [])], fronts: LIST.map(q => [q.side, q.from, q.to, 'lit', q, q.sells, { shut: !open || q.sells === 'shut' }]) }); sort(); }
  async function build() {
    if (busy) return; busy = true;
    try {
      await fonts(); if (dead) return; const now = marks(); built = open + '/' + twist; S ||= sheet(K); const T = builder(K, S), month = K.kst().getUTCMonth();
      const warm = month > 4 && month < 9; await street(T, S, y, { shut: { twist: !twist, snack: !open }, pause: rest }); if (dead) return; wares ||= goodsMaterial(K, SHEETS); await wares.ready; if (dead) return; api.stats = { size: T.size, sheet: S.used };
      mat ||= paint(K, S.texture(), U); const old = mesh; mesh = K.show(T.finish('market-yeongcheon', mat)); mesh.userData.market = api; level = now; if (old) { old.removeFromParent(); old.geometry.dispose(); } if (fruit) { fruit.removeFromParent(); fruit.geometry.dispose(); } fruit = K.show(mouths(K.THREE, wares, y, warm)); fruit.visible = open; shops();
      if (!act?.state.job && !act?.state.seat) stand();
    } finally { busy = false; }
  }
  const go = () => build().catch(e => console.warn('[yeongcheon]', e));
  const api = {
    // The scene waits for sign fonts. Keep the arrival action until its stall is ready.
    get on() { return !!act; },
    get mesh() { return mesh; }, get play() { return act; }, men, folk,
    near(x, z, out) { if (!dead && act && near0 < 40) act.near(x, z, out, open, twist); },
    step(dt) {
      if (dead) return; act?.step(dt); row?.step(dt, open ? 1 + nightOf() * .6 : .05); men.step(dt, open || twist); if ((slow -= dt) > 0) return; slow = .5; roof.step();
      const h = K.hour(), P = G().st.pos, w = Y.where(P.x, P.z), o = Y.marketOpen(h), t = Y.twistOpen(h, K.kst().getUTCDay()); near0 = w.d; if (o !== open || t !== twist) { open = o; twist = t; sort(); }
      folk.step((open || twist) && near0 < 45); U.lit.value = open ? .75 + .35 * nightOf() : .02;
      // shutters go up and down with the hours
      if (level && !busy && (built !== open + '/' + twist || marks().some((q, i) => Math.abs(q - level[i]) > .012))) go();
    },
    dispose() { dead = true; act?.dispose(); unblock?.(); free?.(); men.clear(); folk.clear(); roof.clear(); K.clear(); mat?.map?.dispose(); mat?.dispose(); row?.dispose(); wares?.release(); },
  };
  go(); return api;
}
