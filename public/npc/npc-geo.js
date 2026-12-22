// 시민 지오메트리 손질 (번들 밖, src/npc/index.js가 준비 때 한 번 불러옴. 실패하면 눈 없이 아키타입별 메시로 그린다)
//   eyes(g): 머리 표면에 붙는 눈, 눈꺼풀 선, 눈썹, 입, merge(gs): 아키타입 지오메트리를 하나로 합치고 정점마다 아키타입 번호 aKd
const { abs } = Math, AT = ['position', 'normal', 'color', 'uv'];
export function create(THREE) {
  // 모든 시민 아키타입(머리 본 5) 얼굴에 눈을 붙인다 (추가 드로우 콜 0, GLB 해시 불변).
  // 2026-12-11: 예전 눈은 얼굴 가운데 가장 앞쪽 z에 떠 있는 마름모라, 볼이 뒤로 휘는 자리에서 얼굴 밖으로 튀어나와 보였다.
  // 이제 머리 삼각형에 앞쪽에서 광선을 쏴 얼굴 표면 높이를 구하고, 동그란 눈(가장자리 정점마다 표면을 따라감), 작은 흰 반짝임,
  // 피부색에서 살짝 분홍으로 섞은 볼터치를 데칼처럼 표면 바로 위에 붙인다.
  const eyes = g => {
    const at = g?.attributes;
    if (!at?.position || !at.normal || !at.color || !at.uv || !g.index) return g;
    const pos = at.position.array, uv = at.uv.array, col = at.color.array, idx = g.index.array, nv0 = at.position.count;
    const isH = i => (Math.round(uv[i * 2]) >> 8) === 5;
    let y0 = 9, y1 = -9, xS = 0, xN = 0;
    for (let i = 0; i < nv0; i++) if (isH(i)) { const y = pos[i * 3 + 1]; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (!(y1 > y0 + .08)) return g;
    const h = y1 - y0, eyeY = y0 + h * .45, dx = h * .14;
    const tris = [];
    for (let t = 0; t < idx.length; t += 3) { const A = idx[t], B = idx[t + 1], C = idx[t + 2]; if (isH(A) && isH(B) && isH(C)) tris.push(A, B, C); }
    for (let i = 0; i < nv0; i++) if (isH(i) && abs(pos[i * 3 + 1] - eyeY) < h * .2) { xS += pos[i * 3]; xN++; }
    const cx = xN ? xS / xN : 0;
    // 앞(+z)에서 본 (x, y) 자리의 머리 표면 z와 그 자리 피부색 (없으면 NaN)
    // xy box of each head triangle, widened by 1e-3 of its span: a point the barycentric test below accepts (u, v, w >= -1e-4) lies within
    // 2e-4 of the span past the box, so skipping the others gives the same answer with far fewer tests (setup was 190 ms on a slow PC)
    const tb = new Float64Array(tris.length / 3 * 4);
    for (let t = 0, o = 0; t < tris.length; t += 3, o += 4) {
      const a = tris[t] * 3, b = tris[t + 1] * 3, d = tris[t + 2] * 3;
      const x0 = Math.min(pos[a], pos[b], pos[d]), x1 = Math.max(pos[a], pos[b], pos[d]), y0 = Math.min(pos[a + 1], pos[b + 1], pos[d + 1]), y1 = Math.max(pos[a + 1], pos[b + 1], pos[d + 1]);
      const mx = (x1 - x0) * 1e-3 + 1e-9, my = (y1 - y0) * 1e-3 + 1e-9;
      tb[o] = x0 - mx; tb[o + 1] = x1 + mx; tb[o + 2] = y0 - my; tb[o + 3] = y1 + my;
    }
    // 24 x 24 grid over those boxes; each cell lists its triangles in index order, so the scan order (and the first of equal z) is unchanged
    let gx0 = Infinity, gx1 = -Infinity, gy0 = Infinity, gy1 = -Infinity;
    for (let o = 0; o < tb.length; o += 4) { if (tb[o] < gx0) gx0 = tb[o]; if (tb[o + 1] > gx1) gx1 = tb[o + 1]; if (tb[o + 2] < gy0) gy0 = tb[o + 2]; if (tb[o + 3] > gy1) gy1 = tb[o + 3]; }
    const GN = 24, gsx = GN / ((gx1 - gx0) || 1), gsy = GN / ((gy1 - gy0) || 1), gc = v => v < 0 ? 0 : v >= GN ? GN - 1 : v | 0, cells = Array.from({ length: GN * GN }, () => []);
    for (let t = 0, o = 0; t < tris.length; t += 3, o += 4) {
      const i0 = gc((tb[o] - gx0) * gsx), i1 = gc((tb[o + 1] - gx0) * gsx), j0 = gc((tb[o + 2] - gy0) * gsy), j1 = gc((tb[o + 3] - gy0) * gsy);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) cells[j * GN + i].push(t);
    }
    const surf = (x, y) => {
      let best = -9, c = null;
      if (!(x >= gx0 && x <= gx1 && y >= gy0 && y <= gy1)) return null;
      const cl = cells[gc((y - gy0) * gsy) * GN + gc((x - gx0) * gsx)];
      for (let q = 0; q < cl.length; q++) {
        const t = cl[q], o = t / 3 * 4;
        if (x < tb[o] || x > tb[o + 1] || y < tb[o + 2] || y > tb[o + 3]) continue;
        const a = tris[t] * 3, b = tris[t + 1] * 3, d = tris[t + 2] * 3;
        const ax = pos[a], ay = pos[a + 1], bx = pos[b], by = pos[b + 1], qx = pos[d], qy = pos[d + 1];
        const den = (by - qy) * (ax - qx) + (qx - bx) * (ay - qy); if (abs(den) < 1e-9) continue;
        const u = ((by - qy) * (x - qx) + (qx - bx) * (y - qy)) / den, v = ((qy - ay) * (x - qx) + (ax - qx) * (y - qy)) / den, w = 1 - u - v;
        if (u < -1e-4 || v < -1e-4 || w < -1e-4) continue;
        const z = u * pos[a + 2] + v * pos[b + 2] + w * pos[d + 2];
        if (z > best) { best = z; c = [0, 1, 2].map(k => u * col[a + k] + v * col[b + k] + w * col[d + k]); }
      }
      return best > -9 ? [best, c] : null;
    };
    const P = [], N = [], Cc = [], U = [], I = [], K = []; let kc = 0;
    // 표면을 따르는 타원 데칼: 가운데 1 + 가장자리 n 정점, 법선은 앞쪽
    // lid: 눈(검은 눈동자,반짝임) 정점은 uv.y에 10 + 눈 높이를 적어 둔다. 셰이더(blink)가 이 높이로 눈을 위아래로 눌러 깜빡인다(uv.y는 본 가중치라 1을 넘으면 1로 잘린다)
    const disk = (x, y, rx, ry, n, rgb, lift, lid) => {
      const c0 = surf(x, y); if (!c0) return 0;
      const base = nv0 + P.length / 3, col0 = typeof rgb === 'function' ? rgb(c0[1]) : rgb, wy = lid ? 10 + eyeY : 1;
      const put = (px, py, pz) => { P.push(px, py, pz); N.push(0, 0, 1); Cc.push(...col0); U.push(5 * 256 + 5, wy); K.push(kc); };
      put(x, y, c0[0] + lift * 1.6);
      for (let k = 0; k < n; k++) {
        const t = k / n * Math.PI * 2, px = x + Math.cos(t) * rx, py = y + Math.sin(t) * ry, s = surf(px, py);
        put(px, py, (s ? s[0] : c0[0]) + lift);
      }
      for (let k = 0; k < n; k++) I.push(base, base + 1 + k, base + 1 + (k + 1) % n);
      return 1;
    };
    // 가까운 사람의 얼굴 그림(avatar/face.js)과 같은 자리, 같은 인상: 아몬드 모양 흰자, 짙은 갈색 눈동자, 윗눈꺼풀 선, 머리색 눈썹.
    // 재질이 어두운 색을 밝히므로 눈동자는 거의 검은 갈색으로 적는다
    const ink = [.012, .0045, .002], lash = [.006, .003, .002], white = [.6, .54, .5];
    // 표면을 따르는 띠: 점마다 [x, 아래 y, 위 y]
    const band = (pts, rgb, lift, lid) => {
      const S = pts.map(([x, a, b]) => [surf(x, a), surf(x, b)]); if (S.some(q => !q[0] || !q[1])) return 0;
      const base = nv0 + P.length / 3;
      pts.forEach(([x, a, b], i) => { for (const [y, sf] of [[a, S[i][0]], [b, S[i][1]]]) { P.push(x, y, sf[0] + lift); N.push(0, 0, 1); Cc.push(...rgb); U.push(5 * 256 + 5, lid ? 10 + eyeY : 1); K.push(kc); } });
      for (let i = 1; i < pts.length; i++) { const q = base + i * 2; if (pts[1][0] > pts[0][0]) I.push(q - 2, q, q + 1, q - 2, q + 1, q - 1); else I.push(q - 2, q + 1, q, q - 2, q - 1, q + 1); }
      return 1;
    };
    let ok = 0;
    for (const e of [-1, 1]) {
      const ex = cx + e * dx, w = h * .058, up = h * .031, lo = h * .021;
      ok += band([[-1, 0, .1], [-.45, -.8, .85], [.35, -.95, 1], [1, .05, .2]].map(([k, a, b]) => [ex + e * k * w, eyeY + a * lo, eyeY + b * up]), white, .002, 1);
      disk(ex, eyeY + h * .003, h * .031, h * .029, 8, ink, .003, 1);
      band([[-1, 0, .16], [-.4, .72, 1.12], [.4, .8, 1.35], [1.12, .1, .6]].map(([k, a, b]) => [ex + e * k * w, eyeY + a * up, eyeY + b * up]), lash, .0042, 1);
      kc = 2; band([[-.9, 2.35, 2.95], [.25, 2.75, 3.3], [1.1, 2.5, 2.65]].map(([k, a, b]) => [ex + e * k * w, eyeY + a * up, eyeY + b * up]), [.05, .035, .025], .003); kc = 0;
    }
    if (ok < 2) return g;
    // 안경테(분류 7): 눈마다 고리 하나 + 콧등 다리. 안경 쓴 사람만 보이고(셰이더가 aLk.z 부호로 고른다), 아니면 머리 속으로 넣는다
    const ring = (x, y, ri, ro, n) => {
      const base = nv0 + P.length / 3; let okR = 1;
      for (let k = 0; k < n && okR; k++) for (const r of [ri, ro]) {
        const t = k / n * Math.PI * 2, px = x + Math.cos(t) * r, py = y + Math.sin(t) * r * .92, sf = surf(px, py) || surf(x, y);
        if (!sf) { okR = 0; break; }
        P.push(px, py, sf[0] + .006); N.push(0, 0, 1); Cc.push(.035, .03, .03); U.push(5 * 256 + 5, 1); K.push(7);
      }
      if (!okR) return 0;
      for (let k = 0; k < n; k++) { const a = base + k * 2, b = base + ((k + 1) % n) * 2; I.push(a, a + 1, b, b, a + 1, b + 1); } /* 앞(+z)에서 반시계: 한쪽 면 재질이라 뒤집히면 안 보인다 */
      return 1;
    };
    const gl0 = P.length, gR = h * .088, gr = h * .07;
    let gOk = ring(cx - dx, eyeY + h * .005, gr, gR, 14) && ring(cx + dx, eyeY + h * .005, gr, gR, 14);
    if (gOk) {
      const bx = dx - gR, by = eyeY + h * .03, bt = h * .011, base = nv0 + P.length / 3;
      for (const [x, y] of [[cx - bx, by - bt], [cx + bx, by - bt], [cx + bx, by + bt], [cx - bx, by + bt]]) { const sf = surf(x, y) || surf(cx, eyeY); if (!sf) { gOk = 0; break; } P.push(x, y, sf[0] + .006); N.push(0, 0, 1); Cc.push(.035, .03, .03); U.push(5 * 256 + 5, 1); K.push(7); }
      if (gOk) I.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    if (!gOk) { const keep = gl0 / 3; P.length = keep * 3; N.length = keep * 3; Cc.length = keep * 3; U.length = keep * 2; K.length = keep; while (I.length && I[I.length - 1] >= nv0 + keep) I.length -= 3; }
    // 입: 얼굴 표면을 따라가는 가로 띠(7칸 x 2줄). uv.y = 20 + 칸 번호(0~6)로 표시하고, 셰이더(blink)가 기분에 따라 입꼬리를 올리거나 내린다
    const mY = y0 + h * .245, mW = h * .062, mT = h * .013, lip = [.3, .095, .075], mb = nv0 + P.length / 3, MC = 7;
    let mOk = 1;
    for (let r = 0; r < 2; r++) for (let k = 0; k < MC; k++) {
      const x = cx + (k / (MC - 1) * 2 - 1) * mW, y = mY + (r ? mT : -mT) * (1 - .4 * Math.abs(k / (MC - 1) * 2 - 1)), sf = surf(x, y);
      if (!sf) { mOk = 0; break; }
      P.push(x, y, sf[0] + .002); N.push(0, 0, 1); Cc.push(...lip); U.push(5 * 256 + 5, 20 + k); K.push(0);
    }
    if (mOk) for (let k = 0; k < MC - 1; k++) I.push(mb + k, mb + k + 1, mb + MC + k + 1, mb + k, mb + MC + k + 1, mb + MC + k);
    else { const keep = mb - nv0; P.length = keep * 3; N.length = keep * 3; Cc.length = keep * 3; U.length = keep * 2; K.length = keep; }
    // 마스크(분류 8): 눈 아래부터 턱 위까지 얼굴 표면을 따르는 흰 패치(13 x 8 격자, 표면 위 7.5 mm: 성기면 코와 볼이 격자 사이로 비쳐 얼룩졌다). 쓴 사람만 보이고(셰이더 walk-style uMsk), 아니면 머리 속으로 넣는다.
    // 머리 본(5)에만 붙어 고개를 돌려도 얼굴에서 뜨지 않는다 (예전 npc-places 마스크는 따로 놓아 떴다)
    const kb = nv0 + P.length / 3, KX = 13, KY = 8, mx0 = dx + h * .085, yB = eyeY - h * .085; let kOk = 0, yA = eyeY - h * .34;
    // 긴 머리로 머리 높이를 넓게 잡은 여자 원형은 턱이 더 위에 있다: 아래 끝 가운데가 얼굴에 닿을 때까지 올린다 (입보다 아래까지만)
    for (let q = 0; q < 8 && !surf(cx, yA - h * .021); q++) yA += h * .02;
    kOk = !!surf(cx, yA - h * .021) && yA < eyeY - h * .22;
    for (let r = 0; r < KY && kOk; r++) for (let k = 0; k < KX; k++) {
      const u = k / (KX - 1) * 2 - 1, v = r / (KY - 1), x = cx + u * mx0, y = yA + (yB - yA) * v - (1 - u * u) * h * .02 * (v > .99 ? 0 : 1) + (v > .99 ? -Math.abs(u) * h * .04 : 0), sf0 = surf(x, y);
      let sf = sf0, xs = x; for (let q = 0; q < 6 && !sf; q++) { xs = cx + (xs - cx) * .85; sf = surf(xs, y); } // 얼굴 가장자리 밖이면 가운데 쪽으로 당긴다
      if (!sf) { kOk = 0; break; }
      P.push(xs, y, sf[0] + .0075); N.push(0, 0, 1); Cc.push(.93, .94, .95); U.push(5 * 256 + 5, 1.001); K.push(8); // uv.y 1.001: 머리 본 하나, 머리 중심(pivot) 계산에서는 빠진다
    }
    if (kOk) { for (let r = 0; r < KY - 1; r++) for (let k = 0; k < KX - 1; k++) { const a = kb + r * KX + k; I.push(a, a + 1, a + KX + 1, a, a + KX + 1, a + KX); } }
    else { const keep = kb - nv0; P.length = keep * 3; N.length = keep * 3; Cc.length = keep * 3; U.length = keep * 2; K.length = keep; }
    // 휴대폰(분류 9): 왼손(손목 본 9, 모델 +x 쪽) 손바닥 안쪽 면에 쥔 7 x 14.5 x 1 cm 상자. 통화와 화면 보기 걸음(walk-style call, screen)일 때만 보이고
    // 아니면 몸속으로 넣는다. 근거리 아바타는 같은 크기의 휴대폰 메시를 손에 붙인다(avatar-motion makePhone)
    {
      let n = 0, x0 = 9, z0 = 9, z1 = -9, yc = 0;
      for (let i = 0; i < nv0; i++) { const b = Math.round(uv[i * 2]); if (b >> 8 === 9 && uv[i * 2 + 1] > .9) { n++; const x = pos[i * 3]; if (x < x0) x0 = x; const z = pos[i * 3 + 2]; if (z < z0) z0 = z; if (z > z1) z1 = z; yc += pos[i * 3 + 1]; } }
      if (n > 8 && x0 > 0) {
        yc /= n;
        const xa = x0 - .007, xb = x0 + .003, ya = yc + .025, yb = ya - .145, zm = (z0 + z1) / 2, za = zm - .035, zb = zm + .035;
        const back = [.05, .052, .058], scr = [.1, .13, .17];
        // 여섯 면, 면마다 정점 4개(각진 법선). 안쪽 면(-x)이 화면
        const F = [[[-1, 0, 0], xa, scr], [[1, 0, 0], xb, back]];
        const quad = (pts, nr, c) => { const b = nv0 + P.length / 3; for (const p of pts) { P.push(...p); N.push(...nr); Cc.push(...c); U.push(9 * 256 + 9, 1); K.push(9); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
        for (const [nr, x, c] of F) quad(nr[0] < 0 ? [[x, ya, za], [x, yb, za], [x, yb, zb], [x, ya, zb]] : [[x, ya, za], [x, ya, zb], [x, yb, zb], [x, yb, za]], nr, c);
        quad([[xa, ya, za], [xa, ya, zb], [xb, ya, zb], [xb, ya, za]], [0, 1, 0], back);
        quad([[xa, yb, za], [xb, yb, za], [xb, yb, zb], [xa, yb, zb]], [0, -1, 0], back);
        quad([[xa, ya, zb], [xa, yb, zb], [xb, yb, zb], [xb, ya, zb]], [0, 0, 1], back);
        quad([[xa, ya, za], [xb, ya, za], [xb, yb, za], [xa, yb, za]], [0, 0, -1], back);
      }
    }
    const catF = (a, b) => { const o = new Float32Array(a.length + b.length); o.set(a); o.set(b, a.length); return o; };
    const g2 = new THREE.BufferGeometry();
    g2.setAttribute('position', new THREE.BufferAttribute(catF(pos, P), 3));
    g2.setAttribute('normal', new THREE.BufferAttribute(catF(at.normal.array, N), 3));
    g2.setAttribute('color', new THREE.BufferAttribute(catF(col, Cc), 3));
    g2.setAttribute('uv', new THREE.BufferAttribute(catF(uv, U), 2));
    const nI = new Uint32Array(idx.length + I.length); nI.set(idx); nI.set(I, idx.length); g2.setIndex(new THREE.BufferAttribute(nI, 1));
    g2.setAttribute('aCls', new THREE.BufferAttribute(catF(classify(col, uv, nv0), K), 1));
    g.dispose();
    return g2;
  };
  // 겉모습 분류(플레이어 아바타와 같은 외형 규칙 public/avatar/look.js를 인스턴스마다 칠하려고): 1 피부, 2 머리카락, 3 윗옷, 4 아래옷,
  // 6 볼터치(피부색에서 만든다), 7 안경테, 0 그대로(신발, 가방, 셔츠 깃, 넥타이 등). 아키타입 GLB는 정점 색이 재질마다 한 가지라
  // 본과 색으로 나눈다: 피부는 살구색 비율, 머리카락은 머리 본(5)에서 가장 많은 피부 아닌 색, 윗옷은 몸통과 팔 본, 아래옷은 다리 본에서 가장 많은 색.
  // 정장도 재킷과 바지의 원본 색을 분리한다. 구형 파일에서 두 색이 같으면 한 벌로 보인다.
  const classify = (col, uv, n) => {
    const out = new Float32Array(n), key = i => (Math.round(col[i * 3] * 255) << 16) | (Math.round(col[i * 3 + 1] * 255) << 8) | Math.round(col[i * 3 + 2] * 255);
    const bone = i => Math.min(19, Math.round(uv[i * 2]) >> 8);
    // 피부는 손(손목 본 9, 13)에서 가장 많은 살구빛 색과 정확히 같은 색만(살색 비슷한 갈색 재킷을 맨살로 칠하던 문제)
    const tone = i => { const r = col[i * 3], g = col[i * 3 + 1], b = col[i * 3 + 2]; return r > .45 && r > g && g > b && g / r > .5 && g / r < .8 && b / r > .25; };
    const sm = new Map(); for (let i = 0; i < n; i++) { const b = bone(i); if ((b === 9 || b === 13) && uv[i * 2 + 1] < 5 && tone(i)) { const k = key(i); sm.set(k, (sm.get(k) || 0) + 1); } }
    let sK = -1, sN = 0; for (const [k, c] of sm) if (c > sN) { sN = c; sK = k; }
    const skin = i => key(i) === sK;
    const TOPB = new Set([0, 1, 2, 3, 6, 7, 8, 10, 11, 12]), BOTB = new Set([14, 15, 17, 18]);
    const cnt = f => { const m = new Map(); for (let i = 0; i < n; i++) if (uv[i * 2 + 1] < 5 && !skin(i) && f(bone(i))) { const k = key(i); m.set(k, (m.get(k) || 0) + 1); } return m; };
    const most = f => { let b = -1, bn = 0; for (const [k, c] of cnt(f)) if (c > bn) { bn = c; b = k; } return b; };
    // 머리카락은 머리 본에서 정점 40개 넘는 색 모두(어르신 쪽머리처럼 두 가지 회색으로 된 머리가 반만 칠해지던 문제). 눈썹, 눈 같은 작은 조각은 그대로
    const hS = new Set([...cnt(b => b === 5)].filter(e => e[1] > 40).map(e => e[0]));
    const tK = most(b => TOPB.has(b)), bK = most(b => BOTB.has(b));
    for (let i = 0; i < n; i++) {
      if (uv[i * 2 + 1] >= 5) continue;
      const b = bone(i), k = key(i);
      out[i] = skin(i) ? 1 : (hS.has(k) && (b === 5 || b === 4)) ? 2 : k === tK ? 3 : k === bK ? 4 : 0;
    }
    return out;
  };
  const merge = gs => {
    const G = new THREE.BufferGeometry(), cat = (arrs, C = Float32Array) => { const o = new C(arrs.reduce((n, x) => n + x.length, 0)); let q = 0; for (const x of arrs) o.set(x, q), q += x.length; return o; };
    const A = AT.map(() => []), kd = [], I = [];
    let nv = 0;
    gs.forEach((g, idx) => {
      if (!g) return;
      const n = g.attributes.position.count;
      AT.forEach((k, j) => A[j].push(g.attributes[k].array));
      kd.push(new Float32Array(n).fill(idx));
      if (g.index) I.push(Uint32Array.from(g.index.array, v => v + nv));
      nv += n;
    });
    AT.forEach((k, j) => G.setAttribute(k, new THREE.BufferAttribute(cat(A[j]), gs.find(g => g).attributes[k].itemSize)));
    if (gs.every(g => !g || g.attributes.aCls)) G.setAttribute('aCls', new THREE.BufferAttribute(cat(gs.filter(Boolean).map(g => g.attributes.aCls.array)), 1));
    G.setAttribute('aKd', new THREE.BufferAttribute(cat(kd), 1));
    if (I.length) G.setIndex(new THREE.BufferAttribute(cat(I, Uint32Array), 1));
    return G;
  };
  // 표정: aAnim.z 소수부 f(0~.38)가 기분. f<.19 웃음(입꼬리 올림), f>=.19 입꼬리 처짐, 0 무표정
  // 눈 깜빡임: 사람은 2~6초마다 0.1~0.15초 동안 깜빡이고, 가끔 두 번 연달아 깜빡인다. 인스턴스마다 주기와 위상을 달리한다.
  // 본 변환 전에 눈 정점의 y를 눈 높이 쪽으로 누르고(감음), 반짝임은 감긴 눈에 묻힌다. uT 초 단위 시간 uniform
  const blink = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('vec4 _p4=vec4(transformed,1.);',
      'if(uv.y>15.){float _mx=(uv.y-23.)/3.,_mf=aAnim.z-floor(aAnim.z+.5),_mm=_mf<.19?_mf/.19:-(_mf-.19)/.19;transformed.y+=_mm*.0075*(_mx*_mx-.35);}\nelse if(uv.y>5.){float _ey=uv.y-10.,_sd=fract(sin(float(gl_InstanceID)*12.9898+aAnim.z*7.13)*43758.5453),_pr=2.6+_sd*3.4,_t=uT/_pr+_sd,_ph=fract(_t)*_pr,'
      + '_dbl=step(.72,fract(floor(_t)*.618+_sd)),_c=max(1.-smoothstep(.0,.075,abs(_ph-.08)),_dbl*(1.-smoothstep(.0,.06,abs(_ph-.32))));'
      + 'transformed.y=_ey+(transformed.y-_ey)*mix(1.,.08,_c);}\nvec4 _p4=vec4(transformed,1.);');
  };
  // 고개 돌리기: 인스턴스 aAnim.x의 정수부(1 + (각도 + 1.2) * 100, 0이면 정면)를 머리(본 5) 정점과 법선에 세로축 회전으로 준다.
  // 회전축은 아키타입마다 머리 중심(uHP[aAnim.z], 바인드 공간 x,z). 목 정점은 머리 본 가중치만큼만 돌아 부드럽게 이어진다
  const look = sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform vec3 uHP[16];')
      .replace('objectNormal=normalize(vec3(dot(_r0.xyz', 'float _hq=floor(aAnim.x),_ha=_hq>.5?(_hq-1.)*.01-1.2:0.;_ha*=(_b0==5?_w0:0.)+(_b1==5&&_b1!=_b0?1.-_w0:0.);'
        + 'float _hc=cos(_ha),_hs=sin(_ha);vec3 _h3=uHP[int(aAnim.z+.5)];vec2 _hp=_h3.xy;objectNormal.xz=vec2(objectNormal.x*_hc+objectNormal.z*_hs,-objectNormal.x*_hs+objectNormal.z*_hc);\n'
        + 'objectNormal=normalize(vec3(dot(_r0.xyz')
      // 눈동자: 고개를 돌리면 눈이 먼저 그쪽 끝으로 가고(눈이 머리를 이끄는 시선), 가만히 있을 때는 1~3초마다 2 mm 안쪽으로 작게 옮겨 다닌다(미세 도약 안구 운동)
      .replace('transformed.y=_ey+(transformed.y-_ey)*mix(1.,.08,_c);}', 'transformed.y=_ey+(transformed.y-_ey)*mix(1.,.08,_c);transformed.x+=_ha!=0.?sign(_ha)*.0045:(fract(sin(floor(uT/(1.3+_sd*1.7))*7.13+_sd*31.)*4375.)-.5)*.004;}')
      .replace('vec4 _p4=vec4(transformed,1.);', 'if(_ha!=0.){vec2 _hd=transformed.xz-_hp;transformed.xz=_hp+vec2(_hd.x*_hc+_hd.y*_hs,-_hd.x*_hs+_hd.y*_hc);}\nvec4 _p4=vec4(transformed,1.);')
      // 자세: aAnim.y 소수부(0~.38)가 자세 q. q<.5 꼿꼿(가슴 펴고 살짝 뒤로), q>=.5 숙임(허리 앞으로, 고개는 더). 스키닝 뒤 허리 높이(uHP.z) 축으로 돌려 팔다리가 찌그러지지 않는다
      .replace(',dot(_r2.xyz,objectNormal)));', ',dot(_r2.xyz,objectNormal)));\nfloat _pq=(aAnim.y-floor(aAnim.y+.5))/.38,_pl=_pq<.5?-_pq*.14:(_pq-.5)*.44;'
        + 'float _q0=_b0==1?.5:_b0==2||_b0==3?1.:_b0==4||_b0==5?1.25:_b0>=6&&_b0<=13?1.:0.,_q1=_b1==1?.5:_b1==2||_b1==3?1.:_b1==4||_b1==5?1.25:_b1>=6&&_b1<=13?1.:0.;'
        + 'float _pa=_pl*(_b1==_b0?_q0:_w0*_q0+(1.-_w0)*_q1),_pc=cos(_pa),_ps=sin(_pa);objectNormal.yz=vec2(objectNormal.y*_pc-objectNormal.z*_ps,objectNormal.y*_ps+objectNormal.z*_pc);')
      .replace('transformed=vec3(dot(_r0,_p4),dot(_r1,_p4),dot(_r2,_p4));', 'transformed=vec3(dot(_r0,_p4),dot(_r1,_p4),dot(_r2,_p4));\nif(_pa!=0.){vec2 _pd=vec2(transformed.y-_h3.z,transformed.z-_hp.y);transformed.yz=vec2(_h3.z,_hp.y)+vec2(_pd.x*_pc-_pd.y*_ps,_pd.x*_ps+_pd.y*_pc);}');
  };
  // 머리(본 5만 쓰는 정점) 중심 x,z와 허리(배 본 1) 높이
  const pivot = g => {
    const uv = g?.attributes?.uv?.array, pos = g?.attributes?.position?.array; let x = 0, z = 0, n = 0, wy = 0, wn = 0;
    if (uv && pos) for (let i = 0; i < pos.length / 3; i++) {
      const u = Math.round(uv[i * 2]); if (uv[i * 2 + 1] > 1) continue;
      if (u === 5 * 256 + 5) { x += pos[i * 3]; z += pos[i * 3 + 2]; n++; } else if (u >> 8 === 1) { wy += pos[i * 3 + 1]; wn++; }
    }
    return [n ? x / n : 0, n ? z / n : 0, wn ? wy / wn : 1];
  };
  return { eyes, merge, blink, look, pivot };
}
