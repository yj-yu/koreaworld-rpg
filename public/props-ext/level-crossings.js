// 건널목(railways.js가 찾은 지방 선로의 찻길 구간, 타일 상태 2): 열차가 다가오면 경보등이 깜빡이고 차단기가 내려가며, 지나가고 나면 다시 올라간다.
// trains.js가 열차를 돌릴 때마다 update(dt, trains)로 부르고, 교통(src/traffic/index.js)은 shut()의 찻길 위 점 앞에서 선다(도로교통법 24조:
// 차단기가 내려져 있거나 내려지려 할 때, 경보기가 울리는 동안 건널목에 들어가지 않는다). 열린 건널목은 open()의 점 앞에서 일시정지(24조 1항).
// 경보: 열차 머리가 건널목까지 WARN_S초(지금 속도로) 또는 WARN_MIN m 안에 들어오면 켜고, 꼬리가 CLEAR m 지나면 끈다. 차단기는 BOOM_T초에
// 수직에서 수평으로(내릴 때도 올릴 때도). 경보등은 좌우가 번갈아 FLASH_HZ로. 시간과 속도는 추정(일반적인 건널목 경보 30초 안팎).
import { uploadTransforms } from '../npc/instance-uploads.js';

export const WARN_S = 30, WARN_MIN = 60, CLEAR = 5, BOOM_T = 6, FLASH_HZ = 1, ON_RUN = 3, STEP = 2.5;
const { hypot, max, min, cos, sin, atan2, PI } = Math;

// 열차가 이 건널목을 막는가: d = 열차 머리에서 건널목까지 달리는 쪽 거리(앞 +), v 속도 m/s, len 열차 길이 m
export const shutBy = (d, v, len) => d > -(len + CLEAR) && d < max(WARN_MIN, v * WARN_S);

// run(trains.js: pts [[x, z, y], ...], D 누적 거리) 위에서 점 (x, z)의 거리 s, ON_RUN m 밖이면 -1
export function sOnRun(r, x, z) {
  let bd = ON_RUN, bs = -1;
  for (let i = 0; i + 1 < r.pts.length; i++) {
    const a = r.pts[i], b = r.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1;
    const t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), d = hypot(a[0] + dx * t - x, a[1] + dz * t - z);
    if (d < bd) { bd = d; bs = r.D[i] + t * (r.D[i + 1] - r.D[i]); }
  }
  return bs;
}

// 열차 t(trains.js: r, dir, u 달린 거리, v, len)에서 run 위 거리 s인 건널목까지 앞 거리
export const aheadOf = (t, s) => (t.dir > 0 ? s : t.r.L - s) - t.u;

// 건널목들 c = { p: [[x, y, z], ...] 찻길 위 선로 점(STEP m 간격), posts: [[x, y, z, ux, uz, len], ...] 기둥(u: 찻길 밖을 향한 선로 방향),
// x, z 가운데 }. 차단기와 경보등은 인스턴스 두 묶음(기둥이 없으면 숨김).
export function createCrossings({ THREE, scene }) {
  const CAP = 64;
  const boomGeo = new THREE.BoxGeometry(.08, 1, .08).translate(0, .5, 0);
  // 빨강 흰 줄무늬: 높이 0..1을 8칸
  boomGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(boomGeo.attributes.position.count * 3).map((_, i) => {
    const y = boomGeo.attributes.position.getY((i / 3) | 0), k = min(7, (y * 8) | 0), c = i % 3;
    return k & 1 ? .92 : [.82, .1, .08][c];
  }), 3));
  const boomMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 });
  const booms = new THREE.InstancedMesh(boomGeo, boomMat, CAP);
  const lampGeo = new THREE.BoxGeometry(.13, .32, .03), lampMat = new THREE.MeshBasicMaterial({ color: 0xff2a14 });
  const lamps = new THREE.InstancedMesh(lampGeo, lampMat, CAP);
  for (const m of [booms, lamps]) { m.count = 0; m.frustumCulled = false; m.visible = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(m); }
  booms.name = 'crossing-booms'; lamps.name = 'crossing-lamps';
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), V = new THREE.Vector3(), S = new THREE.Vector3();
  let list = [], keyed = null, clock = 0;
  const stats = { crossings: 0, shut: 0, posts: 0 };
  const phase = () => (clock * FLASH_HZ * 2 | 0) & 1;
  const draw = (arms = true, lights = true) => {
    let nb = 0, nl = 0;
    const blink = phase();
    for (const c of list) for (const [x, y, z, ux, uz, len] of c.posts) {
      if (nb >= CAP) break;
      if (arms) {
        // 기둥 길가 쪽 0.18 m, 높이 1.1 m에서 돈다: a 0 수직, 1 수평(찻길 쪽 -u로)
        const a = c.a * PI / 2, yaw = atan2(ux, uz);
        E.set(-a, yaw, 0, 'YXZ');
        booms.setMatrixAt(nb, M.compose(V.set(x - ux * .18, y + 1.1, z - uz * .18), Q.setFromEuler(E), S.set(1, len, 1)));
      }
      nb++;
      if (lights && c.on) for (const t of [-1, 1]) {
        if ((t > 0) !== !!blink || nl >= CAP) continue;
        E.set(0, atan2(ux, uz), 0, 'YXZ');
        lamps.setMatrixAt(nl++, M.compose(V.set(x + uz * .25 * t + ux * .14, y + 2.2, z - ux * .25 * t + uz * .14), Q.setFromEuler(E), S.set(1, 1, 1)));
      }
    }
    if (arms) {
      booms.count = nb; booms.visible = nb > 0;
      if (nb) uploadTransforms(booms, nb);
    }
    if (lights) {
      lamps.count = nl; lamps.visible = nl > 0;
      if (nl) uploadTransforms(lamps, nl);
    }
    stats.posts = nb;
  };
  return {
    stats, booms, lamps, get list() { return list; },
    // railways.js가 선로를 다시 만들 때: 열린 상태로 시작(같은 자리 건널목은 상태를 이어 받음)
    set(cs) {
      const old = new Map(list.map(c => [Math.round(c.x) + ',' + Math.round(c.z), c]));
      list = cs.map(c => { const o = old.get(Math.round(c.x) + ',' + Math.round(c.z)); return { ...c, a: o?.a || 0, on: o?.on || false, runS: null }; });
      keyed = null; stats.crossings = list.length; draw();
    },
    // dt 초, trains: trains.js 열차들, runs: 그 run 목록(바뀌면 건널목의 run 위 자리를 다시 셈)
    update(dt, trains, runs) {
      const blink = phase();
      clock += dt;
      if (keyed !== runs) { keyed = runs; for (const c of list) c.runS = runs.map(r => sOnRun(r, c.x, c.z)); }
      // Arm angles and warning lights change independently. The post
      // layout itself is always republished by set(), even at rest.
      let n = 0, arms = false, lights = lamps.count > 0 && blink !== phase();
      for (const c of list) {
        const angle = c.a, on = c.on;
        c.on = false;
        // 플레이어가 움직여 선로를 다시 만들면 달리던 열차는 예전 run에 남는다. 그 run 위 자리도 재서 계속 막는다
        for (const t of trains) {
          const k = runs.indexOf(t.r); let s = k < 0 ? c.old?.get(t.r) : c.runS[k];
          if (s === undefined) (c.old ||= new WeakMap()).set(t.r, s = sOnRun(t.r, c.x, c.z));
          if (s < 0) continue;
          const d = aheadOf(t, s);
          if (!shutBy(d, t.v, t.len)) continue;
          c.on = true;
          if (!c.resumeApproach) break;
          // A streamed train can first appear on the crossing, or less
          // than a full arm movement away. Catch up before the next draw.
          // With several trains the nearest arrival sets the minimum.
          if (d <= 0) { c.a = 1; break; }
          if (t.v > 0) c.a = max(c.a, 1 - d / (t.v * BOOM_T));
        }
        c.a = max(0, min(1, c.a + (c.on ? dt : -dt) / BOOM_T)); if (c.on || c.a > 0) n++;
        arms ||= c.a !== angle;
        lights ||= c.on !== on;
      }
      stats.shut = n;
      if (arms || lights) draw(arms, lights);
    },
    // 차가 들어가면 안 되는 찻길 위 점 [x, y, z](경보 중이거나 차단기가 아직 덜 올라간 건널목)
    shut() { const out = []; for (const c of list) if (c.on || c.a > .2) for (const p of c.p) out.push(p); return out; },
    // 열린 건널목의 찻길 위 점: 차는 그 앞에서 한 번 서서 확인하고 건넌다(도로교통법 24조 1항 일시정지)
    open() { const out = []; for (const c of list) if (!(c.on || c.a > .2)) for (const p of c.p) out.push(p); return out; },
    dispose() { for (const m of [booms, lamps]) m.removeFromParent(); boomGeo.dispose(); boomMat.dispose(); lampGeo.dispose(); lampMat.dispose(); },
  };
}
