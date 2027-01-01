// 서울 학교 동(manifest에 있는 청크, 운동장 표 manifest.playgrounds의 운동장 80m 안 k=4 동): 판과 운동장은 civic-props, 벽과 창은 워커 그대로 두고
//   운동장 쪽 벽(6m+)에 교실 세 칸(9.9m)마다 드러난 기둥, 층마다 보와 창턱을 덮는 도장 띠, 학교마다 한 벌의 색(보,기둥 바탕색과 강조색 둘)과 색칠 방식 하나
//   (엇갈린 색 칸, 세로로 이어진 색 칸, 층마다 한 색, 맨 위 띠만), 어두운 밑단, 가장 긴 벽에 현관 동 하나(양쪽 기둥벽, 층마다 막은 유리 띠, 옥상 위로 솟은 이마와 둥근 시계, 차양, 유리문, 디딤판)
//   그 밖의 긴 벽(20m+)은 바탕색 띠와 밑단만. 띠는 유리에 안 걸리는 높이(층의 0.90 ~ 다음 층 0.16, wall.1.1.glsl의 모든 창 종류)
//   현관은 벽 가운데, 앞 4.5m에 건물이나 길이 있으면 9.9m씩 옆으로, 자리가 없으면 생략. 가운데 자리면 civic-props의 현관 판과 네모 시계를 감쌈. 시계는 서울의 지금 시각
//   색,비율,치수,현관 자리 모두 추정(실제 그 학교의 도장이 아님). 충돌체 없음. 그리기: 거리 상자 공용 메시(public/props-ext/box-pool.js), 그리기 호출 +0
// 번들 밖 모듈: school-yards.js(지방 학교)는 서울에서 받지 않으므로 서울에서 늘 도는 public/props/apt-blocks.js가 이 층을 함께 돌림
import { boxPool } from '../props-ext/box-pool.js';
import { clockHour } from './shop-hours.js';
export function make(L) {
  const { THREE, pip, isBldg, rnd } = L;
  const { max: Mmax, min: Mmin, round: Mround, hypot: Mhypot, atan2: Matan2, sin: Msin, cos: Mcos, abs: Mabs, floor: Mfloor, PI } = Math;
  // 서울 학교 동 색(선형, 상자 재질 밝기에 맞춤, 추정): 바탕 [보,기둥], 강조 둘
  const PAINT = [
    [[0.5, 0.46, 0.37], [0.43, 0.24, 0.145], [0.5, 0.38, 0.21]], [[0.5, 0.49, 0.45], [0.14, 0.26, 0.38], [0.3, 0.42, 0.48]],
    [[0.51, 0.48, 0.4], [0.2, 0.31, 0.17], [0.45, 0.45, 0.2]], [[0.48, 0.47, 0.44], [0.31, 0.13, 0.095], [0.24, 0.24, 0.245]],
    [[0.52, 0.47, 0.38], [0.3, 0.16, 0.1], [0.5, 0.36, 0.22]], [[0.5, 0.5, 0.48], [0.13, 0.32, 0.3], [0.5, 0.41, 0.17]],
  ];
  const BASE = [[0.13, 0.125, 0.115], [0.16, 0.135, 0.11]], PANE = [0.07, 0.11, 0.17], ALU = [0.6, 0.61, 0.61], DARK = [0.05, 0.055, 0.06], STONE = [0.34, 0.335, 0.32], FACE = [0.78, 0.78, 0.75];
  // 보이는 거리(m): 띠와 기둥과 현관 몸통, 현관 세부와 시계, 문살
  const FAR = 320, MID = 130, NEAR = 60, MODULE = 9.9;
  function* placeSeoulSteps({ coll: own, bAt, H, rd, tx, tz }, playgrounds) {
    const out = [], yards = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const y of playgrounds?.[(tx + i) + ',' + (tz + j)] || []) yards.push(y);
    if (!yards.length) return out;
    let k = 0;
    for (const b of own) {
      if (++k % 32 === 0) yield;
      if (b.k !== 4 || !isBldg(b) || b.ridge || b.gw || b.open) continue;
      const P = b.pts, n = P.length >> 1, top = b.top;
      let area = 0, cx = 0, cz = 0;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; area += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; cx += P[i * 2] / n; cz += P[i * 2 + 1] / n; }
      let yard = null, near = 80;
      for (const y of yards) { const d = Mhypot(y[0] - cx, y[1] - cz); if (d < near) { near = d; yard = y; } }
      const gc = H(cx, cz), hb = top - gc;
      if (!yard || hb < 9 || hb > 26) continue;
      const sg = area < 0 ? -1 : 1, rows = Mmax(1, Mround((hb - 0.9) / 3.6)), fh = (hb - 0.9) / rows, walls = [];
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, l = Mhypot(dx, dz);
        if (l < 6) continue;
        const nx = sg * dz / l, nz = -sg * dx / l, mx = ax + dx / 2, mz = az + dz / 2, vx = yard[0] - mx, vz = yard[1] - mz, d = vx * nx + vz * nz;
        const front = d > 8 && d < 75 && Mabs(vx * nz - vz * nx) < l / 2 + (l < 20 ? 30 : 15);
        if (front || l >= 20) walls.push({ l, nx, nz, mx, mz, ux: nz, uz: -nx, yaw: Matan2(nx, nz), front: front ? l : 0 });
      }
      const front = walls.reduce((a, w) => w.front > (a?.front || 0) ? w : a, null);
      if (!front) continue;
      const key = s => rnd(Mround(yard[0]) + s * 37, Mround(yard[1]) - s * 53);
      const [plain, main, second] = PAINT[Mfloor(key(0) * PAINT.length) % PAINT.length], way = Mfloor(key(1) * 4) % 4, base = BASE[key(2) < 0.5 ? 0 : 1];
      for (const w of walls) {
        const parts = [], { l, nx, nz, mx, mz, ux, uz, yaw } = w;
        const at = (o, d) => [mx + ux * o + nx * d, mz + uz * o + nz * d];
        // 벽면 d0~d1을 채우는 상자, o = 벽 가운데에서 옆으로, y = 밑
        const put = (o, d0, d1, y, sx, sy, col, r, e) => { const [x, z] = at(o, (d0 + d1) / 2); parts.push({ x, y: y + sy / 2, z, yaw, s: [sx, sy, d1 - d0], col, r, nx, nz, ...e }); };
        const ground = Mmin(...[-0.48, 0, 0.48].map(t => H(...at(l * t, 0.3)))), foot = gc + 0.16 * fh, yb = r => r === rows ? gc + (rows - 0.1) * fh : gc + (r - 0.1) * fh, hbAt = r => r === rows ? top - 0.14 - yb(r) : 0.26 * fh;
        if (foot - ground > 0.1) put(0, -0.05, 0.09, ground - 0.5, l - 0.04, foot - ground + 0.5, base, FAR);
        if (!w.front) {
          for (let r = 1; r <= rows; r++) put(0, -0.05, 0.07, yb(r), l - 0.04, hbAt(r), plain, FAR);
          out.push({ x: mx, y: ground, z: mz, yaw, s: [1, 1, 1], col: plain, nx, nz, front: 0, l, school: parts });
          continue;
        }
        // 현관 자리: 가운데부터 한 칸씩 옆으로
        let door = null;
        for (const m of w !== front || l < 24 ? [] : [0, 1, -1, 2, -2, 3, -3]) {
          const o = m * MODULE;
          if (Mabs(o) + 4.4 > l / 2) continue;
          if ([-3.7, -1.8, 0, 1.8, 3.7].some(e => [0.7, 2.4, 4.5].some(d => { const [x, z] = at(o + e, d); return rd(x, z, 0.2, 7) || bAt(x, z).some(q => isBldg(q) && pip(x, z, q.pts)); }))) continue;
          door = o; break;
        }
        // 교실 칸: 기둥은 칸 경계, 띠는 같은 색끼리 이어 한 상자
        const cells = Mmax(1, Mround(l / MODULE)), cw = (l - 0.04) / cells, shift = Mfloor(key(3) * 4);
        const tone = (c, r) => way === 0 ? (c + r + shift) % 4 === 0 ? main : (c + r + shift) % 4 === 2 ? second : plain
          : way === 1 ? (c + shift) % 3 === 1 ? main : (c + shift) % 3 === 2 && r === rows ? second : plain
          : way === 2 ? r === rows ? main : r % 2 ? plain : second : r === rows ? main : plain;
        for (let r = 1; r <= rows; r++) for (let c = 0, e; c < cells; c = e) {
          const col = tone(c, r);
          for (e = c + 1; e < cells && tone(e, r) === col;) e++;
          put(-l / 2 + 0.02 + cw * (c + e) / 2, -0.05, 0.09, yb(r), cw * (e - c), hbAt(r), col, FAR);
        }
        for (let c = 0; c <= cells; c++) {
          const o = c === 0 ? -l / 2 + 0.22 : c === cells ? l / 2 - 0.22 : -l / 2 + 0.02 + cw * c;
          if (door !== null && Mabs(o - door) < 3.6) continue;
          put(o, -0.05, 0.34, ground - 0.5, 0.42, top - 0.14 - ground + 0.5, way === 1 && (c + shift) % 3 !== 0 ? main : plain, FAR);
        }
        if (door !== null) {
          const gd = Mmax(...[-1.8, 0, 1.8].flatMap(o => [0.8, 2.6].map(d => H(...at(door + o, d))))) + 0.16, lid = Mmax(gc + fh, H(...at(door, 1.5)) + 2.6, gd + 2.5), up = top + 1.1, head = top - 2.1;
          const add = (o, ...a) => put(door + o, ...a);
          for (const e of [-1, 1]) {
            add(e * 2.78, -0.1, 0.95, ground - 0.5, 1.1, up - ground + 0.5, main, FAR);
            add(e * 3.05, 2.75, 3.1, H(...at(door + e * 3.05, 2.9)) - 0.4, 0.35, lid - H(...at(door + e * 3.05, 2.9)) + 0.4, plain, MID);
            add(e * 0.74, 0.5, 0.58, lid + 0.35, 0.07, head - lid - 0.35, ALU, MID);
          }
          add(0, -0.1, 0.8, head, 4.46, up - head, plain, FAR);
          add(0, -0.1127, 0.5, ground - 0.5, 4.46, head - ground + 0.5, PANE, FAR); // depth 61.27 cm: glass (box-surface.js)
          add(0, 0, 3.28, lid - 0.06, 7.3, 0.44, plain, FAR);
          add(0, 0, 3.34, lid + 0.38, 7.42, 0.1, DARK, MID);
          let low = lid + 0.48;
          for (let r = 1; r <= rows; r++) { // 층 띠: 창 줄 사이를 막은 판
            const y0 = Mmax(low, yb(r) - 0.1 * fh), y1 = Mmin(head, yb(r) + 0.42 * fh);
            if (y1 - y0 > 0.25) { add(0, 0.4, 0.66, y0, 4.46, y1 - y0, r % 2 ? second : plain, FAR); low = y1; }
          }
          // 유리문과 고정창, 디딤판
          add(0, 0.56, 0.6213, gd, 4.46, lid - 0.06 - gd, ALU, MID); // depth 61.3 mm: glazed doors with side lights
          add(0, 0.5, 3.4, gd - 0.75, 6.6, 0.75, STONE, MID);
          add(0, 0.5, 3.75, gd - 0.9, 7.2, 0.74, STONE, MID);
          // 둥근 시계: 폭이 좁은 상자 여섯 개를 30도씩 돌리면 십이각형
          const yc = head + 1.6;
          for (const [R, d, col] of [[0.86, 0.86, DARK], [0.76, 0.89, FACE]]) for (let i = 0; i < 6; i++) add(0, 0.75, d, yc - R * Msin(PI / 12), 2 * R * Mcos(PI / 12), 2 * R * Msin(PI / 12), col, MID, { roll: i * PI / 6 });
          for (const [i, a, c] of [[0, 0.42, 0.075], [1, 0.62, 0.05]]) add(0, 0.8, 0.915 + i * 0.01, yc - a / 2, c, a, DARK, MID, { hand: i + 1 });
        }
        out.push({ x: mx, y: ground, z: mz, yaw, s: [1, 1, 1], col: plain, nx, nz, front: 1, door, l, school: parts });
      }
    }
    return out;
  }
  // o: createStreetProps 옵션. steps = 청크 배치, place = 재배치된 항목, update = 걸음과 분침
  const attach = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3();
    // 서울 동은 거리 상자 공용 메시로: 거리와 앞면에 맞는 상자만. 시계 바늘은 분마다 다시 놓음
    const KEY = 'school-seoul', AX = new THREE.Vector3(0, 0, 1), Q2 = new THREE.Quaternion(), frames = typeof requestAnimationFrame === 'function';
    let pool = null, SM = null, SC = null, SW = [], px = 0, pz = 0, minute = -1;
    const now = () => { const h = clockHour(); return h === null ? 10 * 60 + 10 : Mfloor(h * 60) % 1440; };
    const compose = it => {
      const roll = it.hand === 1 ? -minute / 360 * PI : it.hand ? -minute / 30 * PI : it.roll || 0, c = it.hand ? it.s[1] * 0.42 : 0;
      Q.setFromAxisAngle(UP, it.yaw).multiply(Q2.setFromAxisAngle(AX, roll + PI)); // half round: smooth paint (box-surface.js)
      V.set(it.x - it.nz * Msin(roll) * c, it.y + Mcos(roll) * c, it.z + it.nx * Msin(roll) * c);
      return M4.compose(V, Q, S.set(...it.s)).toArray();
    };
    const show = (x, z) => {
      px = x; pz = z; minute = now();
      const shown = [];
      for (const w of SW) {
        const dx = x - w.x, dz = z - w.z, d = Mmax(0, Mhypot(dx, dz) - w.l / 2);
        if (dx * w.nx + dz * w.nz > -0.5) for (const it of w.school) if (d < it.r) shown.push(it);
      }
      const n = shown.length;
      if (!n && !pool) return;
      pool ||= boxPool(THREE, o.scene);
      if (!SM || SM.length < n * 16) { SM = new Float32Array(n * 20); SC = new Float32Array(n * 4); }
      shown.forEach((it, i) => { SM.set(it.hand ? compose(it) : it.m ||= compose(it), i * 16); SC.set(it.col, i * 3); });
      pool.set(KEY, SM, SC, n);
    };
    return {
      steps: ctx => placeSeoulSteps(ctx, o.manifest?.playgrounds),
      place(placed, x, z) { SW = placed.filter(it => it.school); if (frames && (SW.length || pool)) show(x, z); },
      update(p) { if (pool && SW.length && p && (Mhypot(p.x - px, p.z - pz) > 12 || now() !== minute)) show(p.x, p.z); },
      dispose() { pool?.clear(KEY); pool?.release(); pool = null; },
    };
  };
  return { placeSeoulSteps, attach };
}
