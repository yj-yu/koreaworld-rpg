// Pedal boats (오리배) on the Han River: Ttukseom, Yeouido, Mangwon and Jamsil, and a kayak at Ttukseom in summer.
// Walk down the gangway to the first boat, E pays and gets in, forward pedals, left and right steer, run pedals hard. The river carries the boat a little,
// passing river buses rock it, buoys and the float line stop it softly. Buoys 1, 2, 3 and back to 1 is the time trial. E at the jetty gets out, E anywhere
// else calls the safety boat, which also comes when the 30 minutes are over. Prices, hours, seasons and what is estimated: ../data/sights/pedalo.json;
// rules and motion: pedalo-core.js; shapes: pedalo-shapes.js. Draw calls: the jetty with its boats and buoys 1, the boat of the player 1, none beyond 260 m.
// The wake is the one all boats share (../app-ext/scene-movers.js).
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { movers } from '../app-ext/scene-movers.js';
import { GESTURES } from '../people/gestures.js';
import { visitor } from '../lib/visitor.js';
import { walletHolder } from '../god/body-selection.js';
import * as R from './pedalo-core.js';
import { duck, kayak, tug, scene as still, LOOKS, CRANK, LEVER } from './pedalo-shapes.js';
const { sin, cos, min, max, abs, hypot, PI, exp } = Math, WY = R.WATER, SHOW = 230, HIDE = 260;

// Seated body: the feet go round with the cranks, one hand on the lever and one on the rail; in the kayak both hands on the paddle. arg: { ph, lever, craft }
const duckPose = o => {
  const a = o.arg; if (!a) return; const k = o.scale, sx = R.SEAT.duck[0], sz = R.SEAT.duck[2]; o.spine(.05 + a.push * .10, 0, .02 * sin(a.ph)); o.head(-.05 - a.push * .08, a.lever * .35);
  for (const [s, q] of [['L', 1], ['R', -1]]) { const f = a.ph + (q > 0 ? 0 : PI); o.foot(s, [q * .10, CRANK[0] - R.SEAT.duck[1] + .11 * cos(f) + .085 * k, CRANK[1] - sz + .11 * sin(f) - .075 * k], null, o.w, [q * .10, .9, .5]); }
  o.hand('R', { point: [-sx + a.lever * .09, LEVER[1] - R.SEAT.duck[1] - .02, LEVER[2] - sz - .06], palm: [-.9, -.2, 0], fingers: [-.1, .1, 1], pole: [.6, -1, -.4], hand: 'shaft', via: 'grip' });
  o.hand('L', { point: [.60 - sx, .74 - R.SEAT.duck[1], .10 - sz], palm: [-.2, -1, 0], fingers: [0, -.2, 1], pole: [.6, -1, -.4], hand: 'shaft', via: 'grip' });
};
const kayakPose = o => {
  const a = o.arg; if (!a) return; o.spine(.12, .22 * sin(a.ph)); o.head(-.08);
  for (const [s, q] of [['L', 1], ['R', -1]]) { o.foot(s, [q * .13, .13, .80 * o.leg], null, o.w, [q * .5, 1, .3]); const p = blade(a.ph, a.lever, q * .30); o.hand(s, { point: [p[0], p[1] - R.SEAT.kayak[1], p[2] - R.SEAT.kayak[2]], palm: [-.05, -1, .1], fingers: [-.05, -.1, 1], pole: [.7, -.8, -.3], hand: 'shaft', via: 'grip' }); }
};
/** the paddle: a point at u metres from its middle, in the frame of the kayak */
export function blade(ph, lever, u, o = [0, 0, 0]) { const tip = .52 * cos(ph) + lever * .15, sweep = .42 * sin(ph), c = cos(tip); o[0] = u * c * cos(sweep); o[1] = .56 - u * sin(tip); o[2] = .24 + u * c * sin(sweep); return o; }
GESTURES.pedalo ||= { name: 'pedalo', seconds: 0, run: duckPose, ease: .35, need: null };
GESTURES.pedalo_kayak ||= { name: 'pedalo_kayak', seconds: 0, run: kayakPose, ease: .35, need: null };

export async function create(ctx) {
  const { G, tr, say, cue, scene } = ctx, D = await fetch(new URL('data/sights/pedalo.json', globalThis.document.baseURI), { signal: ctx.signal }).then(r => r.json());
  ctx.signal?.throwIfAborted();
  const places = D.places.map(p => ({ ...p, F: R.frame(p) })), V = { x: 0, z: 0 };
  let reg = null, here = null, land = null, marks = null, body = null, hull = null, craft = '', parts = null, base = null, look = 0, ride = null, chip = null, forced = null, dead = false, light = 0;
  const month = () => forced?.month ?? ctx.month, hour = () => forced?.hour ?? ctx.hour, st = () => ctx.st;
  const own = () => { const g = G(); return g.keys; }, has = (...k) => k.some(c => own().has(c));

  // ---- what is drawn
  const drop = m => { if (m) { scene.remove(m); m.geometry.dispose(); } return null; };
  function show(p) {
    hide(); here = p; const f = p.F, bank = max(R.DECK.top, G().heightAt(p.root[0], p.root[1]) - WY + .04), S = ctx.sculpt(), shut = !!p.rest.includes(month()); p.bank = bank; p.shut = shut;
    marks = still(S, p, bank, { cover: shut }); land = ctx.mesh(S, 'pedalo-jetty'); land.position.set(f.x, WY, f.z); land.rotation.y = f.yaw; scene.add(land);
    reg = solidsOf(); if (reg) { body = reg.add(R.solids(p, bank, shut ? [...R.MOORED, R.BERTH.duck[0]] : R.MOORED)); reg.move(body, f.x, WY, f.z, f.fx, f.fz); }
    if (!shut) boat('duck'); range(); park();
  }
  function hide() { if (ride) end(true); land = drop(land); hull = drop(hull); craft = ''; if (body) reg.remove(body); reg = body = here = marks = parts = base = null; }
  function range() { if (!land || !marks) return; const k = craft === 'kayak'; land.geometry.setDrawRange(k || here.shut ? 0 : marks.berth, k ? marks.kayak : marks.end - (here.shut ? 0 : marks.berth)); }
  /** the boat of the player, the safety boat at the end of its corners */
  function boat(kind) {
    if (craft === kind) return; hull = drop(hull); craft = kind; const S = ctx.sculpt(); parts = kind === 'duck' ? duck(S, LOOKS[0], true) : kayak(S, true); parts.end = S.tris * 3; tug(S, 6.4);
    hull = ctx.mesh(S, 'pedalo'); hull.rotation.order = 'YXZ'; hull.geometry.setDrawRange(0, parts.end); hull.geometry.boundingSphere.radius = 12; const a = hull.geometry.attributes.position, q = kind === 'duck' ? [parts.lever, ...parts.pedals] : [parts.paddle];
    a.setUsage(G().THREE.DynamicDrawUsage); parts.from = min(...q.map(x => x.from)); parts.to = max(...q.map(x => x.to)); base = a.array.slice(parts.from * 3, parts.to * 3);
    if (kind === 'kayak') { parts.fromN = 0; } move(0, 0); scene.add(hull); range();
  }
  /** cranks, lever and paddle: a few hundred corners written anew */
  function move(ph, lever) {
    const a = hull.geometry.attributes.position, A = a.array, f = parts.from; let any = false;
    if (craft === 'duck') {
      for (const p of parts.pedals) { const t = ph + (p.k > 0 ? 0 : PI), dy = p.r * cos(t), dz = p.r * sin(t); for (let i = p.from * 3; i < p.to * 3; i += 3) { A[i + 1] = base[i - f * 3 + 1] + dy; A[i + 2] = base[i - f * 3 + 2] + dz; } }
      const l = parts.lever; for (let i = l.from * 3; i < l.to * 3; i += 3) { const b = i - f * 3; A[i] = base[b] + lever * .09 * max(0, (base[b + 1] - .34) / (LEVER[1] - .34)); } any = true;
    } else { const tip = .52 * cos(ph) + lever * .15, sw = .42 * sin(ph), ct = cos(tip), s = sin(tip), cs = cos(sw), ss = sin(sw); for (let i = f * 3; i < parts.to * 3; i += 3) { const b = i - f * 3, x = base[b], y = base[b + 1], z = base[b + 2], u = x * ct + y * s; A[i] = u * cs - z * ss; A[i + 1] = .56 - x * s + y * ct; A[i + 2] = .24 + u * ss + z * cs; } any = true; }
    if (any) { a.clearUpdateRanges?.(); a.addUpdateRange?.(f * 3, (parts.to - f) * 3); a.needsUpdate = true; }
  }
  function put(b) { hull.position.set(b.x, WY + b.y, b.z); hull.rotation.set(-b.pitch, b.yaw, b.roll); }
  function park() { if (!hull || !here) return; const o = here.F.out(...R.BERTH[craft], V), t = performance.now() / 1e3; hull.position.set(o.x, WY + .012 * sin(t * 1.3), o.z); hull.rotation.set(.004 * sin(t * 1.1), here.F.yaw, .012 * sin(t * 1.5)); }

  // ---- the ride. phase: in (stepping over), push (the attendant turns the bow out), free, tow, dock, out
  const seatAt = (b, kind, o) => { const [s, h, a] = R.SEAT[kind], fx = sin(b.yaw), fz = cos(b.yaw); o.x = b.x + a * fx + s * fz; o.z = b.z + a * fz - s * fx; o.y = WY + b.y + h - s * b.roll - a * b.pitch; return o; };
  function at(p, x, z, r) {
    const P = st().pos;
    return !dead && here === p && !ride && ctx.foot && abs(P.y - WY - R.DECK.top) <= 1.4 && hypot(x - P.x, z - P.z) <= r;
  }
  async function board(p, kind, current, quoted, arrival) {
    const { x, z } = p.F.out(...R.STEP[kind], {});
    const valid = () => current() && (arrival ? !dead && !ride && arrival() : at(p, x, z, 2.2));
    if (!valid()) return true; const s = R.state(p, kind, month(), hour()); if (!s.open) { closed(p, kind, s); return true; }
    // Opening while an hours notice is still on screen must not turn
    // that notice into a charge. Only a new, priced press can board.
    if (!quoted || board.busy) return true;
    board.busy = true;
    const allowed = () => valid() && R.state(p, kind, month(), hour()).open;
    try { if (!await ctx.pay(R.PRICE[kind], null, null, allowed) || !allowed()) return true; } finally { board.busy = false; }
    boat(kind); const o = p.F.out(...R.BERTH[kind], {}), b = R.fresh(o.x, o.z, p.F.yaw), g = G(), S = st(), P = S.pos;
    // Start the normal boarding motion at the deck, not through the handrail
    // from the shore. The trip is only needed for admission, not while sailing.
    if (arrival) { P.set(x, WY + R.DECK.top, z); S.vy = 0; S.onGround = true; }
    ride = { p, kind, b, current, floor: S.camFloor, phase: 'in', t: 0, left: RENTAL(), from: { x: P.x, y: P.y, z: P.z }, at: { x: P.x, y: P.y, z: P.z }, trial: R.trial(), sea: 0, seaT: 0, thud: 0, warned: false, creak: 0 };
    ride.doing = { sit: 0, do: '', side: 'R', upright: true, arg: { ph: 0, lever: 0, push: 0 }, fresh: true };
    const ctl = dt => control(ctl, dt); ctl.focusY = 1.05; ride.ctl = ctl; S.seat = ctl; S.lastMouse = -1e9; S.camPitch = .22; cue('step_run', .4); wake.on(ride);
    return true;
  }
  const RENTAL = () => forced?.rent ?? R.RENT;
  function closed(p, kind, s) {
    if (s.why === 'rest') say('겨울에는 오리배를 쉬어요. 배는 덮개를 씌워 묶어 두었습니다. {m}월에 다시 엽니다.', { m: s.month });
    else if (s.why === 'season') say('카약은 6월부터 8월까지만 빌려줍니다.');
    else say('지금은 문을 닫았어요. 오늘은 {a}시부터 {b}시까지 하고, 마지막 배는 닫기 전에 나갑니다.', { a: s.from, b: s.to });
  }
  /** ends the ride at once: the walker stands on the jetty again (stay: false) or wherever something else has taken them */
  function end(stay = false) {
    const r = ride; if (!r) return; ride = null; wake.off(); const S = st();
    if (S.seat === r.ctl) {
      S.seat = null;
      if (S.camFloor === WY + .7) S.camFloor = r.floor;
    }
    if (hull) hull.geometry.setDrawRange(0, parts.end);
    if (!stay) { const o = r.p.F.out(...R.STEP[r.kind], {}); S.pos.set(o.x, WY + R.DECK.top, o.z); S.vy = 0; S.onGround = true; }
    chip?.remove(); chip = null; if (hull && here) { move(0, 0); if (craft !== 'duck' && !here.shut) boat('duck'); park(); }
  }
  const near = r => { const f = r.p.F, [s, a] = R.BERTH[r.kind]; return hypot(f.side(r.b.x, r.b.z) - s, f.ahead(r.b.x, r.b.z) - a) < 6.5; };
  function dock() { const r = ride; if (r?.phase !== 'free') return true; r.phase = 'dock'; r.t = 0; r.o = { x: r.b.x, z: r.b.z, yaw: r.b.yaw }; const w = r.p.F.yaw; r.to = abs(R.wrap(r.b.yaw - w)) < PI / 2 ? w : R.wrap(w + PI); return true; }
  function call(late) { const r = ride; if (r?.phase !== 'free') return true; r.phase = 'tow'; r.chipT = 0; r.t = 0; hull.geometry.setDrawRange(0, Infinity); cue('boat_horn', .35); say(late ? '30분이 다 됐어요. 구조정이 선착장까지 끌어 줍니다.' : '구조정이 줄을 걸었어요. 선착장까지 끌어 줍니다.'); return true; }

  const smooth = t => t * t * (3 - 2 * t);
  // walking.js calls this instead of the walk while the player is in the boat
  function control(ctl, dt) {
    const r = ride, S = st(), g = G(); if (!r || r.ctl !== ctl) { if (S.seat === ctl) S.seat = null; return false; }
    if (!r.current() || S.seat !== ctl || S.mode !== 'walk' || dead || hypot(S.pos.x - r.at.x, S.pos.z - r.at.z) > 6) { end(true); return false; } // flown off or carried away
    dt = min(.1, max(0, dt || 0)); const b = r.b, f = r.p.F, area = r.p.area, A = r.doing.arg; r.t += dt; let go = 0, turn = 0, run = false;
    sea(r, dt);
    if (r.phase === 'free') {
      go = +has('KeyW', 'ArrowUp') - +has('KeyS', 'ArrowDown'); turn = +has('KeyA', 'ArrowLeft') - +has('KeyD', 'ArrowRight'); run = has('ShiftLeft', 'ShiftRight'); r.left -= dt; r.used = (r.used || 0) + dt;
      if (turn && !go && r.kind === 'kayak') go = .35;                                                      // a kayak turns by paddling
      R.step(b, dt, { go, turn, run, flow: r.p.flow, sea: r.sea, craft: r.kind }); hits(r, dt); race(r, dt);
      if (!r.warned && r.left < R.WARN && RENTAL() > R.WARN) { r.warned = true; say('5분 남았어요. 이제 선착장 쪽으로 돌아가세요.'); }
      if (r.left <= 0) call(true);
    } else if (r.phase === 'tow') {
      const o = f.out(R.BERTH[r.kind][0], r.kind === 'duck' ? 13 : 10, V); r.b.beat *= exp(-3 * dt); r.b.rud *= exp(-3 * dt); b.t += dt; b.roll = .02 * sin(b.t * 2) - b.w * .06; b.pitch = -.02; b.y = .015 * sin(b.t * 2.3);
      if (R.tow(b, dt, o) || r.t > 90) { hull.geometry.setDrawRange(0, parts.end); r.phase = 'free'; dock(); }
    } else if (r.phase === 'push') {
      const k = smooth(min(1, r.t / 3)), [s, a] = R.BERTH[r.kind], o = f.out(s, a + 4.4 * k, V); b.x = o.x; b.z = o.z; b.v = 1 * k; b.t += dt; b.roll = .02 * sin(b.t * 2.2) * k; b.y = .012 * sin(b.t * 1.7);
      if (r.t >= 3) { r.phase = 'free'; b.v = .8; say(r.kind === 'duck' ? '앞으로 페달을 밟고 왼쪽, 오른쪽으로 방향을 잡으세요. 1번 빨간 부표를 지나면 시간을 잽니다.' : '앞으로 노를 젓고 왼쪽, 오른쪽으로 방향을 잡으세요. 1번 빨간 부표를 지나면 시간을 잽니다.'); }
    } else if (r.phase === 'dock') {
      const T = max(1.6, hypot(r.o.x - f.out(...R.BERTH[r.kind], V).x, r.o.z - V.z) / 1.5), k = smooth(min(1, r.t / T)); f.out(...R.BERTH[r.kind], V); b.x = r.o.x + (V.x - r.o.x) * k; b.z = r.o.z + (V.z - r.o.z) * k; b.yaw = r.o.yaw + R.wrap(r.to - r.o.yaw) * k; b.beat *= exp(-3 * dt); b.t += dt; b.roll *= exp(-2 * dt); b.pitch *= exp(-2 * dt); b.y = .012 * sin(b.t * 1.7); b.rud *= exp(-3 * dt);
      if (r.t >= T) { r.phase = 'out'; r.t = 0; cue('hit_prop', .12); }
    }
    b.shown = b.shown ?? 0;
    put(b); move(b.ph, b.rud); const to = seatAt(b, r.kind, r.seat ||= {}); let k = 1;
    if (r.phase === 'in') { k = min(1, r.t / 1.5); if (k >= 1) { r.phase = 'push'; r.t = 0; cue('puddle', .3); } } else if (r.phase === 'out') { k = 1 - min(1, r.t / 1.4); if (k <= 0) { const first = r.used; end(); done(first); return false; } f.out(...R.STEP[r.kind], r.from); r.from.y = WY + R.DECK.top; }
    // over the side: a step down into the boat, then the body sinks into the seat
    const e = smooth(min(1, k * 1.5)), sit = smooth(max(0, k * 2.2 - 1.2)), P = S.pos; P.x = r.from.x + (to.x - r.from.x) * e; P.z = r.from.z + (to.z - r.from.z) * e; P.y = r.from.y + (to.y - r.from.y) * e + .22 * sin(PI * min(1, k * 1.5)); if (k >= 1) P.y = to.y;
    r.at.x = P.x; r.at.y = P.y; r.at.z = P.z; const face = b.yaw; S.yaw = k >= 1 ? face : S.yaw + R.wrap(face - S.yaw) * min(1, dt * 5); S.vy = 0; S.onGround = true; g.velVec?.set(0, 0, 0); S.walkPhase = 0;
    A.ph = b.ph; A.lever = b.rud; A.push = min(1, abs(b.beat) / 8.4); r.doing.sit = sit > .02 ? (r.kind === 'duck' ? .335 : .10) : 0; r.doing.do = sit > .5 ? (r.kind === 'duck' ? 'pedalo' : 'pedalo_kayak') : ''; ctl.doing = sit > .02 ? r.doing : null;
    const who = g.getPerson?.(), av = typeof g.avatar === 'function' ? g.avatar() : g.avatar; if (who) { who.position.copy(P); who.rotation.set(0, S.yaw, 0); } if (r.doing.sit) av?.sit?.(r.doing.sit);
    // the view swings in behind the boat unless somebody is looking round
    if (performance.now() - S.lastMouse > 1800) { S.camYaw += R.wrap(b.yaw + PI - S.camYaw) * min(1, dt * (r.phase === 'free' || r.phase === 'tow' ? 1.1 : 1.6)); S.camPitch += (.2 - S.camPitch) * min(1, dt * .8); }
    ctl.focusY = 1.05 + .15 * (1 - k); S.camFloor = WY + .7; tellTime(r); return true;
  }
  function hits(r, dt) {
    const b = r.b, C = R.CRAFT[r.kind]; let h = R.fence(b, r.p.F, r.p, C.r); const c = G().streamer?.collider, q = r.q ||= { x: 0, z: 0 }; q.x = b.x; q.z = b.z;
    const hit = c?.push?.(q, C.r, WY + .6); if (hit) { const d = hypot(q.x - b.x, q.z - b.z); if (d > 1e-4 && d < 3) h = max(h, R.bump(b, (q.x - b.x) / d, (q.z - b.z) / d, d)); }
    r.thud -= dt; if (h > .15 && r.thud < 0) { r.thud = .7; cue('hit_prop', min(.4, .1 + h * .2), b.x, b.z, { rate: .7 }); cue('puddle', .25); G().mobile?.buzz?.(12); }
    if (b.creak && abs(b.beat) > 1) { r.creak++; if (r.kind === 'kayak') cue('swim', .16, b.x, b.z, { rate: 1.1 + .1 * sin(r.creak) }); else { cue('gear', .05 + .03 * min(1, abs(b.beat) / 8), b.x, b.z, { rate: 1.7 + .12 * (r.creak % 2), lp: 1800 }); if (r.creak % 2) cue('puddle', .10, b.x, b.z, { rate: .8 }); } }
  }
  // river buses, sightseeing boats and the like: their waves arrive a little later than they are seen
  function sea(r, dt) {
    r.seaT -= dt; if (r.seaT <= 0) { r.seaT = .3; let w = 0; const B = G().hanWater?.boats; for (let i = 0; i < (B?.count || 0); i++) { const s = B.state(i); w = max(w, R.waves(s.v || 0, hypot(s.x - r.b.x, s.z - r.b.z))); } r.want = forced?.sea ?? w; }
    r.sea += ((r.want || 0) - r.sea) * min(1, dt * (r.want > r.sea ? .35 : .15));
  }
  function race(r, dt) {
    const q = r.trial, f = r.p.F, s = f.side(r.b.x, r.b.z), a = f.ahead(r.b.x, r.b.z);
    if (q.wait) {
      if (!R.rearm(q, s, a, r.p.course)) return;
      r.chipT = 0;
    }
    const ev = R.lap(q, dt, s, a, r.p.course);
    if (!ev) return;
    r.chipT = 0;
    const key = r.p.id + (r.kind === 'kayak' ? '-kayak' : '');
    if (ev === 'go') {
      const best = riderBest(key);
      cue('race_go', .35);
      if (best) say('2번 노란 부표로! 내 기록은 {b}초예요.', { b: best }, true);
      else say('출발! 2번 노란 부표로 가세요.');
    } else if (ev === 'mark') {
      cue('race_cp', .35);
      // Compare the same turn on consecutive laps of this rental only.
      // Never guess a split from a personal or shared finish time.
      const splits = r.splits ??= [], i = q.next - 2;
      const delta = Math.round((q.t - (splits[i] ?? q.t)) * 10) / 10;
      splits[i] = q.t;
      if (!delta) say(i === 0 ? '2번 통과! 다음은 3번 흰 부표입니다.' : '3번 통과! 1번 빨간 부표로 돌아가면 끝입니다.');
      else if (i === 0) say(delta < 0 ? '3번 흰 부표로! 지난 바퀴보다 {d}초 빨라요.' : '3번 흰 부표로! 지난 바퀴보다 {d}초 느려요.', { d: abs(delta) }, true);
      else say(delta < 0 ? '1번 빨간 부표로! 지난 바퀴보다 {d}초 빨라요.' : '1번 빨간 부표로! 지난 바퀴보다 {d}초 느려요.', { d: abs(delta) }, true);
    } else {
      const best = ctx.save('pedalo').best ||= {};
      const t = Math.round(q.done * 10) / 10, shared = best[key];
      const old = riderBest(key, t);
      if (!shared || t < shared) {
        best[key] = t; ctx.keep();
        ctx.xp(shared ? 15 : 25, '오리배 기록');
      }
      if (old === null) {
        cue('race_cp', .3);
        say('세 부표 완주! {t}초. 개인 기록은 저장하지 못했어요.', { t }, true);
      } else if (!old || t < old) {
        cue('race_fanfare', .4);
        say(old ? '새 기록 {t}초! 이전 {b}초' : '세 부표 완주! 첫 기록 {t}초', { t, b: old }, true);
      } else {
        cue('race_cp', .3);
        say('이번 {t}초, 내 최고 {b}초', { t, b: old }, true);
      }
    }
  }
  // The body switch and PC handoff already carry the full life state.
  // Do not assign old, shared laps to the first citizen who returns.
  function riderLife() {
    const g = G(), rider = typeof g.npc === 'function' ? g.npc() : g.npc;
    return walletHolder() === (rider?.life?.n?.uuid ?? 'me') ? g.life : null;
  }
  // undefined means a first lap. null means no verified rider record.
  function riderBest(key, t) {
    const life = riderLife();
    if (!life?.state || !life.save) return null;
    const book = life.state.pedaloBest;
    if (book !== undefined && (!book || typeof book !== 'object' || Array.isArray(book))) return null;
    const previous = book?.[key];
    if (previous !== undefined && !(Number.isFinite(previous) && previous > 0)) return null;
    if (t !== undefined && (!previous || t < previous)) {
      // A rejected save must not surface as a target on the next lap
      // or slip into an unrelated autosave when we get ashore.
      const next = { ...book, [key]: t };
      life.state.pedaloBest = next;
      try { if (life.save() !== false) return previous; }
      catch { /* Storage can be full or unavailable. */ }
      if (life.state.pedaloBest === next) {
        if (book === undefined) delete life.state.pedaloBest;
        else life.state.pedaloBest = book;
      }
      return null;
    }
    return previous;
  }
  function done(used) { const s = ctx.save('pedalo'), first = !s.rode; s.rode = (s.rode || 0) + 1; ctx.keep(); if (used > 20) { riderLife()?.act?.('fun'); if (first) ctx.xp(20, '한강에서 오리배 타기'); } say(first ? '발을 땅에 디디니 아직도 흔들리는 것 같아요.' : '다녀왔습니다. 구명조끼는 걸이에 걸어 두세요.'); }

  // ---- a small line of text: time left, next buoy
  function tellTime(r) {
    if ((r.chipT = (r.chipT || 0) - 1) > 0) return; r.chipT = 12;
    if (!chip) { chip = document.createElement('div'); chip.id = 'pedalo-chip'; chip.setAttribute('role', 'status'); chip.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);z-index:12;padding:5px 12px;border-radius:14px;background:rgba(18,28,36,.72);color:#fff;font:600 13px/1.35 system-ui,sans-serif;white-space:nowrap;pointer-events:none;text-align:center'; document.body.append(chip); }
    const q = r.trial, c = r.p.course[q.next % 3], m = max(0, Math.ceil(r.left / 60));
    const distance = hypot(r.p.F.side(r.b.x, r.b.z) - c[0], r.p.F.ahead(r.b.x, r.b.z) - c[1]);
    const d = Math.round(distance);
    let text = '';
    if (r.phase === 'tow') text = tr('구조정이 끌고 가는 중');
    else if (r.phase === 'free') {
      if (q.on) text = tr('{n}번 부표까지 {d} m, {t}초', { n: q.next % 3 + 1, d, t: Math.floor(q.t) });
      else if (q.wait) text = tr('1번에서 {d} m 더 멀리, {m}분 남음', { d: Math.floor(R.RESET_DISTANCE - distance) + 1, m });
      else if (q.done) text = tr('1번으로 돌아오면 재출발 ({d} m), {m}분 남음', { d, m });
      else text = tr('남은 시간 {m}분, 1번 부표까지 {d} m', { m, d });
    }
    if (text !== r.text) { r.text = text; chip.textContent = text; chip.style.display = text ? '' : 'none'; }
  }

  // ---- the wake all boats share. One more boat in the list; d far away keeps it out of the engine sounds (../sfx/world-sounds.js)
  const wake = {
    on(r) {
      const M = movers(), was = M.update, mine = { id: 'pedalo', kind: 'pedalo', len: 2.8, wid: 1.4, x: r.b.x, y: WY, z: r.b.z, v: 0, fx: 0, fz: 1, moved: true, d: 1e9 };
      const update = (n, L) => {
        const o = was(n, L); if (!r) return o;
        const b = r.b; mine.x = b.x; mine.z = b.z; mine.v = r.phase === 'tow' ? 1.95 : min(1.95, .4 + abs(b.v)); mine.fx = sin(b.yaw); mine.fz = cos(b.yaw);
        if (!o.boats.includes(mine)) o.boats.push(mine); return o;
      };
      M.update = update;
      this.off = () => {
        if (M.update === update) M.update = was;
        M.out.boats = M.out.boats.filter(b => b !== mine); r = null; this.off = null;
      };
    },
  };

  const boardingLabel = (kind, s) => s.open ? tr(kind === 'duck' ? '오리배 타기, 30분 {n}원' : '카약 타기, 30분 {n}원', { n: R.PRICE[kind].toLocaleString('en-US') }) : tr(s.why === 'rest' ? '겨울 휴장, {m}월에 열어요' : s.why === 'season' ? '카약은 6월부터 8월까지' : '영업 {a}시부터 {b}시까지', { m: s.month, a: s.from, b: s.to });
  const once = {}; // stable objects for the E key
  return {
    destination() {
      if (dead || !here || !land || ride || !ctx.foot || hypot(ctx.P.x - here.F.x, ctx.P.z - here.F.z) > HIDE) return null;
      // The step also offers the actual opening hours when the boat is covered.
      const { x, z } = here.F.out(...R.STEP.duck);
      return { x, z, r: 2.2, label: boardingLabel('duck', R.state(here, 'duck', month(), hour())) };
    },
    near(x, z, out) {
      if (dead || !here || !land) return; const p = here, f = p.F, berth = land, same = visitor(ctx), current = () => berth === land && same();
      if (ride) { if (ride.phase !== 'free') return; const r = ride, home = near(r), valid = () => ride === r && current() && st().seat === r.ctl && near(r) === home; if (home) out.push({ kind: 'sight', x, z, d: 0, r: 2, low: -2, icon: '🛟', name: tr('선착장'), label: tr('배를 대고 내리기'), s: once, run: () => Promise.resolve(!valid() || dock()) }); else out.push({ kind: 'sight', x, z, d: 0, r: 2, low: -2, icon: '🛟', name: tr('구조정'), label: tr('구조정을 불러 돌아가기'), s: once, run: () => Promise.resolve(!valid() || call(false)) }); return; }
      const trip = ctx.arrival?.('pedalo', ...p.root);
      if (trip && !board.busy && st().pos.y > WY) {
        const s = R.state(p, 'duck', month(), hour());
        if (s.open) {
          const { x, z } = st().pos;
          const close = () => ctx.arrival('pedalo', ...p.root) === trip && st().pos.y > WY && hypot(st().pos.x - x, st().pos.z - z) <= 1;
          out.push({ kind: 'sight', x, z, r: 1, d: 0, quick: true, low: -4, icon: '🦆', label: boardingLabel('duck', s), run: () => board(p, 'duck', current, s.open, close) });
        }
      }
      if (abs(st().pos.y - WY - R.DECK.top) > 1.4) return;
      for (const kind of p.kayak ? ['duck', 'kayak'] : ['duck']) {
        const o = f.out(...R.STEP[kind], V), d = hypot(o.x - x, o.z - z); if (d > 2.4) continue; const s = R.state(p, kind, month(), hour());
        const label = boardingLabel(kind, s);
        out.push({ kind: 'sight', x: o.x, z: o.z, d, r: 2.2, low: -1, icon: kind === 'duck' ? '🦆' : '🛶', name: tr(kind === 'duck' ? '오리배' : '카약'), label, run: () => board(p, kind, current, s.open) });
      }
      // at the ticket window: the hours of today
      const o = f.out(4.3, 2.5, V), d = hypot(o.x - x, o.z - z); if (d < 1.6) { const { x, z } = o, s = R.state(p, 'duck', month(), hour()); out.push({ kind: 'sight', x: o.x, z: o.z, d, r: 1.6, low: -1, icon: '🎫', name: tr('오리배 매표소'), label: tr('시간과 요금 보기'), run: () => { if (!current() || !at(p, x, z, 1.6)) return Promise.resolve(true); if (s.open) say('오리배 30분에 {n}원, 구명조끼는 무료입니다. 매표소 옆 끝에 있는 노란 배에 타세요. 오늘은 {b}시에 닫습니다.', { n: R.PRICE.duck.toLocaleString('en-US'), b: s.to }); else closed(p, 'duck', s); return Promise.resolve(true); } }); }
    },
    // The shared half-second check finds a jetty or a boat entering the 60 m bobbing range.
    get animate() { const P = st().pos; return !!ride || !!hull && hypot(hull.position.x - P.x, hull.position.z - P.z) < 60; },
    poll(P) { if (!this.animate) this.tick(.5, P); },
    tick(dt, P) {
      if (dead) return;
      if ((look -= dt) <= 0) {
        look = .5; let best = null, d = 1e9; for (const p of places) { const e = hypot(p.F.x - P.x, p.F.z - P.z); if (e < d) { d = e; best = p; } }
        if (here && (here !== best || d > HIDE || here.shut !== here.rest.includes(month())) && !ride) hide(); if (!here && best && d < SHOW && Number.isFinite(G().heightAt(best.root[0], best.root[1]))) show(best);
      }
      if (ride && (!ride.current() || st().seat !== ride.ctl)) end(true); else if (!ride && hull && (light -= dt) <= 0) { const d = hypot(hull.position.x - P.x, hull.position.z - P.z); light = d < 60 ? 0 : .5; if (d < 60) park(); }
    },
    leave() { hide(); }, dispose() { dead = true; hide(); },
    // for tests and pictures: another month or hour, a shorter rental, rough water
    force(o) { forced = o; if (here && !ride) hide(); look = 0; }, get ride() { return ride; }, get here() { return here; }, places, dock, call,
    get tris() { return [land, hull].map(m => m ? m.geometry.attributes.position.count / 3 : 0); },
  };
}
