// 실제 상가정보 + 서울시 옥외광고물 조례 기반 3D 입체 채널 간판 렌더러
// - Zero-Asset-Waste: 단일 청크 RGBA 아틀라스 + GPU 16-step Steep-Parallax 3D 입체 문자 돌출(추가 GLB/텍스처/DC/정점 0)
// - 3종 한국 실제 간판 스타일: 'bar'(프레임리스 가로 찬넬 바 + 실제 외벽 투과), 'panel'(갈바 패널 면발광 입체 문자), 'halo'(후광 채널 간판)
// - Zero-Float: 1층 shop 외벽 또는 건물(blds) 외벽에 100% 밀착 (back -0.02m, front +0.16m, 20정점/30인덱스)
// - 공용 재사용 API: createChannelSign(spec) 으로 어디든 1회 호출로 입체 채널 간판 부착 가능
import * as THREE from './three-ns.js';
import { getSignAtlas, getSignMaterial, setBaseFace } from './sign-glyphs.js';
import { byCell, cellOf, pack, record } from './sign-view.js';
import { DataUtils, InterleavedBuffer, InterleavedBufferAttribute } from 'three';
import { fixedShopBands, shopBand, shopEntry } from '../public/lib/shop-entries.js';
import { dropCpu } from './zero-hitch.js';

const { min: Mmin, max: Mmax, floor: Mfl, round: Mrd, abs: Mabs } = Math, Mhy = (a, b) => Math.sqrt(a * a + b * b); // Math.hypot는 V8에서 느려 간판 배치 핫 루프에 맞지 않음

// 서울시 옥외광고물 가이드라인 저채도,고대비 갈바 패널 팔레트 + 업종 매핑 + 생활 상권 폴백
const BG = ['#232830'];
const HALO_BG = ['#1c2129', '#342218', '#182840', '#16382c', '#461d22'];
// 업종 2에는 치과, 병원, 발달센터도 있다. 상호에 약국이 명시된 곳만 약국 표식을 쓴다.
const pharmacy = (cat, name) => cat === 2 && name.includes('약국');
const FONT_FAM = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';

const CW = 384, CH = 96, MAX_N = 1200, VPS = 20, IPS = 30;
const clamp = (v, a, b) => Mmax(a, Mmin(b, v));
let bare = 0; // number of a shop without a name of its own, so that two boards with one word differ
const hashStr = s => { let h = 2166136261 ^ bare; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
// 상호 정리(지점명 빼기, 프랜차이즈 표기)는 데이터 단계 scripts/lib/sign-names.mjs에서 끝냄(번들 절약)

// GPU 3D 입체 채널 간판 셰이더(단일 RGBA 아틀라스 알파 채널 = 스타일 메타 + 레일/패널 + 3D 문자 마스크)
// - 코너 (ox..ox+3, oy..oy+3) 메타 픽셀: a<0.25 = 'bar'(프레임리스 찬넬 바), 0.25<=a<=0.72 = 'panel', a>0.72 = 'halo'
// - 정면 아크릴(A>=thr) + 16-step Steep-Parallax + 2-step 이진 정밀 보정(계단 현상 0) + 낮 투영 그림자 + 밤 면발광/후광 LED
const SG_VERT_PARS = `varying vec3 vSgW,vSgN;`;
const SG_VERT_MAIN = /* glsl */ `
vSgW=(modelMatrix*vec4(transformed,1.)).xyz;
vSgN=normalize(mat3(modelMatrix)*objectNormal);`;

const SG_FRAG_PARS = /* glsl */ `
uniform vec2 uSgGrid,uSgDepth;
varying vec3 vSgW,vSgN;`;

const SG_FRAG_MAP = /* glsl */ `
float sgRough=.46,sgMetal=.18;
vec3 sgEm=vec3(0.),sgNrmW=vec3(0.);
{
  vec2 cIdx=floor(vMapUv*uSgGrid),cOrg=cIdx/uSgGrid,cSz=1./uSgGrid;
  vec2 cLoc=(vMapUv-cOrg)*uSgGrid;
  vec2 uvMin=cOrg+cSz*vec2(.011,.042),uvMax=cOrg+cSz*vec2(.989,.958);
  vec4 meta=textureLod(map,cOrg+cSz*vec2(.004,.016),0.);
  bool isBar=meta.a<.25,isHalo=meta.a>.72;
  bool isSide=cLoc.x<.009||cLoc.x>.991||cLoc.y<.035||cLoc.y>.965;
  float glow=max(emissive.r,max(emissive.g,emissive.b));
  float nK=smoothstep(.08,.55,glow);
  if(isSide){
    if(isBar)discard;
    diffuseColor=vec4(mix(vec3(.045,.052,.064),meta.rgb*.42,.28),1.);
    sgRough=.34;sgMetal=.58;
  }else{
    vec3 N=normalize(vSgN);
    vec3 R=normalize(vec3(N.z,0.,-N.x));
    vec3 U=vec3(0.,1.,0.);
    vec3 toCam=cameraPosition-vSgW;
    float camD=length(toCam);
    vec3 V=toCam/max(camD,.001);
    float vn=max(dot(V,N),.26),vr=dot(V,R),vu=dot(V,U);
    float dFade=1.-smoothstep(48.,120.,camD);
    vec2 tanV=clamp(vec2(-vr,vu)/vn,vec2(-1.85),vec2(1.85));
    vec2 raySpan=tanV*uSgDepth*cSz*dFade;
    float thr=isBar?.68:.80;
    vec4 s0=texture2D(map,clamp(vMapUv,uvMin,uvMax));
    bool isLtPanel=!isBar&&!isHalo&&dot(meta.rgb,vec3(.3,.59,.11))>.35;
    if(s0.a>=thr){
      // 1) 3D 입체 문자 전면(아크릴 면발광 또는 브러시드 메탈 캡)
      vec3 faceRgb=isBar?min(s0.rgb/max(s0.a,.55),vec3(1.)):s0.rgb;
      float capEdge=smoothstep(thr,thr+.15,s0.a);
      vec3 capCol=isHalo?vec3(.48,.41,.29):vec3(.24,.27,.33);
      vec3 col=mix(capCol,faceRgb,capEdge);
      float topBev=(1.-smoothstep(.2,.65,cLoc.y))*.042;
      diffuseColor=vec4(col*vec3(.83,.815,.78)+topBev*(1.-nK),1.);
      sgRough=isHalo?.38:.35;
      sgMetal=isHalo?.60:.08;
      if(glow>.09){
        float emF=isHalo?.42:(isLtPanel?.12:1.19);
        sgEm=faceRgb*glow*emF*mix(.50,1.,capEdge);
      }
    }else{
      // 2) 16-step Steep-Parallax + 2-step 이진 정밀 보정(매끄러운 금속 입체 측면)
      bool hit=false;
      float tHit=1.,tPrev=0.;
      vec2 uvHit=vMapUv;
      for(int i=1;i<=16;i++){
        float t=float(i)*.0625;
        vec2 uvS=vMapUv+raySpan*t;
        if(uvS.x<uvMin.x||uvS.x>uvMax.x||uvS.y<uvMin.y||uvS.y>uvMax.y)break;
        if(texture2D(map,uvS).a>=thr){
          float lo=tPrev,hi=t;
          for(int b=0;b<2;b++){
            float mid=.5*(lo+hi);
            if(texture2D(map,vMapUv+raySpan*mid).a>=thr)hi=mid;else lo=mid;
          }
          tHit=hi;
          uvHit=vMapUv+raySpan*hi;
          hit=true;
          break;
        }
        tPrev=t;
      }
      if(hit){
        // 입체 문자 측면 갈바/알루미늄(윤곽선 기울기 기반 실제 3D 측면 법선 + 깊이 AO)
        vec2 dPx=cSz*vec2(.0034,.0135);
        float gx=texture2D(map,clamp(uvHit+vec2(dPx.x,0.),uvMin,uvMax)).a-texture2D(map,clamp(uvHit-vec2(dPx.x,0.),uvMin,uvMax)).a;
        float gy=texture2D(map,clamp(uvHit+vec2(0.,dPx.y),uvMin,uvMax)).a-texture2D(map,clamp(uvHit-vec2(0.,dPx.y),uvMin,uvMax)).a;
        vec2 g2=vec2(-gx,gy);
        float gl=length(g2);
        vec3 sideN=gl>.006?normalize(R*(g2.x/gl)+U*(g2.y/gl)+N*.20):normalize(R*(vr>=0.?1.:-1.)*.85+U*(vu>=0.?1.:-1.)*.35+N*.38);
        sgNrmW=sideN;
        vec3 wallBase=isBar?vec3(.22,.25,.30):(isHalo?vec3(.46,.39,.28):(isLtPanel?vec3(.16,.18,.22):vec3(.38,.41,.46)));
        float depthAo=mix(1.0,.52,tHit);
        float upCatch=.86+.28*max(0.,sideN.y);
        diffuseColor=vec4(wallBase*depthAo*upCatch,1.);
        sgRough=.30;sgMetal=.60;
        if(glow>.09){
          sgEm=isHalo?vec3(1.,.76,.42)*glow*tHit*.72:vec3(.92,.95,1.)*glow*(1.-tHit)*.24;
        }
      }else{
        // 3) 뒷면 레이어(깊이 t=1.0): Style A는 텍스트 폭에 맞춘 2줄 찬넬 스틸 바만 남기고 외벽 투과(discard), Style B/C는 갈바 패널 + 그림자 + 후광
        vec2 uvB=clamp(vMapUv+raySpan,uvMin,uvMax);
        vec2 locB=(uvB-cOrg)*uSgGrid;
        vec2 shUv=clamp(uvB-cSz*vec2(.013,.052),uvMin,uvMax);
        float sh=smoothstep(thr-.14,thr+.04,texture2D(map,shUv).a);
        float halo=0.;
        if(glow>.10){
          vec2 r1=cSz*vec2(.011,.044),r2=cSz*vec2(.022,.085);
          halo+=smoothstep(thr-.15,thr+.05,texture2D(map,clamp(uvB+vec2(r1.x,r1.y),uvMin,uvMax)).a);
          halo+=smoothstep(thr-.15,thr+.05,texture2D(map,clamp(uvB+vec2(-r1.x,r1.y),uvMin,uvMax)).a);
          halo+=smoothstep(thr-.15,thr+.05,texture2D(map,clamp(uvB+vec2(r1.x,-r1.y),uvMin,uvMax)).a);
          halo+=smoothstep(thr-.15,thr+.05,texture2D(map,clamp(uvB+vec2(-r1.x,-r1.y),uvMin,uvMax)).a);
          halo+=.68*smoothstep(thr-.15,thr+.05,texture2D(map,clamp(uvB+vec2(r2.x,0.),uvMin,uvMax)).a);
          halo+=.68*smoothstep(thr-.15,thr+.05,texture2D(map,clamp(uvB+vec2(-r2.x,0.),uvMin,uvMax)).a);
          halo+=.68*smoothstep(thr-.15,thr+.05,texture2D(map,clamp(uvB+vec2(0.,r2.y),uvMin,uvMax)).a);
          halo+=.68*smoothstep(thr-.15,thr+.05,texture2D(map,clamp(uvB+vec2(0.,-r2.y),uvMin,uvMax)).a);
          halo=clamp(halo/4.8,0.,1.);
        }
        vec4 bS=texture2D(map,uvB);
        if(isBar){
          // 텍스트 폭에 맞춰 캔버스에 그려진 2줄 찬넬 바(alpha=0.35) 및 글자 뒤 연속 구간만 유지, 나머지는 외벽 투과
          bool onRailY=abs(locB.y-.354)<.030||abs(locB.y-.646)<.030;
          if(!onRailY||bS.a<.20)discard;
          vec3 railCol=vec3(.11,.13,.16)*(1.-sh*.52*(1.-nK*.65));
          diffuseColor=vec4(railCol,1.);
          sgRough=.36;sgMetal=.65;
          if(glow>.10)sgEm=vec3(.92,.95,1.)*halo*glow*.30;
        }else{
          // 갈바 금속 패널(글자 아래를 엿볼 때는 meta.rgb로 복원하여 고스팅 0 + 미세 수평 루버 질감)
          vec3 pRgb=mix(bS.rgb,meta.rgb,smoothstep(.66,thr,bS.a));
          float louver=1.+(sin(locB.y*94.)*.025);
          float rim=smoothstep(.018,.045,min(locB.x,1.-locB.x))*smoothstep(.06,.14,min(locB.y,1.-locB.y));
          pRgb*=louver*mix(.74,1.,rim)*(1.-sh*.52*(1.-nK*.68));
          diffuseColor=vec4(pRgb,1.);
          sgRough=.54;sgMetal=.22;
          if(glow>.10){
            sgEm=isHalo?vec3(1.,.77,.42)*halo*glow*1.65:(isLtPanel?pRgb*glow*.34+vec3(1.,.90,.72)*halo*glow*.24:vec3(.92,.95,1.)*halo*glow*.36);
          }
        }
      }
    }
  }
}`;

function makeSignMaterial(tex, cols, rows, em = .08, depthUv = [.032, .118]) {
  const uGrid = { value: new THREE.Vector2(cols, rows) };
  const uDepth = { value: new THREE.Vector2(depthUv[0], depthUv[1]) };
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissive: new THREE.Color(0xd8dde4),
    emissiveIntensity: em,
    roughness: .42,
    metalness: .18,
  });
  mat.onBeforeCompile = s => {
    s.uniforms.uSgGrid = uGrid;
    s.uniforms.uSgDepth = uDepth;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\n' + SG_VERT_PARS)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + SG_VERT_MAIN);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\n' + SG_FRAG_PARS)
      .replace('#include <map_fragment>', SG_FRAG_MAP)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=sgRough;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=sgMetal;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nif(dot(sgNrmW,sgNrmW)>.1)normal=normalize((viewMatrix*vec4(sgNrmW,0.)).xyz);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance=sgEm;');
  };
  mat.customProgramCacheKey = () => 'sg3d2';
  mat.userData.uSgGrid = uGrid;
  mat.userData.uSgDepth = uDepth;
  return mat;
}

/**
 * 단일 3D 채널 간판 셀(384x96)을 RGBA 2D 캔버스에 그립니다.
 * 알파 채널 인코딩:
 *  - 코너 (ox..ox+3, oy..oy+3): 스타일 메타(0='bar', 0.55='panel', 0.85='halo') + 패널 기본색
 *  - 'bar' 가로 찬넬 레일: alpha=0.35 (텍스트 폭에 딱 맞춤, 문자 임계치 0.68 미만)
 *  - 'panel'/'halo' 갈바 패널: alpha=0.55, 포인트 띠 alpha=0.62 (문자 임계치 0.80 미만)
 *  - 3D 입체 문자 및 아이콘: alpha=1.0
 */
export function drawChannelSignCell(g, ox, oy, spec) {
  const text = String(spec?.text ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim();
  const style = spec?.style === 'bar' || spec?.style === 'halo' ? spec.style : 'panel';
  const cat = spec?.cat ?? 0, rx = pharmacy(cat, text);
  const bg = spec?.bg || (style === 'halo' ? HALO_BG[0] : BG[0]);
  const lt = style === 'panel' && bg === '#ece6da';
  const accent = spec?.accent || (rx ? '#12b886' : cat ? '#7aa2c8' : '#d4a359');
  const face = spec?.face || (style === 'halo' ? '#f4e8ce' : lt ? '#16523a' : '#f8f6f0');
  const aspect = clamp(Number.isFinite(+spec?.aspect) ? +spec.aspect : 3.8, 2.3, 4.8);
  const sx = clamp((CW / CH) / aspect, .85, 1.48);

  g.clearRect?.(ox, oy, CW, CH);
  g.textAlign = 'center';
  g.textBaseline = 'middle';

  const tx = ox + (rx ? 216 : 192), mw = rx ? 270 : 312;
  const fs = text.length <= 4 ? (style === 'bar' ? 50 : 46) : text.length <= 7 ? 40 : 33;
  g.font = `700 ${fs}px ${FONT_FAM}`;

  if (style === 'bar') {
    // 텍스트 실폭에 딱 맞춘 2줄 가로 찬넬 스틸 레일(alpha=0.35 → 셰이더에서 외벽 투과와 분리)
    const rawW = g.measureText?.(text)?.width || (text.length * fs * .78);
    const drawnW = Mmin(mw, rawW * sx);
    const rL = Mmax(ox + 20, Mmin(rx ? ox + 30 : tx - drawnW * .5 - 12, tx - 52));
    const rR = Mmin(ox + CW - 20, Mmax(tx + drawnW * .5 + 12, tx + 52));
    g.globalAlpha = .35;
    g.fillStyle = '#202630';
    g.fillRect(rL, oy + 31, rR - rL, 6);
    g.fillRect(rL, oy + 59, rR - rL, 6);
  } else {
    // 스타일 메타 코너(3x3) + 리세스드 갈바 패널(alpha 0.55)
    g.globalAlpha = style === 'halo' ? .85 : .55;
    g.fillStyle = bg;
    g.fillRect(ox, oy, 3, 3);
    g.globalAlpha = .55;
    g.fillRect(ox + 4, oy + 4, CW - 8, CH - 8);
    // 하단 포인트 띠(클리어 후 alpha 0.62로 그려 문자 돌출 임계치 0.80 아래 유지)
    g.clearRect?.(ox + 26, oy + 80, CW - 52, 4);
    g.globalAlpha = .62;
    g.fillStyle = accent;
    g.fillRect(ox + 26, oy + 80, CW - 52, 4);
  }

  // 3D 입체 채널 문자 + 약국 십자 아이콘(alpha = 1.0 → GPU 3D 돌출)
  g.globalAlpha = 1;
  if (rx) {
    g.fillStyle = style === 'halo' ? '#e7d7b4' : '#1f8457';
    g.fillRect(ox + 34, oy + 43, 28, 10);
    g.fillRect(ox + 43, oy + 34, 10, 28);
  }
  g.fillStyle = face;
  const ty = oy + (style === 'bar' ? 49 : 46);
  if (g.save && g.translate && g.scale && g.restore && Mabs(sx - 1) > .04) {
    g.save();
    g.translate(tx, ty);
    g.scale(sx, 1);
    g.fillText(text, 0, 0, mw / sx);
    g.restore();
  } else {
    g.fillText(text, tx, ty, mw);
  }
  g.globalAlpha = 1;
}

// Keep the full gap for placement. Allow for rounding only when checking the
// candidate's reconstructed edges against the ones already on the wall.
const SIGN_GAP = .35, MIN_GAP = SIGN_GAP - 1e-6;

// 면 튜플: [0:ax, 1:az, 2:y0, 3:st, 4:yT, 5:eT, 6:nx, 7:nz, 8:ux, 9:uz, 10:L, 11:own, 12:isShop,
// 13~15:층별 자리, 16~17:돌출 간판, 18:쇼윈도 원본 첫 정점(실내를 그릴 때만)]
export function planChunkSigns(shops, ctx) {
  const g = planSignsGen(shops, ctx);
  let r;
  while (!(r = g.next()).done);
  return r.value;
}

// Keep the geometric search outside the frame-sliced generator. Most
// walls in a grid bucket are beyond reach and need no square root or sort.
function scoreFaces(candidates, sx, sz, yaw, owner, cap = Infinity, range2 = 256) {
  const dx = Math.sin(yaw), dz = Math.cos(yaw), scores = [];
  if (candidates) for (const f of candidates) {
    const u = sx - f[0], v = sz - f[1], t = clamp(u * f[8] + v * f[9], 0, f[10]);
    const x = u - f[8] * t, z = v - f[9] * t, d2 = x * x + z * z;
    // Prefer a wall of the building containing the shop by one storefront
    // width, so the opposite side of a narrow alley cannot win on yaw alone.
    if (d2 > range2) continue;
    // Normal placement tries at most seven walls. Keep the same stable
    // order at ties. Plaques and photographed facades need all candidates.
    const d = Math.sqrt(d2) - (owner === f[11] ? 4.5 : 0) - f[12]*2.5 - (f[6]*dx + f[7]*dz)*1.8;
    let i = scores.length;
    if (i === cap) {
      i--;
      if (d >= scores[i][0]) continue;
    }
    while (i && d < scores[i-1][0]) { scores[i] = scores[i-1]; i--; }
    scores[i] = [d, f, t];
  }
  return scores;
}

// A fitted tower can have a street uphill of the remaining shop wall.
// Keep the 16 m admission test on the original lot even when that side
// no longer has room above the pavement for a sign.
function nearLobbyEdge(x, z, pts) {
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
    const dx = pts[j] - pts[i], dz = pts[j + 1] - pts[i + 1], d2 = dx * dx + dz * dz;
    if (d2 < 3.2 * 3.2) continue;
    const u = x - pts[i], v = z - pts[i + 1], t = clamp((u * dx + v * dz) / d2, 0, 1);
    if ((u - t * dx) ** 2 + (v - t * dz) ** 2 <= 16 * 16) return true;
  }
  return false;
}

// A curtain wall of six storeys or more without a painted shop front (the worker gives windowed walls a row count, fl).
// ctx.plain(building) is false where a modelled building stands, whose boards are measured on the model. Without it the rule is off.
const glassRule = plain => f => plain && !f[12] && !f[11].fittedRoof && f[19] === undefined && f[11].fl === false && !f[11].glassLobby && f[5] - f[2] > 20 && plain(f[11]);

// Search a 4 m cell once, preserving the input order for equal-distance faces.
function* nearbyBuildings(real, grid) {
  const nearB = new Set(), seen = new Set();
  let i = 0;
  for (const s of real) {
    if (!(i++ & 127)) yield;
    const x = s[0], z = s[1], cell = ((x * .25) | 0) * 1e5 + ((z * .25) | 0);
    if (seen.has(cell)) continue;
    seen.add(cell);
    for (let gx = (x - 17) >> 5, gx1 = (x + 17) >> 5; gx <= gx1; gx++) {
      for (let gz = (z - 17) >> 5, gz1 = (z + 17) >> 5; gz <= gz1; gz++) {
        const a = grid.get(gx * 65536 + gz);
        if (!a) continue;
        for (const b of a) if (!b.gw && b.k !== 1 && b.k !== 7 &&
          x >= b.x0 - 17 && x <= b.x1 + 17 && z >= b.z0 - 17 && z <= b.z1 + 17) nearB.add(b);
      }
    }
  }
  return nearB;
}

// Convenience stores: the room of a supermarket, but open all night (kind 14 in shop.1.1.glsl). Some do close
// after midnight, which no public list shows by store.
const ALL_NIGHT = /편의점|세븐일레븐|미니스톱|^이마트24|^CU([^a-z]|$)|^GS25/i;

// What stands in the baked room behind a shop's window. The rules are in the `look` part of public/data/sign-brands.json, the first that fits
// counts: [trades, room, words in the name, words it must not have]. Grill vents, bookshelves and clothes rails are too specific for
// generic restaurants, schools or retailers, so those have a rule only where the name says it. Room 9: most places to eat only carry a name.
export const roomKind = (cat, name) => LOOK.rooms?.find(r => r[0].includes(cat) && r[2].test(name) && !r[3]?.test(name))?.[1] || 0;

// The worker stretches round(length / 4.5) bays to fill each wall. Map the
// final sign centre into that UV interval, including any shift to avoid a neighbour.
// Two five-nibble words fit exactly in float32. The earlier sign has priority
// if two narrow signs land on one window. An unassigned nibble stays zero.
function putRoom(packed, size, uv, f, t, cat, name, open, occupants, sign) {
  const v = f[18], u = Mrd(uv[v * 2]), n = Mrd(uv[v * 2 + 2]) - u;
  const bay = Mfl(t * n / f[10]);
  if (!(u >= 0 && n > 0 && bay >= 0 && bay < 10)) return packed;
  const a = v * 3, channel = bay < 5 ? 1 : 2, shift = (bay % 5) * 4;
  const bits = packed?.[a + channel] || 0;
  if (bits & (15 << shift)) return packed;
  const kind = roomKind(cat, name) || 15;
  if (kind === 14) open.add(v * 4 + bay);
  occupants?.push(v * 4 + bay, sign);
  packed ||= new Float32Array(size);
  for (let i = a; i < a + 12; i += 3) {
    packed[i] = -1 - u;
    packed[i + channel] = bits | (kind << shift);
  }
  return packed;
}

// 생성기: 간판 수가 많은 청크(1,000개+)도 메인 스레드에서 프레임마다 시간 예산만큼만 계획합니다
// Match the rounding of the final virtual reservation at the right post.
const windowEnd = (b, bay) => (b + 1) * bay - .3 + SIGN_GAP - SIGN_GAP;

function overWindows(f, all, n, hitB) {
  const bay = f[10] / n;
  // Most walls have just one shop and no reserved panel. Skip the free
  // intervals of the other windows when the chosen bay is wide enough.
  if (all.length === 1 && f[13].length === 1 && bay >= 2.35) {
    const it = all[0], b = clamp(Mfl(it[1] / bay), 0, n - 1);
    const a = b * bay + .3, slot = windowEnd(b, bay) - a;
    const c = a + slot * .5, w = slot / 2 * (calm(it) ? 1 : .84 + hashStr(it[8]) % 5 * .04);
    if (!blockedBoard(f, c, w, hitB, it[4])) centerBoard(it, c, w, f[13] = []);
    return;
  }
  let list = all;
  for (;;) {
    const rest = [], rows = [], free = [];
    if (f[13].length !== list.length) {
      const own = new Set();
      for (const it of list) own.add(Mrd((it[1] - it[2]) * 1e3));
      for (const o of f[13]) if (!own.has(Mrd(o[0] * 1e3))) rest.push(o);
    }
    // Only the reservations split a window. Sort them once per wall.
    const cuts = rest.length > 1 ? rest.slice().sort((p, q) => p[0] - q[0]) : rest;
    for (let b = 0; b < n; b++) {
      rows.push([]);
      const x = b * bay, y = (b + 1) * bay;
      let lo = 0, hi = 0, at = x + .3;
      for (const o of cuts) {
        if (o[0] >= y) break;
        if (o[1] <= x) continue;
        if (o[0] - SIGN_GAP - at > hi - lo) { lo = at; hi = o[0] - SIGN_GAP; }
        at = Mmax(at, o[1] + SIGN_GAP);
      }
      const end = windowEnd(b, bay);
      free.push(end - at > hi - lo ? [at, end] : [lo, hi]);
    }
    for (const it of list) rows[clamp(Mfl(it[1] / bay), 0, n - 1)].push(it);
    const room = b => free[b][1] - free[b][0] - rows[b].length * 1.75;
    for (let b = 0; b < n; b++) while (rows[b].length && room(b) < -.01) {
      const left = b ? room(b - 1) : 0, right = b + 1 < n ? room(b + 1) : 0;
      if (Mmax(left, right) < 1.75) break;
      rows[b].sort(byCenter);
      if (left >= right) rows[b - 1].push(rows[b].shift());
      else rows[b + 1].push(rows[b].pop());
    }
    const set = [];
    let blocked;
    for (let b = 0; b < n && !blocked; b++) {
      const row = rows[b];
      if (!row.length) continue;
      if (row.length > 1) row.sort(byCenter);
      const [a, z] = free[b], slot = (z - a) / row.length;
      for (let k = 0; k < row.length; k++) {
        const it = row[k], c = a + slot * (k + .5);
        const w = (slot - (row.length > 1 ? SIGN_GAP : 0)) / 2 * (row.length > 1 || calm(it) ? 1 : .84 + hashStr(it[8]) % 5 * .04);
        if (w < .6 || blockedBoard(f, c, w, hitB, it[4])) { blocked = row; break; }
        set.push([it, c, w]);
      }
    }
    // No room over this window. These boards stay where they are.
    if (blocked) { list = list.filter(it => !blocked.includes(it)); continue; }
    f[13] = rest;
    for (const [it, c, w] of set) centerBoard(it, c, w, rest);
    return;
  }
}
const byCenter = (p, q) => p[1] - q[1];
function blockedBoard(f, c, w, hitB, y) {
  for (let k = -1; k <= 1; k++) {
    const u = c + k * w;
    if (hitB(f[0] + f[8] * u + f[6] * .25, f[1] + f[9] * u + f[7] * .25, f[11], y)) return true;
  }
}
function centerBoard(it, c, w, rest) {
  it[11] = [c, w, it[2]]; it[1] = c; it[2] = w; it[14] = 1;
  rest.push([c - w, c + w]);
}

export function* planSignsGen(shops, ctx) {
  const gBlds = ctx?.blds?.filter(b => b && !b.tank && !b.ledge && b.bx === undefined && b.pts?.length >= 6 && b.k !== undefined);
  const pip = ctx?.pip;
  if (!gBlds?.length || !pip) return [];

  const maxN = ctx.maxSigns || MAX_N, H = ctx.heightAt, grid = new Map(), fGrid = new Map(), shopByB = new Map();
  const real = (shops || []).map(s => [s[0], s[1], s[2] || 0, s[3] ?? 5, String(s[4] ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim()]).filter(s => Number.isFinite(s[0]) && Number.isFinite(s[1]) && s[4]);
  const putG = (m, k, v) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(v); };
  for (const b of gBlds) for (let gx = b.x0 >> 5, gx1 = b.x1 >> 5; gx <= gx1; gx++) for (let gz = b.z0 >> 5, gz1 = b.z1 >> 5; gz <= gz1; gz++) putG(grid, gx * 65536 + gz, b);
  const hitB = (x, z, excl = null, minT = -1e9) => {
    const a = grid.get((x >> 5) * 65536 + (z >> 5));
    if (a) for (const b of a) {
      if (b !== excl && b.top > minT && x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pip(x, z, b.pts)) return b;
    }
  };

  const uv = ctx.rooms && (ctx.shop?.uv || ctx.shop?.attributes?.uv?.array);
  // A pair links a window to its primary sign, including any extra window
  // of a wide convenience store. Keep numeric slots, never the wall or owner.
  const open = new Set(), occupants = ctx.trackRooms ? [] : null;
  let hasFaces = false, packed, lobbyWalls, sideDoors;
  const walls = realSigns ? [] : null;
  const pushF = (ax, az, bx, bz, y0, st, nx, nz, own, isShop, v, fallbackOnly, entry) => {
    const dx = bx - ax, dz = bz - az, L = Mhy(dx, dz), eT = own.top - (own.ridge ? own.ridge[4] : 0), yT = Mmin(st - .08, eT - .45);
    if (!Number.isFinite(L) || L < .05) return;
    if (eT >= st - .1 && yT - y0 >= (isShop ? 1.6 : 2.4)) {
      const f = [ax, az, y0, st, yT, eT, nx, nz, dx / L, dz / L, L, own, isShop, null, null, null];
      // Keep real businesses on the wall but out of a fitted lobby. The
      // sign centre is also the interaction point. Reserve the interval
      // where this wall crosses the porch, so the usual placement search
      // tries both sides before falling back to a neighbouring wall.
      if (own.glassLobby && own.porch) {
        const [x, z, r] = own.porch;
        const u = x - ax, v = z - az, s = (u * dx + v * dz) / L;
        const d = (u * dz - v * dx) / L;
        if (Mabs(d) < r) {
          const w = Math.sqrt(r * r - d * d);
          if (s + w > 0 && s - w < L) {
            const opening = [s - w, s + w];
            for (let i = 13; i <= 15; i++) f[i] = [opening];
          }
        }
      }
      if (isShop && (uv || ctx.shopTrim)) f[18] = v;
      // Bind only an unambiguous tenant of this exact wall. Keep it out
      // of the general wall search and respect the usual sign budget.
      if (entry) {
        const [x, z] = entry;
        const tenants = real.filter(s => Mabs(s[0] - x) < 1e-6 && Mabs(s[1] - z) < 1e-6 && s[3] !== 6);
        if (tenants.length === 1 && hitB(x, z) === own && !hitB(x, z, own)) {
          f[19] = f[20] = 0;
          (sideDoors ||= new Map()).set(tenants[0], f);
          hasFaces = true;
        }
        return;
      }
      if (ctx.signMountCm) {
        const cm = ctx.signMountCm[Mrd(ax * 10) + ',' + Mrd(az * 10)];
        if (cm) {
          // An authored porch can project farther than the upper facade.
          // Keep the first floor sign below its shelter.
          // A blade-only mount leaves window bands and flat signs alone.
          if (cm[0] !== null) f[19] = (cm[0] ?? cm) / 100;
          f[20] = (cm[1] || 0) / 100;
          f[4] -= (cm[2] || 0) / 100;
          // The extra headroom on a fitted glass wall only applies to
          // single projecting signs. A column bracket keeps this height.
          const bracket = Array.isArray(cm[4]);
          if (bracket) f[24] = cm[4];
          if (own.glassLobby && cm[3]) {
            f[21] = cm[3] / 100;
            // A numeric slot gives the full width in cm. Use metres
            // from the centre plane for both the casing and the letters.
            if (!bracket && cm[4]) f[22] = cm[4] / 200;
            if (cm[5]) f[23] = cm[5] / 100;
          }
        }
      }
      hasFaces = true;
      walls?.push(f);
      // 32m 칸 색인: 외벽 선분 상자를 16m 넓혀 겹치는 칸마다 넣어, 상가는 자기 칸 하나만 봄
      if (!fallbackOnly && real.length) for (let gx = (Mmin(ax, bx) - 16) >> 5, gx1 = (Mmax(ax, bx) + 16) >> 5; gx <= gx1; gx++) for (let gz = (Mmin(az, bz) - 16) >> 5, gz1 = (Mmax(az, bz) + 16) >> 5; gz <= gz1; gz++) putG(fGrid, gx * 65536 + gz, f);
      if (isShop) putG(shopByB, own, f);
      if (own.glassLobby && real.length) putG(lobbyWalls ||= new Map(), own, f);
    }
  };

  // 1) 1층 상가(shop) 메시 외벽 추출
  const posA = ctx.shop?.pos || ctx.shop?.attributes?.position?.array, nrmA = ctx.shop?.norm || ctx.shop?.attributes?.normal?.array;
  if (posA && nrmA) {
    for (let v = 0, vc = (posA.length / 3) | 0; v + 3 < vc; v += 4) {
      if (!(v & 255)) yield;
      const a = v * 3, ax = posA[a], y0 = posA[a + 1], az = posA[a + 2], bx = posA[a + 3], bz = posA[a + 5], st = posA[(v + 3) * 3 + 1], nl = Mhy(nrmA[a], nrmA[a + 2]);
      const len = Mhy(bx - ax, bz - az), entry = len < 2.6 && shopEntry(len, ax, az, bx, bz);
      if ((len < 2.6 && !entry) || nl < .5 || st - y0 < 1.8) continue;
      const nx = nrmA[a] / nl, nz = nrmA[a + 2] / nl, mx = (ax + bx) * .5, mz = (az + bz) * .5;
      const own = hitB(mx - nx * .3, mz - nz * .3) || hitB(mx - nx * .14, mz - nz * .14);
      if (own && own.k !== 7 && !own.gw && own.top >= st - .1) pushF(ax, az, bx, bz, y0, st, nx, nz, own, 1, v, false, entry);
    }
  }


  // 2) 실제 상가 주변(17m) 건물(k∈{0,2,3,4,5,6}, 저층 상가주택/골목상권 포함) 보조 외벽 추출
  if (real.length) {
    const nearB = yield* nearbyBuildings(real, grid);
    let nb = 0;
    for (const b of nearB) {
      if (!(++nb & 31)) yield;
      const eT = b.top - (b.ridge ? b.ridge[4] : 0), pts = b.pts, n = pts.length >> 1, sf = shopByB.get(b);
      if (H && eT < H(pts[0], pts[1]) + 3) continue; // 4.2m 1층 간판 자리가 없는 낮은 건물
      let ar = 0;
      for (let i = 0, j = n - 1; i < n; j = i++) ar += pts[j * 2] * pts[i * 2 + 1] - pts[i * 2] * pts[j * 2 + 1];
      const wd = ar > 0 ? 1 : -1; // 감김 방향으로 바깥 법선을 정함(변마다 안팎 판정 1번 절약)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = pts[i * 2], az = pts[i * 2 + 1], bx = pts[j * 2], bz = pts[j * 2 + 1], L = Mhy(bx - ax, bz - az);
        if (L < 3.2) continue;
        const nx = (bz - az) / L * wd, nz = (ax - bx) / L * wd, mx = (ax + bx) * .5, mz = (az + bz) * .5;
        if (sf?.some(f => Mabs(f[0] - ax) < .5 && Mabs(f[1] - az) < .5) || pip(mx + nx * .35, mz + nz * .35, pts) || !pip(mx - nx * .2, mz - nz * .2, pts)) continue;
        const y0 = H ? H(mx, mz) : 0, st = Mmin(y0 + 4.2, eT - .55);
        const free = eT - y0;
        // A steep site can leave room for one row below the landmark
        // on the original side. Leave this face out of the normal grid.
        if ((free >= 4.2 || b.glassLobby && H && free >= 3.75 && eT - Mmax(H(ax, az), H(bx, bz)) >= 3.45)
          && !hitB(mx + nx * .35, mz + nz * .35, b, st - .88)) {
          pushF(ax, az, bx, bz, y0, st, nx, nz, b, 0, 0, free < 4.2);
        }
      }
    }
  }
  if (!hasFaces) return [];

  // Upper boards belong on the solid band around a floor line, not across the windows. Same rows and ground as the
  // worker's facade (own.fl). Curtain walls and authored fronts keep the fixed heights.
  const ground = new Map(), fitted = [];
  const bandTop = (f, h, fl) => {
    const b = f[11], rows = b.fl, p = b.pts;
    if (!H || !rows || b.glassLobby || f[19] !== undefined) return 0;
    if (fixedShopBands(b)) return 0;
    let site = ground.get(b);
    if (!site) {
      let cx = 0, cz = 0;
      for (let i = 0; i < p.length; i += 2) { cx += p[i] * 2 / p.length; cz += p[i + 1] * 2 / p.length; }
      ground.set(b, site = { y: H(cx, cz), cx, cz });
    }
    const g = site.y, step = (f[5] - .9 - g) / rows;
    if (!(step > 2.4 && step < 5)) return 0;
    const k = Mmax(Math.ceil((f[3] + h * .5 + .05 - g) / step), Mrd((f[3] + 2.35 + h * .5 - g) / step)) + fl - 2;
    return k < rows ? g + k * step + h * .5 : 0;
  };
  const officeGlass = glassRule(ctx.plain);
  // Slots 4 and up in the sign format are special sign types. Higher
  // academy boards use the upper type (3), with separate occupied spans
  // per physical storey and the tenant floor measured from that storey.
  const tryPlace = (f, tP, hwR, h, fl, pad, storeys, compact, level = fl) => {
    if (f.real && realSigns.hidden(f, tP)) return 0;
    // Nobody hangs a shop board on the glass of an office tower. A tenant inside has its name low on the lobby front (estimate).
    const office = f[25] = !storeys && officeGlass(f);
    if (office) {
      if (fl > 1) return 0;
      hwR = Mmin(hwR, 1.3); h = .27 + Mrd(tP * 7) % 4 * .05; pad = Mmax(pad, 1.2);
    }
    const L = f[10], side = L < 2.6 && f[12];
    if (side) {
      if (fl !== 1) return 0;
      pad = .2;
      h = .64;
    }
    const hw = Mmin(hwR, L * .42, L * .5 - pad);
    // Photographed upper signs straddle a floor line below the 90 cm coping.
    // A compact tenant panel stays on the shop fascia above the first row.
    const yT = fl < 2 ? (office ? f[2] + 3.15 : f[4]) : compact ? f[4] + (fl - 1) * .8 : storeys ? f[2] + (f[5] - .9 - f[2]) * level / storeys + h * .5 : bandTop(f, h, fl) || f[3] + (fl === 2 ? 2.35 : 5.15) + h;
    const yB = yT - h, lo = pad + hw, hi = L - lo;
    const spans = level > 3 ? (f.storeys ||= []) : f, index = level > 3 ? level : fl + 12;
    const occ = spans[index] ||= [];
    if ((compact && yB < f[2] + 2.6) || hw < (side ? .65 : .95) || lo > hi + 1e-4 || (fl < 2 ? yB < f[2] + 1.8 : f[5] < yT + .65)) return 0;
    // Each occupied interval offers two neighbours. Keep the nearest
    // legal centre, preserving the first candidate on exact ties.
    const t0 = clamp(tP, lo, hi);
    let best = Infinity, center, rise;
    for (let c = 0; c <= 2 * occ.length; c++) {
      const t = !c ? t0 : c & 1 ? occ[c >> 1][0] - SIGN_GAP - hw : occ[(c - 1) >> 1][1] + SIGN_GAP + hw;
      const d = Mabs(t - t0);
      if (!(d < best) || t < lo - 1e-4 || t > hi + 1e-4) continue;
      const s0 = t - hw, s1 = t + hw;
      let ok = 1, up = 0;
      for (let k = 0; k < occ.length && ok; k++) if (s0 < occ[k][1] + MIN_GAP && s1 > occ[k][0] - MIN_GAP) ok = 0;
      for (let k = 0; k < 3 && ok; k++) {
        const s = k ? (k === 1 ? t : s1) : s0, x = f[0] + f[8] * s, z = f[1] + f[9] * s;
        if (H && f[11].glassLobby && yB < H(x, z) + 1.8) ok = 0;
        if (H && office) up = Mmax(up, H(x, z) + 2.33 - yB); // over the heads of people on a slope
        if (!pip(x - f[6] * .18, z - f[7] * .18, f[11].pts) || hitB(x + f[6] * .25, z + f[7] * .25, f[11], yB)) ok = 0;
      }
      if (ok) {
        center = t; best = d; rise = up;
        if (!d) break;
      }
    }
    if (best === Infinity) return 0;
    occ.push([center - hw, center + hw]);
    const slot = [f, center, hw, h, yB + rise, yT + rise, fl];
    // A shop above the street looks out from its floor, even if its
    // lettering moves. Compact lobby panels give no clue to the storey.
    if (fl > 1 && !compact && (storeys || f[12] || f[11].shopHead != null)) {
      const rows = storeys || f[11].fl, roof = f[5] - .9, head = f[11].shopHead ?? f[3];
      if (rows >= level) {
        const step = storeys ? (roof - f[2]) / rows : (roof - head) / (rows - 1);
        const floor = storeys ? f[2] + step * (level - 1) : shopBand(head, roof, rows, fl - 1);
        if (step >= 2.1 && floor >= f[2] + 2.1) slot.floorY = floor;
      }
    }
    if (fl > 1 && (f[12] || f[11].shopHead != null) && !compact && !storeys && f[19] === undefined && !f[11].fittedRoof && !f[11].ridge) {
      // A tall shop can occupy two nominal floors. Match the worker's
      // fitted window spacing between its lintel and the coping.
      const site = ground.get(f[11]), rows = f[11].fl, roof = f[5] - .9;
      let head = f[11].shopHead;
      if (head == null && site && fl < rows && roof - f[3] >= (rows - 1) * 1.2 &&
          Mrd((f[3] - site.y) / ((roof - site.y) / rows)) > 1) {
        // Same first match and packed floor count as chunk-worker.js.
        site.registered ??= (ctx.bldgColors?.find(c => (site.cx - c[0]) ** 2 + (site.cz - c[1]) ** 2 < c[2])?.[13] >> 4 & 255) === rows;
        if (site.registered) head = f[3];
      }
      if (head != null && fl < rows) fitted.push([slot, shopBand(head, roof, rows, fl)]);
    }
    return slot;
  };

  // Reuse the ordinary wall and obstruction checks, including the porch
  // interval on all three rows. Only a point inside exactly one fitted
  // lot may search beyond 16 m, and only along its own frontage.
  const lobbyFaces = (x, z, yaw, fallback) => {
    const b = hitB(x, z);
    if (!b) {
      // A point on the pavement keeps its first choice of wall owner.
      // Never cross the street looking for a free upper row.
      const host = fallback[0]?.[1][11];
      return host?.glassLobby ? fallback.filter(([, f]) => f[11] === host) : [];
    }
    if (!b.glassLobby || hitB(x, z, b) || !nearLobbyEdge(x, z, b.pts)) return [];
    const faces = lobbyWalls.get(b);
    if (!fallback.length) {
      const near = scoreFaces(faces, x, z, yaw * .01, b);
      if (near.length) return near;
    }
    return scoreFaces(faces, x, z, yaw * .01, b, Infinity, 24 * 24);
  };
  const fitTenant = (walls, hw, shopWidth) => {
    for (const [, f, t] of walls) {
      const slot = tryPlace(f, t, f[12] ? shopWidth : hw, .76, 1, .3);
      if (slot) return slot;
    }
    for (let narrow = 0; narrow < 2; narrow++) {
      const w = narrow ? Mmax(.96, hw * .8) : hw;
      for (const [, f, t] of walls) {
        const slot = (narrow && tryPlace(f, t, w, .68, 1, .3))
          || tryPlace(f, t, w, .65, 2, .3, 0, true) || tryPlace(f, t, w, .65, 3, .3, 0, true);
        if (slot) return slot;
      }
    }
    return 0;
  };

  const placed = walls ? yield* realSigns.placeGen(ctx.tileKey, walls, real, hitB, H) : [], scoredC = new Map(), plq = [];
  const most = placed.length; // recorded signs come on top of the budget of the others
  for (const it of placed) if (uv && it[6] === 1 && it[0][12]) it.roomAt = it[1];
  // Reserve photographed signs before the low-spec limit. Both the register
  // and the existing POI must be inside the same footprint, even for chains.
  if (ctx.signFaces) for (const [x, z, name, fl, nx, nz, share, h, storeys, colors, along = .5, level] of ctx.signFaces) {
    if (placed.length >= maxN + most) break;
    const b = hitB(x, z);
    if (!b || hitB(x, z, b)) continue;
    const i = real.findIndex(s => s[4] === name && hitB(s[0], s[1]) === b && !hitB(s[0], s[1], b));
    if (i < 0) continue;
    const tenant = real[i], [sx, sz, yaw, cat] = tenant;
    // Some pins are at the centre of a deep lot. Only a surveyed mount
    // may look farther, and only among the same building's shop walls.
    const candidates = level
      ? scoreFaces(shopByB.get(b), sx, sz, yaw * .01, b, Infinity, 32 ** 2)
      : scoreFaces(fGrid.get((sx >> 5) * 65536 + (sz >> 5)), sx, sz, yaw * .01, b);
    if (!level) real.splice(i, 1);
    for (const [, f] of candidates) {
      if (f[11] !== b || nx * f[6] + nz * f[7] < .95) continue;
      const sl = tryPlace(f, f[10] * along, f[10] * share * .5, h, fl, .3, storeys, false, level);
      if (sl) {
        if (level) real.splice(i, 1);
        sl.push(cat, name, 1, colors); sl.tenant = tenant; placed.push(sl); break;
      }
    }
  }
  const fixed = placed.length;
  // 3) 실제 상가 우선 스냅 (16m 내 외벽 없으면 폐기 → 공중부양 0%, 1~3층 입체 스택 지원)
  for (let i = 0; i < real.length && placed.length < maxN + most; i++) {
    if (!(i & 31)) yield;
    const s = real[i], sx = s[0], sz = s[1], yawInt = s[2], cat = s[3], name = s[4];
    // Use a short numeric hash for the bucket. Check the actual coordinates
    // and direction too, so a collision can only cause a cache miss.
    const key = (Mrd(sx * 10) * 65536 + Mrd(sz * 10)) * 1024 + yawInt;
    const entry = scoredC.get(key);
    let scored;
    if (entry && entry.x === sx && entry.z === sz && entry.yaw === yawInt &&
        (cat !== 6 || entry.full)) scored = entry.faces;
    else {
      const owner = hitB(sx, sz);
      scored = scoreFaces(fGrid.get((sx >> 5) * 65536 + (sz >> 5)), sx, sz, yawInt * .01,
        owner && !hitB(sx, sz, owner) ? owner : null, cat === 6 ? Infinity : 7);
      scoredC.set(key, { x: sx, z: sz, yaw: yawInt, faces: scored, full: cat === 6 });
    }
    const side = sideDoors?.get(s);
    if (side) scored = [[0, side, side[10] / 2]];
    if (!scored.length && lobbyWalls && cat !== 6) scored = lobbyFaces(sx, sz, yawInt, scored);
    if (!scored.length || scored[0][1].real && realSigns.hidden(scored[0][1], scored[0][2])) continue;
    // 업종 6 = 건물 이름(Overture): 꼭대기가 아니라 1층 출입구 위 작은 금속 명판으로(벽 간판 다음에 배치)
    if (cat === 6) { plq.push([scored, name]); continue; }
    // 브랜드 간판의 실제 폭은 worker가 만든 1층 상가 벽에서만. 랜드마크 GLB 등 다른 벽은 기둥, 문을 가릴 수 있어 기존 폭
    const hw0 = clamp(name.length * .2 + .55, 1.1, 2.4), brand = BRAND_STYLE[name], hwB = brand?.[2]?.w || hw0;
    const shopHeight = brand ? .76 : .64 + hashStr(name) % 3 * .08;
    let sl = 0;
    // Pins deep inside a market can be tens of metres from its entrance.
    // A measured wall centre is an alternative to widening the search. Use
    // it only in the exact same parcel and at the original pin, in turn.
    const entrance = LOOK.entryBoards?.[name];
    if (Array.isArray(entrance) && Mabs(sx - entrance[0]) < .05 && Mabs(sz - entrance[1]) < .05) {
      const b = hitB(sx, sz);
      if (b?.k === 3 && !b.ridge && !b.fittedRoof && !hitB(sx, sz, b)) {
        const [, , x, z, half, height, depth, lettering] = entrance;
        for (const f of shopByB.get(b) || []) {
          const t = f[10] / 2;
          if (f[19] !== undefined || f[20] !== undefined ||
              Mhy(f[0] + t * f[8] - x, f[1] + t * f[9] - z) > .15) continue;
          const mount = f.slice();
          mount[13] = f[13] ||= [];
          mount[4] = b.top - .075;
          mount[19] = 0; mount[20] = depth;
          sl = tryPlace(mount, t, half, height, 1, .3);
          // A pin can repeat the brand. The room keeps the original tenant name.
          if (sl && lettering) sl.lettering = lettering;
          if (sl) break;
        }
      }
    }
    // Keep one extra fallback face for tenants displaced by the host preference.
    for (let k = 0; k < Mmin(7, scored.length) && !sl; k++) {
      const f = scored[k][1], t = scored[k][2];
      sl = tryPlace(f, t, f[12] ? hwB : hw0, f[12] ? shopHeight : .76, 1, .3)
        || (k < 2 && f[12] && tryPlace(f, t, hwB, .72, 2, .3));
    }
    const f0 = scored[0][1];
    sl ||= !f0[12] && tryPlace(f0, scored[0][2], hw0, .72, 2, .3) || tryPlace(f0, scored[0][2], f0[12] ? hwB : hw0, .70, 3, .3);
    if (!sl && lobbyWalls) sl = fitTenant(lobbyFaces(sx, sz, yawInt, scored), hw0, hwB);
    if (sl) {
      sl.push(cat, name, 1);
      sl.tenant = s;
      placed.push(sl);
      // Keep the window assigned at the door even if the letters move.
      if (uv && sl[6] === 1 && sl[0][12]) sl.roomAt = sl[1];
    }
  }

  yield* fitBoards(placed, fixed, uv, ctx, putG, hitB);

  let checked = 0;
  let plans = yield* addSecondarySigns(placed, plq, pip, hitB, maxN, fixed, officeGlass, ctx.plain);
  // Keep the original blade positions and budget. Move only a clear
  // board, with its final letter height and the neighbour's tray known.
  for (const [it, centre] of fitted) {
    if (!(checked++ & 63)) yield;
    const [f, t, w, h] = it, lo = centre - h / 2, hi = centre + h / 2;
    if (lo < f[3] + .05 || hi > f[5] - .95) continue;
    if ([-w, 0, w].some(d => {
      const x = f[0] + f[8] * (t + d), z = f[1] + f[9] * (t + d);
      return ctx.outsideModel?.(x, z) === false || hitB(x + f[6] * .25, z + f[7] * .25, f[11], lo);
    })) continue;
    if (plans.some(q => q !== it && q[0] === f && Mabs(q[1] - t) < q[2] + w + .05 && q[4] < hi + .05 && q[5] > lo - .05)) continue;
    // Aligning the board to a new window grid must not move the tenant
    // across the 7 m interaction limit or reorder doors on the same wall.
    if (f[11].shopHead != null && it[4] !== lo) it.entryY = it[4];
    it[4] = lo; it[5] = hi;
  }
  // Read only the near wall's profile, after the final size and height
  // are known. The shallowest raised letters sit 7 cm off the backing.
  // Leave 2 cm clear of trim. Door positions and tenant floors stay put.
  if (ctx.shopTrim) for (const it of plans) {
    if (!(checked++ & 127)) yield;
    const [f, t, w, , lo, hi] = it, trim = ctx.shopTrim[f[18]];
    if (!trim || !it.real && !onBand(it)) continue;
    const [groundY, profile, wall] = trim;
    let depth = 0;
    for (const [u, offset, bottom, width, height, d] of ctx.fronts?.[profile]?.[wall] || []) {
      if (groundY + bottom > hi || groundY + bottom + height < lo || Mabs(u * f[10] - t) > width / 2 + w) continue;
      if (it.real && offset + d / 2 > .45) continue; // under an awning
      depth = Mmax(depth, offset + d / 2);
    }
    if (it.real) { f.trim = Mmax(f.trim || 0, depth); continue; }
    if (depth > .05) it.trimMount = depth - .05;
  }
  // The recorded signs of a wall keep their order in depth: all of them stand before its trim
  for (const it of plans) if (it.real && it[0].trim > (it.trimMount || 0)) it.trimMount = it[0].trim;
  // The two-storey glazed front on Gunam-ro carries one white wordmark.
  // Match the surveyed face only, leaving names on the map untouched.
  for (const it of plans) {
    if (it[8] !== '오설록 해운대점' || it[6] !== 1) continue;
    const f = it[0];
    if (Mabs(f[0] - 192606.7) > .5 || Mabs(f[1] - 266906.6) > .5 ||
        Mabs(f[10] - 7.04) > .2 || f[5] - f[2] < 7.1) continue;
    it[1] = f[10] / 2; it[2] = 1.64; it[3] = .6;
    it[4] = f[2] + 6.16; it[5] = f[2] + 6.76;
    it[8] = 'OSULLOC'; it[10] = ['#282d32', '#ffffff'];
    it[12] = it[13] = 0;
    plans = plans.filter(p => p[0] !== f || p[6] !== 5 || p[8] !== '오설록 해운대점');
    break;
  }
  // The market owns the ground under its stalls. Test the final board,
  // then link only visible tenants to their windows, in placement order.
  // byCell can now reorder the mesh without leaving holes in signInfo.
  const market = ctx.marketFloor;
  if (market) {
    let count = 0;
    for (let i = 0; i < plans.length; i++) {
      if ((i & 31) === 31) yield;
      const it = plans[i], f = it[0], x = f[0] + f[8] * it[1], z = f[1] + f[9] * it[1];
      if (!market(x, z, it[4] - H(x, z), ctx.tileKey)) plans[count++] = it;
    }
    plans.length = count;
  }
  const fronts = market ? plans : placed;
  if (occupants || uv) {
    let index = 0;
    for (let i = 0; i < fronts.length; i++) {
      if ((i & 63) === 63) yield;
      const it = fronts[i];
      if (it[6] >= 5) continue;
      if (occupants) it.infoIndex = index++;
      if (it.roomAt != null) packed = putRoom(packed, posA.length, uv, it[0], it.roomAt, it[7], it[8], open, occupants, it.infoIndex);
    }
  }
  // A convenience store is often wider than one window: it also takes the free window under the rest of its board.
  if (open.size) for (const it of fronts) {
    if (!(checked++ & 127)) yield;
    const [f, t, hw, , , , fl, cat, name] = it;
    if (fl !== 1 || !f[12] || !ALL_NIGHT.test(name)) continue;
    const width = f[10] / Mrd(uv[f[18] * 2 + 2] - uv[f[18] * 2]);
    for (const side of [-1, 1]) {
      const next = (Mfl(t / width) + side + .5) * width;
      if (!(Mabs(next - t) < hw + width * .1)) continue;
      const taken = fronts.some(o => o[0] === f && o[6] === 1 && Mabs(o[1] - next) < width / 2);
      if (!taken && !market?.(f[0] + f[8] * next, f[1] + f[9] * next, 0, ctx.tileKey)) packed = putRoom(packed, posA.length, uv, f, next, cat, name, open, occupants, it.infoIndex);
    }
  }
  // Outside Seoul the free windows near a shop, on its own building, are the same shop's: round the corner, or a front of up to three windows
  // (estimate). Clinics and schools are mostly upstairs and take none. They show its room, and shop-words.js puts its name there again instead of a trade word.
  if (ctx.wide && uv) {
    const hosts = new Map();
    for (const it of fronts) {
      const [f, t, , , , , fl, cat, name] = it;
      if (fl === 1 && f[12] && !f[11].glassLobby && ((cat !== 2 && cat !== 3) || pharmacy(cat, name))) putG(hosts, f[11], [f[0] + f[8] * t, f[1] + f[9] * t, cat, name, 0, f, it.infoIndex]);
    }
    let nb = 0;
    for (const [b, mine] of hosts) {
      if (!(++nb & 15)) yield;
      const spare = [], used = new Set();
      for (const f of shopByB.get(b)) for (let n = bays(f, uv), w = f[10] / n, k = 0; k < n; k++) {
        const t = (k + .5) * w, x = f[0] + f[8] * t, z = f[1] + f[9] * t;
        // A building plaque (floor 7) takes wall space but never a room.
        if (f[13]?.some(o => o[2] !== 7 && o[0] < t + w * .3 && o[1] > t - w * .3)) continue;
        for (const s of mine) { const d = Mhy(s[0] - x, s[1] - z) + (s[5] === f ? 0 : 3); if (d < 18) spare.push([d, f, t, x, z, s]); }
      }
      for (const [, f, t, x, z, s] of spare.sort((p, q) => p[0] - q[0])) {
        const key = Mrd(x * 4) + ',' + Mrd(z * 4);
        if (s[4] > 1 || used.has(key) || market?.(x, z, 0, ctx.tileKey)) continue;
        used.add(key); s[4]++;
        packed = putRoom(packed, posA.length, uv, f, t, s[2], s[3], open, occupants, s[6]);
        ctx.wide.push(x, z, s[3]);
      }
    }
  }
  if (packed) ctx.rooms(packed, open, occupants);
  return plans;
}

function bladeBottom(f, y, h) {
  const mount = f[24];
  if (!mount || mount.length < 3) return y;
  const bottom = f[3] + mount[1] / 100, top = f[3] + mount[2] / 100;
  return y < top && y + h > bottom ? top : y;
}

// Count code points without copying every shop name into a character array.
const signLength = s => /[\ud800-\udbff]/.test(s) ? [...s].length : s.length;

// Positions 8 through 11 belong to the street lighting renderer. Keep
// the tenant pin off the lighting tuple, like the flags on signNames.
export function shopFrontInfo(it, x, z) {
  const f = it[0], pin = it.tenant;
  const row = [x, z, it[4], it[8], it[7], f[6], f[7], it[6]];
  if (pin) { row.pinX = pin[0]; row.pinZ = pin[1]; }
  // A first-floor tenant can have its board on an ordinary wall with
  // no shop bays. Leave fitted fronts, lobbies and narrow ends alone.
  const b = f[11];
  if (pin && it[6] === 1 && !f[12] && (b?.k === 2 || b?.k === 3) &&
      !b.gw && !b.pil && !b.glassLobby && f[19] === undefined && f[20] === undefined &&
      Mmin(it[2], it[1], f[10] - it[1]) >= .72) row.plainShop = true;
  if (it.entryY != null) row.entryY = it.entryY;
  if (it.floorY != null) row.floorY = it.floorY;
  return row;
}

const bays = (f, uv) => Mmax(1, uv && Mrd(uv[f[18] * 2 + 2]) - Mrd(uv[f[18] * 2]) || Mrd(f[10] / 4.5));

// A busy tile may have over a thousand names. Return to the frame budget
// while fitting windows as well as while searching for walls. Only boards
// left free after matching the windows need all three widening passes.
function* fitBoards(placed, fixed, uv, ctx, putG, hitB) {
  // The windows of a shop wall are equal parts of it. A board belongs over its own window: shops that share one stand side by side in it,
  // and none runs across the pillar into the next shop. Modelled buildings and brands keep what was fitted to them.
  const walls = new Map();
  for (let i = fixed; i < placed.length; i++) {
    if (!(i & 127)) yield;
    const it = placed[i], f = it[0], fl = it[6], name = it[8];
    if (fl === 1 && f[12] && !f[11].glassLobby && f[19] === undefined && f[20] === undefined && !BRAND_STYLE[name] && ctx.plain?.(f[11])) putG(walls, f, placed[i]);
  }
  let done = 0;
  for (const [f, all] of walls) {
    if (!(done++ & 31)) yield;
    overWindows(f, all, bays(f, uv), hitB);
  }

  // Elsewhere a shop's board runs over most of its window (estimate), whatever the length of the name. Landmark walls and brands keep their size.
  // First it grows around its own place, then it moves to the middle of the window. Three rounds, because a neighbour that moved leaves room.
  // The blade above stays by the first place (home).
  const loose = [];
  for (let i = fixed; i < placed.length; i++) {
    if (!(i & 127)) yield;
    const it = placed[i], f = it[0];
    it[11] ??= [it[1], it[2], it[2]];
    if (!it[14] && it[6] === 1 && f[12] && !f[11].glassLobby && f[19] === undefined && f[20] === undefined && !BRAND_STYLE[it[8]]) loose.push(it);
  }
  for (let k = 0; k < 3; k++) for (let i = 0; i < loose.length; i++) {
    if (!(i & 63)) yield;
    const it = loose[i], f = it[0], t = it[1], hw = it[2], yB = it[4], name = it[8], home = it[11];
    const bay = f[10] / Mmax(1, Mrd(f[10] / 4.5)), c = k ? (Mfl(t / bay) + .5) * bay : t, u = c % bay, s0 = t - hw, own = f[13].find(o => Mabs(o[0] - s0) < 1e-6);
    let w = (Mmin(u, bay - u) - .3) * (k && calm(it) ? 1 : .8 + hashStr(name) % 5 * .05);
    for (const o of f[13]) if (o !== own) w = Mmin(w, (o[0] > t ? o[0] - c : c - o[1]) - SIGN_GAP);
    if (!own || w < home[2] + .1 || [-w, w].some(e => hitB(f[0] + f[8] * (c + e) + f[6] * .25, f[1] + f[9] * (c + e) + f[7] * .25, f[11], yB))) continue;
    it[1] = c; it[2] = w; own[0] = c - w; own[1] = c + w;
    if (!k) home[1] = w;
  }
  // Then each shop has the board it could pay for: a wide band, a slim strip, a shape, or letters without a board. Modelled fronts keep theirs.
  for (let i = fixed; i < placed.length; i++) {
    if (!(i & 63)) yield;
    const it = placed[i], f = it[0], t = it[1], W = it[2], h0 = it[3], yT = it[5], fl = it[6], cat = it[7], name = it[8];
    if (fl > 3 || f[11].glassLobby || f[19] !== undefined || f[20] !== undefined || BRAND_STYLE[name] || !faced || !ctx.plain?.(f[11]) || (fl < 2 ? !f[12] : h0 < .5)) continue;
    const form = fl < 2 ? formOf(cat, name) : upperForm(cat, name);
    if (fl > 1 && !form) continue;
    const [off, hw, lo, hi] = fitForm(form, fl > 1 ? W * .88 : W, yT - h0 / 2, name);
    if (lo < f[2] + 2.25 || hi > f[5] - .4) continue;
    it[1] = t + off; it[2] = hw; it[3] = hi - lo; it[4] = lo; it[5] = hi; it[12] = 0; it[13] = form;
  }
}

function* addSecondarySigns(placed, plq, pip, hitB, maxN, fixed, officeGlass, plain) {
  // 3.5) 건물 명판(fl 7): 1층 출입구 위 높이(바닥 +2.3m)에 작게. 상가 없는 벽 우선, 같은 벽 1층 간판과 겹치지 않게
  const extra = [];
  for (const [sc, name] of plq) {
    const n = signLength(name), h = .5, hw = clamp(n * .2 + .25, .7, 2.2), own = sc[0][1][11];
    const cands = sc.filter(e => e[1][11] === own && !e[1].real).sort((a, b) => !!a[1][12] - !!b[1][12]).slice(0, 4);
    let done = 0;
    for (const [, f, tC] of cands) {
      const L = f[10], yB = f[2] + 2.3, yT = yB + h, occ = f[13] || (f[13] = []);
      if (done || L < hw * 2 + .8 || f[5] < yT + 1) continue;
      for (const t of [clamp(tC, hw + .4, L - hw - .4), L * .5, hw + .5, L - hw - .5]) {
        if (occ.some(([a, b]) => t - hw < b + MIN_GAP && t + hw > a - MIN_GAP)) continue;
        if ([-hw, 0, hw].some(e => { const x = f[0] + f[8] * (t + e), z = f[1] + f[9] * (t + e); return !pip(x - f[6] * .18, z - f[7] * .18, own.pts) || hitB(x + f[6] * .25, z + f[7] * .25, own, yB); })) continue;
        occ.push([t - hw, t + hw, 7]); extra.push([f, t, hw, h, yB, yT, 7, 5, name, 1]); done = 1; break;
      }
    }
  }

  // 4) 돌출 세로 간판(fl 5): 실제 서울 골목처럼 가게 옆 2층 높이 외벽에 직각으로 매단 세로 판. 상호가 실제 상가 자료일 때만
  // 돌출,꼭대기 간판은 벽 간판 상한(maxN) 밖 별도 몫(maxN의 1/4): 상가가 많은 청크에서도 실제 서울처럼 세로 간판이 남게
  const vMax = Mmin((placed.length * .4) | 0, (maxN * .22) | 0);
  // Ssamzigil has a fitted gallery. Keep tenants on its street face
  // together when allocating the limited number of projecting signs.
  // Their source records occur in two groups separated by other blocks.
  let candidates = placed;
  if (placed.length > vMax && Mabs(placed[0][0][0] - 601.6) < 550 && Mabs(placed[0][0][1] + 865.4) < 550) {
    const gallery = placed.find(it => Mabs(it[0][0] - 601.6) < .02 && Mabs(it[0][1] + 865.4) < .02);
    if (gallery) {
      const rest = placed.slice(fixed);
      candidates = placed.slice(0, fixed).concat(rest.filter(it => it[0] === gallery[0]), rest.filter(it => it[0] !== gallery[0]));
    }
  }
  // A side sign takes the colours seen on the shop's board.
  const own = (row, it) => { it.paint = row[6] === 1 && seen(row); extra.push(it); };
  // No inferred vertical or rooftop copies for known placements.
  for (let i = fixed, e0 = extra.length; i < placed.length && extra.length - e0 < vMax; i++) {
    if (!(i & 63)) yield;
    const row = candidates[i], f = row[0], yT = row[5], fl = row[6], cat = row[7], name = row[8];
    const t = row[11][0], hw = row[11][1], n = signLength(name);
    // A small square or round box beside the board, 3 m or more over the pavement and within 1 m of the wall (Seoul's sign rules).
    // Five shops in eight have one (estimate), and then no tall blade. Modelled buildings (see glassRule) keep the blades fitted to them.
    if (fl === 1 && f[12] && (pharmacy(cat, name) || POLE.test(name) || (hashStr(name) >>> 9) % 8 < 5) && !f[11].glassLobby && f[19] === undefined && faced && !BRAND_STYLE[name] && (tradeOf(name) || n > 1 && n < 9) && plain?.(f[11])) {
      const b = row, vs = f[16] || (f[16] = []), s = [.56, .66, .76, .82][(hashStr(name) >>> 5) % 4], y0 = Mmax(f[3] + .12, f[2] + 3.1, b[5] + .06);
      for (const te of [t + hw - .1, t - hw + .1]) {
        const x = f[0] + f[8] * te, z = f[1] + f[9] * te;
        if (te < .64 || te > f[10] - .64 || f[5] < y0 + s + .5 || vs.some(v => Mabs(v - te) < 1.2) || hitB(x + f[6] * 1.1, z + f[7] * 1.1, f[11], y0) || !pip(x - f[6] * .18, z - f[7] * .18, f[11].pts)) continue;
        vs.push(te); own(row, [f, te, .3, s, y0, y0 + s, 5, cat, name, 1, null, null, hungOf(cat, name)]);
        break;
      }
      continue;
    }
    if (n < 2 || n > 7 || /[A-Za-z0-9]{3}| /.test(name) || (hashStr(name) & 3) === 3) continue;
    if (officeGlass(f)) { e0--; continue; } // its share does not go to other walls
    const L = f[10], vs = f[16] || (f[16] = []), vc = f[17] || (f[17] = []);
    let vh = n * blade(f, name)[0] + .3, y0 = bladeBottom(f, (fl >= 2 ? yT : f[3]) + (cutBlade(f) ? .25 + (hashStr(name) >>> 20) % 5 * .2 : .45), vh), y1 = y0 + vh;
    // 실제 서울 상가 건물처럼 위층 세입자 세로 간판은 같은 모서리 기둥에 층층이 쌓음
    const col = vc.find(c => Mabs(c[0] - t) < hw + 4 && c[1] + vh + .75 < f[5] && c[2] < 4);
    if (col) {
      const s0 = bladeBottom(f, Mmax(col[1] + .25, y0), vh), xc = f[0] + f[8] * col[0], zc = f[1] + f[9] * col[0];
      if (s0 + vh + .5 < f[5] && !hitB(xc + f[6] * 1.1, zc + f[7] * 1.1, f[11], s0 + vh) && !hitB(xc + f[6] * .25, zc + f[7] * .25, f[11], s0 + vh)) {
        col[1] = s0 + vh; col[2]++; own(row, [f, col[0], .3, vh, s0, s0 + vh, 5, cat, name, 1]); continue;
      }
    }
    // Only compact an overheight blade on a measured shopfront.
    // Leave the shop itself, clearance above it and stacked signs alone.
    if (f[23] && fl === 1 && f[5] + f[21] < y1 + .5) {
      vh = n * f[23] + .3;
      y1 = Mmin(y0 + vh, f[5] + f[21] - .5);
      y0 = y1 - vh;
      if (y0 < yT + .18 || y0 < f[3] + .08) continue;
    }
    // A surveyed shopfront can fit more individual blades when both
    // the casing and lettering shrink. Keep the wider of the two ratios.
    const spacing = f[22] && f[23] ? 6 * Mmax(f[22] / .31, f[23] / .44) : 6;
    if (f[5] + (f[21] || 0) < y1 + .5 || vs.length >= Mmax(1, (L / spacing) | 0)) continue;
    for (const te of [t + hw + .5, t - hw - .5]) {
      if (te < .62 || te > L - .62 || vs.some(v => Mabs(v - te) < 1.6)) continue;
      let ok = 1;
      for (const o of [f[14], f[15]]) if (o) for (const [a, b] of o) if (te + .3 > a && te - .3 < b) ok = 0;
      const x = f[0] + f[8] * te, z = f[1] + f[9] * te;
      if (!ok || !pip(x - f[6] * .18, z - f[7] * .18, f[11].pts) || hitB(x + f[6] * 1.1, z + f[7] * 1.1, f[11], y0) || [-.3, 0, .3].some(e => hitB(x + f[8] * e + f[6] * .25, z + f[9] * e + f[7] * .25, f[11], y0) || !pip(x + f[8] * e - f[6] * .18, z + f[9] * e - f[7] * .18, f[11].pts))) continue;
      vs.push(te); vc.push([te, y1, 1]); own(row, [f, te, .3, vh, y0, y1, 5, cat, name, 1]);
      break;
    }
  }

  // 5) 고층 외벽 꼭대기 간판(fl 6): 6층 이상 건물에 실제로 입주한 병원,호텔,은행,백화점 등 입주 상호만 (건물명은 1층 명판), 건물당 1개
  const topB = new Set();
  for (let i = fixed, e0 = extra.length; i < placed.length && extra.length - e0 < (maxN * .25) | 0; i++) {
    if (!(i & 127)) yield;
    const row = placed[i], f = row[0], cat = row[7], name = row[8];
    if (topB.has(f[11]) || f[5] - f[2] < 17 || !TOP_RE.test(name)) continue;
    const n = signLength(name);
    if (n < 2 || n > 10) continue;
    const L = f[10], h = clamp((f[5] - f[2]) * .06, 1.2, 3.2), hw = Mmin(n * h * .42 + .5, L * .45, L * .5 - .35), yT = f[5] - .5;
    if (hw < 1.6) continue;
    const x = f[0] + f[8] * L * .5, z = f[1] + f[9] * L * .5;
    if (extra.some(e => e[6] === 6 && Math.hypot(e[0][0] + e[0][8] * e[1] - x, e[0][1] + e[0][9] * e[1] - z) < e[2] + hw + 4)) continue;
    if ([-hw, 0, hw].some(e => !pip(x + f[8] * e - f[6] * .18, z + f[9] * e - f[7] * .18, f[11].pts) || hitB(x + f[8] * e + f[6] * .25, z + f[9] * e + f[7] * .25, f[11], yT - h))) continue;
    topB.add(f[11]); extra.push([f, L * .5, hw, h, yT - h, yT, 6, cat, name, 1]);
  }

  return extra.length ? placed.concat(extra) : placed;
}

function writeSignBox(cx, cz, nx, nz, hw, yB, yT, frontD, ox, oy, W, H, idx, pos, norm, uv, indices) {
  const rx = nz, rz = -nx;
  const V = [frontD, -.02].flatMap(d => {
    const a = cx + nx * d, b = cz + nz * d;
    return [a - rx * hw, yB, b - rz * hw, a + rx * hw, yB, b + rz * hw, a + rx * hw, yT, b + rz * hw, a - rx * hw, yT, b - rz * hw];
  });
  const u0 = (ox + 4.5) / W, u1 = (ox + CW - 4.5) / W, v0 = (oy + CH - 4.5) / H, v1 = (oy + 4.5) / H;
  const su = (ox + 1.5) / W, sv = (oy + 1.5) / H;
  const F = [[0, 1, 2, 3, nx, 0, nz], [3, 2, 6, 7, 0, 1, 0], [4, 5, 1, 0, 0, -1, 0], [1, 5, 6, 2, rx, 0, rz], [4, 0, 3, 7, -rx, 0, -rz]];
  for (let fi = 0, vp = idx * VPS, io = idx * IPS; fi < 5; fi++, vp += 4, io += 6) {
    const q = F[fi], p = vp * 3, u = vp * 2;
    for (let k = 0; k < 4; k++) {
      const vi = q[k] * 3, pk = p + k * 3;
      pos[pk] = V[vi]; pos[pk + 1] = V[vi + 1]; pos[pk + 2] = V[vi + 2];
      norm[pk] = q[4]; norm[pk + 1] = q[5]; norm[pk + 2] = q[6];
    }
    if (!fi) {
      uv[u] = uv[u + 6] = u0; uv[u + 2] = uv[u + 4] = u1; uv[u + 1] = uv[u + 3] = v0; uv[u + 5] = uv[u + 7] = v1;
    } else {
      for (let k = 0; k < 8; k += 2) { uv[u + k] = su; uv[u + k + 1] = sv; }
    }
    indices[io] = vp; indices[io + 1] = vp + 1; indices[io + 2] = vp + 2;
    indices[io + 3] = vp; indices[io + 4] = vp + 2; indices[io + 5] = vp + 3;
  }
}

// ── 공용 글리프 아틀라스 기반 청크 간판 지오메트리 ──
// 간판 1개 = 판넬 상자(20정점, bar 스타일은 레일 2개 8정점) + 글자당 3겹 사각형(12정점: 앞면 + 측면 2겹 = 실제 3D 두께)
// 텍스처는 서울 전체 공용 글리프 아틀라스 1장, 재질도 1개 -> 간판 수와 무관하게 청크당 Draw Call 1, 청크 텍스처 0
const _c = new THREE.Color(), _uv = [0, 0, 0, 0], _su = [0, 0];
const lin = (hex, k = 1) => { _c.set(hex); return [_c.r * k, _c.g * k, _c.b * k]; };

// 프랜차이즈 공용 간판: 판과 글자 대표색, 실제 간판의 표기(영문 워드마크면 영문), 글자 묶음별 색, 가로 색 띠.
// 심벌 도형도 글자와 같은 아틀라스에 그린다. streamer가 public/data/sign-brands.json을 받아 setSignBrands로 넣기 전에는 기본 색을 쓴다.
// 값: [판, 글자, { t: 표기 또는 [[글자, 색], ...], s: [[아래, 위, 색], ...](판 높이 비율), w: 반폭 m, k: 글자 높이 비율, y: 글자 올림 비율, g: [[64칸 SVG 경로, 색], ...] 글자 앞 도형(겹쳐 그림) }] 또는 같은 브랜드의 다른 이름(문자열)
let BRAND_STYLE = {}, LOOK = {}; // look: colours and places of the estimated boards, from the same file
let faced = true; // off after a page that ran out of memory (koop.lean), so that the letter atlas stays small
export const setSignFaces = on => { faced = on; };
export const setSignBrands = (o, look) => {
  if (look?.homely) [HOMELY, KIND, NEON] = [RegExp(look.homely), RegExp(`(${look.kinds})$`), RegExp(look.neon)];
  if (look) LOOK = { ...look, rooms: look.rooms.map(r => r.map((v, i) => i > 1 ? RegExp(v, 'i') : v)), rules: look.faces?.rules.map(([r, p]) => [RegExp(r, 'i'), p]), trades: look.trades?.map(([r, ...t]) => [RegExp(r, 'i'), ...t]) };
  setBaseFace(LOOK.faces?.sets[8]);
  BRAND_STYLE = {};
  for (const k in o) {
    const b = typeof o[k] === 'string' ? o[o[k]] : o[k], d = b?.[2];
    if (!b) continue;
    if (d?.t && !d.ch) {
      d.ch = []; d.co = [];
      for (const r of typeof d.t === 'string' ? [[d.t]] : d.t) for (const c of r[0]) { d.ch.push(c); d.co.push(r[1] || b[1]); }
    }
    BRAND_STYLE[k] = b;
  }
};

// Paint of boards, letters and accents: `look.boards` in public/data/sign-brands.json, after boards on nine Seoul streets (road view, June 2026).
// Two in three are white or charcoal, colours are the muted ones of acrylic and film in daylight. picks: which boards a trade has, the last for pharmacies.
const PLAIN = ['#efeeea', '#1f2022', '#a5231f'], WIN_C = ['#f1eee6', '#f1eee6', '#dcb650', '#f1eee6', '#c04a40', '#f1eee6'];
const boardOf = (h, row = 1) => LOOK.boards?.[parseInt(LOOK.picks[row][h % LOOK.picks[row].length], 36)] || PLAIN;
// 위층 판과 글자 색(추정). 흰 바탕이 가장 흔하고 약간 바랜 색.
const flex = () => LOOK.flex || [['#efeeea', '#1f3a66']];
// 채널 글자를 받치는 갈바 판과 글자 색(추정)
const trays = () => LOOK.tray || [['#293643', '#f8f6f0']];
// The board and letters seen on the road view at that shop front, [board, letters, raised], or false. Found by place (public/props-ext/street-boards.js),
// so an invented shop hangs in the real colours of its front as well. A brand keeps its own look.
let paintAt = null;
export const setSignBoards = f => { paintAt = f; };
// Streets whose signs are recorded one by one (public/props-ext/street-signs.js): { place, hidden, draw }
let realSigns = null;
export const setRealSigns = m => { realSigns = m?.place ? m : null; };
const seen = it => { const f = it[0]; return it.paint ??= !!paintAt && !it[10] && !BRAND_STYLE[it[8]] && it[6] === 1 && paintAt(f[0] + f[8] * it[1], f[1] + f[9] * it[1], f[6], f[7]) || false; };
// Streets of small cafes and studios: Seongsu, Yeonnam, Hannam, Garosu-gil, Seochon, Mangwon as [x, z, radius] in metres. Six boards in ten there
// (estimate; one in twelve elsewhere) are plain sheet, wood or plaster with small single letters set apart on it. Places and colours: `look` in public/data/sign-brands.json, eight sheets.
function calm(it) {
  const name = it[8];
  if (!LOOK.sheets || seen(it) || pharmacy(it[7], name) || /분식|떡볶|국밥|식당|의원$|부동산/.test(name)) return false;
  const roll = (hashStr(name) >>> 16) % 100;
  if (roll < 8 || roll >= 60) return roll < 8;
  const f = it[0];
  for (const c of LOOK.at) if (Mhy(f[0] - c[0], f[1] - c[1]) < c[2]) return true;
  return false;
}
const TOP_RE = /(병원|호텔|웨딩홀|백화점|증권|컨벤션)$|^.{2,4}은행$/;

// What stands beside the name on a street board: a small line with the trade and its picture. Trade words only, taken from the name
// itself, never an invented slogan, menu, price or telephone number. Which layout a shop chose is an estimate.
const POLE = /이발|이용원|이용소|바버|미용실|헤어/;
const tradeOf = name => faced && !BRAND_STYLE[name] && !/(PC|피씨|게임|키즈|만화|스터디|애견|고양이).*카페/i.test(name) && LOOK.trades?.find(r => r[0].test(name));
// What a board is made of (estimate): 1 ribbed steel sheet, 2 planks. Both are unlit: raised letters and small lamps above do that.
// The value is also the glow code by which lettering.0.glsl knows the board.
const SHEET = [0, .461, .472], RIBS = [['#2b2e33', '#f4f1e8'], ['#e2e0d9', '#23262b'], ['#3c4046', '#f0c23a'], ['#26382f', '#f4f1e8'], ['#55402f', '#f6ecd6'], ['#7f8286', '#fbf8f2']];
// From look in sign-brands.json: names of homely shops, which like wood, and the kind of shop at the end of a name,
// which sign painters set apart: 'Mangwon' small, 'gamjatang' large.
let HOMELY = /^$/, KIND = HOMELY, NEON = HOMELY; // NEON: open late, with brighter letters
function layoutOf(it) {
  const [f, , , , , , fl, cat, name] = it;
  if (it[13] === SLIM || cat === 9 && !faced) return null;
  if (!faced || !name || fl !== 1 || !f[12] || it[10] || BRAND_STYLE[name] || pharmacy(cat, name) || calm(it)) return null;
  const h = hashStr(name), t = tradeOf(name), m = (h >>> 24) % 16, own = seen(it), sheet = own ? 0 : HOMELY.test(name) ? m < 6 ? 2 : m < 8 ? 1 : 0 : m < 4 ? 1 : 0;
  const v = h >>> 18, ink = own ? !own[2] : !sheet && v % 5 < 3; // ink: printed film, no raised letters
  const o = { sheet, ink, edge: ink && v % 9 < 1, icon: t ? '\x07' + t[1] : '', sub: t ? t[v & 32 ? 2 : 3] : '', split: v % 4, right: v & 64, from: headOf(it.lettering || name) };
  const r = v % 16;
  // Raised letters on sheet or planks stand alone or with one small line. A film can carry a tag, strips, rows of trade words and an emblem.
  o.k = sheet ? [0, 1, 7, 10][v % 4] : [0, 1, 0, 10, 3, 4, 9, 2, 0, 1, 3, 10, 6, 9, 7, 5][r];
  if (o.k === 3 && !(o.from > 1 && o.from < 5)) o.k = o.from ? 0 : 1;
  if (!t) o.k = [0, 0, 5, 3, 10, 0, 6, 0, 8, 0, 10][o.k];
  if (o.k === 3 && !(o.from > 1 && o.from < 5)) o.k = 10;
  if (o.k === 9 && !/^\S\S+ (?!됩)\S\S/.test(o.sub)) o.k = 1;
  return o;
}
// Letters before the kind of shop at the end of a name: 2 in 'Mangwon gamjatang'. 0 when there is none.
const headOf = name => { const k = KIND.exec(name)?.[0]; return k && k.length < name.length ? [...name].length - [...k].length : 0; };
// Room between the letters as a share of their height. Short names are often set wide apart (estimate).
const loose = name => { const n = [...name].length, m = mix(name) >>> 5; return (n < 5 ? [0, .06, .16, .3, .1, .42] : n < 8 ? [0, 0, .05, .12, .2] : [0, 0, .04])[m % (n < 5 ? 6 : n < 8 ? 5 : 3)]; };
// Slanted letters, for garages, phones and sport more than for others.
const leaning = name => (mix(name) >>> 11) % (/폰|통신|모터스|카센|타이어|PC|피씨|골프|헬스|스포츠|배달/.test(name) ? 3 : 24) ? 0 : .2;

function signStyle(it) {
  const [f, , , , , , fl, cat, name] = it, br = it[10] || BRAND_STYLE[name];
  // 건물 명판: 짙은 석재,금속 판에 황동 글자, 밤에도 거의 안 빛남
  if (name === 'OSULLOC' && it[10] && fl === 1) return { style: 'bar', face: '#ffffff' };
  if (fl === 7) return { style: 'halo', bg: '#45484d', face: '#ead7a0', accent: '#45484d' };
  if (fl === 6) return { style: 'bar', face: br ? (parseInt(br[0].slice(1, 3), 16) > 200 ? br[1] : br[0]) : '#f8f6f0' };
  if (br) return { style: 'panel', bg: br[0], face: br[1], accent: br[1], sp: br[2] };
  const h = hashStr(name);
  if (fl === 1 && f[25] && !pharmacy(cat, name)) return { style: 'win', face: LOOK.pane?.[h % 4] || PLAIN[0], bare: 1 }; // letters stuck on the glass
  const own = fl === 1 && seen(it);
  if (own) return { style: 'panel', plain: 1, bg: own[0], face: own[1], accent: own[1] };
  // 위층 유리에는 시트 글자를, 외벽 띠에는 알루미늄 테두리 판을 붙인다.
  if ((fl === 2 || fl === 3) && cat !== 1 && cat !== 5 && h % 5 < 3) {
    // Keep the palette index unsigned.
    if (!onBand(it)) return { style: 'win', face: WIN_C[h % WIN_C.length], accent: WIN_C[(h >>> 3) % WIN_C.length] };
    const [bg, face] = flex()[(h >>> 5) % flex().length];
    return { style: 'panel', flat: 1, bg, face };
  }
  const sm = h % 12, clean = !f[12] || fl >= 2;
  if (fl === 1 && !clean && calm(it)) {
    const [bg, face] = LOOK.sheets[(h >>> 7) % 8];
    // Brown boards are planks, some of the greys folded steel.
    const em = !faced ? 0 : /^#(6d4a35|7b3f2c)$/.test(bg) ? SHEET[2] : h & 4096 ? SHEET[1] : 0;
    return { style: 'panel', calm: 1, plain: 1, bg, face, em };
  }
  if (clean && sm < 9) {
    if (backedLetters(it)) return { style: 'bar', face: cat === 2 ? '#eefaf4' : h & 8 ? '#faf3e2' : '#f8f6f0' };
    const [tray, face] = trays()[(h >>> 9) % trays().length];
    return { style: 'bar', tray, face };
  }
  const made = layoutOf(it);
  if (made?.sheet) {
    const set = made.sheet === 1 ? RIBS : LOOK.planks, [bg, face] = set[(h >>> 7) % set.length];
    return { style: 'panel', plain: 1, bg, face, em: SHEET[made.sheet], accent: face };
  }
  // Separate bits choose the board, colour and underline.
  const plain = Mfl(it[1] * 8) % 4 > 0, tone = h >>> 8, rx = pharmacy(cat, name);
  if (clean ? sm < 11 : sm >= 10) return { style: 'halo', bg: HALO_BG[tone % HALO_BG.length],
    face: '#f4e8ce', plain, accent: rx ? '#12b886' : cat ? '#7aa2c8' : '#d4a359' };
  const [bg, face, accent] = boardOf(tone, rx ? 6 : cat < 6 ? cat : 5);
  return { style: 'panel', bg, face, plain, accent: rx ? '#1b6b47' : accent };
}

export function signMount(it) {
  if (it.trimMount) return it.trimMount;
  if (it[6] === 5 && it[0][24]) return it[0][24][0] / 100;
  return it[0][it[6] === 1 || it[6] === 7 ? 20 : 19] || 0;
}

// On a projecting lobby sign the mullions are visible through
// ordinary rails, sometimes in the same pale finish as the text.
function backedLetters(it) {
  return it[0][11]?.glassLobby && signMount(it) > 0;
}

// Upper boards of an ordinary windowed wall (the worker gives such walls a row count).
function onBand(it) {
  const f = it[0];
  return (it[6] === 2 || it[6] === 3) && f[11]?.fl > 0 && !f[11].glassLobby && f[19] === undefined;
}

const lampCount = hw => hw > 1.3 ? 3 : hw > .9 ? 2 : 0;
// Shapes count their own faces: a run without a buffer and without letters.
const DRY = { dry: 1, v: 0, i: 0 }, BLANK = { glyph: () => 1, adv: () => .9, uv() {}, solidUv() {}, word: () => [1, 60, 40], wordUv() {}, run: c => c };

// tally and until: count for a while, answer null and go on from there at the next call.
export function countSignVerts(items, tally = { at: 0, quads: 0 }, until = Infinity) {
  let { at, quads } = tally;
  for (; at < items.length; at++) {
    if (until < Infinity && at > tally.at && !(at & 7) && performance.now() >= until) { tally.at = at; tally.quads = quads; return null; }
    const it = items[at];
    let n = 0;
    if (it[12] === 3) { quads += 20; continue; }
    if (it.real) { DRY.v = DRY.i = 0; bakeGlyphSign(DRY, it, BLANK); quads += DRY.v / 4; continue; }
    if (it[12] || it[13] > 3 || layoutOf(it)) { DRY.v = DRY.i = 0; bakeGlyphSign(DRY, it, BLANK); quads += DRY.v / 4; continue; }
    const S = it[6] === 5 ? null : signStyle(it), sp = S?.sp;
    for (const ch of sp?.ch || it.lettering || it[8]) if (ch !== ' ') n++;
    if (!S) { quads += ARMS + (roundBlade(it) ? 22 : 6) + n * 2; continue; }
    const { style, flat, tray, plain } = S;
    if (style === 'win') { quads += n + (S.bare ? 0 : 1) + (backedLetters(it) ? 1 : 0); continue; }
    if (S.calm && S.em) quads += 5 * lampCount(it[2]);
    const bar = style === 'bar', backed = bar && backedLetters(it);
    const board = flat || bar && (tray || backed) ? 5 : bar ? 2 : sp ? 5 + (sp.s?.length || 0) : plain ? 5 : 6;
    const deep = flat ? 1 : tray && !backed ? trayLayers(it) : bar && !tray ? 3 : 2;
    quads += board + n * deep + (pharmacy(it[7], it[8]) ? 2 : 0);
  }
  return [quads * 4, quads * 6];
}
// Every other tray on an upper floor has letters cut from thin sheet, without returns. At street level the letters stand clear of the
// window frames of a modelled front.
const trayLayers = it => it[6] === 1 || hashStr(it[8]) >>> 13 & 1 ? 2 : 1;

// 정면과 측면은 세로로 선 사각형이다. 위아래 마개는 뒤쪽 두 점까지 준다.
function face(B, nx, ny, nz, u, col, em, y0, y1, x0, z0, x1, z1, x2 = x1, z2 = z1, x3 = x0, z3 = z0) {
  const v = B.v, I = B.idx, o = B.i;
  if (B.dry) { B.v += 4; B.i += 6; return; }
  const half = B.half, R = half && toHalf(col[0]), G = half && toHalf(col[1]), L = half && toHalf(col[2]), E = half && toHalf(em);
  for (let k = 0; k < 4; k++) {
    const p = (v + k) * 3, t = (v + k) * 2;
    B.pos[p] = k === 0 ? x0 : k === 1 ? x1 : k === 2 ? x2 : x3;
    B.pos[p + 1] = k < 2 ? y0 : y1;
    B.pos[p + 2] = k === 0 ? z0 : k === 1 ? z1 : k === 2 ? z2 : z3;
    const n = (v + k) * 4;
    B.norm[n] = Math.round(nx * 127); B.norm[n + 1] = Math.round(ny * 127); B.norm[n + 2] = Math.round(nz * 127); B.norm[n + 3] = age;
    if (half) { half[n] = R; half[n + 1] = G; half[n + 2] = L; half[n + 3] = E; }
    else { B.col[p] = col[0]; B.col[p + 1] = col[1]; B.col[p + 2] = col[2]; B.em[v + k] = em; }
    B.uv[t] = u[u.length === 4 && (k === 1 || k === 2) ? 2 : 0] * 65535 + .5;
    B.uv[t + 1] = u[u.length === 4 && k < 2 ? 3 : 1] * 65535 + .5;
  }
  I[o] = v; I[o + 1] = v + 1; I[o + 2] = v + 2; I[o + 3] = v; I[o + 4] = v + 2; I[o + 5] = v + 3;
  B.v += 4; B.i += 6;
}

// The white patch of the atlas is 32 px wide. Boards that show their edge use the inner 30.
const _fr = [0, 0, 0, 0], ALU = '#8b9094', ARMS = 6;
function frameUv(atlas) {
  atlas.solidUv(_su);
  _fr[0] = _su[0] * 17 / 32; _fr[1] = _su[1] * 17 / 32; _fr[2] = _su[0] * 47 / 32; _fr[3] = _su[1] * 47 / 32;
}

// 사각형 1장(벽 법선 방향 평면): 중심(cx,cz), 오른쪽 r, 수평 오프셋 x0..x1, 높이 y0..y1, 깊이 d
function quad(B, cx, cz, nx, nz, d, x0, x1, y0, y1, u, col, em) {
  const x = cx + nx * d, z = cz + nz * d;
  face(B, nx, 0, nz, u, col, em, y0, y1, x + nz * x0, z - nx * x0, x + nz * x1, z - nx * x1);
}

// 판넬 상자 5면(앞,위,아래,좌,우). 뒷면은 외벽에 0.02m 묻힘
// framed: spreads the white cell over the front, from which the shader draws an aluminium edge (lettering.1.glsl)
function box(B, cx, cz, nx, nz, hw, yB, yT, frontD, col, side, em, framed) {
  const dx = nz * hw, dz = -nx * hw, fx = cx + nx * frontD, fz = cz + nz * frontD;
  const bx = cx - nx * .02, bz = cz - nz * .02;
  const ax = fx - dx, az = fz - dz, rx = fx + dx, rz = fz + dz;
  const lx = bx - dx, lz = bz - dz, ex = bx + dx, ez = bz + dz;
  face(B, nx, 0, nz, framed ? _fr : _su, col, em, yB, yT, ax, az, rx, rz);
  face(B, 0, 1, 0, _su, side, 0, yT, yT, ax, az, rx, rz, ex, ez, lx, lz);
  face(B, 0, -1, 0, _su, side, 0, yB, yB, lx, lz, ex, ez, rx, rz, ax, az);
  face(B, nz, 0, -nx, _su, side, 0, yB, yT, rx, rz, ex, ez);
  face(B, -nz, 0, nx, _su, side, 0, yB, yT, lx, lz, ax, az);
}

// Letter pitch and half width of a blade in metres. Every maker cuts them to another size (estimate). Towers and walls of modelled buildings keep the first size, which was fitted to them.
const BLADES = [[.44, .31], [.36, .25], [.52, .37], [.44, .31], [.4, .34], [.36, .29]];
const cutBlade = f => f[11]?.fl > 0 && f[11].fl < 10 && !f[11].glassLobby && f[19] === undefined && !f[22] && !f[23];
const roundBlade = it => cutBlade(it[0]) && !BRAND_STYLE[it[8]] && (mix(it[8]) >>> 9) % 4 < 1; // round corners
const blade = (f, name) => BLADES[cutBlade(f) ? (hashStr(name) >>> 13) % 6 : 0];

// 돌출 세로 간판: 외벽에서 0.12m 띄워 직각으로 0.62m 내민 두께 17cm 등상자(치수 추정), 위아래 철물 두 개, 글자는 위에서 아래로 양면
function bakeVertical(B, it, atlas) {
  const [f, t, , vh, yB, yT, , , name] = it, nx = f[6], nz = f[7], tx = f[8], tz = f[9];
  // Extend the back of a projecting panel to its support. Do not
  // change its lettering or the original shop position used for lookup.
  const mount = signMount(it), [pitch, wide] = blade(f, name), half = f[22] || wide;
  const out = .12 + half + mount, cx = f[0] + tx * t + nx * out, cz = f[1] + tz * t + nz * out, th = .17;
  frameUv(atlas);
  // Upright boxes are mostly charcoal or white too, a few in the shop's colour
  const br = BRAND_STYLE[name], h = hashStr(name), [bg, ink] = br || seen(it) || boardOf(h >>> 3, 7);
  const bgC = lin(bg), faceC = lin(ink);
  // box는 (법선 n', 반폭 축 r'=(n'z,-n'x))로 그리므로 n'=외벽 접선, r'=±외벽 법선이 됩니다
  const round = roundBlade(it);
  if (round) { const cols = rounded(half, yB, yT, .15); slab(B, cx, cz, tx, tz, th / 2, th, cols, bgC, lin(ALU), .5); slab(B, cx, cz, -tx, -tz, th / 2, 0, cols, bgC, bgC, .5); }
  else box(B, cx - tx * (th * .5 - .02) - nx * mount / 2, cz - tz * (th * .5 - .02) - nz * mount / 2,
    tx, tz, half + mount / 2, yB, yT, th - .02, bgC, lin(ALU), .5, true);
  // Two steel arms from the wall into the box, seen from both sides and from above.
  const steel = lin('#4c5054'), ax = f[0] + tx * t + nx * .06, az = f[1] + tz * t + nz * .06;
  for (const y of [yB + .16, yT - .22]) {
    for (const s of [1, -1]) quad(B, ax, az, tx * s, tz * s, .03, -.07, .07, y, y + .06, _su, steel, 0);
    // One plate across the wall carries each arm.
    quad(B, ax - nx * .06, az - nz * .06, nx, nz, .012, -.1, .1, y - .06, y + .12, _su, steel, 0);
  }
  if (!round) quad(B, cx, cz, -tx, -tz, th * .5, -half, half, yB, yT, _fr, bgC, .5); // 뒷면(box는 5면만 그림)
  const chars = letters(it);
  if (!chars.length) return;
  // Keep the glyph quad inside the narrower face on both sides.
  const g = Mmin(pitch * .91, (vh - .3) / chars.length, half * 1.45), q = g / .78;
  for (const [sx, sz, d] of [[tx, tz, th * .5 + .004], [-tx, -tz, th * .5 + .004]]) {
    for (let k = 0; k < chars.length; k++) {
      if (chars[k] === ' ') continue;
      const s = atlas.glyph(chars[k]), yc = yT - .15 - g * (k + .5);
      if (!s) continue;
      atlas.uv(s, _uv);
      quad(B, cx, cz, sx, sz, d, -q * .5, q * .5, yc - q * .5, yc + q * .5, _uv, faceC, NEON.test(name) ? 2 : 1);
    }
  }
}

// ── Shapes ──
// Not every shop has a full box over its window (shares and sizes are estimates). it[13]: 0 box, 1 band over the whole front, 2 slim strip,
// 3 tall box, 4 letters alone on the wall, 5 rounded ends, 6 arch, 7 disc with letters beside it, 8 slanted ends, 9 a tile for each letter, 10 gable.
// On the road view three boards in four are plain rectangles from pillar to pillar and most others letters on the wall. Cut shapes are rare.
const SLIM = 2, FORMS = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 2, 3, 4, 4, 4, 4, 4, 4, 4, 4, 4, 4, 0, 5, 7, 0, 9];
const mix = name => Math.imul(hashStr(name) ^ 0x5bd1e995, 0x9e3779b1) >>> 0;
function formOf(cat, name) {
  if (pharmacy(cat, name)) return 0;
  const form = FORMS[(mix(name) >>> 8) % 40], n = [...name].length;
  if (form === 5 && mix(name) >>> 14 & 1) return n > 7 ? 0 : 6 + (mix(name) >>> 15 & 1) * 4;
  return form === 7 && !tradeOf(name) ? 5 : form === 9 && (n < 2 || n > 5 || name.includes(' ')) || (form === 6 || form === 10) && n > 7 ? 4 : form;
}
// On upper floors: a box, letters alone, round or slanted ends, tiles.
const upperForm = (cat, name) => pharmacy(cat, name) ? 0 : [0, 0, 0, 0, 0, 0, 0, 4, 4, 4, 4, 0, mix(name) & 1 ? 5 : 0][(mix(name) >>> 8) % 13];
// How worn a sign is, 1 to 127 (estimate): one in six is new, one in six very old. Signs of one building tend to be of an age,
// chains change theirs sooner. The surface shader draws the rest (lettering.1.glsl).
let age = 0;
const ageOf = (f, name) => {
  const h = mix(name) / 4294967296, p = f[11]?.pts, b = p ? (Mabs(Math.sin(p[0] * 12.9898 + p[1] * 78.233)) * 43758.5453) % 1 : h, a = .65 * h + .35 * b;
  return Mrd(127 * (BRAND_STYLE[name] ? .1 + .35 * a : clamp(a * a * .95 + .03, .08, 1)));
};
// Place of a board of this form in a free width of 2 * W round the height y: [offset along the wall, half width, bottom, top].
function fitForm(form, W, y, name) {
  const m = mix(name), n = [...name].length, r = (m >>> 16) % 4, side = (m >>> 20) % 3 - 1;
  let h = [.76, .86, .94, 1.02][r], hw = W * (m & 4096 ? 1 : .94), dy = .02;
  if (form === 1) { h = 1.08 + r * .05; hw = W; dy = .06; }
  else if (form === 2) { h = .36 + r * .04; hw = W * (.62 + r * .12); dy = r & 1 ? .12 : -.08; }
  else if (form === 3) { h = 1.02 + r * .06; hw = Mmin(W, .75 + n * .13); dy = .12; }
  else if (form === 4) { h = [.36, .44, .54, .66][r]; hw = n * h * (.48 + loose(name) * .5) + .08; }
  else if (form === 5) { h = [.5, .6, .7, .82][r]; hw = n * h * .32 + h * .5; }
  else if (form === 6 || form === 10) { h = 1.06 + r * .06; hw = Mmax(.72, n * .19 + .3); dy = .16; }
  else if (form === 7) { h = .84 + r * .1; hw = h * .5 + .06 + n * .25; dy = .1; }
  else if (form === 8) { h = .54 + r * .08; hw = n * h * .34 + .35; }
  else if (form === 9) { h = Mmin(.56 + r * .08, W * 1.8 / n); hw = n * h * .56; }
  hw = clamp(hw, Mmin(W, .6), W);
  return [side * (W - hw), hw, y + dy - h / 2, y + dy + h / 2];
}
// What hangs beside the board: 1 square box, 2 round box, 3 barber pole, 4 the picture of the trade on an iron arm, 5 arched board, 6 upright box with round ends.
function hungOf(cat, name) {
  if (POLE.test(name)) return 3;
  if (pharmacy(cat, name)) return 1;
  const k = (mix(name) >>> 22) % 20;
  return k < 9 ? 1 : k < 12 ? 2 : k < 13 && tradeOf(name) ? 4 : k < 14 ? 5 : 6;
}

// A plate cut to an outline: columns [x, bottom, top] from left to right, with a rim th deep behind the face. flat: the bottom is one straight edge.
function slab(B, cx, cz, nx, nz, d, th, cols, col, side, em, flat) {
  const at = (x, o) => [cx + nx * o + nz * x, cz + nz * o - nx * x], set = (v, ys) => { if (!B.dry) ys.forEach((y, i) => { B.pos[(v + i) * 3 + 1] = y; }); };
  const strip = (x0, y0, x1, y1, up) => { // rim along one side of the outline
    const L = Mhy(x1 - x0, y1 - y0) || 1, a = (y0 - y1) / L * up, b = (x1 - x0) / L * up, v = B.v, P = [at(x0, d), at(x1, d), at(x1, d - th), at(x0, d - th)];
    if (up < 0) P.reverse();
    face(B, nz * a, b, -nx * a, _su, side, 0, 0, 0, ...P[0], ...P[1], ...P[2], ...P[3]);
    set(v, up < 0 ? [y0, y1, y1, y0] : [y0, y1, y1, y0]);
  };
  for (let i = 1; i < cols.length; i++) {
    const [x0, a0, b0] = cols[i - 1], [x1, a1, b1] = cols[i], v = B.v;
    face(B, nx, 0, nz, _su, col, em, 0, 0, ...at(x0, d), ...at(x1, d));
    set(v, [a0, a1, Mmax(b1, a1 + .001), Mmax(b0, a0 + .001)]);
    if (!th) continue;
    strip(x0, b0, x1, b1, 1);
    if (!flat) strip(x0, a0, x1, a1, -1);
  }
  if (!th) return;
  const A = cols[0], Z = cols[cols.length - 1];
  if (flat) strip(A[0], A[1], Z[0], Z[1], -1);
  for (const [c, e] of [[A, -1], [Z, 1]]) if (c[2] - c[1] > .02) {
    const p = at(c[0], e > 0 ? d : d - th), q = at(c[0], e > 0 ? d - th : d);
    face(B, nz * e, 0, -nx * e, _su, side, 0, c[1], c[2], ...p, ...q);
  }
}
// Outlines, all as columns. e: how far inside the edge.
function outline(form, hw, lo, hi, e = 0, sides = 8) {
  const w = hw - e, a = lo + e, b = hi - e, r = (b - a) / 2, m = (a + b) / 2, out = [];
  if (form === 5) { for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const q = (s < 0 ? k : 2 - k) * Math.PI / 4, y = Math.sin(q) * r; out.push([s * (w - r + Math.cos(q) * r), m - y, m + y]); } }
  else if (form === 6) for (let k = 0; k <= 8; k++) { const x = -Math.cos(k * Math.PI / 8); out.push([x * w, a, a + (b - a) * (.55 + .45 * Math.sqrt(1 - x * x))]); }
  else if (form === 10) out.push([-w, a, a + (b - a) * .62], [0, a, b], [w, a, a + (b - a) * .62]);
  else if (form === 8) { const s = Mmin(w * .4, (b - a) * .42); out.push([-w, a, a + .001], [-w + s, a, b], [w - s, a, b], [w, b - .001, b]); }
  else for (let k = 0; k <= sides; k++) { const q = k * Math.PI / sides; out.push([-Math.cos(q) * w, m - Math.sin(q) * r, m + Math.sin(q) * r]); } // round
  return out;
}

// A rectangle with round corners of radius r.
function rounded(w, lo, hi, r) {
  const out = [];
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const q = (s < 0 ? k : 2 - k) * Math.PI / 4, x = s * (w - r + Math.cos(q) * r), y = r - Math.sin(q) * r; out.push([x, lo + y, hi - y]); }
  return out;
}

// A name in one or two lines, for boards that are taller than wide.
const rows = chars => { const c = chars.filter(v => v !== ' '), m = c.length > 3 ? Math.ceil(c.length / 2) : 9; return [c.slice(0, m), c.slice(m)].filter(v => v.length); };

// Raised letters in one line in the middle of (xc, y), squeezed into w. layers: [distance from the wall, colour, glow] from front to back.
function raised(B, cx, cz, nx, nz, xc, w, y, h, chars, atlas, layers, gap) {
  for (const [d, col, em] of layers) line(B, cx, cz, nx, nz, d, xc, w, y, h, chars, atlas, col, em, gap);
}

function bakeForm(B, it, atlas) {
  const [f, t, hw, h, yB, yT, , , name, , , , , form] = it, nx = f[6], nz = f[7], cx = f[0] + f[8] * t, cz = f[1] + f[9] * t, m = mix(name), y = (yB + yT) / 2, D = (it.trimMount || f[20] || 0) + .02;
  frameUv(atlas);
  const [bg, ink] = boardOf(m >>> 4), wood = HOMELY.test(name) && (form === 6 || form === 10) ? LOOK.planks[m % LOOK.planks.length] : null;
  const bgC = lin(wood ? wood[0] : bg), inkC = lin(wood ? wood[1] : ink), dark = lin('#26272a'), chars = letters(it), tr = tradeOf(name), icon = tr && '\x07' + tr[1], sub = tr && tr[m & 64 ? 2 : 3];
  const lit = NEON.test(name) ? 2 : 1, glow = wood ? 0 : .45;
  // Letters alone stand on pins: a bright face before a slightly larger dark one, which keeps them clear of any wall.
  const alone = (xc, w, yc, lh) => {
    const pale = lin(['#f1eee6', '#f1eee6', '#d9b65c', '#d65a4c', '#e4dcc8', '#f1eee6'][(m >>> 10) % 6]);
    raised(B, cx, cz, nx, nz, xc, w, yc, lh, chars, atlas, [[D + .07, pale, lit], [D + .05, dark, -1]], form === 4 ? loose(name) : 0);
  };
  if (form === 4) {
    const two = sub && m & 128 && h > .48;
    alone(0, hw * 2, y + (two ? h * .12 : 0), two ? h * .78 : h);
    if (two) small(B, cx, cz, nx, nz, D + .05, 0, hw * 1.5, yB + h * .06, h * .2, sub, atlas, lin('#e9e4d8'));
    return;
  }
  if (form === 9) { // a tile for each letter, every other one a little higher
    const s = h * .94, step = hw * 2 / chars.length, flip = m & 32;
    chars.forEach((c, k) => {
      const u = -hw + step * (k + .5), yc = y + (m & 256 ? (k & 1 ? .05 : -.05) : 0), odd = flip && k & 1, a = odd ? inkC : bgC, x = cx + nz * u, z = cz - nx * u;
      if (!(m >>> 9 & 3)) slab(B, x, z, nx, nz, D + .12, .12, outline(0, s / 2, yc - s / 2, yc + s / 2, 0, 5), a, lin(odd ? ink : bg, .45), .45);
      else box(B, x, z, nx, nz, s / 2, yc - s / 2, yc + s / 2, D + .12, a, lin(odd ? ink : bg, .45), .45);
      line(B, x, z, nx, nz, D + .126, 0, s * .84, yc, s * .74, [c], atlas, odd ? bgC : inkC, 1);
    });
    return;
  }
  if (form === 7) { // a disc at one end, the name beside it without a board
    const e = m & 32 ? 1 : -1, r = h / 2, u = e * (hw - r), x = cx + nz * u, z = cz - nx * u;
    slab(B, x, z, nx, nz, D + .13, .13, outline(0, r, yB, yT), bgC, lin(ink, .6), .5);
    line(B, x, z, nx, nz, D + .14, 0, r * 1.3, y, r * 1.15, [icon || chars[0]], atlas, inkC, 1);
    const w = hw * 2 - h - .06;
    if (w > .3) alone(-e * (r + .03), w, y, Mmin(.62, h * .6));
    return;
  }
  // Rounded, arched, slanted and gabled boards with a line round the edge.
  slab(B, cx, cz, nx, nz, D + .13, .15, outline(form, hw, yB, yT), form === 8 ? bgC : inkC, lin(wood ? wood[0] : bg, .42), glow, form === 6 || form === 10);
  if (form !== 8) slab(B, cx, cz, nx, nz, D + .134, 0, outline(form, hw, yB, yT, form === 5 ? .035 : .045), bgC, bgC, glow ? .5 : 0);
  const tall = form === 6 || form === 10, d = D + .14, w = tall ? hw * 1.66 : form === 5 ? hw * 2 - h * .62 : hw * 2 - h * .8;
  const face = [[wood ? d + .03 : d, inkC, wood ? .5 : lit]];
  if (wood) face.push([d + .004, lin('#1d130c'), 0]);
  if (tall) {
    const c = Mmin(hw * .9, h * .34), two = icon ? [chars] : rows(chars);
    if (icon) line(B, cx, cz, nx, nz, d, 0, c * 1.3, yB + h * .66, c, [icon], atlas, inkC, wood ? .5 : 1);
    two.forEach((q, i) => raised(B, cx, cz, nx, nz, 0, i || two.length < 2 ? w : w * .82, yB + h * (icon ? .29 : two.length < 2 ? .42 : i ? .24 : .57), h * (icon || two.length > 1 ? .32 : .44), q, atlas, face));
  } else raised(B, cx, cz, nx, nz, 0, w, y, h * .6, chars, atlas, face);
}

// Hung beside the board: it[12] 4 to 6, see hungOf. Written on both sides, the outer end within 1 m of the wall.
function bakeHung(B, it, atlas) {
  const [f, t, , s, yB, yT, , , name, , , , shape] = it, nx = f[6], nz = f[7], tx = f[8], tz = f[9], m = mix(name);
  frameUv(atlas);
  const wide = shape === 6 ? .2 : Mmin(.39, s * .45), out = .16 + wide, cx = f[0] + tx * t + nx * out, cz = f[1] + tz * t + nz * out, x0 = f[0] + tx * t, z0 = f[1] + tz * t, iron = lin('#1b1c1e');
  const tr = tradeOf(name), icon = tr && '\x07' + tr[1], [bg, ink] = seen(it) || (HOMELY.test(name) ? LOOK.planks[m % LOOK.planks.length] : boardOf(m >>> 4)), bgC = lin(bg), inkC = lin(ink), chars = letters(it).filter(c => c !== ' ');
  // The arm over it with a stay below, and the plate on the wall.
  const arm = (y, len) => { for (const e of [1, -1]) quad(B, x0 + nx * len / 2, z0 + nz * len / 2, tx * e, tz * e, .012, -len / 2, len / 2, y, y + .035, _su, iron, 0); quad(B, x0, z0, nx, nz, .02, -.05, .05, y - .16, y + .1, _su, iron, 0); };
  if (shape === 4) { // the picture itself, cut from sheet
    arm(yT - .03, out + wide * .8);
    const pale = lin(['#f1eee6', '#d9b65c', '#e4dcc8', '#f1eee6'][m % 4]);
    for (const e of [1, -1]) { line(B, cx, cz, tx * e, tz * e, .03, 0, wide * 1.6, (yB + yT) / 2 - .03, Mmin(s * .9, wide * 1.6), [icon], atlas, pale, 1.4); line(B, cx, cz, tx * e, tz * e, .024, 0, wide * 1.6, (yB + yT) / 2 - .03, Mmin(s * .9, wide * 1.6), [icon], atlas, iron, -1); }
    return;
  }
  const lo = shape === 6 ? yB : yB + .02, hi = shape === 6 ? yB + s * 1.5 : yT - .1, th = shape === 6 ? .07 : .03, cols = [];
  if (shape === 5) { arm(yT - .03, out + wide * .8); cols.push(...outline(6, wide, lo, hi)); }
  else {
    for (const y of [lo + .22, hi - .26]) for (const e of [1, -1]) quad(B, x0 + nx * .09, z0 + nz * .09, tx * e, tz * e, .02, -.1, .1, y, y + .04, _su, iron, 0);
    for (let k = 0; k <= 4; k++) { const x = -Math.cos(k * Math.PI / 4), c = Math.sqrt(1 - x * x) * wide; cols.push([x * wide, lo + wide - c, hi - wide + c]); }
  }
  slab(B, cx, cz, tx, tz, th, th * 2, cols, bgC, lin(bg, .45), shape === 6 ? .5 : 0, shape === 5);
  slab(B, cx, cz, -tx, -tz, th, 0, cols, bgC, bgC, shape === 6 ? .5 : 0);
  for (const e of [1, -1]) {
    const o = [B, cx, cz, tx * e, tz * e, th + .005];
    if (shape === 5) {
      if (icon) line(...o, 0, wide * 1.3, lo + (hi - lo) * .6, (hi - lo) * .42, [icon], atlas, inkC, .5);
      const two = icon ? chars.length > 5 ? [] : [chars] : rows(chars.slice(0, 8));
      two.forEach((q, i) => line(...o, 0, wide * (i ? 1.7 : 1.5), lo + (hi - lo) * (icon ? .2 : two.length < 2 ? .42 : i ? .26 : .58), (hi - lo) * (icon ? .24 : .32), q, atlas, inkC, .5));
    } else {
      const own = chars.slice(0, 5), room = hi - lo - wide * 1.1, g = Mmin(room / own.length, wide * 1.5);
      own.forEach((c, k) => line(...o, 0, wide * 1.5, (lo + hi) / 2 + (own.length / 2 - k - .5) * g, g * .9, [c], atlas, inkC, 1));
    }
  }
}

// The atlas entries of a shop's name. Sign makers use many typefaces: the trade and the name choose one (scripts/build-sign-faces.py), if it
// holds every letter of the name. A letter of face n is the atlas key made of the control character n and the letter itself.
const FACE_ROOM = 1200;
function letters(it) {
  const name = it[8], chars = [...(it.lettering || name)];
  if (faced && LOOK.rules && !it[10] && !BRAND_STYLE[name] && it[6] < 6) {
    const p = LOOK.rules.find(r => r[0].test(name))[1], h = hashStr(name) >>> 11;
    for (let k = 0; k <= p.length; k++) {
      const f = k < p.length ? parseInt(p[(h + k) % p.length], 36) : 9, set = LOOK.faces.sets[f - 1];
      if (!set) continue;
      if (!chars.every(c => c === ' ' || set.includes(c))) continue;
      const own = chars.map(c => c === ' ' ? c : String.fromCharCode(f) + c), atlas = getSignAtlas();
      // A full sheet keeps to the letters it holds and the bold gothic, so that the many faces never cost more memory or push out other letters.
      if (f === 9 || atlas.count < FACE_ROOM || own.every(c => c === ' ' || atlas.has(c))) return own;
    }
  }
  return chars;
}

// The atlas entries bakeGlyphSign asks for, in the same order.
function signLetters(it) {
  if (it.real) return it.real.runs.flatMap(r => getSignAtlas().run(r));
  if (it[12] || it[13] > 3) return [...tradeOf(it[8]) ? ['\x07' + tradeOf(it[8])[1]] : [], ...letters(it)];
  const more = it[6] === 1 && layoutOf(it);
  if (more?.icon) return [...letters(it), more.icon];
  const sp = it[6] < 5 && (it[10] || BRAND_STYLE[it[8]])?.[2]; // the same brand test as signStyle
  return sp?.ch || letters(it);
}

// Turning red, white and blue pole of a hairdresser: six faces that share one strip of the white cell, from which the shader makes the stripes.
function bakePole(B, it) {
  const [f, t, , s, yB] = it, nx = f[6], nz = f[7], tx = f[8], tz = f[9], r = .085, y0 = yB + .06, y1 = y0 + s - .1;
  const cx = f[0] + tx * t + nx * .24, cz = f[1] + tz * t + nz * .24, steel = lin('#a9adb0'), w = r * Math.tan(Math.PI / 6);
  const strip = [0, _fr[1], 0, _fr[3]];
  for (let k = 0; k < 6; k++) {
    const a = k * Math.PI / 3, ax = nx * Math.cos(a) + tx * Math.sin(a), az = nz * Math.cos(a) + tz * Math.sin(a);
    strip[0] = _fr[0] + (_fr[2] - _fr[0]) * k / 6; strip[2] = _fr[0] + (_fr[2] - _fr[0]) * (k + 1) / 6;
    quad(B, cx, cz, ax, az, r, -w, w, y0, y1, strip, [.9, .9, .9], .55);
  }
  for (const y of [y0 - .07, y1]) box(B, cx - nx * .1, cz - nz * .1, nx, nz, .1, y, y + .07, .2, steel, steel, 0);
  for (const y of [y0 - .05, y1 + .02]) for (const e of [1, -1]) quad(B, f[0] + tx * t + nx * .07, f[1] + tz * t + nz * .07, tx * e, tz * e, .02, -.08, .08, y, y + .03, _su, steel, 0);
}

// Small lamps on bent arms over a board that has no light of its own.
function lamps(B, cx, cz, nx, nz, hw, y, d) {
  const n = lampCount(hw), black = lin('#1b1c1e'), glow = lin('#ffe2b0');
  for (let k = 0; k < n; k++) {
    const u = hw * .92 * ((k + .5) * 2 / n - 1), x = cx + nz * u, z = cz - nx * u;
    for (const e of [1, -1]) quad(B, x + nx * (d + .16), z + nz * (d + .16), nz * e, -nx * e, .012, -.18, .18, y + .2, y + .23, _su, black, 0);
    quad(B, x, z, nx, nz, d + .4, -.09, .09, y + .1, y + .23, _su, black, 0);
    const a = d + .4, b = d + .24, p = (o, q) => [x + nx * q + nz * o, z + nz * q - nx * o];
    const A = p(-.09, b), C = p(.09, b), D = p(.09, a), E = p(-.09, a);
    face(B, 0, -1, 0, _su, glow, .95, y + .1, y + .1, ...A, ...C, ...D, ...E);
    face(B, 0, 1, 0, _su, black, 0, y + .23, y + .23, ...E, ...D, ...C, ...A);
  }
}

// A short second line as one quad, h high in (u, y), not wider than w.
function small(B, cx, cz, nx, nz, d, u, w, y, h, text, atlas, col) {
  const e = text && atlas.word(text);
  if (!e) return;
  const wide = e[1] / e[2] * h, k = Mmin(1, w / wide), hw = (e[1] / 2 + 3) / e[2] * h * k, hh = 32 / e[2] * h * k;
  atlas.wordUv(e, _uv);
  quad(B, cx, cz, nx, nz, d, u - hw, u + hw, y - hh, y + hh, _uv, col, 1);
}

// One line of flat letters in the middle of (xc, y), squeezed into w. Returns nothing: too long a line gets smaller.
function line(B, cx, cz, nx, nz, d, xc, w, y, h, chars, atlas, col, em, gap = 0) {
  let adv = 0;
  for (const c of chars) adv += atlas.adv(atlas.glyph(c));
  if (!(adv > 0)) return;
  gap *= chars.length > 1; adv += gap * (chars.length - 1);
  h = Mmin(h, w / adv);
  const q = h / .78;
  let pen = xc - adv * h * .5;
  for (const c of chars) {
    const s = atlas.glyph(c), a = atlas.adv(s) * h, m = pen + a * .5;
    pen += a + gap * h;
    if (!s || c === ' ') continue;
    atlas.uv(s, _uv);
    quad(B, cx, cz, nx, nz, d, m - q * .5, m + q * .5, y - q * .5, y + q * .5, _uv, col, em);
  }
}

// Small projecting box with the picture of the trade over the name, both sides. it[12]: 1 square, 2 round.
function bakeSmallBox(B, it, atlas) {
  if (it[12] === 3) return bakePole(B, it);
  const [f, t, , s, yB, yT, , , name, , , , shape] = it, nx = f[6], nz = f[7], tx = f[8], tz = f[9], r = s / 2, th = .09;
  const cx = f[0] + tx * t + nx * (.16 + r), cz = f[1] + tz * t + nz * (.16 + r), ym = (yB + yT) / 2;
  frameUv(atlas);
  const h = hashStr(name), rx = pharmacy(it[7], name), [bg, ink] = seen(it) || (rx ? ['#efeeea', h & 8 ? '#a8262a' : '#1b6b47'] : boardOf(h >>> 3)), bgC = lin(bg), inkC = lin(ink), steel = lin('#33373a'), rim = shape === 2 ? lin(bg, .5) : lin(ALU);
  const ax = f[0] + tx * t + nx * .1, az = f[1] + tz * t + nz * .1;
  for (const y of shape === 2 ? [ym] : [yB + .1, yT - .16]) for (const e of [1, -1]) quad(B, ax, az, tx * e, tz * e, .025, -.12, .12, y, y + .05, _su, steel, 0);
  quad(B, f[0] + tx * t, f[1] + tz * t, nx, nz, .02, -.07, .07, ym - .16, ym + .16, _su, steel, 0);
  if (shape === 2) {
    for (let k = 0; k < 12; k++) { // rim of twelve faces
      const a = k * Math.PI / 6, b = a + Math.PI / 6, x0 = Math.sin(a) * r, x1 = Math.sin(b) * r, y0 = Math.cos(a) * r, y1 = Math.cos(b) * r, m = (a + b) / 2;
      const P = [[x0, y0, 1], [x0, y0, -1], [x1, y1, -1], [x1, y1, 1]], v = B.v;
      face(B, nx * Math.sin(m), Math.cos(m), nz * Math.sin(m), _su, rim, 0, 0, 0, 0, 0, 0, 0);
      if (!B.dry) P.forEach(([o, y, e], i) => { const p = (v + i) * 3; B.pos[p] = cx + nx * o + tx * th * e; B.pos[p + 1] = ym + y; B.pos[p + 2] = cz + nz * o + tz * th * e; });
    }
    for (const e of [1, -1]) for (let k = 0; k < 6; k++) { // six level slices
      const a = k * Math.PI / 6, b = a + Math.PI / 6, w1 = Math.sin(a) * r, w0 = Math.sin(b) * r, ex = tz * e, ez = -tx * e, ox = cx + tx * e * th, oz = cz + tz * e * th;
      face(B, tx * e, 0, tz * e, _su, bgC, .5, ym + Math.cos(b) * r, ym + Math.cos(a) * r, ox - ex * w0, oz - ez * w0, ox + ex * w0, oz + ez * w0, ox + ex * w1, oz + ez * w1, ox - ex * w1, oz - ez * w1);
    }
  } else {
    box(B, cx - tx * (th - .02), cz - tz * (th - .02), tx, tz, r, yB, yT, th * 2 - .02, bgC, rim, .5, true);
    quad(B, cx, cz, -tx, -tz, th, -r, r, yB, yT, _fr, bgC, .5);
  }
  const t0 = tradeOf(name), icon = t0 && h % 3 < 1 && '\x07' + t0[1], chars = rx ? ['약'] : letters(it).filter(c => c !== ' '), own = chars.length > 6 ? null : chars;
  for (const e of [1, -1]) {
    if (rx) { line(B, cx, cz, tx * e, tz * e, th + .006, 0, s * .8, ym, s * .72, chars, atlas, inkC, 1); continue; }
    if (!icon) { // the name alone, in two rows from three letters up
      const m = chars.length > 2 ? Math.ceil(chars.length / 2) : 9, rows = [chars.slice(0, m), chars.slice(m)].filter(r => r.length);
      rows.forEach((r, i) => line(B, cx, cz, tx * e, tz * e, th + .006, 0, s * .74, ym + (rows.length > 1 ? s * (.18 - i * .36) : 0), s * .36, r, atlas, inkC, 1));
      continue;
    }
    line(B, cx, cz, tx * e, tz * e, th + .006, 0, s * .8, ym + (own ? s * .12 : 0), s * (own ? .42 : .56), [icon], atlas, inkC, 1);
    if (own) line(B, cx, cz, tx * e, tz * e, th + .006, 0, s * (shape === 2 ? .66 : .8), ym - s * .25, s * .2, own, atlas, inkC, 1);
  }
}

const KIT = { box, quad, slab, line, raised, outline, rounded, lin, white: _su };
export function bakeGlyphSign(B, it, atlas) {
  if (it.real) { age = it.real.age; frameUv(atlas); return realSigns.draw(B, it, atlas, KIT); }
  age = ageOf(it[0], it[8]);
  if (it[12] > 3) return bakeHung(B, it, atlas);
  if (it[12]) return bakeSmallBox(B, it, atlas);
  if (it[13] > 3) return bakeForm(B, it, atlas);
  if (it[6] === 5) return bakeVertical(B, it, atlas);
  const [f, t, hw, , yB, yT, , cat, name] = it, S = signStyle(it), nx = f[6], nz = f[7], sp = S.sp;
  const mount = signMount(it), win = S.style === 'win', film = win && backedLetters(it);
  let cx = f[0] + f[8] * t, cz = f[1] + f[9] * t;
  const h = yT - yB, ym = (yB + yT) * .5;
  frameUv(atlas);
  const bar = S.style === 'bar', halo = S.style === 'halo';
  const frontD = mount + (halo ? .10 : .16);
  const faceC = lin(S.face), sideC = lin(S.face, .28);
  // 1) 판넬 또는 레일
  if (win) {
    // Keep window ink in front of both the tinted film and the stripe.
    cx += nx * mount; cz += nz * mount;
    if (film) quad(B, cx, cz, nx, nz, .02, -hw, hw, yB, yT, _su, lin('#233744'), 0);
    if (!S.bare) quad(B, cx, cz, nx, nz, film ? .029 : .02, -hw * .9, hw * .9, yB + h * .04, yB + h * .1, _su, lin(S.accent), .6);
  } else if (bar) {
    const rail = lin('#202630');
    if (backedLetters(it)) {
      // Keep a continuous dark background between the window frames
      // and the rear letter layer, one centimetre ahead of this tray.
      box(B, cx, cz, nx, nz, hw, yB, yT, mount + .06, lin('#293643'), rail, 0);
    } else if (S.tray) {
      box(B, cx, cz, nx, nz, hw, yB, yT, mount + .075, lin(S.tray), lin(S.tray, .5), .12, true);
    } else {
      for (const y of [ym - h * .3, ym + h * .3])
        quad(B, cx, cz, nx, nz, mount + .03, -hw * .92, hw * .92, y - .025, y + .025, _su, rail, 0);
    }
  } else {
    box(B, cx, cz, nx, nz, hw, yB, yT, frontD, lin(S.bg), sp || halo || S.calm ? lin(S.bg, .45) : lin(ALU, .8), S.em || (S.calm ? parseInt(S.face.slice(3, 5), 16) < 128 ? .32 : 0 : halo ? .12 : .45), !sp && !halo && (!S.calm || S.em)); // 밤엔 아크릴 판 전체가 뒤에서 켜진 듯(halo는 글자 뒤 후광만)
    if (S.calm && S.em) lamps(B, cx, cz, nx, nz, hw, yT, frontD - .1);
    // 브랜드 간판은 실제 간판의 가로 색 띠, 그 밖에는 하단 포인트 띠
    if (sp) for (const [a, b, c] of sp.s || []) quad(B, cx, cz, nx, nz, frontD + .004, -hw, hw, yB + h * a, yB + h * b, _su, lin(c), .45);
    else if (!S.flat && !S.plain && !layoutOf(it)?.k) quad(B, cx, cz, nx, nz, frontD + .004, -hw * .86, hw * .86, yB + h * .1, yB + h * .14, _su, lin(S.accent), .3);
  }
  // 2) 약국 십자
  let x0 = -hw * .88, x1 = hw * .88, more = !win && !bar ? layoutOf(it) : null, nameY = null, nameH = 0, start = 0, skip = 0, icon = 0;
  const v = hashStr(name) >>> 9;
  if (more) {
    const d = frontD + .006, bgC = lin(S.bg);
    if (more.sheet) lamps(B, cx, cz, nx, nz, hw, yT, frontD - .1);
    const accC = lin(S.accent), far = q => Mabs(parseInt(S.accent.slice(3, 5), 16) - parseInt(q.slice(3, 5), 16)), onAcc = far(S.bg) > far(S.face) * .8 ? bgC : lin(S.face), tag = (a, w, y0, y1, col) => quad(B, cx, cz, nx, nz, d - .003, a, a + w, y0, y1, _su, col, .45);
    nameY = 0; nameH = [.5, .56, .62, .68][v & 3];
    if (more.k === 1) { nameY = .1; nameH = .54; small(B, cx, cz, nx, nz, d, 0, hw * 1.5, yB + h * .17, h * .13, more.sub, atlas, v & 4 ? accC : faceC); }
    else if (more.k === 2) { // picture before the name, as high as its letters, close to it
      const s = h * .5; icon = s * 1.2; nameH = .5;
    } else if (more.k === 3) { // the place or family name in a box, then the kind of shop
      const head = letters(it).slice(0, more.from).filter(c => c !== ' '), s = h * (v & 4 ? .74 : .6), stack = head.length === 2 || head.length === 4, w = stack && head.length < 3 ? s * .52 : head.length === 1 ? s : s * (stack ? 1 : .42 * head.length);
      tag(x0, w, ym - s / 2, ym + s / 2, accC);
      if (!stack) line(B, cx, cz, nx, nz, d, x0 + w / 2, w * .88, ym, s * .62, head, atlas, onAcc, 1);
      else for (const [q, y] of [[head.slice(0, head.length / 2), 1], [head.slice(head.length / 2), -1]]) line(B, cx, cz, nx, nz, d, x0 + w / 2, w * .9, ym + y * s * .225, s * .42, q, atlas, onAcc, 1);
      x0 += w + h * .12; skip = more.from; start = 1;
    } else if (more.k === 4) { // coloured strip along the foot
      tag(-hw + .03, hw * 2 - .06, yB + .03, yB + h * .25, accC);
      small(B, cx, cz, nx, nz, d, v & 4 ? 0 : hw * .5, hw * (v & 4 ? 1.7 : .9), yB + h * .14, h * .13, more.sub, atlas, onAcc);
      nameY = .12; nameH = .54;
    } else if (more.k === 5) { // a thin line above and below
      for (const v of [.12, .86]) quad(B, cx, cz, nx, nz, d - .003, -hw + .08, hw - .08, yB + h * v, yB + h * v + .018, _su, accC, .4);
      nameH = .5;
    } else if (more.k === 6) { // the first letter in a disc or a square
      const s = h * .56, a = x0 + s * .5;
      if (v & 4) tag(x0, s, ym - s / 2, ym + s / 2, accC); else slab(B, cx + nz * a, cz - nx * a, nx, nz, d - .003, 0, outline(0, s / 2, ym - s / 2, ym + s / 2), accC, accC, .45);
      line(B, cx, cz, nx, nz, d, a, s * .8, ym, s * .62, [letters(it)[0]], atlas, onAcc, 1);
      x0 += s * 1.2; nameH = .5; start = v & 1;
    } else if (more.k === 7) { // name to the left, the small line at the right end
      const w = Mmin(hw * .5, 1);
      small(B, cx, cz, nx, nz, d, x1 - w / 2, w, ym - h * .14, h * .13, more.sub, atlas, faceC);
      x1 -= w + .1; start = 1;
    } else if (more.k === 8) { // two tones: the lower part darker
      tag(-hw + .03, hw * 2 - .06, yB + .03, yB + h * .2, lin(S.bg, .55)); nameY = .06; nameH = .56;
    } else if (more.k === 9) { // the words of the trade, one above the other at the end
      const q = more.sub.split(' ').slice(0, 3), w = Mmin(hw * .46, .95), g = (h - .06) / q.length;
      q.forEach((t, i) => {
        const y = yT - .03 - g * (i + 1), odd = i & 1;
        if (!odd) tag(hw - .03 - w, w, y, y + g, v & 4 ? accC : faceC);
        small(B, cx, cz, nx, nz, d, hw - .03 - w / 2, w * .84, y + g / 2, Mmin(g * .5, h * .2), t, atlas, odd ? faceC : v & 4 ? onAcc : bgC);
      });
      x1 = hw - w - .12;
    } else if (more.k === 10) { // small and quiet on a wide board
      nameH = [.3, .36, .42][v % 3]; start = v % 5 < 1;
      if (v & 8) { nameY = .06; small(B, cx, cz, nx, nz, d, start ? x0 + hw * .4 : 0, hw * .8, ym - h * .26, h * .08, more.sub, atlas, faceC); }
    }
  }
  if (!win && pharmacy(cat, name)) {
    const cs = h * .5, ccx = x0 + cs * .6, cC = lin(halo ? '#e7d7b4' : '#1f8457'), d = frontD + .03;
    quad(B, cx, cz, nx, nz, d, ccx - cs * .5, ccx + cs * .5, ym - cs * .16, ym + cs * .16, _su, cC, 1);
    quad(B, cx, cz, nx, nz, d + .001, ccx - cs * .16, ccx + cs * .16, ym - cs * .5, ym + cs * .5, _su, cC, 1);
    x0 += cs * 1.25;
  }
  // 3) 글자(앞면 + 측면 2겹)
  const chars = (sp?.ch || letters(it)).slice(skip), slots = chars.map(ch => atlas.glyph(ch));
  // Place or family name small, the kind of shop large, or the other way round, on one foot line. Sometimes the kind takes a second colour.
  const from = more && !skip ? more.from : 0;
  const size = k => !from || !more.split ? 1 : more.split === 1 ? k < from ? .62 : 1.12 : more.split === 2 ? k < from ? 1.12 : .66 : 1;
  const accent = from && more.split !== 2 && v & 32 ? lin(S.accent) : null;
  let lh = h * (bar ? .74 : sp?.k || .6), adv = 0;
  slots.forEach((s, k) => { adv += atlas.adv(s) * size(k); });
  let gap = S.calm ? .22 : win || sp ? 0 : more?.k === 10 ? loose(name) * .6 + .12 : loose(name);
  const own = adv; adv += gap * (chars.length - 1);
  if (!chars.length || !(adv > 0)) return;
  const avail = x1 - x0 - icon;
  const cut = win || sp ? 0 : hashStr(name) >>> 13;
  let sx = 1;
  if (win) lh = Mmin(h * .82, hw * 1.8 / adv);
  else if (S.calm) lh = Mmin(h * (.34 + cut % 3 * .05), avail / adv);
  else {
    if (!sp) {
      sx = [1, .9, 1.12, 1][cut % 4];
      if (!bar) lh = nameH ? h * nameH : lh * [1, .86, 1.1][cut % 3];
    }
    if (adv * lh * sx > avail && gap) { gap = Mmax(0, (avail / (lh * sx) - own) / (chars.length - 1)); adv = own + gap * (chars.length - 1); } // room between letters goes first
    if (adv * lh * sx > avail) { sx = Mmax(sp ? .62 : .78, Mmin(sx, avail / (adv * lh))); lh = Mmin(lh, avail / (adv * sx)); }
  }
  if (nameH) lh = Mmin(lh, h * nameH);
  const q = lh / .78, lw = lh * sx;
  let pen = start || S.calm && cut % 5 < 2 ? x0 + icon : (x0 + x1 + icon) * .5 - adv * lw * .5;
  if (icon) line(B, cx, cz, nx, nz, frontD + .006, pen - icon * .55, icon, ym, icon / 1.2, [more.icon], atlas, v & 4 ? lin(S.accent) : faceC, 1);
  const lean = win || sp || S.calm ? 0 : leaning(name) * q;
  const yo = nameY !== null ? h * nameY : bar || S.flat ? 0 : h * (sp?.y ?? .04);
  const fD = bar ? frontD : S.flat ? frontD + .006 : frontD + (S.calm ? .05 : .045);
  const layers = win ? [film ? .03 : .022] : more?.edge ? [frontD + .009, frontD + .006] : S.flat || more?.ink ? [frontD + .006] : S.tray ? trayLayers(it) > 1 ? [fD - .015, fD - .05] : [frontD - .08] : bar ? [fD, fD - .04, fD - .09] : [fD, fD - .022];
  const em = win ? 1 : S.calm ? .5 : halo ? .3 : NEON.test(name) ? 2 : 1;
  const qy0 = win ? yB + h * .55 - q * .5 : ym - q * .5 + yo;
  const mid = ym + yo, edgeC = lin(parseInt(S.bg?.slice(3, 5), 16) > 150 ? '#f4f2ec' : '#141517');
  const qy1 = win ? yB + h * .55 + q * .5 : qy0 + q;
  for (let k = 0; k < chars.length; k++) {
    const s = slots[k], z = size(k), a = atlas.adv(s) * z, cxk = pen + a * lw * .5;
    pen += (a + gap) * lw;
    if (!s || chars[k] === ' ') continue;
    atlas.uv(s, _uv);
    const qx0 = cxk - q * z * sx * .5, qx1 = cxk + q * z * sx * .5, low = z === 1 ? 0 : (z - 1) * lh * .46;
    const fc = sp?.co ? lin(sp.co[k]) : accent && k >= from ? accent : faceC, sc = sp?.co ? lin(sp.co[k], .28) : more?.edge ? edgeC : accent && k >= from ? accent.map(v => v * .28) : sideC;
    for (let j = 0; j < layers.length; j++) {
      const drop = j === 2 ? .009 : 0;
      const o = B.v;
      quad(B, cx, cz, nx, nz, layers[j], qx0, qx1, z === 1 ? qy0 - drop : mid + low - q * z * .5 - drop, z === 1 ? qy1 - drop : mid + low + q * z * .5 - drop, _uv, j ? sc : fc, j ? more?.edge ? -1 : 0 : em);
      if (lean && !B.dry) for (let c = 0; c < 4; c++) { const e = c < 2 ? -lean / 2 : lean / 2; B.pos[(o + c) * 3] += nz * e; B.pos[(o + c) * 3 + 2] -= nx * e; }
    }
  }
}

// Colour and glow share 8 bytes as half floats, half of what floats take. floats: as the other sign makers keep them.
function makeBuf(nv, ni, floats) {
  const B = {
    v: 0, i: 0,
    // Directions fit a byte and places in the atlas (0 to 1) 16 bits: 12 bytes less a corner on the graphics card
    pos: new (floats ? Float64Array : Float32Array)(nv * 3), norm: new Int8Array(nv * 4), uv: new Uint16Array(nv * 2), ...(floats ? { col: new Float32Array(nv * 3), em: new Float32Array(nv) } : { half: new Uint16Array(nv * 4) }),
    idx: nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni),
  };
  return B;
}

// Fold each batch into the bounds. Scanning a downtown tile twice in
// computeBoundingSphere at the end used to undo the frame slicing.
function includeBatch(box, pos, start, end) {
  const { min, max } = box;
  for (let i = start; i < end; i += 3) {
    const x = pos[i], y = pos[i+1], z = pos[i+2];
    min.x = Math.min(min.x, x); min.y = Math.min(min.y, y); min.z = Math.min(min.z, z);
    max.x = Math.max(max.x, x); max.y = Math.max(max.y, y); max.z = Math.max(max.z, z);
  }
}

function radiusBatch(c, pos, start, end, r2) {
  for (let i = start; i < end; i += 3) {
    const x = pos[i]-c.x, y = pos[i+1]-c.y, z = pos[i+2]-c.z;
    r2 = Math.max(r2, x*x + y*y + z*z);
  }
  return r2;
}

const toHalf = DataUtils.toHalfFloat, fromHalf = DataUtils.fromHalfFloat;
// Normals of four bytes, the fourth being the age of the sign.
const turn = globalThis.__signTurn = (geo, a) => {
  const b = new InterleavedBuffer(a, 4);
  geo.setAttribute('normal', new InterleavedBufferAttribute(b, 3, 0, true)); geo.setAttribute('aSgAge', new InterleavedBufferAttribute(b, 1, 3, true));
};
// Reads back as numbers, like the float attributes of the other sign makers.
class Half extends InterleavedBufferAttribute {
  getX(i) { return fromHalf(super.getX(i)); }
  getY(i) { return fromHalf(super.getY(i)); }
  getZ(i) { return fromHalf(super.getZ(i)); }
}

// Far from Seoul a float32 holds places to 3 cm, more than the 4 mm from a board to its letters, so whole letters sank into the board.
// There a mesh of signs counts from a point near it: 0 within 32 km, else a multiple of 512 m. floor-signs.js does the same.
const nearby = globalThis.__signOrigin = v => Math.abs(v) < 32768 ? 0 : Math.round(v / 512) * 512;

function finishGeo(B, sphere) {
  const geo = new THREE.BufferGeometry();
  const sub = (a, n) => a.length === n ? a : a.subarray(0, n);
  geo.setAttribute('position', new THREE.BufferAttribute(sub(B.pos, B.v * 3), 3));
  turn(geo, sub(B.norm, B.v * 4));
  geo.setAttribute('uv', new THREE.BufferAttribute(sub(B.uv, B.v * 2), 2, true));
  const shared = new InterleavedBuffer(sub(B.half, B.v * 4), 4);
  shared.isFloat16BufferAttribute = true;
  geo.setAttribute('color', new Half(shared, 3, 0));
  geo.setAttribute('aSgEm', new Half(shared, 1, 3));
  geo.setIndex(new THREE.BufferAttribute(sub(B.idx, B.i), 1));
  geo.boundingSphere = sphere;
  // 간판 메시는 올린 뒤 다시 읽지 않으므로 GPU에 올라가면 CPU 사본(미리 크게 잡은 버퍼 포함)을 놓는다
  return dropCpu(geo, 1);
}

export function createSignChunkTask(shops, heightAt, em = .08, ctx = null) {
  if (!ctx?.blds?.length || !ctx?.pip) return null;
  let items = null, gen = null, tally = null, n = 0, B = null, cursor = 0, mesh = null, disposed = false;
  const atlas = getSignAtlas().lease(); // its letters are free again when the mesh is gone
  const signNames = [], signInfo = [], rects = [], spots = [], blades = [], runs = [];
  const bounds = new THREE.Box3(), sphere = new THREE.Sphere();
  let scanned = 0, radius2 = 0;
  return {
    get total() { return n; },
    get done() { return !!mesh || disposed; },
    step(deadlineMs, maxPerStep = 48, getEm = null) {
      if (disposed || mesh) return mesh;
      if (!items) {
        gen ||= planSignsGen(shops, { ...ctx, heightAt, marketFloor: globalThis.__marketFloor });
        let r;
        do r = gen.next(); while (!r.done && performance.now() < deadlineMs);
        if (!r.done) return null;
        items = byCell(r.value); gen = null;
        n = items.length;
        if (!n) { disposed = true; return null; }
        if (performance.now() >= deadlineMs) return null;
      }
      if (!B) {
        // Rasterise glyphs only while baking individual signs. A cold
        // district may introduce hundreds of letters in this one task.
        // Its first call for a shop also chooses the look of the board, so 1,500 signs of a new district are not counted in one go.
        const size = countSignVerts(items, tally ||= { at: 0, quads: 0 }, deadlineMs);
        if (!size) return null;
        const [nv, ni] = size;
        B = makeBuf(nv, ni);
        if (nearby(ctx.blds[0].x0) || nearby(ctx.blds[0].z0)) B.pos = new Float64Array(nv * 3);
        if (performance.now() >= deadlineMs) return null;
      }
      const begin = B.v * 3;
      let drawn = 0;
      while (cursor < n && drawn < maxPerStep * 8) {
        if (drawn > 0 && performance.now() >= deadlineMs) break;
        const it = items[cursor];
        // Only a sign with letters nobody has used yet waits for them.
        if (deadlineMs < Infinity && !atlas.ahead(signLetters(it), deadlineMs)) break;
        const v0 = B.v, i0 = B.i;
        bakeGlyphSign(B, it, atlas);
        record(runs, cellOf(it), B.pos, v0, B.v, i0, B.i);
        // Record the shop front while it is in hand. A second pass of
        // map/filter/flatMap here used to finish all 1,500 in one frame.
        const [f, t, hw, , yB, yT, floor, cat, name] = it;
        signNames.push(name);
        if (floor !== 5) {
          const x = f[0] + f[8]*t, z = f[1] + f[9]*t;
          rects.push(x, z, yB, yT, hw, f[6], f[7]);
          if (floor < 5) signInfo[it.infoIndex ?? signInfo.length] = shopFrontInfo(it, x, z);
          if (floor <= 2) spots.push(x, z, hw);
        } else blades.push(f[0] + f[8]*t, f[1] + f[9]*t, yB, yT);
        cursor++; drawn++;
      }
      if (drawn) {
        includeBatch(bounds, B.pos, begin, B.v * 3);
        if (performance.now() >= deadlineMs) return null;
      }
      if (cursor >= n && !mesh) {
        if (!scanned) bounds.getCenter(sphere.center);
        while (scanned < B.v * 3) {
          const end = Math.min(scanned + 8192 * 3, B.v * 3);
          radius2 = radiusBatch(sphere.center, B.pos, scanned, end, radius2);
          scanned = end;
          if (performance.now() >= deadlineMs) return null;
        }
        if (!atlas.paint(deadlineMs)) return null;
        sphere.radius = Math.sqrt(radius2);
        atlas.flush();
        const mat = getSignMaterial(typeof getEm === 'function' ? getEm() : em);
        const ox = nearby(sphere.center.x), oz = nearby(sphere.center.z);
        if (ox || oz) {
          const at = new Float32Array(B.v * 3);
          for (let i = 0; i < at.length; i += 3) { at[i] = B.pos[i] - ox; at[i + 1] = B.pos[i + 1]; at[i + 2] = B.pos[i + 2] - oz; }
          B.pos = at; sphere.center.x -= ox; sphere.center.z -= oz;
        }
        mesh = new THREE.Mesh(finishGeo(B, sphere), mat);
        mesh.geometry.addEventListener('dispose', () => atlas.release());
        mesh.position.set(ox, 0, oz);
        Object.assign(mesh.userData, { isSign: true, wide: ctx.wide, signCount: n, lacks: atlas.lacks, signNames, runs: pack(runs), signInfo, rects, spots, blades });
        mesh.castShadow = mesh.receiveShadow = false;
        B = null;
        return mesh;
      }
      return null;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (!mesh) atlas.release();
      B = items = gen = null;
    },
  };
}

export function buildSignChunkMesh(shops, heightAt, em = .08, ctx = null) {
  const t = createSignChunkTask(shops, heightAt, em, ctx);
  if (!t) return null;
  let m = null;
  while (!t.done) m = t.step(Infinity, MAX_N);
  return m;
}

/**
 * 단독 3D 입체 채널 간판 생성 API (에셋 0, GLB 0, 1 Draw Call, 20정점/30인덱스)
 * 로컬 원점은 외벽 표면(z=0), 정면 법선은 +Z 방향. position/rotation으로 임의 외벽에 즉시 부착.
 */
function makeSignTexture(canvas) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.anisotropy = 4;
  return tex;
}

export function createChannelSign(spec = {}) {
  const width = Mmax(.8, Number.isFinite(+spec.width) ? +spec.width : 2.8);
  const height = Mmax(.35, Number.isFinite(+spec.height) ? +spec.height : .76);
  const depth = clamp(Number.isFinite(+spec.depth) ? +spec.depth : .16, .06, .30);
  const em = Number.isFinite(+spec.em) ? +spec.em : .08;
  const style = spec.style === 'panel' || spec.style === 'halo' ? spec.style : 'bar';
  const canvas = document.createElement('canvas');
  canvas.width = CW; canvas.height = CH;
  const g = canvas.getContext('2d', { alpha: true });
  drawChannelSignCell(g, 0, 0, { ...spec, style, aspect: width / height });

  const pos = new Float32Array(VPS * 3), norm = new Float32Array(VPS * 3);
  const uv = new Float32Array(VPS * 2), indices = new Uint16Array(IPS);
  writeSignBox(0, 0, 0, 1, width * .5, -height * .5, height * .5, depth, 0, 0, CW, CH, 0, pos, norm, uv, indices);
  const geo = new THREE.BufferGeometry();
  for (const [k, a, s] of [['position', pos, 3], ['normal', norm, 3], ['uv', uv, 2]]) geo.setAttribute(k, new THREE.BufferAttribute(a, s));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeBoundingSphere();

  const extrudeM = Mmin(.095, depth * .62);
  const mat = makeSignMaterial(makeSignTexture(canvas), 1, 1, em, [clamp(extrudeM / width, .018, .055), clamp(extrudeM / height, .065, .16)]);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.userData.ownMat = mesh.userData.isSign = true;
  mesh.userData.channelStyle = style;
  mesh.castShadow = mesh.receiveShadow = false;
  return mesh;
}

// Boards of shops whose name is not known, for public/props-ext/floor-signs.js: the same boards with the trade alone on them.
// (x, z) lies on the wall, d in front of it. seed: which of the looks. box: also the small box at the end of the board.
globalThis.__signBake = (word, x, z, nx, nz, d, width, y, seed, box, up) => {
  const f = [x - nz * 50, z + nx * 50, y - 3.6, y + .5, 0, 0, nx, nz, nz, -nx, 100, {}, 1], atlas = getSignAtlas(), hw = width * (.43 + seed % 3 * .03);
  f[20] = d;
  bare = seed;
  try {
    const form = !faced ? 0 : up ? upperForm(9, word) || 5 : formOf(9, word), [off, w, lo, hi] = faced ? fitForm(form, width * .47, y, word) : [0, hw, y - .41, y + .41];
    const items = [[f, 50 + off, w, hi - lo, lo, hi, 1, 9, word, 1, null, null, 0, form]];
    if (box && faced) items.push([f, 50 + (seed & 64 ? 1 : -1) * (hw - .15), .3, .7, Mmax(y + .56, hi + .06), Mmax(y + .56, hi + .06) + .7, 5, 9, word, 1, null, null, hungOf(9, word)]);
    const B = makeBuf(...countSignVerts(items), 1);
    for (const it of items) bakeGlyphSign(B, it, atlas);
    return B;
  } finally { bare = 0; }
};
globalThis.__signBake.atlas = getSignAtlas; globalThis.__signBake.material = getSignMaterial; // for a village without a real sign
// The body of an upright box with round corners between y0 and y1, for the same file. (cx, cz) is its middle, (tx, tz) looks along the wall.
globalThis.__signRound = (cx, cz, tx, tz, half, w, y0, y1, col, edge, years) => {
  age = years;
  const cols = rounded(w, y0, y1, Mmin(.17, w * .6)), put = b => { slab(b, cx, cz, tx, tz, half, half * 2, cols, col, edge, .95); slab(b, cx, cz, -tx, -tz, half, 0, cols, col, col, .95); };
  frameUv(getSignAtlas());
  DRY.v = DRY.i = 0; put(DRY);
  const B = makeBuf(DRY.v, DRY.i, 1); put(B);
  return B;
};
// Boards of the markets (public/markets/kit/signs.js), as the photos show them: printed boards with a coloured strip, single raised letters on
// a fascia, boxes lit from inside, discs, small boxes and boards that hang over the lane. b: [x, z, nx, nz, y, w, h, text, sub, kind, bg, ink, strip, face, age].
// (x, z) is the middle of the back, (nx, nz) where it looks, y the middle. One typeface for a board, with the bold gothic where a letter is missing.
const typed = (text, f) => { const c = [...text]; for (const k of faced ? [f, 9] : []) { const set = LOOK.faces?.sets[k - 1]; if (set && c.every(q => q === ' ' || set.includes(q))) return c.map(q => q === ' ' ? q : String.fromCharCode(k) + q); } return c; };
// A sign written down part by part, as it hangs in the real street (public/markets/kit/real-signs.js). Metres from the middle of the board: u to the right, v up, d from the wall.
//   ['box', u, v, w, h, d, col, lit?, side?] | ['band', u, v, w, h, d, col, lit?] | ['disc', u, v, r, d, col, sides?] | ['print', text, u, v, w, h, d, ink, face?, gap?, lit?]
//   ['raise', text, u, v, w, h, d0, d1, face ink, side ink, lit, face?, gap?]: letters as thick as d1 - d0, their sides seen from along the street
function signParts(B, x, z, nx, nz, y, parts, atlas) {
  const at = u => [x + nz * u, z - nx * u];
  for (const [t, ...q] of parts) {
    if (t === 'box') { const [u, v, w, h, d, col, lit = .3, side] = q; box(B, ...at(u), nx, nz, w / 2, y + v - h / 2, y + v + h / 2, d, lin(col), side ? lin(side) : lin(col, .6), lit); }
    else if (t === 'band') { const [u, v, w, h, d, col, lit = .3] = q; quad(B, x, z, nx, nz, d, u - w / 2, u + w / 2, y + v - h / 2, y + v + h / 2, _su, lin(col), lit); }
    else if (t === 'disc') { const [u, v, r, d, col, lit = .3] = q; slab(B, ...at(u), nx, nz, d, 0, outline(0, r, y + v - r, y + v + r, 0, 8), lin(col), lin(col), lit); }
    else if (t === 'print') { const [text, u, v, w, h, d, ink, f = 9, gap = 0, lit = .5] = q; line(B, x, z, nx, nz, d, u, w, y + v, h, typed(text, f), atlas, lin(ink), lit, gap); }
    else if (t === 'raise') { const [text, u, v, w, h, d0, d1, ink, side, lit, f = 9, gap = 0] = q, n = Mmax(2, Math.round((d1 - d0) / .0075)), sideC = lin(side);
      raised(B, x, z, nx, nz, u, w, y + v, h, typed(text, f), atlas, [[d1, lin(ink), lit], ...[...Array(n)].map((_, i) => [d1 - .006 - (d1 - d0 - .006) * i / n, lin(side, 1 - .4 * i / n), lit > .5 ? .22 : 0])], gap); }
  }
}
function marketBoard(B, [x, z, nx, nz, y, w, h, text, sub, kind, bg, ink, strip, f = 9, years = 20, parts], atlas) {
  age = years; frameUv(atlas);
  const hw = w / 2, a = y - h / 2, b = y + h / 2, inkC = lin(ink), bgC = bg && lin(bg), name = typed(text, f), fine = sub && typed(sub, 9), steel = lin('#5d6164');
  if (parts) { // from both sides where it hangs over the lane
    if (kind === 'octagon') { const r = w / 2 , col = [[-r, -r * .41, r * .41], [-r * .41, -r, r], [r * .41, -r, r], [r, -r * .41, r * .41]], ring = e => col.map(([a, b, c]) => [a * e, y + b * e, y + c * e]);
      slab(B, x, z, nx, nz, .06, .12, ring(1), lin('#dfeeea'), lin('#23282a'), .7); slab(B, x, z, -nx, -nz, .06, 0, ring(1), lin('#dfeeea'), lin('#23282a'), .7);
      for (const e of [1, -1]) { slab(B, x, z, nx * e, nz * e, .063, 0, ring(.93), bgC, bgC, 3); signParts(B, x, z, nx * e, nz * e, y, parts, atlas); } }
    else signParts(B, x, z, nx, nz, y, parts, atlas);
    return;
  }
  if (kind === 'letters') { // metal letters 5 cm deep, a plate behind them where bg is given
    const d = bg ? .05 : .015; if (bg) box(B, x, z, nx, nz, hw, a, b, .045, bgC, lin(bg, .5), 0);
    const w0 = fine ? w * .62 : w * .92, u = fine ? -w * .17 : 0; raised(B, x, z, nx, nz, u, w0, y, h * .74, name, atlas, [[d + .055, inkC, 1], ...[.041, .028, .014].map(q => [d + q, lin(ink, .34), 0])]);
    if (fine) { if (strip) quad(B, x, z, nx, nz, d + .012, hw - w * .30, hw - .04, y - h * .3, y + h * .3, _su, lin(strip), .3); line(B, x, z, nx, nz, d + .02, hw - w * .15 - .02, w * .25, y, h * .32, fine, atlas, strip ? lin('#f4f2ec') : inkC, .8); }
    return;
  }
  if (kind === 'round' || kind === 'arm' || kind === 'hang') { // read from both sides: (nx, nz) looks along the lane
    const th = kind === 'hang' ? .05 : .09, round = kind === 'round', cols = round ? outline(0, h / 2, a, b, 0, 12) : [[-hw, a, b], [hw, a, b]], lit = kind === 'hang' ? .4 : .75;
    slab(B, x, z, nx, nz, th, th * 2, cols, bgC, strip ? lin(strip) : steel, lit); slab(B, x, z, -nx, -nz, th, 0, cols, bgC, bgC, lit);
    if (strip && round) for (const e of [1, -1]) { slab(B, x, z, nx * e, nz * e, th + .003, 0, cols, lin(strip), steel, lit); slab(B, x, z, nx * e, nz * e, th + .006, 0, outline(0, h / 2, a, b, h * .05, 12), bgC, steel, lit); }
    const two = round || w < h * 1.5 ? rows(name) : [name], g = th + .012;
    for (const e of [1, -1]) {
      if (strip && !round) quad(B, x, z, nx * e, nz * e, th + .004, -hw, hw, a, a + h * .22, _su, lin(strip), lit);
      two.forEach((q, i) => line(B, x, z, nx * e, nz * e, g, 0, w * (round ? .74 : .88), y + (fine ? h * .06 : 0) + (two.length > 1 ? h * (.16 - i * .32) : 0), h * (two.length > 1 ? .3 : fine ? .46 : .6), q, atlas, inkC, 1));
      if (fine) line(B, x, z, nx * e, nz * e, g, 0, w * .8, a + h * (round ? .2 : .11), h * .13, fine, atlas, strip && !round ? lin('#f4f2ec') : inkC, 1);
    }
    if (kind === 'hang') for (const u of [-hw * .8, hw * .8]) for (const e of [1, -1]) quad(B, x, z, nx * e, nz * e, .006, u * e - .008, u * e + .008, b, b + .5, _su, steel, 0);
    return;
  }
  const lit = kind === 'lit', d = lit ? .2 : .07, foot = strip ? h * .27 : 0, room = h - foot, ym = a + foot + room / 2, up = fine && !strip ? room * .1 : 0;
  box(B, x, z, nx, nz, hw, a, b, d, bgC, lin('#8b9094', .7), lit ? .95 : .3, true);
  if (strip) quad(B, x, z, nx, nz, d + .003, -hw + .015, hw - .015, a + .015, a + foot, _su, lin(strip), lit ? .9 : .3);
  line(B, x, z, nx, nz, d + .008, 0, w * .86, ym + up, room * (fine && !strip ? .56 : .7), name, atlas, inkC, .8, w > h * 5 ? .35 : 0);
  if (fine) line(B, x, z, nx, nz, d + .008, 0, w * .8, strip ? a + foot * .52 : a + room * .13, strip ? foot * .62 : room * .17, fine, atlas, strip ? lin('#f4f2ec') : inkC, .7);
}
globalThis.__signBoards = list => {
  DRY.v = DRY.i = 0; for (const b of list) marketBoard(DRY, b, BLANK);
  const B = makeBuf(DRY.v, DRY.i, 1), atlas = getSignAtlas(); for (const b of list) marketBoard(B, b, atlas);
  atlas.flush(); return B;
};
