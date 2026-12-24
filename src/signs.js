// 실제 상가정보 + 서울시 옥외광고물 조례 기반 3D 입체 채널 간판 렌더러
// - Zero-Asset-Waste: 단일 청크 RGBA 아틀라스 + GPU 16-step Steep-Parallax 3D 입체 문자 돌출(추가 GLB/텍스처/DC/정점 0)
// - 3종 한국 실제 간판 스타일: 'bar'(프레임리스 가로 찬넬 바 + 실제 외벽 투과), 'panel'(갈바 패널 면발광 입체 문자), 'halo'(후광 채널 간판)
// - Zero-Float: 1층 shop 외벽 또는 건물(blds) 외벽에 100% 밀착 (back -0.02m, front +0.16m, 20정점/30인덱스)
// - 공용 재사용 API: createChannelSign(spec) 으로 어디든 1회 호출로 입체 채널 간판 부착 가능
import * as THREE from './three-ns.js';
import { getSignAtlas, getSignMaterial } from './sign-glyphs.js';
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
const hashStr = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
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
    g.fillStyle = style === 'halo' ? '#e7d7b4' : '#12c086';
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
let TRY = new Uint8Array(64);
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
function putRoom(packed, size, uv, f, t, cat, name, open) {
  const v = f[18], u = Mrd(uv[v * 2]), n = Mrd(uv[v * 2 + 2]) - u;
  const bay = Mfl(t * n / f[10]);
  if (!(u >= 0 && n > 0 && bay >= 0 && bay < 10)) return packed;
  const a = v * 3, channel = bay < 5 ? 1 : 2, shift = (bay % 5) * 4;
  const bits = packed?.[a + channel] || 0;
  if (bits & (15 << shift)) return packed;
  const kind = roomKind(cat, name) || 15;
  if (kind === 14) open.add(v * 4 + bay);
  packed ||= new Float32Array(size);
  for (let i = a; i < a + 12; i += 3) {
    packed[i] = -1 - u;
    packed[i + channel] = bits | (kind << shift);
  }
  return packed;
}

// 생성기: 간판 수가 많은 청크(1,000개+)도 메인 스레드에서 프레임마다 시간 예산만큼만 계획합니다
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
  const open = new Set();
  let hasFaces = false, packed, lobbyWalls;
  const pushF = (ax, az, bx, bz, y0, st, nx, nz, own, isShop, v, fallbackOnly) => {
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
      if (uv && isShop) f[18] = v;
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
      if (Mhy(bx - ax, bz - az) < 2.6 || nl < .5 || st - y0 < 1.8) continue;
      const nx = nrmA[a] / nl, nz = nrmA[a + 2] / nl, mx = (ax + bx) * .5, mz = (az + bz) * .5;
      const own = hitB(mx - nx * .3, mz - nz * .3) || hitB(mx - nx * .14, mz - nz * .14);
      if (own && own.k !== 7 && !own.gw && own.top >= st - .1) pushF(ax, az, bx, bz, y0, st, nx, nz, own, 1, v);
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
  const ground = new Map();
  const bandTop = (f, h, fl) => {
    const b = f[11], rows = b.fl, p = b.pts;
    if (!H || !rows || b.glassLobby || f[19] !== undefined) return 0;
    // Myeongdong 8-gil: its modelled shop fronts were fitted around the fixed heights.
    if (b.x1 > 560 && b.x0 < 630 && b.z1 > 325 && b.z0 < 595) return 0;
    let g = ground.get(b);
    if (g === undefined) {
      let cx = 0, cz = 0;
      for (let i = 0; i < p.length; i += 2) { cx += p[i] * 2 / p.length; cz += p[i + 1] * 2 / p.length; }
      ground.set(b, g = H(cx, cz));
    }
    const step = (f[5] - .9 - g) / rows;
    if (!(step > 2.4 && step < 5)) return 0;
    const k = Mmax(Math.ceil((f[3] + h * .5 + .05 - g) / step), Mrd((f[3] + 2.35 + h * .5 - g) / step)) + fl - 2;
    return k < rows ? g + k * step + h * .5 : 0;
  };
  const officeGlass = glassRule(ctx.plain);
  const tryPlace = (f, tP, hwR, h, fl, pad, storeys, compact) => {
    // Nobody hangs a shop board on the glass of an office tower. A tenant inside has its name low on the lobby front (estimate).
    const office = !storeys && officeGlass(f);
    if (office) {
      if (fl > 1) return 0;
      hwR = Mmin(hwR, 1.3); h = .42; pad = Mmax(pad, 1.2);
    }
    const L = f[10], hw = Mmin(hwR, L * .42, L * .5 - pad);
    // Photographed upper signs straddle a floor line below the 90 cm coping.
    // A compact tenant panel stays on the shop fascia above the first row.
    const yT = fl < 2 ? (office ? f[2] + 2.75 : f[4]) : compact ? f[4] + (fl - 1) * .8 : storeys ? f[2] + (f[5] - .9 - f[2]) * fl / storeys + h * .5 : bandTop(f, h, fl) || f[3] + (fl === 2 ? 2.35 : 5.15) + h;
    const yB = yT - h, occ = f[fl + 12] || (f[fl + 12] = []), lo = pad + hw, hi = L - lo;
    if ((compact && yB < f[2] + 2.6) || hw < .95 || lo > hi + 1e-4 || (fl < 2 ? yB < f[2] + 1.8 : f[5] < yT + .65)) return 0;
    // 후보: 원하는 자리 t0와 기존 간판 양옆. t0에 가까운 순으로 보되 정렬,배열 할당 없이 (프레임마다 GC 줄임)
    const t0 = clamp(tP, lo, hi), nC = occ.length * 2 + 1;
    if (TRY.length < nC) TRY = new Uint8Array(nC * 2);
    TRY.fill(0, 0, nC);
    for (;;) {
      let t = NaN, bd = Infinity, bi = -1;
      for (let c = 0; c < nC; c++) {
        if (TRY[c]) continue;
        const tc = c ? (c & 1 ? occ[(c - 1) >> 1][0] - SIGN_GAP - hw : occ[(c - 1) >> 1][1] + SIGN_GAP + hw) : t0, d = Mabs(tc - t0);
        if (d < bd) bd = d, t = tc, bi = c;
      }
      if (bi < 0) return 0;
      TRY[bi] = 1;
      const s0 = t - hw, s1 = t + hw;
      if (t < lo - 1e-4 || t > hi + 1e-4) continue;
      let ok = 1, up = 0;
      for (let k = 0; k < occ.length && ok; k++) if (s0 < occ[k][1] + MIN_GAP && s1 > occ[k][0] - MIN_GAP) ok = 0;
      for (let k = 0; k < 3 && ok; k++) {
        const s = k ? (k === 1 ? t : s1) : s0, x = f[0] + f[8] * s, z = f[1] + f[9] * s;
        if (H && f[11].glassLobby && yB < H(x, z) + 1.8) ok = 0;
        if (H && office) up = Mmax(up, H(x, z) + 2.33 - yB); // over the heads of people on a slope
        if (!pip(x - f[6] * .18, z - f[7] * .18, f[11].pts) || hitB(x + f[6] * .25, z + f[7] * .25, f[11], yB)) ok = 0;
      }
      if (ok) return occ.push([s0, s1]), [f, t, hw, h, yB + up, yT + up, fl];
    }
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

  const placed = [], scoredC = new Map(), plq = [];
  // Reserve photographed signs before the low-spec limit. Both the register
  // and the existing POI must be inside the same footprint, even for chains.
  if (ctx.signFaces) for (const [x, z, name, fl, nx, nz, share, h, storeys, colors, along = .5] of ctx.signFaces) {
    if (placed.length >= maxN) break;
    const b = hitB(x, z);
    if (!b || hitB(x, z, b)) continue;
    const i = real.findIndex(s => s[4] === name && hitB(s[0], s[1]) === b && !hitB(s[0], s[1], b));
    if (i < 0) continue;
    const [[sx, sz, yaw, cat]] = real.splice(i, 1);
    for (const [, f] of scoreFaces(fGrid.get((sx >> 5) * 65536 + (sz >> 5)), sx, sz, yaw * .01, b)) {
      if (f[11] !== b || nx * f[6] + nz * f[7] < .95) continue;
      const sl = tryPlace(f, f[10] * along, f[10] * share * .5, h, fl, .3, storeys);
      if (sl) { placed.push([...sl, cat, name, 1, colors]); break; }
    }
  }
  const fixed = placed.length;

  // 3) 실제 상가 우선 스냅 (16m 내 외벽 없으면 폐기 → 공중부양 0%, 1~3층 입체 스택 지원)
  for (let i = 0; i < real.length && placed.length < maxN; i++) {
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
    if (!scored.length && lobbyWalls && cat !== 6) scored = lobbyFaces(sx, sz, yawInt, scored);
    if (!scored.length) continue;
    // 업종 6 = 건물 이름(Overture): 꼭대기가 아니라 1층 출입구 위 작은 금속 명판으로(벽 간판 다음에 배치)
    if (cat === 6) { plq.push([scored, name]); continue; }
    // 브랜드 간판의 실제 폭은 worker가 만든 1층 상가 벽에서만. 랜드마크 GLB 등 다른 벽은 기둥, 문을 가릴 수 있어 기존 폭
    const hw0 = clamp(name.length * .2 + .55, 1.1, 2.4), hwB = BRAND_STYLE[name]?.[2]?.w || hw0, hwOf = f => f[12] ? hwB : hw0;
    let sl = 0;
    // Keep one extra fallback face for tenants displaced by the host preference.
    for (let k = 0; k < Mmin(7, scored.length) && !sl; k++) { const f = scored[k][1]; sl = tryPlace(f, scored[k][2], hwOf(f), f[12] && !BRAND_STYLE[name] ? .64 + hashStr(name) % 3 * .08 : .76, 1, .3) || (k < 2 && f[12] && tryPlace(f, scored[k][2], hwB, .72, 2, .3)); }
    const f0 = scored[0][1];
    sl ||= !f0[12] && tryPlace(f0, scored[0][2], hw0, .72, 2, .3) || tryPlace(f0, scored[0][2], hwOf(f0), .70, 3, .3);
    if (!sl && lobbyWalls) sl = fitTenant(lobbyFaces(sx, sz, yawInt, scored), hw0, hwB);
    if (sl) {
      sl.push(cat, name, 1);
      placed.push(sl);
      if (uv && sl[6] === 1 && sl[0][12]) packed = putRoom(packed, posA.length, uv, sl[0], sl[1], cat, name, open);
    }
  }

  // A shop's board runs over most of its window (estimate), whatever the length of the name. Landmark walls and brands keep their size.
  // First it grows around its own place, then it moves to the middle of the window. Three rounds, because a neighbour that moved leaves room.
  // The blade above stays by the first place (home).
  for (let k = 0; k < 3; k++) for (let i = fixed; i < placed.length; i++) {
    const it = placed[i], [f, t, hw, , yB, , fl, , name] = it, home = it[11] ??= [t, hw, hw];
    if (fl !== 1 || !f[12] || f[11].glassLobby || f[19] !== undefined || f[20] !== undefined || BRAND_STYLE[name]) continue;
    const bay = f[10] / Mmax(1, Mrd(f[10] / 4.5)), c = k ? (Mfl(t / bay) + .5) * bay : t, u = c % bay, s0 = t - hw, own = f[13].find(o => Mabs(o[0] - s0) < 1e-6);
    let w = (Mmin(u, bay - u) - .3) * (k && calm(it) ? 1 : .8 + hashStr(name) % 5 * .05);
    for (const o of f[13]) if (o !== own) w = Mmin(w, (o[0] > t ? o[0] - c : c - o[1]) - SIGN_GAP);
    if (!own || w < home[2] + .1 || [-w, w].some(e => hitB(f[0] + f[8] * (c + e) + f[6] * .25, f[1] + f[9] * (c + e) + f[7] * .25, f[11], yB))) continue;
    it[1] = c; it[2] = w; own[0] = c - w; own[1] = c + w;
    if (!k) home[1] = w;
  }

  // A convenience store is often wider than one window: it also takes the free window under the rest of its board.
  if (open.size) for (const [f, t, hw, , , , fl, cat, name] of placed) {
    if (fl !== 1 || !f[12] || !ALL_NIGHT.test(name)) continue;
    const width = f[10] / Mrd(uv[f[18] * 2 + 2] - uv[f[18] * 2]);
    for (const side of [-1, 1]) {
      const next = (Mfl(t / width) + side + .5) * width;
      const taken = placed.some(o => o[0] === f && o[6] === 1 && Mabs(o[1] - next) < width / 2);
      if (!taken && Mabs(next - t) < hw + width * .1) packed = putRoom(packed, posA.length, uv, f, next, cat, name, open);
    }
  }
  if (packed) ctx.rooms(packed, open);
  return yield* addSecondarySigns(placed, plq, pip, hitB, maxN, fixed, officeGlass);
}

function bladeBottom(f, y, h) {
  const mount = f[24];
  if (!mount || mount.length < 3) return y;
  const bottom = f[3] + mount[1] / 100, top = f[3] + mount[2] / 100;
  return y < top && y + h > bottom ? top : y;
}

function* addSecondarySigns(placed, plq, pip, hitB, maxN, fixed, officeGlass) {
  // 3.5) 건물 명판(fl 7): 1층 출입구 위 높이(바닥 +2.3m)에 작게. 상가 없는 벽 우선, 같은 벽 1층 간판과 겹치지 않게
  const extra = [];
  for (const [sc, name] of plq) {
    const n = [...name].length, h = .5, hw = clamp(n * .2 + .25, .7, 2.2), own = sc[0][1][11];
    const cands = sc.filter(e => e[1][11] === own).sort((a, b) => !!a[1][12] - !!b[1][12]).slice(0, 4);
    let done = 0;
    for (const [, f, tC] of cands) {
      const L = f[10], yB = f[2] + 2.3, yT = yB + h, occ = f[13] || (f[13] = []);
      if (done || L < hw * 2 + .8 || f[5] < yT + 1) continue;
      for (const t of [clamp(tC, hw + .4, L - hw - .4), L * .5, hw + .5, L - hw - .5]) {
        if (occ.some(([a, b]) => t - hw < b + MIN_GAP && t + hw > a - MIN_GAP)) continue;
        if ([-hw, 0, hw].some(e => { const x = f[0] + f[8] * (t + e), z = f[1] + f[9] * (t + e); return !pip(x - f[6] * .18, z - f[7] * .18, own.pts) || hitB(x + f[6] * .25, z + f[7] * .25, own, yB); })) continue;
        occ.push([t - hw, t + hw]); extra.push([f, t, hw, h, yB, yT, 7, 5, name, 1]); done = 1; break;
      }
    }
  }

  // 4) 돌출 세로 간판(fl 5): 실제 서울 골목처럼 가게 옆 2층 높이 외벽에 직각으로 매단 세로 판. 상호가 실제 상가 자료일 때만
  // 돌출,꼭대기 간판은 벽 간판 상한(maxN) 밖 별도 몫(maxN의 1/4): 상가가 많은 청크에서도 실제 서울처럼 세로 간판이 남게
  const vMax = Mmin((placed.length * .4) | 0, (maxN * .22) | 0);
  // No inferred vertical or rooftop copies for known placements.
  for (let i = fixed, e0 = extra.length; i < placed.length && extra.length - e0 < vMax; i++) {
    if (!(i & 63)) yield;
    const [f, , , , , yT, fl, cat, name, , , [t, hw]] = placed[i], n = [...name].length;
    if (n < 2 || n > 7 || /[A-Za-z0-9]{3}| /.test(name) || (hashStr(name) & 3) === 3) continue;
    if (officeGlass(f)) { e0--; continue; } // its share does not go to other walls
    const L = f[10], vs = f[16] || (f[16] = []), vc = f[17] || (f[17] = []);
    let vh = n * blade(f, name)[0] + .3, y0 = bladeBottom(f, (fl >= 2 ? yT : f[3]) + (cutBlade(f) ? .25 + (hashStr(name) >>> 20) % 5 * .2 : .45), vh), y1 = y0 + vh;
    // 실제 서울 상가 건물처럼 위층 세입자 세로 간판은 같은 모서리 기둥에 층층이 쌓음
    const col = vc.find(c => Mabs(c[0] - t) < hw + 4 && c[1] + vh + .75 < f[5] && c[2] < 4);
    if (col) {
      const s0 = bladeBottom(f, Mmax(col[1] + .25, y0), vh), xc = f[0] + f[8] * col[0], zc = f[1] + f[9] * col[0];
      if (s0 + vh + .5 < f[5] && !hitB(xc + f[6] * 1.1, zc + f[7] * 1.1, f[11], s0 + vh) && !hitB(xc + f[6] * .25, zc + f[7] * .25, f[11], s0 + vh)) {
        col[1] = s0 + vh; col[2]++; extra.push([f, col[0], .3, vh, s0, s0 + vh, 5, cat, name, 1]); continue;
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
      vs.push(te); vc.push([te, y1, 1]); extra.push([f, te, .3, vh, y0, y1, 5, cat, name, 1]);
      break;
    }
  }

  // 5) 고층 외벽 꼭대기 간판(fl 6): 6층 이상 건물에 실제로 입주한 병원,호텔,은행,백화점 등 입주 상호만 (건물명은 1층 명판), 건물당 1개
  const topB = new Set();
  for (let i = fixed, e0 = extra.length; i < placed.length && extra.length - e0 < (maxN * .25) | 0; i++) {
    if (!(i & 127)) yield;
    const [f, , , , , , , cat, name] = placed[i], n = [...name].length;
    if (topB.has(f[11]) || n < 2 || n > 10 || f[5] - f[2] < 17 || !TOP_RE.test(name)) continue;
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
let faced = true; // the lowest quality keeps the plain face, so its letter atlas stays at 4 MB
export const setSignFaces = on => { faced = on; };
export const setSignBrands = (o, look) => {
  if (look) LOOK = { ...look, rooms: look.rooms.map(r => r.map((v, i) => i > 1 ? RegExp(v, 'i') : v)), rules: look.faces?.rules.map(([r, p]) => [RegExp(r, 'i'), p]) };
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

const WIN_C = ['#fbf8f2', '#ffd43b', '#ff6b6b', '#fbf8f2', '#74c0fc', '#fbf8f2'];
const NEON = /(노래|코인|PC|피씨|호프|포차|주점|모텔|클럽|펍|게임|당구|비어|맥주|BAR|Bar)/;
const V_BG = ['#c92a2a', '#1c5fb8', '#f2efe6', '#e8590c', '#2b8a3e', '#1d3f78', '#c2255c', '#f2efe6'];
// 위층 판과 글자 색(추정). 흰 바탕이 가장 흔하고 약간 바랜 색.
const flex = () => LOOK.flex || [['#e9e6dc', '#1b4685']];
// 채널 글자를 받치는 갈바 판과 글자 색(추정)
const trays = () => LOOK.tray || [['#293643', '#f8f6f0']];
// Boards over a shop front (estimate): white with blue, red, green or black letters, then red, blue, green, yellow, orange, wood brown, charcoal and black.
// White, red, yellow and blue boards stand between the dark ones on every Korean shopping street. One row of picks per trade, the last for pharmacies.
const WHITE = '#f3f0e7', BOARDS = [[WHITE, '#1b4a94'], [WHITE, '#b8242a'], [WHITE, '#1c6a45'], [WHITE, '#26282c'], ['#b9262b', WHITE], ['#1f5aa8', WHITE], ['#1f7a48', WHITE], ['#e6b92e', '#2a2320'], ['#cf6420', WHITE], ['#6b4327', '#f6ecd6'], ['#232830', WHITE], ['#1a1b1d', '#f0c23a']];
const PICK = ['1344789ab', '13456789a', '000256', '0123567', '1348ab', '023569a', '226'];
// Streets of small cafes and studios: Seongsu, Yeonnam, Hannam, Garosu-gil, Seochon, Mangwon as [x, z, radius] in metres. Six boards in ten there
// (estimate; one in twelve elsewhere) are plain sheet, wood or plaster with small single letters set apart on it. Places and colours: `look` in public/data/sign-brands.json, eight sheets.
const calm = ([f, , , , , , , cat, name]) => !pharmacy(cat, name) && !/분식|떡볶|국밥|식당|의원$|부동산/.test(name) &&
  LOOK.sheets && (hashStr(name) >>> 16) % 100 < (LOOK.at.some(c => Mhy(f[0] - c[0], f[1] - c[1]) < c[2]) ? 60 : 8);
const TOP_RE = /(병원|호텔|웨딩홀|백화점|증권|컨벤션)$|^.{2,4}은행$/;

function signStyle(it) {
  const [f, , , , , , fl, cat, name] = it, br = it[10] || BRAND_STYLE[name];
  // 건물 명판: 짙은 석재,금속 판에 황동 글자, 밤에도 거의 안 빛남
  if (fl === 7) return { style: 'halo', bg: '#45484d', face: '#ead7a0', accent: '#45484d' };
  if (fl === 6) return { style: 'bar', face: br ? (parseInt(br[0].slice(1, 3), 16) > 200 ? br[1] : br[0]) : '#f8f6f0' };
  if (br) return { style: 'panel', bg: br[0], face: br[1], accent: br[1], sp: br[2] };
  const h = hashStr(name);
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
    return { style: 'panel', calm: 1, plain: 1, bg, face };
  }
  if (clean && sm < 9) {
    if (backedLetters(it)) return { style: 'bar', face: cat === 2 ? '#eefaf4' : h & 8 ? '#faf3e2' : '#f8f6f0' };
    const [tray, face] = trays()[(h >>> 9) % trays().length];
    return { style: 'bar', tray, face };
  }
  // Separate bits choose the board, colour and underline.
  const plain = Mfl(it[1] * 8) % 4 > 0, tone = h >>> 8, rx = pharmacy(cat, name);
  if (clean ? sm < 11 : sm >= 10) return { style: 'halo', bg: HALO_BG[tone % HALO_BG.length],
    face: '#f4e8ce', plain, accent: rx ? '#12b886' : cat ? '#7aa2c8' : '#d4a359' };
  const row = PICK[rx ? 6 : cat] || PICK[5], [bg, face] = BOARDS[parseInt(row[tone % row.length], 16)];
  return { style: 'panel', bg, face, plain, accent: rx ? '#12b886' : face };
}

export function signMount(it) {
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

export function countSignVerts(items) {
  let quads = 0;
  for (const it of items) {
    const blade = it[6] === 5;
    const { style, sp, flat, tray, plain } = blade ? {} : signStyle(it);
    let n = 0;
    for (const ch of sp?.ch || it[8]) if (ch !== ' ') n++;
    if (blade) { quads += ARMS + 6 + n * 2; continue; }
    if (style === 'win') { quads += n + 1 + (backedLetters(it) ? 1 : 0); continue; }
    const bar = style === 'bar';
    const board = flat || bar && (tray || backedLetters(it)) ? 5 : bar ? 2 :
      sp ? 5 + (sp.s?.length || 0) + (sp.g?.length || 0) : plain ? 5 : 6;
    quads += board + n * (flat ? 1 : bar && !tray ? 3 : 2) + (pharmacy(it[7], it[8]) ? 2 : 0);
  }
  return [quads * 4, quads * 6];
}

// 정면과 측면은 세로로 선 사각형이다. 위아래 마개는 뒤쪽 두 점까지 준다.
function face(B, nx, ny, nz, u, col, em, y0, y1, x0, z0, x1, z1, x2 = x1, z2 = z1, x3 = x0, z3 = z0) {
  const v = B.v, I = B.idx, o = B.i;
  for (let k = 0; k < 4; k++) {
    const p = (v + k) * 3, t = (v + k) * 2;
    B.pos[p] = k === 0 ? x0 : k === 1 ? x1 : k === 2 ? x2 : x3;
    B.pos[p + 1] = k < 2 ? y0 : y1;
    B.pos[p + 2] = k === 0 ? z0 : k === 1 ? z1 : k === 2 ? z2 : z3;
    B.norm[p] = nx; B.norm[p + 1] = ny; B.norm[p + 2] = nz;
    B.col[p] = col[0]; B.col[p + 1] = col[1]; B.col[p + 2] = col[2];
    B.em[v + k] = em;
    B.uv[t] = u[u.length === 4 && (k === 1 || k === 2) ? 2 : 0];
    B.uv[t + 1] = u[u.length === 4 && k < 2 ? 3 : 1];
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
const blade = (f, name) => BLADES[cutBlade(f) ? (hashStr(name) >>> 13) % 6 : 0];

// 돌출 세로 간판: 외벽에서 0.12m 띄워 직각으로 0.62m 내민 두께 17cm 등상자(치수 추정), 위아래 철물 두 개, 글자는 위에서 아래로 양면
function bakeVertical(B, it, atlas) {
  const [f, t, , vh, yB, yT, , , name] = it, nx = f[6], nz = f[7], tx = f[8], tz = f[9];
  // Extend the back of a projecting panel to its support. Do not
  // change its lettering or the original shop position used for lookup.
  const mount = signMount(it), [pitch, wide] = blade(f, name), half = f[22] || wide;
  const out = .12 + half + mount, cx = f[0] + tx * t + nx * out, cz = f[1] + tz * t + nz * out, th = .17;
  frameUv(atlas);
  // 세로 간판은 원색 판에 흰 글자(흰 판이면 빨간 글자)가 대부분이라 어두운 판 대신 원색표에서 고릅니다
  const br = BRAND_STYLE[name], h = hashStr(name), bg = br ? br[0] : V_BG[h % V_BG.length], wht = !br && bg === '#f2efe6';
  const bgC = lin(bg), faceC = lin(br ? br[1] : wht ? '#c92a2a' : '#fbf8f2');
  // box는 (법선 n', 반폭 축 r'=(n'z,-n'x))로 그리므로 n'=외벽 접선, r'=±외벽 법선이 됩니다
  box(B, cx - tx * (th * .5 - .02) - nx * mount / 2, cz - tz * (th * .5 - .02) - nz * mount / 2,
    tx, tz, half + mount / 2, yB, yT, th - .02, bgC, lin(ALU), .5, true);
  // Two steel arms from the wall into the box, seen from both sides and from above.
  const steel = lin('#4c5054'), ax = f[0] + tx * t + nx * .06, az = f[1] + tz * t + nz * .06;
  for (const y of [yB + .16, yT - .22]) {
    for (const s of [1, -1]) quad(B, ax, az, tx * s, tz * s, .03, -.07, .07, y, y + .06, _su, steel, 0);
    // One plate across the wall carries each arm.
    quad(B, ax - nx * .06, az - nz * .06, nx, nz, .012, -.1, .1, y - .06, y + .12, _su, steel, 0);
  }
  quad(B, cx, cz, -tx, -tz, th * .5, -half, half, yB, yT, _fr, bgC, .5); // 뒷면(box는 5면만 그림)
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

// The atlas entries of a shop's name. Sign makers use many typefaces: the trade and the name choose one (scripts/build-sign-faces.py), if it
// holds every letter of the name. A letter of face n is the atlas key made of the control character n and the letter itself.
function letters(it) {
  const name = it[8], chars = [...name];
  if (faced && LOOK.rules && !it[10] && !BRAND_STYLE[name] && it[6] < 6) {
    const p = LOOK.rules.find(r => r[0].test(name))[1], h = hashStr(name) >>> 11;
    for (let k = 0; k < p.length; k++) {
      const f = +p[(h + k) % p.length], set = LOOK.faces.sets[f - 1];
      if (!f) break;
      if (chars.every(c => c === ' ' || set.includes(c))) return chars.map(c => c === ' ' ? c : String.fromCharCode(f) + c);
    }
  }
  return chars;
}

// The atlas entries bakeGlyphSign asks for, in the same order.
function signLetters(it) {
  const sp = it[6] < 5 && (it[10] || BRAND_STYLE[it[8]])?.[2], own = sp?.ch || letters(it); // the same brand test as signStyle
  return sp?.g ? [...own, ...sp.g.map(g => g[0])] : own;
}

export function bakeGlyphSign(B, it, atlas) {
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
    quad(B, cx, cz, nx, nz, film ? .029 : .02, -hw * .9, hw * .9, yB + h * .04, yB + h * .1, _su, lin(S.accent), .6);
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
    box(B, cx, cz, nx, nz, hw, yB, yT, frontD, lin(S.bg), sp || halo || S.calm ? lin(S.bg, .45) : lin(ALU, .8), S.calm ? 0 : halo ? .12 : .45, !sp && !halo && !S.calm); // 밤엔 아크릴 판 전체가 뒤에서 켜진 듯(halo는 글자 뒤 후광만)
    // 브랜드 간판은 실제 간판의 가로 색 띠, 그 밖에는 하단 포인트 띠
    if (sp) for (const [a, b, c] of sp.s || []) quad(B, cx, cz, nx, nz, frontD + .004, -hw, hw, yB + h * a, yB + h * b, _su, lin(c), .45);
    else if (!S.flat && !S.plain) quad(B, cx, cz, nx, nz, frontD + .004, -hw * .86, hw * .86, yB + h * .1, yB + h * .14, _su, lin(S.accent), .3);
  }
  // 2) 약국 십자
  let x0 = -hw * .88, x1 = hw * .88;
  if (!win && pharmacy(cat, name)) {
    const cs = h * .5, ccx = x0 + cs * .6, cC = lin(halo ? '#e7d7b4' : '#12c086'), d = frontD + .03;
    quad(B, cx, cz, nx, nz, d, ccx - cs * .5, ccx + cs * .5, ym - cs * .16, ym + cs * .16, _su, cC, 1);
    quad(B, cx, cz, nx, nz, d + .001, ccx - cs * .16, ccx + cs * .16, ym - cs * .5, ym + cs * .5, _su, cC, 1);
    x0 += cs * 1.25;
  }
  // 3) 글자(앞면 + 측면 2겹)
  const chars = sp?.ch || letters(it), slots = chars.map(ch => atlas.glyph(ch));
  let lh = h * (bar ? .74 : sp?.k || .6), adv = 0;
  for (const s of slots) adv += atlas.adv(s);
  const gap = S.calm ? .22 : 0; adv += gap * (chars.length - 1);
  if (!chars.length || !(adv > 0)) return;
  const gs = sp?.g ? h * .76 : 0, gw = gs * 1.12, avail = x1 - x0 - gw;
  const cut = win || sp ? 0 : hashStr(name) >>> 13;
  let sx = 1;
  if (win) lh = Mmin(h * .82, hw * 1.8 / adv);
  else if (S.calm) lh = Mmin(h * (.34 + cut % 3 * .05), avail / adv);
  else {
    if (!sp) {
      sx = [1, .9, 1.12, 1][cut % 4];
      if (!bar) lh *= [1, .86, 1.1][cut % 3];
    }
    if (adv * lh * sx > avail) { sx = Mmax(sp ? .62 : .78, Mmin(sx, avail / (adv * lh))); lh = Mmin(lh, avail / (adv * sx)); }
  }
  const q = lh / .78, lw = lh * sx;
  let pen = S.calm && cut % 5 < 2 ? x0 : (x0 + x1) * .5 - adv * lw * .5 + gw * .5;
  const yo = bar || S.flat ? 0 : h * (sp?.y ?? .04);
  for (let i = 0; gs && i < sp.g.length; i++) {
    const s = atlas.glyph(sp.g[i][0]), gx = pen - gw;
    if (!s) continue;
    atlas.uv(s, _uv);
    quad(B, cx, cz, nx, nz, frontD + .02 + i * .003, gx, gx + gs, ym + yo - gs * .5, ym + yo + gs * .5, _uv, lin(sp.g[i][1]), .8);
  }
  const fD = bar ? frontD : S.flat ? frontD + .006 : frontD + (S.calm ? .05 : .045);
  const layers = win ? [film ? .03 : .022] : S.flat ? [fD] : S.tray ? [fD - .015, fD - .05] : bar ? [fD, fD - .04, fD - .09] : [fD, fD - .022];
  const em = win ? 1 : S.calm ? .5 : halo ? .3 : NEON.test(name) ? 2 : 1;
  const qy0 = win ? yB + h * .55 - q * .5 : ym - q * .5 + yo;
  const qy1 = win ? yB + h * .55 + q * .5 : qy0 + q;
  for (let k = 0; k < chars.length; k++) {
    const s = slots[k], a = atlas.adv(s), cxk = pen + a * lw * .5;
    pen += (a + gap) * lw;
    if (!s || chars[k] === ' ') continue;
    atlas.uv(s, _uv);
    const qx0 = cxk - q * sx * .5, qx1 = cxk + q * sx * .5;
    const fc = sp?.co ? lin(sp.co[k]) : faceC, sc = sp?.co ? lin(sp.co[k], .28) : sideC;
    for (let j = 0; j < layers.length; j++) {
      const drop = j === 2 ? .009 : 0;
      quad(B, cx, cz, nx, nz, layers[j], qx0, qx1, qy0 - drop, qy1 - drop, _uv, j ? sc : fc, j ? 0 : em);
    }
  }
}

function makeBuf(nv, ni) {
  const B = {
    v: 0, i: 0,
    pos: new Float32Array(nv * 3), norm: new Float32Array(nv * 3), uv: new Float32Array(nv * 2), col: new Float32Array(nv * 3), em: new Float32Array(nv),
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

function finishGeo(B, sphere) {
  const geo = new THREE.BufferGeometry();
  const sub = (a, n) => a.length === n ? a : a.subarray(0, n);
  geo.setAttribute('position', new THREE.BufferAttribute(sub(B.pos, B.v * 3), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(sub(B.norm, B.v * 3), 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(sub(B.uv, B.v * 2), 2));
  geo.setAttribute('color', new THREE.BufferAttribute(sub(B.col, B.v * 3), 3));
  geo.setAttribute('aSgEm', new THREE.BufferAttribute(sub(B.em, B.v), 1));
  geo.setIndex(new THREE.BufferAttribute(sub(B.idx, B.i), 1));
  geo.boundingSphere = sphere;
  // 간판 메시는 올린 뒤 다시 읽지 않으므로 GPU에 올라가면 CPU 사본(미리 크게 잡은 버퍼 포함)을 놓는다
  return dropCpu(geo, 1);
}

export function createSignChunkTask(shops, heightAt, em = .08, ctx = null) {
  if (!ctx?.blds?.length || !ctx?.pip) return null;
  let items = null, gen = null, n = 0, B = null, cursor = 0, mesh = null, disposed = false;
  const atlas = getSignAtlas();
  const signNames = [], signInfo = [], rects = [], spots = [], blades = [];
  const bounds = new THREE.Box3(), sphere = new THREE.Sphere();
  let scanned = 0, radius2 = 0;
  return {
    get total() { return n; },
    get done() { return !!mesh || disposed; },
    step(deadlineMs, maxPerStep = 48, getEm = null) {
      if (disposed || mesh) return mesh;
      if (!items) {
        gen ||= planSignsGen(shops, { ...ctx, heightAt });
        let r;
        do r = gen.next(); while (!r.done && performance.now() < deadlineMs);
        if (!r.done) return null;
        items = r.value; gen = null;
        n = items.length;
        if (!n) { disposed = true; return null; }
        if (performance.now() >= deadlineMs) return null;
      }
      if (!B) {
        // Rasterise glyphs only while baking individual signs. A cold
        // district may introduce hundreds of letters in this one task.
        const [nv, ni] = countSignVerts(items);
        B = makeBuf(nv, ni);
        if (performance.now() >= deadlineMs) return null;
      }
      const begin = B.v * 3;
      let drawn = 0;
      while (cursor < n && drawn < maxPerStep * 8) {
        if (drawn > 0 && performance.now() >= deadlineMs) break;
        const it = items[cursor];
        // Only a sign with letters nobody has used yet waits for them.
        if (deadlineMs < Infinity && !atlas.ahead(signLetters(it), deadlineMs)) break;
        bakeGlyphSign(B, it, atlas);
        // Record the shop front while it is in hand. A second pass of
        // map/filter/flatMap here used to finish all 1,500 in one frame.
        const [f, t, hw, , yB, yT, floor, cat, name] = it;
        signNames.push(name);
        if (floor !== 5) {
          const x = f[0] + f[8]*t, z = f[1] + f[9]*t;
          rects.push(x, z, yB, yT, hw, f[6], f[7]);
          if (floor < 5) signInfo.push([x, z, yB, name, cat, f[6], f[7], floor]);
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
        mesh = new THREE.Mesh(finishGeo(B, sphere), mat);
        Object.assign(mesh.userData, { isSign: true, signCount: n, signNames, signInfo, rects, spots, blades });
        mesh.castShadow = mesh.receiveShadow = false;
        B = null;
        return mesh;
      }
      return null;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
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
