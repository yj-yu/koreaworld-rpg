// Little scenes of the street: every 20 to 40 s somebody near the player meets an old friend, asks the way, has a photo taken, runs after
// a stranger who dropped something. A director casts citizens who are walking past anyway, gives each a place to stand (a.st) and
// gestures (a.act, people/habits.js), and at the end they walk on along their own way. Nobody is added or removed (gather() moves a few along out of sight).
// Not here because it exists: acquaintances stopping for a chat and walking in pairs (npc-sim.js), queues, stalls, buskers, benches,
// school gates, delivery riders (npc-places.js), window shopping and smoking (npc.js idle).
// No THREE and no DOM: tests/street-scenes.mjs runs every scene as it is.
// How often, at which hour and with how many people is an estimate, not a measurement; what people do (who bows lower, hands on a
// drunk colleague's arms, waving a flyer away) follows everyday Korean manners.
import { purchase } from './purchase.js';

const { sin, cos, atan2, hypot, min, max, abs, PI, floor } = Math;

// Something fell over that belongs to nobody around (interact/knock.js): how likely each passer-by is to stand it up (estimate). 3 scooter, 13 to 15 flower pots, 18 bicycle
const HELPS = { 3: .35, 13: .65, 14: .65, 15: .65, 18: .45 }, SOME = .3;
export const EVERY = [20, 40], MOST = 3, SEEN = [5, 44], GONE = 110;   // s between two scenes, scenes at once, m from the player (hands and backs move up to about 40 m: people/levels.js), m where one is given up
const DRINK = 90, EMPTY = .6;   // s before a bought drink is empty, share of cups that are empty when a bin comes (estimates)
const AGAIN = 260, REST = 170;   // s until the same person, and the same kind of scene, may come again
const KEEP = 6, QUIET = 12, MOVED = 60;      // people the queues at bus stops and station stairs leave to the street (all of them stood in one before), s until the same person is moved again
const FEW = 2;                   // fewer free people than this in view: gather() some
const SHOPS = [3, 36], CUSTOM = [8, 18], STAY = [25, 80];          // m from the player where doors are used, s between two customers of all shops around, s inside (estimates)
const HEAR = 14;                 // m within which a line is spoken at all (npc.js shows it from 12 m)
const TWO = new Set(['take', 'hug', 'photo', 'selfie', 'talk_both', 'surprise', 'big_heart', 'cheer']);

// what is worth doing when: weight 0 leaves it out. c: { h, we, wet, shops } hour, day off, rain or snow, a busy street
const day = (h, a, b) => h >= a && h < b;
const K = {
  friend:  { w: c => day(c.h, 8, 23) ? 3 : 0 },
  bye:     { w: c => c.wet ? 0 : day(c.h, 19.5, 24) ? (c.we ? 2 : 5) : !c.we && day(c.h, 13, 14) ? 1 : 0 },
  way:     { w: c => c.wet ? 0 : day(c.h, 10, 22) ? 2 : 0 },
  ask:     { w: c => day(c.h, 8, 22) ? 2.5 : 0 },
  photo:   { w: c => c.wet || !day(c.h, 10, 21) ? 0 : c.we ? 3 : 1.5 },
  selfie:  { w: c => c.wet || !day(c.h, 10, 23) ? 0 : 2 },
  quarrel: { w: c => c.wet ? 0 : day(c.h, 14, 24) ? 1.5 : 0 },
  dropped: { w: c => c.wet ? 0 : day(c.h, 7, 23) ? 2.5 : 0 },
  late:    { w: c => c.wet ? 0 : day(c.h, 7, 9.5) && !c.we ? 5 : day(c.h, 7, 23.5) ? 1.5 : 0 },
  flyer:   { w: c => c.wet || !c.shops || !day(c.h, 11, 20.5) ? 0 : 3 },
  window:  { w: c => c.wet ? 0 : day(c.h, 10, 20) ? 4 : 0 },
  tipsy:   { w: c => c.wet ? 0 : c.h >= 22 || c.h < 2 ? 5 : 0 },
  phone:   { w: c => day(c.h, 8, 23) ? 2 : 0 },
  seeoff:  { w: c => c.wet ? 0 : c.h >= 20 || c.h < 1 ? 3 : 0 },
};
export const KINDS = Object.keys(K);
export const weights = c => Object.fromEntries(KINDS.map(k => [k, K[k].w(c)]));

const ageOf = a => +a.npc?.age || 35;
const dist = (a, b) => hypot(a.x - b.x, a.z - b.z);
const toward = (a, b) => atan2(b.x - a.x, b.z - a.z);
const empty = a => !a.carry && !a.sbg && !a.snack && !a.soloCanopy && !a.sharedCanopy && !a.liftGrip && !a.passGrip;
// walking along on their own with nothing else going on
export const free = (a, t) => !!a.npc && !(a.st || a.sit || a.ab || a.kdT || a.xg || a._crossWalk || a._np || a._cp || a._rd || a._rb || a._escort || a.cmp || a.stall || a.hl || a.rd ||
  a.ch?.sky || a.ch?.wy || a.strl || a.trl || a.smk || a.meetUntil || a.afterMeet || a.bondRead || a.walkBack || a.marketWalk) &&
  !(a.talkT > 0 || a.specT > 0 || a.grT > 0 || a.wv > 0 || a.wt > 0 || a.dgT > 0 || a.gm > t || a._cnT > t - 1 || a._kidT > t - 1) &&
  (!a.isCrowd || a._cid?.startsWith('cr:')) && !a.npc.guardianUuid && a.activity !== 'dog_walk' && a.activity !== 'exercise_run';

// o: leaf a shop door of its own (interact/shop-door.js), shop(x, z, y) an open shop at that place,
//    lot(x, z, y) the same off the pavement, before a shop,
//    ok(x, z, y) a person can stand there, wall(x, z) inside a building, unseen(x, z, y), hidden(x, z, y) also when a
//    building stands before them, weekend(), wx() weather mode, harsh() too hot
//    or cold to linger, quiet() no speech bubbles, street the shared events, spots() places on the pavements around as
//    npc.js starts walkers on them, rand
export function createStreetScenes(o) {
  const rand = o.rand || Math.random, live = [], met = new WeakMap(), said = new WeakMap(), last = {}, stats = { fallen: 0, asked: 0, bought: 0, carried: 0, binned: 0, started: 0, ended: 0, cancelled: 0, gathered: 0, by: {} }, moved = new WeakMap();
  let next = 6 + 10 * rand(), T = 0, D = 0, P = [], px = 0, pz = 0, budget = 0, gatherIn = 3, qx = 0, qz = 0, fast = 0;
  const pick = l => l[floor(rand() * l.length)], roll = (a, b) => a + (b - a) * rand();
  const ok = (x, z, y) => --budget > 0 && o.ok(x, z, y);
  // straight way without a wall, a post or the carriageway in it
  const clear = (a, x, z) => { const d = hypot(x - a.x, z - a.z), n = max(1, Math.ceil(d / .45)); for (let i = 1; i <= n; i++) if (!ok(a.x + (x - a.x) * i / n, a.z + (z - a.z) * i / n, a.y)) return false; return true; };
  const open = (x, z, cast, r = .75) => !P.some(p => !cast.includes(p) && !p.ab && abs(p.x - x) < r && abs(p.z - z) < r);

  // ---- what a scene can tell its people. s: { kind, cast, held: Map(person -> their a.st) }
  const put = (s, a, x, z, yaw, v = 0, peer = null) => {
    a.ph = 0; a.restYaw = null; a.wt = 1;
    a.st = { x, z, yaw, s: 1, v, go: 0, scene: s.kind, loud: s.loud, peer: peer || { x: x + sin(yaw) * 3, z: z + cos(yaw) * 3 } }; s.held.set(a, a.st);
  };
  const stay = (s, a, b) => put(s, a, a.x, a.z, b ? toward(a, b) : a.yaw, 0, b);
  const face = (a, yaw, peer) => { if (!a.st) return; a.st.yaw = yaw; a.st.peer = peer || { x: a.st.x + sin(yaw) * 3, z: a.st.z + cos(yaw) * 3 }; };
  const act = (a, name, more) => { if (TWO.has(name) && !empty(a)) name = name === 'talk_both' ? 'talk_hand' : name === 'take' ? 'give' : name === 'photo' ? 'phone' : 'nod'; a.act = { name, two: TWO.has(name), ...more }; };
  const calm = a => { if (a.act?.hold) a.act = null; };
  const map = (a, side) => { a.act = { name: 'text', side, hold: true, two: empty(a), arg: { one: !empty(a) } }; };
  const nod = a => { a.nodAt = T; }, laugh = a => { a.lauAt = T; pose(a, 'laugh'); };
  const say = (a, line, sec = 2.6) => {
    if (hypot(a.x - px, a.z - pz) > HEAR) return;
    // Quiet streets hide bubbles by default. Keep the turn for faces
    // without publishing its text or reserving the speaker's bubble.
    const bubble = !o.quiet?.();
    if (bubble) { a.gm = T + sec; a.gl = line; }
    else if (a.gm > T) return;
    said.set(a, { npc: a.npc, at: T, until: T + sec, bubble, gl: a.gl, gm: a.gm });
  };
  // Another event can reuse the same bubble, even with the same expiry.
  // Give readers only elapsed simulation time for our own current line.
  function speechAge(a) {
    const m = said.get(a);
    if (m && m.npc === a.npc && m.gl === a.gl && m.gm === a.gm && m.at <= T && T < m.until) return T - m.at;
  }
  const go = (s, a) => { const st = s.held.get(a); s.held.set(a, null); if (st && a.st === st) { a.st = 0; a.wt = 0; } if (a.act?.hold) a.act = null; };
  const there = (s, gap = .08) => { let t = 0; return () => { let far = 0; for (const a of s.cast) if (s.held.get(a)) far = max(far, dist(a, a.st)); if (far < .45) t += D; return far < (t > 1.5 ? .45 : gap); }; };          // held up by somebody just before the spot: near enough after a while
  const near = (a, r = 1.2) => () => { const g = a.st; return !g || dist(a, g) < r; };
  // Finish a short braking step on the pavement before turning back.
  const stopOwner = (s, a, b) => {
    const r = min(.6, b.spd * b.spd / 5), x = b.x + sin(b.yaw) * r, z = b.z + cos(b.yaw) * r;
    if (!clear(b, x, z) || !open(x, z, s.cast)) return false;
    put(s, b, x, z, atan2(a.x - x, a.z - z), b.spd, a);
    return true;
  };
  // follow somebody who walks on: the goal moves with them. Gives up at a wall or a kerb.
  const after = (s, a, b, gap, v) => () => {
    const waiting = s.held.get(b);
    if (b.act || (waiting ? b.st !== waiting || b.xg || b._crossWalk : !free(b, T))) return null;
    const d = dist(a, b); if (d < gap + .25) return true; const k = (d - gap) / d, st = a.st; if (!st) return null;
    st.x = a.x + (b.x - a.x) * k; st.z = a.z + (b.z - a.z) * k; st.yaw = toward(a, b);
    // Match the walker's pace as we catch up. Braking to a stop at
    // each new mark leaves the follower just outside arm's reach.
    st.follow = true; st.v = min(v, (waiting ? 0 : b.spd || 0) + 1.8 * (d - gap));
    if ((s.look = (s.look || 0) - D) <= 0) {
      s.look = .25;
      const e = min(1.4, d) / d;
      if (!clear(a, a.x + (b.x - a.x) * e, a.z + (b.z - a.z) * e)) return null;
      // The owner hears the call and waits on the open pavement.
      // Allow a short reaction time. Never call someone off a crossing.
      if (!waiting && s.kind === 'dropped' && T - s.since >= .45 && d <= 7 &&
          !b._arc && abs(a.y - b.y) < .2 && open(b.x, b.z, s.cast) && clear(a, b.x, b.z)) {
        stopOwner(s, a, b);
      }
    }
    return d > 24 ? null : false;
  };
  // Step into a hug from the conversation marks. Check the short paths
  // first, then keep facing each other while taking the same steps back.
  function* embrace(s, a, b) {
    const d = dist(a, b), k = (d - .4) / (2 * (d || 1));
    const dx = (b.x - a.x) * k, dz = (b.z - a.z) * k;
    const ax = a.x, az = a.z, bx = b.x, bz = b.z;
    if (!(d > .6 && d < 1.4) || abs((a.y || 0) - (b.y || 0)) > .16 ||
        !clear(a, ax + dx, az + dz) || !clear(b, bx - dx, bz - dz) ||
        !open((ax + bx) / 2, (az + bz) / 2, s.cast, .52)) {
      act(a, 'bow'); act(b, 'bow'); yield 2.3; return;
    }
    const step = (p, x, z, go) => Object.assign(p.st, { x, z, go, v: .8 });
    a.act = b.act = null;
    step(a, ax + dx, az + dz, 1); step(b, bx - dx, bz - dz, 1);
    yield there(s, .0001); a.st.go = b.st.go = 0; yield .15;
    const hug = dist(a, b) < .54 && empty(a) && empty(b);
    act(a, hug ? 'hug' : 'bow'); act(b, hug ? 'hug' : 'bow'); yield 2.7;
    a.act = b.act = null;
    step(a, ax, az, -1); step(b, bx, bz, -1);
    // Keep facing the friend through the last short backward step.
    yield there(s, .0001); a.st.go = b.st.go = 0;
  }
  const greet = (a, b) => {
    const A = ageOf(a), B = ageOf(b);
    if (A >= 60 && B >= 60) {
      const name = empty(a) && empty(b) ? 'take' : 'bow';
      act(a, name); act(b, name); return;
    }
    if (abs(A - B) >= 12) { const [y, e] = A < B ? [a, b] : [b, a]; act(y, 'bow'); act(e, 'nod'); return; }      // the younger one bows
    if (A < 34) {
      const q = rand();
      if (q < .35 && empty(a) && empty(b)) return true;
      const name = q < .75 && hand(a) && hand(b) ? 'high_five' : 'wave_small';
      pose(a, name, 'R'); pose(b, name, 'R'); return;
    }
    act(a, 'bow'); act(b, 'bow');
  };
  // one speaks with the hands while the others listen, nod and laugh now and then
  function* chat(s, who, sec) {
    let i = floor(rand() * who.length); const end = T + sec;
    while (T < end) {
      const a = who[i = (i + 1) % who.length];
      if (rand() < .35 && empty(a)) act(a, 'talk_both'); else pose(a, 'talk_hand');
      yield roll(.8, 1.5); const b = who[(i + 1) % who.length]; if (rand() < .3) { laugh(b); if (rand() < .5) laugh(a); } else nod(b);
      yield roll(.9, 1.6);
    }
  }
  // places round a point, everybody facing the middle
  const ring = (cast, x, z, r, turn = 0, order = 1) => {
    const out = []; for (let i = 0; i < cast.length; i++) { const q = turn + order * i * 2 * PI / cast.length, u = x + sin(q) * r, v = z + cos(q) * r; if (!open(u, v, cast) || !clear(cast[i], u, v)) return null; out.push([u, v, q + PI]); } return out;
  };
  // somewhere between them, a little to either side of the line people walk on
  const meetAt = (cast, r, share = .5) => {
    const [a, b] = cast, d = dist(a, b) || 1, nx = -(b.z - a.z) / d, nz = (b.x - a.x) / d;
    for (const f of [share, .3, .7]) for (const q of [0, .8, -.8]) { const x = a.x + (b.x - a.x) * f + nx * q, z = a.z + (b.z - a.z) * f + nz * q, p = ring(cast, x, z, r, atan2(a.x - x, a.z - z)); if (p) return p; }
    return null;
  };

  // Shoot from the side where the friend already stands. The phone is in
  // the inside hand and the gestures stay on the outside of the pair.
  const beside = (a, b, u, r) => {
    const dx = cos(u), dz = -sin(u), q = (b.x - a.x) * dx + (b.z - a.z) * dz >= 0 ? 1 : -1;
    return { q, x: a.x + q * dx * r, z: a.z + q * dz * r };
  };
  const misses = (a, x, z, b) => {
    const dx = x - a.x, dz = z - a.z;
    const t = min(1, max(0, ((b.x - a.x) * dx + (b.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    return hypot(b.x - a.x - dx * t, b.z - a.z - dz * t) >= .45;
  };
  // Leave a lane for the walk home. If it runs straight through
  // the friend, turn the pair around the same meeting point.
  const parting = (a, b, gap, i) => {
    const cast = [a, b], p = meetAt(cast, gap);
    if (!p) return null;
    const [x, z, yaw] = p[i], dx = cast[i]._tx - x, dz = cast[i]._tz - z;
    if (dx * sin(yaw) + dz * cos(yaw) > .78 * hypot(dx, dz)) {
      const [[ax, az, u], [bx, bz]] = p, q = dx * cos(yaw) <= dz * sin(yaw) ? .84 : -.84;
      for (const k of [q, -q]) {
        const t = ring(cast, (ax + bx) * .5, (az + bz) * .5, gap, u + PI + k);
        if (!t) continue;
        const [x, z] = t[i], [tx, tz] = t[1 - i];
        if (misses({ x, z }, cast[i]._tx, cast[i]._tz, { x: tx, z: tz })) return { cast, p: t };
      }
      return null;
    }
    return { cast, p };
  };
  // A cup uses the left hand, a bag or skewer can use the right.
  const hand = (b, side = 'R') => {
    if (b.soloCanopy || b.sharedCanopy || b.liftGrip || b.passGrip) return null;
    if (b.carry || b.snack) return b.sbg ? null : 'L';
    return b.sbg ? 'R' : side;
  };
  const pose = (b, name, side) => {
    const free = hand(b, side);
    if (free) act(b, name, { side: free }); else act(b, 'nod');
  };
  const review = (a, b, u, q, side) => {
    face(a, u + q * .42, b); face(b, u - q * .88, a); map(a, side);
  };

  // ---- the scenes. cast(a, L): the people for it with a in the first part, or null. play: a generator; a number waits so many
  // seconds, a function until it is true (null gives up)
  const others = (a, L, r0, r1, f = () => true) => L.filter(b => b !== a && dist(a, b) >= r0 && dist(a, b) <= r1 && abs((a.y ?? 0) - (b.y ?? 0)) < .6 && f(b)).sort((p, q) => dist(a, p) - dist(a, q));
  const like = (a, b, n = 9) => abs(ageOf(a) - ageOf(b)) <= n && ageOf(b) >= 15;
  const grown = a => ageOf(a) >= 19;
  const SAY = {
    young: [['어! 야, 오랜만이다!', '진짜 오랜만이다. 잘 지냈어?'], ['조만간 밥 한번 먹자!', '그래, 연락할게!']],
    adult: [['아니, 여기서 다 뵙네요!', '그러게요! 잘 지내셨어요?'], ['다음에 식사 한번 해요.', '네, 들어가세요!']],
    old: [['아이고, 이게 얼마 만이야!', '아유, 그동안 건강하셨어요?'], ['몸 잘 챙기세요.', '네, 살펴 가세요.']],
  };
  const SCENES = {
    // somebody spots a friend from afar, waves, hurries over; they greet by age, talk, and take leave
    friend: {
      cast: (a, L) => { const b = grown(a) || ageOf(a) >= 15 ? others(a, L, 5, 20, b => like(a, b, ageOf(a) >= 60 ? 14 : 8))[0] : null; if (!b) return null; const p = meetAt([a, b], .55, .6); return p && { cast: [a, b], p }; },
      *play(s, [a, b], { p }) {
        const old = ageOf(a) >= 60 && ageOf(b) >= 60, T3 = SAY[old ? 'old' : ageOf(a) < 33 ? 'young' : 'adult'];
        stay(s, a, b); yield .35; pose(a, 'wave'); say(a, T3[0][0]); yield .8; stay(s, b, a); yield .5; pose(b, 'wave');
        yield .5; put(s, a, ...p[0], old ? 0 : 2.3, b); yield .3; put(s, b, ...p[1], 0, a); yield there(s);
        yield .25; say(b, T3[0][1]); if (greet(a, b)) yield* embrace(s, a, b); else yield 2.3;
        if (old) for (let i = 0; i < 2; i++) { act(pick([a, b]), 'bow'); yield 1.6; }
        yield* chat(s, [a, b], roll(9, 16) * (old ? 1.6 : 1));
        say(a, T3[1][0]); if (old) for (let i = 0; i < 3; i++) { act(i & 1 ? b : a, 'bow'); yield 1.1; } else {
          const bye = p => ageOf(a) < 33 ? pose(p, 'wave_small') : act(p, 'bow');
          bye(a); yield .3; bye(b);
        }
        yield 1.1; say(b, T3[1][1]); yield .8;
      },
    },
    // colleagues after dinner: everybody bows to everybody, more than once, and once more while leaving
    bye: {
      cast(a, L) {
        if (ageOf(a) < 24 || ageOf(a) > 64) return null;
        const [b, c] = others(a, L, 0, 9, b => ageOf(b) >= 24 && ageOf(b) <= 64);
        if (!c) return null;
        // Keep the order around the table. Rotate the three places
        // together to minimise the sum of squared walking distances.
        const cast = [a, b, c], x = (a.x + b.x + c.x) / 3, z = (a.z + b.z + c.z) / 3;
        const order = (b.x - a.x) * (c.z - a.z) > (b.z - a.z) * (c.x - a.x) ? -1 : 1;
        const k = order / Math.sqrt(3);
        const turn = atan2(a.x - x + k * (c.z - b.z), a.z - z + k * (b.x - c.x));
        const p = ring(cast, x, z, .85, turn, order) || ring(cast, a.x, a.z, .85, turn, order) ||
          ring(cast, b.x, b.z, .85, turn, order);
        return p && { cast, p };
      },
      *play(s, cast, { p }) {
        cast.forEach((a, i) => put(s, a, ...p[i], 1.7, cast[(i + 1) % 3])); yield there(s);
        const [e, m, y] = [...cast].sort((a, b) => ageOf(b) - ageOf(a)); yield* chat(s, cast, roll(4, 8));
        for (const a of cast) face(a, a === e ? toward(e, y) : toward(a, e), a === e ? y : e);
        yield .5; say(y, '오늘 잘 먹었습니다!'); act(y, 'bow_deep'); yield .4; act(m, 'bow'); yield 1.4;
        act(e, 'nod'); say(e, '조심히 들어가세요!'); yield 1.2; pose(e, 'wave_small', 'R');
        yield .7; act(y, 'nod'); say(y, '네, 내일 뵙겠습니다!'); yield 2;
        // Follow the first colleague as they leave, then turn to each other.
        go(s, e); yield roll(.8, 1.3); stay(s, y, e); stay(s, m, e);
        yield .4; act(y, 'bow'); yield .3; act(m, 'nod'); yield 1.7;
        face(m, toward(m, y), y); face(y, toward(y, m), m); yield .6;
        if (ageOf(m) - ageOf(y) < 8) { pose(m, 'wave_small', 'R'); yield .4; act(y, 'nod'); }
        else { act(y, 'bow'); yield .4; act(m, 'nod'); }
        yield 1.5; go(s, m); yield .8;
      },
    },
    // two friends, one with the map on the phone, one sure it is the other way
    way: {
      cast(a, L) {
        let b = grown(a) && ageOf(a) < 60 && others(a, L, 0, 7, b => like(a, b, 9) && ageOf(b) < 60)[0];
        if (!b) return null;
        if (!empty(a) && grown(b) && (empty(b) || !hand(a) && hand(b))) [a, b] = [b, a];
        if (!hand(a)) return null;
        const p = meetAt([a, b], empty(a) ? .36 : .5);
        return p && { cast: [a, b], p };
      },
      *play(s, [a, b], { p }) {
        // Share the screen on the inside. Read it from the same side,
        // then point past the outside shoulder, away from the friend.
        const both = empty(a), across = p[0][2];
        const q = sin(across - a.yaw) >= 0 ? 1 : -1, side = q > 0 ? 'L' : 'R';
        const ahead = across - q * PI * .5, d = a.yaw - ahead;
        const from = { x: p[0][0], z: p[0][1] };
        const to = o.directions?.(from.x, from.z)?.find(t => dist(from, t) > 5 && cos(toward(from, t) - ahead) > .8);
        const way = to ? toward(from, to) : ahead + max(-.72, min(.72, atan2(sin(d), cos(d))));
        if (both) { p[0][2] = ahead + q * .08; p[1][2] = ahead - q * .9; }
        put(s, a, ...p[0]); put(s, b, ...p[1]); yield there(s);
        // A late arrival in view picks up the current arm movement.
        const at = T;
        if (both) act(a, 'map_point', { hold: true, two: true, side, arg: { get age() { return T - at; } } });
        else map(a, hand(a));
        yield 1.4; say(a, '지도에는 이쪽이라는데?'); face(a, way);
        yield 1.8; face(b, way); yield 1.2;
        face(b, way + PI); yield .5; pose(b, 'point', side === 'L' ? 'R' : 'L'); say(b, '아니야, 저쪽 같은데.');
        yield 1; face(a, way + PI); yield 1.6;
        face(a, p[0][2]); face(b, p[1][2]); yield 2.4;
        face(b, way + q * PI * .5); act(b, 'look'); yield 2.2;
        calm(a); face(a, toward(a, b), b); face(b, toward(b, a), a); act(b, empty(b) ? 'shrug' : 'shake_head');
        yield .4; laugh(a); yield 1.6; say(a, '일단 가 보자.'); pose(a, 'beckon', side); yield .9;
        // Walk a few steps at the slower pace if the two routes agree.
        // Keep the original paths and leave space for passers-by.
        const dx = sin(way) * 1.8, dz = cos(way) * 1.8;
        if (s.cast.every(c => {
          const x = c._tx - c.x, z = c._tz - c.z, d = hypot(x, z);
          return d > 3 && x * dx + z * dz > 1.5 * d && clear(c, c.x + dx, c.z + dz) &&
            open(c.x + dx / 2, c.z + dz / 2, s.cast) && open(c.x + dx, c.z + dz, s.cast);
        })) {
          nod(b);
          const speed = min(a.spd, b.spd);
          for (const c of s.cast) put(s, c, c.x + dx, c.z + dz, way, speed);
          yield there(s, .01);
        }
      },
    },
    // somebody asks a passer-by the way
    ask: {
      cast: (a, L) => { const b = grown(a) && others(a, L, 1.5, 7, b => ageOf(b) >= 17 && b.ws !== undefined)[0]; if (!b) return null; const d = dist(a, b), k = max(0, d - 1.2) / d, x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k; return clear(a, x, z) && open(x, z, [a, b]) ? { cast: [a, b], x, z } : null; },
      *play(s, [a, b], { x, z }) {
        // The mark is 1.2 m in front of this passer. Stop them at
        // that spot before they walk into the person approaching.
        put(s, a, x, z, toward(a, b), 1.8, b); stay(s, b, a);
        yield .7; yield there(s);
        const to = pick(o.directions?.(b.x, b.z) || []);
        act(a, 'nod');
        say(a, to?.kind === 'exit' ? '지하철 타려면 어느 쪽으로 가야 해요?' :
          to?.kind === 'mk' ? '저기요, 시장이 어느 쪽이에요?' : '저기요, 이 근처에 편의점 있어요?');
        yield .9; if (empty(a)) map(a);
        yield 1.6; act(b, empty(b) ? 'think' : 'nod');
        yield 1.7; calm(a);
        if (to && dist(b, to) >= 4) {
          const way = toward(b, to);
          // Do not reach through the other person's face. Each
          // looks at the destination from their own position.
          const across = cos(way - toward(b, a)) > .9;
          face(b, way); yield .8;
          const side = sin(toward(b, a) - way) > 0 ? 'R' : 'L';
          act(b, across ? 'talk_hand' : 'point', empty(b) ? { side } : undefined);
          say(b, to.kind === 'exit' ? '저기 지하철 입구가 있어요.' :
            to.kind === 'mk' ? '시장은 저쪽이에요.' : '저쪽으로 조금만 가시면 있어요.');
          const follow = toward(a, to);
          yield .55; face(a, follow); yield 1.95;
          b.act = null; face(b, toward(b, a), a); yield .7;
          // If the place is some way off, check the bearing together.
          // Do not repeat a point through the passer or with a busy hand.
          const back = toward(a, b) - follow;
          if (dist(a, to) > 80 && empty(a) && cos(back) < .9) {
            act(a, 'point', { side: sin(back) > 0 ? 'R' : 'L' });
            say(a, '아, 이쪽이요?', 1.6); yield 1.7;
            act(b, 'nod'); say(b, '네, 그쪽 맞아요.', 1.7); yield .8; a.act = null;
          } else { nod(b); yield .65; }
          face(a, toward(a, b), b);
        } else {
          act(b, to ? 'nod' : empty(b) ? 'shrug' : 'shake_head');
          say(b, to ? '어, 바로 여기예요.' : '죄송해요, 저도 잘 모르겠어요.');
          yield 2.3;
        }
        nod(a); yield 1.3;
        act(a, empty(a) ? 'bow' : 'nod'); say(a, '아, 감사합니다!'); yield .5; act(b, 'nod'); yield 1.6;
        a.act = b.act = null;
      },
    },
    // friends ask a stranger to take their picture
    photo: {
      cast(a, L) {
        if (!empty(a) || ageOf(a) < 15) return null;
        const b = others(a, L, .55, 7, b => like(a, b, 9))[0];
        const c = b && others(a, L, 1.5, 11, c => c !== b && grown(c) && ageOf(c) < 65 && empty(c))[0];
        if (!c) return null;
        const u = toward(a, c), p = beside(a, b, u, .68), cast = [a, b, c];
        const x = a.x + sin(u) * 3, z = a.z + cos(u) * 3;
        if (!open(p.x, p.z, cast) || !open(x, z, cast) || !misses(b, p.x, p.z, a) ||
            !misses(b, p.x, p.z, c) || !clear(b, p.x, p.z) || !clear(c, x, z) || !clear(a, x, z)) return null;
        return { cast, u, x, z, p };
      },
      *play(s, [a, b, c], { u, x, z, p }) {
        const ox = a.x, oz = a.z, hx = x - sin(u) * .95, hz = z - cos(u) * .95, q = p.q;
        // Let the friend clear the line of the handoff first. The
        // photographer must not walk past the agreed spot during the wave.
        stay(s, a, c); stay(s, c, a); act(a, 'wave_small');
        put(s, b, p.x, p.z, toward(p, { x, z }), 0, c);
        yield .6; say(a, '저, 사진 한 장만 찍어 주실 수 있어요?');
        if (q * ((b.x - ox) * cos(u) - (b.z - oz) * sin(u)) < .52) yield near(b, .12);
        put(s, c, x, z, u + PI, 0, a);
        if (dist(a, c) < 2.7) yield near(c, .24);
        put(s, a, hx, hz, u, 1.7, c); yield there(s);
        act(a, 'give', { need: 'phone' }); yield .5; act(c, 'take'); say(c, '네, 그럼요!'); yield 1.4;
        put(s, a, ox, oz, u, 1.8, c); yield there(s);
        // Centre both friends in the picture, then turn back to the owner.
        face(c, u + PI - q * .113, a); yield .3; act(c, 'photo', { hold: true }); yield .9;
        act(a, 'v_sign', { side: q > 0 ? 'R' : 'L' });
        pose(b, pick(['v_sign', 'smile_hair', 'v_sign']), q > 0 ? 'L' : 'R');
        yield .5; say(c, '하나, 둘, 셋!'); yield 2;
        if (empty(a) && empty(b)) { act(a, 'big_heart'); yield .3; act(b, 'big_heart'); yield 2.1; }
        calm(c); act(c, 'thumb_up'); face(c, u + PI, a); yield .8;
        put(s, a, hx, hz, u, 1.7, c); yield there(s);
        act(c, 'give', { need: 'phone' }); yield .4; act(a, 'take'); yield 1.3;
        act(a, 'bow'); say(a, '감사합니다!'); yield .25; act(b, 'bow'); yield .25; act(c, 'nod'); yield 1.2; go(s, c);
        // Review together on the same side. If the return path is blocked
        // the owner goes back along the line already used for the handoff.
        const bx = hx + q * cos(u) * .57, bz = hz - q * sin(u) * .57;
        if (clear(b, bx, bz) && open(bx, bz, s.cast)) put(s, b, bx, bz, u, 0, a);
        else put(s, a, ox, oz, u, 1.6, b);
        review(a, b, u, q); yield there(s); yield 1.35; laugh(b); yield 1.4;
      },
    },
    // a picture of the two of them, arm out
    selfie: {
      cast(a, L) {
        const b = empty(a) && ageOf(a) >= 14 && ageOf(a) < 45 && others(a, L, .55, 7, b => like(a, b, 7))[0];
        if (!b) return null;
        for (const turn of [0, PI / 2, -PI / 2, PI]) {
          const u = a.yaw + turn, { q, x, z } = beside(a, b, u, .54);
          if (open(x, z, [a, b]) && misses(b, x, z, a) && clear(b, x, z) && !o.wall(a.x + sin(u) * 1.2, a.z + cos(u) * 1.2))
            return { cast: [a, b], u, x, z, q };
        }
        return null;
      },
      *play(s, [a, b], { u, x, z, q }) {
        const side = q > 0 ? 'L' : 'R', back = u - q * .32;
        stay(s, a, b); act(a, 'beckon'); say(a, '여기서 한 장 찍자!');
        put(s, b, x, z, back, 1.7, a); yield near(b, .5); face(a, u); yield there(s); face(b, back); yield .5;
        for (let i = 0; i < 3; i++) {
          act(a, 'selfie', { side, arg: { pair: true } }); yield .7; pose(b, i === 1 ? 'smile_hair' : 'v_sign', side); yield 3.4;
          if (i === 1) {
            review(a, b, u, q, side); yield 1.8; laugh(b); yield 1.5; calm(a); face(a, u); face(b, back); yield .6;
          }
        }
        review(a, b, u, q, side); yield 2.5; nod(b); yield 1; calm(a);
      },
    },
    // a quarrel: one has had enough and walks off, the other runs after
    quarrel: {
      cast(a, L) {
        const b = day(ageOf(a), 19, 42) && others(a, L, 0, 7, b => like(a, b, 8) && ageOf(b) >= 19)[0];
        return b && parting(a, b, .55, 0);
      },
      *play(s, [a, b], { p }) {
        put(s, a, ...p[0], 0, b); put(s, b, ...p[1], 0, a); yield there(s);
        const explain = c => empty(c) ? act(c, 'talk_both') : pose(c, 'talk_hand');
        for (let i = 0; i < 3; i++) {
          const listener = i & 1 ? a : b;
          explain(i & 1 ? b : a); yield 1.5;
          act(listener, i === 2 && empty(listener) ? 'hips' : 'shake_head'); yield 1.5;
        }
        const dx = a._tx - a.x, dz = a._tz - a.z, yaw = toward(a, b);
        const exit = hypot(dx, dz) > .5 ? atan2(dx, dz) : yaw + 2;
        face(a, cos(exit - yaw) < .2 ? exit : yaw + 2); yield 1.6;
        explain(b); yield 1.4; say(a, '됐어, 나 먼저 갈래.'); act(a, 'shake_head'); yield 1;
        go(s, a); a.act = null; yield 2.6;
        if (!free(a, T) || a.act) return;
        act(b, 'surprise'); yield .9; say(b, '잠깐만, 얘기 좀 해!');
        yield after(s, b, a, .95, 3);
        // Let the walker turn back before reaching out. Both step
        // forward only when the ground between them is clear.
        stay(s, b, a); stay(s, a, b); yield .68;
        pose(b, 'reach'); yield 1.5; explain(b); yield 2; act(a, 'shake_head'); yield 1.4;
        act(b, 'bow'); say(b, '미안해, 내가 잘못했어.'); yield 2.2; nod(a); yield .9;
        if (empty(a) && empty(b)) yield* embrace(s, a, b);
        else { nod(b); yield 1; }
        walkTogether(a, b);
      },
    },
    // A stranger sees a dropped phone. If their hands are full, call
    // the owner back to the phone instead of passing it through a bag.
    dropped: {
      cast: (a, L) => {
        const b = !a.act?.hold && day(ageOf(a), 14, 60) && others(a, L, 3, 9, b => {
          const u = toward(a, b);
          return !b.act?.hold && hand(b) && cos(u - b.yaw) > .8 && cos(u - a.yaw) > .5 && b.gaitMode === 1;
        })[0];
        return b && clear(a, b.x, b.z) ? { cast: [a, b] } : null;
      },
      *play(s, [a, b]) {
        s.finder = a.npc; s.owner = b.npc;
        const prior = b.act, side = hand(a), ownerSide = hand(b);
        const x = a.x + sin(a.yaw) * .5, z = a.z + cos(a.yaw) * .5, step = ok(x, z, a.y);
        let close = false;
        s.valid = () => !a.xg && !b.xg && !a._crossWalk && !b._crossWalk && hand(b, ownerSide) === ownerSide &&
          (!side || hand(a, side) === side) && abs(a.y - b.y) < (close ? .24 : 1.05) &&
          (!close || dist(a, b) < 1.15);
        s.held.set(b, null);
        put(s, a, step ? x : a.x, step ? z : a.z, toward(a, b), 0, b);
        yield there(s);
        const u = toward(a, b), dx = sin(u) * .4, dz = cos(u) * .4;
        const low = { x: a.x + dx, y: (a.y ?? 0) + .03, z: a.z + dz };
        function* pickUp(p) {
          const arg = { k: 0 }; let t = 0;
          p.act = { name: 'pick_up', side: p === a ? side : ownerSide, hold: true, arg, at: () => low };
          yield () => { t += D; arg.k = min(1, t / .7, max(0, (2.1 - t) / .6)); return t > 2.1; };
        }
        // Wait for both people to face the exchange. Check the last
        // metre again before the offer and before anyone takes it.
        const ready = () => {
          const yaw = toward(a, b);
          if (cos(a.yaw - yaw) < .9 || cos(b.yaw - yaw) > -.9) return T - s.since < .8 ? false : null;
          return dist(a, b) > .55 && clear(a, b.x, b.z) ? true : null;
        };
        if (side) {
          yield* pickUp(a);
          a.st.returnTo = b.npc;
          act(a, 'surprise'); yield .7;
        }
        // A completed one-shot stays in the request slot. Retire it only
        // if the owner has not started another action during the pickup.
        if (prior && !prior.hold && b.act === prior) b.act = null;
        say(a, '저기요! 이거 떨어뜨리셨어요!');
        if (!side) {
          yield .45;
          const tx = low.x + dx, tz = low.z + dz;
          if (!free(b, T) || b.act || b._arc || dist(a, b) > 10 || !open(tx, tz, s.cast) ||
              !clear(b, tx, tz) || !stopOwner(s, a, b)) return;
          yield there(s); yield .65;
          if (!open(tx, tz, s.cast) || !clear(b, tx, tz)) return;
          put(s, b, tx, tz, u + PI, b.spd, a);
          const arrived = there(s);
          let check = 0;
          yield () => {
            if ((check -= D) <= 0) {
              if (!clear(b, tx, tz)) return null;
              check = .25;
            }
            return arrived();
          };
          close = true; yield .25; yield ready;
          yield* pickUp(b);
          act(b, 'bow'); say(b, '어, 감사합니다! 큰일 날 뻔했네요.'); yield 1;
          nod(a); yield .9;
          return;
        }
        yield after(s, a, b, .8, 3.1);
        close = true;
        stay(s, a, b); stay(s, b, a); a.st.returnTo = b.npc; yield .68;
        yield ready;
        a.st.returnTo = undefined;
        act(a, 'give', { side, need: 'phone' }); yield .7;
        act(b, 'surprise'); yield .9;
        yield ready;
        act(b, 'take', { side: ownerSide }); yield 1.2;
        act(b, 'bow_deep'); say(b, '어, 감사합니다! 큰일 날 뻔했네요.'); yield .9;
        act(a, 'nod'); yield 1.1; act(a, 'wave_small'); act(b, 'bow'); yield 1.6;
      },
    },
    // late: a look at the watch, and off they run
    late: {
      cast: a => day(ageOf(a), 16, 55) && a.isCrowd && a._tx != null && hypot(a._tx - a.x, a._tz - a.z) > 14 ? { cast: [a] } : null,
      *play(s, [a]) { stay(s, a); act(a, 'watch'); yield 1.5; say(a, '아, 늦었다!'); act(a, 'surprise'); yield .6; go(s, a); a.act = null; const was = a._rush; s.undo = () => { a._rush = was; }; a._rush = true; yield roll(9, 15); },
    },
    // flyers: most people wave them away with a small hand, one in four takes one (estimate)
    flyer: {
      cast: a => day(ageOf(a), 25, 72) && empty(a) && ok(a.x, a.z, a.y) ? { cast: [a] } : null,
      *play(s, [a]) {
        const done = new Set(), end = T + roll(55, 85), hold = () => { a.act = { name: 'cup', need: 'flyer', hold: true }; }; stay(s, a); hold(); let spoke = 0;
        while (T < end) {
          const b = P.find(b => b !== a && !done.has(b) && b.gaitMode === 1 && !b.st && !b.xg && !b._crossWalk && grown(b) && dist(a, b) < 2.7 && cos(toward(b, a) - b.yaw) > .2);
          if (!b) { yield .2; continue; }
          done.add(b); face(a, toward(a, b), b); yield .25; act(a, 'give', { need: 'flyer' }); nod(a); if (T > spoke) { spoke = T + 14; say(a, '새로 오픈했어요, 한번 보고 가세요!'); }
          yield .45; if (!b.st && dist(a, b) < 3) { if (rand() < .25) act(b, 'take'); else { act(b, rand() < .6 ? 'wave_small' : 'shake_head'); if (rand() < .5) nod(b); } }
          yield 1.3; hold(); yield .4;
        }
        calm(a); act(a, 'stretch'); yield 3;
      },
    },
    // a child stops at a shop window; the grown-up comes back for them
    window: {
      kids: true,
      cast(a, L, all) {
        const g = all.find(b => b.npc?.uuid === a.npc.guardianUuid); if (!g || g.ab || g.st || g.sit || g.xg || g._crossWalk || g.wt > 0 || g.talkT > 0 || g.strl || dist(a, g) > 3 || !day(ageOf(a), 3, 11)) return null;
        for (const q of [1, -1]) for (let r = 1; r <= 4.5; r += .5) { const u = g.yaw + q * PI / 2, x = a.x + sin(u) * r, z = a.z + cos(u) * r; if (!o.wall(x, z)) continue; const k = r - .75; if (k < .1) break; const X = a.x + sin(u) * k, Z = a.z + cos(u) * k; return clear(a, X, Z) && open(X, Z, [a, g]) ? { cast: [a, g], X, Z, u } : null; }
        return null;
      },
      *play(s, [a, g], { X, Z, u }) {
        put(s, a, X, Z, u, 1.9); yield .9; stay(s, g, a); yield there(s); act(a, 'point'); say(a, '와, 저거 봐!'); yield 2.2; act(g, 'beckon'); say(g, '늦겠다, 얼른 가자.'); yield 2.4; act(a, 'touch', { hold: true, arg: { point: [-.12, .8, .4] } }); yield 1.2;
        const d = dist(a, g), k = max(0, d - .62) / d; if (clear(g, g.x + (a.x - g.x) * k, g.z + (a.z - g.z) * k)) put(s, g, g.x + (a.x - g.x) * k, g.z + (a.z - g.z) * k, toward(g, a), 0, a); yield there(s); calm(a); act(g, 'reach'); yield .7; face(a, toward(a, g), g); yield .8;
      },
    },
    // a colleague who has had too much, held up on both sides
    tipsy: {
      cast(a, L) { if (!day(ageOf(a), 24, 62) || !empty(a) || a._tx == null || hypot(a._tx - a.x, a._tz - a.z) < 12) return null; const m = others(a, L, 0, 8, b => like(a, b, 22) && ageOf(b) >= 22 && empty(b)); if (m.length < 2) return null; const u = a.yaw, lat = b => (b.x - a.x) * cos(u) - (b.z - a.z) * sin(u), [l, r] = lat(m[0]) > lat(m[1]) ? m : [m[1], m[0]], w = [[1, l], [-1, r]]; for (const [q, b] of w) if (!clear(b, a.x + cos(u) * .5 * q, a.z - sin(u) * .5 * q)) return null; return { cast: [a, l, r] }; },
      *play(s, [a, b, c]) {
        s.undo = () => { a.drunk = 0; }; stay(s, a); act(a, 'lean_knees', { hold: true }); const side = (p, q) => { const u = a.yaw; return [a.x + cos(u) * .5 * q, a.z - sin(u) * .5 * q, u, 1.7, a]; };
        put(s, b, ...side(b, 1)); put(s, c, ...side(c, -1)); yield there(s); calm(a); act(b, 'talk_hand'); yield 1.2; say(a, '나 안 취했어...'); yield 1.2;
        for (const [p, q] of [[b, 1], [c, -1]]) a.act = null, p.act = { name: 'restrain', hold: true, two: true, arg: { p: [-.5 * q, 1.25, .06] } };
        yield .5; a.drunk = 1; go(s, a); const end = T + roll(14, 24); let spoke = false;
        yield Object.assign(() => {
          if (T > end || a.xg || a._crossWalk) return true;
          for (const [p, q] of [[b, 1], [c, -1]]) { const u = a.yaw, st = p.st, wide = o.ok(a.x + cos(u) * .5 * q, a.z - sin(u) * .5 * q, a.y); if (!st) return null; const r = wide ? .5 * q : .3 * q, back = wide ? .04 : .7; st.x = a.x + cos(u) * r - sin(u) * back; st.z = a.z - sin(u) * r - cos(u) * back; st.yaw = u; st.go = 1; st.v = 2.2; }
          if (!spoke && T > end - 11) { spoke = true; say(b, '네, 네. 똑바로 걸으세요.'); } return false;
        }, { long: 40 });
        a.drunk = 0; for (const p of [b, c]) { p.act = null; p.st.go = 0; } if (a.xg || a._crossWalk) return; stay(s, a, b); stay(s, b, a); stay(s, c, a); yield 1; act(a, 'bow'); yield 1; act(b, 'wave_small'); act(c, 'bow'); yield 1.6;
      },
    },
    // on the phone, a few steps this way and a few steps back
    phone: {
      cast(a) { if (!grown(a) || !empty(a)) return null; const p = [[a.x, a.z]]; for (let i = 0; i < 7 && p.length < 4; i++) { const q = a.yaw + 1 + i * 1.1, x = a.x + sin(q) * 1.5, z = a.z + cos(q) * 1.5; if (open(x, z, [a]) && clear(a, x, z)) p.push([x, z]); } return p.length > 2 ? { cast: [a], p } : null; },
      *play(s, [a], { p }) {
        stay(s, a); a.act = { name: 'call', hold: true }; yield 2; say(a, '응, 거의 다 왔어.'); const n = 5 + floor(rand() * 4); let at = 0;
        for (let i = 0; i < n; i++) { let k = 1 + floor(rand() * (p.length - 1)); k = (at + k) % p.length; if (!at || !k || clear(a, ...p[k])) { put(s, a, ...p[k], atan2(p[k][0] - a.x, p[k][1] - a.z) + roll(-.7, .7), .62); at = k; yield there(s); } yield roll(.6, 3); if (rand() < .4) nod(a); }
        yield 1;
      },
    },
    // seeing somebody off: a hug or a bow, then waving until they are some way off
    seeoff: {
      cast(a, L) {
        const b = day(ageOf(a), 17, 60) && others(a, L, 0, 7, b => like(a, b, 9))[0];
        return b && parting(a, b, .45, 1);
      },
      *play(s, [a, b], { p }) {
        put(s, a, ...p[0], 0, b); put(s, b, ...p[1], 0, a); yield there(s); yield* chat(s, [a, b], roll(4, 7)); const hug = ageOf(a) < 45 && empty(a) && empty(b);
        say(a, '들어가면 연락해!');
        if (hug) yield* embrace(s, a, b); else { act(a, 'bow'); act(b, 'bow'); yield 2.7; }
        pose(b, 'wave_small', 'R'); say(b, '응, 너도 조심히 가!'); yield 1; go(s, b);
        const leaving = b.act;
        yield .85; face(a, toward(a, b), b); pose(a, 'wave', 'R'); yield 1;
        // Turn back once for the reply. Do not pull a friend out of
        // a crossing, a fresh gesture or another conversation.
        if (free(b, T) && (!b.act || b.act === leaving) && dist(a, b) < 8) {
          stay(s, b, a); face(a, toward(a, b), b); yield .62;
          pose(b, 'wave', 'R'); yield .78; nod(a); yield 1.25; go(s, b);
        } else yield 1.35;
      },
    },
  };
  // Somebody walking past stands up a scooter, a bicycle or a flower pot that has fallen over, and goes on
  const down = []; let lookIn = 0;
  SCENES.upright = {
    *play(s, [a], { o: it, K, p }) {
      const ok = () => K.there(it) && !it.air, u = atan2(it.x - p.x, it.z - p.z); put(s, a, p.x, p.z, u, 1.3, it); yield there(s); if (!ok() || !K.lies(it)) return;
      face(a, toward(a, it), it); if (rand() < .4) say(a, it.part === 3 ? '길에 누워 있으면 걸려 넘어지지.' : it.part > 12 && it.part < 16 ? '아이고, 화분이 넘어졌네.' : '이거 넘어졌네.'); yield .5;
      const two = empty(a), arg = { two, wide: two ? .16 : .03, k: 0 }; let t = 0, up = false; a.act = { name: 'pick_up', hold: true, two,          // with a bag in one hand the other has to do
        arg, at: () => K.grip(it) };
      yield () => {
        t += D; if (!ok() || !a.st) return null; if (t > .8 && !up) { up = true; K.raise(it, 1.3); } arg.k = min(1, t / .7, max(0, (2.6 - t) / .4));
        { const g = K.grip(it), x = a.x - g.x, z = a.z - g.z, e = hypot(x, z) || 1, q = max(0, e - .46); a.st.x = a.x - x / e * q; a.st.z = a.z - z / e * q; a.st.yaw = atan2(-x, -z); }          // a step in as it comes up
        return t > 2.6;
      };
      a.act = null; yield .3; act(a, rand() < .5 ? 'rub' : 'look'); yield 1.1;
    },
  };
  // An empty cup, can or bottle goes into a litter bin they pass (interact/bins.js)
  const thirst = new WeakMap(), kept = new WeakMap(); let binIn = 3;
  const drinks = a => a.sbg >= 4 && (!a.buy || a.buy.sip), away = a => { a.buy = undefined; a.nocup = a.npc; a.sbg = 0; };
  SCENES.binned = {
    *play(s, [a], { b, p }) {
      put(s, a, p.x, p.z, atan2(b.x - p.x, b.z - p.z), 1.25, b); yield there(s); if (b.hidden || !drinks(a)) return;
      face(a, toward(a, b), b); const buy = a.buy, code = a.sbg, arg = { hand: 'cup', palm: [-.6, -.5, 0], k: 0 }, h = { x: b.x + b.fx * .05, y: b.y + .05, z: b.z + b.fz * .05 }; let t = 0, gone = false;
      s.undo = () => { if (gone || a.nocup !== a.npc) return; a.nocup = undefined; a.buy = buy; a.sbg = code; }; away(a);          // called off before it fell: they still have it
      a.act = { name: 'use_at', hold: true, side: 'L', need: buy?.id || (code === 4 ? 'cup-iced' : 'cup'), colour: buy?.colour, arg, at: () => h };
      yield () => { t += D; arg.k = min(1, t / .6); return t > .85; };
      if (b.hidden) return; // undo returns the cup when the site was unloaded
      gone = true; a.act.need = undefined; arg.hand = 'loose'; stats.binned++; globalThis.__koopSfx?.cue?.('can', buy && buy.id !== 'cup-iced' ? .12 : .05, b.x, b.z, { rate: .5 });
      t = 0; yield () => { t += D; arg.k = 1 - min(1, max(0, t - .15) / .5); return t > .65; }; a.act = null;
    },
  };
  function bins(all, dt) {
    if (!o.bins || (binIn -= dt) > 0) return; binIn = 1; if (fast || live.length >= MOST || live.some(s => s.kind === 'binned')) return; budget = 60;
    for (const a of all) {
      if (!drinks(a) || thirst.get(a) === a.npc || hypot(a.x - px, a.z - pz) > SEEN[1] || !free(a, T)) continue;
      const b = o.bins(a.x, a.z, 9).filter(b => abs(b.y - .9 - a.y) < .8).sort((m, n) => dist(a, m) - dist(a, n))[0]; if (!b || a.buy && T - (kept.get(a.buy) ?? -1e9) < DRINK) continue;
      if (rand() > EMPTY) { thirst.set(a, a.npc); continue; }          // not empty yet: past this bin with it
      const u = b.round ? atan2(a.x - b.x, a.z - b.z) : atan2(b.fx, b.fz);
      const reach = b.round ? .72 : .46;
      const p = [0, .6, -.6].map(q => ({ x: b.x + sin(u + q) * reach, z: b.z + cos(u + q) * reach, y: a.y })).find(p => over(p, a));
      if (p) { begin('binned', { cast: [a], b, p }); return; }
    }
  }
  function fallen(it, K) { if (down.length < 12 && !down.some(d => d.it === it)) stats.fallen++, down.push({ it, K, at: T + roll(2, 6), asked: new WeakMap() }); }
  function helpers(all) {
    for (let i = down.length; i--;) {
      const d = down[i], { it, K } = d; if (!K.there(it) || !it.raise && !it.live && !K.lies(it) || hypot(it.x - px, it.z - pz) > GONE) { down.splice(i, 1); continue; }
      if (T < d.at || !K.lies(it) || live.some(s => s.kind === 'upright')) continue; budget = 40;
      for (const a of all) {
        if (d.asked.get(a) === false || dist(a, it) > 16 || abs((a.y ?? it.y) - it.y) > .8 || !free(a, T) || !grown(a) || ageOf(a) > 74 || a.carry) continue;
        if (!d.asked.has(a)) { stats.asked++; d.asked.set(a, rand() < (HELPS[it.part] ?? SOME)); if (!d.asked.get(a)) continue; }          // whoever wants to help tries again as long as something is in the way
        const p = K.places(it).find(p => clear(a, p.x, p.z)); if (p) { begin('upright', { cast: [a], o: it, K, p }); break; }
      }
    }
  }
  // Customers. Somebody walking past goes into an open shop through its glass door, stays a while out of sight, and comes out of the same
  // door with their own way before them. The leaf (interact/shop-door.js) is let go behind them and falls shut.
  const buying = [], leaf = o.leaf, shopped = new WeakMap(); let nextShop = 5 + 6 * rand(), pushed = null, swinging = false;
  const free1 = () => leaf && !swinging && !live.some(s => s.kind === 'shopin' || s.kind === 'shopout' || s.kind === 'theft');
  const buyer = a => { if (!a.isCrowd || a.wt > 99 || !grown(a) || ageOf(a) >= 80 || T - (shopped.get(a) ?? -1e9) < 150) return false; const was = a.wt; a.wt = 0; const yes = free(a, T); a.wt = was; return yes; };          // standing about for a moment is no reason not to
  const lot = (x, z, y) => o.lot ? o.lot(x, z, y) : o.ok(x, z, y), over = (a, b) => { const n = max(1, Math.ceil(dist(a, b) / .5)); for (let i = 0; i <= n; i++) if (!lot(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n, a.y)) return false; return true; };
  // What they bought there (every second empty cup stays in the shop), in the free hand from the first step outside. Whoever has a bag, a cup, a pram or a trolley already puts it in there.
  function goods(a, d, state) {
    if (drinks(a) && rand() < .5) away(a);
    if (a.sbg || a.strl || a.trl || a.buy && a.buy.who === a.npc) return;
    // Use exactly what passed over the counter. Somebody who only
    // looked leaves empty-handed. Unobserved visits keep the estimate.
    const g = state?.item;
    const b = g ? { id: g.id, colour: g.colour, code: g.id === 'grocery-bag' ? 2 : g.grip === 'hang' ? 3 : g.id === 'cup' ? 5 : 4,
      sip: g.sip || g.id === 'cup' || g.id === 'cup-iced' } : state?.ready === 0 ? null : purchase(d.kind, rand());
    if (!b) return;
    b.who = a.npc; a.buy = b; kept.set(b, T); a.sbg = b.code; stats.carried++;
  }
  const grip = (a, out) => { const arg = { hand: 'palm', k: 0 }; a.act = { name: 'use_at', hold: true, arg, at: () => leaf.handle(out, a._gy ?? a.y) || { x: a.x + sin(a.yaw) * .5, y: (a._gy ?? a.y) + 1, z: a.z + cos(a.yaw) * .5 } }; return arg; };
  const take = d => leaf.take(d.x, d.z, d.nx, d.nz) && (pushed = 0, swinging = true);
  // Street updates pause inside a shop. On leaving, account for that
  // visit once for all nearby counters. The room then replaces its own
  // estimates with observed service and walking times.
  function passShopTime(seconds) {
    if (!(seconds > 0)) return;
    for (const v of buying) {
      v.at -= seconds;
      v.seen -= seconds;
    }
  }
  // Only people we saw cross this tenant's glass. A second entrance
  // leads to the same counter. Borrow neither a neighbour nor a recycled
  // walker. Until the room is actually left, the street owns the visit.
  function shoppers(shop) {
    const list = [];
    if (!shop?.clockId || !shop.doors?.length) return list;
    for (const visit of buying) {
      const { a, d, who, at, shop: front } = visit;
      if (!a.ab || at <= T || !who?.uuid || who !== a.npc || front?.clockId !== shop.clockId ||
          front.sk !== shop.sk || front.name !== shop.name ||
          !shop.doors.some(e => hypot(d.x - e.x, d.z - e.z) < .12 && abs(d.y - e.y) <= .8 &&
            e.nx * d.nx + e.nz * d.nz > .9)) continue;
      list.push({ a, state: visit.state, away: T - visit.seen,
        leave(spent, state, left) {
          if (!a.ab || a.npc !== who || !buying.includes(visit)) return;
          visit.state = state;
          visit.seen = T;
          visit.at = T + max(0, left ?? (at - T - spent));
        } });
    }
    return list;
  }
  SCENES.shopin = {
    *play(s, [a], { d, shop }) {
      s.undo = () => { pushed = null; }; const wall = atan2(-d.nx, -d.nz), f = d.front; put(s, a, f.x, f.z, wall, 1.25); yield there(s); if (!take(d)) return;
      face(a, wall); const arg = grip(a, true); let t = 0; yield () => { t += D; arg.k = min(1, t / .35); return t > .45; };
      t = 0; const b = leaf.at(.22, 1.14); yield () => { t += D; const k = min(1, t / 1), q = k * k * (3 - 2 * k); pushed = 1.35 * q; a.st.x = f.x + (b.x - f.x) * q; a.st.z = f.z + (b.z - f.z) * q; a.st.go = 1; a.st.v = .9; if (leaf.open > 1.05) a.act = null; return k >= 1; };
      a.act = null; pushed = 1.45; const i = leaf.at(.1, -.55); put(s, a, i.x, i.z, wall, 1.1); yield () => (a.x - d.x) * d.nx + (a.z - d.z) * d.nz < -.4;
      a.ab = 1; shopped.set(a, T); buying.push({ a, d, shop, who: a.npc, seen: T, at: T + roll(...STAY) }); stats.bought++;
    },
  };
  // v: 1 at ease, more in a hurry
  function* outOf(s, a, d, v = 1) {
    const i = leaf.at(.1, -.45), out = atan2(d.nx, d.nz); a.x = i.x; a.z = i.z; a.yaw = out; a._tv = -1; a._syT = null; pushed = max(pushed || 0, .4); put(s, a, i.x, i.z, out); yield .4 / v;
    const b = leaf.at(.12, 1.3), arg = grip(a, false); put(s, a, b.x, b.z, out, v);
    yield () => { const w = (a.x - d.x) * d.nx + (a.z - d.z) * d.nz; pushed = max(v > 1 ? pushed : 0, min(1.45, .5 + max(0, w + .5) * 1.15)); if (w > .3) a.act = null; else arg.k = 1 - max(0, w) / .3; return dist(a, a.st) < .15 * v; };
    a.act = null;
  }
  SCENES.shopout = {
    *play(s, [a], { d }) {
      s.undo = () => { pushed = null; }; yield* outOf(s, a, d); if (rand() < .3) { act(a, 'look'); yield 1; }
    },
  };
  function customers(all, dt) {
    if (swinging) {          // the hand, or the closer; it waits for whoever stands where it would come
      const to = pushed ?? (all.some(a => !a.ab && leaf.inWay(a.x, a.z, .95)) || leaf.inWay(px, pz, .95) ? leaf.open : 0); if (!leaf.swing(to, dt) && pushed === null) { leaf.shut(); swinging = false; }
    }
    for (let i = buying.length; i--;) {
      const { a, d, at, who, state } = buying[i], n = hypot(d.x - px, d.z - pz); if (!a.ab || !all.includes(a) || who && a.npc !== who) { buying.splice(i, 1); continue; }          // needed elsewhere meanwhile
      if (T < at) continue; if (n > SEEN[1]) { if (hidden(d.front.x, d.front.z, a.y)) { buying.splice(i, 1); a.x = d.front.x; a.z = d.front.z; a.ab = 0; goods(a, d, state); } continue; }
      if (!free1() || live.length >= MOST + 1 || !open(d.front.x, d.front.z, [a], .5) || !take(d)) continue;
      buying.splice(i, 1); a.ab = 0; goods(a, d, state); begin('shopout', { cast: [a], d });
    }
    if ((nextShop -= dt) > 0) return; nextShop = 1.2; if (fast || !free1() || buying.length >= 6 || live.length >= MOST) return;
    const L = leaf.near(px, pz, SHOPS[1]).filter(d => hypot(d.x - px, d.z - pz) > SHOPS[0]); if (!L.length) { nextShop = 4; return; }
    for (let n = 0; n < 4 && L.length; n++) {
      const d = L.splice(floor(rand() * L.length), 1)[0], f = d.front = { x: d.x + d.nx * .74 - d.nz * .22, z: d.z + d.nz * .74 + d.nx * .22 }, w = d.way = { x: d.x + d.nx * 1.4, z: d.z + d.nz * 1.4, y: d.y };
      if (leaf.busy(d.x, d.z, d.nx, d.nz)) continue; const shop = o.shop?.(w.x, w.z, d.y); if (!shop) continue; d.kind = shop.sk;
      const near = all.filter(a => dist(a, w) < 16 && abs((a.y ?? d.y) - d.y) < .9 && buyer(a)).sort((a, b) => dist(a, w) - dist(b, w));
      const a = open(f.x, f.z, near, .6) && near.slice(0, 4).find(a => over(w, a)); if (a) begin('shopin', { cast: [a], d, shop }); else if (!within(all, d)) continue;
      nextShop = roll(...CUSTOM); return;
    }
  }
  // Nobody at hand: somebody from far off, out of sight, has been in there all along, and goes on along the pavement before the door
  function within(all, d) {
    const w = d.way, a = all.find(a => hypot(a.x - px, a.z - pz) > 25 && buyer(a) && hidden(a.x, a.z, a.y)); if (!a) return false;
    const ok = p => dist(p, w) < 9 && abs((p.y ?? d.y) - d.y) < .9 && over(w, p), p = (o.spots?.(w.x, w.z, ok) || []).find(ok); if (!p) return false;
    Object.assign(a, { ch: p.ch, pts: p.pts, vi: p.vi, d: p.d, ln: p.ln, sw: p.sw, zone: p.zone, yaw: p.yaw, x: d.x - d.nx, z: d.z - d.nz, y: d.y, ab: 1, wt: 0, _tv: -1, _syT: null }); moved.set(a, T); shopped.set(a, T); buying.push({ a, d, who: a.npc, seen: T, at: T + roll(.5, 4) }); return true;
  }
  // after making up they leave the same way, side by side: b takes over a's way (as the pairs of npc-sim.js do), without being moved
  function walkTogether(a, b) { if (!a.pts || !b.pts || !a.isCrowd || !b.isCrowd) return; b.pts = a.pts; b.ch = a.ch; b.vi = a.vi; b.d = a.d; b.zone = a.zone; b.ln = a.ln; b._tv = -1; a._cp = b; b._cp = a; }

  // ---- the director
  function finish(s, cancelled) {
    const i = live.indexOf(s); if (i < 0) return; live.splice(i, 1); s.undo?.();
    for (const a of s.cast) {
      const st = s.held.get(a); if (st && a.st === st) { a.st = 0; a.wt = 0; }
      // A reaction may already have taken over this person's hands.
      if ((cancelled || a.act?.hold) && (!s.poses || !a.act || s.poses.get(a) === a.act)) a.act = null;
      if (cancelled && said.get(a)?.bubble && speechAge(a) !== undefined) a.gm = 0;
      said.delete(a); met.set(a, T);
    }
    stats[cancelled ? 'cancelled' : 'ended']++; if (cancelled) stats.why = cancelled;
  }
  const busy = a => a.hl || a.talkT > 0 || a.specT > 0;
  const upset = (s, taken) => {
    if (s.valid && !s.valid()) return 'gone';
    // A pooled walker may have changed identity while the owner was free.
    if (s.owner && (s.cast[1]?.npc !== s.owner || s.cast[0]?.npc !== s.finder)) return 'gone';
    for (const a of s.cast) {
      const st = s.held.get(a);
      if (a.ab || a.kdT > 0 && !s.loud || a.dgT > 0) return 'hurt'; if (busy(a) || taken && a.npc?.uuid === taken) return 'spoken to';
      if (st ? a.st !== st : a.st) return 'busy';
      if (st && s.poses && a.act && s.poses.get(a) !== a.act) return 'busy';
    }
    const a = s.cast[0]; return !a ? 'over' : hypot(a.x - px, a.z - pz) > GONE ? 'far' : null;
  };
  function begin(kind, c) {
    // Incidents can replace poses continuously inside their own update.
    // Ordinary scenes issue requests only when advancing the script.
    const loud = !!SCENES[kind].loud;
    const s = { kind, cast: c.cast, loud, held: new Map(), poses: loud ? null : new Map(), w: 0, until: null, at: T, it: null, undo: null };
    for (const a of c.cast) met.set(a, T); s.it = SCENES[kind].play(s, c.cast, c); live.push(s); last[kind] = T; stats.started++; stats.by[kind] = (stats.by[kind] || 0) + 1; run(s); return s;
  }
  function run(s) {
    budget = 60;
    for (let i = 0; i < 4; i++) {
      if (s.until) { const r = s.until(); if (r === null || T - s.since > (s.until.long || 14)) return finish(s, 'no way'); if (!r) return; s.until = null; }
      else if (s.w > 0) return;
      const q = s.it.next();
      if (s.poses) for (const a of s.cast) if (s.held.get(a)) s.poses.set(a, a.act);
      if (q.done) return finish(s, null);
      if (typeof q.value === 'function') { s.until = q.value; s.since = T; } else s.w += q.value;
    }
  }
  // Two people from out of sight to a pavement 14 to 40 m away that is out of sight too, b `gap` m behind a (as gather() does): a whom fit() accepts, b whom
  // second() accepts, the two nearest in age. way(p, x, z): is that place good for what they are about to do? Asked before anybody is moved
  const idle = a => { const was = a.wt; if (was > 99) return false; a.wt = 0; const yes = free(a, T); a.wt = was; return yes; };          // standing about for a moment is no reason not to
  function pair(all, fit, second, able = idle) {
    const far = all.filter(a => a.isCrowd && hypot(a.x - px, a.z - pz) > 18 && able(a) && T - (moved.get(a) ?? -1e9) > MOVED / 3 && (fit(a) || second(a)) && hidden(a.x, a.z, a.y)); let two = null, gapOf = 1e9;
    for (const a of far) if (fit(a)) for (const b of far) { const q = abs(ageOf(a) - ageOf(b)); if (a !== b && q < gapOf && second(b)) { gapOf = q; two = [a, b]; } }
    return two;
  }
  function bring(all, fit, gap, second = fit, way = null, able = idle) {
    const two = pair(all, fit, second, able); if (!two) return null;
    for (const p of o.spots?.() || []) {
      const d = hypot(p.x - px, p.z - pz), x = p.x - sin(p.yaw) * gap, z = p.z - cos(p.yaw) * gap, y = p.y; if (d < 14 || d > 40 || !Number.isFinite(y) || !hidden(p.x, p.z, y) || !hidden(x, z, y) || !open(p.x, p.z, [], 1.2) || !clear({ x, z, y }, p.x, p.z) || way && !way({ x: p.x, z: p.z, y }, { x, z, y })) continue;
      two.forEach((a, i) => { Object.assign(a, { ch: p.ch, pts: p.pts, vi: p.vi, d: p.d, ln: p.ln, sw: p.sw, zone: p.zone, yaw: p.yaw, x: i ? x : p.x, z: i ? z : p.z, y, wt: 0, _tv: -1, _syT: null }); moved.set(a, T); });
      return two;
    }
    return null;
  }
  // One of them: the same quiet move. way(p) gives what the scene needs to know about the place, or nothing
  function single(all, fit, way = () => true, able = idle) {
    const L = all.filter(a => a.isCrowd && hypot(a.x - px, a.z - pz) > 18 && T - (moved.get(a) ?? -1e9) > MOVED / 3 && able(a) && fit(a) && hidden(a.x, a.z, a.y)); if (!L.length) return null;
    const a = L[floor(rand() * L.length)];
    let at = null, n = 0;          // the first good place among 60, no more: every one asked costs about .1 ms
    for (const p of o.spots?.(undefined, undefined, p => {
      if (++n > 60) return true; const d = hypot(p.x - px, p.z - pz);
      return !(d < 14 || d > 40 || !Number.isFinite(p.y) || !hidden(p.x, p.z, p.y) || !open(p.x, p.z, [], 1.2)) && !!(at = way({ x: p.x, z: p.z, y: p.y, yaw: p.yaw }));
    }) || []) {
      if (!at) return null;
      Object.assign(a, { ch: p.ch, pts: p.pts, vi: p.vi, d: p.d, ln: p.ln, sw: p.sw, zone: p.zone, yaw: p.yaw, x: p.x, z: p.z, y: p.y, wt: 0, _tv: -1, _syT: null }); moved.set(a, T);
      return { who: a, at };
    }
    return null;
  }
  function cast(kind, all, request) {
    const L = [], kids = SCENES[kind].kids; budget = SCENES[kind].loud ? 400 : 170;          // a loud one is looked for once in minutes
    for (const a of all) {
      const d = hypot(a.x - px, a.z - pz); if (d < SEEN[0] || d > SEEN[1] || T - (met.get(a) ?? -1e9) < AGAIN && !request?.any) continue;
      if (kids ? !(a.npc && (a.npc.guardianUuid || kids > 1) && !a.st && !a.ab && !a.xg && !a._crossWalk && !(a.kdT > 0) && !(a.wt > 0)) : !free(a, T)) continue;
      if (Number.isFinite(a.y) && !o.unseen?.(a.x, a.z, a.y) && o.ok(a.x, a.z, a.y)) L.push(a);
    }
    for (let i = L.length; i-- > 1;) { const j = floor(rand() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
    // For an ordinary street scene, give one random person in earshot
    // the first try. At most one extra visibility check per casting.
    if (!request && L.length > 1) {
      const i = L.findIndex(a => (a.x - px) ** 2 + (a.z - pz) ** 2 <= HEAR * HEAR);
      if (i > 0) {
        const a = L[i];
        if (!o.hidden?.(a.x, a.z, a.y)) { L[i] = L[0]; L[0] = a; }
      }
    }
    for (const a of L) { if (budget <= 0) return null; const c = SCENES[kind].cast(a, L, all); if (c && c.cast.every(b => b && !busy(b) && !holds(b))) return begin(kind, c); }
    if (request?.far && SCENES[kind].far) { budget = 400; const c = SCENES[kind].far((...how) => bring(all, ...how), all, (...how) => single(all, ...how)); if (c) return begin(kind, c); }          // nobody in view fits: out of sight, and heard first
    return null;
  }
  // A scene needs two or three people within a few steps of each other in view, and the near citizens are spread over 190 m. So when few
  // of them are about, two or three from over 25 m off, out of sight, go on with their walk just outside the picture, one behind the
  // other on the same pavement and headed into view (the same quiet move as the pairs of npc-sim.js). Nobody is added or taken away.
  const hidden = o.hidden || o.unseen;   // out of the picture, or behind a building
  function gather(all) {
    let here = 0, kept = 0, crowd = 0; const far = [];
    for (const a of all) if (a.isCrowd) { crowd++; if (a._own) kept++; }
    if (kept < min(KEEP, crowd / 3 | 0)) for (const a of all) if (a.isCrowd && !a._own && free(a, T)) { a._own = 1; if (++kept >= KEEP) break; }   // regional-crowd.js idle() passes them over
    for (const a of all) { const d = hypot(a.x - px, a.z - pz); if (d < SEEN[1] && !hidden(a.x, a.z, a.y)) { if (d > 5 && free(a, T)) here++; } else if (d > 25 && a.isCrowd && free(a, T) && T - (moved.get(a) ?? -1e9) > MOVED && hidden(a.x, a.z, a.y)) far.push(a); }
    if (crowd < QUIET || here >= FEW || far.length < 2) return false;   // late at night the last few people stay spread out
    budget = 60;
    // the pavements whose next 42 m come closest to the player first: along the far edge of the view nobody would get near enough
    const ways = [];
    for (const p of o.spots?.() || []) {
      const d = hypot(p.x - px, p.z - pz), u = sin(p.yaw), v = cos(p.yaw); if (d < 15 || d > 56) continue;
      let best = 1e9, bx = 0, bz = 0; for (const k of [7, 12, 18, 26, 34, 42]) { const x = p.x + u * k, z = p.z + v * k, r = hypot(x - px, z - pz); if (r > 6 && r < min(best, SEEN[1] - 2) && !o.unseen(x, z)) { best = r; bx = x; bz = z; } }
      if (best < 1e9) ways.push([best, p, u, v, bx, bz]);
    }
    ways.sort((a, b) => a[0] - b[0]);
    for (const [, p, u, v, bx, bz] of ways) {
      if (!hidden(p.x, p.z) || hidden(bx, bz) || !ok(p.x, p.z, p.y ?? 0)) continue;
      // the two nearest in age go together: most scenes are between people who could know each other
      let first = far[0], gap = 1e9; for (const a of far) if (ageOf(a) >= 19) for (const b of far) if (b !== a && abs(ageOf(a) - ageOf(b)) < gap) { gap = abs(ageOf(a) - ageOf(b)); first = a; }
      const rest = far.filter(a => a !== first).sort((a, b) => abs(ageOf(a) - ageOf(first)) - abs(ageOf(b) - ageOf(first))), at = [[0, 0]], team = [first];
      for (const [back, side] of [[3.6, .5], [5.4, -.5], [2.4, -.6]]) { const x = p.x - u * back + v * side, z = p.z - v * back - u * side; if (team.length <= (rand() < .5 ? 2 : 1) && rest.length && ok(x, z, p.y ?? 0) && hidden(x, z)) { team.push(rest.shift()); at.push([back, side]); } }
      if (team.length < 2) continue;
      team.forEach((a, i) => { const [back, side] = at[i], x = p.x - u * back + v * side, z = p.z - v * back - u * side; Object.assign(a, { ch: p.ch, pts: p.pts, vi: p.vi, d: p.d, ln: p.ln, sw: p.sw, zone: p.zone, yaw: p.yaw, x, z, y: null, _tv: -1, _syT: null }); moved.set(a, T); });
      stats.gathered += team.length; return true;
    }
    return false;
  }
  // Somebody bolts out of a shop (incident-people.js): find() an open one 9 to 40 m away, inside() two people from out of sight who have been in there,
  // out() through its door, let() the door go, back() in again
  const shop = {
    get free() { return !swinging; },
    find() {
      if (!free1() || fast) return null; const L = leaf.near(px, pz, 40).filter(d => hypot(d.x - px, d.z - pz) > 9);
      for (let n = 0; n < 14 && L.length; n++) {
        const d = L.splice(floor(rand() * L.length), 1)[0]; d.front = { x: d.x + d.nx * .74 - d.nz * .22, z: d.z + d.nz * .74 + d.nx * .22 }; d.way = { x: d.x + d.nx * 1.4, z: d.z + d.nz * 1.4, y: d.y };
        if (!leaf.busy(d.x, d.z, d.nx, d.nz) && open(d.front.x, d.front.z, [], .8) && ok(d.way.x, d.way.z, d.y) && o.shop?.(d.way.x, d.way.z, d.y)) return d;
      }
      return null;
    },
    inside(d, fit, second) {
      const two = pair(P, fit, second), w = d.way, on = p => dist(p, w) < 9 && abs((p.y ?? d.y) - d.y) < .9 && over(w, p), p = two && (o.spots?.(w.x, w.z, on) || []).find(on); if (!p || !take(d)) return null;
      for (const a of two) { Object.assign(a, { ch: p.ch, pts: p.pts, vi: p.vi, d: p.d, ln: p.ln, sw: p.sw, zone: p.zone, yaw: p.yaw, x: d.x - d.nx, z: d.z - d.nz, y: d.y, wt: 0, _tv: -1, _syT: null }); moved.set(a, T); shopped.set(a, T); }
      return two;
    },
    out: outOf, let() { pushed = null; }, back: (s, a, d) => SCENES.shopin.play(s, [a], { d }),
  };
  // Scenes from elsewhere (incident-scenes.js): make(tools) -> { kind: scene }. They never come up by themselves, only through start().
  // loud: the scene is itself what has happened in the street, so events do not end it and somebody in it may lie on the ground.
  const tools = { put, stay, face, act, say, go, there, near, after, clear, open, meetAt, others, like, grown, empty, hand, toward, dist, ageOf, rand, roll, pick, o, shop, idle,
    ok: (x, z, y) => o.ok(x, z, y), get T() { return T; }, get D() { return D; }, get px() { return px; }, get pz() { return pz; }, get all() { return P; },
    drop(s, a) { s.cast = s.cast.filter(b => b !== a); const st = s.held.get(a); s.held.delete(a); if (st && a.st === st) { a.st = 0; a.wt = 0; } } };       // out of the scene, which goes on without them
  const install = make => Object.assign(SCENES, make(tools));
  const leave = a => { for (const s of [...live]) if (s.cast.includes(a)) finish(s, 'hit'); };
  // once a frame. all: everybody near (npc.js), taken: the uuid of the citizen the player is talking to
  function step(t, dt, all, x, z, h, taken = null) {
    T = t; D = dt; px = x; pz = z; P = all;
    if (dt > 0) { fast = hypot(x - qx, z - qz) > 7 * dt ? 3 : max(0, fast - dt); qx = x; qz = z; }   // driving past: no time to watch anything
    for (let i = live.length; i--;) {
      const s = live[i]; let why = upset(s, taken);
      if (!why && !s.loud && o.street?.any && o.street.at(s.cast[0].x, s.cast[0].z)) why = 'event';
      if (!why && (s.n = (s.n || 0) + 1) % 8 === 0 && !s.cast.every(a => all.includes(a))) why = 'gone';
      if (why) { finish(s, why); continue; }
      for (const a of s.cast) if (a.st && a.wt < 1) a.wt = 1;   // the place is theirs as long as the scene lasts
      // Waiting to arrive has its own clock. Count down only timed actions.
      if (!s.until) s.w -= dt;
      run(s);
    }
    if (leaf) customers(all, dt);
    bins(all, dt);
    if (down.length && (lookIn -= dt) <= 0) { lookIn = .4; helpers(all); }
    if (o.spots && (gatherIn -= dt) <= 0) { gatherIn = 3; if (!fast && !live.length && next < 9) gather(all); }   // just before a scene is due: people close by cost about .1 ms each to draw
    if ((next -= dt) > 0) return; next = 1.5; if (fast) return;
    if (live.length >= MOST || o.street?.any && o.street.at(x, z)) return;
    const wx = o.wx?.() || '', c = { h, we: !!o.weekend?.(), wet: /rain|snow|storm/.test(wx), shops: all.some(a => /com|sub/.test(a.zone || '')) }, w = weights(c);
    if (o.harsh?.()) for (const k of KINDS) if (k !== 'late' && k !== 'ask') w[k] *= .3;
    let sum = 0; for (const k of KINDS) { if (T - (last[k] ?? -1e9) < REST || live.some(s => s.kind === k)) w[k] = 0; sum += w[k]; }
    // what does not fit the people at hand gives way to something else, a few tries at a time
    for (let i = 0; i < 9 && sum > 1e-6; i++) {
      let r = rand() * sum, kind = null; for (const k of KINDS) if (w[k] > 0) { kind = k; if ((r -= w[k]) <= 0) break; }
      if (cast(kind, all)) { next = roll(...EVERY); return; }
      sum -= w[kind]; w[kind] = 0;
    }
  }
  // Chance encounters should not take a turn from a scene already
  // underway. Some participants are following their own paths until
  // their cue, so a.st alone does not identify them.
  const holds = a => live.some(s => s.cast.includes(a));
  const forChat = people => live.length ? people.filter(a => !holds(a)) : people;
  return { step, fallen, live, stats, buying, shoppers, passShopTime, install, leave, speechAge, forChat, get fast() { return fast > 0; }, start: (kind, any = true, far = false) => (SCENES[kind] ? cast(kind, P, { any, far }) : null), cancel(why = 'stopped') { for (const s of [...live]) finish(s, why); }, holds };
}
