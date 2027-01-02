// 지방 도심 상가 옥상 간판,네온: 옥상 광고판(철골 다리,뒤 함,발판 + 글자 판), 옥상 모서리 세로 탑 간판. 절차적 추정(실측 아님: 간판 위치,글자,크기 자료 없음, 상호 아님)
// 글자: 일반 낱말만(노래방, 약국, 병원, 치과, 호프, 당구장, 학원, 사우나, 안경, 한의원) + 추상 무늬 2개(동그라미, 물결). 상표,상호 없음
// 대상: 지방 청크(manifest에 없는 청크) 중 워커 1층 상가 띠 면(facesFromShop)이 150개 이상인 도심 청크(서면, 동성로, 충장로 500 ~ 800, 읍면 0)
//   건물: 상가 띠 면 안쪽 1m 점이 든 평지붕(ridge 없음) 건물, 높이(지붕 − 땅) 11 ~ 70m, 면적 100 ~ 4000㎡. 건물마다 가장 긴 상가 면 하나가 앞
//   해시 < 0.32: 옥상 광고판. 폭 W = min(0.75 × 면 길이, 12)(4m 미만이면 생략), 높이 = 폭 × 0.3(1.8 ~ 3.6m), 앞면이 상가 면 쪽(바깥),
//     지붕 변에서 1.2m 안쪽, 지붕 위 1.2m 다리. 다리,함 네 모서리가 지붕 안 0.3m
//   높이 18m 이상이고 광고판 아닌 건물의 해시 < 0.18: 세로 탑 간판(폭 1.6m, 높이 6 ~ 9m, 앞뒤 두 면, 글자 세로), 상가 면 한쪽 끝 모서리에서 안쪽 1.5m
//   판 모양 4가지(인스턴스 색 b): 0 가로 밝은 함 간판(밝은 바탕 + 색 글자), 1 가로 네온(어두운 바탕 + 빛나는 글자), 2,3 세로 같은 둘
// 밤 = 상가 재질 발광(o.streamer.mats.shop.emissiveIntensity, environment shopGlow: 낮 0.04, 노을 0.52, 밤 1.15, 야간 창,간판,셔터와 같은 값)
//   글자 판 = 함 간판(색 바탕 + 흰 글자) 또는 네온(검정 바탕 + 색 글자). 밤 발광 = (글자 × 1.7(함) / 2.6(네온) + 함 바탕 × 0.6) × 발광(최대 1.4). 낮은 발광 0.04라 거의 안 빛남
// 메시 2개(DC +2): 0 철골,함(단위 상자 Lambert + instanceColor, 이름 rooftop-signs), 1 글자 판(평면, 이름 rooftop-signs-panels)
//   글자 판 재질: Lambert + 글자 아틀라스(캔버스 2048 × 1024, 가로 칸 12줄은 왼쪽 반, 세로 칸 12개는 오른쪽 반) + onBeforeCompile:
//   인스턴스 색 = (낱말 번호 + 0.5) / 16, (색 번호 + 0.5) / 8, (모양 + 0.5) / 4 를 읽어 아틀라스 칸,색,모양을 고름(인스턴스 색을 곱하지 않음). 기존 셰이더는 안 바꿈
// 충돌체 없음. 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
// 올린 뒤에는 캔버스 픽셀을 놓는다(다시 그리지 않는 고정 아틀라스, iOS에서는 캔버스가 GPU 메모리를 따로 잡는다)
import { placedBatches } from './placed-batches.js';
import { restCanvas } from '../lib/canvas-rest.js';
import { cullBoxes } from '../props-ext/view-cull.js';

export function make(L) {
  const { THREE, createStreetProps, pip, hash, run, mergeParts, warm, isBldg, ring, insideWithMargin, facesFromShop } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, floor: Mfloor } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const IRON = lin([0.22, 0.23, 0.25]), BOXC = lin([0.3, 0.31, 0.33]);
  const WORDS = ['노래방', '약국', '병원', '치과', '호프', '당구장', '학원', '사우나', '안경', '한의원'], SHAPES = 2, NW = WORDS.length + SHAPES;
  // 색 8가지(선형): 빨강, 주황, 노랑, 초록, 청록, 파랑, 분홍, 흰
  const PAL = [[1, 0.08, 0.06], [1, 0.42, 0.05], [1, 0.85, 0.15], [0.15, 0.95, 0.3], [0.1, 0.85, 0.9], [0.15, 0.35, 1], [1, 0.2, 0.7], [0.95, 0.95, 0.92]];
  const MED = [1, 2, 3, 9];
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const MIN_FACES = 150;
  // 반환 [{ t: 0 철골,함 / 1 판, x, y(가운데), z, yaw, s, col(t 0) | w, c, m(t 1: 낱말,색,모양), bi(coll 안 건물 번호) }], 기록 placeSteps.last = { downtown, faces, cand, boards, towers }
  function* placeSteps({ tx, tz, coll: list, shop, H, bAt }) {
    const out = [], faces = shop ? facesFromShop(shop) : [], stat = { downtown: 0, faces: faces.length, cand: 0, boards: 0, towers: 0 };
    placeSteps.last = stat;
    if (faces.length < MIN_FACES) return out;
    stat.downtown = 1;
    // 면 → 건물(면 가운데에서 안쪽 1m 점이 든 건물), 건물마다 가장 긴 면
    const front = new Map();
    let k = 0;
    for (const f of faces) {
      if (++k % 64 === 0) yield;
      const mx = (f.ax + f.bx) / 2 - f.nx, mz = (f.az + f.bz) / 2 - f.nz, len = Mhypot(f.bx - f.ax, f.bz - f.az);
      const b = (bAt ? bAt(mx, mz) : list).find(o => isBldg(o) && pip(mx, mz, o.pts));
      if (!b || !list.includes(b)) continue;
      if (!front.has(b) || front.get(b).len < len) front.set(b, { f, len });
    }
    let bi = -1;
    const box = (x, y, z, yaw, s, col) => out.push({ t: 0, x, y, z, yaw, s, col, bi });
    const panel = (x, y, z, yaw, s, w, c, m) => out.push({ t: 1, x, y, z, yaw, s, w, c, m, bi });
    for (const [i, b] of list.entries()) {
      bi = i;
      const fr = front.get(b);
      if (!fr || b.ridge) continue;
      const P = b.pts, [cx, cz, A, n, gs] = ring(P, H), h = b.top - Mmin(gs / n, H(cx, cz));
      if (h < 11 || h > 70 || A < 100 || A > 4000) continue;
      stat.cand++;
      const { f, len } = fr, ux = (f.bx - f.ax) / len, uz = (f.bz - f.az) / len, nx = f.nx, nz = f.nz, yaw = Matan2(nx, nz), top = b.top;
      const r1 = hash(Mfloor(cx * 3), Mfloor(cz * 3)), r2 = hash(Mfloor(cz * 7), Mfloor(cx * 5)), r3 = hash(Mfloor(cx * 11) + 7, Mfloor(cz * 13));
      const mx = (f.ax + f.bx) / 2, mz = (f.az + f.bz) / 2;
      const at = (u, d) => [mx + ux * u - nx * d, mz + uz * u - nz * d];
      const inRoof = (u, d, m) => { const [x, z] = at(u, d); return insideWithMargin(P, n, x, z, m); };
      if (r1 < 0.32) {
        const W = Mmin(0.75 * len, 12), Hh = Mmin(3.6, Mmax(1.8, W * 0.3));
        if (W < 4) continue;
        // 판 면 d = 1.2(지붕 변 안쪽), 함 0.3 두께(d 1.2 ~ 1.5), 다리 뒤 d 2.6
        if (![[-W / 2, 1.2], [W / 2, 1.2], [-W / 2, 2.6], [W / 2, 2.6], [0, 1.9]].every(([u, d]) => inRoof(u, d, 0.3))) continue;
        const y0 = top + 1.2, [px, pz] = at(0, 1.2), [bx, bz] = at(0, 1.35), [lx, lz] = at(0, 2.6);
        box(bx, y0 + Hh / 2, bz, yaw, [W, Hh, 0.3], BOXC);
        for (const u of W > 8 ? [-W / 2 + 0.4, 0, W / 2 - 0.4] : [-W / 2 + 0.4, W / 2 - 0.4]) {
          const [ax, az] = at(u, 1.4), [qx, qz] = at(u, 2.6);
          box(ax, top + (1.2 + Hh) / 2, az, yaw, [0.15, 1.2 + Hh, 0.15], IRON);
          box((ax + qx) / 2, top + 0.6, (az + qz) / 2, yaw, [0.12, 1.2, 1.2], IRON);
        }
        box(lx, y0 + Hh * 0.5, lz, yaw, [W, 0.12, 0.12], IRON);
        // 발판: 판 밑, 지붕 변 쪽(d 0.6 ~ 1.3)
        const [wx, wz] = at(0, 0.95);
        box(wx, y0 - 0.06, wz, yaw, [W, 0.06, 0.7], IRON);
        const w = Mfloor(r2 * NW), c = Mfloor(r3 * PAL.length), m = r3 * 7 % 1 < 0.4 ? 1 : 0;
        panel(px + nx * 0.01, y0 + Hh / 2, pz + nz * 0.01, yaw, [W - 0.1, Hh - 0.1, 1], w, c, m);
        stat.boards++;
      } else if (h >= 18 && r1 > 0.82) {
        const TH = 6 + r2 * 3, side = r3 < 0.5 ? -1 : 1, u = side * (len / 2 - 1.5), d = 1.5;
        if (len < 6 || !inRoof(u, d, 1.0)) continue;
        const [x, z] = at(u, d), y0 = top + 0.6, tyaw = Matan2(ux, uz);
        box(x, top + 0.3, z, tyaw, [0.5, 0.6, 0.5], IRON);
        box(x, y0 + TH / 2, z, tyaw, [1.6, TH, 0.5], BOXC);
        const w = MED[Mfloor(r2 * 7 % 1 * MED.length)], c = Mfloor(r3 * 13 % 1 * PAL.length), m = 2 + (r2 * 3 % 1 < 0.5 ? 1 : 0);
        // 두 면: 상가 면 따라 양쪽(로컬 +z = u 방향)
        for (const s of [1, -1]) panel(x + ux * s * 0.26, y0 + TH / 2, z + uz * s * 0.26, s > 0 ? tyaw : tyaw + Math.PI, [1.5, TH - 0.1, 1], w, c, m);
        stat.towers++;
      }
    }
    return out;
  }
  // 글자 아틀라스: 2048 × 1024, 검정 바탕 흰 글자(빨강 채널 = 잉크). flipY(기본): 캔버스 아래 = v 0
  //   가로 칸 i = 왼쪽 반 줄(캔버스 줄 ROWS − 1 − i, 1024 × 85 px, 줄 높이 단위로 12 × 1), 글자 가운데(AW / 4)
  //   세로 칸 i = 오른쪽 반 열 i(85 × 1024 px, 열 너비 단위로 1 × 12), 글자 한 자씩 열 너비 간격 VP로 가운데(AH / 2)에 쌓음
  //   셰이더는 판 가로세로 비(인스턴스 행렬 크기)대로 칸 가운데 일부만 읽어 글자가 늘어나지 않음. 칸마다 글자 폭(가로, 줄 높이 단위),
  //   글자 높이(세로, 열 너비 단위)를 ext에 적어 uniform uWe로 넘김: 판에 다 들어가게 읽는 범위를 넓힘
  const ROWS = 12, AW = 2048, AH = 1024, VP = 1.08, FONT = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  const drawAtlas = g => {
    const ext = [];
    g.fillStyle = '#000'; g.fillRect(0, 0, AW, AH);
    g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const ch = AH / ROWS, cw = AW / 2 / ROWS;
    for (let i = 0; i < NW; i++) {
      const y0 = (ROWS - 1 - i) * ch, x0 = AW / 2 + i * cw, yc = j => AH / 2 + (j - (n - 1) / 2) * cw * VP;
      let n = 3;
      if (i < WORDS.length) {
        const wd = WORDS[i];
        n = wd.length;
        g.font = `bold ${Mfloor(ch * 0.72)}px ${FONT}`;
        const mw = Mmin(g.measureText?.(wd)?.width || ch * 0.72 * n, AW / 2 * 0.9);
        g.save?.(); g.translate?.(AW / 4, y0 + ch / 2); g.scale?.(Mmin(1, AW / 2 * 0.9 / (g.measureText?.(wd)?.width || mw)), 1); g.fillText(wd, 0, 0); g.restore?.();
        g.font = `bold ${Mfloor(cw * 0.8)}px ${FONT}`;
        [...wd].forEach((chr, j) => g.fillText(chr, x0 + cw / 2, yc(j)));
        ext.push([mw / ch, n * VP]);
      } else if (i === WORDS.length) {
        for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(AW / 4 + (j - 1) * ch * 1.3, y0 + ch / 2, ch * 0.36, 0, 2 * Math.PI); g.fill(); }
        for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(x0 + cw / 2, yc(j), cw * 0.38, 0, 2 * Math.PI); g.fill(); }
        ext.push([3.4, 3 * VP]);
      } else {
        // 물결: 칸 끝까지 그림(판이 길면 읽는 범위만큼 보임)
        g.lineWidth = ch * 0.1;
        for (let j = 0; j < 2; j++) { g.beginPath(); for (let x = 40; x <= AW / 2 - 40; x += 8) { const y = y0 + ch * (0.35 + j * 0.3) + Math.sin(x / 50) * ch * 0.1; x === 40 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
        for (let j = 0; j < 2; j++) { g.beginPath(); for (let y = 30; y <= AH - 30; y += 8) { const x = x0 + cw * (0.33 + j * 0.34) + Math.sin(y / 40) * cw * 0.1; y === 30 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke(); }
        ext.push([0, 0]);
      }
    }
    return ext;
  };
  // 글자 폭 기본값(캔버스 없음, node): 글자 수 × 0.72
  const EXT0 = [...WORDS.map(w => [w.length * 0.72, w.length * VP]), [3.4, 3 * VP], [0, 0]];
  // 판 재질 셰이더 고침. 빌드된 three 셰이더는 줄여져 있음(scripts/vite-glsl-minify.mjs: 'void main(){', 띄어쓰기 없음) → void main을 찾지 않음:
  //   선언(uniform, varying, 전역 sPc,sInk,sNeon)은 셰이더 앞에 붙이고(interiors.js처럼), #include <…>만 띄어쓰기 상관없이 찾아 바꿈. 없으면 throw = 검사가 잡음
  const inc = name => new RegExp('#include\\s*<' + name + '>');
  const rep = (s, name, b) => { const re = inc(name); if (!re.test(s)) throw new Error('rooftop-signs shader: missing #include <' + name + '>'); return s.replace(re, () => b); };
  // 바꾼 map 몸통: 테두리 = 판 높이의 4 % 두께(가로도 같은 m), 함 간판(sNeon 0) = 색 바탕 + 흰 글자(흰 색이면 파랑 바탕), 네온(1) = 검정 바탕 + 색 글자
  //   (셰이더 글 안에는 주석,한글을 넣지 않음: ASCII만)
  const patch = (sh, U) => {
    Object.assign(sh.uniforms, U);
    let f = sh.fragmentShader;
    f = rep(f, 'map_fragment', `{
  float wi = floor(vColor.r * 16.0), pi = floor(vColor.g * 8.0), mo = floor(vColor.b * 4.0), vt = step(1.5, mo);
  sNeon = mod(mo, 2.0);
  vec2 we = uWe[int(wi)];
  float a = max(vSa, 1e-3);
  float vh = max(1.0, we.x / (0.88 * a)), hx = 6.0 + (vSu.x - 0.5) * a * vh, hy = 0.5 + (vSu.y - 0.5) * vh;
  float vw = max(1.0, we.y * a / 0.88), qx = 0.5 + (vSu.x - 0.5) * vw, qy = 6.0 + (vSu.y - 0.5) * vw / a;
  vec2 uh = vec2(clamp(hx, 0.0, 12.0) / 24.0, (wi + clamp(hy, 0.0, 1.0)) / ${ROWS}.0);
  vec2 uq = vec2(0.5 + (wi + clamp(qx, 0.0, 1.0)) / ${ROWS * 2}.0, clamp(qy, 0.0, 12.0) / ${ROWS}.0);
  float inH = step(0.0, hy) * step(hy, 1.0) * step(0.0, hx) * step(hx, 12.0), inQ = step(0.0, qx) * step(qx, 1.0) * step(0.0, qy) * step(qy, 12.0);
  sInk = mix(texture2D(map, uh).r * inH, texture2D(map, uq).r * inQ, vt);
  sPc = uPal[int(pi)];
  float rim = max(step(0.5 - 0.04 / a, abs(vSu.x - 0.5)), step(0.46, abs(vSu.y - 0.5)));
  vec3 boxBg = pi > 6.5 ? uPal[5] : sPc;
  sBg = mix(boxBg * 0.85, vec3(0.02), sNeon);
  sFg = mix(vec3(0.96), sPc, sNeon);
  diffuseColor.rgb = mix(mix(sBg, sFg, sInk), vec3(0.12), rim);
}`);
    f = rep(f, 'color_fragment', '');
    // 밤 발광: 함 = 바탕 0.6 + 흰 글자 1.7, 네온 = 색 글자 2.6(바탕 0.02), × uGlow(밤 1.15, 최대 1.4). ACES 노출 0.56 아래 네온 글자 ≈ 2 → 밝게 읽힘
    f = rep(f, 'emissivemap_fragment', `totalEmissiveRadiance = (sFg * sInk * mix(1.7, 2.6, sNeon) + sBg * (1.0 - sInk) * mix(0.6, 0.0, sNeon)) * uGlow;`);
    sh.fragmentShader = `uniform float uGlow;\nuniform vec3 uPal[8];\nuniform vec2 uWe[${NW}];\nvarying vec2 vSu;\nvarying float vSa;\nvec3 sPc, sBg, sFg;\nfloat sInk, sNeon;\n` + f;
    // vSu = 평면 uv, vSa = 판 가로 / 세로(인스턴스 행렬 열 길이)
    sh.vertexShader = 'varying vec2 vSu;\nvarying float vSa;\n' + rep(sh.vertexShader, 'begin_vertex', `#include <begin_vertex>
vSu = uv;
#ifdef USE_INSTANCING
vSa = length(instanceMatrix[0].xyz) / max(1e-4, length(instanceMatrix[1].xyz));
#else
vSa = 1.0;
#endif`);
  };
  const MAX = [8000, 1200];
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    // Warm the same map shader without drawing or uploading a regional atlas in Seoul.
    const standby = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    standby.needsUpdate = true;
    const U = { uGlow: { value: 0 }, uPal: { value: PAL.map(c => new THREE.Vector3(...c)) }, uWe: { value: new Float32Array(EXT0.flat()) } };
    // map이 있어야 vMapUv,USE_MAP 경로가 켜짐(글자 칸 고르기는 셰이더가 직접), vSu = 평면 uv
    const pmat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: standby, emissive: 0xffffff });
    pmat.onBeforeCompile = sh => patch(sh, U);
    pmat.customProgramCacheKey = () => 'rooftop-signs-2';
    const pm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), pmat, MAX[1]);
    // instanceColor를 warm 전에 만듦: 셰이더가 vColor(USE_INSTANCING_COLOR)를 읽으므로 첫 컴파일부터 있어야 함
    pm.setColorAt(0, C.setRGB(0.5 / 16, 0.5 / 8, 0.5 / 4));
    pm.count = 0; pm.instanceMatrix.setUsage(THREE.DynamicDrawUsage); pm.name = 'rooftop-signs-panels'; o.scene.add(pm); warm(pm);
    let all, view;
    let idle = 0;
    function attach() {
      idle = 0;
      if (api.atlas || !globalThis.document) return;
      const cv = document.createElement('canvas');
      cv.width = AW; cv.height = AH;
      const g = cv.getContext('2d');
      if (!g) { cv.width = cv.height = 1; return; }
      U.uWe.value.set(drawAtlas(g).flat());
      const tex = restCanvas(new THREE.CanvasTexture(cv));
      // The panel shader only samples .r. Keep the full resolution and all mips.
      // WebGPU copies external images into a colour texture.
      if (globalThis.__game?.renderer?.isWebGLRenderer) tex.format = THREE.RedFormat;
      tex.anisotropy = 4;
      pmat.map = tex; pmat.needsUpdate = true;
      api.atlas = cv;
    }
    function detach() {
      if (!api.atlas) return;
      pmat.map.dispose();
      pmat.map = standby; pmat.needsUpdate = true;
      api.atlas.width = api.atlas.height = 1;
      api.atlas = null;
    }
    const glow = () => o.streamer.mats?.shop?.emissiveIntensity ?? 0;
    const draw = placed => {
      const n = [0, 0];
      for (const it of placed) {
        if (n[it.t] >= MAX[it.t]) continue;
        const m = all[it.t], i = n[it.t]++;
        m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s)));
        m.setColorAt(i, it.t ? C.setRGB((it.w + 0.5) / 16, (it.c + 0.5) / 8, (it.m + 0.5) / 4) : C.setRGB(...it.col));
      }
      if (n[1]) attach();
      placedBatches(all, n);
    };
    const api = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: MAX[0], radius: [700, 420], move: 80, target: 'coll', withShop: true, col: true,
      compute: function* (ctx) { return isKr(o, ctx.tx, ctx.tz) ? yield* placeSteps(ctx) : []; }, write: () => {},
      onRebuild: placed => { draw(placed); view?.changed(); },
      onDispose: () => { view?.dispose(); o.scene.remove(pm); pm.dispose(); pm.geometry.dispose(); detach(); pmat.dispose(); standby.dispose(); },
    });
    const up = api.update;
    api.update = (dt, p) => {
      up(dt, p);
      if (api.atlas && !pm.count && (idle += dt) >= 3) detach();
      // warm() drops its temporary render hook on the first draw.
      if (!view && api.mesh.frustumCulled && api.mesh.count) view = cullBoxes(o.scene, api.mesh);
      U.uGlow.value = Mmin(1.4, glow());
    };
    api.meshes = all = [api.mesh, pm];
    api.mesh.name = 'rooftop-signs';
    api.uniforms = U; api.panelMat = pmat; api.atlas = null;
    return api;
  };
  return { WORDS, PAL, NW, ROWS, EXT0, placeSteps, place: o => run(placeSteps(o)), drawAtlas, patch, create };
}
