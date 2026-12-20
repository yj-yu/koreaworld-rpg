// 경찰 헬기 추적 (수배 ★ traffic-meta wanted.heli 이상, src/traffic/index.js가 불러 매 프레임 update를 부른다).
// 기체는 운전할 수 있는 헬기와 같은 저폴리 모형(public/app-ext/fleet-aircraft.js createHeli, 8인승 쌍발 경량 헬기 급)을 복제해 경찰 도색만 바꾼다.
//   도색(흰 동체, 파란 지붕과 띠)은 경찰청 항공대 헬기를 본뜬 추정이다.
// 플레이어가 보는 쪽(카메라 앞, 움직이면 가는 쪽) wanted.heliAhead m 앞, 땅이나 건물 지붕 위 wanted.heliAlt m에서 좌우로 wanted.heliOrbit m씩
//   오가며 최고 wanted.heliSpeed m/s(약 220 km/h)로 따라온다. 실제 경찰 헬기는 보통 150 ~ 300 m 높이에서 추적하지만 추격 화면 안에 보이도록
//   낮추고 앞에 두었다(게임 화면을 위한 단순화).
// 몸체 등(빨간 충돌 방지 비컨 1초에 한 번, 꼬리 흰 섬광 두 번, 왼쪽 빨강과 오른쪽 초록 위치등, 배치는 추정)은 화면 크기가 일정한 빛점이라
//   멀리서도, 낮에도 어디 있는지 보인다.
// 밤에는 탐조등 빛줄기와 땅 위 빛 원(가산 혼합 두 장, 조명 추가 없음)을 플레이어에게 비춘다.
// 플레이어가 터널, 고가나 다리 아래에 있거나 수평으로 heliLose m 넘게 떨어지면 보지 못한다(시야 판정은 단순화: 건물에 가리는 것은 보지 않음).

const LIVERY = [[0x1e3a5f, 0xf2f4f7], [0xf59e0b, 0x1d4fa8], [0xeef1f6, 0x1d4fa8]];

export function createPoliceHeli({ THREE, scene, heightAt, coll = null, spec = {}, lowSpec = false }) {
  const ALT = spec.heliAlt ?? 45, ORB = spec.heliOrbit ?? 40, AHEAD = spec.heliAhead ?? 140, VMAX = spec.heliSpeed ?? 62, LOSE = spec.heliLose ?? 340;
  const { sin, cos, atan2, hypot, min, max, abs, random, PI } = Math;
  const root = new THREE.Group();
  root.name = 'police-heli'; root.visible = false;
  const own = [];
  let model = null, rotorM = null, rotorT = null, beam = null, spot = null, asked = false, roofT = 0, roof = -Infinity, cfx = 0, cfz = 1, clk = 0;
  const navs = [];
  let on = false, x = 0, y = 0, z = 0, vx = 0, vz = 0, vy = 0, yaw = 0, pitch = 0, roll = 0, orb = random() * PI * 2, lpx = NaN, lpz = NaN, pvx = 0, pvz = 0;
  const col = new THREE.Color();

  // 운전용 헬기 모형을 받아 경찰 도색으로 바꾼다(정점 색만, 같은 재질)
  function load() {
    asked = true;
    const g = globalThis.__game;
    Promise.resolve(g?.ensureFleet?.()).then(f => f?.model?.('heli')).then(m => {
      if (!m || model) return;
      m.traverse(o => {
        if (!o.isMesh) return;
        const geo = o.geometry.clone(), c = geo.attributes.color;
        if (c) for (let i = 0; i < c.count; i++) {
          col.setRGB(c.getX(i), c.getY(i), c.getZ(i));
          for (const [a, b] of LIVERY) if (near(col, a)) { col.setHex(b); c.setXYZ(i, col.r, col.g, col.b); break; }
        }
        o.geometry = geo; own.push(geo); o.castShadow = !lowSpec;
      });
      rotorM = m.children[1] || null; rotorT = m.children[2] || null;
      model = m; root.add(m); navLights();
    }).catch(() => {});
  }
  const _c = new THREE.Color();
  const near = (c, hex) => { _c.setHex(hex); return abs(c.r - _c.r) + abs(c.g - _c.g) + abs(c.b - _c.b) < 0.03; };

  // 몸체 등: 빛점 텍스처 하나를 같이 쓴다. [색, 자리 x y z(모형 기준, 앞 +z, 왼쪽 +x), 깜박임 0 늘 1 비컨 2 섬광, 크기]
  function navLights() {
    if (typeof document === 'undefined' || !THREE.Sprite) return;
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
    const tex = new THREE.CanvasTexture(c); own.push(tex);
    for (const [hex, px, py, pz, k, sz] of [[0xff2a1a, 0, 2.05, -1.6, 1, 0.022], [0xff2a1a, 0, -0.05, 0.4, 1, 0.018], [0xffffff, 0, 1.4, -7.4, 2, 0.026],
      [0xff3020, 1.25, 0.9, 0.6, 0, 0.012], [0x30ff60, -1.25, 0.9, 0.6, 0, 0.012]]) {
      const mt = new THREE.SpriteMaterial({ map: tex, color: hex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: false, fog: false });
      const sp = new THREE.Sprite(mt);
      sp.raycast = () => {}; // The navigation lights are display only, including on camera-less ground queries.
      sp.position.set(px, py, pz); sp.scale.setScalar(sz); sp.renderOrder = 4; sp.userData.k = k; sp.userData.sz = sz;
      own.push(mt); navs.push(sp); root.add(sp);
    }
  }
  function lights() {
    const bm = new THREE.MeshBasicMaterial({ color: 0xfff4d6, transparent: true, opacity: 0.09, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: true });
    const bg = new THREE.CylinderGeometry(0, 1, 1, 18, 1, true).translate(0, -0.5, 0);
    beam = new THREE.Mesh(bg, bm); beam.frustumCulled = false; beam.renderOrder = 3;
    const sm = new THREE.MeshBasicMaterial({ color: 0xfff1cf, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    const sg = new THREE.CircleGeometry(1, 28).rotateX(-PI / 2);
    spot = new THREE.Mesh(sg, sm); spot.renderOrder = 3;
    own.push(bg, bm, sg, sm);
    scene.add(beam, spot);
  }

  const _q = new THREE.Quaternion(), _d = new THREE.Vector3(), _dn = new THREE.Vector3(0, -1, 0);
  // 반환: 헬기가 지금 플레이어를 보고 있는가
  function update(dt, px, py, pz, want, night, hidden) {
    if (!dt) return false;
    if (want && !on) {
      on = true;
      if (!root.visible) {
        // 멀리(약 800 m) 하늘에서 들어온다
        const a = random() * PI * 2;
        x = px + sin(a) * 800; z = pz + cos(a) * 800; y = heightAt(px, pz) + ALT + 40; vx = vz = vy = 0;
        root.visible = true; if (!root.parent) scene.add(root);
      }
      if (!asked) load();
    } else if (!want) on = false;
    if (!root.visible) return false;
    // 플레이어 속도(앞질러 겨냥)
    if (lpx === lpx) { const k = min(1, dt * 2); pvx += ((px - lpx) / dt - pvx) * k; pvz += ((pz - lpz) / dt - pvz) * k; }
    lpx = px; lpz = pz;
    let tx, tz, ty;
    if (on) {
      orb += dt * 0.25;
      // 보는 쪽: 움직이면 가는 쪽, 서 있으면 카메라 앞(천천히 따라 돈다)
      const pv = hypot(pvx, pvz), cam = globalThis.__game?.camera;
      let fx = cfx, fz = cfz;
      if (pv > 6) { fx = pvx / pv; fz = pvz / pv; }
      else if (cam?.matrixWorld) { const e = cam.matrixWorld.elements, L = hypot(e[8], e[10]); if (L > 0.1) { fx = -e[8] / L; fz = -e[10] / L; } }
      const k = min(1, dt * 0.8); cfx += (fx - cfx) * k; cfz += (fz - cfz) * k;
      const cl = hypot(cfx, cfz) || 1, ux = cfx / cl, uz = cfz / cl, side = sin(orb) * ORB;
      const lead = min(1.5, 60 / max(1, pv));
      tx = px + ux * AHEAD - uz * side + pvx * lead; tz = pz + uz * AHEAD + ux * side + pvz * lead;
      // 지붕 위로 25 m는 띄운다(0.5초마다 헬기 자리와 가려는 자리 지붕을 본다)
      if ((roofT -= dt) <= 0 && coll?.roofAt) { roofT = 0.5; roof = max(coll.roofAt(tx, tz, Infinity), coll.roofAt(x, z, Infinity)); }
      ty = max(max(heightAt(px, pz), py) + ALT, heightAt(tx, tz) + ALT, roof + 25);
    } else {
      // 수배가 내려가면 멀리 떠난다
      const a = atan2(x - px, z - pz);
      tx = x + sin(a) * 400; tz = z + cos(a) * 400; ty = y + 30;
      if (hypot(x - px, z - pz) > 1400) { root.visible = false; if (beam) beam.visible = spot.visible = false; return false; }
    }
    ty = max(ty, heightAt(x, z) + ALT * 0.8);
    // 원하는 속도로 가속 한도(약 6 m/s², 추정) 안에서 맞춘다
    // 플레이어 속도에 자리 차이를 더한 속도(앞먹임, 예전처럼 자리 차이만 보면 지나쳐 출렁였다)
    let dvx = (on ? pvx : 0) + (tx - x) * 0.35, dvz = (on ? pvz : 0) + (tz - z) * 0.35;
    const dv = hypot(dvx, dvz), cap = on ? VMAX : VMAX * 0.7;
    if (dv > cap) { dvx *= cap / dv; dvz *= cap / dv; }
    const ax = dvx - vx, az = dvz - vz, aa = hypot(ax, az), lim = 7 * dt;
    const s = aa > lim ? lim / aa : 1;
    vx += ax * s; vz += az * s; vy += ((ty - y) * 0.4 - vy) * min(1, dt * 1.5);
    x += vx * dt; z += vz * dt; y += vy * dt;
    const sp = hypot(vx, vz);
    // 빠르면 진행 방향, 느리면 플레이어 쪽을 본다. 앞으로 갈수록 기수를 숙이고 돌 때 기운다
    const want2 = sp > 12 ? atan2(vx, vz) : atan2(px - x, pz - z);
    let dy = want2 - yaw; dy -= Math.round(dy / (PI * 2)) * PI * 2;
    yaw += dy * min(1, dt * 1.2);
    const fw = vx * sin(yaw) + vz * cos(yaw), lat = (ax * cos(yaw) - az * sin(yaw)) / max(dt, 1e-3);
    pitch += (min(0.28, max(-0.2, fw / VMAX * 0.26)) - pitch) * min(1, dt * 2);
    roll += (min(0.35, max(-0.35, -lat * 0.04)) - roll) * min(1, dt * 2);
    root.position.set(x, y, z);
    // 모형의 앞은 +z(fleet-aircraft 로프트 앞 z 2.62)
    root.rotation.set(0, 0, 0); root.rotateY(yaw); root.rotateX(pitch); root.rotateZ(roll);
    if (rotorM) rotorM.rotation.y += 26 * dt;
    if (rotorT) rotorT.rotation.x += 34 * dt;
    // 몸체 등: 밤에 밝고 낮에는 작고 옅게. 비컨은 1초에 한 번, 꼬리 섬광은 1.2초에 두 번
    clk += dt;
    for (const n of navs) {
      const k = n.userData.k, b = k === 1 ? (clk % 1 < 0.16 ? 1 : 0) : k === 2 ? (clk % 1.2 < 0.06 || (clk % 1.2 > 0.18 && clk % 1.2 < 0.24) ? 1 : 0) : 1;
      n.visible = b > 0; n.material.opacity = 0.55 + night * 0.45; n.scale.setScalar(n.userData.sz * (0.7 + night * 0.5));
    }
    const hd = hypot(px - x, pz - z), sees = on && !hidden && hd < LOSE;
    // 밤 탐조등
    const lit = sees && night > 0.35;
    if (lit && !beam) lights();
    if (beam) {
      beam.visible = spot.visible = lit;
      if (lit) {
        const gy = max(heightAt(px, pz), py - 1) + 0.12;
        _d.set(px - x, gy - (y - 1.2), pz - z);
        const L = _d.length(), r = 3.5 + L * 0.045;
        beam.position.set(x, y - 1.2, z); beam.quaternion.copy(_q.setFromUnitVectors(_dn, _d.normalize())); beam.scale.set(r, L, r);
        spot.position.set(px, gy, pz); spot.scale.setScalar(r * 1.05);
      }
    }
    return sees;
  }

  return {
    update,
    get active() { return root.visible; },
    get pos() { return root.visible ? { x, y, z } : null; },
    dispose() {
      root.removeFromParent(); beam?.removeFromParent(); spot?.removeFromParent();
      for (const o of own) o.dispose?.();
      own.length = 0; model = null;
    },
  };
}
