// 응급헬기 (번들 밖 모듈, ambulance.js가 쓰러진 사람을 위해 부른다): 헬기장이 있는 큰 병원에서 와서 환자를 태우고 그 병원으로 난다. 한꺼번에 FLEET대까지, 병원마다 한 대씩.
// 플레이어에게는 구급차보다 빠를 때, 누구에게든 구급차가 제때(air-rules.js PATIENT) 못 올 때 간다.
// 1) propose(환자): 날씨, 밤, 거리, 내릴 자리를 보고 구급차보다 빠르면 갈 계획을, 아니면 null을 준다(air-rules.js).
//    late: 구급차가 오는 데 걸릴 시간(초). 그보다 먼저 닿으면 간다.
//    must: 병원이 없는 섬이거나 구급차가 올 수 없다. 이때는 아무리 멀어도, 밤에 줄로 끌어올려야 해도 간다. 날씨만 막는다.
// 2) call(계획): 병원 쪽 하늘에서 날아와 가까운 빈터에 내리거나(대원 둘이 들것을 밀고 온다: ambulance.js의 순서 그대로), 내릴 데가 없으면 위에 떠서 줄로 끌어올린다(여기 hoist).
// 3) goTo(병원): 떠올라 병원 헬기장에 내린다. 그다음은 응급실(life/er-room.js).
// 병원 목록과 출처: data/bases/heli/korea.json. 기체: scripts/lib/craft/aircraft-models.mjs 의 medic(병원의 닥터헬기), 119(119 헬기). 도색은 독자 디자인이다.
// 단순화: 먼 구간은 최대 20초로 줄이고, 병원까지 오래 날아야 하면 나머지 하늘길을 건너뛰고(FLIGHT), 줄을 감는 속도는 실제(초속 1 m 안팎)보다 빠르다.
import { grounded, flies, sooner, reach, byRoad, landing, FLEET, APART, hoistSpot, RANGE, SPEED, SHOW, AWAY } from './air-rules.js';
import { pathSteps, clear } from './emergency-crew.js';
import { noVan } from './ambulance-kit.js';
import { SHAPES, solidsOf } from './moving-solids.js';
import { heliLamps } from './police-heli.js';
import { loadHeli } from './air-craft.js';
import { cabinOf, sitIn } from '../carjack/occupants.js';
import { loadPerson, releaseCitizen } from '../npc/citizen-double.js';

const { sin, cos, atan2, hypot, min, max, abs, sqrt, PI } = Math;
const ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k, wrap = a => atan2(sin(a), cos(a));
// 들것 순서(ambulance.js)는 차 뒷문 기준이다. 헬기에서는 왼쪽 문이 "뒷문"인 가상의 차로 바꿔 준다: 앞은 기체 오른쪽, 왼쪽은 기체 앞
const ORIGIN = -1.36, DOOR = 1.16, HOOK = [1.3, 2.28, .1], CREW = [[.45, -3.0], [-.45, -3.0]];
const BODY = { floor: .735, inn: -1.53, turn: 1, slip: -.45, seats: CREW, pull: [0, -4.17] };
export const PAD = 7.5;
const CRUISE = 85, HOLD = 24, LOST = 700, SEARCH = 8, SEEN = 70, FLIGHT = [90, 5000]; // 지붕 위로 띄우는 높이, 내리기 전에 멈추는 높이, 플레이어가 떠난 것으로 보는 거리(m), 자리 찾기에 쓰는 시간(초), 조종사가 보이는 거리, 착륙판 반지름(m), 이만큼(초) 날고도 이만큼(m) 넘게 남았으면 나머지를 건너뛴다

/** 헬기장의 착륙판: 두께 1.4 m, 가운데가 원점. 응급헬기와 플레이어의 응급헬기 근무(public/jobs/air.js)가 함께 쓴다 */
export function padMesh(THREE) {
  const v = document.createElement('canvas'), g = (v.width = v.height = 256, v.getContext('2d')); g.fillStyle = '#5d6662'; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#e8c33a'; g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 104, 0, 7); g.stroke(); g.fillStyle = '#eef0ee'; g.fillRect(88, 78, 16, 100); g.fillRect(152, 78, 16, 100); g.fillRect(104, 120, 48, 16);
  const map = new THREE.CanvasTexture(v); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  const slab = new THREE.CylinderGeometry(PAD, PAD, 1.4, 32), uv = slab.attributes.uv, up = slab.attributes.normal; for (let i = 0; i < uv.count; i++) if (up.getY(i) < .9) uv.setXY(i, .02, .02); // 옆면은 판의 바탕색
  slab.clearGroups(); return new THREE.Mesh(slab, new THREE.MeshStandardMaterial({ map, roughness: .9 }));
}

export function createAir(c) {
  const { THREE, scene, st, dispatch, coll, toast } = c, P = st.pos, G = () => globalThis.__game;
  let rows = null, asked = false, lost = false, serial = 0, clk = 0;
  const tries = new Map(), crafts = [];

  // ---- 세상에 묻기 ----
  const roof = (x, z) => coll?.roofAt?.(x, z, Infinity) ?? -Infinity, ground = (x, z) => c.surf(x, z, c.ground(x, z)), road = (x, z) => coll?.roadAt?.(x, z) ?? -Infinity;
  const top = (x, z) => max(c.ground(x, z), roof(x, z)), night = () => (c.night?.() || 0) > .5;
  const env = {
    ground, roof, over: road, road: (x, z) => road(x, z) > -1e8, cover: (x, z) => G()?.coverAt?.(x, z) ?? 0,
    open: (x, z, r) => apart(x, z) && !coll?.hits?.({ x, z }, r) && !(c.agents || []).some(a => a.active && hypot(a.motion[4] - x, a.motion[6] - z) < r + 2),
    free: (x, z) => !c.crew.env.test(ground(x, z), .3, c.crew.env.cars(x, z, 12))(x, z),
    *way(from, to) { // 들것이 지나갈 폭으로 환자 곁까지
      const y = ground(...to), wall = c.crew.env.test(y, .42, c.crew.env.cars((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 50)), shut = (x, z) => hypot(x - to[0], z - to[1]) > 1.4 && wall(x, z);
      if (clear(from, to, shut)) return true;
      const L = yield* pathSteps(from, to, shut); if (!L?.length || hypot(L.at(-1)[0] - to[0], L.at(-1)[1] - to[1]) > 1.6) return false;
      let far = 0, p = from; for (const q of L) { far += hypot(q[0] - p[0], q[1] - p[1]); p = q; } return far < 70;
    },
  };
  function load() {
    if (asked) return; asked = true; if (!c.asset && !globalThis.document) { lost = true; return; }
    Promise.resolve().then(() => fetch(c.asset ? c.asset('data/bases/heli.json') : new URL('data/bases/heli.json', document.baseURI))).then(r => r.ok ? r.json() : Promise.reject(Error('heli.json ' + r.status)))
      .then(j => { rows = j.heli.map(([name, x, z, kind, all, ex, ez, grade]) => ({ name, x, z, kind, all: !!all, hospital: { kind: 'hospital', name, x: ex, z: ez, grade } })); }).catch(e => { lost = true; console.warn('[air]', e); }); // 목록을 받지 못하면 이번에는 구급차만 다닌다
  }

  // ---- 보낼까 ----
  /** 이 환자에게 헬기를 보낼 계획 { base, mode, ... }, 아직 찾는 중이면 'wait', 보내지 않으면 null. must: 구급차로는 병원에 갈 수 없다 */
  function propose(e, { must = false, late = 0 } = {}) {
    load(); const now = clk; let q = tries.get(e.id);
    if (!q || q.must !== must || late && !q.late || q.done && now > q.again) { if (tries.size > 200) for (const [k, v] of tries) if (now > v.again + 60) tries.delete(k); tries.set(e.id, q = { t: Infinity, must, late, job: decide(e, must, late), done: false, plan: null, again: 0, why: '' }); }
    if (!q.done && now - q.t > SEARCH) settle(q, null, 'slow');
    return q.done ? q.plan : 'wait';
  }
  function settle(q, plan, why) { q.done = true; q.job = null; q.plan = plan; q.why = why; q.again = clk + 12; api.why = why; }
  /** 다른 헬기가 내리거나 떠 있을 자리에서 떨어져 있나 */
  const apart = (x, z) => !crafts.some(k => { const at = k.run && !k.run.carry ? k.run.at : k.H.on && /sit|down|hover/.test(k.H.phase) ? [k.H.x, k.H.z] : null; return at && hypot(at[0] - x, at[1] - z) < APART; });
  const away = k => !!k.run || k.H.on && k.H.phase !== 'parked', taken = row => crafts.some(k => away(k) && k.H.home === row); // 병원마다 한 대
  const spare = () => crafts.find(k => !away(k) && !k.H.on) || (crafts.length < FLEET ? null : crafts.find(k => !away(k)));
  function* decide(e, must, late) {
    while (!rows) { if (lost) return 'list'; yield; }
    if (crafts.filter(away).length >= FLEET) return 'busy';
    const dark = night(), sky = grounded(G()?.weather); if (sky) return sky;
    const base = rows.filter(r => flies(r, dark) && !taken(r)).map(r => ({ r, d: hypot(r.x - e.x, r.z - e.z) })).filter(q => must || q.d < RANGE).sort((a, b) => a.d - b.d)[0]; if (!base) return dark ? 'night' : 'far';
    const hosp = dispatch.nearest?.('hospital', e.x, e.z, 60000), byCar = must || !hosp ? Infinity : byRoad(hosp.d);
    const wins = hoist => late > reach(base.d) || sooner(base.d, hoist, byCar) && (must || e.who === 'player'); if (!wins(false)) return 'road';
    const spot = yield* landing(e, env); if (spot) return { base: base.r, d: base.d, mode: 'land', ...spot };
    if (dark && !must) return 'night'; if (!wins(true)) return 'road';
    const up = hoistSpot(e, env); return up && apart(...hook(up.load, atan2(e.x - base.r.x, e.z - base.r.z))) ? { base: base.r, d: base.d, mode: 'hoist', ...up } : 'space';
  }

  /** 줄 끝이 load에 닿게 떠 있을 자리 */
  const hook = (load, yaw) => [load[0] - cos(yaw) * HOOK[0] - sin(yaw) * HOOK[2], load[1] + sin(yaw) * HOOK[0] - cos(yaw) * HOOK[2]];
  const stats = { calls: 0, land: 0, hoist: 0, ended: {}, most: 0 };

  // ---- 기체 한 대. lane: 서로 다른 높이로 다닌다 ----
  function createCraft(lane) {
  let run = null, model = null, livery = '', lamps = null, solid = null, rope = null, deck = null, seats = [], spin = 0, look = 0, high = 0, near = 0;
  const root = new THREE.Group(), H = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, roll: 0, door: 0, on: false, phase: '', t: 0, gx: 0, gz: 0, gy: 0, face: null, home: null };
  root.name = 'air-ambulance'; root.visible = false;
  function body(kind) {
    const want = kind === 'doctor' ? 'medic' : '119'; if (livery === want) return; livery = want; model?.dispose(); model = null;
    loadHeli(THREE, 'heli-' + want).then(m => { if (livery !== want || model) return m.dispose(); model = m; root.add(m.root); }).catch(e => { livery = ''; console.warn('[air]', e); });
    if (!lamps) { lamps = heliLamps(THREE); for (const n of lamps?.list || []) root.add(n); }
  }
  // 조종사와 부조종사. 가까이서만 그린다
  function pilots(dt) {
    const near = model && G()?.camera?.position && root.position.distanceTo(G().camera.position) < SEEN;
    if (near && !seats.length && c.pilotWear) for (const i of [0, 1]) { const n = { o: new THREE.Group(), keep: true, own: true }; seats.push(n); root.add(n.o); n.o.visible = false; loadPerson(n, look => c.pilotWear(look, `air-${livery}-${serial}-${i}`)); }
    for (const [i, n] of seats.entries()) { n.o.visible = !!near && !!n.d; if (n.o.visible) sitIn(THREE, n, root, cabinOf('heli', root, { height: 3.45 }), i, false, dt); }
  }
  // 병원 헬기장의 착륙판: 지도에는 자리만 있어 옥상의 튀어나온 것 위에 얇은 판을 놓는다(모양은 추정, 자리는 지도 그대로). 헬기가 오가는 동안만 있다
  function pad(x, z) {
    const ring = r => Array.from({ length: 12 }, (_, i) => top(x + sin(i * PI / 6) * r, z + cos(i * PI / 6) * r)); let y = top(x, z);
    if (y > c.ground(x, z) + 3 && ring(4.5).every(h => abs(h - y) < .15) && ring(10).filter(h => h < y - 1).length > 6) return y; // 건물 모형에 이미 솟은 헬기장이 있다(보라매병원)
    for (let i = 0; i < 12; i++) for (const r of [3, PAD]) { const h = top(x + sin(i * PI / 6) * r, z + cos(i * PI / 6) * r); if (h < y + 9) y = max(y, h); }
    y += .3; if (deck?.userData.at === x) return y;
    if (!deck && globalThis.document?.createElement) {
      deck = padMesh(THREE);
      deck.receiveShadow = true; deck.name = 'air-pad'; deck.raycast = () => {};
    }
    if (deck) { deck.userData.at = x; deck.position.set(x, y - .7, z); deck.updateMatrixWorld(); scene.add(deck); }
    return y;
  }
  // 기체 좌표(왼쪽, 위, 앞)를 세계 자리로. 기울기는 무시한다
  const point = (side, up, ahead) => [H.x + cos(H.yaw) * side + sin(H.yaw) * ahead, H.y + up, H.z - sin(H.yaw) * side + cos(H.yaw) * ahead];
  function steer(dt, tx, tz, ty, face) {
    const dx = tx - H.x, dz = tz - H.z, d = hypot(dx, dz), sp0 = hypot(H.vx, H.vz);
    if ((look -= dt) <= 0) { // 갈 길 위의 지붕과 산
      look = .3; const ux = sp0 > 5 ? H.vx / sp0 : d > 1 ? dx / d : 0, uz = sp0 > 5 ? H.vz / sp0 : d > 1 ? dz / d : 0; high = near = -Infinity;
      for (const q of [0, 25, 60, 110, 180, 280, 400]) if (q < d + 20) { const h = top(H.x + ux * q, H.z + uz * q); high = max(high, h); if (q <= 180) near = max(near, h); }
    }
    const lift = max(ty, high + (d > 260 ? CRUISE + lane * 9 : d > 40 ? 32 + lane * 4 : 10)); let v = min(SPEED, sqrt(6 * max(0, d - .3)), .35 + d * .7); if (near > H.y - 12) v = min(v, 9); // 앞이 높으면 먼저 올라간다
    const ax = (d > .01 ? dx / d * v : 0) - H.vx, az = (d > .01 ? dz / d * v : 0) - H.vz, a = hypot(ax, az), k = a > 5.5 * dt ? 5.5 * dt / a : 1;
    H.vx += ax * k; H.vz += az * k; climb(dt, lift);
    aim(dt, sp0 > 9 ? atan2(H.vx, H.vz) : face ?? H.yaw);
    const fw = H.vx * sin(H.yaw) + H.vz * cos(H.yaw), side = (ax * cos(H.yaw) - az * sin(H.yaw)) * k / max(dt, 1e-3);
    H.pitch += (min(.26, max(-.2, fw / SPEED * .2 + (ax * sin(H.yaw) + az * cos(H.yaw)) * k / max(dt, 1e-3) * .02)) - H.pitch) * min(1, dt * 2); H.roll += (min(.35, max(-.35, -side * .05)) - H.roll) * min(1, dt * 2);
    return d;
  }
  function climb(dt, ty) { const want = max(-9, min(13, (ty - H.y) * .55)); H.vy += max(-7 * dt, min(7 * dt, want - H.vy)); }
  function aim(dt, yaw) { const dy = wrap(yaw - H.yaw); H.yaw = wrap(H.yaw + max(-.9 * dt, min(.9 * dt, dy * min(1, dt * 1.6)))); return abs(dy); }
  function still(dt) { H.vx *= max(0, 1 - 3 * dt); H.vz *= max(0, 1 - 3 * dt); H.pitch *= max(0, 1 - 2 * dt); H.roll *= max(0, 1 - 2 * dt); }
  function phase(p) { H.phase = p; H.t = 0; }
  // 곧게 내려앉는다. 다 내렸으면 true
  function sink(dt, x, z, gy, yaw) {
    const k = min(1, dt * .9); H.x += (x - H.x) * k; H.z += (z - H.z) * k; still(dt);
    const off = yaw == null ? 0 : aim(dt, yaw), up = H.y - gy, want = off > .15 && up < 14 ? 0 : -max(.55, min(6, up * .42)); H.vy += max(-5 * dt, min(5 * dt, want - H.vy));
    if (up > .03) return false; H.y = gy; H.vy = H.vx = H.vz = H.pitch = H.roll = 0; H.x = x; H.z = z; return true;
  }
  function sync() { // 가상의 차 자리
    const m = run?.ag.motion; if (!m) return; const [x, , z] = point(ORIGIN, 0, 0), yaw = H.yaw - PI / 2;
    m[1] = hypot(H.vx, H.vz); m[4] = x; m[5] = H.y; m[6] = z; m[7] = sin(yaw); m[8] = cos(yaw); m[9] = yaw;
  }

  // ---- 출동 하나 ----
  /** plan을 떠나보낸다. onStop: 내렸거나 위에 섰다. onEnd(run, why): dispatch.js와 같다 */
  function call(e, plan, { onStop, onEnd }) {
    const { base } = plan, yaw = plan.mode === 'land' ? plan.yaw : atan2(e.x - base.x, e.z - base.z), ag = { active: true, spawnN: ++serial, motion: new Float64Array(16), len: 5, wid: 2 };
    const at = plan.mode === 'land' ? [plan.x, plan.z] : hook(plan.load, yaw);
    H.on = false; root.visible = false; if (!root.parent) scene.add(root); body(base.kind); tries.delete(e.id);
    run = {
      ag, who: e.who, base: base.hospital, plan, state: 'drive', left: plan.d, x: e.x, z: e.z, at, yaw, onEnd, wait: min(AWAY, max(0, plan.d - SHOW) / SPEED) + 2, carry: false, quiet: true,
      place(side, ahead) { const m = ag.motion; return [m[4] + m[7] * ahead + m[8] * side, m[6] + m[8] * ahead - m[7] * side]; },
      aim() {}, // 쓰러진 사람은 조금 밀려날 뿐이다: 대원이 걸어서 따라간다
      goTo(place, q) { run.carry = true; run.state = 'drive'; run.stop = q.onStop; run.fail = q.onFail; H.gx = base.x; H.gz = base.z; H.top = H.y + HOLD; phase('up'); return run; },
      release() { finish('done'); }, cancel() { finish('cancel'); }, kit: { ...BODY, open, pose, dist: 17, title: '응급헬기로 병원에 가고 있어요', by: 'heli', scripts: plan.mode === 'hoist' ? hoist : null, wear: base.kind },
      stop: onStop,
    };
    H.home = base; phase('wait'); stats.calls++; stats[plan.mode]++;
    return run;
  }
  function begin() { // 병원 쪽 하늘에서, 가까우면 헬기장에서 뜬다
    const { base, d } = run.plan, [tx, tz] = run.at, dx = base.x - tx, dz = base.z - tz, D = hypot(dx, dz) || 1, close = D < SHOW + 150;
    H.x = close ? base.x : tx + dx / D * SHOW; H.z = close ? base.z : tz + dz / D * SHOW; H.y = close ? pad(H.x, H.z) : top(H.x, H.z) + CRUISE; H.yaw = atan2(-dx, -dz); const v = close ? 0 : 50;
    H.vx = -dx / D * v; H.vz = -dz / D * v; H.vy = H.pitch = H.roll = H.door = 0; look = 0; H.on = root.visible = true; phase('come'); void d;
  }
  function finish(why) {
    if (!run) return; const r = run; run = null; r.state = 'end'; stats.ended[why] = (stats.ended[why] || 0) + 1;
    if (H.phase === 'wait') { H.on = root.visible = false; phase(''); } else if (H.phase !== 'parked') { H.top = H.y + HOLD; phase('leave'); }
    try { r.onEnd?.(r, why); } catch (e) { console.warn('[air]', e); }
  }
  function arrive() { const f = run.stop; run.stop = null; run.state = 'there'; run.left = 0; sync(); try { f?.(run); } catch (e) { console.warn('[air]', e); } }
  function hide() { H.on = root.visible = false; phase(''); if (solid) solid.on = false; for (const n of seats) releaseCitizen(n); seats.length = 0; if (deck) { deck.removeFromParent(); deck.userData.at = null; } }

  function move(dt) {
    H.t += dt; const far = hypot(H.x - P.x, H.z - P.z);
    switch (H.phase) {
      case 'come': {
        const [x, z] = run.at, g = run.plan.mode === 'land' ? run.plan.y : run.y0 ??= ground(run.x, run.z), hold = g + (run.plan.mode === 'land' ? HOLD : run.plan.hover), d = steer(dt, x, z, hold, run.yaw); run.left = d;
        if (d < 2.5 && hypot(H.vx, H.vz) < 2.5) phase(run.plan.mode === 'land' ? 'down' : 'hover'); break;
      }
      case 'down': if (sink(dt, ...run.at, run.plan.y, run.yaw)) { phase('sit'); arrive(); } break;
      case 'sit': break;
      case 'hover': { // 줄이 내려가는 동안 거의 제자리에 떠 있다
        const [x, z] = run.at, k = min(1, dt * 1.2), w = clk * .7; still(dt); H.x += (x + sin(w) * .12 - H.x) * k; H.z += (z + cos(w * .8) * .12 - H.z) * k; climb(dt, run.y0 + run.plan.hover + sin(w * .6) * .15); const off = aim(dt, run.yaw);
        if (run.state === 'drive' && off < .06 && abs(H.y - run.y0 - run.plan.hover) < 1.5) arrive(); break;
      }
      case 'up': case 'leave': {
        const go = H.phase === 'up' ? [H.gx, H.gz] : [H.home.x, H.home.z];
        if (H.y < H.top - 4 && H.t < 14) { still(dt); climb(dt, H.top + 6); aim(dt, H.y > H.top - HOLD + 5 ? atan2(go[0] - H.x, go[1] - H.z) : H.yaw); break; }
        const d = steer(dt, ...go, top(...go) + HOLD, null); if (H.phase === 'up') { run.left = d; if (H.t > FLIGHT[0] && d > FLIGHT[1] && run.fail) { const f = run.fail; run.fail = null; f(run, 'long'); break; } if (d < 500) pad(H.gx, H.gz); if (d < 2.5 && hypot(H.vx, H.vz) < 2.5) { H.gy = pad(H.gx, H.gz); phase('pad'); } } else if (far > 1100 || d < 4) { hide(); return; } break;
      }
      case 'pad': if (sink(dt, H.gx, H.gz, H.gy, null)) { phase('parked'); arrive(); } break;
      case 'parked': if (!run && (far > 600 || H.t > 240)) { hide(); return; } break;
    }
    H.x += H.vx * dt; H.z += H.vz * dt; H.y += H.vy * dt; if (!/sit|parked|down|pad/.test(H.phase)) { const g = c.ground(H.x, H.z) + 2; if (H.y < g) { H.y = g; H.vy = max(0, H.vy); } }
  }
  function draw(dt) {
    root.position.set(H.x, H.y, H.z); root.rotation.set(0, 0, 0); root.rotateY(H.yaw); root.rotateX(H.pitch); root.rotateZ(H.roll);
    const S = solidsOf(coll); if (S) { solid ||= S.add(SHAPES.helicopter); if (run?.carry) solid.on = false; else S.move(solid, H.x, H.y, H.z, sin(H.yaw), cos(H.yaw)); }
    const want = H.phase === 'parked' && H.t > 20 ? 0 : H.phase === 'sit' || H.phase === 'parked' ? 17 : 26; spin += (want - spin) * min(1, dt * .8);
    if (model) { model.main.rotation.y += spin * dt; model.tail.rotation.x += spin * 1.3 * dt; model.slide(.10 * ease(H.door * 5), DOOR * ease(H.door)); }
    const dark = c.night?.() || 0; lamps?.step(dt, dark); if (dark < .15) for (const n of lamps?.list || []) n.visible = false; pilots(dt); // 낮에는 등이 거의 보이지 않아 그리지 않는다
    if (H.y < 60 + c.ground(H.x, H.z)) { const g = top(H.x, H.z), agl = H.y - g; if (agl < 14 && spin > 12) G()?.flightFx?.craftFx?.downdraft?.({ kind: 'heli', x: H.x, y: H.y, z: H.z, agl: max(agl, H.phase === 'sit' || H.phase === 'parked' ? 9 : 0), fx: sin(H.yaw), fz: cos(H.yaw) }, dt); }
  }

  // ---- 문과 들것 ----
  /** ambulance.js의 openVan 자리: 문을 미는 일만 한다. 안은 기체 모형에 있다 */
  function open() {
    return noVan(THREE, H.x, H.y, H.z, { swing(k) { if (k > 0 && k < 1 && (H.door === 0 || H.door === 1)) globalThis.__koopSfx?.cue?.('metro_door', .35, H.x, H.z, { late: true, rate: 1.2 }); H.door = k; }, dispose() { H.door = 0; rope?.removeFromParent(); } });
  }
  let lift = null; // 줄에 매달린 플레이어 { x, y, z, yaw } (허리)
  function pose() {
    const doing = { do: 'on_stretcher', still: true, lie: true, off: true };
    if (lift) return { ...lift, visible: true, doing }; const [x, y, z] = point(.17, 1.07, -.45); return { x, y, z, yaw: H.yaw, visible: false, doing };
  }
  // 줄과 들것 멜빵: 선 다섯 개를 그리기 한 번으로
  function hang(b, y, on = true) {
    if (!rope) { rope = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x1b1f24 })); rope.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(30), 3)); rope.frustumCulled = false; rope.name = 'air-hoist'; }
    if (!rope.parent) scene.add(rope); rope.visible = on; if (!on) return;
    const a = rope.geometry.attributes.position, h = point(...HOOK), A = [b.x, y + 1.75, b.z], s = sin(b.yaw), k = cos(b.yaw); rope.position.set(...h);
    const put = (i, p, q) => { a.setXYZ(i * 2, p[0] - h[0], p[1] - h[1], p[2] - h[2]); a.setXYZ(i * 2 + 1, q[0] - h[0], q[1] - h[1], q[2] - h[2]); };
    put(0, h, A); let i = 1; for (const u of [-.8, .8]) for (const v of [-.27, .27]) put(i++, A, [b.x + s * u + k * v, y + b.h + .02, b.z + k * u - s * v]); a.needsUpdate = true;
  }
  /** 줄로 끌어올리기. A: ambulance.js가 주는 { alive, board, leave, onBed, body, beside, walk, ready, crewOf } */
  function* hoist(job, A) {
    const { e, b, run: r } = job, { load: [lx, lz], side } = r.plan, y0 = ground(lx, lz), q0 = A.body(e), m = job.m, van = job.van, bed = job.bed.o;
    Object.assign(b, { x: lx, z: lz, yaw: q0.head, h: .30, tuck: 1, v: 0 });
    const R = () => { const q = A.body(e); return [lx + q0.hz * .62 * side, lz - q0.hx * .62 * side, atan2(-q0.hz * side, q0.hx * side), q]; }, [rx, rz, ry] = R(), topY = () => H.y - .55;
    // 구조대원은 들것 곁에 매달려 줄을 잡는다
    const ride = y => { globalThis.__koopSfx?.hold?.('winch', .3, lx, lz, { rate: 1.25, ref: 14, far: 120 }); b.y = y; hang(b, y); m.hold = { x: rx, z: rz, y: y + .02, yaw: ry, v: 0 }; m.act('hold_at', { arg: { p: m.local(lx, y + 1.45, lz), how: 'pole' }, side: 'L' }); };
    m.x = rx; m.z = rz; m.y = topY(); m.hold = { x: rx, z: rz, y: m.y, yaw: ry, v: 0 }; b.y = m.y; yield* A.ready(m);
    for (let t = 0; t < 1.1; t += job.dt) { van.swing(t / 1.1); m.hold.y = b.y = topY(); yield; } van.swing(1); bed.visible = true; job.carry = true;
    const sec = max(8, min(15, r.plan.hover / 3.4)); for (let t = 0; t < sec; t += job.dt) { ride(mix(topY(), y0, ease(t / sec))); yield; } ride(y0); m.y = y0; m.hold = null; m.act(null); hang(b, y0);
    if (A.alive(job)) { // 반대쪽으로 돌아가 살피고, 들것으로 옮긴다
      const s = -side, q = A.body(e), [x, z] = A.beside(q, s, .56); yield* A.walk(job, m, x, z, { speed: 3.3, near: .12, face: [q.cx, q.cz] }, 9);
      if (A.alive(job) && hypot(m.x - q.cx, m.z - q.cz) < 2.6) {
        A.treat(job); const p = A.body(e); yield* A.bagDown(job, p);
        for (let t = 0; t < 8 && A.alive(job); t += job.dt) { m.face([p.cx, p.cz]); m.act('tend', { arg: { p: m.local(p.cx, p.y + .17, p.cz), press: t % 6 > 3.5 } }); hang(b, y0); yield; }
        const from = { x: e.x, y: e.y, z: e.z, yaw: e.yaw }, m0 = [m.x, m.z];
        for (let t = 0; t < 1.6 && A.alive(job); t += job.dt) {
          const k = ease(t / 1.6), to = A.onBed(job), up = sin(PI * min(1, t / 1.6)) * .12, at = [mix(from.x, to.x, k), mix(from.y, to.y, k) + up, mix(from.z, to.z, k)]; A.place(job, { x: at[0], y: at[1], z: at[2], yaw: from.yaw });
          m.hold = { x: m0[0] + (to.x - from.x) * k * .8, z: m0[1] + (to.z - from.z) * k * .8, yaw: atan2(at[0] - m0[0], at[2] - m0[1]), v: 0 }; m.act('push_bed', { arg: { p: m.local(at[0], at[1] + .12, at[2]), wide: .26 } }); hang(b, y0); yield;
        }
        m.hold = null; m.act(null); if (A.alive(job)) job.loaded = true; yield* A.bagUp(job);
      }
    }
    yield* A.walk(job, m, rx, rz, { speed: 3.3, near: .3, face: ry }, 8);
    const put = () => { const o = A.onBed(job); lift = { x: o.x, y: o.y, z: o.z, yaw: o.yaw }; }, aboard = job.loaded && A.alive(job);
    const me = e.who === 'player'; if (aboard && me) { put(); A.board(job); }
    for (let t = 0; t < sec; t += job.dt) { ride(mix(y0, topY(), ease(t / sec))); if (aboard && me) put(); yield; }
    // 문 앞에서 안으로
    const b0 = [b.x, b.y, b.z, b.yaw]; m.act(null);
    for (let t = 0; t < 1.6; t += job.dt) { const k = ease(t / 1.6), [x, y, z] = point(.17, .735, -.45), yy = mix(b0[1], y, min(1, k * 1.8)); b.x = mix(b0[0], x, k); b.y = yy; b.z = mix(b0[2], z, k); b.yaw = b0[3] + wrap(H.yaw - b0[3]) * k; const [mx, my, mz] = point(mix(1.5, .45, k), mix(-.5, .75, min(1, k * 1.8)), mix(-.3, .3, k)); m.hold = { x: mx, y: my, z: mz, yaw: H.yaw - PI / 2, v: 0 }; hang(b, yy, k < .5); if (aboard && me) put(); yield; }
    if (aboard && !me) A.gone(job);
    lift = null; hang(b, 0, false); m.remove(); job.people.length = 0; bed.visible = job.bag.o.visible = false; job.carry = false; job.stowed = true;
    for (let t = 0; t < 1.1; t += job.dt) { van.swing(1 - t / 1.1); yield; }
    A.stow(job);
  }

  // ---- 한 프레임 ----
  function frame(dt) {
    if (run) {
      if (run.state !== 'end' && !run.carry && hypot(run.x - P.x, run.z - P.z) > LOST) finish('far');
      else if (H.phase === 'wait') { if ((run.wait -= dt) <= 0) begin(); return; }
      else if (run.carry && run.fail && H.t > 2400) { const f = run.fail; run.fail = null; f(run, 'stuck'); }
    }
    if (!H.on) return;
    move(dt); if (!H.on) return; sync(); draw(dt);
  }
  return {
    call, frame, H, get run() { return run; },
    dispose() { lift = null; if (run) finish('cancel'); hide(); if (solid) solidsOf(coll)?.remove(solid); root.removeFromParent(); rope?.removeFromParent(); rope?.geometry.dispose(); rope?.material.dispose(); lamps?.dispose(); if (deck) { deck.geometry.dispose(); deck.material.map.dispose(); deck.material.dispose(); deck = null; } model?.dispose(); model = null; livery = ''; },
  };
  }

  /** plan을 떠나보낸다. 그사이 그 병원의 헬기나 자리를 다른 환자가 차지했으면 null: 다시 propose */
  function call(e, plan, o) {
    const at = plan.mode === 'land' ? [plan.x, plan.z] : hook(plan.load, atan2(e.x - plan.base.x, e.z - plan.base.z)); tries.delete(e.id);
    if (taken(plan.base) || crafts.filter(away).length >= FLEET || !apart(...at)) return null;
    let k = spare(); if (!k) crafts.push(k = createCraft(crafts.length));
    const run = k.call(e, plan, o); stats.most = max(stats.most, crafts.filter(away).length); return run;
  }
  function frame(dt) {
    clk += dt; const t0 = performance.now(); // 자리 찾기는 부른 차례대로, 한 프레임에 1.2 ms까지
    for (const q of tries.values()) if (q.job) {
      if (q.t === Infinity) q.t = clk; let s; do s = q.job.next(); while (!s.done && rows && performance.now() - t0 < 1.2);
      if (s.done) typeof s.value === 'object' ? settle(q, s.value, '') : settle(q, null, s.value); if (performance.now() - t0 >= 1.2) break;
    }
    for (const k of crafts) k.frame(dt);
  }
  crafts.push(createCraft(0));
  const lead = () => crafts.find(k => k.run?.who === 'player') || crafts.find(k => k.run) || crafts.find(k => k.H.on) || crafts[0];
  const api = {
    propose, call, frame, stats, crafts, why: '', get H() { return lead().H; }, get run() { return lead().run; }, get rows() { return rows; }, env, load,
    dispose() { for (const k of crafts) k.dispose(); },
  };
  return api;
}
