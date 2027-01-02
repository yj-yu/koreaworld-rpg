// Walking through the big terminals and going through departure in the real order: check in, hand in a suitcase, boarding pass
// check, security, passport control on international routes, the gate printed on the pass, then the bridge (boarding.js).
// Arriving passengers walk back up the bridge, collect the suitcase downstairs and leave through the lobby.
import { GROUND, UPPER, DEPTH, within, level } from './hubs.js';
import { SHUT, hubOf, upcoming, nextDomestic, flight as flightOf } from './hub-flights.js';
import { baggageTag, createBaggageRecovery } from './baggage-recovery.js';
import { baggageHandoffTarget, canClaimAtScene, createBaggageRecoveryFlow } from './baggage-recovery-flow.js';
import { local } from './layout.js';
import { baggageHandoffPoint } from './baggage-handoff.js';
const { abs, max, min, hypot, atan2, sin, cos, round, ceil, floor } = Math;
const turns = [[.77, .64, .77], [.77, -.64, .77], [.26, .97, .5], [.26, -.97, .5]];
const PAD = .32, CELL = 3, tr = s => globalThis.__i18n?.tr?.(s) ?? s;

/** Floors, furniture and closed barriers of one plan. locked(d, k, from) may refuse a step. */
export function ground(plan, K) {
  /** Height of the floor under (d, k) for somebody at height y, or null outside every area. */
  function floorAt(d, k, y, pad = PAD) {
    let best = null;
    for (const z of plan.zones) {
      if (!within(z, d, k, pad)) continue;
      const h = level(z, d, k); if (z.escalator && abs(h - y) < .6) return h; if (abs(h - y) < .6 && (best == null || abs(h - y) < abs(best - y))) best = h;
    }
    return best;
  }
  const open = (d, k, y) => { const h = floorAt(d, k, y); return h != null && K.free(d, k, h, .28) ? h : null; };
  /** One frame of walking from (d, k, y) by (dx, dz), in short steps so that nobody runs through a rail. Slides along walls. */
  function move(d, k, y, dx, dz, locked) {
    if (!dx && !dz) return [d, k, y];
    const n = max(1, ceil(hypot(dx, dz) / .12)), a = dx / n, b = dz / n;
    for (let i = 0; i < n; i++) {
      let done = false;
      // Most strides go straight through. Only compute slide vectors
      // after a collision, keeping the two axis retries last.
      for (let j = 0; j < turns.length + 3; j++) {
        let u = a, v = b;
        if (j && j <= turns.length) {
          const turn = turns[j - 1];
          u = (a * turn[0] - b * turn[1]) * turn[2];
          v = (a * turn[1] + b * turn[0]) * turn[2];
        } else if (j === turns.length + 1) v = 0;
        else if (j === turns.length + 2) u = 0;
        if (!u && !v) continue; const h = open(d + u, k + v, y); if (h == null || locked?.(d + u, k + v, h, d, k)) continue;
        d += u; k += v; y = h; done = true; break;
      }
      if (!done) break;
    }
    return [d, k, y];
  }
  return { floorAt, open, move };
}

/** A net of 3 m cells over all floors, for the way to a counter, a hall or a gate. Stairs and departure halls are single links. */
export function wayfinder(plan, G) {
  const cells = new Map(), list = [], key = (l, i, j) => l * 1e8 + (i + 4000) * 8192 + j + 4000, lvl = y => round(y);
  function add(d, k, y) { const c = { d, k, y, near: [], cost: Infinity, next: null, via: null }; list.push(c); return c; }
  for (const z of plan.zones) if (!z.escalator && !z.clear && !z.door) {
    const r = z.r ? z.r : 0, c = z.r ? [[z.d - r, z.k - r], [z.d + r, z.k + r]] : [];
    if (!z.r) for (let s = z.s0; s <= z.s1; s += (z.s1 - z.s0) / 24) for (const t of [z.t0, z.t1]) c.push(z.f.to(s, t));
    const x0 = floor(min(...c.map(p => p[0])) / CELL), x1 = ceil(max(...c.map(p => p[0])) / CELL), y0 = floor(min(...c.map(p => p[1])) / CELL), y1 = ceil(max(...c.map(p => p[1])) / CELL);
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) { const d = i * CELL, k = j * CELL, q = key(lvl(z.y), i, j); if (!cells.has(q) && within(z, d, k, .5) && G.open(d, k, z.y) != null) cells.set(q, Object.assign(add(d, k, z.y), { i, j, l: lvl(z.y) })); }
  }
  // Straight lines keep off the stairs: their steps would carry the walker away. Links alone lead over them.
  const free = (d, k, y) => G.open(d, k, y) != null && !plan.escalators.some(e => { const [u, t] = e.f.from(d, k); return abs(u) < 2 && t > .05 && t < e.run - .05 && abs(e.y + e.rise * t / e.run - y) < .8; });
  for (const c of cells.values()) for (const [i, j, w] of [[1, 0, 1], [0, 1, 1], [1, 1, 1.42], [1, -1, 1.42]]) {
    const o = cells.get(key(c.l, c.i + i, c.j + j)); if (!o || ![.17, .34, .5, .66, .83].every(u => free(c.d + (o.d - c.d) * u, c.k + (o.k - c.k) * u, c.y))) continue;
    c.near.push([o, w * CELL]); o.near.push([c, w * CELL]);
  }
  // A corner cut off by furniture is no place to start or end a way.
  { const seen = new Set(); for (const c of cells.values()) { if (seen.has(c)) continue; const part = [c]; seen.add(c); for (const q of part) for (const [o] of q.near) if (!seen.has(o)) { seen.add(o); part.push(o); } if (part.length < 30) for (const q of part) q.cut = true; } }
  function closest(d, k, y, r = 7) { let best = null, m = r; for (const c of list) { if (c.i == null || c.cut || abs(c.y - y) > .7) continue; const l = hypot(c.d - d, c.k - k); if (l < m) { m = l; best = c; } } return best; }
  /** The cell to walk to first: the one with the shortest way left among those in a straight free line. */
  function first(d, k, y) {
    const near = []; for (const c of list) if (c.i != null && c.cost < Infinity && abs(c.y - y) < .7) { const l = hypot(c.d - d, c.k - k); if (l < 5.5) near.push([c.cost + l, c, l]); }
    near.sort((a, b) => a[0] - b[0]);
    // Between two cells already: carry on to the second one, not back to the first.
    for (const [, c] of near) { const o = c.next; if (!o || c.via) continue; const L = hypot(o.d - c.d, o.k - c.k), u = ((d - c.d) * (o.d - c.d) + (k - c.k) * (o.k - c.k)) / L / L; if (u > .08 && u < 1 && hypot(c.d + (o.d - c.d) * u - d, c.k + (o.k - c.k) * u - k) < .2) return o; }
    for (const [, c, l] of near.slice(0, 12)) { const n = ceil(l / .15); let ok = true; for (let j = 1; j < n && ok; j++) ok = free(d + (c.d - d) * j / n, k + (c.k - k) * j / n, y); if (ok) return c; }
  }
  // way: points passed on the link. Searches run backwards from the goal, so links are stored at their far end.
  const links = new Map(), riding = [];
  function link(a, b, way) {
    const p = closest(...a, 9), q = closest(...b, 9); if (!p || !q) return; let len = 0; const all = [[p.d, p.k, p.y], ...way, [q.d, q.k, q.y]]; for (let i = 1; i < all.length; i++) len += hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]);
    const l = links.get(q) || []; l.push([p, len, way]); links.set(q, l); riding.push(p);
  }
  for (const e of plan.escalators) {
    const p = (s, t, y) => [...e.f.to(s, t), y], down = [p(-.95, -2.4, e.y), p(-.95, e.run + 2.8, e.y + e.rise)], way = s => [p(s, -.6, e.y), p(s, 0, e.y), p(s, e.run / 2, e.y + e.rise / 2), p(s, e.run, e.y + e.rise), p(s, e.run + .8, e.y + e.rise)];
    if (e.name !== 'arrivals') link(p(.95, -2.4, e.y), p(.95, e.run + 2.8, e.y + e.rise), way(.95)); link(down[1], down[0], way(-.95).reverse());
  }
  for (const c of plan.clear) for (let i = 0; i < c.lanes; i++) {
    const s = (i - (c.lanes - 1) / 2) * 5.4 + 1.25, p = t => [...c.f.to(s, t), UPPER]; link(p(-3), p(DEPTH + 3), [p(0), p(2.6), p(8), p(12.4), p(15), p(20), p(27), p(30), p(DEPTH)]);
  }
  { const { f, s, t } = plan.exit, p = q => [...f.to(s, q), GROUND]; link(p(t + 6), p(t - 6), [p(t + 3), p(t - 3)]); }
  /** Distances of every cell to the goal [d, k, y]. Returns false when nothing leads there. */
  function aim(goal) {
    for (const c of list) { c.cost = Infinity; c.next = c.via = null; }
    const g = closest(goal[0], goal[1], goal[2], 9); if (!g) return false;
    g.cost = hypot(g.d - goal[0], g.k - goal[1]);
    // Buckets of one metre keep this to one pass over the cells.
    const buckets = [[]]; const push = c => { const b = c.cost | 0; while (buckets.length <= b) buckets.push([]); buckets[b].push(c); }; push(g);
    for (let b = 0; b < buckets.length; b++) for (const c of buckets[b]) { if ((c.cost | 0) !== b) continue; for (const [o, w] of c.near) if (c.cost + w < o.cost - 1e-6) { o.cost = c.cost + w; o.next = c; o.via = null; push(o); } for (const [o, w, way] of links.get(c) || []) if (c.cost + w < o.cost - 1e-6) { o.cost = c.cost + w; o.next = c; o.via = way; push(o); } }
    return true;
  }
  /** Way from (d, k, y) to the goal as points, and its whole length. */
  function route(d, k, y, goal, length = 40) {
    const out = [[d, k, y]]; let run = 0, c = null, far = 0;
    // On the stairs already: go on to their end, never back to the foot of them.
    for (const o of riding) if (o.via) for (let i = 1; i < o.via.length && !c; i++) { const [a, b, h] = o.via[i - 1], [e, g, q] = o.via[i], L = hypot(e - a, g - b) || 1, u = ((d - a) * (e - a) + (k - b) * (g - b)) / L / L; if (u >= 0 && u <= 1 && hypot(a + (e - a) * u - d, b + (g - b) * u - k) < 1 && abs(h + (q - h) * u - y) < .8) { out.push(...o.via.slice(i)); c = o.next; far = c.cost + hypot(c.d - d, c.k - k); } }
    if (!c) for (const e of plan.escalators) { // on a stair that runs the other way: ride it to its end first
      const [u, t] = e.f.from(d, k); if (abs(u) > 1.9 || t < 0 || t > e.run || abs(level(e, d, k) - y) > .5) continue;
      const up = u > 0 && e.name !== 'arrivals', q = up ? closest(...e.f.to(.95, e.run + 2.8), e.y + e.rise, 9) : closest(...e.f.to(-.95, -2.4), e.y, 9);
      if (q && q.cost < Infinity) { out.push([...e.f.to(u, up ? e.run + .8 : -.8), up ? e.y + e.rise : e.y]); c = q; }
    }
    c ||= first(d, k, y) || closest(d, k, y, 8); if (!c || c.cost === Infinity) return null;
    far ||= c.cost + hypot(c.d - d, c.k - k);
    while (c && run < length) { const last = out[out.length - 1]; run += hypot(c.d - last[0], c.k - last[1]); if (out.length > 1 || hypot(c.d - d, c.k - k) > .4) out.push([c.d, c.k, c.y]); if (c.via) out.push(...c.via); if (!c.next) { out.push(goal); break; } c = c.next; }
    // Straighten the first metres where the floor is free.
    for (let i = min(out.length - 1, 7); i > 1; i--) { const [e, g, h] = out[i]; if (abs(h - y) > .3) continue; const n = ceil(hypot(e - d, g - k) / .15); let ok = true; for (let j = 1; j < n && ok; j++) ok = free(d + (e - d) * j / n, k + (g - k) * j / n, y) && !plan.clear.some(q => abs(q.f.from(d + (e - d) * j / n, k + (g - k) * j / n)[0]) < q.half && q.f.from(d + (e - d) * j / n, k + (g - k) * j / n)[1] > 0 && q.f.from(d + (e - d) * j / n, k + (g - k) * j / n)[1] < DEPTH); if (ok) { out.splice(1, i - 1); break; } }
    return { points: out, far };
  }
  return { aim, route, closest, cells: list };
}

/** What the traveller has done so far. It stays with the player (st.airTrip) from the kiosk to the baggage belt. */
export const newTrip = () => ({ flight: null, bag: '', seat: null, stage: 0, arrived: false });
const spotAt = (view, d, k, y, kinds) => { let best = null, m = 9; for (const s of view.spots) { if (!kinds.includes(s.kind) || abs(s.y - y) > 1) continue; const l = hypot(s.d - d, s.k - k); if (l < s.r && l < m) { m = l; best = s; } } return best; };

export function hubs(field, api) {
  // api: { view(h) builds or returns the terminal, drop(h), gate (boarding.js), stand(h), time, ui, real() }
  const list = field.terminals.map(t => hubOf(field, t)).filter(Boolean);
  let on = null, st = null, ticket, y = 0, d = 0, k = 0, told = '', toldT = 0, hold = 0, holdKey = '', aimKey = '', path = null, goalText = '', guideT = 0, busy = null, near = null, walkers = null;
  let arrivalOnly = null, visit = 0;
  const baggageKey = `koop.airport.baggage.v2.${field.code}`;
  const baggage = createBaggageRecovery({ clock: () => api.time.now(), defaultReward: 30 });
  const baggageFlow = createBaggageRecoveryFlow({ recovery: baggage, clock: () => api.time.now() });
  const persistBaggage = () => { try { localStorage.setItem(baggageKey, JSON.stringify(baggage.exportState())); } catch {} };
  try { const saved = localStorage.getItem(baggageKey); if (saved) baggage.restoreState(saved); } catch {}
  const playerId = () => api.playerId?.() || 'player';
  const delegateFor = tag => `DELEGATE-${String(tag).slice(-4)}`;

  const now = () => api.time.now() / 1000;
  const trip = () => {
    if (arrivalOnly) return arrivalOnly;
    const fresh = !st.airTrip;
    const J = st.airTrip ||= newTrip();
    // Leaving the terminal unloads the physical belt object, but the recovery
    // record remains authoritative. Restore it on every re-entry, not only
    // when the passenger object is created for the first time; otherwise a
    // same-session road return could show the recovery desk with no claimable
    // suitcase.
    const saved = baggage.activeFor(playerId(), on?.key);
    const needsPhysicalRestore = !api.view(on).S.bag && J.bag === 'sent';
    if (saved && (fresh || needsPhysicalRestore)) {
      J.flight = null;
      J.bag = 'sent';
      J.tag = saved.tag;
      J.ownerId = saved.ownerId;
      J.delegateCode = saved.delegateCode;
      J.arrived = true;
      J.stage = 3;
      J._restoredBaggage = true;
      J._handoffAt = Array.isArray(saved.handoffAt) ? [...saved.handoffAt] : null;
    }
    return J;
  };
  const crew = () => !!globalThis.document?.body?.classList?.contains?.('duty-pilot');
  const say = (toast, text, kind) => { const t = performance.now(); if (text === told && t - toldT < 6000) return; told = text; toldT = t; toast?.(tr(text), kind); };
  function enter(h, who, at) {
    on = h; st = who; ticket = who.tpFrom; [d, k, y] = at; aimKey = ''; near = null; hold = 0; walkers = null; who.hallEye = true; who.vy = 0; api.show(h, true);
    // A road exit before security keeps the ticket for a return visit.
    // At a different terminal the same slot can mean another departure,
    // gate and bag counter. Arrivals no longer carry a departure flight.
    const issued = who.airTrip?.flight;
    if (issued?.terminal && issued.terminal !== h.key) who.airTrip = null;
    else if (issued?.terminal && at[2] < 1) {
      // On a return from the road the timetable may have recovered from
      // an offline visit. The same gate and slot can now fly elsewhere.
      const current = flightOf(h, issued.slot, now(), api.real());
      if (current.number !== issued.number || current.dest.code !== issued.code) who.airTrip = null;
    }
    const J = trip();
    if (J._restoredBaggage && !api.view(on).S.bag) {
      const loops = api.view(on).loops;
      if (loops.length) {
        const point = Array.isArray(J._handoffAt) && J._handoffAt.length >= 2
          ? J._handoffAt
          : null;
        api.view(on).S.bag = point
          ? { on: 'loop', f: loops[0], t: 28, at: [point[0], point[1]] }
          : { on: 'loop', f: loops[0], t: 0 };
      }
    }
    const restoredBaggage = J._restoredBaggage === true;
    if (at[2] < 1) { J.stage = 0; if ((J.arrived || J.leaving) && !restoredBaggage) J.bag = ''; J.arrived = J.leaving = false; }
    if (J.flight && J.flight.at <= now() + 5 && !J.arrived) who.airTrip = newTrip();
  }
  function closeHall() {
    visit++;
    api.ui.close?.();
    // A nearby hall stays loaded. Neither an interrupted drop nor an
    // unclaimed suitcase belongs on the belt during the next visit.
    api.view(on).S.bag = null;
    arrivalOnly = null;
    api.show(on, false); api.ui.hide();
    // Each walker points into the connected navigation graph. An old
    // baggage offer can also capture the entire rendered terminal.
    walkers = path = near = busy = null;
    on = st = null;
  }
  function leave() {
    if (!on) return; if (st) st.hallEye = false; closeHall();
  }
  const lanes = c => Array.from({ length: c.lanes }, (_, i) => (i - (c.lanes - 1) / 2) * 5.4 + 1.25);
  const hallOf = (e, g) => { for (const c of on.plan.clear) { const [s, t] = c.f.from(e, g); if (abs(s) < c.half + .3 && t > -1.6 && t < DEPTH + 1.6) return { c, s, t }; } };
  const doorOf = (e, g) => { for (const G of on.plan.gates) { const [s, t] = G.f.from(e, g); if (abs(s) < 1.4 && t > -3.4 && t < 2.4) return { G, s, t }; } };
  // Lines that open only for the right traveller. One way: nobody walks back out through security.
  function locked(e, g, h, e0, g0) {
    if (abs(h - UPPER) > .3) { const q = on.plan.exit.f.from(e, g), p = on.plan.exit.f.from(e0, g0); return h < 1 && abs(q[0] - on.plan.exit.s) < 4 && p[1] < 31.5 && q[1] >= 31.5; }
    const a = hallOf(e, g), J = trip();
    if (a) { const from = a.c.f.from(e0, g0)[1]; for (const [q, n] of [[1.75, 1], [13.6, 2], [27.6, 3]]) { if (n === 3 && !on.plan.passports) continue; if (from < q && a.t >= q && J.stage < n || from >= q && a.t < q) return true; } }
    const b = doorOf(e, g); if (b && b.t > -.45 && b.G.f.from(e0, g0)[1] < b.t && !mayBoard(b.G)) return true;
    return false;
  }
  const run = J => J.flight && flightOf(on, J.flight.slot, now(), api.real());
  function mayBoard(G) { const J = trip(), r = J.stage >= 3 && !J.arrived && run(J); return !!r && r.gate === G.no && r.open && api.ready(); }

  // ---- the desks ----
  function checkIn(choice) {
    const J = trip(); J.flight = { terminal: on.key, slot: choice.slot, gate: choice.gate, at: choice.at, number: choice.number, letter: choice.letter, time: choice.time, name: choice.dest.name, en: choice.dest.en, code: choice.dest.code, abroad: !!choice.dest.abroad };
    J.tag = null; J.ownerId = playerId(); J.delegateCode = null; J.bag = choice.bag === 'drop' ? 'with' : 'hand'; J.seat = choice.seat; J.arrived = false; aimKey = ''; api.aim(on, choice.frame);
  }
  // A road exit may preserve the exact same passenger and ticket. A tap
  // or an open form must still belong to this visit and this counter.
  function atDesk(spot, J, issued, opened) {
    return on && visit === opened && st.airTrip === J && J.flight === issued &&
      !J.stage && !J.arrived && !busy && !crew() &&
      abs(spot.y - y) <= 1 && hypot(spot.d - d, spot.k - k) < spot.r;
  }
  function desk(spot, toast, J, issued, opened) {
    if (api.ui.open || !atDesk(spot, J, issued, opened)) return;
    const time = now(), real = api.real();
    // Look ahead at most fourteen slots. Stop as soon as the eight distinct
    // departures on the kiosk are filled, including on a seat reprint.
    const rows = upcoming(on, time, real, 1, on.plan.passports && on.gates.length > 10 ? 280 : 200);
    slots: for (let i = 1; i < 14 && rows.length < 8; i++) {
      const row = flightOf(on, rows[0].slot + i, time, real);
      for (const prev of rows) if (prev.number === row.number && prev.dest === row.dest) continue slots;
      rows.push(row);
    }
    api.ui.checkIn({ plan: on.plan, rows, now, staffed: spot.kind === 'counter', done(c) {
      // A kiosk can stay open while the old ticket expires or the traveller leaves.
      if (!atDesk(spot, J, issued, opened)) return;
      // A different departure can close while the current pass is still valid.
      const confirmed = now();
      if (c.at - confirmed <= SHUT) {
        say(toast, '수하물 접수가 마감되었습니다. 다음 항공편으로 다시 체크인하세요.', 'must');
        return;
      }
      // The belt already took this case. Reprinting a seat on the same
      // departure must not require a second drop or erase its receipt.
      if (J.bag === 'sent' && issued && issued.slot === c.slot &&
          issued.number === c.number && issued.code === c.dest.code) {
        J.seat = c.seat;
        say(toast, '수하물을 부쳤습니다. 도착지에서 찾으세요.', 'must');
        api.ui.pass(J, on.plan, confirmed);
        return;
      }
      checkIn(c); say(toast, spot.kind === 'counter' && J.bag === 'with' ? '체크인을 마쳤습니다. 짐도 여기서 부칩니다.' : '체크인을 마쳤습니다. 탑승권을 받았습니다.', 'must');
      if (spot.kind === 'counter' && J.bag === 'with') handIn(spot, toast); else api.ui.pass(J, on.plan, confirmed);
    } });
  }
  function handIn(spot, toast) { // the case rolls away on the belt behind the desk
    const J = trip(), S = api.view(on).S;
    const tag = baggageTag({ airport: field.code, terminal: on.key, slot: J.flight.slot });
    const delegateCode = delegateFor(tag);
    const intake = baggage.accepted({
      tag,
      flight: { terminal: on.key, slot: J.flight.slot, number: J.flight.number, dest: { code: J.flight.code } },
      ownerId: J.ownerId || playerId(),
      delegateCode,
      acceptedAt: api.time.now(),
      checkInClosesAt: (J.flight.at - SHUT) * 1000,
      delegateExpiresAt: (J.flight.at + 3600) * 1000,
      location: 'arrival-belt',
      handoffAt: [spot.d, spot.k],
      rewardAmount: 30,
    });
    // The dialog may have been open while the departure crossed its cutoff.
    // Do not create a physical belt object when the authoritative intake was
    // rejected; otherwise a save/reload could leave an unclaimable suitcase.
    if (intake?.ok === false || intake?.reason === 'intake-closed') {
      J.bag = 'with';
      J.tag = null;
      J.delegateCode = null;
      say(toast, '수하물 접수가 마감되었습니다. 다음 항공편으로 다시 체크인하세요.', 'must');
      return;
    }
    J.bag = 'sent';
    J.tag = tag;
    J.delegateCode = delegateCode;
    persistBaggage(); aimKey = '';
    const near = api.view(on).scales.filter(q => q.letter === spot.letter && abs(q.y - y) < 1).reduce((a, q) => !a || hypot(q.from[0] - d, q.from[1] - k) < hypot(a.from[0] - d, a.from[1] - k) ? q : a, null), [a, b] = [near.from, near.to], yaw = atan2(b[0] - a[0], b[1] - a[1]);
    { const [x, z] = on.world(d, k), [u, v] = on.world(...a); st.camYaw = atan2(x - u, z - v); st.camPitch = .16; }
    // Only this drop owns the moving case. Leave the arrival carousel separate.
    const bag = { d: a[0], k: a[1], y, yaw };
    busy = { t: 0, step(dt, at) {
      this.t += dt; const u = min(1, max(0, this.t - .7) / 1.9);
      bag.d = a[0] + (b[0] - a[0]) * u;
      bag.k = a[1] + (b[1] - a[1]) * u;
      bag.y = y + .42 + max(0, .3 - this.t) * 1.2;
      S.bag = bag;
      if (u >= 1) { S.bag = null; busy = null; say(toast, '수하물을 부쳤습니다. 도착지에서 찾으세요.', 'must'); api.ui.pass(J, on.plan, at); }
    } };
  }
  /** The one thing that can be done here now: { text, run }, or null. */
  function openRecoveryDesk(J, S, bag, toast) {
    const originalTag = J.tag;
    const desk = baggageFlow.openDesk({
      tag: originalTag,
      now: api.time.now(),
      context: { allowDelay: !!bag && bag.near && (bag.t || 0) < 10 },
    });
    const screen = desk.screen;
    if (screen.notice?.id) {
      baggage.acknowledgeNotice(screen.notice.id);
      persistBaggage();
    }
    api.ui.recovery?.({ screen, manifest: screen.manifest, tag: J.tag, done(choice) {
      if (!on || !st || st.airTrip !== J || J.tag !== originalTag) return;
      const claimAction = choice.action === 'owner' || choice.action === 'delegate';
      // A changed handoff location is still a physical pickup: never let a
      // stale dialog award the bag when the scene object was removed or the
      // traveller has walked away from the belt.
      if (claimAction && !canClaimAtScene({
        action: choice.action,
        bag,
        sceneBag: S.bag,
        x: d,
        z: k,
      })) {
        say(toast, '수하물 실물이 있는 인수 지점에서 다시 확인하세요.', 'must');
        return;
      }
      const requestedLocation = choice.newLocation || choice.location || screen.location;
      const fallbackPoint = Array.isArray(bag?.at) ? bag.at : [d, k];
      const requestedPoint = baggageHandoffPoint(
        requestedLocation,
        api.view(on),
        fallbackPoint,
      );
      const result = baggageFlow.submitDesk(desk.token, choice.action, {
        ...choice,
        now: api.time.now(),
        // Store the selected location's real in-hall point, not the player's
        // current click position. This is what next() and save/re-entry use.
        handoffAt: requestedPoint || [d, k],
      });
      persistBaggage();
      if (result.action === 'move' && result.location && result.step !== 'blocked') {
        // Moving the handoff is a real transfer: place the same object at the
        // desk so the next claim still requires physical proximity and identity.
        if (bag && S.bag === bag && result.location !== 'arrival-belt') {
          bag.at = result.record?.handoffAt
            ? [...result.record.handoffAt]
            : (requestedPoint || [d, k]);
          bag.near = true;
          bag.t = 28;
        }
        say(toast, `수하물 인수 장소를 변경했습니다: ${baggageLocationLabel(result.location)}.`, 'must');
      } else if (result.action === 'wait' && result.step === 'waiting') {
        const remaining = result.remainingMs ?? (result.record?.availableAt == null ? 0 : result.record.availableAt - api.time.now());
        const seconds = Math.ceil(Math.max(0, remaining) / 1000);
        say(toast, seconds > 0
          ? `수하물이 지연되었습니다. ${seconds}초 후 인수 데스크를 다시 방문하세요.`
          : '수하물이 도착했습니다. 인수 데스크를 다시 방문하세요.', 'must');
      } else if (result.action === 'delay' && result.step === 'waiting') {
        const remaining = result.remainingMs ?? (result.record?.availableAt == null ? 0 : result.record.availableAt - api.time.now());
        const seconds = Math.ceil(Math.max(0, remaining) / 1000);
        say(toast, `지연 수하물로 접수했습니다. ${seconds}초 후 인수 데스크를 다시 방문하세요.`, 'must');
      } else if (result.step === 'complete') {
        if (bag && S.bag === bag) S.bag = null;
        J.bag = ''; J.tag = null; J.delegateCode = null; aimKey = ''; near = null;
        say(toast, result.rewardGranted ? `수하물을 인수했습니다: ${baggageLocationLabel(result.location)}. 보상도 지급되었습니다.` : `수하물을 인수했습니다: ${baggageLocationLabel(result.location)}. 나가는 곳으로 가세요.`, 'must');
      } else if (result.step === 'cancelled') {
        if (bag && S.bag === bag) S.bag = null;
        J.bag = ''; J.tag = null; J.delegateCode = null; aimKey = ''; near = null;
        say(toast, '수하물 인수를 취소했습니다.', 'must');
      } else if (result.reason === 'already-claimed') {
        say(toast, '이미 인수된 수하물입니다.', 'must');
      } else if (result.reason === 'desk-expired') {
        say(toast, '인수 창이 오래되어 만료되었습니다. 현재 위치에서 수하물 정보를 다시 확인하세요.', 'must');
        if (on && st?.airTrip === J && J.tag === originalTag) openRecoveryDesk(J, S, bag, toast);
      } else if (result.reason === 'stale-request') {
        // The dialog is closed before submitDesk so the newly authoritative
        // record can be rendered without stacking modal dialogs. This turns
        // an old save/re-entry click into an explicit refresh, not a silent
        // failure or a second reward attempt.
        say(toast, '수하물 상태가 바뀌었습니다. 최신 인수 정보를 다시 표시합니다.', 'must');
        if (on && st?.airTrip === J && J.tag === originalTag) openRecoveryDesk(J, S, bag, toast);
      } else {
        say(toast, `수하물 인수 불가: ${result.reason || '조건을 확인하세요'}`, 'must');
      }
    } });
  }
  function offer(toast) {
    const J = trip(); if (busy || api.ui.open) return null;
    if (crew()) return null;
    const s = spotAt(api.view(on), d, k, y, ['kiosk', 'counter', 'drop']);
    if (s && J.stage < 1 && !J.arrived) {
      const issued = J.flight, opened = visit;
      if (!issued) return s.kind === 'drop' ? null : { text: s.kind === 'kiosk' ? '셀프 체크인 하기' : '체크인 하기', line: s.kind === 'kiosk' ? '항공편과 좌석을 고르고 탑승권을 받습니다' : '탑승권을 받고 짐도 함께 부칩니다', run: () => desk(s, toast, J, issued, opened) };
      if (J.bag === 'with' && s.kind !== 'kiosk') {
        if (s.letter !== issued.letter) return { text: '', line: `이 항공편 수하물은 ${issued.letter} 카운터에서 받습니다` };
        return { text: '수하물 부치기', line: `${s.letter} 카운터, ${issued.number}`, run() {
          if (api.ui.open || J.bag !== 'with' || !atDesk(s, J, issued, opened) || issued.at - now() <= SHUT - 1) return;
          handIn(s, toast);
        } };
      }
      if (s.kind === 'kiosk') return { text: '다른 편으로 바꾸기', line: '이미 체크인했습니다', run: () => desk(s, toast, J, issued, opened) };
    }
    if (J.bag === 'sent' && (J.arrived || J.leaving) && y < 1) {
      const S = api.view(on).S, bag = S.bag;
      const recoveryScreen = baggageFlow.revisit(J.tag, api.time.now(), {
        allowDelay: !!bag && bag.near && (bag.t || 0) < 10,
      });
      const legacy = recoveryScreen.reason === 'unknown' && !J.delegateCode;
      if (!legacy && (recoveryScreen.step === 'waiting' || recoveryScreen.location !== 'arrival-belt')) {
        return { text: '수하물 인수 데스크', line: recoveryScreen.notice?.reason || recoveryScreen.nextAction || '수하물 상태 확인', run() {
          openRecoveryDesk(J, S, bag, toast);
        } };
      }
      if (bag?.at && hypot(bag.at[0] - d, bag.at[1] - k) < 3.2) {
        const delayedNotice = bag.near && (bag.t || 0) < 10;
        return { text: delayedNotice ? '수하물 지연 신고' : '내 가방 들기', line: delayedNotice ? '가방이 아직 벨트에 도착하지 않았습니다' : (J.tag || ''), run() {
          // The physical belt and the recovery record must agree before the case disappears.
          if (!on || st.airTrip !== J || S.bag !== bag || !bag.at || y >= 1 ||
              hypot(bag.at[0] - d, bag.at[1] - k) >= 3.2) return;
          // Old saves only carry the physical bag. Never grant a recovery reward for them.
          if (legacy) {
            if (J.bag !== 'sent' || J.delegateCode || baggageFlow.revisit(J.tag, api.time.now()).reason !== 'unknown') return;
            S.bag = null; J.bag = ''; J.tag = null; aimKey = ''; near = null;
            say(toast, '수하물을 찾았습니다. 나가는 곳으로 가세요.', 'must');
            return;
          }
          openRecoveryDesk(J, S, bag, toast);
        } };
      }
    }
    return null;
  }

  // ---- where to go next ----
  function next() {
    const J = trip(), P = on.plan, view = api.view(on), pick = (list, at) => list.reduce((a, b) => hypot(at(b)[0] - d, at(b)[1] - k) < hypot(at(a)[0] - d, at(a)[1] - k) ? b : a), at = s => [s.d, s.k, s.y];
    // Direct an expired ticket through the remaining one-way checks
    // before aiming at a belt on a different floor.
    if (J.arrived || (J.leaving && J.stage >= 3)) {
      if (J.bag === 'sent' && view.S.bag?.at) {
        const b = view.S.bag;
        const record = J.tag ? baggage.revisit(J.tag, api.time.now()).record : null;
        const target = baggageHandoffTarget(record, {
          location: 'arrival-belt',
          point: b.f.to(3.4, 0),
        });
        const restored = target?.restored === true;
        const goal = target ? [...target.point, GROUND] : [...b.f.to(3.4, 0), GROUND];
        const close = y < 1 && hypot(goal[0] - d, goal[1] - k) < 12;
        if (close && !b.near) { b.near = true; b.t = 28; } // the case comes round a few seconds after its owner
        return {
          key: restored ? 'handoff' : 'belt',
          text: close
            ? (restored ? '수하물 인수 장소' : '내 가방이 곧 나옵니다')
            : (restored ? '수하물 인수 장소로 이동' : '수하물 찾는 곳'),
          goal,
        };
      }
      return { key: 'exit', text: '나가는 곳', goal: [...P.door.to(0, 2.4), GROUND], end: [...P.door.to(0, -.6), GROUND] };
    }
    if (!J.flight && !J.leaving) {
      if (crew()) return null;
      return J.stage >= 1 ? { key: 'exit', text: '나가는 곳', goal: [...P.door.to(0, 2.4), GROUND], end: [...P.door.to(0, -.6), GROUND] } : { key: 'kiosk', text: '체크인', goal: at(pick(view.spots.filter(s => s.kind === 'kiosk'), at)) };
    }
    if (J.bag === 'with' && J.stage < 1) return { key: 'drop', text: `수하물 부치기, ${J.flight.letter} 카운터`, goal: at(view.spots.filter(s => s.kind === 'drop' && s.letter === J.flight.letter).reduce((a, b) => hypot(b.d - d, b.k - k) < hypot(a.d - d, a.k - k) ? b : a)) };
    const a = y > UPPER - .5 && hallOf(d, k); // the hall is above the counters at Gimpo
    if (J.stage < 3) {
      if (a) return { key: 'in' + J.stage, text: J.stage < 1 ? '탑승권 확인' : J.stage < 2 ? '보안검색' : '출국심사', goal: [...a.c.f.to(lanes(a.c).reduce((x, q) => abs(q - a.s) < abs(x - a.s) ? q : x), [.9, 11.8, 26.4][J.stage]), UPPER], near: true };
      const c = pick(P.clear, q => q.f.to(0, -3)); return { key: 'hall' + c.no, text: c.no ? `출국장 ${c.no}` : '출발장 입구', goal: [...c.f.to(lanes(c)[c.lanes >> 1], -2), UPPER], end: [...c.f.to(lanes(c)[c.lanes >> 1], .9), UPPER] };
    }
    const G = P.gates.find(g => g.no === J.flight.gate); if (a && a.t < DEPTH - .5) return { key: 'out', text: `${G.no}번 탑승구`, goal: [...a.c.f.to(lanes(a.c).reduce((x, q) => abs(q - a.s) < abs(x - a.s) ? q : x), DEPTH + 2), UPPER], near: true };
    return { key: 'gate' + G.no, text: `${G.no}번 탑승구`, goal: [...G.f.to(0, -2), UPPER], end: [...G.f.to(0, 1), UPPER] };
  }
  const clock = s => `${floor(s / 60)}:${String(floor(s % 60)).padStart(2, '0')}`;
  function guide(dt) {
    if ((guideT -= dt) > 0) return; guideT = .2;
    const v = api.view(on), J = trip(), n = next(); if (J.flight && !J.arrived) api.aim(on, on.gates.find(g => g.gate === J.flight.gate)); if (!n) { v.trail([]); path = null; return; }
    if (n.near) path = { points: [[d, k, y], n.goal], far: hypot(n.goal[0] - d, n.goal[1] - k) };
    else { if (n.key !== aimKey) { aimKey = n.key; v.way ||= wayfinder(on.plan, v.G); v.way.aim(n.goal); } path = v.way.route(d, k, y, n.goal); if (path && n.end && path.points[path.points.length - 1] === n.goal) { path.points.push(n.end); if (hypot(n.end[0] - d, n.end[1] - k) < 3.4 && abs(n.end[2] - y) < .5) path.points = [path.points[0], n.end]; } }
    goalText = n.text; const pts = [];
    if (path) { // chevrons on the floor, 1.8 m apart, starting a little ahead
      let left = 1.6; for (let i = 1; i < path.points.length && pts.length < 14; i++) { const [a, b, h] = path.points[i - 1], [e, g, q] = path.points[i], L = hypot(e - a, g - b); while (left < L && pts.length < 14) { const u = left / L; pts.push([a + (e - a) * u, h + (q - h) * u + .02, b + (g - b) * u, atan2(-(e - a), -(g - b))]); left += 1.8; } left -= L; }
    }
    v.trail(pts);
    const r = !J.arrived && run(J), wait = r && J.stage >= 3 ? r.open ? `탑승 중, 마감까지 ${clock(r.shut)}` : r.left > 0 ? `탑승 시작까지 ${clock(r.next)}` : '' : r ? `출발까지 ${clock(max(0, r.left))}` : '';
    api.ui.line({ title: goalText, far: path?.far, wait, flight: r ? J.flight : null, act: near });
  }

  // ---- one frame ----
  function walk(p, oldX, oldZ, who, toast, dt) {
    if (on && (st !== who || ticket !== who.tpFrom || !who.hallEye)) leave();
    if (api.gate.inside) { // on the bridge or in the cabin
      const H0 = api.gate.stand?.hub; if (H0 && on !== H0) { if (on) api.show(on, false); on = H0; st = who; ticket = who.tpFrom; api.show(on, true); aimKey = ''; walkers = null; } // just landed
      const h = api.gate.walk(p, oldX, oldZ, who, toast, dt); if (who.airRide || who.mode !== 'walk') { // off it goes
        if (on) { const J = who.airTrip; if (J) { J.flight = null; J.stage = 0; J.leaving = false; } closeHall(); }
        return h;
      }
      if (api.gate.inside) { if (on) { y = p.y - field.y; [d, k] = local(on.t, p.x, p.z); api.ui.hide(); api.view(on).trail([]); } return h; }
      const back = api.gate.left; if (!back) return h;
      api.gate.left = null; const H = list.find(l => l.t === back.t.hub), [e, g] = local(H.t, p.x, p.z);
      if (!on) enter(H, who, [e, g, UPPER]); else { [d, k, y] = [e, g, UPPER]; who.hallEye = true; }
      // A ticket issued while this flight waited for the destination
      // must survive both the bridge handoff and the walk to the exit.
      if (back.arrived && st.airTrip && st.airTrip !== back.trip) arrivalOnly = newTrip();
      const J = trip();
      if (back.arrived || back.missed) api.ui.close?.();
      if (back.arrived) {
        J.arrived = true; J.stage = 3; J.flight = null; aimKey = '';
        if (J.bag === 'sent') {
          const { S, loops } = api.view(on);
          const i = (back.slot ?? 0) % loops.length;
          S.bag = { on: 'loop', f: loops[i < 0 ? i + loops.length : i], t: 0 };
        }
      }
      if (back.missed) { J.flight = null; J.stage = 3; J.leaving = true; aimKey = ''; say(toast, '비행기를 놓쳤습니다. 나가서 다음 편으로 다시 체크인하세요. 부친 짐은 돌려받습니다.', 'must'); if (J.bag === 'sent') { const b = api.view(on).loops; api.view(on).S.bag = { on: 'loop', f: b[0], t: 0 }; } }
      return field.y + y;
    }
    if (!on) {
      if (!who.onGround || who.bike || abs(p.y - field.y) > 1.6) return;
      for (const h of list) {
        const [e, g] = local(h.t, oldX, oldZ), [s, t] = h.plan.door.from(e, g); if (abs(s) > 9.3 || t < -3.6 || t > .5 || ![-7, 0, 7].some(q => abs(s - q) < 2.3)) continue;
        enter(h, who, [...h.plan.door.to(s, max(t, -.2)), GROUND]); [d, k] = h.plan.door.to([-7, 0, 7].reduce((a, q) => abs(q - s) < abs(a - s) ? q : a), .6);
        const [x, z] = h.world(d, k); p.x = x; p.z = z; return field.y + y;
      }
      return;
    }
    // The desk holds the passenger in place until the belt stops. Advance
    // the clock and guidance without testing walkways or moving the player.
    if (busy) {
      const at = now();
      stage(dt, toast, api.view(on), at);
      busy?.step(dt, at);
      near = offer(toast);
      guide(dt);
      p.x = oldX; p.z = oldZ; who.vy = 0;
      return field.y + y;
    }
    const J = trip(), v = api.view(on), [e0, g0] = local(on.t, oldX, oldZ), [e1, g1] = local(on.t, p.x, p.z);
    if (crew() && !J.flight && !J.arrived && J.stage < 3) { // aircrew carry a pass for the next flight they can take
      const r = nextDomestic(on, now(), api.real()); if (r) { checkIn({ ...r, bag: 'hand', seat: null }); J.stage = 3; say(toast, `${r.number}편 승무원 확인. ${r.gate}번 탑승구로 가세요`, 'must'); }
    }
    let dx = e1 - e0, dz = g1 - g0; d = e0; k = g0;
    if (api.ui.open) dx = dz = 0;
    { const k = globalThis.__game?.npc?.room?.ease(p.x - oldX, p.z - oldZ) ?? 1; dx *= k; dz *= k; } // held by somebody, or people in the way: npc/room-help.js
    // Belts of the stairs and walkways carry people along.
    for (const e of on.plan.escalators) { const [s, t] = e.f.from(d, k); if (abs(s) < 1.9 && t > -.4 && t < e.run + .4 && abs(level({ ...e }, d, k) - y) < .5) { const up = e.name === 'arrivals' ? s < 0 ? 1 : -1 : s > 0 ? 1 : -1, a = e.f.to(0, 0), b = e.f.to(0, 1); if (e.name !== 'arrivals' || up < 0) { dx += (b[0] - a[0]) * up * dt * .6; dz += (b[1] - a[1]) * up * dt * .6; } } }
    if (abs(y - UPPER) < .1) for (const w of on.plan.walkways) { const [s, t] = w.f.from(d, k); if (s > w.s0 && s < w.s1 && abs(t) < 1.5) { const a = w.f.to(0, 0), b = w.f.to(1, 0), q = (t > 0 ? 1 : -1) * dt * .75; dx += (b[0] - a[0]) * q; dz += (b[1] - a[1]) * q; } }
    [d, k, y] = v.G.move(d, k, y, dx, dz, locked);
    // Out through the road doors.
    const [ds, dt0] = on.plan.door.from(d, k); if (y < 1 && dt0 < -.05 && [-7, 0, 7].some(q => abs(ds - q) < 2.2)) {
      const h = on, [x, z] = h.world(...h.plan.door.to(ds, -4.6));
      if ((J.arrived || J.leaving) && J.bag === 'sent') say(toast, '찾지 않은 수하물은 항공사가 보관합니다.', 'must');
      if (st.airTrip === J && (J.arrived || J.leaving || J.stage >= 1)) st.airTrip = null;
      p.x = x; p.z = z; leave(); return;
    }
    stage(dt, toast, v); near = offer(toast); guide(dt);
    const [x, z] = on.world(d, k); p.x = x; p.z = z; who.hallEye = true; who.vy = 0;
    const b = doorOf(d, k); if (b && b.t > .2 && mayBoard(b.G)) api.board(on, b.G, who);
    return field.y + y;
  }
  /** Standing at a reader, an arch or a passport gate. */
  function stage(dt, toast, v, beltTime = null) {
    // A passenger handing in a bag is held at the desk, away from readers and gates.
    const J = trip(), a = !busy && hallOf(d, k), b = !busy && !a && doorOf(d, k), open = v.S.open; let key = '';
    if (a && abs(y - UPPER) < .2) {
      const { c, s, t } = a, i = lanes(c).findIndex(q => abs(q - s) < .75), n = v.checks.findIndex(q => q.c === c && q.i === i);
      if (i >= 0) {
        const at = (lo, hi, st0) => t > lo && t < hi && J.stage === st0;
        if (at(.1, 1.75, 0)) { key = 'pass' + n; if (!J.flight) say(toast, '탑승권이 없습니다. 먼저 체크인하세요.', 'must'); else if (J.bag === 'with') say(toast, `부칠 짐이 남았습니다. ${J.flight.letter} 카운터에서 수하물을 부치세요.`, 'must'); else if ((hold += dt) > .7) { J.stage = 1; open.set(key, 1); hold = 0; aimKey = ''; say(toast, on.plan.passports ? '탑승권 확인. 보안검색대로 가세요.' : '신분증과 탑승권 확인. 보안검색대로 가세요.', 'must'); } }
        else if (at(10.4, 13.6, 1)) {
          key = 'scan' + n;
          const q = v.checks[n]; if (!q.go) q.go = .01;
          if ((hold += dt) > 1.8) {
            // A missed departure retires the ticket while its owner is
            // still in this one-way lane. Finish the checks to reach the belt.
            const abroad = on.plan.passports && (J.flight ? J.flight.abroad : J.missedAbroad);
            J.stage = abroad ? 2 : 3; open.set(key, 1); hold = 0; aimKey = '';
            if (abroad) say(toast, '보안검색 통과. 출국심사로 가세요.', 'must');
            else if (J.flight) say(toast, `보안검색 통과. ${J.flight.gate}번 탑승구로 가세요.`, 'must');
          }
        } else if (at(25.6, 27.6, 2)) {
          key = 'exit' + n;
          if ((hold += dt) > 1.4) {
            J.stage = 3; open.set(key, 1); hold = 0; aimKey = '';
            if (J.flight) say(toast, `출국심사를 마쳤습니다. ${J.flight.gate}번 탑승구로 가세요.`, 'must');
          }
        }
      }
      if (t > 17) for (const q of v.checks) q.go = 0;
      if (key !== holdKey) { holdKey = key; hold = 0; }
    } else { holdKey = ''; hold = 0; if (open.size) open.clear(); }
    if (b && b.t > -2.6 && b.t < -.9 && J.stage >= 3 && !J.arrived) {
      const r = run(J); if (!r) J.leaving || say(toast, '탑승권이 없습니다. 먼저 체크인하세요.', 'must'); else if (r.gate !== b.G.no) say(toast, `여기는 ${b.G.no}번 탑승구입니다. 탑승권의 탑승구는 ${r.gate}번입니다.`, 'must'); else if (!r.open && r.left > SHUT) say(toast, `아직 탑승 전입니다. ${clock(r.next)} 뒤에 탑승을 시작합니다.`, 'must');
    }
    // The one-second grace for a printed pass cannot authorize a bag shipment.
    const cutoff = beltTime === null ? SHUT - 1 : SHUT;
    if (J.flight && !J.arrived && J.stage >= 0 && J.flight.at - (beltTime ?? now()) <= cutoff) {
      // The pass and any pending seat change both belong to this ticket.
      api.ui.close?.();
      if (J.stage >= 1) {
        // Domestic departures from a mixed terminal skip passport control
        // even when the departure expires in the security lane.
        J.missedAbroad = J.flight.abroad;
        J.flight = null; J.leaving = true;
        if (J.bag === 'sent') v.S.bag = { on: 'loop', f: v.loops[0], t: 0 };
      } else {
        if (busy) { busy = null; v.S.bag = null; }
        st.airTrip = newTrip();
      }
      aimKey = '';
      say(toast, J.stage >= 1 ? '비행기를 놓쳤습니다. 나가서 다음 편으로 다시 체크인하세요. 부친 짐은 돌려받습니다.' : '비행기를 놓쳤습니다. 다음 편으로 다시 체크인하세요.', 'must');
    }
  }

  // ---- people ----
  const ROUND = { 5: 'air-crew', 6: 'air-crew', 7: 'air-patrol' }; // who else walks here than travellers
  const q0 = r => r.duty; // somebody at work is kept a little longer than a traveller
  function people(dt) {
    const v = api.view(on), out = []; v.records ||= v.people.map((q, i) => { const [x, z] = on.world(q.d, q.k); return { id: `airport/${field.code}/${on.t.label}/${i}`, x, z, y: field.y + q.y, yaw: on.t.ry + q.yaw, age: q.age, sex: q.sex, col: q.col, duty: q.duty, mode: q.mode, seatHeight: q.seatHeight, task: q.task, taskY: q.taskY, q }; });
    const far = []; for (const r of v.records) { if (abs(r.q.y - y) > 2) continue; const l = hypot(r.q.d - d, r.q.k - k); if (l < 60 && l > .7) far.push([q0(r) ? l * .7 : l, r]); } far.sort((a, b) => a[0] - b[0]); for (const [, r] of far.slice(0, 34)) out.push(r);
    // Travellers on the move: each follows the cells of the net and turns only where it must.
    if (v.way) {
      walkers ||= Array.from({ length: 9 }, (_, i) => ({ i, r: { id: `airport/${field.code}/${on.t.label}/w${i}`, x: 0, z: 0, y: 0, yaw: 0, age: 20 + i * 7 % 50, sex: i % 2 ? '여자' : '남자', col: null, duty: ROUND[i] || false, mode: 'walk' }, c: null, a: 0 }));
      // All placements in this call see the same floor and player position.
      // A later call may follow an escalator or a different terminal.
      let candidates;
      for (const w of walkers) {
        if (!w.c || hypot(w.d - d, w.k - k) > 70 || abs(w.y - y) > 2) {
          candidates ??= v.way.cells.filter(c => {
            if (c.i == null || c.near.length <= 5 || abs(c.y - y) >= 1) return false;
            const distance = hypot(c.d - d, c.k - k);
            return distance < 55 && distance > 14;
          });
          if (!candidates.length) { w.c = null; v.pull(w.i); continue; }
          w.c = candidates[(w.i * 97 + floor(now() * 7)) % candidates.length];
          w.d = w.c.d; w.k = w.c.k; w.y = w.c.y; w.a = w.i * 2.4; w.to = w.c;
        }
        if (w.r.held) { w.r.mode = 'stand'; out.push(w.r); continue; } w.r.mode = 'walk'; // hit, or on the floor: npc/room-reacts.js
        const L = hypot(w.to.d - w.d, w.to.k - w.k); if (L < .3) { let best = null, score = -2; for (const [c, len] of w.to.near) { const s = ((c.d - w.to.d) * sin(w.a) + (c.k - w.to.k) * cos(w.a)) / len + sin(c.d * 1.3 + c.k + w.i) * .12 + (c.near.length > 6 ? .2 : 0); if (s > score) { score = s; best = c; } } if (!best) { w.c = null; v.pull(w.i); continue; } w.a = atan2(best.d - w.to.d, best.k - w.to.k) * 1; w.to = best; }
        else { const s = min(L, dt * 1.15); w.d += (w.to.d - w.d) / L * s; w.k += (w.to.k - w.k) / L * s; }
        const [x, z] = on.world(w.d, w.k), t = w.a - (w.r.yaw - on.t.ry), r = w.r; r.x = x; r.z = z; r.y = field.y + w.y; r.yaw += atan2(sin(t), cos(t)) * min(1, dt * 5); out.push(r);
        if (w.i % 4 !== 1 && (!r.duty || r.duty === 'air-crew')) { const g = r.yaw - on.t.ry; v.pull(w.i, w.d - sin(g) * .46 + cos(g) * -.3, w.k - cos(g) * .46 + sin(g) * .3, w.y, g); }
      }
    }
    return out;
  }
  let crowdT = 0;
  return {
    get handingIn() { return !!busy; },
    baggage: { flow: baggageFlow, save: () => baggage.exportState(), restore: saved => { const n = baggage.restoreState(saved); persistBaggage(); return n; } },
    list, walk, leave, get on() { return on; }, get trip() { return arrivalOnly || st?.airTrip; }, get at() { return { d, k, y }; }, get path() { return path; }, get next() { return on && next(); }, get offer() { return near; },
    visitors(t) { const e = min(.1, max(0, t - crowdT)); crowdT = t; return people(e); },
    /** Who comes in for somebody on the floor or for the player: npc/room-help.js. In the axes of the terminal, metres from its middle. */
    indoor() {
      const H = on, who = st; if (!H) return null; const G = api.view(H).G, t = H.t;
      return { kind: 'terminal', where: { type: 'airport', code: field.code }, scene: globalThis.__game?.scene, at: { x: t.x, y: field.y, z: t.z, yaw: atan2(-t.v, t.u) },
        hit: (e, g, h) => G.open(e, g, h) == null, level: (e, g, h) => G.floorAt(e, g, h, 0),
        me: () => { const x = -sin(who.camYaw), z = -cos(who.camYaw); return { y, look: [x * t.u + z * t.v, z * t.u - x * t.v] }; },
        // led out by the road doors
        out() { if (on !== H) return; const [x, z] = H.world(...H.plan.door.to(0, -4.6)); if (!arrivalOnly) who.airTrip = null; leave(); who.pos.set(x, field.y, z); who.vy = 0; } };
    },
    /** For tests and the pilot job: put the walker at a point of the terminal. */
    place(e, g, h) { [d, k, y] = [e, g, h]; const [x, z] = on.world(e, g); st.pos.x = x; st.pos.z = z; st.pos.y = field.y + h; aimKey = ''; },
  };
}
