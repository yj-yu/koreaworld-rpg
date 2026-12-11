// 지방 관공서(시청,군청,구청,보건소,행정복지센터,읍,면사무소)와 병원 앞: 게양대 3, 상징 없는 돌 표지판(일반 낱말만, 실제 이름,로고 없음), 주차장 칸 선.
//   절차적 추정(실측 아님). 자리 근거 = 청크 표지 이름(streamer.korea.buildChunk().signs: 저장소 Overture 상가 점 + 런타임 벡터 타일 POI 이름).
//   저장소 Overture 점엔 병원(의료 분류 2)이 있고 관공서는 없음(시청 낱말은 '시청점' 같은 가게 지점명뿐): 관공서는 런타임 POI 이름으로만 생김
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o). 지방 청크(manifest에 없는 청크)만
// 이름: 분류가 음식(0),소매(1)면 제외('스타벅스 전주시청' 같은 지점명). 괄호 뒤붙이 뗀 이름이 관공서 낱말(OFFICE)로 끝나면 관공서, 병원,의료원으로 끝나면(동물,가축,애견,펫,공구,약품 든 이름 제외) 병원
// 건물: 점이 든 건물, 없으면 외곽선 10m 안 가장 가까운 건물. 건물마다 하나. 관공서 바닥 bbox ≥ 150㎡,처마 높이 ≥ 4m, 병원 ≥ 400㎡,≥ 7m
// 정면: 길이 6m+ 변마다 가운데에서 바깥으로 1m씩 30m까지, 처음 닿는 차도(등급 ≤ 5) 거리 − 1.5 = 앞마당 F ≥ 4.5인 변 가운데 길 거리가 가장 짧은 변(다른 건물에 먼저 막히면 제외)
//   (길에 바로 붙은 변(앞마당 < 4.5m)은 건너뜀: 거리 쪽 상가형이면 옆,뒤 앞마당 쪽이 정면)
//   변 좌표 a(변 가운데 0), d(바깥 거리). 게양대 3: a = l/2 − 2 − 1.8i, d = min(3.5, F − 1), 콘크리트 받침 + 기둥(관공서 10m, 병원 8m) + 무늬 없는 깃발(흰,하늘,연두)
//   표지판: a = −l/2 + 3, d = min(4, F − 1), 돌 받침 3.6 × 0.4 × 0.7 + 판 3.4 × 1.1 × 0.25(관공서 짙은 회색에 흰 글자, 병원 흰 판에 초록 글자) + 글자 판(길 쪽)
//   주차장: 앞마당 F ≥ 9.5면 d = F − 6.9 … F − 1.5, a = −l/2 + 5.5 … l/2 − 7.5(표지판,게양대 피함), 아니면 다른 변(길이 10m+) d = 1.5 … 6.9.
//     칸 2.5m(3~16칸), 5m 선 + 안쪽 끝 가로선, 아스팔트 판(윗면 = 최고 지반 + 0.03). 판 2m 격자 점이 모두 건물 밖, 길(등급 ≤ 6) 0.3m 밖일 때만
//   게양대,표지판 자리도 건물 밖, 길 밖일 때만(아니면 그것만 생략)
// 메시 2개(DC +2): 0 단위 상자(가운데 원점, Lambert + instanceColor), 1 글자 판(아틀라스 + morph). 충돌체 없음. 밤 조명 없음
export const WORDS = ['시청', '군청', '구청', '도청', '보건소', '보건지소', '보건진료소', '행정복지센터', '주민센터', '읍사무소', '면사무소', '병원', '의료원', '요양병원'];
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts, run, warm } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor, abs: Mabs } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const NW = WORDS.length, OFFICE = /(시청|군청|구청|도청|보건소|보건지소|보건진료소|행정복지센터|주민센터|읍사무소|면사무소)$/, HOSP = /(요양병원|병원|의료원)$/, NOTH = /동물|가축|애견|펫|공구|약품/;
  const CONC = lin([0.7, 0.69, 0.66]), POLE = lin([0.88, 0.88, 0.9]), STONE = lin([0.55, 0.53, 0.5]), DARK = lin([0.2, 0.21, 0.23]), WHITE = lin([0.93, 0.93, 0.91]);
  const ASPH = lin([0.2, 0.2, 0.21]), LINE = lin([0.92, 0.92, 0.9]), GREEN = lin([0.1, 0.45, 0.25]), FLAGS = [[0.95, 0.95, 0.95], [0.55, 0.72, 0.9], [0.62, 0.82, 0.5]].map(lin);
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // 이름 → { office, w(낱말 번호) } | null
  const kindOf = (name, cat) => {
    const nm = String(name || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
    if (cat === 0 || cat === 1) return null;
    let m = nm.match(OFFICE);
    if (m) return { office: true, w: WORDS.indexOf(m[1]) };
    if (NOTH.test(nm)) return null;
    m = nm.match(HOSP);
    return m ? { office: false, w: WORDS.indexOf(m[1]) } : null;
  };
  const segD = (x, z, P) => { let d = Infinity; for (let i = 0, n = P.length >> 1; i < n; i++) { const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, l2 = dx * dx + dz * dz || 1, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / l2)); d = Mmin(d, Mhypot(x - ax - t * dx, z - az - t * dz)); } return d; };
  // signs: [[x, z, 0, cat, name]], rd(x, z, pad, hi), H(x, z)
  function placeSites({ coll: list, signs, rd, H }) {
    const out = [], used = new Set(), B = list.filter(b => isBldg(b) && b.pts?.length >= 6), sites = [];
    const inB = (x, z) => B.some(o => x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && pip(x, z, o.pts));
    const free = (x, z, hi = 6, pad = 0.3) => !inB(x, z) && !rd(x, z, pad, hi);
    for (const sg of signs || []) {
      const k = kindOf(sg[4], sg[3]);
      if (!k) continue;
      const [px, pz] = sg;
      let b = B.find(o => pip(px, pz, o.pts));
      if (!b) { let bd = 10; for (const o of B) { const d = segD(px, pz, o.pts); if (d < bd) { bd = d; b = o; } } }
      if (!b || used.has(b)) continue;
      const P = b.pts, n = P.length >> 1;
      let g = Infinity, s2 = 0;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; g = Mmin(g, H(P[i * 2], P[i * 2 + 1])); s2 += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
      const h = b.top - (b.ridge ? b.ridge[4] : 0) - g, A = (b.x1 - b.x0) * (b.z1 - b.z0);
      if (k.office ? A < 150 || h < 4 : A < 400 || h < 7) continue;
      // 변 목록: 바깥 법선, 길까지 거리
      const E = [];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, l = Mhypot(dx, dz);
        if (l < 6) continue;
        const ex = dx / l, ez = dz / l, sgn = s2 < 0 ? -1 : 1, nx = ez * sgn, nz = -ex * sgn, mx = ax + dx / 2, mz = az + dz / 2;
        let road = 0;
        for (let d = 1; d <= 30; d++) { const x = mx + nx * d, z = mz + nz * d; if (rd(x, z, 0, 5)) { road = d; break; } if (d > 1 && inB(x, z)) break; }
        E.push({ l, ex, ez, nx, nz, mx, mz, road });
      }
      const fr = E.filter(e => e.road - 1.5 >= 4.5).sort((a, c) => a.road - c.road)[0];
      if (!fr) continue;
      used.add(b);
      const F = Mmin(20, fr.road - 1.5);
      const at = (e, a, d) => [e.mx + e.ex * a + e.nx * d, e.mz + e.ez * a + e.nz * d];
      const yawOf = e => Matan2(e.nx, e.nz);
      const box = (e, a, d, y, s, col) => { const [x, z] = at(e, a, d); out.push({ t: 0, x, y, z, yaw: yawOf(e), s, col }); };
      const site = { b, office: k.office, w: k.w, front: fr, F, parts: [] };
      sites.push(site);
      // 게양대
      const pd = Mmin(3.5, F - 1), ph = k.office ? 10 : 8;
      for (let i = 0; i < 3; i++) {
        const a = fr.l / 2 - 2 - 1.8 * i, [x, z] = at(fr, a, pd);
        if (!free(x, z, 9, 0.5)) continue;
        const y = H(x, z);
        box(fr, a, pd, y + 0.15, [0.5, 0.3, 0.5], CONC);
        box(fr, a, pd, y + 0.3 + ph / 2, [0.1, ph, 0.1], POLE);
        box(fr, a + 0.8, pd, y + 0.3 + ph - 0.65, [1.5, 1, 0.02], FLAGS[i]);
        site.parts.push('pole');
      }
      // 표지판
      {
        const a = -fr.l / 2 + 3, d = Mmin(4, F - 1), [x, z] = at(fr, a, d);
        if (free(x, z, 9, 0.5) && free(...at(fr, a - 1.8, d), 9, 0.3) && free(...at(fr, a + 1.8, d), 9, 0.3)) {
          const y = H(x, z);
          box(fr, a, d, y + 0.2, [3.6, 0.4, 0.7], STONE);
          box(fr, a, d, y + 0.4 + 0.55, [3.4, 1.1, 0.25], k.office ? DARK : WHITE);
          const [tx, tz] = at(fr, a, d + 0.13);
          out.push({ t: 1, x: tx, y: y + 0.95, z: tz, yaw: yawOf(fr), s: [3.1, 0.8, 1], col: k.office ? WHITE : GREEN, g: k.w });
          site.parts.push('sign');
        }
      }
      // 주차장
      const strip = (e, a0, a1, d0) => {
        const len = a1 - a0, nst = Mmin(16, Mfloor(len / 2.5));
        if (nst < 3) return false;
        const w = nst * 2.5, am = (a0 + a1) / 2, d1 = d0 + 5.4;
        let lo = Infinity, hi = -Infinity;
        for (let a = am - w / 2; a <= am + w / 2 + 1e-6; a += Mmin(2, w / Math.ceil(w / 2))) for (let d = d0; d <= d1 + 1e-6; d += 1.8) {
          const [x, z] = at(e, a, d);
          if (!free(x, z)) return false;
          const y = H(x, z); lo = Mmin(lo, y); hi = Mmax(hi, y);
        }
        if (hi - lo > 1) return false;
        const top = hi + 0.03, dm = (d0 + d1) / 2;
        box(e, am, dm, (top + lo - 0.1) / 2, [w, top - lo + 0.1, 5.4], ASPH);
        for (let i = 0; i <= nst; i++) box(e, am - w / 2 + i * 2.5, dm, top + 0.01, [0.1, 0.02, 5], LINE);
        box(e, am, d0 + 0.2, top + 0.01, [w, 0.02, 0.1], LINE);
        site.parking = { e, am, w, d0, d1, nst };
        return true;
      };
      if (!(F >= 9.5 && strip(fr, -fr.l / 2 + 5.5, fr.l / 2 - 7.5, F - 6.9)))
        for (const e of E.filter(e => e !== fr && e.l >= 10).sort((a, c) => c.l - a.l)) if (strip(e, -e.l / 2 + 1, e.l / 2 - 1, 1.5)) break;
    }
    placeSites.sites = sites;
    return out;
  }
  const unit = () => mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]);
  // 글자 판 NW장(아틀라스 4 × 4 칸, 칸 256 × 64), 크기 1 × 1, 원점에 접고 morph k가 k번 판만 펼침(town-fronts.js와 같은 방법)
  const AW = 1024, AH = 256, CW = 256, CH = 64;
  function buildTextGeometry() {
    const m = mergeParts(WORDS.map(() => [new THREE.PlaneGeometry(1, 1), [1, 1, 1]]));
    const U = new Float32Array(m.attributes.position.count * 2);
    for (let k = 0; k < NW; k++) for (let i = 0; i < 4; i++) {
      const x = i & 1, y = i < 2 ? 1 : 0, u0 = (k % 4) * CW / AW, v0 = 1 - (Mfloor(k / 4) + 1) * CH / AH;
      U[(k * 4 + i) * 2] = u0 + x * CW / AW; U[(k * 4 + i) * 2 + 1] = v0 + y * CH / AH;
    }
    m.setAttribute('uv', new THREE.BufferAttribute(U, 2));
    const p = m.attributes.position;
    m.morphAttributes.position = WORDS.map((_, k) => { const a = p.clone(); for (let i = 0; i < a.count; i++) if ((i >> 2) !== k) a.setXYZ(i, 0, 0, 0); return a; });
    p.array.fill(0); m.morphTargetsRelative = true;
    return m;
  }
  function atlas() {
    const cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.width = AW; cv.height = AH;
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 44px "Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    WORDS.forEach((wd, k) => c.fillText(wd, (k % 4) * CW + CW / 2, Mfloor(k / 4) * CH + CH / 2 + 2, CW - 24));
    return new THREE.CanvasTexture(cv);
  }
  const MAX = [3000, 200];
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const mo = { morphTargetInfluences: Array(NW).fill(0) };
    const txt = new THREE.InstancedMesh(buildTextGeometry(), new THREE.MeshLambertMaterial({ map: atlas(), alphaTest: 0.5 }), MAX[1]);
    txt.setColorAt(0, C.set(1, 1, 1)); txt.setMorphAt(0, mo); txt.morphTexture.needsUpdate = true; txt.count = 0;
    txt.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.scene.add(txt); warm(txt);
    const ctxs = new Map(), poi = new Map(); // 'tx,tz' → 청크 계산 입력(길 색인 rd), { ctx, items | null(받는 중) }
    let all, last = [], shown = [], lx = 0, lz = 0, lr = 0, gone = false;
    const draw = placed => {
      last = placed;
      const n = [0, 0], items = shown = [];
      for (const [k, e] of poi) if (e.items) { const [tx, tz] = k.split(',').map(Number); if (Mhypot((tx + 0.5) * 500 - lx, (tz + 0.5) * 500 - lz) < lr + 360) items.push(...e.items); }
      for (const it of items) {
        if (n[it.t] >= MAX[it.t]) continue;
        const m = all[it.t], i = n[it.t]++;
        m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s)));
        m.setColorAt(i, C.setRGB(...it.col));
        if (it.t) { mo.morphTargetInfluences.fill(0)[it.g] = 1; m.setMorphAt(i, mo); }
      }
      all.forEach((m, t) => { m.count = n[t]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (m.morphTexture) m.morphTexture.needsUpdate = true; if (n[t]) m.computeBoundingSphere(); if (t) m.visible = n[t] > 0 || !m.frustumCulled; });
    };
    // 반경 안 지방 청크(계산 입력이 있는 것)의 이름 표지를 한 번씩 읽음(입력이 바뀌면 다시), 먼 청크 기록은 버림
    const fetchPoi = () => {
      const kr = o.streamer.korea;
      for (const M of [poi, ctxs]) for (const k of M.keys()) { const [tx, tz] = k.split(',').map(Number); if (Mhypot((tx + 0.5) * 500 - lx, (tz + 0.5) * 500 - lz) > lr + 1500) M.delete(k); }
      if (!kr?.buildChunk) return;
      for (const [k, ctx] of ctxs) {
        if (poi.get(k)?.ctx === ctx) continue;
        const e = { ctx, items: null };
        poi.set(k, e);
        kr.buildChunk(ctx.tx, ctx.tz).then(r => {
          if (gone || poi.get(k) !== e) return;
          e.items = placeSites({ coll: ctx.coll, signs: r?.signs, rd: ctx.rd, H: ctx.H });
          if (e.items.length) draw(last);
        }, () => { e.items = []; });
      }
    };
    const api = createStreetProps({
      ...o, geometry: unit(), maxCount: MAX[0], radius: [700, 420], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { if (isKr(o, ctx.tx, ctx.tz)) ctxs.set(ctx.tx + ',' + ctx.tz, ctx); return []; }, write: () => {},
      onRebuild: (placed, x, z, r) => { lx = x; lz = z; lr = r; fetchPoi(); draw(placed); },
      onDispose: () => { gone = true; o.scene.remove(txt); txt.dispose(); txt.geometry.dispose(); txt.material.map.dispose(); txt.material.dispose(); },
    });
    api.meshes = all = [api.mesh, txt];
    // 메시 이름(gpu-a 촬영,__game 장면 검색용): civic-sites = 게양대,표지판,주차장 상자, civic-sites-text = 표지판 글자
    api.mesh.name = 'civic-sites'; txt.name = 'civic-sites-text';
    api.poi = poi;
    Object.defineProperty(api, 'items', { get: () => shown }); // 프레임워크 배치는 늘 비어 있음(자리는 비동기 이름 표지에서): 그린 항목을 items로(번들 ext,촬영 대기)
    return api;
  };
  return { kindOf, placeSites, buildTextGeometry, create, WORDS };
}
