// 서울 교회(옥상 십자가가 놓인 건물 = Overture 교회 자리, 표 seoul-churches.js): 정면 하나와 밤 십자가. 교회 위치만 실제, 나머지 모양,색,치수,비율은 모두 추정
//   대상: 그 십자가가 선 종교 건물(k=5, 높이 8~26m). 상가,업무 건물에 세든 교회(k≠5)는 십자가만
//   정면 = 길 쪽으로 트인 8m+ 벽 중 길에 가깝고 긴 벽 하나(실제 상가 정면은 제외). 나머지 벽은 워커 창 그대로(교육관,사택처럼 보임)
//     빌라식 창 위에 벽돌 또는 돌 마감을 덮고, 칸마다 벽기둥과 좁고 긴 색유리 창(뾰족 머리 또는 네모), 어두운 밑단, 위에 박공과 흰 십자가,
//     가운데 박공지붕 현관과 유리문(앞이 막히면 납작한 차양), civic 첨탑이 없는 교회는 벽 끝에 가는 종탑. 충돌체 없음
//     벽걸이 실외기는 이 벽에 걸지 않음(rects를 props-ext/wall-signs.js가 읽음). 가게 간판이 걸린 벽이면 정면을 덮지 않음
//   옥상 십자가: 낮에는 흰 판, 어두워지면 붉은빛(표의 모든 교회와 교회의 civic 첨탑). 모델(church-cross.glb)의 붉은 관을 감싸는 상자 둘
//   그리기: 거리 상자 공용 메시(public/props-ext/box-pool.js), 그리기 호출 +0. 서울에서 늘 도는 apt-blocks.js가 이 층을 함께 돌림
import { boxPool } from '../props-ext/box-pool.js';
import ROOF from './seoul-churches.js';
import { signsRev, wallSigns } from '../props-ext/wall-signs.js';
import { make as makeCrosses } from './church-lights.js';
export function make(L) {
  const { THREE, pip, isBldg, rnd } = L;
  const { max: Mmax, min: Mmin, round: Mround, hypot: Mhypot, atan2: Matan2, sin: Msin, cos: Mcos, abs: Mabs, floor: Mfloor, PI } = Math;
  const crosses = [];
  for (let i = 0; i < ROOF.length; i += 5) crosses.push({ x: ROOF[i] / 10, y: ROOF[i + 1] / 10, z: ROOF[i + 2] / 10, yaw: ROOF[i + 3] / 100, s: ROOF[i + 4] / 10 });
  // 색(선형, 상자 재질 밝기에 맞춤, 추정): [벽, 기둥과 갓돌, 밑단]. 붉은 쪽은 벽돌, 밝은 쪽은 돌 줄눈(box-surface.js)
  const SKIN = [
    [[0.19, 0.095, 0.075], [0.5, 0.47, 0.41], [0.17, 0.165, 0.155]], [[0.135, 0.075, 0.06], [0.42, 0.4, 0.36], [0.13, 0.125, 0.12]],
    [[0.54, 0.51, 0.44], [0.44, 0.41, 0.35], [0.2, 0.19, 0.175]], [[0.42, 0.415, 0.4], [0.52, 0.51, 0.485], [0.16, 0.16, 0.16]],
    [[0.33, 0.22, 0.145], [0.54, 0.51, 0.44], [0.2, 0.17, 0.14]],
  ];
  const GLASS = [[0.05, 0.075, 0.125], [0.045, 0.06, 0.075], [0.055, 0.062, 0.075]], TINT = [[[0.055, 0.085, 0.15], [0.1, 0.13, 0.16]], [[0.13, 0.055, 0.045], [0.15, 0.115, 0.06]], [[0.05, 0.09, 0.075], [0.13, 0.12, 0.075]], [[0.055, 0.085, 0.15], [0.13, 0.06, 0.055]]];
  const FRAME = [0.6, 0.6, 0.58], DARK = [0.05, 0.052, 0.056], STONE = [0.34, 0.335, 0.32], WHITE = [0.72, 0.72, 0.7], ROOFING = [0.09, 0.095, 0.1];
  const RED = [7, 0.16, 0.1], WARM = [2.2, 1.45, 0.75];
  const FAR = 320, MID = 100, NEAR = 50, SKY = 1200, FACE = 0.2313; // FACE: 마감 상자 깊이 = 줄눈 표시(box-surface.js)
  function* placeSeoulSteps(ctx) {
    const { coll: own, bAt, H, rd, tx, tz } = ctx, out = [], mine = crosses.filter(c => Mabs(c.x / 500 - tx - 0.5) < 0.7 && Mabs(c.z / 500 - tz - 0.5) < 0.7);
    if (!mine.length) return out;
    const spires = new Map();
    for (const it of yield* makeCrosses(L).civicCrossesSteps(ctx)) (spires.get(it.b) || spires.set(it.b, []).get(it.b)).push(it);
    for (const b of own) {
      if (b.k !== 5 || !isBldg(b) || !mine.some(c => c.x > b.x0 && c.x < b.x1 && c.z > b.z0 && c.z < b.z1 && pip(c.x, c.z, b.pts))) continue;
      yield;
      const sky = (spires.get(b) || []).map(it => ({ x: it.x, y: it.y + it.s[1] / 2, z: it.z, yaw: it.yaw, s: it.s.map(v => v + 0.06), col: WHITE, glow: RED, r: SKY }));
      if (sky.length) out.push({ x: sky[0].x, y: b.top, z: sky[0].z, yaw: 0, s: [1, 1, 1], col: WHITE, nx: 0, nz: 0, l: 0, church: sky });
      const P = b.pts, n = P.length >> 1, top = b.top;
      let area = 0, cx = 0, cz = 0;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; cx += P[i * 2] / n; cz += P[i * 2 + 1] / n; }
      const gc = H(cx, cz), key = s => rnd(Mround(cx) + s * 37, Mround(cz) - s * 53), sg = area < 0 ? -1 : 1, shop = own.frontages?.get(P);
      if (b.ridge || b.gw || b.open || top - gc < 8 || top - gc > 26) continue;
      const blocked = (x, z) => bAt(x, z).some(q => isBldg(q) && pip(x, z, q.pts));
      let w = null;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, l = Mhypot(dx, dz);
        if (l < 8 || l > 34 || shop?.[0] === i) continue;
        const nx = sg * dz / l, nz = -sg * dx / l, mx = ax + dx / 2, mz = az + dz / 2, at = (o, d) => [mx + nz * o + nx * d, mz - nx * o + nz * d];
        let road = 0, open = true;
        for (let d = 1; d <= 26 && !road && open; d++) { if (rd(...at(0, d), 0, 7)) road = d; else if (d > 1 && blocked(...at(0, d))) open = false; }
        if (!road || [-0.4, 0.4].some(t => [1, 4].some(d => blocked(...at(l * t, d))))) continue;
        const score = Mmin(l, 18) - road * 0.5;
        if (!w || score > w.score) w = { score, l, nx, nz, mx, mz, at };
      }
      if (!w) continue;
      const { l, nx, nz, mx, mz, at } = w, yaw = Matan2(nx, nz), parts = [];
      // 벽면 d0~d1을 채우는 상자, o = 벽 가운데에서 옆으로, y = 밑. roll = 벽면 안에서 돌림
      const put = (o, d0, d1, y, sx, sy, col, r, e) => { const [x, z] = at(o, (d0 + d1) / 2); parts.push({ x, y: y + sy / 2, z, yaw, s: [sx, sy, d1 - d0], col, r, ...e }); };
      const [skin, trim, base] = SKIN[Mfloor(key(0) * SKIN.length)], lancet = key(1) < 0.5, glass = GLASS[Mfloor(key(2) * 3)], colour = key(3) < 0.6, tint = TINT[Mfloor(key(6) * 4)], evening = !colour && key(4) < 0.45;
      const ground = Mmin(...[-0.48, 0, 0.48].map(t => H(...at(l * t, 0.3)))), high = Mmax(...[-0.48, 0, 0.48].map(t => H(...at(l * t, 0.3))));
      // 박공 모양: 뒤에 계단 상자, 앞에 기울인 갓돌 둘
      const gable = (o, y, wide, rise, d0, d1, col, cap, r, th) => {
        const k = Mmax(2, Math.ceil(rise / th)), a = Matan2(rise, wide / 2), len = Mhypot(rise, wide / 2);
        for (let i = 0; i < k - 1; i++) put(o, d0, d1, y + rise * i / k, wide * (1 - (i + 1) / k), rise / k, col, r);
        for (const e of [-1, 1]) put(o + e * (wide / 4 + Msin(a) * 0.04), d0 - 0.04, d1 + 0.1, y + rise / 2 - th * 0.72, len + th * 0.6, th, cap, r, { roll: -e * a });
      };
      const tw = 2, first = key(5) < 0.5 ? -1 : 1, side = sky.length || l <= 10.5 ? 0 : [first, -first].find(e => [0.4, 1.6].every(d => !blocked(...at(e * (l / 2 + 0.7), d)))) || 0, tower = side !== 0, wide = tower ? l - tw : l, mid = tower ? -side * tw / 2 : 0;
      put(0, 0.2 - FACE, 0.2, ground - 0.5, l - 0.04, top - ground + 0.5, skin, FAR);
      put(0, 0.05, 0.27, ground - 0.5, l, high + 0.75 - ground + 0.5, base, FAR);
      // 벽기둥과 창: 창은 1층 위에서 처마 아래까지, 가운데 칸은 현관 위에서 시작
      const bays = Mmin(7, Mmax(3, Mround(wide / 3)) | 1), bw = wide / bays, ww = Mmin(1.05, bw * 0.4), head = top - 1.5 - (lancet ? ww / 2 : 0), foot = high + 4.4;
      const rise = Mmin(3.2, wide * 0.21), gw = Mmin(wide - 0.3, 13);
      for (let i = 0; i <= bays; i++) if (!(tower && (side > 0 ? i === bays : i === 0))) put(mid + (i - bays / 2) * bw * (1 - 0.42 / wide), 0.1, 0.42, ground - 0.5, 0.42, top - 0.35 - ground + 0.5, trim, FAR);
      put(mid, 0.05, 0.5, top - 0.35, wide, 0.4, trim, FAR);
      const pane = (o, y, sx, sy, i) => {
        const g = evening ? { glow: WARM.map(v => v * 0.9) } : null;
        put(o, 0.1, 0.24, y - 0.12, sx + 0.24, sy + 0.12, trim, FAR);
        if (lancet && sy > 2) {
          put(o, 0.1, 0.24, y + sy - (sx + 0.24) * 0.3536, (sx + 0.24) * 0.7071, (sx + 0.24) * 0.7071, trim, FAR, { roll: PI / 4 });
          put(o, 0.0993, 0.262, y + sy - sx * 0.3536, sx * 0.7071, sx * 0.7071, colour ? tint[1] : glass, FAR, { roll: PI / 4, ...g });
        }
        put(o, 0.0993, 0.262, y, sx, sy, glass, FAR, g);
        const m = Mmax(1, Mround(sy / 1.8)), ph = sy / m, wash = sx * 0.62;
        for (let k = 0; k < m; k++) {
          if (colour && sy > 2) put(o, 0.1973, 0.27, y + ph * k + 0.12, wash, ph - 0.24, tint[k % 2], MID, g);
          if (k) put(o, 0.2, 0.29, y + ph * k - 0.025, sx, 0.05, DARK, MID);
        }
        put(o, 0.2, 0.29, y, 0.045, sy, DARK, NEAR);
      };
      for (let i = 0; i < bays; i++) {
        const o = mid + (i + 0.5 - bays / 2) * bw, c = i * 2 + 1 === bays;
        if (head - foot > 1.6) pane(o, foot, c ? ww * 1.25 : ww, head - foot, i);
        if (!c && Mabs(o - mid) > 2.9) pane(o, high + 1.35, ww, 1.5, i);
      }
      // 박공과 십자가
      put(mid, 0.2 - FACE, 0.2, top - 0.1, gw, 0.2, skin, FAR);
      gable(mid, top + 0.05, gw, rise, 0.2 - FACE, 0.2, skin, trim, FAR, 0.34);
      const ch = Mmin(2.3, rise + 0.3), cy = top + rise * 0.42 - ch * 0.5;
      put(mid, 0.2, 0.62, cy, 0.17, ch, WHITE, FAR, { glow: WARM.map((v, c) => 1.6 + c * 0.1) });
      put(mid, 0.2, 0.6, cy + ch * 0.62, ch * 0.56, 0.17, WHITE, FAR, { glow: WARM.map((v, c) => 1.6 + c * 0.1) });
      // 종탑: 옥상 위 3m, 뚫린 종루와 낮은 갓
      if (tower) {
        const o = side * (l / 2 - tw / 2 + 0.02), up = top + 2.6, d0 = -1.15, d1 = 0.85;
        put(o, d0, d1, ground - 0.5, tw, up - ground + 0.5, skin, FAR);
        put(o, d0 - 0.06, d1 + 0.06, ground - 0.5, tw + 0.12, high + 0.75 - ground + 0.5, base, FAR);
        put(o, d0 - 0.08, d1 + 0.08, up, tw + 0.16, 0.22, trim, FAR);
        put(o, d0 + 0.35, d1 - 0.35, up + 0.22, tw - 0.7, 2, DARK, FAR);
        for (const a of [-1, 1]) for (const d of [d0, d1 - 0.36]) put(o + a * (tw / 2 - 0.18), d, d + 0.36, up + 0.22, 0.36, 2, trim, FAR);
        put(o, d0 - 0.08, d1 + 0.08, up + 2.22, tw + 0.16, 0.24, trim, FAR);
        for (let i = 0; i < 4; i++) { const t = 0.12 + i * 0.22; put(o, d0 + t, d1 - t, up + 2.46 + i * 0.3, tw - t * 2, 0.3, ROOFING, FAR); }
        for (let y = foot; y < top - 1; y += 3.4) { put(o, 0.7, 0.9, y - 0.1, 0.66, 1.9, trim, MID); put(o, 0.6973, 0.92, y, 0.46, 1.7, glass, FAR); }
      }
      // 현관: 가운데 칸
      const clear = [-2.4, 0, 2.4].every(e => [0.7, 1.8, 3.4].every(d => { const [x, z] = at(mid + e, d); return !rd(x, z, 0.2, 7) && !blocked(x, z); }));
      const deep = clear ? 2.3 : 0.75, gd = Mmax(...[-1.8, 0, 1.8].flatMap(o => [0.6, clear ? 2.4 : 0.8].map(d => H(...at(mid + o, d))))) + 0.14, lid = gd + 2.75;
      const add = (o, ...a) => put(mid + o, ...a);
      if (clear) {
        add(0, 0.2, 2.9, gd - 0.8, 5, 0.8, STONE, MID);
        add(0, 0.2, 3.25, gd - 0.95, 5.5, 0.88, STONE, MID);
        for (const e of [-1, 1]) add(e * 1.98, 1.85, 2.25, gd, 0.4, lid - gd, trim, FAR);
        gable(mid, lid + 0.3, 4.9, 1.45, 0.2, deep, skin, ROOFING, FAR, 0.26);
      }
      add(0, 0.1, deep + 0.05, lid, clear ? 4.5 : 4, 0.32, trim, FAR);
      add(0, 0.26, 0.3218, gd - 0.02, 3.3, lid - gd + 0.02, FRAME, MID); // depth 61.8 mm: glazed doors, the hall lit after dark
      out.push({ x: mx, y: ground, z: mz, yaw, s: [1, 1, 1], col: skin, nx, nz, l, top: top + 0.3, clear, tower, church: parts });
    }
    return out;
  }
  const attach = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3(0, 0, 1), V = new THREE.Vector3(), S = new THREE.Vector3();
    const KEY = 'church-seoul', frames = typeof requestAnimationFrame === 'function', night = () => o.streamer?.relief?.night?.value || 0, fronts = { rev: 0, rects: [] };
    let pool = null, M = null, C = null, all = [], W = [], rev = '', shown = [], lit = 0, px = NaN, pz = NaN, here = '';
    // 옥상 십자가 둘레 상자(모델 치수: 기둥 3.3~9.2m, 가로 팔 6.96~7.44m)
    const sky = crosses.map(c => ({ ...c, bars: [[6.27, 0.52, 5.92], [7.2, 2.84, 0.52]].map(([y, sx, sy], i) => ({ x: c.x, y: c.y + y * c.s, z: c.z, yaw: c.yaw, s: [sx * c.s, sy * c.s, (0.5 + i * 0.02) * c.s], col: WHITE, glow: RED, r: SKY })) }));
    const compose = it => { Q.setFromAxisAngle(UP, it.yaw); Q.multiply(Q2.setFromAxisAngle(AX, (it.roll || 0) + PI)); /* half round: smooth paint (box-surface.js) */ return M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s)).toArray(); };
    const tone = (it, i) => { const k = it.glow ? lit : 0; for (let c = 0; c < 3; c++) C[i * 3 + c] = k ? it.col[c] * (1 - k * (it.glow === RED ? 0.9 : 0)) + it.glow[c] * k : it.col[c]; };
    const show = (x, z) => {
      px = x; pz = z; lit = night(); shown = [];
      for (const c of sky) if (Mabs(c.x - x) < SKY && Mabs(c.z - z) < SKY) shown.push(...c.bars);
      for (const w of W) {
        const dx = x - w.x, dz = z - w.z, d = Mmax(0, Mhypot(dx, dz) - w.l / 2), front = dx * w.nx + dz * w.nz > -0.5;
        for (const it of w.church) if (d < it.r && (front || it.r === FAR)) shown.push(it);
      }
      const n = shown.length;
      if (!n && !pool) return;
      pool ||= boxPool(THREE, o.scene);
      if (!M || M.length < n * 16) { M = new Float32Array(n * 20); C = new Float32Array(n * 4); }
      shown.forEach((it, i) => { M.set(it.m ||= compose(it), i * 16); tone(it, i); });
      pool.set(KEY, M, C, n);
    };
    // 간판이 없는 정면만. 간판 타일이 바뀌면 다시 고름
    const choose = () => {
      const signs = wallSigns(o.streamer), was = W.length;
      W = all.filter(w => !w.top || !signs.hit(w.x, w.z, w.nx, w.nz, w.y, w.top, w.l / 2 - 0.3, fronts.rects));
      const seen = W.filter(w => w.top).map(w => [w.x, w.z, w.y, w.top, w.l / 2, w.nx, w.nz]), k = seen.join(), changed = k !== here || was !== W.length;
      if (k !== here) { here = k; fronts.rects = seen.flat(); fronts.rev++; globalThis.__churchFronts = fronts; }
      rev = signsRev(o.streamer);
      return changed;
    };
    return {
      steps: placeSeoulSteps,
      place(placed, x, z) { all = placed.filter(it => it.church); if (frames) { choose(); show(x, z); } },
      update(p) {
        if (!frames || !p) return;
        if (all.length && rev !== signsRev(o.streamer) && choose()) return show(p.x, p.z);
        if (!(Mhypot(p.x - px, p.z - pz) < 12)) show(p.x, p.z);
        else if (pool && Mabs(night() - lit) > 0.04) { lit = night(); shown.forEach((it, i) => { if (it.glow) tone(it, i); }); pool.set(KEY, M, C, shown.length); }
      },
      dispose() { if (globalThis.__churchFronts === fronts) delete globalThis.__churchFronts; pool?.clear(KEY); pool?.release(); pool = null; },
    };
  };
  return { placeSeoulSteps, attach, crosses };
}
