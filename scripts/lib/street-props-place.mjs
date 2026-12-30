// 빌드 전용: 입면, 도로변, 지하철, 교차로 소품 배치 판정(옛 런타임 src/props/rooftop-props.js rebuild, main db317901 그대로, 상수는 public/data/rooftop-props-meta.json에서 읽음).
//   런타임은 이제 옥상 소품(0~3, 19)과 하천/시장/생활 소품(38~, 데이터 좌표)만 판정하고 나머지는 scripts/bake-street-props.mjs가 이 모듈을 250m 칸마다 '플레이어 = 칸 중심'으로 돌려
//   chunks/bake_{tx}_{tz}.json 행으로 굽는다(런타임은 put만). 판정을 고치면 이 파일을 고치고 bake를 다시 돌릴 것(--check가 잡음).
//   런타임과 다른 점(옵션): bk0(미리 넣는 bake 행), coverAt(런타임은 streamer 안 타일 캐시, 빌드는 타일 → 개요 같은 식을 넘김), cap(슬롯 상한, 기본 200, 빌드는 칸 안 전부). 하천/시장/생활 소품(38~)은 런타임에 남아 여기선 읽지 않음
// Push 7..12: 서울 옥상,입면,도로,보도,따릉이,공원,문주,빌라현관 통합 인스턴서
import * as THREE from '../../src/three-ns.js';
import { stairEntryFits } from './entry-fit.mjs';
import { totemFits } from './totem-fit.mjs';
import { assetUrl, pointInPoly, coverAt as streamerCoverAt } from '../../src/streamer.js';
import { loadGlbGeometries } from '../../src/glb-lite.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion } from '../../src/districts.js';
const { abs: Mabs, max: Mmax, min: Mmin, hypot: Mhypot, round: Mround, sin: Msin, cos: Mcos, atan2: Matan2 } = Math; // [BLDG-A36b*A39 atan2 추가] Math 별칭(같은 내장 함수,상수, 출력 동일, gzip 절감)

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const d2 = (a, b, c, d) => (a - c) ** 2 + (b - d) ** 2;
const segD = (x, z, a, b, c, d) => {
  const dx = c - a, dz = d - b, L = dx * dx + dz * dz, t = L ? clamp(((x - a) * dx + (z - b) * dz) / L, 0, 1) : 0;
  return Mhypot(x - a - t * dx, z - b - t * dz);
};
const inRect = (P, cx, cz, ux, uz, hx, hz, edge) => {
  if (!pointInPoly(cx, cz, P)) return 0;
  for (let k = 0; k < 4; k++) {
    const a = k & 1 ? hx : -hx, b = k & 2 ? hz : -hz;
    if (!pointInPoly(cx + a * ux - b * uz, cz + a * uz + b * ux, P)) return 0;
  }
  if (edge) for (let n = P.length >> 1, i = 0, j = n - 1; i < n; j = i++)
    if (segD(cx, cz, P[j * 2], P[j * 2 + 1], P[i * 2], P[i * 2 + 1]) < hx + .4) return 0;
  return 1;
};

export function createRooftopProps({ scene, manifest, heightAt, streamer, coll, isLowSpec, coverAt = streamerCoverAt, cap = 200, bk0 = [] }) {
  const { lat, lon, kx, kz } = manifest.origin;
  const toX = v => (v - lon) * kx, toZ = v => (lat - v) * kz;
  const lms = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ));
  const zones = (manifest.zones || []).map(z => z.poly).filter(p => p?.length > 5);
  const subXY = [], streams = [], gInfo = []; // 안내표지판 글자는 런타임(bake 갠트리 행에서 gInfo)

  let meta = { files: [], fac: [], swY: [], gr: [], shade: [], obstacles: {}, kit: [], offs: {}, frag: '' };
  const uN = { value: 0 };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: .85 });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uN = uN;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vLY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLY=position.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uN;varying float vLY;')
      .replace('#include <emissivemap_fragment>', meta.frag || '#include <emissivemap_fragment>');
  };

  const meshes = [];
  const obstacles = [], bk = [...bk0], ix = new Set(); // bk0: 빌드에서 미리 넣는 bake 행(따릉이 13, far(bikes) 간격용)
  // bk: 빌드 단계 배치 행, ix: 아직 안 받은 행 있는 1km 타일 키(chunks/bake-tiles.json)
  let ready = 0, disposed = 0, nf = 0, lastC = -1, lastA = -1, lastX = 1e9, lastZ = 1e9, dtSum = 9;
  const m4 = new THREE.Matrix4(), scl = new THREE.Vector3();

  const getJ = async (url, apply) => {
    try {
      const response = await fetch(url);
      if (response.ok && !disposed) {
        const rows = await response.json();
        const list = Array.isArray(rows) ? rows : rows?.stations; // subway-stations.json = { stations, lines, routes }
        if (!disposed && Array.isArray(list)) list.forEach(apply);
      }
    } catch (error) {
      if (!disposed) console.warn('[rooftop props] optional data load failed', url, error);
    }
  };
  const readyPromise = (async () => {
    try {
      const r = await fetch('data/rooftop-props-meta.json');
      if (r.ok && !disposed) {
        const d = await r.json();
        if (d && Array.isArray(d.files)) meta = d;
      }
    } catch (error) {
      if (!disposed) console.warn('[rooftop props] meta load failed', error);
    }
    if (disposed) return;
    meshes.length = meta.files.length;
    meshes.fill(null);
    await Promise.all([
      ...meta.files.map((f, i) => loadGlbGeometries(assetUrl(`models/${f}.glb`)).then(l => {
        const [g, ...unused] = Object.values(l);
        unused.forEach(geometry => geometry.dispose());
        if (!g) return;
        if (disposed) return g.dispose();
        // 빌라 현관 캐노피 사선 지지대 2개(모델 정점 32개: |x| ≈ 1.28, 높이 2.48~3.08, 벽에서 0.42~1.18m, 이 조건에 드는 정점은 막대뿐, 검사로 확인)의 높이를 2.5m 기준 절반으로:
        //   위 끝(벽돌 기둥 앞면 z 0.44, 높이 3.06) → 2.78, 아래 끝(캐노피 윗면 안 2.5)은 그대로. 깊이 축소(C81b, 최소 0.5배)에서도 기둥 앞면,캐노피와 함께 줄어 붙어 있고 기울기 21°(1배)~38°(0.5배), 축소 시 거의 수직으로 솟던 막대 수정. 위 끝은 띠돌림(2.45~2.67m) 위
        if (i == 17) for (let a = g.attributes.position.array, v = 0; v < a.length; v += 3) if (Mabs(Mabs(a[v]) - 1.28) < .03 && a[v + 1] > 2.47 && a[v + 2] > .4) a[v + 1] = 1.25 + a[v + 1] / 2;
        const im = new THREE.InstancedMesh(g, mat, i == 17 ? 2 * cap : cap); // 빌라 현관(17)만 상한 400, C82*C83로 편의점,차양 자리가 현관으로 바뀌어 밀집 다세대 지역(망원,성북)에서 200을 넘음. 아래 상한 검사는 버퍼 크기(instanceMatrix.count)로
        im.name = f; im.count = 0; im.frustumCulled = true; im.visible = false;
        scene.add(meshes[i] = im);
      }, () => {})),
      // 빌드 단계 배치 행 [slot, x, y, z, yaw, sx?, sy?, sz?], 부팅 manifest 밖 별도 파일 chunks/bake.json(청크 데이터와 같은 자산 경로 assetUrl, rooftop-props는 로딩 화면 뒤에 생성), 실패하면 getJ가 조용히 무시
      // 행은 1km 타일 파일 chunks/bake_{tx}_{tz}.json(rebuild에서 받음), 여기선 행 있는 타일 키 목록만(빈 타일 요청 0 → 404 없음)
      getJ(assetUrl('chunks/bake-tiles.json'), k => ix.add(k)),
      getJ('data/subway-stations.json', s => subXY.push([toX(s.lon), toZ(s.lat)])),
    ]);
    ready = !disposed; lastC = -1;
  })();

  const put = (i, x, y, z, yaw, sx = 1, sy = 1, sz = 1) => {
    const m = meshes[i];
    if (!m || m.count >= m.instanceMatrix.count) return;
    m.setMatrixAt(m.count++, m4.makeRotationY(yaw).scale(scl.set(sx, sy, sz)).setPosition(x, y, z));
    const boxes = meta.obstacles[i];
    if (!boxes) return;
    const e = m4.elements;
    for (const [cx, cz, hx, hz, h] of boxes) {
      const pts = [];
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let k = 0; k < 4; k++) {
        const u = cx + (k % 3 ? hx : -hx), v = cz + (k < 2 ? -hz : hz);
        const wx = x + e[0] * u + e[8] * v, wz = z + e[2] * u + e[10] * v;
        pts.push(wx, wz);
        x0 = Mmin(x0, wx); x1 = Mmax(x1, wx);
        z0 = Mmin(z0, wz); z1 = Mmax(z1, wz);
      }
      obstacles.push({ pts, x0, x1, z0, z1, top: y + h * sy });
    }
  };

  function rebuild(px, pz) {
    if (!ready) return;
    obstacles.length = 0;
    meshes.forEach(m => m && (m.count = 0));
    const seen = new Set(), sh = new Set(), fp = [], inR = (x, z) => coll.roofAt(x, z, 1e9) > -1e8;
    // 워커 1층 상가 띠 면(mats.shop 메시, 정점 4개 = 한 면, 앞 두 정점 = 변 양끝)의 변 중점 키(0.2m 격자, x*1e6 + z, |z*5| < 5e5라 겹침 없음)
    streamer.root?.traverse(c => c.material == streamer.mats.shop && !c.isBatchedMesh && c.geometry.attributes.position.array.forEach((x, v, P) => v % 12 || sh.add(Mround((x + P[v + 3]) * 2.5) * 1e6 + Mround((P[v + 2] + P[v + 5]) * 2.5))));
    const sg = []; // 실제 상호 간판(1~2층) 자리 [x, z, 반폭]
    for (const g of streamer.root?.children || []) for (const c of g.children) c.userData.spots && sg.push(c.userData.spots);
    const rd = (x, z, s) => segD(x, z, s.ax, s.az, s.bx, s.bz) - s.w * .5;
    const blk = (x, z, r = 8) => lms.some(l => inHeroLandmarkExclusion(l, x, z, r)) || zones.some(p => pointInPoly(x, z, p));
    const allSegs = streamer.roadSegsAround?.(px, pz, 460, 5) || [];
    // 방향별 차도 짝: 새 OSM 도로망(221fe97e)은 간선(c<=3)을 방향별 일방 차도 둘로 나눠(폭 7~14m) 옛 합친 폭 문턱(>=14,16m)이 도로변 소품을 끊음.
    //   같은 등급,반대 방향(cos < -.94) 나란한 차도가 분리대 틈 -1.5~14m 안에 있으면 짝, 실데이터(청크 1/7 표본) c1 짝 69km 중 같은 방향은 5km뿐.
    //   pairAt → [바깥 끝~바깥 끝 폭(옛 합친 폭에 해당), 짝 쪽 단위 법선 x,z, 분리대 틈] 또는 null. 짝 쪽(분리대)에는 보도 소품을 두지 않음
    const PG = new Map(), pgK = (i, j) => (i + 4096) * 8192 + j + 4096;
    for (const s of allSegs) if (s.c <= 3 && s.w >= 5) {
      const e = s.w * .5 + 16;
      for (let i = Math.floor((Mmin(s.ax, s.bx) - e) / 40); i <= Math.floor((Mmax(s.ax, s.bx) + e) / 40); i++)
        for (let j = Math.floor((Mmin(s.az, s.bz) - e) / 40); j <= Math.floor((Mmax(s.az, s.bz) + e) / 40); j++) { const k = pgK(i, j); (PG.get(k) || PG.set(k, []).get(k)).push(s); }
    }
    const pairAt = (c, w, ax, az, bx, bz) => {
      const dx = bx - ax, dz = bz - az, L = Mhypot(dx, dz);
      if (c > 3 || L < 2) return null;
      const tx = dx / L, tz = dz / L, mx = (ax + bx) * .5, mz = (az + bz) * .5;
      let best = null, bd = 1e9;
      for (const o of PG.get(pgK(Math.floor(mx / 40), Math.floor(mz / 40))) || []) {
        const ox = o.bx - o.ax, oz = o.bz - o.az, oL = Mhypot(ox, oz) || 1;
        if (o.c != c || (tx * ox + tz * oz) / oL > -.94) continue;
        const t = ((mx - o.ax) * ox + (mz - o.az) * oz) / (oL * oL);
        if (t < 0 || t > 1) continue;
        const fx = o.ax + ox * t, fz = o.az + oz * t, d = Mhypot(fx - mx, fz - mz), gap = d - (w + o.w) * .5;
        if (gap < -1.5 || gap > 14 || d >= bd || d < .5) continue;
        bd = d; best = [d + (w + o.w) * .5, (fx - mx) / d, (fz - mz) / d, gap];
      }
      return best;
    };
    const inner = (pr, nx, nz) => pr && nx * pr[1] + nz * pr[2] > .5;
    const clearR = (x, z, pad, skip) => {
      if (inR(x, z) || coverAt(x, z) == 3) return 0;
      for (const s of allSegs) {
        if (s == skip || Mabs((s.ax + s.bx) * .5 - x) > 90 || Mabs((s.az + s.bz) * .5 - z) > 90) continue;
        if (rd(x, z, s) < pad) return 0;
      }
      return 1;
    };
    const spanH = (pts, pad, lim, useHi) => {
      let lo = 1e9, hi = -1e9;
      for (const [x, z] of pts) {
        if (!clearR(x, z, pad) || blk(x, z, 2)) return null;
        const y = heightAt(x, z);
        if (y < lo) lo = y;
        if (y > hi) hi = y;
      }
      return hi - lo <= lim ? (useHi ? hi : lo) : null;
    };

    // 따릉이 대여소(13),공원(14*15),한강공원(28~30) 배치는 빌드 단계로(scripts/bake-bike-parks.mjs → chunks/bake.json 행). 대여소 자리는 아래 소품들의 far(bikes) 간격 판정에 그대로 씀(옛 런타임 결과와 같은 자리)
    const gantries = [], chevs = [], rails = [], bikes = bk.filter(r => r[0] == 13).map(r => [r[1], r[3]]), fences = [], hyds = [], grates = [], gates = [], avoid = [];
    const addIM = im => {
      if (!im?.isInstancedMesh) return;
      for (let a = im.instanceMatrix.array, i = 0; i < im.count; i++) {
        const x = a[i * 16 + 12], z = a[i * 16 + 14];
        if (d2(x, z, px, pz) < 160000) avoid.push([x, z]);
      }
    };
    addIM(scene.getObjectByName('bus-stops'));
    scene.getObjectByName('seoul-metro-network')?.children.forEach(addIM);
    const far = (arr, x, z, r) => !arr.some(([a, b]) => d2(a, b, x, z) < r * r);
    const farA = (x, z, ...pairs) => { for (let i = 0; i < pairs.length; i += 2) if (!far(pairs[i], x, z, pairs[i + 1])) return 0; return 1; };

    const { fac: FAC, swY: SW_Y, gr: GR_PTS, shade: SHADE_PTS, offs: O } = meta;
    const totems = [], shades = [], racks = [], lockers = [], planters = [], vents = [], sboxes = [], posts = [];
    const ways = meshes[20] ? [...(streamer.roadWaysAround?.(px, pz, 460) || [])] : [];
    const rPts = (cx, cz, tx, tz, nx, nz, u, v) => [-1, 1].flatMap(b => [-1, 1].map(a => [cx + tx * u * a + nx * v * b, cz + tz * u * a + nz * v * b]));
    if (meshes[20] || meshes[22] || meshes[25]) for (const [ax, az] of subXY) {
      const sd2 = d2(ax, az, px, pz);
      if (sd2 > 102400) continue;
      const near = allSegs.filter(s => s.c <= 4 && s.w >= 6).map(s => [segD(ax, az, s.ax, s.az, s.bx, s.bz), s]).filter(e => e[0] < 110).sort((a, b) => a[0] - b[0]);
      let ok = !(meshes[20] && far(totems, ax, az, 26)), vHit = 0, rHit = 0;
      for (let ni = 0; ni < Mmin(20, near.length) && (!ok || (sd2 <= 62500 && (vHit < 2 || !rHit))); ni++) {
        const s = near[ni][1], dx = s.bx - s.ax, dz = s.bz - s.az, L = Mhypot(dx, dz);
        if (L < 6) continue;
        const tx = dx / L, tz = dz / L, t0 = clamp(((ax - s.ax) * dx + (az - s.az) * dz) / (L * L), 0, 1), fx = s.ax + dx * t0, fz = s.az + dz * t0, sw = SW_Y[s.c] || 0;
        // 짝 차도면 환기구 문턱은 ew, 짝 쪽(분리대) 면은 건너뜀
        const pr = pairAt(s.c, s.w, s.ax, s.az, s.bx, s.bz), ew = pr ? pr[0] : s.w;
        const trySub = (exs, als, arr, r1, r2, r3, ptsFn, pad, lim, slot, yOff, yaw, onOk) => {
          for (const ex of exs) for (const al of als) {
            const cx = fx + tx * al + nx * (s.w * .5 + ex), cz = fz + tz * al + nz * (s.w * .5 + ex);
            if (!farA(cx, cz, avoid, r1, bikes, r2, arr, r3)) continue;
            const pts = ptsFn(cx, cz), y0 = pts ? spanH(pts, pad, lim) : null;
            if (y0 != null) { put(slot, cx, y0 + sw + yOff, cz, yaw); arr.push([cx, cz]); avoid.push([cx, cz]); onOk(); return 1; }
          }
        };
        let nx, nz;
        for (const sd of [1, -1]) {
          nx = tz * sd; nz = -tx * sd;
          if (inner(pr, nx, nz)) continue;
          // 역 표지 기둥(20)은 마주 보는 두 차도 사이(중앙분리대, 교차로 한가운데)에는 두지 않음 (totem-fit.mjs)
          if (!ok) trySub(O.tEx, O.tAl, totems, 4.6, 4.8, 26, (x, z) => totemFits(x, z, ways) && [[x, z], [x + nx * .42, z + nz * .42], [x - nx * .42, z - nz * .42]], .5, .45, 20, 0, Matan2(tx, tz), () => { ok = 1; });
          if (sd2 <= 62500 && ew >= 8 && meshes[25]?.count < cap && vHit < 2)
            trySub(O.vEx, O.vAl, vents, 5.2, 5, 16, (x, z) => rPts(x, z, tx, tz, nx, nz, 1.22, .58), .45, .4, 25, 0, Matan2(-nx, -nz), () => { vHit++; });
          if (sd2 <= 57600 && meshes[22]?.count < cap && !rHit)
            trySub(O.rEx, O.rAl, racks, 4.8, 5, 28, (x, z) => rPts(x, z, tx, tz, nx, nz, .9, .4), .42, .14, 22, -.01, Matan2(-nx, -nz), () => { rHit = 1; });
        }
      }
      if (!ok) for (let r = 10; r <= 50 && !ok; r += 8) for (let k = 0; k < 12; k++) {
        const a = k * .5236, cx = ax + Mcos(a) * r, cz = az + Msin(a) * r;
        if (!farA(cx, cz, avoid, 4.6, bikes, 4.8) || !totemFits(cx, cz, ways)) continue;
        const y0 = spanH([[cx, cz], [cx + .4, cz], [cx - .4, cz]], .5, .45);
        if (y0 != null) { put(20, cx, y0 + .46, cz, a); totems.push([cx, cz]); avoid.push([cx, cz]); ok = 1; break; }
      }
    }
    if (meshes[21] || meshes[26]) for (const s of allSegs) {
      // 문턱은 ew(짝 차도면 바깥~바깥 폭). 모퉁이가 이 차도의 짝 쪽(s1)이거나 건너는 차도의 짝 쪽(s2)이면 분리대라 건너뜀
      const pr = s.c > 2 ? null : pairAt(s.c, s.w, s.ax, s.az, s.bx, s.bz), ew = pr ? pr[0] : s.w;
      if (s.c > 2 || ew < 12 || d2((s.ax + s.bx) * .5, (s.az + s.bz) * .5, px, pz) > 62500) continue;
      const dx = s.bx - s.ax, dz = s.bz - s.az, L = Mhypot(dx, dz);
      if (L < 8) continue;
      const tx = dx / L, tz = dz / L, nx = tz, nz = -tx, sw = SW_Y[s.c] || 0;
      for (const [ix, iz] of [[s.ax, s.az], [s.bx, s.bz]]) {
        const id2 = d2(ix, iz, px, pz);
        if (id2 > 48400) continue;
        const cr = allSegs.find(o => o != s && o.w >= 6 && Mabs((o.ax + o.bx) * .5 - ix) < 55 && Mabs((o.az + o.bz) * .5 - iz) < 55 && segD(ix, iz, o.ax, o.az, o.bx, o.bz) < o.w * .5 + 6 && Mabs((tx * (o.bx - o.ax) + tz * (o.bz - o.az)) / (Mhypot(o.bx - o.ax, o.bz - o.az) || 1)) < .55);
        if (!cr) continue;
        const cp = pairAt(cr.c, cr.w, cr.ax, cr.az, cr.bx, cr.bz);
        let hit = 0, bHit = 0;
        for (const s1 of [1, -1]) for (const s2 of [1, -1]) {
          if (inner(pr, nx * s1, nz * s1) || inner(cp, tx * s2, tz * s2)) continue;
          if (ew >= 14 && hit < 2 && meshes[21]?.count < cap) for (const ex of O.sEx) {
            const cx = ix + nx * s1 * (s.w * .5 + ex) + tx * s2 * (cr.w * .5 + ex), cz = iz + nz * s1 * (s.w * .5 + ex) + tz * s2 * (cr.w * .5 + ex);
            if (!farA(cx, cz, shades, 24, avoid, 7, bikes, 6)) continue;
            const y0 = spanH(SHADE_PTS.map(([u, v]) => [cx + u, cz + v]), .45, .45);
            if (y0 != null) { put(21, cx, y0 + sw, cz, Matan2(tx, tz)); shades.push([cx, cz]); avoid.push([cx, cz]); hit++; break; }
          }
          if (!bHit && id2 <= 44100 && meshes[26]?.count < cap) for (const ex of O.bEx) {
            const cx = ix + nx * s1 * (s.w * .5 + ex) + tx * s2 * (cr.w * .5 + ex + 2.2), cz = iz + nz * s1 * (s.w * .5 + ex) + tz * s2 * (cr.w * .5 + ex + 2.2);
            if (!farA(cx, cz, sboxes, 28, avoid, 4.2, bikes, 4.5)) continue;
            const y0 = spanH(rPts(cx, cz, tx, tz, nx, nz, .38, .3), .45, .38);
            if (y0 != null) { put(26, cx, y0 + sw, cz, Matan2(-nx * s1, -nz * s1)); sboxes.push([cx, cz]); avoid.push([cx, cz]); bHit = 1; break; }
          }
        }
      }
    }

    const placeFacade = (P, n, cx, cz, [slot, minE, dep, hw, maxR], kind, w, q = kind == 2) => {
      if (!meshes[slot] || meshes[slot].count >= meshes[slot].instanceMatrix.count) return;
      // cs: 다세대(q)의 편의점 정면(18),상업 차양(5), slot % 13 == 5인 슬롯은 FAC 중 이 둘뿐(4*6,17은 아님). 상가 띠 없는 면은 점수 +99(상가 띠 면이 있으면 그리로 옮김, C83 A), 끝내 상가 띠 면이 아니면 같은 자리에 빌라 현관(C82*C83 B)
      const cs = q && slot % 13 == 5, shK = (x, z) => sh.has(Mround(x * 5) * 1e6 + Mround(z * 5));
      const segs = allSegs.filter(s => Mabs((s.ax + s.bx) * .5 - cx) < 55 && Mabs((s.az + s.bz) * .5 - cz) < 55);
      let best, bestSc = 1e9, sz;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], ex = P[j * 2] - ax, ez = P[j * 2 + 1] - az, L = Mhypot(ex, ez);
        if (L < minE) continue;
        const mx = ax + ex * .5, mz = az + ez * .5;
        let nx = ez / L, nz = -ex / L;
        if (pointInPoly(mx + nx * .4, mz + nz * .4, P)) { nx = -nx; nz = -nz; }
        const fx = mx + nx * dep, fz = mz + nz * dep, wx = nz * hw, wz = nx * hw;
        // hit(d): 변 중점에서 바깥 d m, 좌우 ±hw 세 점 중 건물 안이 있나, 원래 앞 가림 검사(d = dep, 같은 식,같은 순서 → 결과 동일)를 현관 깊이 탐침과 공용
        const hit = d => [-1, 0, 1].some(k => inR(mx + nx * d - wx * k, mz + nz * d + wz * k));
        // 빌라 현관(17),편의점 정면(18),cs: 앞 가림 검사를 깊이 탐침 시작(1.55m)까지, 이웃 벽이 1.35~1.55m면 축소 못 하고 1배로 남아 통로 0.3m 미만(전수 1/4 표본 1,573/47,627)이던 면은 후보에서 뺌
        if (coverAt(fx, fz) == 3 || !far(avoid, fx, fz, 5.5) || !far(fp, mx, mz, 3.4) || !far(bikes, fx, fz, 4.5) || hit(slot > 16 || cs ? slot > 17 && !cs ? 2.15 : 1.55 : dep) || slot == 6 && [-.6, 0, .6].some(k => inR(mx + nx * 1.5 + nz * k, mz + nz * 1.5 - nx * k))) continue;
        // 한옥 대문(6): 문 폭(가운데 ±0.6m) 앞 1.5m(깊이 0.91 + 통로 0.6)에 이웃 벽이면 그 면은 뺌, 통로 0.6m 미만(진짜 막힘, 1/4 표본 89/527)만. 0.6~0.9m 통로는 실제 북촌 골목 폭과 맞아 그대로(리드 결정, C85 축소 탐침 무변)
        // w(아파트,학교,업무 동): civic 담 변(src/civic-props.js ~12m+ 변 중점 바깥 4.5m에서 2m 안 길)은 후보에서 뺌, 담(벽 바깥 1.5m)이 캐노피,편의점 앞을 가로지르던 것(1/4 표본 담 가로지름 846 중 아파트,학교 779)
        // 길은 civic onRoad와 같은 c ≤ 7(segs는 c ≤ 5라 작은 길 앞 아파트 캐노피 담 90 남던 것), w = 변 최소 길이(아파트, 학교, 업무 12 / 한옥 대문 동 8, civic k=2 낮은 집 담, 대문 앞 담 27)
        // 실제 상호 간판이 붙은 벽 앞은 비움(입면 소품은 절차적 추정, 간판은 상가정보 실데이터)
        if (sg.some(a => { for (let i = 0; i < a.length; i += 3) if (Mabs(a[i] - mx) < 40 && Mabs(a[i + 1] - mz) < 40 && Mabs((a[i] - mx) * nx + (a[i + 1] - mz) * nz) < 1 && Mabs((a[i] - mx) * nz - (a[i + 1] - mz) * nx) < hw + a[i + 2] + .4) return 1; })) continue;
        if (w && L >= w && streamer.roadSegsAround(mx + nx * 4.5, mz + nz * 4.5, 12, 7).some(s => rd(mx + nx * 4.5, mz + nz * 4.5, s) < 2)) continue;
        let minR = 99;
        // 다세대(q = k 2) 면 역할: 워커 무창 측벽(C76b*C77b, 25*75% 두 점 바깥 2m 또는 4m가 건물 안)과 같은 판정이면 점수 +99 → 빌라 현관,편의점 정면,차양은 쓸 만한 다른 면이 있으면 그 면으로, 없으면 원래 면 유지(현관 수 불변). 점수 < 40이라 다른 면끼리,맞벽면끼리 순서는 그대로
        const pw = q && [2, 4].some(o => [.25, .75].every(t => inR(ax + ex * t + nx * o, az + ez * t + nz * o)));
        for (const s of segs) {
          const d0 = rd(mx, mz, s), d1 = rd(fx, fz, s);
          if (d0 < dep + .55 || d1 < .55 || rd(fx - wx, fz + wz, s) < .55 || rd(fx + wx, fz - wz, s) < .55) { minR = 1e9; break; }
          if (d1 < minR && d1 < d0) minR = d1;
        }
        const sc = (minR < 28 ? minR : 40 - Mmin(L, 30)) + (pw || cs && !shK(mx, mz)) * 99;
        if (minR > maxR || sc >= bestSc) continue;
        const hL = heightAt(mx - wx, mz + wz), hR = heightAt(mx + wx, mz - wz);
        // 절차적 추정: 빌라 현관(slot 17, 깊이 1.29m 모델, 캐노피,디딤단 포함) 앞 이웃 벽이 가까우면 깊이(로컬 z)만 줄여 통로 0.9m 이상 남김(최소 0.5배).
        //   1.55m부터 0.1m씩 hit, 처음 닿는 d에서 이웃 벽까지 ≥ d − 0.1 → 배율 (d − 1)/1.29. 1.55m에서 바로 닿으면(0.5배로도 통로 부족) 그대로 1배, 2.25m까지 안 닿으면 d = 2.35 → min 1배
        // 한옥 대문(slot 6, 모델 바깥 깊이 0.91m, 처마)도 같은 깊이 탐침: 앞 1.55~2.25m에 이웃 벽이면 깊이 (d − 1)/1.29배(대문엔 보수적, 통로 ≥ 0.9m 넘게 남음)
        // 절차적 추정: 한옥 대문(slot 6, 모델 y −0.45 기초 ~ 3.68) 바닥 = min(6점 최고, 6점 최저 + 0.4), 예전 4점 최저는 북촌 경사지에서 오르막 쪽이 0.3m 넘게 묻힘 37%(793/2,145). 앞 귀 2점 추가로 기초(0.45) 아래 뜸 ≤ 0.09m. 다른 슬롯은 같은 4점 최저(출력 같음)
        // 빌라 현관(17, 기초 −0.40)과 다세대 편의점,차양 후보(cs, 대부분 현관으로 바뀜)도 같은 방식 + 0.35: 신림 0.3m 넘게 묻힘 680 → 197, 뜸 ≤ 0.08(cs 0.16). o = 0이면 min(최고, 최저) = 최저(출력 같음)
        // 나머지 입면 슬롯도 모델 기초 깊이(glb y 최저)에 맞춘 여유: 캐노피 4(−0.25) .2, 비다세대 차양 5(−0.20) .15, 편의점 18(−0.40) .35~6점 항상(o > 0, 표에 없는 17*18은 .35, cs도 .35). 성북 차양 >0.3m 묻힘 103 → 64, 뜸 ≤ 0.06
        if (Mabs(hL - hR) <= 1) { let d = 1.55; if (slot == 17 || cs || slot == 6) while (d < 2.3 && !hit(d)) d += .1; bestSc = sc; sz = d > 1.6 ? Mmin(1, (d - 1) / 1.29) : 1; const S = [heightAt(mx, mz), heightAt(fx, fz), hL, hR, heightAt(fx - wx, fz + wz), heightAt(fx + wx, fz - wz)], o = cs ? .35 : [.2, .15, .4][slot - 4] || .35; best = [mx, Mmin(Mmax(...S), Mmin(...S) + o), mz, Matan2(nx, nz)]; }
      }
      // (다세대 편의점 정면 후보도 위 깊이 탐침, 현관으로 바뀌면 같은 축소, 상가 띠 면에 남는 편의점(깊이 1.21m ≤ 1.29)도 통로 0.9m 보장) 다세대(q) 편의점 정면(slot 18)을 고른 면에 워커 상가 띠가 없으면(주거 벽) 같은 자리에 빌라 현관(17)으로, 현관은 폭 1.85 < 2.75,깊이 1.29 ≤ 앞 검사 1.3m라 같은 가림,도로 검사 안. 깊이 축소는 slot 17로 고른 경우만
      // 절차적 추정: 골목 맞은편 두 건물 입면 소품(현관 등)이 서로 파고들던 것(전 청크 6,266쌍, 거의 전부 마주 보는 쌍, 중심 거리 1.6~3.3m), 놓인 소품 변 중점(fp)에서 3.4m 안 변은 후보 제외(같은 벽 줄 이웃은 변 최소 5.5m라 영향 적음)
      // 계단실 현관(17)은 상가와 학교, 업무 건물, 큰길 정면에는 두지 않음 (entry-fit.mjs). 자리는 fp에 남겨 이웃 배치는 그대로
      if (!best) return;
      const at = cs && !shK(best[0], best[2]) ? 17 : slot;
      if (at !== 17 || stairEntryFits(kind, best[0], best[2], Msin(best[3]), Mcos(best[3]), segs)) put(at, ...best, 1, 1, sz);
      fp.push([best[0], best[2]]);
    };

    // 병합: 통합본 충돌체 목록엔 파라펫 띠(in),옥상 부속(옥탑방,물탱크 등, 둘 다 소속 건물 표식 bx 보유, streamer _gNum과 같은 기준)이 건물과 따로 들어 있음 → 동 루프에서 빼야 입면 소품(villa-stair-entry 등)이 띠마다 중복,200개 상한 선점하지 않음
    for (const list of coll.byChunk.values()) for (const b of list) {
      const P = b.pts;
      if (b.tank || b.ledge || b.bx !== undefined || !P || P.length < 6 || Mabs(P[0] - px) > 880 || Mabs(P[1] - pz) > 880) continue;
      const n = P.length >> 1;
      let cx = 0, cz = 0, bestL = 0, ux = 1, uz = 0;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, x = P[i * 2], z = P[i * 2 + 1], ex = P[j * 2] - x, ez = P[j * 2 + 1] - z, L = Mhypot(ex, ez);
        cx += x; cz += z;
        if (L > bestL) { bestL = L; ux = ex / L; uz = ez / L; }
      }
      cx /= n; cz /= n;
      const d = Mhypot(cx - px, cz - pz);
      if (d > 850) continue;
      const bk = (cx | 0) * 1e5 + (cz | 0);
      if (seen.has(bk) || blk(cx, cz)) continue;
      seen.add(bk);

      const h = b.top - heightAt(cx, cz);
      if (h < 2.6) continue;
      const hv = Mabs(Msin(cx + cz * 7) * 997) % 1;
      const inBuk = cx > -1200 && cx < 1700 && cz > -2500 && cz < -450;

      // K: 아파트(k 1),학교(4),업무(7) 동은 편의점 정면(18) 대신 유리 캐노피(4), 이 동들 길 쪽 변엔 civic 담(1.5m),업무 캐노피(5×3m)가 서서 편의점 앞을 막던 것(1/4 표본 509/8,803, 98%가 이 셋)
      const K = b.k % 3 != 1, fa = d < 260 && FAC[h >= 28 && !b.pil ? hv < .28 && K ? 4 : 0 : h >= 8 && h < 28 && !b.pil && hv < .72 ? hv < .36 ? K ? 4 : 0 : 1 : h >= 6.5 && h <= 17 && !b.pil && !b.ridge && b.x1 - b.x0 <= 28 && b.z1 - b.z0 <= 28 && !(h < 8 && inBuk) ? 3 : h < 8 && hv < .62 && inBuk ? 2 : 5]; // 출력 동일 축약: else-if 네 호출 → 색인 하나(FAC[5] = undefined → 호출 없음)
      fa && placeFacade(P, n, cx, cz, fa, b.k, K ? fa == FAC[2] && 8 : 12);

      if (b.ridge || h < 22) continue;
      let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
      for (let i = 0; i < n; i++) {
        const u = P[i * 2] * ux + P[i * 2 + 1] * uz, v = -P[i * 2] * uz + P[i * 2 + 1] * ux;
        u0 = Mmin(u0, u); u1 = Mmax(u1, u); v0 = Mmin(v0, v); v1 = Mmax(v1, v);
      }
      let uS = u1 - u0, vS = v1 - v0;
      if (vS > uS) { [uS, vS] = [vS, uS]; [ux, uz] = [-uz, ux]; }
      const yaw = Matan2(-uz, ux);

      if (vS >= 10 && uS >= 18 && uS / vS >= 1.6 && h <= 92 && hv < .85) {
        // 한국 아파트 단지 정문 문주 (apt-gate, slot 16): 도심 역사핵 외부 주거,단지 도로변 배치, >=45m 간격
        if (d < 340 && h >= 24 && !b.pil && d2(cx, cz, 0, 0) > 810000 && meshes[16]?.count < cap && far(gates, cx, cz, 32)) {
          let bestS = null, bestD = 52;
          for (const s of allSegs) {
            if (s.w < 8 || Mabs((s.ax + s.bx) * .5 - cx) > 75 || Mabs((s.az + s.bz) * .5 - cz) > 75) continue;
            const sd = rd(cx, cz, s);
            if (sd > 5 && sd < bestD) { bestD = sd; bestS = s; }
          }
          if (bestS) {
            const dx = bestS.bx - bestS.ax, dz = bestS.bz - bestS.az, L = Mhypot(dx, dz);
            if (L >= 10) {
              const tx = dx / L, tz = dz / L, t0 = clamp(((cx - bestS.ax) * dx + (cz - bestS.az) * dz) / (L * L), 0, 1);
              const fx = bestS.ax + dx * t0, fz = bestS.az + dz * t0;
              let nx = tz, nz = -tx;
              if ((cx - fx) * nx + (cz - fz) * nz < 0) { nx = -nx; nz = -nz; }
              for (const ex of O.gEx) {
                let placed = 0;
                for (const al of O.gAl) {
                  const gx = fx + tx * al + nx * (bestS.w * .5 + ex), gz = fz + tz * al + nz * (bestS.w * .5 + ex);
                  if (!far(gates, gx, gz, 45) || !far(avoid, gx, gz, 9.5) || !far(bikes, gx, gz, 7.5)) continue;
                  // the gate opens onto the complex grounds: no building within 8 m behind it (a gate against a wall was a common
                  //   street view mismatch, 2026-12-18)
                  if ([[0, 2.5], [0, 5], [0, 8], [-2.5, 5], [2.5, 5]].some(([u, v]) => inR(gx + tx * u + nx * v, gz + tz * u + nz * v))) continue;
                  const pts = [-3.85, 0, 3.85].flatMap(u => [-.95, .95].map(v => [gx + tx * u + nx * v, gz + tz * u + nz * v]));
                  const y0 = spanH(pts, .85, .55);
                  if (y0 != null) { put(16, gx, y0 + (ex <= (bestS.c <= 1 ? 4.5 : 3.5) ? (SW_Y[bestS.c] || 0) : 0), gz, Matan2(-nx, -nz)); gates.push([gx, gz]); placed = 1; break; }
                }
                if (placed) break;
              }
            }
          }
        }
        const sX = clamp(uS * .032, .7, 2.2), sZ = clamp(vS * .064, .6, 1.5);
        if (inRect(P, cx, cz, ux, uz, 10 * sX, 5 * sZ, 0)) {
          put(3, cx, b.top, cz, yaw, sX, clamp(.85 + sZ * .2, .95, 1.22), sZ); continue;
        }
      }
      if (d < 640 && h <= 65 && vS >= 8 && uS >= 12 && !b.pil && !(cx > -550 && cx < 420 && cz > -950 && cz < 400) && meshes[19]?.count < cap && (h < 34 ? hv < .45 : hv >= .72)) {
        const rs = clamp(uS * .046, .85, 1.32);
        let ry = yaw, fx = Msin(ry), fz = Mcos(ry);
        const ns = allSegs.find(s => s.w >= 10 && Mabs((s.ax + s.bx) * .5 - cx) < 70 && Mabs((s.az + s.bz) * .5 - cz) < 70);
        if (ns && ((ns.ax + ns.bx) * .5 - cx) * fx + ((ns.az + ns.bz) * .5 - cz) * fz < 0) { ry += Math.PI; fx = -fx; fz = -fz; }
        const off = Mmax(0, vS * .5 - 2.3 * rs), sx = cx + fx * off, sz = cz + fz * off;
        if (inRect(P, sx, sz, ux, uz, 4.8 * rs, 1.75 * rs, 0)) { put(19, sx, b.top, sz, ry, rs, rs, rs); continue; }
        if (inRect(P, cx, cz, ux, uz, 4.8 * rs, 1.9 * rs, 1)) { put(19, cx, b.top, cz, ry, rs, rs, rs); continue; }
      }
      if (h < 34 || vS < 14) continue;
      const s = clamp(vS * .058, .85, 2.1);
      if (inRect(P, cx, cz, ux, uz, 5 * s, 5 * s, 1))
        put(((hv * 3 | 0) + (h >= 65 ? 2 : 0)) % 3,
          cx, b.top, cz, yaw + (hv * 4 | 0) * 1.57, s, clamp(.85 + s * .2, .95, 1.22), s);
    }

    for (const w of streamer.roadWaysAround?.(px, pz, 380) || []) {
      if (w.bridge || w.c > 3 || w.w < 7 || !w.pts || w.pts.length < 2) continue;
      const P = w.pts, hw = w.w * .5, lift = SW_Y[w.c] || 0;
      // 문턱은 짝 차도면 바깥~바깥 폭(ew). 짝 틈 < 1.85m면 안쪽 다리가 짝 차도에 걸리므로 두 차도를 함께 걸치는 하나로(가운데를 짝 쪽으로 (ew - w)/2, 폭 ew)
      if (meshes[7]?.count < cap) for (let i = 0; i + 1 < P.length; i++) {
        const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, L = Mhypot(dx, dz);
        if (L < 38) continue;
        const pr = pairAt(w.c, w.w, ax, az, bx, bz), sp = pr && pr[3] < 1.85, gw = sp ? pr[0] : w.w, sh = sp ? (gw - w.w) * .5 : 0;
        if ((pr ? pr[0] : w.w) < 16) continue;
        const mx = (ax + bx) * .5 + (sp ? pr[1] * sh : 0), mz = (az + bz) * .5 + (sp ? pr[2] * sh : 0);
        if (d2(mx, mz, px, pz) > 144400 || !far(gantries, mx, mz, 260) || blk(mx, mz, 12)) continue;
        const tx = dx / L, tz = dz / L, nx = tz, nz = -tx, leg = gw * .5 + 1.2, l1x = mx + nx * leg, l1z = mz + nz * leg, l2x = mx - nx * leg, l2z = mz - nz * leg;
        if (!clearR(l1x, l1z, .65) || !clearR(l2x, l2z, .65)) continue;
        if (!allSegs.some(o => {
          const odx = o.bx - o.ax, odz = o.bz - o.az, oL = Mhypot(odx, odz) || 1;
          return Mabs((o.ax + o.bx) * .5 - mx) < 48 && Mabs((o.az + o.bz) * .5 - mz) < 48 && Mabs((tx * odx + tz * odz) / oL) < .72 && segD(mx, mz, o.ax, o.az, o.bx, o.bz) < o.w * .5 + 11;
        })) { const gy = Mmin(heightAt(mx, mz), heightAt(l1x, l1z), heightAt(l2x, l2z)), gyaw = Matan2(tx, tz), gsx = (gw + 2.4) / 21; put(7, mx, gy, mz, gyaw, gsx, 1, 1); gantries.push([mx, mz]); gInfo.push({ x: mx, y: gy, z: mz, yaw: gyaw, sx: gsx }); }
      }
      {
        let acc = 0, nF = 11, nH = 28, nG = 14;
        const kArr = [planters, posts, lockers, racks];
        const kit = meta.kit.map(r => { const c = r.slice(); c[1] = kArr[r[1]]; return c; });
        for (let i = 0; i + 1 < P.length; i++) {
          const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, L = Mhypot(dx, dz);
          if (L < 3) continue;
          // ew: 짝 차도면 바깥~바깥 폭(옛 합친 폭), 아래 문턱,키트 보도 거리 모두 ew로. 짝 쪽(inner)은 건너뜀
          const tx = dx / L, tz = dz / L, pr = pairAt(w.c, w.w, ax, az, bx, bz), ew = pr ? pr[0] : w.w;
          if (ew >= 14 && meshes[10]?.count < cap) for (; nF <= acc + L; nF += 22) {
            const qx = ax + tx * (nF - acc), qz = az + tz * (nF - acc);
            if (d2(qx, qz, px, pz) > 48400 || (nF - acc > 18 && acc + L - nF > 18 && ((qx + qz) & 1) && far(subXY, qx, qz, 65))) continue;
            for (const s of [1, -1]) {
              const nx = tz * s, nz = -tx * s, fx = qx + nx * (hw + .55), fz = qz + nz * (hw + .55);
              if (inner(pr, nx, nz) || !farA(fx, fz, fences, 15, bikes, 4.5, gates, 6, avoid, 5.5)) continue;
              const y0 = spanH([[fx, fz], [fx - tx * 1.55, fz - tz * 1.55], [fx + tx * 1.55, fz + tz * 1.55]], .38, .55);
              if (y0 != null) { put(10, fx, y0 + lift, fz, Matan2(-nx, -nz)); fences.push([fx, fz]); }
            }
          }
          if (ew >= 10 && meshes[11]?.count < cap) for (; nH <= acc + L; nH += 78) {
            const qx = ax + tx * (nH - acc), qz = az + tz * (nH - acc);
            if (d2(qx, qz, px, pz) > 48400) continue;
            const s0 = (((qx * .1 + qz * .1) | 0) & 1) ? 1 : -1, s = inner(pr, tz * s0, -tx * s0) ? -s0 : s0, nx = tz * s, nz = -tx * s, hx = qx + nx * (hw + 1.05), hz = qz + nz * (hw + 1.05);
            if (farA(hx, hz, hyds, 70, bikes, 4.2, fences, 2.2, gates, 5.5, avoid, 5.5) && !blk(hx, hz, 2) && clearR(hx, hz, .62)) {
              put(11, hx, heightAt(hx, hz) + lift, hz, Matan2(-nx, -nz)); hyds.push([hx, hz]);
            }
          }
          if (ew >= 14 && meshes[12]?.count < cap) for (; nG <= acc + L; nG += 20) {
            const qx = ax + tx * (nG - acc), qz = az + tz * (nG - acc);
            if (d2(qx, qz, px, pz) > 40000) continue;
            for (const s of [1, -1]) {
              const nx = tz * s, nz = -tx * s, gx = qx + nx * (hw + 1.45), gz = qz + nz * (hw + 1.45);
              if (inner(pr, nx, nz) || !farA(gx, gz, grates, 17, bikes, 4.5, hyds, 2.2, fences, 2.2, gates, 6, avoid, 5.5)) continue;
              const y0 = spanH(GR_PTS.map(([u, v]) => [gx + tx * u + nx * v, gz + tz * u + nz * v]), .34, .14, 1);
              if (y0 != null) { put(12, gx, y0 + lift, gz, Matan2(-nx, -nz)); grates.push([gx, gz]); }
            }
          }
          for (const k of kit) if (ew >= k[2] && ew <= k[3] && meshes[k[0]]?.count < cap) for (; k[5] <= acc + L; k[5] += k[6]) {
            const qx = ax + tx * (k[5] - acc), qz = az + tz * (k[5] - acc);
            if (d2(qx, qz, px, pz) > k[4]) continue;
            const sd0 = (((qx * .1 + qz * .1 + k[0]) | 0) & 1) ? 1 : -1;
            for (const s of [sd0, -sd0]) {
              const k8 = Array.isArray(k[8]) ? k[8][ew >= 14 ? 0 : 1] : k[8], nx = tz * s, nz = -tx * s, cx = qx + nx * (hw + k8), cz = qz + nz * (hw + k8);
              if (inner(pr, nx, nz) || !farA(cx, cz, k[1], k[7], avoid, 4.5, bikes, 4.5, fences, 2.2, hyds, 2.5, grates, 2.2, gates, 5.5)) continue;
              const y0 = spanH(rPts(cx, cz, tx, tz, nx, nz, k[9], k[10]), .42, k[11]);
              if (y0 != null) { put(k[0], cx, y0 + lift + k[12], cz, Matan2(-nx, -nz)); k[1].push([cx, cz]); avoid.push([cx, cz]); if (!k[13]) break; }
            }
          }
          acc += L;
        }
      }
      for (let i = 1; i + 1 < P.length; i++) {
        const [x0, z0] = P[i - 1], [x1, z1] = P[i], [x2, z2] = P[i + 1];
        if (d2(x1, z1, px, pz) > 57600) continue;
        const aX = x1 - x0, aZ = z1 - z0, bX = x2 - x1, bZ = z2 - z1, lA = Mhypot(aX, aZ), lB = Mhypot(bX, bZ);
        if (lA < 4 || lB < 4) continue;
        let ux = aX / lA, uz = aZ / lA, vx = bX / lB, vz = bZ / lB;
        // 굽은 곳도 ew 문턱, 바깥 굽이가 짝 쪽(분리대)이면 갈매기,가드레일 없음
        const deg = Math.acos(clamp(ux * vx + uz * vz, -1, 1)) * 57.2958, pr = pairAt(w.c, w.w, x1, z1, x2, z2), ew = pr ? pr[0] : w.w;
        if (deg < (ew >= 10 ? 12 : 20) || deg > 85) continue;
        if (ux * vz - uz * vx > 0) { const tx = ux, tz = uz; ux = -vx; uz = -vz; vx = -tx; vz = -tz; }
        let ox = -(uz + vz), oz = ux + vx;
        const oL = Mhypot(ox, oz) || 1;
        ox /= oL; oz /= oL;
        if (inner(pr, ox, oz)) continue;
        const cx = x1 + ox * (hw + 1), cz = z1 + oz * (hw + 1);
        if (meshes[8]?.count < cap && far(chevs, cx, cz, 12) && clearR(cx, cz, .65)) {
          put(8, cx, heightAt(cx, cz), cz, Matan2(ux * .78 + vx * .22, uz * .78 + vz * .22)); chevs.push([cx, cz]);
        }
        if (ew >= 10 && meshes[9]?.count < cap && lB >= 6.5) {
          const mx = (x1 + x2) * .5, mz = (z1 + z2) * .5, bx = (x2 - x1) / lB, bz = (z2 - z1) / lB;
          let rx = -bz, rz = bx;
          if (rx * ox + rz * oz < 0) { rx = -rx; rz = -rz; }
          const gx = mx + rx * (hw + .85), gz = mz + rz * (hw + .85);
          if (far(rails, gx, gz, 6.4) && clearR(gx, gz, .55) && clearR(gx - bx * 2.8, gz - bz * 2.8, .55) && clearR(gx + bx * 2.8, gz + bz * 2.8, .55)) {
            put(9, gx, Mmin(heightAt(gx, gz), heightAt(gx - bx * 2.8, gz - bz * 2.8), heightAt(gx + bx * 2.8, gz + bz * 2.8)), gz, Matan2(-rx, -rz)); rails.push([gx, gz]);
          }
        }
      }
    }

    // [BLDG-A48*A50] 빌드 단계 배치(chunks/bake.json 행, scripts/bake-props.mjs가 구움, 형식 .agent-shots/a48-format.md, 별도 파일):
    //   기존 배치를 다 끝낸 뒤 반경 400m 안 행만 put(기존 슬롯,장애물,결과 불변). 판정 코드는 빌드 스크립트에만, 런타임은 넣기만
    // 1km 타일 행(bk)은 update에서 받음([BLDG-A56], 아래 update 첫머리)
    for (const r of bk) d2(r[1], r[3], px, pz) < 16e4 && put(...r);
    for (const [sl, x, z, yaw, o = 0] of streams) {
      if (d2(x, z, px, pz) > 302500 || !meshes[sl]) continue;
      const r = meta.cr[sl - 38], c = Mcos(yaw) * r, s = Msin(yaw) * r, h0 = heightAt(x, z), h1 = heightAt(x + c, z - s), h2 = heightAt(x - c, z + s);
      put(sl, x, (sl > 42 ? Mmin(h0, h1, h2) - .015 : Mmin(Mmax(h0, h1, h2), Mmin(h0, h1, h2) + .25)) + o, z, yaw);
    }
    meshes.forEach(m => { if (m) { m.instanceMatrix.needsUpdate = true; if (m.count) m.computeBoundingSphere(); } });
    lastX = px; lastZ = pz;
  }

  return {
    readyPromise,
    get busy() { return nf + (ready && lastC < 0 && !isLowSpec?.()); }, // 촬영 대기(main shot): 받는 중인 타일 수 + 도착 뒤 아직 안 한 rebuild
    update(dt, p, tod) {
      if (!p) return;
      // 플레이어 ±500m 상자가 걸치는 1km 타일(항상 2×2)을 처음 한 번만 받음(ix에서 지움, 색인에 없는 빈 타일은 요청 0).
      //   500m: put 반경 400m + C103 대여소 행(13)을 쓰는 런타임 소품 간격 판정 far(bikes)의 최대 거리(역 320m + 도로 110m + 7.5m ≈ 440m)까지 덮음, 한 파일 때와 같은 결과
      // gpu-a b76: 요청이 rebuild(0.75초 간격 제한) 안에 있어 순간이동,로딩 뒤 요청이 늦고, 도착 뒤에도 다시 0.75초를 기다려 운동장 판,시계탑,소화전,봉투가
      //   0.8~2.3초 비었다 튀어나옴 → 매 프레임(색인 도착,GLB 준비 전에도) 요청하고, 도착하면 간격 제한 없이 다음 update에 rebuild(dtSum = 9)
      for (const a of [-500, 0, 500]) for (const c of [-500, 0, 500]) { const k = Math.floor((p.x + a) / 1e3) + '_' + Math.floor((p.z + c) / 1e3); ix.delete(k) && (nf++, getJ(assetUrl(`chunks/bake_${k}.json`), r => bk.push(r)).then(() => --nf || (dtSum = 9, lastC = -1))); }
      // 받는 중 타일이 0이 될 때 한 번만 rebuild, 타일 경계에서 2~3개가 거의 함께 오면 rebuild가 연달아 2~3번 돌던 것(A5cq nit 3)
      if (!ready) return;
      const low = isLowSpec?.();
      if (!low) {
        const c = streamer.committedCount;
        let sgN = 0; for (const g of streamer.root?.children || []) for (const o of g.children) o.userData.spots && sgN++;
        const av = sgN * 7 + (scene.getObjectByName('bus-stops')?.count || 0) + (scene.getObjectByName('seoul-metro-network') ? 1000 : 0);
        dtSum += dt;
        if (dtSum > .75 && (c != lastC || av != lastA || Mhypot(p.x - lastX, p.z - lastZ) > 140)) {
          lastC = c; lastA = av; dtSum = 0; rebuild(p.x, p.z);
        }
        uN.value = tod == 'night' ? 1 : tod == 'sunset' ? .65 : 0;
      }
      meshes.forEach(m => m && (m.visible = !low && m.count > 0));
      coll.propObstacles = low ? null : obstacles;
    },
    dispose() {
      if (disposed) return;
      disposed = 1; ready = 0;
      if (coll.propObstacles == obstacles) coll.propObstacles = null;
      obstacles.length = 0;
      meshes.forEach((m, i) => m && (scene.remove(m), m.geometry.dispose(), m.dispose(), meshes[i] = null));
      mat.dispose();
    },
  };
}
