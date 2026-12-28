// 응급헬기 기장 근무(번들 밖, jobs/duty.js가 부른다): 인계점에 내려 119 구급대원에게 환자를 넘겨받고, 헬기장이 있는 병원까지 난다.
// 실제 응급의료 전용 헬기도 사고 자리가 아니라 미리 정한 인계점(운동장, 공터)에서 구급차를 만난다. 여기서는 그 목록 대신 신고 둘레에서
//   헬기가 내릴 만큼 트이고 평평한 곳을 찾는다(traffic-ext/air-rules.js landing, 응급헬기와 같은 규칙). 병원과 헬기장은 data/bases/heli.json의 실제 자리다.
// 추정과 단순화: 신고의 갈래, 보수(pay.js), 시간 안에 닿았다고 보는 기준. 구급차 없이 대원 두 사람과 들것만 나와 있고, 병원에서는 내리면 바로 인계한다.
import { createCrew } from '../traffic-ext/emergency-crew.js';
import { createStretcher } from '../traffic-ext/ambulance-kit.js';
import { landing, grounded, flies } from '../traffic-ext/air-rules.js';
import { citizenWear } from '../npc/citizen-double.js';
import { padMesh, PAD } from '../traffic-ext/air-ambulance.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { medicWear } from '../traffic-ext/ambulance.js';
import { card } from '../life/carried.js';
import { crew as uniform } from './wear.js';
import { choose } from './roles.js';
import { worth, SEC } from './pay.js';

const { sin, cos, atan2, hypot, min, max, abs, PI, round, ceil } = Math, G = () => globalThis.__game;
export const RULE = {
  kinds: [['trauma', 40], ['heart', 30], ['stroke', 30]],
  far: [1400, 5200], near: 620,        // 인계점까지의 거리(m), 이만큼 다가가면 내릴 자리를 정한다
  spot: 14, pad: 18, low: .6, slow: .9, // 내린 것으로 보는 거리(m): 인계점, 병원 헬기장. 바닥에서 뜬 높이(m)와 속도(m/s)
  speed: 48, spare: 150,               // 시간 안에 닿았나: 이 속도(m/s)로 나는 시간에 이만큼(초) 더한 것
  quick: .15,                          // 제때 닿은 몫: 보수의 15 % (추정)
};
const NAMES = {
  trauma: ['중증 외상 환자 이송', '추락 사고로 크게 다친 환자입니다'], heart: ['급성 심근경색 환자 이송', '가슴 통증으로 쓰러진 환자입니다'], stroke: ['뇌졸중 환자 이송', '한쪽 몸이 마비된 환자입니다'],
};
/** 시간 안이라고 보는 초. d: 인계점과 병원까지 곧은 거리(m) */
export const limit = d => round(RULE.spare + d / RULE.speed);
/** 신고 자리에서 가장 가까운, 지금 뜨는 병원 */
export const hospitalFor = (rows, x, z, night) => rows.filter(r => flies(r, night)).reduce((b, r) => { const d = hypot(r.x - x, r.z - z); return !b || d < b.d ? { ...r, d } : b; }, null);

export function create(c, D) {
  const { THREE, scene, st, coll } = c, crew = createCrew(c), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 }), me = D.me;
  let J = null, rows = null, clock = 0, told = '', asked = '', waved = 0, old = null;
  fetch(c.asset ? c.asset('data/bases/heli.json') : new URL('data/bases/heli.json', document.baseURI)).then(r => r.json()).then(j => { rows = j.heli.map(([name, x, z, kind, all]) => ({ name, x, z, kind, all: !!all })); }).catch(e => console.warn('[air]', e));
  const night = () => (c.night?.() || 0) > .5, mine = () => st.mode === 'drive' && G()?.fleet?.currentId === 'heli' && !st.car.wrecked ? st.car : null, dist = (x, z) => hypot(me().x - x, me().z - z);
  const cover = (x, z) => G()?.coverAt?.(x, z) ?? 0, ground = (x, z) => c.surf(x, z, c.ground(x, z));
  const env = { ground, cover, road: (x, z) => (coll?.roadAt?.(x, z) ?? -Infinity) > -1e8, open: (x, z, r) => !coll?.hits?.({ x, z }, r) && !exits(x, z).some(e => hypot(e.x - x, e.z - z) < r + 3) && !c.agents.some(a => a.active && hypot(a.motion[4] - x, a.motion[6] - z) < r + 2), *way() { return true; } };
  // 지하철 출입구 지붕은 부딪히는 벽이 아니라서 따로 피한다
  let sub = null; G()?.ensureSubway?.().then(s => { sub = s; }, () => {});
  const exits = (x, z) => (sub?.stations || []).filter(s => abs(s.x - x) < 700 && abs(s.z - z) < 700).flatMap(s => s._xe || [{ x: s.exitX, z: s.exitZ }]);
  const ask = (key, o) => { if (asked === key) return; asked = key; o ? card.show(o) : card.hide(); };

  function offer(k) {
    const why = grounded(G()?.weather); if (why) { if (clock > waved) { waved = clock + 240; D.say('날씨가 나빠 헬기가 뜨지 못합니다'); } return null; }
    if (!rows) return null; const kind = choose(RULE.kinds, k.roll());
    for (let i = 0; i < 8; i++) {
      const a = k.roll() * 2 * PI, d = RULE.far[0] + k.roll() * (RULE.far[1] - RULE.far[0]), x = k.x + sin(a) * d, z = k.z + cos(a) * d; if (cover(x, z) === 3 || cover(x, z) === 1) continue;
      const base = hospitalFor(rows, x, z, night()); if (!base) return null; return { kind, x, z, base, title: NAMES[kind][0], line: NAMES[kind][1] };
    }
    return null;
  }
  const show = (j, line, x, z, name = NAMES[j.kind][0]) => { const s = [line, x | 0, z | 0, name].join('|'); if (s === told) return; told = s; D.show({ name, line, x, z, acts: [['drop', '포기', () => { quit(); D.lost('다른 헬기가 맡았습니다'); }]] }); };
  const until = function* (j, f, s = 1e9) { for (let t = 0; t < s; t += j.dt) { if (f()) return true; yield; } return false; };
  /** 여기 내려앉았나 */
  const down = (x, z, r) => { const C = mine(); return !!C && hypot(C.pos.x - x, C.pos.z - z) < r && (C.agl ?? 9) < RULE.low && abs(C.speed || 0) < RULE.slow; };
  // 내릴 자리: 신고 자리부터 넓혀 간다. 한 프레임에 조금씩
  function* find(x, z) {
    for (const [r, n] of [[0, 1], [80, 6], [170, 10], [280, 12]]) for (let i = 0; i < n; i++) {
      const a = i / n * 2 * PI, u = x + sin(a) * r, v = z + cos(a) * r, it = landing({ x: u, z: v, y: ground(u, v) }, env); let q; do { for (let n = 0; n < 5 && !(q = it.next()).done; n++); yield; } while (!q.done); if (q.value) return q.value;
    }
    return null;
  }
  // 병원 헬기장: 지도에는 자리만 있다. 보이는 옥상에서 가장 높은 곳 위에 착륙판을 놓고, 그 위에 내려앉을 수 있게 한다
  // 건물 모형은 다가가는 동안 자세한 것으로 바뀌므로, 내려앉기 전까지 2초마다 다시 잰다
  function* deck(j) {
    for (;;) { const y = (yield* roofOf(j.base)) + .25; lay(j, y); for (let t = 0; t < 2 || (mine()?.agl ?? 0) < 9; t += j.dt) yield; }
  }
  function lay(j, y) {
    const { x, z } = j.base, s = solidsOf(coll); if (j.pad && y < j.pad.y + .1) return;
    if (!j.pad) {
      const mesh = padMesh(THREE); mesh.name = 'my-air-pad'; mesh.receiveShadow = true; mesh.raycast = () => {}; scene.add(mesh);
      j.pad = { mesh, solid: s?.add([{ low: -.2, top: 0, pts: Array.from({ length: 8 }, (_, i) => { const a = (i * 2 + 1) * PI / 8 - PI * .75; return [PAD * cos(a), PAD * sin(a)]; }) }]) };
    }
    j.pad.y = y; j.pad.mesh.position.set(x, y - .7, z); if (j.pad.solid) s.move(j.pad.solid, x, y, z, 0, 1);
  }
  function* roofOf({ x, z }) {
    const ray = new THREE.Raycaster(), near = [], v = new THREE.Vector3(), d = new THREE.Vector3(0, -1, 0); ray.camera = G()?.camera; ray.layers.enableAll();
    scene.traverseVisible(m => { if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.material?.transparent || !m.geometry?.boundingSphere) return; const b = m.geometry.boundingSphere; v.copy(b.center).applyMatrix4(m.matrixWorld); if (hypot(v.x - x, v.z - z) < b.radius * m.matrixWorld.getMaxScaleOnAxis() + PAD) near.push(m); }); yield;
    let y = max(c.ground(x, z), coll?.roofAt?.(x, z, Infinity) ?? -Infinity); const own = G()?.fleet?.root, base = y;
    for (let i = 0; i < 9; i++) {
      const a = i * PI / 4, q = i ? PAD - .6 : 0, u = x + sin(a) * q, w = z + cos(a) * q; y = max(y, coll?.roofAt?.(u, w, Infinity) ?? -Infinity); ray.set(v.set(u, base + 60, w), d);
      for (const m of near) { let o = m; while (o && o !== own) o = o.parent; if (o) continue; const h = ray.intersectObject(m, false)[0]; if (h && h.point.y < base + 14) y = max(y, h.point.y); } yield;
    }
    return y;
  }
  const left = j => `${max(0, ceil(j.limit - j.t))}초 안에 도착하면 환자에게 좋습니다`;
  function* tale(j) {
    const total = dist(j.x, j.z) + hypot(j.base.x - j.x, j.base.z - j.z); j.limit = limit(total); j.pay = worth('air', SEC.air(total)); j.t = 0;
    show(j, mine() ? '인계점으로 날아가세요' : '헬기에 타세요', j.x, j.z);
    yield* until(j, () => { show(j, mine() ? '인계점으로 날아가세요' : '헬기에 타세요', j.x, j.z); return dist(j.x, j.z) < RULE.near; });
    yield* until(j, () => G()?.streamer?.hasTerrainAt?.(j.x, j.z) !== false, 6); const s = yield* find(j.x, j.z); if (!s) return D.lost('내릴 자리가 없어 구급차가 대신 갔습니다');
    j.x = s.x; j.z = s.z; j.spot = s; D.move(s.x, s.z);
    // 구급대원 둘이 들것과 함께 기다린다. 기체 왼쪽 문이 이쪽을 보게 내리면 가깝다
    const a0 = s.yaw + PI / 2, from = [s.x + sin(a0) * 12.5, s.z + cos(a0) * 12.5], y = ground(...from), bed = j.bed = createStretcher(THREE, mat); bed.o.name = 'air-stretcher'; scene.add(bed.o);
    const [lead, mate] = [0, 1].map(i => crew.add({ id: `air-medic-${j.id}-${i}`, dress: medicWear, x: from[0] + sin(a0) * 1.35, z: from[1] + cos(a0) * 1.35 + i * .01, y, yaw: a0 + PI, color: 0xd2480f })), id = `air-patient-${j.id}`;
    const P = j.patient = crew.add({ id, dress: citizenWear(id), x: from[0], z: from[1], y, yaw: a0, color: 0x6b7280 }); j.all = [lead, mate, P]; const B = j.b = { x: from[0], z: from[1], y, yaw: a0 + PI };
    mate.go(from[0] + cos(a0) * .75, from[1] - sin(a0) * .75, { speed: 1.4, near: .2, face: from }); lead.act('push_bed', { arg: { p: [0, .95, .55] } });
    const lie = () => { bed.set(.84); bed.o.position.set(B.x, B.y, B.z); bed.o.rotation.set(0, B.yaw, 0); P.hold = { x: B.x, y: B.y + .875, z: B.z, yaw: B.yaw + PI, v: 0 }; P.act('on_stretcher'); }; j.lie = lie; lie();
    for (;;) {
      yield* until(j, () => { show(j, !mine() ? '헬기에 타세요' : '인계점에 천천히 내려앉으세요', s.x, s.z); return down(s.x, s.z, RULE.spot); });
      D.say('구급대원이 환자를 데려옵니다. 내려앉은 채로 기다리세요'); let gone = false;
      // 문: 기체 왼쪽
      const door = () => { const C = st.car, w = C.yaw + PI, x = C.pos.x + cos(w) * 2.5 - sin(w) * 1.36, z = C.pos.z - sin(w) * 2.5 - cos(w) * 1.36; return { x, z, yaw: atan2(C.pos.x - sin(w) * 1.36 - x, C.pos.z - cos(w) * 1.36 - z) }; };
      // 기체를 가로지르지 않는다: 반대쪽이면 기수 앞으로 돌아 왼쪽 문으로 간다
      const way = d => { const C = st.car, w = C.yaw + PI, x = B.x - C.pos.x, z = B.z - C.pos.z, side = x * cos(w) - z * sin(w), ahead = x * sin(w) + z * cos(w), at = (a, b) => ({ x: C.pos.x + cos(w) * a + sin(w) * b, z: C.pos.z - sin(w) * a + cos(w) * b, yaw: d.yaw, via: true }); return side >= 2 ? d : ahead < 6.4 ? at(-.6, 7.6) : at(3.6, 5.6); };
      while (!gone) {
        if (!down(s.x, s.z, RULE.spot + 6)) break; const d = way(door()), dx = d.x - B.x, dz = d.z - B.z, r = hypot(dx, dz); show(j, '환자를 싣는 중입니다', s.x, s.z);
        const want = r > .3 ? atan2(dx, dz) : d.yaw, off = atan2(sin(want - B.yaw), cos(want - B.yaw)), v = r > .3 && abs(off) < .7 ? min(1.5, r + .2) : 0; B.yaw += max(-1.6 * j.dt, min(1.6 * j.dt, off));
        B.x += sin(B.yaw) * v * j.dt; B.z += cos(B.yaw) * v * j.dt; B.y += (ground(B.x, B.z) - B.y) * min(1, j.dt * 8);
        const push = [B.x - sin(B.yaw) * 1.4, B.z - cos(B.yaw) * 1.4], side = [B.x + cos(B.yaw) * .72, B.z - sin(B.yaw) * .72];
        lead.hold = { x: push[0], z: push[1], yaw: B.yaw, v }; lead.act('push_bed', { arg: { p: lead.local(B.x - sin(B.yaw) * 1.05, B.y + .92, B.z - cos(B.yaw) * 1.05) } }); mate.hold = { x: side[0], z: side[1], yaw: B.yaw, v }; lie();
        if (!d.via && r <= .3 && abs(off) < .12) { let t = 0; for (; t < 1; t += j.dt / 1.6) { if (!down(s.x, s.z, RULE.spot + 6)) break; B.x += sin(B.yaw) * 1.1 * j.dt; B.z += cos(B.yaw) * 1.1 * j.dt; lie(); yield; } if (t >= 1) gone = true; }
        yield;
      }
      if (gone) break; for (const m of [lead, mate]) m.act(null); D.say('환자를 싣기 전에 헬기가 움직였습니다. 다시 내려앉으세요');
    }
    globalThis.__koopSfx?.cue?.('door_close', .5, B.x, B.z); P.remove(); j.all = [lead, mate]; bed.o.visible = false; j.lie = null; for (const m of [lead, mate]) { m.hold = null; m.act(null); m.go(from[0] + cos(a0) * (m === mate ? 1.2 : 0), from[1] - sin(a0) * (m === mate ? 1.2 : 0), { speed: 1.8, near: .5, face: [s.x, s.z] }); }
    D.say('환자를 실었습니다. 병원으로 가세요'); const b = j.base; j.x = b.x; j.z = b.z; j.carry = true;
    const plate = deck(j);
    yield* until(j, () => { if (dist(b.x, b.z) < 450 && G()?.streamer?.hasTerrainAt?.(b.x, b.z) !== false) plate.next(); if (j.all.length && dist(s.x, s.z) > 260) { for (const m of j.all) m.remove(); j.all = []; } show(j, !mine() ? '헬기에 타세요' : dist(b.x, b.z) < 120 ? '병원 헬기장에 내려앉으세요' : '병원으로 가세요', b.x, b.z, b.name); if (mine() && dist(b.x, b.z) >= 120) D.line(left(j)); return !!j.pad && down(b.x, b.z, RULE.pad); });
    const quick = j.t <= j.limit; old = j.pad; j.pad = null; quit(); D.done({ base: j.pay, xp: 420, tip: quick ? j.pay * RULE.quick : 0, text: quick ? '🚁 환자를 제때 병원에 인계했습니다' : '🚁 환자를 병원에 인계했습니다' })
  }
  function quit() { const j = J; if (!j) return; J = null; told = ''; ask('', null); for (const m of j.all) m.remove(); j.bed?.dispose(); lift(j.pad); }
  function lift(p) { if (!p?.mesh) return; p.mesh.removeFromParent(); p.mesh.geometry.dispose(); p.mesh.material.map.dispose(); p.mesh.material.dispose(); if (p.solid) solidsOf(coll)?.remove(p.solid); if (p === old) old = null; } // 내린 뒤에는 떠날 때까지 둔다
  return {
    wear: uniform({ shirt: '#3f4a3c', vest: '#2c352b', slacks: '#2c352b' }), crew, offer, quit, get job() { return J; }, holding: () => !!J?.carry, get rows() { return rows; },
    begin(k) { const j = J = { ...k, dt: 0, all: [], t: 0 }; told = ''; j.tale = tale(j); },
    step(dt) {
      clock += dt; if (old && dist(old.mesh.position.x, old.mesh.position.z) > 300) lift(old); const j = J; if (!j || !dt) return; j.dt = dt; j.t += dt;
      const C = G()?.fleet; if (C && (C.currentId !== 'heli' || st.car.wrecked)) { quit(); return D.lost(st.car.wrecked ? '헬기가 부서져 임무를 마치지 못했습니다' : '헬기를 떠나 임무를 마치지 못했습니다'); }
      try { if (j.tale.next().done && J === j) quit(); } catch (e) { console.warn('[air]', e); quit(); D.lost('신고를 마쳤습니다'); }
    },
    frame(dt, now, addOb) { crew.frame(dt, addOb); },
    stop() { quit(); lift(old); crew.dispose(); mat.dispose(); },
  };
}
