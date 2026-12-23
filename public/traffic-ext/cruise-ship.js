// The large cruise ship in the running game (out of the bundle, loaded and updated by public/hanriver/han-water.js).
// One ship of 347 m with 13 decks you can walk: ./cruise-plan.js (measures), ./cruise-hull.js (outside), ./cruise-rooms.js (inside).
// globalThis.__game.cruise = { pose(x, z, yaw), hide(), home(), spec, ... }: whoever runs the harbour puts it where it belongs, bow towards
//   (sin yaw, cos yaw), as often as wanted; passengers on board move along. Until then it lies at BERTH, shown only where the game draws sea.
// Three models of the outside: far beyond NEAR, normal, and a detailed one within DETAIL m where the graphics setting is above low (fineOn). The
//   chairs, posts and lamps of the balconies (./cruise-details.js) come within SMALL m, only for the side you can see.
// Draw calls: 3 from afar (ship, arm, capsule), up to 9 close by (hull, glass, deck gear, closed doors, small things), on board 1 to 9 for the rooms round
//   you and their glass (roomsAt). Nothing is loaded before you come within SEE m, the rooms within NEAR m. Solids: closed blocks (moving-solids.js) until you are beside or on the ship,
//   then only the parts of the rooms within REACH m along the ship and a few decks up and down.
// Simplified (estimates): most cabins stay closed, machinery and crew decks are not built, people are about is a guess by hour,
//   the arm of the observation capsule moves faster than a real one, and the lifts take you to a deck at once.
import { fineOn, litAt } from './boat-geometry.js';
import { cruiseMaterial, screenMaterial } from './cruise-material.js';
import { cabinGeo, glassGeo } from './coastal-ferry-cabin.js';
import { wear } from './vehicle-wear.js';
import { SHAPES, solidsOf } from './moving-solids.js';
import { L, HB, WING, DRAUGHT, Y, CABINS, CORES, DOORS, ARM, deckAt } from './cruise-plan.js';
const { hypot, sin, cos, atan2, abs, min, max, floor, PI } = Math;

export const SEE = 6000, NEAR = 900, FINE = 320, DETAIL = 220, SMALL = 110, BESIDE = 45, REACH = 34;
/** Busan, the cruise terminal of Yeongdo, as in public/harbours/ports.js, which moves the ship as soon as it runs */
export const BERTH = { x: 185550, z: 275865, yaw: -2.6512 };
export const FLOORS = [[15, '전망 갑판, 전망 캡슐'], [14, '수영장, 뷔페, 체육관'], [13, '객실'], [12, '객실, 조타실'], [11, '객실'], [10, '객실'], [9, '객실'], [8, '객실'], [7, '객실'], [6, '객실'], [5, '산책 갑판, 유리 라운지'], [4, '상점가, 뮤직홀, 극장'], [3, '승선 로비, 식당, 오락실']];
const NEARCORE = 9;

/** rooms to draw for someone at (side, up, ahead) on the ship: { block: [heights to draw it at] } */
export function roomsAt(s, u, a) {
  const o = {}, on = abs(s) < WING + 2 && abs(a) < L / 2 + 3 && u > 5 && u < 62;
  if (!on) { if (DOORS.some(d => hypot(a - d.z, abs(s) - d.x) < 60) && u < 30) o.d3 = [0]; return o; }
  const d = deckAt(u), stairs = CORES.some(c => abs(a - c) < NEARCORE);
  if (d <= 4) o.d3 = [0];
  if (d <= 5 || d === 6 && stairs) o.d45 = [0];
  if (d <= 5 && a > 15) o.theatre = [0];
  if ((d === 5 || d === 6) && a < -45) o.stern = [0];
  if (d === 6 || (d === 5 || d === 7) && stairs) o.d6 = [0];
  const C = CABINS.filter(e => e === d || abs(e - d) === 1 && stairs); if (C.length) o.cabins = C.map(e => Y[e]);
  if (d >= 6 && d <= 13) o.bridge = [0]; // the wheelhouse, and the deck numbers in the lobbies
  if (d >= 14 || d === 13 && stairs) o.top = [0];
  return o;
}
/** arm of the observation capsule at second t of a ride: [angle above the deck, turn to the side]; T = whole ride */
export const RIDE = { up: 34, stay: 46, down: 34 };
RIDE.T = RIDE.up + RIDE.stay + RIDE.down;
export function armAt(t) {
  const e = v => { v = max(0, min(1, v)); return v * v * (3 - 2 * v); }, h = t < RIDE.up ? e(t / RIDE.up) : e((RIDE.T - t) / RIDE.down), k = max(0, min(1, (t - RIDE.up) / RIDE.stay));
  return [ARM.rest + (ARM.up - ARM.rest) * h, sin(k * 2 * PI) * 1.1 * e(min(k, 1 - k) * 6)];
}
/** middle of the capsule floor for an arm position, on the ship */
export const capsuleAt = ([up, turn]) => [ARM.x + ARM.len * cos(up) * sin(turn), ARM.y + ARM.len * sin(up), ARM.z + ARM.len * cos(up) * cos(turn)];
const CAP_R = 2.2, ringOf = (r, n = 12) => Array.from({ length: n }, (_, i) => [r * cos(i / n * 2 * PI), r * sin(i / n * 2 * PI)]);
export const CAPSULE = [{ low: -0.35, top: 0.012, pts: ringOf(CAP_R + 0.1) }, ...ringOf(CAP_R).map((p, i, R) => { const q = R[(i + 1) % R.length], k = 1 + 0.3 / CAP_R; return { low: -0.2, top: 2.6, pts: [p, [p[0] * k, p[1] * k], [q[0] * k, q[1] * k], q], in: true, see: true }; })];

const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
const rnd = n => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };
/** share of the seats taken by hour in a block (estimate) */
export const taken = (k, h) => (h < 6.5 ? 0.01 : k === 'theatre' ? (h >= 19 && h < 22.5 ? 0.6 : 0.01) : k === 'd3' ? (h < 10 || h >= 11.5 && h < 14 || h >= 17.5 && h < 21 ? 0.4 : 0.06) : k === 'top' ? (h < 21 ? 0.3 : 0.05) : h >= 23 ? 0.06 : 0.22);

const load = what => new Promise((ok, no) => {
  const w = new Worker(new URL('./cruise-worker.js', import.meta.url), { type: 'module' });
  w.onmessage = e => { w.terminate(); ok(e.data); }; w.onerror = e => { w.terminate(); no(e); }; w.postMessage(what);
});

export function createCruiseShip({ THREE, scene, fetchModel = load }) {
  const G = () => globalThis.__game, tr = s => globalThis.__i18n?.tr?.(s) ?? s, say = s => G()?.toast?.(tr(s));
  const mat = cruiseMaterial(THREE), screen = screenMaterial(THREE), pane = new THREE.MeshBasicMaterial({ color: 0x2b3a42, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide });
  const root = new THREE.Group(), V = new THREE.Vector3(); root.name = 'cruise-ship'; root.visible = false; scene.add(root);
  let at = { ...BERTH }, own = true, hidden = false, sea = 0, tSea = 0, dead = false, far = null, ship = null, fine = null; const asked = {};
  const M = {}; // meshes drawn now, by name

  // ── drawing ──
  const mesh = (name, geo, m = mat, y = 0) => { const o = new THREE.Mesh(geo, m); o.name = 'cruise-' + name; o.position.y = y; if (m === mat) o.receiveShadow = true; else o.renderOrder = 2; root.add(o); return o; };
  const drop = k => { const o = M[k]; if (!o) return; for (const m of o.list) root.remove(m); for (const g of o.geo) g.dispose(); delete M[k]; };
  const make = (k, D, glass, heights = [0], gm = pane) => {
    const g = D && cabinGeo(THREE, D), w = glass?.length ? glassGeo(THREE, glass) : null, o = M[k] = { geo: [g, w].filter(Boolean), list: [], main: null, heights, g, w, gm }; lay(k, o, heights); return o;
  };
  // the same rooms on several decks: one geometry, a mesh for each deck
  const lay = (k, o, heights) => { for (const m of o.list) root.remove(m); o.heights = heights; o.list = heights.flatMap(y => [o.g && mesh(k, o.g, mat, y), o.w && mesh(k + '-glass', o.w, o.gm, y)].filter(Boolean)); o.main = o.list[0]; };
  const want = (k, on, D, glass, heights, gm) => { if (on && !M[k]) make(k, D(), glass?.(), heights, gm); else if (!on && M[k]) drop(k); else if (on && heights && heights.join() !== M[k].heights.join()) lay(k, M[k], heights); return M[k]; };
  function draw(d, s, u, a) {
    const near = ship && d < NEAR, close = near && d < FINE, R = near && d < 70 ? roomsAt(s, u, a) : {}, below = !ride && abs(s) < HB - 1.8 && abs(a) < L / 2 && u > 5 && deckAt(u) <= 13 && deckAt(u) !== 5; // indoors: the open decks are out of sight
    const best = near && fine && d < (M.fine ? DETAIL + 20 : DETAIL) && fineOn(scene), aboard = d === 0 && u > 5;
    want('far', !near && far, () => far.far); want('hull', near && !best, () => ship.hull); want('fine', best, () => fine.hull);
    want('gear', close && !below, () => ship.gear, () => ship.hullGlass, undefined, screen);
    for (const k of [0, 1]) want('small-' + k, best && !below && d < SMALL && s * (k ? -1 : 1) > (aboard ? -3 : -HB), () => fine.sides[k]);
    want('arm', !below, () => (ship || far).arm); want('capsule', !below, () => (ship || far).capsule); want('capsule-glass', close && !below, () => null, () => ship.capsuleGlass);
    if (close) for (const k of ['hull', 'fine', 'gear', 'arm']) if (M[k]) M[k].main.castShadow = true;
    for (const k in ship?.rooms || {}) want('room-' + k, !!R[k], () => ship.rooms[k], () => ship.rooms[k].glass, R[k]);
    const p = want('plugs', close, () => ({ ...ship.plugs, i: ship.plugs.i.slice() }));
    if (p) { // doors stay closed where the room behind them is not drawn
      const open = g => (typeof g === 'number' ? R.cabins?.includes(Y[g]) : !!R[g]), key = ship.plugs.group.map(g => +open(g[2])).join('');
      if (p.key !== key) { p.key = key; const ix = p.g.index; for (const [i0, i1, k] of ship.plugs.group) for (let i = i0; i < i1; i++) ix.array[i] = open(k) ? 0 : ship.plugs.i[i]; ix.needsUpdate = true; }
    }
    return R;
  }

  // ── solids: closed blocks, or the parts round the player ──
  let body = null, open = null, cap = null; const box = q => { let z0 = 1e9, z1 = -1e9; for (const p of q.pts) { z0 = min(z0, p[1]); z1 = max(z1, p[1]); } return [z0, z1]; };
  const swap = (S, parts, tag) => {
    const b = S.add(parts, 'cruiseShip', 'cruise'), o = body; b.cruise = tag; if (o) { for (const k of ['on', 'x', 'y', 'z', 'fx', 'fz', 'ahead', 'side', 'spots']) b[k] = o[k]; S.remove(o); } body = b; // same place: whoever stands on deck goes on standing
  };
  function solid(S, near, u, a) {
    if (!near || !ship) { if (!body || open) { swap(S, SHAPES.cruiseShip, 'closed'); open = null; body.spots = null; } return; }
    if (open && abs(u - open[0]) < 1.6 && abs(a - open[1]) < 10) return;
    const R = ship.ranges ||= ship.parts.map(box); swap(S, ship.parts.filter((q, i) => q.top > u - 7 && q.low < u + 10 && R[i][0] < a + REACH && R[i][1] > a - REACH), 'open'); open = [u, a];
  }

  // ── lifts ──
  let panel = null;
  const shut = () => { panel?.el.remove(); panel = null; };
  const go = (deck, core = CORES[0], side = 1) => { const g = G(), st = g?.st, S = solidsOf(); if (!st || !body) return false; if (ship) solid(S, true, Y[deck], core); S.place(body, [side * 3.3, Y[deck], core], V); st.pos.set(V.x, V.y + 0.02, V.z); st.vy = 0; spotsAt = null; return true; };
  function lift(core, side, deck) {
    if (panel) return shut(); const D = globalThis.document; if (!D) return;
    const el = D.createElement('div'); el.className = 'cruise-lift'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', tr('승강기'));
    el.innerHTML = '<style>.cruise-lift{position:fixed;z-index:60;left:50%;top:50%;transform:translate(-50%,-50%);width:min(330px,calc(100vw - 24px));max-height:min(660px,calc(100vh - 24px));overflow:auto;box-sizing:border-box;padding:10px;border-radius:14px;background:rgba(14,20,30,.94);color:#eef3f8;font:500 14px/1.25 system-ui,sans-serif;box-shadow:0 10px 34px rgba(0,0,0,.45)}.cruise-lift button{display:flex;align-items:center;gap:10px;width:100%;min-height:44px;margin:0 0 4px;padding:4px 10px;border:0;border-radius:9px;background:rgba(255,255,255,.07);color:inherit;font:inherit;text-align:left;cursor:pointer}.cruise-lift button:hover,.cruise-lift button:focus-visible{background:rgba(120,190,255,.3);outline:0}.cruise-lift button b{flex:0 0 30px;font-size:18px;text-align:center}.cruise-lift button[aria-current]{background:#d9a94a;color:#14181f}@media(min-width:600px){.cruise-lift button{min-height:38px}}</style>';
    const add = (n, name, f, here) => { const b = D.createElement('button'); b.type = 'button'; const i = D.createElement('b'), t = D.createElement('span'); i.textContent = n; t.textContent = tr(name); b.append(i, t); if (here) b.setAttribute('aria-current', 'true'); b.addEventListener('click', f); el.append(b); return b; };
    for (const [n, name] of FLOORS) add(n, name, () => { shut(); if (n !== deck) go(n, core, side); }, n === deck); const x = add('✕', '닫기', shut);
    el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') shut(); }); D.body.append(el); G()?.controls?.unlock?.(); if (D.pointerLockElement) D.exitPointerLock?.(); x.focus({ preventScroll: true }); panel = { el, core, side };
  }

  // ── observation capsule ──
  let ride = null; const REST = [ARM.rest, 0]; let arm = REST;
  const LAND = [0, Y[15], CORES[0] + 7.4]; // where you get in and out: behind the stair house on deck 15
  function leaveCapsule() { const st = G()?.st; ride = null; if (st?.pos && body && cap && st.mode === 'walk' && hypot(st.pos.x - cap.x, st.pos.z - cap.z) < 4) { solidsOf().place(body, LAND, V); st.pos.set(V.x, V.y + 0.02, V.z); st.vy = 0; } }
  function board() { if (ride) return; const st = G()?.st, S = solidsOf(); if (!st || !cap) return; S.place(cap, [0, 0.03, 0], V); st.pos.set(V.x, V.y, V.z); st.vy = 0; ride = { t: 0 }; say('전망 캡슐이 올라가요. 바다 위 85 m까지 천천히 다녀와요.'); }
  function swing(dt) {
    if (ride) { ride.t += min(dt, 0.1); if (ride.t >= RIDE.T) leaveCapsule(); }
    arm = ride ? armAt(ride.t) : REST; const c = capsuleAt(arm);
    const A = M.arm?.main, C = M.capsule?.main; if (A) { A.position.set(ARM.x, ARM.y, ARM.z); A.rotation.set(-arm[0], arm[1], 0, 'YXZ'); } for (const o of [C, M['capsule-glass']?.main]) o?.position.set(...c);
    return c;
  }

  // ── what the E key offers, and the people ──
  let spotsAt = null, seat = null, crew = null;
  const yawOf = y => at.yaw + y;
  function sit(q) {
    const g = G(), st = g.st, S = solidsOf(); if (st.seat || st.mode !== 'walk') return; const back = [0, 0, 0], dx = st.pos.x - body.x, dz = st.pos.z - body.z; back[0] = dx * body.fz - dz * body.fx; back[1] = st.pos.y - body.y; back[2] = dx * body.fx + dz * body.fz;
    const ctl = () => {
      S.place(body, q, V); if (seat !== ctl || st.mode !== 'walk' || MOVE.some(k => g.keys.has(k)) || hypot(st.pos.x - V.x, st.pos.z - V.z) > 6) { if (seat === ctl) seat = null; if (st.seat === ctl) { st.seat = null; if (st.mode === 'walk' && hypot(st.pos.x - V.x, st.pos.z - V.z) < 6) { S.place(body, back, V); st.pos.set(V.x, V.y, V.z); } } return false; }
      g.velVec?.set(0, 0, 0); st.pos.set(V.x, V.y, V.z); st.yaw = yawOf(q[3]); st.vy = 0; st.onGround = true;
      const who = g.getPerson?.(), av = typeof g.avatar === 'function' ? g.avatar() : g.avatar; if (who) { who.position.copy(st.pos); who.rotation.set(0, st.yaw, 0); } av?.sit?.(0.46); return true;
    };
    ctl.focusY = 1.15; ctl.doing = { sit: 0.46 }; seat = ctl; st.seat = ctl; st.camYaw = yawOf(q[3]) + PI;
  }
  // every seat and counter as [side, up, ahead, facing, hash], once for each deck of cabins
  const seats = () => ship.seatList ||= Object.entries(ship.rooms).flatMap(([k, r]) => (k === 'cabins' ? CABINS.map(d => Y[d]) : [0]).flatMap(y => { const o = []; for (let i = 0; i < r.seats.length; i += 5) { const q = r.seats; o.push(Object.assign([q[i], q[i + 1] + y, q[i + 2], atan2(q[i + 3], q[i + 4])], { k, h: rnd(i + 31 * k.length) })); } return o; }));
  const posts = () => ship.postList ||= [...Object.values(ship.rooms).flatMap(r => { const o = []; for (let i = 0; i < r.crew.length; i += 5) { const q = r.crew; o.push([q[i], q[i + 1], q[i + 2], atan2(q[i + 3], q[i + 4])]); } return o; }), [-1.6, Y[12], 108.6, 0], [2.2, Y[12], 108.4, 0.2], ...DOORS.flatMap(d => [1, -1].map(s => [s * (HB - 3), Y[3], d.z + 2.2, s * PI / 2]))];
  function spots(s, u, a) {
    if (!open || body.cruise !== 'open') return; if (spotsAt && hypot(s - spotsAt[0], a - spotsAt[2]) < 1.5 && abs(u - spotsAt[1]) < 0.8 && !spotsAt.old) return; spotsAt = [s, u, a];
    const L = [], name = '크루즈선', d = deckAt(u);
    if (u < 4) for (const q of DOORS) for (const e of [1, -1]) L.push({ at: [e * (HB + 2), u, q.z], r: 9, icon: '🚢', name, label: '배에 오르기', run: () => { const st = G().st; solid(solidsOf(), true, Y[3], q.z); solidsOf().place(body, [e * (HB - 2), Y[3], q.z], V); st.pos.set(V.x, V.y + 0.02, V.z); st.vy = 0; spotsAt = null; } });
    for (const c of CORES) if (abs(a - c) < 8) for (const e of [1, -1]) L.push({ at: [e * 3.4, Y[d], c], r: 1.5, icon: '🛗', name: '승강기', label: '층 고르기', run: () => lift(c, e, d) });
    if (d === 15 && !ride) L.push({ at: LAND, r: 2.4, icon: '🔭', name: '전망 캡슐', label: '타고 올라가기', run: board });
    const T = new Set(crew?.seats || []); for (const q of seats()) if (abs(q[1] - u) < 0.8 && hypot(q[0] - s, q[2] - a) < 3.4 && !T.has(q)) L.push({ at: q, r: 0.95, icon: '🪑', name, label: '앉기', run: () => sit(q) });
    body.spots = L;
  }
  // passengers and crew within 38 m on the same deck
  function people(on, s, u, a) {
    const g = G(), N = typeof g?.npc === 'function' ? g.npc() : g?.npc; if (!N) return;
    if (!on || g.home?.room || N.guestOnly) { if (crew && N.guests === crew) N.guests = []; crew = null; return; }
    if (N.guests?.length && N.guests !== crew) return; // someone else's visitors are on stage
    const h = N.simH ?? g.hour ?? 14;
    if (!crew || crew.h !== floor(h) || hypot(s - crew.at[0], a - crew.at[2]) > 7 || abs(u - crew.at[1]) > 1.2) {
      const near = q => abs(q[1] - u) < 1.9 && hypot(q[0] - s, q[2] - a), C = [];
      seats().forEach((q, i) => { const d = q.h < taken(q.k, h) && near(q); if (d && d < 38) C.push([d, 's' + i, q, 1]); }); posts().forEach((q, i) => { const d = near(q); if (d && d < 38) C.push([d - 20, 'c' + i, q, 0]); });
      C.sort((p, q) => p[0] - q[0]); const list = C.slice(0, 26), old = new Map((crew || []).map(q => [q.id, q]));
      crew = list.map(([, id, q, sits]) => old.get('cruise/' + id) || { id: 'cruise/' + id, seatHeight: 0.46, mode: sits ? 'sit' : 'stand', duty: !sits, place: q, y: -1e4 }); crew.seats = list.filter(q => q[3]).map(q => q[2]); crew.h = floor(h); crew.at = [s, u, a]; if (spotsAt) spotsAt.old = true;
    }
    const S = solidsOf(), P = g.st.pos; for (const q of crew) { S.place(body, q.place, V); q.x = V.x; q.z = V.z; q.yaw = yawOf(q.place[3]); q.y = seat && hypot(V.x - P.x, V.z - P.z) < 0.5 ? -1e4 : V.y; }
    N.guests = crew;
  }

  // ── where it lies ──
  function afloat() { // 1 sea under the whole hull, 0 the terrain is not there yet, -1 land
    const g = G(), S = g?.streamer; if (!S?.hasTerrainAt || !g.coverAt) return 0; const fx = sin(at.yaw), fz = cos(at.yaw);
    for (const a of [0, 60, -60, 120, -120, 172, -172]) for (const s of [0, HB, -HB]) { const x = at.x + fx * a + fz * s, z = at.z + fz * a - fx * s; if (!S.hasTerrainAt(x, z)) return 0; if (g.coverAt(x, z) !== 3) return -1; }
    return 1;
  }
  const ask = what => { if (asked[what]) return; asked[what] = true; fetchModel(what).then(D => { if (dead) return; if (what === 'far') far = D; else if (what === 'fine') fine = D; else { ship = D; drop('arm'); drop('capsule'); } }).catch(e => console.warn('[cruise]', what, e)); };
  const local = P => { const dx = P.x - at.x, dz = P.z - at.z, x = sin(at.yaw), z = cos(at.yaw); return [dx * z - dz * x, P.y + wear().sunk('cruise'), dx * x + dz * z]; };
  const clear = () => { const S = solidsOf(); for (const b of [body, cap]) if (b) S?.remove(b); body = cap = open = null; spotsAt = null; people(false); shut(); if (ride) ride = null; };

  const api = {
    spec: { length: L, halfBeam: HB, halfWings: WING, draught: DRAUGHT, doors: DOORS, floors: FLOORS }, root,
    /** put the ship at (x, z), bow towards (sin yaw, cos yaw) */
    pose(x, z, yaw) { if (!wear().pace('cruise')) return; /* a sinking ship stays where it was hit (vehicle-wear.js) */ at.x = x; at.z = z; at.yaw = yaw; own = false; hidden = false; },
    /** out of the world until the next pose or home */
    hide() { hidden = true; }, home() { at = { ...BERTH }; own = true; hidden = false; sea = 0; },
    get at() { return at; }, get shown() { return root.visible; }, get ready() { return !!ship; }, get body() { return body; }, get ride() { return ride; }, local, go, board, lift,
    /** is the player on deck or inside? */
    get aboard() { const st = G()?.st; if (!body?.on || st?.mode !== 'walk') return false; return !!ride || solidsOf().topOf(body, st.pos.x, st.pos.z, st.pos.y + 0.3) > st.pos.y - 2.5; },
    update(dt, P, tod) {
      if (!P) return; const D = hypot(P.x - at.x, P.z - at.z);
      if (own && !hidden) { tSea -= dt; if (tSea <= 0 && D < SEE) { tSea = 1.5; const v = afloat(); if (v) sea = v; } }
      const show = !hidden && D < SEE && (!own || sea > 0);
      if (!show) { if (root.visible) { root.visible = false; clear(); for (const k in M) drop(k); } return; }
      ask('far'); const [s, u, a] = local(P), d = hypot(max(0, abs(s) - HB), max(0, abs(a) - L / 2), max(0, u - 62)); if (d < NEAR + 300) ask('ship'); if (ship && d < DETAIL + 200 && fineOn(scene)) ask('fine');
      if (!far && !ship) return; root.visible = true; mat.userData.lit.value = litAt(tod) * 0.85;
      const S = solidsOf(); const sunk = wear().sunk('cruise'); root.position.set(at.x, 0 - sunk, at.z); root.rotation.y = at.yaw; draw(d, s, u, a);
      const c = swing(dt);
      if (!S) return; const fx = sin(at.yaw), fz = cos(at.yaw), close = d < BESIDE;
      solid(S, close, u, a); S.move(body, at.x, 0 - sunk, at.z, fx, fz);
      if (close || ride) { if (!cap) { cap = S.add(CAPSULE); cap.cruise = 'capsule'; } S.place(body, c, V); S.move(cap, V.x, V.y, V.z, fx, fz); } else if (cap) { S.remove(cap); cap = null; }
      const on = close && ship && api.aboard; if (close && ship) spots(s, u, a); people(on && !ride, s, u, a);
      if (panel && (!on || hypot(s - panel.side * 3.4, a - panel.core) > 3)) shut();
    },
    dispose() { dead = true; clear(); for (const k in M) drop(k); scene.remove(root); mat.dispose(); pane.dispose(); screen.dispose(); if (G()?.cruise === api) delete G().cruise; },
  };
  if (G()) G().cruise = api;
  return api;
}
