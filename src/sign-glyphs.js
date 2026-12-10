// 공용 간판 글리프 아틀라스 (모든 청크,모든 간판이 텍스처 1장 + 재질 1개를 공유)
// - 청크마다 간판 캔버스(3072x1152 RGBA, 14MB)를 굽던 방식을 대체합니다.
// - 글자 1개 = 64x64 R8 칸 1개. 처음 보는 글자만 그려서 넣고, 같은 글자는 서울 전역에서 재사용합니다.
// - 4096x1024 R8(4MB)로 시작해 글자가 늘면 2048, 4096 줄로 키웁니다(서울 상가 상호 전체 약 1,700자).
// - 칸 0은 흰색으로 채워 간판 판넬,레일 같은 단색 면도 같은 재질로 그립니다(청크당 Draw Call 1).
import * as THREE from './three-ns.js';
import { DataTexture, RedFormat, UnsignedByteType, LinearMipmapLinearFilter } from 'three';

export const GLYPH_CELL = 64;
const COLS = 64, W = COLS * GLYPH_CELL, MAX_ROWS = 64;
const FONT_FAM = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';

let atlas = null;

function makeAtlas() {
  let rows = 16, data = new Uint8Array(W * rows * GLYPH_CELL);
  const map = new Map(), adv = [1];
  let next = 1, dirty = true, cv = null, g = null;
  const tex = new DataTexture(data, W, rows * GLYPH_CELL, RedFormat, UnsignedByteType);
  tex.generateMipmaps = true;
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.flipY = false;
  tex.anisotropy = 4;
  for (let y = 0; y < GLYPH_CELL; y++) data.fill(255, y * W, y * W + GLYPH_CELL);

  const ensureCanvas = () => {
    if (g !== null) return g;
    try {
      cv = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(GLYPH_CELL, GLYPH_CELL) : document.createElement('canvas');
      cv.width = cv.height = GLYPH_CELL;
      g = cv.getContext('2d', { willReadFrequently: true }) || false;
    } catch { g = false; }
    return g;
  };

  const grow = () => {
    const nr = rows * 2, nd = new Uint8Array(W * nr * GLYPH_CELL);
    nd.set(data);
    rows = nr; data = nd;
    tex.image = { data, width: W, height: rows * GLYPH_CELL };
    tex.dispose(); // 크기가 바뀌면 GPU 저장소를 새로 잡아야 합니다
    if (sharedMat) sharedMat.userData.uSgVScale.value = MAX_ROWS / rows;
  };

  function draw(ch, slot) {
    const c = ensureCanvas();
    if (!c) return 0.9;
    c.clearRect?.(0, 0, GLYPH_CELL, GLYPH_CELL);
    c.fillStyle = '#fff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = `700 50px ${FONT_FAM}`;
    c.fillText(ch, GLYPH_CELL / 2, GLYPH_CELL / 2 + 2);
    const w = c.measureText?.(ch)?.width;
    const img = c.getImageData?.(0, 0, GLYPH_CELL, GLYPH_CELL)?.data;
    if (img) {
      const ox = (slot % COLS) * GLYPH_CELL, oy = ((slot / COLS) | 0) * GLYPH_CELL;
      for (let y = 0; y < GLYPH_CELL; y++) {
        const row = (oy + y) * W + ox, src = y * GLYPH_CELL * 4 + 3;
        for (let x = 0; x < GLYPH_CELL; x++) data[row + x] = img[src + x * 4];
      }
    }
    const isWide = ch.charCodeAt(0) > 0x2e80;
    return w > 0 ? Math.min(1, Math.max(.22, (w + 3) / GLYPH_CELL)) : (isWide ? .86 : ch === ' ' ? .3 : .56);
  }

  return {
    texture: tex,
    get rows() { return rows; },
    get count() { return next; },
    // 글자 칸 번호(slot)와 진행폭(칸 단위)을 돌려줍니다
    glyph(ch) {
      let s = map.get(ch);
      if (s !== undefined) return s;
      if (next >= rows * COLS) { if (rows >= MAX_ROWS) return 0; grow(); }
      s = next++;
      adv[s] = ch === ' ' ? .3 : draw(ch, s);
      map.set(ch, s);
      dirty = true;
      return s;
    },
    adv: s => adv[s] ?? .9,
    // 칸의 UV 사각형 [u0, v0, u1, v1] (v는 아래->위)
    // v 는 최대 높이(64줄) 기준이라 아틀라스가 커져도 이미 구운 간판 UV가 그대로 맞습니다(셰이더가 uSgVScale로 보정)
    uv(s, out) {
      const H = MAX_ROWS * GLYPH_CELL, x = (s % COLS) * GLYPH_CELL, y = ((s / COLS) | 0) * GLYPH_CELL;
      out[0] = x / W; out[1] = y / H; out[2] = (x + GLYPH_CELL) / W; out[3] = (y + GLYPH_CELL) / H;
      return out;
    },
    // 칸 0(흰색) 중앙 UV
    solidUv(out) { out[0] = 32 / W; out[1] = 32 / (MAX_ROWS * GLYPH_CELL); return out; },
    get vScale() { return MAX_ROWS / rows; },
    flush() { if (dirty) { tex.needsUpdate = true; dirty = false; return true; } return false; },
  };
}

export function getSignAtlas() {
  return atlas ||= makeAtlas();
}

const SG_VERT = ['#include <common>\nattribute float aSgEm;\nvarying float vSgEm,vSgPh;\nuniform float uSgVScale;', '#include <begin_vertex>\nvSgEm=aSgEm;vSgPh=fract(sin(dot(floor(position.xz*.25),vec2(12.9898,78.233)))*43758.5453);', '#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv.y*=uSgVScale;\n#endif'];
const SG_FRAG = [
  '#include <common>\nvarying float vSgEm,vSgPh;\nuniform float uSgT;',
  '#ifdef USE_MAP\ndiffuseColor.a*=texture2D(map,vMapUv).r;\n#endif',
  // aSgEm > 1.5: 네온,LED 깜빡임 간판(노래방,호프,모텔 등), 4m 칸마다 위상이 달라 동시에 깜빡이지 않음
  '#include <emissivemap_fragment>\nfloat sgE=vSgEm;if(sgE>1.5)sgE=(sgE-1.)*(.3+.7*step(.28,fract(uSgT*.55+vSgPh)));totalEmissiveRadiance=vColor.rgb*sgE*emissive.r*1.8;',
];

let sharedMat = null;
// 서울 전체 간판 공용 재질 (setSignGlow 로 emissiveIntensity만 바꿉니다)
export function getSignMaterial(em = .08) {
  if (sharedMat) return sharedMat;
  const mat = new THREE.MeshStandardMaterial({
    map: getSignAtlas().texture,
    vertexColors: true,
    emissive: new THREE.Color(0xffffff),
    emissiveIntensity: em,
    roughness: .5,
    metalness: .15,
    alphaTest: .42,
    side: THREE.FrontSide,
  });
  const uSgVScale = { value: getSignAtlas().vScale };
  mat.userData.uSgVScale = uSgVScale;
  const uSgT = { value: 0 };
  mat.userData.uSgT = uSgT;
  mat.onBeforeCompile = s => {
    s.uniforms.uSgVScale = uSgVScale; s.uniforms.uSgT = uSgT;
    s.vertexShader = s.vertexShader.replace('#include <common>', SG_VERT[0]).replace('#include <begin_vertex>', SG_VERT[1]).replace('#include <uv_vertex>', SG_VERT[2]);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', SG_FRAG[0])
      .replace('#include <map_fragment>', SG_FRAG[1])
      .replace('#include <emissivemap_fragment>', SG_FRAG[2]);
  };
  mat.customProgramCacheKey = () => 'sgGlyph3';
  mat.userData.shared = true;
  return sharedMat = mat;
}
// 간판 메시 onBeforeRender: 공용 시간 uniform 갱신(프레임마다 몇 번 불려도 같은 값)
export const tickSignTime = () => { if (sharedMat) sharedMat.userData.uSgT.value = performance.now() * .001; };
