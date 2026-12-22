// 번들 밖 모듈(src/main.js가 시작할 때 URL로 받음, three는 인자로)
// 스카이 슈트 비행 효과: 밤 비행 빛 궤적, 물 위를 낮게 스칠 때 물보라, 최고 속도(1000km/h, 약 마하 0.82)에서 베이퍼 콘과 소닉붐(연기처럼 퍼지는 충격파 고리, 화면 흔들림, 굉음).
// 모두 하나씩 재사용하는 메시라 켜져 있을 때만 draw call이 1~3개 늘어난다.
import { createVehicleFx } from './vehicle-fx.js'; // 탈것의 연기, 물보라, 물살

const { min: Mn, max: Mx, random: Rn, hypot: Mh } = Math;
const N = 180;

export function createFlightFx(THREE, scene) {
  // renderOrder 3: 투명 물(1~2)보다 뒤에 그려 물보라,연기 고리가 물에 덮이지 않게 한다.
  const add = o => (o.frustumCulled = false, o.visible = false, o.renderOrder = 3, scene.add(o), o);
  const mat = (o = 0) => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide });
  const pos = new Float32Array(N * 3), vel = new Float32Array(N * 3), life = new Float32Array(N), geo = new THREE.BufferGeometry();
  pos.fill(-1e4); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const spray = add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xe8f4ff, size: .55, map: dotTex(THREE), transparent: true, opacity: .8, depthWrite: false })));
  // 베이퍼 콘: 앞뒤 끝이 투명하게 사라지는 세로 그라데이션(alphaMap)이라 테두리 선이 보이지 않는다.
  const cm = mat(); cm.alphaMap = gradTex(THREE); cm.color.setHex(0xf2f6fa);
  const cone = add(new THREE.Mesh(new THREE.CylinderGeometry(.15, 2.1, 4.6, 32, 1, true).translate(0, -1.3, 0), cm));
  // 충격파: 연기 덩어리 M개가 고리로 퍼지며 커지고 옅어진다(부드러운 구름 텍스처, 사각 판 없음).
  const M = 64, rp = new Float32Array(M * 3), ra = new Float32Array(M * 2), rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
  const ring = add(new THREE.Points(rg, new THREE.PointsMaterial({ color: 0xe9edf1, size: 4, map: puffTex(THREE), transparent: true, opacity: 0, depthWrite: false })));
  const rU = new THREE.Vector3(), rV = new THREE.Vector3(), rC = new THREE.Vector3();
  const Y = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3();
  // 야간 빛 궤적: 두 발 추진기 뒤로 이어지는 띠 2개(한 메시, 가산 합성). 띠는 늘 카메라를 향하고(옆에서 봐도 납작한 판이 아님),
  // 가로로 가운데만 밝고 가장자리는 0으로 번지는 빛 무늬(map)라 테두리가 없다. 기록 H점, 끝으로 갈수록 가늘고 어둡게 사라진다.
  const H = 48, tp = new Float32Array(2 * H * 2 * 3), tc = new Float32Array(tp.length), tu = new Float32Array(2 * H * 2 * 2), hist = new Float32Array(2 * H * 3), idx = [];
  for (let r = 0; r < 2; r++) for (let i = 0; i < H - 1; i++) { const a = (r * H + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  for (let i = 0; i < 2 * H; i++) tu[i * 4 + 2] = 1;
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('color', new THREE.BufferAttribute(tc, 3)); tg.setAttribute('uv', new THREE.BufferAttribute(tu, 2)); tg.setIndex(idx);
  const trail = add(new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, map: glowTex(THREE), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })));
  const eye = new THREE.Vector3(); let sx0 = 1, sy0 = 0, sz0 = 0;
  trail.onBeforeRender = (r, s, c) => eye.setFromMatrixPosition(c.matrixWorld);
  let tOn = 0, tFill = 0, ringUp = false;
  const craftFx = createVehicleFx(THREE, scene);
  let next = 0, alive = 0, vap = 0, ringT = 9, shake = 0, boomCd = 0, ac = null;

  // 고리 시작: 중심과 고리 평면(진행 방향에 수직, 변신이면 수평)을 고정하고 덩어리마다 각도, 반경 흔들림을 뽑는다.
  function ring0(P, up) {
    ringT = 0; ringUp = up; rC.copy(P).y += 1.1;
    const n = up ? Y : dir; rU.set(n.y, n.z, n.x).cross(n).normalize(); if (rU.lengthSq() < .5) rU.set(1, 0, 0); rV.crossVectors(n, rU).normalize();
    for (let i = 0; i < M; i++) { ra[i * 2] = (i + Rn() * .6) / M * 6.2832; ra[i * 2 + 1] = .82 + Rn() * .36; }
  }

  // 문맥과 붐 소리 버퍼는 날기 시작하는 순간(슈트를 입는 장면) 미리 만든다(붐 순간에 만들면 70 ms 멈췄다)
  let bBuf = null, pp = 0;
  // 문맥은 슈트 변신 소리, 경적과 함께 쓰는 하나(globalThis.__koopAC). 만들기가 수십~수백 ms라 세션에 한 번만
  const prep = mk => { const AC = window.AudioContext; if (!AC) return null; const c = ac ||= globalThis.__koopAC || (mk ? globalThis.__koopAC = new AC() : null); if (!c) return null; if (!bBuf) { const n = c.sampleRate * 1.6 | 0, d = (bBuf = c.createBuffer(1, n, c.sampleRate)).getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Rn() * 2 - 1) * Math.exp(-i / (c.sampleRate * .35)) * (i < 300 ? i / 300 : 1); } return c; };
  function boom() {
    if (globalThis.__koopSfx?.cue?.('sonic_boom', .7, undefined, undefined, { own: true })) return; // 녹음(public/sfx), 없으면 아래 합성음
    try {
      const c = prep(1); if (!c) return; if (c.state !== 'running') c.resume?.();
      const b = bBuf, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
      f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = .55; s.buffer = b; s.connect(f).connect(g).connect(c.destination); s.start();
    } catch {}
  }

  return {
    parts: [spray, cone, ring, trail, ...craftFx.parts], craftFx, // 셰이더 예열용
    // on: 비행 중, v: 속도 벡터, P: 위치, skimY: 물 위를 스치면 수면 높이(아니면 null), max: 최고 속도. 소닉붐이 터지면 true.
    update(dt, on, P, v, skimY, max, night) {
      dt = Mn(.1, Mx(0, Number.isFinite(dt) ? dt : 0));
      craftFx.update(dt);
      if (!P || !v || !Number.isFinite(P.x + P.y + P.z + v.x + v.y + v.z)) return false;
      const sp = v.length(), max0 = Number.isFinite(max) && max > 0 ? max : 278; let boomed = false;
      boomCd -= dt;
      if (on && !bBuf && !pp) pp = setTimeout(() => { try { prep(1); } catch {} }, 0);
      // 물보라
      if (on && skimY != null && Number.isFinite(skimY) && sp > 12) {
        dir.copy(v).setY(0); if (dir.lengthSq() > 1e-6) dir.normalize(); else dir.set(0, 0, 1);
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
      if (sp > 1) dir.copy(v).normalize();
      const hot = on && sp > max0 * .97 && sp < 430; // 베이퍼 콘은 음속 근처(천음속)에서만
      if (hot && vap < .05 && boomCd <= 0) { boomCd = 5; ring0(P, false); shake = 1; boom(); boomed = true; }
      vap += ((hot ? 1 : 0) - vap) * Mn(1, dt * (hot ? 4 : 2.5));
      cone.visible = vap > .02;
      if (cone.visible) {
        cone.position.copy(P).addScaledVector(dir, .3).y += 1.1; cone.quaternion.setFromUnitVectors(Y, dir);
        cone.material.opacity = vap * (.34 + Rn() * .08); cone.scale.setScalar(.9 + Rn() * .12);
      }
      ring.visible = ringT < .9 && ring.material.opacity > .005 || ringT < .05;
      if (ring.visible) {
        ringT += dt; rC.copy(P).y += 1.1; if (!ringUp) rC.addScaledVector(dir, 8); /* 카메라(뒤 12m)에서 떨어진 앞쪽에 퍼져야 화면을 덮지 않는다 */ const t = Mn(1, ringT / .9), R = (ringUp ? 1.5 : 3) + (ringUp ? 14 : 26) * (1 - (1 - t) * (1 - t));
        for (let i = 0; i < M; i++) {
          const a = ra[i * 2], r = R * ra[i * 2 + 1], c = Math.cos(a) * r, s2 = Math.sin(a) * r, j = i * 3;
          rp[j] = rC.x + rU.x * c + rV.x * s2; rp[j + 1] = rC.y + rU.y * c + rV.y * s2 + t * 3; rp[j + 2] = rC.z + rU.z * c + rV.z * s2;
        }
        rg.attributes.position.needsUpdate = true;
        ring.material.size = (ringUp ? 2 : 3) + t * (ringUp ? 5 : 8); ring.material.opacity = .8 * (1 - t) * Mn(1, ringT * 12);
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
        const n = Mx(2, tFill);
        for (let r = 0; r < 2; r++) for (let i = 0; i < H; i++) {
          // 접선(앞뒤 점)과 카메라 방향의 외적이 띠의 가로 방향. 거의 나란하면 직전 값을 쓴다.
          const j = Mn(i, n - 1), o = r * H * 3, h = o + j * 3, a = o + Mx(0, j - 1) * 3, b = o + Mn(n - 1, j + 1) * 3;
          const tx = hist[b] - hist[a], ty = hist[b + 1] - hist[a + 1], tz = hist[b + 2] - hist[a + 2];
          const ex = eye.x - hist[h], ey = eye.y - hist[h + 1], ez = eye.z - hist[h + 2];
          let qx = ty * ez - tz * ey, qy = tz * ex - tx * ez, qz = tx * ey - ty * ex; const ql = Mh(qx, qy, qz);
          if (ql > 1e-4) { sx0 = qx / ql; sy0 = qy / ql; sz0 = qz / ql; }
          const t = j / (n - 1), q = (r * H + i) * 6, f = .85 * tOn * Mn(1, i * .5) * (1 - t) ** 1.5, w = .42 * (1 - t) ** .6 + .05;
          tp[q] = hist[h] + sx0 * w; tp[q + 1] = hist[h + 1] + sy0 * w; tp[q + 2] = hist[h + 2] + sz0 * w;
          tp[q + 3] = hist[h] - sx0 * w; tp[q + 4] = hist[h + 1] - sy0 * w; tp[q + 5] = hist[h + 2] - sz0 * w;
          // 머리는 흰빛에 가깝고 꼬리로 갈수록 푸른빛
          tc[q] = tc[q + 3] = (.4 + .45 * (1 - t)) * f; tc[q + 1] = tc[q + 4] = (.65 + .25 * (1 - t)) * f; tc[q + 2] = tc[q + 5] = f;
        }
        tg.attributes.position.needsUpdate = tg.attributes.color.needsUpdate = true;
      }
      shake = Mx(0, shake - dt * 1.6);
      return boomed;
    },
    // 변신(슈트 입기, 벗기): 몸 둘레로 퍼지는 빛 고리
    burst(P) { if (P && Number.isFinite(P.x + P.y + P.z)) ring0(P, true); },
    // 카메라 위치를 정한 뒤 호출: 소닉붐 직후 흔들림
    shakeCam(cam) { if (shake > 0 && cam?.position) { const a = shake * shake * .9; cam.position.x += (Rn() - .5) * a; cam.position.y += (Rn() - .5) * a; cam.position.z += (Rn() - .5) * a; } },
    dispose() { craftFx.dispose();
      if (pp) { clearTimeout(pp); pp = 0; }
      for (const o of [spray, cone, ring, trail]) {
        scene.remove(o);
        o.geometry?.dispose?.();
        o.material?.map?.dispose?.();
        o.material?.alphaMap?.dispose?.();
        o.material?.dispose?.();
      }
    },
  };
}

// 빛 띠 가로 무늬: 가운데 밝은 심지와 넓게 번지는 빛, 양 끝은 0(가산 합성이라 검정은 보이지 않음)
function glowTex(THREE) {
  const c = document.createElement('canvas'); c.width = 64; c.height = 1; const g = c.getContext('2d'), d = g.createImageData(64, 1);
  for (let x = 0; x < 64; x++) { const u = (x + .5) / 32 - 1, v = Mn(1, Math.exp(-u * u * 60) * .8 + Math.exp(-u * u * 7) * .45) * (1 - u * u) * 255; d.data[x * 4] = d.data[x * 4 + 1] = d.data[x * 4 + 2] = v; d.data[x * 4 + 3] = 255; }
  g.putImageData(d, 0, 0); return new THREE.CanvasTexture(c);
}

// 물방울 점: 부드러운 원형 점 텍스처(사각 점 방지)
function dotTex(THREE) {
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, '#fff'); r.addColorStop(.5, 'rgba(255,255,255,.6)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

// 연기 덩어리: 가장자리가 0으로 사라지는 원형 그라데이션 위에 작은 덩어리 몇 개를 겹친 구름 모양
function puffTex(THREE) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  for (const [x, y, r, a] of [[32, 32, 30, .8], [24, 28, 16, .5], [40, 26, 15, .45], [30, 40, 17, .45], [42, 38, 13, .4]]) {
    const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,255,255,${a})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(c);
}
// 콘 세로 그라데이션: 아래(넓은 쪽) 0, 가운데 진하고, 위(뾰족한 쪽) 0
function gradTex(THREE) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 64; const g = c.getContext('2d'), q = g.createLinearGradient(0, 64, 0, 0);
  q.addColorStop(0, '#000'); q.addColorStop(.45, '#fff'); q.addColorStop(.75, '#888'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 4, 64);
  return new THREE.CanvasTexture(c);
}
