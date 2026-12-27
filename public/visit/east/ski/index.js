// Yongpyong in Pyeongchang: rent skis or a board at the base, buy a lift ticket, ride a chair up along the mapped lift and come down the
// mapped run on the real ground. Gravity, friction and the air do the rest: the hill decides how fast it gets.
//   Wakes within reach of the resort and builds one mesh (board, rack, the gear on the feet, the nearest pylons, ropes and chairs) and one
//   sheet of made snow (snow.js). Only what is near the player is placed; nothing here runs or is fetched anywhere else in the country.
//   What is real and what is estimated: plan.js.
import * as R from './plan.js';
import { board, rack, ski, pole, snowboard, pylon, rope, chair, cabin } from './build.js';
import { createSnow, WIDE, LIFT } from './snow.js';
import { createSite } from '../site.js';
import { startRide } from '../ride.js';
import { dateOf } from '../when.js';
import { sound } from '../sound.js';

const BOARD = 0, RACK = 1, SKI = 2, POLE = 4, DECK = 6, POST = 7, POSTS = 14, WIRE = POST + POSTS, WIRES = 28, CHAIR = WIRE + WIRES, CHAIRS = 12, CABIN = CHAIR + CHAIRS, CABINS = 6, COUNT = CABIN + CABINS;
const { sin, cos, PI, hypot, atan2, min, max, floor, round, abs } = Math, LEFT = ['KeyA', 'ArrowLeft'], RIGHT = ['KeyD', 'ArrowRight'], GO = ['KeyW', 'ArrowUp'], STOP = ['KeyS', 'ArrowDown'], SEAT = .46;

/** the same module at another resort: list.js names it */
export const resort = id => ({ create: K => create(K, id) });

export async function create(K, id = R.HOME) {
  const { G } = K, D = await fetch(new URL(`data/ski/${id}.json`, document.baseURI), { signal: K.signal }).then(r => { if (!r.ok) throw new Error('ski ' + r.status); return r.json(); });
  const { runs, lifts } = R.layout(D), at = K.xz(...(D.base || [R.LAT, R.LON])), name = D.name || '', spot = {}, q = {}, w = {}, wrist = { L: null, R: null, of: null };
  // packed snow round both stations of every lift (the radius is an estimate)
  const pads = lifts.flatMap(l => [l.line.at(0, {}), l.line.at(l.line.length, {})].map((e, i) => [e.x + e.u * (i ? 6 : -6), e.z + e.v * (i ? 6 : -6), 30]));
  const high = (x, z) => G().heightAt(x, z), down = k => k.some(c => G().keys?.has(c)), gauge = l => R.GAUGE * l.rule.high / 9.5;
  let y0 = 0, season = false, snow = null, glide = null, lift = null, clockL = 0, tick = 0, look = 0, near = null, swish = 0, onRun = true, lastRun = null, bones = null, last = null;
  const S = createSite(K, {
    at, r: 70, seen: (D.reach || 2600) + 2600, phase: S => (R.inSeason(S.day, id) ? 1 : 0),
    *build(S, T) {
      season = R.inSeason(S.day, id); y0 = S.ground(...at);
      // on the snow before the ski house: beside the lower station of the lift that starts nearest to it
      const low = lifts.map(l => l.line.at(0, {})).sort((a, b) => hypot(a.x - at[0], a.z - at[1]) - hypot(b.x - at[0], b.z - at[1]))[0], face = atan2(low.u, low.v);
      const put = (k, f, side, r) => { const p = S.clear(low.x - low.u * f + low.v * side, low.z - low.v * f - low.u * side, r, 50); spot[k] = { x: p[0], z: p[1], y: S.ground(...p) - y0 }; }; put('board', 16, -9, 1.6); put('rack', 20, 6, 2.4); yield;
      board(T, BOARD); rack(T, RACK); ski(T, SKI, 0xd8362c); ski(T, SKI + 1, 0xd8362c); pole(T, POLE); pole(T, POLE + 1); snowboard(T, DECK, 0x2f6fc4); yield;
      for (let i = 0; i < POSTS; i++) pylon(T, POST + i, R.GAUGE); for (let i = 0; i < WIRES; i++) rope(T, WIRE + i); yield;
      for (let i = 0; i < CHAIRS; i++) chair(T, CHAIR + i, R.LIFT.chair_lift.hang); yield; for (let i = 0; i < CABINS; i++) cabin(T, CABIN + i, R.LIFT.gondola.hang); yield;
      S.mesh(COUNT, at[0], y0, at[1], { reach: 5400 }); bones = S.R.mesh.skeleton.boneMatrices;
      S.R.put(BOARD, spot.board.x - at[0], spot.board.y, spot.board.z - at[1], face + PI); S.R.put(RACK, spot.rack.x - at[0], spot.rack.y, spot.rack.z - at[1], face + PI);
      S.block(spot.rack.x, spot.rack.z, 1.7, .3, face, y0 + spot.rack.y + 2.2);
      if (season) snow = createSnow({ THREE: K.THREE, G, show: K.show, drop: K.drop }, runs, pads);
    },
    step(S, dt) {
      const p = S.P; if (snow) snow.step(dt, p); if (R.session(S.day, id) || lift) clockL += dt * (lift && down(GO) ? R.HURRY : 1);
      if ((tick -= dt) <= 0) { tick = .5; place(p); }
      chairs(); gear();
    },
    offers(S, offer) {
      const p = S.P, b = spot.board, r = spot.rack, k = K.kept, mine = k.gear?.n === S.day.n ? k.gear.k : '';
      if (glide) { if (glide.v < 1.5 && !glide.air) { offer(p.x, p.z, 1.5, '🧦', mine === 'ski' ? '스키 벗기' : '보드 벗기', () => S.ride?.stop()); board1(offer, p); } return; }
      if (lift) return;
      offer(b.x, b.z, 2.6, '🎿', '스키장 안내 보기', about);
      if (!season) return;
      if (!(k.pass > R.clock(S.day))) offer(b.x, b.z, 2.6, '🎫', '리프트권 사기 (4시간 {won}원)', pass, { won: R.PRICE.pass.toLocaleString('en-US') });
      if (!mine) { offer(r.x, r.z, 2.8, '🎿', '스키 빌리기 ({won}원)', () => rent('ski'), { won: R.PRICE.rent.toLocaleString('en-US') }); offer(r.x, r.z, 2.8, '🏂', '스노보드 빌리기 ({won}원)', () => rent('board'), { won: R.PRICE.rent.toLocaleString('en-US') }); }
      else { offer(r.x, r.z, 2.8, '↩️', '장비 반납하기', back); if (onSnow(p)) offer(p.x, p.z, 1.5, mine === 'ski' ? '🎿' : '🏂', mine === 'ski' ? '스키 신기' : '보드 신기', () => wear(mine)); }
      board1(offer, p);
    },
    leave() { snow?.dispose(); snow = null; glide = lift = near = bones = null; },
  });
  /** the lower station of a lift within reach */
  function board1(offer, p) { for (const l of lifts) { const a = l.line.at(0, q); if (hypot(a.x - p.x, a.z - p.z) < 14) offer(a.x, a.z, 14, l.kind === 'gondola' ? '🚠' : '🚡', l.kind === 'gondola' ? '{name} 타기' : '{name} 리프트 타기', () => ride(l), { name: l.name || '' }); } }
  const onSnow = p => season && (runs.some(r => r.line.near(p.x, p.z).d < 90) || pads.some(c => hypot(c[0] - p.x, c[1] - p.z) < c[2] + 30));

  // ---- money
  function about() {
    const d = S.day, k = K.kept; if (!season) { const a = dateOf(R.first(d.y, id)); return K.say('🎿 {name}: 지금은 쉬는 철입니다. 다음 시즌은 {m}월 {d}일쯤 엽니다', { name, m: a.m, d: a.d }); }
    const open = R.session(d, id), left = k.pass > R.clock(d) ? Math.ceil((k.pass - R.clock(d)) * 60) : 0;
    K.say(open ? '🎿 {name}: 슬로프 {runs}면, 리프트 {lifts}기. 주간 8시 30분~16시 30분, 야간 18시~22시. {pass}' : '🎿 {name}: 지금은 정설 시간입니다. 주간 8시 30분~16시 30분, 야간 18시~22시. {pass}', { name, runs: runs.filter(r => r.name).length || runs.length, lifts: lifts.length, pass: left ? K.L('리프트권 {n}분 남음', { n: left }) : K.L('리프트권 없음') });
  }
  async function pass() { if (!R.session(S.day, id)) return K.say('🎫 지금은 리프트가 쉽니다. 주간 8시 30분, 야간 18시에 다시 돕니다'); if (!await K.pay(R.PRICE.pass)) return K.say('💸 돈이 모자랍니다'); K.kept.pass = R.clock(S.day) + R.PASS_HOURS; K.save(); sound('chae', .3); K.say('🎫 리프트권을 샀습니다. 지금부터 4시간 동안 탈 수 있습니다'); }
  async function rent(k) { if (!await K.pay(R.PRICE.rent)) return K.say('💸 돈이 모자랍니다'); K.kept.gear = { k, n: S.day.n }; K.save(); sound('chae', .3); K.say(k === 'ski' ? '🎿 스키와 폴을 빌렸습니다. 눈 위에서 신고, 리프트를 타고 올라가세요' : '🏂 스노보드를 빌렸습니다. 눈 위에서 신고, 리프트를 타고 올라가세요'); }
  function back() { K.kept.gear = null; K.save(); K.say('↩️ 장비를 반납했습니다'); }

  // ---- down the hill
  /** something else moved the player (a jump on the map, a taxi, a quest): the ride lets go instead of pulling them back */
  const jumped = o => { const p = G().st.pos; return hypot(p.x - o.x, p.z - o.z) > 40; };
  function wear(kind, silent) {
    const st = G().st, g = R.createGlide(kind, st.pos.x, st.pos.z, st.yaw, high), arg = { lean: 0, tuck: 0, plough: 0, air: 0, down: 0 }; let falls = 0;
    const r = startRide(S, {
      sit: 0, doing: kind === 'ski' ? 'ski' : 'snowboard', arg, free: Infinity,
      place(dt, o) {
        if (jumped(o)) return false;
        const px = g.x, pz = g.z; g.step(dt, (down(LEFT) ? 1 : 0) - (down(RIGHT) ? 1 : 0), down(GO) ? 1 : down(STOP) ? -1 : 0, onRun ? 0 : .3);
        const hit = g.v > .5 && G().streamer?.collider?.hits?.(w3(g.x, g.y, g.z), .35); if (hit) g.bump(px, pz);
        if ((g.falls || 0) > falls) { falls = g.falls; sound('slosh', .5); K.say(hit ? '💥 부딪혀 넘어졌습니다. 천천히 일어납니다' : '❄️ 착지가 거칠어 넘어졌습니다'); }
        o.x = g.x; o.y = g.y; o.z = g.z; o.yaw = g.yaw; arg.lean = g.lean; arg.tuck = g.tuck; arg.plough = g.plough; arg.air = g.air > 0 ? 1 : 0; arg.down = g.fell > 0 ? 1 : 0;
        // the view swings in behind once the hand has left it alone for a moment
        if (performance.now() - (st.lastMouse || 0) > 1500 && g.v > 2) { const d = g.yaw + PI - st.camYaw; st.camYaw += atan2(sin(d), cos(d)) * min(1, dt * 2.2); }
        if (g.spray > .45 && (swish -= dt) < 0) { swish = .5; sound('slosh', .12 + .2 * g.spray); }
        return true;
      },
      leave() { if (glide === g) glide = null; if (!silent || g.far > 30) told(g); },
    });
    if (!r) return; glide = g; look = 0; lastRun = null;
    if (!silent && !K.kept.told) { K.kept.told = 1; K.save(); K.say(S.touch ? '🎿 스틱을 좌우로 기울여 돌고, 앞으로 밀면 웅크려 빨라지고, 뒤로 당기면 멈춥니다' : '🎿 A와 D로 돌고, W로 웅크려 빨라지고, S로 멈춥니다. 멈춘 뒤 E로 벗습니다'); }
  }
  function told(g) {
    if (g.far < 30) return; const k = K.kept, v = round(g.top * 3.6), far = round(g.far), fall = round(g.drop); k.fast = max(k.fast || 0, v); k.far = (k.far || 0) + far; k.drop = (k.drop || 0) + fall; K.save();
    K.say(S.once('run', 40) ? '🎿 오늘 첫 활강! {far}m를 내려왔고 {fall}m 낮아졌습니다. 가장 빠를 때 시속 {v}km' : '🎿 {far}m를 내려왔고 {fall}m 낮아졌습니다. 가장 빠를 때 시속 {v}km', { far, fall, v });
  }
  const v3 = { x: 0, y: 0, z: 0 }, w3 = (x, y, z) => { v3.x = x; v3.y = y; v3.z = z; return v3; };

  // ---- up the hill
  /** height of the rope over s metres of a lift: straight from pylon to pylon, low over the two stations */
  function ropeY(l, s) {
    const P = l.posts, L = l.line.length, end = l.rule.hang + .55; let a = { s: 0, y: l.y0 ?? 0 }, b = { s: L, y: l.y1 ?? 0 }, ya = a.y + end, yb = b.y + end;
    for (const p of P) { if (p.s <= s) { a = p; ya = (p.y ?? 0) + l.rule.high; } else { b = p; yb = (p.y ?? 0) + l.rule.high; break; } }
    return ya + (yb - ya) * (b.s > a.s ? (s - a.s) / (b.s - a.s) : 0);
  }
  /** twice a second: the ground under what is near, and which pylons and ropes are shown */
  function place(p) {
    if (!bones) return; const Rg = S.R, list = [], spans = []; let best = 320; near = lift?.l || null;
    for (const l of lifts) {
      const n = l.line.near(p.x, p.z); if (n.d > 900) continue; if (!lift && n.d < best) { best = n.d; near = l; }
      const a = l.line.at(0, q); l.y0 = high(a.x, a.z); l.dir = atan2(a.u, a.v); const b = l.line.at(l.line.length, q); l.y1 = high(b.x, b.z);
      const N = [{ s: 0, x: a.x, z: a.z, y: l.y0, end: true }, ...l.posts, { s: l.line.length, x: b.x, z: b.z, y: l.y1, end: true }];
      N.forEach((o, i) => {
        const d = hypot(o.x - p.x, o.z - p.z); if (d < 700 && !o.end) { o.y = high(o.x, o.z); list.push({ d, o, l }); }
        if (i) { const m = N[i - 1], md = hypot((o.x + m.x) / 2 - p.x, (o.z + m.z) / 2 - p.z); if (md < 700) spans.push({ d: md, a: m, b: o, l }); }
      });
    }
    list.sort((a, b) => a.d - b.d); spans.sort((a, b) => a.d - b.d);
    for (let i = 0; i < POSTS; i++) { const e = list[i]; if (!e) { Rg.hide(POST + i); continue; } Rg.put(POST + i, e.o.x - at[0], e.o.y - y0, e.o.z - at[1], e.l.dir, 0, 0, e.l.rule.high); }
    for (let i = 0; i < WIRES / 2; i++) {
      const e = spans[i]; if (!e) { Rg.hide(WIRE + 2 * i, 2); continue; }
      const { a, b, l } = e, top = o => o.y + (o.end ? l.rule.hang + .55 : l.rule.high), dx = b.x - a.x, dy = top(b) - top(a), dz = b.z - a.z, len = hypot(dx, dz) || 1, nx = dz / len, nz = -dx / len, g = gauge(l);
      const l3 = hypot(len, dy);          // x: across, y: square to the rope, z: along it and as long as the span
      for (const side of [0, 1]) {
        const o = (WIRE + 2 * i + side) * 16, k = side ? -g : g;
        bones[o] = nx; bones[o + 1] = 0; bones[o + 2] = nz; bones[o + 3] = 0; bones[o + 4] = dy * nz / l3; bones[o + 5] = len / l3; bones[o + 6] = -dy * nx / l3; bones[o + 7] = 0;
        bones[o + 8] = dx; bones[o + 9] = dy; bones[o + 10] = dz; bones[o + 11] = 0; bones[o + 12] = a.x + nx * k - at[0]; bones[o + 13] = top(a) - y0; bones[o + 14] = a.z + nz * k - at[1]; bones[o + 15] = 1;
      }
    }
    if (glide) { const hit = R.runAt(runs, glide.x, glide.z, WIDE / 2 + 8); onRun = !!hit || runs.some(r => r.line.near(glide.x, glide.z).d < WIDE / 2 + 8) || pads.some(c => hypot(c[0] - glide.x, c[1] - glide.z) < c[2] + 8); if (hit && hit !== lastRun && glide.v > 2) { lastRun = hit; K.say('⛷️ {name} 슬로프 ({grade}, {m}m)', { name: hit.name, grade: K.L(R.gradeOf(hit)), m: hit.length }); } }
  }
  /** each frame: the chairs of the nearest lift, on both ropes */
  function chairs() {
    if (!bones) return; const Rg = S.R, l = near, pool = l?.kind === 'gondola' ? [CABIN, CABINS] : [CHAIR, CHAIRS], other = l?.kind === 'gondola' ? [CHAIR, CHAIRS] : [CABIN, CABINS];
    Rg.hide(other[0], other[1]); if (!l) return Rg.hide(pool[0], pool[1]);
    const L = l.line.length, gap = l.rule.gap, half = pool[1] / 2, p = S.P, me = lift ? lift.s : l.line.near(p.x, p.z).s, g = gauge(l), run = clockL * l.rule.v;
    for (let side = 0; side < 2; side++) {
      // up on the right hand rope, down on the other: m counts the chairs of one rope
      const along = side ? L - me - run : me - run, m0 = round(along / gap - (half - 1) / 2);
      for (let j = 0; j < half; j++) {
        const s0 = (m0 + j) * gap + run, s = side ? L - s0 : s0, b = pool[0] + side * half + j; if (s < 0 || s > L) { Rg.hide(b); continue; }
        const c = l.line.at(s, q), k = side ? -g : g; Rg.put(b, c.x + c.v * k - at[0], ropeY(l, s) - l.rule.hang - y0, c.z - c.u * k - at[1], l.dir + (side ? PI : 0));
      }
    }
  }
  function ride(l) {
    const d = S.day, k = K.kept; if (!R.session(d, id)) return K.say('🚡 리프트가 쉬는 시간입니다. 주간 8시 30분~16시 30분, 야간 18시~22시');
    if (!(k.pass > R.clock(d))) return K.say('🎫 리프트권이 없습니다. 스키하우스 앞 안내판에서 사세요');
    place(S.P); const kind = glide ? glide.kind : k.gear?.n === d.n ? k.gear.k : ''; if (glide) { const r = S.ride; glide = null; r.stop(); }
    // the next chair that comes through the station
    const m = Math.ceil(-clockL * l.rule.v / l.rule.gap), me = { l, s: 0, m, kind }, g = gauge(l), L = l.line.length; near = l;
    const r = startRide(S, {
      sit: l.kind === 'gondola' ? .45 : SEAT, doing: 'hands_lap', free: Infinity,
      place(dt, o) {
        if (jumped(o)) return false;
        me.s = m * l.rule.gap + clockL * l.rule.v; if (me.s >= L) return false; const c = l.line.at(me.s, w);
        o.x = c.x + c.v * g; o.z = c.z - c.u * g; o.y = ropeY(l, me.s) - l.rule.hang - (l.kind === 'gondola' ? 0 : SEAT); o.yaw = l.dir; return true;
      },
      leave(o) {
        if (lift === me) lift = null; if (me.s < L - 1) return;          // taken down on the way: stays where they hang
        // out of the station house, which the map draws as a building: the nearest open ground beyond it
        const c = l.line.at(L, w), st = G().st, [x, z] = S.clear(c.x + c.u * 12, c.z + c.v * 12, 1.2, 45);
        st.pos.set(x, high(x, z), z); st.yaw = l.dir; const names = [...new Set(runs.filter(r => r.name && hypot(r.pts[0] - x, r.pts[1] - z) < 160).map(r => r.name))];
        K.say(names.length ? '🏔️ {name} 정상 {y}m. 여기서 {runs} 슬로프가 시작합니다' : '🏔️ {name} 정상 {y}m', { name: l.name || '', y: round(st.pos.y), runs: names.slice(0, 3).join(', ') });
        if (me.kind) setTimeout(() => { if (S.on && !S.ride && !glide) wear(me.kind, true); }, 0);
      },
    });
    if (!r) return; lift = me; sound('wire', .3); if (!k.rode) { k.rode = 1; K.save(); K.say(S.touch ? '🚡 앉아서 올라갑니다. 스틱을 앞으로 밀고 있으면 빨리 갑니다' : '🚡 앉아서 올라갑니다. W를 누르고 있으면 빨리 갑니다'); }
  }

  // ---- what is on the feet and in the hands
  function gear() {
    const Rg = S.R; if (!glide) { Rg.hide(SKI, 5); last = null; return; }
    const g = glide, c = cos(g.yaw), s = sin(g.yaw), x = g.x - at[0], y = g.y - y0 + LIFT + .02, z = g.z - at[1], rx = g.air ? -.15 : -g.pitch;
    if (g.kind === 'board') { Rg.hide(SKI, 4); Rg.put(DECK, x, y, z, g.yaw + g.plough * 1.25, rx * cos(g.plough * 1.25), g.lean * .5); return; }
    Rg.hide(DECK); const V = g.plough * .3, flat = g.fell > 0 ? .5 : 0;
    Rg.put(SKI, x + c * .12, y, z - s * .12, g.yaw - V + flat, rx, g.lean * .6); Rg.put(SKI + 1, x - c * .12, y, z + s * .12, g.yaw + V - flat, rx, g.lean * .6);
    // the poles hang from the wrists of the body as it stood a frame ago, carried on by what the player moved since
    const body = G().getPerson?.(); if (!body) return Rg.hide(POLE, 2);
    if (wrist.of !== body) { wrist.of = body; wrist.L = body.getObjectByName('WristL') || null; wrist.R = body.getObjectByName('WristR') || null; }
    const b = body.position, mx = last ? b.x - last.x : 0, my = last ? b.y - last.y : 0, mz = last ? b.z - last.z : 0; last ||= { x: 0, y: 0, z: 0 }; last.x = b.x; last.y = b.y; last.z = b.z;
    ['L', 'R'].forEach((k, i) => { const o = wrist[k]; if (!o) return Rg.hide(POLE + i); const e = o.matrixWorld.elements; Rg.put(POLE + i, e[12] + mx - at[0], e[13] + my - y0 - .03, e[14] + mz - at[1], g.yaw, .85 + .4 * g.tuck, (i ? -1 : 1) * .12); });
  }
  return S.expose({ spot, runs, lifts, get glide() { return glide; }, get lift() { return lift; }, get snow() { return snow; }, get nearLift() { return near; }, wear, lift1: ride, rent, pass });
}
