// 문형 도로 안내표지판(highway-gantry) 실제 행선지 글자
// - 행선지: public/data/guide-sign-dests.json (scripts/build-guide-sign-dests.mjs, 자치구 중심, 수도권 시청, 한강 교량, 지하철역 실제 좌표)
// - 표지판마다 위치와 진행 방향으로 고릅니다(도로표지 규칙처럼 가까운 지점 + 먼 중요지 두 곳, 위 국문 아래 영문).
//   왼쪽 판 = 직진 방향, 오른쪽 판 = 우회전 방향. 양면 표지판이라 반대 방향 운전자는 반대쪽 행선지를 봅니다.
// - 글자는 간판과 같은 공용 글리프 아틀라스(src/sign-glyphs.js) 재질 1개, 보이는 표지판 전체가 메시 1개(Draw Call 1)
import * as THREE from '../three-ns.js';
import { getSignAtlas, getSignMaterial } from '../sign-glyphs.js';

// highway-gantry.glb 판면 치수(scripts/blender/gen_seoul_road_racing.py): 판 중심 x = ±4.25, 판면 중심 높이 7.52, 녹색 면 반폭 3.44, 앞면 z = ±0.47
const PANEL_X = 4.25, PANEL_Y = 7.52, FIELD_HW = 3.2, FACE_Z = .53;

// 한 줄 글자(행선지 사이는 가운뎃점 대신 넓은 빈칸)를 판 위 가운데에 폭 hw 안으로 맞춰 넣음. 판의 오른쪽 = (nz, -nx)
const line = (atlas, uv, P, U, I, text, cx, cz, nx, nz, hw, y0, h) => {
  const sl = [...text].map(ch => atlas.glyph(ch)), q = h / .78;
  let adv = 0;
  for (const t of sl) adv += atlas.adv(t);
  const k = Math.min(1, hw * 2 / (adv * h)) * h;
  let pen = -adv * k / 2;
  for (const t of sl) {
    const a = atlas.adv(t) * k, cu = pen + a / 2, v = P.length / 3;
    pen += a;
    if (!t) continue;
    atlas.uv(t, uv);
    for (const [e, y] of [[-1, 0], [1, 0], [1, q], [-1, q]]) { const w = cu + e * q * k / h / 2; P.push(cx + nz * w, y0 + h / 2 - q / 2 + y, cz - nx * w); }
    U.push(uv[0], uv[3], uv[2], uv[3], uv[2], uv[1], uv[0], uv[1]);
    I.push(v, v + 1, v + 2, v, v + 2, v + 3);
  }
};

const legendMesh = (atlas, P, U, I, name, col = [1, 1, 1], em = .7) => {
  atlas.flush();
  const geo = new THREE.BufferGeometry(), n = P.length / 3;
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => col[i % 3]), 3));
  geo.setAttribute('aSgEm', new THREE.BufferAttribute(new Float32Array(n).fill(em), 1));
  geo.setIndex(I);
  geo.computeVertexNormals();
  return Object.assign(new THREE.Mesh(geo, getSignMaterial()), { name, userData: { isSign: 1 } });
};

// 옥상 광고판(seoul-rooftop-sign, rooftop-props 슬롯 19, 위치 자체가 절차적 추정) 판면 글자: 그 건물 주변 25m 안 실제 상가 간판 상호 하나(입주 상호라는 근거 없음, 추정)
//   판면(glb): 로컬 z = 0.5, x ±4.42, y 1.92~5.36. bs: [{ x, y, z, yaw, s }], names: [[x, z, , name], ...] (간판 메시 userData.signInfo)
export function createRoofBillboards(host) {
  let mesh = null, key = '';
  const atlas = getSignAtlas(), uv = [0, 0, 0, 0];
  return {
    update(bs, names) {
      const k = bs.map(b => `${b.x | 0},${b.z | 0}`).join() + names.length, H = host();
      if (k == key) return;
      key = k;
      mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null;
      if (!bs.length || !names.length || !H) return;
      const P = [], U = [], I = [], used = new Set();
      for (const b of bs) {
        let best = null, bd = 625;
        for (const n of names) { const d = (n[0] - b.x) ** 2 + (n[1] - b.z) ** 2, L = n[3].length; if (d < bd && L >= 2 && L <= 9 && !used.has(n[3])) { bd = d; best = n[3]; } }
        if (!best) continue;
        used.add(best);
        const s = Math.sin(b.yaw), c = Math.cos(b.yaw);
        line(atlas, uv, P, U, I, best, b.x + s * .53 * b.s, b.z + c * .53 * b.s, s, c, 3.9 * b.s, b.y + 2.75 * b.s, 1.7 * b.s);
      }
      if (P.length) H.add(mesh = legendMesh(atlas, P, U, I, 'roof-billboard-legends'));
    },
    dispose() { mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null; },
  };
}

// 행선지 고르기: 진행 방향 (dx, dz) 기준 각도 구간 [a0, a1](도, 오른쪽 +). 가까운 지점(4.5km 안) 하나 + 먼 중요지(시,구,교량,환승역) 하나
export function pickDests(D, x, z, dx, dz, a0, a1, skip = []) {
  const near = [], far = [], m = (a0 + a1) / 2, by = (p, q) => p[0] - q[0];
  for (const d of D) {
    const vx = d[5] - x, vz = d[6] - z, L = Math.hypot(vx, vz), a = Math.atan2(dx * vz - dz * vx, dx * vx + dz * vz) * 57.3, o = Math.abs(a - m);
    if (L < 700 || a < a0 || a > a1 || skip.includes(d) || (/교$/.test(d[0]) && L > 5e3)) continue; // 교량은 가까울 때만
    if (L <= 4500) near.push([o * 25 + L * .12 - d[4] * 250, d]);
    else if (L <= 22e3 && d[4] > 1) far.push([o * 40 + L * .04 - d[4] * 400, d]);
  }
  near.sort(by); far.sort(by);
  return [near[0], far[0] || near[1]].filter(Boolean).map(e => e[1]);
}

// 표지판 한 면(face=±1)의 두 판 행선지 [왼쪽 판(직진), 오른쪽 판(우회전)]. 면 법선 = 로컬 +z*face, 운전자는 법선 반대로 달림
export function faceDests(D, g, face) {
  const dx = -Math.sin(g.yaw) * face, dz = -Math.cos(g.yaw) * face, f = (a, b, k) => pickDests(D, g.x, g.z, dx, dz, a, b, k), s = f(-28, 28);
  const r = f(50, 125, s);
  return [s, r.length ? r : f(20, 60, s)];
}

// host(): 문형 표지판 InstancedMesh(행 7). 글자 메시를 그 자식으로 달아 표시,숨김,저사양 처리를 그대로 따름
export function createGuideSigns(host, toX, toZ) {
  let D = null, mesh = null, key = '';
  const atlas = getSignAtlas(), uv = [0, 0, 0, 0];
  fetch('data/guide-sign-dests.json').then(r => r.json()).then(rows => { D = rows.map(r => [...r, toX(r[3]), toZ(r[2])]); }).catch(() => {});

  return {
    // gs: [{ x, y, z, yaw, sx }] 이번 rebuild 의 표지판들
    update(gs) {
      const k = gs.map(g => `${g.x | 0},${g.z | 0}`).join(), H = host();
      if (!D || k == key) return;
      key = k;
      mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null;
      if (!gs.length || !H) return;
      const P = [], U = [], I = [];
      for (const g of gs) for (const face of [1, -1]) {
        const s = Math.sin(g.yaw), c = Math.cos(g.yaw), nx = s * face, nz = c * face;
        faceDests(D, g, face).forEach((ds, pi) => {
          // 이 면을 보는 사람의 오른쪽 = 로컬 +x*face, 왼쪽 판 = 직진, 오른쪽 판 = 우회전
          const lx = PANEL_X * (pi ? 1 : -1) * face * g.sx, cx = g.x + c * lx + nx * FACE_Z, cz = g.z - s * lx + nz * FACE_Z, y = g.y + PANEL_Y, hw = FIELD_HW * g.sx;
          if (!ds.length) return;
          line(atlas, uv, P, U, I, ds.map(d => d[0]).join('   '), cx, cz, nx, nz, hw, y + .4, .62);
          line(atlas, uv, P, U, I, ds.map(d => d[1]).join('    '), cx, cz, nx, nz, hw, y + .05, .3);
        });
      }
      H.add(mesh = legendMesh(atlas, P, U, I, 'guide-sign-legends'));
    },
    dispose() { mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = D = null; },
  };
}

// 아파트 동 번호(public/data/apt-dong-numbers.json, scripts/build-apt-dong-numbers.mjs, OSM 건물 이름 'N동'): 짧은 쪽 두 벽 위쪽에 크게(글자 크기,색은 추정)
//   rebuild 때 플레이어 450 m 안 건물만, 메시 1개(공용 글리프 아틀라스)
export function createAptNumbers(scene, heightAt) {
  let D = [], mesh = null, key = '';
  const atlas = getSignAtlas(), uv = [0, 0, 0, 0];
  fetch('data/apt-dong-numbers.json').then(r => r.json()).then(a => { D = a; }, () => {});
  return {
    update(px, pz) {
      const near = D.filter(d => (d[0] - px) ** 2 + (d[1] - pz) ** 2 < 2e5), k = near.length + ',' + (near[0]?.[0] | 0);
      if (k == key) return;
      key = k; mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null;
      const P = [], U = [], I = [];
      for (const [cx, cz, ux, uz, a, b, h, t] of near) {
        const th = Math.min(6, Math.max(3, b * .5)), y = heightAt(cx, cz) + h - th - 2.2;
        for (const e of [1, -1]) line(atlas, uv, P, U, I, t, cx + ux * e * (a + .12), cz + uz * e * (a + .12), ux * e, uz * e, b * .8, y, th);
      }
      if (P.length) scene.add(mesh = legendMesh(atlas, P, U, I, 'apt-dong-numbers', [.16, .2, .32], 0));
    },
    dispose() { mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh = null; D = []; },
  };
}
