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
//   현관: 디딤판, 옆벽, 차양(civic 캐노피 판과 기둥을 감쌈), 등, 유리문. 밤에는 등과 문 안쪽이 밝음. 충돌체 없음(지방 계단실 띠와 같음)
//   그리기: 거리 상자 공용 메시(public/props-ext/box-pool.js)로 넘김, 그리기 호출 +0, 상자 하나에 삼각형 12. 세부는 36m, 95m 안에서만
import { boxPool } from '../props-ext/box-pool.js';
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
  // 서울 탑 색(선형). WALL = 같은 동 발코니 난간벽 색(워커 bc: 외벽색 × 0.3 + 0.6, 동마다 차이가 작음)을 상자 재질 밝기에 맞춘 값, 눈대중 추정
  const WALL = [0.57, 0.55, 0.51], SPAN = [0.5, 0.482, 0.447], EDGE = [0.35, 0.337, 0.312], FOOT = [0.15, 0.125, 0.115], FRAME = [0.72, 0.73, 0.73], METAL = [0.05, 0.055, 0.06], STEP = [0.36, 0.355, 0.34];
  const GLASS = [0.085, 0.145, 0.245], PANE = [[0.05, 0.08, 0.13], [0.12, 0.2, 0.32], [0.24, 0.27, 0.29]], LOBBY = [0.085, 0.09, 0.08], LAMP = [0.95, 0.9, 0.78], WARM = [1, 0.62, 0.32], GLOW = 5;
  // 보이는 거리(m, 카메라에서 탑까지): 층 띠와 유리 색 변화, 층 사이 벽판과 현관, 나머지(몸통, 유리 띠, 옥탑)는 배치 반경까지
  const NEAR = 36, MID = 95, FAR = 1e4;
  function* placeSeoulSteps({ coll: own, bAt, H, rd }) {
    const out = [];
    let k = 0;
    for (const b of own) {
      if (++k % 32 === 0) yield;
      if (b.k !== 1 || !isBldg(b) || b.ridge || b.gw || b.open || !(b.pts?.length >= 8)) continue;
      const f = slab(b, H), P = b.pts, n = f.n, top = b.top;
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
            const gd = Mmax(...[-1.2, 0, 1.2].flatMap(o => [1.2, 2.1].map(d => H(...at(t + o, d))))) + 0.12;
            const yc = Mmax(Mmin(H(...at(t, 1.2)) + 2.6, gc + fh - 0.45), gd + 2.38); // civic 현관 판 높이와 같은 식
            for (const e of [-1, 1]) {
              put(e * 1.59, -0.1, 1.1, g - 0.4, 1.22, top - g + 0.4, WALL, FAR);
              put(e * 1.59, 0, 1.13, g - 0.4, 1.26, gd + 0.75 - g + 0.4, FOOT, NEAR + 20);
              put(e * 1.42, 1, 2.4, g - 0.4, 0.42, yc - g + 0.4, WALL, MID); // 현관 옆벽
              put(e * 0.95, 0.7, 0.86, yc, 0.08, top - yc, FRAME, NEAR + 20); // 창틀 세로 테
            }
            put(0, -0.1, 0.8, g - 0.4, 1.98, top - g + 0.4, GLASS, FAR);
            put(0, 0.7, 0.86, yc, 0.07, top - yc, FRAME, MID);
            box(t, -1.05, top, 4.42, 2.2, 4.32, WALL, FAR);
            box(t, -1.05, top + 2.2, 4.72, 0.22, 4.62, EDGE, FAR);
            // 현관: 디딤판, 차양과 테, 밑면 등, 유리문(어두운 테, 불 켜진 안쪽, 손잡이)
            put(0, 0.7, 2.75, gd - 0.7, 2.72, 0.7, STEP, MID);
            put(0, 0.8, 2.46, yc - 0.03, 3.5, 0.34, WALL, MID);
            put(0, 0.8, 2.5, yc + 0.31, 3.58, 0.12, METAL, NEAR + 20);
            put(0, 0.7, 0.84, gd, 1.98, yc - gd, METAL, MID);
            for (const e of [-1, 1]) put(e * 0.45, 0.8, 0.86, gd + 0.12, 0.78, 1.93, LOBBY, MID, 0.4);
            put(0, 0.8, 0.86, gd + 2.12, 1.68, Mmax(0.12, yc - gd - 2.2), LOBBY, NEAR, 0.5);
            put(0, 1.45, 1.75, yc - 0.07, 0.9, 0.05, LAMP, NEAR, 1);
            for (const e of [-1, 1]) put(e * 0.13, 0.84, 0.92, gd + 0.75, 0.035, 0.6, FRAME, NEAR);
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
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3();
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
        for (const it of t.seoul) if (d < it.r && (front || it.r === FAR)) shown.push(it);
      }
      const n = shown.length;
      if (!n && !pool) return;
      pool ||= boxPool(THREE, o.scene);
      if (!M || M.length < n * 16) { M = new Float32Array(n * 20); C = new Float32Array(n * 4); }
      shown.forEach((it, i) => {
        it.m ||= m4.compose(v.set(it.x, it.y + it.s[1] / 2, it.z), q.setFromAxisAngle(up, it.yaw), sc.set(...it.s)).toArray();
        M.set(it.m, i * 16); tone(it, i);
      });
      pool.set(KEY, M, C, n);
    };
    // 서울 탑은 공용 메시로 옮기고 이 메시에는 지방 상자만 남김
    const toPool = (placed, x, z) => {
      S = placed.filter(it => it.seoul);
      if (S.length) {
        const mesh = api.mesh, rest = placed.filter(it => !it.seoul);
        rest.forEach((it, i) => { mesh.setMatrixAt(i, m4.compose(v.set(it.x, it.y, it.z), q.setFromAxisAngle(up, it.yaw), sc.set(...it.s))); mesh.instanceColor.array.set(it.col, i * 3); });
        mesh.count = rest.length; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
      }
      if (frames) show(x, z);
    };
    const api = createStreetProps({
      ...o, geometry: buildGeometry(), maxCount: 4000, radius: [360, 220], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx) ? yield* placeAptBlocksSteps(ctx) : yield* placeSeoulSteps(ctx); },
      onRebuild: toPool, onDispose: () => { pool?.clear(KEY); pool?.release(); pool = null; },
    });
    // 메시 이름(gpu-a 촬영,__game 장면 검색용): 지방 아파트 박공 번호,물탱크실,계단실 띠
    api.mesh.name = 'apt-blocks';
    const step = api.update;
    api.update = (dt, p) => {
      step(dt, p);
      if (!pool || !S.length || !p) return;
      if (Math.hypot(p.x - px, p.z - pz) > 12) show(p.x, p.z);
      else if (Math.abs(night() - lit) > 0.04) { lit = night(); shown.forEach((it, i) => { if (it.glow) tone(it, i); }); pool.set(KEY, M, C, shown.length); }
    };
    return api;
  };
  return { placeSeoulSteps, placeSteps: placeAptBlocksSteps, place: placeAptBlocks, buildGeometry, create };
}
