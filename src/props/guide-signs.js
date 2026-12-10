// 문형 도로 안내표지판(highway-gantry) 실제 행선지 글자
// - 행선지: public/data/guide-sign-dests.json (scripts/build-guide-sign-dests.mjs, 자치구 중심, 수도권 시청, 한강 교량, 지하철역 실제 좌표)
// - 표지판마다 위치와 진행 방향으로 고릅니다(도로표지 규칙처럼 가까운 지점 + 먼 중요지 두 곳, 위 국문 아래 영문).
//   왼쪽 판 = 직진 방향, 오른쪽 판 = 우회전 방향. 양면 표지판이라 반대 방향 운전자는 반대쪽 행선지를 봅니다.
// - 글자는 간판과 같은 공용 글리프 아틀라스(src/sign-glyphs.js) 재질 1개, 보이는 표지판 전체가 메시 1개(Draw Call 1)
import * as THREE from '../three-ns.js';
import { getSignAtlas, getSignMaterial } from '../sign-glyphs.js';

const { atan2, hypot, abs, min, max, PI } = Math;
// highway-gantry.glb 판면 치수(scripts/blender/gen_seoul_road_racing.py): 판 중심 x = ±4.25, 판면 중심 높이 7.52, 녹색 면 반폭 3.44, 앞면 z = ±0.47
const PANEL_X = 4.25, PANEL_Y = 7.52, FIELD_HW = 3.2, FACE_Z = .53;

// 행선지 고르기: dir 방향 기준 각도 구간 [a0, a1](도, 오른쪽 +)
export function pickDests(D, x, z, dx, dz, a0, a1, skip = []) {
  const near = [], far = [];
  for (const d of D) {
    if (skip.includes(d[0])) continue;
    const vx = d[5] - x, vz = d[6] - z, L = hypot(vx, vz);
    if (L < 700) continue;
    // 진행 방향 대비 각도: 오른쪽(시계 방향) +
    const a = atan2(dx * vz - dz * vx, dx * vx + dz * vz) * 180 / PI;
    if (a < a0 || a > a1) continue;
    const mid = (a0 + a1) / 2, off = abs(a - mid);
    if (d[4] == 2 && d[0].endsWith('교') && L > 5000) continue; // 교량은 가까울 때만
    if (L <= 4500) near.push([off * 25 + L * .12 - d[4] * 250, d]);
    else if (L <= 22000 && d[4] >= 2) far.push([off * 40 + L * .04 - d[4] * 400, d]);
  }
  near.sort((p, q) => p[0] - q[0]); far.sort((p, q) => p[0] - q[0]);
  const out = [];
  if (near[0]) out.push(near[0][1]);
  if (far[0]) out.push(far[0][1]);
  else if (near[1]) out.push(near[1][1]);
  return out;
}

// 표지판 한 면(face=±1)의 두 판 행선지: [[왼쪽 판 dests], [오른쪽 판 dests]]
export function faceDests(D, g, face) {
  // 면 법선 = 로컬 +z*face, 이 면을 보는 운전자는 법선 반대로 달림
  const s = Math.sin(g.yaw), c = Math.cos(g.yaw), dx = -s * face, dz = -c * face;
  const straight = pickDests(D, g.x, g.z, dx, dz, -28, 28);
  let right = pickDests(D, g.x, g.z, dx, dz, 50, 125, straight.map(d => d[0]));
  if (!right.length) right = pickDests(D, g.x, g.z, dx, dz, 20, 60, straight.map(d => d[0]));
  return [straight, right];
}

// host(): 문형 표지판 InstancedMesh(행 7). 글자 메시를 그 자식으로 달아 표시,숨김,저사양 처리를 그대로 따름
export function createGuideSigns(host, toX, toZ) {
  let D = null, mesh = null, key = '', pend = null, api = null;
  const atlas = getSignAtlas(), uv = [0, 0, 0, 0];
  fetch('data/guide-sign-dests.json').then(r => r.ok ? r.json() : null).then(rows => {
    if (Array.isArray(rows)) D = rows.map(r => [r[0], r[1], r[2], r[3], r[4], toX(r[3]), toZ(r[2])]);
    if (pend) api.update(pend);
  }).catch(() => {});

  // 한 줄 글자를 판 위(u: 보는 사람 오른쪽, v: 판 중심 위) 사각형 안에 맞춰 넣음
  const line = (B, text, cx, cz, nx, nz, uMid, uHalf, v0, h) => {
    const chars = [...text], slots = chars.map(ch => atlas.glyph(ch));
    let adv = 0;
    for (const sl of slots) adv += atlas.adv(sl);
    const q = h / .78, sx = min(1, (uHalf * 2) / (adv * h));
    let pen = uMid - adv * h * sx * .5;
    for (let k = 0; k < chars.length; k++) {
      const sl = slots[k], a = atlas.adv(sl), cu = pen + a * h * sx * .5;
      pen += a * h * sx;
      if (chars[k] === ' ') continue;
      atlas.uv(sl, uv);
      quad(B, cx, cz, nx, nz, cu - q * sx * .5, cu + q * sx * .5, v0 + h * .5 - q * .5, v0 + h * .5 + q * .5, uv);
    }
  };
  const quad = (B, cx, cz, nx, nz, u0, u1, y0, y1, u) => {
    const rx = nz, rz = -nx, v = B.pos.length / 3;
    for (const [a, y] of [[u0, y0], [u1, y0], [u1, y1], [u0, y1]]) { B.pos.push(cx + rx * a, y, cz + rz * a); B.nor.push(nx, 0, nz); B.col.push(1, 1, 1); B.em.push(.7); }
    B.uv.push(u[0], u[3], u[2], u[3], u[2], u[1], u[0], u[1]);
    B.idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
  };
  // 행선지 둘을 한 줄로: 사이를 넓은 빈칸으로 띄움(가운뎃점 대신)
  const join = (ds, i) => ds.map(d => d[i]).join(i ? '   ' : '  ');

  return api = {
    // gs: [{ x, y, z, yaw, sx }] 이번 rebuild 의 표지판들
    update(gs) {
      if (!D) { pend = gs; return; }
      pend = null;
      const k = gs.map(g => `${g.x | 0},${g.z | 0}`).join(';');
      if (k == key) return;
      key = k;
      if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null; }
      const H = host();
      if (!gs.length || !H) return;
      const B = { pos: [], nor: [], uv: [], col: [], em: [], idx: [] };
      for (const g of gs) {
        const s = Math.sin(g.yaw), c = Math.cos(g.yaw), Xx = c, Xz = -s; // 로컬 +x 의 월드 방향
        for (const face of [1, -1]) {
          const nx = s * face, nz = c * face, [L, R] = faceDests(D, g, face);
          // 이 면을 보는 사람의 오른쪽 = 로컬 +x*face
          [L, R].forEach((ds, pi) => {
            if (!ds.length) return;
            const lx = PANEL_X * (pi ? 1 : -1) * face * g.sx;
            const cx = g.x + Xx * lx + nx * FACE_Z, cz = g.z + Xz * lx + nz * FACE_Z, y = g.y + PANEL_Y, hw = FIELD_HW * g.sx;
            line(B, join(ds, 0), cx, cz, nx, nz, 0, hw, y + .26, .62);
            line(B, join(ds, 1), cx, cz, nx, nz, 0, hw, y + .04, .19);
          });
        }
      }
      atlas.flush();
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(B.nor, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(B.col, 3));
      geo.setAttribute('aSgEm', new THREE.Float32BufferAttribute(B.em, 1));
      geo.setIndex(B.idx);
      geo.computeBoundingSphere();
      mesh = new THREE.Mesh(geo, getSignMaterial());
      mesh.name = 'guide-sign-legends';
      mesh.userData.isSign = true;
      mesh.castShadow = mesh.receiveShadow = false;
      H.add(mesh);
    },
    dispose() { if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null; } D = null; },
  };
}
