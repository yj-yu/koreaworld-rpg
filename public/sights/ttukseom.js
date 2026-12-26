// Ttukseom Hangang Park: riding the snow sled hill in the pool yard and climbing the wall. What stands there is built by ../nature/ttukseom.js,
//   which also names the sources: season, hours, midday closing and price of the hill, hours of the wall.
// Sled: buy a day ticket at the booth, take a tube from the rack, pull it up the stairs, sit down behind the start line and slide against three
//   other visitors. Left and right shift the weight, forward pushes off at the start, back brakes with the heels. The run is worked out from the
//   slope, friction on snow (0.05), ice (0.015) and loose snow (0.3), and air drag; those three figures are ESTIMATES for a rubber tube.
// Wall: three routes, hold by hold. Forward, left and right choose the next hold. Every reach costs grip, long reaches and small holds more;
//   big holds give it back. An empty grip means a fall into the rope. All climbing figures are estimates made for play.
import { onFoot, takeSeat } from './outdoor.js';
import { HILL, hillH, stairH, ICE, ICE_L, ICE_W, LOOSE, LOOSE_R, BOOTH, RACK, WALL, FACETS, ROUTES, facePoint, korea, hillStands, yardY, levelYard, tube } from '../nature/ttukseom.js';
const { sin, cos, PI, hypot, min, max, atan2, abs, sqrt, exp, round, floor } = Math;
const clamp = (v, a, b) => min(b, max(a, v));

// ---------------------------------------------------------------- rules, no game needed (tests/sights-ttukseom.mjs)
/** is the hill open? D: data, md: month * 100 + day in Korea, hour: 0 to 24. 'none' no hill at this season, 'soon' it stands but has not opened */
export function sledState(D, md, hour) {
  const S = D.sled, m = d => d[0] * 100 + d[1]; if (!hillStands(D, md)) return 'none';
  const trial = S.trial && md >= m(S.trial) && md < m(S.open); if (md > m(S.close) && md < 700) return 'over'; if (md < m(S.open) && md > 700 && !trial) return 'soon';
  return hour < S.from ? 'early' : hour >= S.to ? 'late' : hour >= S.rest[0] && hour < S.rest[1] ? 'rest' : 'open';
}
export const wallOpen = (D, hour) => hour >= D.wall.from && hour < D.wall.to;
export const LANES = [-5.7, -1.9, 1.9, 5.7], TOP_W = HILL.hw - .75;
export const rider = (x, seed = 0) => ({ s: -.6, x, v: 0, u: 0, y: HILL.top, vy: 0, air: false, spin: 0, turn: 0, on: '', time: 0, done: 0, seed });
export function surfaceOf(r) {
  if (r.s >= HILL.mats) return 'mat'; if (abs(r.x) > TOP_W - .05) return 'edge';
  for (const [a, b] of LOOSE) if (hypot(r.s - a, r.x - b) < LOOSE_R + .3) return 'loose'; for (const [a, b] of ICE) if (abs(r.s - a) < ICE_L / 2 + .2 && abs(r.x - b) < ICE_W / 2 + .1) return 'ice'; return 'snow';
}
export const MU = { snow: .05, ice: .015, loose: .3, edge: .08, mat: .3 };
const g = 9.81, DRAG = .5 * 1.2 * .75 / 80, STEER = 5.2, SIDE = 1.7;
/** one step of a ride. steer -1..1 (right is plus), push and brake 0..1. Returns what happened: '', 'hop', 'land', 'edge', 'loose' */
export function slide(r, dt, steer = 0, push = 0, brake = 0) {
  let what = ''; r.time += dt; const s0 = r.s, slope = (hillH(r.s + .15) - hillH(r.s - .15)) / .3, k = 1 / sqrt(1 + slope * slope), on = r.air ? 'air' : surfaceOf(r);
  if (!r.air) {
    const mu = MU[on] + .03 * abs(steer) * (r.v > 1 ? 1 : 0) + brake * .22; let a = -g * slope * k * k; const f = mu * g * k + DRAG * r.v * abs(r.v);
    if (r.s < 1.6 && push) a += 2.6 * push; if (abs(r.v) < .05 && abs(a) <= f) { r.v = 0; a = 0; } else a -= f * Math.sign(r.v || a);
    r.v += a * dt; if (r.v < 0 && r.s <= 0) r.v = 0; r.u += (steer * STEER * min(1, .25 + abs(r.v) / 4) - r.u * SIDE) * dt;
    if (on === 'loose' && r.on !== 'loose') { what = 'loose'; r.turn += (r.x > 0 ? -1 : 1) * 3.4; }
  } else r.v -= DRAG * r.v * abs(r.v) * dt;
  r.s += r.v * k * dt; r.x += r.u * dt; if (abs(r.x) > TOP_W) { r.x = clamp(r.x, -TOP_W, TOP_W); if (abs(r.u) > .9) { what = 'edge'; r.turn += Math.sign(r.u) * -4.2; r.v *= .93; } r.u *= -.45; }
  if (r.s > HILL.len - 1) { r.s = HILL.len - 1; r.v = min(0, r.v); }
  const h = hillH(r.s), vh = (h - hillH(s0)) / dt; // the tube leaves the snow where the ground falls away faster than it can
  if (!r.air) { if (r.v > 4 && vh < r.vy - g * dt * 1.02 - .02) { r.air = true; r.y += (r.vy -= g * dt) * dt; if (r.y <= h) { r.air = false; r.y = h; r.vy = vh; } else if (!r.hopped || r.s - r.hopped > 6) { r.hopped = r.s; what = 'hop'; } } else { r.y = h; r.vy = vh; } }
  else { r.vy -= g * dt; r.y += r.vy * dt; if (r.y <= h) { r.air = false; const hit = vh - r.vy; r.y = h; r.vy = vh; if (hit > .8) { what = 'land'; } } }
  r.on = on; r.spin += (r.turn + r.u * .25) * dt; r.turn *= exp(-1.5 * dt);
  if (!r.done && r.s >= HILL.finish) r.done = r.time - (r.s - HILL.finish) / max(1, r.v * k); return what;
}
/** steering of the other visitors: towards the next ice they can reach, away from loose snow, more or less attentively */
export function drive(r) {
  let to = r.goal ?? r.x, best = 1e9; for (const [a, b] of LOOSE) { const d = a - r.s; if (d > 0 && d < 5 && abs(b - r.x) < 1.5 && r.seed !== 2) return clamp((r.x - b || 1) * 3, -1, 1) * .9; }
  for (const [a, b] of ICE) { const d = a - r.s; if (d > -1 && d < 13 && abs(b - r.x) < 3.6 && d + abs(b - r.x) * 2 < best) { best = d + abs(b - r.x) * 2; to = b; } } return clamp((to - r.x) * .7 - r.u * .55, -1, 1) * [.8, .55, .35][r.seed % 3];
}
/** two tubes that touch push each other apart; true when it was a real knock */
export function knock(a, b) {
  const ds = b.s - a.s, dx = b.x - a.x, d = hypot(ds, dx), D = 1.2; if (d >= D || d < 1e-3 || abs(a.y - b.y) > .6) return false; const n = ds / d, m = dx / d, p = (D - d) / 2; a.s -= n * p; b.s += n * p; a.x -= m * p; b.x += m * p;
  const v = (b.v - a.v) * n + (b.u - a.u) * m; if (v >= 0) return false; const j = -v * .8; a.v -= j * n; b.v += j * n; a.u -= j * m; b.u += j * m; a.turn += j * 1.5; b.turn -= j * 1.5; return j > .35;
}
export const place = (mine, others) => 1 + others.filter(o => o.done && (!mine.done || o.done < mine.done)).length;

// ---- the wall. hands: index of the hold in each hand
export const REACH = 1.06;
/** how well the hands rest on two holds, 0..1: the better one does most of the work. Above .42 grip comes back */
export const restOf = (route, hands) => { const a = route.holds[hands[0]][2], b = route.holds[hands[1]][2]; return .65 * max(a, b) + .35 * min(a, b); };
/** hold for the free hand in the pressed direction (dx -1..1, up 0 or 1), or -1. from: the hold the other hand keeps */
export function nextHold(route, hands, hand, dx, up = 1) {
  const H = route.holds, keep = H[hands[1 - hand]], mine = H[hands[hand]]; let best = -1, bs = -1e9;
  H.forEach(([a, h], i) => { if (i === hands[0] || i === hands[1]) return; const d = hypot(a - keep[0], h - keep[1]); if (d > REACH || h < keep[1] - .35 || h < mine[1] - .1) return; const cross = hand ? keep[0] - a : a - keep[0]; if (cross > .95) return; const s = (h - keep[1]) * (up ? 1.3 : .4) + (a - keep[0]) * dx * 1.6 - max(0, cross) * .6 - abs(d - .55) * .5; if (s > bs) { bs = s; best = i; } }); return best;
}
export const climber = () => ({ hands: [0, 1], grip: 1, t: 0, move: null, top: false, fell: false });
export const cost = (route, from, to) => { const A = route.holds[from], B = route.holds[to], d = hypot(A[0] - B[0], A[1] - B[1]); return .012 + .035 * (d / REACH) ** 2 + .05 * (1 - B[2]) + (route.f === 1 ? .02 : 0); };
/** seconds go by on the wall. dx, up: pressed direction. Returns 'grab', 'top', 'fall' or '' */
export function climb(c, route, dt, dx, up) {
  if (c.top || c.fell) return ''; c.t += dt; const H = route.holds, over = route.f === 1 && H[c.hands[0]][1] > 5 ? .02 : 0, q = restOf(route, c.hands);
  if (c.move) { c.move.k += dt / .85; if (c.move.k < 1) return ''; c.hands[c.move.hand] = c.move.to; c.move = null; if (max(H[c.hands[0]][1], H[c.hands[1]][1]) >= route.top - .01 - .3) { c.top = true; return 'top'; } return 'grab'; }
  c.grip = min(1, c.grip + ((q - .42) * .3 - over) * dt); if (c.grip <= 0) { c.fell = true; return 'fall'; }
  if (dx || up) {
    let hand = H[c.hands[0]][1] <= H[c.hands[1]][1] ? 0 : 1; if (dx && !up) hand = dx > 0 ? 1 : 0; let to = nextHold(route, c.hands, hand, dx, up); if (to < 0) to = nextHold(route, c.hands, hand = 1 - hand, dx, up); if (to < 0) return '';
    c.grip -= cost(route, c.hands[1 - hand], to); if (c.grip <= 0) { c.grip = 0; c.fell = true; return 'fall'; } c.move = { hand, from: c.hands[hand], to, k: 0 };
  }
  return '';
}

// ---------------------------------------------------------------- in the game
const pressed = (k, a, b) => k.has(a) || k.has(b);
export async function create(ctx) {
  const D = await fetch(new URL('data/nature/ttukseom.json', document.baseURI), { signal: ctx.signal }).then(r => r.json()), { P } = ctx, S = () => ctx.save('ttukseom');
  const YAW = atan2(HILL.c, HILL.s), MAX = 40, SPRAY = 14; // YAW: looking down the slope
  let Y = null, towing = false, ride = null, onWall = null, mesh = null, rope = null, crew = null, host = null, crewT = 0, M = null, dead = false, waiver = false, lastHour = -1;
  const tow = { x: 0, y: 0, z: 0, yaw: 0 }, spray = Array.from({ length: SPRAY }, () => ({ t: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 })); let sprayI = 0, sprayT = 0;
  const today = () => { const k = korea(); return k.y * 1e4 + k.md; }, state = () => sledState(D, korea().md, ctx.hour), ticket = () => S().ticket === today();
  const local = (x, z) => { const a = x - HILL.x, b = z - HILL.z; return [a * HILL.c + b * HILL.s, -a * HILL.s + b * HILL.c]; }, wallLocal = (x, z) => { const a = x - WALL.x, b = z - WALL.z; return [a * WALL.c + b * WALL.s, -a * WALL.s + b * WALL.c]; };
  const ground = () => { if (Y == null) { const H = ctx.G().heightAt; if (H && levelYard(H)) Y = yardY(H); } return Y; };
  const sec = t => t.toFixed(2);
  function closed(st) {
    const s = D.sled; ctx.cue('kiosk_tap', .3);
    if (st === 'soon') ctx.say('눈썰매장은 {m}월 {d}일에 열어요. 지금은 인공눈을 뿌려 슬로프를 다지고 있어요.', { m: s.open[0], d: s.open[1] }); else if (st === 'over') ctx.say('올겨울 눈썰매장은 끝났어요. 다음 겨울에 만나요.');
    else if (st === 'rest') ctx.say('{a}시부터 {b}시까지는 눈을 고르는 시간이에요. 잠시 뒤에 다시 와 주세요.', { a: s.rest[0], b: s.rest[1] }); else ctx.say('눈썰매장은 {a}시부터 {b}시까지 열어요.', { a: s.from, b: s.to });
  }
  let buying = false;
  async function buy(allowed) {
    const st = state(); if (st !== 'open') return closed(st); if (buying || ticket()) return;
    const day = today(), valid = () => !dead && allowed() && day === today() && state() === 'open' && !ticket();
    buying = true;
    try {
      if (await ctx.pay(D.sled.won, '입장권을 샀어요. 오늘은 몇 번이든 탈 수 있어요. 옆에서 튜브를 가져가세요.', null, valid) && valid()) { S().ticket = day; ctx.keep(); }
    } finally { buying = false; }
  }

  // ---- drawing: every tube and the flying snow are one instanced mesh, the rope and the marks on the wall another. Only one of the two is there at a time
  function tubes() {
    if (mesh || dead) return mesh; const T = ctx.THREE, a = ctx.sculpt().at(0, 0, 0); tube(a, 0, 0, 0, .6, [.72, .72, .72], 10); const one = ctx.mesh(a, 'tubes'); mesh = new T.InstancedMesh(one.geometry, one.material, 4 + SPRAY); mesh.name = 'sight-ttukseom-tubes'; mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
    const C = [[.12, .3, .75], [.8, .1, .1], [.95, .65, .06], [.1, .55, .3]], c = new T.Color(); for (let i = 0; i < 4 + SPRAY; i++) { mesh.setColorAt(i, i < 4 ? c.setRGB(C[i][0] * 1.6, C[i][1] * 1.6, C[i][2] * 1.6) : c.setRGB(2.2, 2.3, 2.4)); } M ||= tools(T); for (let i = 0; i < 4 + SPRAY; i++) put(mesh, i, 0, -999, 0, 0, 0); ctx.scene.add(mesh); return mesh;
  }
  const tools = T => ({ m: new T.Matrix4(), q: new T.Quaternion(), e: new T.Euler(0, 0, 0, 'YXZ'), p: new T.Vector3(), s: new T.Vector3() });
  function put(I, i, x, y, z, yaw, sx, sy = sx, sz = sx, pitch = 0) { M.e.set(pitch, yaw, 0); M.q.setFromEuler(M.e); M.p.set(x, y, z); M.s.set(sx, sy, sz); I.setMatrixAt(i, M.m.compose(M.p, M.q, M.s)); I.instanceMatrix.needsUpdate = true; }
  const drop = I => { if (I) { I.removeFromParent(); I.geometry.dispose(); I.dispose?.(); } return null; };
  function ropes() { if (rope || dead) return rope; const T = ctx.THREE, a = ctx.sculpt().at(0, 0, 0).box(0, 0, 0, 1, 1, 1, [1, 1, 1], { bottom: true }), one = ctx.mesh(a, 'rope'); rope = new T.InstancedMesh(one.geometry, one.material, 6); rope.name = 'sight-ttukseom-rope'; rope.frustumCulled = false; const c = new T.Color(); for (let i = 0; i < 6; i++) rope.setColorAt(i, i ? c.setRGB(1, 1, .9) : c.setRGB(.75, .1, .35)); M ||= tools(T); for (let i = 0; i < 6; i++) put(rope, i, 0, -999, 0, 0, 0); ctx.scene.add(rope); return rope; }
  function puff(x, y, z, vx, vz, up, n) { for (let i = 0; i < n; i++) { const p = spray[sprayI = (sprayI + 1) % SPRAY]; p.t = 0; p.x = x + (Math.random() - .5) * .8; p.y = y + .08; p.z = z + (Math.random() - .5) * .8; p.vx = vx * .55 + (Math.random() - .5) * 2.4; p.vz = vz * .55 + (Math.random() - .5) * 2.4; p.vy = up * (.5 + Math.random()); } }
  function snow(dt) { let live = false; for (let i = 0; i < SPRAY; i++) { const p = spray[i]; if (p.t >= 1) continue; p.t += dt * 1.7; p.vy -= 7 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.t >= 1) put(mesh, 4 + i, 0, -999, 0, 0, 0); else { live = true; const k = .12 + .16 * p.t; put(mesh, 4 + i, p.x, p.y, p.z, i, k * (1 - p.t * p.t), k * 1.6 * (1 - p.t * p.t)); } } return live; }

  // ---- people: staff at the booth, the top and the foot, a few who wait, and the three who ride along. Numbers are an estimate
  const spot = (id, s, x, y, yaw, mode = 'stand', o) => { const [wx, wz] = HILL.at(s, x); return { id: 'ttuk/' + id, x: wx, z: wz, y: Y + y, yaw, mode, seatHeight: .2, ...o }; };
  function people(on) {
    const g = ctx.G(), N = typeof g.npc === 'function' ? g.npc() : g.npc; if (!on || !N || N !== host || N.guestOnly || g.home?.room) {
      if (host && host.guests === crew) host.guests = []; crew = host = null;
      if (!on || !N || N.guestOnly || g.home?.room) return;
    }
    if (N.guests?.length && N.guests !== crew) return; if (crew) return;
    crew = [0, 1, 2].map(i => spot('r' + i, -.6, LANES[i], HILL.top, YAW, 'sit')).concat([spot('gate', -.7, HILL.hw - .4, HILL.top, YAW - PI / 2, 'stand', { duty: true }), spot('foot', 64, 9.8, .05, YAW - PI / 2, 'stand', { duty: true }), spot('booth', 39, 20.6, .02, YAW + PI / 2, 'stand', { duty: true }),
      spot('w0', -3.4, -3, HILL.top, YAW + .3), spot('w1', -3.9, -1.9, HILL.top, YAW - .4), spot('w2', -4.2, 3.4, HILL.top, YAW + .1), spot('m0', 58, 12.5, .05, YAW + 1.9), spot('m1', 61, 13, .05, YAW + 2.6), spot('m2', 30, 20.5, .05, YAW + 2)]); host = N; N.guests = crew; rest();
  }
  function rest() { if (!crew) return; for (let i = 0; i < 3; i++) { const q = crew[i], lane = others[i]; seatRider(q, lane); } }
  const others = [0, 1, 2].map(i => rider(LANES[i], i));
  function seatRider(q, r) { const [x, z] = HILL.at(r.s, r.x); q.x = x; q.z = z; q.y = Y + r.y + .02; q.yaw = YAW - r.spin; }
  function drawRider(i, r) { const [x, z] = HILL.at(r.s, r.x), a = .15, pitch = r.air ? .05 : -Math.atan((hillH(r.s + a) - hillH(r.s - a)) / (2 * a)); put(mesh, i, x, Y + r.y + .03, z, YAW, 1, 1, 1, pitch); }

  // ---- the ride
  function start() {
    const st = state(), s = ctx.st; if (st !== 'open') return closed(st); if (!ticket()) return ctx.say('먼저 매표소에서 입장권을 사 주세요.'); if (ride || s.seat || !ground() || !tubes()) return;
    const [, x] = local(P.x, P.z), lane = LANES.reduce((b, l) => (abs(l - x) < abs(b - x) ? l : b)), free = LANES.filter(l => l !== lane), me = rider(lane); others.forEach((o, i) => Object.assign(o, rider(free[i], i), { goal: undefined, hopped: 0, done: 0 }));
    ride = { me, t: 0, beep: 0, go: 0, rest: 0, view: takeSeat(ctx, sled, 5.6, .3), told: 0, last: '', best: S().best || 0, px: P.x, pz: P.z }; towing = false; s.camYaw = YAW + PI; ctx.G().velVec?.set(0, 0, 0); place3(me);
  }
  function place3(r) { const [x, z] = HILL.at(r.s, r.x), s = ctx.st, g = ctx.G(); P.set(x, Y + r.y + .02, z); s.yaw = YAW - r.spin; s.vy = 0; s.onGround = true; ride.px = x; ride.pz = z; const who = g.getPerson?.(), av = typeof g.avatar === 'function' ? g.avatar() : g.avatar; if (who) { who.position.copy(P); who.rotation.set(0, s.yaw, 0); } av?.sit?.(.2); }
  // walking.js asks this instead of the keys for as long as somebody sits on the tube
  function sled(dt) {
    const s = ctx.st, g = ctx.G(); if (!ride || !ride.view.active() || hypot(P.x - ride.px, P.z - ride.pz) > 4) { stop(false); return false; } dt = min(.1, dt || 0); const r = ride, k = g.keys, me = r.me; r.t += dt;
    const side = (pressed(k, 'KeyD', 'ArrowRight') ? 1 : 0) - (pressed(k, 'KeyA', 'ArrowLeft') ? 1 : 0), up = pressed(k, 'KeyW', 'ArrowUp') ? 1 : 0, back = pressed(k, 'KeyS', 'ArrowDown') ? 1 : 0;
    if (!r.go) { const b = floor((r.t - .5) / .7) + 1; if (b > r.beep && b <= 3) { r.beep = b; ctx.cue('race_beep', .45); if (b === 1) ctx.say('왼쪽, 오른쪽으로 방향을 잡아요. 파란 얼음은 빠르고 쌓인 눈은 느려요.'); } if (r.t > 2.6) { r.go = r.t; ctx.cue('race_go', .5); ctx.cue('wings', .35); } }
    else {
      const n = max(1, round(dt / .0125)), h = dt / n; let ev = ''; for (let i = 0; i < n; i++) { const e = slide(me, h, side, .55 + .45 * up, back); if (e) ev = e; for (const o of others) slide(o, h, drive(o), .55 + .1 * o.seed, 0); for (let a = 0; a < 3; a++) { if (knock(me, others[a])) ev = 'knock'; for (let c = a + 1; c < 3; c++) knock(others[a], others[c]); } }
      const vx = HILL.c * me.v, vz = HILL.s * me.v; if (ev === 'hop') ctx.cue('wings', .4); else if (ev) { ctx.cue('step_land', ev === 'knock' ? .6 : .5); puff(P.x, P.y, P.z, vx, vz, ev === 'loose' ? 4 : 2.4, ev === 'loose' ? 7 : 4); }
      sprayT -= dt; if (sprayT <= 0 && !me.air && (abs(me.u) > 1 || back || me.on === 'loose') && me.v > 2.5) { sprayT = .07; puff(P.x - HILL.c * .4, P.y, P.z - HILL.s * .4, vx * .8 + HILL.s * me.u, vz * .8 - HILL.c * me.u, 1.8, 1); }
      if (me.done && !r.told) finish(); if (me.v < .15 && r.t - r.go > 1.5) { r.rest += dt; if (r.rest > (r.told ? .7 : 2.5)) { place3(me); stop(true); return true; } } else r.rest = 0;
    }
    place3(me); const want = YAW + PI, d = want - s.camYaw; if (performance.now() - (s.lastMouse || 0) > 1200) s.camYaw += atan2(sin(d), cos(d)) * min(1, dt * 4); return true;
  }
  sled.focusY = 1; sled.doing = { sit: .2 };
  function finish() {
    const r = ride, t = r.me.done, o = S(), n = place(r.me, others); r.told = 1; o.rides = (o.rides || 0) + 1; const first = o.rides === 1, better = !o.best || t < o.best - .004; if (better) o.best = +t.toFixed(3); ctx.keep();
    if (first) { ctx.cue('reward', .5); ctx.say('도착! {t}초, {n}등이에요. 기록판에 첫 기록이 올랐어요.', { t: sec(t), n }); ctx.xp(20, '뚝섬 눈썰매'); } else if (better) { ctx.cue('race_fanfare', .5); ctx.say('새 기록! {t}초, {n}등이에요. 지난 기록은 {b}초였어요.', { t: sec(t), n, b: sec(r.best) }); ctx.xp(10, '뚝섬 눈썰매 새 기록'); } else { ctx.cue(n === 1 ? 'laugh_f' : 'race_cp', .4); ctx.say('도착! {t}초, {n}등이에요. 내 최고 기록은 {b}초예요.', { t: sec(t), n, b: sec(o.best) }); }
  }
  function stop(atEnd) {
    const r = ride, s = ctx.st; if (!r) return; ride = null; const here = r.view.release() && hypot(P.x - r.px, P.z - r.pz) < 4; if (!here) { towing = false; drawIdle(); return; } // teleported away or in a car: the tube stays behind
    towing = true; if (atEnd) { P.y = Y + r.me.y; s.yaw = YAW; } const [x, z] = HILL.at(max(-1, r.me.s - 1.1), r.me.x); tow.x = x; tow.z = z; tow.y = P.y; s.onGround = true;
    if (r.me.s > 2 && !r.told) ctx.say('튜브에서 내렸어요. 결승선을 지나야 기록이 남아요.');
  }
  function drawIdle() { if (!mesh) return; put(mesh, 0, 0, -999, 0, 0, 0); }

  // ---- the wall
  const base = (() => { let y = null; return () => (y ??= min(ctx.G().heightAt(...WALL.at(6, 12)), ctx.G().heightAt(...WALL.at(18, 5)), ctx.G().heightAt(...WALL.at(2, 6)))); })(), FACE = atan2(WALL.s, -WALL.c); // looking at the wall
  const at = { point: null, L: { x: 0, y: 0, z: 0 }, R: { x: 0, y: 0, z: 0 }, FL: { x: 0, y: 0, z: 0 }, FR: { x: 0, y: 0, z: 0 } }; at.point = at.L;
  const doing = { do: 'ttuk_climb', side: 'R', still: true, off: true, upright: true, arg: {}, at };
  async function up(i, allowed) {
    const s = ctx.st, route = ROUTES[i]; if (!wallOpen(D, ctx.hour)) { ctx.say('인공암벽장은 {a}시부터 {b}시까지 열어요.', { a: D.wall.from, b: D.wall.to }); return; } if (onWall || s.seat) return;
    await import('../people/gestures.js').then(m => { m.GESTURES.ttuk_climb ||= { name: 'ttuk_climb', seconds: 0, ease: .12, need: null, run: pose }; }).catch(() => {}); if (dead || onWall || !allowed() || !wallOpen(D, ctx.hour) || abs(P.y - base()) >= 3 || !ropes()) return;
    if (!waiver && !S().waiver) { S().waiver = 1; ctx.keep(); ctx.say('이용 신청서를 쓰고 안전벨트와 줄을 확인했어요. 앞, 왼쪽, 오른쪽으로 다음 홀드를 골라요.'); } else ctx.say('손힘이 떨어지면 큰 홀드에서 쉬어 가세요.'); waiver = true;
    const [a, b] = wallLocal(P.x, P.z); onWall = { i, route, c: climber(), phase: 'up', from: { x: P.x, y: P.y, z: P.z }, k: 0, a: route.a, h: 0, v: 0, a0: a, b0: b, view: takeSeat(ctx, hang, 5, .12), px: P.x, pz: P.z, mark: -1 }; s.camYaw = FACE + PI - .5; ctx.cue('suit_clink', .4);
  }
  function pose(o) {
    const A = o.arg || {}; if (!A.L || !A.FL) return; o.head(-.28); for (const [k, f] of [['L', A.FL], ['R', A.FR]]) o.foot(k, f, null, o.w, [k === 'L' ? .75 : -.75, .35, .7]);
    for (const k of 'LR') o.hand(k, { point: A[k], palm: [0, -.45, 1], fingers: [0, 1, .15], pole: [.9, -.8, -.1], hand: 'cup', via: 'grip' });
  }
  const setPoint = (p, f, a, h, out) => { const q = facePoint(f, a, h, out); p.x = q[0]; p.y = base() + h; p.z = q[2]; };
  function hang(dt) {
    const w = onWall, s = ctx.st, g = ctx.G(); if (!w || !w.view.active() || hypot(P.x - w.px, P.z - w.pz) > 4) { letGo(false); return false; } dt = min(.1, dt || 0); const k = g.keys, r = w.route, f = FACETS[r.f], H = r.holds, c = w.c; w.k = min(1, w.k + dt / .6);
    if (w.phase === 'up') {
      const dx = (pressed(k, 'KeyD', 'ArrowRight') ? 1 : 0) - (pressed(k, 'KeyA', 'ArrowLeft') ? 1 : 0), u = pressed(k, 'KeyW', 'ArrowUp') ? 1 : 0, ev = w.k < 1 ? '' : climb(c, r, dt, dx, u);
      if (ev === 'grab') ctx.cue('step_land', .16); else if (ev === 'top') reached(); else if (ev === 'fall') { w.phase = 'fall'; w.v = 0; w.catch = max(.4, w.h - 1.5); ctx.cue('suit_clink', .6); ctx.say('손에 힘이 풀렸어요. 줄이 잡아 줘요.'); }
    }
    const m = c.move, e = m ? m.k * m.k * (3 - 2 * m.k) : 0, spotOf = i => { const [a, h] = H[c.hands[i]]; if (!m || m.hand !== i) return [a, h, .1]; const B = H[m.to]; return [a + (B[0] - a) * e, h + (B[1] - h) * e, .1 + .14 * sin(PI * e)]; }, L = spotOf(0), R = spotOf(1); // hand 0 is the left one
    let want = max(0, (L[1] + R[1]) / 2 - 1.62); if (w.phase === 'up') { w.h += (want - w.h) * min(1, dt * 7); w.a += ((L[0] + R[0]) / 2 - w.a) * min(1, dt * 7); } else if (w.phase === 'fall') { w.v += 9.8 * dt; w.h -= w.v * dt; if (w.h <= w.catch) { w.h = w.catch; w.phase = 'down'; w.v = 0; } } else if (w.phase === 'down') { w.wait = (w.wait || 0) + dt; if (w.wait > (c.top ? 1.6 : .5)) w.h -= 2.1 * dt; if (w.h <= 0) { letGo(true); return true; } }
    const out = w.phase === 'up' ? .36 : .62 + .12 * sin((w.wait || 0) * 2), q = facePoint(r.f, w.a, w.h + 1, out), x = w.from.x + (q[0] - w.from.x) * w.k, z = w.from.z + (q[2] - w.from.z) * w.k, gy = g.heightAt(x, z), y = max(gy, base() + w.h);
    P.set(x, y, z); w.px = x; w.pz = z; s.yaw = FACE; s.vy = 0; s.onGround = w.phase === 'up' ? w.h < .05 : true; s.onGround = true; const who = g.getPerson?.(); if (who) { who.position.copy(P); who.rotation.set(0, FACE, 0); } g.velVec?.set(0, 0, 0);
    if (w.phase === 'up') { setPoint(at.L, r.f, ...L); setPoint(at.R, r.f, ...R); } else for (const p of [at.L, at.R]) { p.x = x - WALL.c * (p === at.L ? -.06 : .06) + WALL.s * .2; p.z = z - WALL.s * (p === at.L ? -.06 : .06) - WALL.c * .2; p.y = y + 1.45; }
    // the feet stand on holds a little below, or on the panel
    const step = m ? sin(PI * e) * .06 : 0; for (const [p, d, i] of [[at.FL, -.17, 0], [at.FR, .17, 1]]) { const h = y - base() + (w.phase === 'up' && w.h > .1 ? .2 + (i ? .2 : 0) * (round(w.h / .45) & 1 ? 1 : -.6) + step : .1); setPoint(p, r.f, w.a + d, h, w.h > .1 || w.phase !== 'up' ? .16 : .36); }
    // rope from the ring at the top to the belt, and a mark round the hold that comes next
    const T = r.top + .5, [tx, , tz] = facePoint(r.f, r.a, T, .28), ty = base() + T, by = y + 1, dx = x - tx, dz = z - tz, dy = ty - by, l = hypot(dx, dy, dz); M.p.set(x, by, z); M.s.set(.022, l, .022); M.q.setFromUnitVectors(M.v ||= new ctx.THREE.Vector3(0, 1, 0), (M.d ||= new ctx.THREE.Vector3()).set(-dx / l, dy / l, -dz / l)); rope.setMatrixAt(0, M.m.compose(M.p, M.q, M.s)); rope.instanceMatrix.needsUpdate = true;
    let nx = -1; if (w.phase === 'up' && !m) { const hand = H[c.hands[0]][1] <= H[c.hands[1]][1] ? 0 : 1; nx = nextHold(r, c.hands, hand, 0, 1); if (nx < 0) nx = nextHold(r, c.hands, 1 - hand, 0, 1); } else if (m) nx = m.to;
    if (nx !== w.mark) { w.mark = nx; for (let i = 0; i < 4; i++) { if (nx < 0) { put(rope, 1 + i, 0, -999, 0, 0, 0); continue; } const [a, h] = H[nx], u = [[0, .19], [0, -.21], [.21, 0], [-.21, 0]][i], p = facePoint(r.f, a + u[0], h + u[1], .1); put(rope, 1 + i, p[0], base() + h + (u[0] ? -.2 : u[1]), p[2], WALL.yaw, u[0] ? .035 : .45, u[0] ? .42 : .035, .035); } }
    return true;
  }
  hang.focusY = 1.2; hang.doing = doing;
  function reached() {
    const w = onWall, o = S(), t = w.c.t, key = 'climb_' + w.route.id, old = o[key] || 0; w.phase = 'down'; if (!old || t < old) o[key] = +t.toFixed(2); ctx.keep(); ctx.cue(old ? 'race_cp' : 'reward', .5); ctx.cue('lift_ding', .5);
    if (!old) { ctx.say('완등! {t}초 걸렸어요. 줄을 타고 천천히 내려가요.', { t: t.toFixed(1) }); ctx.xp([15, 25, 40][w.i], '뚝섬 인공암벽 완등'); } else if (t < old) ctx.say('완등! {t}초로 내 기록을 줄였어요. 지난 기록은 {b}초였어요.', { t: t.toFixed(1), b: old.toFixed(1) }); else ctx.say('완등! {t}초 걸렸어요. 내 최고 기록은 {b}초예요.', { t: t.toFixed(1), b: old.toFixed(1) });
    ctx.st.camYaw = FACE + PI * .57; // the view turns to the side, along the face and over the park; behind the climber is the wall
  }
  function letGo(landed) { const w = onWall, s = ctx.st; if (!w) return; onWall = null; if (w.view.release() && hypot(P.x - w.px, P.z - w.pz) < 4) { if (w.c.top) s.camYaw = FACE + PI - .5; const f = FACETS[w.route.f], [x, z] = WALL.at(w.route.a, f.b + 1.1); P.set(x, ctx.G().heightAt(x, z), z); s.vy = 0; s.onGround = true; } if (landed) ctx.cue('step_land', .3); rope = drop(rope); }

  return {
    near(x, z, out) {
      if (!ctx.G().streamer) return; const add = (px, pz, r, icon, label, run, o) => { const d = hypot(px - x, pz - z); if (d <= r) out.push({ kind: 'sight', x: px, z: pz, d, r, icon, label, run: onFoot(ctx, px, pz, r, run), ...o }); };
      if (ride) { const r = ride; out.push({ kind: 'sight', x, z, d: 0, r: 2, low: -1, icon: '🛷', label: ctx.tr('튜브에서 내리기'), run: () => { if (ride === r) stop(false); } }); return; }
      if (onWall) { const w = onWall; if (w.phase === 'up') out.push({ kind: 'sight', x, z, d: 0, r: 2, low: -1, icon: '🧗', label: ctx.tr('줄 타고 내려오기, 손힘 {n}%', { n: round(w.c.grip * 10) * 10 }), run: () => { if (onWall === w && w.phase === 'up') w.phase = 'down'; } }); return; }
      if (!ctx.foot) return;
      if (hillStands(D, korea().md) && ground() != null) {
        const st = state(), t = st === 'open' && ticket(), [s, b] = local(x, z), [bx, bz] = HILL.at(39, 19.2), [rx, rz] = HILL.at(43, 13.9);
        if (!t) add(bx, bz, 2.6, '🎫', st === 'open' ? ctx.tr('눈썰매 입장권 사기 ({n}원)', { n: D.sled.won.toLocaleString('en-US') }) : ctx.tr('눈썰매장 안내 보기'), buy);
        if (towing) add(rx, rz, 2.6, '🛟', ctx.tr('튜브 돌려놓기'), () => { towing = false; drawIdle(); ctx.cue('step_land', .3); });
        else add(rx, rz, 2.6, '🛟', ctx.tr('튜브 끌고 가기'), () => { const q = state(); if (q !== 'open') return closed(q); if (!ticket()) return ctx.say('먼저 매표소에서 입장권을 사 주세요.'); if (!tubes()) return; towing = true; tow.x = P.x + HILL.s; tow.z = P.z - HILL.c; tow.y = P.y; ctx.cue('step_land', .3); ctx.say('튜브를 끌고 계단으로 올라가세요. 출발선은 언덕 위에 있어요.'); });
        if (s > HILL.back && s < 1 && abs(b) < HILL.hw && P.y > Y + HILL.top - .8) out.push({ kind: 'sight', x, z, d: 0, r: 2, low: -1, icon: '🛷', label: towing ? ctx.tr('튜브에 앉아 출발하기') : ctx.tr('눈썰매 타기'), run: onFoot(ctx, x, z, 2, () => (towing ? start() : ctx.say(st === 'open' ? '튜브가 있어야 해요. 매표소 옆에서 가져오세요.' : '지금은 슬로프를 쓸 수 없어요.'))) });
      }
      for (const [i, r] of ROUTES.entries()) { const f = FACETS[r.f], [px, pz] = WALL.at(r.a, f.b + 1); if (abs(P.y - base()) < 3) add(px, pz, 2, '🧗', ctx.tr(['초급 벽 오르기 (무료)', '중급 벽 오르기 (무료)', '상급 벽 오르기 (무료)'][i]), allowed => up(i, allowed)); }
    },
    tick(dt, P0) {
      if (ride && !ride.view.active()) stop(false); if (onWall && !onWall.view.active()) letGo(false);
      const d = hypot(P0.x - HILL.x, P0.z - HILL.z), near = d < 170 && hillStands(D, korea().md) && ground() != null; crewT -= dt; if (crewT <= 0) { crewT = 1; if (near || crew) people(near && state() === 'open'); const h = near && (towing || crew || ride); if (h) tubes(); else if (mesh && !ride) mesh = drop(mesh); if (towing && d > 200) { towing = false; drawIdle(); } if (!ride && crew && mesh) { others.forEach((o, i) => { if (o.s !== -.6 && d > 25) Object.assign(o, rider(LANES[i], i)); }); rest(); others.forEach((o, i) => drawRider(1 + i, o)); } }
      if (!mesh) return; if (!crew && !ride && lastHour !== 0) { lastHour = 0; for (let i = 1; i < 4; i++) put(mesh, i, 0, -999, 0, 0, 0); } else if (crew || ride) lastHour = 1;
      if (ride) { drawRider(0, ride.me); others.forEach((o, i) => { drawRider(1 + i, o); if (crew) seatRider(crew[i], o); }); }
      else {
        if (lastHour === 1 && others.some(o => o.v > .05)) others.forEach((o, i) => { slide(o, min(dt, .03), 0, 0, 1); drawRider(1 + i, o); if (crew) seatRider(crew[i], o); });
        if (towing) { if (!ctx.foot) { if (ctx.st.mode !== 'walk') { towing = false; drawIdle(); } return; } const dx = tow.x - P.x, dz = tow.z - P.z, l = hypot(dx, dz) || 1, L = 1.35; if (l > 12) { tow.x = P.x + dx / l; tow.z = P.z + dz / l; } else if (l > L) { tow.x = P.x + dx / l * L; tow.z = P.z + dz / l * L; } const y = ctx.G().surfaceAt(tow.x, tow.z, P.y + .4, 1.4); if (Number.isFinite(y) && abs(y - P.y) < 1.6) tow.y += (y - tow.y) * min(1, dt * 14); if (l > L) tow.yaw = atan2(dx, dz); put(mesh, 0, tow.x, tow.y + .02, tow.z, tow.yaw, 1); }
      }
      snow(dt);
    },
    leave() { stop(false); letGo(false); towing = false; people(false); mesh = drop(mesh); rope = drop(rope); Y = null; },
    dispose() { this.leave(); dead = true; },
    get ride() { return ride; }, get wall() { return onWall; }, get towing() { return towing; }, D,
  };
}
