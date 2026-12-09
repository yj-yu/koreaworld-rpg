// T16 서울 핵심 랜드마크 히어로 모델 Top 15 (7종 공유 PBR 재질 버킷 · 테이퍼/돔/처마/트러스 복합 조형 · 2-Tier LOD · Zero-GC · 무누수)
import * as THREE from '../three-ns.js';
import { SEOUL_ORIGIN, SEOUL_HERO_LANDMARKS, GOCHEOK_DOME_FOOTPRINT, GOCHEOK_DOME_PLINTH_SCALE, LANDMARK_DEM_Y } from '../districts.js';

const BUCKETS = ['stone', 'glass', 'metal', 'heritage', 'accent', 'glow', 'dark'];

// 10m DEM 타일 사전 샘플링 기준 지반 고도 (m) — 근접 진입 시 실시간 heightAt()로 자동 정밀 동기화
// [JS-DIET-3] 표(랜드마크별 HDEM 샘플값·근거)는 public/data/world-static.json `landmarkDemY` — districts.js LANDMARK_DEM_Y live binding

// 좌표·이름·높이는 districts.js SEOUL_HERO_LANDMARKS 단일 출처 (값이 다른 항목만 명시)
const hero = id => SEOUL_HERO_LANDMARKS.find(l => l.id === id);
export const SEOUL_TOP15_META = [
  { ...hero('lotte-tower'), r: 95, far: true },
  { ...hero('namsan-tower'), r: 55, far: true },
  { ...hero('63-building'), r: 50, far: true },
  { ...hero('ifc-parc1'), r: 125, far: true },
  { ...hero('parc1'), r: 95, far: true },
  { ...hero('gwanghwamun'), r: 70, far: false },
  { ...hero('ddp'), r: 75, far: false },
  { id: 'seoul-station', name: '서울역(문화역284+KTX)', gu: '용산구', lat: 37.5553, lon: 126.9708, h: 30, r: 80, far: false },
  { ...hero('assembly'), r: 70, far: false },
  { ...hero('city-hall'), r: 60, far: false },
  { id: 'sac', name: '예술의전당 오페라하우스', gu: '서초구', lat: 37.4791, lon: 127.0118, h: 46, r: 55, far: false },
  { ...hero('coex'), r: 135, far: true },
  { id: 'jamsil-stadium', name: '잠실올림픽주경기장', gu: '송파구', lat: 37.5159, lon: 127.0728, h: 44, r: 135, far: true },
  { ...hero('sebit'), r: 85, far: false, water: true },
  { ...hero('worldcup'), r: 135, far: true },
  { ...hero('cheongwadae'), r: 65, far: false },
  // A01 Tier 2 한양도성 문루 — 22m급 저층 문화재라 Near 반경을 1.2km로 축소해 도심 Draw Call 중첩 억제
  { ...hero('sungnyemun'), r: 32, far: false, near: 1200, approxDims: true },
  { ...hero('heunginjimun'), r: 30, far: false, near: 1200, approxDims: true },
  // A02 독립문 — 14.3m 석조 개선문, Near 1.0km (stone/accent/dark/glow 4 calls)
  { ...hero('dokripmun'), r: 20, far: false, near: 1000, approxDims: true },
  // A03 고척스카이돔 — OSM #258637347 외곽(height 62) + #842076947 지붕(maxheight 67.5), Near 1.8km (stone/glass/accent/metal/glow 5 calls) + Far 1 call
  { ...hero('gocheok-dome'), r: 118, far: true, near: 1800, approxDims: true },
  // A04 올림픽공원 세계평화의문 — 청크 외곽 62×37.5m 중심, 구조물 높이 24.111m, Near 1.2km (stone/heritage/accent/glow/dark 5 calls)
  { ...hero('peace-gate'), r: 36, far: false, near: 1200, approxDims: true },
  // A10 공원 진입 상징 조형 — 서울어린이대공원 정문 아치 · 서울숲 거울연못+보행교 2경간 (각 stone/glass/metal/accent/glow/dark 6 calls, 신규 재질 0), Near 1.0km
  { ...hero('cgp-gate'), r: 20, far: false, near: 1000, approxDims: true },
  { ...hero('seoul-forest'), r: 125, far: false, near: 1000, approxDims: true },
  // A05 서울식물원 온실 — 청크 원형 외곽(반경 45.6m) 중심, 지름 100m · 최고 25m 오목 접시 지붕, Near 1.2km (stone/glass/metal/accent/glow 5 calls)
  { ...hero('botanic-greenhouse'), r: 50, far: false, near: 1200, approxDims: true },
  // A06 북서울꿈의숲 전망대 — OSM viewpoint #3643648924, 총고 49.7m(서울시 미디어허브), Near 1.4km (stone/glass/metal/accent/glow 5 calls) + Far 1 call
  { ...hero('dream-forest-tower'), r: 46, far: true, near: 1400, approxDims: true },
  // A09 덕수궁 — 대한문(stone/heritage/accent/glow 4 calls) · 석조전+서관+분수 정원(stone/glass/metal/glow/dark 5 calls), Near 1.0/1.1km
  { ...hero('daehanmun'), r: 12, far: false, near: 1000, approxDims: true },
  { id: 'seokjojeon', name: '덕수궁 석조전 · 분수 정원', gu: '중구', lat: 37.566389, lon: 126.97424, h: 17.5, r: 75, far: false, near: 1100, approxDims: true },
  // A08 명동대성당 — stone/heritage(스테인드글라스, 정점색 발광)/metal/dark/glow 5 calls, Near 1.1km
  { ...hero('myeongdong-cathedral'), r: 38, far: false, near: 1100, approxDims: true },
  // A07 목동 하이페리온 — stone/glass/metal/glow/accent 5 calls + Far 1-call 스카이라인
  { ...hero('hyperion'), r: 95, far: true, approxDims: true },
  // A15 국립중앙박물관 — stone/glass/heritage/dark/glow 5 calls + Far 1-call 스카이라인, Near 1.8km
  { ...hero('national-museum'), r: 205, far: true, near: 1800, approxDims: true },
  // A18 보신각 — stone/heritage/metal/glow 4 calls, Near 1.0km
  { ...hero('bosingak'), r: 18, far: false, near: 1000, approxDims: true },
  // A16 전쟁기념관 — stone/glass/metal/dark/glow 5 calls, Near 1.4km
  { ...hero('war-memorial'), r: 135, far: false, near: 1400, approxDims: true },
  // A17 창덕궁 돈화문 · 인정전 — stone/heritage/dark/glow(4) · stone/heritage/metal/dark/glow(5), Near 1.0/1.1km
  { ...hero('changdeokgung-donhwamun'), r: 18, far: false, near: 1000, approxDims: true },
  { ...hero('changdeokgung'), r: 28, far: false, near: 1100, approxDims: true },
];

// The model and the exclusion share the surveyed OSM outline.
const GOCHEOK_META = SEOUL_HERO_LANDMARKS.find(l => l.id === 'gocheok-dome');
export const GOCHEOK_DOME_OUTLINE = GOCHEOK_DOME_FOOTPRINT.map(([lat, lon]) => [
  (lon - GOCHEOK_META.lon) * SEOUL_ORIGIN.kx,
  -(lat - GOCHEOK_META.lat) * SEOUL_ORIGIN.kz,
]);

// ── 공유 커튼월 PBR 텍스처 + 야간 오피스 발광 아틀라스 (단 2 텍스처) ──────────
const GLASS_TEX_N = 4;
const glassPaneSeed = (r, c) => ((r * 31 + c * 17 + 9) * 1103515245) >>> 0;
const glassPaneLit = seed => (seed % 100) < 58;
// A10 수면: 소등(발광 0) 유리 패널 중앙 텍셀 고정 UV — UV 미분 0 → 밉 0·탄젠트 0(노멀맵 무효) → 매끈한 반사면 (추가 재질·Draw Call 0)
export const WATER_UV = (() => {
  for (let r = 0; r < GLASS_TEX_N; r++) for (let c = 0; c < GLASS_TEX_N; c++) {
    if (!glassPaneLit(glassPaneSeed(r, c))) return [(c + 0.5) / GLASS_TEX_N, 1 - (r * 64 + 39) / 256];
  }
  return [0.0, 0.0];
})();

function createGlassFacadeTextures() {
  const S = 256, N = GLASS_TEX_N, B = S / N;
  const dc = document.createElement('canvas'); dc.width = S; dc.height = S;
  const dg = dc.getContext('2d', { alpha: false });
  const ec = document.createElement('canvas'); ec.width = S; ec.height = S;
  const eg = ec.getContext('2d', { alpha: false });

  dg.fillStyle = '#a2b2c0';
  dg.fillRect(0, 0, S, S);
  eg.fillStyle = '#000000';
  eg.fillRect(0, 0, S, S);

  for (let r = 0; r < N; r++) {
    const y = r * B;
    // 층간 스팬드럴 대역
    dg.fillStyle = '#6c7c8c';
    dg.fillRect(0, y, S, 13);
    dg.fillStyle = '#d4dde6';
    dg.fillRect(0, y + 13, S, 2);

    for (let c = 0; c < N; c++) {
      const x = c * B;
      const seed = glassPaneSeed(r, c);
      const tone = (seed % 3 === 0) ? ['#b2cce0', '#84a4bf'] : (seed % 3 === 1 ? ['#c2d8ea', '#94b2cc'] : ['#a8c0d6', '#7b98b2']);
      const grd = dg.createLinearGradient(0, y + 16, 0, y + B - 2);
      grd.addColorStop(0, tone[0]);
      grd.addColorStop(1, tone[1]);
      dg.fillStyle = grd;
      dg.fillRect(x + 3, y + 16, B - 6, B - 18);

      // 상단 유리 하이라이트 + 멀리언
      dg.fillStyle = 'rgba(255,255,255,0.22)';
      dg.fillRect(x + 3, y + 16, B - 6, 7);
      dg.fillStyle = '#dbe4ec';
      dg.fillRect(x, y, 3, B);
      dg.fillRect(x + B - 2, y, 2, B);

      if (glassPaneLit(seed)) {
        eg.fillStyle = (seed % 7 === 0) ? '#bfe2ff' : (seed % 3 === 0 ? '#ffe8b5' : '#ffd28a');
        eg.fillRect(x + 5, y + 18, B - 10, B - 22);
      }
    }
  }

  const map = new THREE.CanvasTexture(dc);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;

  const emissiveMap = new THREE.CanvasTexture(ec);
  emissiveMap.wrapS = emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.colorSpace = THREE.SRGBColorSpace;

  return { map, emissiveMap };
}

// Push 5: World-space Korean granite ashlar masonry (장대석/화강석) + mortar normal/roughness relief + base weathering AO (0 extra textures, 0 extra DC)
function installLandmarkStoneAshlar(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vStW, vStL, vStN;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvStW = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz; vStL = transformed; vStN = normalize( mat3( modelMatrix ) * objectNormal );');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vStW,vStL,vStN;float stH(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.23);return fract(p.x*p.y);}float stN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(stH(i),stH(i+vec2(1.0,0.0)),f.x),
mix(stH(i+vec2(0.0,1.0)),stH(i+vec2(1.0,1.0)),f.x),f.y);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 stNw=normalize(vStN);float stVert=1.0-step(0.65,abs(stNw.y));float stAshlarK=1.0-smoothstep(20.0,27.0,vStL.y);vec3 stT=stVert>0.5?normalize(cross(vec3(0.0,1.0,0.0),stNw)+vec3(1e-5,0.0,0.0)):vec3(1.0,0.0,0.0);vec3 stB=stVert>0.5?vec3(0.0,1.0,0.0):vec3(0.0,0.0,-1.0);vec2 stCoord=stVert>0.5?vec2(dot(vStW,stT),vStW.y):vec2(vStW.x,-vStW.z);vec2 stScale=stVert>0.5?vec2(1.30,0.48):vec2(0.95,0.95);float stRow=floor(stCoord.y/stScale.y);float stStag=mod(stRow,2.0)*0.48+(stH(vec2(stRow,7.3))- 0.5)*0.22;vec2 stGrid=vec2(stCoord.x/stScale.x+stStag,stCoord.y/stScale.y);vec2 stCell=floor(stGrid);vec2 stF=fract(stGrid);float stEdgeJit=(stN(stCoord*4.5)- 0.5)*0.012;vec2 stAa=clamp(fwidth(stGrid)*1.15,vec2(0.008),vec2(0.16));float stJx=1.0-smoothstep(0.018+stEdgeJit,0.018+stEdgeJit+stAa.x,min(stF.x,1.0-stF.x));float stJy=1.0-smoothstep(0.029+stEdgeJit,0.029+stEdgeJit+stAa.y,min(stF.y,1.0-stF.y));float stMortar=clamp(max(stJx,stJy),0.0,1.0)*stAshlarK;float stBlkH=stH(stCell+vec2(stRow*0.37,13.1));float stBlkH2=stH(stCell*1.73+5.9);float stGrain=0.91+0.18*(stN(stCoord*9.5)*0.6+stN(stCoord*24.0)*0.4);vec3 stTint=mix(vec3(0.96,0.93,0.88),vec3(1.08,1.03,0.94),stBlkH);stTint*=0.93+0.13*stBlkH2;float stBaseAO=mix(0.78,1.0,smoothstep(-0.3,2.4,vStL.y));float stRain=0.94+0.09*stN(vec2(stCoord.x*0.65,stCoord.y*0.14));float stBevel=(smoothstep(0.88,0.95,stF.y)- smoothstep(0.95,1.0,stF.y))*0.04*stAshlarK;vec3 stStoneCol=diffuseColor.rgb*mix(vec3(1.0),stTint,stAshlarK*0.88)*stGrain*stBaseAO*stRain;stStoneCol=mix(stStoneCol+stBevel,stStoneCol*0.68,stMortar);diffuseColor.rgb=stStoneCol;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
float stRough=mix(0.74+0.10*(1.0-stBlkH),0.95,stMortar);stRough=mix(stRough,0.92,(1.0-stBaseAO)*0.8);roughnessFactor=mix(roughnessFactor,stRough,clamp(stAshlarK+0.35,0.0,1.0));`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{vec3 stCamD=vStW-cameraPosition;float stD2=dot(stCamD,stCamD);if(stD2<48400.0&&stAshlarK>0.02){float stFade=(1.0-smoothstep(14400.0,48400.0,stD2))*stAshlarK;float gx=(smoothstep(0.02,0.08,stF.x)- smoothstep(0.92,0.98,stF.x));float gy=(smoothstep(0.03,0.10,stF.y)- smoothstep(0.90,0.97,stF.y));float bx=(stF.x<0.1?-1.0:(stF.x>0.9?1.0:0.0))*(1.0-gx);float by=(stF.y<0.12?-1.0:(stF.y>0.88?1.0:0.0))*(1.0-gy);float chX=(stN(stCoord*12.0+vec2(0.08,0.0))- stN(stCoord*12.0))*0.45;float chY=(stN(stCoord*12.0+vec2(0.0,0.08))- stN(stCoord*12.0))*0.45;vec3 pertW=normalize(stNw+stT*(bx*0.27+chX)*stFade+stB*(by*0.31+chY)*stFade);normal=normalize(mix(normal,normalize((viewMatrix*vec4(pertW,0.0)).xyz),0.68*stFade));}}`);
  };
  mat.customProgramCacheKey = () => 'seoul-landmark-granite-ashlar-v1';
  mat.clone = function () {
    const c = Object.getPrototypeOf(this).clone.call(this);
    c.onBeforeCompile = this.onBeforeCompile;
    c.customProgramCacheKey = this.customProgramCacheKey;
    return c;
  };
}

function createSharedMaterials(glassTex) {
  const stone = new THREE.MeshStandardMaterial({
    emissive: new THREE.Color(0xffe2b5),
    emissiveIntensity: 0.0,
    vertexColors: true,
    roughness: 0.82,
    metalness: 0.05,
    normalScale: new THREE.Vector2(0.55, 0.55),
    envMapIntensity: 0.78,
  });
  installLandmarkStoneAshlar(stone);
  return {
    stone,
    glass: new THREE.MeshStandardMaterial({
      map: glassTex.map,
      emissiveMap: glassTex.emissiveMap,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.08,
      vertexColors: true,
      roughness: 0.16,
      metalness: 0.36,
      normalScale: new THREE.Vector2(0.24, 0.24),
      envMapIntensity: 1.28,
    }),
    metal: new THREE.MeshStandardMaterial({
      emissive: new THREE.Color(0xc8dcf0),
      emissiveIntensity: 0.0,
      vertexColors: true,
      roughness: 0.34,
      metalness: 0.30,
      normalScale: new THREE.Vector2(0.18, 0.18),
      envMapIntensity: 1.25,
    }),
    heritage: new THREE.MeshStandardMaterial({
      emissive: new THREE.Color(0xffcf88),
      emissiveIntensity: 0.0,
      vertexColors: true,
      roughness: 0.68,
      metalness: 0.14,
      normalScale: new THREE.Vector2(0.48, 0.48),
      envMapIntensity: 0.88,
    }),
    accent: new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.44,
      metalness: 0.12,
      normalScale: new THREE.Vector2(0.30, 0.30),
      envMapIntensity: 0.88,
    }),
    glow: new THREE.MeshStandardMaterial({
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.22,
      vertexColors: true,
      roughness: 0.30,
      metalness: 0.08,
    }),
    dark: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0.04 }),
  };
}

// ── 단일 BufferGeometry 버킷 빌더 (선형 RGB 정점색 + 복합 조형 프리미티브) ──────
const _tmpCol = new THREE.Color();

class BucketGeo {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.uv = [];
    this.col = [];
  }
  pushTri(ax, ay, az, bx, by, bz, cx, cy, cz, r, g, b, u0 = 0, v0 = 0, u1 = 0, v1 = 0, u2 = 0, v2 = 0) {
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-8) return;
    nx /= len; ny /= len; nz /= len;
    this.pos.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    this.nor.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    this.uv.push(u0, v0, u1, v1, u2, v2);
    this.col.push(r, g, b, r, g, b, r, g, b);
  }
  pushQuad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, r, g, b, uMax = 0, vMax = 0) {
    this.pushTri(ax, ay, az, bx, by, bz, cx, cy, cz, r, g, b, 0, 0, uMax, 0, uMax, vMax);
    this.pushTri(ax, ay, az, cx, cy, cz, dx, dy, dz, r, g, b, 0, 0, uMax, vMax, 0, vMax);
  }
  // 정점별 법선·색 사각형 (곡면 셸 스무드 셰이딩용) — P=[a,b,c,d] 각 [x,y,z], N 동일, C 각 [r,g,b]
  pushQuadSmooth(P, N, C, uMax = 0, vMax = 0) {
    const ux = P[1][0] - P[0][0], uy = P[1][1] - P[0][1], uz = P[1][2] - P[0][2];
    const vx = P[2][0] - P[0][0], vy = P[2][1] - P[0][1], vz = P[2][2] - P[0][2];
    if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) < 1e-8) return;
    const UV = [0, 0, uMax, 0, uMax, vMax, 0, vMax];
    for (const t of [0, 1, 2, 0, 2, 3]) {
      this.pos.push(P[t][0], P[t][1], P[t][2]);
      this.nor.push(N[t][0], N[t][1], N[t][2]);
      this.uv.push(UV[t * 2], UV[t * 2 + 1]);
      this.col.push(C[t][0], C[t][1], C[t][2]);
    }
  }
  toGeometry() {
    if (!this.pos.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geo.computeBoundingSphere();
    return geo;
  }
}

export const UV_METRIC = 6; // PBR 노멀/거칠기 1타일 = 6m

export class LandmarkAssembler {
  constructor() {
    this.b = {};
    for (const k of BUCKETS) this.b[k] = new BucketGeo();
  }
  rgb(hex, shade = 1) {
    _tmpCol.setHex(hex, THREE.SRGBColorSpace);
    return [
      Math.min(1, _tmpCol.r * shade),
      Math.min(1, _tmpCol.g * shade),
      Math.min(1, _tmpCol.b * shade),
    ];
  }
  // 회전 가능한 직육면체 (bottom y0 ~ y0+h)
  box(bucket, cx, y0, cz, w, h, d, ry, hex, bayW = 0, floorH = 0, capBottom = false) {
    const g = this.b[bucket];
    const hx = w * 0.5, hz = d * 0.5, y1 = y0 + h;
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const pt = (lx, y, lz) => [cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs];
    const p00 = pt(-hx, y0, -hz), p10 = pt(hx, y0, -hz), p11 = pt(hx, y0, hz), p01 = pt(-hx, y0, hz);
    const q00 = pt(-hx, y1, -hz), q10 = pt(hx, y1, -hz), q11 = pt(hx, y1, hz), q01 = pt(-hx, y1, hz);
    const uW = bayW > 0 ? w / (bayW * 4) : w / UV_METRIC;
    const uD = bayW > 0 ? d / (bayW * 4) : d / UV_METRIC;
    const vH = floorH > 0 ? h / (floorH * 4) : h / UV_METRIC;

    const [rF, gF, bF] = this.rgb(hex, 1.0);
    const [rB, gB, bB] = this.rgb(hex, 0.94);
    const [rL, gL, bL] = this.rgb(hex, 0.89);
    const [rR, gR, bR] = this.rgb(hex, 0.92);
    const [rT, gT, bT] = this.rgb(hex, 1.05);

    g.pushQuad(...p01, ...p11, ...q11, ...q01, rF, gF, bF, uW, vH);
    g.pushQuad(...p10, ...p00, ...q00, ...q10, rB, gB, bB, uW, vH);
    g.pushQuad(...p00, ...p01, ...q01, ...q00, rL, gL, bL, uD, vH);
    g.pushQuad(...p11, ...p10, ...q10, ...q11, rR, gR, bR, uD, vH);
    g.pushQuad(...q01, ...q11, ...q10, ...q00, rT, gT, bT, w / UV_METRIC, d / UV_METRIC);
    if (capBottom) g.pushQuad(...p00, ...p10, ...p11, ...p01, rB, gB, bB, w / UV_METRIC, d / UV_METRIC);
  }
  // 테이퍼 다각기둥 / 원통 / 팔각 타워
  frustum(bucket, cx, y0, cz, rx0, rz0, rx1, rz1, h, segs, ry, hex, bayW = 0, floorH = 0, capTop = true, capBot = false) {
    const g = this.b[bucket];
    const y1 = y0 + h;
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const ring = (rx, rz, y) => {
      const out = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2 + Math.PI / segs;
        const lx = Math.cos(a) * rx, lz = Math.sin(a) * rz;
        out.push([cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs]);
      }
      return out;
    };
    const bPts = ring(rx0, rz0, y0);
    const tPts = ring(rx1, rz1, y1);
    const vH = floorH > 0 ? h / (floorH * 4) : h / UV_METRIC;
    for (let i = 0; i < segs; i++) {
      const j = (i + 1) % segs;
      const p0 = bPts[i], p1 = bPts[j], q1 = tPts[j], q0 = tPts[i];
      const segLen = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]);
      const uS = bayW > 0 ? segLen / (bayW * 4) : segLen / UV_METRIC;
      const shade = 0.88 + 0.12 * Math.abs(Math.cos((i / segs) * Math.PI * 2));
      const [r, gr, bl] = this.rgb(hex, shade);
      g.pushQuad(...p1, ...p0, ...q0, ...q1, r, gr, bl, uS, vH);
    }
    if (capTop) {
      const [rT, gT, bT] = this.rgb(hex, 1.04);
      const uR = rx1 / UV_METRIC, vR = rz1 / UV_METRIC;
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        const a0 = (i / segs) * Math.PI * 2, a1 = (j / segs) * Math.PI * 2;
        g.pushTri(cx, y1, cz, ...tPts[j], ...tPts[i], rT, gT, bT, 0, 0, Math.cos(a1) * uR, Math.sin(a1) * vR, Math.cos(a0) * uR, Math.sin(a0) * vR);
      }
    }
    if (capBot) {
      const [rB, gB, bB] = this.rgb(hex, 0.78);
      const uR = rx0 / UV_METRIC, vR = rz0 / UV_METRIC;
      for (let i = 0; i < segs; i++) {
        const j = (i + 1) % segs;
        const a0 = (i / segs) * Math.PI * 2, a1 = (j / segs) * Math.PI * 2;
        g.pushTri(cx, y0, cz, ...bPts[i], ...bPts[j], rB, gB, bB, 0, 0, Math.cos(a0) * uR, Math.sin(a0) * vR, Math.cos(a1) * uR, Math.sin(a1) * vR);
      }
    }
  }
  // 분할 테이퍼 날개(롯데월드타워 상부 분할 크라운 등)
  splitArcWall(bucket, cx, y0, cz, rx0, rz0, rx1, rz1, h, aStart, aEnd, segs, thick, ry, hex, bayW = 0, floorH = 0) {
    const g = this.b[bucket];
    const y1 = y0 + h;
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const pt = (r0, r1, a, y) => {
      const lx = Math.cos(a) * r0, lz = Math.sin(a) * r1;
      return [cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs];
    };
    const vH = floorH > 0 ? h / (floorH * 4) : h / UV_METRIC;
    for (let i = 0; i < segs; i++) {
      const t0 = aStart + (aEnd - aStart) * (i / segs);
      const t1 = aStart + (aEnd - aStart) * ((i + 1) / segs);
      const bo0 = pt(rx0, rz0, t0, y0), bo1 = pt(rx0, rz0, t1, y0);
      const to0 = pt(rx1, rz1, t0, y1), to1 = pt(rx1, rz1, t1, y1);
      const bi0 = pt(Math.max(1, rx0 - thick), Math.max(1, rz0 - thick), t0, y0);
      const bi1 = pt(Math.max(1, rx0 - thick), Math.max(1, rz0 - thick), t1, y0);
      const ti0 = pt(Math.max(1, rx1 - thick), Math.max(1, rz1 - thick), t0, y1);
      const ti1 = pt(Math.max(1, rx1 - thick), Math.max(1, rz1 - thick), t1, y1);
      const segLen = Math.hypot(bo1[0] - bo0[0], bo1[2] - bo0[2]);
      const uS = bayW > 0 ? segLen / (bayW * 4) : segLen / UV_METRIC;
      const [r, gr, bl] = this.rgb(hex, 0.95);
      const [ri, gi, bi] = this.rgb(hex, 0.85);
      g.pushQuad(...bo1, ...bo0, ...to0, ...to1, r, gr, bl, uS, vH);
      g.pushQuad(...bi0, ...bi1, ...ti1, ...ti0, ri, gi, bi, uS, vH);
      g.pushQuad(...to1, ...to0, ...ti0, ...ti1, r, gr, bl, segLen / UV_METRIC, thick / UV_METRIC);
      if (i === 0) g.pushQuad(...bi0, ...bo0, ...to0, ...ti0, ri, gi, bi, thick / UV_METRIC, h / UV_METRIC);
      if (i === segs - 1) g.pushQuad(...bo1, ...bi1, ...ti1, ...to1, ri, gi, bi, thick / UV_METRIC, h / UV_METRIC);
    }
  }
  // 중공 타원/원형 그릇·캔틸레버 링 (잠실·상암 스타디움, 예술의전당)
  ringShell(bucket, cx, y0, cz, rIn0, rOut0, rIn1, rOut1, h, segs, aspectZ, ry, hex) {
    const g = this.b[bucket];
    const y1 = y0 + h;
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const pt = (rad, a, y) => {
      const lx = Math.cos(a) * rad, lz = Math.sin(a) * rad * aspectZ;
      return [cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs];
    };
    const [rO, gO, bO] = this.rgb(hex, 0.96);
    const [rI, gI, bI] = this.rgb(hex, 0.86);
    const [rT, gT, bT] = this.rgb(hex, 1.04);
    const vH = h / UV_METRIC;
    const uTh = Math.max(0.2, Math.abs(rOut1 - rIn1) / UV_METRIC);
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const bo0 = pt(rOut0, a0, y0), bo1 = pt(rOut0, a1, y0);
      const to0 = pt(rOut1, a0, y1), to1 = pt(rOut1, a1, y1);
      const bi0 = pt(rIn0, a0, y0), bi1 = pt(rIn0, a1, y0);
      const ti0 = pt(rIn1, a0, y1), ti1 = pt(rIn1, a1, y1);
      const uS = Math.hypot(bo1[0] - bo0[0], bo1[2] - bo0[2]) / UV_METRIC;
      g.pushQuad(...bo1, ...bo0, ...to0, ...to1, rO, gO, bO, uS, vH);
      g.pushQuad(...bi0, ...bi1, ...ti1, ...ti0, rI, gI, bI, uS, vH);
      g.pushQuad(...to1, ...to0, ...ti0, ...ti1, rT, gT, bT, uS, uTh);
      g.pushQuad(...bi1, ...bi0, ...bo0, ...bo1, rI, gI, bI, uS, uTh);
    }
  }
  // 타원 돔 + 선택적 스탠딩심 리브·큐폴라 랜턴 (국회의사당, 구 서울역, 시청 도서관, 더현대 아트리움)
  dome(bucket, cx, y0, cz, rx, ryH, rz, segs, rings, hex, opts = null) {
    const g = this.b[bucket];
    const [rC, gC, bC] = this.rgb(hex, 1.0);
    const uStep = (Math.PI * 2 * rx) / (segs * UV_METRIC);
    const vStep = (Math.PI * 0.5 * ryH) / (rings * UV_METRIC);
    // 선택적 평면 회전 opts.ry (box/frustum/ringShell과 동일 규약, ry=0이면 기존 정점과 동일)
    const rot = opts?.ry || 0, cs = Math.cos(rot), sn = Math.sin(rot);
    const P = (ox, y, oz) => [cx + ox * cs + oz * sn, y, cz - ox * sn + oz * cs];
    for (let j = 0; j < rings; j++) {
      const phi0 = (j / rings) * (Math.PI * 0.5);
      const phi1 = ((j + 1) / rings) * (Math.PI * 0.5);
      const yA = y0 + Math.sin(phi0) * ryH, yB = y0 + Math.sin(phi1) * ryH;
      const cA = Math.cos(phi0), cB = Math.cos(phi1);
      const sh = 0.88 + 0.14 * (j / rings);
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        const p00 = P(Math.cos(a0) * rx * cA, yA, Math.sin(a0) * rz * cA);
        const p10 = P(Math.cos(a1) * rx * cA, yA, Math.sin(a1) * rz * cA);
        const p11 = P(Math.cos(a1) * rx * cB, yB, Math.sin(a1) * rz * cB);
        const p01 = P(Math.cos(a0) * rx * cB, yB, Math.sin(a0) * rz * cB);
        if (j === rings - 1) {
          g.pushTri(...p10, ...p00, cx, y0 + ryH, cz, rC * sh, gC * sh, bC * sh, uStep, 0, 0, 0, uStep * 0.5, vStep);
        } else {
          g.pushQuad(...p10, ...p00, ...p01, ...p11, rC * sh, gC * sh, bC * sh, uStep * cA, vStep);
        }
      }
    }
    if (opts?.ribs > 0) {
      const ribBucket = opts.ribBucket || 'metal';
      const ribHex = opts.ribHex ?? 0x2a6156;
      const ribThick = opts.ribThick ?? Math.max(0.14, rx * 0.018);
      for (let i = 0; i < opts.ribs; i++) {
        const a = (i / opts.ribs) * Math.PI * 2;
        const ca = Math.cos(a), sa = Math.sin(a);
        for (let j = 0; j < rings; j++) {
          const p0 = (j / rings) * (Math.PI * 0.5);
          const p1 = ((j + 1) / rings) * (Math.PI * 0.5);
          this.beam(
            ribBucket,
            ...P(ca * (rx + ribThick * 0.5) * Math.cos(p0), y0 + Math.sin(p0) * ryH, sa * (rz + ribThick * 0.5) * Math.cos(p0)),
            ...P(ca * (rx + ribThick * 0.5) * Math.cos(p1), y0 + Math.sin(p1) * ryH, sa * (rz + ribThick * 0.5) * Math.cos(p1)),
            ribThick, ribHex
          );
        }
      }
    }
    if (opts?.lantern) {
      const lr = Math.max(0.9, rx * 0.18), lh = Math.max(1.8, ryH * 0.24);
      const topY = y0 + ryH - 0.2;
      this.frustum('stone', cx, topY, cz, lr * 1.15, lr * 1.15, lr, lr, lh * 0.65, 8, 0, 0xe4ddd0);
      this.frustum('glow', cx, topY + lh * 0.12, cz, lr * 0.92, lr * 0.92, lr * 0.92, lr * 0.92, lh * 0.42, 8, 0, 0xffe4a8, 0, 0, false, false);
      this.dome(bucket, cx, topY + lh * 0.65, cz, lr * 1.05, lh * 0.55, lr * 1.05, 8, 3, opts.lanternHex ?? hex);
      this.frustum('metal', cx, topY + lh * 1.15, cz, lr * 0.14, lr * 0.14, 0.06, 0.06, lh * 0.75, 6, 0, 0xc8d2dc);
    }
  }
  // 한국 전통 곡선 팔작지붕 (현수선 처마 반전 + 단청 공포 3단 + 용마루·추녀마루 + 취두)
  koreanRoof(cx, y0, cz, w, d, h, ry, tileHex, eaveHex, ridgeHex) {
    const hw = w * 0.5, hd = d * 0.5;
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const pt = (lx, y, lz) => [cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs];

    // 3단 단청 공포·서까래 띠 (녹청 평방 + 주홍 창방 + 금빛 공포 포인트)
    this.box('heritage', cx, y0 - 0.85, cz, w * 0.80, 0.34, d * 0.76, ry, 0x9c2c20);
    this.box('heritage', cx, y0 - 0.52, cz, w * 0.84, 0.38, d * 0.80, ry, eaveHex);
    this.box('heritage', cx, y0 - 0.16, cz, w * 0.88, 0.20, d * 0.84, ry, 0xc89d4c);

    const g = this.b.heritage;
    const [rt, gt, bt] = this.rgb(tileHex, 1.02);
    const [rs, gs, bs] = this.rgb(tileHex, 0.90);
    const [ru, gu, bu] = this.rgb(0x2a1f1a, 0.95);
    const rw = Math.max(2.2, w * 0.44);
    const rhw = rw * 0.5;
    const lift = Math.min(1.6, Math.max(0.55, h * 0.26)); // 추녀 처마 반전 곡률
    const nx = 4, ny = 4;

    // 처마-용마루 곡면 사면 샘플러 (t=0 처마 ~ t=1 용마루, s=-1..+1 좌우)
    const slopePt = (sideZ, s, t) => {
      const eaveX = s * hw;
      const ridgeX = s * rhw;
      const lx = eaveX + (ridgeX - eaveX) * t;
      const eaveZ = sideZ * hd * (0.96 + 0.04 * s * s);
      const lz = eaveZ * (1 - t);
      const cornerLift = lift * Math.pow(Math.abs(s), 2.1) * (1 - t);
      const sag = Math.pow(t, 1.55) * h; // 전통 기와 현수선 곡률
      return pt(lx, y0 + sag + cornerLift, lz);
    };

    const uTile = w / (nx * 4.5), vTile = h / (ny * 3.0);
    // 전면(+Z) · 후면(-Z) 곡면 기와 사면
    for (const sideZ of [1, -1]) {
      const [cr, cg, cb] = sideZ > 0 ? [rt, gt, bt] : [rs, gs, bs];
      for (let ix = 0; ix < nx; ix++) {
        const s0 = -1 + (2 * ix) / nx, s1 = -1 + (2 * (ix + 1)) / nx;
        for (let iy = 0; iy < ny; iy++) {
          const t0 = iy / ny, t1 = (iy + 1) / ny;
          const p00 = slopePt(sideZ, s0, t0), p10 = slopePt(sideZ, s1, t0);
          const p11 = slopePt(sideZ, s1, t1), p01 = slopePt(sideZ, s0, t1);
          const sh = 0.92 + 0.10 * t1;
          if (sideZ > 0) {
            g.pushQuad(...p00, ...p10, ...p11, ...p01, cr * sh, cg * sh, cb * sh, uTile, vTile);
          } else {
            g.pushQuad(...p10, ...p00, ...p01, ...p11, cr * sh, cg * sh, cb * sh, uTile, vTile);
          }
        }
      }
    }

    // 좌(-1) · 우(+1) 합각 사면 및 박공 합각벽
    for (const sideX of [-1, 1]) {
      for (let iy = 0; iy < ny; iy++) {
        const t0 = iy / ny, t1 = (iy + 1) / ny;
        const f0 = slopePt(1, sideX, t0), b0 = slopePt(-1, sideX, t0);
        const f1 = slopePt(1, sideX, t1), b1 = slopePt(-1, sideX, t1);
        const sh = 0.86 + 0.12 * t1;
        if (sideX < 0) {
          g.pushQuad(...b0, ...f0, ...f1, ...b1, rs * sh, gs * sh, bs * sh, d / 4.5, vTile);
        } else {
          g.pushQuad(...f0, ...b0, ...b1, ...f1, rs * sh, gs * sh, bs * sh, d / 4.5, vTile);
        }
      }
    }

    // 처마 밑면 (서까래 그늘)
    const e00 = slopePt(-1, -1, 0), e10 = slopePt(-1, 1, 0);
    const e11 = slopePt(1, 1, 0), e01 = slopePt(1, -1, 0);
    g.pushQuad(...e11, ...e01, ...e00, ...e10, ru, gu, bu, w / 4, d / 4);

    // 용마루 + 양단 취두 장식 + 4개 추녀마루(내림마루) 리브
    this.box('heritage', cx, y0 + h - 0.12, cz, rw + 1.0, 0.62, 0.78, ry, ridgeHex);
    const rL = pt(-rhw - 0.35, y0 + h + 0.25, 0), rR = pt(rhw + 0.35, y0 + h + 0.25, 0);
    this.box('heritage', rL[0], rL[1], rL[2], 0.85, 0.95, 0.85, ry, ridgeHex);
    this.box('heritage', rR[0], rR[1], rR[2], 0.85, 0.95, 0.85, ry, ridgeHex);
    // 추녀마루를 기와 사면과 같은 구간으로 나누어 곡면에서 뜨지 않도록 한다.
    for (const sideZ of [-1, 1]) {
      for (const sideX of [-1, 1]) {
        let prev = slopePt(sideZ, sideX, 0);
        for (let i = 1; i <= ny; i++) {
          const next = slopePt(sideZ, sideX, i / ny);
          this.beam('heritage', ...prev, ...next, 0.26, ridgeHex);
          prev = next;
        }
      }
    }
  }
  // 3D 구조 트러스·케이블·다이아그리드 빔
  beam(bucket, x0, y0, z0, x1, y1, z1, thick, hex) {
    const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
    const len = Math.hypot(dx, dy, dz);
    if (len < 0.05) return;
    const g = this.b[bucket];
    const [r, gr, bl] = this.rgb(hex, 0.96);
    const ux = dx / len, uy = dy / len, uz = dz / len;
    let ax = 0, ay = 1, az = 0;
    if (Math.abs(uy) > 0.92) { ax = 1; ay = 0; az = 0; }
    let px = uy * az - uz * ay, py = uz * ax - ux * az, pz = ux * ay - uy * ax;
    const pl = Math.hypot(px, py, pz) || 1;
    px = (px / pl) * thick; py = (py / pl) * thick; pz = (pz / pl) * thick;
    let qx = uy * pz - uz * py, qy = uz * px - ux * pz, qz = ux * py - uy * px;
    const ql = Math.hypot(qx, qy, qz) || 1;
    qx = (qx / ql) * thick; qy = (qy / ql) * thick; qz = (qz / ql) * thick;

    const a0 = [x0 + px, y0 + py, z0 + pz], a1 = [x0 + qx, y0 + qy, z0 + qz];
    const a2 = [x0 - px, y0 - py, z0 - pz], a3 = [x0 - qx, y0 - qy, z0 - qz];
    const b0 = [x1 + px, y1 + py, z1 + pz], b1 = [x1 + qx, y1 + qy, z1 + qz];
    const b2 = [x1 - px, y1 - py, z1 - pz], b3 = [x1 - qx, y1 - qy, z1 - qz];

    const uB = (thick * 2) / UV_METRIC, vB = len / UV_METRIC;
    g.pushQuad(...a0, ...a1, ...b1, ...b0, r, gr, bl, uB, vB);
    g.pushQuad(...a1, ...a2, ...b2, ...b1, r * 0.9, gr * 0.9, bl * 0.9, uB, vB);
    g.pushQuad(...a2, ...a3, ...b3, ...b2, r * 0.85, gr * 0.85, bl * 0.85, uB, vB);
    g.pushQuad(...a3, ...a0, ...b0, ...b3, r * 0.95, gr * 0.95, bl * 0.95, uB, vB);
  }
  // 파라메트릭 곡면 셸 (DDP · 서울시청 웨이브 · COEX 웨이브 · KTX 역 지붕)
  curvedShell(bucket, cx, y0, cz, lenX, lenZ, thick, segX, segZ, ry, hFn, hex, thickFn = null, panelled = false) {
    const g = this.b[bucket];
    const cs = Math.cos(ry), sn = Math.sin(ry);
    const pt = (lx, y, lz) => [cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs];
    const [rT, gT, bT] = this.rgb(hex, 1.03);
    const [rB, gB, bB] = this.rgb(hex, 0.78);
    const [rE, gE, bE] = this.rgb(hex, 0.91);
    const uStep = (lenX / segX) / UV_METRIC;
    const vStep = (lenZ / segZ) / UV_METRIC;
    const th = (u, v) => (thickFn ? thickFn(u, v) : thick);
    const stride = segZ + 1;
    const surfaceNormals = height => Array.from({ length: (segX + 1) * stride }, (_, i) => {
      const u = Math.floor(i / stride) / segX - 0.5, v = (i % stride) / segZ - 0.5;
      const u0 = Math.max(-0.5, u - 0.5 / segX), u1 = Math.min(0.5, u + 0.5 / segX);
      const v0 = Math.max(-0.5, v - 0.5 / segZ), v1 = Math.min(0.5, v + 0.5 / segZ);
      const dx = (height(u0, v) - height(u1, v)) / ((u1 - u0) * lenX);
      const dz = (height(u, v0) - height(u, v1)) / ((v1 - v0) * lenZ);
      return new THREE.Vector3(dx * cs + dz * sn, 1, -dx * sn + dz * cs).normalize();
    });
    const roofNormals = panelled ? surfaceNormals(hFn) : null;
    const soffitNormals = panelled ? surfaceNormals((u, v) => hFn(u, v) - th(u, v)) : null;
    const panelNormal = new THREE.Vector3(), cornerNormal = new THREE.Vector3();
    // Shared vertex normals remove the triangle seam while retaining each aluminum panel’s tilt.
    const panelNormals = (normals, corners, side) => {
      panelNormal.set(0, 0, 0);
      for (const index of corners) panelNormal.add(normals[index]);
      panelNormal.normalize();
      return corners.map(index => cornerNormal.copy(normals[index]).lerp(panelNormal, 0.45)
        .normalize().multiplyScalar(side).toArray());
    };
    // [SENTINEL-14a] 윗면 해석적 정점 법선(중앙차분) + 정점별 음영 → 삼각 패싯 대신 매끈한 알루미늄 곡면
    const eps = 1e-3;
    const nrm = (u, v) => {
      const dydx = (hFn(u + eps, v) - hFn(u - eps, v)) / (2 * eps * lenX);
      const dydz = (hFn(u, v + eps) - hFn(u, v - eps)) / (2 * eps * lenZ);
      const il = 1 / Math.hypot(dydx, 1, dydz);
      const lx = -dydx * il, lz = -dydz * il;
      return [lx * cs + lz * sn, il, -lx * sn + lz * cs];
    };
    const soffitColors = Array(4).fill([rB, gB, bB]);
    const tc = (u, v, tint = 0) => {
      const sh = 0.96 + 0.06 * Math.cos((u + v) * 3.2) + tint;
      return [rT * sh, gT * sh, bT * sh];
    };
    for (let ix = 0; ix < segX; ix++) {
      const u0 = ix / segX - 0.5, u1 = (ix + 1) / segX - 0.5;
      for (let iz = 0; iz < segZ; iz++) {
        const v0 = iz / segZ - 0.5, v1 = (iz + 1) / segZ - 0.5;
        const x0 = u0 * lenX, x1 = u1 * lenX, z0 = v0 * lenZ, z1 = v1 * lenZ;
        const y00 = y0 + hFn(u0, v0), y10 = y0 + hFn(u1, v0), y11 = y0 + hFn(u1, v1), y01 = y0 + hFn(u0, v1);
        const t00 = pt(x0, y00, z0), t10 = pt(x1, y10, z0), t11 = pt(x1, y11, z1), t01 = pt(x0, y01, z1);
        const d00 = pt(x0, y00 - th(u0, v0), z0), d10 = pt(x1, y10 - th(u1, v0), z0);
        const d11 = pt(x1, y11 - th(u1, v1), z1), d01 = pt(x0, y01 - th(u0, v1), z1);
        if (panelled) {
          const i00 = ix * stride + iz, i10 = i00 + stride;
          const tint = ((ix * 3 + iz * 5) % 7 - 3) * 0.008;
          g.pushQuadSmooth([t01, t11, t10, t00],
            panelNormals(roofNormals, [i00 + 1, i10 + 1, i10, i00], 1),
            [tc(u0, v1, tint), tc(u1, v1, tint), tc(u1, v0, tint), tc(u0, v0, tint)], uStep, vStep);
          g.pushQuadSmooth([d00, d10, d11, d01],
            panelNormals(soffitNormals, [i00, i10, i10 + 1, i00 + 1], -1), soffitColors, uStep, vStep);
        } else {
          g.pushQuadSmooth([t01, t11, t10, t00],
            [nrm(u0, v1), nrm(u1, v1), nrm(u1, v0), nrm(u0, v0)],
            [tc(u0, v1), tc(u1, v1), tc(u1, v0), tc(u0, v0)], uStep, vStep);
          g.pushQuad(...d00, ...d10, ...d11, ...d01, rB, gB, bB, uStep, vStep);
        }
        if (iz === 0) g.pushQuad(...d00, ...t00, ...t10, ...d10, rE, gE, bE, uStep, thick / UV_METRIC);
        if (iz === segZ - 1) g.pushQuad(...d11, ...t11, ...t01, ...d01, rE, gE, bE, uStep, thick / UV_METRIC);
        if (ix === 0) g.pushQuad(...d01, ...t01, ...t00, ...d00, rE, gE, bE, vStep, thick / UV_METRIC);
        if (ix === segX - 1) g.pushQuad(...d10, ...t10, ...t11, ...d11, rE, gE, bE, vStep, thick / UV_METRIC);
      }
    }
  }
  // 보행 통과형 다중 반원 홍예문 석축 (6분할 반원 아치 스팬드럴 + 천장 볼트 + 이맛돌 키스톤)
  archPortalWall(cx, y0, cz, w, h, d, ry, openings, stoneHex, darkHex) {
    const cs = Math.cos(ry), sn = Math.sin(ry), hz = d * 0.5;
    const pt = (lx, y, lz) => [cx + lx * cs + lz * sn, y, cz - lx * sn + lz * cs];
    const gs = this.b.stone, gd = this.b.dark;
    const [rS, gS, bS] = this.rgb(stoneHex, 1.0);
    const [rB, gB, bB] = this.rgb(stoneHex, 0.93);
    const [rD, gD, bD] = this.rgb(darkHex, 1.0);
    let cursor = -w * 0.5;

    for (const op of openings) {
      if (op.x0 > cursor + 0.05) {
        const pw = op.x0 - cursor;
        const pcx = (cursor + op.x0) * 0.5;
        this.box('stone', cx + pcx * cs, y0, cz - pcx * sn, pw, h, d, ry, stoneHex);
      }
      const ow = op.x1 - op.x0;
      const ocx = (op.x0 + op.x1) * 0.5;
      const rArch = Math.min(ow * 0.5, op.h * 0.42);
      const springY = y0 + op.h - rArch;
      const crownY = y0 + op.h;
      const topY = y0 + h;

      // 아치 상부 인방 석축
      if (h > op.h + 0.15) {
        this.box('stone', cx + ocx * cs, crownY, cz - ocx * sn, ow, h - op.h, d, ry, stoneHex);
      }
      // 6분할 반원 홍예 스팬드럴 + 어두운 홍예 천장 볼트
      const segs = 6;
      for (let i = 0; i < segs; i++) {
        const a0 = Math.PI - (i / segs) * Math.PI;
        const a1 = Math.PI - ((i + 1) / segs) * Math.PI;
        const ax0 = ocx + Math.cos(a0) * (ow * 0.5), ay0 = springY + Math.sin(a0) * rArch;
        const ax1 = ocx + Math.cos(a1) * (ow * 0.5), ay1 = springY + Math.sin(a1) * rArch;
        const segU = Math.abs(ax1 - ax0) / UV_METRIC;
        // 전면(+hz) & 후면(-hz) 곡선 스팬드럴
        const f0 = pt(ax0, ay0, hz), f1 = pt(ax1, ay1, hz), ft1 = pt(ax1, crownY, hz), ft0 = pt(ax0, crownY, hz);
        const k0 = pt(ax0, ay0, -hz), k1 = pt(ax1, ay1, -hz), kt1 = pt(ax1, crownY, -hz), kt0 = pt(ax0, crownY, -hz);
        gs.pushQuad(...f0, ...f1, ...ft1, ...ft0, rS, gS, bS, segU, rArch / UV_METRIC);
        gs.pushQuad(...k1, ...k0, ...kt0, ...kt1, rB, gB, bB, segU, rArch / UV_METRIC);
        // 홍예 천장 볼트 (내부 아치 곡면)
        gd.pushQuad(...f1, ...f0, ...k0, ...k1, rD, gD, bD, segU, d / UV_METRIC);
      }
      // 중앙 이맛돌(키스톤) 돌출 강조
      this.box('stone', cx + ocx * cs, crownY - 0.35, cz - ocx * sn, 0.95, 1.15, d + 0.38, ry, 0xddd6ca);
      cursor = op.x1;
    }
    if (w * 0.5 > cursor + 0.05) {
      const pw = w * 0.5 - cursor;
      const ocx = (cursor + w * 0.5) * 0.5;
      this.box('stone', cx + ocx * cs, y0, cz - ocx * sn, pw, h, d, ry, stoneHex);
    }
  }
  // ── OSM 실측 다각형 외곽 프리미티브 (A03 고척스카이돔 등 · 중심 기준 별모양 다각형) ──
  // 외곽 [[x,z],...]을 음의 부호 면적(= pushQuad 외향 법선) 순서로 정렬하고 k배 등방 스케일
  static orientPoly(P, k = 1) {
    let s = 0;
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      s += a[0] * b[1] - b[0] * a[1];
    }
    const out = P.map(([x, z]) => [x * k, z * k]);
    return s > 0 ? out.reverse() : out;
  }
  // 다각형 직립 압출 (측벽 외향 + 선택적 상단 팬 캡) — P는 orientPoly 결과
  polyPrism(bucket, P, y0, h, hex, capTop = true) {
    const g = this.b[bucket];
    const y1 = y0 + h, n = P.length, vH = h / UV_METRIC;
    for (let i = 0; i < n; i++) {
      const a = P[i], b = P[(i + 1) % n];
      const sh = 0.88 + 0.12 * Math.abs(Math.cos(Math.atan2(b[1] - a[1], b[0] - a[0])));
      const [r, gr, bl] = this.rgb(hex, sh);
      const uS = Math.hypot(b[0] - a[0], b[1] - a[1]) / UV_METRIC;
      g.pushQuad(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1], r, gr, bl, uS, vH);
    }
    if (capTop) {
      const [rT, gT, bT] = this.rgb(hex, 1.04);
      for (let i = 0; i < n; i++) {
        const a = P[i], b = P[(i + 1) % n];
        g.pushTri(0, y1, 0, a[0], y1, a[1], b[0], y1, b[1], rT, gT, bT,
          0, 0, a[0] / UV_METRIC, a[1] / UV_METRIC, b[0] / UV_METRIC, b[1] / UV_METRIC);
      }
    }
  }
  // 다각형 기반 비대칭 셸 돔: 처마 외곽 P → 편심 정점(ax, az)으로 수렴, y = y0 + H·(1 − s^expo)
  domeRing(P, ax, az, s, y0, H, expo = 2.2) {
    const y = y0 + H * (1 - Math.pow(s, expo));
    return P.map(([x, z]) => [ax + (x - ax) * s, y, az + (z - az) * s]);
  }
  polyDome(bucket, P, y0, H, ax, az, rings, hex, hexTop = hex, expo = 2.2) {
    const g = this.b[bucket];
    const n = P.length;
    let prev = this.domeRing(P, ax, az, 1, y0, H, expo);
    for (let k = 1; k <= rings; k++) {
      const t = k / rings;
      const cur = this.domeRing(P, ax, az, 1 - t, y0, H, expo);
      _tmpCol.setHex(hex, THREE.SRGBColorSpace);
      const c0 = [_tmpCol.r, _tmpCol.g, _tmpCol.b];
      _tmpCol.setHex(hexTop, THREE.SRGBColorSpace);
      const mix = Math.min(1, t * 1.25), sh = 0.9 + 0.12 * t;
      const r = Math.min(1, (c0[0] + (_tmpCol.r - c0[0]) * mix) * sh);
      const gr = Math.min(1, (c0[1] + (_tmpCol.g - c0[1]) * mix) * sh);
      const bl = Math.min(1, (c0[2] + (_tmpCol.b - c0[2]) * mix) * sh);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const a = prev[i], b = prev[j], c = cur[j], d = cur[i];
        const uS = Math.hypot(b[0] - a[0], b[2] - a[2]) / UV_METRIC;
        const vS = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / UV_METRIC;
        if (k === rings) {
          g.pushTri(...a, ...b, ...c, r, gr, bl, 0, 0, uS, 0, uS * 0.5, vS);
        } else {
          g.pushQuad(...a, ...b, ...c, ...d, r, gr, bl, uS, vS);
        }
      }
      prev = cur;
    }
  }
  buildGroup(mats, name, castShadow = true) {
    const group = new THREE.Group();
    group.name = name;
    for (const k of BUCKETS) {
      const geo = this.b[k].toGeometry();
      if (!geo) continue;
      const m = new THREE.Mesh(geo, mats[k]);
      m.castShadow = castShadow && k !== 'glow' && k !== 'dark';
      m.receiveShadow = k !== 'glow';
      group.add(m);
    }
    return group;
  }
}

// ── A01 한양도성 문루 공용 빌더 (숭례문 · 흥인지문) ─────────────────────────
// 석축 기단 + 단일 보행 통과 홍예문 + 여장 + 2층 문루(주홍 열주·세로 현판) + 2단 우진각 곡선 지붕
// + (선택) 반원 옹성 + 복원 성곽 날개 + 야간 투광/처마/홍예 경관조명. stone/heritage/dark/accent/glow 5버킷만 사용.
// 치수는 문화재청 공개 도면 수준의 근사치이며 실측 3D 스캔이 아님(플래그: approxDims).
export const HANYANG_GATE_SPECS = {
  sungnyemun: {
    ry: 0, // 남향: 로컬 +Z(정면) = 남쪽(세계 +Z)
    baseW: 31, baseD: 13, baseTop: 7.0, passW: 5.4, passH: 6.0,
    stoneHex: 0xcfc7b8,
    l1: { y: 7.2, w: 19.0, d: 7.6, h: 3.8, cols: 6 },
    roof1: { y: 11.3, w: 27.0, d: 15.0, h: 3.4 },
    l2: { y: 14.0, w: 17.0, d: 6.0, h: 2.9, cols: 6 },
    roof2: { y: 17.1, w: 25.0, d: 12.5, h: 4.6 },
    wings: [{ dir: -1, len: 10 }, { dir: 1, len: 14 }],
    ongseong: null,
  },
  heunginjimun: {
    ry: Math.PI / 2, // 동향: 로컬 +Z(정면) = 동쪽(세계 +X), 옹성은 정면(동측)에 반원
    baseW: 28, baseD: 12, baseTop: 5.8, passW: 5.2, passH: 5.6,
    stoneHex: 0xc9c1b2,
    l1: { y: 6.0, w: 18.0, d: 7.2, h: 3.6, cols: 6 },
    roof1: { y: 10.0, w: 25.5, d: 14.0, h: 3.2 },
    l2: { y: 12.6, w: 16.0, d: 5.8, h: 2.8, cols: 6 },
    roof2: { y: 15.6, w: 23.5, d: 12.0, h: 4.4 },
    wings: [],
    // 로컬 각도 a: lx=cos(a)r, lz=sin(a)r — a≈0 측(세계 북쪽)에 보행 개구부
    ongseong: { r: 13, thick: 3.2, h: 5.4, a0: 0.62, a1: Math.PI, segs: 12 },
  },
};

// ── A02 독립문 (서대문구 현저동 · 1897 화강석 개선문) ───────────────────────
// 화강석 기단 + 단일 보행 통과 홍예문(이맛돌) + 모서리 우석 + 돌림띠 코니스 + 상부 아틱(현판·태극 문양) + 난간
// + 영은문 주초 2기 + 독립공원 박석 광장 + 야간 투광/홍예 조명. stone/accent/dark/glow 4버킷만 사용(+4 calls).
// 치수(높이 14.28m · 폭 11.48m 공개 제원)는 근사치이며 실측 3D 스캔이 아님(approxDims).
// 중심·방위·영은문 주초 위치는 OSM 청크 c_-4_-2 건물 외곽(#330 독립문 16.1×7.7m 기단 포함, #331·#332 주초 원형 Ø1.8m)에서 산출.
export const DOKRIPMUN_SPEC = {
  ry: 0.691, // OSM 외곽 단변 방위: 로컬 +Z(정면) = 남동(영은문 주초 방향), 로컬 +X = 동북동
  W: 11.5, D: 6.1, passW: 3.6, passH: 7.2,
  plinthW: 16.0, plinthD: 7.6, // OSM 외곽과 정합하는 저층 화강석 기단 (통로 구간 제외)
  bodyTop: 10.4, corniceH: 0.6, atticH: 2.6, copingH: 0.68, // 10.4 + 0.6 + 2.6 + 0.68 = 14.28m
  stoneHex: 0xd6d0c4,
  pillars: [{ lx: -3.0, lz: 11.4 }, { lx: 4.2, lz: 11.3 }], // 영은문 주초 (OSM #331·#332 중심)
  pillarR: 0.9, pillarH: 2.8, // 높이는 근사치
};

// ── A03 고척스카이돔 ────────────────────────────────────────────────
// 외곽: OSM way #258637347 (ODbL, building=stadium, height=62) 34점을 면적 중심(37.498196, 126.867048) 기준 로컬 m로 변환
// 지붕 정점: OSM way #842076947 (building=roof, maxheight=67.5) 면적 중심 = 외곽 중심 대비 (−1.0, +15.9)m → 남측 편심 비대칭 돔
// 층별 높이(저층 유리 11m · 루버 벽 36m · 처마 37.6m)는 외관 비례 근사치(approxDims) — 실측은 총고 67.5m만
export const GOCHEOK_SPEC = {
  apex: [-1.0, 15.9], wallK: 0.978, skirt: -9, glassTop: 11, wallTop: 36, eaveY: 37.6, top: 67.5, expo: 2.0,
};

// ── A04 올림픽공원 세계평화의문 (송파구 방이동 · 김중업 설계 1988 · 구조물 높이 24.111m) ──────────
// 외곽: 청크 c_24_10 건물 #17(V-World/OSM 기반 27점, h14) = 62.0 × 37.5m 띠형 매스. 양끝 오목 날개 끝단 + 양면 중앙
// 8m 통로 홈(OSM footway tunnel=building_passage #1218809815·#1218809816과 정합). 면적 중심(37.518302, 127.115351),
// 장축 방위 ry=−1.2235(로컬 +X = 남남동 날개, 로컬 +Z = 서남서 몽촌토성역 진입축, 평화의광장 OSM #473971980 축과 0.4° 이내).
// 4층 노출콘크리트 본체 + 중앙 보행 통과 홍예형 통로(사신도 천장) + 양날개 외향 상승 경사 지붕(날개 밑면 단청 사신도
// 주작·현무) + 서측 진입 광장 평화의 성화대. 본체 높이·날개 곡률·성화대 위치·단청 배색은 외관 비례 근사치(approxDims).
export const PEACE_GATE_SPEC = {
  ry: -1.2235,
  halfL: 31.0, halfD: 18.7, tipIn: 22.0, // 본체 외곽: 날개 끝 오목 곡선 x = tipIn + (halfL − tipIn)(lz/halfD)²
  passHW: 4.2, passD: 11.1,               // 중앙 통로 반폭 · 덮인 통로 반길이(|lz| > passD는 양면 진입 홈)
  skirt: -4.8, bodyTop: 10.5,             // 서측 DEM −3.5m 경사를 덮는 화강석 기단 스커트
  passCeil: 11.4,
  wing: { xIn: 4.7, tipIn: 23.0, tipOut: 32.5, hd: 21.2, yIn: 14.2, yTip: 23.2, curl: 0.9, thIn: 1.25, thTip: 0.42 }, // 날개 끝 23.2 + 반곡 0.9 ≈ 24.1m
  flame: { lz: 30.0, y0: -3.55 },         // 성화대: 진입축 서측 30m, 기준 DEM(19.05) 대비 HDEM 15.50 → −3.55m
};

export function peaceGateBlockPts(s, inset = 0) {
  const o = PEACE_GATE_SPEC, hd = o.halfD - inset, x0 = o.passHW + inset;
  const pts = [[s * x0, -hd]];
  for (let k = 0; k <= 8; k++) {
    const lz = -hd + (2 * hd * k) / 8;
    pts.push([s * (o.tipIn + (o.halfL - o.tipIn) * (lz / o.halfD) ** 2 - inset), lz]);
  }
  pts.push([s * x0, hd]);
  return pts;
}

// ── A10 공원 진입 상징 조형 공용 헬퍼 ─────────────────────────────────────
// 원하는 법선 n 방향으로 정점 순서를 자동 정렬하는 사각형 (pushTri 권선 = 법선)
export function orientedQuad(g, a, b, c, d, n, r, gr, bl, u = 0, v = 0) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
  const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
  const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
  if (cx * n[0] + cy * n[1] + cz * n[2] >= 0) g.pushQuad(...a, ...b, ...c, ...d, r, gr, bl, u, v);
  else g.pushQuad(...b, ...a, ...d, ...c, r, gr, bl, u, v);
}
// 불규칙 로컬 지반 격자(xs × zs, 행 = z) 쌍선형 보간
export function gridGround(xs, zs, H) {
  const seek = (arr, v) => {
    let i = 0;
    while (i < arr.length - 2 && v > arr[i + 1]) i++;
    return [i, Math.max(0, Math.min(1, (v - arr[i]) / (arr[i + 1] - arr[i])))];
  };
  return (x, z) => {
    const [i, fx] = seek(xs, x), [j, fz] = seek(zs, z);
    const a = H[j][i] + (H[j][i + 1] - H[j][i]) * fx;
    const b = H[j + 1][i] + (H[j + 1][i + 1] - H[j + 1][i]) * fx;
    return a + (b - a) * fz;
  };
}

// ── A10-1 서울어린이대공원 정문 아치 (광진구 능동 · 능동로 면) ──────────────────
// 위치·방위: OSM way #416764452 (ODbL, name=정문, 16.2×30.8m) 면적 중심 37.549394, 127.076324 — 큐 좌표(37.54994, 127.07855)는
// 공원 내부(꿈마루 부근)로 OSM 정문과 약 205m 떨어져 있어 실측 외곽을 우선. 장축(로컬 X) = 능동로 평행, 로컬 +Z = 능동로(서남서) 정면.
// 형태(쌍 포물선 강관 아치 24.4m 스팬·크라운 13m, 현수 막구조 캐노피, 개찰구·매표 키오스크, 원색 원판 장식)는 공원 진입 상징을
// 표현한 절차적 추정 조형(approxDims) — 실측 입면·높이 자료가 없어 상호·문자·로고는 표현하지 않음.
// 지반: HDEM 로컬 격자(장축 -18~+18m · 깊이 -12~+12m) 샘플 — 북측(+X)이 최대 +2.0m 높은 경사라 포장·기단은 지반 추종, 아치는 수평 기준.
export const CGP_GATE_SPEC = {
  ry: -2.0243,
  hw: 15.4, hd: 8.1,
  footX: 12.2, crown: 13.0, ribZ: 1.6,
  gx: [-18, -15.4, -7.7, 0, 7.7, 15.4, 18],
  gz: [-12, -8.1, 0, 8.1, 12],
  gH: [
    [-0.97, -0.78, -0.53, -0.10, 0.47, 1.80, 1.93],
    [-1.24, -1.06, -0.58, -0.17, 0.46, 1.23, 1.08],
    [-1.32, -1.13, -0.64, 0.00, 1.04, 1.43, 0.73],
    [-1.13, -0.98, -0.41, 0.33, 1.10, 0.21, -0.36],
    [-0.97, -0.85, -0.29, 0.49, 1.45, 0.11, -0.33],
  ],
  pedestal: { w: 2.4, d: 3.8, top: 2.3 },
  planter: { x0: 13.6, x1: 15.4, d: 10.0, h: 0.95 },
  kiosk: { x: 8.6, z: -4.8, w: 2.2, d: 1.7, h: 2.7 },
  turnstileZ: -4.8, turnstileX: [2.2, 3.7, 5.2, 6.6],
};

export function pointInLocalPoly(x, z, P) {
  let inside = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [xi, zi] = P[i], [xj, zj] = P[j];
    if ((zi > z) !== (zj > z) && x < xi + (xj - xi) * (z - zi) / (zj - zi)) inside = !inside;
  }
  return inside;
}

// ── A05 서울식물원 온실 (강서구 마곡동 · 식물문화센터 온실 · 2018 개원) ──────────────────────
// 외곽: 청크 c_-26_-1 건물 #7(19점, 반경 45.5~45.8m 원형) 면적 중심(37.569385, 126.835026). 공식 안내 자료 기준
// 지름 100m 원형 · 최고 높이 25m(서울시 기사 28m와 혼재 → 공식 25m 채택) · 일반 돔과 반대인 "오목한 접시" 지붕.
// 기단 원(45.6m) 위 외향 경사 유리벽 → 지름 100m 지붕 테(25m) → 중앙 압축링(약 18m)으로 내려앉는 사발형 ETFE 지붕.
// 방사형 리브 트러스 24개·링보 3단·멀리언 48개는 외관 비례 근사치(approxDims), 중앙 높이·트러스 춤·띠 높이도 추정치.
export const BOTANIC_SPEC = {
  segs: 48, ribs: 24,
  R0: 45.6, Rw: 48.6, Rrim: 50.0, oculusR: 7.0, // 기단 유리선 · 벽 상단(처마 안쪽) · 지붕 테(지름 100m) · 중앙 압축링
  skirt: -2.6, plinthTop: 0.45, baseTop: 2.3,  // HDEM 중심 7.91, 외곽 6.5~9.5m → −2.6m 스커트
  // [SENTINEL-14d] 내부 바닥: heightAt 1m 격자 실측 r≤47m 최대 +1.56m(북동 [45,−20]) — 0.45m 바닥을 최대 1.1m 뚫던 지형 위로 +0.19m 여유
  floorTop: 1.75,
  rimY: 25.0, fascia: 1.7, dishC: 18.2, dishExp: 1.8, // 지붕 테 상단 25m → 중앙 18.2m 오목 곡면
  wallTiers: 6, truss: 1.7,
};

// ── A09 덕수궁 대한문 · 석조전 (중구 정동) ───────────────────────────────────
// 공용: 로컬 프레임(ry) 박스 · 직선 계단(z0에서 dir 방향으로 하강, 단마다 지반 스커트)
export function localFrame(A, ry) {
  const cs = Math.cos(ry), sn = Math.sin(ry);
  const P = (lx, lz) => [lx * cs + lz * sn, -lx * sn + lz * cs];
  const V = (lx, y, lz) => { const [x, z] = P(lx, lz); return [x, y, z]; };
  const box = (b, lx, y, lz, w, h, d, hex, bayW = 0, floorH = 0) => { const [x, z] = P(lx, lz); A.box(b, x, y, z, w, h, d, ry, hex, bayW, floorH); };
  const stairs = (lx0, lx1, z0, dir, yTop, yBot, run, hex) => {
    const n = Math.max(1, Math.ceil((yTop - yBot) / 0.24)), h = (yTop - yBot) / n;
    for (let i = 0; i < n; i++) box('stone', (lx0 + lx1) / 2, yBot - 0.8, z0 + dir * (i + 0.5) * run, lx1 - lx0, yTop - (i + 1) * h - yBot + 0.8, run + 0.02, i % 2 ? hex : 0xd2ccc0);
    return n * run;
  };
  const R = pts => pts.map(([lx, lz]) => P(lx, lz)); // 로컬 다각형 → 그룹 좌표(ry 회전)
  return { P, V, box, stairs, R };
}

// ── A09-1 대한문 (경운궁 정문 · 동향, 세종대로·서울광장 면) ───────────────────
// 위치·방위: OSM way #377289797 (ODbL, building=gate, historic=city_gate) 면적 중심 37.565032, 126.976549, 장축(로컬 X, +X=북) 18.6m ×
// 깊이 11.5m(지붕 외곽 추정). 정면 3칸 × 측면 2칸 목조 문, 우진각 계열 곡선 지붕, 3개 판문 개방, 홍살·현판(문자 미표현).
// 칸살·기둥 높이·지붕 높이·기단 높이는 공개 사진 비례 추정(approxDims). HDEM은 남측·세종대로 측이 +2~4m 높아(10m 격자) 기단 수평면을
// 추정 기준 2.0m로 두고 앞(동)·뒤(서) 계단으로 지반에 접속.
export const DAEHANMUN_SPEC = {
  ry: 1.3766,
  gx: [-10, -5, 0, 5, 10], gz: [-8, -4, 0, 4, 8],
  gH: [[2.4, 0.84, -1.08, -0.76, 0.4], [2.53, 1.21, -0.72, -0.91, 0.23], [2.65, 1.77, 0, -0.61, 0.29], [3.19, 2.86, 1.09, -0.06, 0.47], [3.59, 3.96, 2.19, 0.65, 0.92]],
  D: 2.0, baseW: 16.4, baseD: 9.6,
  colX: [-6.6, -2.4, 2.4, 6.6], colZ: [-3.3, 0, 3.3], colR: 0.3, colH: 4.4,
  roof: { w: 18.6, d: 11.5, h: 4.2 },
};

// ── A09-2 석조전 · 덕수궁미술관(서관) · 분수 정원 ───────────────────────────
// 석조전: OSM relation #19357693 및 3D 부재(#19357694~#19358511, ODbL) 높이 실측 태그를 그대로 사용 — 지층부 0~3m, 1층 바닥 3~3.25,
// 이오니아 거대 열주 3.25~13(44본 중심 = OSM 기둥 부재 외곽 중심), 2층 외부복도 9~9.25, 지붕 단(엔타블러처) 13~15, 정면 페디먼트·후면
// 우진각 지붕 15~17.5. 방위 ry 0.017(열주선 기울기), 원점 = 본체 중심 37.566389, 126.97424. 창 크기·난간·주두 형상은 추정.
// 분수: OSM way #377289796 (natural=water, water=fountain) 외곽 — 중앙 2단 수반 형상은 추정. 미술관: 청크 c_-1_0 #211(석조전+서단통로+
// 미술관 병합 외곽, 높이 3.5m 오기)이 배제되므로 그 서측 41점 외곽으로 서관을 복원 — 높이 12.8m·열주·창은 추정(approxDims).
export const SEOKJOJEON_SPEC = {
  ry: 0.017,
  gx: [-56, -40, -24, -8, 8, 24, 32], gz: [-20, -8, 4, 16, 30, 44, 58, 72, 86, 98],
  gH: [[-0.78, -1.49, -1.69, -1.68, -1.68, -1.76, -1.76], [-0.78, -1.55, -1.27, -0.83, -1.11, -1.31, -1.38], [-0.78, -1.61, -0.68, 0.07, -0.34, -0.71, -0.98],
    [-0.79, -1.63, -0.63, -0.24, -0.54, -0.84, -1.14], [-0.79, -1.56, -1.76, -0.28, -0.56, -0.41, -0.07], [-0.84, -1.58, -1.76, -0.29, -0.56, -0.11, 0.34],
    [-0.99, 0.55, 0.2, -0.52, -0.77, -0.94, -1.71], [-1.51, -0.24, -0.5, -1.23, -1.47, -0.5, 0.35], [-1.45, -1, -1.51, -2.36, -2.58, -1.95, -1.21], [-2.25, -1.17, -1.91, -3.03, -3.27, -2.92, -2.39]],
  skirt: -2.8,
  body: [-21.9, 22, -17.4, 13.9], wall: [-21.1, 21.3, -17.4, 10.9], ver: [-24.9, 25.2, -17.5, 14.6],
  porS: [-7.7, 8.4, 12.8, 17.1], porW: [-28, -24.9, -8.7, 2.9], porE: [25.6, 28.1, -8.8, 2.8], roofH: [-6.2, 6.3, -16.2, -0.5],
  cols: [-27.3,-7.2,-24.4,-7.3,-27.3,-4.4,-24.3,-10,-24.4,-12.9,-24.2,-15.9,-27.3,-1.5,-27.3,1.5,-24.3,1.5,-24.3,4.3,-24.3,7.1,-24.3,9.8,-24.2,13,-21.3,13.1,-18.4,13,-15.6,13.1,-12.7,13.1,-9.8,13.1,-7,13.1,-6.8,16,-4.1,16,1.7,16,-1.2,16,4.5,16,7.2,16,7.2,13,10.1,13,12.9,13,15.9,13,18.7,13,21.6,13,24.5,12.9,24.5,9.9,24.5,7.1,24.5,4.4,24.5,1.5,24.4,-7.3,24.4,-10,24.3,-13.1,24.2,-15.9,27.3,-7.2,27.3,-4.4,27.3,-1.5,27.4,1.6],
  pool: [[-8.4,49.2],[-6.1,49.2],[-5.5,47.5],[-4.1,46.4],[-2.4,46],[-0.7,46.3],[0.7,47.5],[1.6,49.1],[3.7,49.1],[3.7,53],[4.5,53],[4.6,58.8],[3.8,58.8],[3.8,61.2],[1.7,61.3],[1.1,63.2],[-0.3,64.6],[-2.2,65],[-4.1,64.6],[-5.6,63.2],[-6,61.3],[-8.3,61.3],[-8.4,58.9],[-9.5,58.9],[-9.6,53.1],[-8.4,53]],
  poolTri: 'I011233455677899:;<=>>?@@ABBCDDEFFGHI1335779;>@BDFHI377;<<>BBDHI7<<BHHI<',
  poolC: [-2.4, 55.6], poolTop: -0.1,
  mus: [[-39.6,-2],[-39.7,0.4],[-41.6,0.3],[-41.7,13.3],[-38.1,13.2],[-38.1,13.7],[-37.2,13.7],[-37.3,19.6],[-36.1,19.7],[-36.2,45.6],[-35,45.8],[-35.1,46.1],[-31.4,46.3],[-31.5,63.2],[-34.4,63.1],[-34.6,64.1],[-36.3,64],[-36.7,89.5],[-38.2,89.6],[-38,95.6],[-39.8,95.7],[-39.8,96.2],[-50.1,96.2],[-50.2,95.5],[-51.1,95.5],[-51,89.7],[-52.5,89.7],[-52.3,64],[-53.9,63.8],[-53.5,45.1],[-51.7,19.5],[-50.2,19.5],[-50.1,13.5],[-49.5,13.4],[-49.4,13.1],[-45.9,13.4],[-45.7,0.2],[-47.8,0],[-47.5,-7.5],[-39.6,-7.6],[-39.2,-5.8]],
  musTri: 'WX00123455677899:;;<=>?@@ABBCDDEFGHIIJKKLMMNOOPQQRSTUVVW03579;=@BDDFGGIKKMOOQSTV03799=>@DGGKOT0239>@GOST23>@@OSS233@S',
  musTop: 12.8, corr: [-39.2, -27, -5.9, -1.7],
};

// ── A08 명동대성당 (중구 명동 · 1898 고딕 리바이벌 적벽돌) ───────────────────
// 외곽: 청크 c_1_0 #138(건축물 기반 29점, 길이 71.9m · 신랑 폭 22m · 수랑/내진 폭 31m, 서울시 공개 제원 길이 69m · 폭 28m와 정합) — 원점 = 큐 좌표,
// 방위 ry −2.6245(OSM 본당 #210335697 장변 · 종탑 #1139745172 평균, 정면 NNW). 높이: 본당 용마루 23m(OSM height) · 첨탑 45m + 십자가 47m(OSM height 47).
// 측랑 처마 10.5m · 고창 벽 17.5m · 종루 18~26m · 장미창 반경 · 버트레스 간격 · 창 크기는 공개 사진 비례 추정(approxDims).
// 스테인드글라스는 heritage 버킷 정점색 + gateTimberMaterial(정점색 × 발광) 공유로 야간 채색 발광(신규 재질 0).
export const MYEONGDONG_SPEC = { ry: -2.6245, nave: [-11, 11, 3, 28.6], tran: [-15.5, 15.5, -10.5, 3], choir: [-15.5, 15.5, -35.8, -10.5], tower: [-3.3, 4.1, 28.6, 36] };

// ── A07 목동 현대하이페리온 A·B·C (양천구 목동) ─────────────────────────────
// 타워 [cx, cz, 폭, 깊이, 높이, 지반 dy, ry]: OSM way #254298829(A 256m·69F) · #254298828(B 239m·63F) · #254298830(C 201m·54F) 외곽
// 회전 직사각형 맞춤(ODbL), 원점 = 3동 중심 37.526986, 126.874855. 포디움 높이 · 세트백 비율 · 크라운 격자 · 커튼월 칸살은 사진 비례 추정(approxDims).
export const HYPERION_TOWERS = [[52.6, -15.9, 41.6, 43.7, 256, 1.0, -0.196], [-18.3, -32.3, 41.4, 39.8, 239, 1.3, -0.175], [-35.1, 48.7, 36.9, 45.2, 201, 4.1, -0.183]];

// ── A06 북서울꿈의숲 전망대 (강북구 번동 · 2009 개원) ─────────────────────────────────
// 위치: OSM node #3643648924 (ODbL, tourism=viewpoint, name=꿈의숲 전망대) 37.6201128, 127.0386539. 큐 좌표(127.04145)는
// 동측 247m 공원 녹지 사면(실측 건물·전망 시설 없음)이라 OSM 우선(A10 선례). 꿈의숲 아트센터(OSM #261331648) 남측 약 100m,
// 남측 언덕 사면 하단의 평탄부(72.2m) — 북측(−Z) 주차장·아트센터 방향으로 경사 엘리베이터가 내려간다.
// 실측: 총고 49.7m (서울시 미디어허브 2021.05.20), 주차장↔전망대 경사형 엘리베이터 · 전망층 아래층 카페(미디어허브 2019.08.21)만 확인.
// 코어 기울기·캔틸레버 길이·층고·평면 치수·엘리베이터 경사(약 44°)·상층 비틀림 각은 외관 비례 근사치(approxDims).
// Near 빌더는 heroes/dream-forest.js 지연 청크, 스펙·skewBox·Far 실루엣·충돌 풋프린트는 여기 유지(A07 하이페리온 패턴).
export const DREAM_FOREST_SPEC = {
  plinth: { x0: -5.5, x1: 11.0, z0: -5.0, z1: 6.0, top: 0.3, skirt: -3.2 },
  core: { w: 6.4, d: 6.4, y0: 0.3, y1: 44.8, leanZ: -8.5 },          // 북측(−Z, 북한산·도봉산 조망) 사선 기울기 약 10.7°
  deck1: { y0: 33.2, y1: 38.6, w: 14.0, z0: -21.0, z1: 2.0, ry: 0 },    // 하층 카페 (남 5.3m · 북 11.3m 캔틸레버)
  deck2: { y0: 39.2, y1: 44.8, w: 15.0, z0: -27.5, z1: 0.5, ry: 0.16 }, // 상층 전망실 (북측 17.8m 캔틸레버, 북서 북한산 방향 비틈)
  roofTop: 45.6, railTop: 46.8, mastTop: 49.7,
  elev: { x: 11.2, w: 3.4, d: 4.2, z0: -38.0, y0: -0.5, z1: -4.0, y1: 33.2 }, // 경사 엘리베이터 샤프트 (수평 단면 3.4×4.2m)
  lobby: { x: 11.2, w: 6.4, z0: -42.5, z1: -35.0, h: 3.6, skirt: -3.0 },     // 하부 승강장 기단 HDEM 70.03~71.59m
  piers: [-27.0, -23.0, -15.5],
};

// 축정렬 수평 단면(w×d)을 유지한 채 하단 중심(bx,bz)→상단 중심(tx,tz)으로 기울어진 사선 평행육면체 (box()와 동일 감기 순서)
export function skewBox(A, bucket, bx, bz, tx, tz, y0, y1, w, d, hex, bayW = 0, floorH = 0, capTop = true) {
  const g = A.b[bucket], hx = w * 0.5, hz = d * 0.5;
  const P = (cx, cz, y, sx, sz) => [cx + sx * hx, y, cz + sz * hz];
  const p00 = P(bx, bz, y0, -1, -1), p10 = P(bx, bz, y0, 1, -1), p11 = P(bx, bz, y0, 1, 1), p01 = P(bx, bz, y0, -1, 1);
  const q00 = P(tx, tz, y1, -1, -1), q10 = P(tx, tz, y1, 1, -1), q11 = P(tx, tz, y1, 1, 1), q01 = P(tx, tz, y1, -1, 1);
  const L = Math.hypot(tx - bx, y1 - y0, tz - bz);
  const uW = bayW > 0 ? w / (bayW * 4) : w / UV_METRIC, uD = bayW > 0 ? d / (bayW * 4) : d / UV_METRIC;
  const vH = floorH > 0 ? L / (floorH * 4) : L / UV_METRIC;
  const c = s => A.rgb(hex, s);
  g.pushQuad(...p01, ...p11, ...q11, ...q01, ...c(1.0), uW, vH);
  g.pushQuad(...p10, ...p00, ...q00, ...q10, ...c(0.94), uW, vH);
  g.pushQuad(...p00, ...p01, ...q01, ...q00, ...c(0.89), uD, vH);
  g.pushQuad(...p11, ...p10, ...q10, ...q11, ...c(0.92), uD, vH);
  if (capTop) g.pushQuad(...q01, ...q11, ...q10, ...q00, ...c(1.05), w / UV_METRIC, d / UV_METRIC);
}

export function dreamForestElevatorY(el, z) {
  return el.y0 + (el.y1 - el.y0) * (z - el.z0) / (el.z1 - el.z0);
}

// ── A15 국립중앙박물관 (용산구 용산동6가 · 2005 개관 · 동서 ~400m · 높이 ~40m) ──
// 방위 ry=-0.056(OSM 보행로 r35 동관 남·북 경계 정합), 열린마당(lx=-64..+4) 무충돌 보행 통경축,
// 거울못(HDEM cover=3 수면 분지 정합) + 청자정(OSM c_0_9 #24 실측 중심 dx=-84.4, dz=+166.8). 치수 비례는 공개 제원 근사치(approxDims).
export const NMK_SPEC = {
  ry: -0.056, skirt: -3.0,
  east: { x0: 4, x1: 186, z0: -30, z1: 40, h: 40, dir: 1 },
  west: { x0: -196, x1: -64, z0: -26, z1: 36, h: 36, dir: -1 },
  pond: { x0: -124, x1: -28, z0: 112, z1: 174, y: 0.25 },
  pav: { wx: -84.4, wz: 166.8, r: 5.4 },
};

// ── A18 보신각 (종로구 관철동 · 1979 중건 정면 5칸·측면 4칸 중층 팔작지붕 종루) ──
// 위치·방위: OSM c_1_-1 #149 외곽(25.6×20.0m) 중심 37.569787, 126.983679 · 북서향(종로네거리) ry=-2.238.
export const BOSINGAK_SPEC = {
  ry: -2.238, D: 1.4, skirt: -2.4, baseW: 21.6, baseD: 16.4,
  c1x: [-9.2, -5.5, -1.8, 1.8, 5.5, 9.2], c1z: [-6.6, -3.3, 0, 3.3, 6.6],
  c2x: [-7.6, -4.55, -1.5, 1.5, 4.55, 7.6], c2z: [-5.4, -2.7, 0, 2.7, 5.4],
  roof1: { w: 25.4, d: 19.8, h: 2.8 }, roof2: { w: 22.8, d: 17.4, h: 3.9 },
};

// ── A16 전쟁기념관 (용산구 용산동1가 · 1994 개관 · 본관 + 좌우 반원형 회랑 열주 + 평화의 광장 + 6·25 조형탑) ──
// 위치·방위: OSM c_-1_6 #43 외곽(162×229m) 정합 37.53655, 126.97714 · 남향 ry=0.0502 · HDEM 23.0m(조형탑 20.86m).
export const WAR_MEMORIAL_SPEC = { ry: 0.0502, skirt: -5.5, towerY: -2.14 };

// ── A17 창덕궁 돈화문 · 인정전 (종로구 와룡동 · 국보 정문/정전) ──
// 돈화문: OSM c_2_-3 #31 외곽(29.5×15.8m) 중심 37.577858, 126.989937 · ry=0.2469 · HDEM 36.83m (중앙 3칸 보행 통과).
// 인정전: OSM c_2_-3 #49 외곽(33.4×27.0m) 중심 37.579456, 126.991079 · ry=0.1071 · HDEM 45.90m (2단 월대 + 중층 팔작지붕).
export const DONHWAMUN_SPEC = {
  ry: 0.2469, D: 1.45, skirt: -1.8,
  c1x: [-11.0, -6.6, -2.2, 2.2, 6.6, 11.0], c1z: [-4.8, 0, 4.8],
  c2x: [-9.2, -5.52, -1.84, 1.84, 5.52, 9.2], c2z: [-3.6, 3.6],
  roof1: { w: 29.4, d: 15.6, h: 2.8 }, roof2: { w: 25.8, d: 13.4, h: 4.1 },
};
export const INJEONGJEON_SPEC = {
  ry: 0.1071, skirt: -1.6,
  c1x: [-11.5, -6.9, -2.3, 2.3, 6.9, 11.5], c1z: [-8.6, -4.3, 0, 4.3, 8.6],
  c2x: [-9.2, -5.52, -1.84, 1.84, 5.52, 9.2], c2z: [-6.6, -3.3, 0, 3.3, 6.6],
  roof1: { w: 32.6, d: 26.2, h: 3.4 }, roof2: { w: 28.4, d: 22.0, h: 5.5 },
};

// [SENTINEL-08] 히어로 빌더는 랜드마크별 동적 import 청크 — 근접(Near 반경 + 프리페치) 시에만 내려받는다.
// 정적 문자열 경로라 Vite/rolldown이 랜드마크마다 별도 lazy 청크를 만든다.
const BUILDERS = {
  'sungnyemun': () => import('./heroes/hanyang-gates.js').then(m => m.buildSungnyemun),
  'heunginjimun': () => import('./heroes/hanyang-gates.js').then(m => m.buildHeunginjimun),
  'dokripmun': () => import('./heroes/dokripmun.js').then(m => m.buildDokripmun),
  'cgp-gate': () => import('./heroes/cgp-gate.js').then(m => m.buildCgpGate),
  'daehanmun': () => import('./heroes/daehanmun.js').then(m => m.buildDaehanmun),
  'seokjojeon': () => import('./heroes/seokjojeon.js').then(m => m.buildSeokjojeon),
  'myeongdong-cathedral': () => import('./heroes/myeongdong-cathedral.js').then(m => m.buildMyeongdongCathedral),
  'hyperion': () => import('./heroes/hyperion.js').then(m => m.buildHyperion),
  'seoul-forest': () => import('./heroes/seoul-forest.js').then(m => m.buildSeoulForest),
  'peace-gate': () => import('./heroes/peace-gate.js').then(m => m.buildPeaceGate),
  'botanic-greenhouse': () => import('./heroes/botanic-greenhouse.js').then(m => m.buildBotanicGreenhouse),
  'dream-forest-tower': () => import('./heroes/dream-forest.js').then(m => m.buildDreamForestTower),
  'national-museum': () => import('./heroes/national-museum.js').then(m => m.buildNationalMuseum),
  'bosingak': () => import('./heroes/bosingak.js').then(m => m.buildBosingak),
  'war-memorial': () => import('./heroes/war-memorial.js').then(m => m.buildWarMemorial),
  'changdeokgung-donhwamun': () => import('./heroes/changdeokgung.js').then(m => m.buildDonhwamun),
  'changdeokgung': () => import('./heroes/changdeokgung.js').then(m => m.buildInjeongjeon),
  'lotte-tower': () => import('./heroes/lotte-tower.js').then(m => m.buildLotteTower),
  'namsan-tower': () => import('./heroes/namsan-tower.js').then(m => m.buildNamsanTower),
  '63-building': () => import('./heroes/63-building.js').then(m => m.build63Building),
  'ifc-parc1': () => import('./heroes/ifc-parc1.js').then(m => m.buildIfc),
  'parc1': () => import('./heroes/parc1.js').then(m => m.buildParc1),
  'gwanghwamun': () => import('./heroes/gwanghwamun.js').then(m => m.buildGwanghwamun),
  'ddp': () => import('./heroes/ddp.js').then(m => m.buildDdp),
  'seoul-station': () => import('./heroes/seoul-station.js').then(m => m.buildSeoulStation),
  'assembly': () => import('./heroes/assembly.js').then(m => m.buildAssembly),
  'city-hall': () => import('./heroes/city-hall.js').then(m => m.buildCityHall),
  'sac': () => import('./heroes/sac.js').then(m => m.buildSac),
  'coex': () => import('./heroes/coex.js').then(m => m.buildCoex),
  'jamsil-stadium': () => import('./heroes/jamsil-stadium.js').then(m => m.buildJamsilStadium),
  'sebit': () => import('./heroes/sebit.js').then(m => m.buildSebit),
  'worldcup': () => import('./heroes/worldcup.js').then(m => m.buildWorldCup),
  'cheongwadae': () => import('./heroes/cheongwadae.js').then(m => m.buildCheongwadae),
  'gocheok-dome': () => import('./heroes/gocheok-dome.js').then(m => m.buildGocheokDome),
};

// 원거리(2.4km~24km) 서울 스카이라인 전용 1-Draw-Call 경량 실루엣 빌더
function buildFarSilhouette(id, mat) {
  const A = new LandmarkAssembler();
  if (id === 'lotte-tower') {
    A.frustum('glass', 0, 0, 0, 32, 32, 12, 12, 472, 8, 0, 0xdcebf7);
    A.frustum('glass', 0, 472, 0, 12, 12, 2.5, 2.5, 83, 8, 0, 0xe8f4ff);
  } else if (id === 'namsan-tower') {
    A.frustum('glass', 0, 0, 0, 6.2, 6.2, 5.2, 5.2, 138, 10, 0, 0xe4e0d8);
    A.frustum('glass', 0, 138, 0, 19.5, 19.5, 18.0, 18.0, 32, 12, 0, 0x628eb8);
    A.frustum('glass', 0, 170, 0, 2.8, 2.8, 0.5, 0.5, 67, 6, 0, 0xdce4ec);
  } else if (id === '63-building') {
    A.frustum('glass', 0, 0, 0, 28, 15, 19, 10, 249, 4, -0.38 + Math.PI * 0.25, 0xf2c95d);
  } else if (id === 'ifc-parc1') {
    A.frustum('glass', -5, 0, 86, 26, 26, 22, 22, 284, 4, 0.55, 0x9ab8d4);
    A.frustum('glass', 49, 0, -56, 24, 24, 21, 21, 185, 4, 0.22, 0xb8cee4);
    A.frustum('glass', 102, 0, 12, 25, 21, 21, 17, 199, 6, 0.22, 0xd8d6ce);
  } else if (id === 'parc1') {
    A.box('glass', -28, 0, 24, 34, 333, 34, -0.35, 0xc2d8ee);
    A.box('glass', 34, 0, -22, 30, 256, 30, -0.35, 0xc81e1e);
  } else if (id === 'hyperion') {
    for (const [cx, cz, w, d, h, dy, ry] of HYPERION_TOWERS) A.box('glass', cx, dy - 5, cz, w, h + 5, d, ry, 0x9db2c6);
  } else if (id === 'coex') {
    A.frustum('glass', 72, 0, 84, 28, 28, 13, 13, 228, 8, 0.32, 0x8eaac4);
  } else if (id === 'jamsil-stadium') {
    A.ringShell('glass', 0, 12, 0, 74, 96, 92, 118, 28, 20, 0.84, 0, 0xf2efe8);
  } else if (id === 'gocheok-dome') {
    const o = GOCHEOK_SPEC;
    const R = LandmarkAssembler.orientPoly(GOCHEOK_DOME_OUTLINE, o.wallK);
    A.polyPrism('glass', R, o.skirt, o.eaveY - o.skirt, 0xc6ccd3, false);
    A.polyDome('glass', R, o.eaveY, o.top - o.eaveY, o.apex[0], o.apex[1], 5, 0xc3cbd4, 0xeef2f6, o.expo);
  } else if (id === 'dream-forest-tower') {
    // A06: 사선 코어 + 2단 캔틸레버 매스 + 경사 엘리베이터 샤프트만 (1 call)
    const o = DREAM_FOREST_SPEC, co = o.core, el = o.elev, dk = o.deck2;
    skewBox(A, 'glass', 0, 0, 0, co.leanZ, co.y0, co.y1, co.w, co.d, 0xc9c6bf);
    for (const d of [o.deck1, dk]) {
      A.box('glass', 0, d.y0 - 0.8, (d.z0 + d.z1) * 0.5, d.w, d.y1 - d.y0 + 0.8, d.z1 - d.z0, d.ry, 0xb7cfdf, 0, 0, true);
    }
    skewBox(A, 'glass', el.x, el.z0, el.x, el.z1, el.y0, el.y1, el.w, el.d, 0xc3d8e6);
    A.box('glass', 0, dk.y1, (dk.z0 + dk.z1) * 0.5, dk.w, o.roofTop - dk.y1, dk.z1 - dk.z0, dk.ry, 0xe4e7ea);
    A.frustum('glass', 0, o.roofTop, co.leanZ, 0.3, 0.3, 0.1, 0.1, o.mastTop - o.roofTop, 4, 0, 0xd8dde2);
  } else if (id === 'national-museum') {
    const o = NMK_SPEC, { box } = localFrame(A, o.ry);
    for (const w of [o.east, o.west]) box('glass', (w.x0 + w.x1) * 0.5, o.skirt, (w.z0 + w.z1) * 0.5, w.x1 - w.x0, w.h - o.skirt, w.z1 - w.z0, 0xd4cec2);
    box('glass', -30, 30.0, 6, 76, 5.2, 62, 0xdcd6ca);
  } else if (id === 'worldcup') {
    A.ringShell('glass', 0, 8, 0, 52, 110, 54, 114, 30, 8, 0.90, Math.PI / 8, 0xf8fafc);
  } else {
    return null;
  }
  const geo = A.b.glass.toGeometry();
  if (!geo) return null;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

// ── 동적 충돌 폴리곤 생성 (광화문 3홍예문 보행 통과 포함) ────────────────
function makeRectFootprint(cx, cz, hw, hd, top) {
  const pts = new Float32Array([
    cx - hw, cz - hd,
    cx + hw, cz - hd,
    cx + hw, cz + hd,
    cx - hw, cz + hd,
  ]);
  return { pts, x0: cx - hw, z0: cz - hd, x1: cx + hw, z1: cz + hd, top, _landmark: true };
}

// 로컬 직사각형(lx0..lx1, lz0..lz1)을 ry 회전 후 세계 AABB 충돌 박스로 변환 (ry = k·π/2이면 정확)
function rotRectFootprint(x, z, lx0, lx1, lz0, lz1, ry, top) {
  const cs = Math.cos(ry), sn = Math.sin(ry);
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const [lx, lz] of [[lx0, lz0], [lx1, lz0], [lx1, lz1], [lx0, lz1]]) {
    const wx = lx * cs + lz * sn, wz = -lx * sn + lz * cs;
    if (wx < x0) x0 = wx; if (wx > x1) x1 = wx;
    if (wz < z0) z0 = wz; if (wz > z1) z1 = wz;
  }
  return makeRectFootprint(x + (x0 + x1) * 0.5, z + (z0 + z1) * 0.5, (x1 - x0) * 0.5, (z1 - z0) * 0.5, top);
}

// 임의 ry 회전 사각형 → 정확한 폴리곤 pts + 세계 AABB (A02 독립문 39.6° 사선 배치용)
function rotPolyFootprint(x, z, lx0, lx1, lz0, lz1, ry, top) {
  const cs = Math.cos(ry), sn = Math.sin(ry);
  const pts = new Float32Array(8);
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  [[lx0, lz0], [lx1, lz0], [lx1, lz1], [lx0, lz1]].forEach(([lx, lz], j) => {
    const wx = pts[j * 2] = x + lx * cs + lz * sn;
    const wz = pts[j * 2 + 1] = z - lx * sn + lz * cs;
    if (wx < x0) x0 = wx; if (wx > x1) x1 = wx;
    if (wz < z0) z0 = wz; if (wz > z1) z1 = wz;
  });
  return { pts, x0, x1, z0, z1, top, _landmark: true };
}

// 임의 ry 회전 로컬 다각형 [[lx,lz],...] → 세계 폴리곤 pts + AABB (A04 세계평화의문 오목 날개 끝 본체)
function localPolyFootprint(x, z, local, ry, top) {
  const cs = Math.cos(ry), sn = Math.sin(ry);
  const pts = new Float32Array(local.length * 2);
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  local.forEach(([lx, lz], j) => {
    const wx = pts[j * 2] = x + lx * cs + lz * sn;
    const wz = pts[j * 2 + 1] = z - lx * sn + lz * cs;
    if (wx < x0) x0 = wx; if (wx > x1) x1 = wx;
    if (wz < z0) z0 = wz; if (wz > z1) z1 = wz;
  });
  return { pts, x0, x1, z0, z1, top, _landmark: true };
}

// A01 숭례문·흥인지문: 홍예문 통로(-passW/2..+passW/2)를 비우고 좌우 육축·성곽 날개·옹성 호만 충돌 처리
function buildHanyangGateFootprints(x, z, gy, o) {
  const ry = o.ry, hw = o.baseW * 0.5, hd = o.baseD * 0.5, hp = o.passW * 0.5;
  const top = gy + o.baseTop;
  const out = [
    rotRectFootprint(x, z, -hw, -hp, -hd, hd, ry, gy + o.roof2.y + o.roof2.h),
    rotRectFootprint(x, z, hp, hw, -hd, hd, ry, gy + o.roof2.y + o.roof2.h),
  ];
  for (const wg of o.wings) {
    const a = wg.dir * (hw - 0.2), b = wg.dir * (hw + wg.len - 0.2);
    out.push(rotRectFootprint(x, z, Math.min(a, b), Math.max(a, b), -3.8, 2.2, ry, top - 0.4));
  }
  if (o.ongseong) {
    const og = o.ongseong;
    const cs = Math.cos(ry), sn = Math.sin(ry);
    for (let i = 0; i < og.segs; i++) {
      const a = og.a0 + (og.a1 - og.a0) * (i / og.segs);
      const b = og.a0 + (og.a1 - og.a0) * ((i + 1) / og.segs);
      const pts = new Float32Array(8);
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (const [j, angle, radius] of [
        [0, a, og.r], [1, b, og.r], [2, b, og.r - 0.25 - og.thick], [3, a, og.r - 0.25 - og.thick],
      ]) {
        const lx = Math.cos(angle) * radius, lz = hd + Math.sin(angle) * radius;
        const wx = pts[j * 2] = x + lx * cs + lz * sn;
        const wz = pts[j * 2 + 1] = z - lx * sn + lz * cs;
        x0 = Math.min(x0, wx); x1 = Math.max(x1, wx);
        z0 = Math.min(z0, wz); z1 = Math.max(z1, wz);
      }
      out.push({ pts, x0, x1, z0, z1, top: gy + og.h + 0.75, _landmark: true });
    }
  }
  return out;
}

function buildLandmarkFootprints(lm, gy) {
  const { id, x, z, h } = lm;
  if (HANYANG_GATE_SPECS[id]) return buildHanyangGateFootprints(x, z, gy, HANYANG_GATE_SPECS[id]);
  if (id === 'dokripmun') {
    // A02: 홍예문 통로(-passW/2..+passW/2)를 비우고 좌우 육축 + 영은문 주초만 충돌 처리
    // ry=0.691(비직교)이므로 AABB가 아닌 회전 사각 폴리곤(pts)으로 통로를 정확히 개방
    const o = DOKRIPMUN_SPEC, hw = o.W * 0.5 + 0.2, hd = o.D * 0.5 + 0.2, hp = o.passW * 0.5;
    const out = [
      rotPolyFootprint(x, z, -hw, -hp, -hd, hd, o.ry, gy + h),
      rotPolyFootprint(x, z, hp, hw, -hd, hd, o.ry, gy + h),
    ];
    const pr = o.pillarR + 0.25;
    for (const p of o.pillars) out.push(rotPolyFootprint(x, z, p.lx - pr, p.lx + pr, p.lz - pr, p.lz + pr, o.ry, gy + o.pillarH + 0.15));
    return out;
  }
  if (id === 'peace-gate') {
    // A04: 중앙 통로(|lx| < passHW − 0.35)와 양면 진입 홈을 비우고 오목 끝단 본체 2동 + 성화대 기단만 충돌 처리
    const o = PEACE_GATE_SPEC, f = o.flame;
    return [
      localPolyFootprint(x, z, peaceGateBlockPts(-1, -0.35), o.ry, gy + o.bodyTop + 0.65),
      localPolyFootprint(x, z, peaceGateBlockPts(1, -0.35), o.ry, gy + o.bodyTop + 0.65),
      rotPolyFootprint(x, z, -3.1, 3.1, f.lz - 3.1, f.lz + 3.1, o.ry, gy + f.y0 + 7.5),
    ];
  }
  if (id === 'national-museum') {
    // A15: 중앙 열린마당(lx=-64..+4) 통경축을 완전 개방해 보행 통과 허용 · 동관/서관 본체 및 청자정 기단만 충돌 처리
    const o = NMK_SPEC, p = o.pav;
    return [
      rotPolyFootprint(x, z, o.east.x0, o.east.x1, o.east.z0, o.east.z1, o.ry, gy + o.east.h),
      rotPolyFootprint(x, z, o.west.x0, o.west.x1, o.west.z0, o.west.z1, o.ry, gy + o.west.h),
      makeRectFootprint(x + p.wx, z + p.wz, p.r, p.r, gy + 9.8),
    ];
  }
  if (id === 'bosingak') {
    // A18: 화강석 기단 회전 폴리곤 충돌 (전면 계단 앞 광장은 보행 개방)
    const o = BOSINGAK_SPEC, hw = o.baseW * 0.5 + 0.25, hd = o.baseD * 0.5 + 0.25;
    return [rotPolyFootprint(x, z, -hw, hw, -hd, hd, o.ry, gy + h)];
  }
  if (id === 'war-memorial') {
    // A16: 평화의 광장을 완전 보행 개방하고 본관·북측 별관·좌우 회랑 날개·6·25 조형탑 기단만 충돌 처리
    const o = WAR_MEMORIAL_SPEC;
    return [
      rotPolyFootprint(x, z, -76, 76, -90, 2, o.ry, gy + h),
      rotPolyFootprint(x, z, -18, 18, -123, -90, o.ry, gy + 24),
      rotPolyFootprint(x, z, -73, -62, -2, 101, o.ry, gy + 12),
      rotPolyFootprint(x, z, 62, 73, -2, 101, o.ry, gy + 12),
      rotPolyFootprint(x, z, -7.5, 7.5, 76.5, 91.5, o.ry, gy + 19),
    ];
  }
  if (id === 'changdeokgung-donhwamun') {
    // A17-1: 돈화문 중앙 3칸 통로(lx=-6.4..+6.4) 보행 통과 개방 · 좌우 외곽 기단 및 내부 원기둥만 분할 충돌
    const o = DONHWAMUN_SPEC;
    const out = [
      rotPolyFootprint(x, z, -12.8, -6.4, -6.2, 6.2, o.ry, gy + h),
      rotPolyFootprint(x, z, 6.4, 12.8, -6.2, 6.2, o.ry, gy + h),
    ];
    for (const lx of [-2.2, 2.2]) for (const lz of o.c1z) out.push(rotPolyFootprint(x, z, lx - 0.36, lx + 0.36, lz - 0.36, lz + 0.36, o.ry, gy + 5.2));
    return out;
  }
  if (id === 'changdeokgung') {
    // A17-2: 인정전 2단 월대 회전 폴리곤 충돌 (남측 조정·품계석 어도는 보행 개방)
    const o = INJEONGJEON_SPEC;
    return [rotPolyFootprint(x, z, -17.0, 17.0, -14.0, 14.0, o.ry, gy + h)];
  }
  if (id === 'daehanmun') {
    // A09: 3칸 판문 통로를 열어 두고 원기둥 12본만 충돌 처리 (기단·계단은 보행)
    const o = DAEHANMUN_SPEC, out = [];
    for (const lx of o.colX) for (const lz of o.colZ) out.push(rotPolyFootprint(x, z, lx - 0.38, lx + 0.38, lz - 0.38, lz + 0.38, o.ry, gy + o.D + o.colH));
    return out;
  }
  if (id === 'myeongdong-cathedral') {
    const o = MYEONGDONG_SPEC, r = ([x0, x1, z0, z1], h) => rotPolyFootprint(x, z, x0 - 0.5, x1 + 0.5, z0 - 0.5, z1 + 0.5, o.ry, gy + h);
    return [r(o.nave, 23), r(o.tran, 23), r(o.choir, 23), r(o.tower, 47)];
  }
  if (id === 'seokjojeon') {
    // A09: 석조전 본체(베란다 열주선 포함)·측면/정면 포티코·서관(OSM 기반 41점 다각형)·서단 통로 (정면 계단·분수 정원은 보행)
    const o = SEOKJOJEON_SPEC, t = gy + 17.5, r = ([x0, x1, z0, z1], top) => rotPolyFootprint(x, z, x0, x1, z0, z1, o.ry, top);
    return [r(o.ver, t), r(o.porS, t), r(o.porW, t), r(o.porE, t), r(o.corr, gy + 4.5), localPolyFootprint(x, z, o.mus, o.ry, gy + o.musTop)];
  }
  if (id === 'cgp-gate') {
    // A10: 중앙 아치 통로(받침대 사이 ±10.6m)를 비우고 아치 받침대·매표 키오스크·양단 화단만 회전 폴리곤 충돌 처리
    const o = CGP_GATE_SPEC, pd = o.pedestal, kk = o.kiosk, pl = o.planter, out = [];
    for (const s of [-1, 1]) {
      const fx = s * o.footX, kx = s * kk.x;
      out.push(rotPolyFootprint(x, z, fx - pd.w / 2, fx + pd.w / 2, -pd.d / 2, pd.d / 2, o.ry, gy + pd.top + 0.22));
      out.push(rotPolyFootprint(x, z, kx - kk.w / 2 - 0.1, kx + kk.w / 2 + 0.1, kk.z - kk.d / 2 - 0.1, kk.z + kk.d / 2 + 0.1, o.ry, gy + kk.h + 0.6));
      out.push(rotPolyFootprint(x, z, Math.min(s * pl.x0, s * pl.x1), Math.max(s * pl.x0, s * pl.x1), -pl.d / 2, pl.d / 2, o.ry, gy + pl.h + 0.6));
    }
    return out;
  }
  if (id === 'dream-forest-tower') {
    // A06: 사선 코어 기단부 로비 · 경사 엘리베이터 하부 승강장 · 교각 3기만 충돌 (기단 광장 0.3m 단차는 보행)
    const o = DREAM_FOREST_SPEC, co = o.core, el = o.elev, lb = o.lobby;
    const out = [
      makeRectFootprint(x, z, co.w * 0.5 + 0.8, co.d * 0.5, gy + co.y1),
      makeRectFootprint(x + lb.x, z + (lb.z0 + lb.z1) * 0.5, lb.w * 0.5, (lb.z1 - lb.z0) * 0.5, gy + el.y0 + lb.h + 0.35),
    ];
    for (const pz of o.piers) out.push(makeRectFootprint(x + el.x, z + pz, 0.45, 0.45, gy + dreamForestElevatorY(el, pz) - 1.1));
    return out;
  }
  // A10: 서울숲 보행교·호안은 보행 데크/지형 추종이라 충돌 없음 (기본 28m 박스 차단 방지)
  if (id === 'seoul-forest') return [];
  if (id === 'botanic-greenhouse') {
    // A05: 원형 기단(R0 + 1.4m) 48각 폴리곤 충돌 — 외곽 광장·호수원 보행로는 그대로 개방
    const o = BOTANIC_SPEC, r = o.R0 + 1.4, pts = new Float32Array(o.segs * 2);
    for (let i = 0; i < o.segs; i++) {
      const a = (i / o.segs) * Math.PI * 2;
      pts[i * 2] = x + Math.cos(a) * r;
      pts[i * 2 + 1] = z + Math.sin(a) * r;
    }
    return [{ pts, x0: x - r, x1: x + r, z0: z - r, z1: z + r, top: gy + o.rimY, _landmark: true }];
  }
  if (id === 'gocheok-dome') {
    // A03: OSM 외곽 34점 폴리곤(기단 k=1.03) 그대로 충돌 처리 (타원 AABB 대비 외곽 광장 보행 공간 보존)
    const R = LandmarkAssembler.orientPoly(GOCHEOK_DOME_OUTLINE, GOCHEOK_DOME_PLINTH_SCALE);
    const pts = new Float32Array(R.length * 2);
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
    R.forEach(([lx, lz], j) => {
      const wx = pts[j * 2] = x + lx, wz = pts[j * 2 + 1] = z + lz;
      if (wx < x0) x0 = wx; if (wx > x1) x1 = wx;
      if (wz < z0) z0 = wz; if (wz > z1) z1 = wz;
    });
    return [{ pts, x0, x1, z0, z1, top: gy + h, _landmark: true }];
  }
  if (id === 'gwanghwamun') {
    // 3개 홍예문 통로(-9.8..-5.8, -2.8..+2.8, +5.8..+9.8)를 비워 플레이어 보행 통과 허용
    return [
      makeRectFootprint(x - 16.9, z, 7.1, 5.8, gy + h),
      makeRectFootprint(x - 4.3, z, 1.5, 5.8, gy + h),
      makeRectFootprint(x + 4.3, z, 1.5, 5.8, gy + h),
      makeRectFootprint(x + 16.9, z, 7.1, 5.8, gy + h),
    ];
  }
  if (id === 'ifc-parc1') {
    return [
      makeRectFootprint(x - 5, z + 86, 24, 24, gy + 284),
      makeRectFootprint(x + 11, z - 32, 22, 22, gy + 176),
      makeRectFootprint(x + 49, z - 56, 22, 22, gy + 185),
      makeRectFootprint(x + 102, z + 12, 22, 20, gy + 199),
    ];
  }
  if (id === 'hyperion') return HYPERION_TOWERS.map(([cx, cz, w, d, h, dy, ry]) => rotRectFootprint(x + cx, z + cz, -w / 2 - 2.5, w / 2 + 2.5, -d / 2 - 2.5, d / 2 + 2.5, ry, gy + dy + h));
  if (id === 'parc1') {
    return [
      makeRectFootprint(x - 28, z + 24, 18, 18, gy + 333),
      makeRectFootprint(x + 34, z - 22, 16, 16, gy + 256),
    ];
  }
  if (id === 'coex') {
    return [
      makeRectFootprint(x - 18, z - 20, 44, 34, gy + 28),
      makeRectFootprint(x + 72, z + 84, 22, 22, gy + 228),
    ];
  }
  if (id === 'sebit') {
    return [
      makeRectFootprint(x - 34, z + 28, 22, 22, gy + 24),
      makeRectFootprint(x + 42, z - 22, 18, 18, gy + 19),
      makeRectFootprint(x - 36, z - 34, 14, 14, gy + 15),
    ];
  }
  const radMap = {
    'lotte-tower': [36, 36],
    'namsan-tower': [25, 25],
    '63-building': [26, 17],
    'ddp': [50, 28],
    'seoul-station': [52, 26],
    'assembly': [46, 36],
    'city-hall': [38, 34],
    'sac': [36, 36],
    'jamsil-stadium': [98, 84],
    'worldcup': [98, 88],
    'cheongwadae': [38, 15],
  };
  const [hw, hd] = radMap[id] || [28, 28];
  return [makeRectFootprint(x, z, hw, hd, gy + h)];
}

export function createLandmarkManager({
  scene,
  origin = SEOUL_ORIGIN,
  heightAt,
  hasTerrainAt = null,
  coll = null,
  zeroHitch = null,
  pbrSource = null,
  onToast = null,
} = {}) {
  const curOrigin = origin || SEOUL_ORIGIN;
  const toX = lon => (lon - curOrigin.lon) * curOrigin.kx;
  const toZ = lat => -(lat - curOrigin.lat) * curOrigin.kz;

  const glassTex = createGlassFacadeTextures();
  const mats = createSharedMaterials(glassTex);
  // Restore the authored LED and floodlight colors in the existing shared glow pass.
  const nightGlowTint = { value: 0 };
  mats.glow.onBeforeCompile = shader => {
    shader.uniforms.uNightGlowTint = nightGlowTint;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNightGlowTint;')
      .replace('#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= mix(vec3(1.0), diffuseColor.rgb, uNightGlowTint);');
  };
  const farMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.25 });
  const allMats = [...Object.values(mats), farMat];

  // Poly Haven CC0 PBR 노멀/거칠기 아틀라스 공유 바인딩 (추가 VRAM 0 · 추가 Draw Call 0 · 무누수 분리)
  const borrowedBindings = new Set();
  const bindSharedPbr = (mat, slot, tex) => {
    if (!tex) return;
    mat[slot] = tex;
    mat.needsUpdate = true;
    const detach = () => {
      tex.removeEventListener('dispose', detach);
      borrowedBindings.delete(detach);
      if (mat[slot] === tex) {
        mat[slot] = null;
        mat.needsUpdate = true;
      }
    };
    borrowedBindings.add(detach);
    tex.addEventListener('dispose', detach);
  };
  const srcMats = pbrSource?.mats;
  if (srcMats) {
    bindSharedPbr(mats.stone, 'normalMap', srcMats.wall?.normalMap);
    bindSharedPbr(mats.stone, 'roughnessMap', srcMats.wall?.roughnessMap);
    bindSharedPbr(mats.heritage, 'normalMap', srcMats.shop?.normalMap);
    bindSharedPbr(mats.heritage, 'roughnessMap', srcMats.shop?.roughnessMap);
    bindSharedPbr(mats.accent, 'normalMap', srcMats.wall?.normalMap);
    bindSharedPbr(mats.accent, 'roughnessMap', srcMats.wall?.roughnessMap);
    bindSharedPbr(mats.glass, 'normalMap', srcMats.glass?.normalMap);
    bindSharedPbr(mats.glass, 'roughnessMap', srcMats.glass?.roughnessMap);
    bindSharedPbr(mats.metal, 'normalMap', srcMats.glass?.normalMap);
    bindSharedPbr(mats.metal, 'roughnessMap', srcMats.glass?.roughnessMap);
  }

  const root = new THREE.Group();
  root.name = 'seoul-hero-landmarks';
  scene.add(root);

  // 같은 지오메트리 버킷을 쓰고, 청기와와 역광 누각에만 별도 채움색을 적용한다.
  const blueRoofMaterial = mats.heritage.clone();
  blueRoofMaterial.emissive.setHex(0x193d78);
  const gateTimberMaterial = mats.heritage.clone();
  for (const mat of [blueRoofMaterial, gateTimberMaterial]) {
    for (const slot of ['normalMap', 'roughnessMap']) bindSharedPbr(mat, slot, mat[slot]);
  }
  gateTimberMaterial.emissive.setHex(0xffffff);
  gateTimberMaterial.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n  totalEmissiveRadiance *= vColor.rgb;');
  };
  allMats.push(blueRoofMaterial, gateTimberMaterial);
  const heritageById = {
    cheongwadae: blueRoofMaterial,
    gwanghwamun: gateTimberMaterial,
    'myeongdong-cathedral': gateTimberMaterial,
  };

  // Zero-GC 프러스텀 컬링 스크래치
  const _projMat = new THREE.Matrix4();
  const _frustum = new THREE.Frustum();
  const _sphere = new THREE.Sphere();

  const entries = [];
  const footprints = [];

  for (const meta of SEOUL_TOP15_META) {
    const builder = BUILDERS[meta.id];
    if (!builder) continue;
    const x = toX(meta.lon);
    const z = toZ(meta.lat);
    const demY = LANDMARK_DEM_Y[meta.id] ?? 24;

    // Near 메시는 근접 시 loadNear()가 채운다 (그룹·좌표·충돌 풋프린트는 즉시 확정)
    const nearGroup = new THREE.Group();
    nearGroup.name = `lm-near-${meta.id}`;
    nearGroup.position.set(x, demY, z);
    nearGroup.visible = false;
    root.add(nearGroup);

    const farMesh = meta.far ? buildFarSilhouette(meta.id, farMat) : null;
    if (farMesh) {
      farMesh.name = `lm-far-${meta.id}`;
      farMesh.position.set(x, demY, z);
      farMesh.visible = false;
      root.add(farMesh);
    }

    const entry = {
      ...meta,
      x,
      z,
      demY,
      y: demY,
      demSynced: !!meta.water,
      nearRadius: meta.near ?? 2300,
      farRadius: 24000,
      boundR: Math.max(meta.r, meta.h * 0.55) + 30,
      nearGroup,
      farMesh,
      heritageMaterial: heritageById[meta.id] ?? mats.heritage,
      loader: builder,
      nearLoaded: false,
      nearFetched: false, // 한 번이라도 빌더를 받아 조립했는지 (LRU 해제 후에도 유지 — 지연 로딩 검증용)
      nearPromise: null,
      nearGen: 0,         // 해제 세대: 해제 전 시작된 지연 조립 결과가 늦게 도착해도 다시 붙지 않게 한다
      evictions: 0,
    };
    entries.push(entry);

    entry.footprints = buildLandmarkFootprints(entry, demY);
    footprints.push(...entry.footprints);
  }

  if (coll && footprints.length) {
    coll.addExtra(footprints);
  }

  // 부팅/지연 로드 시 반투명 Cutaway 셰이더 변형 사전 예열 (런타임 토글 히치 0)
  if (zeroHitch?.prewarmShaders) {
    zeroHitch.prewarmShaders(allMats, [glassTex.map, glassTex.emissiveMap], allMats);
  }

  // [SENTINEL-08] 히어로 빌더 지연 로드: 청크 도착 → 기존과 동일한 조립·머티리얼·그림자 규칙으로 nearGroup을 채운다.
  let disposed = false;
  const NEAR_PREFETCH = 700; // Near 반경 진입 전 미리 받아 팝인 없이 전환
  // [A14] LRU 메모리 해제: 프리페치 반경 + 히스테리시스 밖으로 벗어난 히어로 Near 지오메트리는 VRAM/힙에서 회수한다.
  // (빌더 JS 모듈은 브라우저 모듈 캐시에 남으므로 재접근 시 네트워크 없이 즉시 재조립, 머티리얼은 공유라 해제하지 않음)
  const NEAR_EVICT_MARGIN = 1500;
  function clearNear(e) {
    for (const child of e.nearGroup.children) child.geometry.dispose();
    e.nearGroup.clear();
    e.nearGroup.visible = false;
    e.nearLoaded = false;
    e.nearPromise = null;
    e.nearGen++;
  }
  function loadNear(e) {
    if (!e.nearPromise) {
      const gen = e.nearGen;
      e.nearPromise = e.loader().then(builder => {
        if (disposed || gen !== e.nearGen) return e;
        const asm = new LandmarkAssembler();
        builder(asm);
        const built = asm.buildGroup({ ...mats, heritage: e.heritageMaterial }, e.nearGroup.name, true);
        for (const mesh of [...built.children]) e.nearGroup.add(mesh);
        if (e.id === 'peace-gate') {
          for (const mesh of e.nearGroup.children) mesh.castShadow = mesh.material === mats.stone;
        }
        if (e.id === 'botanic-greenhouse' || e.id === 'dream-forest-tower') {
          for (const mesh of e.nearGroup.children) mesh.castShadow = mesh.material === mats.accent;
        }
        e.nearLoaded = true;
        e.nearFetched = true;
        return e;
      }).catch(err => {
        if (disposed || gen !== e.nearGen) return e;
        e.nearPromise = null; // 네트워크 실패 시 다음 접근에서 재시도
        console.warn('[landmarks] near builder load failed', e.id, err);
        return e;
      });
    }
    return e.nearPromise;
  }
  // 촬영·텔레포트용: pos 기준 프리페치 반경 안 히어로 메시가 모두 준비될 때까지 대기
  function ensureNear(pos) {
    if (disposed || !pos) return Promise.resolve([]);
    const jobs = [];
    for (const e of entries) {
      if (Math.hypot(e.x - pos.x, e.z - pos.z) < e.nearRadius + NEAR_PREFETCH) jobs.push(loadNear(e));
    }
    return Promise.all(jobs);
  }

  let cutaway = false;
  let lastTodId = 'noon';

  function setTod(preset) {
    if (!preset) return;
    lastTodId = preset.id || 'noon';
    nightGlowTint.value = lastTodId === 'night' ? 1 : 0;
    mats.glass.emissiveIntensity = (preset.glassGlow ?? 0.06) * 1.15;
    mats.stone.emissiveIntensity = lastTodId === 'night' ? 0.14 : lastTodId === 'sunset' ? 0.04 : 0.0;
    mats.metal.emissiveIntensity = lastTodId === 'night' ? 0.09 : lastTodId === 'sunset' ? 0.03 : 0.0;
    mats.heritage.emissiveIntensity = lastTodId === 'night' ? 0.24 : lastTodId === 'sunset' ? 0.12 : 0.0;
    blueRoofMaterial.emissiveIntensity = lastTodId === 'night' ? 0.32 : lastTodId === 'sunset' ? 0.14 : 0;
    gateTimberMaterial.emissiveIntensity = lastTodId === 'night' ? 0.42 : 0.32;
    mats.glow.emissiveIntensity = lastTodId === 'night' ? 1.85 : lastTodId === 'sunset' ? 1.15 : lastTodId === 'morning' ? 0.35 : 0.18;
  }

  function setCutaway(on) {
    const next = !!on;
    if (cutaway === next) return cutaway;
    cutaway = next;
    for (const m of allMats) {
      if (m.transparent !== cutaway) {
        m.transparent = cutaway;
        m.needsUpdate = true;
      }
      m.opacity = cutaway ? 0.34 : 1.0;
      m.depthWrite = !cutaway;
    }
    return cutaway;
  }

  function update(pos, camera = null, elapsed = 0) {
    if (disposed || !pos) return;
    let frustum = null;
    if (camera?.isCamera) {
      if (zeroHitch) {
        frustum = zeroHitch.updateFrustum(camera);
      } else {
        camera.updateMatrixWorld();
        _projMat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
        frustum = _frustum.setFromProjectionMatrix(_projMat);
      }
    }

    const px = pos.x, pz = pos.z;
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const dx = e.x - px, dz = e.z - pz;
      const distanceSquared = dx * dx + dz * dz;
      const isNear = distanceSquared < e.nearRadius * e.nearRadius;

      if (isNear && !e.water && !e.demSynced && heightAt) {
        if (!hasTerrainAt || hasTerrainAt(e.x, e.z)) {
          const liveY = heightAt(e.x, e.z);
          const deltaY = liveY - e.y;
          for (const fp of e.footprints) fp.top += deltaY;
          e.y = liveY;
          e.nearGroup.position.y = liveY;
          if (e.farMesh) e.farMesh.position.y = liveY;
          e.demSynced = true;
        }
      }
      if (e.water && isNear) {
        e.nearGroup.position.y = e.demY + Math.sin(elapsed * 1.3) * 0.06;
      }

      const pre = e.nearRadius + NEAR_PREFETCH;
      const evictR = pre + NEAR_EVICT_MARGIN;
      if (e.nearPromise && distanceSquared > evictR * evictR) {
        if (e.nearLoaded) e.evictions++;
        clearNear(e);
      } else if (!e.nearLoaded && distanceSquared < pre * pre) {
        loadNear(e);
      }
      // 히어로 청크 도착 전에는 원거리 실루엣을 유지해 빈 화면(팝 홀)을 막는다
      const showNear = isNear && e.nearLoaded;
      let inView = true;
      const isFar = !showNear && e.farMesh && distanceSquared < e.farRadius * e.farRadius;
      if (frustum && (showNear || isFar)) {
        _sphere.center.set(e.x, e.y + e.h * 0.5, e.z);
        _sphere.radius = e.boundR;
        inView = frustum.intersectsSphere(_sphere);
      }

      e.nearGroup.visible = showNear && inView;
      if (e.farMesh) {
        e.farMesh.visible = isFar && inView;
      }
    }
  }

  function stats() {
    let nearVis = 0, farVis = 0, nearResident = 0, evictions = 0;
    for (let i = 0; i < entries.length; i++) {
      if (entries[i].nearGroup.visible) nearVis++;
      if (entries[i].farMesh?.visible) farVis++;
      if (entries[i].nearGroup.children.length) nearResident++;
      evictions += entries[i].evictions;
    }
    return { total: entries.length, nearVis, farVis, nearResident, evictions, cutaway, tod: lastTodId };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    scene.remove(root);
    for (const e of entries) {
      clearNear(e);
      if (e.farMesh) e.farMesh.geometry?.dispose?.();
    }
    root.clear();
    // 공유 차용한 streamer PBR 텍스처는 소유권이 streamer에 있으므로 슬롯만 분리(dispose 금지)
    for (const detach of borrowedBindings) detach();
    glassTex.map?.dispose?.();
    glassTex.emissiveMap?.dispose?.();
    for (const m of allMats) m.dispose();
    if (coll?.extra) {
      for (const fp of footprints) {
        const index = coll.extra.indexOf(fp);
        if (index !== -1) coll.extra.splice(index, 1);
      }
    }
  }

  return {
    root,
    entries,
    mats,
    setTod,
    setCutaway,
    update,
    stats,
    dispose,
    ensureNear,
    get(id) { return entries.find(e => e.id === id) || null; },
  };
}
