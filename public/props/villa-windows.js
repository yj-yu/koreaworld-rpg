// 다세대(3~6층) 위층 창 살림: 창호 난간(가로 난간), 방범창(세로 창살), 화분대, 얕은 발코니. 절차적 추정(실측 아님: 세대별 창호 설비 데이터 없음)
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o), 노드 검사는 src/villa-windows.js가 같은 L로 묶음
// 대상: 워커 절차 입면 다세대(충돌체 k=2, 평지붕, 옥상 − 중심 지반 9~20m, 풋프린트 60~600㎡, src/wall-units.js 실외기와 같은 대상)
// 창 격자 = 워커와 같은 식(wall-units와 같음): 층 높이 fh = (옥상 − 0.9 − 중심 지반) / round(그 값 / 3.1), 창 칸 = 변 길이 / round(L / Q),
//   Q = 워커 다세대 창 칸 목표 폭 3.3 × (0.8 + 0.35 × hr(13, 13)), 창 폭 = 칸 × 0.57(벽 셰이더 창 구멍 0.52~0.58, 난간과 창살이 창보다 조금만 넓게), 유리 v ≈ 0.28~0.77(층 바닥 기준 층고 비율)
// 베란다는 2층부터, 나머지는 3층부터 지붕 아래 층까지(1층과 2층 방범창은 wall-units), 무창 측벽(맞벽, wall-units pw와 같은 판정) 생략, 상가나 간판이 있는 면은 상가 띠 + 1.5층 위(창 간판 시트 자리), 변 끝 1.2m 안 창 생략(돌출 간판 자리)
// 건물 양식(해시, 비율은 추정): 20% 창호 난간 / 20% 방범창 / 38% 주 입면에 새시로 막은 베란다(2층부터 지붕까지 한 줄, 앞뒤 0.66m) / 22% 없음, 창 12%엔 화분대
//   베란다는 벽걸이 실외기를 통째로 안에 넣는다(실외기 앞면 0.45m). 벽 끝 0.6m(가스관, 홈통)와 가운데 계단실 칸, 간판 자리(wall-signs)는 비운다
//   방범창: 3층 일부. 평평한 것과 아래가 배부른 것을 z 크기로 가른다
// 생략: 창 앞 돌출선(난간 0.1, 화분대 0.35, 베란다 0.7m)의 양끝,가운데가 차도,골목(c ≤ 5, 교량 제외) 위이거나 다른 건물(그 높이까지) 안
// 메시: 2개(같은 재질이라 그리기 1번). 각 메시는 앞(z > 0) 부품 + 벽 뒤로 접은 부품(geometry z 반전), 인스턴스 z 크기 −1(거울)이면 뒤 부품이 앞으로 나오고 앞 부품은 벽 속(wall-units 방범창과 같은 방식)
//   메시 0: 창호 난간 / 방범창(거울), 메시 1: 화분대 / 베란다(거울). 크기 s = [창 폭, 층고, ±1], y는 층고 비율, 색은 instanceColor(건물마다 난간색)
import { placedBatches } from './placed-batches.js';
import { bareAt } from '../lib/tree-season.js';
import { toGeometry } from './shop-alley-kit.js';
import { INST, levels, patch } from './prop-dress.js';
import { wallSigns } from '../props-ext/wall-signs.js';
import * as S from './shop-alley-shapes.js';
export function make({ THREE, createStreetProps, pip, hash, run, ring, edge, mergeParts, warm, isBldg, rnd, lin }) {
  const seqTo = n => [...Array(n).keys()];
  const { max: Mmax, round: Mround, abs: Mabs, atan2: Matan2, min: Mmin } = Math;
  const ONE = [1, 1, 1];
  const RAIL_COL = [[0.78, 0.79, 0.8], [0.92, 0.92, 0.9], [0.25, 0.2, 0.17], [0.13, 0.13, 0.14]].map(lin); // 스테인리스, 흰, 고동, 검정

  const SASH = [0, 0, 0, 0, 1, 1, 1, 2, 2, 2].map(i => [[0.8, 0.8, 0.77], [0.62, 0.64, 0.65], [0.3, 0.24, 0.2]].map(lin)[i]); // 베란다 새시: 흰색, 은색, 고동색 알루미늄

  // 반환 [{ t: 메시 0/1, x, y: 층 바닥, z, yaw, s: [창 폭, 층고, ±1], col }], 로컬 +Z = 외벽 바깥
  function* placeSteps({ coll: own, rd: on, bAt, H: heightAt, ter: hasTerrain }) {
    const roadAt = (x, z, pad, maxC) => on(x, z, pad, maxC, 0, 1);
    const inAny = (x, z) => bAt(x, z).some(b => isBldg(b) && pip(x, z, b.pts));
    const inOther = (x, z, y, self) => bAt(x, z).some(b => b !== self && isBldg(b) && b.top > y && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && pip(x, z, b.pts));
    const out = [];
    for (const b of own) {
      if (!isBldg(b) || b.k !== 2 || b.ridge || b.gw) continue;
      yield;
      const P = b.pts, [cx, cz, s, n] = ring(P), D = s < 0 ? -1 : 1;
      if (Mabs(s) < 120 || Mabs(s) > 1200 || !hasTerrain(cx, cz)) continue;
      const gc = heightAt(cx, cz), hh = b.top - gc;
      if (!(hh >= 9 && hh < 20)) continue;
      const facadeH = b.top - 0.9 - gc, rows = b.fl || Mmax(1, Mround(facadeH / 3.1)), fh = facadeH / rows;
      if (fh < 2.4 || rows < 3) continue;
      const hr = (a, c) => rnd(Mround(cx * a), Mround(cz * c)), Q = 3.3 * (.8 + .35 * hr(13, 13)), st = hr(281, 283), col = RAIL_COL[Mround(hr(293, 307) * 3)];
      const style = st < 0.2 ? 1 : st < 0.4 ? 2 : st < 0.78 ? 3 : 0; // 1 난간, 2 방범창, 3 새시로 막은 베란다, 0 없음
      const sash = SASH[Mround(hr(293, 307) * 9)], tone = hr(349, 353);
      let li = 0, lL = 0;
      for (let i = 0; i < n; i++) { const L = edge(P, i, n)[4]; if (L > lL) { lL = L; li = i; } }
      for (let i = 0; i < n; i++) {
        const [xi, zi, dx, dz, L] = edge(P, i, n);
        if (L < 2.5) continue;
        const ux = dx / L, uz = dz / L, nx = D * uz, nz = -D * ux, mx = xi + dx / 2, mz = zi + dz / 2;
        if ([2, 4].some(o => [0.25, 0.75].every(t => inAny(xi + dx * t + nx * o, zi + dz * t + nz * o)))) continue; // 무창 측벽
        const fr = (e, p, c) => roadAt(mx + nx * e, mz + nz * e, p, c), facing = fr(4, 0, 6) || fr(8, 0, 6);
        // 상가가 열린 면(b.tops)과 간판이 걸린 면(b.sg)만 위 두 층을 비운다(projecting-signs 창 간판 자리). 전에는 도로 쪽 면을 모두 비워 골목 앞면이 밋밋했다
        const shop = b.tops?.[i] || b.sg?.includes(i), bays = Mmax(1, Mround(L / Q)), bw = L / bays, ww = bw * 0.57, yaw = Matan2(nx, nz);
        // 베란다: 주 입면(도로 쪽 또는 가장 긴 변)에서 계단실이 있는 가운데 칸을 뺀 양쪽, 한쪽에 두 칸까지. 모든 층 같은 칸이라 층마다 쌓여 한 줄이 된다
        const mid = (bays - 1) / 2, face = style === 3 && b.fl !== false && !b.sg?.includes(i) && (facing || i === li);
        const ver = k => face && (bays === 1 ? L > 3.2 : bays === 2 ? k === (hr(311, 313) < 0.5 ? 0 : 1) || hr(317, 331) < 0.5 : Mabs(k - mid) > 0.4 + (bays > 5 && hr(317, 331) < 0.5) && Mabs(k - mid) < 3);
        const stack = seqTo(bays).map(k => {
          if (!ver(k)) return;
          let a = Mmax(0.6, k * bw), e = Mmin(L - 0.6, (k + 1) * bw);
          if (facing) { if (k < mid) e = Mmin(e, L / 2 - 1.7); else a = Mmax(a, L / 2 + 1.7); }
          const t = (a + e) / 2, c = (k + 0.5) * bw;
          if (a > c - ww / 2 || e < c + ww / 2) return; // 벽 끝 홈통과 가스관 자리(0.6m), 골목 쪽 면 가운데 현관과 계단실 창(3.4m)을 비우면 창을 못 덮는 좁은 칸
          const X = xi + ux * t, Z = zi + uz * t;
          return [0, 0.25, 0.5, 0.7].some(d => [-(e - a) / 2, 0, (e - a) / 2].some(q => { const x = X + nx * d + ux * q, z = Z + nz * d + uz * q; return d && (roadAt(x, z, 0, 5) || inOther(x, z, gc + fh, b)); })) ? undefined : { x: X, z: Z, w: e - a };
        });
        for (let f = 0; f < rows; f++) {
          const y = gc + f * fh;
          if (shop && y < gc + 4.5 + fh * 1.5) continue; // 상가 띠 면: 띠 위 두 층(projecting-signs 창 간판 시트 j = 0, 1) 피함
          // wall-units 실외기 자리(같은 창 격자, 같은 해시,확률, 뒤 생략 판정 전): 층 바닥 0.05~0.65m, 폭 ±0.45m → 방범창,화분대,발코니는 그 폭과 겹치면 생략
          const bu = bays, ac = [...Array(bu)].map((_, j) => (j + 0.5) / bu * L).filter(u => hash((xi + ux * u) * 1.7 + f, (zi + uz * u) * 1.3 - f) < (facing ? 0.55 : 0.2));
          for (let k = 0; k < bays; k++) {
            const t = (k + 0.5) * bw;
            const s = stack[k];
            if (s) {
              if (f && y > heightAt(s.x + nx * 0.6, s.z + nz * 0.6) + 2.3) out.push({ t: 1, x: s.x, y, z: s.z, yaw, s: [s.w, fh, -1], col: sash.map((v, i) => v + (hash(s.x * [3.1, 5.3, 7.7][i] + f * 11, s.z * 2.9 + f) < [0.4, 0.55, 0.5][i] ? 2 : 0) + (i === (tone < 0.3 ? 0 : tone < 0.55 ? 1 : 3) ? 4 : 0)) });
              if (f) continue;
            }
            if (t < 1.2 || t > L - 1.2) continue;
            const x = xi + ux * t, z = zi + uz * t, h = hash(x * 2.3 + f, z * 1.9 - f);
            // 0 난간, 1 방범창, 2 화분대. 1층과 2층 방범창은 wall-units가 그린다. 3층은 셋에 하나쯤, 그 위는 드물다(추정)
            const v = f < 2 ? -1 : style === 2 ? (h < (f < 3 ? 0.35 : 0.06) ? 1 : -1) : style === 1 && h < 0.95 ? (h < 0.12 ? 2 : 0) : h < 0.12 ? 2 : -1;
            if (v < 0) continue;
            const belly = v === 1 && hash(x * 3.7 + f, z * 4.1) < 0.4, d = [0.1, belly ? 0.25 : 0.09, 0.35][v], hw = ww / 2;
            if (v && ac.some(u => Mabs(u - t) < hw + 0.47)) continue;
            if ([0, -hw, hw].some(e => { const qx = x + nx * d + ux * e, qz = z + nz * d + uz * e; return roadAt(qx, qz, 0, 5) || inOther(qx, qz, y + fh * 0.6, b); })) continue;
            out.push({ t: v >> 1, x, y, z, yaw, s: [ww, fh, v & 1 ? (belly ? -1 : -0.35) : 1], col: v === 2 ? ONE : col }); // 화분대는 난간색으로 물들이지 않는다(화분과 풀이 검게 보였음)
          }
        }
      }
    }
    return out;
  }

  // 로컬: 벽 z = 0, +Z 바깥, x = 창 폭 비율(−0.5~0.5), y = 층고 비율(0 = 층 바닥), z는 미터. 거울 부품은 z를 뒤집어 벽 뒤에 접는다. 모양은 shop-alley-shapes.js
  // 겨울(bareAt)에는 화분대 양쪽 화분이 마른 갈색, 가운데는 사철 푸른 것으로 둔다(추정). 화분대 선반은 아연 도금 철 색
  const { w: SW, h: SH } = S.WINDOW, scale = [SW, SH, 1];
  function buildGeometries(lv = 1) {
    const dry = bareAt(), part = (fn, flip, o) => ({ k: S.shape(fn, lv, o), scale, flip });
    return [toGeometry(THREE, [part(S.windowRail), part(S.windowBars, true)]), toGeometry(THREE, [part(S.windowRack, false, { dry }), part(S.veranda, true)])];
  }

  // 색 표시 풀기(shop-alley-shapes.js veranda): 인스턴스 색의 + 2는 r 불 켜짐, g 빨래와 상자, b 커튼. + 4는 낮은 벽 칠: r 회색, g 갈색, 없으면 미색
  const GLASS = `${INST}
vec3 vwT = step(vec3(3.5), iCol); iCol -= 4. * vwT;
vec3 vwOn = step(vec3(1.5), iCol); iCol -= 2. * vwOn;
vVwLit = vec3(0.); vColor = vec4(1.);
#ifdef USE_COLOR
vec3 vwM = step(vec3(1.5), color), vwC = color - 2. * vwM;
float vwWall = vwM.r * vwM.g, vwA = vwM.g - vwWall, vwB = vwM.r - vwWall, vwG = vwM.b - vwWall, vwIn = vwA * vwOn.g + vwB * vwOn.b;
vec3 vwSky = mix(vec3(.05, .06, .066), vec3(.2, .245, .285), smoothstep(.32, .85, position.y));
vColor.rgb = vwC * iCol;
vColor.rgb = mix(vColor.rgb, vwC * mix(vec3(1.), iCol / max(max(iCol.r, iCol.g), .001), .35) * mix(mix(vec3(1.), vec3(.68, .72, .76), vwT.r), vec3(.5, .42, .38), vwT.g), vwWall);
vColor.rgb = mix(vColor.rgb, vwSky * vwC.r, vwG);
vColor.rgb = mix(vColor.rgb, mix(vwSky, vwC, .55 * vwIn), vwA + vwB);
vVwLit = vwOn.r * vec3(max(vwG, vwA + vwB), 0., (vwA + vwB) * vwIn);
#endif
`;
  // 불 켜진 베란다: 납작한 주황 판이 아니라 유리 안 1m에 거실 창호가 있는 얕은 공간을 시선을 따라 그린다(삼각형 0).
  //   거실 불은 안쪽 미닫이창으로 새어 나와 창 둘레 벽과 천장이 어둑하고, 다섯에 하나쯤은 베란다 등을 켜 천장이 밝다.
  //   집마다 불빛(주광색, 온백색, 전구색)과 거실 커튼이 다르다. 깊이, 크기, 비율은 모두 추정
  const PLACE = `#include <begin_vertex>
{
#ifdef USE_BATCHING
mat4 vwX = getBatchingMatrix(getIndirectIndex(gl_DrawID));
#elif defined(USE_INSTANCING)
mat4 vwX = instanceMatrix;
#else
mat4 vwX = mat4(1.);
#endif
vec3 vwL = vec3(length(vwX[0].xyz), length(vwX[1].xyz), length(vwX[2].xyz)), vwE = cameraPosition - (modelMatrix * vwX * vec4(position, 1.)).xyz;
vVwP = vec3(position.xy * vwL.xy, vwL.x * .5);
vVwE = vec3(dot(vwE, vwX[0].xyz) / vwL.x, dot(vwE, vwX[1].xyz) / vwL.y, -dot(vwE, vwX[2].xyz) / vwL.z);
vVwK = fract(sin(dot(floor(vwX[3].xyz * 4.), vec3(12.9898, 39.346, 78.233))) * 43758.5453);
vVwLit.y = vVwLit.x * step(.5, abs(normal.x));
}`;
  const ROOM = `
uniform float uVwNight;
varying vec3 vVwLit, vVwP, vVwE;
varying float vVwK;
vec3 vwRoom() {
  float aa = max(fwidth(vVwP.x) * 1.5, .006), k = fract(vVwK * 71.3), c = fract(vVwK * 313.7), own = step(.78, c);
  vec3 tone = k < .42 ? vec3(.88, .95, 1.) : k < .82 ? vec3(1., .86, .67) : vec3(1., .74, .47);
  vec2 s = clamp(-vVwE.xy / max(vVwE.z, .2), vec2(-2.5), vec2(2.5));
  if (vVwLit.y > .5) return tone * mix(.15, .34, own) * (.4 + .6 * smoothstep(1., 2.4, vVwP.y));
  // t: how far in the ray goes, to the inner wall or to the ceiling before it
  float t = s.y > 0. ? min(1., max(0., 2.52 - vVwP.y) / max(s.y, 1e-3)) : 1.;
  vec2 q = vVwP.xy + s * t;
  float hw = min(vVwP.z * .74, 1.3), d = min(hw - abs(q.x), 2.12 - q.y), up = smoothstep(.2, 2.1, q.y);
  // the bare wall and the ceiling get what comes out of the living room window, or the lamp of the veranda itself
  float near = exp(-max(-d, 0.) * 2.6), v = mix(.12 + .24 * near, .38 + .2 * up, own);
  if (t < 1.) {
    float rod = min(abs(t - .38), abs(t - .62));
    v = mix(.10 + .28 * t * t, .34 + .34 * exp(-dot(vec2(q.x, t - .5), vec2(q.x, t - .5)) * 2.2), own) * mix(1., .45 + .55 * smoothstep(.012, .03 + aa, rod), step(abs(q.x), .8));
  }
  v *= mix(1., .6, smoothstep(-.02, .02, abs(q.x) - vVwP.z));
  vec3 col = tone * v;
  if (t >= 1.) {
    float room = (.50 + .30 * up + .22 * exp(-dot(q - vec2(.2, 1.95), q - vec2(.2, 1.95)) * 2.4)) * mix(1., .5, own);
    // sheer or heavy curtain of the living room, drawn across or pushed to the sides
    float cover = c < .3 ? 1. : c < .62 ? smoothstep(.42, .46, abs(q.x) / hw) : 0., fold = .5 + .5 * sin(q.x * 46. + 2. * sin(q.x * 9.));
    vec3 cloth = mix(vec3(1.), fract(c * 17.) < .5 ? vec3(.80, .72, .60) : vec3(.60, .62, .64), .8) * (.62 + .28 * mix(fold, .5, smoothstep(.02, .07, aa)));
    vec3 inside = tone * room * mix(vec3(1.), cloth, cover);
    float bar = min(d, abs(q.x));
    inside *= mix(.16, 1., smoothstep(.028 - aa, .034 + aa, bar));
    col = mix(col, inside, smoothstep(-aa, aa, d));
  }
  return col * (.8 + .3 * fract(vVwK * 29.));
}
`;
  const create = o => {
    const G = buildGeometries(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    // 두 메시가 한 재질을 써서 한 번에 그린다. 베란다 유리: 위가 밝은 하늘빛, 표시한 색으로 빨래와 커튼을 세대마다 켜고 끄고, 밤에는 열에 넷쯤 불이 켜진다(추정)
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), night = { value: 0 };
    patch(mat, 'villa-windows', 'varying vec3 vVwLit, vVwP, vVwE;\nvarying float vVwK;', [['color_vertex', GLASS], ['begin_vertex', PLACE]], sh => {
      sh.uniforms.uVwNight = night;
      sh.fragmentShader = ROOM + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif (uVwNight * vVwLit.x > .01) totalEmissiveRadiance += vwRoom() * mix(vec3(1.), diffuseColor.rgb * 1.6 + .06, vVwLit.z) * uVwNight * vVwLit.x;');
    });
    const m1 = new THREE.InstancedMesh(G[1], mat, 3000);
    m1.count = 0; m1.receiveShadow = true; m1.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m1.setColorAt(0, C.set(1, 1, 1));
    o.scene.add(m1); warm(m1);
    let all, L = [], hi;
    const api = createStreetProps({
      ...o, geometry: G[0], material: mat, maxCount: 9000, radius: [150, 90], move: 40, target: 'coll', col: true,
      compute: placeSteps,
      write: () => {},
      onRebuild: placed => {
        const n = [0, 0], signs = wallSigns(o.streamer);
        for (const it of placed) {
          // 실제 상호 간판, 돌출 간판이 걸린 자리에는 베란다도 창살도 두지 않는다
          if (it.s[2] < 0 && signs.hit(it.x, it.z, Math.sin(it.yaw), Math.cos(it.yaw), it.y, it.y + it.s[1], it.s[0] / 2)) continue;
          const m = all[it.t], i = n[it.t];
          if (i >= (it.t ? 3000 : 9000)) continue;
          m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s)));
          m.setColorAt(i, C.setRGB(...it.col));
          n[it.t]++;
        }
        placedBatches(all, n);
        m1.visible = n[1] > 0 || !m1.frustumCulled;
      },
      onDispose: () => { L.forEach(l => l.dispose()); o.scene.remove(m1); m1.dispose(); m1.geometry.dispose(); mat.dispose(); },
    });
    const step = api.update; api.update = (dt, p) => { night.value = o.streamer?.relief?.night?.value || 0; return step(dt, p); };
    api.meshes = all = [api.mesh, m1];
    all.forEach((m, i) => { m.name = ['window-rails', 'window-racks'][i]; });
    const far = buildGeometries(0); L = all.map((m, i) => levels(o.scene, m, () => (hi ||= buildGeometries(2))[i], far[i]));
    return api;
  };
  return { placeSteps, place: o => run(placeSteps(o)), buildGeometries, create };
}
