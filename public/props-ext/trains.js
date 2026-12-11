// 서울 밖 지방 선로를 달리는 열차(번들 밖, railways.js가 지방 선로를 만들 때 불러 씀). 선로 높이는 railways.js가 그린 그대로(지상은 다듬은 땅, 고가는 교대 사이 직선)
// 쓴다. 차 윗면 기준은 레일 윗면(노반 + 0.3 + 레일 0.17 m).
//   이어 달리기(run): 지방 일반 선로(standard gauge) 조각을 끝점이 같고 꺾임이 20도 안인 것끼리 이어 600 m 넘는 것만 쓴다. 터널 입구, 불러온 1.5 km 끝에서
//     run이 끝나므로 차량은 그 끝에서 한 량씩 나타나고 사라진다(터널에 들어가는 모양).
//   종류: run이 KTX 경부,호남 회랑(rail-corridors.js) 6 km 안에 나란하면 KTX 55 %, 무궁화 25 %, 화물 20 %, 다른 선로는 무궁화 55 %, 화물 45 %(추정).
//     KTX: 동력차 2 + 객차 6(약 156 m, 42 m/s), 무궁화: 디젤 기관차 + 객차 5(약 137 m, 28 m/s), 화물: 디젤 기관차 + 컨테이너 화차,시멘트 탱크 화차 10(약 160 m, 19 m/s).
//   간격: 한 번에 최대 3편, 한 편이 지나가면 15~45초 뒤 다음 편(게임 속 간격, 실제 시간표 아님, 추정). 일반 모양, 상표,글자 없음.
//   그리기 1번: 차종 6가지를 한 기하에 넣고 인스턴스 종류(iKind)와 다른 차종 꼭짓점은 꼭짓점 셰이더가 한 점으로 접는다. 밤에는 객차 창,전조등이 빛난다.
import { KTX_CORRIDORS } from './rail-corridors.js';

const iba = (T, a, n) => { if (T.InstancedBufferAttribute) return new T.InstancedBufferAttribute(a, n); const b = new T.BufferAttribute(a, n); b.isInstancedBufferAttribute = true; b.meshPerAttribute = 1; return b; };
const { hypot, sin, cos, atan2, floor, min, max, round, PI } = Math;
// 상자(가운데 x, 바닥 y, 가운데 z, 크기, 색, 차종, 밤 발광 0~1)
function box(G, x, y, z, sx, sy, sz, col, part, e = 0) {
  const X = [x - sx / 2, x + sx / 2], Y = [y, y + sy], Z = [z - sz / 2, z + sz / 2], v = (i, j, k) => [X[i], Y[j], Z[k]];
  const quad = (a, b, c, d) => { G.p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let k = 0; k < 6; k++) { G.c.push(...col); G.k.push(part); G.e.push(e); } };
  quad(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1)); quad(v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0));
  quad(v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1)); quad(v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0));
  quad(v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0)); quad(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1));
}
// z축 8각 기둥(탱크): 가운데 높이 cy, z0~z1, 반지름 r
function tank(G, cy, z0, z1, r, col, part) {
  const n = 8, ring = z => Array.from({ length: n }, (_, i) => [r * sin((i + .5) / n * 2 * PI), cy + r * cos((i + .5) / n * 2 * PI), z]);
  const A = ring(z0), B = ring(z1), tri = (a, b, c) => { G.p.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) { G.c.push(...col); G.k.push(part); G.e.push(0); } };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], B[i], B[j]); tri(A[i], B[j], A[j]); }
  for (let i = 1; i + 1 < n; i++) { tri(A[0], A[i + 1], A[i]); tri(B[0], B[i], B[i + 1]); }
}
const DK = [.05, .055, .06], GR = [.22, .23, .24], WH = [.86, .87, .88], GL = [.08, .1, .12], LAMP = [1, .95, .8], WIN = [.55, .5, .38];
// 대차 2개(바퀴 쪽은 짙은 상자): 가운데 z ±b
const bogies = (G, b, part) => { for (const z of [-b, b]) { box(G, 0, 0, z, 2.3, .85, 2.8, DK, part); for (const s of [-1, 1]) box(G, s * .95, .05, z, .12, .6, 2.2, GR, part); } };
// 객차 몸통: 길이 L, 몸통 색, 창 띠(밤에 빛남), 아래 띠
function coach(G, part, L, body, stripe) {
  box(G, 0, .95, 0, 3.0, 2.85, L - .6, body, part); box(G, 0, 3.8, 0, 2.6, .25, L - 1.2, GR, part);
  for (const s of [-1, 1]) {
    box(G, s * 1.51, 2.05, 0, .03, .78, L - 3.2, GL, part); box(G, s * 1.515, 2.12, 0, .02, .62, L - 3.6, WIN, part, 1);
    box(G, s * 1.51, 1.3, 0, .03, .22, L - .8, stripe, part);
    for (const z of [-(L / 2 - 1.4), L / 2 - 1.4]) box(G, s * 1.515, 1.0, z, .02, 2.0, .9, GL, part);
  }
  for (const z of [-(L / 2 - .15), L / 2 - .15]) box(G, 0, 1.0, z, 1.4, 2.4, .3, DK, part);
  bogies(G, L / 2 - 3.2, part);
}
// 0 KTX 동력차(22 m): 앞 6 m를 6조각으로 좁고 낮게 깎은 코, 운전석 유리, 전조등
function ktxPower(G) {
  const p = 0, L = 22, nose = 6, body = WH, band = [.16, .22, .34];
  box(G, 0, .95, -(nose / 2), 2.95, 2.9, L - nose, body, p); box(G, 0, 3.85, -2, 1.6, .25, 9, GR, p);
  for (const s of [-1, 1]) { box(G, s * 1.49, 1.25, -(nose / 2), .03, .35, L - nose, band, p); box(G, s * 1.49, 2.1, -6.5, .03, .5, 3, GL, p); }
  for (let i = 0; i < 6; i++) { const t = (i + .5) / 6, z = L / 2 - nose + i + .5, h = 2.9 * (1 - .62 * t * t), w = 2.95 * (1 - .4 * t * t); box(G, 0, .95, z, w, h, 1.02, body, p); if (i === 1 || i === 2) box(G, 0, .95 + h - .55, z, w * .8, .5, 1.04, GL, p); }
  for (const s of [-.55, .55]) box(G, s, 1.15, L / 2 - .2, .32, .18, .1, LAMP, p, 1);
  box(G, 0, .55, L / 2 - .5, 2.1, .45, 1.2, band, p);
  bogies(G, 7, p);
}
// 2 디젤 기관차(19.5 m): 양쪽 운전석, 앞 노란 띠, 지붕 기관 덮개, 전조등
function loco(G) {
  const p = 2, L = 19.5, body = [.12, .17, .27], yel = [.85, .62, .06];
  box(G, 0, 1.05, 0, 3.0, 3.0, L - .4, body, p); box(G, 0, 4.05, 0, 2.2, .3, 9, [.16, .17, .19], p);
  for (const z of [-(L / 2 - .25), L / 2 - .25]) { const s = Math.sign(z); box(G, 0, 2.5, z + s * .02, 2.6, .8, .04, GL, p); box(G, 0, 1.25, z + s * .03, 3.0, .4, .04, yel, p); for (const x of [-.8, .8]) box(G, x, 1.85, z + s * .05, .3, .2, .06, LAMP, p, s > 0 ? 1 : 0); }
  for (const s of [-1, 1]) { box(G, s * 1.51, 2.45, 7.6, .03, .7, 1.6, GL, p); box(G, s * 1.51, 2.45, -7.6, .03, .7, 1.6, GL, p); box(G, s * 1.51, 1.5, 0, .03, .25, 12, yel, p); }
  bogies(G, 6.2, p);
}
// 4 컨테이너 화차(14 m): 낮은 골격 + 40피트 컨테이너(흰색, 인스턴스 색이 칠함)
function wagonBox(G) {
  const p = 4; box(G, 0, .9, 0, 2.6, .3, 13.6, DK, p); box(G, 0, 1.2, 0, 2.44, 2.6, 12.2, [.95, .95, .95], p);
  for (const s of [-1, 1]) for (let i = 0; i <= 10; i++) box(G, s * 1.225, 1.25, -5.9 + i * 1.18, .02, 2.5, .08, [.72, .72, .72], p);
  bogies(G, 4.6, p);
}
// 5 시멘트 탱크 화차(14 m): 골격 + 회색 8각 탱크 + 위 투입구
function wagonTank(G) {
  const p = 5; box(G, 0, .9, 0, 2.6, .3, 13.6, DK, p); tank(G, 2.55, -6, 6, 1.35, [.62, .63, .62], p);
  for (const z of [-3, 0, 3]) box(G, 0, 3.85, z, .7, .2, .7, [.45, .46, .46], p);
  bogies(G, 4.6, p);
}
const CARS = [ktxPower, (G) => coach(G, 1, 18.7, WH, [.16, .22, .34]), loco, (G) => coach(G, 3, 23.5, [.78, .75, .66], [.36, .07, .06]), wagonBox, wagonTank];
const LEN = [22, 18.7, 19.5, 23.5, 14, 14], GAP = .8;
const SPEC = { ktx: { v: 42, cars: [0, 1, 1, 1, 1, 1, 1, -1] }, mugunghwa: { v: 28, cars: [2, 3, 3, 3, 3, 3] }, freight: { v: 19, cars: [2, 4, 4, 5, 4, 4, 5, 5, 4, 4, 5] } };
// 컨테이너 색: 파랑, 녹슨 빨강, 회색, 초록, 주황, 흰색
const BOX = [[.12, .25, .5], [.45, .12, .08], [.4, .42, .44], [.12, .32, .17], [.7, .3, .1], [.85, .85, .85]];
// murmur3 마무리 섞기
const H = (a, b) => { let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca77) ^ 0x2545f491) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 8) / 16777216; };

// 조각들(각 [[x, z, y], ...])을 이어 달리기로: 끝점(0.1 m)이 같고 꺾임 20도 안인 다음 조각 중 가장 곧은 것
export function buildRuns(segs, minLen = 600) {
  const key = p => round(p[0] * 10) + ',' + round(p[1] * 10), E = new Map(), used = new Uint8Array(segs.length), runs = [];
  segs.forEach((s, i) => { if (s.length < 2) { used[i] = 1; return; } for (const end of [0, 1]) { const k = key(end ? s[s.length - 1] : s[0]); (E.get(k) || E.set(k, []).get(k)).push([i, end]); } });
  const dir = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1; return [dx / l, dz / l]; };
  const grow = pts => {
    for (;;) {
      const n = pts.length, d = dir(pts[n - 2], pts[n - 1]); let best = null, bc = .94;
      for (const [j, end] of E.get(key(pts[n - 1])) || []) {
        if (used[j]) continue; const s = segs[j], q = end ? [s[s.length - 1], s[s.length - 2]] : [s[0], s[1]], e = dir(q[0], q[1]), c = d[0] * e[0] + d[1] * e[1];
        if (c > bc) { bc = c; best = [j, end]; }
      }
      if (!best) return; used[best[0]] = 1; const s = segs[best[0]], add = best[1] ? s.slice().reverse() : s;
      for (let i = 1; i < add.length; i++) pts.push(add[i]);
    }
  };
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue; used[i] = 1;
    const pts = segs[i].slice(); grow(pts); pts.reverse(); grow(pts);
    const D = new Float64Array(pts.length); for (let k = 1; k < pts.length; k++) D[k] = D[k - 1] + hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    const L = D[pts.length - 1]; if (L < minLen) continue;
    // KTX 회랑: 중간점이 회랑 꺾은선 6 km 안이고 처음,끝을 잇는 방향이 그 구간과 나란(|cos| > .7)
    const m = pts[pts.length >> 1], [ux, uz] = dir(pts[0], pts[pts.length - 1]); let ktx = false;
    for (const [, P] of KTX_CORRIDORS) for (let k = 0; k + 3 < P.length && !ktx; k += 2) {
      const ax = P[k], az = P[k + 1], bx = P[k + 2], bz = P[k + 3], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = max(0, min(1, ((m[0] - ax) * dx + (m[1] - az) * dz) / l2));
      if (hypot(m[0] - ax - dx * t, m[1] - az - dz * t) < 6000 && Math.abs(ux * dx + uz * dz) / Math.sqrt(l2) > .7) ktx = true;
    }
    runs.push({ pts, D, L, ktx });
  }
  return runs;
}

export function createTrains({ THREE, scene }) {
  const G = { p: [], c: [], k: [], e: [] }; for (const f of CARS) f(G);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3));
  geo.setAttribute('aPart', new THREE.Float32BufferAttribute(G.k, 1)); geo.setAttribute('aE', new THREE.Float32BufferAttribute(G.e, 1));
  geo.computeVertexNormals();
  const CAP = 36, kindA = iba(THREE, new Float32Array(CAP), 1); geo.setAttribute('iKind', kindA);
  const uNight = { value: 0 }, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .15 });
  mat.onBeforeCompile = s => {
    s.uniforms.uNight = uNight;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPart;\nattribute float iKind;\nattribute float aE;\nvarying float vE;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = aE;\nif (abs(aPart - iKind) > .5) transformed = vec3(0.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;\nvarying float vE;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vE * uNight * 1.8;');
  };
  mat.customProgramCacheKey = () => 'trains-part';
  const mesh = new THREE.InstancedMesh(geo, mat, CAP);
  mesh.name = 'regional-trains'; mesh.count = 0; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor = iba(THREE, new Float32Array(CAP * 3).fill(1), 3);
  scene.add(mesh);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), EU = new THREE.Euler(0, 0, 0, 'YXZ'), ONE = new THREE.Vector3(1, 1, 1);
  let runs = [], trains = [], px = NaN, pz = NaN, nextT = 0, now = 0, nSp = 0, raf = 0, last = 0, dead = false;
  const stats = { runs: 0, ktxRuns: 0, spawned: { ktx: 0, mugunghwa: 0, freight: 0 }, active: 0, cars: 0 };
  // run 위 거리 s의 점 [x, y(레일 윗면), z]
  const at = (r, s) => {
    const D = r.D, n = D.length; s = max(0, min(r.L, s)); let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (D[m] <= s) lo = m; else hi = m; }
    const a = r.pts[lo], b = r.pts[hi], f = (s - D[lo]) / ((D[hi] - D[lo]) || 1);
    return [a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f + .47, a[1] + (b[1] - a[1]) * f];
  };
  const spawn = () => {
    const C = runs.filter(r => r.L >= 600); if (!C.length) return false;
    let w = H(++nSp, round(now * 10)) * C.reduce((t, r) => t + r.L, 0), r = C[0];
    for (const c of C) { w -= c.L; if (w <= 0) { r = c; break; } }
    const a = r.pts[0], b = r.pts[r.pts.length - 1], dir = hypot(a[0] - px, a[1] - pz) >= hypot(b[0] - px, b[1] - pz) ? 1 : -1;
    const u = H(nSp, 7), kind = r.ktx ? (u < .55 ? 'ktx' : u < .8 ? 'mugunghwa' : 'freight') : u < .55 ? 'mugunghwa' : 'freight', sp = SPEC[kind];
    let off = 0; const cars = sp.cars.map((c, i) => { const part = c < 0 ? 0 : c, L = LEN[part], o = off + L / 2; off += L + GAP; return { part, flip: c < 0, L, o, col: part === 4 ? BOX[floor(H(nSp, i + 11) * BOX.length)] : null }; });
    trains.push({ r, dir, u: 0, v: sp.v, kind, cars, len: off });
    stats.spawned[kind]++; return true;
  };
  const tick = dt => {
    now += dt;
    if (Number.isFinite(px)) {
      trains = trains.filter(t => { const h = at(t.r, t.dir > 0 ? t.u : t.r.L - t.u); return t.u - t.len < t.r.L && hypot(h[0] - px, h[2] - pz) < 3000; });
      if (trains.length < 3 && now >= nextT && runs.length) { nextT = now + (spawn() ? 15 + 30 * H(nSp, 3) : 5); }
    }
    uNight.value = { night: 1, sunset: .5 }[globalThis.__game?.env?.tod] || 0;
    let n = 0;
    for (const t of trains) {
      t.u += t.v * dt;
      for (const c of t.cars) {
        const uc = t.u - c.o; if (uc < c.L * .35 || uc > t.r.L - c.L * .35 || n >= CAP) continue;
        const sf = t.dir > 0 ? uc + c.L * .35 : t.r.L - uc - c.L * .35, sb = t.dir > 0 ? uc - c.L * .35 : t.r.L - uc + c.L * .35;
        // 방향,기울기는 앞뒤 대차 점, 몸통 가운데는 선로 위 점(대차 중점은 곡선,이음 꺾임에서 안쪽으로 b²/8R만큼 들어간다)
        const f = at(t.r, sf), b = at(t.r, sb), cp = at(t.r, t.dir > 0 ? uc : t.r.L - uc), dx = f[0] - b[0], dy = f[1] - b[1], dz = f[2] - b[2], h = hypot(dx, dz) || 1;
        EU.set(-atan2(dy, h), atan2(dx, dz) + (c.flip ? PI : 0), 0);
        mesh.setMatrixAt(n, M.compose(V.set(cp[0], cp[1], cp[2]), Q.setFromEuler(EU), ONE));
        kindA.array[n] = c.part; const cl = c.col || [1, 1, 1]; mesh.instanceColor.array.set(cl, n * 3); n++;
      }
    }
    mesh.count = n; stats.active = trains.length; stats.cars = n;
    mesh.instanceMatrix.needsUpdate = true; kindA.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
  };
  const loop = ts => { raf = 0; if (dead) return; const dt = last ? min(.1, (ts - last) / 1000) : 0; last = ts; tick(dt); if (runs.length || trains.length) raf = requestAnimationFrame(loop); else last = 0; };
  const kick = () => { if (!raf && !dead && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(loop); };
  return {
    stats, mesh, tick, get trains() { return trains; }, get runs() { return runs; },
    // railways.js가 지방 선로를 다시 만들 때: 각 조각 [[x, z, 노반 높이], ...]
    setTracks(segs) { runs = buildRuns(segs); stats.runs = runs.length; stats.ktxRuns = runs.filter(r => r.ktx).length; kick(); },
    setPlayer(x, z) { px = x; pz = z; kick(); },
    // 열차와 시계를 처음으로(시험: 실제 시간으로 돈 rAF 몫을 지움)
    reset() { trains = []; now = 0; nSp = 0; nextT = 0; last = 0; mesh.count = 0; },
    dispose() { dead = true; if (raf) cancelAnimationFrame(raf); mesh.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
}
