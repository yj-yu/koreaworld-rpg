// 지방 1990년대 판상 아파트(5~15층) 뒷면 계단실 띠와 옥상 물탱크실, 절차적 추정(실측 아님: 계단실 위치,색,물탱크실 유무 데이터 없음)
// 대상(지방 청크 = manifest에 없는 청크, Near 충돌체): 용도 k=1, 꼭짓점 4개 이상, 판상(긴 변 방향 길이 ≥ 폭 × 2, 폭 8~25m), 높이(옥상 − 워커 밑면 min(꼭짓점 지반 평균, 꼭짓점 평균점 지반)) 12~45m
// 축: 워커(src/chunk-worker.js)와 같은 가장 긴 변 방향, 투영 상자 a0~a1(길이), w0~w1(폭). 계단실 수 = max(1, round(길이 / 24)), 자리 a0 + 길이 × (c + 0.5) / 수
//   = 워커 옥상 코어(높이 15m+ 판상)와 같은 자리라 계단실 띠가 옥상 코어 바로 아래로 이어짐
// 계단실 띠(뒷면 = 바깥 법선이 북쪽(−z)에 가까운 긴 변, 남향 발코니 반대편): 폭 2.8m, 벽에서 0.6m 돌출(벽 안 0.1m), 지반 −0.3m ~ 옥상, 콘크리트색 + 꼭대기 0.6m 단지 색 띠,
//   층 사이 반층 창(층 높이 = 높이 / round(높이 / 2.8), 2층부터 층선 + 0.35m 중심, 0.9 × 1.0m), 1층 출입문(1.5 × 2.2m)과 차양(2.4 × 1.2m, 2.4m 높이)
//   벽 = 자리 a를 지나는 변들 중 뒷면 쪽 끝(실제 벽), 자리 ±1.4m에서도 ±0.15m 안(곧은 벽)일 때만. 띠,차양 다섯 점(앞 0.65m 양끝, 차양 앞 1.9m)이 다른 건물 안이면 생략
// 물탱크실(높이 15m+만, 15m 미만은 워커 저층 물탱크,roof-life가 있음): 옥상 위 5 × 2.6m, 깊이 min(6, 폭 × 0.45), 폭 가운데, 꼭대기 0.5m 단지 색 띠.
//   자리: 계단실 2개 이상이면 첫 두 계단실 사이(a0 + 길이 / 수), 1개면 코어 옆(a0 + 길이 / 2 + 6.3, 워커 코어 6m와 0.8m 띄움). 네 모서리 0.6m 밖까지 건물 안일 때만
// 단지 색: 150m 칸 해시(이웃 동끼리 같은 색) 5색 중 하나. 메시: 단위 상자 InstancedMesh 1개(DC +1), instanceColor, 서울 청크는 아래 서울 규칙
// 서울 청크(manifest에 있는 청크)의 높이 24~110m 판상 동(길이 ≥ 폭 × 2, 폭 8~25m): 북쪽 긴 벽의 계단,승강기실 탑과 옥탑, 1층 현관. 자리,색,크기 모두 추정(실측 아님)
//   탑: 현관 캐노피(src/civic-props.js: 북향 20m+ 변을 약 24m 간격으로 나눈 칸 가운데)와 같은 자리, 짧은 변은 9m+ 가운데, 폭 4.4m, 벽에서 1.1m 돌출, 옥상 위 2.4m까지(옥탑, 건물 안 3.2m).
//     양옆 기둥벽 사이 0.3m 들어간 유리 띠, 층마다 벽판과 층 띠(창 밑 물끊기), 흰 창틀. 앞 2.5m까지 건물,길 밖이고 변 안에 들어갈 때만
//   현관: 디딤판, 옆벽(단지마다 화강석 두 가지 또는 도장), 차양(civic 캐노피 판과 기둥을 감쌈), 등, 유리 자동문과 옆의 공동현관 호출기, 옆벽 안쪽의 우편함.
//     앞에 포장된 참과 옆으로 내려가는 경사로(기울기 1:12 목표, 길이 1.8~4.8m), 스테인리스 손잡이 난간. 길이나 건물이 있거나 땅이 참보다 높으면 경사로 생략.
//     밤에는 등, 문 안쪽 홀(천장, 벽, 승강기 문)이 밝음. 모두 추정. 충돌체 없음(지방 계단실 띠와 같음)
//   그리기: 거리 상자 공용 메시(public/props-ext/box-pool.js)로 넘김, 그리기 호출 +0, 상자 하나에 삼각형 12. 세부는 36m, 95m 안에서만
//   세대 경계벽: 워커 발코니 띠(충돌체 ledge)마다 유리 셰이더(px.1.1.glsl balcony sashes)와 같은 칸에 세로 벽 하나. 폭 0.45m, 벽에서 0.34m 돌출, 180m 안 앞쪽만.
//     단지(450m 칸 해시)마다 한 색: 흰 벽 그대로 또는 가라앉은 도장색. 폭,돌출,색,비율 모두 추정
//   측벽 도장: 짧은 변(8m+, 발코니나 이웃 건물이 없는 벽)에 세로 색면(넓은 띠, 양끝 띠, 한쪽 띠와 가는 줄, 전체 색면 중 단지마다 하나)과
//     1층 높이의 어두운 석재 밑단과 밝은 줄, 단지 셋 중 하나쯤은 층마다 작은 창 한 줄. 색은 경계벽과 같은 단지 색,
//     src/apt-numbers.js의 동 번호 자리(옥상 3.5~6.1m 아래)는 비움. 무늬,색,치수,비율 모두 추정, 실제 단지의 도장이 아님
//   서울 학교 동 벽(public/props/school-blocks.js)과 교회 정면(public/props/church-blocks.js)도 이 층이 함께 돌림: 같은 배치 반경, 자기 열쇠로 같은 공용 메시
import { boxPool } from '../props-ext/box-pool.js';
import { coat } from '../structs/house-types.js';
import { make as makeSchools } from './school-blocks.js';
import { make as makeChurches } from './church-blocks.js';
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts, rnd, lin } = L;
  const { max: Mmax, min: Mmin, round: Mround, atan2: Matan2 } = Math;
  const CONCRETE = lin([0.86, 0.85, 0.81]), WIN = lin([0.12, 0.15, 0.19]), DOOR = lin([0.22, 0.2, 0.18]);
  const BAND = [[0.24, 0.42, 0.68], [0.3, 0.55, 0.4], [0.62, 0.3, 0.26], [0.86, 0.56, 0.24], [0.42, 0.64, 0.74]].map(lin);
  // 단지 도색(src/chunk-worker.js가 벽에 칠한 것과 같은 표)을 상자 재질 밝기에 맞춤
  const mid = (P, i) => { let s = 0; for (; i < P.length; i += 2) s += P[i]; return s / (P.length >> 1); };
  const coatOf = (b, h) => coat(mid(b.pts, 0), mid(b.pts, 1), b.k, h)?.map(c => c.map ? c.map(v => v * 0.75) : c);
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
      const inks = coatOf(b, f.hb), col = inks?.[1] || BAND[Math.floor(rnd(Mround(b.x0 / 150), Mround(b.z0 / 150)) * 5) % 5], CON = inks?.[0] || CONCRETE;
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
  // 서울 탑 색(선형). PLAIN = 같은 동 발코니 난간벽 색(워커 bc: 외벽색 × 0.3 + 0.6, 동마다 차이가 작음)을 상자 재질 밝기에 맞춘 값, 눈대중 추정
  const PLAIN = [0.57, 0.55, 0.51], SPAN = [0.5, 0.482, 0.447], EDGE = [0.35, 0.337, 0.312], FOOT = [0.15, 0.125, 0.115], FRAME = [0.72, 0.73, 0.73], METAL = [0.05, 0.055, 0.06], STEP = [0.36, 0.355, 0.34];
  const GLASS = [0.085, 0.145, 0.245], SKY = [0.158, 0.174, 0.19], PANE = [[0.13, 0.142, 0.154], [0.2, 0.217, 0.235], [0.27, 0.28, 0.285]], LAMP = [0.95, 0.9, 0.78], WARM = [1, 0.62, 0.32], GLOW = 5;
  // 계단실 유리(하늘이 흐리게 비친 회청색), 옆벽 석재, 홀 벽,바닥,천장, 우편함, 난간. 유리문은 box-surface.js가 두께 187.3mm로 알아봄
  const PORTAL = [PLAIN, [0.3, 0.29, 0.275], [0.2, 0.185, 0.17], [0.34, 0.3, 0.255]], HALL = [0.2, 0.18, 0.15], TILE = [0.13, 0.115, 0.095], RAIL = [0.42, 0.43, 0.44], POST = [0.3, 0.305, 0.31], DARK = [0.016, 0.018, 0.02];
  // 보이는 거리(m, 카메라에서 탑까지): 층 띠와 유리 색 변화, 층 사이 벽판과 현관, 나머지(몸통, 유리 띠, 옥탑)는 배치 반경까지
  const NEAR = 36, MID = 95, FAR = 1e4;
  // 단지 = 450m 칸(추정): 같은 단지의 경계벽과 측벽은 같은 색,같은 무늬
  const estate = (b, k) => rnd(Mround(b.x0 / 450) + k * 31, Mround(b.z0 / 450) - k * 17);
  const FIN = [PLAIN, [0.25, 0.235, 0.21], [0.19, 0.225, 0.265], [0.25, 0.185, 0.15], [0.22, 0.24, 0.205], [0.23, 0.23, 0.23], PLAIN, [0.32, 0.305, 0.275]], FINS = 180;
  const PAINT = FIN.map(c => c === PLAIN ? [0.3, 0.295, 0.28] : c), STONE = [[0.115, 0.105, 0.095], [0.13, 0.13, 0.13], [0.15, 0.115, 0.09]], GABLE = 500, DUSK = 0.3;
  // 측벽 한 면: put(가운데에서 옆으로, 밑, 폭, 높이, 색, 앞면 돌출, 보이는 거리)
  //   벽 셰이더가 단지 색을 이미 칠한 동(coat)은 석재 밑단, 밝은 줄, 창만 더함
  const gable = (b, l, g, top, put, inks) => {
    const col = PAINT[Math.floor(estate(b, 0) * 8) % 8], pale = col.map((c, i) => (c + PLAIN[i]) / 2), kind = estate(b, 1), foot = g + 3.3, low = foot + 0.22, cap = top - 7.2, h = cap - low;
    put(0, g - 0.6, l - 0.04, foot - g + 0.6, STONE[Math.floor(estate(b, 2) * 3) % 3], 0.09, GABLE);
    put(0, foot, l - 0.04, 0.22, FRAME, 0.11, 200);
    let at = 0;
    if (inks) at = inks[3] === 2 ? l / 2 - 1.2 : 0;
    else if (kind < 0.35) { // 가운데 넓은 색면과 옆의 옅은 띠
      const w = Mround(l * 4.6) / 10;
      put(0, low, w, h, col, 0.07, GABLE);
      if (l > 10) for (const e of [-1, 1]) put(e * (w / 2 + 0.45), low, 0.5, h, pale, 0.07, GABLE);
      at = l / 2 - 1.2;
    } else if (kind < 0.6) { // 양끝 세로 띠, 옥상까지(좁은 벽은 동 번호 밑까지)
      const full = l >= 9.6, w = full ? Mmin(1.7, l / 2 - 3.7) : l * 0.2;
      for (const e of [-1, 1]) put(e * (l / 2 - w / 2 - 0.02), low, w, full ? top - low - 0.1 : h, col, 0.07, GABLE);
    } else if (kind < 0.82) { // 한쪽 넓은 띠와 가는 줄
      const w = l * 0.36;
      put(w / 2 - l / 2 + 0.02, low, w, h, col, 0.07, GABLE);
      put(w - l / 2 + 0.75, low, 0.55, h, pale, 0.07, GABLE);
      at = l / 4;
    } else { // 아래 넓은 색면, 위에 옅은 띠
      put(0, low, l - 0.04, h * 0.72, col, 0.07, GABLE);
      put(0, low + h * 0.72 + 0.35, l - 0.04, 0.9, pale, 0.07, GABLE);
    }
    if (estate(b, 3) < 0.4) for (let y = low + 1.1; y < cap - 1; y += 2.9) { put(at, y - 0.06, 0.82, 1.02, FRAME, 0.1, 60); put(at, y, 0.7, 0.9, GLASS, 0.12, 140); }
  };
  // 발코니 띠 한 벽의 세대 경계벽. 띠의 창 칸 번호는 둘째 점에서 0으로 시작, 세대 폭은 5~7칸(벽 방향으로 정함: 셰이더와 같은 정수 식)
  //   own = 띠가 붙은 동: 색은 동마다 하나, 짧은 벽은 동 번호 자리라 양끝만
  const partyWalls = (b, own, short, base) => {
    const [ax, az, X, Z] = b.pts, dx = X - ax, dz = Z - az, l = Math.hypot(dx, dz), N = Mmax(1, Mround(l / 1.6));
    let nx = dz / l, nz = -dx / l;
    if ((b.pts[4] - X) * nx + (b.pts[5] - Z) * nz < 0) nx = -nx, nz = -nz;
    const whole = v => Math.floor(Math.abs(v) * 97 + 0.5), wide = 5 + (whole(nx) + whole(nz) * 2) % 3;
    const inks = coatOf(own, own.top - base), col = inks ? inks[inks[3] && 1] : FIN[Math.floor(estate(own, 0) * 8) % 8], y = b.lb - 1.2, h = b.top + b.ledge - 1.55 - y, yaw = Matan2(nx, nz), seoul = [], at = [0.23 / l, 1 - 0.23 / l];
    if (!short) for (let u = wide; u < N - 1; u += wide) at.push(1 - u / N);
    for (const t of at) seoul.push({ x: ax + dx * t + nx * 0.17, y, z: az + dz * t + nz * 0.17, yaw, s: [0.45, h, 0.34], col, r: FINS });
    return { x: ax + dx / 2, y, z: az + dz / 2, yaw, s: [1, 1, 1], col, nx, nz, fins: wide, seoul };
  };
  function* placeSeoulSteps({ coll: own, bAt, H, rd }) {
    const out = [];
    let k = 0;
    for (const b of own) {
      if (++k % 32 === 0) yield;
      if (b.ledge && b.lb && b.pts.length === 8 && b.top - b.lb > 8) {
        const [ax, az, X, Z, U, V] = b.pts, l = Math.hypot(X - ax, Z - az), r = Math.hypot(U - X, V - Z), x = (ax + X) / 2 - (U - X) / r * 0.5, z = (az + Z) / 2 - (V - Z) / r * 0.5;
        const own = bAt(x, z).find(o => o.k === 1 && isBldg(o) && pip(x, z, o.pts));
        if (own) { const q = slab(own, () => 0); out.push(partyWalls(b, own, l > 10 && Math.abs((X - ax) * q.ux + (Z - az) * q.uz) < 0.35 * l, slab(own, H).gb)); }
        continue;
      }
      if (b.k !== 1 || b.est || !isBldg(b) || b.ridge || b.gw || b.open || !(b.pts?.length >= 8)) continue;
      const f = slab(b, H), P = b.pts, n = f.n, top = b.top, inks = coatOf(b, f.hb), WALL = inks?.[0] || PLAIN;
      if (f.len < 2 * f.W || f.W < 8 || f.W > 25 || f.hb < 24 || f.hb > 110) continue;
      const hit = (x, z) => bAt(x, z).some(o => pip(x, z, o.pts));
      let area = 0, mx = 0, mz = 0;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; mx += P[i * 2] / n; mz += P[i * 2 + 1] / n; }
      const sg = area < 0 ? -1 : 1, gc = H(mx, mz), cores = [];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, l = Math.hypot(dx, dz);
        if (l < 6) continue;
        const nx = sg * dz / l, nz = -sg * dx / l, ux = nz, uz = -nx, yaw = Matan2(nx, nz); // 상자 x축 = u, z축 = 바깥 법선
let parts;
        const box = (t, d, y, sx, sy, sz, col, r) => { const s = (t - l / 2) * sg; parts.push({ x: ax + dx / 2 - ux * s + nx * d, y, z: az + dz / 2 - uz * s + nz * d, yaw, s: [sx, sy, sz], col, r }); };
        const at = (t, d) => [ax + dx * t / l + nx * d, az + dz * t / l + nz * d];
        const along = Math.abs(dx * f.ux + dz * f.uz) / l;
        // 측벽: 높은 이웃이나 발코니가 바로 앞에 없을 때만
        if (l >= 8 && along < 0.35) {
          const g = Mmin(...[0.03, 0.5, 0.97].map(k => H(...at(l * k, 0.4))));
          if (![0.1, 0.3, 0.5, 0.7, 0.9].some(k => [0.4, 1.6].some(d => { const [x, z] = at(l * k, d); return bAt(x, z).some(o => o !== b && o.top > g + 7 && pip(x, z, o.pts)); }))) {
            parts = [];
            gable(b, l, g, top, (o, y, sx, sy, col, d, r) => box(l / 2 + o, d / 2 - 0.05, y, sx, sy, d + 0.1, col, r), inks);
            out.push({ x: ax + dx / 2, y: g, z: az + dz / 2, yaw, s: [1, 1, 1], col: WALL, nx, nz, r: GABLE, gable: l, seoul: parts });
          }
        }
        if (l >= 9 && along > 0.8 && nz < -0.5) {
          const m = l / Mmax(1, Mround(l / 24)); // 꺾인 동은 9m+ 토막마다 하나, 탑끼리 20m 넘게
          for (let t = m / 2; t < l; t += m) {
            if (t < 2.5 || t > l - 2.5 || [-2.2, 0, 2.2].some(o => [0.6, 2.5].some(d => { const q = at(t + o, d); return hit(...q) || rd(...q, 0.2, 7); })) || ![-2.2, 2.2].every(o => pip(...at(t + o, -3.3), P))) continue;
            const [tx, tz] = at(t, 0);
            if (cores.some(([x, z]) => Math.hypot(x - tx, z - tz) < 20)) continue;
            cores.push([tx, tz]); parts = [];
            const g = Mmin(...[-2.2, 0, 2.2].map(o => H(...at(t + o, 1.1)))), rows = Mmax(1, Mround((top - 0.9 - gc) / 2.9)), fh = (top - 0.9 - gc) / rows;
            // 벽면 d0~d1을 채우는 상자, o = 탑 가운데에서 옆으로
            const put = (o, d0, d1, y, sx, sy, col, r, f) => { box(t + o, (d0 + d1) / 2, y, sx, sy, d1 - d0, col, r); if (f) parts[parts.length - 1].glow = f; };
            const lit_ = (o, d, y, sx, sy, col, f) => { put(o, 0.8, d + 0.002, gd + y, sx, sy, col, f > 0.3 ? MID : NEAR, f); parts[parts.length - 1].dark = 1; };
            const gd = Mmax(...[-1.2, 0, 1.2].flatMap(o => [1.2, 2.1].map(d => H(...at(t + o, d))))) + 0.12;
            const yc = Mmax(Mmin(H(...at(t, 1.2)) + 2.6, gc + fh - 0.45), gd + 2.38); // civic 현관 판 높이와 같은 식
            const stone = PORTAL[Math.floor(estate(b, 4) * 4) % 4];
            for (const e of [-1, 1]) {
              put(e * 1.59, -0.1, 1.1, g - 0.4, 1.22, top - g + 0.4, WALL, FAR);
              put(e * 1.59, 0, 1.13, g - 0.4, 1.26, gd + 0.45 - g + 0.4, FOOT, NEAR + 20);
              put(e * 1.42, 1, 2.4, g - 0.4, 0.42, yc - g + 0.4, stone, MID); // 현관 옆벽
              put(e * 0.95, 0.7, 0.86, yc, 0.08, top - yc, FRAME, NEAR + 20); // 창틀 세로 테
            }
            put(0, -0.1, 0.8, g - 0.4, 1.98, top - g + 0.4, SKY, FAR);
            put(0, 0.7, 0.86, yc, 0.07, top - yc, FRAME, MID);
            box(t, -1.05, top, 4.42, 2.2, 4.32, WALL, FAR);
            box(t, -1.05, top + 2.2, 4.72, 0.22, 4.62, EDGE, FAR);
            // 현관: 디딤판, 차양과 테, 밑면 등, 유리문(어두운 테, 불 켜진 안쪽, 손잡이)
            // 참과 경사로의 바깥 끝(주차선은 3.5m부터)
            const OUT = [-1.4, 1.4].some(o => { const q = at(t + o, 3.55); return hit(...q) || rd(...q, 0.1, 7) || H(...q) > gd - 0.02; }) ? 2.75 : 3.5;
            put(0, 0.7, OUT, gd - 0.7, 2.9, 0.7, STEP, MID);
            put(0, 0.8, 2.46, yc - 0.03, 3.5, 0.34, WALL, MID);
            put(0, 0.8, 2.5, yc + 0.31, 3.58, 0.12, METAL, NEAR + 20);
            const dh = Mmin(2.3, yc - gd - 0.12);
            put(0, 0.7, 0.84, gd, 1.98, yc - gd, METAL, MID);
            put(0, 0.6627, 0.85, gd + 0.02, 1.9, dh, STEP, MID);
            put(0, 1.45, 1.75, yc - 0.07, 0.9, 0.05, LAMP, NEAR, 1);
            for (const e of [-1, 1]) put(e * 0.11, 0.86, 0.9, gd + 0.75, 0.03, 0.6, RAIL, NEAR);
            // 밤에만 유리문 앞에 겹치는 밝은 홀: 뒷벽 두 짝, 바닥, 천장 등, 승강기 문
            for (const e of [-1, 1]) lit_(e * 0.45, 0.858, 0.55, 0.8, dh - 0.86, HALL, 0.36);
            for (const e of [-1, 1]) lit_(e * 0.45, 0.858, 0.1, 0.8, 0.45, TILE, 0.07);
            lit_(0, 0.86, dh - 0.31, 1.7, 0.3, TILE, 0.15);
            lit_(0.42, 0.862, dh - 0.24, 0.5, 0.07, LAMP, 1);
            lit_(-0.47, 0.861, 0.5, 0.6, 1.4, TILE, 0.05);
            for (const o of [-0.605, -0.335]) lit_(o, 0.863, 0.52, 0.255, 1.32, RAIL, 0.12);
            lit_(0, 0.865, 1.33, 1.7, 0.09, RAIL, 0.3);
            // 호출기: 문 옆 기둥의 스테인리스 판, 어두운 화면과 자판
            put(1.095, 1.1, 1.125, gd + 1.05, 0.17, 0.42, RAIL, NEAR);
            put(1.095, 1.12, 1.13, gd + 1.31, 0.12, 0.11, DARK, NEAR, 0.12);
            put(1.095, 1.12, 1.13, gd + 1.1, 0.1, 0.16, POST, NEAR);
            // 우편함: 옆벽 안쪽에 두 칸 폭, 여섯 줄. 줄 사이 틈과 투입구
            const mail = (d0, d1, y, w, h, col) => put(-1.21 + w / 2, d0, d1, gd + y, w, h, col, NEAR);
            mail(1.29, 2.23, 0.83, 0.05, 0.96, METAL);
            for (let i = 0; i < 6; i++) for (const d of [1.3, 1.615, 1.93]) mail(d, d + 0.29, 0.845 + i * 0.158, 0.062, 0.14, RAIL);
            // 경사로: 참에서 벽을 따라 내려감. 땅이 낮아지는 쪽부터, 길과 건물 밖이고 땅이 경사면보다 솟지 않을 때만
            const fall = [-1, 1].map(e => { const h = gd - H(...at(t + e * 3.6, 2.95)); return [e, h, Mmax(1.8, Mmin(4.8, h * 12))]; }).sort((p, q) => p[1] - q[1]);
            if (OUT > 3) for (const [e, , run] of fall) {
              const end = 1.45 + run, y1 = H(...at(t + e * end, 2.95)) + 0.02, h = gd - y1;
              if (h < 0.06 || h > 0.75 || t + e * end < 0.3 || t + e * end > l - 0.3) continue;
              if ([1.5, 1.45 + run / 2, end + 0.4].some(o => [2.42, 3.55].some(d => { const q = at(t + e * o, d); return hit(...q) || rd(...q, 0.1, 7) || (o < end && H(...q) > gd - h * (o - 1.45) / run + 0.05); }))) continue;
              const side = e * sg, tilt = Math.atan2(-h, run) * -side, len = Math.hypot(run, h), mid = 1.45 + run / 2;
              const slope = (d0, d1, up, th, col, r) => { put(e * mid, d0, d1, gd - h / 2 + up - th / 2, len, th, col, r); parts[parts.length - 1].tilt = tilt; };
              slope(2.46, OUT, -0.2, 0.4, STEP, MID);
              slope(OUT - 0.09, OUT, 0.05, 0.12, FRAME, NEAR);
              for (const u of [0.48, 0.85]) slope(OUT - 0.07, OUT - 0.02, u, 0.05, RAIL, NEAR + 20);
              for (const u of [0.48, 0.85]) put(e * 1.24, OUT - 0.07, OUT - 0.02, gd + u - 0.025, 0.45, 0.05, RAIL, NEAR + 20);
              const n = Mmax(2, Mround(run / 1.2) + 1);
              for (let i = 0; i <= n; i++) { const o = i ? run * (i - 1) / (n - 1) : -0.42; put(e * (1.45 + o), OUT - 0.07, OUT - 0.02, gd - h * Mmax(0, o) / run - 0.05, 0.05, 0.9, RAIL, NEAR + 20); }
              break;
            }
            // 계단 창: 반층 높이마다 유리 띠를 열어 두고 그 사이를 벽판으로 막음, 창 밑에 층 띠 겸 물끊기, 몇 곳은 유리 색이 다름(반쯤 열린 창, 블라인드)
            let low = yc + 0.4;
            for (let r = 1; r < rows; r++) {
              const y = gc + fh * r + 1.1, h = 1.36, q = rnd(Mround(b.x0) + r * 7, Mround(b.z0) + Mround(t));
              if (y < low + 0.3 || y + h > top - 0.25) continue;
              put(0, 0.7, 0.94, low, 1.98, y - low, SPAN, MID);
              put(0, -0.05, 1.14, y - 0.07, 4.44, 0.09, EDGE, NEAR);
              if (q < 0.5) put(q < 0.25 ? -0.46 : 0.46, 0.7, 0.83, y, 0.86, h, PANE[Math.floor(q * 24) % 3], NEAR);
              low = y + h;
            }
            put(0, 0.7, 0.94, low, 1.98, top - low, SPAN, MID);
            out.push({ x: tx, y: g, z: tz, yaw, s: [1, 1, 1], col: WALL, nx, nz, seoul: parts });
          }
        }
      }
    }
    return out;
  }
  const placeAptBlocks = o => L.run(placeAptBlocksSteps(o));
  const buildGeometry = () => mergeParts([[new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), [1, 1, 1]]]);
  const create = o => {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3(), roll = new THREE.Quaternion(), ahead = new THREE.Vector3(0, 0, 1);
    const schools = makeSchools(L).attach(o), churches = makeChurches(L).attach(o);
    const KEY = 'apt-seoul', frames = typeof requestAnimationFrame === 'function';
    let pool = null, M = null, C = null, S = [], shown = [], lit = 0, px, pz;
    // 현관 등과 안쪽 불빛: 어두워지면 색을 1 넘게 올려 스스로 밝은 것처럼 보이게 함(밝기 추정)
    const night = () => o.streamer?.relief?.night?.value || 0;
    const tone = (it, i) => { const g = (it.glow || 0) * lit * GLOW; for (let c = 0; c < 3; c++) C[i * 3 + c] = it.col[c] + WARM[c] * g; };
    // 탑마다 거리에 맞는 상자만 공용 메시로 보냄. 앞면 세부는 벽 뒤쪽에서는 보이지 않으므로 뺌
    const show = (x, z) => {
      px = x; pz = z; lit = night(); shown = [];
      for (const t of S) {
        const dx = x - t.x, dz = z - t.z, d = Math.hypot(dx, dz), front = dx * t.nx + dz * t.nz > 0;
        for (const it of t.seoul) if (d < it.r && (front || it.r === FAR) && !(it.dark && lit < DUSK)) shown.push(it);
      }
      const n = shown.length;
      if (!n && !pool) return;
      pool ||= boxPool(THREE, o.scene);
      if (!M || M.length < n * 16) { M = new Float32Array(n * 20); C = new Float32Array(n * 4); }
      shown.forEach((it, i) => {
        it.m ||= m4.compose(v.set(it.x, it.y + it.s[1] / 2, it.z), it.tilt ? q.setFromAxisAngle(up, it.yaw).multiply(roll.setFromAxisAngle(ahead, it.tilt)) : q.setFromAxisAngle(up, it.yaw), sc.set(...it.s)).toArray();
        M.set(it.m, i * 16); tone(it, i);
      });
      pool.set(KEY, M, C, n);
    };
    // 서울 탑은 공용 메시로 옮기고 이 메시에는 지방 상자만 남김
    const toPool = (all, x, z) => {
      const placed = all.filter(it => !it.school && !it.church);
      schools.place(all, x, z); churches.place(all, x, z);
      S = placed.filter(it => it.seoul);
      if (S.length || placed.length < all.length) {
        const mesh = api.mesh, rest = placed.filter(it => !it.seoul);
        rest.forEach((it, i) => { mesh.setMatrixAt(i, m4.compose(v.set(it.x, it.y, it.z), q.setFromAxisAngle(up, it.yaw), sc.set(...it.s))); mesh.instanceColor.array.set(it.col, i * 3); });
        mesh.count = rest.length; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
      }
      if (frames) show(x, z);
    };
    const api = createStreetProps({
      ...o, geometry: buildGeometry(), maxCount: 4000, radius: [360, 220], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx) ? yield* placeAptBlocksSteps(ctx) : [...yield* placeSeoulSteps(ctx), ...yield* schools.steps(ctx), ...yield* churches.steps(ctx)]; },
      onRebuild: toPool, onDispose: () => { schools.dispose(); churches.dispose(); pool?.clear(KEY); pool?.release(); pool = null; },
    });
    // 메시 이름(gpu-a 촬영,__game 장면 검색용): 지방 아파트 박공 번호,물탱크실,계단실 띠
    api.mesh.name = 'apt-blocks';
    const step = api.update;
    api.update = (dt, p) => {
      step(dt, p);
      schools.update(p); churches.update(p);
      if (!pool || !S.length || !p) return;
      if (Math.hypot(p.x - px, p.z - pz) > 12) show(p.x, p.z);
      else if (Math.abs(night() - lit) > 0.04 && night() < DUSK !== lit < DUSK) show(p.x, p.z);
      else if (Math.abs(night() - lit) > 0.04) { lit = night(); shown.forEach((it, i) => { if (it.glow) tone(it, i); }); pool.set(KEY, M, C, shown.length); }
    };
    return api;
  };
  return { placeSeoulSteps, placeSteps: placeAptBlocksSteps, place: placeAptBlocks, buildGeometry, create };
}
