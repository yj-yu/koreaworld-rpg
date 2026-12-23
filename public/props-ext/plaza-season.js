// 서울광장, 청계광장 히어로 모델의 화분과 화단을 철에 맞춘다: 잎 없는 철(lib/tree-season.js bareAt, 서울 12/1 ~ 4/4)에는
// 꽃 송이와 화분 나무(산단풍, 마가목)의 잎 덩어리를 감춘다. 둥근 관목(회양목류로 봄, 추정)은 늘푸른나무라 그대로 둔다.
// 모델은 Blender로 내보낸 것(scripts/gwanghwamun/gen_city_plazas.py)이라 파일은 그대로 두고, 처음 볼 때 정점색 재질의
// 이어진 조각(잎 덩어리 하나 = 정이십면체 12 또는 42 정점)을 나눠 한 번만 가려 둔다. 감출 조각은 정점을 한 점으로 모아 넓이를 0으로 만든다
// (그림자, 그리기 호출, 재질 모두 그대로). 꽃이 지는 때를 나무 잎 지는 날짜와 같게 본 것은 추정이다.
import { bareAt } from '../lib/tree-season.js';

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
};
/** 광화문광장 정점색(선형 0~1) 가운데 위를 보는 잔디와 화단 바닥. 솔잎과 관목의 짙은 초록(g .13 아래)은 늘푸른나무라 뺀다 */
export const isGrass = (r, g, b, up) => up > .7 && g > .13 && g < .4 && g > r * 1.25 && g > b * 2.2;
/** DDP 구조 텍스처의 잔디 띠 (scripts/blender/gen_ddp.py BANDS.turf = 744~992 / 1024). 같은 띠를 색을 입혀 쓰는 시설물은 뺀다 */
export const inTurf = (v, r = 1, g = 1, b = 1) => v > 744 / 1024 && v < 992 / 1024 && Math.abs(r - g) < .03 && Math.abs(b - g) < .03;
const turf = (a, i) => inTurf(a.uv.getY(i), a.color.getX(i), a.color.getY(i), a.color.getZ(i));
const FIELDS = {
  'lm-near-gwanghwamun-square': { tone: STRAW.grass, pick: a => i => isGrass(a.color.getX(i), a.color.getY(i), a.color.getZ(i), a.normal.getY(i)) },
  // 합친 메쉬라 lmI가 재질 번호(0 유리, 1 구조)다. 합치기 전이면 재질 이름으로 고른다
  'lm-near-ddp': { tone: STRAW.turf, pick: (a, m) => a.lmI ? i => a.lmI.getX(i) > .5 && turf(a, i) : /Structure/.test(m.material?.name || '') ? i => turf(a, i) : null },
};
// 선형 정점색(0~255) 분류: 꽃(자홍, 노랑, 보라, 흰색, 주황), 붉은 잎, 연두 잎. 솔잎(짙은 초록)과 목재, 화강석은 어느 것도 아니다
export const hueOf = (r, g, b) => r > 184 && g > 184 ? 'f' : b > r && r > g * 1.6 && b > 64 ? 'f' : r > 144 && b < 48 && g > r * .4 ? 'f'
  : r > 56 && g < r * .32 ? (b > g ? 'f' : 'r') : g >= 44 && g > r * 1.5 && g > b * 2 ? 'g' : '';

/** 정점색 메쉬에서 겨울에 감출 정점을 고른다. pos, col은 정점 배열(col은 0~255), idx는 삼각형 색인, sc는 모델 단위 → m 배율. 돌려주는 값: 조각별 정점 목록 */
export function winterParts(pos, col, idx, sc = 1, cs = 3) {
  const n = pos.length / 3, par = new Int32Array(n).map((_, i) => i);
  const find = i => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; };
  // 내보내기가 같은 자리 정점을 면마다 따로 둘 수 있어 자리(양자화 격자)로도 묶는다
  const at = new Map();
  for (let i = 0; i < n; i++) { const k = pos[i * 3] + ',' + pos[i * 3 + 1] + ',' + pos[i * 3 + 2], j = at.get(k); if (j === undefined) at.set(k, i); else par[find(i)] = find(j); }
  for (let f = 0; f < idx.length; f += 3) { const a = find(idx[f]); par[find(idx[f + 1])] = a; par[find(idx[f + 2])] = a; }
  const C = new Map();
  for (let i = 0; i < n; i++) { const r = find(i); let c = C.get(r); if (!c) C.set(r, c = { v: [], lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], h: {}, p: new Set() }); c.v.push(i); c.p.add(pos[i * 3] + ',' + pos[i * 3 + 1] + ',' + pos[i * 3 + 2]); for (let k = 0; k < 3; k++) { const q = pos[i * 3 + k] * sc; if (q < c.lo[k]) c.lo[k] = q; if (q > c.hi[k]) c.hi[k] = q; } const u = hueOf(col[i * cs], col[i * cs + 1], col[i * cs + 2]); c.h[u] = (c.h[u] || 0) + 1; }
  const all = [...C.values()];
  for (const c of all) { c.w = Math.max(c.hi[0] - c.lo[0], c.hi[2] - c.lo[2]); c.t = c.hi[1] - c.lo[1]; c.x = (c.lo[0] + c.hi[0]) / 2; c.z = (c.lo[2] + c.hi[2]) / 2; c.hue = Object.entries(c.h).sort((a, b) => b[1] - a[1])[0][0]; c.np = c.p.size; }
  // 화분 나무 줄기: 가늘고(폭 15 cm 아래) 1 ~ 2 m 높이의 조각
  const stems = all.filter(c => c.w < .15 && c.t > 1 && c.t < 2.2);
  const out = [];
  for (const c of all) {
    if (c.np !== 12 && c.np !== 42) continue;
    const flower = c.hue === 'f' && c.np === 12, small = c.np === 12 && c.w < .32;
    const leaf = c.np === 42 && (c.hue === 'r' || c.hue === 'g' && stems.some(s => Math.hypot(s.x - c.x, s.z - c.z) < .7 && c.lo[1] > s.lo[1] + .9));
    if (flower || small || leaf) out.push({ v: c.v, kind: leaf ? 'leaf' : 'flower' });
  }
  return out;
}

export function createPlazaSeason({ THREE }, scene) {
  const done = new WeakMap(), fields = new WeakMap();
  // 정점색 잔디: 처음 한 번 잔디 정점과 여름 색을 적어 두고, 마른 정도가 바뀔 때만 다시 쓴다
  const dryField = (m, F, dry) => {
    const a = m.geometry?.attributes, K = a?.color; if (!m.isMesh || !K || !a.uv || !a.normal) return;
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
  let dead = 0, root = null;
  const apply = () => {
    if (dead) return;
    root = root?.parent ? root : scene.getObjectByName('seoul-hero-landmarks');
    if (!root) return;
    const bare = bareAt(), dry = Math.round(lawnDry() * 20) / 20;
    for (const g of root.children) {
      if (FIELDS[g.name]) for (const m of g.children) dryField(m, FIELDS[g.name], dry);
      if (!NAMES.includes(g.name)) continue;
      for (const m of g.children) {
        if (m.isMesh && /Lawn/.test(m.material?.name || '')) { const c = m.material.color, u = m.material.userData, k = STRAW.lawn; u.turf ||= c.clone(); c.setRGB(u.turf.r * (1 + (k[0] - 1) * dry), u.turf.g * (1 + (k[1] - 1) * dry), u.turf.b * (1 + (k[2] - 1) * dry)); }
        const G = m.geometry, P = G?.attributes?.position, K = G?.attributes?.color;
        if (!m.isMesh || !P || !K || !G.index || P.count < 1000) continue;
        let s = done.get(G);
        if (!s) {
          // 위치는 끼워 넣은 버퍼(양자화 정수)일 수 있어 getX로 읽고 setXYZ로 쓴다
          const n = P.count, pos = new Float32Array(n * 3), col = new Uint8Array(n * 3);
          for (let i = 0; i < n; i++) { pos[i * 3] = P.getX(i); pos[i * 3 + 1] = P.getY(i); pos[i * 3 + 2] = P.getZ(i); col[i * 3] = K.getX(i) * 255; col[i * 3 + 1] = K.getY(i) * 255; col[i * 3 + 2] = K.getZ(i) * 255; }
          m.updateMatrixWorld(true); const sc = new THREE.Vector3().setFromMatrixScale(m.matrixWorld).y;
          done.set(G, s = { parts: winterParts(pos, col, G.index.array, sc), pos, on: false });
        }
        if (s.on === bare) continue;
        s.on = bare;
        for (const p of s.parts) { const o = p.v[0] * 3; for (const i of p.v) { const q = bare ? o : i * 3; P.setXYZ(i, s.pos[q], s.pos[q + 1], s.pos[q + 2]); } }
        if (P.data) P.data.needsUpdate = true; else P.needsUpdate = true;
      }
    }
  };
  const tick = setInterval(apply, 3000);
  return { apply, dispose() { dead = 1; clearInterval(tick); } };
}
