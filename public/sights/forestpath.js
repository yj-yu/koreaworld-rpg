// People of the Gyeongui Line Forest Park (경의선숲길) in Sinsu, Daeheung and Yeomni: they walk through it alone and in pairs, sit on the benches, and the player can sit
//   down beside them or read the map board. The park itself stands in public/nature/forestpath.js.
// Everybody follows the clock all devices share, so the players of a channel see the same people in the same places. They are guests of ../npc/npc.js: no draw of their own.
//   In front of the shops round it the keepers put their goods out and customers look at them, 8 to 21 h (forestpath-shops.js, ../markets/merchants.js).
//   ESTIMATES: how many come by hour, month and weather, their pace, how long they sit.
import { onFoot, takeSeat } from './outdoor.js';
import { merchants } from '../markets/merchants.js';
import { FRONT } from './forestpath-shops.js';
import { BENCHES, PATHS, THINGS, at, spot } from '../nature/forestpath-plan.js';
const { hypot, atan2, sin, cos, min, max, round, floor, PI } = Math;
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
const hs = (a, b) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
export const MOST = 44, SEE = 110, DRAWN = 14, SPELL = 900;
/** share of the people of a busy hour, 0 to 1 */
export const share = (h, month, wet) => (h < 5 ? .03 : h < 7 ? .3 : h < 9 ? .7 : h < 11.5 ? .6 : h < 14 ? 1 : h < 17 ? .75 : h < 21.5 ? .95 : h < 23.5 ? .4 : .1) * (month > 11 || month < 3 ? .6 : 1) * (wet ? .2 : 1);
/** walker i at second s of the shared clock: { t, o, dir } on the walk PATHS[path]. The second of a pair keeps beside the first */
export function walker(i, s) {
  const pair = i % 5 === 1, p = pair ? i - 1 : i, total = PATHS.reduce((a, q) => a + q.b - q.a, 0); let u = hs(p, 9) * total, path = 0; while (u > PATHS[path].b - PATHS[path].a) u -= PATHS[path].b - PATHS[path].a, path++;
  const q = PATHS[path], L = q.b - q.a - 2, v = 1.02 + hs(p, 1) * .4, d = ((hs(p, 2) * 2 * L + s * v) % (2 * L) + 2 * L) % (2 * L), dir = d < L ? 1 : -1, t = q.a + 1 + (d < L ? d : 2 * L - d);
  return { path, t, dir, o: at(q.o, t) + dir * (q.w * .22 + (pair ? .62 : 0) - (i % 5 === 0 ? .1 : 0)) };
}
/** who sits on a bench in this quarter of an hour: 0, 1 or 2 people */
export const sitting = (i, slot, k) => { const r = hs(i * 3 + 1, slot % 9973); return r < k * .22 ? 2 : r < k * .6 ? 1 : 0; };
export const SEATS = BENCHES.map(([t, o, way, kind], i) => { const [x, z, yaw] = spot(t, o), f = yaw + (way > 0 ? 0 : PI); return { i, t, o, kind, x, z, yaw: f, h: kind === 'back' ? .5 : .48 }; });
const BOARDS = THINGS.filter(q => q[0] === 'board').map(([, t, o]) => { const [x, z] = spot(t, o - .8); return [x, z]; });

export function create(ctx) {
  const { G, say } = ctx, out = [], list = new Map(); let act = null, ask = 0, k = 0, slot = 0, floors = 0;
  const men = merchants({ place: { id: 'forestpath' }, L: ctx.L || (t => t) }, { most: 6 });
  men.set(FRONT.map(([x, z, yaw, trade], i) => ({ id: i, x, z, y: G().heightAt(x, z), yaw, trade: trade || 'goods', work: trade ? ['shelve', 'shelve', null, 'till'] : [null], ...(trade ? null : { duty: null, age: 22 + floor(hs(i, 5) * 50), sex: hs(i, 6) < .58 ? '여자' : '남자' }) })));
  function shops(dt, P) {
    if ((floors -= dt) <= 0) { floors = 2; const c = G().streamer?.collider; for (const q of men.list) if (hypot(q.x - P.x, q.z - P.z) < 50) { const y = c?.sidewalkAt?.(q.x, q.z); q.floor = y > -1e8 ? y : G().heightAt(q.x, q.z); }
      // a customer stays a quarter of an hour, more of them come at noon and in the evening
      const n = floor(Date.now() / 1e3 / SPELL), busy = ctx.hour > 11 && ctx.hour < 14 || ctx.hour > 17 && ctx.hour < 20 ? .75 : .45; men.list.forEach((q, i) => { if (!FRONT[i][3]) q.away = hs(i, n % 9973) > busy; }); }
    men.step(dt, ctx.hour >= 8 && ctx.hour < 21 && !G().home?.room);
  }
  const beside = (s, u) => [s.x + cos(s.yaw) * u + sin(s.yaw) * .04, s.z - sin(s.yaw) * u + cos(s.yaw) * .04];
  const npc = () => { const n = G().npc; return n?.guests ? n : null; };
  function empty() { const n = npc(); out.length = 0; if (n && n.guests === out) n.guests = []; }
  const person = id => { let q = list.get(id); if (!q) { const n = [...id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7); list.set(id, q = { id: 'forestpath/' + id, age: 19 + floor(hs(n % 991, 3) * 58), sex: hs(n % 991, 4) < .52 ? '여자' : '남자' }); } return q; };
  function people(dt, P) {
    const n = npc(); if (!n || n.guestOnly || G().home?.room || n.guests.length && n.guests !== out) return;
    if ((ask -= dt) <= 0) { ask = 1; const w = G().weather?.mode; k = share(ctx.hour, ctx.month, w === 'rain' || w === 'snow'); slot = floor(Date.now() / 1e3 / SPELL); }
    const now = Date.now() / 1e3 % 864e3, here = [], put = (id, x, z, more) => { const d = hypot(x - P.x, z - P.z); if (d < SEE) here.push([d, id, x, z, more]); };
    for (let i = 0, m = round(MOST * k); i < m; i++) { const w = walker(i, now), [x, z, yaw] = spot(w.t, w.o); put('w' + i, x, z, { mode: 'walk', yaw: atan2(cos(yaw) * w.dir, -sin(yaw) * w.dir) }); }
    for (const s of SEATS) { const c = sitting(s.i, slot, k); for (let j = 0; j < c; j++) { if (act?.seat === s && act.side === j) continue; const [x, z] = beside(s, c === 1 ? (s.i % 2 ? .4 : -.4) : j ? .42 : -.42); put('b' + s.i + '.' + j + '.' + slot % 97, x, z, { mode: 'sit', yaw: s.yaw, seatHeight: s.h }); } }
    here.sort((a, b) => a[0] - b[0]); out.length = min(DRAWN, here.length);
    for (let i = 0; i < out.length; i++) { const [, id, x, z, more] = here[i], q = person(id); Object.assign(q, more); q.x = x; q.z = z; q.y = G().heightAt(x, z) + .05; out[i] = q; }
    if (list.size > 160) list.clear();
    if (out.length) { if (n.guests !== out) n.guests = out; } else if (n.guests === out) n.guests = [];
  }
  function stop() { const a = act, s = ctx.st; if (!a) return; act = null; if (a.view.release() && hypot(s.pos.x - a.x, s.pos.z - a.z) < 3) { s.vy = 0; s.onGround = true; const f = .55; s.pos.x += sin(a.yaw) * f; s.pos.z += cos(a.yaw) * f; } }
  function ctl(dt) {
    const a = act, s = ctx.st, g = G(); if (!a || !a.view.active() || hypot(s.pos.x - a.x, s.pos.z - a.z) > 3) { stop(); return false; }
    a.t += min(.1, dt || 0); if (a.t > .4 && MOVE.some(c => g.keys?.has(c))) { stop(); return false; }
    s.pos.set(a.x, a.y, a.z); s.yaw = a.yaw; s.vy = 0; s.onGround = true; g.velVec?.set(0, 0, 0); s.walkPhase *= .8;
    const who = g.getPerson?.(), av = typeof g.avatar === 'function' ? g.avatar() : g.avatar; if (who) { who.position.copy(s.pos); who.rotation.set(0, a.yaw, 0); } av?.sit?.(a.h); return true;
  }
  /** the free half of a bench, or null */
  const free = s => { const c = sitting(s.i, slot, k); return c === 2 ? null : c === 1 ? (s.i % 2 ? -.42 : .42) : -.42; };
  function sit(s) {
    const st = ctx.st, u = free(s); if (act || u == null || st.seat || st.mode !== 'walk') return; const [x, z] = beside(s, u), y = G().heightAt(x, z) + .05;
    act = { seat: s, side: -1, x, y, z, h: s.h, yaw: s.yaw, t: 0, view: takeSeat(ctx, ctl, 3.4, .16) }; ctl.focusY = .95; ctl.doing = { sit: s.h }; st.pos.set(x, y, z); st.camYaw = s.yaw + PI + .5;
  }
  return {
    tick(dt, P) { if (act && !act.view.active()) stop(); people(dt, P); shops(dt, P); },
    near(x, z, to) {
      const add = (px, pz, r, icon, label, run, low) => { const d = hypot(px - x, pz - z); if (d <= r) to.push({ kind: 'sight', x: px, z: pz, d, r, icon, label, run: low ? run : onFoot(ctx, px, pz, r, run), s: 'forestpath', ...(low ? { low } : null) }); };
      if (act) return add(x, z, 2, '↩️', '일어나기', stop, -1); if (!ctx.foot) return;
      for (const s of SEATS) if (hypot(s.x - x, s.z - z) < 1.7 && free(s) != null) add(s.x, s.z, 1.7, '🪑', '벤치에 앉기', () => sit(s));
      for (const [a, b] of BOARDS) add(a, b, 1.8, '🗺️', '안내판 읽기', () => say('땅속으로 들어간 경의선 철길 위에 만든 공원이에요. 대흥동 구간이 2012년에 가장 먼저 열렸어요.'));
    },
    leave() { stop(); empty(); men.step(1, false); }, dispose() { stop(); empty(); men.clear(); list.clear(); }, get act() { return act; }, get people() { return out; },
  };
}
