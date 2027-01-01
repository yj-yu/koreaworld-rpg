// 바다 현수교 히어로(광안대교): 주탑 둘 사이 현수 구간의 상판, 주 케이블, 행어, 주탑 다리,가로보와 밤 LED 띠. 모양,높이,색은 절차적 추정(실측 아님)
// [gpu-a shots-1214-a 광안리 1] 35.1530,129.1185에서 90°,180°: 바다 너머 다리가 희미한 회색 탑 둘뿐, 상판,케이블,불빛 없음
//   까닭: 전국 길 자료에 바다 위 상판이 없고, 주탑만 OSM 건물(높이 105 m, 33 × 30 m)이라 워커가 창 있는 건물로 그림
// 자리: SEA_BRIDGES [id, 주탑 A [위도, 경도], 주탑 B, 주탑 높이 m, 상판 높이 m, 옆 경간 m] (주탑 = 그 OSM 건물 가운데, 높이 = 그 건물 높이; 상판 높이,옆 경간은 추정)
//   축 = A → B, 주 경간 = 두 주탑 사이, 옆 경간 끝(앵커)에서 케이블이 상판에 닿음, 상판은 앵커 밖 APPR m까지
//   케이블: 좌우 ±CW m, 주 경간은 주탑 꼭대기 − 3 m에서 가운데 상판 + 4 m까지 포물선, 옆 경간은 주탑 꼭대기에서 앵커 상판까지 포물선(처짐 작게)
//   행어: 주 경간 HS m마다 좌우 케이블 → 상판. 주탑: 다리 둘(±CW, 6 × 6 m), 가로보 둘(상판 밑, 꼭대기 아래 8 m)
// 밤: 케이블,상판 가장자리 LED 띠(케이블은 푸른빛, 상판 띠는 따뜻한 흰빛) = 밤 층 두 메시(Lambert 발광, 세기 GLOW × 길 가로등 streetlight-pools uGlow, 셰이더 문자열 없음)
//   멀리(광안리 해변 1 ~ 2 km)서 보이게 띠 굵기 LED_W m. 낮엔 안 보임
// 그리기: 플레이어(카메라)가 다리 가운데 VIS m 안이고 서울 밖(manifest에 없는 청크)일 때만 그룹을 장면에 넣음. 메시 sea-bridges(낮 DC +1), 밤 +2. 충돌체 없음
// 번들 밖 모듈(public/props, totalJS 밖): public/props/bridge-details.js가 import로 같이 받음
export const SEA_BRIDGES = [['gwangan', [35.147433, 129.130056], [35.143891, 129.126634], 105, 42, 200]];
export const CW = 12, HS = 12, APPR = 120, LED_W = 1.1, VIS = 9000, SEG = 10;
export function make(L) {
  const { THREE } = L;
  const { hypot: Mhypot, atan2: Matan2, max: Mmax, floor: Mfloor, ceil: Mceil } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const DECK = lin([0.62, 0.63, 0.64]), STEELC = lin([0.7, 0.72, 0.74]), TOWER = lin([0.78, 0.79, 0.8]), BLUE = [0.42, 0.58, 1], WARM = [1, 0.86, 0.66], GLOW = 7;
  // 다리 하나 → { parts: [{ x, y, z, yaw, p, s, col }], cable: [같은 꼴, LED 띠], deck: [LED 띠], c: [x, z], r, sea }
  function build(b, O, y0 = 0) {
    const [id, A, B, TOP, DK, SIDE] = b, X = ([la, lo]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
    const [ax, az] = X(A), [bx, bz] = X(B), L0 = Mhypot(bx - ax, bz - az), ux = (bx - ax) / L0, uz = (bz - az) / L0, nx = -uz, nz = ux, mx = (ax + bx) / 2, mz = (az + bz) / 2;
    const parts = [], cable = [], deck = [], yD = y0 + DK, yT = y0 + TOP;
    // a = 축 방향(가운데 0), d = 옆(+n). 두 점 사이 상자(로컬 x = 길이)
    const P = (a, d) => [mx + ux * a + nx * d, mz + uz * a + nz * d];
    const seg = (list, a0, d0, y0_, a1, d1, y1, th, col) => {
      const [x0, z0] = P(a0, d0), [x1, z1] = P(a1, d1), dx = x1 - x0, dz = z1 - z0, h = Mhypot(dx, dz), dy = y1 - y0_;
      list.push({ x: (x0 + x1) / 2, y: (y0_ + y1) / 2, z: (z0 + z1) / 2, yaw: Matan2(-dz, dx), p: Matan2(dy, h), s: [Mhypot(h, dy) + th * 0.5, th, th], col });
    };
    const half = L0 / 2, anc = half + SIDE, end = anc + APPR;
    // 상판(SEG m 판, 폭 2 CW + 3)
    for (let a = -end; a < end - 1e-6; a += 20) { const a1 = Math.min(end, a + 20), [x, z] = P((a + a1) / 2, 0); parts.push({ x, y: yD - 1.5, z, yaw: Matan2(-uz, ux), p: 0, s: [a1 - a + 0.2, 3, 2 * CW + 3], col: DECK }); }
    // 케이블 높이(a)
    const cy = a => { const t = Math.abs(a); if (t <= half) { const k = t / half; return yD + 4 + (yT - 3 - yD - 4) * k * k; } const k = (t - half) / SIDE; return yT - 3 - (yT - 3 - yD - 1) * (1 - (1 - k) * (1 - k)); };
    for (const d of [-CW, CW]) {
      const n = Mceil(2 * anc / SEG);
      for (let i = 0; i < n; i++) {
        const a0 = -anc + 2 * anc * i / n, a1 = -anc + 2 * anc * (i + 1) / n;
        seg(parts, a0, d, cy(a0), a1, d, cy(a1), 0.8, STEELC);
        seg(cable, a0, d, cy(a0), a1, d, cy(a1), LED_W, STEELC);
      }
      // 행어
      for (let a = -half + HS; a < half - HS / 2; a += HS) { const [x, z] = P(a, d), h = cy(a) - yD; if (h > 1) parts.push({ x, y: yD + h / 2, z, yaw: Matan2(-uz, ux), p: 0, s: [0.25, h, 0.25], col: STEELC }); }
      // 상판 가장자리 LED 띠(d 쪽, 상판 위 0.6 m)
      const de = d + Math.sign(d) * 1.4;
      for (let a = -end; a < end - 1e-6; a += 40) { const a1 = Math.min(end, a + 40); seg(deck, a, de, yD + 0.6, a1, de, yD + 0.6, LED_W * 0.8, WARM); }
    }
    // 주탑(다리 둘 + 가로보 둘)
    for (const a of [-half, half]) {
      for (const d of [-CW, CW]) { const [x, z] = P(a, d); parts.push({ x, y: (y0 + yT) / 2, z, yaw: Matan2(-uz, ux), p: 0, s: [6, yT - y0, 6], col: TOWER }); }
      for (const y of [yD - 4, yT - 8]) { const [x, z] = P(a, 0); parts.push({ x, y, z, yaw: Matan2(-uz, ux), p: 0, s: [5, 3, 2 * CW + 6], col: TOWER }); }
      // 주탑 꼭대기 세로 LED 띠(다리 바깥면)
      for (const d of [-CW - 3.1, CW + 3.1]) { const [x, z] = P(a, d); cable.push({ x, y: yT - 20, z, yaw: Matan2(-uz, ux), p: 0, s: [LED_W, 36, LED_W], col: BLUE }); }
    }
    return { id, parts, cable, deck, c: [mx, mz], r: end + 50, span: L0, anchors: anc };
  }
  const create = o => {
    const { scene } = o, O = o.manifest?.origin;
    const isKr = (x, z) => !!o.manifest?.chunks && !o.manifest.chunks[Mfloor(x / 500) + ',' + Mfloor(z / 500)];
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QP = new THREE.Quaternion(), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const fill = (mesh, list, col) => {
      list.forEach((it, i) => { mesh.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(AY, it.yaw).multiply(QP.setFromAxisAngle(AZ, it.p || 0)), S.set(...it.s))); if (col) mesh.setColorAt(i, C.setRGB(...it.col)); });
      mesh.count = list.length; mesh.instanceMatrix.needsUpdate = true; if (col) mesh.instanceColor.needsUpdate = true; mesh.computeBoundingSphere();
    };
    const B = O ? SEA_BRIDGES.map(b => ({ b, ...build(b, O) })) : [];
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const cm = new THREE.MeshLambertMaterial({ color: new THREE.Color(...BLUE), emissive: new THREE.Color(...BLUE), emissiveIntensity: 0 });
    const dm = new THREE.MeshLambertMaterial({ color: new THREE.Color(...WARM), emissive: new THREE.Color(...WARM), emissiveIntensity: 0 });
    let on = null, sea = 0, mesh = null, cl = null, dl = null, src = null;
    const level = br => Mmax(0, o.heightAt ? o.heightAt(...br.c) : 0);
    const show = br => {
      hide();
      const g = build(br.b, O, sea = level(br));
      mesh = new THREE.InstancedMesh(geo, mat, g.parts.length); mesh.name = 'sea-bridges'; fill(mesh, g.parts, true);
      cl = new THREE.InstancedMesh(geo, cm, g.cable.length); cl.name = 'sea-bridge-cable-leds'; fill(cl, g.cable); cl.visible = false;
      dl = new THREE.InstancedMesh(geo, dm, g.deck.length); dl.name = 'sea-bridge-deck-leds'; fill(dl, g.deck); dl.visible = false;
      for (const m of [mesh, cl, dl]) scene.add(m);
      on = br;
    };
    function hide() { for (const m of [mesh, cl, dl]) if (m) { scene.remove(m); m.dispose?.(); } mesh = cl = dl = null; on = null; }
    return {
      get bridges() { return B; }, get mesh() { return mesh; }, get cableLeds() { return cl; }, get deckLeds() { return dl; },
      update(p) {
        if (p) {
          const br = B.find(q => Mhypot(p.x - q.c[0], p.z - q.c[1]) < VIS && isKr(p.x, p.z)) || null;
          // the ground of a region arrives after the player: a bridge put up before it stood on the heights of the last place, high above the sea
          if (br !== on || br && Math.abs(level(br) - sea) > .5) br ? show(br) : hide();
        }
        if (!on) return;
        if (!src) src = scene.getObjectByName?.('streetlight-pools') || null;
        const gl = src?.material?.uniforms?.uGlow?.value || 0;
        cm.emissiveIntensity = dm.emissiveIntensity = GLOW * gl;
        cl.visible = dl.visible = gl > 0.01;
      },
      dispose() { hide(); geo.dispose(); mat.dispose(); cm.dispose(); dm.dispose(); },
    };
  };
  return { build, create };
}
