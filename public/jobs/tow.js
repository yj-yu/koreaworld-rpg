// 견인차 기사 근무(번들 밖, jobs/duty.js가 부른다): 길에서 멈춘 차에 가서 배터리를 살리고, 타이어를 갈고, 못 움직이는 차는 걸어 끌고 간다.
// 멈춘 차는 길거리 교통의 차 한 대다: 비상등을 켜고 그 자리에 선다(ag.em, ag.hz). 끌기 시작하면 같은 모습의 따로 그리는 차로 바뀐다(traffic-ext/tow-kit.js).
// 견인차도 거리의 견인차와 같은 모습이다. 팔과 쇠줄, 뒤 축이 따라오는 움직임은 사고 현장의 견인차(traffic-ext/wrecks.js)와 같은 계산을 쓴다.
// 추정과 단순화: 신고의 갈래와 비율, 보수(pay.js), 일하는 시간(실제로는 10 ~ 30분). 읍면에서는 정비소 간판 근처 도로를 먼저 찾고, 없으면 주유소에 딸린 경정비소나 1 km쯤 떨어진 길가로 친다.
//   차가 고장 나기를 기다리지 않고, 신고가 들어온 때에 달리던 차 한 대가 선다. 함께하기에서 멈춘 차는 저마다의 화면에서 따로 정해진다.
import { createCrew } from '../traffic-ext/emergency-crew.js';
import { citizenWear } from '../npc/citizen-double.js';
import { openTruck, openWreck, createProps, BAR, TOP, REEL } from '../traffic-ext/tow-kit.js';
import { extension, canPull, axles, followAxle } from '../traffic-ext/tow-link.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { card } from '../life/carried.js';
import { hold } from './hold.js';
import { works } from './wear.js';
import { choose } from './roles.js';
import { worth, SEC } from './pay.js';
import { garageRequest } from './tow-garage.js';

const { sin, cos, atan2, hypot, min, max, abs, PI, asin, floor } = Math, G = () => globalThis.__game;
export const RULE = {
  kinds: [['tow', 45], ['battery', 28], ['flat', 27]],
  far: [90, 520],                                   // 신고할 차를 고르는 거리(m)
  reach: 2.6, skew: .62,                            // 고리가 차 끝에 닿는 거리(m), 비스듬해도 되는 각(rad)
  top: 19, shop: 30,                                // 끌 때 가장 빠른 속도(m/s, 추정), 정비소에 닿은 것으로 보는 거리(m)
};
const NAMES = {
  tow: ['고장 난 차 견인 요청', '시동이 꺼진 차를 정비소로 옮겨 주세요'], battery: ['배터리 방전 신고', '시동이 걸리지 않는 차가 있습니다'], flat: ['타이어 펑크 신고', '바퀴에 바람이 빠진 차가 있습니다'],
};
const ORDINARY = new Set(['sedan', 'hatch', 'sedan_l', 'suv', 'suv_mid', 'kcar_box', 'ev']);
const ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
export function towStation(game, x, z) {
  const local = game?.fuelStations?.nearest?.(x, z, 250, 3500);
  const osm = game?.fuelStationsOsm?.nearest?.(x, z, 250, 3500);
  return [local, osm].filter(q => q && q.d > 250 && q.d < 3500).sort((a, b) => a.d - b.d)[0];
}

/** 차의 어느 끝을 걸까: 1 앞, -1 뒤. hook 고리의 자리. 견인차와 차가 비스듬한 만큼(rad)도 돌려준다 */
export function gripOf(hook, truckYaw, w) {
  const end = n => [w.x + sin(w.yaw) * n * w.len / 2, w.z + cos(w.yaw) * n * w.len / 2], d = n => hypot(end(n)[0] - hook[0], end(n)[1] - hook[1]), nose = d(1) <= d(-1) ? 1 : -1;
  return { nose, d: d(nose), at: end(nose), skew: abs(asin(max(-1, min(1, sin(truckYaw - w.yaw))))) };
}

export function create(c, D) {
  const { THREE, scene, st, agents } = c, crew = createCrew(c), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), me = D.me, dist = (x, z) => hypot(me().x - x, me().z - z);
  let J = null, clock = 0, asked = '', rig = null, props = null, left = [];

  // ---- 내 견인차: 거리의 견인차와 같은 모습을 겹쳐 그린다 ----
  const R = { x: 0, y: 0, z: 0, yaw: 0 }, mine = () => G()?.fleet?.currentId === 'truck_1t' && !st.car.wrecked;
  const place = (side, ahead) => [R.x + sin(R.yaw) * ahead + cos(R.yaw) * side, R.z + cos(R.yaw) * ahead - sin(R.yaw) * side]; // 앞 +, 왼쪽 +
  const turned = new THREE.Matrix4().makeRotationY(PI), M = new THREE.Matrix4();
  const child = () => G()?.fleet?.root?.children.find(o => o.userData?.fleetId || o.userData?.ph);
  function truck(dt) {
    const C = st.car, F = G()?.fleet; Object.assign(R, { x: C.pos.x, y: C.pos.y, z: C.pos.z, yaw: C.yaw + PI });
    if (!mine() || !F?.root) { if (rig) { rig.t.dispose(); rig = null; const q = child(); if (q) q.visible = true; } return; }
    if (!rig) {
      const a = agents.find(q => q.kind === 'tow' && q.im?.sigA); if (!a) return;
      const im = Object.create(a.im, { sigA: { value: { [a.slot]: 0 } } }); rig = { t: openTruck(THREE, scene, { im, slot: a.slot, motion: new Float64Array(14) }, () => {}), im, slot: a.slot, wp: 0, wR: a.im.wR || .52 }; rig.t.o.name = 'my-tow-truck';
    }
    const out = !G()?.cj?.fp, q = child(); if (q) q.visible = !out; rig.t.o.visible = out; // 운전석 시점에서는 안쪽이 있는 원래 모형을 본다
    rig.wp = ((rig.wp + (C.speed || 0) * dt / (6.283 * rig.wR)) % 1 + 1) % 1;
    const blink = clock * 1.5 % 1 < .5, sig = J?.at ? blink ? 3 : 0 : 0, brake = st.mode === 'drive' && C.speed > .5 && C.braking ? 4 : 0;
    rig.im.sigA[rig.slot] = sig + brake + (floor(rig.wp * 64) + (Math.round(max(-.5, min(.5, C.steer || 0)) * 30) + 16) / 32) / 64;
    rig.t.step(); F.root.updateWorldMatrix(true, false); rig.t.o.matrix.copy(M.copy(F.root.matrixWorld).multiply(turned)); rig.t.o.matrixWorldNeedsUpdate = true;
  }
  const reel = () => { const [x, z] = place(REEL[0], REEL[2]); return [x, R.y + REEL[1], z]; };

  // ---- 신고 ----
  function stalled(x, z) {
    let best = null, bd = Infinity; const p = me();
    for (const a of agents) {
      if (!ORDINARY.has(a.kind) || !a.active || !a.edge || a.off || a.em || a.home || a.sr || a.skid || a.condition === 0 || a.hl || a.vacant || a.towed || a.im?.riderSlots || a === G()?.traffic?.riding?.agent) continue;
      const m = a.motion, near = hypot(m[4] - p.x, m[6] - p.z); if (near < RULE.far[0] || near > RULE.far[1] || a.edge.ys || a.edge.cf || a.lane !== c.laneCount(a.edge) - 1 || m[0] < 18 || a.edge.L - m[0] < 25) continue; // 길가 차로, 교차로에서 떨어진 곳
      const d = hypot(m[4] - x, m[6] - z); if (d < bd) { bd = d; best = a; }
    }
    return best;
  }
  function offer(k) { const kind = choose(RULE.kinds, k.roll()), ag = stalled(k.x, k.z); return ag && { kind, ag, spawn: ag.spawnN, title: NAMES[kind][0], line: NAMES[kind][1], x: ag.motion[4], z: ag.motion[6] }; }

  // ---- 이야기 도구 ----
  const show = (j, line, x = j.x, z = j.z) => { const k = line + (x | 0) + (z | 0); if (j.told === k) return; j.told = k; D.show({ name: j.name || NAMES[j.kind][0], line, x, z, acts: [['drop', '포기', () => { quit(); D.lost('다른 기사에게 넘겼습니다'); }]] }); };
  const ask = (key, o) => { if (asked === key) return; asked = key; o ? card.show(o) : card.hide(); };
  const until = function* (j, f, s = 1e9) { for (let t = 0; t < s; t += j.dt) { if (f()) return true; yield; } return false; };
  const alive = j => j.body || j.ag.active && j.ag.spawnN === j.spawn && j.ag.em === j.tok;
  /** 걸어서 (x, z) 곁에 가 단추를 누른다. at()이 자리를 새로 알려 준다. ok(): 계속할 수 있나 */
  function* press(j, line, at, title, button, ok = () => true) {
    let hit = false; for (;;) {
      if (!alive(j) || !ok()) { ask('', null); return false; } const [x, z] = at(), can = st.mode === 'walk' && !st.seat && dist(x, z) < 1.5; show(j, st.mode === 'drive' ? '차에서 내리세요' : line, x, z); D.move(x, z);
      ask(can ? button : '', can ? { title, button, onPress: () => { hit = true; } } : null); if (can && hit) { ask('', null); return true; } hit = false; yield;
    }
  }
  /** 그 자리에서 sec초 일한다. fn(0 ~ 1) */
  function* work(j, face, doing, sec, fn, sound) {
    const S = j.seat = hold(st, () => clock, face); S.do(doing, doing === 'tend' ? { p: [0, .36, .52] } : undefined); let ok = true;
    for (let t = 0; t < sec; t += j.dt) { if (st.seat !== S.seat) { ok = false; break; } fn?.(t / sec); if (sound) globalThis.__koopSfx?.hold?.(sound, .3, face.x, face.z, { ref: 9, far: 110 }); yield; }
    fn?.(1); S.free(); j.seat = null; return ok;
  }

  // ---- 고장 난 차 ----
  const pose = j => { const m = j.ag.motion; return { radius: j.ag.im.wR, x: m[4], y: m[5], z: m[6], yaw: m[9], len: j.ag.len, wid: j.ag.wid, base: j.ag.im.wB || j.ag.len * .58 }; };
  function* tale(j) {
    const { ag } = j; if (!ag.active || ag.spawnN !== j.spawn) return D.lost('운전자가 스스로 시동을 걸고 떠났습니다');
    j.tok = ag.em = { flee: true, state: 'there' }; ag.quiet = true; ag.sig = 3; ag.hz = j; ag.hl = null; if (ag.motion[2] > 0) ag.motion[2] = .01;
    yield* until(j, () => !alive(j) || ag.motion[1] < .1 && !ag.skid, 12); if (!alive(j)) return D.lost('운전자가 스스로 시동을 걸고 떠났습니다');
    const m = ag.motion; m[1] = 0; m[2] = 1e6; j.w = pose(j); j.x = m[4]; j.z = m[6]; D.here(); show(j, NAMES[j.kind][1]);
    if (!(yield* until(j, () => dist(j.x, j.z) < 70 || !alive(j))) || !alive(j)) return D.lost('운전자가 스스로 시동을 걸고 떠났습니다');
    // 운전자는 길가 쪽에 나와 기다린다
    const s = -(j.w.wid / 2 + 1.1), at = [m[4] + m[7] * .2 + m[8] * s, m[6] + m[8] * .2 - m[7] * s], id = `stalled-${ag.model}-${ag.slot}-${ag.edge?.id}`;
    ag.vacant = j; const who = j.who = crew.add({ id, dress: citizenWear(id), x: at[0], z: at[1], y: c.surf(at[0], at[1], m[5] + .5), yaw: m[9] - PI / 2, color: 0x4a5568 }); who.mortal = 'driver'; j.at = true;
    j.shell = openWreck(THREE, scene, ag); j.shell.o.name = 'stalled-car'; j.shell.pose(m[4], m[5], m[6], m[9], m[10] || 0); c.veil(ag, true); // 운전석이 빈 같은 차
    return yield* j.kind === 'tow' ? hook(j) : fix(j);
  }
  const talk = (j, s) => { const w = j.who; if (!w?.ready || w.down) return; w.face([st.pos.x, st.pos.z]); w.act(s); };
  // 배터리와 타이어: 그 자리에서 고쳐 보낸다
  function* fix(j) {
    const { ag, w } = j, side = -1, flat = j.kind === 'flat', near = () => mine() && hypot(R.x - w.x, R.z - w.z) < 28;
    const at = flat ? [w.x - sin(w.yaw) * w.base / 2 + cos(w.yaw) * side * (w.wid / 2 + .55), w.z - cos(w.yaw) * w.base / 2 - sin(w.yaw) * side * (w.wid / 2 + .55)] : [w.x + sin(w.yaw) * (w.len / 2 + .5), w.z + cos(w.yaw) * (w.len / 2 + .5)];
    const wheel = flat ? { x: w.x - sin(w.yaw) * w.base / 2, z: w.z - cos(w.yaw) * w.base / 2 } : w;
    if (!near()) { show(j, '견인차를 차 가까이에 세우세요'); yield* until(j, () => near() || !alive(j)); }
    const steps = flat ? [['펑크 난 바퀴 곁으로 가세요', '바퀴 너트를 풀고 차를 들어 올립니다', '바퀴 풀기', 'tend', 4], ['펑크 난 바퀴 곁으로 가세요', '예비 타이어로 바꿔 끼웁니다', '타이어 갈기', 'tend', 4]]
      : [['보닛 앞으로 가세요', '점프 케이블을 배터리에 잇습니다', '케이블 잇기', 'valve', 3], ['보닛 앞으로 가세요', '운전자에게 시동을 걸어 보라고 합니다', '시동 걸어 보기', 'pick_up', 2.5]];
    for (const [line, title, button, doing, sec] of steps) { talk(j, 'listen'); if (!(yield* press(j, line, () => at, title, button))) return D.lost('운전자가 스스로 시동을 걸고 떠났습니다'); yield* work(j, wheel, doing, sec, null, flat ? 'winch' : null); }
    globalThis.__koopSfx?.cue?.('chain', .3, w.x, w.z); const q = j.who; q.act(null); q.face([st.pos.x, st.pos.z]); q.n?.d?.acts?.start?.('bow', { side: 'R' }); yield* until(j, () => false, 1.6);
    q.go(w.x + cos(w.yaw) * (w.wid / 2 + .5), w.z - sin(w.yaw) * (w.wid / 2 + .5), { speed: 1.6, near: .5 }); yield* until(j, () => q.at, 9);
    const kind = j.kind; quit(); D.done({ base: worth('tow', SEC[kind]()), xp: 180, text: flat ? '🛞 타이어를 갈아 끼웠습니다' : '🔋 시동을 살렸습니다' });
  }

  // ---- 걸어서 끌고 가기 ----
  function* hook(j) {
    const { ag, w } = j, reach = extension(w), bar = () => place(0, BAR - out);
    let g = null, out = reach;
    props ||= createProps(THREE, scene, mat, 0); props.at(w.x, w.y, w.z);
    function ready() {
      if (!mine() || !rig) return false;
      const room = (R.x - w.x) * sin(R.yaw) + (R.z - w.z) * cos(R.yaw) + BAR - w.base / 2;
      out = j.out = min(reach, max(reach - .12, room));
      const h = bar(); g = gripOf(h, R.yaw, w);
      g.aligned = canPull(...h, R.yaw, w, g.nose) && g.skew < RULE.skew;
      return g.aligned && g.d < RULE.reach && abs(st.car.speed || 0) < .4;
    }
    for (;;) {
      ask('', null);
      while (!ready()) {
        if (!alive(j)) return D.lost('운전자가 스스로 시동을 걸고 떠났습니다');
        talk(j, 'listen');
        show(j, !mine() ? '견인차를 몰고 오세요' : rig && g?.aligned && g.d < 14
          ? `견인차 뒤쪽 받침을 차에 맞추세요 (${max(0, g.d - RULE.reach + .4).toFixed(0)}m)`
          : '고장 차량 앞에 견인차의 뒤쪽 받침을 맞추세요');
        yield;
      }
      const panel = () => [1.72, -1.72].map(s => place(s, -2.5)).sort((a, b) => dist(...a) - dist(...b))[0], still = () => ready();
      if (!(yield* press(j, '견인차 뒤쪽 옆의 조작대로 가세요', panel, '견인차 조작대', '팔 내리기', still))) { if (alive(j)) continue; return D.lost('운전자가 스스로 시동을 걸고 떠났습니다'); }
      yield* work(j, R, 'valve', 2.4, k => rig?.t.set(ease(k), out * ease(k)), 'winch'); if (!ready()) { rig?.t.set(0, 0); continue; }
      j.wire = () => [st.pos.x + sin(st.yaw) * .35, st.pos.y + .85, st.pos.z + cos(st.yaw) * .35]; const nose = j.nose = g.nose, tip = k => [w.x + sin(w.yaw) * nose * (w.len / 2 - .1) + cos(w.yaw) * k, w.z + cos(w.yaw) * nose * (w.len / 2 - .1) - sin(w.yaw) * k];
      const beside = () => [w.wid / 2 + .35, -w.wid / 2 - .35].map(k => tip(k)).sort((a, b) => dist(...a) - dist(...b))[0], end = () => { const [x, z] = tip(0); return { x, z }; };
      if (!(yield* press(j, '쇠줄을 끌고 차 끝으로 가세요', beside, '견인 고리', '쇠줄 걸기', still))) { j.wire = null; props.cable(null); rig?.t.set(0, 0); if (alive(j)) continue; return D.lost('운전자가 스스로 시동을 걸고 떠났습니다'); }
      yield* work(j, end(), 'pick_up', 1.7); globalThis.__koopSfx?.cue?.('chain', .5, w.x, w.z); j.wire = () => { const q = end(); return [q.x, w.y + .42 + (j.lift || 0), q.z]; };
      if (!(yield* press(j, '조작대로 돌아가 차를 올리세요', panel, '견인차 조작대', '당겨 올리기', still))) { j.wire = null; props.cable(null); rig?.t.set(0, 0); if (alive(j)) continue; return D.lost('운전자가 스스로 시동을 걸고 떠났습니다'); }
      break;
    }
    // Remember the pickup road before this agent is reused by traffic.
    j.garages = garageRequest(ag.edge);
    // 여기서부터 이 차는 내가 움직인다: 같은 모습의 차를 따로 그리고, 거리의 차는 다른 데서 다시 쓴다
    // Keep the hazard lights while rolling. Signal 24 would flag a
    // parked vehicle and instantly cover the body in accumulated snow.
    j.body = j.shell; ag.vacant = null; ag.em = null; ag.quiet = false; ag.hz = null; ag.sig = 0; ag.respawn = 3; ag.motion[2] = 0; j.veiled = ag;
    axles(j); j.who?.go(...place(-1.6, 1.6), { speed: 1.5, near: .5 });
    const from = [j.N.x, j.N.z]; yield* work(j, R, 'valve', 3.2, k => { const [x, z] = bar(); hang(j, mix(from[0], x, ease(k)), mix(from[1], z, ease(k)), 0); }, 'winch');
    yield* work(j, R, 'valve', 2.6, k => { rig?.t.set(1 - ease(k), out); j.lift = (TOP - .04) * ease(k); hang(j, ...bar(), j.lift); }, 'winch'); j.wire = null; props.cable(null); j.haul = true;
    if (j.who) { j.who.remove(); j.who = null; } // 차 주인은 견인차 조수석에 타고 간다
    const p = me(), shop = j.garages?.take(G(), R, c.banned) || garage(p.x, p.z);
    j.garages = null;
    if (!shop) { quit(true); return D.done({ base: worth('tow', SEC.tow(0)), xp: 200, text: '🛻 차를 옮겨 실었습니다' }); }
    j.name = '가까운 정비소'; j.x = shop.x; j.z = shop.z; j.route = hypot(shop.x - p.x, shop.z - p.z); let drop = false, still = 0;
    for (;;) {
      if (!mine()) { quit(true); return D.lost('견인차를 떠나 견인을 마치지 못했습니다'); }
      const there = dist(j.x, j.z) < RULE.shop && hypot(R.x - j.x, R.z - j.z) < RULE.shop, slow = abs(st.car.speed || 0) < .5; still = there && slow ? still + j.dt : 0;
      show(j, there ? '세우고 차를 내리세요' : st.mode === 'walk' ? '견인차에 타세요' : '정비소로 끌고 가세요'); ask(still > .3 ? 'drop' : '', still > .3 ? { title: '정비소에 도착했습니다', button: '차 내리기', onPress: () => { drop = true; } } : null);
      if (still > .3 && drop) break; drop = false; yield;
    }
    ask('', null); j.haul = false; for (let t = 0; t < 2.4; t += j.dt) { st.car.speed = 0; const k = ease(t / 2.4); rig?.t.set(k, out); j.lift = (TOP - .04) * (1 - k); hang(j, ...bar(), j.lift); globalThis.__koopSfx?.hold?.('winch', .3, R.x, R.z, { ref: 9, far: 110 }); yield; }
    hang(j, ...bar(), 0); const route = j.route; quit(true); rig?.t.set(0, 0); D.done({ base: worth('tow', SEC.tow(route)), xp: 260, route, text: '🛻 고장 난 차를 정비소에 맡겼습니다' });
  }
  // 도로로 연결된 정비소를 찾을 수 없으면 기존 주유소나 길가를 이용한다.
  function garage(x, z) {
    const near = towStation(G(), x, z), road = (a, b, r) => G()?.streamer?.nearestRoad?.(a, b, r);
    if (near) return road(near.x, near.z, 120) || near;
    let best = null; for (let i = 0; i < 24; i++) { const a = i * 2.4 + abs(x % 7), r = 1100 - i * 25, q = road(x + sin(a) * r, z + cos(a) * r, 90), k = q ? (q.w || 8) * (hypot(q.x - x, q.z - z) > 450 ? 1 : .3) : 0; if (k > (best?.k || 0)) best = { k, x: q.x, z: q.z }; }
    return best;
  }
  // 걸린 축을 (x, z)로 옮기고 lift m 든다. 다른 축은 땅에서 따라온다
  function hang(j, x, z, lift) {
    const { w, N, F } = j; if (hypot(x - N.x, z - N.z) > 30) { F.x = x - sin(R.yaw) * w.base; F.z = z - cos(R.yaw) * w.base; } // 순간이동
    followAxle(j, x, z, R.yaw);
    const g = (a, b) => { const y = c.surf(a, b, R.y + 1); return abs(y - R.y) < 3 ? y : R.y; }, yn = g(x, z) + lift, yf = g(F.x, F.z), pitch = asin(max(-.5, min(.5, (yn - yf) / w.base))) * j.nose; w.y = (yn + yf) / 2; j.body.pose(w.x, w.y, w.z, w.yaw, -pitch);
    if (lift > 0) rig?.t.lock(w, x, yn, z, w.yaw, pitch);
  }

  // ---- 끝 ----
  function quit(leave = false) {
    const j = J; if (!j) return; J = null; j.garages?.take(); ask('', null); j.seat?.free(); j.who?.remove(); props?.cable(null); rig?.t.unlock(); rig?.t.set(0, 0);
    if (j.veiled) c.veil(j.veiled, false); else if (j.shell && !j.body) { c.veil(j.ag, false); j.shell.dispose(); }
    if (j.body) { if (leave) { const s = solidsOf(c.coll), h = j.w.wid / 2, l = j.w.len / 2, solid = s?.add?.([{ low: .1, top: 1.4, pts: [[-h, -l], [h, -l], [h, l], [-h, l]] }]); if (solid) s.move(solid, j.w.x, j.w.y, j.w.z, sin(j.w.yaw), cos(j.w.yaw)); left.push({ body: j.body, w: j.w, t: 0, solid }); } else j.body.dispose(); }
    else if (j.ag.em === j.tok && j.tok) { const { ag } = j; ag.em = null; ag.quiet = false; ag.sig = 0; if (ag.hz === j) ag.hz = null; if (ag.vacant === j) ag.vacant = null; if (ag.motion[2] > 1e5) ag.motion[2] = 2; }
  }
  const clear = l => { l.body.dispose(); if (l.solid) solidsOf(c.coll)?.remove(l.solid); left = left.filter(x => x !== l); };
  return {
    wear: works({ cloth: '#2b3038', vest: '#d2560f' }), crew, offer, quit, get job() { return J; }, get rig() { return rig; }, get left() { return left; }, place, holding: () => !!J?.body,
    begin(k) { const j = J = { ...k, dt: 0, name: '', told: '' }; j.tale = tale(j); },
    frame(dt, now, addOb) {
      clock = now; truck(dt); if (!dt) return; const j = J;
      if (j) {
        if (j.veiled && j.veiled.spawnN !== j.spawn) { c.veil(j.veiled, false); j.veiled = null; } // 다른 데서 새 차로 나왔다
        j.dt = dt; if (j.haul) { if (st.mode === 'drive') st.car.speed = max(-4, min(RULE.top, st.car.speed)); hang(j, ...place(0, BAR - j.out), j.lift); }
        if (j.seat && st.mode !== 'walk') { j.seat.free(); j.seat = null; }
        try { if (j.tale.next().done && J === j) quit(); } catch (e) { console.warn('[tow]', e); quit(); D.lost('신고를 마쳤습니다'); }
        if (J === j && j.shell) j.shell.light((clock * 1.5 % 1 < .5 ? 3 : 0) + 16 / 2048); // 비상등
        if (J === j) { props?.cable(j.wire && reel(), j.wire?.()); if (j.body) for (const a of [-.3, .3]) addOb?.(j.w.x + sin(j.w.yaw) * a * j.w.len, j.w.y, j.w.z + cos(j.w.yaw) * a * j.w.len, .9, 1, j); }
      }
      props?.step(dt, null);
      for (const l of [...left]) { l.t += dt; addOb?.(l.w.x, l.w.y, l.w.z, 1.2, 1, l); if (l.t > 6 && dist(l.w.x, l.w.z) > 25 && c.unseen(l.w.x, l.w.z, st.pos.x, st.pos.z) || dist(l.w.x, l.w.z) > 400) clear(l); }
      crew.frame(dt, addOb);
    },
    stop() { quit(); for (const l of [...left]) clear(l); if (rig) { rig.t.dispose(); rig = null; const q = child(); if (q) q.visible = true; } props?.dispose(); crew.dispose(); mat.dispose(); },
  };
}
