// 지방 교회 십자가: 밤 붉은 네온 십자가 + 이름으로 찾은 교회의 옥상 십자가 탑,작은 예배당 종탑. 절차적 추정(실측 아님: 탑 위치,크기,네온 유무 데이터 없음)
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o). 지방 청크(manifest에 없는 청크)만
//   서울 청크는 1번의 밤 네온만(이름 교회는 scripts/bake-church-crosses.mjs가 구운 십자가 몫)
// 1. civic-props 첨탑 십자가(종교 k=5, h 6~25m, 해시 r2 < 0.6, src/civic-props.js 규칙 사본: 탑 자리 = 중심~꼭짓점0 중간, 탑 높이 4 + 0.3h,
//    십자가 세로 0.3 × 3.4 × 0.3 + 가로 1.7 × 0.3 × 0.3(탑 위 2.1m))에 밤 네온 상자를 겹침(낮 십자가는 civic이 그대로 그림). 사본이 civic과 같은지는 검사가 확인
// 2. 이름으로 찾은 교회: 지방 청크 POI 이름(korea-stream buildChunk().signs, 브라우저에선 벡터 타일 POI 이름이 들어옴)이 교회,성당(버스 정류장,입구,주차장 이름 제외)
//    → 그 점이 든 건물(없으면 외곽선 10m 안 가장 가까운 건물), 건물마다 하나, civic 첨탑이 선 건물은 제외(1번이 맡음)
//    낮은 건물(높이 < 6.5m, 시골 예배당,단독 교회): 옥상에 흰 종탑(1.8m 각, 처마 + 2.6m + 용마루 높이) + 십자가(세로 0.22 × 2.2, 가로 1.2 × 0.22, 탑 위 1.4m)
//    그 밖(상가,다층 건물 안 교회): 옥상 철골 탑(0.3m 각, 높이 min(7, 3 + 0.08h)) + 십자가(세로 0.24 × 2.6, 가로 1.5 × 0.24, 탑 위 1.7m)
//    자리: 중심~꼭짓점 중간 점 중 처음으로 변에서 1.2m(종탑),1.0m(철골 탑) 안쪽인 점, 없으면 중심(0.9m), 그래도 안 되면 생략
// 밤 = 상가 재질 발광(environment shopGlow: 낮 0.04, 노을 0.52, 밤 1.15, 야간 창,간판,셔터와 같은 값) > 0.3이면 네온 메시를 보이고 밝기 = 0.4 + 발광(최대 1.4)
// 메시 2개: 0 단위 상자(종탑,철골 탑,낮 십자가, Lambert + instanceColor), 1 네온 상자(십자가마다 +0.08m 큰 상자, 검정 Lambert + 붉은 발광 = 조명 무관, 밤만). DC 낮 +1, 밤 +2
// 이름 POI는 청크마다 비동기로 한 번 읽고(청크 충돌 목록이 바뀌면 다시), 받으면 같은 배치로 다시 그림
import { uploadTransforms } from '../npc/instance-uploads.js';

export function make(L) {
  const { THREE, createStreetProps, pip, ring, edge, rnd, insideWithMargin, isBldg, mergeParts, warm, run } = L;
  const { max: Mmax, min: Mmin, round: Mround, hypot: Mhypot, atan2: Matan2, floor: Mfloor } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const WHITE = lin([0.9, 0.9, 0.88]), IRON = lin([0.2, 0.2, 0.22]), NEON = lin([1, 0.06, 0.05]);
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const CH = /교회|성당|church|chapel/i, NOT = /앞$|입구|정류|버스|주차|삼거리|사거리/;
  // 1. civic 첨탑 십자가 사본(같은 식, 같은 순서). 반환: 십자가 상자 2개씩 { x, y(밑면), z, yaw, s, b }
  function* civicCrossesSteps({ coll: list, H }) {
    const out = [];
    let k = 0;
    for (const b of list) {
      if (b.k !== 5 || !(b.pts?.length >= 6)) continue;
      if (++k % 8 === 0) yield;
      const P = b.pts, [cx, cz, , n, gs] = ring(P, H);
      const top = b.top - (b.ridge ? b.ridge[4] : 0), gc = H(cx, cz), r2 = rnd(Mround(cz * 5), Mround(cx * 2)), h = top - Mmin(gs / n, gc);
      if (h < 6 || h >= 25 || r2 >= 0.6) continue;
      const tx = (cx + P[0]) / 2, tz = (cz + P[1]) / 2, th = 4 + h * 0.3, [, , ex, ez, el] = edge(P, 0, n), ux = ex / (el || 1), uz = ez / (el || 1);
      if (!insideWithMargin(P, n, tx, tz, 2.3)) continue;
      out.push({ x: tx, y: top + th, z: tz, yaw: 0, s: [0.3, 3.4, 0.3], b }, { x: tx, y: top + th + 2.1, z: tz, yaw: Matan2(-uz, ux), s: [1.7, 0.3, 0.3], b });
    }
    return out;
  }
  // 네온 상자: 십자가 상자보다 사방 0.04m 큼(밑면 −0.04)
  const neon = it => ({ t: 1, x: it.x, y: it.y - 0.04, z: it.z, yaw: it.yaw, s: it.s.map(v => v + 0.08), col: NEON });
  // 2. 이름 교회. civic: 1번 결과(첨탑 선 건물 제외용)
  function placeChurches({ coll: list, signs, H, civic = [] }) {
    const out = [], used = new Set(civic.map(it => it.b)), B = list.filter(b => isBldg(b) && b.pts?.length >= 6);
    const segD = (x, z, P) => { let d = Infinity; for (let i = 0, n = P.length >> 1; i < n; i++) { const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, l2 = dx * dx + dz * dz || 1, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / l2)); d = Mmin(d, Mhypot(x - ax - dx * t, z - az - dz * t)); } return d; };
    for (const sg of signs || []) {
      const nm = String(sg[4] || '');
      if (!CH.test(nm) || NOT.test(nm)) continue;
      const [px, pz] = sg;
      let b = B.find(o => pip(px, pz, o.pts));
      if (!b) { let bd = 10; for (const o of B) { const d = segD(px, pz, o.pts); if (d < bd) { bd = d; b = o; } } }
      if (!b || used.has(b)) continue;
      const P = b.pts, [cx, cz, , n, gs] = ring(P, H), rise = b.ridge ? b.ridge[4] : 0, eave = b.top - rise, h = eave - Mmin(gs / n, H(cx, cz));
      if (h < 2.5) continue;
      const chapel = h < 6.5, m = chapel ? 1.2 : 1.0;
      let at = null;
      for (let i = 0; i < n && !at; i++) { const x = (cx + P[i * 2]) / 2, z = (cz + P[i * 2 + 1]) / 2; if (insideWithMargin(P, n, x, z, m)) at = [x, z]; }
      if (!at && insideWithMargin(P, n, cx, cz, 0.9)) at = [cx, cz];
      if (!at) continue;
      used.add(b);
      const [x, z] = at, [, , ex, ez, el] = edge(P, 0, n), yaw = Matan2(-ez / (el || 1), ex / (el || 1));
      let y;
      if (chapel) {
        const th = 2.6 + rise;
        out.push({ t: 0, x, y: eave, z, yaw, s: [1.8, th, 1.8], col: WHITE });
        y = eave + th;
        const c = [{ x, y, z, yaw, s: [0.22, 2.2, 0.22] }, { x, y: y + 1.4, z, yaw, s: [1.2, 0.22, 0.22] }];
        for (const it of c) out.push({ t: 0, ...it, col: WHITE }, neon(it));
      } else {
        const hm = Mmin(7, 3 + 0.08 * h);
        out.push({ t: 0, x, y: eave, z, yaw, s: [0.3, hm + rise, 0.3], col: IRON });
        y = eave + rise + hm;
        const c = [{ x, y, z, yaw, s: [0.24, 2.6, 0.24] }, { x, y: y + 1.7, z, yaw, s: [1.5, 0.24, 0.24] }];
        for (const it of c) out.push({ t: 0, ...it, col: WHITE }, neon(it));
      }
    }
    return out;
  }

  const unit = () => mergeParts([[new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), [1, 1, 1]]]);
  const MAX = [600, 600];
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const nmat = new THREE.MeshLambertMaterial({ color: 0, emissive: 0xffffff }); // 공용 L에 MeshBasicMaterial 없음: 검정 바탕 + 발광 = 조명 무관 단색
    const nm = new THREE.InstancedMesh(unit(), nmat, MAX[1]);
    nm.count = 0; nm.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.scene.add(nm); warm(nm);
    const poi = new Map(); // 'tx,tz' → { list, items | null(받는 중) }
    let all, last = [], lx = 0, lz = 0, lr = 0, lit = -1, gone = false;
    const glow = () => o.streamer.mats?.shop?.emissiveIntensity ?? 0;
    const draw = (placed, rebuilding = false) => {
      last = placed;
      const n = [0, 0], g = glow(), on = g > 0.3, items = [...placed];
      for (const [k, e] of poi) if (e.items) { const [tx, tz] = k.split(',').map(Number); if (Mhypot((tx + 0.5) * 500 - lx, (tz + 0.5) * 500 - lz) < lr + 360) items.push(...e.items); }
      for (const it of items) {
        if (it.t && !on || n[it.t] >= MAX[it.t]) continue;
        const m = all[it.t], i = n[it.t]++;
        m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s)));
        if (!it.t) m.setColorAt(i, C.setRGB(...it.col));
      }
      lit = +on;
      // 교회 자리(탑마다 하나, 8 m 칸으로 겹침 지움): 지방 거리 사람(npc/regional-crowd.js churchK)이 일요일, 성탄에 씀
      { const seen = new Set(), ch = []; for (const it of items) if (it.kr !== false) { const k = Mround(it.x / 8) + ',' + Mround(it.z / 8); if (!seen.has(k)) { seen.add(k); ch.push([it.x, it.z]); } } o.scene.userData.churches = ch; }
      nmat.emissive.setRGB(...NEON.map(v => v * Mmin(1.4, 0.4 + g)));
      all.forEach((m, t) => {
        m.count = n[t];
        if (t) m.visible = m.count > 0 || !m.frustumCulled;
        if (!m.count) return;
        // createStreetProps sends the first mesh after a rebuild. Late
        // POI results must replace any pending range on both meshes.
        if (t || !rebuilding) uploadTransforms(m, m.count);
        m.computeBoundingSphere();
      });
    };
    // 반경 안 지방 청크의 이름 POI를 한 번씩 읽음(충돌 목록이 바뀌면 다시), 먼 청크 기록은 버림
    const fetchPoi = () => {
      const kr = o.streamer.korea;
      for (const [k, e] of poi) { const [tx, tz] = k.split(',').map(Number); if (Mhypot((tx + 0.5) * 500 - lx, (tz + 0.5) * 500 - lz) > lr + 1500) poi.delete(k); }
      if (!kr?.buildChunk) return;
      for (let tz = Mfloor((lz - lr) / 500); tz <= Mfloor((lz + lr) / 500); tz++) for (let tx = Mfloor((lx - lr) / 500); tx <= Mfloor((lx + lr) / 500); tx++) {
        const k = tx + ',' + tz, list = o.coll.byChunk?.get(k);
        if (!list || !isKr(o, tx, tz) || poi.get(k)?.list === list) continue;
        const e = { list, items: null };
        poi.set(k, e);
        kr.buildChunk(tx, tz).then(r => {
          if (gone || poi.get(k) !== e) return;
          e.items = placeChurches({ coll: list, signs: r?.signs, H: o.heightAt, civic: run(civicCrossesSteps({ coll: list, H: o.heightAt })) });
          if (e.items.length) draw(last);
        }, () => { e.items = []; });
      }
    };
    const api = createStreetProps({
      ...o, geometry: unit(), maxCount: MAX[0], radius: [900, 520], move: 80, target: 'coll', col: true,
      compute: function* (ctx) { const kr = isKr(o, ctx.tx, ctx.tz); return (yield* civicCrossesSteps(ctx)).map(it => ({ ...neon(it), kr })); }, write: () => {},
      onRebuild: (placed, x, z, r) => { lx = x; lz = z; lr = r; fetchPoi(); draw(placed, true); },
      onDispose: () => { gone = true; if (o.scene.userData.churches) o.scene.userData.churches = []; o.scene.remove(nm); nm.dispose(); nm.geometry.dispose(); nmat.dispose(); },
    });
    const up = api.update;
    api.update = (dt, p) => { up(dt, p); if (lit >= 0 && +(glow() > 0.3) !== lit) draw(last); else if (lit > 0) nmat.emissive.setRGB(...NEON.map(v => v * Mmin(1.4, 0.4 + glow()))); };
    api.meshes = all = [api.mesh, nm];
    // 메시 이름(gpu-a 촬영,__game 장면 검색용): church-lights = 종탑,철골 탑,낮 십자가, church-lights-neon = 밤 네온
    api.mesh.name = 'church-lights'; nm.name = 'church-lights-neon';
    api.poi = poi;
    return api;
  };
  return { civicCrossesSteps, civicCrosses: o => run(civicCrossesSteps(o)), placeChurches, create, NEON };
}
