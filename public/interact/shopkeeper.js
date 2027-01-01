// A board or a stack of crates in front of an open shop has fallen over (knock.js): after a while somebody comes out of the shop, looks,
// stands it up, puts it back where it stood and goes in again. If the player was the one, they get a word about it; who has put it up
// themselves before that is thanked. The glass door is pushed open on the way out, pulled open on the way in and falls shut by itself.
// One person at a time, loaded when needed and let go of afterwards, so nothing stays in memory.
// How often somebody hears it, how long it takes and what they say are estimates.
import { loadPerson, keepDoing, releaseCitizen } from '../npc/citizen-double.js';
import { createBubble } from '../npc/speech-bubble.js';
import { SHOP } from './knock.js';
import { createShopDoor } from './shop-door.js';
import { drivingBody, touch, strikePerson } from '../traffic-ext/street-contact.js';
import { casualties as CA, harmOf, STREET } from '../life/casualties.js';

const { sin, cos, atan2, hypot, min, max, abs, PI, exp, sqrt, floor, imul } = Math;
export const FAR = 45, REST = 25, HEARD = .8, WAIT = [3, 8];          // m from the player, s between two times, share of falls that somebody in the shop notices, s until they come
const WALK = 1.25, DRAG = .7;
export const LINES = {
  me: ['괜찮으세요? 안 다치셨어요?', '아이고, 앞을 좀 보고 다니셔야죠', '괜찮아요, 제가 세울게요', '조심하세요, 여기 좁아요'],
  car: ['아니, 차가 여기까지 올라오면 어떡해요!', '아이고, 놀래라. 다친 사람 없죠?'],
  other: ['아이고, 또 넘어갔네', '이거 묶어 놔야겠네'],
  thanks: ['어머, 세워 주셨네요. 감사합니다!', '고맙습니다, 안 그러셔도 되는데'],
};
const wrap = a => atan2(sin(a), cos(a)), pick = (l, k) => l[floor(k * l.length) % l.length];
const hash = s => { let h = 7; for (const c of s) h = imul(h ^ c.codePointAt(0), 16777619); h = imul(h ^ h >>> 15, 2246822507); return ((h ^ h >>> 13) >>> 0) / 4294967296; };

// The person of this shop, always the same one: own face, plain clothes, an apron in the colour of the shop
const APRONS = ['#2f3b34', '#3a2f2a', '#26303f', '#4a2c30', '#3b3b3d'];
const wear = name => look => {
  const h = hash(name), f = h < .5, age = 26 + floor(hash(name + 'age') * 36), id = 'shop-' + name, profile = look.archAvatar({ uuid: id, age }, f ? 'kr-office-f' : 'kr-office-m');
  delete profile.trim; delete profile.outer; return { profile, opts: { id, age, gear: { chest: [['apron', pick(APRONS, hash(name + 'c'))]] } } };
};

// shopAt(x, z, y): the open shop whose front is next to this place, { name, x, z (at the sign), nx, nz (out of its wall) }, or null
export function createShopkeeper({ THREE, st, knock, coll, shopAt, G = () => globalThis.__game || {}, load = loadPerson, rand = Math.random }) {
  const P = st.pos, bubble = createBubble(G), door = createShopDoor({ THREE, G }), probe = { x: 0, y: 0, z: 0 }; let c = null, clock = 0, next = 0;
  const ground = (x, z, y) => { const h = G().surfaceAt?.(x, z, y + .6, 1.2); return Number.isFinite(h) ? h : y; };
  const say = (line, s = 3) => { c.say = line; c.sayT = s; };
  const there = knock.there;
  // a straight way without a wall or a step in it
  const clear = (ax, az, bx, bz, y) => { const d = hypot(bx - ax, bz - az), n = max(1, Math.ceil(d / .3)); let was = y; for (let i = 0; i <= n; i++) { const x = probe.x = ax + (bx - ax) * i / n, z = probe.z = az + (bz - az) * i / n; probe.y = was; coll?.push?.(probe, .22, was + .9); if (hypot(probe.x - x, probe.z - z) > .08) return false; const h = ground(x, z, was); if (abs(h - was) > .4) return false; was = h; } return true; };

  function fell(o) {
    if (!SHOP.has(o.part) || !there(o)) return;
    if (c) { if (c.shop && !c.todo.includes(o) && hypot(o.x - c.door.x, o.z - c.door.z) < 9) { c.todo.push(o); return true; } return; }
    if (clock < next || rand() > HEARD || hypot(o.x - P.x, o.z - P.z) > FAR) return;
    let shop = shopAt(o.x0, o.z0, o.y); if (!shop) return; const way = door.find(shop.x, shop.z, shop.nx, shop.nz, shop.door ? .12 : 6);          // at low quality only the sign is known: the nearest door on that wall
    if (!way && (shop.door || door.known)) return;
    if (way) shop = { name: shop.name, x: way.base[12], z: way.base[14], nx: way.nx, nz: way.nz };
    const at = { x: shop.x + shop.nx * .55, z: shop.z + shop.nz * .55 }, in_ = { x: shop.x - shop.nx * .6, z: shop.z - shop.nz * .6 };
    c = { shop, door: at, front: { x: shop.x + shop.nx * 1.3, z: shop.z + shop.nz * 1.3 }, in: in_, todo: [o], by: o.by, at: clock + WAIT[0] + (WAIT[1] - WAIT[0]) * rand(), n: null, x: in_.x, z: in_.z, y: ground(at.x, at.z, o.y), yaw: atan2(shop.nx, shop.nz), speed: 0, push: 0, slow: 0, left: 0, goal: null, q: null, all: 0, say: '', sayT: 0, act: null, arg: null }; return true;
  }
  function done() {
    if (c?.down?.ca) CA.drop(c.down.ca.key); if (c?.n) { keepDoing(c.n, null); releaseCitizen(c.n); } if (c) bubble(c, null); if (c?.out) next = clock + REST; c = null;
  }
  const turn = (yaw, dt) => { c.yaw += wrap(yaw - c.yaw) * (1 - exp(-dt * 8)); return abs(wrap(yaw - c.yaw)) < .15; };
  function go(x, z, v, dt, free) {
    const dx = x - c.x, dz = z - c.z, d = hypot(dx, dz); if (d < .1) { c.speed = 0; return true; }
    c.slow = c.goal !== x ? 0 : c.slow + (d < c.left - .01 ? 0 : dt); if (c.goal !== x || d < c.left) c.left = d; c.goal = x;          // seconds without coming nearer: then straight on
    turn(atan2(dx, dz), dt); c.speed = min(c.speed + 4 * dt, (abs(wrap(atan2(dx, dz) - c.yaw)) > 1.2 ? .3 : 1) * v, sqrt(5 * d)); const s = min(d, c.speed * dt); c.x += dx / d * s; c.z += dz / d * s;
    if (free && d > 1.1 && c.slow < 3) { c.body.x = c.x; c.body.z = c.z; c.body.y = c.y; c.body.yaw = c.yaw; G().cj?.avoid?.(c.body, dt); c.x = c.body.x; c.z = c.body.z; }          // round people and things
    return false;
  }
  // Where to stand to take its upper end: beyond that end, or beside it if a wall is there
  function beside(o) {
    for (const { x, z } of knock.places(o)) if (clear(c.door.x, c.door.z, x, z, c.y) || clear(c.door.x, c.door.z, c.front.x, c.front.z, c.y) && clear(c.front.x, c.front.z, x, z, c.y)) return { x, z }; return null;
  }
  // From the body to a place in the world, in its own metres (people/contact-moves.js: left, up, ahead)
  const own = t => { const dx = t.x - c.x, dz = t.z - c.z, s = sin(c.yaw), k = cos(c.yaw), z = c.n.d?.body?.size || 1; return [(dx * k - dz * s) / z, (t.y - c.y) / z, (dx * s + dz * k) / z]; };

  const hold = (t, k = 1) => { c.act = 'use_at'; c.arg = { point: own(t), hand: 'palm', k }; }, off = () => (c.x - c.shop.x) * c.shop.nx + (c.z - c.shop.z) * c.shop.nz;
  // Out: the hand pushes the leaf ahead of the body
  function* leave() {
    const at = c.door; let q = 0; while (door.busy(c.shop.x, c.shop.z, c.shop.nx, c.shop.nz) && (q += c.dt) < 8) yield; if (!door.take(c.shop.x, c.shop.z, c.shop.nx, c.shop.nz)) { while (!go(at.x, at.z, WALK, c.dt)) yield; return; }
    let t = 0; while (door.open < .35 && (t += c.dt) < 1) { c.push = .5; yield; }
    while (!go(at.x, at.z, .95, c.dt)) { const d = off(); c.push = min(1.45, .5 + max(0, d + .5) * 1.15); if (d < .3) hold(door.handle(false, c.y), 1 - max(0, d) / .3); else c.act = c.arg = null; yield; }
    c.act = c.arg = null; const out = door.at(.12, 1.25); if (clear(at.x, at.z, out.x, out.z, c.y)) while (!go(out.x, out.z, WALK, c.dt)) yield; c.push = 0;
  }
  // In: a hand on the bar, a step back as the leaf comes, and through
  function* enter() {
    let q = 0; while (door.busy(c.shop.x, c.shop.z, c.shop.nx, c.shop.nz) && (q += c.dt) < 8) { c.speed = 0; yield; }
    const near = c.speed < 3 && door.take(c.shop.x, c.shop.z, c.shop.nx, c.shop.nz); let t = 0;
    if (near) {
      const a = door.at(.22, .74), b = door.at(.22, 1.2), wall = atan2(-c.shop.nx, -c.shop.nz); while (!go(a.x, a.z, WALK, c.dt) && (t += c.dt) < 5) yield; c.speed = 0; t = 0; while (!turn(wall, c.dt) && (t += c.dt) < 1) yield;
      t = 0; while ((t += c.dt) < .4) { turn(wall, c.dt); hold(door.handle(true, c.y), t / .4); yield; }
      t = 0; while ((t += c.dt) < 1.1) { const k = t / 1.1, q = k * k * (3 - 2 * k); c.push = 1.35 * q; c.x = a.x + (b.x - a.x) * q; c.z = a.z + (b.z - a.z) * q; c.speed = .4 * sin(PI * k); if (door.open < 1.05) hold(door.handle(true, c.y)); else c.act = c.arg = null; yield; }
      c.push = 1.45; c.act = c.arg = null; c.speed = 0;
    }
    while (!go(c.in.x, c.in.z, WALK, c.dt)) yield;
  }

  function* script() {
    const { door } = c; if (!c.todo.some(o => there(o) && (!knock.lies(o) || beside(o)))) return;          // no way to it
    c.out = true; yield* leave();
    const mine = c.by === 1, near = () => hypot(P.x - c.x, P.z - c.z) < 9 && st.mode === 'walk'; let spoke = false;
    if (!c.todo.some(o => there(o) && knock.lies(o))) {          // somebody was quicker
      let t = 0; if (near()) { say(pick(LINES.thanks, rand())); while ((t += c.dt) < 2.4) { if (turn(atan2(P.x - c.x, P.z - c.z), c.dt) && !c.act) c.act = 'bow'; yield; } } else while ((t += c.dt) < 1.5) { c.act = 'look'; yield; }
      c.act = null; c.todo.length = 0;
    }
    while (c.todo.length) {
      const o = c.todo.shift(), ok = () => there(o) && !o.air; if (!ok() || !knock.lies(o)) continue;
      let t = 0; const at = beside(o); if (!at) continue;
      if (!spoke) { spoke = true; const me = mine && near(); say(pick(LINES[me ? 'me' : c.by === 2 ? 'car' : 'other'], rand())); while ((t += c.dt) < 1.7) { const q = me ? P : o; turn(atan2(q.x - c.x, q.z - c.z), c.dt); c.act = me ? 'talk_hand' : c.by === 2 ? 'surprise' : 'hips'; yield; } c.act = null; }
      t = 0; while (!go(at.x, at.z, WALK, c.dt, true) && ok() && (t += c.dt) < 14) yield; if (!ok() || !knock.lies(o) || hypot(at.x - c.x, at.z - c.z) > .5) continue;
      let top = knock.grip(o); while (ok() && !turn(atan2(o.x - c.x, o.z - c.z), c.dt)) yield;
      // down to it, up with it: the hands stay on its upper end
      t = 0; let up = false; while (t < 2.3 && ok()) { t += c.dt; top = knock.grip(o); if (up) { const ex = c.x - top.x, ez = c.z - top.z, e = hypot(ex, ez), q = min(max(0, e - .46), 1.2 * c.dt); c.x -= ex / (e || 1) * q; c.z -= ez / (e || 1) * q; c.speed = q / c.dt; }          // a step in as it comes up, so the hands stay on it
        if (t > .8 && !up) { up = true; knock.raise(o, 1.1); } c.act = 'pick_up'; c.arg = { point: own(top), two: 1, wide: .16, k: min(1, t / .7) * (1 - max(0, min(1, (t - 1.8) / .4))) }; yield; }
      c.speed = 0; c.act = c.arg = null; yield;
      // back to where it stood
      const gx = o.x0 - o.x, gz = o.z0 - o.z, far = hypot(gx, gz);
      if (ok() && !o.t && far > .3 && far < 9 && clear(o.x, o.z, o.x0, o.z0, c.y)) {
        const ux = gx / far, uz = gz / far, back = .42 + min(o.hx, o.hz); let k = 0; t = 0;
        while (ok() && (t += c.dt) < 5 && !go(o.x - ux * back, o.z - uz * back, WALK, c.dt, true)) yield;
        const sx = o.x, sz = o.z; while (ok() && !o.t && k < far) { k = min(far, k + min(1, (far - k) * 3 + .15) * DRAG * c.dt); knock.drag(o, sx + ux * k, sz + uz * k); turn(atan2(ux, uz), c.dt); c.x = o.x - ux * back; c.z = o.z - uz * back; c.speed = DRAG; c.act = 'use_at'; const y = c.y + min(1.05, o.a * 1.8), w = min(.2, o.wide); c.arg = { point: own({ x: o.x - uz * w - ux * .08, y, z: o.z + ux * w - uz * .08 }), other: own({ x: o.x + uz * w - ux * .08, y, z: o.z - ux * w - uz * .08 }), hand: 'palm' }; yield; }
        c.speed = 0; c.act = c.arg = null; yield;
      }
      t = 0; while ((t += c.dt) < .6) yield;
    }
    let t = 0; while (!go(door.x, door.z, WALK, c.dt, true) && (t += c.dt) < 15) yield; yield* enter();
  }
  // Run into by the player's car, like anybody else in the street
  let struckN = 0;
  function struck(dt) {
    const car = st.car, sp = G().fleet?.specs?.[G().fleet.currentId]; if (c.down) {
      const d = c.down, bed = d.ca?.bed; d.t = d.ca ? min(d.t + dt, d.lie - .1) : d.t + dt; c.speed = 0; c.act = bed ? 'on_stretcher' : d.t < d.lie ? 'knocked_down' : null; c.arg = null; if (d.away) { done(); return true; } if (bed) { c.x = bed.x; c.y = bed.y; c.z = bed.z; c.yaw = bed.yaw; d.vx = d.vy = d.vz = 0; return true; } if (d.vy || c.y > ground(c.x, c.z, c.y) + .02) { c.x += d.vx * dt; c.z += d.vz * dt; d.vy -= 9.8 * dt; c.y += d.vy * dt; const g = ground(c.x, c.z, c.y); if (c.y <= g) { c.y = g; d.vy = 0; } } else { d.vx *= .9; d.vz *= .9; c.x += d.vx * dt; c.z += d.vz * dt; }
      probe.x = c.x; probe.z = c.z; probe.y = c.y; coll?.push?.(probe, .3, c.y + .5); c.x = probe.x; c.z = probe.z; if (d.t > d.lie + 1.6) { c.down = null; c.todo.length = 0; c.q = home(); } return true;
    }
    if (st.mode !== 'drive' || !car?.pos || abs(car.speed || 0) < 1.2 || hypot(car.pos.x - c.x, car.pos.z - c.z) > 12 || !/car|bus|moto/.test(sp?.kind || 'car')) return false;
    const B = drivingBody(car, { length: +sp?.length || 4.6, width: +sp?.width || 1.85, mass: +sp?.mass || 1.5, kind: sp?.kind || 'car' }), t = touch(B, c, .32, dt); if (!(t?.speed > 2.2)) return false;
    const k = strikePerson(car, B, t); c.down = { vx: k.vx, vy: k.vy, vz: k.vz, t: 0, lie: 3.6 }; if (CA.hurt(c.key ||= 'shop-' + ++struckN, harmOf(t.speed, 40, STREET)) <= 0) { const d = c.down; d.ca = CA.collapse({ who: 'walker', key: c.key, pos: c, onUp: () => { d.ca = null; }, onAway: () => { d.ca = null; d.away = true; } }); } G().traffic?.wanted?.add?.(t.speed > 9 ? 2 : 1, globalThis.__koopLib?.lifeText?.('rPed')); return true;
  }
  function* home() { let t = 0; while (!go(c.door.x, c.door.z, WALK, c.dt, true) && (t += c.dt) < 15) yield; yield* enter(); }

  // Pushed or pulled by a hand, or on its closer; it waits for whoever stands in its way
  function swing(dt) {
    const by = c?.out && c.push || 0, wait = door.open && (c?.out && door.inWay(c.x, c.z) || door.inWay(P.x, P.z)); if (!by && !door.open) return;
    if (!door.swing(max(by, wait ? door.open : 0), dt) && !by) door.shut();
  }
  return {
    fell, door, get person() { return c?.out ? c : null; }, get now() { return c; },
    step(dt, hidden) {
      if (!(dt > 0)) return; dt = min(dt, .1); clock += dt; swing(dt); if (!c) return; if (hidden || hypot(P.x - c.x, P.z - c.z) > FAR + 25) { door.shut(); return done(); }
      if (!c.n) { if (clock < c.at - 2) return; const o = new THREE.Group(); o.name = 'shopkeeper'; o.visible = false; G().scene?.add(o); c.n = { o }; c.body = { x: c.x, y: c.y, z: c.z, npc: { uuid: 'shop-' + c.shop.name, age: 40 }, wt: 0 }; void load(c.n, wear(c.shop.name), G()); }
      if (c.n.failed) return done(); if (!c.n.d) { if (clock > c.at + 20) done(); return; } if (clock < c.at) return;
      c.dt = dt; if (!c.down) c.all += dt; if (c.sayT > 0) c.sayT -= dt; c.q ||= script(); if (c.all > 120) return done();
      if (struck(dt)) { if (!c) return; } else { if (c.q.next().done) return done(); }
      const h = ground(c.x, c.z, c.y); if (!c.down) c.y += max(-3 * dt, min(3 * dt, h - c.y));
      const { n } = c; n.o.visible = true; n.o.position.set(c.x, c.y, c.z); n.o.rotation.set(0, c.yaw, 0); n.d.obj.position.y = n.foot; keepDoing(n, c.act, c.arg ? { arg: c.arg } : undefined);
      n.d.step(dt, c.speed, undefined, { gesture: 'none', yaw: c.yaw, knock: 0 }, c.sayT > 0 ? c.say : ''); bubble(c, c.sayT > 0 && hypot(P.x - c.x, P.z - c.z) < 30 ? { x: c.x, y: c.y + (n.height || 1.7) + .25, z: c.z } : null);
    },
    dispose() { door.shut(); done(); },
  };
}
