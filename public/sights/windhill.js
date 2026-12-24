// On the footbridge of Wind Hill in Seoul Forest: lean on the railing over the sika deer until they come and look up, and sit down in the
// silvergrass of the hill to hear the wind. The bridge and the grass stand in public/nature/windhill.js, the animals belong to ./seoulsup.js:
// they are only looked at here. They come to somebody who stands still and run from somebody who runs, by the rules of ./seoulsup-deer.js.
//   Fact: bridge and eco forest are open 05:30 to 21:30 (thetravelnews.co.kr, balpumnews.com, 2026). Everything else about the visit is play.
// Others walk over the bridge too, alone and in pairs one behind the other, for it is 2 m wide; some stop at the railing over the deer.
//   ESTIMATES: how many come by hour, month and weather, their pace and how long they stop. They are guests of ../npc/npc.js.
import { along, levelAt, onBridge, SEAT, HALF, LENGTH } from '../nature/windhill.js';
import { HERD } from './seoulsup-deer.js';
const { hypot, atan2, abs, min, round, PI } = Math;
const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
/** the part of the bridge with the deer below it, metres from the hill */
export const DEER = [18, 82];
export const bridgeOpen = h => h >= 5.5 && h < 21.5;
/** who of the herd stands close under somebody at x, z and looks up: their numbers. A deer has mode, x, z, head (below 0: raised) */
export const lookers = (D, x, z) => D.filter(d => d.mode === 'visit' && hypot(d.x - x, d.z - z) < 9).map(d => d.i);

export const MOST = 14, SEE = 130;
const hs = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); }, ease = k => (k = Math.max(0, min(1, k))) * k * (3 - 2 * k);
/** walkers on the whole bridge */
export const crowd = (h, month, wet) => (bridgeOpen(h) ? round(MOST * (h < 9 ? .4 : h < 17 ? .85 : h < 20 ? 1 : .5) * (month > 11 || month < 3 ? .6 : month === 7 || month === 8 ? .75 : 1) * (wet ? .25 : 1)) : 0);
/** walker i at time t: { s metres along, v metres to the north side, dir, still, turn: 0 along the way to 1 facing the deer }. To the river and back;
 *  every third stops over the deer on the way out. The second of a pair follows 1.3 m behind */
export function walker(i, t) {
  const p = i % 4 === 1 ? i - 1 : i, v = .95 + hs(p, 1) * .35, A = 1.5, B = LENGTH - 1.5, L = B - A, stop = p % 3 === 0 ? DEER[0] + 8 + p * 3.6 - (p === i ? 0 : 1.2) : 0, rest = stop ? 25 + hs(p, 5) * 35 : 0, T = 2 * L / v + rest;
  const u = (((hs(p, 2) * T + t - (p === i ? 0 : 1.3 / v)) % T) + T) % T, t0 = (stop - A) / v, still = stop > 0 && u > t0 && u < t0 + rest, d = stop && u > t0 ? (still ? stop - A : (u - rest) * v) : u * v;
  const dir = d < L ? 1 : -1, s = dir > 0 ? A + d : A + 2 * L - d, turn = still ? min(ease((u - t0) / .8), ease((t0 + rest - u) / .8)) : 0, by = stop && dir > 0 ? ease(1 - (abs(s - stop) - .3) / 3) : 0;
  const z = ease((s - DEER[0]) / 6) * ease((DEER[1] + 6 - s) / 6), lane = dir > 0 ? .42 * (1 - z) : -.42 - .33 * z; // over the deer the north railing is left to those who look
  return { s, v: lane * (1 - by) + .8 * by, dir, still, turn };
}
/** keep clear of somebody standing at s0, v0: pass on the other side of the floor */
export const clear = (s, v, s0, v0) => v + ((v0 > 0 ? -.75 : .75) - v) * ease((3.4 - abs(s - s0)) / 1.8);

export function create(ctx) {
  const { G, say, cue } = ctx, S = () => ctx.save('windhill'); let act = null;
  const herd = () => ctx.scene.userData?.sights?.all.find(s => s.id === 'seoulsup')?.made?.herd?.D, once = (k, n, why) => { const r = S(); if (r[k]) return false; r[k] = 1; ctx.keep(); ctx.xp(n, why); return true; };
  function stop() {
    const a = act, s = ctx.st; if (!a) return; act = null; if (s.seat === ctl) s.seat = null; s.camDist = a.dist; s.camPitch = a.pitch; try { a.wind?.stop?.(); } catch { /* it had ended */ } if (a.kind === 'rail') G().hands?.stop?.();
    if (s.mode === 'walk' && hypot(s.pos.x - a.x, s.pos.z - a.z) < 3) { s.vy = 0; s.onGround = true; }
  }
  function start(kind, x, y, z, yaw, view) {
    const s = ctx.st; if (act || s.seat || s.mode !== 'walk') return false; act = { kind, x, y, z, yaw, t: 0, seen: 0, told: 0, dist: s.camDist, pitch: s.camPitch, wind: null }; s.pos.set(x, y, z); G().velVec?.set(0, 0, 0);
    s.camYaw = yaw + PI + (view[2] || 0); s.camPitch = view[0]; s.camDist = view[1]; ctl.focusY = kind === 'rail' ? 1.6 : .95; ctl.doing = kind === 'rail' ? null : { sit: .02 }; s.seat = ctl; return true;
  }
  function ctl(dt) {
    const a = act, s = ctx.st, g = G(); if (!a || s.mode !== 'walk' || hypot(s.pos.x - a.x, s.pos.z - a.z) > 3) { stop(); return false; } a.t += dt = min(.1, dt || 0);
    if (a.t > .4 && MOVE.some(k => g.keys?.has(k))) { stop(); return false; }
    s.pos.set(a.x, a.y, a.z); s.yaw += (a.yaw - s.yaw - 2 * PI * round((a.yaw - s.yaw) / (2 * PI))) * min(1, dt * 8); s.vy = 0; s.onGround = true; g.velVec?.set(0, 0, 0); s.walkPhase *= .8; const who = g.getPerson?.(), av = typeof g.avatar === 'function' ? g.avatar() : g.avatar; if (who) { who.position.copy(s.pos); who.rotation.set(0, s.yaw, 0); }
    if (a.kind === 'rail') { s.onWalk?.(who, false); rail(a); } else { av?.sit?.(.02); wind(a); } return true;
  }
  function rail(a) {
    const D = herd(); if (!D || a.t < 1.5) return; const L = lookers(D, a.x, a.z); if (L.length <= a.seen) return; a.seen = L.length; cue('note', .3);
    if (L.length === 1) say('{name} 다리 밑으로 와서 고개를 들고 올려다봐요.', { name: ctx.tr(HERD[L[0]].name) }); else say('사슴 {n}마리가 나란히 서서 올려다봐요.', { n: L.length });
    once('deer', 20, '다리 위에서 만난 꽃사슴'); if (L.length > 2) once('three', 25, '사슴 세 마리와 눈 맞추기');
  }
  function wind(a) {
    if (!a.told && a.t > 1) { a.told = 1; a.wind = cue('wind', .32, undefined, undefined, { dur: 26, lp: 1500, rate: .9 }); } if (a.told === 1 && a.t > 7) { a.told = 2; say('강에서 올라온 바람이 억새를 쓸고 지나가요. 서울숲에서 가장 높은 언덕이에요.'); } if (a.told === 2 && a.t > 15) { a.told = 3; once('wind', 20, '바람의 언덕에서 쉬기'); }
  }
  function lean(q) { // always the north railing: the yard with its hay lies on that side
    const [x, z] = along(q[0], HALF - .36), [a, b] = along(q[0], HALF), y = levelAt(q[0]); if (!start('rail', x, y, z, atan2(a - x, b - z), [.82, 1.7, .5])) return;
    G().hands?.do?.('use_at', { x: a, y: y + 1.17, z: b }, { away: .36, hold: 1, reach: .7, back: .4, until: () => act?.kind !== 'rail' })?.catch?.(() => {}); say('난간에 기대어 가만히 기다려요. 사슴은 조용한 사람을 좋아해요.');
  }
  const out = [], list = []; let clock = 0, ask = 0, want = 0;
  const npc = () => { const n = G().npc; return n?.guests ? n : null; };
  function empty() { const n = npc(); out.length = 0; if (n && n.guests === out) n.guests = []; }
  function people(dt, P) {
    clock += dt; ask -= dt; const n = npc(); if (!n) return; if (n.guestOnly || G().home?.room || n.guests.length && n.guests !== out) return;
    if (ask <= 0) { ask = 1; const w = G().weather?.mode; want = crowd(ctx.hour, ctx.month, w === 'rain' || w === 'snow'); }
    const me = abs(P.y - 18) < 9 && onBridge(P.x, P.z), on = me && abs(P.y - levelAt(me[0])) < 1.2; let k = 0;
    for (let i = 0; i < want; i++) {
      const w = walker(i, clock), q = list[i] ||= { id: 'windhill/' + i, age: 22 + (i * 17) % 50, sex: i * 5 % 3 ? '여자' : '남자' }, v = on ? clear(w.s, w.v, me[0], me[1]) : w.v; q.v = q.v === undefined ? v : q.v + (v - q.v) * min(1, dt * 4); const [x, z] = along(w.s, q.v); if (hypot(x - P.x, z - P.z) > SEE) continue;
      const [ax, az] = along(w.s, 0), [bx, bz] = along(w.s, 1), nx = bx - ax, nz = bz - az, go = atan2(nz * w.dir, -nx * w.dir), side = atan2(nx, nz), d = side - go;
      q.x = x; q.z = z; q.y = levelAt(w.s); q.mode = w.still ? 'stand' : 'walk'; q.yaw = go + (d - 2 * PI * round(d / (2 * PI))) * w.turn; out[k++] = q;
    }
    out.length = k; if (k) { if (n.guests !== out) n.guests = out; } else if (n.guests === out) n.guests = [];
  }
  return {
    tick: people,
    near(x, z, out) {
      const add = (px, pz, r, icon, label, run, low) => { const d = hypot(px - x, pz - z); if (d <= r) out.push({ kind: 'sight', x: px, z: pz, d, r, icon, label, run, s: 'windhill', ...(low ? { low } : null) }); };
      if (act) return add(x, z, 2, '↩️', act.kind === 'rail' ? '난간에서 물러나기' : '일어나기', stop, -1); if (!ctx.foot) return;
      const y = ctx.P.y, q = onBridge(x, z); if (q && q[0] > DEER[0] && q[0] < DEER[1] && abs(y - levelAt(q[0])) < 1) { if (bridgeOpen(ctx.hour)) add(x, z, 2, '🦌', '난간에 기대어 사슴 내려다보기', () => lean(q)); else add(x, z, 2, '🌙', '보행가교는 5시 30분부터 21시 30분까지', () => say('사슴도 쉬는 시간이에요. 아침에 다시 오세요.')); }
      add(SEAT[0], SEAT[1], 2.2, '🌾', '바람의 언덕에 앉아 바람 듣기', () => start('wind', SEAT[0], G().surfaceAt?.(SEAT[0], SEAT[1], y, 1.2) ?? G().heightAt(SEAT[0], SEAT[1]), SEAT[1], SEAT[2], [.3, 4.2, .45]));
    },
    leave() { stop(); empty(); }, dispose() { stop(); empty(); }, get act() { return act; }, // act: for tests and pictures
  };
}
