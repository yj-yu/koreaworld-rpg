// What the people of a shop do of their own accord: the one behind the counter greets, serves and does small work in between;
// customers look along the shelves, take something, queue, pay and go; people at one table talk. shop-people.js owns the
// citizens and their steps, till.js tells the clerk what to do while the player pays.
// How often and how long are estimates, shortened so that a visit of a minute shows them (simplification).
import { goodOf, wearable } from '../people/goods.js';
import { standsOf, queueOf, tillOf, blocked } from './shop-floor.js';

const { sin, cos, atan2, hypot, min, max, abs, floor, random, PI } = Math, ang = a => atan2(sin(a), cos(a)), rnd = (a, b) => a + random() * (b - a);
export const CREW = new Set(['stat', 'mart', 'conv', 'pharm', 'bakery', 'book', 'flower', 'cafe', 'ski']); // rooms whose customers come to the counter on their own feet
const CHORES = { stat: ['shelve', 'wipe', 'till', ''], mart: ['shelve', 'till', 'wipe', ''], conv: ['shelve', 'text', 'wipe', 'till', ''], cafe: ['brew', 'wipe', 'brew', 'till', ''], ski: ['wipe', 'till', 'brew', ''], bakery: ['shelve', 'wipe', 'till', ''], pharm: ['shelve', 'till', 'text', ''], book: ['shelve', 'till', 'text', ''], flower: ['shelve', 'wipe', ''], rest: ['till', 'wipe', 'text', ''] };
const NOD = 1.1, ROUND = [0, .9, -.9, 1.6, -1.6];

// What a guest of a ski house does, one desk after the other, and how many of ten do it (estimates): a lift pass and gear, the gear back,
// something out of a locker, a hot drink from the food court.
const VISITS = [[3, 'ticket', 'form', 'gear'], [1, 'ticket'], [1, 'form', 'gear'], [2, 'back'], [1, 'locker'], [2, 'food']];
const visit = () => { let r = random() * 10; for (const [n, ...list] of VISITS) if ((r -= n) < 0) return list; return ['food']; };
const SKIS = ['#c8352c', '#2f62b8', '#e8e8e4'], hired = () => (random() < .62 ? { id: 'skis', colour: SKIS[floor(random() * 3)], grip: 'cup' } : { id: 'snowboard', colour: ['#2c8f86', '#7d3f8c', '#e0a030'][floor(random() * 3)], grip: 'cup' });

const ME = { me: true, slot: null }; // the player's place in the line, see join

export function createCrew({ room, kind, O, P, J, T, tr, add, go, pickCustomer, occ, low, inDoor, say, arrivals = [], alongAisle, guestSpeed }) {
  const cup = kind === 'cafe' || kind === 'ski'; // served as an order that is made and handed over
  const F = tillOf(room), shops = CREW.has(kind), stands = shops && kind !== 'cafe' ? standsOf(room) : [], line = shops ? queueOf(room, 5) : [], Q = [], cap = kind === 'ski' ? (low ? 4 : 9) : kind === 'cafe' ? (low ? 2 : 3) : low ? 4 : 7;
  const keeper = F?.clerk && P.filter(p => p.role === 'staff').sort((a, b) => hypot(a.x - F.clerk.x, a.z - F.clerk.z) - hypot(b.x - F.clerk.x, b.z - F.clerk.z))[0] || null;
  const world = (x, y, z) => ({ x: O.x + x, y: O.y + y, z: O.z + z }), wares = (J.shelf?.[kind] || []).flatMap(s => s[1].map(r => r[0]));
  // At a labelled bay the customer's hand must come back with something sold there.
  if (J.display?.[kind]) for (const s of stands) {
    const bay = room.spots.find(([x, z, k]) => k === 'shelf' && x === s.x && z === s.z);
    if (bay) s.wares = J.shelf[kind][bay[4]][1].map(([item]) => item);
  }
  const machine = room.machine || (kind === 'cafe' && F ? { x: F.post[0] - F.r[0] * 1.9, z: F.post[1] - F.r[1] * 1.9, yaw: F.yaw + PI, y: 1.12 } : null);
  let clock = 0, serving = null, chore = { k: '', t: 2, side: 0 }, arrive = rnd(3, 8), helping = null, aim = 0, aimT = 0, met = false, hello = -99, brewing = 0, player = { x: 0, z: 0, till: false }, shown = null;
  const crew = {
    F, keeper, stands, line, depart, cmd: null, stop: false, hurry: false,       // cmd: what till.js wants { to, look: [x, z], yaw, task, handAt, scanAt }
    get counterGood() { return serving?.good; }, get scanning() { return serving && serving.t >= .7 && serving.t < 2.9; },
    get busy() { return !!serving; }, get waiting() { return Q.length; },
    // The player joins the end of the line when others were first. ahead: how many are still before them, spot: where to stand
    join() { if (player.till || !Q.length || Q.includes(ME)) return false; ME.slot = null; Q.push(ME); return true; }, quit() { const i = Q.indexOf(ME); if (i >= 0) Q.splice(i, 1); },
    get ahead() { return max(0, Q.indexOf(ME)); }, get spot() { return line[min(line.length - 1, crew.ahead)]; }, onCounter: null,      // onCounter(good or null): draws what a customer has put on the counter
    say: (text, sec) => keeper && say(keeper, text, sec),
    // The clerk of the desk nearest to the player works for them a moment and hands something over
    assist(x, z) { const o = P.filter(p => p !== keeper && p.role?.startsWith('ski-') && p.role !== 'ski-guide').sort((a, b) => hypot(a.x - x, a.z - z) - hypot(b.x - x, b.z - z))[0]; if (o) { o.talkT = 3; helping = { o, t: 0, x, z }; } },
    brew(sec) { brewing = sec; }, get brewing() { return brewing; }, update, extra, shoppers: () => P.filter(p => p.shop),
  };

  // ---- behind the counter
  function walk(p, x, z, dt, speed = 1.05) { const dx = x - p.x, dz = z - p.z, d = hypot(dx, dz); if (d < .03) return true; const m = min(d, speed * dt); p.x += dx / d * m; p.z += dz / d * m; p.go = d > .06; if (d > .25) turn(p, atan2(dx, dz), dt, 9); return d - m < .03; }
  const turn = (p, yaw, dt, k = 6) => { p.yaw += ang(yaw - p.yaw) * min(1, dt * k); };
  function work(dt) {
    const p = keeper; p.go = false; p.task = null; p.handAt = p.scanAt = null; p.look = null; const c = crew.cmd, near = hypot(player.x - F.x, player.z - F.z), up = F.yaw + PI;
    if (c && !serving) { const there = !c.to || walk(p, c.to[0], c.to[1], dt, 1.5); if (there || abs(ang(p.yaw - up)) < 2) turn(p, c.yaw ?? (c.look ? atan2(c.look[0] - p.x, c.look[1] - p.z) : up), dt, 8); if (there) { p.task = c.task || null; p.handAt = c.handAt; p.scanAt = c.scanAt; } p.look = c.look; return; }
    if (serving) return serve(dt);
    if (brewing > 0 && machine) {
      // The timer includes bringing the order back. The same walking speed
      // applies on both legs, even when the next customer is already waiting.
      const speed = 1.3, [x,z] = F.post;
      brewing = max(0, brewing - dt);
      if (brewing * speed <= hypot(machine.x - x, machine.z - z)) {
        if (walk(p, x, z, dt, speed)) turn(p, up, dt);
      } else if (walk(p, machine.x, machine.z, dt, speed)) {
        turn(p, machine.yaw, dt);
        p.task = 'prep';
      }
      return;
    }
    if (near < 1.7 || p.talkT > 0) { if (p.talkT > 0) p.talkT -= dt; if (walk(p, F.post[0], F.post[1], dt)) turn(p, atan2(player.x - p.x, player.z - p.z), dt); p.look = [player.x, player.z]; return; } // somebody stands at the till
    if (clock - hello < 1.8) { p.look = [player.x, player.z]; return; }
    if ((chore.t -= dt) <= 0) { const list = CHORES[kind] || ['till', '']; let k = chore.k; while (k === chore.k && list.length > 1) k = list[floor(random() * list.length)]; chore = { k, t: k ? rnd(5, 10) : rnd(2, 4), side: rnd(-.45, .45) }; if (blocked({ ...room, solid: room.solid.filter(([a, b, x, y]) => abs(x - a - .6) > .01 || abs(y - b - .6) > .01) }, F.post[0] + F.r[0] * chore.side, F.post[1] + F.r[1] * chore.side, .12)) chore.side = 0; }
    const k = chore.k, brew = k === 'brew' && machine, at = brew ? [machine.x, machine.z] : [F.post[0] + F.r[0] * chore.side, F.post[1] + F.r[1] * chore.side];
    if (!walk(p, at[0], at[1], dt, .8)) return;
    turn(p, brew ? machine.yaw : k === 'shelve' ? F.yaw : up + (k ? 0 : .5 * sin(clock * .3)), dt, 4); p.task = brew ? 'prep' : k === 'brew' ? null : k || null;
  }
  // a customer of our own at the till: the thing goes over the counter, is scanned and goes back
  function serve(dt) {
    const s = serving, c = s.p, p = keeper, t = s.t += crew.hurry ? dt * 3 : dt; walk(p, F.post[0], F.post[1], dt, 1.4); turn(p, atan2(c.x - p.x, c.z - p.z), dt); p.look = [c.x, c.z]; c.task = null;
    const give = s.give ||= world(...lift(F.give, .12)), scan = s.scan ||= world(...lift(F.scan, .12)), pay = s.pay ||= world(...lift(F.screen, .16));
    if (cup) {
      if (t < 2.2) p.task = 'till'; if (t > 1.2 && t < 2.4) { c.task = 'hand'; c.handAt = pay; }
      if (t > 2.6) { done(c); brewing = max(brewing, 6); waitForCup(c, c.order, 7); }
      return;
    }
    if (t > .4 && c.goods) { s.good = c.goods; c.goods = null; crew.onCounter?.(shown = s.good); }
    if (t < .7) { c.task = 'hand'; c.handAt = give; }
    else if (t < 1.9) { p.task = 'scan'; p.handAt = scan; p.scanAt = scan; }
    else if (t < 2.9) { p.task = 'till'; c.task = 'hand'; c.handAt = pay; }
    else if (t < 3.6) { p.task = 'hand'; p.handAt = give; c.task = 'hand'; c.handAt = give; }
    else { crew.onCounter?.(shown = null); c.goods = s.good && random() < .4 ? { id: 'grocery-bag', colour: '#e9e8e2', grip: 'hang' } : s.good; done(c); leave(c); }
  }
  // where a drink is waited for: beside the till, along the counter, one place each
  function aside(c) {
    for (const s of [1.15, 1.85, -1.15, -1.85, 2.5]) { const x = F.x + F.r[0] * s * F.k - F.n[0] * .35, z = F.z + F.r[1] * s * F.k - F.n[1] * .35; if (!blocked(room, x, z, .2) && hypot(x - player.x, z - player.z) > .7 && !P.some(o => o !== c && o.off && hypot(o.off[0] - x, o.off[1] - z) < .5)) return c.off = [x, z]; }
    return c.off = [c.x - F.n[0] * .6, c.z - F.n[1] * .6];
  }
  const lift = ([x, z], y) => [x, F.y + y, z];
  function done(c) { serving = null; crew.hurry = false; c.task = null; Q.splice(Q.indexOf(c), 1); c.slot = c.spot = null; }

  // ---- in front of it
  function leave(p) { p.off = null; p.st = 'out'; p.face = null; p.spot = null; go(p, inDoor[0], inDoor[1], () => { p.gone = true; }); }
  // to the next desk of their round; a desk with nobody free is waited for, unless the door would be blocked
  function onward(p) {
    const what = p.round.shift(); if (!what) return leave(p);
    if (what === 'food') { p.round = null; return next(p); }
    const free = stands.filter(s => s.what === what && !s.who && hypot(s.x - player.x, s.z - player.z) > .9), s = free[floor(random() * free.length)];
    if (!s) { if (hypot(p.x - inDoor[0], p.z - inDoor[1]) > 1.5) p.round.unshift(what); p.wait = 1.5; p.after = () => onward(p); return; }
    s.who = p; p.st = 'browse'; p.face = p.spot = null; go(p, s.x, s.z, () => atDesk(p, s));
  }
  // The clerk across the counter types, then gear goes over it one way or the other.
  function atDesk(p, s) {
    p.st = s.what === 'ticket' ? 'pay' : 'browse'; p.face = s.yaw; p.spot = [s.x, s.z];
    const clerk = s.what === 'form' || s.what === 'locker' ? null : P.filter(o => o.role?.startsWith('ski-') && o.role !== 'ski-guide').sort((a, b) => hypot(a.x - s.x, a.z - s.z) - hypot(b.x - s.x, b.z - s.z))[0], at = world(...s.at);
    const busy = t => { if (clerk) clerk.task = t; }, reach = on => { p.task = on ? 'hand' : null; p.handAt = on ? at : null; };
    busy('till'); reach(!clerk); p.wait = rnd(4, 8);
    p.after = () => {
      reach(true); if (clerk) { clerk.task = 'hand'; clerk.handAt = at; } p.wait = .9;
      p.after = () => { reach(false); busy(null); if (clerk) clerk.handAt = null; if (s.what === 'gear') p.goods = hired(); if (s.what === 'back') p.goods = null; p.wait = .5; p.after = () => { s.who = null; onward(p); }; };
    };
  }
  function next(p) {
    if (p.round) return onward(p);
    if (p.picks > 0 && stands.length) {
      const free = stands.filter(s => !s.who && hypot(s.x - player.x, s.z - player.z) > .9), s = free[floor(random() * free.length)];
      if (!s) { p.wait = 1.5; p.after = () => next(p); return; }
      s.who = p; p.st = 'browse'; p.face = p.spot = null; go(p, s.x, s.z, () => look(p, s)); return;
    }
    if (!p.goods && !cup) return leave(p);
    if (Q.length >= line.length - 1) { p.wait = 2; p.after = () => next(p); return; }
    Q.push(p); p.st = 'queue'; p.slot = null;
  }
  function look(p, s, resume, away) {
    p.face = s.yaw; p.spot = [s.x, s.z];
    const finish = () => { p.picks--; s.who = null; next(p); };
    const take = () => {
      p.task = 'hand'; p.handAt = world(...s.at); p.wait = .75;
      p.after = () => {
        const products = s.wares || wares, w = products[floor(random() * products.length)];
        if (w) {
          const g = goodOf(w);
          p.goods = { id: g.id, colour: g.colour, grip: wearable(g.id), sip: g.use === 'sip' };
        }
        p.task = null; p.wait = rnd(.8, 2); p.after = finish;
      };
    };
    if (resume?.item) { p.goods = resume.item; p.after = finish; }
    else if (resume?.taking) take();
    else {
      p.wait = rnd(1.6, 4.2);
      p.after = () => random() < .2 ? finish() : take(); // some only look
    }
    if (resume) p.wait = max(.01, resume.wait - away);
  }
  // People followed through the front door have first claim on existing
  // places. The street keeps their route while the player is in the room.
  const followed = [];
  function follow(v) {
    const { state: s, away } = v;
    const stand = !cup && (s ? stands[s.shelf] : stands.find(o => !o.who));
    const at = s || stand || line[Q.length];
    if (!at || stand?.who) return;
    // A customer just ahead of us cannot already be at a distant till.
    const entering = !s && v.away * guestSpeed < hypot(at.x - inDoor[0], at.z - inDoor[1]);
    const reached = s?.rank >= 0 && s.atTill + away >= 0;
    const from = entering ? { x: inDoor[0], z: inDoor[1], yaw: PI } : reached && !s.paying ? F : at;
    const p = add(v.a.npc, { x: from.x, z: from.z, yaw: from.yaw, role: 'cust', st: 'browse',
      p: { shop: true, arrival: v, picks: stand ? 1 : 0 } });
    followed.push(p);
    if (entering) p.walked = away;
    if (cup) p.order = s?.item || drink();
    if (stand) {
      stand.who = p;
      if (entering || s?.walking) go(p, stand.x, stand.z, () => look(p, stand));
      else look(p, stand, s, away);
    } else if (!s) next(p);
    else if (s.ready <= away) {
      // A saved exit path was already walked in shop-people. A
      // checkout that ended outside our view starts its exit here.
      if (s.ready || !s.points) p.walked = away - s.ready;
      p.goods = s.item; leave(p);
    }
    else if (cup && s.ready - away <= 7) {
      const remaining = s.ready - away;
      brewing = max(brewing, remaining - 1);
      waitForCup(p, s.item, remaining);
    } else {
      if (!cup) p.goods = s.item;
      p.resume = s.rank >= 0 ? max(0, s.atTill + away) : 0;
      if (reached && !serving && !Q.length) {
        p.st = 'pay'; p.slot = 0; p.face = F.yaw; Q.push(p);
        serving = { p, t: p.resume };
        if (p.resume > .4 && p.goods) { serving.good = p.goods; p.goods = null; }
      } else next(p);
    }
    extra(p);
  }

  // Keep the item, position in line and remaining walk, never a room
  // object, mesh or callback. Project the same single till in queue order
  // while away. Walking and brewing can overlap. No player money changes.
  function depart() {
    if (!followed.length) return;
    const service = cup ? 2.6 : 3.6;
    let free = brewing;
    for (const p of Q) {
      if (p.me) continue;
      if (serving?.p === p) p.atTill = serving.t;
      else {
        // First finish the path round the shelves to this place in
        // line. Step up to the till only after the previous sale.
        const points = p.pts?.slice(p.k);
        const path = points?.length && alongAisle({ x:p.x, z:p.z, points }, Infinity, guestSpeed);
        const x = path ? path.x : p.x, z = path ? path.z : p.z;
        const last = hypot(x - F.x, z - F.z) / guestSpeed;
        const arrival = path ? max(free, path.travel) + last
          : p.slot > 0 ? free + last : max(free, last);
        p.atTill = (p.resume || 0) - arrival;
      }
      free = service - p.atTill + (cup ? 6 : 0);
    }
    for (const p of followed) {
      const { x, z, yaw, arrival, atTill } = p, rank = Q.indexOf(p), paying = serving?.p === p;
      const item = p.goods || p.order || (paying && serving.good) || null;
      const points = p.pts?.slice(p.k), walk = points ? alongAisle({ x, z, yaw, points }, Infinity, guestSpeed).travel : 0;
      const ready = p.st === 'out' ? 0 : p.st === 'wait' ? max(.01, p.due - clock)
        : rank >= 0 ? service - atTill + (cup ? 7 : 0) : undefined;
      const from = rank >= 0 ? F : p;
      const left = p.gone ? 0 : ready == null ? null : !ready && points ? walk
        : ready + hypot(from.x - inDoor[0], from.z - inDoor[1]) / guestSpeed;
      const shelf = stands.findIndex(o => o.who === p);
      arrival.leave(clock, { x, z, yaw, points, item, paying, atTill: atTill || 0, rank, ready,
        shelf, walking: p.mode === 'walk', wait: p.wait, taking: p.task === 'hand' }, left);
    }
  }
  function drink() { return { id: random() < .6 ? 'cup-iced' : 'cup', grip: 'cup' }; }
  function waitForCup(c, item, wait) {
    c.st = 'wait'; c.due = clock + wait;
    const off = aside(c);
    go(c, off[0], off[1], () => {
      // A drink is made while the customer walks aside, even if
      // we entered again before they reached the pickup point.
      c.face = F.yaw; c.wait = c.arrival ? max(.01, c.due - clock) : wait;
      c.after = () => { c.goods = item || drink(); leave(c); };
    });
  }
  function enter(now) {
    if (!now && (hypot(player.x - inDoor[0], player.z - inDoor[1]) < 1.3 || P.some(p => p.mode === 'stand' && hypot(p.x - inDoor[0], p.z - inDoor[1]) < .6))) return false; const c = pickCustomer(); if (c === false) return false; const round = kind === 'ski' ? visit() : null, at0 = now && cup && round?.[0] !== 'back' && (!round || random() < .4) && line[Q.length + 1], s = now && !round && stands.filter(s => !s.who)[0 | random() * stands.length], p = add(c, { x: (s || at0 || 0).x ?? inDoor[0], z: (s || at0 || 0).z ?? inDoor[1], yaw: (s || at0 || 0).yaw ?? PI, role: 'cust', st: 'browse', p: { shop: true, picks: cup ? 0 : 1 + floor(random() * 2.4), round } });
    if (s) { s.who = p; look(p, s); } else if (at0) { p.round = null; next(p); } else if (now && round) start(p); else { if (round?.[0] === 'back') p.goods = hired(); p.wait = .4; p.after = () => next(p); if (!now && !crew.cmd && !player.till && clock - hello > 9 && random() < .7) greet(p); } return true;
  }
  // already on their round when the player comes in: at the first desk that is free
  function start(p) { const s = stands.find(s => !s.who && s.what === p.round[0]); if (!s) return onward(p); p.round.shift(); s.who = p; p.x = s.x; p.z = s.z; p.yaw = s.yaw; if (s.what === 'back') p.goods = hired(); atDesk(p, s); p.wait *= random(); }
  function greet() { hello = clock; keeper.cue = null; say(keeper, tr(T.hello), 1.7); keeper.nodAt = clock; }
  function customers(dt) {
    if ((aimT -= dt) <= 0) { aimT = 25; aim = min(cap, Math.round(occ() * cap * rnd(.8, 1.4))); }
    if ((arrive -= dt) <= 0) { arrive = rnd(6, 14); if (P.filter(p => p.shop).length < aim) enter(false); }
    // whoever stands at the till first is served first; the player holds the place while standing there
    const first = Q[0], mine = Q.includes(ME), atTill = first && !first.me && first.slot === 0 && first.mode === 'stand' && hypot(first.x - F.x, first.z - F.z) < .3; player.till = hypot(player.x - F.x, player.z - F.z) < .95 && !(first?.slot === 0);
    Q.forEach((p, i) => { if (serving?.p === p || p.me) return; const n = min(line.length - 1, i + (!mine && (player.till || crew.cmd && first?.slot !== 0) ? 1 : 0)); if (p.slot !== n && !(p.mode === 'walk' && !p.pts)) { p.slot = n; p.face = p.spot = null; go(p, line[n].x, line[n].z, () => { p.face = line[n].yaw; p.spot = [line[n].x, line[n].z]; }); } });
    if (atTill && !serving && !crew.cmd && !crew.stop && brewing <= 0) { serving = { p:first, t:first.resume || 0 }; first.st = 'pay'; }
  }
  // Out of the player's way, and back to their place afterwards. Nobody stands inside anybody else.
  function room_(p, dt) {
    if (p.mode === 'sit' || p.q.transfer || p === keeper || p.path || !(p.shop || p.role === 'server')) return;
    if (push(p, dt, player.x, player.z, p.slot != null ? .55 : .72, 1.5)) { p.look = [player.x, player.z]; return; }
    for (const o of P) if (o !== p && o.mode !== 'sit' && o !== keeper && (p.mode === 'walk' || o.mode !== 'walk') && !(p.delay > 0 || o.delay > 0)) push(p, dt, o.x, o.z, .46, .7);
    if (p.mode === 'stand' && p.spot && serving?.p !== p) { const d = hypot(p.spot[0] - p.x, p.spot[1] - p.z); if (d > .10 && hypot(player.x - p.spot[0], player.z - p.spot[1]) > .6) walk(p, p.spot[0], p.spot[1], dt, .7); }
  }
  function push(p, dt, x, z, r, k) { let dx = p.x - x, dz = p.z - z, d = hypot(dx, dz); if (d >= r) return false; if (d < .02) { dx = cos(p.yaw); dz = -sin(p.yaw); d = 1; } const a = atan2(dx, dz); for (const t of ROUND) { const nx = p.x + sin(a + t) * k * dt, nz = p.z + cos(a + t) * k * dt; if (!blocked(room, nx, nz, .18)) { p.x = nx; p.z = nz; p.go = true; return true; } } return false; }

  // ---- at the tables: one speaks for a while, the others look over
  const tables = new Map();
  function chatter(dt) {
    for (const p of P) { const g = p.grp; if (!g || !p.seat || p.mode !== 'sit') { if (p.q.murmur && p !== keeper) p.q.murmur = ''; continue; } let t = tables.get(g); if (!t) tables.set(g, t = { t: rnd(0, 5), who: null, list: [], at: 0 }); if (t.at !== clock) { t.at = clock; t.list.length = 0; } t.list.push(p); }
    for (const [g, t] of tables) {
      if (t.at !== clock) { tables.delete(g); continue; } if (t.list.length < 2) { t.list[0].q.murmur = ''; continue; }
      if ((t.t -= dt) <= 0) { t.who = t.who && random() < .45 ? null : t.list[floor(random() * t.list.length)]; t.t = t.who ? rnd(2, 4.5) : rnd(1, 4); }
      for (const p of t.list) p.q.murmur = p === t.who && !(p.q.lean > .02) && !(p.q.spoon?.lift > .1) ? '.' : '';
    }
  }

  function update(dt, lx, lz) {
    clock += dt; player.x = lx; player.z = lz; if (helping) { const h = helping, o = h.o; h.t += dt; o.task = h.t < 1.6 ? 'till' : h.t < 2.8 ? 'hand' : null; o.handAt = h.t < 1.6 || h.t >= 2.8 ? null : world((o.x + h.x) / 2, F.y + .12, (o.z + h.z) / 2); if (h.t >= 2.8) helping = null; } if (!keeper) return chatter(dt);
    if (!met && clock > .45) { met = true; if ((shops || kind === 'rest') && !(keeper.talkT > 0)) greet(); }
    if (shops) customers(dt); work(dt); for (const p of P) if (p !== keeper) { p.go = false; if (!p.pts && !(p.wait > 0)) p.look = null; room_(p, dt); if (p.shop && p.mode === 'stand' && p.face != null) turn(p, p.face, dt, 6); } chatter(dt);
  }
  // after shop-people.js has written the pose of p: what only we know
  function extra(p) {
    const q = p.q; if (p.go && q.mode === 'stand') q.mode = 'walk'; q.taskY = F?.y; q.handAt = p.handAt; q.scanAt = p.scanAt; q.goods = p.goods || null;
    if (p.look && q.mode !== 'sit') q.hdY = max(-1, min(1, ang(atan2(p.look[0] - p.x, p.look[1] - p.z) - p.yaw))) * .8;
    if (p === keeper && clock - (p.nodAt ?? -9) < NOD) { const u = (clock - p.nodAt) / NOD; q.nod = .85 * sin(PI * u) ** 2; q.lean = .05 * sin(PI * u) ** 2; q.smile = .8; }
  }
  if (shops && keeper) {
    const rank = v => v.state?.rank >= 0 ? v.state.rank : line.length;
    for (const v of arrivals.sort((a, b) => rank(a) - rank(b))) {
      if (followed.length >= cap) break;
      follow(v);
    }
    aim = min(cap, Math.round(occ() * cap * rnd(.9, 1.4))); aimT = 25;
    for (let i = followed.length; i < aim; i++) if (!enter(true)) break;
  }
  return crew;
}
