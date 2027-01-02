// Doksan Usijang (독산동 우시장), Geumcheon-gu: the meat market round 유창상가, 명선상가, 현대,협동상가 and 범안로21길, and the market support centre 그린푸줏간.
//   Signs, shops and sources: usijang-signs.js. Everything that stands there: usijang-build.js. Loaded on approach (list.js), given back on leaving.
import { ARMS, SIGNS } from './usijang-signs.js';
import { SHEETS, build, meshOf } from './usijang-build.js';
import { goodsMaterial } from './kit/sheets.js';
import { boards } from './kit/signs.js';
import { merchants } from './merchants.js';
import { holdFloor } from './floor.js';
import { table } from './mangwon-eat.js';
import { WALLS } from './usijang-signs.js';
import { nightOf } from '../visit/market-table.js';
const { sin, cos, PI, abs } = Math;
export const HOURS = [9, 18], TILES = [[-15, 22], [-15, 21]];
/** Open from 9 to 18, closed on Sundays (day 0) */
export const isOpen = (h, day) => day !== 0 && h >= HOURS[0] && h < HOURS[1];
/** Ground this market has filled: nothing of the map stands before its fronts, as high as they reach */
export const taken = (() => { const W = Object.entries(WALLS).map(([k, w]) => [w, sin(w.yaw), cos(w.yaw), k === 'yuchang' ? 42 : k === 'uil' ? 8 : k.startsWith('green') ? 28 : 5.2, k.startsWith('green') ? 2.6 : 3]);
  return (x, z, h = 0) => { if (x < -7310 || x > -7105 || z < 10985 || z > 11092) return false; if (h < 3 && (x > -7230 && x < -7172.4 && z > 11078 && z < 11087)) return true;
    return W.some(([w, s, c, top, out]) => { if (h > top) return false; const dx = x - w.x, dz = z - w.z, f = dx * s + dz * c; return f > -1.2 && f < out && abs(dx * c - dz * s) < w.w / 2 + .6; }); }; })();
/** A stall as mangwon-eat.js knows shops: a buyer stands .45 m before the counter */
export const counter = ([G, c, out, id, o, w]) => ({ q: { id, trade: 'meat', name: o.name, h: 0, w, hours: HOURS }, P: { y: G.y, yaw: G.yaw, at: (r, f) => { const p = G.at(c + r, 0, f - 1.5 + out); return [p[0], p[2]]; } } });

export function create(K) {
  const G = K.G, men = merchants(K, { prefix: 'usijang', most: 14 }), stalls = [], eat = table(K, stalls, a => men.by(a.q.id)); let dead = false, wares = null, mesh = null, words = null, free = null, made = null, busy = false, slow = 0, level = null, lit = null;
  const y = (x, z) => { const h = K.ground(x, z); return Number.isFinite(h) ? h : G().heightAt(x, z); }, marks = () => Object.values(WALLS).map(w => y(w.x + sin(w.yaw) * 1.6, w.z + cos(w.yaw) * 1.6));
  const coll = () => G().streamer?.collider, open = () => isOpen(K.hour(), K.kst().getUTCDay()), there = () => TILES.every(t => G().streamer?.isChunkLoaded?.(...t) !== false);
  const drop = () => { if (made) coll()?.removeExtra?.(made.solids); words?.dispose(); mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = words = made = null; };
  const light = v => { const l = G().streetlights; if (!l || !made || v === lit) return; lit = v; if (v) (l.areaFronts ||= new Map()).set('market-usijang', made.lamps); else l.areaFronts?.delete('market-usijang'); };
  function people() {
    const out = made.people.map(([F, r, f, id]) => { const p = F.at(r, 0, f); return { id, x: p[0], y: F.y, z: p[2], yaw: F.yaw, trade: 'meat' }; });
    made.stalls.forEach(([F, r, o, id], i) => { if (i % 3 !== 1) return; const p = F.at(r + .5, 0, o + .5); out.push({ id: id + '-b', x: p[0], y: F.y, z: p[2], yaw: F.yaw + PI + .2, trade: 'goods', duty: null, work: [null], age: 41 + (i * 13) % 33, col: [0x3a4050, 0x6a3b48, 0x55604a, 0x7a7468][i % 4] }); }); men.set(out);
  }
  async function make() {
    if (busy) return; busy = true;
    try {
      wares ||= goodsMaterial(K, SHEETS); await wares.ready; if (dead) return; const now = marks(), B = build(y), m = meshOf(K.THREE, B, wares, y); light(false); drop(); made = B; mesh = m; K.scene.add(m); coll()?.addExtra?.(B.solids); free ||= holdFloor(K.scene, taken);
      const at = ([w, r, u, f, W, h, parts]) => { const F = B.F[w], p = F.at(r, u, f); return { x: p[0], y: p[1], z: p[2], yaw: F.yaw, w: W, h, text: '', parts }; }, arm = ([w, r, u, W, h, parts]) => [1, -1].map(s => { const F = B.F[w], p = F.at(r, u, .3 + W / 2); return { x: p[0], y: p[1], z: p[2], yaw: F.yaw + s * PI / 2, w: W, h, text: '', parts }; });
      words = boards(K, [...SIGNS.map(at), ...ARMS.flatMap(arm), ...B.boards]); people(); if (!eat.meal) stalls.splice(0, stalls.length, ...B.stalls.filter(s => s[4].buy).map(counter)); level = now;
    } finally { busy = false; }
  }
  const go = () => make().catch(e => console.warn('[usijang]', e));
  return {
    get on() { return !!mesh; }, get mesh() { return mesh; }, get made() { return made; }, men, stalls, eat, near(x, z, out) { eat.near(x, z, out, open); },
    step(dt) {
      if (dead) return; const o = open(); eat.step(dt); men.step(dt, !!mesh && o); if ((slow -= dt) > 0) return; slow = .5; if (!there() || busy) return;
      const n = nightOf(); if (wares?.userData.shop) wares.userData.shop.value = o ? .8 + n * .7 : .08; light(n > .3);
      if (!level || marks().some((v, i) => abs(v - level[i]) > .02)) go(); // the ground settles once the tiles have arrived
    },
    dispose() { dead = true; eat.dispose(); men.clear(); free?.(); light(false); drop(); wares?.release(); },
  };
}
