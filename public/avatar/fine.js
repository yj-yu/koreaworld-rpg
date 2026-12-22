// 디테일 버전 사람에게만 더하는 눈에 보이는 세부: 신발 밑창 테와 끈, 손목시계. 일반과 멀리 버전에는 없다.
// 옷 겉면을 잘라 잰 자리에 붙이고 가까운 옷 정점의 뼈 가중치를 그대로 받아, 발끝이 꺾여도 뜨지 않는다. 한 사람에 그리기 한 번.
// 시계 모양과 차는 비율은 추정이다. 실제 상표나 문양은 넣지 않는다.
const LACED = /^(m-(casual2|casualhoodie|suit|worker|punk|adventurer)|f-(casual|suit|worker|punk|adventurer))-feet$/;
const SOLED = /^(m-(casual2|casualhoodie|suit|worker|punk|adventurer|farmer)|f-(casual|suit|worker|punk|adventurer))-feet$/;
const { PI, sin, cos, atan2, hypot } = Math;

// 부품의 삼각형을 메시 좌표(y 위, z 앞)로 읽는다. use는 정점의 뼈 이름을 보고 고른다
function readPart(T, meshes, use) {
  const first = meshes[0], tris = [], v = new T.Vector3();
  for (const m of meshes) {
    if (!m.skeleton.boneInverses[0].equals(first.skeleton.boneInverses[0])) continue;
    const { position: p, skinIndex: si, skinWeight: sw } = m.geometry.attributes, ix = m.geometry.index, bones = m.skeleton.bones;
    const pts = Array.from({ length: p.count }, (_, i) => {
      let b = 0; for (let c = 1; c < 4; c++) if (sw.getComponent(i, c) > sw.getComponent(i, b)) b = c;
      return use(bones[si.getComponent(i, b)].name) ? { p: v.fromBufferAttribute(p, i).toArray(), j: [0, 1, 2, 3].map(c => si.getComponent(i, c)), w: [0, 1, 2, 3].map(c => sw.getComponent(i, c)) } : null;
    });
    for (let i = 0, n = ix ? ix.count : p.count; i < n; i += 3) {
      const t = [0, 1, 2].map(k => pts[ix ? ix.getX(i + k) : i + k]);
      if (t[0] && t[1] && t[2]) tris.push(t);
    }
  }
  return tris;
}
// 평면(o를 지나고 법선 a)으로 자른 단면을 축 e1, e2 위에서 보고, 각도마다 가장 바깥 거리를 잰다
function section(tris, o, a, e1, e2, N) {
  const dot = (p, e) => (p[0] - o[0]) * e[0] + (p[1] - o[1]) * e[1] + (p[2] - o[2]) * e[2], out = new Array(N).fill(0);
  for (const t of tris) {
    const h = t.map(q => dot(q.p, a)), s = [];
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3; if (h[i] > 0 === h[j] > 0) continue;
      const k = h[i] / (h[i] - h[j]), at = e => dot(t[i].p, e) * (1 - k) + dot(t[j].p, e) * k;
      s.push([at(e1), at(e2)]);
    }
    if (s.length < 2) continue;
    const [[x0, y0], [x1, y1]] = s;
    for (let i = 0; i < N; i++) {
      const c = cos(i / N * 2 * PI), d = sin(i / N * 2 * PI), dx = x1 - x0, dy = y1 - y0, q = c * dy - d * dx; if (Math.abs(q) < 1e-12) continue;
      const r = (x0 * dy - y0 * dx) / q, u = (x0 * d - y0 * c) / q;
      if (r > out[i] && u >= -1e-6 && u <= 1 + 1e-6) out[i] = r;
    }
  }
  for (let i = 0; i < N; i++) if (!out[i]) out[i] = out[(i + N - 1) % N] || out[(i + 1) % N];
  return out;
}
const topAt = (tris, x, z) => {
  let y = null;
  for (const [{ p: a }, { p: b }, { p: c }] of tris) {
    const d = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (!d) continue;
    const p = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / d, q = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / d;
    if (p < 0 || q < 0 || p + q > 1) continue;
    const h = p * a[1] + q * b[1] + (1 - p - q) * c[1]; if (y == null || h > y) y = h;
  }
  return y;
};

/** pc: 아바타 조각 목록. watch: 시계 색 [줄, 몸통] 또는 null. mat: 정점 색 재질. 붙일 것이 없으면 null */
export function buildFine(T, pc, p, { watch, sole, lace }, mat) {
  const of = sl => pc.filter(x => x.sl === sl && x.m.isSkinnedMesh && x.m.visible).map(x => x.m);
  const feet = of('feet'), tops = of('top'); if (!feet.length) return null;
  const host = feet[0], P = [], N = [], C = [], J = [], W = [], col = new T.Color();
  // 네 점 면: 바깥 방향 n 쪽을 보게 감는다. bind는 가중치를 받을 정점
  const quad = (q, n, hex, bind, mv) => {
    const [a, b, , d] = q, e = b.map((v, i) => v - a[i]), f = d.map((v, i) => v - a[i]);
    const g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = hypot(...g) || 1, s = g[0] * n[0] + g[1] * n[1] + g[2] * n[2] < 0 ? -1 : 1;
    col.set(hex);
    for (const i of s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) {
      const v = new T.Vector3(...q[i]), m = new T.Vector3(...g).multiplyScalar(s / l), k = bind(q[i]);
      if (mv) { v.applyMatrix4(mv); m.transformDirection(mv); }
      P.push(v.x, v.y, v.z); N.push(m.x, m.y, m.z); C.push(col.r, col.g, col.b); J.push(...k.j); W.push(...k.w);
    }
  };
  // 가장 가까운 정점(같으면 먼저 나온 것). 이웃한 면이 같은 점을 거듭 물으므로 답을 적어 둔다
  const nearest = tris => {
    const all = [...new Set(tris.flat())], n = all.length, X = new Float64Array(n * 3), asked = new Map();
    all.forEach((v, i) => X.set(v.p, i * 3));
    return ([x, y, z]) => {
      const k = x + ',' + y + ',' + z; let best = asked.get(k);
      if (best === undefined) {
        best = 0; let bd = Infinity;
        for (let i = 0; i < n; i++) { const a = X[i * 3] - x, b = X[i * 3 + 1] - y, c = X[i * 3 + 2] - z, d = a * a + b * b + c * c; if (d < bd) { bd = d; best = i; } }
        asked.set(k, best);
      }
      return all[best];
    };
  };
  const laced = LACED.test(p.feet);
  if (SOLED.test(p.feet)) for (const side of ['L', 'R']) {
    const tris = readPart(T, feet, n => /^(Foot|PT|LowerLeg)/.test(n) && n.endsWith(side)); if (!tris.length) continue;
    const pts = tris.flat().map(v => v.p), y0 = Math.min(...pts.map(v => v[1])), long = Math.max(...pts.map(q => q[2])) - Math.min(...pts.map(q => q[2])), low = pts.filter(v => v[1] - y0 < long * .3);
    const z0 = Math.min(...low.map(v => v[2])), z1 = Math.max(...low.map(v => v[2])), L = z1 - z0, cx = (Math.min(...low.map(v => v[0])) + Math.max(...low.map(v => v[0]))) / 2, cz = (z0 + z1) / 2;
    const bind = nearest(tris), M = 32, X = [1, 0, 0], Z = [0, 0, 1], Y = [0, 1, 0];
    // 밑창 테: 발 모양 그대로 한 바퀴
    const [r0, rm, r1] = [.02, .05, .085].map(h => section(tris, [cx, y0 + L * h, cz], Y, X, Z, M));
    const at = (r, i, y, out) => { const a = i % M / M * 2 * PI; return [cx + cos(a) * (r + out), y, cz + sin(a) * (r + out)]; };
    for (let i = 0; i < M; i++) {
      const k = (i + 1) % M, a = (i + .5) / M * 2 * PI, n = [cos(a), 0, sin(a)], big = j => Math.max(r0[j], rm[j], r1[j]), o = L * .02, yb = y0 + L * .008, yt = y0 + L * .085;
      quad([at(big(i), i, yb, o), at(big(k), k, yb, o), at(big(k), k, yt, o), at(big(i), i, yt, o)], n, sole, bind);
      quad([at(big(i), i, yt, o), at(big(k), k, yt, o), at(r1[k], k, yt, -L * .03), at(r1[i], i, yt, -L * .03)], Y, sole, bind);
    }
    if (!laced) continue;
    // 끈: 발등 한가운데 능선을 따라 가로로 네 줄, 맨 위에 매듭
    const ridge = z => { const y = topAt(tris, cx, z); return y == null ? null : (y - y0) / L; };
    let zs = null; for (let z = z1 - L * .2; z > z0 + L * .3; z -= L * .01) { const h = ridge(z); if (h != null && h > .47) { zs = z; break; } }
    const back = (zs ?? z0 + L * .45) + L * .02, front = Math.min(z1 - L * .24, back + L * .24), half = L * .085, th = L * .014, bw = L * .017;
    const bar = (zc, hw, tilt, w = bw) => {
      const S = 4, row = [];
      for (let i = 0; i <= S; i++) {
        const u = i / S * 2 - 1, x = cx + u * hw, z = zc + u * tilt, y = [-1, 0, 1].map(e => topAt(tris, x, z + e * w));
        if (y.some(v => v == null)) return;
        row.push([x, z, Math.max(...y) + th * (1 - .6 * u * u), y]);
      }
      for (let i = 0; i < S; i++) {
        const [a, b] = [row[i], row[i + 1]];
        quad([[a[0], a[2], a[1] - w], [b[0], b[2], b[1] - w], [b[0], b[2], b[1] + w], [a[0], a[2], a[1] + w]], Y, lace, bind);
        quad([[a[0], a[2], a[1] + w], [b[0], b[2], b[1] + w], [b[0], b[3][2] - th, b[1] + w], [a[0], a[3][2] - th, a[1] + w]], [0, .3, 1], lace, bind);
      }
    };
    for (let i = 0; i < 4; i++) bar(back + (front - back) * i / 3, half * (1 - i * .06), (i & 1 ? 1 : -1) * L * .012);
    for (const s of [-1, 1]) {
      const y = topAt(tris, cx, back + L * .02); if (y == null) continue;
      const a = [cx, y + th * 2.2, back + L * .02], tip = [cx + s * L * .085, y - L * .01, back + L * .06], w = L * .022;
      quad([a, [tip[0], tip[1] + th, tip[2] - w * 1.6], [tip[0] + s * w * .5, tip[1], tip[2]], [tip[0], tip[1] + th, tip[2] + w]], [0, 1, .4], lace, bind);
    }
  }
  // 시계는 맨 손목에만 찬다: 긴소매, 겉옷, 셔츠 소매 안에서는 보이지 않으니 만들지 않는다
  if (watch && !p.sleeve && tops.length) {
    const sk = tops[0].skeleton, wi = sk.bones.findIndex(b => b.name === 'WristL'), li = sk.bones.findIndex(b => b.name === 'LowerArmL'), fw = host.skeleton.bones.findIndex(b => b.name === 'LowerArmL');
    const tris = li < 0 || wi < 0 || fw < 0 ? [] : readPart(T, tops, n => /^(LowerArm|Wrist)L$/.test(n));
    if (tris.length) {
      const inv = tops[0].bindMatrix.clone().invert(), at = i => new T.Vector3().applyMatrix4(inv.clone().multiply(sk.boneInverses[i].clone().invert()));
      const hand = at(wi), arm = at(li), len = hand.distanceTo(arm), axis = arm.clone().sub(hand).normalize(), o = hand.clone().addScaledVector(axis, len * .1);
      // 손등 쪽: 팔을 벌린 기본 자세에서 위
      const up = new T.Vector3(0, 1, 0); up.addScaledVector(axis, -up.dot(axis)).normalize(); const e2 = axis.clone().cross(up), M = 14;
      const mv = host.bindMatrix.clone().invert().multiply(host.skeleton.boneInverses[fw].clone().invert()).multiply(sk.boneInverses[li]).multiply(tops[0].bindMatrix);
      const w = len * .045, bind = () => ({ j: [fw, 0, 0, 0], w: [1, 0, 0, 0] }), A = axis.toArray(), U = up.toArray(), E = e2.toArray();
      const r = [-1, 1].map(s => section(tris, o.clone().addScaledVector(axis, s * w).toArray(), A, U, E, M)), R = r[0].map((v, i) => Math.max(v, r[1][i]) + len * .012);
      const arm0 = tops.find(m => /^skin/i.test(m.material.name)), skin = arm0 ? section(readPart(T, [arm0], n => /^(LowerArm|Wrist)L$/.test(n)), o.toArray(), A, U, E, M) : [];
      const covered = !skin.length || !skin.some(Boolean) || section(tris, o.toArray(), A, U, E, M).some((v, i) => v > skin[i] * 1.03);
      const pt = (i, s, d = 0) => { const a = i % M / M * 2 * PI; return o.clone().addScaledVector(axis, s * w).addScaledVector(up, cos(a) * (R[i % M] + d)).addScaledVector(e2, sin(a) * (R[i % M] + d)).toArray(); };
      if (!covered) {
      for (let i = 0; i < M; i++) {
        const a = (i + .5) / M * 2 * PI, n = up.clone().multiplyScalar(cos(a)).addScaledVector(e2, sin(a)).toArray();
        quad([pt(i, -1), pt(i + 1, -1), pt(i + 1, 1), pt(i, 1)], n, watch[0], bind, mv);
        for (const s of [-1, 1]) quad([pt(i, s), pt(i + 1, s), pt(i + 1, s, -len * .02), pt(i, s, -len * .02)], axis.clone().multiplyScalar(s).toArray(), watch[0], bind, mv);
      }
      const face = (rad, h, hex, rim) => {
        const K = 12, c = (i, y) => o.clone().addScaledVector(up, R[0] + y).addScaledVector(axis, cos(i / K * 2 * PI) * rad).addScaledVector(e2, sin(i / K * 2 * PI) * rad).toArray(), m = o.clone().addScaledVector(up, R[0] + h).toArray();
        for (let i = 0; i < K; i += 2) quad([m, c(i, h), c(i + 1, h), c(i + 2, h)], U, hex, bind, mv);
        if (rim) for (let i = 0; i < K; i++) quad([c(i, -len * .02), c(i + 1, -len * .02), c(i + 1, h), c(i, h)], axis.clone().multiplyScalar(cos((i + .5) / K * 2 * PI)).addScaledVector(e2, sin((i + .5) / K * 2 * PI)).toArray(), hex, bind, mv);
      };
      face(len * .075, len * .02, watch[1], true); face(len * .058, len * .023, '#f1efe8');
      const hnd = (a, l) => { const d = axis.clone().multiplyScalar(cos(a)).addScaledVector(e2, sin(a)), q = up.clone().cross(d).multiplyScalar(len * .005), b = o.clone().addScaledVector(up, R[0] + len * .026); quad([b.clone().add(q), b.clone().sub(q), b.clone().sub(q).addScaledVector(d, l), b.clone().add(q).addScaledVector(d, l)].map(v => v.toArray()), U, '#1b1c20', bind, mv); };
      hnd(.9, len * .045); hnd(-1.2, len * .032);
      }
    }
  }
  if (!P.length) return null;
  const g = new T.BufferGeometry(), set = (k, a, n, t = Float32Array) => g.setAttribute(k, new T.BufferAttribute(new t(a), n));
  set('position', P, 3); set('normal', N, 3); set('color', C, 3); set('skinIndex', J, 4, Uint16Array); set('skinWeight', W, 4);
  const m = new T.SkinnedMesh(g, mat); m.name = 'avatar-fine'; m.frustumCulled = false;
  m.position.copy(host.position); m.quaternion.copy(host.quaternion); m.scale.copy(host.scale); m.bindMode = host.bindMode; m.bind(host.skeleton, host.bindMatrix);
  return m;
}
