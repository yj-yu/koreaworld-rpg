// 거리 소품 공용부, 메인 스레드 절차 배치(워커 무수정)용 청크 캐시, 격자 색인, InstancedMesh 관리
// 쓰는 곳: public/props의 street-poles.js, civic-props.js, alley-pots.js와 src/projecting-signs.js, src/wall-units.js. 지연 청크 진입점은 src/street-props-bundle.js
//
// createStreetProps({ scene, streamer, coll, isLowSpec, geometry, material, maxCount, radius: [기본, 저사양], move, target, compute, write, onRebuild })
//   compute(ctx) → 청크 하나의 배치 결과 배열(또는 null). 청크마다 한 번만 부른다(캐시).
// 생성기 함수(function*)여도 됨: 중간중간 yield하면 공용부가 프레임당 시간 예산(SLICE ms) 안에서만 진행시키고
//          다음 프레임에 이어 감(return 값이 결과). 무거운 청크 하나가 한 프레임을 넘기지 않게 하는 용도
//     ctx = { tx, tz, own, coll, roads, blds, bAt, shop, H, ter }  ([BLDG-A5j] H = heightAt, ter(x, z) = 지형 타일 로딩 여부)
//       own   : 이 청크의 roadSegs , coll : 이 청크 collider 원본 목록 , roads : 이웃 3×3 roadSegs(노면,교차로 판정용)
//       blds  : 이웃 3×3 collider 건물 항목(옥상 부속 bx,물탱크 tank 제외, 지상 배치 결과 불변을 해시로 확인)
//       bAt(x, z) : blds 20m 격자 조회(경계 상자 ±0.4m로 넣음 → 0.4m 여유 판정도 한 칸 조회로 충분)
//       shop  : target 'shop' 또는 withShop일 때 이 청크 1층 상가 띠 메시 geometry(정점 A,B,C,D 4개씩 = 한 면), 없으면 null
//   write(item, i, mesh) : 인스턴스 i에 행렬,색,morph를 씀(재배치 때 반경 안 항목마다)
//   onRebuild(placed, x, z, radius) : 선택, 인스턴스 외 부가 버퍼(예: 전선) 갱신
//   항목은 { x, z, … } (반경 판정에 x*z 사용)
// 대상 청크(target): 'road'(기본) roadSegs가 있는 청크, 'shop' 상가 띠 메시가 있는 청크, 'coll' collider가 있는 청크만 compute, 'land' 모든 청크(숲 바닥)
// 무효화: 이웃 3×3마다 첫 roadSeg 객체,길 수,collider 배열 객체,지형 타일 로딩 여부, 이 청크 shop geometry 중 하나라도 바뀌면 그 청크만 다시 compute
//   (서명은 복사 없이 비교, 이웃 목록 복사,격자는 실제 재계산 청크만)
// 분산: 재배치 한 번에 새 청크 compute는 1개, 남으면 다음 프레임에 이어서(pending). 그 1개도 이웃 목록,격자,compute(생성기면) 단계를
// 프레임당 SLICE ms(기본 3, 저사양 2, 모든 소품 모듈 합계)까지만 진행, 끝나기 전엔 그 청크의 이전 결과(없으면 빈 것)를 씀
// 재배치 조건: 반경 변경, move(m) 이상 이동, 청크 커밋 수 변화 후 0.5초
// 반환: { mesh, update(dt, pos), items, dispose(extra?) }, 디버그용 stats,cache 노출 제거(DECISIONS, −77B)
// 보조: pip(x, z, pts), gridIndex(items, box), hash(x, z), key(i, j), CELL(20), CS(500)
import * as THREE from './three-ns.js';
import { uploadPrefix } from './instance-prefix.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { hypot as Mhypot } from './hyp.js';
export { Mhypot };
export const { max: Mmax, min: Mmin, round: Mround, abs: Mabs, atan2: Matan2, floor: Mfloor } = Math; // Math 별칭, 소품 번들 모듈 공용(같은 내장 함수, 번들 한 곳에서 한 번, 출력 동일)

export const CELL = 20, CS = 500;
export const key = (i, j) => i * 100003 + j;
export const hash = (x, z) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Mfloor(s); };

export function pip(x, z, P) {
  let inside = false;
  for (let i = 0, j = P.length / 2 - 1; i < P.length / 2; j = i++) {
    const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

// 6개 소품 모듈 공용 보조(중복 제거, 식,연산 순서는 원래와 같음, 배치 해시 동일 확인)
//   segD: 점-선분 거리, run: 생성기 끝까지 실행, isBldg: 지상 건물 충돌체(옥상 부속,물탱크 제외)
//   ring(P, H?): 다각형 [중심 x, z, 면적×2(부호), 꼭짓점 수, (H 주면) 꼭짓점 지반 합, 최저 지반]
export const segD = (x, z, ax, az, bx, bz, dx = bx - ax, dz = bz - az, t = Mmax(0, Mmin(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)))) => Mhypot(x - ax - t * dx, z - az - t * dz);
// edge(P, i, n): i번 변 [xi, zi, dx, dz, 길이, xj, zj]
export const edge = (P, i, n, j = (i + 1) % n, xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1], dx = xj - xi, dz = zj - zi) => [xi, zi, dx, dz, Mhypot(dx, dz), xj, zj];
export const run = it => { let r; while (!(r = it.next()).done); return r.value; };
export const isBldg = b => !b.tank && !b.ledge && b.bx === undefined && b.pts?.length >= 6; // 병합: main FUN-10 발코니 디딤판(ledge, 4점,k 없음)은 건물 아님(A5aq 회귀, 캐노피,주차선 등 생략되던 것)
export function ring(P, H) {
  const n = P.length >> 1;
  let cx = 0, cz = 0, s = 0, gs = 0, gmin = Infinity;
  for (let i = 0; i < n; i++) {
    const x = P[i * 2], z = P[i * 2 + 1], j = (i + 1) % n;
    cx += x; cz += z; s += x * P[j * 2 + 1] - P[j * 2] * z;
    if (H) { const g = H(x, z); gs += g; gmin = Mmin(gmin, g); }
  }
  return [cx / n, cz / n, s, n, gs, gmin];
}
// 길 세그먼트 격자(경계 상자 ±(폭/2 + pad), c ≤ maxC, 칸 C m): 반환 on(x, z, d, hi, lo, noBridge) = c가 lo~hi인 길(noBridge면 다리 제외)의 중심선 거리 < 폭/2 + d
export function* roadIndex(roads, maxC, C, pad = 0) { // pad: 조회 여유를 상자에도(입간판 +0.3m, civic 판과 같은 격자 판정)
  const segs = [];
  for (const r of roads) { if (r.c <= maxC && r.pts?.length > 1) for (let i = 1; i < r.pts.length; i++) segs.push([...r.pts[i - 1], ...r.pts[i], r.w / 2, r.c, r.bridge]); if (segs.length % 64 < 2) yield; }
  const at = yield* gridSteps(segs, ([ax, az, bx, bz, hw]) => [Mmin(ax, bx) - (hw + pad), Mmin(az, bz) - (hw + pad), Mmax(ax, bx) + (hw + pad), Mmax(az, bz) + (hw + pad)], C);
  // Plain loop: this is asked tens of thousands of times for one tile, and unpacking each segment made an array iterator a time.
  return (x, z, d = 0, hi = 9, lo = 0, nb) => {
    const L = at(x, z);
    for (let i = 0; i < L.length; i++) {
      const s = L[i];
      if (s[5] >= lo && s[5] <= hi && !(nb && s[6]) && segD(x, z, s[0], s[1], s[2], s[3]) < s[4] + d) return true;
    }
    return false;
  };
}
// 지면 소품 바닥 높이: 실제 워커 road 메시(노면,보도,연석, makeGeo가 CPU 배열 유지, 추가 메모리 0) 삼각형 중 위에서 본 포함 최댓값,
//   지형 + 3m 넘는 고가 상판 제외(경사 횡단면에서 중심선 높이로 들린 보도는 1~2m 위일 수 있음), 없으면 지형. G = 이웃 3×3 road geometry(ctx.rm), 이 청크 ±12m 삼각형만 색인
// 반환 floor(pts): 점들 중 최저 바닥, 차가 0.25m 넘으면 NaN(경사,턱 걸침 → 생략). 이전 B17은 중심선,DEM으로 보도를 다시 추정해 교차로 절단,c3/c4에서 어긋남(4차 재리뷰 important 1)
// 같은 청크,같은 도로 메시 목록,같은 높이 함수면 레이어(입간판, 골목 화분, 가게 앞) 사이에 색인 하나를 함께 쓴다(결과 같음, 할당만 줄임)
// One tile's index was 3 to 6 MB of small arrays, and up to 24 tiles (with the shapes of chunks that had long gone) stayed for good.
// Now it is flat numbers, and it goes as soon as the layers of a tile have been laid out.
// The shared list of a tile's neighbours (NB, below) goes the same way: another 7 MB after a drive.
const GI = new Map(), NB = new Map(), GI_REST = 15000;
let giTimer = 0;
function giSweep() {
  const old = performance.now() - GI_REST; giTimer = 0;
  for (const M of [GI, NB]) for (const [k, e] of M) if (e.t < old) M.delete(k);
  giWait();
}
function giWait() { if (GI.size + NB.size && !giTimer) { giTimer = setTimeout(giSweep, GI_REST); giTimer.unref?.(); } }
// Moves a shared job on until its value is there. A generator that threw is finished for good and only answers undefined, so the
// entry goes with it: whoever holds it sees the same error, and the next try starts the work again.
function* share(M, k, e) {
  while (!e.v) {
    if (e.err) throw e.err;
    e.t = performance.now();
    let r;
    try { r = e.j.next(); } catch (err) { e.err = err; if (M.get(k) === e) M.delete(k); throw err; }
    if (r.done) { e.v = r.value; e.j = null; } else yield;
  }
  e.t = performance.now();
}
export function* groundIndex(G, H, tx, tz) {
  const k = tx + ',' + tz; let e = GI.get(k);
  if (!e || e.H !== H || e.G.length !== G.length || e.G.some((g, i) => g !== G[i])) { GI.delete(k); GI.set(k, e = { G: G.slice(), H, j: groundIndexG(G, H, tx, tz), v: null, t: 0 }); while (GI.size > 24) GI.delete(GI.keys().next().value); }
  giWait();
  yield* share(GI, k, e);
  return e.v;
}
function* groundIndexG(G, H, tx, tz) {
  const C = 8, x0 = tx * CS - 12, z0 = tz * CS - 12, x1 = x0 + CS + 24, z1 = z0 + CS + 24, packs = G.map(g => [g.attributes.position.array, g.index.array]);
  // T: 5 numbers a triangle, [shape and first index, cells its box covers]
  let T = new Int32Array(5 * 4096), n = 0, i0 = Infinity, j0 = Infinity, i1 = -Infinity, j1 = -Infinity, base = 0;
  for (const [P, I] of packs) {
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3, bx0 = Mmin(P[a], P[b], P[c]), bz0 = Mmin(P[a + 2], P[b + 2], P[c + 2]), bx1 = Mmax(P[a], P[b], P[c]), bz1 = Mmax(P[a + 2], P[b + 2], P[c + 2]);
      if (bx1 > x0 && bx0 < x1 && bz1 > z0 && bz0 < z1) {
        if (n === T.length) { const t = new Int32Array(n * 2); t.set(T); T = t; }
        const u = T[n + 1] = Mfloor(bx0 / C), v = T[n + 2] = Mfloor(bz0 / C), U = T[n + 3] = Mfloor(bx1 / C), V = T[n + 4] = Mfloor(bz1 / C);
        T[n] = base + i; n += 5;
        i0 = Mmin(i0, u); j0 = Mmin(j0, v); i1 = Mmax(i1, U); j1 = Mmax(j1, V);
      }
      if (i % 3000 < 3) yield;
    }
    base += I.length;
  }
  // Cells in rows: first[cell] to first[cell + 1] are the triangles that touch it.
  const w = n ? j1 - j0 + 1 : 0, first = new Uint32Array((n ? (i1 - i0 + 1) * w : 0) + 1);
  for (let t = 0; t < n; t += 5) { for (let i = T[t + 1]; i <= T[t + 3]; i++) for (let j = T[t + 2]; j <= T[t + 4]; j++) first[(i - i0) * w + j - j0]++; if (t % 5120 === 0) yield; }
  for (let c = 0, sum = 0; c < first.length; c++) first[c] = sum += first[c];
  const list = new Uint32Array(first[first.length - 1]);
  for (let t = 0; t < n; t += 5) { for (let i = T[t + 1]; i <= T[t + 3]; i++) for (let j = T[t + 2]; j <= T[t + 4]; j++) list[--first[(i - i0) * w + j - j0]] = T[t]; if (t % 5120 === 0) yield; }
  T = null;
  const g = (x, z, h = H(x, z)) => {
    const i = Mfloor(x / C) - i0, j = Mfloor(z / C) - j0; let m = h;
    if (!(i >= 0 && j >= 0 && j < w && i <= i1 - i0)) return m;
    for (let l = first[i * w + j], e = first[i * w + j + 1]; l < e; l++) {
      let k = list[l], q = 0; while (k >= packs[q][1].length) k -= packs[q++][1].length;
      const [P, I] = packs[q], a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3;
      const d = (P[b + 2] - P[c + 2]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 2] - P[c + 2]), u = ((P[b + 2] - P[c + 2]) * (x - P[c]) + (P[c] - P[b]) * (z - P[c + 2])) / d, v = ((P[c + 2] - P[a + 2]) * (x - P[c]) + (P[a] - P[c]) * (z - P[c + 2])) / d, y = u * P[a + 1] + v * P[b + 1] + (1 - u - v) * P[c + 1];
      if (u >= 0 && v >= 0 && u + v <= 1 && y < h + 3) m = Mmax(m, y);
    }
    return m;
  };
  // No array per call: the lowest and highest point in one loop (Math.min and max of two give the same as of the whole list, NaN and -0 included).
  return P => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < P.length; i++) { const p = P[i], y = g(p[0], p[1]); lo = Mmin(lo, y); hi = Mmax(hi, y); } return hi - lo > 0.25 ? NaN : lo; };
}
// 색 부품 [geometry, rgb, x, y, z] 목록 → 지오메트리 하나(비색인 부품이 있으면 전부 비색인). fold [k, x, y, z]: k번 부품부터 정점을 한 점으로 접고 morph 0번(상대값)이 펼친 위치
export function mergeParts(parts, fold) {
  const flat = parts.some(([g]) => !g.index);
  let n = 0, k0 = 0;
  const gs = parts.map(([g, rgb, x = 0, y = 0, z = 0], i) => {
    if (flat && g.index) g = g.toNonIndexed();
    g.translate(x, y, z); g.deleteAttribute('uv');
    const c = new Float32Array(g.attributes.position.count * 3);
    for (let j = 0; j < c.length; j++) c[j] = rgb[j % 3];
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    if (fold && i === fold[0]) k0 = n;
    n += g.attributes.position.count;
    return g;
  });
  const m = mergeGeometries(gs, false);
  gs.forEach(g => g.dispose());
  if (fold) {
    const [, fx, fy, fz] = fold, pos = m.attributes.position, d = new Float32Array(pos.count * 3);
    for (let i = k0; i < pos.count; i++) { d[i * 3] = pos.getX(i) - fx; d[i * 3 + 1] = pos.getY(i) - fy; d[i * 3 + 2] = pos.getZ(i) - fz; pos.setXYZ(i, fx, fy, fz); }
    m.morphAttributes.position = [new THREE.BufferAttribute(d, 3)];
    m.morphTargetsRelative = true;
  }
  return m;
}

// box(it) → [x0, z0, x1, z1]; 반환 (x, z) → 그 칸 항목 배열
//   gridSteps: 같은 색인을 256항목마다 yield하며 만드는 생성기(return = 조회 함수), 시간 분할 compute 안에서 yield*로 사용
// Two passes: count the items of each cell, then fill arrays of exactly that size. Arrays grown by push over many frames reached
// the old generation, and every miss handed out a new empty array. Same cells, same order of items.
const NONE = Object.freeze([]);
export function* gridSteps(items, box, C = CELL) { // C: 칸 크기(civic은 워커와 같은 25m)
  if (!Array.isArray(items)) items = Array.from(items);
  const N = items.length, B = new Float64Array(N * 4), g = new Map();
  for (let n = 0; n < N; n++) {
    const b = box(items[n]), o = n * 4, i0 = B[o] = Mfloor(b[0] / C), j0 = B[o + 1] = Mfloor(b[1] / C), i1 = B[o + 2] = Mfloor(b[2] / C), j1 = B[o + 3] = Mfloor(b[3] / C);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = key(i, j); g.set(k, (g.get(k) || 0) + 1); }
    if ((n + 1) % 256 === 0) yield;
  }
  const put = new Map();
  for (const [k, c] of g) g.set(k, new Array(c));
  for (let n = 0; n < N; n++) {
    const o = n * 4, it = items[n];
    for (let i = B[o]; i <= B[o + 2]; i++) for (let j = B[o + 1]; j <= B[o + 3]; j++) { const k = key(i, j), a = g.get(k), m = put.get(k) || 0; a[m] = it; put.set(k, m + 1); }
    if ((n + 1) % 1024 === 0) yield;
  }
  return (x, z) => g.get(key(Mfloor(x / C), Mfloor(z / C))) || NONE;
}
// 공용 프레임 예산: 같은 프레임(한 번의 동기 tick)에 도는 모든 소품 모듈이 SLICE ms 하나를 나눠 씀(모듈마다 따로 3ms면 6종 합계가 18ms까지 감).
//   첫 재배치가 마감 시각을 정하고, tick이 끝나면(마이크로태스크) 초기화. 마감이 지나면 새 분할 단계,전체 재배치는 다음 프레임으로(결과는 같고 시점만 늦음)
// 생성 직후 첫 렌더 1회는 비어 있어도(인스턴스 0,그리기 범위 0, 드로콜 없음) 컬링 없이 렌더 목록에 넣어 지오메트리,텍스처를 GPU에 올림.
//   처음 보일 때 올리면 renderer.info.memory가 배치가 끝나는 아무 프레임에 +1 → perf 'Avatar geometry leak +1' 간헐 실패(아바타 측정 두 시점 사이에 소품이 처음 보임)
//   frustumCulled = false 동안(첫 렌더 전)은 숨기지 않음: 보임 갱신은 `count > 0 || !o.frustumCulled`
// 새 모양과 세 버전(디테일, 일반, 멀리)은 번들 밖 public/props/shop-alley-dress.js가 입힌다. 받기 전과 노드 검사에서는 stub 상자
export const stub = () => new THREE.BoxGeometry(.001, .001, .001);
export const dress = (api, kind, o, arg) => {
  const u = globalThis.document?.baseURI, off = api.dispose;
  let on, dead;
  if (u) import(/* @vite-ignore */ new URL('props/shop-alley-dress.js', u).href).then(m => { if (!dead) on = m[kind](THREE, api, o, arg); }).catch(e => console.warn('[props]', kind, e.message));
  api.dispose = e => { dead = 1; on?.dispose(); on = null; off(e); };
  return api;
};
export const warm = o => { o.visible = true; o.frustumCulled = false; o.onBeforeRender = () => { o.frustumCulled = true; delete o.onBeforeRender; }; };
// shared with streetlights and bus stops (src/props), so all placement jobs of one frame take the same few ms, not a few ms each
const F = globalThis.__koopF ||= { end: 0, tok: 0, at: 0 };
// 굶음 방지(재리뷰3 important 4): 예산이 없어 못 돈 모듈이 F.tok(차례표)을 잡으면, 다음 프레임엔 그 모듈이 돌 때까지 다른 모듈은 시작하지 않음
//   → 호출 순서가 고정이어도 기다리는 모듈들이 차례로 첫 예산을 받음(라운드로빈). 차례 주인이 1초 넘게 update되지 않으면(해제,호출 중단) 차례표 무효
const frameEnd = ms => F.end || (queueMicrotask(() => { F.end = 0; }), F.end = performance.now() + ms + (globalThis.__koopWork?.extra || 0)); // behind the loading screen the street is filled in sooner
// Advance at least once even if another layer has spent this frame's budget.
export function stepPlacement(steps, ms) {
  const end = ms === Infinity ? Infinity : frameEnd(ms);
  let result;
  do {
    result = steps.next();
  } while (!result.done && performance.now() <= end);
  return result;
}
const late = () => F.end && performance.now() >= F.end;
export const gridIndex = (items, box) => run(gridSteps(items, box));

// material 기본 = vertexColors Lambert. write 기본: 항목에 s(크기)가 있으면 위치,yaw,크기 compose, 없으면 yaw 회전+위치,
// col이 있으면 instanceColor, morph(키 이름)를 주면 그 키가 참인 항목에 morph 0번 = 1(텍스처는 maxCount 행으로 미리 할당). alias(items와 같은 배열을 돌려주던 별칭 getter, 읽는 곳 없음) 제거, 출력 동일 축약
// 청크별 이웃 3×3 공용 입력 { roads, blds, bAt, rd }, 모든 소품 레이어가 나눠 씀(전에는 레이어마다 같은 목록,격자를 따로 만들고 길 색인도 4번).
//   키 = 청크, 유효 = 레이어 서명의 3×3 부분(sig 1~36번: 칸마다 첫 길,길 수,collider 배열,지형)이 같을 때. 진행 중 작업도 공유(먼저 온 레이어가 진행, 나머지는 이어 받음)
//   rd = 길 색인 하나(c ≤ 9, 상자 ±(폭/2 + 0.3)): 쓰는 곳은 모두 hi(5,6),다리 제외를 조회 인자로 줌 → 거리,등급 판정이 정확해 전 레이어별 색인(c ≤ 5,6, pad 0,0.3)과 결과 같음
//   어느 레이어든 반경 밖(+2칸)으로 지우는 청크면 함께 지움(공용 입력은 재계산할 때만 쓰므로 지워져도 다시 만들 뿐)
export function atPorch({ porch }, x, z, pad) {
  return porch && Mhypot(x - porch[0], z - porch[1]) < porch[2] + pad;
}

export function createStreetProps({ scene, streamer, coll, isLowSpec, heightAt, geometry, material = new THREE.MeshLambertMaterial({ vertexColors: true }), maxCount, compact, radius: [R_HI, R_LO], move, target = 'road', withShop, ground, stamp, compute, write, onRebuild, morph, mo = { morphTargetInfluences: [0] }, col, shadow = true, onDispose }) {
  const useShop = target === 'shop';
  // Only opt in layers which rewrite every occupied slot on placement.
  // A port or historic district may have tens of thousands of slots yet
  // stay empty for a whole trip. Morph atlases require a fixed row count.
  const mesh = new THREE.InstancedMesh(geometry, material, compact && !morph ? Mmin(128, maxCount) : maxCount);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
  write ||= (it, i) => {
    mesh.setMatrixAt(i, it.s ? m4.compose(v.set(it.x, it.y, it.z), q.setFromAxisAngle(up, it.yaw), sc.set(...it.s)) : m4.makeRotationY(it.yaw).setPosition(it.x, it.y, it.z));
    if (it.col) mesh.setColorAt(i, c.setRGB(...it.col));
    if (morph) { mo.morphTargetInfluences[0] = it[morph] ? 1 : 0; mesh.setMorphAt(i, mo); }
  };
  if (morph) mesh.setMorphAt(0, mo).morphTexture.needsUpdate = true; // count = maxCount인 지금, setMorphAt은 첫 호출 때 그 순간 count 행으로 텍스처를 만든다
  // needsUpdate: 새 DataTexture는 version 0이라 warm 첫 렌더에 올라가지 않고 첫 배치(rebuild) 뒤 렌더에 올라가 GPU 텍스처 수가 그때 +1(perf 아바타 54→55 간헐)
  mesh.count = 0;
  mesh.receiveShadow = shadow; // 실외기는 false
  if (col) mesh.setColorAt(0, c);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  scene.add(mesh);
  warm(mesh); //

  const cache = new Map();
  let bx, bz, lastCommit, sinceRebuild = Infinity, radius = 0, disposed = false, placed = [], budget = 0, pending = false, deadline = 0, fresh = false, due = false, held = false;
  const ter = (x, z) => streamer.hasTerrainAt(x, z);
  const roadsOf = (tx, tz) => [...streamer.roadWaysAround(tx * CS + CS / 2, tz * CS + CS / 2, 1)];
  const collOf = (tx, tz) => coll.byChunk?.get(`${tx},${tz}`) || [];
  // 청크별 상가 띠(mats.shop) 메시 geometry: root 아래 청크 그룹 중 mat 메시(경계 구 중심 → 청크)

  // [B7,리뷰 important 4] 서명: 이웃 3×3마다 (첫 roadSeg 객체, 길 수, collider 배열 객체, 지형 타일 로딩 여부) + 이 청크에 닿는 도로 메시 목록, 같은 개수로 교체돼도,
  // 지형이 미로딩→로딩으로 바뀌어도(후보가 인접 타일에 놓일 수 있음) 다시 compute. 5차 재리뷰 important 2: 이웃 Mid 도로 메시만 로드,교체,해제돼도
  //   (roadSegs,collider는 Near 전용이라 그대로) groundIndex 바닥이 바뀌므로 그 메시들(rm) 목록을 서명 끝에 붙여 양방향 무효화. 서명은 복사 없이 순회만(리뷰 nit 2)
  // 6차 재리뷰: 경계 구 중심 키 추정은 소유 청크와 달라 같은 키 충돌로 메시가 빠졌음(c_7_5,c_7_6) → 키 없이 경계 구가 이 청크 ±12m(groundIndex 색인 창)에 닿는 도로 메시 전부.
  //   지면 높이를 쓰는 레이어(ground: 입간판,골목 화분)만, 나머지는 rm 빈 배열(서명 불변)
  function signature(tx, tz, shop, rm) {
    const sig = [stamp ? stamp() : shop]; // stamp: what else a layer without shops depends on (civic-props.js)
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      const cx = (tx + dx) * CS + CS / 2, cz = (tz + dz) * CS + CS / 2;
      const R = streamer.roadsOfChunk ? streamer.roadsOfChunk(tx + dx, tz + dz) : [...streamer.roadWaysAround(cx, cz, 1)]; // 복사 없이(같은 첫 길, 길 수)
      sig.push(R[0] || null, R.length, coll.byChunk?.get(`${tx + dx},${tz + dz}`) || null, !!streamer.hasTerrainAt(cx, cz));
    }
    sig.push(...rm);
    return sig;
  }
  const same = (a, b) => a && a.length === b.length && a.every((v, i) => v === b[i]);

  // nr(far 옵션, 청크 중심 560m 안만 담 계산) 제거: 담은 항목 반경 r 200m로 거르므로 배치 결과 같음(560m 밖 청크의 담은 플레이어에서 > 560 − 354 = 206m)
  // A layout reads the eight tiles around it, but only what stands near the shared edge matters (REACH). While every changed neighbour is
  // farther from the player than anything this layer shows, the finished layout stays. One tile that arrived 550 m ahead used to make all
  // 40 layers lay out three tiles again, one more time for each of its neighbours: 20 MB of garbage a second on a walk through Gangnam.
  const REACH = 60, cells = new Set();
  function farChange(a, b, tx, tz, x, z, R) {
    if (a[0] !== b[0]) return false;
    cells.clear();
    for (let i = 1; i < 37; i++) if (a[i] !== b[i]) cells.add((i - 1) >> 2);
    for (const [p, q] of [[a, b], [b, a]]) for (let i = 37; i < p.length; i++) if (!q.includes(p[i], 37)) {
      const c = p[i].boundingSphere.center, dx = Mfloor(c.x / CS) - tx, dz = Mfloor(c.z / CS) - tz;
      cells.add(dz * 3 + dx + 4);
    }
    for (const c of cells) {
      if (c === 4) return false;
      const x0 = (tx + c % 3 - 1) * CS, z0 = (tz + (c / 3 | 0) - 1) * CS;
      if (Mhypot(Mmax(x0 - x, 0, x - x0 - CS), Mmax(z0 - z, 0, z - z0 - CS)) <= R + REACH) return false;
    }
    return true;
  }
  function chunkItems(tx, tz, shops, rms, x, z) {
    const shop = shops?.get(`${tx},${tz}`) || null;
    if (useShop && !shop) return null; // 상가 띠 소품은 띠 있는 청크만
    const rm = rms.filter(({ boundingSphere: { center: { x, z }, radius: r } }) => x + r > tx * CS - 12 && x - r < tx * CS + CS + 12 && z + r > tz * CS - 12 && z - r < tz * CS + CS + 12);
    const k = `${tx},${tz}`, hit = cache.get(k), sig = signature(tx, tz, shop, rm);
    // 서명 = shop + 칸당 4값(첫 길, 길 수, collider 배열, 지형) + rm, 중앙 칸(4번)의 길 수 = 18번, collider = 19번
    if (target === 'road' ? !sig[18] : target === 'coll' && !sig[19]?.length) return null;
    if (same(hit?.sig, sig)) return hit.items;
    if (hit?.sig && farChange(hit.sig, sig, tx, tz, x, z, hit.r)) return hit.items;
    if (budget-- <= 0) { pending = true; return hit?.items || null; }
    // 진행 중 작업: 서명이 같으면 이어 가고, 바뀌었으면 새로 시작
    const job = hit?.job && same(hit.jobSig, sig) ? hit.job : chunkJob(tx, tz, shop, rm, sig);
    let r = {};
    // A promise or another layer cannot make progress within this tick.
    // Let the next chunk use the remaining time until the next frame.
    try {
      while (performance.now() < deadline && !(r = job.next()).done) {
        if (r.value === 'wait') { budget++; break; }
      }
    } catch (err) {
      // Never go on with a job that threw: it would end without a layout on every later frame and hide the first error.
      if (hit) hit.job = null;
      throw err;
    }
    if (!r.done) { pending = true; cache.set(k, { sig: hit?.sig, items: hit?.items || null, r: hit?.r, job, jobSig: sig }); return hit?.items || null; }
    // A layer returns nothing for a tile it cannot lay out yet, such as one whose terrain has not come.
    // The signature holds that terrain, so the tile is asked again when it arrives.
    const items = r.value || [];
    let far = Mmax(R_HI, R_LO);
    for (const it of items) if (it.r > far) far = it.r;
    cache.set(k, { sig, items, r: far }); fresh = true;
    return items;
  }
  // 실제 재계산하는 청크만 이웃 목록 복사,격자 구축(리뷰 nit 2), 단계마다 yield(시간 분할)
  function* chunkJob(tx, tz, shop, rm, sig) { // rm: 이 청크 ±12m에 닿는 도로 메시 geometry(groundIndex용), 서명과 같은 목록
    if (streamer.korea?.north?.skipProps(mesh.name, tx, tz)) return [];
    const k = `${tx},${tz}`, s = sig.slice(1, 37);
    let e = NB.get(k);
    if (!same(e?.s, s)) NB.set(k, e = { s, j: near(tx, tz), t: 0 }); // 공용 3×3 입력
    giWait();
    yield* share(NB, k, e);
    const items = yield* compute({ tx, tz, own: roadsOf(tx, tz), coll: collOf(tx, tz), ...e.v, shop, H: heightAt, ter, rm });
    return streamer.korea?.north?.filterProps?.(items) || items; // compute는 모두 생성기(apt-numbers도 생성기로)
  }
  function* near(tx, tz) { // 이웃 목록 복사,건물 격자,길 색인(단계마다 yield, 시간 분할)
    const roads = [], blds = [];
    for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
      roads.push(...roadsOf(tx + dx, tz + dz)); for (const b of collOf(tx + dx, tz + dz)) if (!b.bx && !b.tank && !b.ledge) blds.push(...coll.quads(b)); /* [BLDG-A35b] 거르는 필드는 같은 건물 띠끼리 같아 묶음째, 통과한(bx = 0) 묶인 띠는 예전 띠 항목들로 */ // 병합: FUN-10 디딤판 제외(isBldg와 같음)
      yield;
    }
    const bAt = yield* gridSteps(blds, b => [b.x0 - 0.4, b.z0 - 0.4, b.x1 + 0.4, b.z1 + 0.4]);
    yield;
    return { roads, blds, bAt, rd: yield* roadIndex(roads, 9, undefined, 0.3) };
  }

  // full: 이동,반경,커밋으로 인한 재배치. 아니면(분할 작업 이어 가기만) 끝난 청크가 없을 때 인스턴스 쓰기를 건너뜀
  function rebuild(x, z, full) {
    const lists = [];
    budget = held ? 0 : 1; pending = false; // 미뤄 둔 쓰기 프레임엔 새 청크 진행 없이 쓰기부터
    fresh = false; deadline = frameEnd(isLowSpec() ? 2 : 3);
    const shops = useShop || withShop ? new Map() : null, rms = []; // 도로 메시 목록(ground 레이어만, 서명,rm 공용), 상가 띠 Map과 한 번의 순회로(같은 순서,같은 조건)
    for (const g of streamer.root.children) for (const c of g.children) if (c.geometry?.boundingSphere) {
      if (shops && c.isMesh && c.material === streamer.mats.shop) { const s = c.geometry.boundingSphere.center; shops.set(`${Mfloor(s.x / CS)},${Mfloor(s.z / CS)}`, c.geometry); }
      if (ground && c.material === streamer.mats.road) rms.push(c.geometry);
    }
    const t0 = Mfloor((x - radius) / CS), t1 = Mfloor((x + radius) / CS), u0 = Mfloor((z - radius) / CS), u1 = Mfloor((z + radius) / CS);
    for (let tz = u0; tz <= u1; tz++) for (let tx = t0; tx <= t1; tx++)
      lists.push(chunkItems(tx, tz, shops, rms, x, z) || []);
    // 반경에서 멀어진 청크 캐시는 버림
    for (const k of cache.keys()) { const [tx, tz] = k.split(','); /* [BLDG-A5ag] 문자열 대 수 비교는 수로 변환, map(Number) 생략 */ if (tx < t0 - 2 || tx > t1 + 2 || tz < u0 - 2 || tz > u1 + 2) cache.delete(k), NB.delete(k); } // 공용 입력도(다른 레이어가 아직 쓰면 다시 만듦, 결과 같음)
    if (!full && !fresh) return;
    if (late() && !held) { held = due = pending = true; return; } // 재리뷰3 nit 1: 마감 뒤 인스턴스 쓰기,onRebuild는 다음 프레임 첫머리로(연속 두 번은 미루지 않음, 굶음 방지)
    held = false; placed = [];
    // Picked only when something is written: a layer that waits for its next tile used to go through all its items every frame.
    for (const l of lists) for (const it of l) if (placed.length < maxCount && Mhypot(it.x - x, it.z - z) < (it.r || radius) && !streamer.rail?.blocked(it.x,it.z,it.y) && !(ground && globalThis.__marketFloor?.(it.x, it.z, 0))) placed.push(it); // folding signs and pots: not where a market stands (public/markets/floor.js) // it.r: 항목별 반경(civic 담장)
    if (placed.length > mesh.instanceMatrix.count) {
      const n = Mmin(maxCount, 2 ** Math.ceil(Math.log2(placed.length)));
      const m = mesh.instanceMatrix, c = mesh.instanceColor;
      const matrices = new Float32Array(16 * n), colours = c && new Float32Array(3 * n).fill(1);
      // Release the old GPU buffers and vertex bindings before resizing.
      // Keep the mesh, attributes and revision counters for existing views.
      mesh.dispose();
      m.array = matrices; m.count = n;
      if (c) { c.array = colours; c.count = n; }
    }
    placed.forEach((it, i) => write(it, i, mesh));
    mesh.count = placed.length;
    if (mesh.morphTexture) mesh.morphTexture.needsUpdate = true;
    mesh.computeBoundingSphere();
    // Shops and other multi-mesh layers repartition the items themselves.
    // A later change of opening hours can grow their batch before a draw.
    const revision = mesh.instanceMatrix.version;
    onRebuild?.(placed, x, z, radius);
    if (mesh.instanceMatrix.version === revision) {
      uploadPrefix(mesh.instanceMatrix, mesh.count);
      if (mesh.instanceColor) uploadPrefix(mesh.instanceColor, mesh.count);
    } else {
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceColor?.clearUpdateRanges();
    }
    bx = x; bz = z;
  }

  const changes = () => streamer.committedCount + (streamer.rail?.version || 0) + (scene.userData?.marketFloorTurn || 0);
  function update(dt, p) {
    if (disposed || !p || streamer.isFastFlight?.()) return;
    const nextRadius = isLowSpec() ? R_LO : R_HI;
    const commit = changes();
    sinceRebuild += dt;
    if (nextRadius !== radius || !(Mhypot(p.x - bx, p.z - bz) < move) || (commit !== lastCommit && sinceRebuild >= 0.5)) { due = true; lastCommit = commit; sinceRebuild = 0; }
    const t = performance.now(); // 차례표: 주인은 갱신, 남은 오래된 차례표는 무효
    if (F.tok === api || t - F.at > 1e3) F.tok = 0; // 주인은 먼저 내려놓고(못 돌면 아래에서 다시 잡음, at 갱신 동일)
    if (pending || due) {
      if (!late() && !F.tok) { // 이 프레임 공용 예산을 다 썼으면 다음 프레임에, 차례표가 남의 것이면 양보
        radius = nextRadius;
        const d = due, was = placed; due = false; // rebuild가 미룰 때 due를 다시 세울 수 있게 먼저 내림
        // After an error the last layout stays up and the layer asks for another try. It used to rest until the next move.
        try { rebuild(p.x, p.z, d); } catch (err) { placed = was; due = true; throw err; }
      } else F.tok ||= (F.at = t, api);
    }
    mesh.visible = mesh.count > 0 || !mesh.frustumCulled; // warm 첫 렌더 전엔 보임 유지
  }

  const api = {
    mesh, update,
    get items() { return placed; },
    get busy() { return !disposed && (pending || due || changes() !== lastCommit); }, // 촬영 대기(main shot)용: 배치 계산 중,재배치 예약,커밋 수 변화를 아직 못 따라잡음
    dispose() {
      if (disposed) return;
      disposed = true; if (F.tok === api) F.tok = 0; //
      scene.remove(mesh); mesh.dispose(); geometry.dispose(); material.dispose(); material.map?.dispose(); // apt-numbers 아틀라스
      onDispose?.(); // 모듈 추가 해제(전선,탑 충돌체), 래퍼 대신 옵션
      placed = []; cache.clear();
    },
  };
  return api;
}
