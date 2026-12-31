// 서울광장, 청계광장 히어로 모델의 화분과 화단을 철에 맞춘다: 잎 없는 철(lib/tree-season.js bareAt, 서울 12/1 ~ 4/4)에는
// 꽃 송이를 감추고 화분 나무를 원뿔 상록수로 바꾼다. 둥근 관목(회양목류로 봄, 추정)은 늘푸른나무라 겨울 색으로만 바꾼다.
// 모델은 Blender로 내보낸 것(scripts/gwanghwamun/gen_city_plazas.py)이라 파일은 그대로 두고, 처음 볼 때 정점색 재질의
// 이어진 조각(잎 덩어리 하나 = 정이십면체 12 또는 42 정점)을 나눠 한 번만 가려 둔다. 감출 조각은 정점을 한 점으로 모아 넓이를 0으로 만든다
// (그림자, 그리기 호출, 재질 모두 그대로). 꽃이 지는 때를 나무 잎 지는 날짜와 같게 본 것은 추정이다.
import { bareAt, foliageAt } from '../lib/tree-season.js';

const NAMES = ['lm-near-seoul-plaza', 'lm-near-cheonggye-plaza'];

// 잔디: 11월 한 달 동안 누렇게 마르고 3월 말부터 4월 중순까지 다시 푸르러진다 (서울 들잔디의 휴면기로 본 추정, 확인용 ?season=).
// 모델의 여름 잔디색에 곱하는 선형 배율이라 얼룩과 결은 그대로 남고 그리기 비용도 늘지 않는다. 볏짚색에 초록을 조금 남긴 눈대중 값이다.
const clamp1 = x => Math.max(0, Math.min(1, x));
export function lawnDry(t = Date.now(), q = typeof location < 'u' ? new URLSearchParams(location.search).get('season') : null) {
  if (q) return q === 'bare' ? 1 : 0;
  const k = new Date(t + 9 * 36e5), d = (k - Date.UTC(k.getUTCFullYear(), 0, 1)) / 864e5 + 1;
  return d > 200 ? clamp1((d - 305) / 30) : clamp1((108 - d) / 24);
}
export const STRAW = {
  lawn: [2.45, 1.12, 2.5], // Plaza_Lawn 재질 색 (잔디 텍스처에 곱함)
  grass: [1.7, .76, 1.4], // 광화문광장: 돌 재질 안에 정점색으로 칠한 잔디
  turf: [1.55, 1.16, 1.75], // DDP 지붕 정원: 구조 텍스처의 잔디 띠
  bank: [1.08, .83, 1.96], // 수원 화성 성벽 안쪽 흙둑: 옆의 겨울 잔디밭과 같은 톤
  hill: [2.7, 1.42, 2.2], // 이화여대 ECC 지붕 정원: 위성사진의 겨울 잔디에 맞춘 눈대중 값
  mound: [1.8, 1.12, 1.4], // 왕릉 봉분과 사초지: 둘레 겨울 풀밭 색에 맞춘 눈대중 값
};
/** 광화문광장 정점색(선형 0~1) 가운데 위를 보는 잔디와 화단 바닥. 솔잎과 관목의 짙은 초록(g .13 아래)은 늘푸른나무라 뺀다 */
export const isGrass = (r, g, b, up) => up > .7 && g > .13 && g < .4 && g > r * 1.25 && g > b * 2.2;
/** DDP 구조 텍스처의 잔디 띠 (scripts/blender/gen_ddp.py BANDS.turf = 744~992 / 1024). 같은 띠를 색을 입혀 쓰는 시설물은 뺀다 */
export const inTurf = (v, r = 1, g = 1, b = 1) => v > 744 / 1024 && v < 992 / 1024 && Math.abs(r - g) < .03 && Math.abs(b - g) < .03;
const turf = (a, i) => inTurf(a.uv.getY(i), a.color.getX(i), a.color.getY(i), a.color.getZ(i));
/** 왕릉 봉분은 옆이 가파르므로 면의 방향을 보지 않는다. 단청의 녹색은 푸른 기가 많아 걸리지 않는다 */
export const isMound = (r, g, b) => g > .13 && g < .4 && g > r * 1.12 && g > b * 2.2;
/** ECC 지붕 잔디. 울타리와 관목은 붉은 기가 더 적어 늘푸른 채로 남는다 (scripts/blender/gen_a74_ewha_ecc.py LAWN, HEDGE, SHRUB) */
export const isHill = (r, g, b) => g > .1 && g < .24 && r > g * .615 && r < g * .9 && g > b * 2.2;
const MOUND = { tone: STRAW.mound, pick: a => i => isMound(a.color.getX(i), a.color.getY(i), a.color.getZ(i)) };
const BANK = { ...MOUND, tone: STRAW.bank };
export const isTomb = name => /^lm-near-(tomb-|yeoju-yeongneung|gyeongju-daereungwon|.*-tumuli$)/.test(name);
const FIELDS = {
  'lm-near-ewha-ecc': { tone: STRAW.hill, plain: 1, pick: a => i => isHill(a.color.getX(i), a.color.getY(i), a.color.getZ(i)) }, // 텍스처 좌표가 없는 모델
  'lm-near-gwanghwamun-square': { tone: STRAW.grass, pick: a => i => isGrass(a.color.getX(i), a.color.getY(i), a.color.getZ(i), a.normal.getY(i)) },
  // 합친 메쉬라 lmI가 재질 번호(0 유리, 1 구조)다. 합치기 전이면 재질 이름으로 고른다
  'lm-near-ddp': { tone: STRAW.turf, pick: (a, m) => a.lmI ? i => a.lmI.getX(i) > .5 && turf(a, i) : /Structure/.test(m.material?.name || '') ? i => turf(a, i) : null },
};
// 선형 정점색(0~255) 분류: 꽃(자홍, 노랑, 보라, 흰색, 주황), 붉은 잎, 연두 잎. 솔잎(짙은 초록)과 목재, 화강석은 어느 것도 아니다
export const hueOf = (r, g, b) => r > 184 && g > 184 ? 'f' : b > r && r > g * 1.6 && b > 64 ? 'f' : r > 144 && b < 48 && g > r * .4 ? 'f'
  : r > 56 && g < r * .32 ? (b > g ? 'f' : 'r') : g >= 44 && g > r * 1.5 && g > b * 2 ? 'g' : '';

/** 정점색 메쉬에서 철 따라 바뀌는 조각을 고른다: flower(겨울에 감춤), leaf(화분 나무 잎 덩어리), dome(둥근 관목). pos, col은 정점 배열(col은 0~255), idx는 삼각형 색인, sc는 모델 단위 → m 배율. 돌려주는 값: 조각별 정점 목록 */
export function winterParts(...a) { const it = winterSteps(...a); let r; do r = it.next(); while (!r.done); return r.value; }
/** 같은 일을 조금씩 나눠 한다 (한 번에 하면 25 ms) */
export function* winterSteps(pos, col, idx, sc = 1, cs = 3) {
  const n = pos.length / 3, par = new Int32Array(n).map((_, i) => i);
  const find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  // 내보내기가 같은 자리 정점을 면마다 따로 둘 수 있어 자리(양자화 격자)로도 묶는다
  let size = 1024; while (size < n * 2) size *= 2;
  const at = new Int32Array(size).fill(-1), own = new Uint8Array(n), F = new Float32Array(3), B = new Int32Array(F.buffer);
  for (let i = 0; i < n; i++) {
    if ((i & 2047) === 2047) yield;
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; F[0] = x + 0; F[1] = y + 0; F[2] = z + 0;
    let k = Math.imul(Math.imul(Math.imul(B[0], 73856093) ^ B[1], 19349663) ^ B[2], 83492791); k = (k ^ k >>> 15) & size - 1;
    let j; while ((j = at[k]) >= 0 && (pos[j * 3] !== x || pos[j * 3 + 1] !== y || pos[j * 3 + 2] !== z)) k = k + 1 & size - 1;
    if (j < 0) { at[k] = i; own[i] = 1; } else par[find(i)] = find(j);
  }
  for (let f = 0; f < idx.length; f += 3) { if (f % 6144 === 6141) yield; const a = find(idx[f]); par[find(idx[f + 1])] = a; par[find(idx[f + 2])] = a; }
  const C = new Map();
  for (let i = 0; i < n; i++) { if ((i & 2047) === 2047) yield; const r = find(i); let c = C.get(r); if (!c) C.set(r, c = { v: [], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], h: {}, np: 0 }); c.v.push(i); c.np += own[i]; for (let k = 0; k < 3; k++) { const q = pos[i * 3 + k] * sc; if (q < c.lo[k]) c.lo[k] = q; if (q > c.hi[k]) c.hi[k] = q; } const u = hueOf(col[i * cs], col[i * cs + 1], col[i * cs + 2]); c.h[u] = (c.h[u] || 0) + 1; }
  const all = [...C.values()];
  for (const c of all) { c.w = Math.max(c.hi[0] - c.lo[0], c.hi[2] - c.lo[2]); c.t = c.hi[1] - c.lo[1]; c.x = (c.lo[0] + c.hi[0]) / 2; c.z = (c.lo[2] + c.hi[2]) / 2; c.hue = Object.entries(c.h).sort((a, b) => b[1] - a[1])[0][0]; }
  yield;
  // 화분 나무 줄기: 가늘고(폭 15 cm 아래) 0.8 ~ 2.2 m 높이의 조각. 잎 덩어리는 줄기 둘레에 셋씩 모여 있다
  const stems = all.filter(c => c.w < .15 && c.t > .8 && c.t < 2.2);
  const out = [];
  for (const c of all) {
    if (c.np !== 12 && c.np !== 42) continue;
    const s = c.np === 42 && stems.find(s => Math.hypot(s.x - c.x, s.z - c.z) < .7 && c.lo[1] > s.lo[1] + .6);
    if (s) (s.crown ||= []).push(c);
    else if (c.hue === 'f' && c.np === 12 || c.np === 12 && c.w < .32) out.push({ v: c.v, kind: 'flower' });
    else if (c.hue === 'g' || c.np === 42) out.push({ v: c.v, kind: 'dome' });
  }
  // 큰 덩어리부터 아래에 놓아 겨울 원뿔을 만든다
  for (const s of stems) (s.crown || []).sort((a, b) => b.w - a.w).forEach((c, tier) => out.push({ v: c.v, kind: 'leaf', tier, foot: [s.x, s.lo[1], s.z], box: [c.lo, c.hi] }));
  return out;
}

// 겨울 화분: 잎 지는 나무 대신 원뿔로 다듬은 늘푸른나무(측백류)를 심은 것으로 본다. 서울 거리 화분에 흔한 모습이고 자리마다의 수종은 추정이다.
// 잎 덩어리 셋을 줄기에 층층이 쌓는다: [흙에서 가운데까지 높이, 반지름, 반높이] (m)
const CONE = [[.4, .37, .46], [.83, .27, .42], [1.2, .155, .42]];
/** 원뿔로 옮긴 정점 자리 (m). p는 원래 자리, q는 winterParts의 leaf 조각 */
export function conePoint(q, p) {
  const [cy, r, h] = CONE[Math.min(q.tier, 2)], [lo, hi] = q.box, k = .86 + .2 * Math.abs(Math.sin(q.foot[0] * 12.9 + q.foot[2] * 78.2));
  const u = [0, 1, 2].map(i => (p[i] - (lo[i] + hi[i]) / 2) / ((hi[i] - lo[i]) / 2 || 1));
  return [q.foot[0] + u[0] * r * k, q.foot[1] + (cy + u[1] * h) * k, q.foot[2] + u[2] * r * k];
}
// 겨울 잎 색 (선형): 측백은 짙은 초록, 회양목은 추위에 갈색이 돈다
// 잎이 있는 철에는 모델의 밝은 연두를 실제 잎 밝기로 낮추고, 붉은 잎은 단풍 때만 붉다
const SUMMER = [.062, .135, .032], AUTUMN = .72;
const WINTER = { leaf: [.058, .09, .032], dome: [.078, .098, .032] };

// 매끈한 덩어리에 잎을 입힌다: 잎 뭉치와 틈의 밝기, 기울어진 법선, 들쭉날쭉한 가장자리. 텍스처와 그리기 호출은 늘지 않는다
const LEAF_V = '#include <common>\nattribute float aLeaf;\nvarying vec4 vLeaf;';
const LEAF_F = `#include <common>
varying vec4 vLeaf;
float lfTone = 0.;
const float lfBump = .05;
float lfHash( vec3 p ) { p = fract( p * vec3( .1031, .1030, .0973 ) ); p += dot( p, p.yzx + 33.33 ); return fract( ( p.x + p.y ) * p.z ); }
float lfNoise( vec3 p ) {
  vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
  float a = mix( mix( lfHash( i ), lfHash( i + vec3( 1., 0., 0. ) ), f.x ), mix( lfHash( i + vec3( 0., 1., 0. ) ), lfHash( i + vec3( 1., 1., 0. ) ), f.x ), f.y );
  float b = mix( mix( lfHash( i + vec3( 0., 0., 1. ) ), lfHash( i + vec3( 1., 0., 1. ) ), f.x ), mix( lfHash( i + vec3( 0., 1., 1. ) ), lfHash( i + vec3( 1., 1., 1. ) ), f.x ), f.y );
  return mix( a, b, f.z );
}`;
const LEAF_C = `#include <color_fragment>
if ( vLeaf.w > .5 ) {
  vec3 lp = vLeaf.xyz + 200.;
  float near = 1. - smoothstep( .012, .05, length( fwidth( vLeaf.xyz ) ) );
  float tuft = lfNoise( lp * 11. ), leaf = mix( .5, lfNoise( lp * vec3( 42., 34., 42. ) ) * .6 + lfNoise( lp * 85. ) * .4, near );
  lfTone = tuft * .45 + leaf * .55;
  float rim = dot( normalize( vNormal ), normalize( vViewPosition ) );
  if ( rim < .46 * smoothstep( .35, .75, 1. - lfTone ) ) discard;
  diffuseColor.rgb *= mix( .3, 1.75, smoothstep( .25, .75, lfTone ) );
  diffuseColor.rg *= 1. + vec2( .22, .06 ) * ( leaf - .5 );
}`;
const LEAF_N = `#include <normal_fragment_maps>
if ( vLeaf.w > .5 ) {
  vec3 lfX = dFdx( - vViewPosition ), lfY = dFdy( - vViewPosition ), lfA = cross( lfY, normal ), lfB = cross( normal, lfX );
  float lfD = dot( lfX, lfA );
  if ( abs( lfD ) > 1e-12 ) normal = normalize( normal - lfBump * ( dFdx( lfTone ) * lfA + dFdy( lfTone ) * lfB ) / lfD );
}`;
function leafy(THREE, m, parts) {
  const a = new Float32Array(m.geometry.attributes.position.count);
  for (const p of parts) if (p.kind !== 'flower') for (const i of p.v) a[i] = 1;
  m.geometry.setAttribute('aLeaf', new THREE.BufferAttribute(a, 1));
  m.material.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', LEAF_V).replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeaf = vec4( position * length( modelMatrix[0].xyz ), aLeaf );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', LEAF_F).replace('#include <color_fragment>', LEAF_C).replace('#include <normal_fragment_maps>', LEAF_N);
  };
  m.material.customProgramCacheKey = () => 'plaza-leaf-1';
  m.material.needsUpdate = true;
}

/** 넓은 잔디를 정점색으로 칠한 다른 명소: 모델의 색을 훑어 고른 목록 (녹차밭, 인조 잔디, 녹색 방수 옥상은 뺌) */
export const LAWNS = new Set((
  'arboretum-jade-garden arboretum-sejong asan-medical astro-yanggu-center busan-maritime-museum campus-city-hongik civic-busan-city-hall civic-busan-district-court ' +
  'civic-chungnam-office civic-daejeon-city-hall civic-gyeonggi-office civic-sejong-city-hall civic-suwon-convention civic-suwon-district-court civic-ulsan-city-hall ' +
  'culture-gangneung-arts culture-gyeongju-arts daegu-art-museum daejeon-korail-towers daejeon-national-science-museum dam-soyanggang eco-seocheon-ecorium ' +
  'eco-taebaek-paleozoic fort-ulsan-eonyang-eupseong ganghwa-bugeunri-dolmen gwacheon-mmca gwanggyo-department-store gwangju-acc gwangyang-jeonnam-art-museum ' +
  'gyeongju-yangdong-village hanam-union-tower hospital-inha-incheon hospital-snubh-bundang hospital-ulsan-univ lib-national-sejong lit-wonju-parkkyongni ' +
  'memorial-geoje-pow-park pangyo-it-center pangyo1-avenue-hill pangyo1-avenue-north pangyo1-avenue-south pangyo1-campus pangyo1-innovalley pangyo1-seven ' +
  'pangyo1-southwest pangyo1-square pangyo1-uspace pangyo1-west pangyo2-east-c1 pangyo2-east-hub pangyo2-loop pangyo2-west pangyo2-west-park pangyo3-a2 pangyo3-a3 ' +
  'pangyo3-a4 pangyo3-school ranch-pyeongchang-daegwallyeong rest-daegwallyeong ruin-gyeongju-janghangri-saji ruin-hapcheon-yeongamsaji ruin-wonju-geodonsaji ' +
  'samsung-seocho sejong-government-complex sejong-government-complex-northeast sejong-government-complex-northwest sejong-government-complex-south sejong-ieung-bridge ' +
  'seocho-superville-a seoul-forest-sharp-101 seoul-forest-sharp-102 seoul-forest-sharp-103 songdo-world-writing-museum tech-daejeon-daedeok tech-suwon-gwanggyo'
).split(' '));
/** 위를 보는 잔디. 울타리와 나무는 붉은 기가 적고, 녹색 방수 페인트는 푸른 기가 많아 걸리지 않는다 */
export const isLawn = (r, g, b, up) => up > .9 && g > .095 && g < .4 && r > g * .6 && r < g * .95 && b < g * .5 && b > g * .18;
/** 마른 잔디색: 여름 모델마다 다른 밝기를 가운데로 모으고 볏짚색을 입힌다 (위성사진의 겨울 잔디에 맞춘 눈대중 값) */
export const strawOf = (g, k = .1 + .5 * g) => [1.22 * k, k, .42 * k];

export function createPlazaSeason({ THREE }, scene) {
  const done = new WeakMap(), fields = new WeakMap();
  // 정점색 잔디: 처음 한 번 잔디 정점과 여름 색을 적어 두고, 마른 정도가 바뀔 때만 다시 쓴다
  const dryField = (m, F, dry) => {
    const a = m.geometry?.attributes, K = a?.color; if (!m.isMesh || !K || !a.normal || F !== MOUND && !F.plain && !a.uv) return; // the tomb models carry no uv
    let s = fields.get(m.geometry);
    if (!s) {
      const pick = F.pick(a, m), at = [], was = [];
      if (pick) for (let i = 0; i < K.count; i++) if (pick(i)) { at.push(i); was.push(K.getX(i), K.getY(i), K.getZ(i)); }
      fields.set(m.geometry, s = { at, was, dry: 0 });
    }
    if (s.dry === dry || !s.at.length) return;
    s.dry = dry;
    const top = K.array instanceof Float32Array || K.data?.array instanceof Float32Array ? 9 : 1; // 정수 색은 1을 넘지 못한다
    s.at.forEach((i, j) => K.setXYZ(i, ...F.tone.map((k, c) => Math.min(top, s.was[j * 3 + c] * (1 + (k - 1) * dry)))));
    if (K.data) K.data.needsUpdate = true; else K.needsUpdate = true;
  };
  const lawns = new WeakMap(), dryLawn = (m, dry) => {
    const a = m.geometry?.attributes, K = a?.color; if (!m.isMesh || !K || !a.normal) return;
    let s = lawns.get(m.geometry);
    if (!s) {
      lawns.set(m.geometry, s = { at: [], was: [], dry: 0 });
      for (let i = 0; i < K.count; i++) { const g = K.getY(i); if (g > .095 && g < .4 && isLawn(K.getX(i), g, K.getZ(i), a.normal.getY(i))) { s.at.push(i); s.was.push([K.getX(i), g, K.getZ(i)]); } }
    }
    if (s.dry === dry || !s.at.length) return;
    s.dry = dry;
    s.at.forEach((i, j) => { const c = s.was[j], d = strawOf(c[1]); K.setXYZ(i, ...c.map((v, k) => v + (d[k] - v) * dry)); });
    if (K.data) K.data.needsUpdate = true; else K.needsUpdate = true;
  };
  let dead = 0, root = null;
  // 처음 보는 모델은 조각을 고르는 데 오래 걸린다: 프레임마다 조금씩 하고, 끝난 뒤 한꺼번에 올린다. 나누어 줄 곳이 없으면(시험) 바로 한다
  let busy = null;
  const apply = () => {
    if (dead || busy) return;
    const it = steps(), W = globalThis.__koopWork;
    if (W?.run) busy = W.run(it).catch(e => console.warn('[plaza season]', e)).then(() => { busy = null; });
    else while (!it.next().done);
  };
  const steps = function* () {
    root = root?.parent ? root : scene.getObjectByName('seoul-hero-landmarks');
    if (!root) return;
    const bare = bareAt(), season = bare ? 'bare' : (typeof location < 'u' ? new URLSearchParams(location.search).get('season') : null) === 'autumn' || foliageAt(Date.now()) > .3 ? 'autumn' : 'summer', dry = Math.round(lawnDry() * 20) / 20;
    for (const g of [...root.children]) {
      if (dead) return;
      const F = FIELDS[g.name] || (isTomb(g.name) ? MOUND : g.name.startsWith('lm-near-kr-hwaseong-wall-') ? BANK : null);
      if (F) for (const m of [...g.children]) { dryField(m, F, dry); yield; }
      if (LAWNS.has(g.name.slice(8))) for (const m of [...g.children]) { dryLawn(m, dry); yield; }
      if (!NAMES.includes(g.name)) continue;
      for (const m of [...g.children]) {
        if (m.isMesh && /Lawn/.test(m.material?.name || '')) { const c = m.material.color, u = m.material.userData, k = STRAW.lawn; u.turf ||= c.clone(); c.setRGB(u.turf.r * (1 + (k[0] - 1) * dry), u.turf.g * (1 + (k[1] - 1) * dry), u.turf.b * (1 + (k[2] - 1) * dry)); }
        const G = m.geometry, P = G?.attributes?.position, K = G?.attributes?.color;
        if (!m.isMesh || !P || !K || !G.index || P.count < 1000) continue;
        let s = done.get(G);
        if (!s) {
          // 위치는 끼워 넣은 버퍼(양자화 정수)일 수 있어 getX로 읽고 setXYZ로 쓴다
          const n = P.count, pos = new Float32Array(n * 3), col = new Uint8Array(n * 3);
          for (let i = 0; i < n; i++) { if ((i & 2047) === 2047) yield; pos[i * 3] = P.getX(i); pos[i * 3 + 1] = P.getY(i); pos[i * 3 + 2] = P.getZ(i); col[i * 3] = K.getX(i) * 255; col[i * 3 + 1] = K.getY(i) * 255; col[i * 3 + 2] = K.getZ(i) * 255; }
          m.updateMatrixWorld(true); const sc = new THREE.Vector3().setFromMatrixScale(m.matrixWorld).y;
          s = { parts: yield* winterSteps(pos, col, G.index.array, sc), pos, col, sc, on: '' };
          if (dead || m.geometry !== G || !G.index) continue; // 그사이 치워졌다
          done.set(G, s); yield;
          if (s.parts.some(p => p.kind !== 'flower')) leafy(THREE, m, s.parts);
        }
        if (s.on === season) continue;
        s.on = season;
        let count = 0;
        for (const p of s.parts) {
          if ((count += p.v.length) > 600) { count = 0; yield; }
          const o = p.v[0] * 3, red = s.col[o] > s.col[o + 1], tone = p.kind === 'flower' ? null : bare ? WINTER[p.kind] : red && season === 'autumn' ? [0, 1, 2].map(k => s.col[o + k] / 255 * AUTUMN) : SUMMER, lead = red ? 0 : 1, top = tone && Math.max(...p.v.map(i => s.col[i * 3 + lead]));
          for (const i of p.v) {
            let q = [0, 1, 2].map(k => s.pos[i * 3 + k]);
            if (bare && p.kind === 'flower') q = [0, 1, 2].map(k => s.pos[o + k]);
            else if (bare && p.kind === 'leaf') q = conePoint(p, q.map(x => x * s.sc)).map(x => x / s.sc);
            P.setXYZ(i, ...q);
            if (tone) K.setXYZ(i, ...tone.map(x => x * s.col[i * 3 + lead] / top));
          }
        }
        if (K.data) K.data.needsUpdate = true; else K.needsUpdate = true;
        if (P.data) P.data.needsUpdate = true; else P.needsUpdate = true;
      }
    }
  };
  const tick = setInterval(apply, 3000);
  return { apply, dispose() { dead = 1; clearInterval(tick); } };
}
