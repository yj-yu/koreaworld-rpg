// 지방 전통시장 골목 천 차양 줄과 입구 문(대구 서문시장, 부산 자갈치시장, 광주 대인시장). 절차적 추정(실측 아님: 차양,좌판,문 자리 데이터 없음)
// 범위,문 자리: public/props/market-streets-data.js(scripts/bake-market-streets.mjs: OSM ODbL 자갈치,대인시장 면 + 10 m, 서문시장은 public/props/market-arcades.js 원)
// 차양 줄: 이웃 3×3 길 중 등급 3~5, 폭 ≤ 11 m, 다리 아님, 선분 가운데가 이 청크(market-arcades.js와 같은 칸: 3 m, 선분 가운데 정렬), 칸 점이 시장 범위 안
//   칸 양옆(s = ±1)마다 벽 = 반폭 + 0.25 ~ + 4 m를 0.25 m마다 처음 건물 안인 점 d(그 0.6 m 안쪽도 건물), 그 건물 옥상 − 지반 ≥ 3.4 m
//   벽 = 그 건물의 가장 가까운 변(차양은 변과 나란히, 칸 점을 변에 내린 자리, 변 양끝 1.45 m 안쪽만), 이미 놓은 차양 2.85 m 안이면 생략(비스듬한 벽 겹침)
//   생략: 문(이 청크 입구 문 가운데에서 기둥 거리 + 2.5 m 안), 상가 띠 면(워커 shop, projecting-signs 차양,shop-fronts 셔터,문이 있는 벽) 0.8 m 안, 아케이드 지붕(market-arcades.js 같은 청크 배치) 밑, 바깥 끝,가운데가 다른 건물 안
//   차양: 벽 앞 깊이 D = min(1.5, 0.45 × 벽에서 골목 가운데까지)(골목 가운데를 비움, D < 0.6이면 없음), 벽 쪽 지반 + 2.9 m에서 바깥 + 2.45 m로 기운 천 판(두께 0.05) + 앞 드림(0.28 m)
//     색 = 6 m 묶음(가게 하나) 해시로 6색(빨강, 파랑, 초록, 주황, 노랑, 흰 회색), 늘어진 단색 천
//   좌판: D ≥ 1.1인 칸 절반(해시)에 벽 앞 0.55 m 낮은 상자(2.0 × 0.8 × 0.7, 플라스틱 통,궤짝 색 4종), 네 모서리가 차도(등급 ≤ 5) 0.3 m 밖,건물 밖일 때만
// 입구 문(자갈치, 대인시장만: 서문시장은 market-gates.js 문이 이미 있음): market-gates.js placeGates와 같은 모양(기둥,간판 보,지붕 판,아치 띠), 이름 판 글 = 일반 글 '전통시장'(상호,로고 없음)
// 메시 2개(DC +2): 0 단위 상자(Lambert + instanceColor: 차양,좌판,문), 1 이름 판(아틀라스 1칸). 충돌체 없음. 지방 청크(manifest에 없는 청크)만
// 밤: 이름 판 발광 = market-gates.js와 같음(streetlight-pools uGlow), 새 재질 없음(Lambert 둘)
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
import { MARKET_STREETS } from './market-streets-data.js';
import { make as makeGates } from './market-gates.js';
import { make as makeArcades } from './market-arcades.js';
// 올린 뒤에는 캔버스 픽셀을 놓는다(다시 그리지 않는 고정 아틀라스, iOS에서는 캔버스가 GPU 메모리를 따로 잡는다)
const relCv = t => (t && (t.onUpdate = () => { t.onUpdate = null; if (t.image) t.image.width = t.image.height = 1; }), t);
export const LABEL = '전통시장';
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts, warm, hash, run, facesFromShop } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor, round: Mround, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const CLOTH = [[0.62, 0.16, 0.13], [0.16, 0.3, 0.58], [0.18, 0.45, 0.26], [0.85, 0.45, 0.12], [0.88, 0.75, 0.2], [0.82, 0.82, 0.78]].map(lin);
  const CRATE = [[0.2, 0.38, 0.68], [0.7, 0.18, 0.14], [0.55, 0.55, 0.55], [0.52, 0.38, 0.22]].map(lin);
  const G = makeGates(L), A = makeArcades(L);
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Mhypot(x - ax - t * dx, z - az - t * dz); };
  // 시장: { id, inside(x, z), x0, z0, x1, z1 }
  const MK = MARKET_STREETS.markets.map(([id, kind, ...a]) => {
    if (kind === 'circle') { const [x, z, r] = a; return { id, x0: x - r, x1: x + r, z0: z - r, z1: z + r, inside: (px, pz) => Mhypot(px - x, pz - z) <= r }; }
    const P = a[0]; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < P.length; i += 2) { x0 = Mmin(x0, P[i]); x1 = Mmax(x1, P[i]); z0 = Mmin(z0, P[i + 1]); z1 = Mmax(z1, P[i + 1]); }
    const edge = (px, pz) => { let d = Infinity; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) d = Mmin(d, segD(px, pz, P[j], P[j + 1], P[i], P[i + 1])); return d; };
    return { id, x0: x0 - 10, x1: x1 + 10, z0: z0 - 10, z1: z1 + 10, inside: (px, pz) => pip(px, pz, P) || edge(px, pz) <= 10 };
  });
  const BY = new Map();
  for (const g of MARKET_STREETS.gates) { const k = Mfloor(g[0] / 500) + ',' + Mfloor(g[1] / 500); (BY.get(k) || BY.set(k, []).get(k)).push(g); }
  const STEP = 3, ALONG = 2.9;
  // 반환 [{ t: 0 상자 / 1 이름 판, x, y, z, yaw, s, col, pt(로컬 x축 기울기) | rl(문 아치, 로컬 z축) }], 기록 placeSteps.last = { cells, awnings, stalls, gates, gatesAt, skip: {shop, arcade, bldg, low, narrow} }
  // 문 자리 옮기기 후보 [골목 안쪽 du, 옆 dn](가까운 순서, 처음 = 자료 점)
  const GATE_SHIFTS = [];
  for (let du = 0; du <= 8; du += 0.5) for (let dn = -2.5; dn <= 2.5; dn += 0.5) GATE_SHIFTS.push([du, dn]);
  GATE_SHIFTS.sort((a, b) => Math.hypot(...a) - Math.hypot(...b) || a[0] - b[0] || a[1] - b[1]);
  function* placeSteps({ tx, tz, roads = [], bAt, rd, H, shop, mk }) {
    const out = [], C0 = 500, rec = { cells: 0, awnings: 0, stalls: 0, gates: 0, byMarket: {}, skip: { shop: 0, arcade: 0, bldg: 0, low: 0, narrow: 0 } };
    const inB = (x, z) => bAt(x, z).filter(o => isBldg(o) && pip(x, z, o.pts));
    const here = MK.filter(m => m.x1 >= tx * C0 - 20 && m.x0 <= (tx + 1) * C0 + 20 && m.z1 >= tz * C0 - 20 && m.z0 <= (tz + 1) * C0 + 20);
    // 문(market-gates.js 모양, 이름 판 g = 0)
    const gl = BY.get(tx + ',' + tz) || [];
    // [gpu-a shots-1213-o 2] 대인시장 문 하나(35.15496, 126.91629)는 자료 점이 시장 어귀 가로 길 위라 한쪽 기둥이 차도(등급 ≤ 5)에 걸려 늘 빠졌음:
    //   자료 점에서 안 되면 골목 안쪽(+u) 0 ~ 8 m, 옆(n) ±2.5 m를 0.5 m 간격으로 가까운 순서대로, 반폭 hw, hw − 0.35, hw − 0.7(≥ 1.5 m)을 시도해 처음 되는 자리(같은 placeGates 검사)
    //   옮긴 문은 가운데가 건물 밖이고 길(등급 무관) 1 m 안일 때만(건물 틈에 서지 않게). 자료 점에서 되는 문은 그대로
    const gr = [];
    for (const [x, z, yaw, hw] of gl) {
      const ux = Math.sin(yaw), uz = Math.cos(yaw), nx = uz, nz = -ux;
      let got = null;
      for (const [du, dn] of GATE_SHIFTS) {
        const gx = x + ux * du + nx * dn, gz = z + uz * du + nz * dn;
        if ((du || dn) && (inB(gx, gz).length || !rd(gx, gz, 1, 9))) continue;
        for (const h of [hw, hw - 0.35, hw - 0.7]) {
          if (h < 1.5) continue;
          const its = G.placeGates({ tx, tz, bAt, rd, H }, [[gx, gz, yaw, h, 0]]);
          if (G.placeGates.last?.length) { got = [its, { ...G.placeGates.last[0], du, dn, hw: h }]; break; }
        }
        if (got) break;
      }
      if (!got) continue;
      for (const it of got[0]) out.push(it.t ? { ...it, g: 0 } : it);
      gr.push(got[1]);
    }
    // gatesAt = 그린 문 [{ x, z(옮긴 자리), e(기둥 반간격), du, dn, hw }] (자료 순서)
    rec.gates = gr.length; rec.gatesAt = gr;
    if (here.length) {
      // 아케이드 지붕(이 청크): 차양을 그 밑엔 안 둠
      const roofs = (yield* A.placeSteps({ tx, tz, roads, bAt, H, mk })).filter(it => it.t === 0);
      const underRoof = (x, z) => roofs.some(r => { const cy = Math.cos(r.yaw), sy = Math.sin(r.yaw), dx = x - r.x, dz = z - r.z; return Math.abs(dx * cy - dz * sy) <= r.s[0] / 2 + 0.5 && Math.abs(dx * sy + dz * cy) <= r.s[2] / 2 + 0.5; });
      const faces = shop ? facesFromShop(shop) : [];
      const onShop = (x, z) => faces.some(f => x > Mmin(f.ax, f.bx) - 1 && x < Mmax(f.ax, f.bx) + 1 && z > Mmin(f.az, f.bz) - 1 && z < Mmax(f.az, f.bz) + 1 && segD(x, z, f.ax, f.az, f.bx, f.bz) < 0.8);
      const seen = new Set(), done = [];
      for (const rw of roads) {
        if (rw.c < 3 || rw.c > 5 || !(rw.w <= 11) || rw.bridge || !(rw.pts?.length > 1)) continue;
        for (let i = 1; i < rw.pts.length; i++) {
          const [ax, az] = rw.pts[i - 1], [bx, bz] = rw.pts[i], l = Mhypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2;
          if (l < STEP || Mfloor(mx / C0) !== tx || Mfloor(mz / C0) !== tz) continue;
          const key = [ax, az, bx, bz].map(v => Mround(v * 10)).join();
          if (seen.has(key)) continue;
          seen.add(key);
          const m = here.find(q => q.inside(mx, mz) || q.inside(ax, az) || q.inside(bx, bz));
          if (!m) continue;
          yield;
          const ex = (bx - ax) / l, ez = (bz - az) / l, nx = -ez, nz = ex, hw = rw.w / 2, n = Mfloor(l / STEP);
          for (let k = 0; k < n; k++) {
            const t = (k + 0.5) * STEP + (l - n * STEP) / 2, px = ax + ex * t, pz = az + ez * t;
            if (!m.inside(px, pz)) continue;
            rec.cells++;
            for (const s of [1, -1]) {
              let d = 0, top = 0, own = null;
              for (let e = hw + 0.25; e <= hw + 4 + 1e-9; e += 0.25) { const hit = inB(px + nx * e * s, pz + nz * e * s); if (hit.length) { const h2 = inB(px + nx * (e + 0.6) * s, pz + nz * (e + 0.6) * s); if (h2.length) { d = e; top = Mmin(...hit.map(o => o.top)); own = hit[0]; } break; } }
              if (!d) continue;
              // 벽 = 그 건물의 가장 가까운 변(차양은 변과 나란히, 칸 점을 변에 내린 자리, 변 양끝 1.45 m 안쪽만)
              const hx = px + nx * d * s, hz = pz + nz * d * s, P = own.pts, nv = P.length >> 1;
              let best = null;
              for (let j = 0; j < nv; j++) { const k = (j + 1) % nv, ax2 = P[j * 2], az2 = P[j * 2 + 1], bx2 = P[k * 2], bz2 = P[k * 2 + 1], dd = segD(hx, hz, ax2, az2, bx2, bz2); if (!best || dd < best[0]) best = [dd, ax2, az2, bx2, bz2]; }
              const [, ax2, az2, bx2, bz2] = best, el = Mhypot(bx2 - ax2, bz2 - az2);
              if (el < ALONG) { rec.skip.bldg++; continue; }
              const ux = (bx2 - ax2) / el, uz = (bz2 - az2) / el, tt = (px - ax2) * ux + (pz - az2) * uz;
              if (tt < ALONG / 2 || tt > el - ALONG / 2) { rec.skip.bldg++; continue; }
              const wx = ax2 + ux * tt, wz = az2 + uz * tt;
              // 바깥 법선 o = 변 법선 중 골목 칸 점 쪽, dp = 벽에서 골목 가운데까지
              let ox = -uz, oz = ux;
              if ((px - wx) * ox + (pz - wz) * oz < 0) { ox = -ox; oz = -oz; }
              const dp = (px - wx) * ox + (pz - wz) * oz, D = Mmin(1.5, 0.45 * dp), ay = Matan2(-uz, ux);
              if (D < 0.6) { rec.skip.narrow++; continue; }
              const g = Mmax(H(wx + ox * 0.1, wz + oz * 0.1), H(wx + ox * D, wz + oz * D));
              if (top - g < 3.4) { rec.skip.low++; continue; }
              if (onShop(wx, wz)) { rec.skip.shop++; continue; }
              if (underRoof(wx + ox * D / 2, wz + oz * D / 2)) { rec.skip.arcade++; continue; }
              if (gr.some(q => Mhypot(q.x - wx, q.z - wz) < q.e + 2.5)) { rec.skip.gate = (rec.skip.gate || 0) + 1; continue; }
              if (done.some(([x, z]) => Mhypot(x - wx, z - wz) < ALONG - 0.05)) { rec.skip.dup = (rec.skip.dup || 0) + 1; continue; }
              if ([0.1, D / 2, D].some(o => [-1.4, 0, 1.4].some(e => inB(wx + ox * o + ux * e, wz + oz * o + uz * e).length))) { rec.skip.bldg++; continue; }
              done.push([wx, wz]);
              const col = CLOTH[Mfloor(hash(Mround(wx / 6) * 7.1 + s, Mround(wz / 6) * 3.3) * CLOTH.length) % CLOTH.length], sl = 0.45, len = Mhypot(D, sl);
              // 로컬 z = (sin ay, cos ay) = 변 법선 (−uz, ux), 벽 쪽(−o)이 오르게
              const pt = ((-uz) * ox + ux * oz > 0 ? -1 : 1) * Matan2(sl, D);
              out.push({ t: 0, x: wx + ox * D / 2, y: g + 2.9 - sl / 2, z: wz + oz * D / 2, yaw: ay, s: [ALONG, 0.05, len], col, pt });
              out.push({ t: 0, x: wx + ox * (D - 0.01), y: g + 2.45 - 0.14, z: wz + oz * (D - 0.01), yaw: ay, s: [ALONG, 0.28, 0.03], col });
              rec.awnings++;
              (rec.byMarket[m.id] ||= { awnings: 0, stalls: 0 }).awnings++;
              // 좌판
              const h = hash(wx * 1.7 + 3, wz * 1.3 - 5);
              if (D >= 1.1 && h < 0.5) {
                const cx = wx + ox * 0.55, cz = wz + oz * 0.55;
                if ([[0.15, -1], [0.15, 1], [0.95, -1], [0.95, 1], [0.55, 0]].every(([o, e]) => { const x = wx + ox * o + ux * e, z = wz + oz * o + uz * e; return !rd(x, z, 0.3, 5) && !inB(x, z).length; })) {
                  out.push({ t: 0, x: cx, y: H(cx, cz) + 0.35, z: cz, yaw: ay, s: [2.0, 0.7, 0.8], col: CRATE[Mfloor(h * 8) % CRATE.length] });
                  rec.stalls++; rec.byMarket[m.id].stalls++;
                }
              }
            }
          }
        }
      }
    }
    placeSteps.last = rec;
    return out;
  }
  // 이름 판 하나(아틀라스 1칸 256 × 64)
  function atlas() {
    const cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.width = 256; cv.height = 64;
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 46px "Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    c.fillText(LABEL, 128, 34, 236);
    return relCv(new THREE.CanvasTexture(cv));
  }
  const MAX = [9000, 40], NIGHT = 0.85, NIGHTC = [1, 0.88, 0.7];
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QR = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), FZ = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const txt = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshLambertMaterial({ map: atlas(), alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), MAX[1]);
    txt.count = 0; txt.visible = false; txt.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.scene.add(txt); warm(txt);
    const mk = A.circlesOf(o);
    let all = null;
    const api = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: MAX[0], radius: [520, 320], move: 60, target: 'coll', withShop: true, col: true,
      compute: function* (ctx) { return isKr(o, ctx.tx, ctx.tz) ? yield* placeSteps({ ...ctx, mk }) : []; }, write: () => {},
      onRebuild: placed => {
        const n = [0, 0];
        for (const it of placed) {
          if (n[it.t] >= MAX[it.t]) continue;
          const m = all[it.t], i = n[it.t]++;
          Q.setFromAxisAngle(UP, it.yaw);
          if (it.pt) Q.multiply(QR.setFromAxisAngle(RX, -it.pt));
          if (it.rl) Q.multiply(QR.setFromAxisAngle(FZ, it.rl));
          m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s)));
          if (!it.t) m.setColorAt(i, C.setRGB(...it.col));
        }
        all.forEach((m, t) => { m.count = n[t]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (n[t]) m.computeBoundingSphere(); if (t) m.visible = n[t] > 0; });
      },
      onDispose: () => { o.scene.remove(txt); txt.dispose(); txt.geometry.dispose(); txt.material.map.dispose(); txt.material.dispose(); },
    });
    api.meshes = all = [api.mesh, txt];
    // 메시 이름(gpu-a 촬영,__game 장면 검색용): market-streets = 차양,좌판,문 상자, market-streets-text = 문 이름 판
    api.mesh.name = 'market-streets'; txt.name = 'market-streets-text';
    const tm = txt.material, up = api.update;
    tm.emissive.setRGB(...NIGHTC);
    let src = null;
    api.update = (dt, p) => { up(dt, p); src ||= o.scene.getObjectByName?.('streetlight-pools') || null; tm.emissiveIntensity = NIGHT * (src?.material?.uniforms?.uGlow?.value || 0); };
    return api;
  };
  return { placeSteps, place: o => run(placeSteps(o)), create, MK };
}
