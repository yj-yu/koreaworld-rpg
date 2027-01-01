// 나무 흔들림: 실황 바람(weather.liveData 풍속, 풍향) 또는 고른 날씨로 가로수, 숲 나무의 잎 덩어리를 바람 부는 쪽으로 휘게 하고 흔든다.
// 휘는 정도는 풍속 제곱에 비례(바람 힘), 10 m/s(보퍼트 5, 잎 달린 작은 나무가 흔들림)에서 나무 꼭대기가 높이의 약 2%, 20 m/s 넘으면 더 안 커짐(추정).
// 흔들림 주기는 약 2.5초(가로수 고유 진동 0.3~0.5 Hz 안팎, 추정). 그림자, 줄기는 그대로(단순화). 꼭짓점 셰이더 몇 줄이라 그리기 호출은 늘지 않음.
import { carWet } from './fleet/finish-values.js';
export const SWAY_K = 4e-4, SWAY_MAX_MS = 20, SWAY_PICK = { wind: 12, rain: 6, snow: 4 };
// 지금 쓸 풍속(m/s): 실황이면 실황 값, 아니면 고른 날씨(바람 12, 비 6, 눈 4, 그 밖은 평년 기본값)
export function swayWindMs(W) {
  const L = W?.liveData, v = +L?.windSpeedMs;
  if (W?.liveOn && Number.isFinite(v)) return Math.max(0, v);
  return Math.max(Number.isFinite(v) ? v : 3.6, SWAY_PICK[W?.mode] || 0);
}
// 세계 좌표(x 동, z 남)의 휨 벡터: 바람이 불어 가는 쪽(풍향은 불어오는 쪽, 북에서 시계 방향 도)
export function treeWind(W, out = [0, 0]) {
  const v = Math.min(SWAY_MAX_MS, swayWindMs(W)), a = SWAY_K * v * v, r = (+W?.liveData?.windDirDeg || 0) * Math.PI / 180;
  out[0] = -Math.sin(r) * a; out[1] = Math.cos(r) * a;
  return out;
}
// 인스턴스 나무(모형 높이 0~1)의 꼭짓점: 0.3 위부터 제곱으로 휘고, 나무마다 다른 위상으로 0.65~1배 사이를 오간다.
// 인스턴스 행렬은 y축 회전과 가로 w, 세로 h 축척: 세계 휨 D = uWind * f * w 를 모형 좌표로 되돌리면 (transpose(M) D).xz / w^2
// 셰이더 공용 값: uWind(세계 휨 벡터), uSwayT(초). streamer가 2초마다(바람), 프레임마다(시각) 채운다
export const SWAY_U = { uWind: { value: new Float32Array(2) }, uSwayT: { value: 0 }, uWave: { value: 1 }, uBloom: { value: 0 }, uChShare: { value: .18 }, uAut: { value: 0 }, uIce: { value: 0 } };
export const SWAY_HEAD = 'uniform vec2 uWind;uniform float uSwayT;';
const PHASE = '(.825+.175*sin(uSwayT*2.5+instanceMatrix[3].x*.21+instanceMatrix[3].z*.17))';
export const SWAY_GLSL = /* glsl */ `#ifdef USE_INSTANCING
{float sy=max(transformed.y-.3,0.),w2=max(dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz),1e-4);vec3 iw=vec3(uWind.x,0.,uWind.y)*(.825+.175*sin(uSwayT*2.5+instanceMatrix[3].x*.21+instanceMatrix[3].z*.17));transformed.xz+=(transpose(mat3(instanceMatrix))*iw).xz*sy*sy*inversesqrt(w2);}
#endif
`;
// 인도 가로수(sidewalk-props, 미터 단위 모형 높이 TREE_BASE_H 8 m, 인스턴스 가로 축척 1): 잎(aKind 4)만
export const SWAY_GLSL_M = `#ifdef USE_INSTANCING
if(abs(aKind-4.)<.5){float sy=max(transformed.y/8.-.3,0.);vec3 iw=vec3(uWind.x,0.,uWind.y)*8.*${PHASE};transformed.xz+=(transpose(mat3(instanceMatrix))*iw).xz*sy*sy;}
#endif
`;
// 물결 거칠기: 강, 호수, 바다 물 셰이더의 법선 기울기 배율. 잔잔하면(1 m/s 아래) 거울처럼, 바람이 셀수록 잔물결이 거칠어진다
// (보퍼트 1~2 잔물결, 4 작은 파도, 5~6 흰 물마루). 평년 기본 풍속 3.6 m/s에서 1(예전 모습), 10 m/s 넘으면 2에서 멈춤(추정)
export const WAVE_MIN = .45, WAVE_PER_MS = .153, WAVE_MAX = 2;
export const waveK = W => Math.min(WAVE_MAX, WAVE_MIN + WAVE_PER_MS * Math.min(SWAY_MAX_MS, swayWindMs(W)));
// 물 셰이더(streamer-shaders.json lake, hanWater f)에 배율을 넣는다. 찾는 줄이 없으면 그대로(예전 물)
// 호수 얼음(uIce, weather.lakeIce): 큰 얼룩 노이즈가 uIce 아래인 곳이 얼음. 얼음은 물결 없이 흐린 회백색(밤엔 어둡게), 햇빛 반사는 약하게(추정)
export const ICE_F = /* glsl */ `vec3 iC=mix(vec3(.56,.62,.66),vec3(.08,.1,.14),uNight)*(.82+.18*lwN(vW.xz*.3).x)+uSunCol*pow(nh,12.)*.12*(1.-uNight);col=mix(col,iC,ic);`;
export const waveLake = f => f.replace('uniform float uTime,', 'uniform float uWave,uIce;uniform float uTime,').replace('void main(){float t=uTime,', 'void main(){float ic=uIce>0.?1.-smoothstep(uIce*1.3-.25,uIce*1.3-.2,lwN(vW.xz*.006).x):0.;float t=uTime,').replace('vec3(g.x*.44,1.,g.y*.44)', 'vec3(g.x*.44*uWave*(1.-ic),1.,g.y*.44*uWave*(1.-ic))').replace('float fg=smoothstep(uFogNear', ICE_F + 'float fg=smoothstep(uFogNear');
export const waveHan = f => 'uniform float uWave;\n' + f.replace('vec3(g.x*.16,1.,g.y*.16)', 'vec3(g.x*.16*uWave,1.,g.y*.16*uWave)');
// 나무 위 눈: 가지 그림(알파)의 바로 아래쪽이 가지인 곳, 곧 가지 윗선에만 흰 줄을 얹어 가지 밑과 속은 어둡게 남는다. 가지가 한 화소보다
// 가늘어지는 먼 곳은 가지 넓이의 일부만 희게. 잎이나 솔잎이 있으면 다발 윗면에 덩어리로 얹는다. 두께, 비율은 눈대중(추정)
// 눈 덮임 세기 공용 유니폼(내리는 눈, 실황 쌓인 눈 중 큰 값): streamer _px.uSnow(땅, 벽, 나무)와 인도, 공원 소품(sidewalk-props buildMaterial)이 같이 씀
export const SNOW_U = { value: 0 };
export const SNOW_V = /* glsl */ `#ifdef USE_INSTANCING
vSnUp=normalize(mat3(modelMatrix)*(mat3(instanceMatrix)*objectNormal)).y;
#else
vSnUp=normalize(mat3(modelMatrix)*objectNormal).y;
#endif
`;
const SNOW_A = 'float snA=uSnow;';
export const SNOW_F = `if(uSnow+uSnowL.y>0.){${SNOW_A}` + /* glsl */ `
vec3 snV=normalize(vViewPosition),snW=cameraPosition-vec3(dot(viewMatrix[0].xyz,vViewPosition),dot(viewMatrix[1].xyz,vViewPosition),dot(viewMatrix[2].xyz,vViewPosition));
float snD=dot(snV,viewMatrix[1].xyz),snN=.5+.5*sin(snW.x*4.7+2.*sin(snW.z*3.1))*sin(snW.z*5.3+snW.y*6.1),snG=smoothstep(.004,.03,diffuseColor.g-max(diffuseColor.r,diffuseColor.b));
float snC=smoothstep(.86-.32*snA,1.06-.24*snA,vSnUp+.7*snN-.35)*smoothstep(-.75,.05,snD)*min(1.,1.6*snA);
#ifdef USE_MAP
vec2 snY=dFdy(vMapUv);
float snP=length(snY),snB=texture2D(map,vMapUv-snY*max(1.,.0032*(.5+snA)/max(snP,1e-5))).a,snM=smoothstep(.002,.012,snP);
float snL=min(1.,3.*snA)*mix(clamp((snB-diffuseColor.a)*2.6,0.,1.),.12*snA+.2*snN*snA,snM)*mix(.35,1.,smoothstep(-.6,.5,vSnUp));
diffuseColor.a=max(diffuseColor.a,snB*(1.-snM)*min(1.,3.*snA)*(1.-snG));
snC=mix(max(snL,.8*snA*smoothstep(.2,.9,snD)),max(snC*(.46+.3*snN),.6*snL),snG);
#endif
diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.45*min(1.,1.5*snA)*(1.-.35*snG)),vec3(.84,.83,.92),snC);}`;
// 바늘잎나무는 묵은 갈색 잎까지 모두 덩어리로 얹는다
export const SNOW_PINE = ['snG=smoothstep(.004,.03,diffuseColor.g-max(diffuseColor.r,diffuseColor.b))', 'snG=1.'];
// 높은 산 겨울 눈(streamer SG_U.uSnowL: 눈 덮인 해발, 세기): 그 높이 위 나무 꼭대기도 하얗게(땅 눈과 같은 높이, 내리는 눈이 있으면 그쪽이 덮음)
// 선언 줄을 새로 넣지 않고 기존 문장 뒤에 붙임(빌드가 GLSL 문자열 앞뒤 줄바꿈을 지워 #endif#ifdef가 됨)
const SNY_I = 'vSnUp=normalize(mat3(modelMatrix)*(mat3(instanceMatrix)*objectNormal)).y;', SNY_N = 'vSnUp=normalize(mat3(modelMatrix)*objectNormal).y;';
export const SNOW_LF = 'float snA=max(uSnow,uSnowL.y*smoothstep(uSnowL.x,uSnowL.x+150.,vSnY));';
export const snowLineTrees = s => { s.vertexShader = s.vertexShader.replace('varying float vSnUp;', 'varying float vSnUp;varying float vSnY;').replace(SNY_I, SNY_I + 'vSnY=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).y;').replace(SNY_N, SNY_N + 'vSnY=(modelMatrix*vec4(0.,0.,0.,1.)).y;'); s.fragmentShader = s.fragmentShader.replace('varying float vSnUp;', 'varying float vSnUp;varying float vSnY;uniform vec2 uSnowL;').replace(SNOW_A, SNOW_LF); return s; };
// 줄기와 굵은 가지(가지 GLB): 위를 보는 쪽에만 띠처럼 얹힌다. 법선이 정해진 뒤에 붙임
// 젖은 껍질은 눈 밑에서 더 어둡다
export const SNOW_BARK = /* glsl */ `{float u=dot(normal,viewMatrix[1].xyz);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.45*min(1.,1.5*uSnow)),vec3(.8,.84,.9),smoothstep(.62-.34*uSnow,.72-.24*uSnow,u)*min(1.,2.5*uSnow));}`;
// 소품 위 눈, 빗물(app-ext/snow-cover.js)은 처음 젖거나 눈이 쌓일 때 받는다
let cover;
const coverSync = () => { if (globalThis.document?.baseURI && (cover || SNOW_U.value > .01 || carWet.value > .05)) (cover ||= import(/* @vite-ignore */ new URL('app-ext/snow-cover.js', document.baseURI).href).then(m => m.default(SNOW_U, carWet), () => null)).then(f => f?.()); };
// 2초마다: 나무 휨, 물결
export function windSync(W) { coverSync(); treeWind(W, SWAY_U.uWind.value); SWAY_U.uWave.value = waveK(W); iceSync(W); }
export const iceSync = W => { const v = W?.lakeIce; SWAY_U.uIce.value = Number.isFinite(v) ? v : 0; return SWAY_U.uIce.value; };
// 벚꽃 (season.js cherryBloom): 활엽 수관 가운데 vCh가 uChShare 아래인 나무만 연분홍으로. vCh는 x 자리의 1/8 m 아래 자투리라 숲에서는 고르게 퍼지고,
// 수종을 아는 가로수는 markCherry가 자리를 최대 6.25 cm 옮겨 벚나무인지 적어 둔다. 가지 끝 꽃이라 윗면, 옆면 모두 (단순화)
export const markCherry = (x, cherry) => (Math.round(x * 8 + .03 - (cherry ? .08 : .6)) + (cherry ? .08 : .6) - .03) / 8;
export const BLOOM_V = /* glsl */ `#ifdef USE_INSTANCING
vCh=fract(instanceMatrix[3].x*8.+.03);
#else
vCh=1.;
#endif
`;
// 가을에는 같은 벚나무가 붉은 주황으로 물든다(은행, 느티 금빛과 섞여 한 가지 색이 아니게, uAut = treeSeason 단풍 짙기)
export const BLOOM_F = /* glsl */ `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.84,.89)*1.1,uBloom*.88*step(vCh,uChShare));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.26,.12),uAut*.8*step(vCh,uChShare));`;
