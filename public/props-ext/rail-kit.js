// 가까이서 보는 철도 차량을 만드는 도구(번들 밖). 좌표는 m, +z 앞, +y 위, 레일 윗면 y = 0. 색은 선형 값.
//   칠 하나 = [r, g, b, 거칠기, 금속성, 밤 발광]. 발광은 색에 곱해지므로 어두운 유리는 1보다 큰 값을 쓴다.
//   매끈한 면은 꼭짓점 법선을 나눠 쓰고, 꺾임이 crease보다 크면 모서리를 세운다.
const { hypot, sin, cos, abs, min, max, sqrt, PI } = Math;
export const mat = (r, g, b, rough = .5, metal = 0, glow = 0) => [r, g, b, rough, metal, glow];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// 세 단계: fine은 옆모습 굴곡, 둘레 나눔, 창틀 두께를 모두 그린 디테일한 버전(화질 보통 이상에서 바로 옆 차),
//   기본은 몇 걸음 밖에서 보이지 않는 굴곡과 나눔을 줄인 일반 버전이다.
// lite: 멀리서 볼 모델. 같은 설계에서 큰 덩어리, 창, 띠만 남긴다. 크기, 색, 윤곽은 가까운 모델과 같다.
export function railKit({ lite = false, fine = false } = {}) {
  let fr = { x: 0, y: 0, z: 0, sx: 1, sz: 1 };
  // 그 자리와 뒤집힘 안에서 그림: sx = -1이면 왼쪽 옆면, sz = -1이면 뒤쪽 끝
  function at(o, fn) { const old = fr, q = { x: 0, y: 0, z: 0, sx: 1, sz: 1, ...o }; fr = { x: old.x + old.sx * q.x, y: old.y + q.y, z: old.z + old.sz * q.z, sx: old.sx * q.sx, sz: old.sz * q.sz }; fn(); fr = old; }
  const sides = fn => { for (const sx of [1, -1]) at({ sx }, () => fn(sx)); };
  const ends = fn => { for (const sz of [1, -1]) at({ sz }, () => fn(sz)); };
  // Build directly at the precision of the final attributes. Large coaches
  // used to keep twelve JS numbers per vertex in growing arrays
  // until the final copy. Pages never need a resize or recopy.
  const pages = [], triangles = [];
  let page, indices, vertices = 0, count = 0;
  function nextPage() {
    const size = pages.length ? 1024 : 256;
    const a = new Float32Array(12 * size);
    page = {
      size, used: 0, position: a.subarray(0, 3 * size),
      normal: a.subarray(3 * size, 6 * size), color: a.subarray(6 * size, 9 * size),
      aF: a.subarray(9 * size, 11 * size), aE: a.subarray(11 * size)
    };
    pages.push(page);
  }
  function vert(p, n, m) {
    if (!page || page.used === page.size) nextPage();
    const { position, normal, color, aF, aE } = page, i = page.used++, k = i * 3;
    position[k] = fr.x + fr.sx * p[0];
    position[k + 1] = fr.y + p[1];
    position[k + 2] = fr.z + fr.sz * p[2];
    normal[k] = fr.sx * n[0];
    normal[k + 1] = n[1];
    normal[k + 2] = fr.sz * n[2];
    color[k] = m[0];
    color[k + 1] = m[1];
    color[k + 2] = m[2];
    aE[i] = m[5];
    aF[i * 2] = m[3];
    aF[i * 2 + 1] = m[4];
    return vertices++;
  }
  function face(a, b, c) {
    // Use wide scratch indices even on a page straddling vertex 65535.
    if (!indices || indices.used === indices.array.length) {
      indices = { array: new Uint32Array(triangles.length ? 3072 : 768), used: 0 };
      triangles.push(indices);
    }
    const { array, used } = indices, forward = fr.sx * fr.sz > 0;
    array[used] = a;
    array[used + 1] = forward ? b : c;
    array[used + 2] = forward ? c : b;
    indices.used += 3;
    count += 3;
  }
  // Worker output keeps one transferable buffer per attribute. A caller
  // can take another snapshot after adding a component or transferring it.
  function data() {
    const position = new Float32Array(vertices * 3), normal = new Float32Array(vertices * 3);
    const color = new Float32Array(vertices * 3), aE = new Float32Array(vertices), aF = new Float32Array(vertices * 2);
    const index = vertices > 65535 ? new Uint32Array(count) : new Uint16Array(count);
    let i = 0;
    for (const p of pages) {
      const n = p.used;
      position.set(p.position.subarray(0, n * 3), i * 3);
      normal.set(p.normal.subarray(0, n * 3), i * 3);
      color.set(p.color.subarray(0, n * 3), i * 3);
      aE.set(p.aE.subarray(0, n), i);
      aF.set(p.aF.subarray(0, n * 2), i * 2);
      i += n;
    }
    i = 0;
    for (const { array, used } of triangles) {
      index.set(array.subarray(0, used), i);
      i += used;
    }
    return { position, normal, color, aE, aF, index };
  }
  function tri(a, b, c, m) { const n = unit(cross(sub(b, a), sub(c, a))); face(vert(a, n, m), vert(b, n, m), vert(c, n, m)); }
  // 법선을 직접 주는 네모(바깥에서 보아 반시계)
  function quadN(p, n, m) { const v = p.map((q, i) => vert(q, n[i], m)); face(v[0], v[1], v[2]); face(v[0], v[2], v[3]); }
  function quad(a, b, c, d, m) { const n = unit(cross(sub(c, a), sub(d, b))); quadN([a, b, c, d], [n, n, n, n], m); }
  // rows[i][j] 격자. 바깥에서 볼 때 i가 오른쪽, j가 위쪽이면 겉면. m은 칠 또는 (i, j) => 칠(null이면 구멍)
  function grid(rows, m, { crease = 38, closed = false } = {}) {
    const n = rows.length, w = rows[0].length, cw = closed ? w : w - 1, lim = cos(crease * PI / 180), fn = [];
    for (let i = 0; i + 1 < n; i++) for (let j = 0; j < cw; j++) { const k = (j + 1) % w; fn.push(unit(cross(sub(rows[i + 1][k], rows[i][j]), sub(rows[i][k], rows[i + 1][j])))); }
    // Each corner belongs to a known grid cell. Most have one normal,
    // so only hard creases and paint changes need additional records.
    const memo = new Array(n * w);
    const corner = (i, j, own, pm) => {
      let x = 0, y = 0, z = 0;
      for (let k = 0; k < 4; k++) {
        const row = i - (k & 1), col = j - (k >> 1);
        if (row < 0 || row >= n - 1 || (!closed && (col < 0 || col >= cw))) continue;
        const q = fn[row * cw + (col < 0 ? cw - 1 : col)];
        if (q[0] * own[0] + q[1] * own[1] + q[2] * own[2] > lim) {
          x += q[0]; y += q[1]; z += q[2];
        }
      }
      const len = hypot(x, y, z) || 1, key = i * w + j;
      x /= len; y /= len; z /= len;
      let last;
      for (let q = memo[key]; q; q = q.next) {
        if (q.paint === pm && q.x * x + q.y * y + q.z * z > .9999) return q.id;
        last = q;
      }
      const id = vert(rows[i][j], [x, y, z], pm);
      const record = { x, y, z, paint: pm, id, next: null };
      // Keep first-match order for nearly parallel faces.
      if (last) last.next = record;
      else memo[key] = record;
      return id;
    };
    for (let i = 0; i + 1 < n; i++) for (let j = 0; j < cw; j++) {
      const own = fn[i * cw + j], pm = typeof m === 'function' ? m(i, j) : m, k = (j + 1) % w; if (!pm || !(own[0] || own[1] || own[2])) continue;
      const a = corner(i, j, own, pm), b = corner(i + 1, j, own, pm), c = corner(i + 1, k, own, pm), d = corner(i, k, own, pm);
      face(a, b, c); face(a, c, d);
    }
  }
  // 볼록 다각형(바깥에서 반시계)
  function fan(ring, m) {
    if (ring.length < 13) { const n = unit(cross(sub(ring[1], ring[0]), sub(ring.at(-1), ring[0]))), o = [0, 0, 0]; for (let i = 1; i + 1 < ring.length; i++) { const q = cross(sub(ring[i], ring[0]), sub(ring[i + 1], ring[0])); for (let j = 0; j < 3; j++) o[j] += q[j]; } const u = unit(hypot(...o) ? o : n), v = ring.map(q => vert(q, u, m)); for (let i = 1; i + 1 < v.length; i++) face(v[0], v[i], v[i + 1]); return; }
    const c = ring.reduce((s, q) => [s[0] + q[0] / ring.length, s[1] + q[1] / ring.length, s[2] + q[2] / ring.length], [0, 0, 0]), n = unit(cross(sub(ring[1], c), sub(ring[0], c)).map(v => -v)); const o = vert(c, n, m), v = ring.map(q => vert(q, n, m)); for (let i = 0; i < v.length; i++) face(o, v[i], v[(i + 1) % v.length]);
  }
  // 모서리를 깎은 상자: 가운데 x, y, z와 크기, b는 깎는 폭
  function box(x, y, z, sx, sy, sz, m, b = .02) {
    if (lite && [sx, sy, sz].sort((p, q) => p - q)[1] < .3) return;
    // 작은 부품의 모서리 깎기는 몇 걸음 밖에서 안 보인다. 두 번째로 짧은 변이 25 cm 이상이고 깎는 폭이 5 cm 이상일 때만 깎는다
    b = lite || b < (fine ? .03 : .05) || [sx, sy, sz].sort((p, q) => p - q)[1] < .25 ? 0 : min(b, sx * .45, sy * .45, sz * .45); const hx = sx / 2, hy = sy / 2, hz = sz / 2;
    if (b < .004) {
      const v = (i, j, k) => [x + i * hx, y + j * hy, z + k * hz];
      quad(v(-1, -1, 1), v(1, -1, 1), v(1, 1, 1), v(-1, 1, 1), m); quad(v(1, -1, -1), v(-1, -1, -1), v(-1, 1, -1), v(1, 1, -1), m);
      quad(v(1, -1, 1), v(1, -1, -1), v(1, 1, -1), v(1, 1, 1), m); quad(v(-1, -1, -1), v(-1, -1, 1), v(-1, 1, 1), v(-1, 1, -1), m);
      quad(v(-1, 1, 1), v(1, 1, 1), v(1, 1, -1), v(-1, 1, -1), m); quad(v(-1, -1, -1), v(1, -1, -1), v(1, -1, 1), v(-1, -1, 1), m); return;
    }
    const ring = (q, i) => { const a = hx - i, c = hy - i, d = b; return [[a - d, -c], [a, -c + d], [a, c - d], [a - d, c], [-a + d, c], [-a, c - d], [-a, -c + d], [-a + d, -c]].map(([u, v]) => [x + u, y + v, z + q]); };
    // 고리는 +z에서 보아 반시계, 단면은 +z 쪽이 다음 행
    const R = [ring(-hz, b), ring(-hz + b, 0), ring(hz - b, 0), ring(hz, b)];
    grid(R.map(q => q.slice().reverse()), m, { closed: true, crease: 20 }); fan(R[3], m); fan(R[0].slice().reverse(), m);
  }
  // 반지름에 맞는 둘레 나눔: 원과 다각형의 차이가 어느 부품이든 1 cm 안팎이다
  const round = r => fine ? (r < .03 ? 5 : r < .06 ? 6 : r < .12 ? 8 : r < .2 ? 12 : r < .33 ? 16 : r < .8 ? 24 : 44) : r < .06 ? 5 : r < .12 ? 6 : r < .2 ? 8 : r < .33 ? 10 : r < .8 ? 16 : 24;
  const frame = d => { const u = unit(d), t = abs(u[1]) > .93 ? [1, 0, 0] : [0, 1, 0], s = unit(cross(t, u)); return [s, cross(u, s), u]; };
  // 옆모습에서 남길 점: 작은 부품은 양 끝과 가장 굵은 곳, 큰 부품은 허용 오차 안에서 곧은 곳을 뺀 나머지
  function profile(p, R) {
    if (fine) return p.map((_, i) => i);
    if (R < .13) return [...new Set([0, p.findIndex(q => q[1] === R), p.findLastIndex(q => q[1] === R), p.length - 1])];
    const tol = lite ? .05 : R > .8 ? .012 : .022, cut = (i, j) => {
      let w = 0, k = -1; const [ax, ay] = p[i], dx = p[j][0] - ax, dy = p[j][1] - ay, l = hypot(dx, dy);
      for (let q = i + 1; q < j; q++) { const x = p[q][0] - ax, y = p[q][1] - ay, d = l > 1e-6 ? abs(x * dy - y * dx) / l : hypot(x, y); if (d > w) { w = d; k = q; } }
      return w > tol ? [...cut(i, k), ...cut(k, j).slice(1)] : [i, j];
    };
    return cut(0, p.length - 1);
  }
  // 축 둘레로 돌린 모양: o에서 축 d, prof [[축 거리, 반지름], ...] (축 방향으로 늘어나는 순서)
  function lathe(o, d, prof, m, seg = 20, crease = 32) {
    const R = max(...prof.map(q => q[1])), len = abs(prof.at(-1)[0] - prof[0][0]) * hypot(...d);
    // 등은 작아도 남긴다. 멀리서는 난간, 볼트, 애자, 스프링을 뺀다
    if (lite && !(typeof m === 'function' ? m(prof.length - 2) : m)?.[5] && (R < .2 || (R < .35 && len < .9))) return;
    const keep = profile(prof, R); if (typeof m === 'function') { const f = m; m = i => f(keep[i]); } prof = keep.map(i => prof[i]);
    seg = min(seg, round(R)); if (lite) seg = R < .8 ? min(seg, 8) : 14;
    const [s, t, u] = frame(d), rows = prof.map(([l, r]) => Array.from({ length: seg }, (_, k) => { const a = k / seg * 2 * PI, c = cos(a) * r, q = -sin(a) * r; return [o[0] + u[0] * l + s[0] * c + t[0] * q, o[1] + u[1] * l + s[1] * c + t[1] * q, o[2] + u[2] * l + s[2] * c + t[2] * q]; }));
    grid(rows, typeof m === 'function' ? i => m(i) : m, { closed: true, crease });
  }
  function rod(a, b, r, m, seg = 10, r2 = r) { const l = hypot(...sub(b, a)); lathe(a, sub(b, a), [[0, 0], [0, r], [l, r2], [l, 0]], m, seg); }
  // 꺾인 관: 꼭짓점마다 앞뒤 방향의 평균에 수직인 고리
  function tube(pts, r, m, seg = 8) {
    if (lite && r < .05) return;
    seg = lite || (!fine && r < .03) ? 3 : min(seg, r < .02 ? 4 : round(r));
    let s = null; const rows = pts.map((p, i) => {
      const u = unit(sub(pts[min(i + 1, pts.length - 1)], pts[max(i - 1, 0)])); s = s ? unit(sub(s, u.map(v => v * (s[0] * u[0] + s[1] * u[1] + s[2] * u[2])))) : frame(u)[0]; const t = cross(u, s);
      return Array.from({ length: seg }, (_, k) => { const a = k / seg * 2 * PI; return [0, 1, 2].map(j => p[j] + r * (cos(a) * s[j] - sin(a) * t[j])); });
    });
    grid(rows, m, { closed: true, crease: 80 }); fan(rows.at(-1).slice().reverse(), m); fan(rows[0], m);
  }
  // 옆에서 본 윤곽(z마다 아래, 위 높이)을 x0~x1 두께로: 대차 틀, 대들보
  function plate(st, x0, x1, m) {
    const row = x => st.map(([z, lo, hi]) => [[x, lo, z], [x, hi, z]]), O = row(x1), Q = row(x0);
    for (let i = 0; i + 1 < st.length; i++) {
      quad(O[i + 1][0], O[i][0], O[i][1], O[i + 1][1], m); quad(Q[i][0], Q[i + 1][0], Q[i + 1][1], Q[i][1], m);
      quad(O[i + 1][1], O[i][1], Q[i][1], Q[i + 1][1], m); quad(O[i][0], O[i + 1][0], Q[i + 1][0], Q[i][0], m);
    }
    const a = st.length - 1; quad(Q[a][0], O[a][0], O[a][1], Q[a][1], m); quad(O[0][0], Q[0][0], Q[0][1], O[0][1], m);
  }
  return { lite, fine, at, sides, ends, tri, quad, quadN, grid, fan, box, lathe, rod, tube, plate, data };
}
export function toGeometry(T, d) { const g = new T.BufferGeometry(); for (const [k, n] of [['position', 3], ['normal', 3], ['color', 3], ['aE', 1], ['aF', 2]]) g.setAttribute(k, new T.BufferAttribute(d[k], n)); g.setIndex(new T.BufferAttribute(d.index, 1)); return g; }

// 매끈한 값 곡선: [[t, v], ...]를 단조 3차로 이음
export function curve(K) {
  const n = K.length, d = [], m = []; for (let i = 0; i + 1 < n; i++) d.push((K[i + 1][1] - K[i][1]) / (K[i + 1][0] - K[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return t => { let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++; const h = K[i + 1][0] - K[i][0], s = max(0, min(1, (t - K[i][0]) / h)), a = s * s, b = a * s; return (2 * b - 3 * a + 1) * K[i][1] + (b - 2 * a + s) * h * m[i] + (3 * a - 2 * b) * K[i + 1][1] + (b - a) * h * m[i + 1]; };
}

// 차체 단면의 오른쪽 절반: 아래에서 지붕 꼭대기까지. 옆면은 살짝 배부르고 처마에서 지붕으로 둥글게 넘어간다.
export function section(hw, y0, yr, h, { tuck = .14, lean = .02, cuts = [], round = .72, n = 10 } = {}) {
  const side = curve([[y0, hw - tuck], [y0 + .16, hw - tuck * .35], [y0 + .45, hw - tuck * .06], [y0 + .8, hw], [yr - .6, hw - lean * .3], [yr, hw - lean]]);
  const ys = [y0, y0 + .16, y0 + .45, y0 + .8, yr - .6, yr, ...cuts].filter(y => y >= y0 && y <= yr).sort((a, b) => a - b).filter((y, i, a) => !i || y - a[i - 1] > .012);
  const pts = ys.map(y => [side(y), y]);
  for (let i = 1; i <= n; i++) { const a = i / n * PI / 2; pts.push([i === n ? 0 : (hw - lean) * cos(a) ** round, yr + (h - yr) * sin(a) ** (round + .1)]); }
  const normal = y => { const e = .01, s = (side(min(yr, y + e)) - side(max(y0, y - e))) / (min(yr, y + e) - max(y0, y - e)), l = hypot(1, s); return [1 / l, -s / l]; };
  return { pts, side, normal, ys, yr, y0, h, hw, roof: pts.slice(ys.length - 1) };
}

// 옆벽(오른쪽): 칸마다 벽, 창, 문. bands = [[아래, 위, 칠], ...]
export function wall(k, S, cols, bands) {
  const X = (z, y, off = 0) => { const n = S.normal(y); return [S.side(y) + off * n[0], y + off * n[1], z]; }, nrm = y => { const n = S.normal(y); return [n[0], n[1], 0]; };
  const strip = (z0, z1, lo, hi, m, off = 0) => {
    if (hi - lo < .002 || z1 - z0 < .002) return; const Y = [lo, ...S.ys.filter(y => y > lo + .004 && y < hi - .004 && (!k.lite || abs(y - S.y0 - .16) < .001)), hi];
    for (let i = 0; i + 1 < Y.length; i++) { const a = Y[i], b = Y[i + 1], na = nrm(a), nb = nrm(b); k.quadN([X(z1, a, off), X(z0, a, off), X(z0, b, off), X(z1, b, off)], [na, na, nb, nb], m); }
  };
  const band = (z0, z1, lo, hi, off = 0) => { for (const [a, b, m] of bands) strip(z0, z1, max(a, lo), min(b, hi), m, off); };
  // 둥근 네모(바깥에서 반시계): 오른쪽 옆면은 바깥에서 볼 때 z가 줄어드는 쪽이 오른쪽
  const rr = (z0, z1, y0, y1, r, s = 5) => { const o = []; r = min(r, (z1 - z0) / 2 - .001, (y1 - y0) / 2 - .001); for (const [cz, cy, a0] of [[z0 + r, y0 + r, 1.5], [z0 + r, y1 - r, 0], [z1 - r, y1 - r, .5], [z1 - r, y0 + r, 1]]) for (let i = 0; i < s; i++) { const a = (a0 + (s > 1 ? .5 * i / (s - 1) : .25)) * PI; o.push([cz - r * cos(a), cy + r * sin(a)]); } return o; };
  // 뚫린 칸: 칸 네모와 둥근 구멍 사이를 m으로 채우고(없으면 건너뜀), 테(rim), 안쪽 깊이, 유리
  function hole(z0, z1, y0, y1, { fill, edge = 0, r = .08, off = 0, rim, rimW = .03, lip = .01, deep = .03, glass, seats, blind, seg = k.fine ? (r > .1 ? 4 : 3) : r > .15 ? 3 : 2 } = {}) {
    if (k.lite) { seg = 1; r = .001; seats = null; } // 멀리서는 네모 구멍과 유리만
    const a0 = z0 + (edge.z ?? edge), a1 = z1 - (edge.z ?? edge), b0 = y0 + (edge.y ?? edge), b1 = y1 - (edge.y ?? edge), H = rr(a0, a1, b0, b1, r, seg), n = H.length, at = ([z, y], o) => X(z, y, off + o);
    if (fill) {
      const corner = [[z0, y0], [z0, y1], [z1, y1], [z1, y0]], q = p => at(p, 0), t = (a, b, c) => { const nn = nrm((y0 + y1) / 2); k.quadN([q(a), q(b), q(c), q(c)], [nn, nn, nn, nn], typeof fill === 'function' ? fill(a) : fill); };
      for (let c = 0; c < 4; c++) { for (let i = 0; i + 1 < seg; i++) t(corner[c], H[c * seg + i + 1], H[c * seg + i]); const e = H[c * seg + seg - 1], f = H[(c + 1) % 4 * seg]; t(corner[c], corner[(c + 1) % 4], f); t(corner[c], f, e); }
    }
    const inset = d => rr(a0 + d, a1 - d, b0 + d, b1 - d, max(.004, r - d), seg), rows = [];
    if (rim && k.fine) rows.push(H.map(p => at(p, 0)), H.map(p => at(p, lip)), inset(rimW).map(p => at(p, lip)), inset(rimW + .004).map(p => at(p, -deep)));
    else if (rim && !k.lite) rows.push(H.map(p => at(p, lip)), inset(rimW + .004).map(p => at(p, -deep)));
    else rows.push(H.map(p => at(p, 0)), inset(.004).map(p => at(p, -deep)));
    const loop = rows.map(w => [...w, w[0]].reverse());
    if (!k.lite) k.grid(loop, rim || [.02, .02, .022, .8, 0, 0], { crease: 30 });
    if (k.lite) deep = 0; const g = k.lite ? H : inset(rim ? rimW + .004 : .004); if (glass && !(k.lite && blind)) k.fan(g.map(p => at(p, -deep)), glass);
    if (k.lite && blind) { const c = b1 - blind[0]; for (const [p, q, m] of [[b0, c, glass], [c, b1, blind[1]]]) k.fan([[a0, p], [a0, q], [a1, q], [a1, p]].map(v => at(v, 0)), m); return; }
    const d0 = (rim ? rimW : 0) + .01, gz0 = a0 + d0, gz1 = a1 - d0, gy0 = b0 + d0, gy1 = b1 - d0;
    if (seats) for (const [z, w, hh, m] of seats) { const c0 = max(gz0, z - w / 2), c1 = min(gz1, z + w / 2); if (c1 - c0 > .12) k.fan([[c0, gy0], [c0, gy0 + hh], [c1, gy0 + hh], [c1, gy0]].map(p => at(p, -deep + .007)), m); }
    if (blind) k.fan([[gz0, gy1 - blind[0]], [gz0, gy1], [gz1, gy1], [gz1, gy1 - blind[0]]].map(p => at(p, -deep + .01)), blind[1]);
  }
  if (k.lite) { // 창과 문의 위아래 벽은 칸으로 나누지 않고 한 장으로 잇는다
    const Q = cols.filter(c => c.y0 != null), lo = min(S.yr, ...Q.map(c => c.y0)), hi = max(lo, ...Q.map(c => c.y1)), a = cols[0].z0, b = cols.at(-1).z1;
    band(a, b, S.y0, lo); band(a, b, hi, S.yr);
    for (const c of cols) { const { z0, z1, y0 = hi, y1 = hi } = c; band(z0, z1, lo, y0); if (c.y0 == null) continue; band(z0, z1, y1, hi); c.draw({ hole, strip, band, X, rr, nrm, z0, z1, y0, y1 }); }
    return { X, strip, hole, rr, nrm };
  }
  // 칸 경계 뒤에 같은 칠의 얇은 띠를 대어 칸마다 다른 높이 나눔이 만드는 실틈을 막는다
  for (let i = 1; i < cols.length; i++) if (!cols[i].open && !cols[i - 1].open) { const c = cols[i]; band(c.z0 - .02, c.z0 + .02, S.y0, S.yr, -.006); }
  for (const c of cols) {
    const { z0, z1, y0, y1 } = c;
    if (y0 == null) { band(z0, z1, S.y0, S.yr); continue; }
    band(z0, z1, S.y0, y0); band(z0, z1, y1, S.yr); c.draw({ hole, strip, band, X, rr, nrm, z0, z1, y0, y1 });
  }
  return { X, strip, hole, rr, nrm };
}
// 차량 번호와 행선 표시: 획마다 네모 하나인 글자(글꼴 아님). 칸 폭 .6, 높이 1. 특정 운영사 서체가 아니다
const O6 = [[0, 1, .5, 1], [.5, 1, .5, 0], [.5, 0, 0, 0], [0, 0, 0, 1]];
const ring = (x, y, a, b) => { const P = [[-.4, 1], [.4, 1], [1, .4], [1, -.4], [.4, -1], [-.4, -1], [-1, -.4], [-1, .4]].map(([u, v]) => [x + u * a, y + v * b]); return P.map((p, i) => [...p, ...P[(i + 1) % 8]]); };
const GLYPH = {
  0: O6, 1: [[.27, 0, .27, 1], [.08, .82, .27, 1]], 2: [[0, 1, .5, 1], [.5, 1, .5, .5], [.5, .5, 0, .5], [0, .5, 0, 0], [0, 0, .5, 0]], 3: [[0, 1, .5, 1], [.5, 1, .5, 0], [.08, .5, .5, .5], [0, 0, .5, 0]],
  4: [[.4, 0, .4, 1], [.4, 1, 0, .32], [0, .32, .56, .32]], 5: [[.5, 1, 0, 1], [0, 1, 0, .55], [0, .55, .5, .55], [.5, .55, .5, 0], [.5, 0, 0, 0]], 6: [[.5, 1, 0, 1], [0, 1, 0, 0], [0, 0, .5, 0], [.5, 0, .5, .52], [.5, .52, 0, .52]],
  7: [[0, 1, .5, 1], [.5, 1, .2, 0]], 8: [...O6, [0, .52, .5, .52]], 9: [[.5, .48, 0, .48], [0, .48, 0, 1], [0, 1, .5, 1], [.5, 1, .5, 0]],
  일: [...ring(.24, .79, .24, .24), [.75, .5, .75, 1.04], [.1, .4, .75, .4], [.75, .4, .75, .2], [.75, .2, .1, .2], [.1, .2, .1, 0], [.1, 0, .8, 0]],
  반: [[.05, .5, .05, 1], [.42, .5, .42, 1], [.05, .76, .42, .76], [.05, .5, .42, .5], [.68, .34, .68, 1.04], [.68, .7, .86, .7], [.12, .3, .12, 0], [.12, 0, .8, 0]],
  호: [[.3, 1.04, .54, 1.04], [.06, .88, .78, .88], ...ring(.42, .57, .22, .16), [.42, .36, .42, .1], [0, .06, .84, .06]],
  선: [[.26, 1, .02, .5], [.22, .82, .46, .5], [.74, .36, .74, 1.04], [.54, .74, .74, .74], [.14, .32, .14, 0], [.14, 0, .82, 0]],
};
// at(u, v) = 글자면 위의 점(u 읽는 쪽, v 위). u가 겉에서 보아 왼쪽으로 가는 면이면 flip
export function label(k, text, at, h, m, { flip = false, bold = .13 } = {}) {
  if (k.lite) return; const adv = [...text].map(c => (/[0-9]/.test(c) ? .74 : 1.08) * h); let u = -adv.reduce((a, b) => a + b, 0) / 2 + .1 * h;
  [...text].forEach((c, i) => {
    for (const [x0, y0, x1, y1] of GLYPH[c] || []) { const l = hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / l * bold / 2, dy = (y1 - y0) / l * bold / 2, q = (x, y) => at(u + x * h, (y - .5) * h), r = [q(x0 - dx + dy, y0 - dy - dx), q(x1 + dx + dy, y1 + dy - dx), q(x1 + dx - dy, y1 + dy + dx), q(x0 - dx - dy, y0 - dy + dx)]; k.quad(...(flip ? r.reverse() : r), m); }
    u += adv[i];
  });
}
// 디테일한 버전을 쓸 화질인지: 보통(med) 이상이고 저사양 모드가 아닐 때
export const fineGraphics = () => { const g = globalThis.__game, q = g?.env?.quality; return !!q && q !== 'low' && !g.mobile?.lowSpecActive; };
// 재질: 꼭짓점마다 거칠기와 금속성, 밤에는 창과 등이 빛남(uNight.value 0~1)
export function kitMaterial(T, uNight) {
  const m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1 }); m.userData.railLight = uNight;
  m.onBeforeCompile = s => {
    s.uniforms.uNight = uNight;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aE;\nattribute vec2 aF;\nvarying float vE;\nvarying vec2 vF;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = aE;\nvF = abs(aF);')
      .replace('#include <color_vertex>', '#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nif (aF.y >= 0.) vColor.rgb = color.rgb;\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;\nvarying float vE;\nvarying vec2 vF;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= vF.x;').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= vF.y;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vE * uNight * ' + uNight.gain.toFixed(3) + ';');
  };
  m.customProgramCacheKey = () => 'rail-kit'; return m;
}
