// 지상 철도 선로 (public/data/railways.json, scripts/build-railways.mjs, OSM via Overture, ODbL). 번들 밖 모듈, sign-extras.js createTowerNames가 불러온다.
// 선로: 자갈 노반(윗면에 0.6 m 간격 콘크리트 침목 무늬, 셰이더) + 레일 2줄(표준궤 1,435 mm). 차도 안 건널목은 레일만.
// 고가: 상판(폭 5.2 m, 거더 높이 1.8 m), 양옆 방호벽, 25 m마다 교각과 머리(땅과 3 m 넘게 떨어진 곳). 높이,교각 간격은 추정.
// 전차선: 전주(실제 OSM 점 또는 50 m마다 추정) InstancedMesh, 전차선,조가선 2가닥 LineSegments.
// 메시 3개(그리기 3번). 플레이어 1.5 km 안만, 250 m 움직이면 다시 만든다. 땅 높이가 늦게 오면(지형 타일) 2초마다 확인해 다시 만든다.
const R = 1500, STEP = 5, GAUGE = .7175, CL = 1.3;
const C_BAL = [.37, .345, .315], C_RAIL = [.46, .44, .42], C_RAILT = [.72, .71, .70], C_CON = [.60, .60, .58], C_CON2 = [.50, .50, .49];

function mastGeo(THREE) {
  const P = [], I = [];
  const box = (x0, y0, z0, x1, y1, z1) => {
    const o = P.length / 3;
    for (const [x, y, z] of [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]]) P.push(x, y, z);
    for (const f of [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]]) I.push(o + f[0], o + f[1], o + f[2], o + f[0], o + f[2], o + f[3]);
  };
  box(-.16, -.4, -.16, .16, 7.6, .16); // 기둥 (H형강을 상자로)
  box(-.05, 6.55, 0, .05, 6.65, 2.9); // 위 팔(조가선)
  box(-.04, 5.4, 0, .04, 5.48, 2.9); // 아래 팔(전차선 당김)
  box(-.03, 5.48, 2.75, .03, 6.55, 2.85); // 팔 끝 세로대
  box(-.45, -.4, -.45, .45, .3, .45); // 기초
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
  const n = g.toNonIndexed(); n.computeVertexNormals(); g.dispose(); return n;
}

export function createRailways({ THREE }, scene, heightAt) {
  let D = null, key = '', mesh = null, masts = null, wires = null, probes = [], lastProbe = 0;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, metalness: 0, side: THREE.DoubleSide });
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aR;varying vec2 vR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=aR;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vR;').replace('#include <color_fragment>', `#include <color_fragment>
if(abs(vR.y)<5.){float fu=fract(vR.x/.6),aw=clamp(fwidth(vR.x)*1.2,.0,1.),sl=mix(step(fu,.4),.4,clamp(aw*2.-.3,0.,1.))*step(abs(vR.y),1.3);
float n=fract(sin(dot(floor(vR*vec2(6.,6.)),vec2(12.9898,78.233)))*43758.5453);
diffuseColor.rgb=mix(diffuseColor.rgb*(.86+.28*n*(1.-clamp(aw*3.,0.,1.))),vec3(.58,.57,.54),sl);
float rw=max(fwidth(vR.y),.035),rl=clamp((.07-abs(abs(vR.y)-${GAUGE})+rw)/(2.*rw),0.,1.)*min(1.,.07/rw);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.5,.48,.46),rl);}`);
  };
  mat.customProgramCacheKey = () => 'railways-v1';
  const mgeo = mastGeo(THREE), mmat = new THREE.MeshStandardMaterial({ color: 0x8a8e90, metalness: .3, roughness: .6, side: THREE.DoubleSide });
  const lmat = new THREE.LineBasicMaterial({ color: 0x2c2f33 });
  fetch(new URL('data/railways.json', document.baseURI)).then(r => r.json()).then(j => { D = j; key = ''; }, () => {});
  const tracksOf = (px, pz) => {
    const out = [], gx0 = Math.floor((px - R - 200) / 1000), gx1 = Math.floor((px + R) / 1000), gz0 = Math.floor((pz - R - 200) / 1000), gz1 = Math.floor((pz + R) / 1000);
    for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) for (const [cls, a] of D.t[gx + ',' + gz] || []) {
      const p = []; let x = 0, z = 0, s = 0;
      for (let i = 0; i < a.length; i += 3) { x += a[i]; z += a[i + 1]; s += a[i + 2]; p.push([x / 10, z / 10, (s >> 2) / 10, s & 3]); }
      if ((p[0][0] - px) ** 2 + (p[0][1] - pz) ** 2 < (R + 200) ** 2) out.push([cls, p]);
    }
    return out;
  };
  const gnd = (x, z, y) => { const h = heightAt(x, z); return Number.isFinite(h) ? h : y; };
  const clear = () => {
    for (const o of [mesh, wires]) { o?.removeFromParent(); o?.geometry.dispose(); }
    masts?.removeFromParent(); masts?.dispose(); mesh = masts = wires = null;
  };
  const build = (px, pz) => {
    clear(); probes = [];
    const P = [], C = [], A = [], I = [], W = [];
    const quad = (a, b, c, d, col, r0 = [0, 9], r1 = r0, r2 = r1, r3 = r0) => {
      const o = P.length / 3; P.push(...a, ...b, ...c, ...d); for (let k = 0; k < 4; k++) C.push(...col); A.push(...r0, ...r1, ...r2, ...r3); I.push(o, o + 1, o + 2, o, o + 2, o + 3);
    };
    for (const [, p] of tracksOf(px, pz)) {
      // 가까운 조각(500 m 안)만 5 m 간격,레일 입체,노반 비탈. 먼 조각은 10 m 간격, 레일은 노반 셰이더 줄로
      const d0 = Math.hypot(p[0][0] - px, p[0][1] - pz), near = d0 < 500, step = near ? STEP : 10, slope = d0 < 1000;
      // 다시 나눈 점: [x, z, y, 상태, 거리]
      const S = []; let dist = 0;
      for (let i = 0; i < p.length; i++) {
        if (i) {
          const a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / step));
          for (let k = 1; k <= n; k++) {
            const f = k / n, x = a[0] + (b[0] - a[0]) * f, z = a[1] + (b[1] - a[1]) * f, yi = a[2] + (b[2] - a[2]) * f, br = a[3] == 1 || b[3] == 1;
            S.push([x, z, br ? yi : gnd(x, z, yi), br ? 1 : f < .5 ? a[3] : b[3], dist + L * f]);
          }
          dist += L;
        } else S.push([p[0][0], p[0][1], p[0][3] == 1 ? p[0][2] : gnd(p[0][0], p[0][1], p[0][2]), p[0][3], 0]);
      }
      if (p[0][3] != 1) probes.push([p[0][0], p[0][1], S[0][2]]);
      let lastPier = -99;
      for (let i = 0; i + 1 < S.length; i++) {
        const a = S[i], b = S[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = dz / L, nz = -dx / L;
        const O = (s, o, dy) => [s[0] + nx * o, s[2] + dy, s[1] + nz * o];
        const road = a[3] == 2 && b[3] == 2, br = a[3] == 1 || b[3] == 1, top = road ? .05 : .3;
        if (!road) {
          // 자갈 노반: 윗면(침목 무늬) + 양쪽 비탈
          quad(O(a, -CL - .1, top), O(a, CL + .1, top), O(b, CL + .1, top), O(b, -CL - .1, top), C_BAL, [a[4], -CL - .1], [a[4], CL + .1], [b[4], CL + .1], [b[4], -CL - .1]);
          if (slope) for (const sd of [-1, 1]) {
            const lo = br ? 0 : -.6;
            if (sd < 0) quad(O(a, -2.3, lo), O(a, -CL - .1, top), O(b, -CL - .1, top), O(b, -2.3, lo), C_BAL);
            else quad(O(a, CL + .1, top), O(a, 2.3, lo), O(b, 2.3, lo), O(b, CL + .1, top), C_BAL);
          }
        }
        // 레일 2줄: 윗면 + 양 옆면
        const rt = top + .17, rb = top;
        if (near || road) for (const g of [-GAUGE, GAUGE]) {
          quad(O(a, g - .035, rt), O(a, g + .035, rt), O(b, g + .035, rt), O(b, g - .035, rt), C_RAILT);
          quad(O(a, g - .035, rb), O(a, g - .035, rt), O(b, g - .035, rt), O(b, g - .035, rb), C_RAIL);
          quad(O(a, g + .035, rt), O(a, g + .035, rb), O(b, g + .035, rb), O(b, g + .035, rt), C_RAIL);
        }
        if (br) {
          // 상판: 위 가장자리, 옆 거더, 밑면, 방호벽(안,밖,위)
          quad(O(a, -2.6, 0), O(a, -2.3, 0), O(b, -2.3, 0), O(b, -2.6, 0), C_CON); quad(O(a, 2.3, 0), O(a, 2.6, 0), O(b, 2.6, 0), O(b, 2.3, 0), C_CON);
          quad(O(a, -2.6, -1.8), O(a, -2.6, 1), O(b, -2.6, 1), O(b, -2.6, -1.8), C_CON2);
          quad(O(a, 2.6, 1), O(a, 2.6, -1.8), O(b, 2.6, -1.8), O(b, 2.6, 1), C_CON2);
          quad(O(a, 2.6, -1.8), O(a, -2.6, -1.8), O(b, -2.6, -1.8), O(b, 2.6, -1.8), C_CON2);
          quad(O(a, -2.4, 1), O(a, -2.4, 0), O(b, -2.4, 0), O(b, -2.4, 1), C_CON); quad(O(a, 2.4, 0), O(a, 2.4, 1), O(b, 2.4, 1), O(b, 2.4, 0), C_CON);
          quad(O(a, -2.6, 1), O(a, -2.4, 1), O(b, -2.4, 1), O(b, -2.6, 1), C_CON); quad(O(a, 2.4, 1), O(a, 2.6, 1), O(b, 2.6, 1), O(b, 2.4, 1), C_CON);
          // 교각
          const g0 = gnd(a[0], a[1], a[2]);
          if (a[2] - g0 > 3 && a[4] - lastPier >= 25) {
            lastPier = a[4];
            const col = (o0, o1, d0, d1, y0, y1, c) => {
              const ux = dx / L, uz = dz / L, Q = (o, d, y) => [a[0] + nx * o + ux * d, y, a[1] + nz * o + uz * d];
              quad(Q(o0, d0, y0), Q(o1, d0, y0), Q(o1, d0, y1), Q(o0, d0, y1), c); quad(Q(o1, d1, y0), Q(o0, d1, y0), Q(o0, d1, y1), Q(o1, d1, y1), c);
              quad(Q(o0, d1, y0), Q(o0, d0, y0), Q(o0, d0, y1), Q(o0, d1, y1), c); quad(Q(o1, d0, y0), Q(o1, d1, y0), Q(o1, d1, y1), Q(o1, d0, y1), c);
              quad(Q(o0, d0, y0), Q(o0, d1, y0), Q(o1, d1, y0), Q(o1, d0, y0), c);
            };
            col(-.8, .8, -.7, .7, g0 - .5, a[2] - 3, C_CON2);
            col(-2.4, 2.4, -.9, .9, a[2] - 3, a[2] - 1.8, C_CON);
          }
        }
        // 전차선(땅,상판 위 5.45 m, 레일 윗면 위 약 5 m), 조가선(6.6 m). 전주 팔 높이와 같음, 처짐은 생략
        W.push(a[0], a[2] + 5.45, a[1], b[0], b[2] + 5.45, b[1], a[0], a[2] + 6.6, a[1], b[0], b[2] + 6.6, b[1]);
      }
    }
    if (I.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aR', new THREE.Float32BufferAttribute(A, 2));
      g.setIndex(new THREE.BufferAttribute(P.length / 3 > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.computeVertexNormals();
      mesh = new THREE.Mesh(g, mat); mesh.name = 'railways'; mesh.frustumCulled = false; mesh.receiveShadow = true; scene.add(mesh);
    }
    if (W.length) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(W, 3));
      wires = new THREE.LineSegments(g, lmat); wires.name = 'railway-wires'; wires.frustumCulled = false; scene.add(wires);
    }
    const ms = [];
    const gx0 = Math.floor((px - R) / 1000), gx1 = Math.floor((px + R) / 1000), gz0 = Math.floor((pz - R) / 1000), gz1 = Math.floor((pz + R) / 1000);
    for (let gx = gx0; gx <= gx1; gx++) for (let gz = gz0; gz <= gz1; gz++) for (const m of D.m[gx + ',' + gz] || []) if ((m[0] - px) ** 2 + (m[1] - pz) ** 2 < R * R) ms.push(m);
    if (ms.length) {
      masts = new THREE.InstancedMesh(mgeo, mmat, ms.length); masts.name = 'railway-masts'; masts.frustumCulled = false;
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
      // 전주 받침 높이: 지상은 땅, 고가 위는 저장된 상판 높이(땅보다 3 m 넘게 높으면)
      ms.forEach((m, i) => { const g = gnd(m[0], m[1], m[2]), y = m[2] - g > 3 ? m[2] : g; masts.setMatrixAt(i, m4.compose(v.set(m[0], y, m[1]), q.setFromAxisAngle(up, m[3]), one)); });
      scene.add(masts);
    }
  };
  return {
    update(px, pz) {
      if (!D) return;
      const k = Math.round(px / 250) + ',' + Math.round(pz / 250);
      if (k != key) { key = k; build(px, pz); lastProbe = performance.now(); return; }
      const now = performance.now();
      if (now - lastProbe > 2000) {
        lastProbe = now;
        if (probes.some(([x, z, y]) => Math.abs(gnd(x, z, y) - y) > .5 && Math.abs(gnd(x, z, y) - y) < 200)) build(px, pz);
      }
    },
    dispose() { clear(); mgeo.dispose(); mmat.dispose(); mat.dispose(); lmat.dispose(); D = null; },
  };
}
