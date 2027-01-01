// A roof terrace beside Sinheung Market: wooden deck, low tables, strings of bulbs, the city to the south-west and the tower on Namsan behind.
//   One sits down in the last sun and the lamps of the city come on. The terrace, its name and prices are invented; roofs like it are common here.
//   It stands on a flat roof that the city already has.
import { shapes } from './shapes.js';
import { C, OW, OH, uvOf, nightOf } from './haebangchon-art.js';
const { hypot, sin, cos, atan2, PI, min, max, abs } = Math, uv = uvOf(OW, OH);
const Q = [[630.6, 2323.8], [625, 2320.3], [635.7, 2308.9], [641.7, 2313.9]]; // the roof: south, west, north, east corner
const M0 = [(Q[0][0] + Q[1][0]) / 2, (Q[0][1] + Q[1][1]) / 2], M1 = [(Q[2][0] + Q[3][0]) / 2, (Q[2][1] + Q[3][1]) / 2], L = hypot(M1[0] - M0[0], M1[1] - M0[1]), F = [(M0[0] - M1[0]) / L, (M0[1] - M1[1]) / L]; // F looks out south-west
const YAW = atan2(F[0], F[1]), CEN = [M0[0] - F[0] * 8.1, M0[1] - F[1] * 8.1];
const W = (x, z) => [CEN[0] + F[0] * z + F[1] * x, CEN[1] + F[1] * z - F[0] * x]; // z towards the view

export function buildRoof(K, mats) {
  const T = K.THREE, g = K.g, coll = K.coll(), S = shapes(T); let y = -Infinity; for (const [a, b] of [[0, 0], [1, 1], [-1, 1], [1, -2], [-1, -2]]) { const h = coll.roofAt(...W(a, b), 1e4); if (Number.isFinite(h)) y = y === -Infinity ? h : min(y, h); } if (!Number.isFinite(y)) y = 100.3;
  S.move(CEN[0], 0, CEN[1], YAW); const D = y + .14, wood = '#fff';
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) S.quad([-2.6 + i * 1.04, D, -2.2 + j * 1.04], [-2.6 + i * 1.04, D, -2.2 + (j + 1) * 1.04], [-2.6 + (i + 1) * 1.04, D, -2.2 + (j + 1) * 1.04], [-2.6 + (i + 1) * 1.04, D, -2.2 + j * 1.04], wood, uv(C.deck));
  for (const [x, z, w, d] of [[0, 2.98, 5.2, .04], [0, -2.18, 5.2, .04], [2.6, .4, .04, 5.2], [-2.6, .4, .04, 5.2]]) S.box(x, y, z, w, .14, d, '#6a5138');
  // railing with a shelf to put a cup on
  for (const x of [-2.55, -1.28, 0, 1.28, 2.55]) S.box(x, D, 2.93, .05, .98, .05, '#33373a'); S.box(0, D + .98, 2.86, 5.2, .04, .26, '#857462'); for (const h of [.2, .45, .7]) S.bar([-2.55, D + h, 2.93], [2.55, D + h, 2.93], .008, '#8d9296', 4);
  const bench = z => { S.box(-1.15, D + .36, z, 1.7, .06, .5, '#857462').box(1.25, D + .36, z, 1.7, .06, .5, '#857462'); for (const x of [-1.85, -.45, .55, 1.95]) S.box(x, D, z, .07, .36, .42, '#4a3a2a'); for (const [x, c] of [[-1.5, '#8b5148'], [-.8, '#54707a'], [.9, '#b08d52'], [1.6, '#8b5148']]) S.box(x, D + .42, z, .46, .06, .44, c, .05); S.box(-1.15, D + .62, z - .27, 1.7, .22, .035, '#857462').box(1.25, D + .62, z - .27, 1.7, .22, .035, '#857462'); for (const x of [-1.9, -.4, .5, 2.0]) S.box(x, D + .36, z - .27, .05, .5, .04, '#4a3a2a'); };
  bench(1.35);
  const table = (x, z) => { S.tube(x, D + .44, z, .27, .27, .03, '#857462', 14).tube(x, D, z, .025, .025, .44, '#33373a', 6).tube(x, D, z, .17, .15, .025, '#33373a', 10); S.tube(x + .08, D + .47, z - .05, .032, .04, .085, '#e6dfd0', 8).tube(x - .1, D + .47, z + .06, .045, .045, .07, '#4a3a2a', 8).tube(x - .1, D + .53, z + .06, .03, .03, .035, '#fff', 6); const G = new T.SphereGeometry(.03, 6, 4); S.geo(G, '#fff', new T.Matrix4().makeTranslation(x - .1, D + .57, z + .06), uv(C.warm)); G.dispose(); };
  table(-1.15, 2.05); table(1.25, 2.05); table(-1.6, -1.1);
  for (const [x, z] of [[-2.15, -1.1], [-1.05, -1.1]]) S.tube(x, D + .4, z, .17, .17, .05, '#8b5148', 12).tube(x, D, z, .13, .02, .4, '#33373a', 8);
  // small bar at the back
  S.box(1.35, D, -1.75, 2.0, 1.02, .45, '#66584a').box(1.35, D + 1.02, -1.72, 2.2, .05, .62, '#8c7a66'); for (const x of [.3, 2.4]) for (const z of [-2.05, -1.45]) S.box(x, D, z, .06, 2.25, .06, '#4a3a2a'); S.quad([.1, D + 2.42, -2.25], [.1, D + 2.18, -1.15], [2.6, D + 2.18, -1.15], [2.6, D + 2.42, -2.25], '#5d6a6e').quad([.1, D + 2.4, -2.25], [2.6, D + 2.4, -2.25], [2.6, D + 2.16, -1.15], [.1, D + 2.16, -1.15], '#c9b9a0');
  S.box(1.35, D + 1.86, -1.2, 2.1, .36, .05, '#2b2622').face(1.35, D + 1.88, -1.17, 2.0, .32, 0, uv(C.roof)); S.face(.75, D + .16, -1.515, .5, .8, 0, uv(C.menu)); for (let i = 0; i < 6; i++) S.tube(1.5 + i * .13, D + 1.07, -1.85, .034, .02 + i % 2 * .015, .24, ['#3f5a48', '#6a4030', '#a08850'][i % 3], 7);
  S.quad([.25, D + 2.13, -1.24], [2.45, D + 2.13, -1.24], [2.45, D + 2.13, -1.19], [.25, D + 2.13, -1.19], '#fff', uv(C.warm)).quad([.36, D + 1.0, -1.518], [2.34, D + 1.0, -1.518], [2.34, D + 1.02, -1.518], [.36, D + 1.02, -1.518], '#fff', uv(C.warm)); for (let i = 0; i < 6; i++) S.box(1.35, D + .14 + i * .15, -1.985, 2.02, .11, .02, i % 2 ? '#7a6550' : '#6d5a48');
  // poles and bulbs
  const P = [[-2.55, -2.1], [2.55, -2.1], [2.55, 2.9], [-2.55, 2.9]]; for (const [x, z] of P) S.tube(x, D, z, .028, .022, 2.75, '#33373a', 7);
  const b0 = uv(C.warm), str = (a, b) => { let p = null; for (let i = 0; i <= 8; i++) { const t = i / 8, q = [a[0] + (b[0] - a[0]) * t, D + 2.72 - 1.3 * t * (1 - t), a[1] + (b[1] - a[1]) * t]; if (p) S.bar(p, q, .006, '#22211f', 3); if (i && i < 8) { const G = new T.SphereGeometry(.038, 6, 4); S.geo(G, '#fff', new T.Matrix4().makeTranslation(q[0], q[1] - .06, q[2]), b0); G.dispose(); } p = q; } };
  for (let i = 0; i < 4; i++) str(P[i], P[(i + 1) % 4]); str(P[0], P[2]);
  for (const [x, z, k] of [[-2.3, .2, C.leaf], [2.3, .1, C.leaf], [-2.3, -.45, C.dry], [2.32, 2.55, C.kale], [-2.32, 2.55, C.leaf]]) { S.tube(x, D, z, .13, .17, .28, '#7a7468', 9); for (let i = 0; i < 3; i++) for (const u of [0, PI]) S.face(x, D + .24, z, .56, .58, i * 1.05 + u, uv(k)); }

  // ---- the door in the street: the first side of the house with free ground before it
  let door = null; for (const [i, j] of [[3, 0], [2, 3], [0, 1], [1, 2]]) for (const t of [.5, .3, .7, .15, .85]) { if (door) break; const a = Q[i], b = Q[j], dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz), n = [dz / l, -dx / l], s = (a[0] + dx * t - 634) * n[0] + (a[1] + dz * t - 2316) * n[1] > 0 ? 1 : -1, x = a[0] + dx * t, z = a[1] + dz * t, o = d => ({ x: x + n[0] * s * d, z: z + n[1] * s * d }); if (![.55, 1, 1.5].some(d => coll.hits(o(d), .3)) && coll.kindAt(o(1).x, o(1).z, true) !== 1) door = { ...o(.95), wx: x, wz: z, yaw: atan2(n[0] * s, n[1] * s) }; }
  door ||= { x: 643, z: 2322, wx: 642, wz: 2322, yaw: PI / 2 }; door.y = K.ground(door.x, door.z);
  S.move(door.wx + sin(door.yaw) * .06, door.y, door.wz + cos(door.yaw) * .06, door.yaw).box(0, 0, 0, 1.02, 2.12, .08, '#3a3f3c').box(0, .02, .03, .86, 2.02, .05, '#4b4f4b').tube(.33, 1.0, .08, .02, .02, .16, '#b9a878', 6).box(0, 2.2, .1, 1.5, .3, .1, '#2b2622').face(0, 2.215, .155, 1.44, .26, 0, uv(C.roof)); S.box(.95, 0, .3, .5, .02, .4, '#3a332c').box(.95, .02, .26, .5, .86, .03, '#3a332c').face(.95, .05, .28, .46, .78, 0, uv(C.menuLit));
  const mesh = S.mesh(mats.still, 'place-haebangchon-roof-levels'); mesh.userData.place = 'haebangchon'; K.add(mesh);

  // ---- up, down and the sunset
  const st = g.st, up = W(-.2, -1.9), seat = [[-1.5, 1.35], [.9, 1.35]].map(([a, b]) => { const [x, z] = W(a, b); return { x, y: D, z, yaw: YAW }; }), on = () => st.pos.y > y - .6 && hypot(st.pos.x - CEN[0], st.pos.z - CEN[1]) < 11;
  const veil = async f => { let v = document.getElementById('pl-fade'); if (!v) { v = document.createElement('div'); v.id = 'pl-fade'; v.style.cssText = 'position:fixed;inset:0;background:#0b0d12;opacity:0;pointer-events:none;transition:opacity .35s;z-index:38'; document.body.append(v); } v.style.opacity = 1; await new Promise(r => setTimeout(r, 380)); if (!K.closed) f(); v.style.opacity = 0; };
  const R = K.g.streamer.collider; const deck = K.solid([box(-2.6, 2.6, -2.2, 3, y, D, { walkableRoof: true }), box(-2.6, 2.6, 2.86, 2.98, y, D + 1.1), box(.3, 2.4, -2.05, -1.45, y, D + 1.1), box(-2, 2.1, 1.1, 1.6, y, D + .9)]);
  function box(x0, x1, z0, z1, low, top, o) { const p = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(q => W(...q)), X = p.map(q => q[0]), Z = p.map(q => q[1]); return { pts: p.flat(), x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), low, top, ...o }; }
  const env = g.env; let sit = null, t = 0, pin = null, guests = null;
  const free = () => { if (pin != null) { env.pinTod(pin); pin = null; } }, clearG = () => { if (guests) crowd(R, guests, false); guests = null; };
  // one list of the crowd for everything that stands people into a street (markets/merchants.js). Without that file: only while nobody else holds it
  let crowd = (c, list, on) => { if (on) { if (!c.outdoorVisitors) c.outdoorVisitors = list; } else if (c.outdoorVisitors === list) delete c.outdoorVisitors; }; import('../markets/merchants.js').then(m => { if (!guests) crowd = m.join; }).catch(() => {});
  function sitDown(q) {
    t = 0; const day = nightOf(K) < .35, far = st.camDist; st.camDist = 2.7; sit = K.hold(q, { seat: .42, doing: 'hands_lap', focusY: 1.2, onStop: () => { sit = null; if (!st.seat) st.camDist = far; free(); } }); st.camYaw = YAW + PI + (q === seat[0] ? .3 : -.12); st.camPitch = .12;
    if (day && env.pinTod) { pin = env.pinnedTod || ''; env.pinTod('sunset'); K.toast('해가 기울어요. 잠깐 앉아 있어 봐요'); } else K.toast('도시 불빛이 발아래 깔렸어요');
  }
  const goUp = { x: door.x, z: door.z, r: 1.8, icon: '🌇', label: '옥상 달빛 루프탑 올라가기', ok: () => !on(), run: () => { K.cue('door_open', .4); return veil(() => { st.pos.set(up[0], D + .05, up[1]); st.vy = 0; st.yaw = YAW; st.camYaw = YAW + PI; st.camPitch = .12; }); } };
  const goDown = { x: up[0], z: up[1], r: 1.1, icon: '🚪', label: '골목으로 내려가기', ok: () => on() && !sit, run: () => veil(() => { st.pos.set(door.x + sin(door.yaw) * .3, door.y, door.z + cos(door.yaw) * .3); st.vy = 0; st.yaw = door.yaw; st.camYaw = door.yaw + PI; }) };
  const sits = seat.map(q => ({ x: q.x, z: q.z, r: 1.5, icon: '🪑', label: '노을 보며 앉기', ok: () => on() && !sit, run: () => sitDown(q) }));
  const order = { ...(([x, z]) => ({ x, z }))(W(1.35, -1.1)), r: 1.3, icon: '☕', label: '유자차 주문하기 (6,000원)', ok: () => on() && !sit, run: async () => { if (await K.pay(6000)) { K.cue('card_pay', .3); g.hands?.react?.('sip', { seconds: 5 }); K.toast('따뜻한 유자차예요. 손이 녹아요'); K.reward('roof-tea', 20, { fx: 'eat', icon: '🍵' }); } } };
  return {
    mesh, y, door, up, on, seat, W,
    prompts(out) { K.prompt(out, goUp); if (on()) { K.prompt(out, goDown); for (const s of sits) K.prompt(out, s); K.prompt(out, order); } },
    tick(dt) {
      const d = hypot(st.pos.x - CEN[0], st.pos.z - CEN[1]); mesh.visible = d < 145;
      if (on() && !guests) { guests = [[-2.15, -1.1, PI / 2, '여자', 27], [-1.05, -1.1, -PI / 2, '남자', 31]].map(([a, b, r, sex, age], i) => { const [x, z] = W(a, b); return { id: 'hbc-roof-' + i, uid: 'hbc-roof-' + i, age, sex, x, y: D, z, yaw: YAW + r, mode: 'sit', seatHeight: .45, p: .3 + i * .3 }; }); crowd(R, guests, true); } else if (guests && !on()) clearG();
      if (sit) { const o = t; t += dt; if (pin != null && o < 20 && t >= 20) { env.pinTod('night'); K.toast('하나둘 불이 켜져요'); } if (o < 27 && t >= 27 || pin == null && o < 12 && t >= 12) K.reward('sunset', 40, { fx: 'reststop', icon: '🌃' }); }
    },
    dispose() { sit?.stop(); free(); clearG(); },
  };
}
