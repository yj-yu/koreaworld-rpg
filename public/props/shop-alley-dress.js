// 가게 앞, 벽, 골목 소품에 새 모양과 세 버전을 입힌다. 자리 계산과 인스턴스 메시는 그대로 두고(src의 화분, 입간판, 간판, 실외기 층과 public의 가게 앞, 창 살림, 파라솔 층) 지오메트리만 여기서 만든다.
//   모양: shop-alley-shapes.js(코드), 실외기와 오토바이는 public/models GLB. 가까이/멀리 전환: ../app-ext/prop-levels.js
//   인스턴스마다 다른 모양(대야 있음, 입간판 그림)은 모프 대신 인스턴스 색 한 칸에 실어 셰이더가 고른다: 모프가 있으면 세 버전을 한 번에 그릴 수 없다.
import { garages } from '../props-ext/garages.js';
import { underRoof } from '../props-ext/market-lanes.js';
import { underArcade } from '../markets/namdaemun-line.js';
import { hex, toGeometry } from './shop-alley-kit.js';
import * as S from './shop-alley-shapes.js';
import { INST, glbPart, levels, noModel, patch, tint } from './prop-dress.js';
import { streetLit } from '../app-ext/prop-wear.js';
import { keepClear } from '../app-ext/keep-clear.js';
import { bareAt } from '../lib/tree-season.js';

const swap = (mesh, g) => { mesh.geometry = g; mesh.boundingSphere = null; if (mesh.count) mesh.computeBoundingSphere(); };
const geo = (T, fn, lv, o, x) => toGeometry(T, S.shape(fn, lv, o), x);

/** 골목 화분 무리(src/alley-pots.js): 인스턴스 색 b < .5면 대야를 접는다 */
export function pots(T, { mesh }, { scene }) {
  const o = { dry: bareAt() }, g = lv => geo(T, S.pots, lv, o, { extra: 'part' }), std = g(1);
  // 자리마다 다르게(추정): 화분 셋(part 2, 3, 4)의 순서, 앞뒤 위치, 키를 자리 해시로 바꾸고 넷에 하나는 화분 하나를 뺀다
  patch(mesh.material, 'alley-pots', 'attribute float part;', [['color_vertex', tint('0.')], ['begin_vertex', `#include <begin_vertex>
if (part > .5 && part < 1.5) { if (iCol.b < .5) transformed = vec3(.4, .1, 0.); }
else if (part > 1.5) {
#if defined(USE_BATCHING)
vec2 at = batchingMatrix[3].xz;
#elif defined(USE_INSTANCING)
vec2 at = instanceMatrix[3].xz;
#else
vec2 at = vec2(0.);
#endif
float h = fract(dot(floor(at * 4.), vec2(.4219, .7109))), slot = part - 2., to = mod(slot + floor(h * 3.), 3.);
vec3 X = vec3(-.9, -.5, -.15);
float from = slot < .5 ? X.x : slot < 1.5 ? X.y : X.z, dest = to < .5 ? X.x : to < 1.5 ? X.y : X.z, big = .86 + .3 * fract(h * 7. + slot * .37);
transformed.x = dest + (transformed.x - from) * min(big, 1.08); transformed.y *= big; transformed.z = transformed.z * min(big, 1.08) + .07 * (fract(h * 13. + slot * .61) - .3);
if (h > .75 && abs(to - 1.) > .5 && fract(h * 29.) > slot * .5 - .01) transformed = vec3(.4, .1, 0.);
}`]]);
  mesh.name = 'alley-pots'; swap(mesh, std);
  const L = levels(scene, mesh, () => g(2), g(0));
  return { dispose() { L.dispose(); std.dispose(); } };
}
/** A형 입간판(src/sidewalk-boards.js): 인스턴스 색 r = 그림 번호 */
export function boards(T, { mesh }, { scene, streamer }, texts) {
  const map = mesh.material.map, cv = map.image, c = cv.getContext?.('2d'), K = texts.length;
  if (c) { S.paintBoards(c, texts, cv.width / K, cv.height); map.needsUpdate = true; }
  const g = lv => { const a = geo(T, S.board, lv, null, { extra: 'part' }); a.setAttribute('uv', new T.BufferAttribute(S.boardUv(a), 2)); a.deleteAttribute('part'); return a; }, std = g(1);
  patch(mesh.material, 'sidewalk-boards', '', [['uv_vertex', `#include <uv_vertex>\n${INST}\n#ifdef USE_MAP\nvMapUv.x += floor(iCol.r * ${K}.) / ${K}.;\n#endif`], ['color_vertex', 'vColor = vec4(1.);\n#ifdef USE_COLOR\nvColor.rgb = color;\n#endif']]);
  streetLit(mesh.material); // 밤에 가로등과 가게 불빛을 받는다. 없으면 낮은 화질에서 새까맣다
  mesh.name = 'sidewalk-boards'; swap(mesh, std);
  // 지하철 계단과 점자블록은 비운다: 벽 쪽으로 최대 0.5 m 물리고(벽에서 1.1 m → 0.6 m), 그래도 안 되면 뺀다. 출구와 타일 자료가 늦게 오면 다시 맞춘다
  const clear = streamer?.collider?.kindAt && keepClear(scene, streamer.collider), at = [], known = new Map(), set = mesh.setMatrixAt, O = new T.Matrix4(), none = new T.Matrix4().makeScale(0, 0, 0);
  const keep = (i, m) => { const e = m.elements, x = e[12], z = e[14]; at[i] = [x, e[13], z, e[8], e[10], x + ',' + z]; };
  const place = i => { const [x, y, z, s, c, k] = at[i], d = known.get(k)?.d ?? 0; set.call(mesh, i, d < 0 ? none : O.makeRotationY(Math.atan2(s, c)).setPosition(x - s * d, y, z - c * d)); };
  // 둘레 120 m 안을 한 번에 2 ms씩만 살핀다
  const look = () => {
    const P = globalThis.__game?.st?.pos, end = performance.now() + 2, v = clear.version;
    if (!P) return;
    if (known.size > 4000) known.clear();
    let moved = false;
    for (const far of [40, 120]) for (let i = 0; i < mesh.count && performance.now() < end; i++) { // 가까운 것부터
      const [x, , z, s, c, k] = at[i], was = known.get(k);
      if (was?.v === v || Math.hypot(x - P.x, z - P.z) > far || streamer.collider.warmAt?.(x, z, .3) === false) continue;
      const d = clear.back(x, z, s, c) ?? -1;
      known.set(k, { d, v });
      if (d !== (was?.d ?? 0)) { place(i); moved = true; }
    }
    if (moved) { mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.needsUpdate = true; }
  };
  let timer = 0;
  if (clear) {
    for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, O); keep(i, O); }
    mesh.setMatrixAt = (i, m) => { keep(i, m); place(i); };
    timer = setInterval(look, 250);
  }
  const L = levels(scene, mesh, () => g(2), g(0));
  return { dispose() { clearInterval(timer); delete mesh.setMatrixAt; L.dispose(); std.dispose(); } };
}
// 차양 천 색(추정: 흔한 캔버스 천 색). 간판 색의 보색은 무채색 간판 옆에서 연보라가 되어 쓰지 않는다
const CANVAS = [0x34503f, 0x6e3432, 0x2f3f58, 0x44474a, 0x9f9279, 0x8a553f, 0xb8b1a1, 0x48605f].map(hex);
/** 자리마다 늘 같은 천 색. 옆 칸(몇 m 옆)과 겹치지 않게 고루 섞는다 */
export const canvasAt = (x, z) => CANVAS[((Math.imul(Math.round(x * 2), 73856093) ^ Math.imul(Math.round(z * 2), 19349663)) >>> 7) % CANVAS.length];
// 자리마다 다르게(추정, 비율은 재지 않은 값): 다 편 것 반, 반쯤 감은 것 셋에 하나, 거의 다 감은 것 여섯에 하나.
// 무늬는 민무늬 반, 바랜 흰 천과 번갈아 이은 줄무늬 셋에 하나, 같은 색 짙고 옅은 줄무늬 나머지. 드림 끝은 물결이 아니면 곧게 자른다. 팔과 앞 봉은 흰 도장이라 천 색을 안 탄다
// 감은 만큼 천과 팔은 줄고, 앞 봉과 드림은 모양 그대로 벽 쪽 위로 물러난다
const AWN_SHADER = [['color_vertex', `${INST}
#if defined(USE_BATCHING)
vec2 at = getBatchingMatrix(getIndirectIndex(gl_DrawID))[3].xz;
#elif defined(USE_INSTANCING)
vec2 at = instanceMatrix[3].xz;
#else
vec2 at = vec2(0.);
#endif
float h = fract(dot(floor(at * 4.), vec2(.4219, .7109))), open = fract(h * 11.3), weave = fract(h * 29.7), hang = step(2.5, part), alt = step(1.5, part - 2. * hang);
open = open < .5 ? 1. : open < .84 ? .42 + open * .4 : .12;
vColor = vec4(1.);
#ifdef USE_COLOR
vColor.rgb = part < .5 ? color : color * (weave < .5 ? iCol * mix(1., 1.5, alt) : weave < .82 ? mix(iCol, vec3(.84, .79, .69), alt) : iCol);
#endif`], ['begin_vertex', `#include <begin_vertex>
transformed.y += ${S.AWN.drop} * (1. - open) * clamp((position.z - .06) / .94, 0., 1.);
transformed.z = position.z > .94 ? position.z - .94 * (1. - open) : position.z > .1 ? .06 + (position.z - .06) * open : position.z;
if (hang > .5 && fract(h * 53.1) < .55 && position.y < ${(S.AWN.top - S.AWN.drop - S.AWN.hem + .036).toFixed(3)}) transformed.y -= position.y - (${(S.AWN.top - S.AWN.drop - S.AWN.hem + .012).toFixed(3)});`]];
/** 가게 칸 차양(src/projecting-signs.js 항목 가운데 s[0] = 1.7, s[2] = 칸 폭 x 4 - 2.4, 양끝을 45cm씩 비워 벽 모서리의 빗물관과 떨어뜨림): 간판 판을 늘여 쓰던 상자 대신 따로 그린다 */
export function awnings(T, api, { scene, streamer }) {
  const MAX = 1500, g = lv => geo(T, S.stallAwning, lv, null, { extra: 'part' }), std = g(1), mat = new T.MeshLambertMaterial({ vertexColors: true }), mesh = new T.InstancedMesh(std, mat, MAX);
  // 밤에는 가게 불빛이 천을 비춘다(추정: 상가 앞 소품과 같은 세기, public/props/shop-fronts.js SPILL)
  mat.emissive.setRGB(1, .86, .68); Object.defineProperty(mat, 'emissiveIntensity', { get: () => .045 * Math.min(1, Math.max(0, (streamer?.mats?.shop?.emissiveIntensity || 0) - .1)) });
  patch(mat, 'stall-awnings', 'attribute float part;', AWN_SHADER);
  const M = new T.Matrix4(), Z = new T.Matrix4().makeScale(0, 0, 0), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), P = new T.Vector3(), V = new T.Vector3(), C = new T.Color();
  mesh.name = 'stall-awnings'; mesh.receiveShadow = true; mesh.setColorAt(0, C.setRGB(1, 1, 1)); mesh.count = 0; scene.add(mesh);
  const draw = api.skin = items => {
    let n = 0;
    items.forEach((it, i) => {
      if (it.s?.[0] !== 1.7) return;
      api.mesh.setMatrixAt(i, Z); if (n >= MAX) return;
      const nx = Math.cos(it.yaw), nz = -Math.sin(it.yaw);
      if (underRoof(it.x + nx, it.z + nz) || underArcade(it.x + nx, it.z + nz)) return; // no awning under the roof of a market alley
      if (globalThis.__storefronts?.owns(it.x, it.z) || garages.at(it.x, it.z)) return; // a front with a canopy of its own (props-ext/storefronts.js)
      if (globalThis.__realWall?.(it.x, it.z, nx, nz)) return; // signs recorded one by one (street-signs.js): a made up awning would cover the real boards
      mesh.setMatrixAt(n, M.compose(P.set(it.x + nx * .25, it.y, it.z + nz * .25), Q.setFromAxisAngle(UP, Math.atan2(nx, nz)), V.set(((it.s[2] + 2.4) / 4 - .9) / S.AWN.L, 1, 1))); mesh.setColorAt(n++, C.setRGB(...canvasAt(it.x, it.z)));
    });
    mesh.count = n; mesh.visible = n > 0; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true; if (n) mesh.computeBoundingSphere();
  };
  draw(api.items); api.mesh.instanceMatrix.needsUpdate = true;
  const L = levels(scene, mesh, () => g(2), g(0)), again = () => draw(api.items), own = globalThis.__storefrontsChanged ||= new Set();
  own.add(again);
  return { dispose() { own.delete(again); L.dispose(); api.skin = null; scene.remove(mesh); mesh.dispose(); std.dispose(); mat.dispose(); } };
}
/** 벽 실외기와 2층 창살(src/wall-units.js): 모델 파일 wall-ac-unit에 벽 뒤로 접은 창살을 붙인다 */
export function units(T, { mesh }, { scene }) {
  let L, dead = false, std;
  const g = s => glbPart(`wall-ac-unit${s}`).then(a => join(T, a, toGeometry(T, { k: S.shape(S.unitBars, s === '-far' ? 0 : s ? 2 : 1), flip: true })));
  g('').then(a => { if (dead) return a.dispose(); mesh.name = 'wall-units'; swap(mesh, std = a); L = levels(scene, mesh, () => g('-hi'), () => g('-far')); }).catch(noModel('wall-ac-unit'));
  return { dispose() { dead = true; L?.dispose(); std?.dispose(); } };
}
function join(T, a, b) {
  const g = new T.BufferGeometry(), n = a.attributes.position.count;
  for (const k of ['position', 'normal', 'color']) { const v = new Float32Array((n + b.attributes.position.count) * 3); for (const [s, o] of [[a.attributes[k], 0], [b.attributes[k], n]]) for (let i = 0; i < s.count; i++) { v[(o + i) * 3] = s.getX(i); v[(o + i) * 3 + 1] = s.getY(i); v[(o + i) * 3 + 2] = s.getZ(i); } g.setAttribute(k, new T.BufferAttribute(v, 3)); }
  g.setIndex([...a.index ? a.index.array : Array(n).keys(), ...[...b.index.array].map(i => i + n)]); g.userData.pair = a.index ? a.index.count : n; /* 실외기는 창살 없이, 창살은 실외기 없이 그린다 */ a.dispose(); b.dispose(); return g;
}
