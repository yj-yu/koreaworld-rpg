// 지방 1990년대 판상 아파트(5~15층) 뒷면 계단실 띠와 옥상 물탱크실, 절차적 추정(실측 아님: 계단실 위치,색,물탱크실 유무 데이터 없음)
// 대상(지방 청크 = manifest에 없는 청크, Near 충돌체): 용도 k=1, 꼭짓점 4개 이상, 판상(긴 변 방향 길이 ≥ 폭 × 2, 폭 8~25m), 높이(옥상 − 워커 밑면 min(꼭짓점 지반 평균, 꼭짓점 평균점 지반)) 12~45m
// 축: 워커(src/chunk-worker.js)와 같은 가장 긴 변 방향, 투영 상자 a0~a1(길이), w0~w1(폭). 계단실 수 = max(1, round(길이 / 24)), 자리 a0 + 길이 × (c + 0.5) / 수
//   = 워커 옥상 코어(높이 15m+ 판상)와 같은 자리라 계단실 띠가 옥상 코어 바로 아래로 이어짐
// 계단실 띠(뒷면 = 바깥 법선이 북쪽(−z)에 가까운 긴 변, 남향 발코니 반대편): 폭 2.8m, 벽에서 0.6m 돌출(벽 안 0.1m), 지반 −0.3m ~ 옥상, 콘크리트색 + 꼭대기 0.6m 단지 색 띠,
//   층 사이 반층 창(층 높이 = 높이 / round(높이 / 2.8), 2층부터 층선 + 0.35m 중심, 0.9 × 1.0m), 1층 출입문(1.5 × 2.2m)과 차양(2.4 × 1.2m, 2.4m 높이)
//   벽 = 자리 a를 지나는 변들 중 뒷면 쪽 끝(실제 벽), 자리 ±1.4m에서도 ±0.15m 안(곧은 벽)일 때만. 띠,차양 다섯 점(앞 0.65m 양끝, 차양 앞 1.9m)이 다른 건물 안이면 생략
// 물탱크실(높이 15m+만, 15m 미만은 워커 저층 물탱크,roof-life가 있음): 옥상 위 5 × 2.6m, 깊이 min(6, 폭 × 0.45), 폭 가운데, 꼭대기 0.5m 단지 색 띠.
//   자리: 계단실 2개 이상이면 첫 두 계단실 사이(a0 + 길이 / 수), 1개면 코어 옆(a0 + 길이 / 2 + 6.3, 워커 코어 6m와 0.8m 띄움). 네 모서리 0.6m 밖까지 건물 안일 때만
// 단지 색: 150m 칸 해시(이웃 동끼리 같은 색) 5색 중 하나. 메시: 단위 상자 InstancedMesh 1개(DC +1), instanceColor, 서울 청크는 빈 배치
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts, rnd, lin } = L;
  const { max: Mmax, min: Mmin, round: Mround, atan2: Matan2 } = Math;
  const CON = lin([0.86, 0.85, 0.81]), WIN = lin([0.12, 0.15, 0.19]), DOOR = lin([0.22, 0.2, 0.18]);
  const BAND = [[0.24, 0.42, 0.68], [0.3, 0.55, 0.4], [0.62, 0.3, 0.26], [0.86, 0.56, 0.24], [0.42, 0.64, 0.74]].map(lin);
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // 판상 축(워커와 같은 가장 긴 변, 투영 a = x,u, w = z,ux − x,uz), 높이 = 옥상 − 꼭짓점 최저 지반
  const slab = (b, H) => {
    const P = b.pts, n = P.length >> 1;
    let bl = 0, ux = 1, uz = 0, g = Infinity, gs = 0, sx = 0, sz = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, dx = P[j * 2] - P[i * 2], dz = P[j * 2 + 1] - P[i * 2 + 1], l = Math.hypot(dx, dz);
      if (l > bl) { bl = l; ux = dx / l; uz = dz / l; }
      const y = H(P[i * 2], P[i * 2 + 1]);
      g = Mmin(g, y); gs += y; sx += P[i * 2]; sz += P[i * 2 + 1];
    }
    let a0 = Infinity, a1 = -Infinity, w0 = Infinity, w1 = -Infinity;
    for (let i = 0; i < n; i++) { const x = P[i * 2], z = P[i * 2 + 1], a = x * ux + z * uz, w = z * ux - x * uz; a0 = Mmin(a0, a); a1 = Mmax(a1, a); w0 = Mmin(w0, w); w1 = Mmax(w1, w); }
    // gb = 워커 건물 밑면(chunk-worker top = min(꼭짓점 지반 평균, 꼭짓점 평균점 지반) + h, rooftop-props와 같은 식): 높이 규칙은 이것으로 재야 워커 높이 그대로임
    //   (최저 꼭짓점 지반으로 재면 기운 땅에서 h가 커져 높이 22m 학교가 22m 상한을 넘어 빠졌음, gpu-a shots-1212-a 3)
    const gb = Mmin(gs / n, H(sx / n, sz / n));
    return { n, ux, uz, a0, a1, w0, w1, len: a1 - a0, W: w1 - w0, g, gb, h: b.top - g, hb: b.top - gb };
  };
  // 기록 placeAptBlocksSteps.last = { cores: [{ x, z(계단실 띠 가운데 벽 앞 0.25m), yaw, ox, oz(바깥 법선), g, gc, top, wins: [[x, y(창 가운데), z]], door: [x, y(밑), z], canopy: [x, y(밑), z] }] } (public/props/apt-night.js 밤 불빛이 씀)
  function* placeAptBlocksSteps({ coll: own, bAt, H }) {
    const out = [], coreRec = [];
    let k = 0;
    for (const b of own) {
      if (++k % 64 === 0) yield;
      if (b.k !== 1 || !isBldg(b) || !(b.pts?.length >= 8)) continue;
      const f = slab(b, H), { ux, uz, a0, len, W, g, h } = f;
      if (len < 2 * W || W < 8 || W > 25 || f.hb < 12 || f.hb >= 45) continue;
      const P = b.pts, xz = (a, w) => [a * ux - w * uz, a * uz + w * ux], yaw = Matan2(-uz, ux);
      const inO = (x, z) => bAt(x, z).some(o => o !== b && pip(x, z, o.pts));
      const col = BAND[Math.floor(rnd(Mround(b.x0 / 150), Mround(b.z0 / 150)) * 5) % 5];
      const box = (a, w, y, sa, sy, sw, c) => { const [x, z] = xz(a, w); out.push({ x, y, z, yaw, s: [sa, sy, sw], col: c }); };
      // 뒷면: +w 방향 (−uz, ux)의 z 성분 = ux, 북쪽(−z)에 가까운 쪽
      const sd = ux > 0 ? -1 : 1, cores = Mmax(1, Mround(len / 24));
      const rows = Mmax(1, Mround(h / 2.8)), fh = h / rows;
      // 뒷벽 실제 위치: 자리 a를 지나는 변들의 w 중 뒷면 쪽 끝값
      const wAt = a => { let r = -Infinity; for (let i = 0, n = P.length >> 1; i < n; i++) { const j = (i + 1) % n, pa = P[i * 2] * ux + P[i * 2 + 1] * uz, qa = P[j * 2] * ux + P[j * 2 + 1] * uz; if ((pa - a) * (qa - a) > 0 || pa === qa) continue; const t = (a - pa) / (qa - pa), w = (P[i * 2 + 1] + (P[j * 2 + 1] - P[i * 2 + 1]) * t) * ux - (P[i * 2] + (P[j * 2] - P[i * 2]) * t) * uz; r = Mmax(r, w * sd); } return r * sd; };
      for (let c = 0; c < cores; c++) {
        const a = a0 + len * (c + 0.5) / cores, wall = wAt(a);
        if (![-1.4, 1.4].every(o => Math.abs(wAt(a + o) - wall) < 0.15) || !pip(...xz(a, wall - sd * 0.3), P)) continue;
        if ([[0, 1.9], [-1.4, 0.65], [1.4, 0.65], [-1.2, 1.85], [1.2, 1.85]].some(([o, d]) => inO(...xz(a + o, wall + sd * d)))) continue;
        const gc = Mmin(g, H(...xz(a, wall + sd * 0.6))), top = b.top;
        box(a, wall + sd * 0.25, gc - 0.3, 2.8, top - 0.6 - gc + 0.3, 0.7, CON);
        box(a, wall + sd * 0.25, top - 0.6, 2.8, 0.6, 0.7, col);
        const wins = [];
        for (let r = 1; r < rows; r++) { const y = g + fh * r + 0.35; if (y + 0.5 < top - 0.7) { box(a, wall + sd * 0.61, y - 0.5, 0.9, 1, 0.06, WIN); const [wx, wz] = xz(a, wall + sd * 0.61); wins.push([wx, y, wz]); } }
        box(a, wall + sd * 0.61, gc, 1.5, 2.2, 0.06, DOOR);
        box(a, wall + sd * 1.2, g + 2.4, 2.4, 0.15, 1.2, CON);
        const [cx, cz] = xz(a, wall + sd * 0.25), [dx, dz] = xz(a, wall + sd * 0.61), [px, pz] = xz(a, wall + sd * 1.2);
        coreRec.push({ x: cx, z: cz, yaw, ox: -uz * sd, oz: ux * sd, g, gc, top, wins, door: [dx, gc, dz], canopy: [px, g + 2.4, pz] });
      }
      if (h >= 15) {
        const at = a0 + (cores > 1 ? len / cores : len / 2 + 6.3), wm = (f.w0 + f.w1) / 2, d = Mmin(6, W * 0.45);
        if (at + 3.1 <= f.a1 && [[-1, -1], [-1, 1], [1, -1], [1, 1]].every(([p, q]) => pip(...xz(at + p * 3.1, wm + q * (d / 2 + 0.6)), P))) {
          box(at, wm, b.top, 5, 2.1, d, CON);
          box(at, wm, b.top + 2.1, 5.06, 0.5, d + 0.06, col);
        }
      }
    }
    placeAptBlocksSteps.last = { cores: coreRec };
    return out;
  }
  const placeAptBlocks = o => L.run(placeAptBlocksSteps(o));
  const buildGeometry = () => mergeParts([[new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), [1, 1, 1]]]);
  const create = o => {
    const api = createStreetProps({
      ...o, geometry: buildGeometry(), maxCount: 4000, radius: [360, 220], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx) ? yield* placeAptBlocksSteps(ctx) : []; },
    });
    // 메시 이름(gpu-a 촬영,__game 장면 검색용): 지방 아파트 박공 번호,물탱크실,계단실 띠
    api.mesh.name = 'apt-blocks';
    return api;
  };
  return { placeSteps: placeAptBlocksSteps, place: placeAptBlocks, buildGeometry, create };
}
