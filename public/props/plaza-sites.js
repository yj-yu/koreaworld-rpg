// [BLDG-D 89] 지방 이름난 광장(gpu-a shots-1215-e 여수 이순신광장 34.7393,127.7362: 넓은 빈 땅에 마당 칸,주차 줄만 있어 일반 상가 블록처럼 읽힘)
// 자리 = public/props/plaza-sites-data.js PLAZA_SITES 고리(OSM ODbL). 나머지는 절차적 추정(실측 아님): 포장 무늬, 받침,조형, 의자, 가로등 자리,크기,색
// 고리마다(주축 u = 꼭짓점 주성분, v = 직각):
//   포장: u,v PSTEP m 격자 칸 가운데가 고리 안이고 변에서 0.5 m 넘게 들어온 칸마다 PSTEP m 정사각 밝은 화강석 판(이음매 없이 맞닿음, 지반 + 0.04, 두께 0.04),
//     JSTEP m마다 u,v 두 방향 짙은 화강석 줄눈 띠(폭 0.4 m, 판 위 0.01). 붉은색 없음
//   받침(일반형, 인물 닮음 없음): 고리 안 변에서 가장 먼 점(2 m 격자), 3단 화강석 단(8 × 0.5, 6 × 0.5, 3 × 3.2 m) + 짙은 청동색 추상 기둥(1.2 × 3.6 × 0.9 m),
//     물(덮개 8) 쪽을 봄(16방향 150 m 안 물 칸이 가장 많은 쪽, 없으면 주축)
//   의자: 고리 변 따라 안쪽 2.5 m, BSTEP m마다(받침 8 m 안, 건물 안, 고리 밖이면 생략), 광장 가운데를 봄. 나무 앉음판 + 돌 다리 둘
//   가로등: 안쪽 1.2 m, LSTEP m마다, 기둥 0.14 × 5.6 m + 머리(밤 발광 = GLOW × 길 가로등 streetlight-pools uGlow)
// 지방 청크만, 항목은 자리가 든 청크가 그림(한 번만). 메시 2개(DC +2): 0 상자(Lambert + instanceColor), 1 등 머리(발광). 충돌체 없음(바닥 판, 낮은 소품)
// 번들 밖 모듈(public/props, totalJS 밖): public/props/small-parks.js create가 광장 가운데 NEAR_ON m 안에서 만들고 NEAR_OFF m 밖이면 해제
import { PLAZA_SITES } from './plaza-sites-data.js';
// [BLDG-D 92] gpu-a shots-1215-k ys0,ys1(땅 높이 켠 뒤): 4 m 평판이 가운데 지반 높이라 비탈에서 판끼리 어긋나 땅이 비침(깨진 회,초록 판) ->
//   PSTEP 2 m, 판 윗면 = 판 다섯 점(가운데 + 네 귀) 지반 최고 + 0.04, 아랫면 = 최저 − 0.15(두꺼운 판, 땅 안 비침)
//   동상,거북선이 안 읽힘 -> 받침 4 m + 일반 서 있는 인물(긴 옷,몸통,어깨,머리,투구,세운 칼, 닮음 없음),
//   거북선 복제(추정, 일반): 받침 앞(물 쪽 faceOf) 첫 물칸(덮개 8)에서 SHIP_OFF m 더, 배 길이 방향 = 물가 따라(바라봄 + 90°)
export const SHIP_OFF = 14, SHIP_L = 30;
export const PSTEP = 2, JSTEP = 8, JOINT = 0.4, BSTEP = 14, LSTEP = 20, GLOW = 1.4, NEAR_ON = 2000, NEAR_OFF = 3000, C0 = 500;
export { PLAZA_SITES };
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor, cos: Mcos, sin: Msin, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const HULL = lin([0.36, 0.24, 0.14]), SHELL = lin([0.2, 0.22, 0.2]), SPIKE = lin([0.6, 0.6, 0.58]), DRAGON = lin([0.55, 0.42, 0.2]);
  const PAVE = lin([0.7, 0.68, 0.64]), JNT = lin([0.5, 0.49, 0.47]), STONE = lin([0.62, 0.61, 0.58]), DARK = lin([0.34, 0.34, 0.33]), BRONZE = lin([0.26, 0.21, 0.15]), WOOD = lin([0.5, 0.34, 0.2]), POLE = lin([0.2, 0.21, 0.22]), LAMP = [1, 0.86, 0.6];
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // 광장 기하: 가운데, 주축, 변 거리, 가장 깊은 점
  const geomOf = P => {
    const n = P.length >> 1;
    let cx = 0, cz = 0;
    for (let i = 0; i < n; i++) { cx += P[2 * i]; cz += P[2 * i + 1]; }
    cx /= n; cz /= n;
    let sxx = 0, szz = 0, sxz = 0;
    for (let i = 0; i < n; i++) { const dx = P[2 * i] - cx, dz = P[2 * i + 1] - cz; sxx += dx * dx; szz += dz * dz; sxz += dx * dz; }
    const th = 0.5 * Matan2(2 * sxz, sxx - szz), ux = Mcos(th), uz = Msin(th);
    const edgeD = (x, z) => { let d = Infinity; for (let i = 0; i < n; i++) { const j = (i + 1) % n, ax = P[2 * i], az = P[2 * i + 1], dx = P[2 * j] - ax, dz = P[2 * j + 1] - az, l2 = dx * dx + dz * dz || 1, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / l2)); d = Mmin(d, Mhypot(x - ax - dx * t, z - az - dz * t)); } return d; };
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < n; i++) { x0 = Mmin(x0, P[2 * i]); x1 = Mmax(x1, P[2 * i]); z0 = Mmin(z0, P[2 * i + 1]); z1 = Mmax(z1, P[2 * i + 1]); }
    let deep = [cx, cz, -1];
    for (let z = z0 + 1; z < z1; z += 2) for (let x = x0 + 1; x < x1; x += 2) if (pip(x, z, P)) { const d = edgeD(x, z); if (d > deep[2]) deep = [x, z, d]; }
    return { P, n, cx, cz, ux, uz, edgeD, box: [x0, z0, x1, z1], deep };
  };
  const sitesOf = O => O ? PLAZA_SITES.map(([id, name, src, P]) => ({ id, name, ...geomOf(P) })) : [];
  // 받침이 볼 쪽: 물(덮개 8) 칸이 가장 많은 방향(16방향, 10 ~ 150 m), 없으면 주축
  const faceOf = (g, cover) => {
    let best = -1, yaw = Matan2(g.ux, g.uz);
    if (cover) for (let k = 0; k < 16; k++) {
      const a = k * PI / 8, sx = Msin(a), sz = Mcos(a);
      let w = 0;
      for (let r = 10; r <= 150; r += 10) if (cover(g.deep[0] + sx * r, g.deep[1] + sz * r) === 8) w++;
      if (w > best && w > 0) { best = w; yaw = a; }
    }
    return yaw;
  };
  function placeSteps({ tx, tz, H, bAt = () => [], cover = null, sites }) {
    const out = [], rec = { plates: 0, joints: 0, plinth: 0, benches: 0, lamps: 0 };
    const mine = (x, z) => Mfloor(x / C0) === tx && Mfloor(z / C0) === tz;
    const inB = (x, z) => bAt(x, z).some(q => isBldg(q) && pip(x, z, q.pts));
    for (const g of sites) {
      const [bx0, bz0, bx1, bz1] = g.box;
      if (bx1 < tx * C0 - 10 || bx0 > (tx + 1) * C0 + 10 || bz1 < tz * C0 - 10 || bz0 > (tz + 1) * C0 + 10) continue;
      const { ux, uz, cx, cz, P } = g, vx = -uz, vz = ux, yaw = Matan2(ux, uz);
      const W = (u, v) => [cx + ux * u + vx * v, cz + uz * u + vz * v];
      const R = Mhypot(bx1 - bx0, bz1 - bz0) / 2 + PSTEP;
      const box = (x, y, z, ya, s, col) => out.push({ x, y, z, yaw: ya, s, col, t: 0 });
      // 포장 판,줄눈
      for (let iu = Mfloor(-R / PSTEP); iu * PSTEP <= R; iu++) for (let iv = Mfloor(-R / PSTEP); iv * PSTEP <= R; iv++) {
        const [x, z] = W((iu + 0.5) * PSTEP, (iv + 0.5) * PSTEP);
        if (!mine(x, z) || !pip(x, z, P) || g.edgeD(x, z) < 0.5) continue;
        const hs = [[0, 0], [-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].map(([a, b]) => { const [qx, qz] = W((iu + 0.5 + a) * PSTEP, (iv + 0.5 + b) * PSTEP); return H(qx, qz); });
        const y = Mmax(...hs) + 0.04, bot = Mmin(...hs) - 0.15;
        box(x, (y + bot) / 2, z, yaw, [PSTEP, y - bot, PSTEP], PAVE); rec.plates++;
        if (iu % (JSTEP / PSTEP) === 0) { const [jx, jz] = W(iu * PSTEP, (iv + 0.5) * PSTEP); box(jx, y + 0.005, jz, yaw, [JOINT, 0.01, PSTEP], JNT); rec.joints++; }
        if (iv % (JSTEP / PSTEP) === 0) { const [jx, jz] = W((iu + 0.5) * PSTEP, iv * PSTEP); box(jx, y + 0.005, jz, yaw, [PSTEP, 0.01, JOINT], JNT); rec.joints++; }
      }
      // 받침,추상 기둥(가장 깊은 점)
      const [px, pz] = g.deep;
      if (mine(px, pz)) {
        const fy = faceOf(g, cover), g0 = H(px, pz) + 0.04;
        box(px, g0 + 0.25, pz, fy, [8, 0.5, 8], STONE);
        box(px, g0 + 0.75, pz, fy, [6, 0.5, 6], STONE);
        box(px, g0 + 3.0, pz, fy, [3, 4.0, 3], DARK);
        box(px, g0 + 5.05, pz, fy, [3.3, 0.1, 3.3], STONE);
        // 서 있는 인물(받침 윗면 g0 + 5.1부터, 앞 = fy 방향 로컬 +z)
        const ft = g0 + 5.1, sx = Msin(fy), sz = Mcos(fy), F = (f, y, s) => box(px + sx * f, ft + y, pz + sz * f, fy, s, BRONZE);
        F(0, 1.0, [1.5, 2.0, 1.1]); F(0, 2.6, [1.1, 1.3, 0.75]); F(0, 3.3, [1.7, 0.35, 0.65]); F(0, 3.75, [0.5, 0.55, 0.5]); F(0, 4.15, [0.65, 0.22, 0.65]);
        F(0.55, 1.9, [0.12, 2.6, 0.12]); F(0.55, 3.1, [0.4, 0.08, 0.12]);
        rec.plinth++;
      }
      // 고리 변 따라 의자,가로등
      let acc = 0, accL = 0;
      for (let i = 0; i < g.n; i++) {
        const j = (i + 1) % g.n, ax = P[2 * i], az = P[2 * i + 1], dx = P[2 * j] - ax, dz = P[2 * j + 1] - az, len = Mhypot(dx, dz);
        if (len < 0.01) continue;
        const ex = dx / len, ez = dz / len;
        let nx = -ez, nz = ex;
        if (!pip(ax + dx / 2 + nx * 0.5, az + dz / 2 + nz * 0.5, P)) { nx = -nx; nz = -nz; }
        for (let s = 0; s < len; s += 1) {
          acc += 1; accL += 1;
          const bx = ax + ex * s, bz = az + ez * s;
          if (acc >= BSTEP) {
            acc = 0;
            const x = bx + nx * 2.5, z = bz + nz * 2.5;
            if (mine(x, z) && pip(x, z, P) && g.edgeD(x, z) > 2 && Mhypot(x - px, z - pz) > 8 && !inB(x, z)) {
              const by = Matan2(g.cx - x, g.cz - z), y = H(x, z) + 0.04, sx = Mcos(by), sz = -Msin(by);
              box(x, y + 0.42, z, by, [1.8, 0.06, 0.45], WOOD);
              for (const k of [-0.7, 0.7]) box(x + sx * k, y + 0.2, z + sz * k, by, [0.12, 0.4, 0.4], STONE);
              rec.benches++;
            }
          }
          if (accL >= LSTEP) {
            accL = 0;
            const x = bx + nx * 1.2, z = bz + nz * 1.2;
            if (mine(x, z) && pip(x, z, P) && !inB(x, z)) {
              const y = H(x, z) + 0.04;
              box(x, y + 2.8, z, 0, [0.14, 5.6, 0.14], POLE);
              out.push({ x, y: y + 5.7, z, yaw: 0, s: [0.5, 0.25, 0.5], col: LAMP, t: 1 });
              rec.lamps++;
            }
          }
        }
      }
    }
    placeSteps.last = rec;
    return out;
  }
  const MAX = [9000, 200];
  // 거북선(물 쪽 첫 물칸 + SHIP_OFF, 광장 고리 밖 물 위라 placeSteps와 따로: create compute가 더함). 반환 [{ t: 0 ... }], 기록 shipSteps.last = { ship }
  function shipSteps({ tx, tz, H, cover = null, sites = [] }) {
    const out = [], rec = { ship: 0 }, mine = (x, z) => Mfloor(x / C0) === tx && Mfloor(z / C0) === tz;
    for (const g of sites) {
      const [px, pz] = g.deep;
      if (!mine(px, pz) || !cover) continue;
      const fy = faceOf(g, cover), sx = Msin(fy), sz = Mcos(fy);
        let wr = 0; for (let r = 10; r <= 200; r += 2) if (cover(px + sx * r, pz + sz * r) === 8) { wr = r; break; }
        if (wr) {
          const qx = px + sx * (wr + SHIP_OFF), qz = pz + sz * (wr + SHIP_OFF), sy = fy + PI / 2, ex = Msin(sy), ez = Mcos(sy), w0 = H(qx, qz);
          const S = (a, y, s, col) => out.push({ x: qx + ex * a, y: w0 + y, z: qz + ez * a, yaw: sy, s, col, t: 0 });
          S(0, 0.6, [8.5, 2.2, SHIP_L], HULL); S(0, 2.0, [7.6, 0.6, SHIP_L - 4], HULL);
          S(0, 2.9, [6.6, 1.2, SHIP_L - 6], SHELL); S(0, 3.8, [4.6, 0.6, SHIP_L - 8], SHELL);
          for (let k = -5; k <= 5; k++) for (const e of [-1, 1]) S(k * 2.2, 3.55, [0.12, 0.4, 0.12], SPIKE), out[out.length - 1].x += Mcos(sy) * e * 2.6, out[out.length - 1].z -= Msin(sy) * e * 2.6;
          S(SHIP_L / 2 + 0.9, 2.6, [1.4, 1.4, 1.8], DRAGON); S(SHIP_L / 2 + 1.8, 2.9, [0.9, 0.7, 1.2], DRAGON);
          for (let k = -4; k <= 4; k++) for (const e of [-1, 1]) S(k * 2.8, 1.2, [0.15, 0.15, 3.2], WOOD), out[out.length - 1].x += Mcos(sy) * e * 5, out[out.length - 1].z -= Msin(sy) * e * 5;
          rec.ship++;
        }
    }
    shipSteps.last = rec;
    return out;
  }
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const scene = o.scene, sites = sitesOf(o.manifest?.origin);
    const hm = new THREE.MeshLambertMaterial({ color: new THREE.Color(0.9, 0.88, 0.82), emissive: new THREE.Color(...LAMP), emissiveIntensity: 0 });
    const heads = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), hm, MAX[1]);
    heads.name = 'plaza-site-lamps'; heads.count = 0; heads.visible = false; scene.add(heads);
    let src = null, all;
    const api = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: MAX[0] + MAX[1], radius: [900, 600], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx.tx, ctx.tz) ? [...placeSteps({ ...ctx, cover: o.coverAt, sites }), ...shipSteps({ ...ctx, cover: o.coverAt, sites })] : []; }, write: () => {},
      onRebuild: placed => {
        const n = [0, 0];
        for (const it of placed) {
          if (n[it.t] >= MAX[it.t]) continue;
          const m = all[it.t], i = n[it.t]++;
          m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s)));
          if (!it.t) m.setColorAt(i, C.setRGB(...it.col));
        }
        all.forEach((m, t) => { m.count = n[t]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (n[t]) m.computeBoundingSphere(); });
      },
      onDispose: () => { scene.remove(heads); heads.dispose(); heads.geometry.dispose(); hm.dispose(); },
    });
    api.mesh.name = 'plaza-sites';
    api.meshes = all = [api.mesh, heads];
    const up = api.update;
    api.update = (t, p) => {
      up(t, p);
      src ||= scene.getObjectByName?.('streetlight-pools') || null;
      const gl = src?.material?.uniforms?.uGlow?.value || 0;
      hm.emissiveIntensity = GLOW * gl; heads.visible = heads.count > 0 && gl > 0.01;
    };
    return api;
  };
  return { sitesOf, faceOf, placeSteps, shipSteps, place: o => placeSteps(o), create };
}
