// Push 7..12 (R04/R05/R06): 서울 옥상·입면·도로·보도·따릉이·공원·문주·빌라현관 통합 인스턴서
import * as THREE from '../three-ns.js';
import { assetUrl, pointInPoly, coverAt } from '../streamer.js';
import { loadGlbGeometries } from '../glb-lite.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion } from '../districts.js';
const { abs: Mabs, max: Mmax, min: Mmin, hypot: Mhypot, round: Mround, sin: Msin, cos: Mcos, atan2: Matan2 } = Math; // [BLDG-A36b·A39 atan2 추가] Math 별칭(같은 내장 함수·상수 — 출력 동일, gzip 절감)

const FILES = 'roof-helipad,roof-hvac-tower,roof-crown-frame,apt-gable-crown,building-glass-canopy,commercial-awning,hanok-gate,highway-gantry,curve-chevron,road-delineator,seoul-bollard-fence,seoul-hydrant,seoul-tree-grate,ddareungi-station,park-pavilion,park-bench-lamp,apt-gate,villa-stair-entry,seoul-convenience-front,seoul-rooftop-sign,seoul-subway-totem,seoul-crosswalk-shade,bike-rack,parcel-locker,sedge-planter,seoul-vent-grate,seoul-signal-box,seoul-postbox,hanriver-railing,hanriver-shade-pergola,hanriver-ramen-kiosk,school-yard'.split(',');
const FAC = [[4, 12, 2.7, 3.1, 28], [5, 8, 1.4, 2.5, 28], [6, 7, .9, 2.6, 99], [17, 5.5, 1.35, 1.85, 28], [18, 7.5, 1.3, 2.75, 22]];
const SW_Y = [.5, .495, .482, .47, .46];
const SLIDE = [14, -14, 22, -22, 32, -32, 44, -44, 56, -56, 6, -6];
const GR_PTS = [[0, 0], [-.72, -.72], [.72, -.72], [-.72, .72], [.72, .72]];
const PAV_PTS = [[0, 0], [2.6, 0], [-2.6, 0], [0, 2.6], [0, -2.6]];
const SHADE_PTS = [[0, 0], [1.65, 0], [-1.65, 0], [0, 1.65], [0, -1.65]];
// Local GLB coordinates: center X/Z, half width/depth and top height (Blender generators).
const OBSTACLES = {
  7: [[-10.5, 0, .41, .62, 7.62], [10.5, 0, .41, .62, 7.62]],
  9: [[0, 0, 3, .15, .8]],
  10: [[0, 0, 1.03, .07, .93], [-1.42, 0, .095, .095, .85], [1.42, 0, .095, .095, .85]],
  11: [[0, 0, .18, .18, .9]],
  13: [[.02, -.53, 2.53, .13, .65], [-2.25, -.36, .22, .14, 1.96]],
  15: [[-.28, -.05, .9, .3, .88], [1.06, -.1, .15, .15, 2.79]],
  20: [[0, 0, .25, .18, 4.42]],
  21: [[0, 0, .44, .44, 3.05]],
  22: [[0, 0, .88, .38, .85]],
  23: [[0, .01, .7, .31, 1.84]],
  24: [[0, 0, .67, .31, .78]],
  25: [[0, 0, 1.21, .56, .85]],
  26: [[0, 0, .35, .27, 1.39]],
  27: [[0, 0, .24, .26, 1.28]],
  28: [[0, 0, 2.42, .22, 1.08]],
  29: [[0, 0, 1.08, .98, .86], [-1.88, -1.38, .12, .12, 2.85], [1.88, -1.38, .12, .12, 2.85], [-1.88, 1.38, .12, .12, 2.85], [1.88, 1.38, .12, .12, 2.85]],
  30: [[-.6, -.3, 1.72, .96, 3.15], [1.68, -.15, .58, .86, 1.05]],
};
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

export function createRooftopProps({ scene, manifest, heightAt, streamer, coll, isLowSpec }) {
  const { lat, lon, kx, kz } = manifest.origin;
  const toX = v => (v - lon) * kx, toZ = v => (lat - v) * kz;
  const lms = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ));
  const zones = (manifest.zones || []).map(z => z.poly).filter(p => p?.length > 5);
  const bAnc = [], subXY = [], parks = [], hanParks = [];

  const uN = { value: 0 };
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, envMapIntensity: .85 });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uN = uN;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vLY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLY=position.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uN;varying float vLY;')
      .replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\nvec3 c=vColor.rgb;float s=clamp((c.b-c.r)*6.,0.,1.),e=.15+1.65*uN;roughnessFactor=.8-.6*s;metalnessFactor=.1+.5*s;float sg=step(6.2,vLY),wS=step(.75,min(c.r,min(c.g,c.b))),gS=step(.08,c.g)*step(c.r,.03),bS=step(.3,c.b)*step(c.r,.05),aS=step(.45,c.r)*step(.12,c.g)*step(c.b,.05),fy=clamp((vLY-6.25)/2.55,0.,1.),fl=.62+.52*pow(fy,1.25),sM=sg*min(1.,wS+gS+bS+aS),cM=step(.8,vLY)*step(vLY,2.2)*step(.75,c.r)*step(.38,c.g)*step(c.b,.025),dM=step(.7,vLY)*step(vLY,1.6)*step(.75,c.r)*step(.06,c.g)*step(c.g,.22)*step(c.b,.02),rM=step(.45,vLY)*step(vLY,.95)*step(.88,min(c.r,min(c.g,c.b))),kM=step(.74,vLY)*step(vLY,1.8)*step(.78,c.g)*step(.6,c.b)*step(c.r,.48),hM=step(1.64,vLY)*step(vLY,2.02)*(1.55*step(.3,c.g)*step(.08,c.b)*step(c.r,.05)+.52*step(.85,min(c.r,min(c.g,c.b)))),wG=step(2.2,vLY)*step(vLY,5.25)*step(.86,c.r)*step(.68,c.g)*step(.26,c.b)*step(c.b,.48),uL=step(1.55,vLY)*step(vLY,5.65)*(step(.48,c.b)*step(.48,c.g)*step(c.r,.15)+step(.7,c.r)*step(.22,c.b)*step(c.g,.25)+step(.88,c.r)*step(.44,c.g)*step(c.g,.65)*step(.1,c.b)*step(c.b,.24)+step(.94,c.b)*step(.8,c.r)),uI=step(.45,vLY)*step(vLY,2.55)*step(.86,c.r)*step(.74,c.g)*step(c.g,.86)*step(.52,c.b)*step(c.b,.68);totalEmissiveRadiance+=(vec3(4.8,.2,.1)*step(.6,c.r-max(c.g,c.b))+vec3(.2,2.,.5)*step(.5,c.g-max(c.r,c.b))+vec3(2.8,2.,1.)*step(.9,min(c.r,c.g))*step(c.b,.7))*e+vec3(.45,1.15,.92)*kM*(.22+1.15*uN)+(c*fl*mix(vec3(1.85,1.95,1.8),vec3(1.25,1.22,1.12),wS)*mix(vec3(1.),vec3(1.06,1.03,.94),fy)*sM+c*(.72*cM+.58*dM+hM)+vec3(.75,.82,.95)*rM+mix(vec3(3.6,1.88,.42),vec3(1.75,1.34,.74),step(2.75,vLY))*wG+c*1.85*min(1.,uL)+vec3(1.45,1.25,.88)*uI)*uN;');
  };

  const meshes = Array(FILES.length).fill(null);
  const obstacles = [], bk = []; // [BLDG-A50] bk: 빌드 단계 배치 행(chunks/bake.json)
  let ready = 0, disposed = 0, lastC = -1, lastA = -1, lastX = 1e9, lastZ = 1e9, dtSum = 9;
  const m4 = new THREE.Matrix4(), scl = new THREE.Vector3();

  const getJ = async (url, apply) => {
    try {
      const response = await fetch(url);
      if (response.ok && !disposed) {
        const rows = await response.json();
        const list = Array.isArray(rows) ? rows : rows?.stations; // [JS-DIET-3] subway-stations.json = { stations, lines, routes }
        if (!disposed && Array.isArray(list)) list.forEach(apply);
      }
    } catch (error) {
      if (!disposed) console.warn('[rooftop props] optional data load failed', url, error);
    }
  };
  const readyPromise = Promise.all([
    ...FILES.map((f, i) => loadGlbGeometries(assetUrl(`models/${f}.glb`)).then(l => {
      const [g, ...unused] = Object.values(l);
      unused.forEach(geometry => geometry.dispose());
      if (!g) return;
      if (disposed) return g.dispose();
      // [BLDG-C81c] 빌라 현관 캐노피 사선 지지대 2개(모델 정점 32개: |x| ≈ 1.28, 높이 2.48~3.08, 벽에서 0.42~1.18m — 이 조건에 드는 정점은 막대뿐, 검사로 확인)의 높이를 2.5m 기준 절반으로:
      //   위 끝(벽돌 기둥 앞면 z 0.44, 높이 3.06) → 2.78, 아래 끝(캐노피 윗면 안 2.5)은 그대로. 깊이 축소(C81b, 최소 0.5배)에서도 기둥 앞면·캐노피와 함께 줄어 붙어 있고 기울기 21°(1배)~38°(0.5배) — 축소 시 거의 수직으로 솟던 막대 수정. 위 끝은 띠돌림(2.45~2.67m) 위
      if (i == 17) for (let a = g.attributes.position.array, v = 0; v < a.length; v += 3) if (Mabs(Mabs(a[v]) - 1.28) < .03 && a[v + 1] > 2.47 && a[v + 2] > .4) a[v + 1] = 1.25 + a[v + 1] / 2;
      const im = new THREE.InstancedMesh(g, mat, i == 17 ? 400 : 200); // [BLDG-C83] 빌라 현관(17)만 상한 400 — C82·C83로 편의점·차양 자리가 현관으로 바뀌어 밀집 다세대 지역(망원·성북)에서 200을 넘음. 아래 상한 검사는 버퍼 크기(instanceMatrix.count)로
      im.name = f; im.count = 0; im.frustumCulled = true; im.visible = false;
      scene.add(meshes[i] = im);
    }, () => {})),
    // [BLDG-A50] 빌드 단계 배치 행 [slot, x, y, z, yaw, sx?, sy?, sz?] — 부팅 manifest 밖 별도 파일 chunks/bake.json(청크 데이터와 같은 자산 경로 assetUrl — rooftop-props는 로딩 화면 뒤에 생성), 실패하면 getJ가 조용히 무시
    getJ(assetUrl('chunks/bake.json'), r => bk.push(r)),
    getJ('data/subway-stations.json', s => { const x = toX(s.lon), z = toZ(s.lat); subXY.push([x, z]); bAnc.push([x, z, 0]); }),
    getJ('data/ddareungi-parks.json', ([la, lo]) => bAnc.push([toX(lo), toZ(la), 1])),
    getJ('data/seoul-parks.json', k => parks.push([toX(k.c[1]), toZ(k.c[0]), k.p.map(([la, lo, y]) => [toX(lo), toZ(la), y]), k.b.map(([la, lo, y]) => [toX(lo), toZ(la), y])])),
    getJ('data/hanriver-parks.json', k => hanParks.push([toX(k.c[1]), toZ(k.c[0]), [k.r, k.g, k.k].map(a => a.map(([la, lo, y]) => [toX(lo), toZ(la), y]))])),
  ]).then(() => { ready = !disposed; lastC = -1; });

  const put = (i, x, y, z, yaw, sx = 1, sy = 1, sz = 1) => {
    const m = meshes[i];
    if (!m || m.count >= m.instanceMatrix.count) return;
    m.setMatrixAt(m.count++, m4.makeRotationY(yaw).scale(scl.set(sx, sy, sz)).setPosition(x, y, z));
    const boxes = OBSTACLES[i];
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
    // [BLDG-C82] 워커 1층 상가 띠 면(mats.shop 메시, 정점 4개 = 한 면, 앞 두 정점 = 변 양끝)의 변 중점 키(0.2m 격자, x·1e6 + z — |z·5| < 5e5라 겹침 없음)
    streamer.root?.traverse(c => c.material == streamer.mats.shop && c.geometry.attributes.position.array.forEach((x, v, P) => v % 12 || sh.add(Mround((x + P[v + 3]) * 2.5) * 1e6 + Mround((P[v + 2] + P[v + 5]) * 2.5))));
    const rd = (x, z, s) => segD(x, z, s.ax, s.az, s.bx, s.bz) - s.w * .5;
    const blk = (x, z, r = 8) => lms.some(l => inHeroLandmarkExclusion(l, x, z, r)) || zones.some(p => pointInPoly(x, z, p));
    const allSegs = streamer.roadSegsAround?.(px, pz, 460, 5) || [];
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

    const gantries = [], chevs = [], rails = [], bikes = [], fences = [], hyds = [], grates = [], gates = [], avoid = [];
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
    const bikePts = (cx, cz, tx, tz, nx, nz) => [-2.55, 0, 2.55].flatMap(u => [-.68, 1.02].map(v => [cx + tx * u - nx * v, cz + tz * u - nz * v]));

    // R06: 따릉이 대여소 (지하철역 출구 + 공원 진입로 보도 스냅)
    if (meshes[13]) for (const [ax, az, isPark] of bAnc) {
      if (d2(ax, az, px, pz) > 102400 || !far(bikes, ax, az, 36)) continue;
      const near = allSegs.filter(s => s.c <= 4 && s.w >= 6).map(s => [segD(ax, az, s.ax, s.az, s.bx, s.bz), s]).filter(e => e[0] < 95).sort((a, b) => a[0] - b[0]);
      let ok = 0;
      for (let ni = 0; ni < Mmin(14, near.length) && !ok; ni++) {
        const s = near[ni][1], dx = s.bx - s.ax, dz = s.bz - s.az, L = Mhypot(dx, dz);
        if (L < 6) continue;
        const tx = dx / L, tz = dz / L, t0 = clamp(((ax - s.ax) * dx + (az - s.az) * dz) / (L * L), 0, 1), fx = s.ax + dx * t0, fz = s.az + dz * t0;
        for (const sd of [1, -1]) {
          const nx = tz * sd, nz = -tx * sd;
          for (const ex of [1.85, 2.35, 1.45, 2.95]) {
            for (const al of SLIDE) {
              const cx = fx + tx * al + nx * (s.w * .5 + ex), cz = fz + tz * al + nz * (s.w * .5 + ex);
              if (!far(avoid, cx, cz, 9.5) || !far(bikes, cx, cz, 36)) continue;
              const y0 = spanH(bikePts(cx, cz, tx, tz, nx, nz), .32, .45);
              if (y0 != null) { put(13, cx, y0 + (SW_Y[s.c] || 0), cz, Matan2(-nx, -nz)); bikes.push([cx, cz]); ok = 1; break; }
            }
            if (ok) break;
          }
          if (ok) break;
        }
      }
      if (!ok && isPark) for (let r = 0; r <= 32 && !ok; r += 8) for (let k = 0; k < (r ? 8 : 1); k++) {
        const a = k * .7854, cx = ax + Mcos(a) * r, cz = az + Msin(a) * r, y0 = spanH(bikePts(cx, cz, 1, 0, 0, -1), .32, .45);
        if (y0 != null && far(avoid, cx, cz, 9.5)) { put(13, cx, y0, cz, 0); bikes.push([cx, cz]); ok = 1; break; }
      }
    }

    // Track B + R13: 지하철역 폴사인(20)·환풍구(25)·자전거거치대(22) + 교차로 그늘막(21)·신호제어함(26)
    const totems = [], shades = [], racks = [], lockers = [], planters = [], vents = [], sboxes = [], posts = [];
    const rPts = (cx, cz, tx, tz, nx, nz, u, v) => [
      [cx - tx * u - nx * v, cz - tz * u - nz * v], [cx + tx * u - nx * v, cz + tz * u - nz * v],
      [cx - tx * u + nx * v, cz - tz * u + nz * v], [cx + tx * u + nx * v, cz + tz * u + nz * v],
    ];
    if (meshes[20] || meshes[22] || meshes[25]) for (const [ax, az] of subXY) {
      const sd2 = d2(ax, az, px, pz);
      if (sd2 > 102400) continue;
      const near = allSegs.filter(s => s.c <= 4 && s.w >= 6).map(s => [segD(ax, az, s.ax, s.az, s.bx, s.bz), s]).filter(e => e[0] < 110).sort((a, b) => a[0] - b[0]);
      let ok = !(meshes[20] && far(totems, ax, az, 26)), vHit = 0, rHit = 0;
      for (let ni = 0; ni < Mmin(20, near.length) && (!ok || (sd2 <= 62500 && (vHit < 2 || !rHit))); ni++) {
        const s = near[ni][1], dx = s.bx - s.ax, dz = s.bz - s.az, L = Mhypot(dx, dz);
        if (L < 6) continue;
        const tx = dx / L, tz = dz / L, t0 = clamp(((ax - s.ax) * dx + (az - s.az) * dz) / (L * L), 0, 1), fx = s.ax + dx * t0, fz = s.az + dz * t0;
        for (const sd of [1, -1]) {
          const nx = tz * sd, nz = -tx * sd;
          if (!ok) for (const ex of [1.35, 2.05, 2.85, 3.85, 5.0]) {
            for (const al of [0, 8, -8, 16, -16, 26, -26, 38, -38, 52, -52]) {
              const cx = fx + tx * al + nx * (s.w * .5 + ex), cz = fz + tz * al + nz * (s.w * .5 + ex);
              if (!far(avoid, cx, cz, 4.6) || !far(bikes, cx, cz, 4.8) || !far(totems, cx, cz, 26)) continue;
              const y0 = spanH([[cx, cz], [cx + nx * .42, cz + nz * .42], [cx - nx * .42, cz - nz * .42]], .5, .45);
              if (y0 != null) { put(20, cx, y0 + (SW_Y[s.c] || 0), cz, Matan2(tx, tz)); totems.push([cx, cz]); avoid.push([cx, cz]); ok = 1; break; }
            }
            if (ok) break;
          }
          if (sd2 <= 62500 && s.w >= 8 && meshes[25]?.count < 200 && vHit < 2) for (const ex of [1.95, 2.75, 3.55]) {
            for (const al of [12, -12, 24, -24, 36, -36]) {
              const cx = fx + tx * al + nx * (s.w * .5 + ex), cz = fz + tz * al + nz * (s.w * .5 + ex);
              if (!far(avoid, cx, cz, 5.2) || !far(bikes, cx, cz, 5) || !far(vents, cx, cz, 16)) continue;
              const y0 = spanH(rPts(cx, cz, tx, tz, nx, nz, 1.22, .58), .45, .4);
              if (y0 != null) { put(25, cx, y0 + (SW_Y[s.c] || 0), cz, Matan2(-nx, -nz)); vents.push([cx, cz]); avoid.push([cx, cz]); vHit++; break; }
            }
            if (vHit >= 2) break;
          }
          if (sd2 <= 57600 && meshes[22]?.count < 200 && !rHit) for (const ex of [1.65, 2.35, 3.05]) {
            for (const al of [18, -18, 30, -30, 8, -8]) {
              const cx = fx + tx * al + nx * (s.w * .5 + ex), cz = fz + tz * al + nz * (s.w * .5 + ex);
              if (!far(avoid, cx, cz, 4.8) || !far(bikes, cx, cz, 5) || !far(racks, cx, cz, 28)) continue;
              const y0 = spanH(rPts(cx, cz, tx, tz, nx, nz, .9, .4), .42, .14);
              if (y0 != null) { put(22, cx, y0 + (SW_Y[s.c] || 0) - .01, cz, Matan2(-nx, -nz)); racks.push([cx, cz]); avoid.push([cx, cz]); rHit = 1; break; }
            }
            if (rHit) break;
          }
        }
      }
      if (!ok) for (let r = 10; r <= 50 && !ok; r += 8) for (let k = 0; k < 12; k++) {
        const a = k * .5236, cx = ax + Mcos(a) * r, cz = az + Msin(a) * r;
        if (!far(avoid, cx, cz, 4.6) || !far(bikes, cx, cz, 4.8)) continue;
        const y0 = spanH([[cx, cz], [cx + .4, cz], [cx - .4, cz]], .5, .45);
        if (y0 != null) { put(20, cx, y0 + .46, cz, a); totems.push([cx, cz]); avoid.push([cx, cz]); ok = 1; break; }
      }
    }
    if (meshes[21] || meshes[26]) for (const s of allSegs) {
      if (s.c > 2 || s.w < 12 || d2((s.ax + s.bx) * .5, (s.az + s.bz) * .5, px, pz) > 62500) continue;
      const dx = s.bx - s.ax, dz = s.bz - s.az, L = Mhypot(dx, dz);
      if (L < 8) continue;
      const tx = dx / L, tz = dz / L, nx = tz, nz = -tx;
      for (const [ix, iz] of [[s.ax, s.az], [s.bx, s.bz]]) {
        const id2 = d2(ix, iz, px, pz);
        if (id2 > 48400) continue;
        const cr = allSegs.find(o => o != s && o.w >= 6 && Mabs((o.ax + o.bx) * .5 - ix) < 55 && Mabs((o.az + o.bz) * .5 - iz) < 55 && segD(ix, iz, o.ax, o.az, o.bx, o.bz) < o.w * .5 + 6 && Mabs((tx * (o.bx - o.ax) + tz * (o.bz - o.az)) / (Mhypot(o.bx - o.ax, o.bz - o.az) || 1)) < .55);
        if (!cr) continue;
        let hit = 0, bHit = 0;
        for (const s1 of [1, -1]) for (const s2 of [1, -1]) {
          if (s.w >= 14 && hit < 2 && meshes[21]?.count < 200) for (const ex of [2.45, 3.05, 2.05]) {
            const cx = ix + nx * s1 * (s.w * .5 + ex) + tx * s2 * (cr.w * .5 + ex), cz = iz + nz * s1 * (s.w * .5 + ex) + tz * s2 * (cr.w * .5 + ex);
            if (!far(shades, cx, cz, 24) || !far(avoid, cx, cz, 7) || !far(bikes, cx, cz, 6)) continue;
            const y0 = spanH(SHADE_PTS.map(([u, v]) => [cx + u, cz + v]), .45, .45);
            if (y0 != null) { put(21, cx, y0 + (SW_Y[s.c] || 0), cz, Matan2(tx, tz)); shades.push([cx, cz]); avoid.push([cx, cz]); hit++; break; }
          }
          if (!bHit && id2 <= 44100 && meshes[26]?.count < 200) for (const ex of [1.55, 2.2, 2.9]) {
            const cx = ix + nx * s1 * (s.w * .5 + ex) + tx * s2 * (cr.w * .5 + ex + 2.2), cz = iz + nz * s1 * (s.w * .5 + ex) + tz * s2 * (cr.w * .5 + ex + 2.2);
            if (!far(sboxes, cx, cz, 28) || !far(avoid, cx, cz, 4.2) || !far(bikes, cx, cz, 4.5)) continue;
            const y0 = spanH(rPts(cx, cz, tx, tz, nx, nz, .38, .3), .45, .38);
            if (y0 != null) { put(26, cx, y0 + (SW_Y[s.c] || 0), cz, Matan2(-nx * s1, -nz * s1)); sboxes.push([cx, cz]); avoid.push([cx, cz]); bHit = 1; break; }
          }
        }
      }
    }

    // R05: 서울 6대 주요 공원 조경 소품 (육각정 정자 + 목재 벤치·청동 공원등·안내판)
    for (const [cx, cz, pavs, benches] of parks) {
      if (d2(cx, cz, px, pz) > 360000) continue;
      if (meshes[14]) for (const [x, z, yaw] of pavs) {
        if (d2(x, z, px, pz) > 202500) continue;
        const y0 = spanH(PAV_PTS.map(([u, v]) => [x + u, z + v]), 1.5, .75);
        if (y0 != null) put(14, x, y0, z, yaw);
      }
      if (meshes[15]) for (const [x, z, yaw] of benches) {
        if (d2(x, z, px, pz) > 202500) continue;
        const c = Mcos(yaw), s = Msin(yaw);
        const y0 = spanH([[x, z], [x + c * 1.5, z - s * 1.5], [x - c * 1.5, z + s * 1.5]], 1.0, .55);
        if (y0 != null) put(15, x, y0, z, yaw);
      }
    }

    // R14: 한강공원 수변 소품 (안전난간·그늘막 파고라·라면 매점)
    const HR = [[28, 2.4, .3], [29, 2.1, 1.6], [30, 2.4, 1.4]];
    for (const [cx, cz, grp] of hanParks) {
      if (d2(cx, cz, px, pz) > 810000) continue;
      for (let gi = 0; gi < 3; gi++) {
        const [sl, hw, hd] = HR[gi];
        if (!meshes[sl]) continue;
        for (const [x, z, yaw] of grp[gi]) {
          if (d2(x, z, px, pz) > 302500) continue;
          const c = Mcos(yaw), s = Msin(yaw);
          const y0 = spanH([[x, z], ...rPts(x, z, c, -s, s, c, hw, hd)], .8, .65);
          if (y0 != null) put(sl, x, y0, z, yaw);
        }
      }
    }

    const placeFacade = (P, n, cx, cz, [slot, minE, dep, hw, maxR], q) => {
      if (!meshes[slot] || meshes[slot].count >= meshes[slot].instanceMatrix.count) return;
      // [BLDG-C83] cs: 다세대(q)의 편의점 정면(18)·상업 차양(5) — slot % 13 == 5인 슬롯은 FAC 중 이 둘뿐(4·6·17은 아님). 상가 띠 없는 면은 점수 +99(상가 띠 면이 있으면 그리로 옮김, C83 A), 끝내 상가 띠 면이 아니면 같은 자리에 빌라 현관(C82·C83 B)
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
        // [BLDG-C81b] hit(d): 변 중점에서 바깥 d m, 좌우 ±hw 세 점 중 건물 안이 있나 — 원래 앞 가림 검사(d = dep, 같은 식·같은 순서 → 결과 동일)를 현관 깊이 탐침과 공용
        const hit = d => [-1, 0, 1].some(k => inR(mx + nx * d - wx * k, mz + nz * d + wz * k));
        if (coverAt(fx, fz) == 3 || !far(avoid, fx, fz, 5.5) || !far(fp, mx, mz, 3.4) || !far(bikes, fx, fz, 4.5) || hit(dep)) continue;
        let minR = 99;
        // [BLDG-C80b] 다세대(q = k 2) 면 역할: 워커 무창 측벽(C76b·C77b — 25·75% 두 점 바깥 2m 또는 4m가 건물 안)과 같은 판정이면 점수 +99 → 빌라 현관·편의점 정면·차양은 쓸 만한 다른 면이 있으면 그 면으로, 없으면 원래 면 유지(현관 수 불변). 점수 < 40이라 다른 면끼리·맞벽면끼리 순서는 그대로
        const pw = q && [2, 4].some(o => [.25, .75].every(t => inR(ax + ex * t + nx * o, az + ez * t + nz * o)));
        for (const s of segs) {
          const d0 = rd(mx, mz, s), d1 = rd(fx, fz, s);
          if (d0 < dep + .55 || d1 < .55 || rd(fx - wx, fz + wz, s) < .55 || rd(fx + wx, fz - wz, s) < .55) { minR = 1e9; break; }
          if (d1 < minR && d1 < d0) minR = d1;
        }
        const sc = (minR < 28 ? minR : 40 - Mmin(L, 30)) + (pw || cs && !shK(mx, mz)) * 99;
        if (minR > maxR || sc >= bestSc) continue;
        const hL = heightAt(mx - wx, mz + wz), hR = heightAt(mx + wx, mz - wz);
        // [BLDG-C81b] 절차적 추정: 빌라 현관(slot 17, 깊이 1.29m 모델 — 캐노피·디딤단 포함) 앞 이웃 벽이 가까우면 깊이(로컬 z)만 줄여 통로 0.9m 이상 남김(최소 0.5배).
        //   1.55m부터 0.1m씩 hit, 처음 닿는 d에서 이웃 벽까지 ≥ d − 0.1 → 배율 (d − 1)/1.29. 1.55m에서 바로 닿으면(0.5배로도 통로 부족) 그대로 1배, 2.25m까지 안 닿으면 d = 2.35 → min 1배
        // [BLDG-C85] 한옥 대문(slot 6, 모델 바깥 깊이 0.91m — 처마)도 같은 깊이 탐침: 앞 1.55~2.25m에 이웃 벽이면 깊이 (d − 1)/1.29배(대문엔 보수적 — 통로 ≥ 0.9m 넘게 남음)
        // [BLDG-C92] 절차적 추정: 한옥 대문(slot 6, 모델 y −0.45 기초 ~ 3.68) 바닥 = min(6점 최고, 6점 최저 + 0.4) — 예전 4점 최저는 북촌 경사지에서 오르막 쪽이 0.3m 넘게 묻힘 37%(793/2,145). 앞 귀 2점 추가로 기초(0.45) 아래 뜸 ≤ 0.09m. 다른 슬롯은 같은 4점 최저(출력 같음)
        // [BLDG-C93] 빌라 현관(17, 기초 −0.40)과 다세대 편의점·차양 후보(cs — 대부분 현관으로 바뀜)도 같은 방식 + 0.35: 신림 0.3m 넘게 묻힘 680 → 197 · 뜸 ≤ 0.08(cs 0.16). o = 0이면 min(최고, 최저) = 최저(출력 같음)
        // [BLDG-C94] 나머지 입면 슬롯도 모델 기초 깊이(glb y 최저)에 맞춘 여유: 캐노피 4(−0.25) .2 · 비다세대 차양 5(−0.20) .15 · 편의점 18(−0.40) .35 — 6점 항상(o > 0, 표에 없는 17·18은 .35, cs도 .35). 성북 차양 >0.3m 묻힘 103 → 64 · 뜸 ≤ 0.06
        if (Mabs(hL - hR) <= 1) { let d = 1.55; if (slot == 17 || cs || slot == 6) while (d < 2.3 && !hit(d)) d += .1; bestSc = sc; sz = d > 1.6 ? Mmin(1, (d - 1) / 1.29) : 1; const S = [heightAt(mx, mz), heightAt(fx, fz), hL, hR, heightAt(fx - wx, fz + wz), heightAt(fx + wx, fz - wz)], o = cs ? .35 : [.2, .15, .4][slot - 4] || .35; best = [mx, Mmin(Mmax(...S), Mmin(...S) + o), mz, Matan2(nx, nz)]; }
      }
      // [BLDG-C82] (다세대 편의점 정면 후보도 위 깊이 탐침 — 현관으로 바뀌면 같은 축소, 상가 띠 면에 남는 편의점(깊이 1.21m ≤ 1.29)도 통로 0.9m 보장) 다세대(q) 편의점 정면(slot 18)을 고른 면에 워커 상가 띠가 없으면(주거 벽) 같은 자리에 빌라 현관(17)으로 — 현관은 폭 1.85 < 2.75·깊이 1.29 ≤ 앞 검사 1.3m라 같은 가림·도로 검사 안. 깊이 축소(C81b)는 slot 17로 고른 경우만
      // [BLDG-C96] 절차적 추정: 골목 맞은편 두 건물 입면 소품(현관 등)이 서로 파고들던 것(전 청크 6,266쌍, 거의 전부 마주 보는 쌍, 중심 거리 1.6~3.3m) — 놓인 소품 변 중점(fp)에서 3.4m 안 변은 후보 제외(같은 벽 줄 이웃은 변 최소 5.5m라 영향 적음)
      best && put(cs && !shK(best[0], best[2]) ? 17 : slot, ...best, 1, 1, sz) & fp.push([best[0], best[2]]);
    };

    // [BLDG-C74] 병합: 통합본 충돌체 목록엔 파라펫 띠(in)·옥상 부속(옥탑방·물탱크 등 — 둘 다 소속 건물 표식 bx 보유, streamer _gNum과 같은 기준)이 건물과 따로 들어 있음 → 동 루프에서 빼야 입면 소품(villa-stair-entry 등)이 띠마다 중복·200개 상한 선점하지 않음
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

      const fa = d < 260 && FAC[h >= 28 && !b.pil ? hv < .28 ? 4 : 0 : h >= 8 && h < 28 && !b.pil && hv < .72 ? hv < .36 ? 4 : 1 : h >= 6.5 && h <= 17 && !b.pil && !b.ridge && b.x1 - b.x0 <= 28 && b.z1 - b.z0 <= 28 && !(h < 8 && inBuk) ? 3 : h < 8 && hv < .62 && inBuk ? 2 : 5]; // [BLDG-C95] 출력 동일 축약: else-if 네 호출 → 색인 하나(FAC[5] = undefined → 호출 없음)
      fa && placeFacade(P, n, cx, cz, fa, b.k == 2);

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
        // 한국 아파트 단지 정문 문주 (apt-gate, slot 16): 도심 역사핵 외부 주거·단지 도로변 배치, >=45m 간격
        if (d < 340 && h >= 24 && !b.pil && d2(cx, cz, 0, 0) > 810000 && meshes[16]?.count < 200 && far(gates, cx, cz, 32)) {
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
              for (const ex of [3.2, 4.6, 6.0, 2.3]) {
                let placed = 0;
                for (const al of [0, 7, -7, 14, -14]) {
                  const gx = fx + tx * al + nx * (bestS.w * .5 + ex), gz = fz + tz * al + nz * (bestS.w * .5 + ex);
                  if (!far(gates, gx, gz, 45) || !far(avoid, gx, gz, 9.5) || !far(bikes, gx, gz, 7.5)) continue;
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
      if (d < 640 && h <= 65 && vS >= 8 && uS >= 12 && !b.pil && !(cx > -550 && cx < 420 && cz > -950 && cz < 400) && meshes[19]?.count < 200 && (h < 34 ? hv < .45 : hv >= .72)) {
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
      if (w.w >= 16 && meshes[7]?.count < 200) for (let i = 0; i + 1 < P.length; i++) {
        const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, L = Mhypot(dx, dz);
        if (L < 38) continue;
        const mx = (ax + bx) * .5, mz = (az + bz) * .5;
        if (d2(mx, mz, px, pz) > 144400 || !far(gantries, mx, mz, 260) || blk(mx, mz, 12)) continue;
        const tx = dx / L, tz = dz / L, nx = tz, nz = -tx, leg = hw + 1.2, l1x = mx + nx * leg, l1z = mz + nz * leg, l2x = mx - nx * leg, l2z = mz - nz * leg;
        if (!clearR(l1x, l1z, .65) || !clearR(l2x, l2z, .65)) continue;
        if (!allSegs.some(o => {
          const odx = o.bx - o.ax, odz = o.bz - o.az, oL = Mhypot(odx, odz) || 1;
          return Mabs((o.ax + o.bx) * .5 - mx) < 48 && Mabs((o.az + o.bz) * .5 - mz) < 48 && Mabs((tx * odx + tz * odz) / oL) < .72 && segD(mx, mz, o.ax, o.az, o.bx, o.bz) < o.w * .5 + 11;
        })) { put(7, mx, Mmin(heightAt(mx, mz), heightAt(l1x, l1z), heightAt(l2x, l2z)), mz, Matan2(tx, tz), (w.w + 2.4) / 21, 1, 1); gantries.push([mx, mz]); }
      }
      {
        let acc = 0, nF = 11, nH = 28, nG = 14;
        const kit = [
          [24, planters, 14, 99, 40000, 24, 34, 22, 2.05, .68, .33, .14, -.01, 1],
          [27, posts, 8, 99, 44100, 34, 86, 75, 1.25, .28, .28, .35, 0, 0],
          [23, lockers, 7, 24, 40000, 22, 74, 55, w.w >= 14 ? 2.25 : 1.45, .72, .34, .14, -.01, 0],
          [22, racks, 10, 99, 40000, 46, 78, 48, 1.65, .9, .4, .14, -.01, 0],
        ];
        for (let i = 0; i + 1 < P.length; i++) {
          const [ax, az] = P[i], [bx, bz] = P[i + 1], dx = bx - ax, dz = bz - az, L = Mhypot(dx, dz);
          if (L < 3) continue;
          const tx = dx / L, tz = dz / L;
          if (w.w >= 14 && meshes[10]?.count < 200) for (; nF <= acc + L; nF += 22) {
            const qx = ax + tx * (nF - acc), qz = az + tz * (nF - acc);
            if (d2(qx, qz, px, pz) > 48400 || (nF - acc > 18 && acc + L - nF > 18 && ((qx + qz) & 1) && far(subXY, qx, qz, 65))) continue;
            for (const s of [1, -1]) {
              const nx = tz * s, nz = -tx * s, fx = qx + nx * (hw + .55), fz = qz + nz * (hw + .55);
              if (!far(fences, fx, fz, 15) || !far(bikes, fx, fz, 4.5) || !far(gates, fx, fz, 6) || !far(avoid, fx, fz, 5.5)) continue;
              const y0 = spanH([[fx, fz], [fx - tx * 1.55, fz - tz * 1.55], [fx + tx * 1.55, fz + tz * 1.55]], .38, .55);
              if (y0 != null) { put(10, fx, y0 + lift, fz, Matan2(-nx, -nz)); fences.push([fx, fz]); }
            }
          }
          if (w.w >= 10 && meshes[11]?.count < 200) for (; nH <= acc + L; nH += 78) {
            const qx = ax + tx * (nH - acc), qz = az + tz * (nH - acc);
            if (d2(qx, qz, px, pz) > 48400) continue;
            const s = (((qx * .1 + qz * .1) | 0) & 1) ? 1 : -1, nx = tz * s, nz = -tx * s, hx = qx + nx * (hw + 1.05), hz = qz + nz * (hw + 1.05);
            if (far(hyds, hx, hz, 70) && far(bikes, hx, hz, 4.2) && far(fences, hx, hz, 2.2) && far(gates, hx, hz, 5.5) && far(avoid, hx, hz, 5.5) && !blk(hx, hz, 2) && clearR(hx, hz, .62)) {
              put(11, hx, heightAt(hx, hz) + lift, hz, Matan2(-nx, -nz)); hyds.push([hx, hz]);
            }
          }
          if (w.w >= 14 && meshes[12]?.count < 200) for (; nG <= acc + L; nG += 20) {
            const qx = ax + tx * (nG - acc), qz = az + tz * (nG - acc);
            if (d2(qx, qz, px, pz) > 40000) continue;
            for (const s of [1, -1]) {
              const nx = tz * s, nz = -tx * s, gx = qx + nx * (hw + 1.45), gz = qz + nz * (hw + 1.45);
              if (!far(grates, gx, gz, 17) || !far(bikes, gx, gz, 4.5) || !far(hyds, gx, gz, 2.2) || !far(fences, gx, gz, 2.2) || !far(gates, gx, gz, 6) || !far(avoid, gx, gz, 5.5)) continue;
              const y0 = spanH(GR_PTS.map(([u, v]) => [gx + tx * u + nx * v, gz + tz * u + nz * v]), .34, .14, 1);
              if (y0 != null) { put(12, gx, y0 + lift, gz, Matan2(-nx, -nz)); grates.push([gx, gz]); }
            }
          }
          for (const k of kit) if (w.w >= k[2] && w.w <= k[3] && meshes[k[0]]?.count < 200) for (; k[5] <= acc + L; k[5] += k[6]) {
            const qx = ax + tx * (k[5] - acc), qz = az + tz * (k[5] - acc);
            if (d2(qx, qz, px, pz) > k[4]) continue;
            const sd0 = (((qx * .1 + qz * .1 + k[0]) | 0) & 1) ? 1 : -1;
            for (const s of [sd0, -sd0]) {
              const nx = tz * s, nz = -tx * s, cx = qx + nx * (hw + k[8]), cz = qz + nz * (hw + k[8]);
              if (!far(k[1], cx, cz, k[7]) || !far(avoid, cx, cz, 4.5) || !far(bikes, cx, cz, 4.5) || !far(fences, cx, cz, 2.2) || !far(hyds, cx, cz, 2.5) || !far(grates, cx, cz, 2.2) || !far(gates, cx, cz, 5.5)) continue;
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
        const deg = Math.acos(clamp(ux * vx + uz * vz, -1, 1)) * 57.2958;
        if (deg < (w.w >= 10 ? 12 : 20) || deg > 85) continue;
        if (ux * vz - uz * vx > 0) { const tx = ux, tz = uz; ux = -vx; uz = -vz; vx = -tx; vz = -tz; }
        let ox = -(uz + vz), oz = ux + vx;
        const oL = Mhypot(ox, oz) || 1;
        ox /= oL; oz /= oL;
        const cx = x1 + ox * (hw + 1), cz = z1 + oz * (hw + 1);
        if (meshes[8]?.count < 200 && far(chevs, cx, cz, 12) && clearR(cx, cz, .65)) {
          put(8, cx, heightAt(cx, cz), cz, Matan2(ux * .78 + vx * .22, uz * .78 + vz * .22)); chevs.push([cx, cz]);
        }
        if (w.w >= 10 && meshes[9]?.count < 200 && lB >= 6.5) {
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

    // [BLDG-A48·A50] 빌드 단계 배치(chunks/bake.json 행, scripts/bake-props.mjs가 구움 — 형식 .agent-shots/a48-format.md, A50 별도 파일):
    //   기존 배치를 다 끝낸 뒤 반경 400m 안 행만 put(기존 슬롯·장애물·결과 불변). 판정 코드는 빌드 스크립트에만 — 런타임은 넣기만
    for (const r of bk) d2(r[1], r[3], px, pz) < 16e4 && put(...r);
    meshes.forEach(m => { if (m) { m.instanceMatrix.needsUpdate = true; if (m.count) m.computeBoundingSphere(); } });
    lastX = px; lastZ = pz;
  }

  return {
    readyPromise,
    update(dt, p, tod) {
      if (!ready || !p) return;
      const low = isLowSpec?.();
      if (!low) {
        const c = streamer.committedCount;
        const av = (scene.getObjectByName('bus-stops')?.count || 0) + (scene.getObjectByName('seoul-metro-network') ? 1000 : 0);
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
