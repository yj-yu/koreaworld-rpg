// 아파트 측벽 동 번호 'NNN동'. 게임에서 서울 밖은 실제 동 번호(OSM, realNumbersSteps), 나머지는 절차적 추정(실제 동 번호 아님: 건물 위치 해시로 101~120)
// 대상: collider 건물 중 용도 k=1(아파트, [B17]), 옥상 − 지반 30m 이상(지방 청크 kr = manifest에 없는 청크는 12m 이상: 1990년대 5~9층 판상 단지, 30m 미만은 항목 반경 r 300m), 가장 긴 변 축 길이 ≥ 폭 × 2(판상형),폭 8~25m
// 위치: 측벽(긴 축과 거의 직각인 8m 이상 변, 30m 미만 동은 10m, 판상형에선 사실상 양끝 측벽) 옥상 4.8m 아래 중앙, 벽에서 0.08m 앞. 앞 3m가 그 높이보다 높은 다른 건물 안이면 생략
// 글자: 런타임 캔버스 아틀라스 1장(0~9,동). 인스턴스 = 글자 1개, 글자는 per-instance morph로 11개 사각형 중 하나만 펼침, 커스텀 셰이더 없음
//   (공용 morph 옵션은 대상 1개(0번)라 글자 11개 one-hot은 여기 write에서)
// 통합본 공용부 위로: 공용 isBldg,edge,ring,ctx.H, 다른 모듈처럼 옵션 그대로 넘기고 props 반환
import * as THREE from './three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MIN_H, endWalls, glyphScale, needWidth } from './apt-end-walls.js';
import { modelModule } from './model-module.js';
import { createStreetProps, pip, hash, isBldg, edge, ring, run, Mmax, Mmin, Mabs, Matan2, Mfloor } from './street-props.js';

const G = 11;
// 인자 이름 = 공용 compute ctx 이름(coll,blds,H*ter) → compute에 함수 그대로
export const placeNumbers = o => run(placeNumbersSteps(o)); // 동기판(도구용), 공용부 compute는 생성기만 받음
export function* placeNumbersSteps({ coll: own, bAt, H: heightAt, kr, real, tx, tz }) {
  if (kr && real) return yield* realNumbersSteps({ own, bAt, heightAt, real, tx, tz });
  const out = [];
  for (const b of own) {
    if (b.k !== 1 || !isBldg(b)) continue; // 충돌체 용도 k=1(아파트)만, 상업,학교,공공,종교 제외
    const P = b.pts, [cx, cz, s, n] = ring(P), bh = b.top - heightAt(cx, cz);
    if (bh < (kr ? 12 : 30)) continue;
    const E = [];
    let L = 0, u;
    for (let i = 0; i < n; i++) { const e = edge(P, i, n); E.push(e); if (e[4] > L) { L = e[4]; u = e; } }
    const ux = u[2] / L, uz = u[3] / L, pa = E.map(e => e[0] * ux + e[1] * uz), pw = E.map(e => e[1] * ux - e[0] * uz), lo = Mmin(...pa), hi = Mmax(...pa), W = Mmax(...pw) - Mmin(...pw);
    if (hi - lo < 2 * W || W < 8 || W > 25) continue;
    // 단지(250m 격자)별 100,200,300번대 + 동 번호 01~18 (절차적 추정, 실제 동 번호 아님)
    const danji = 1 + (hash(Mfloor(cx / 250), Mfloor(cz / 250)) * 3 | 0);
    const num = danji * 100 + 1 + (hash(b.x0, b.z0) * 18 | 0), y = b.top - 4.8;
    // [gpu-a shots-1213-s 창원 5] 30 m 미만(지방 5~9층 판상)은 글자 높이 = 동 높이 × 0.085(1.1 ~ 2.6 m), 칸 간격도 같은 배율. 30 m 이상(서울)은 그대로 2.6 m
    const sc = bh < 30 ? Mmax(1.1, Mmin(2.6, bh * 0.085)) / 2.6 : 1;
    for (const [x0, z0, dx, dz, l] of E) {
      if (l < (bh < 30 ? 10 : 8) || Mabs(dx * ux + dz * uz) > 0.35 * l) continue;
      const mx = x0 + dx / 2, mz = z0 + dz / 2, sg = s < 0 ? -1 : 1, nx = dz / l * sg, nz = -dx / l * sg;
      if ([0.5, 3].some(d => bAt(mx + nx * d, mz + nz * d).some(o => o !== b && o.top > y && pip(mx + nx * d, mz + nz * d, o.pts)))) continue;
      [...String(num), 10].forEach((g, k, D) => { const o = (k - D.length / 2 + 0.5) * 1.7 * sc; out.push({ x: mx + nx * 0.08 + nz * o, y, z: mz + nz * 0.08 - nx * o, yaw: Matan2(nx, nz), g: +g, ...bh < 30 && { r: 300, sc } }); });
    }
  }
  return out;
}

// Outside Seoul in the game: the mapped number of each block (OpenStreetMap, scripts/bake-regional-names.mjs) and nothing on a block without one.
//   real(tx, tz): [[x, z, number]] of a chunk, or undefined while its tile is on the way. The place, size and colour of the lettering stay estimates
const REACH = 350, ROOM = 700; // metres a number is drawn from, and glyphs that may stand in that circle (the mesh holds 800)
function* realNumbersSteps({ own, bAt, heightAt, real, tx, tz }) {
  let points;
  while (!(points = real(tx, tz))) yield 'wait';
  const out = [];
  for (const [x, z, num] of points) {
    const b = own.find(b => isBldg(b) && b.k !== undefined && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pip(x, z, b.pts));
    if (!b) continue; // rebuilt as a model, or not drawn
    const [cx, cz] = ring(b.pts), bh = b.top - heightAt(cx, cz);
    if (bh < MIN_H - 2) continue; // the foot of a block on a slope is lower than its middle
    const sc = glyphScale(bh), y = b.top - 4.8, text = [...String(num), 10];
    for (const w of endWalls(b.pts, needWidth(text.length - 1, bh))) {
      if ([0.5, 3].some(d => bAt(w.x + w.nx * d, w.z + w.nz * d).some(o => o !== b && o.top > y && pip(w.x + w.nx * d, w.z + w.nz * d, o.pts)))) continue;
      text.forEach((g, k) => { const o = (k - text.length / 2 + 0.5) * 1.7 * sc; out.push({ x: w.x + w.nx * 0.08 + w.nz * o, y, z: w.z + w.nz * 0.08 - w.nx * o, yaw: Matan2(w.nx, w.nz), g: +g, sc }); });
    }
    yield;
  }
  // a dense estate shows its numbers from less far, so the mesh never runs out before the nearest block
  const r = Mmin(REACH, Math.sqrt(ROOM * 25e4 / (Math.PI * Mmax(1, out.length))));
  for (const it of out) it.r = r;
  return out;
}
/** real() for the game: the tile reader (public/props-ext/building-names/) comes in with the first chunk outside Seoul. */
export function mappedNumbers() {
  const load = modelModule('props-ext/building-names/numbers.js');
  let store, asked = false, dead = false;
  const real = (tx, tz) => {
    if (!asked) { asked = true; load().then(m => { store = m.createBlockNumbers(); if (dead) store.dispose(); }, () => { store = { cell: () => [], dispose() {} }; }); }
    return store?.cell(tx, tz);
  };
  real.dispose = () => { dead = true; store?.dispose(); };
  return real;
}

export function createAptNumbers(o) {
  const cv = document.createElement('canvas'), c = cv.getContext?.('2d');
  cv.width = 128 * G; cv.height = 192;
  if (c) {
    c.fillStyle = '#fff'; c.font = 'bold 160px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (let k = 0; k < G; k++) c.fillText(k < 10 ? k : '동', 128 * k + 64, 100, 104); // 칸(128px) 중앙 정렬('1'과 '동' 간격 균일)
  }
  // 11개 글자 사각형(uv = 아틀라스 k칸) 병합 → 위치는 원점으로 접고 morph k가 k번 사각형만 펼침
  const geo = mergeGeometries([...Array(G)].map((_, k) => { const g = new THREE.PlaneGeometry(1.7, 2.6), u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, (k + u.getX(i)) / G); return g; }));
  const p = geo.attributes.position;
  geo.morphAttributes.position = [...Array(G)].map((_, k) => new THREE.BufferAttribute(p.array.map((v, i) => (i / 12 | 0) === k ? v : 0), 3));
  p.array.fill(0); geo.morphTargetsRelative = true;
  const m = new THREE.Matrix4(), ms = new THREE.Matrix4(), mo = { morphTargetInfluences: Array(G).fill(0) };
  return createStreetProps({
    ...o, geometry: geo, material: new THREE.MeshLambertMaterial({ map: Object.assign(new THREE.CanvasTexture(cv), { anisotropy: 4 }), /* 흰 글자라 색공간 무관 */ transparent: true, depthWrite: false, alphaTest: 0.03, /* 멀리서 획이 뭉개지지 않게 가장자리를 섞는다 */ color: 0x33415c }),
    maxCount: 800, radius: [700, 350], move: 120, target: 'coll', morph: 1, mo, // 공용부가 count=maxCount일 때 mo(11개)로 morph 텍스처 미리 할당(기본 write 대신 아래 write)
    compute: ctx => placeNumbersSteps({ ...ctx, kr: !!o.manifest?.chunks && !o.manifest.chunks[ctx.tx + ',' + ctx.tz], real: o.real }),
    onDispose: o.real?.dispose,
    write: (q, i, mesh) => { m.makeRotationY(q.yaw); if (q.sc) m.multiply(ms.makeScale(q.sc, q.sc, 1)); mesh.setMatrixAt(i, m.setPosition(q.x, q.y, q.z)); mo.morphTargetInfluences.fill(0)[q.g] = 1; mesh.setMorphAt(i, mo); },
  });
}
