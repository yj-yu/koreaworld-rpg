// 현장에 선 119 구급차의 뒷문, 환자실, 접이식 들것, 구급 가방 (번들 밖 모듈, ambulance.js만 쓴다)
// 길거리 구급차는 교통 팩의 한 덩어리 모델이다. 뒷문을 여는 동안만 그 차의 형상을 복사해 뒷문 두 짝을 오려 내고, 원래 배치에서는 그 차를 숨긴다.
// 모델에 이미 그려진 뒷문 틈(scripts/lib/fleet-bake/car-designs.js D.amb)을 따라 자르므로 닫혀 있을 때 모습이 길거리 차와 같다.
// 환자실 배치와 들것 치수(길이 1.95 m, 폭 .56 m)는 일반적인 구급차를 따른 추정이다. 실제 제품을 본뜨지 않았다.
// 차 좌표: +z 앞, +x 왼쪽. 들것 좌표: +z 머리 쪽.
const { min, max, abs, sin, cos, PI, hypot } = Math;
/** 뒷문 한 짝의 윤곽(x는 왼쪽 문 기준). 볼록해야 한다 */
export const LEAF = [[0, .43], [.74, .43], [.775, 1.10], [.755, 1.30], [.70, 1.83], [0, 1.83]];
const REAR = -2.2, INNER = -2.26, HINGE = [.768, -2.33], WIDE = 1.85;
export const FLOOR = .62, BED = 1.95;

// 다각형을 반평면 a*x + b*y <= c의 안팎으로 나눈다. 꼭짓점: 성분 배열 (0, 1: x, y)
function halve(poly, a, b, c) {
  const inn = [], out = [], D = v => a * v[0] + b * v[1] - c;
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], u = D(p), w = D(q);
    if (u <= 1e-6) inn.push(p); if (u >= -1e-6) out.push(p);
    if (u < -1e-6 && w > 1e-6 || u > 1e-6 && w < -1e-6) { const t = u / (u - w), m = p.map((x, k) => x + (q[k] - x) * t); inn.push(m); out.push(m); }
  }
  return [inn.length > 2 ? inn : null, out.length > 2 ? out : null];
}
const EDGES = LEAF.map((p, i) => { const q = LEAF[(i + 1) % LEAF.length], a = q[1] - p[1], b = p[0] - q[0], l = Math.hypot(a, b); return [a / l, b / l, (a * p[0] + b * p[1]) / l]; }); // 반시계 방향이라 안쪽이 음수

/** 차 형상 하나를 몸통과 뒷문 두 짝으로 자른다. 돌려주는 값: { names, sizes, body, left, right } 각각 성분 배열의 삼각형 목록 */
export function cutRear(geo) {
  const names = Object.keys(geo.attributes).filter(k => !geo.attributes[k].isInstancedBufferAttribute), at = names.map(k => geo.attributes[k]), sizes = at.map(a => a.itemSize);
  names.unshift(...names.splice(names.indexOf('position'), 1)); const P = geo.attributes.position; at.sort((a, b) => (b === P) - (a === P)); sizes.length = 0; for (const a of at) sizes.push(a.itemSize);
  const n = geo.index ? geo.index.count : P.count, seen = new Map(), vert = i => { let v = seen.get(i); if (v) return v; v = []; seen.set(i, v); for (const a of at) for (let k = 0; k < a.itemSize; k++) v.push(a.getComponent(i, k)); return v; };
  const nrm = sizes.slice(0, names.indexOf('normal')).reduce((a, b) => a + b, 0), col = sizes.slice(0, names.indexOf('color')).reduce((a, b) => a + b, 0), size = sizes.reduce((a, b) => a + b, 0);
  const body = [], left = [], right = [], fan = (out, p) => { for (let i = 1; i < p.length - 1; i++) out.push(p[0], p[i], p[i + 1]); };
  const make = (p, normal, c) => { const v = new Array(size).fill(0); v[0] = p[0]; v[1] = p[1]; v[2] = p[2]; for (let k = 0; k < 3; k++) { v[nrm + k] = normal[k]; v[col + k] = c; } return v; };
  const quad = (out, p, normal, c) => fan(out, p.map(q => make(q, normal, c)));
  for (let i = 0; i < n; i += 3) {
    const T = [0, 1, 2].map(k => vert(geo.index ? geo.index.getX(i + k) : i + k));
    // 환자실 자리에 굽혀 둔 뒷좌석은 뺀다
    if (T.every(v => abs(v[0]) < .75 && v[1] > .44 && v[1] < 1.82 && v[2] > REAR && v[2] < -.02)) continue;
    // 창 아래로 지나가는 차체 윗면의 턱도 뺀다
    if (T.every(v => abs(v[0]) < .87 && v[1] > 1.02 && v[1] < 1.16 && v[2] < -1.4) && T.every(v => v[nrm + 1] > .6)) continue;
    if (Math.max(T[0][2], T[1][2], T[2][2]) > REAR || T.every(v => v[1] < .43) || T.every(v => v[1] > 1.83)) { body.push(...T); continue; }
    for (const s of [1, -1]) {
      let cur = halve(T, -s, 0, 0)[0]; if (!cur) continue;
      for (const [a, b, c] of EDGES.slice(0, -1)) { const [inn, out] = halve(cur, a * s, b, c); if (out) fan(body, out); if (!(cur = inn)) break; }
      if (!cur) continue;
      fan(s > 0 ? left : right, cur);
      // 자른 선에서 안쪽으로 문 두께와 문틀을 세운다
      for (let k = 0; k < cur.length; k++) {
        const p = cur[k], q = cur[(k + 1) % cur.length];
        for (const [a, b, c] of EDGES) if (abs(a * s * p[0] + b * p[1] - c) < 1e-4 && abs(a * s * q[0] + b * q[1] - c) < 1e-4 && Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-4) {
          const N = [a * s, b, 0], A = [p[0], p[1], INNER], B = [q[0], q[1], INNER];
          quad(s > 0 ? left : right, [p, A, B, q], N, .10); if (abs(a) < .99 || c > .01) quad(body, [q, [q[0], q[1], REAR], [p[0], p[1], REAR], p], [-N[0], -N[1], 0], .05);
        }
      }
    }
  }
  for (const [out, s] of [[left, 1], [right, -1]]) { // 문 안쪽 판과 창
    const flat = (pts, z, c) => { const p = pts.map(([x, y]) => [x * s, y, z]); quad(out, s > 0 ? p : p.reverse(), [0, 0, 1], c); };
    flat(LEAF, INNER, .55); flat([[.07, 1.16], [.69, 1.16], [.65, 1.76], [.07, 1.76]], INNER + .004, .03); flat([[.10, .55], [.64, .55], [.67, 1.02], [.10, 1.02]], INNER + .006, .42); flat([[.10, .98], [.30, .98], [.30, 1.02], [.10, 1.02]], INNER + .012, .06);
  }
  return { names, sizes, body, left, right };
}
// 자른 삼각형들을 형상 하나로. 같은 꼭짓점은 한 번만, 묶음(몸, 왼문, 오른문)끼리는 나누지 않는다. at: 묶음마다 [첫 꼭짓점, 개수]
function toGeometry(THREE, cut, lists) {
  const g = new THREE.BufferGeometry(), index = [], list = [], at = []; let o = 0;
  for (const L of lists) { const id = new Map(), first = list.length; for (const v of L) { let k = id.get(v); if (k === undefined) { id.set(v, k = list.length); list.push(v); } index.push(k); } at.push([first, list.length - first]); }
  cut.names.forEach((name, i) => { const s = cut.sizes[i], a = new Float32Array(list.length * s); for (let v = 0; v < list.length; v++) for (let k = 0; k < s; k++) a[v * s + k] = list[v][o + k]; g.setAttribute(name, new THREE.BufferAttribute(a, s)); o += s; });
  g.setIndex(new THREE.BufferAttribute(list.length > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1));
  return { g, at };
}

// ---- 색을 칠한 상자와 막대를 한 형상으로 ----
export function builder(THREE) {
  const P = [], N = [], C = [], W = [], m = new THREE.Matrix4(), v = new THREE.Vector3(), nm = new THREE.Matrix3(), col = new THREE.Color(), e = new THREE.Euler();
  const add = (g, hex, x, y, z, rx = 0, ry = 0, rz = 0, w = 0) => {
    const q = g.index ? g.toNonIndexed() : g; m.makeRotationFromEuler(e.set(rx, ry, rz)).setPosition(x, y, z); nm.getNormalMatrix(m); col.set(hex);
    for (let i = 0; i < q.attributes.position.count; i++) { v.fromBufferAttribute(q.attributes.position, i).applyMatrix4(m); P.push(v.x, v.y, v.z); W.push(typeof w === 'function' ? w(v.x, v.y, v.z) : w); v.fromBufferAttribute(q.attributes.normal, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(col.r, col.g, col.b); }
    g.dispose(); if (q !== g) q.dispose();
  };
  return {
    box: (hex, x, y, z, w, h, d, o = {}) => add(new THREE.BoxGeometry(w, h, d), hex, x, y, z, o.rx, o.ry, o.rz, o.w),
    tube: (hex, a, b, r, w = 0, seg = 7) => { const d = [0, 1, 2].map(k => b[k] - a[k]), l = Math.hypot(...d), rx = Math.atan2(d[2], d[1]), rz = -Math.asin(max(-1, min(1, d[0] / l))); add(new THREE.CylinderGeometry(r, r, l, seg), hex, ...[0, 1, 2].map(k => (a[k] + b[k]) / 2), rx, 0, rz, w); },
    add, wheel: (hex, x, y, z, r, w, k = 0) => add(new THREE.CylinderGeometry(r, r, w, 12), hex, x, y, z, 0, 0, PI / 2, k),
    done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.lift = new Float32Array(W); g.computeBoundingSphere(); return g; },
  };
}

/** 환자실: 바닥, 벽, 천장, 왼쪽 장비장, 오른쪽 보호자 의자, 산소통, 손잡이, 들것 레일. 문이 열린 동안만 그린다 */
function room(THREE) {
  const b = builder(THREE), W = .74, z0 = -2.19, z1 = -.06, zc = (z0 + z1) / 2, len = z1 - z0, wall = 0xdfe4e2, top = 1.80;
  b.box(0x6d7a80, 0, FLOOR - .03, zc, W * 2, .06, len); b.box(0x30363a, 0, FLOOR - .06, z0 - .004, W * 2, .13, .012); // 바닥과 뒤 문턱
  for (const s of [1, -1]) b.box(wall, s * (W - .01), 1.2, zc, .02, 1.2, len);
  b.box(0xeceeea, 0, top, zc, W * 2, .02, len); b.box(wall, 0, 1.2, z1, W * 2, 1.2, .02);
  b.box(0x1c2226, .18, 1.45, z1 - .014, .52, .30, .01); // 운전실 쪽 창
  for (const s of [1, -1]) b.box(0xffffff, s * .30, top - .02, zc, .09, .02, len * .8); // 천장 등
  b.tube(0xd9a21c, [0, top - .07, z0 + .25], [0, top - .07, z1 - .25], .014); // 천장 손잡이
  // 왼쪽 장비장
  b.box(0xc9cfcd, .60, .86, zc + .1, .26, .50, len - .35); b.box(0x2c3337, .60, 1.115, zc + .1, .27, .012, len - .35);
  b.box(0xd7dcda, .62, 1.55, zc + .1, .22, .36, len - .5);
  for (let i = 0; i < 4; i++) { const z = z0 + .42 + i * .46; b.box(0x8b9498, .468, .88, z, .006, .40, .42); b.box(0x33393d, .463, .98, z, .006, .025, .12); b.box(0x6f8790, .507, 1.55, z, .006, .28, .42); }
  b.box(0x23292d, .60, 1.25, -1.62, .20, .24, .30); b.box(0x3f8f6b, .497, 1.27, -1.62, .006, .13, .20); // 환자 감시 장치
  b.box(0xb5452a, .60, 1.20, -1.05, .20, .14, .34); // 약품 상자
  for (const z of [-.50, -.36]) { b.tube(0x2f7a4f, [.60, .64, z], [.60, 1.24, z], .06, 0, 10); b.tube(0x9aa3a6, [.60, 1.24, z], [.60, 1.32, z], .02); } // 산소통
  // 오른쪽 긴 의자
  b.box(0xb9c0be, -.59, .76, zc, .28, .28, len - .5); b.box(0x2f5b8c, -.58, .93, zc, .30, .07, len - .52); b.box(0x2f5b8c, -.715, 1.22, zc, .05, .34, len - .6);
  b.tube(0xd9a21c, [-.70, 1.52, z0 + .3], [-.70, 1.52, z1 - .4], .012);
  for (const s of [1, -1]) b.box(0x8e979b, s * .20, FLOOR + .012, zc - .1, .05, .024, len - .45); // 들것 레일
  b.box(0xf2f2ec, .43, 1.62, -1.35, .07, .14, .04); b.tube(0xe5e8e6, [.43, 1.55, -1.35], [.36, 1.02, -1.35], .004); // 수액
  return b.done();
}

// 들것: 받침 높이 h에 맞춰 다리가 접힌다. 꼭짓점마다 받침을 얼마나 따라 올라가는지(lift 0 ~ 1)를 적어 둔다
const H0 = .84;
let bedRest = null; // 처음 한 번만 짓는다. 여러 대가 잇달아 서도 멈칫하지 않게
export function createStretcher(THREE, mat) {
  const kit = bedRest ||= frame(THREE), geo = kit.clone(), pos = geo.attributes.position, rest = kit.attributes.position.array, lift = kit.lift, o = new THREE.Mesh(geo, mat);
  o.name = 'ambulance-stretcher'; o.castShadow = o.receiveShadow = true; o.rotation.order = 'YXZ';
  let h = H0, dip = 0;
  return {
    o, get h() { return h; },
    /** 받침 높이(m)와 다리를 접은 만큼(실은 뒤에는 바퀴도 받침에 붙는다: up 0 ~ 1) */
    set(height, tuck = 0) {
      if (abs(height - h) < 1e-4 && tuck === dip) return; h = height; dip = tuck;
      const low = tuck * max(0, h - .30);
      for (let i = 0; i < lift.length; i++) { const y = rest[i * 3 + 1], w = lift[i]; pos.array[i * 3 + 1] = w >= 1 ? y + h - H0 : low + (w > 0 ? .12 + (y - .12) * (h - low - .20) / (H0 - .20) : y); }
      pos.needsUpdate = true;
    },
    dispose() { o.removeFromParent(); geo.dispose(); },
  };
}
function frame(THREE) {
  const b = builder(THREE), T = H0, up = 1, L = BED / 2, tube = 0xc4cacc, red = 0xd2491f, leg = (x, y) => max(0, min(1, (y - .12) / (T - .20)));
  for (const s of [1, -1]) { b.tube(tube, [s * .27, T - .05, -L], [s * .27, T - .05, L], .018, up); b.tube(0xd9a21c, [s * .29, T + .10, -.45], [s * .29, T + .10, .45], .011, up); for (const z of [-.45, 0, .45]) b.tube(tube, [s * .28, T - .04, z], [s * .29, T + .10, z], .009, up, 5); }
  for (const z of [-L, L]) b.tube(tube, [-.27, T - .05, z], [.27, T - .05, z], .018, up);
  for (const s of [1, -1]) b.tube(0x23282b, [s * .24, T - .05, -L], [s * .24, T + .08, -L - .17], .014, up); b.tube(0x23282b, [-.24, T + .08, -L - .17], [.24, T + .08, -L - .17], .017, up); // 미는 손잡이(발 쪽)
  b.box(0x30363a, 0, T - .035, 0, .52, .03, BED - .06, { w: up }); b.box(red, 0, T + .025, -.18, .50, .09, 1.50, { w: up }); b.box(red, 0, T + .045, .73, .50, .09, .42, { rx: -.12, w: up }); b.box(0xe9ebe6, 0, T + .105, .78, .40, .05, .24, { rx: -.12, w: up });
  for (const z of [-.62, -.05]) b.box(0x20262b, 0, T + .073, z, .52, .012, .06, { w: up });
  for (const s of [1, -1]) { b.tube(tube, [s * .23, .13, -.74], [s * .23, T - .07, .52], .015, leg, 6); b.tube(tube, [s * .20, .13, .74], [s * .20, T - .07, -.52], .015, leg, 6); b.tube(tube, [s * .23, .13, -.80], [s * .23, .13, .80], .013); for (const z of [-.78, .78]) { b.wheel(0x1d2124, s * .23, .075, z, .075, .035); b.box(0x8d9598, s * .23, .12, z, .05, .06, .05); } }
  for (const z of [-.78, .78]) b.tube(tube, [-.23, .13, z], [.23, .13, z], .013);
  return b.done();
}
export const GRIP = .41; // 가방 바닥에서 손잡이까지(m)
let bagRest = null;
function bag(THREE) {
  const b = builder(THREE); b.box(0xc93a1c, 0, .17, 0, .44, .32, .24); b.box(0xa82e15, 0, .17, .13, .34, .22, .05); b.box(0xe9ebe6, 0, .17, .157, .05, .13, .006); b.box(0xe9ebe6, 0, .17, .157, .13, .05, .006); b.box(0xd9dcd6, 0, .29, 0, .445, .025, .245); b.tube(0x202427, [-.09, GRIP, 0], [.09, GRIP, 0], .012); for (const s of [1, -1]) b.tube(0x202427, [s * .13, .325, 0], [s * .09, GRIP, 0], .009, 0, 5);
  return b.done();
}
export function createBag(THREE, mat) {
  const o = new THREE.Mesh(bagRest ||= bag(THREE), mat); o.name = 'ambulance-bag'; o.castShadow = true;
  return { o, dispose() { o.removeFromParent(); } }; // 형상은 다음 구급차가 또 쓴다
}

const cuts = new WeakMap(); // 형상마다 한 번만 자른다
let roomGeo = null, opened = 0;
const PLAIN = 60; // m
// 움직이는 부분의 꼭짓점을 제자리에서 옮겨 적는다: 그리기 하나로 여러 부분을 그린다
function writer(geo, rest, restN) {
  const pos = geo.attributes.position, nrm = geo.attributes.normal;
  return {
    /** from부터 count개를 행렬 m(16칸, 강체)으로. null이면 숨긴다 */
    put(m, from, count, src = rest, srcN = restN, at = from) {
      const P = pos.array, N = nrm.array;
      if (!m) P.fill(0, from * 3, (from + count) * 3);
      else for (let i = 0; i < count; i++) {
        const a = (at + i) * 3, b = (from + i) * 3, x = src[a], y = src[a + 1], z = src[a + 2], u = srcN[a], v = srcN[a + 1], w = srcN[a + 2];
        P[b] = m[0] * x + m[4] * y + m[8] * z + m[12]; P[b + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; P[b + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
        N[b] = m[0] * u + m[4] * v + m[8] * w; N[b + 1] = m[1] * u + m[5] * v + m[9] * w; N[b + 2] = m[2] * u + m[6] * v + m[10] * w;
      }
      for (const q of [pos, nrm]) { q.addUpdateRange(from * 3, count * 3); q.needsUpdate = true; }
    },
  };
}
// 올린 구간 표시는 올린 뒤에 지운다. 안 지우면 쌓인다
const once = q => { q.onUpload(function () { this.clearUpdateRanges(); }); return q; };

/** 차 없이 들것만 쓰는 곳(헬기, 걸어온 구조대)에서 openVan 자리에 놓는 빈 껍데기 */
export function noVan(THREE, x, y, z, { swing, dispose } = {}) {
  const inside = new THREE.Mesh(new THREE.BufferGeometry(), null); for (const k of ['position', 'normal', 'color']) inside.geometry.setAttribute(k, new THREE.BufferAttribute(new Float32Array(0), 3)); inside.visible = false;
  const root = new THREE.Group(); root.matrix.makeTranslation(x, y, z);
  const van = { root, inside, open: 0, swing(k) { van.open = k; swing?.(k); }, step() {}, dispose() { inside.geometry.dispose(); dispose?.(); } }; return van;
}
/** 문을 열 수 있는 구급차 한 대. veil(ag, on): 길거리 배치에서 그 차를 숨긴다 */
export function openVan(THREE, scene, ag, mat, veil) {
  const im = ag.im, src = im.rIM, slot = ag.slot, Inst = src.geometry.attributes.aSig.constructor; // 게임의 THREE 묶음에는 InstancedBufferAttribute가 없다
  if (!cuts.has(src.geometry)) { const c = cutRear(src.geometry); cuts.set(src.geometry, toGeometry(THREE, c, [c.body, c.left, c.right])); }
  const root = new THREE.Group(), sig = new Inst(new Float32Array(1), 1), pool = new Inst(new Int16Array(4), 4), color = new THREE.Color(1, 1, 1), one = new THREE.Matrix4();
  root.name = 'ambulance-open'; root.matrixAutoUpdate = false; im.getMatrixAt(slot, root.matrix); root.matrixWorldNeedsUpdate = true;
  if (im.instanceColor) im.getColorAt(slot, color);
  const { g: base, at } = cuts.get(src.geometry), g = new THREE.BufferGeometry().setIndex(base.index), rest = base.attributes.position.array, restN = base.attributes.normal.array;
  for (const k in base.attributes) g.setAttribute(k, k === 'position' || k === 'normal' ? once(base.attributes[k].clone()) : base.attributes[k]); // 나머지 꼭짓점 자료는 같이 쓴다
  g.setAttribute('aSig', sig); g.setAttribute('aPool', pool);
  const body = new THREE.InstancedMesh(g, src.material, 1), leaves = writer(g, rest, restN); body.name = 'ambulance-body'; body.setMatrixAt(0, one); body.setColorAt(0, color); body.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.2, 0), 5); body.castShadow = body.receiveShadow = true;
  root.add(body);
  const inside = new THREE.Mesh(roomGeo ||= room(THREE), mat); inside.name = 'ambulance-room'; // createGear가 그린다
  const leaf = (i, angle) => { const x = (i ? -1 : 1) * HINGE[0], c = cos(angle), s = sin(angle), m = one.elements; one.makeRotationY(angle); m[12] = x - c * x - s * HINGE[1]; m[14] = HINGE[1] + s * x - c * HINGE[1]; leaves.put(m, ...at[i + 1]); };
  scene.add(root); veil(ag, true); opened++;
  let far = false; const eye = () => globalThis.__game?.camera?.position;
  const van = {
    root, inside, open: 0,
    /** 0 닫힘 ~ 1 활짝 */
    swing(k) { van.open = k; const a = WIDE * k * k * (3 - 2 * k), b = max(0, k * 1.12 - .12), c = WIDE * b * b * (3 - 2 * b); leaf(0, -a); leaf(1, c); inside.visible = k > .01; },
    step() { // 멀리서는 열린 문이 보이지 않는다: 길거리 배치의 차로 그려 그리기를 아낀다
      const q = eye(), e = root.matrix.elements, d = q ? hypot(q.x - e[12], q.y - e[13], q.z - e[14]) : 0; if (far ? d < PLAIN - 5 : d > PLAIN) { far = !far; root.visible = !far; veil(ag, !far); }
      const v = im.sigA[slot] + 32 * (slot + 2048); if (sig.array[0] !== v) { sig.array[0] = v; sig.needsUpdate = true; } },
    dispose() { // 다른 구급차도 열려 있으면 함께 쓰는 꼭짓점 자료는 그래픽 카드에 남긴다
      root.removeFromParent(); if (--opened > 0) { for (const k in base.attributes) if (g.attributes[k] === base.attributes[k]) g.deleteAttribute(k); g.setIndex(null); } g.dispose(); body.dispose(); if (!far) veil(ag, false);
    },
  };
  van.swing(0); van.step();
  return van;
}

// 여러 대가 한꺼번에 서도 환자실, 들것, 가방은 모두 그리기 하나다. 차마다 칸 하나를 쓰고, 빈 칸은 크기가 0이다
const racks = new WeakMap(); // 재질마다 하나
function rackOf(THREE, scene, mat) {
  let R = racks.get(mat); if (R) return R;
  const size = [roomGeo ||= room(THREE), bedRest ||= frame(THREE), bagRest ||= bag(THREE)].reduce((n, g) => n + g.attributes.position.count, 0), mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat), users = [];
  mesh.name = 'ambulance-gear'; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.visible = false;
  const fit = () => { let n = users.length; while (n && !users[n - 1]) n--; users.length = n; mesh.geometry.setDrawRange(0, n * size); };
  function grow(n) {
    const g = new THREE.BufferGeometry(), old = mesh.geometry;
    for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * size * 3); if (old.attributes[k]) a.set(old.attributes[k].array); g.setAttribute(k, once(new THREE.BufferAttribute(a, 3))); }
    old.dispose(); mesh.geometry = g; R.cap = n; R.w = writer(g);
  }
  R = {
    mesh, cap: 0, w: null,
    take(user, at) {
      if (!users.some(Boolean)) { mesh.position.setFromMatrixPosition(at); mesh.updateMatrixWorld(); scene.add(mesh); }
      let i = users.indexOf(null); if (i < 0) i = users.length; if (i >= R.cap) grow(max(2, R.cap * 2)); users[i] = user; fit(); return i * size;
    },
    free(user, from) { users[users.indexOf(user)] = null; fit(); if (users.length) { R.w.put(null, from, size); R.look(); return; } mesh.removeFromParent(); mesh.geometry.dispose(); racks.delete(mat); },
    look() { mesh.visible = users.some(u => u?.shown); },
  };
  racks.set(mat, R); return R;
}
/** 환자실, 들것, 가방을 그린다. parts: 장면에 넣지 않은 메시들. 움직이거나 바뀐 것만 다시 적는다 */
export function createGear(THREE, scene, mat, van, parts) {
  const all = [van.inside, ...parts], count = all.map(o => o.geometry.attributes.position.count), R = rackOf(THREE, scene, mat), { mesh } = R, me = { shown: false }, from = [], seen = all.map(() => ''), m = new THREE.Matrix4();
  let k = R.take(me, van.root.matrix); const first = k, tint = mesh.geometry.attributes.color;
  all.forEach((o, i) => { from.push(k); tint.array.set(o.geometry.attributes.color.array, k * 3); k += count[i]; }); tint.addUpdateRange(first * 3, (k - first) * 3); tint.needsUpdate = true;
  return {
    mesh,
    step() {
      all.forEach((o, i) => {
        if (i) { o.updateMatrix(); m.copy(o.matrix); } else m.copy(van.root.matrix);
        const e = m.elements, a = o.geometry.attributes, key = o.visible ? `${e[12]},${e[13]},${e[14]},${e[8]},${e[10]},${a.position.version}` : 'x';
        if (key === seen[i]) return; seen[i] = key;
        e[12] -= mesh.position.x; e[13] -= mesh.position.y; e[14] -= mesh.position.z;
        R.w.put(o.visible ? e : null, from[i], count[i], a.position.array, a.normal.array, 0);
      });
      me.shown = all.some(o => o.visible); R.look();
    },
    dispose() { R.free(me, first); },
  };
}
