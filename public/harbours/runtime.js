// Passenger harbours in the running game (out of the bundle; public/hanriver/port-boats.js loads and updates it).
// Each harbour in ports.js gets a quay with a waiting hall (quay.js) and a coastal ferry that keeps the shared timetable (service.js).
// The ferry is the moored boat of port-boats.bin at that berth: port-boats.js draws it, here it is only steered.
// A passenger walks: ticket counter, gate, gangway, the whole ship while it sails, gangway, land. The middle of the voyage is cut short at sea.
// Draw calls: 2 for a harbour within SEE m (quay, signs), none elsewhere.
import { boatGeo, boatMaterial, litAt } from '../traffic-ext/boat-geometry.js';
import { SHAPES, solidsOf } from '../traffic-ext/moving-solids.js';
import { inService, ferryHour, gale, fogHold } from '../traffic-ext/ferries.js';
import { serviceClock } from '../metro/metro-clock.js';
import { PORTS } from './ports.js';
import { lines, stateAt, poseAt, gangwayLift, hhmm, STAY, IN, OUT } from './service.js';
import { createLandings } from './landings.js';
import { createRiver } from './river.js';
import { createHelm } from './helm.js';
import { nextBoat, quote, elapsed } from './booking.js';
import { gameDay } from '../lib/game-day.js';
import { logSpend } from '../lib/spend-log.js';
import { plan, solids, build, boardMesh, movingParts, poseQuay, gatePass, places, world, inside, BOARD } from './quay.js';
const { hypot, sin, cos, atan2, PI, min, max, abs, round, ceil } = Math;

const SEE = 1500, SHIP = 2600, CLEAR = 34;
// the ships: door = side door, on both sides; hl, hw, top = where someone counts as on board; clear = room kept free ahead and in the channel
const KIND = {
  ferry: { door: SHAPES.coastalFerry.doors[0], hl: 23.4, hw: 5.6, top: 14, clear: CLEAR, side: 30, way: 16, see: SHIP },
  cruise: { door: SHAPES.cruiseShip?.doors?.[0] ?? { x: 20.7, z: 50, y: 6.6, w: 2.4 }, hl: 175, hw: 22, top: 95, clear: 180, side: 120, way: 40, see: 9000 },
};
const berthDistance2 = (port, p) => (port.at[0] - p.x) ** 2 + (port.at[1] - p.z) ** 2;
// Match moving-solids.move: it carries the passenger unless the sum of
// axis displacements exceeds 20 m. Port boats store their poses in Float32.
function skipsCarry(port, a, b) {
  if (port.ship) return abs(b.x - a.x) + abs(b.z - a.z) > 20;
  const f = Math.fround;
  return abs(f(b.x) - f(a.x)) + abs(f(b.z) - f(a.z)) > 20;
}
export const won = n => n.toLocaleString('en-US');

// Bound the rotated deck and pontoon from the actual quay centre. Cruise
// quays can be shifted along the hull, away from the original berth point.
export function quayClearance(pl, way) {
  const k = KIND[pl.ship], start = way.at(0), mid = way.at(way.T * 0.3);
  const path = [], pontoon = pl.pontoon;
  const reach = hypot(max(12, pl.back + 6, pontoon ? pontoon.x1 + 3 : 0), max(k.side, pontoon ? 46 : 0));
  let x0 = pl.x - reach, x1 = pl.x + reach, z0 = pl.z - reach, z1 = pl.z + reach;
  function include(q, r) {
    x0 = min(x0, q.x - r); x1 = max(x1, q.x + r);
    z0 = min(z0, q.z - r); z1 = max(z1, q.z + r);
  }
  include(start, 26);
  include(mid, k.clear);
  for (let t = way.T * 0.15; t <= way.T; t += 3) {
    const q = way.at(t);
    include(q, k.way);
    path.push(q);
  }
  function hit(x, z) {
    const [a, b] = inside(pl, x, z);
    return a > -12 && a < pl.back + 6 && abs(b) < k.side ||
      pontoon && a > pontoon.x0 - 5 && a < pontoon.x1 + 3 && b * pontoon.e > 0 && abs(b) < 46 ||
      hypot(x - mid.x, z - mid.z) < k.clear || hypot(x - start.x, z - start.z) < 26 ||
      path.some(q => hypot(q.x - x, q.z - z) < k.way);
  }
  return { x0, x1, z0, z1, hit };
}

export function createHarbours({ THREE, scene, boats }) {
  const G = () => globalThis.__game, clock = serviceClock(), tr = (s, o = {}) => { const t = s.replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m); return globalThis.__i18n?.tr?.(t) ?? t; }; // values first: a number slot of the dictionary only takes a number
  const mat = boatMaterial(THREE), ports = [];
  for (const l of lines) for (const e of [0, 1]) {
    const id = e ? l.b : l.a, p = PORTS[id], K = KIND[p.ship || 'ferry'], i = p.ship ? -1 : boats.find(p.at[0], p.at[1]); if (i < 0 && !p.ship) { console.warn('[harbours] no berth', id); continue; }
    const w = l.ways[e], q = [w.f, w.f + PI].find(a => { const s = w.at(w.T * 0.02 + 6), dx = s.x - p.at[0], dz = s.z - p.at[1]; return dx * cos(a) - dz * sin(a) < 0; });
    if (i >= 0) boats.route?.(i, l.id);
    ports.push({ id, l, e, i, K, ...p, ticket: null, yaw: q, f: w.f, ok: null, quay: null, hold: [], sig: '', wait: 0 });
  }
  const helm = createHelm(tr);
  const shipPose = (P, st) => helm.pose(P, st, poseAt(P.l, P.e, st));
  const bookings = new WeakMap();
  function departure(P) {
    const day = gameDay(), hour = ferryHour(G()), minute = Math.floor(hour * 60);
    if (P.day !== day || P.minute !== minute) {
      P.day = day; P.minute = minute;
      P.next = nextBoat(P.l, P.e, day, hour);
    }
    return P.next;
  }
  const other = P => ports.find(q => q.l === P.l && q.e !== P.e);
  // the ship of a harbour: a place of port-boats.js, or the one cruise ship, which stands at the harbour nearest to the player
  let cruiseAt = null;
  function steer(P, p) {
    if (!P.ship) { boats.steer(P.i, p); return; } const C = G()?.cruise; if (!C) return;
    if (p) { cruiseAt = P; C.pose(p.x, p.z, p.yaw); } else if (cruiseAt === P) { cruiseAt = null; C.hide(); }
  }
  // name of a harbour in the player's language, and the short form of the destination for signs
  const nm = p => (globalThis.document?.documentElement?.lang === 'en' ? p.en : p.name);

  // ── does this sailing run? decided at the quay, then kept until the boats are in again ──
  const runs = new Map();
  function goes(l, st) {
    if (l.ship && !G()?.cruise) return false; // no sailings before the cruise ship itself is loaded
    const k = l.id + st.n, held = runs.get(k); if (held != null && !(st.stage === 'quay' && st.u < STAY - IN)) return held;
    const h = ferryHour(G());
    const early = l.id === 'jeju' && h < 1 + 1 / 60 && ports.some(p => p.l === l && !p.e && departure(p)?.time === '01:00') || l.id === 'yeondo' && h >= 5.5 && h < 6.5;
    const now = (inService(h) || early) && !gale() && !fogHold(); if (runs.size > 60) runs.clear(); runs.set(k, now); return now;
  }
  const why = () => (gale() ? '풍랑으로 결항' : fogHold() ? '안개로 결항' : '오늘 운항 종료');

  // ── quay ──
  function free(P) {
    const Q = P.quay; if (!Q) return; P.quay = null; const reg = solidsOf();
    for (const b of Object.values(Q.bodies)) if (b) reg?.remove(b);
    for (const m of [Q.mesh, Q.signs]) { scene.remove(m); m.geometry.dispose(); } Q.signs.material.map.dispose(); Q.signs.material.dispose();
    for (const i of P.hold) boats.free(i); P.hold = [];
  }
  function heights(P) { // the terrain under the quay: null while a tile is missing
    const g = G(), s = sin(P.yaw), c = cos(P.yaw), o = [];
    for (const x of [-8, 8, 16, 24, 32, 46, 60]) for (const z of P.ship ? [-110, -70, -40, 0, 40, 70, 110] : [-42, -20, 0, 20, 42]) { const X = P.at[0] + s * z + c * x, Z = P.at[1] + c * z - s * x; if (!g.streamer?.hasTerrainAt?.(X, Z)) return null; o.push(round(g.heightAt(X, Z) * 5), g.coverAt(X, Z) === 3 ? 'w' : 'l'); }
    return o.join();
  }
  function lay(P) {
    const g = G(), reg = solidsOf(); if (!g?.heightAt || !g.coverAt || !reg) return;
    const sig = heights(P); if (sig == null || sig === P.sig) return; P.sig = sig;
    // the terrain under the quay got finer while the player stands on it: keep them on the new deck
    const S0 = g.st, old = P.quay?.pl, [oa, ob] = old && S0?.mode === 'walk' ? inside(old, S0.pos.x, S0.pos.z) : [-1, 0], stood = old && oa > old.gang.x0 && oa < old.back && abs(ob) < old.half && S0.pos.y > min(old.gang.y0, old.y) - 0.5 && S0.pos.y < old.y + 2; free(P);
    const pl = plan({ at: P.at, f: P.f, yaw: P.yaw, door: P.K.door, ship: P.ship }, g.heightAt, g.coverAt); P.ok = !!pl && g.coverAt(...P.at) === 3; if (!P.ok) return;
    const B = build(pl), geo = boatGeo(THREE, B.G), mesh = new THREE.Mesh(geo, mat); mesh.name = 'harbour-quay';
    mesh.position.set(pl.x, 0, pl.z); mesh.rotation.y = pl.yaw; mesh.castShadow = mesh.receiveShadow = true; scene.add(mesh);
    const cv = document.createElement('canvas'); [cv.width, cv.height] = BOARD; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace ?? 'srgb'; tex.anisotropy = 4;
    const m = boardMesh(B.board), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(m.p, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(m.uv, 2)); sg.setIndex(m.ix);
    const signs = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); signs.name = 'harbour-signs'; signs.position.copy(mesh.position); signs.rotation.y = pl.yaw; scene.add(signs);
    const parts = solids(pl), fx = pl.s, fz = pl.c, put = (list, X, Z) => { if (!list.length) return null; const b = reg.add(list); reg.move(b, pl.x, 0, pl.z, X, Z); return b; };
    const bodies = { main: put(parts.main, fx, fz), gate: put(parts.gate, fx, fz), cross: put(parts.cross, fz * 1, -fx), gang: put(parts.gang, fz, -fx) };
    const at = places(pl), pos = geo.attributes.position; pos.setUsage?.(THREE.DynamicDrawUsage);
    bodies.gang.on = false;
    P.quay = { pl, mesh, signs, cv, tex, bodies, at, motion: movingParts(pos, B), out: 0 };
    bodies.main.spots = [
      { at: at.counter, r: 2.2, icon: '🎫', get label() { return ticketLabel(P); }, run: () => buy(P) },
      { at: at.gate, r: 1.5, icon: '🎫', get label() { return ticketLabel(P); }, run: () => buy(P) },
    ];
    if (stood) { if (abs(ob - pl.gang.z) < 1.5 && oa < pl.gang.x1 + 0.3) ashore(P); else { S0.pos.y = pl.y + 0.1; S0.vy = 0; } }
    // other moored boats out of the way of the quay, the turning place and the channel
    const zone = quayClearance(pl, P.l.ways[P.e]);
    P.hold = boats.clear(zone.hit, ports.filter(q => q.i >= 0).map(q => q.i), zone);
  }
  function draw(P, st, on) {
    const Q = P.quay, l = P.l, slot = st.n + (st.stage === 'quay' ? 0 : 1);
    // The open board has no seconds field. Only redraw when its displayed
    // countdown, boarding state, departure slot or cancellation changes.
    const status = !on ? why() : st.stage !== 'quay' ? ceil(st.left / 60) : st.open ? '탑승 중' : '출항 준비';
    // Poll calendar changes once per second while the same boarding status is visible.
    const second = Math.floor(st.u);
    if (Q.slot === slot && Q.status === status && Q.second === second) return;
    Q.second = second;
    const sailing = departure(P), key = sailing && sailing.day + sailing.time;
    if (Q.slot === slot && Q.status === status && Q.departure === key) return;
    Q.departure = key;
    Q.slot = slot; Q.status = status;
    const line = typeof status === 'number' ? `${status}분 뒤 출항` : status, to = other(P);
    const x = Q.cv.getContext('2d'), [w] = BOARD, F = 'sans-serif', text = (s, X, Y, z, col, a = 'left', mw = 600) => { x.font = `bold ${z}px ${F}`; x.fillStyle = col; x.textAlign = a; x.fillText(s, X, Y, mw); };
    x.textBaseline = 'middle'; x.fillStyle = '#0b2344'; x.fillRect(0, 0, w, 96); text(P.name + (/항$/.test(P.name) ? ' 여객선터미널' : ''), w / 2, 36, 44, '#fff', 'center'); text(P.en, w / 2, 76, 21, '#b9d2ee', 'center');
    x.fillStyle = '#081a30'; x.fillRect(0, 96, w, 256); x.fillStyle = '#17395f'; x.fillRect(0, 96, w, 44); text(sailing ? '운항표 예시' : '게임 운항표', 16, 119, 25, '#fff');
    text(sailing ? 'SAMPLE / KST' : 'SIMULATION', w - 16, 119, 19, '#ffcf5c', 'right');
    const s0 = l.shift + STAY + slot * l.P;
    if (sailing) {
      text((sailing.offset ? '내일 ' : '') + sailing.time, 16, 179, 34, '#65f3c1', 'left', 160);
      text(to.name + '행', 188, 179, 30, '#fff', 'left', 430);
      text(sailing.ship, 16, 234, 28, '#fff', 'left', 340);
      text(sailing.fare ? '기본 ' + won(sailing.fare) + '원' : '추정 ' + won(l.fare) + '원', w - 16, 234, 25, '#ffcf5c', 'right', 245);
      const times = sailing.times;
      text(times.slice(0, 7).join('   '), 16, 285, 22, '#cadaee');
      text(times.slice(7).join('   ') || sailing.shipEn, 16, 323, 21, '#cadaee');
    } else for (let k = 0; k < 3; k++) {
      const t = s0 + k * l.P, Y = 140 + k * 70; x.fillStyle = k % 2 ? '#0c2543' : '#12325a'; x.fillRect(0, Y, w, 68);
      const col = !on ? '#ff9d8a' : k ? '#cadaee' : '#65f3c1'; text(hhmm(t), 16, Y + 34, 34, col); text(to.name, 126, Y + 25, 29, '#fff', 'left', 330); text(to.en, 126, Y + 53, 16, '#9db7d3', 'left', 330); text(on ? (k ? '예정' : line) : line, w - 16, Y + 34, 26, col, 'right', 180);
    }
    x.fillStyle = '#0b2344'; x.fillRect(0, 352, w, 96); text(to.name + ' 타는 곳', w / 2, 384, 36, '#fff', 'center'); text(line, w / 2, 424, 28, on && st.open ? '#65f3c1' : on ? '#ffcf5c' : '#ff9d8a', 'center');
    Q.tex.needsUpdate = true;
  }

  // ── tickets ──
  // Each departure keeps at most one unused fare, including later sailings.
  // Keep the single-ticket diagnostic for clients that inspect the last sale.
  let ticket = null, busy = null, disposed = false;
  const has = P => P.ticket != null;
  function issue(P, sailing = departure(P)) {
    ticket = P.ticket = { l: P.l, e: P.e };
    if (sailing) bookings.set(ticket, sailing);
  }
  function consume(P) {
    const used = P.ticket;
    P.ticket = null;
    if (used && ticket === used) ticket = ports.find(has)?.ticket ?? null;
  }
  const say = (s, o) => G()?.toast?.(tr(s, o)) ?? null;
  const wallet = g => g?.ensureQuests?.().catch(() => null);
  // Recheck ownership, charge and issue synchronously after the wallet loads.
  // A counter sale and an onboard purchase can resume in the same turn.
  function pay(q, n, what = '여객선 승선권') {
    if (!q?.addWon) return true; // no purse yet: free, like the shops
    if ((q.stats?.().won ?? 0) < n || q.addWon(-n) === false) { say('잔액이 모자라요. 요금은 {n}원이에요.', { n: won(n) }); return false; } logSpend('⛴️', what, n); return true;
  }
  // the fare of the citizen the player is: by age, home, and weekday or holiday (fare.js)
  const WHO = { incheon: '인천시민', ulleung: '울릉군민', pohang: '포항시민' };
  const fareOf = P => quote(P.l, P.e, G()?.npc?.life?.n, gameDay(), departure(P));
  function prefix(sailing) {
    if (!sailing) return '';
    const en = globalThis.document?.documentElement?.lang === 'en';
    return (sailing.offset ? tr('내일') + ' ' : '') + sailing.time + ' ' + (en ? sailing.shipEn : sailing.ship) + ' / ';
  }
  const mins = s => max(1, ceil(s / 60));
  function ticketLabel(P) {
    const st = now(P.l), on = goes(P.l, st), to = nm(other(P)); if (!on) return tr(why());
    if (has(P)) return prefix(bookings.get(P.ticket)) + (st.open ? tr('승선권 있음, 지금 타세요') : tr('승선권 있음, 탑승까지 {n}분', { n: mins(st.u <= OUT ? OUT - st.u : st.land + OUT) }));
    return prefix(departure(P)) + tr('{to} 승선권 사기 {n}원', { to, n: won(fareOf(P).won) });
  }
  async function buy(P) {
    const st = now(P.l); if (busy) return; if (!goes(P.l, st)) { say(why()); return; }
    if (has(P)) { say(st.open ? '승선권이 있어요. 문을 지나 승선 다리로 배에 타세요.' : '승선권이 있어요. 배가 들어오면 타는 곳 문이 열려요.'); return; }
    const sale = busy = {};
    const sailing = departure(P), F = fareOf(P), to = nm(other(P)), g = G(), owner = g?.st;
    try {
      const q = await wallet(g);
      if (disposed || busy !== sale || G() !== g || g?.st !== owner || has(P)) return;
      // A weather hold or the last sailing can intervene while the purse opens.
      // Use the same decision as the board, including its locked departures.
      if (!goes(P.l, now(P.l))) { say(why()); return; }
      if (!pay(q, F.won)) return;
      issue(P, sailing);
      if (F.who) say('{to} 승선권을 샀어요. {who} 요금 {n}원이에요.', { to, who: tr(WHO[F.who]), n: won(F.won) }); else say('{to} 승선권을 샀어요. 타는 곳에서 배에 타세요.', { to });
    } finally { if (busy === sale) busy = null; }
  }

  // ── on board ──
  let ride = null; // { P, st: last stage, hold: local place while the picture is dark }
  const shade = (() => { let el; return (k, text) => { if (!globalThis.document?.body) return; if (!el) { el = document.createElement('div'); el.id = 'harbour-shade'; el.style.cssText = 'position:fixed;inset:0;z-index:60;background:#06121f;color:#e8f1fa;display:flex;align-items:center;justify-content:center;text-align:center;font:600 18px/1.6 sans-serif;padding:24px;white-space:pre-line;opacity:0;pointer-events:none;transition:opacity .6s'; document.body.appendChild(el); } if (text != null) el.textContent = text; el.style.opacity = k; }; })();
  const now = l => stateAt(l, clock.now() / 1000 + api.skew);
  /** Is the player standing on the boat with this pose? */
  const aboard = (st, p, K) => { if (st.mode !== 'walk') return false; const dx = st.pos.x - p.x, dz = st.pos.z - p.z, s = sin(p.yaw), c = cos(p.yaw), a = dx * s + dz * c, b = dx * c - dz * s; return abs(a) < K.hl && abs(b) < K.hw && st.pos.y > 1.6 && st.pos.y < K.top; };
  let jump = null; // the cut in the voyage: { to, local, y, t, until, ashore }
  function cut(P, from, ashore) {
    const to = other(P), S0 = G().st, sailing = bookings.get(P.ticket);
    const minutes = G().clockH ? elapsed(P.l, sailing, gameDay(), ferryHour(G())) : P.l.min;
    const h = minutes / 60 | 0, m = minutes % 60;
    const dx = S0.pos.x - from.x, dz = S0.pos.z - from.z, s = sin(from.yaw), c = cos(from.yaw);
    jump = { from: P, to, minutes, sailing: ride.n, y: S0.pos.y, a: dx * s + dz * c, b: dx * c - dz * s, yaw: from.yaw, t: 0, ashore, done: false };
    const time = h && m ? tr('{h}시간 {m}분', { h, m }) : h ? tr('{h}시간', { h }) : tr('{m}분', { m });
    shade(1, tr('{to}까지 가는 중', { to: nm(to) }) + '\n' + tr('대기와 이동 시간 {t}을 건너뛰어요.', { t: time }));
  }
  function carryOver(dt) {
    let J = jump;
    const g = G(), S0 = g.st, P = J.to; J.t += dt;
    if (J.t < 0.65) return; // until the picture is dark
    const q = now(P.l), p = poseAt(P.l, P.e, q), s = sin(p.yaw), c = cos(p.yaw);
    // A second suspension can span a sailing even after streaming starts.
    // Keep the original ticket until landing. The elapsed voyage has already
    // been charged to the clock, and a late offshore load must not mark the
    // replacement berth request ready.
    if (!J.ashore && (q.n > J.sailing || q.stage === 'out' && q.sea > 3)) {
      if (J.done) J = jump = { from: J.from, to: P, t: J.t, ashore: true, local: true };
      else J.ashore = true;
    }
    if (!J.done) {
      J.done = true;
      // For a direct landing stream the berth, not the other ship. At sea
      // the latter can be farther from the quay than its construction radius.
      const x = J.ashore ? P.at[0] : p.x, z = J.ashore ? P.at[1] : p.z;
      Promise.resolve(g.teleport?.(x, z, true)).catch(() => {}).then(() => { J.loaded = true; });
      if (!J.local) g.npc?.advClock?.(J.minutes);
      if (!J.ashore) { const turn = atan2(sin(p.yaw - J.yaw), cos(p.yaw - J.yaw)); S0.yaw += turn; S0.camYaw += turn; } J.at = J.t;
    }
    // held on deck, or on the quay, until the harbour ahead is there
    if (!J.ashore) { S0.pos.set(p.x + J.a * s + J.b * c, J.y, p.z + J.a * c - J.b * s); } else if (P.quay) { const [x, z] = world(P.quay.pl, P.quay.at.ashore[0], P.quay.at.ashore[2]); S0.pos.set(x, P.quay.at.ashore[1], z); }
    S0.vy = 0; S0.onGround = true;
    const ready = (J.ashore ? P.quay : g.streamer?.hasTerrainAt?.(p.x, p.z)) && J.loaded && J.t - J.at > 1.2; // teleport sets the player's height once more as it ends
    if (ready || J.t - J.at > 20) {
      if (J.ashore && !P.quay) {
        const w = world({ x: P.at[0], z: P.at[1], s: sin(P.yaw), c: cos(P.yaw) }, 40, 0);
        g.safeTeleport?.(w[0], w[1]);
      }
      shade(0); jump = null;
      if (J.from) consume(J.from);
      ride = J.ashore ? null : { P, g, owner: S0, stage: q.stage, pose: p, n: q.n, at: [J.b, J.y, J.a] };
      if (J.ashore) say('{to}에 도착했어요.', { to: nm(P) });
    }
  }
  // Finish at this end, even when the local quay has been streamed out.
  // This leg has already accounted for the crossing and its fare.
  function landHere(P) {
    if (P.quay) { ashore(P); ride = null; }
    else {
      jump = { to: P, t: 0, ashore: true, local: true };
      shade(1, tr('{to}까지 가는 중', { to: nm(P) }));
    }
  }
  // Rapid reboarding can replace the passenger many times while the same
  // purse is loading. Only the latest ride can still owe an onboard fare.
  let pending = null;
  async function onboard(g, rider) {
    const owner = g.st;
    if (pending && pending.g === g && pending.owner === owner) {
      pending.rider = rider;
      return;
    }
    const request = pending = { g, owner, rider };
    const q = await wallet(g);
    if (pending !== request) return;
    pending = null;
    const passenger = request.rider, P = passenger.P;
    const current = () => ride === passenger && !jump && G() === g && g.st === owner &&
      passenger.n === passenger.fined && aboard(owner, passenger.pose, P.K);
    if (!current() || has(P)) return;
    const n = passenger.fare;
    if (!pay(q, n)) { if (current()) landHere(P); return; }
    issue(P, passenger.sailing);
    say('배 안에서 {to} 승선권을 샀어요. {n}원', { to: nm(other(P)), n: won(n) });
  }
  function passenger(dt) {
    const g = G(), S0 = g?.st;
    // A saved deck pose belongs to the player who boarded. A new session
    // or vehicle must not inherit the crossing, even during a local landing.
    if (ride && (ride.g !== g || ride.owner !== S0 || S0?.mode !== 'walk')) {
      ride = null;
      if (jump) { jump = null; shade(0); }
      return;
    }
    if (!S0?.pos) return;
    if (jump) return carryOver(dt);
    let beforeCarry = null;
    // after a pause (hidden tab, long hitch) the boat has gone on without its passenger: bring them back to their place on it
    if (ride?.pose && S0.mode === 'walk') {
      const R = ride, q = now(R.P.l), b = shipPose(R.P, q), a = R.pose;
      // The client can miss both departure and the offshore handoff.
      const later = q.n > R.n;
      const pastCut = later || q.n === R.n && q.stage === 'in';
      if (pastCut && (R.stage === 'quay' || R.stage === 'out')) {
        if (!aboard(S0, a, R.P.K)) { ride = null; return; }
        // Keep the original pose and sailing while the purse loads. Without
        // a sale in progress, a missed departure ends at the original port.
        if (has(R.P)) cut(R.P, a, later);
        else if (pending?.rider !== R) landHere(R.P);
        return;
      }
      const missed = R.stage === 'in' && later && (q.n > R.n + 1 ||
        q.stage !== 'quay' || q.left <= IN || !goes(R.P.l, q));
      // Proximity also includes swimmers and neighbouring decks. Only recover
      // a passenger on the last known deck. Someone already on the new deck
      // is handled by the regular scan below.
      const onDeck = aboard(S0, a, R.P.K);
      if (onDeck && (missed || skipsCarry(R.P, a, b))) {
        if (missed) { landHere(R.P); return; }
        const s = sin(b.yaw), c = cos(b.yaw); S0.pos.set(b.x + R.at[2] * s + R.at[0] * c, R.at[1], b.z + R.at[2] * c - R.at[0] * s); S0.vy = 0; S0.yaw += b.yaw - a.yaw; S0.camYaw += b.yaw - a.yaw;
      } else if (onDeck) {
        // The hull moves after this scan. Measure a walking passenger on
        // the old deck, even when the stern is outside the new footprint.
        beforeCarry = a;
      }
    }
    // Incheon and Jeodong have neighbouring routes. Where two deck
    // footprints overlap, keep this passenger on their original sailing.
    let P = null, st, p, closest = Infinity;
    for (const q of ports) {
      if (berthDistance2(q, S0.pos) >= 2200 ** 2) continue;
      const state = now(q.l);
      if (!goes(q.l, state)) continue;
      const pose = shipPose(q, state);
      if (!(beforeCarry && q === ride.P) && !aboard(S0, pose, q.K)) continue;
      const distance = (pose.x - S0.pos.x) ** 2 + (pose.z - S0.pos.z) ** 2;
      if (q !== ride?.P && distance >= closest) continue;
      P = q; st = state; p = pose; closest = distance;
      if (q === ride?.P) break;
    }
    if (!P) { ride = null; return; }
    const deck = beforeCarry && ride.P === P ? beforeCarry : p;
    if (!ride || ride.P !== P) { ride = { P, g, owner: S0, stage: st.stage, paid: false }; if (st.stage === 'quay' && has(P)) say('{to}행 배에 탔어요. 곧 출항해요.', { to: nm(other(P)) }); }
    const to = nm(other(P));
    // A background tab can skip the entire fare check at gangway closure.
    const departing = st.stage === 'out' || st.stage === 'quay' && st.left < IN - 1;
    if (departing && !has(P) && ride.fined !== st.n) {
      ride.fined = st.n;
      if (g.ensureQuests) {
        ride.sailing = departure(P);
        ride.fare = fareOf(P).won;
        onboard(g, ride);
      } else issue(P); // Clients without a purse ride free, as at the counter.
    }
    if (ride.stage !== st.stage) {
      if (st.stage === 'out') say('출항해요. 갑판과 객실을 마음껏 돌아다니세요.'); else if (st.stage === 'quay') say('{to}에 도착했어요. 승선 다리로 내리세요.', { to: nm(P) });
      ride.stage = st.stage;
    }
    { const dx = S0.pos.x - deck.x, dz = S0.pos.z - deck.z, s = sin(deck.yaw), c = cos(deck.yaw); ride.pose = p; ride.n = st.n; ride.at = [dx * c - dz * s, S0.pos.y, dx * s + dz * c]; }
    if (st.stage === 'out' && st.sea < 0.8 && has(P)) cut(P, deck, false);
  }
  function ashore(P) { const Q = P.quay, S0 = G().st; if (!Q) return; const [x, z] = world(Q.pl, Q.at.ashore[0], Q.at.ashore[2]); S0.pos.set(x, Q.at.ashore[1], z); S0.vy = 0; }
  // at sea a passenger in a hurry can go straight to the other harbour
  let asked = false;
  const near = (x, z, out) => {
    if (!ride || jump) return;
    const current = ride, P = current.P, st = now(P.l), owner = G()?.st;
    if (st.stage === 'quay' || st.stage !== current.stage || st.n !== current.n) return;
    if (st.stage === 'out' && !has(P)) return;
    if (helm.near(out, ride, st, now, has, () => !jump && ride === current && G()?.st === owner)) return;
    const to = st.stage === 'out' ? other(P) : P;
    out.push({ kind: 'deck', x, z, d: 3, r: 4, low: 1, icon: '⏩', label: tr('{to}에 바로 도착하기', { to: nm(to) }), run: async () => {
      // A prompt can outlive a sailing or be tapped twice during the fade.
      const q = now(P.l);
      if (ride !== current || jump || q.stage !== st.stage || q.n !== st.n) return false;
      if (!owner?.pos || G()?.st !== owner || !aboard(owner, current.pose, P.K)) return false;
      if (st.stage === 'out') {
        if (!has(P)) return false;
        cut(P, shipPose(P, q), true);
      } else landHere(P);
      return true;
    } });
  };

  // Possession changes the purse in place. Neither game.st nor the
  // wallet object identifies the passenger after a koop:body event.
  // Save only unused tickets, including the most recent counter sale.
  // Keep the player's own return fares and at most the remembered
  // citizens in god/body.js. Freshly seeded slots never reuse old fares.
  const awayTickets = new Map();
  function changeBody({ detail }) {
    if (disposed) return;
    const { prev, id, fresh } = detail || {};
    helm.reset();
    busy = pending = ride = null;
    if (jump) { jump = null; shade(0); }
    const saved = fresh ? null : awayTickets.get(id);
    awayTickets.delete(id);
    if (prev != null && prev !== id && ticket) {
      const unused = ports.filter(has).map(p => [p, p.ticket]);
      awayTickets.set(prev, { unused, ticket });
      if (awayTickets.size > 12 + Number(awayTickets.has('me'))) {
        for (const k of awayTickets.keys()) if (k !== 'me') {
          awayTickets.delete(k);
          break;
        }
      }
    }
    for (const p of ports) p.ticket = null;
    if (saved) for (const [p, unused] of saved.unused) p.ticket = unused;
    ticket = saved?.ticket ?? null;
  }

  async function riverPay(amount, label) {
    const g = G(), owner = g?.st, q = await wallet(g);
    return !disposed && G() === g && g?.st === owner && pay(q, amount, label);
  }
  const landings = createLandings({ THREE, scene, mat, say, tr }), river = createRiver({ THREE, scene, mat, say, tr, pay: riverPay });
  const api = {
    ports, landings, river, skew: 0, now, clock, get ticket() { return ticket; }, get ride() { return ride; }, get jump() { return jump; }, goes: P => goes(P.l, now(P.l)), buy,
    update(dt, Pl, tod) {
      if (disposed || !Pl) return; const g = G(); let any = false; mat.userData.lit.value = litAt(tod);
      if (!asked && g?.interact?.register) { asked = true; g.interact.register({ near }); }
      helm.step(dt, ride, jump, now, has, g?.st);
      passenger(dt); // may take the player to the other harbour, so before the distances below
      helm.check(ride, jump);
      for (const P of ports) {
        const d2 = berthDistance2(P, Pl);
        if (d2 > P.K.see ** 2 || P.ship && ports.some(q => q !== P && q.ship && berthDistance2(q, Pl) < d2)) { if (P.steer) { steer(P, null); P.steer = false; } if (P.quay) { free(P); } P.sig = ''; continue; }
        any = true; P.wait -= dt; if (d2 < SEE ** 2 && P.wait <= 0) { P.wait = 1.5; lay(P); } else if (d2 > (SEE + 200) ** 2 && P.quay) { free(P); P.sig = ''; }
        const st = now(P.l), on = P.ok !== false && goes(P.l, st), Q = P.quay;
        if (P.ok === false) { if (P.steer) { steer(P, null); P.steer = false; } continue; }
        const p = on ? shipPose(P, st) : { x: P.at[0], z: P.at[1], yaw: P.f }; steer(P, p); P.steer = true; P.pose = p;
        if (!Q) continue;
        const open = on && st.open, S0 = g.st, [a, b] = inside(Q.pl, S0.pos.x, S0.pos.z), gx = Q.pl.gang.x1, onway = a < gx + 0.1 && a > 0 && abs(b - Q.pl.gang.z) < 1.4 && S0.pos.y > min(Q.pl.gang.y0, Q.pl.gang.y1) - 0.4;
        const lift = gangwayLift(st, on), down = lift < .05, pass = gatePass(open && down, has(P), Q.bodies.gate.on, a - gx);
        Q.out += max(-dt / 0.7, min(dt / 0.7, (pass && abs(b - Q.pl.gang.z) < 4 && abs(a - gx) < 5 ? 1 : 0) - Q.out)); poseQuay(Q.motion, lift, Q.out);
        Q.bodies.gate.on = !pass; const was = Q.bodies.gang.on; Q.bodies.gang.on = down;
        if (was && !down && S0.mode === 'walk' && onway && a > Q.pl.gang.x0 + 0.5) ashore(P); // still on the gangway as it goes up
        draw(P, st, on);
      }
      landings.update(dt, Pl); river.update(dt, Pl);
      if (any) clock.sync();
    },
    dispose() {
      disposed = true;
      helm.reset();
      globalThis.removeEventListener?.('koop:body', changeBody);
      awayTickets.clear();
      busy = pending = ride = jump = null;
      landings.dispose(); river.dispose();
      for (const P of ports) { free(P); if (P.steer) steer(P, null); }
      mat.dispose(); shade(0);
    },
  };
  globalThis.addEventListener?.('koop:body', changeBody);
  if (G()) G().harbours = api;
  return api;
}
