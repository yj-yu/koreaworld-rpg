// People on Jamsu Bridge now that no car comes: walkers alone and in pairs, a few runners, on the west half beside the bicycles
//   (../traffic-ext/cyclists.js rides the same deck), and the works board at the south end. What stands there: ../nature/jamsu.js.
// ESTIMATES: how many come by hour, month and weather, their pace, and the share of pairs and runners. They are drawn as guests of ../npc/npc.js.
import { AXIS, at, levelAt, laneOf, lightRows, SOUTH, SIGNS } from '../nature/jamsu.js';
const { hypot, abs, atan2, round, min, max } = Math;
const hs = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
export const FROM = 194, TO = 1100, MOST = 44, SEE = 150;
/** people on the whole bridge */
export function crowd(hour, month, wet) {
  const day = hour < 5 ? .08 : hour < 7 ? .35 : hour < 10 ? .6 : hour < 16 ? .75 : hour < 21 ? 1 : hour < 23 ? .55 : .2, season = month > 11 || month < 3 ? .6 : month === 7 || month === 8 ? .85 : 1;
  return round(MOST * day * season * (wet ? .25 : 1));
}
/** walker i at time t: { s metres along, l lane, dir, v, run }. They turn round at the ends, two of a pair keep side by side */
export function walker(i, t) {
  const pair = i % 5 === 1 ? i - 1 : i, run = pair % 5 === 3, v = run ? 2.15 : 1.05 + hs(pair, 1) * .4, L = TO - FROM, p = (hs(pair, 2) * 2 * L + v * t) % (2 * L), dir = p < L ? 1 : -1, s = FROM + (p < L ? p : 2 * L - p);
  const l = run ? -3.1 : (dir > 0 ? -3.7 : -5.6) + hs(pair, 3) * .5 + (pair !== i ? -.75 : 0); return { s, l: laneOf(s, l), dir, v, run };
}
export function create(ctx) {
  const [bx, bz] = at(SOUTH - .75, SIGNS[0].l), yawN = atan2(AXIS.ux, AXIS.uz), list = [], out = [], board = { kind: 'sight', x: bx, z: bz, r: 4.5, icon: '🚧', run: () => ctx.say('🚧 잠수교는 2026년 10월 26일부터 차가 다니지 않아요. 걷는 사람과 자전거는 서쪽 절반으로 지나가요. 2027년 하반기에 사람만 다니는 다리로 다시 열려요.') };
  let t = 0, ask = 0, want = 0, rows = null, lights = null;
  // the light tubes shine on the deck through the lamp map every material reads already: no lamp of its own, no draw
  const unlit = () => { if (lights?.get('jamsu') === rows) lights.delete('jamsu'); lights = null; };
  const lit = () => {
    const l = ctx.G().streetlights;
    if (lights && lights !== l?.areaFronts) unlit();
    if (l && !l.areaFronts?.has('jamsu')) { lights = l.areaFronts ||= new Map(); lights.set('jamsu', rows ||= lightRows()); }
  };
  const N = () => { const n = ctx.G().npc; return n?.guests ? n : null; };
  const free = n => !n.guestOnly && !ctx.G().home?.room && (!n.guests.length || n.guests === out);
  function stop() { unlit(); const n = N(); out.length = 0; if (n && n.guests === out) n.guests = []; }
  function tick(dt, P) {
    t += dt; ask -= dt; lit(); const n = N(); if (!n || !free(n)) return;
    if (ask <= 0) { ask = 1; const w = ctx.G().weather; want = ctx.low ? min(20, crowd(ctx.hour, ctx.month, w?.mode === 'rain' || w?.mode === 'snow')) : crowd(ctx.hour, ctx.month, w?.mode === 'rain' || w?.mode === 'snow'); }
    const me = (P.x - AXIS.x) * AXIS.ux + (P.z - AXIS.z) * AXIS.uz; let k = 0;
    for (let i = 0; i < want; i++) {
      const w = walker(i, t); if (abs(w.s - me) > SEE) continue; const q = list[i] ||= { id: 'jamsu/' + i, mode: 'walk', age: w.run ? 24 + i % 20 : 19 + (i * 13) % 55, sex: i * 7 % 3 ? '여자' : '남자', free: w.run };
      const [x, z] = at(w.s, w.l); q.x = x; q.z = z; q.y = levelAt(w.s); q.yaw = w.dir > 0 ? yawN : yawN + Math.PI; out[k++] = q;
    }
    out.length = k; if (k) { if (n.guests !== out) n.guests = out; } else if (n.guests === out) n.guests = [];
  }
  return { near(x, z, res) { const d = hypot(x - bx, z - bz); if (d < 4.5 && ctx.foot && ctx.P.y < 9) { board.d = d; board.label = ctx.tr('공사 안내판 읽기'); res.push(board); } }, tick, leave: stop, dispose: stop };
}
