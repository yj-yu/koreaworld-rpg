// What the far street crowd (ambient-crowd.js) does about the events of street-events.js: run away along the pavement, drop first,
// gather loosely and look on, film, telephone, or only turn the head and walk on. Around a fresh blast or a fire nobody appears and
// nobody walks up: they turn back, and the pavement fills again as the closed circle shrinks. Everybody is asked once per event;
// the answer is kept in typed arrays. While nothing has happened one flag is read per frame.
// No THREE and no DOM (tests/ambient-events.mjs). All distances, shares and times are estimates.
import { street, respond, away, reachesLevel } from './street-events.js';
import { answer, meant, LINES } from './greet-back.js';
import { pauseAt, stands, SECONDS, LATE } from './memorial-minute.js';
const { abs, min, max, hypot, atan2, sin, cos } = Math;

export const ACT = { NONE: 0, FLEE: 1, DUCK: 2, WATCH: 3, FILM: 4, CALL: 5, GLANCE: 6, WAVE: 7 };
const { NONE, FLEE, DUCK, WATCH, FILM, CALL, GLANCE, WAVE } = ACT, CODE = { flee: FLEE, duck: DUCK, watch: WATCH, film: FILM, call: CALL, help: WATCH, glance: GLANCE };
// poses of the renderer besides 1 walk, 0 stand, -1 phone, -3 arm up
export const GAIT = { RUN: 2, WAVE: -3, FILM: -4, CALL: -5, DUCK: -6, LIE: -7 };
export const MOST = 25;      // onlookers of the far crowd at once
const STALE = 5;             // seconds after which somebody who comes along is no longer startled by it
const ASKED = 0xffffffff;     // heard the siren, not standing yet
const SPREAD = .018;           // seconds per metre on top of respond(): further off people also need to see others run
const STAY = 10;             // seconds a closed circle keeps its full size

export function createCrowdEvents(S) {
  const { N, ch, s, sg, d, st, lat, latT, x, y, z, yaw, v, tm, hold, tried, gait, ph, seed, mate, g3, nx, hl, dr, rr, fdir, hd, planD, rest, at, P, latMax, latOf, clampLat, STATES: { WALK, WAIT, CROSS, STOP }, rand, stats } = S;
  const act = new Uint8Array(N), go = new Uint8Array(N), eid = new Uint32Array(N), seen2 = new Uint8Array(N), heard = new Uint32Array(N), paused = new Uint32Array(N), hushed = new Uint32Array(N), ev = new Array(N).fill(null);
  const F = () => new Float32Array(N), wait = F(), dur = F(), ring = F(), pace = F(), cool = F(), tA = F();
  const zones = [], born = new Map(), A = { x: 0, z: 0 };
  const met = new Map(); // seed -> how often the player has greeted them, and when
  let greets = 0, ages = null, on = false, busy = 0, lookers = 0, lastId = 0, clk = 0, n = 0, list = [];

  const looks = a => a >= WATCH && a <= CALL;
  const leadOf = i => { const m = mate[i]; return m >= 0 && m < i && mate[m] === i ? m : g3[i] >= 0 && ch[g3[i]] ? g3[i] : i; };
  function set(i, a) { if (looks(act[i])) lookers--; if (looks(a)) lookers++; if (!act[i] && a) busy++; else if (act[i] && !a) busy--; act[i] = a; go[i] = 0; }
  function reset(i) { if (act[i]) set(i, NONE); eid[i] = seen2[i] = heard[i] = paused[i] = hushed[i] = 0; ev[i] = null; cool[i] = 0; }
  const reach = e => e.K.r * (.5 + .5 * e.power), age = e => clk - (born.get(e.id)?.t ?? clk), alive = e => list.includes(e);

  // the circle people keep out of: a blast for a good while, a fire while it burns
  function closedR(e) {
    if (e.kind === 'fire') return 12;
    if (e.kind !== 'blast') return 0;
    const t = age(e); return e.K.run * (.6 + .4 * e.power) * (t < STAY ? 1 : max(0, 1 - (t - STAY) / (e.K.life - STAY)));
  }
  const closed = (X, Z) => { for (let k = 0; k < zones.length; k += 3) if ((X - zones[k]) ** 2 + (Z - zones[k + 1]) ** 2 < zones[k + 2] ** 2) return true; return false; };
  // is somebody at X, Z who goes along ux, uz about to walk into one (or, inside, further in)?
  function into(X, Z, ux, uz) {
    for (let k = 0; k < zones.length; k += 3) { const ex = zones[k] - X, ez = zones[k + 1] - Z, q = hypot(ex, ez); if (q < zones[k + 2] + 6 && (ux * ex + uz * ez) > .25 * q) return true; }
    return false;
  }

  function frame(dt, E) {
    ages = E.age; clk += dt; n++; const src = E.street || street;
    if (!src.any) { if (on) { zones.length = 0; list = src.list; born.clear(); on = false; } return; }
    list = src.live(); on = true; zones.length = 0; let newest = lastId;
    for (const e of list) {
      let b = born.get(e.id); if (!b) born.set(e.id, b = { t: clk, last: e.last }); newest = max(newest, e.id);
      const r = closedR(e); if (r > 4) zones.push(e.x, e.z, r);
    }
    if (born.size > 24) for (const id of born.keys()) if (!list.some(e => e.id === id)) born.delete(id);
    // a new event: everybody at once. After that whoever comes into its reach, a sixteenth of them a frame
    if (newest > lastId) { for (const e of list) if (e.id > lastId) for (let i = 0; i < N; i++) if (ch[i]) ask(i, e, E); lastId = newest; }
    for (let i = n & 15; i < N; i += 16) if (ch[i]) {
      for (const e of list) ask(i, e, E);
      if (zones.length) keepOut(i);
    }
  }

  function ask(i, e, E) {
    const old = act[i], q = hypot(x[i] - e.x, z[i] - e.z);
    if (e.id <= eid[i]) {
      // a car that comes nearer frightens those who only looked; an accident gets a second look from whoever walks past it
      if (e !== ev[i]) return;
      if (e.kind === 'danger') { const m = leadOf(i); if (old === FLEE || old === DUCK || q > e.K.run * .9 || m !== i && act[m] !== FLEE) return; }
      else { if (!seen2[i] && !old && (e.kind === 'crash' || e.kind === 'hit') && q < 13 && st[i] === WALK && leadOf(i) === i) { seen2[i] = 1; start(i, e, GLANCE, 0, 3 + 2 * rand(), 0, 0); } return; }
    }
    if (q > reach(e) || !reachesLevel(e, y[i]) || dr[i] || fdir[i] < 0) return;
    const L = leadOf(i); if (L !== i && ch[L] === ch[i]) return copy(i, L, e, E);
    if (api.join?.(i, e, q)) { eid[i] = e.id; return; } // steps in between two who fight (ambient-fight.js)
    if (old === WATCH && ev[i]?.ended && st[i] === STOP) tm[i] = min(tm[i], 1.2);
    eid[i] = e.id; if (!phones(i)) ev[i] = e; seen2[i] = 0;
    // whoever walks with a child acts as the grown-up
    const paired = mate[i] >= 0, own = E.age?.(i) ?? 35, r = respond(e, seed[i], q, paired ? max(own, 25) : own, null); if (!r) return;
    let a = CODE[r.act]; const late = age(e) > STALE && e.kind !== 'danger';
    if (late && (a === FLEE || a === DUCK)) return; // the closed circle turns them back
    if (old === FLEE || old === DUCK) { if (a !== FLEE && a !== DUCK) return; }
    if (looks(a) && (lookers >= MOST || q > r.ring * 2.2 + 15)) a = GLANCE;
    if ((looks(a) || a === GLANCE) && looks(old)) return;
    start(i, e, a, r.delay + (a === FLEE ? q * SPREAD : 0), a === GLANCE ? max(1.6, r.dur) : r.dur, r.ring, a === FLEE || a === DUCK ? min(r.speed, slowest(own)) : r.speed);
  }
  const slowest = age => age < 13 ? 3 : age >= 70 ? 1.9 : 4.2;
  function start(i, e, a, delay, len, rng, sp) { set(i, a); ev[i] = e; wait[i] = delay; dur[i] = len; ring[i] = rng; pace[i] = sp; tA[i] = 0; }
  // companions do what the one they walk with does, at the pace of the slowest
  function copy(i, L, e, E) {
    if (eid[L] < e.id) { if (eid[L] !== e.id) ask(L, e, E); if (eid[L] < e.id) return; }
    eid[i] = eid[L]; ev[i] = ev[L]; const a = act[L]; if (!a) { if (act[i]) set(i, NONE); return; }
    start(i, ev[L], a === FILM || a === CALL ? WATCH : a, wait[L], dur[L], ring[L], pace[L]);
    if (a === FLEE || a === DUCK) pace[L] = pace[i] = min(pace[L], slowest(E.age?.(i) ?? 35));
  }

  // who is not running turns back before the closed circle (a moment of standing, then round: hold and tried, ambient-crowd stuck)
  function keepOut(i) {
    if (cool[i] > clk || act[i] && act[i] !== GLANCE || leadOf(i) !== i || dr[i]) return;
    const c = ch[i];
    if (st[i] === WALK) {
      sg[i] = at(c, s[i], sg[i]); if (!into(x[i], z[i], P.tx * d[i], P.tz * d[i])) return;
      cool[i] = clk + 3; stats.keptOut = (stats.keptOut || 0) + 1;
      // nowhere to go back to: stay
      if ((d[i] > 0 ? s[i] : c.l - s[i]) < 2 && !((d[i] > 0 ? c.n0 : c.n1)?.length)) { st[i] = STOP; gait[i] = 0; tm[i] = 2 + 3 * rand(); return; }
      if (c.strideGain) turn(i, -d[i]); else { hold[i] = .5 + rand() * .8; tried[i] = 5; }
    } else if (st[i] === WAIT) {
      const l = nx[i], p = l?.[0]?.p; if (!p) return; const j = l[1] === -1 ? 2 * l[4] : l[1] ? p.length - 2 : 0, ux = p[j] - x[i], uz = p[j + 1] - z[i], k = hypot(ux, uz) || 1;
      if (into(x[i], z[i], ux / k, uz / k)) { cool[i] = clk + 3; st[i] = WALK; nx[i] = null; turn(i, -d[i]); }
    }
  }
  function turn(i, dir) { if (d[i] === dir) return; d[i] = dir; latT[i] = latOf(ch[i], dir * rr[i]); v[i] = min(v[i], .5); }

  // which way along the pavement leads away. Only turns somebody who runs clearly the wrong way (k: how clearly)
  function aim(i, k) {
    const c = ch[i]; sg[i] = at(c, s[i], sg[i]); away(ev[i], x[i], z[i], A); const q = (P.tx * A.x + P.tz * A.z) * d[i]; if (q < k) turn(i, -d[i]);
  }
  function run(i) {
    if (st[i] === WAIT || st[i] === STOP) { st[i] = WALK; nx[i] = null; hl[i] = 0; tm[i] = 0; }
    hold[i] = tried[i] = rest[i] = planD[i] = 0; const L = leadOf(i); if (L === i || ch[L] !== ch[i]) aim(i, 0); go[i] = 1; tA[i] = .5;
  }
  // the way on at the end of a piece of pavement for somebody who runs. Round the corner rather than over the road.
  function way(i, links, usable, pv) {
    let best = null, bw = -.25; away(ev[i], x[i], z[i], A); const X = A.x, Z = A.z;
    for (const l of links) {
      const B = l[0]; if (!B?.u || !usable(B) || B === pv && links.length > 1) continue;
      at(B, l[1] ? max(0, B.l - 12) : min(B.l, 12), 0); const ux = P.x - x[i], uz = P.z - z[i], w = (ux * X + uz * Z) / (hypot(ux, uz) || 1) - (l[2] ? 1.2 : 0) + .1 * rand(); if (w > bw) { bw = w; best = l; }
    }
    return best;
  }
  const corner = i => { st[i] = STOP; gait[i] = 0; tm[i] = .8 + rand(); v[i] = 0; };

  // the head toward it, as far as a neck goes; not at all when it is right behind
  function turned(i) { const e = ev[i], r = atan2(e.x - x[i], e.z - z[i]) - yaw[i], a = atan2(sin(r), cos(r)); return abs(a) > 2.5 ? 0 : max(-1.1, min(1.1, a)); }
  const gazes = i => act[i] > 0 && (act[i] !== FLEE || wait[i] > 0) && (act[i] !== DUCK || wait[i] > 0);
  function face(i, dl) { const e = ev[i], r = atan2(e.x - x[i], e.z - z[i]) - yaw[i], a = atan2(sin(r), cos(r)); yaw[i] += a * min(1, dl * 4); return abs(a); }

  // One frame of somebody who does something about an event. True: stands still in this frame although walking (startled, crouched).
  function tick(i, dl) {
    const a = act[i], e = ev[i], L = leadOf(i), led = L !== i && ch[L] === ch[i] && act[L] > 0;
    if (wait[i] > 0) { wait[i] -= dl; if (a < WATCH && st[i] === WALK && wait[i] < .35) { v[i] = 0; gait[i] = 0; return true; } return false; }
    if (a === GLANCE) { if ((dur[i] -= dl) <= 0) set(i, NONE); return false; }
    if (st[i] === CROSS) { if (a === FLEE || a === DUCK) v[i] = min(pace[i], v[i] + 3 * dl); return false; } // on over the road first
    if (a === DUCK) {
      if (led && act[L] === FLEE) dur[i] = 0;
      if ((dur[i] -= dl) > 0) { if (st[i] === WAIT) { st[i] = WALK; nx[i] = null; } if (st[i] === STOP) tm[i] = max(tm[i], .1); hl[i] = 0; v[i] = 0; gait[i] = GAIT.DUCK; return true; }
      set(i, FLEE); dur[i] = 6 + 3 * rand(); gait[i] = 0; run(i); return false;
    }
    if (a === FLEE) {
      if (!go[i]) run(i);
      dur[i] -= dl; const q = hypot(x[i] - e.x, z[i] - e.z);
      if (led ? act[L] !== FLEE : L === i || act[L] !== FLEE || ch[L] !== ch[i]) if (q > ring[i] || dur[i] < 0 && q > min(ring[i], closedR(e) || ring[i] * .6) || dur[i] < -14 || dur[i] < 0 && !alive(e)) {
        // out of breath and out of reach: some turn round to see what it was
        if (L === i && alive(e) && e.K.life > 5 && (seed[i] >>> 8) % 10 < 4 && lookers < MOST && st[i] === WALK) { start(i, e, WATCH, 0, 5 + 9 * rand(), q + 5, 0); return false; }
        if (L !== i && ch[L] === ch[i] && act[L] === WATCH) { start(i, e, WATCH, 0, dur[L], ring[L], 0); return false; }
        set(i, NONE); return false;
      }
      if (st[i] === WALK && L === i && (tA[i] -= dl) <= 0) { tA[i] = .5; aim(i, -.35); }
      if (st[i] === WALK && hypot(e.vx, e.vz) > 1.5) { // out of the path of the car, not only along it
        away(e, x[i], z[i], A); sg[i] = at(ch[i], s[i], sg[i]); const k = A.x * -P.tz + A.z * P.tx;
        if (abs(k) > .3) { latT[i] = clampLat(ch[i], lat[i] + (k > 0 ? 1 : -1)); lat[i] += max(-1.6 * dl, min(1.6 * dl, latT[i] - lat[i])); }
      }
      return false;
    }
    // looking on
    if (go[i] === 2) {
      if (st[i] !== STOP) { set(i, NONE); return false; }
      const q = hypot(x[i] - e.x, z[i] - e.z);
      if (tm[i] > 1.5 && (!alive(e) && e.K.life < 20 || q > max(ring[i], 12) * 3)) tm[i] = .4 + rand(); // it has moved on
      const off = face(i, dl); gait[i] = off < .5 && a === FILM ? GAIT.FILM : off < .5 && a === CALL ? GAIT.CALL : 0;
      if (a === WAVE && off < .6) { tA[i] += dl; if (tA[i] < 1.7) { gait[i] = GAIT.WAVE; ph[i] = .4 + .1 * sin(tA[i] * 13); } }
      return false;
    }
    if (st[i] === STOP && hl[i]) hl[i] = 0;
    if (led && !(st[L] === STOP && go[L] === 2)) { if (st[i] === WAIT) stand(i); return false; }
    const q = hypot(x[i] - e.x, z[i] - e.z);
    if (led || q <= ring[i] || st[i] !== WALK) { stand(i); if (led) tm[i] = tm[L]; return false; }
    const c = ch[i]; sg[i] = at(c, s[i], sg[i]); const k = (P.tx * (e.x - x[i]) + P.tz * (e.z - z[i])) / q;
    if (!go[i]) { go[i] = 1; tA[i] = 22; if (abs(k) > .3 && k * d[i] < 0 && !into(x[i], z[i], -P.tx * d[i], -P.tz * d[i])) turn(i, -d[i]); }
    if ((tA[i] -= dl) <= 0 || k * d[i] < .25 || (d[i] > 0 ? c.l - s[i] : s[i]) < 1.5 || zones.length && into(x[i], z[i], P.tx * d[i], P.tz * d[i])) stand(i);
    return false;
  }
  function stand(i) { go[i] = 2; st[i] = STOP; nx[i] = null; hold[i] = tried[i] = 0; tm[i] = max(2, dur[i]); latT[i] = lat[i]; gait[i] = 0; v[i] = 0; }

  // the speed somebody wants, given what they would walk: vc
  function want(i, vc, free) {
    const a = act[i]; if (wait[i] > 0) return vc;
    if (a === FLEE) return go[i] ? pace[i] * max(.55, free) : 0;
    if (a === GLANCE) { const e = ev[i]; return e.kind !== 'chase' && e.kind !== 'siren' && (x[i] - e.x) ** 2 + (z[i] - e.z) ** 2 < 400 ? vc * .6 : vc; }
    return go[i] === 1 ? vc * 1.3 : vc; // going to look: a little faster
  }
  const flees = i => act[i] === FLEE && !(wait[i] > 0);
  // The player greets (greet-back.js): some lift a hand, some only look. w: { what, x, y, z, yaw }. At most `most` of them. Returns how many it was meant for
  function greet(w, most) {
    const near = [], e = { id: 0, kind: 'hello', x: w.x, y: w.y, z: w.z, vx: 0, vz: 0, K: { life: 60 } }; if (most < 1) return 0;
    for (let i = 0; i < N; i++) { if (!ch[i] || act[i] || dr[i] || fdir[i] < 0) continue; const q = meant(w, x[i], y[i], z[i], yaw[i]); if (q < 90) near.push([q, i]); }
    near.sort((a, b) => a[0] - b[0]); near.length = min(near.length, most);
    for (const [, i] of near) {
      if (api.frighten?.(i)) continue; // the player has hurt them (dread.js)
      const m = met.get(seed[i]), times = m && clk - m.at < 60 ? m.n + 1 : 0; if (met.size > 60) met.delete(met.keys().next().value); met.set(seed[i], { n: times, at: clk });
      const r = answer(w.what, seed[i], ++greets, { age: ages?.(i) ?? 35, times }), L = LINES[r.line], d = hypot(x[i] - w.x, z[i] - w.z), hand = r.act === 'wave' || r.act === 'bow' && w.what !== 'bow', able = st[i] === WALK || st[i] === STOP && !hl[i];
      if (r.act === 'pass') continue; const after = .3 + .5 * rand(); start(i, e, hand && able ? WAVE : GLANCE, after, 2.2, 99, 0);
      if (L && d < 8) api.say?.(i, L[(seed[i] >>> 5) % L.length], 3, after);
    }
    return near.length;
  }
  // a siren goes by (sirens.js): most heads follow it. s: { n, x, z, v }
  function siren(s) {
    const e = s.ev ||= { id: 0, kind: 'siren', get x() { return s.x; }, get z() { return s.z; }, y: 0, vx: 0, vz: 0, K: { life: 60 } };
    for (let i = 0; i < N; i++) if (ch[i] && heard[i] !== s.n && (x[i] - s.x) ** 2 + (z[i] - s.z) ** 2 < 900) { heard[i] = s.n; if (!act[i] && rand() < .65) start(i, e, GLANCE, .2 * rand(), 1.6 + 2.2 * rand(), 0, 0); }
  }
  // the minute of silence on Memorial Day (memorial-minute.js): number k, t seconds old. Those who walk together stop together, nobody on a crossing.
  // Whoever comes along once it is under way walks on: others keep taking the place of those who leave, and in the end everybody would stand
  function minute(k, t) {
    for (let i = 0; i < N; i++) {
      if (!ch[i]) continue;
      if (t >= SECONDS) { if (hushed[i] === k && st[i] === STOP && !dr[i]) tm[i] = min(tm[i], stands(seed[leadOf(i)], t)); continue; }
      if (paused[i] === k) continue;
      if (paused[i] !== ASKED) { paused[i] = t > LATE ? k : ASKED; if (t > LATE) continue; }
      if (st[i] !== WALK || act[i] || dr[i] || fdir[i] < 0) continue;
      const L = leadOf(i), p = pauseAt(seed[L]); if (p == null) { paused[i] = k; continue; }
      if (t < p || L !== i && ch[L] && paused[L] !== k) continue;
      paused[i] = hushed[i] = k; st[i] = STOP; tm[i] = stands(seed[L], t); gait[i] = 0; v[i] = 0; latT[i] = lat[i]; hold[i] = tried[i] = 0;
    }
  }
  // the player has hit them (ambient-fight.js): they run from e, whatever they were doing
  function scare(i, e, len, sp) { eid[i] = max(eid[i], e.id); start(i, e, FLEE, 0, len, e.K.run + 26, sp); }
  // they ring 119 or 112 about something at p (ambient-callers.js): they stand and stay on the telephone until hangUp()
  function phone(i, p) { const e = { id: 0, kind: 'call', x: p.x, y: p.y ?? 0, z: p.z, vx: 0, vz: 0, K: { life: 60 } }; start(i, e, CALL, .3, 60, 999, 0); return e; }
  const phones = i => act[i] === CALL && ev[i]?.kind === 'call', hangUp = i => {
    if (phones(i)) ev[i].ended = true;
    if (st[i] === STOP) tm[i] = min(tm[i], 1.5 + rand()); else set(i, NONE);
  };
  // After a completed call the same walker can lower the telephone and
  // stay on the pavement. A new reaction always owns its own stop.
  function stay(i, seconds) {
    if (!phones(i) || !ev[i].ended || st[i] !== STOP || go[i] !== 2) return;
    const e = ev[i], on = () => ev[i] === e && act[i] === WATCH && st[i] === STOP;
    set(i, WATCH); go[i] = 2; tm[i] = seconds; gait[i] = 0;
    return {
      on, get left() { return tm[i]; },
      extend(n) { if (on()) tm[i] += n; },
      face(p) { if (on()) { e.x = p.x; e.z = p.z; } },
      release() { if (on()) tm[i] = min(tm[i], 1.2); },
    };
  }
  // from the outer ring, running already
  function adopt(i, e, len, sp) { eid[i] = e.id; start(i, e, FLEE, 0, len, e.K.run + 16, sp); go[i] = 1; tA[i] = .5; }
  const api = { join: null, say: null, frighten: null, phone, phones, hangUp, stay, follows: i => leadOf(i) !== i, act, ev, frame, tick, reset, turned, gazes, want, flees, way, corner, closed, into, adopt, scare, greet, siren, minute, age, get on() { return on; }, get busy() { return busy; }, get lookers() { return lookers; }, get list() { return list; } };
  return api;
}
