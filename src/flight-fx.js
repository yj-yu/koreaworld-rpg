// 아이언맨 비행 효과: 밤 비행 빛 궤적, 물 위를 낮게 스칠 때 물보라, 최고 속도(1000km/h, 약 마하 0.82)에서 베이퍼 콘과 소닉붐(충격파 고리, 화면 흔들림, 굉음).
// 모두 하나씩 재사용하는 메시라 켜져 있을 때만 draw call이 1~3개 늘어난다.
const { min: Mn, max: Mx, random: Rn, hypot: Mh } = Math;
const N = 180;

export function createFlightFx(THREE, scene) {
  const add = o => (o.frustumCulled = false, o.visible = false, scene.add(o), o);
  const mat = (o = 0) => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });
  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N), geo = new THREE.BufferGeometry();
  pos.fill(-1e4); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const spray = add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xe8f4ff, size: .55, map: dotTex(THREE), transparent: true, opacity: .8, depthWrite: false })));
  const cone = add(new THREE.Mesh(new THREE.CylinderGeometry(.15, 1.9, 4.2, 28, 1, true).translate(0, -1.2, 0), mat()));
  const ring = add(new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .25, 40, 1, true).rotateX(Math.PI / 2), mat()));
  const Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), dir = new THREE.Vector3();
  // 야간 빛 궤적: 두 발 추진기 뒤로 이어지는 띠 2개(한 메시, 가산 합성). 기록 H점, 오래될수록 가늘고 어두워진다.
  const H = 48, tp = new Float32Array(2 * H * 2 * 3), tc = new Float32Array(tp.length), hist = new Float32Array(2 * H * 3), idx = [];
  for (let r = 0; r < 2; r++) for (let i = 0; i < H - 1; i++) { const a = (r * H + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('color', new THREE.BufferAttribute(tc, 3)); tg.setIndex(idx);
  const trail = add(new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
  let tOn = 0, tFill = 0, ringUp = false;
  let next = 0, alive = 0, vap = 0, ringT = 9, shake = 0, boomCd = 0, ac = null;

  function boom() {
    const AC = window.AudioContext; if (!AC) return;
    try {
      const c = ac ||= new AC(); if (c.state !== 'running') c.resume?.();
      const n = c.sampleRate * 1.6 | 0, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Rn() * 2 - 1) * Math.exp(-i / (c.sampleRate * .35)) * (i < 300 ? i / 300 : 1);
      const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = .55; s.buffer = b; s.connect(f).connect(g).connect(c.destination); s.start();
    } catch {}
  }

  return {
    // on: 비행 중, v: 속도 벡터, P: 위치, skimY: 물 위를 스치면 수면 높이(아니면 null), max: 최고 속도. 소닉붐이 터지면 true.
    update(dt, on, P, v, skimY, max, night) {
      const sp = v.length(); let boomed = false;
      boomCd -= dt;
      // 물보라
      if (on && skimY != null && sp > 12) {
        dir.copy(v).setY(0).normalize();
        for (let k = Mn(14, sp * dt * 2.5 + 1 | 0); k-- > 0;) {
          const i = next, j = i * 3; next = (next + 1) % N; life[i] = .7 + Rn() * .5;
          pos[j] = P.x - dir.x * 1.5 + (Rn() - .5) * 2; pos[j + 1] = skimY + .2; pos[j + 2] = P.z - dir.z * 1.5 + (Rn() - .5) * 2;
          const s = Mn(30, sp * .18);
          vel[j] = -dir.x * s * .4 + (Rn() - .5) * s * .6; vel[j + 1] = 3 + Rn() * Mn(9, sp * .08); vel[j + 2] = -dir.z * s * .4 + (Rn() - .5) * s * .6;
        }
      }
      alive = 0;
      for (let i = 0; i < N; i++) {
        if (life[i] <= 0) continue; const j = i * 3;
        if ((life[i] -= dt) <= 0) { pos[j + 1] = -1e4; continue; }
        alive++; vel[j + 1] -= 14 * dt; pos[j] += vel[j] * dt; pos[j + 1] += vel[j + 1] * dt; pos[j + 2] += vel[j + 2] * dt;
      }
      spray.visible = alive > 0; if (alive) geo.attributes.position.needsUpdate = true;
      // 베이퍼 콘과 소닉붐
      const hot = on && sp > max * .97;
      if (hot && vap < .05 && boomCd <= 0) { boomCd = 5; ringT = 0; ringUp = false; shake = 1; boom(); boomed = true; }
      vap += ((hot ? 1 : 0) - vap) * Mn(1, dt * (hot ? 4 : 2.5));
      if (sp > 1) dir.copy(v).normalize();
      cone.visible = vap > .02;
      if (cone.visible) {
        cone.position.copy(P).addScaledVector(dir, .3).y += 1.1; cone.quaternion.setFromUnitVectors(Y, dir);
        cone.material.opacity = vap * (.16 + Rn() * .05); cone.scale.setScalar(.9 + Rn() * .12);
      }
      ring.visible = ringT < .9;
      if (ring.visible) {
        ringT += dt; ring.position.copy(P).y += 1.1; ring.quaternion.setFromUnitVectors(Z, ringUp ? Y : dir);
        ring.scale.setScalar(2 + ringT * 70); ring.material.opacity = Mx(0, .7 * (1 - ringT / .9));
      }
      // 빛 궤적: 밤에 시속 150km 넘게 날 때
      const tr = on && night && sp > 42;
      tOn += ((tr ? 1 : 0) - tOn) * Mn(1, dt * 3);
      trail.visible = tOn > .02;
      if (!tr && tOn <= .02) tFill = 0;
      if (trail.visible) {
        const sx = dir.z, sz = -dir.x, sl = Mh(sx, sz) || 1;
        hist.copyWithin(3, 0, H * 3 - 3); hist.copyWithin(H * 3 + 3, H * 3, 2 * H * 3 - 3);
        for (let r = 0; r < 2; r++) { const o = r * H * 3, k = (r ? .32 : -.32) / sl; hist[o] = P.x - dir.x * 1.1 + sx * k; hist[o + 1] = P.y + .9 - dir.y * 1.1; hist[o + 2] = P.z - dir.z * 1.1 + sz * k; }
        tFill = Mn(H, tFill + 1);
        for (let r = 0; r < 2; r++) for (let i = 0; i < H; i++) {
          const j = Mn(i, tFill - 1), h = (r * H + j) * 3, q = (r * H + i) * 6, f = (1 - i / H) * tOn, w = .3 * (1 - i / H) + .04;
          tp[q] = tp[q + 3] = hist[h]; tp[q + 1] = hist[h + 1] + w; tp[q + 4] = hist[h + 1] - w; tp[q + 2] = tp[q + 5] = hist[h + 2];
          tc[q] = tc[q + 3] = .55 * f; tc[q + 1] = tc[q + 4] = .8 * f; tc[q + 2] = tc[q + 5] = f;
        }
        tg.attributes.position.needsUpdate = tg.attributes.color.needsUpdate = true;
      }
      shake = Mx(0, shake - dt * 1.6);
      return boomed;
    },
    // 변신(슈트 입기, 벗기): 몸 둘레로 퍼지는 빛 고리
    burst() { ringT = .25; ringUp = true; },
    // 카메라 위치를 정한 뒤 호출: 소닉붐 직후 흔들림
    shakeCam(cam) { if (shake > 0) { const a = shake * shake * .9; cam.position.x += (Rn() - .5) * a; cam.position.y += (Rn() - .5) * a; cam.position.z += (Rn() - .5) * a; } },
  };
}

// 물방울 점: 부드러운 원형 점 텍스처(사각 점 방지)
function dotTex(THREE) {
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, '#fff'); r.addColorStop(.5, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}
