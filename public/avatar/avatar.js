// Quaternius 모듈러 아바타 매니저 & 커스터마이징 UI
// 번들 밖 모듈(src/lazy-entry.js가 extMod('avatar')로 부름). 쓰는 번들 함수와 three는 __koopLib로 받는다. CSS는 src/avatar/avatar.css(번들)
const { THREE, GLTFLoader, lruG, mkEl, ldJ, svJ, makeGeo, getSh } = globalThis.__koopLib;
import { plainView } from '../lib/plain-view.js';
import { buildCarry, buildHeadAcc, buildBackAcc, buildChestGear, critique, improve, generate, seoulLooks } from './avatar-style.js';
import { drawFace, skinHeight } from './face.js';
import { createMotion, PB, bindAnkles, switchClip as playClip, clipRateOf, stepCitizenMotion, restoreGrip } from './avatar-motion.js';
import { collection, tailor, trimFor, collectionToken, readCollectionToken } from './collection.js';
import * as LK from './look.js';
import { readTarget, whenRead } from '../ui/read-target.js';
import { wanted as newPeople, onGiveUp, givenUp, giveUp, trouble } from '../people/switch.js';
const { WIDTH } = LK;

let AM, amP, SKEY, PKEY, ADIR, MPATH, PARTS, COLORS, COP, PRULES, AVC, AVRE;
const { max: Mx, min: Mn, abs: Ma, hypot: Mh, floor: Mf, round: Mr, random: Mrnd, sin: Ms, cos: Mc, PI } = Math;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), M4 = () => new THREE.Matrix4(), Q4 = () => new THREE.Quaternion(), D = globalThis.document;
const midOf = s => s.l.clone().add(s.r).multiplyScalar(.5);
const grps = g => g.groups.length ? g.groups : [{ start: 0, count: g.index ? g.index.count : g.attributes.position.count, materialIndex: 0 }];
const onSk = (sc, fn) => sc.traverse(o => o.isSkinnedMesh && fn(o));

// A world-space float32 bone texture loses centimetres near Rason. Keep
// world matrices for the CPU (eyes, grip, raycasts) and move the palette
// origin to the first joint before the renderer rounds each translation.
let poseOffset;
function uploadPose() {
  const origin = this.bones[0].matrixWorld.elements, out = poseOffset ||= M4();
  for (let i = 0; i < this.bones.length; i++) {
    const a = out.multiplyMatrices(this.bones[i].matrixWorld, this.boneInverses[i]).elements;
    a[12] -= origin[12]; a[13] -= origin[13]; a[14] -= origin[14];
    out.toArray(this.boneMatrices, 16 * i);
  }
  if (this.boneTexture) this.boneTexture.needsUpdate = true;
}
// Cancel that shift in the inverse bind matrix for both colour and shadow.
// Meshes sharing a palette can have different parents. Use each mesh's
// linear inverse, and leave its translation small even when it is turned.
function drawPose() {
  const b = this.bindMatrixInverse.elements, o = this.skeleton.bones[0].matrixWorld.elements, m = this.matrixWorld.elements;
  const x = o[12] - m[12], y = o[13] - m[13], z = o[14] - m[14];
  b[12] = b[0] * x + b[4] * y + b[8] * z;
  b[13] = b[1] * x + b[5] * y + b[9] * z;
  b[14] = b[2] * x + b[6] * y + b[10] * z;
}
function endPose() { this.bindMatrixInverse.copy(this.matrixWorld).invert(); }
function localSkin(m) {
  if (!m.isSkinnedMesh || m.bindMode !== 'attached' || !m.skeleton.bones.length) return;
  m.skeleton.update = uploadPose;
  m.onBeforeRender = m.onBeforeShadow = drawPose;
  m.onAfterRender = m.onAfterShadow = endPose;
}

const dispFm = ins => { if (ins.fm) { ins.fm.removeFromParent(); ins.fm.geometry.dispose(); ins.fm = null; } };

// Stable profile ids. A cut borrows its source mesh without registering
// another part, so existing saved part indices and network tokens stay valid.
export const hairCuts = [
  ['m-crop', '텍스처 크롭', 'm-casualhoodie-head'],
  ['m-volume', '볼륨 가르마', 'm-suit-head'],
  ['m-wolf', '울프컷', 'm-suit-head'],
  ['f-lowpony', '로우 포니', 'm-casual2-head'],
  ['f-curl', 'C컬 단발', 'f-casual-head'],
  ['f-layer', '레이어드 롱', 'f-casual-head'],
];
// The smaller source skulls expose the crown and temples after transplant.
const refit = new Set(['f-adventurer-head', 'f-soldier-head', 'f-casual-head', 'f-suit-head', 'f-scifi-head']);
const sources = new Map(hairCuts.map(([id, , source]) => [id, source]));
const hairSource = id => sources.get(id) || id;

// Work in eye-spacing units on a private copy, keeping the hairline anchored.
// Deform only once per cut and head, before the normal and hat fitting passes.
const ramp = t => Mn(1, Mx(0, t));
function sculptHair(id, s, mid, v) {
  const x = v.dot(s.rt) / s.d, y = v.dot(s.u) / s.d, z = v.dot(s.f) / s.d;
  const crown = ramp((y - .65) / 1.15), front = ramp(z + 1), back = ramp(-z - 1.05);
  const ends = ramp((.25 - y) / 1.85);
  let dx = 0, dy = 0, dz = 0;
  if (id === 'm-crop') {
    dy = -.21 * ramp((y - 1.33) / .55) - .12 * front * ramp(1.35 - y) + .21 * ends;
    dz = .14 * front * ramp(y * 2) - .08 * back * crown;
  } else if (id === 'm-volume') {
    dx = crown * (.23 + .08 * front) + .055 * x;
    dy = .19 * crown + .1 * front * ramp(y);
    dz = .23 * front * crown;
  } else if (id === 'm-wolf') {
    const nape = back * ramp(.45 - y);
    dx = x * (.4 * nape + .04 * crown) - .24 * crown;
    dy = -1.22 * nape - .3 * ends - .19 * front * ramp(1.3 - y);
    dz = -.23 * nape;
  } else if (id === 'f-lowpony') {
    const tail = ramp((-z - 2.47) / 1.04) * ramp(.4 - y);
    dx = (1.46 + .95 * x) * tail;
    dy = -1.12 * tail;
    dz = .55 * tail * tail;
  } else if (id === 'f-adventurer-head' || id === 'f-soldier-head') {
    const extra = id === 'f-adventurer-head' ? .22 : .15;
    dx = x * extra;
    dy = y * extra * ramp(y);
    dz = z * (extra + .04);
  } else if (id === 'f-casual-head' || id === 'f-suit-head' || id === 'f-scifi-head') {
    const bob = id === 'f-suit-head';
    dx = x * (.04 + (bob ? .08 * ends : 0));
    dy = .085 * crown + (bob ? (.57 + .24 * x) * ends : 0);
    dz = -.18 * back * ramp(y + .6) + .06 * front;
  } else if (id === 'f-curl') {
    dx = x * (.07 + .21 * Ms(PI * ends) - .10 * ends * ends);
    dy = .29 * ends + .095 * crown;
    dz = .25 * ends * ends - .2 * back * ramp(y + .6);
  } else if (id === 'f-layer') {
    dx = x * (.06 + .2 * ends);
    dy = .095 * crown - ends * (.82 + .85 * back + .14 * x);
    dz = ends * (.33 * front - .32 * back) - .2 * back * ramp(y + .6);
  }
  // Reverse the part as well as the winding of the generated triangles.
  if (id === 'm-wolf' || id === 'f-suit-head') dx = -2 * x - dx;
  return v.add(mid).addScaledVector(s.rt, dx * s.d).addScaledVector(s.u, dy * s.d).addScaledVector(s.f, dz * s.d);
}

let UI = { slotLabel: {}, colorLabel: {}, swatch: {}, lockLegs: new Set(), hairTargets: new Set(), hairStyles: [], faces: [], brows: [], mouths: [], cheeks: [], eyeCfg: {} };
// IDs 0..15 are saved in old profiles and the 16-character multiplayer token.
// Colour-only variants remain readable, but are now swatches on a single eye shape.
const irisAliases = [11, 12, 13];
// Stable tile order for scripts/render-wardrobe.mjs. Legacy colour-only ids use the original shape.
export const eyeChoices = [1,16,17,18,19,20,21,8,9,10,2,3,4,5,6,7,14,15,0];
const eyeForms = [
  ['아몬드 눈', { w: .265, h: .167, r: .132, taper: .68 }],
  ['여우 눈', { w: .255, h: .134, r: .1, tilt: .36, taper: .45, lash: 1 }],
  ['사슴 눈', { w: .228, h: .255, r: .203, tilt: -.25, lash: 1, shine: .73 }],
  ['나른한 눈', { w: .24, h: .111, r: .083, tilt: -.12, lower: 1 }],
  ['둥근 눈', { w: .245, h: .245, r: .146, lower: 1, shine: .6 }],
  ['쌍꺼풀', { w: .238, h: .172, r: .139, crease: 1, taper: .25 }],
];
const eyeSettings = p => {
  const step = n => Number.isInteger(n) ? Mn(2, Mx(-2, n)) : 0;
  return { eyeSize: step(p.eyeSize), eyeGap: step(p.eyeGap), eyeTilt: step(p.eyeTilt), irisSize: step(p.irisSize),
    irisColor: typeof p.irisColor === 'string' && /^#[0-9a-f]{6}$/i.test(p.irisColor) ? p.irisColor.toLowerCase() : null };
};
export const setAvatarUi = u => {
  if (!u) return;
  UI = { ...UI, ...u, lockLegs: new Set(u.lockLegs || []), hairTargets: new Set(u.hairTargets || []) };
  if (u.faces?.length === 16 && u.eyeCfg?.[1]) {
    UI.faces = u.faces.concat(eyeForms.map(([name]) => name));
    UI.eyeCfg = { ...u.eyeCfg };
    eyeForms.forEach(([, cfg], i) => { UI.eyeCfg[16 + i] = { iris: u.eyeCfg[1].iris, ...cfg }; });
  }
};

// 피부색을 따로 고르지 않았을 때 쓰는 밝은 복숭아빛 기본 피부 (원본 Quaternius 황갈색보다 밝고, 툰 명암에서도 귤빛으로 뜨지 않게)
const DEF_SKIN = '#f7d3bd';
const reT = (i, n) => AVRE[i].test(n || '');
const isSkin = n => reT(0, n), isEye = n => reT(1, n), isFace = n => reT(2, n), isHair = n => reT(3, n);
export const loadAvatarMeta = () => (amP ||= fetch('data/avatar-meta.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => {
  AM = d; [SKEY, PKEY, ADIR, MPATH] = d.keys; ({ parts: PARTS, colors: COLORS, colorOfPart: COP } = d);
  const av = getSh().ui.av; AVC = av.c; AVRE = av.re.map(s => new RegExp(s, 'i'));
  PRULES = d.propRules.map(([re, x, y, z]) => [new RegExp(re), V3(x, y, z)]);
  return d;
}));

const faceMat = new THREE.MeshToonMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -24, side: THREE.DoubleSide, transparent: true, depthWrite: false, forceSinglePass: true });
const accMat = new THREE.MeshToonMaterial({ vertexColors: true }), packMat = accMat.clone(), fineMat = accMat.clone();
// Match the crowd's cool bounce in shaded folds, also in daylight.
packMat.emissive.setRGB(.038, .044, .056);
const darkHex = h => '#' + new THREE.Color(h).multiplyScalar(.68).getHexString();
const LOOKS = 'seoulworld.avatar.looks.v1';
const hideMat = new THREE.MeshBasicMaterial({ visible: false }), sideMat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), ray = new THREE.Raycaster();
const headSpace = src => { const hi = src.skeleton.bones.findIndex(b => b.name === AVC[23]); return hi < 0 ? null : M4().multiplyMatrices(src.skeleton.boneInverses[hi], src.bindMatrix); };
const xfPos = (pos, m, v) => { const a = new Float32Array(pos.count * 3); for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(m); a[i * 3] = v.x; a[i * 3 + 1] = v.y; a[i * 3 + 2] = v.z; } return a; };

// KHR_mesh_quantization GLB의 int16 정규화 위치, 법선이 interleaved로 들어오면 일부 iPhone GPU에서 정점이 뭉개져 피부와 옷이 얼룩덜룩하게 깨진다.
// 아바타 정점은 수천 개뿐이라 처음 한 번 Float32(관절 번호는 Uint16)로 풀어 둔다.
// 긴소매: 윗옷 부품의 맨살 메쉬에서 위팔, 아래팔 본이 주인인 삼각형을 뒤쪽 그룹(재질 1)으로 모은다. 손과 목은 그룹 0.
// 재질이 하나뿐인 메쉬는 그룹을 무시하고 전체를 그리므로 반팔로 보던 사람은 그대로다
// 꼭짓점 하나라도 팔이면 소매로 본다: 둘 이상일 때만 고르면 손목 둘레에서 삼각형이 하나 걸러 뽑혀 소매 끝이 톱니가 된다 (tests/sleeve-cuff.mjs)
function* sleeveG(g, names) {
  const ix = g.index, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  if (!ix || !si || !sw || si.itemSize !== 4 || si.isInterleavedBufferAttribute || sw.isInterleavedBufferAttribute || g.groups.length) return;
  const arm = names.map(n => /^(UpperArm|LowerArm)/.test(n)), I = si.array, W = sw.array, n = si.count, isArm = new Uint8Array(n);
  for (let i = 0; i < n; i++) { let b = 0, w = -1; for (let k = 0; k < 4; k++) if (W[i * 4 + k] > w) { w = W[i * 4 + k]; b = I[i * 4 + k]; } isArm[i] = arm[b] ? 1 : 0; if (!(i & 2047)) yield; }
  const a = ix.array, H = [], A = [];
  for (let f = 0; f < a.length; f += 3) (isArm[a[f]] + isArm[a[f + 1]] + isArm[a[f + 2]] >= 1 ? A : H).push(a[f], a[f + 1], a[f + 2]);
  // 기존 긴소매의 손목 띠는 32~42개, 덧칠할 반팔은 144개 이상이다.
  if (A.length / 3 < 100) return;
  // 위팔과 아래팔의 본 번호는 같은 옷을 입는 시민들이 공유한다.
  const bones = arm.flatMap((yes, i) => yes ? [i] : []);
  while (bones.length < 4) bones.push(-1);
  g.userData.slvArm = bones.slice(0, 4);
  a.set(H, 0); a.set(A, H.length); ix.needsUpdate = true;
  g.addGroup(0, H.length, 0); g.addGroup(H.length, A.length, 1); g.userData.slv = A.length / 3;
}
function* floatGeoG(g) {
  if (g.userData.f32) return;
  const done = [];
  for (const [k, a] of Object.entries(g.attributes)) {
    if (!a.isInterleavedBufferAttribute && !a.normalized && (a.array instanceof Float32Array || k === 'skinIndex')) continue;
    const n = a.count, s = a.itemSize, out = k === 'skinIndex' ? new Uint16Array(n * s) : new Float32Array(n * s), get = [a.getX, a.getY, a.getZ, a.getW];
    for (let i = 0; i < n; i++) { if (!(i & 1023)) yield; for (let c = 0; c < s; c++) out[i * s + c] = get[c].call(a, i); }
    done.push([k, out, s]);
  }
  if (g.userData.f32) return; g.userData.f32 = true;
  for (const [k, out, s] of done) g.setAttribute(k, new THREE.BufferAttribute(out, s));
}

// 셀 셰이딩: 3단 명암 툰 재질. 그늘 쪽 바닥값은 거리 시민(MeshStandard)의 역광 밝기에 맞춘다 (높으면 해를 등져도 아바타만 환하다).
let GRAD = null;
const gradMap = () => GRAD ||= Object.assign(new THREE.DataTexture(new Uint8Array([38, 90, 180, 237, 255]), 5, 1, THREE.RedFormat), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, needsUpdate: true });
// 피부는 3단 명암이면 각진 면마다 얼룩이 져서 부드러운 단계(선형 보간)로 칠한다
let SGRAD = null;
const skinGrad = () => SGRAD ||= Object.assign(new THREE.DataTexture(new Uint8Array([72, 113, 204, 255]), 4, 1, THREE.RedFormat), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, needsUpdate: true });
// 밤 채움빛: 툰 재질은 환경광(scene.environment)을 받지 않아, 밤(반구광 약함, 달빛은 툰 3단 명암)에는 옷,얼굴이 새까만 실루엣이 됐다
// (가로등 빛 웅덩이는 바닥에 그린 판이라 사람을 비추지 않음). 거리 시민 셰이더의 밤 자체광(templates.json ui.gl: 색 x (.2,.18,.14) x uN)에
// 환경광 몫을 더한 만큼, 재질 색 x NIGHT_FILL 을 emissive 로 준다(새 재질,셰이더 문자열 없이 값만 바꿈). 무늬(map)가 있으면 emissiveMap 도 같은 무늬라
// 빛이 무늬를 따름. 정점색 재질(얼굴 그림,소품)은 무늬가 씻기지 않게 뺀다. 세기: 밤 1, 노을 .35(npc.js uN 과 같음), 그 밖 0
export const NIGHT_FILL = [.3, .27, .21];
const nightMats = new Set(), previewMats = new Set();
// A soft wrap and a narrow fibre highlight keep the silhouette legible from
// the player's camera. The existing key light, night fill and trim still apply.
// Only padded sleeves need the arm-weight shader variant.
function surface(m) {
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey();
  const hair = isHair(m.name), skin = isSkin(m.name) && !m.userData.cloth; // 살 재질에 옷 색을 입힌 긴소매, 스타킹은 천처럼 빛을 받는다 (살 마감이면 하늘빛 보탬이 줄어 윗옷보다 어둡게 보였다)
  const finish = V3(skin ? .024 : hair ? .046 : .012, skin ? .034 : hair ? .042 : .029, skin ? 1 : 0);
  const padU = m.userData.padU, padArm = padU && m.userData.padArm; // 겨울옷 부피 (거리 시민 윗옷만, 미터 uniform: npc walk-style PAD)
  m.customProgramCacheKey = () => 'koop-surface-' + (padArm ? 'pad-arm-' : padU ? 'pad-' : '') + key;
  m.onBeforeCompile = sh => {
    prev.call(m,sh);
    sh.uniforms.uFinish = {value:finish};
    if (padU) {
      sh.uniforms.uPad = padU;
      // 덧칠한 소매는 팔에 묶인 만큼만 부풀려 손 쪽으로 갈수록 두께를 줄인다.
      if (padArm) sh.uniforms.uArm = { value: padArm };
      const weights = padArm ? `
        uniform vec4 uArm;
        float koopArm(float i) {
          vec4 d = abs(vec4(i) - uArm);
          return step(min(min(d.x,d.y),min(d.z,d.w)), .5);
        }
      ` : '';
      const offset = padArm ? `
        #ifdef USE_SKINNING
          vec4 arm = vec4(koopArm(skinIndex.x), koopArm(skinIndex.y), koopArm(skinIndex.z), koopArm(skinIndex.w));
          transformed += normal * uPad * dot(skinWeight, arm);
        #endif
      ` : 'transformed += normal * uPad;';
      sh.vertexShader = 'uniform float uPad;\n' + weights + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + offset);
    }
    sh.fragmentShader = 'uniform vec3 uFinish;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 v = isOrthographic ? vec3(0.,0.,1.) : normalize(vViewPosition);
      #if NUM_DIR_LIGHTS > 0
        vec3 key = directionalLights[0].direction;
      #else
        vec3 key = vec3(.435,.73,.52);
      #endif
      float keyCos = dot(normal,key);
      float facing = clamp(dot(v,normal),0.,1.);
      float rim = (1.-facing)*(1.-facing);
      float sheen = clamp(dot(normal,normalize(key+v+vec3(.0,.001,.0))),0.,1.);
      sheen *= sheen; sheen *= sheen; sheen *= sheen; sheen *= sheen;
      float lit = smoothstep(-.53,.88,keyCos);
      vec3 shadowTint = mix(vec3(.76,.80,.87),vec3(.91,.68,.62),uFinish.z);
      outgoingLight *= mix(shadowTint,vec3(1.07,1.045,1.015),lit);
      outgoingLight += vec3(.79,.865,1.) * rim * uFinish.y * (.53+.47*lit);
      outgoingLight += vec3(1.,.895,.81) * uFinish.x * sheen * (.28+.72*lit);
      // The ACES street view needs a sky fill. Studio portraits already
      // have their own fill and use an untonemapped canvas.
      #ifdef TONE_MAPPING
      float albedoY = dot(diffuseColor.rgb,vec3(.21,.72,.07));
      float up = dot(normal,viewMatrix[1].xyz);
      float bounce = (.40+.145*up+.17*lit+.235*rim)/(.90+4.0*albedoY);
      outgoingLight += mix(vec3(.87,.92,1.),vec3(1.,.96,.92),lit)*sqrt(max(diffuseColor.rgb,vec3(0.)))*bounce*(1.-.78*uFinish.z);
      #endif
      #include <opaque_fragment>`);
    // Street lamps, alley lights and shelter canopies near the player (streamer.js lampBody).
    globalThis.__game?.streamer?.lampBody?.(sh, true);
  };
}
let nightK = 0;
const nightSet = m => previewMats.has(m) ? m.emissive.copy(m.color).multiplyScalar(.38) : m.emissive.setRGB(m.color.r * NIGHT_FILL[0] * nightK, m.color.g * NIGHT_FILL[1] * nightK, m.color.b * NIGHT_FILL[2] * nightK);
const nightOf = m => {
  if (!m?.isMeshToonMaterial || m.vertexColors || !m.color || nightMats.has(m)) return m;
  surface(m);
  if (m.map && !m.emissiveMap) m.emissiveMap = m.map;
  nightMats.add(m); m.addEventListener('dispose', () => nightMats.delete(m)); nightSet(m);
  return m;
};
export const todNightK = tod => ({ night: 1, sunset: .35 })[tod] || 0;
export function avatarNight(k) {
  if (k === nightK) return;
  // Keep the pocket and webbing distinct under the weak night sky.
  // Retain the colour of the vertex dye in the night fill.
  packMat.color.setScalar(1 + 3.1 * k);
  nightK = k; for (const m of nightMats) nightSet(m);
}
export const avatarNightMats = () => nightMats;
const nightTick = () => avatarNight(Math.max(todNightK(globalThis.__game?.env?.tod), globalThis.__game?.env?.dark || 0));
// Source UVs follow the sweep of each lock. The same small, mipmapped
// strip modulates every dye and its existing night fill.
let hairGrain;
function hairMap() {
  if (hairGrain) return hairGrain;
  const line = [218,188,122,205,241,218,166,238,252,218,104,174,222,146,201,240,
    212,160,222,247,201,113,168,242,223,189,239,194,114,205,213,243,
    226,232,175,98,209,242,206,174,232,211,126,219,226,177,198,247,
    221,111,182,213,161,225,237,220,148,102,227,236,214,149,236,251];
  hairGrain = new THREE.DataTexture(Uint8Array.from(line.flatMap(v => [v,v,v,255])), line.length, 1);
  hairGrain.wrapS = THREE.RepeatWrapping; hairGrain.repeat.x = 8;
  return Object.assign(hairGrain, { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, needsUpdate: true });
}

// All four suits share one linear mask, including their existing night fill.
// Decode alongside the GLBs, with plain dyed cloth if the mask is unavailable.
let suiting, suitReady;
function loadSuiting(url) {
  if (typeof Image !== 'function') return;
  return suitReady ||= new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      suiting = new THREE.Texture(img);
      suiting.flipY = false;
      suiting.needsUpdate = true;
      resolve();
    };
    img.onerror = () => resolve();
    img.src = url;
  });
}

const toonC = new Map();
const toonOf = m => {
  if (!m || m.isMeshToonMaterial || !m.color) return m;
  let t = toonC.get(m.uuid);
  if (!t) {
    const map = m.map || (m.userData?.hairFlow ? hairMap() : m.userData?.suiting && suiting || null);
    t = new THREE.MeshToonMaterial({ name: m.name, color: m.color.clone(), map, gradientMap: /^skin/i.test(m.name || '') ? skinGrad() : gradMap(), side: m.side, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest || 0 });
    t.color.multiplyScalar(.9).addScalar(.025);
    nightOf(t);
    toonC.set(m.uuid, t);
  }
  return t;
};
const toonAll = m => Array.isArray(m) ? m.map(toonOf) : toonOf(m);

// 무거운 정점 작업은 생성기로: 아바타를 만들 때는 4 ms씩 나눠 돌리고(sliceG), 그 밖에서는 한 번에(runG). 결과는 같다.
// 완료 표시는 끝에서 세우고, 같은 지오메트리를 두 작업이 동시에 고치지 않게 진행 중 약속(once, WeakMap)을 함께 기다린다
const runG = it => { let r; while (!(r = it.next()).done); return r.value; };
const smoothNormals = g => runG(smoothNormalsG(g));
function* smoothNormalsG(g) {
  // 양자화 GLB는 위치,법선이 interleaved(stride)일 수 있어 .array 직접 인덱싱 금지, getX/Y/Z로 읽는다
  if (g.userData.smooth || !g.attributes.normal) return;
  const pos = g.attributes.position, nor = g.attributes.normal, n = pos.count, sum = new Map(), ks = new Array(n);
  for (let i = 0; i < n; i++) {
    if (!(i & 511)) yield;
    const k = `${Mr(pos.getX(i) * 2e3)},${Mr(pos.getY(i) * 2e3)},${Mr(pos.getZ(i) * 2e3)}`;
    ks[i] = k; const a = sum.get(k) || sum.set(k, [0, 0, 0]).get(k);
    a[0] += nor.getX(i); a[1] += nor.getY(i); a[2] += nor.getZ(i);
  }
  const out = new Float32Array(n * 3);
  yield;
  for (let i = 0, j = 0; i < n; i++, j += 3) { const a = sum.get(ks[i]), l = Mh(a[0], a[1], a[2]) || 1; out[j] = a[0] / l; out[j + 1] = a[1] / l; out[j + 2] = a[2] / l; }
  if (g.userData.smooth) return; g.userData.smooth = true;
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
}

// 머리 피부 매끈하게: 같은 자리 정점을 묶고, 삼각형을 4개로 나눈 뒤 Taubin 평활(부피가 줄지 않음)을 한다.
// 목 경계(열린 가장자리)는 그대로 둬서 몸과 틈이 생기지 않는다. 부품마다 처음 한 번만, 피부 하나만 쓰는 메시에만.
function* beautifyG(g) {
  if (g.userData.bty || !g.index || g.groups.length > 1) return;
  const pos = g.attributes.position, nor = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  if (!si || !sw) { g.userData.bty = true; return; }
  const key = new Map(), rep = [], idOf = new Int32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    if (!(i & 511)) yield;
    const k = `${Mr(pos.getX(i) * 2e4)},${Mr(pos.getY(i) * 2e4)},${Mr(pos.getZ(i) * 2e4)}`;
    let id = key.get(k); if (id == null) { id = rep.length; key.set(k, id); rep.push(i); } idOf[i] = id;
  }
  const P = [], W = [];
  yield;
  for (const i of rep) {
    P.push([pos.getX(i), pos.getY(i), pos.getZ(i)]);
    const m = new Map(); for (let c = 0; c < 4; c++) { const w = sw.getComponent(i, c); if (w > 0) m.set(si.getComponent(i, c), w); } W.push(m);
  }
  const ix = g.index, T = [];
  for (let t = 0; t < ix.count; t += 3) { const a = idOf[ix.getX(t)], b = idOf[ix.getX(t + 1)], c = idOf[ix.getX(t + 2)]; if (a !== b && b !== c && a !== c) T.push(a, b, c); }
  const ec = new Map(), ek = (a, b) => a < b ? a * 1e6 + b : b * 1e6 + a;
  yield;
  for (let t = 0; t < T.length; t += 3) { if (!(t % 1536)) yield; for (const [a, b] of [[T[t], T[t + 1]], [T[t + 1], T[t + 2]], [T[t + 2], T[t]]]) ec.set(ek(a, b), (ec.get(ek(a, b)) || 0) + 1); }
  const mid = new Map(), mix = (a, b) => { const m = new Map(); for (const [j, w] of W[a]) m.set(j, w / 2); for (const [j, w] of W[b]) m.set(j, (m.get(j) || 0) + w / 2); return m; };
  const fixed = new Set();
  const mp = (a, b) => {
    const k = ek(a, b); let id = mid.get(k);
    if (id == null) { id = P.length; P.push(P[a].map((v, c) => (v + P[b][c]) / 2)); W.push(mix(a, b)); mid.set(k, id); if (ec.get(k) === 1) fixed.add(id); }
    return id;
  };
  for (const [k, n] of ec) if (n === 1) { fixed.add(Mf(k / 1e6)); fixed.add(k % 1e6); }
  const T2 = [];
  for (let t = 0; t < T.length; t += 3) {
    if (!(t % 768)) yield;
    const [a, b, c] = [T[t], T[t + 1], T[t + 2]], ab = mp(a, b), bc = mp(b, c), ca = mp(c, a);
    T2.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  const nb = P.map(() => new Set());
  for (let t = 0; t < T2.length; t += 3) { if (!(t % 1536)) yield; for (const [a, b] of [[T2[t], T2[t + 1]], [T2[t + 1], T2[t + 2]], [T2[t + 2], T2[t]]]) { nb[a].add(b); nb[b].add(a); } }
  for (let it = 0; it < 6; it++) {
    yield;
    const lam = it % 2 ? -.53 : .5, Q = P.map(p => p.slice());
    for (let i = 0; i < P.length; i++) {
      if (!(i & 511)) yield;
      if (fixed.has(i) || !nb[i].size) continue;
      const av = [0, 0, 0]; for (const j of nb[i]) for (let c = 0; c < 3; c++) av[c] += Q[j][c] / nb[i].size;
      for (let c = 0; c < 3; c++) P[i][c] += lam * (av[c] - Q[i][c]);
    }
  }
  const n = P.length, pa = new Float32Array(n * 3), sa = new Uint16Array(n * 4), wa = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    if (!(i & 511)) yield;
    pa.set(P[i], i * 3);
    const top = [...W[i]].sort((x, y) => y[1] - x[1]).slice(0, 4), tot = top.reduce((s, x) => s + x[1], 0) || 1;
    top.forEach(([j, w], c) => { sa[i * 4 + c] = j; wa[i * 4 + c] = w / tot; });
  }
  yield;
  if (g.userData.bty) return; g.userData.bty = true;
  for (const k of Object.keys(g.attributes)) g.deleteAttribute(k);
  g.setAttribute('position', new THREE.BufferAttribute(pa, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(sa, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(wa, 4));
  g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(T2) : new Uint16Array(T2), 1)); g.clearGroups();
  g.computeVertexNormals(); g.computeBoundingSphere(); g.userData.smooth = true;
  const bnd = new Uint8Array(n); for (const i of fixed) bnd[i] = 1; g.userData.bnd = bnd;
  void nor;
}

function mainMat(mesh) {
  const mats = [].concat(mesh.material); let best = -1, sz = -1;
  for (const gr of grps(mesh.geometry)) {
    const m = mats[gr.materialIndex];
    if (m && !isSkin(m.name) && !isFace(m.name) && gr.count > sz) { sz = gr.count; best = gr.materialIndex; }
  }
  return best;
}

function faceDepth(s, x, y) {
  if (!s.sf?.length) return null;
  const k = x.toFixed(2) + ',' + y.toFixed(2);
  if (s.dp.has(k)) return s.dp.get(k);
  ray.set(midOf(s).addScaledVector(s.rt, x * s.d).addScaledVector(s.u, y * s.d).addScaledVector(s.f, 3 * s.d), s.f.clone().negate());
  const hit = ray.intersectObjects(s.sf, false)[0], z = hit ? 3 - hit.distance / s.d : null;
  s.dp.set(k, z); return z;
}

// 얼굴 피부의 높이 격자 (머리 부품마다 한 번)
function skinAt(s) {
  if (s.ht || !s.sf?.length) return s.ht;
  const T = [], mid = midOf(s), v = V3();
  for (const { geometry: g } of s.sf) {
    const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count;
    for (let k = 0; k < n; k++) { v.fromBufferAttribute(p, ix ? ix.getX(k) : k).sub(mid); T.push(v.dot(s.rt) / s.d, v.dot(s.u) / s.d, v.dot(s.f) / s.d); }
  }
  return s.ht = skinHeight(T);
}

function buildFaceMesh(s, fIdx, fx, fine = true) {
  if (!s) return null;
  const col = new THREE.Color(), mid = midOf(s), { d, rt, u, f } = s, v = V3(), high = skinAt(s);
  const art = drawFace(fIdx, { ...fx, hair: fx.hair || AVC[29], skin: fx.skin || DEF_SKIN }, UI.eyeCfg, c => col.set(c).toArray(), fine);
  const n = art.xy.length / 2, P = new Float32Array(n * 3), F = new Float32Array(n * 3), N = new Float32Array(n * 3);
  const place = (A, i, x, y) => v.copy(mid).addScaledVector(rt, x * d).addScaledVector(u, y * d).addScaledVector(f, ((high?.(x, y) ?? 0) + .012) * d).toArray(A, i * 3);
  for (let i = 0; i < n; i++) { place(P, i, art.xy[i * 2], art.xy[i * 2 + 1]); place(F, i, art.full[i * 2], art.full[i * 2 + 1]); f.toArray(N, i * 3); }
  const eyeR = art.eyes, browR = art.brows, irisR = new Float32Array(art.iris.flat());
  if (art.lips != null) s.lips ||= mid.clone().addScaledVector(u, art.lips * d).addScaledVector(f, ((faceDepth(s, 0, art.lips) ?? -.04) + .032) * d); // 숟가락이 닿는 자리
  faceMat.gradientMap ||= gradMap();
  if (!n) return null;
  const fm = Object.assign(new THREE.Mesh(makeGeo({ pos: P, norm: N }), faceMat), { name: AVC[9], renderOrder: 2 });
  // 네 번째 색 값은 투명도, whole은 눈꺼풀에 잘리지 않은 눈동자 (시선을 옮길 때 텍스처에 쓴다)
  fm.geometry.setAttribute('color', new THREE.BufferAttribute(new Float32Array(art.rgba), 4));
  fm.geometry.setAttribute('whole', new THREE.BufferAttribute(F, 3));
  const pa = fm.geometry.attributes.position, eyes = [];
  for (const [a, b] of eyeR) {
    if (b <= a) continue;
    const ctr = V3(); let n = 0; for (let i = a; i < b; i++) { ctr.add(v.fromBufferAttribute(pa, i)); n++; } ctr.divideScalar(n);
    const vs = []; for (let i = a; i < b; i++) vs.push(i);
    eyes.push({ ctr, vs });
  }
  if (eyes.length) fm.userData.blink = { eyes, up: u.clone(), ranges: eyeR, irisR, base: Float32Array.from(pa.array), k: 1 };
  // 얼굴 크리틱용: 눈썹 아래끝과 눈 위끝 사이 간격(얼굴 크기 d 단위). 음수면 눈썹이 눈을 덮는다
  fm.userData.face = { gap: () => { let g = 1 / 0; for (let k = 0; k < Math.min(eyes.length, browR.length); k++) { let lo = 1 / 0, hi = -1 / 0; for (let i = browR[k][0]; i < browR[k][1]; i++) lo = Mn(lo, v.fromBufferAttribute(pa, i).dot(u)); for (const i of eyes[k].vs) hi = Mx(hi, v.fromBufferAttribute(pa, i).dot(u)); if (browR[k][1] > browR[k][0]) g = Mn(g, (lo - hi) / d); } return g; } };
  return fm;
}

export function createAvatarManager({ st, camera, coll, skins, getPerson, setSkinMode, setMode, assetUrl, onToast }) {
  const loader = new GLTFLoader(), gltfC = new Map(), paintC = new Map(), eyeS = new Map(), meas = new Map(), tuck = new WeakSet(), hairC = new Map();
  const bodies = new Map(), parts = new Map(), presets = new Map(), order = [], origC = new Map(), origH = new Map();
  let tab = 'look', genOpt = { vibe: '', theme: '' }, genMsg = null, critMsg = null, realMsg = null;
  let clipN = { ...AM.clips }, act = null, prof = null, status = AVC[25], readyP = null, lGen = 0, waveT = 0;
  let shCast = true;
  let wOpen = false, draft = null, before = null, camR = null, prevSk = 'suit', panelEl = null, bodyEl = null, topBtn = null;

  // 플레이어 말고 따로 사는 몸(분신 등). 캐시를 비울 때 이 몸들이 쓰는 지오메트리도 지킨다
  const live = new Set(), inUse = f => (act && f(act)) || [...live].some(f);
  const resA = p => (assetUrl ? assetUrl(p) : p);
  const fGltf = u => gltfC.get(u) || gltfC.set(u, loader.loadAsync(u).catch(e => { gltfC.delete(u); throw e; })).get(u);
  // 일반 버전 부품: 같은 GLB를 따로 한 벌 받아(브라우저 캐시) 삼각형 목록만 성긴 것으로 바꾼다(scripts/bake-avatar-lite.mjs).
  //   뒤의 다듬기, 소매, 옷 색은 디테일 버전과 같은 길을 지난다. 목록을 못 받으면 디테일 버전을 그대로 쓴다
  let liteP = null;
  const liteList = () => liteP ||= fetch(resA(ADIR + 'lite.bin')).then(async r => {
    if (!r.ok) throw Error(r.status);
    const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true);
    return { head: JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), index: new Uint16Array(b, 4 + n) };
  }).catch(() => { liteP = null; return null; });
  // 저화질에서는 가까이서도 일반 버전을 쓴다(design-principle/dynamic-assets 3장)
  function partGltf(id, lite) {
    const url = parts.get(id).url;
    if (!lite) return fGltf(url);
    const k = url + '#lite', hit = gltfC.get(k); if (hit) return hit;
    const load = Promise.all([loader.loadAsync(url), liteList()]).then(([g, L]) => {
      const cuts = L?.head[id], l = []; onSk(g.scene, o => l.push(o));
      if (cuts?.length === l.length) l.forEach((o, i) => { const [at, n] = cuts[i]; o.geometry.setIndex(new THREE.BufferAttribute(L.index.slice(at, at + n), 1)); });
      return g;
    }).catch(e => { gltfC.delete(k); throw e; });
    gltfC.set(k, load); return load;
  }
  // A street or shop can see thousands of different outfits. Only keep
  // their dyes while a cached double owns them. The wardrobe is separate.
  const doubleC = new Map();
  const dye = (owner, src, hex, dk, trim = '', padU = null, cloth = 0, padArm = null) => {
    const dyes = owner.dyes, cache = dyes ? doubleC : paintC;
    const k = `${src.uuid}|${hex || ''}${dk ? 'd' : ''}|${trim}${padU ? '|p' + (padU.k || '') : ''}${cloth ? '|c' : ''}${padArm ? '|a' + padArm.join(',') : ''}`;
    let m = cache.get(k);
    if (!m) { m = src.clone(); if (padU) m.userData.padU = padU; if (padArm) m.userData.padArm = padArm; if (cloth) m.userData.cloth = 1; if (hex && m.color) { m.color.set(hex); if (dk) m.color.multiplyScalar(.72); } if (trim) tailor(m, trim); nightOf(m); cache.set(k, m); }
    if (dyes) { dyes.push(k); m.dyeUsers = (m.dyeUsers || 0)+1; }
    return m;
  };

  function findEyes(pid, src) {
    if (eyeS.has(pid)) return eyeS.get(pid);
    let out = null;
    try {
      const g = src.geometry, pos = g.attributes.position, ms = [].concat(src.material), m = headSpace(src);
      const gr = grps(g).filter(x => isEye(ms[x.materialIndex]?.name)).sort((a, b) => a.count - b.count)[0];
      if (m && gr && gr.count <= 600) {
        const v = V3(), L = [], R = [];
        for (let k = gr.start; k < gr.start + gr.count; k++) { v.fromBufferAttribute(pos, g.index ? g.index.getX(k) : k).applyMatrix4(m); (v.x >= 0 ? L : R).push(v.clone()); }
        const mn = a => a.reduce((s, x) => s.add(x), V3()).multiplyScalar(1 / a.length);
        if (L.length && R.length) {
          const l = mn(L), r = mn(R), rt = r.clone().sub(l), d = rt.length(); rt.normalize();
          const f = V3(0, 0, 1).transformDirection(m); f.addScaledVector(rt, -f.dot(rt)).normalize();
          const u = V3().crossVectors(f, rt).normalize(); if (u.y < 0) u.negate();
          // Two eye meshes sit higher and farther from the skin than the
          // rest of this head family. Register the paint to the orbital plane.
          if (pid === 'f-formal-head' || pid === 'f-medieval-head') {
            for (const eye of [l,r]) eye.addScaledVector(u,-.102*d).addScaledVector(f,-.078*d);
          }
          if (d > 1e-4) out = { l, r, rt, f, u, d };
        }
      }
    } catch {}
    if (out) eyeS.set(pid, out); return out;
  }

  function tuckBangs(src, s, mm) {
    const g = src.geometry; if (tuck.has(g)) return; tuck.add(g);
    const m = mm || headSpace(src); if (!m) return;
    const inv = m.clone().invert(), pos = g.attributes.position, v = V3(), q = V3(), { d, rt, u, f } = s; let ch = 0;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m);
      for (const e of [s.l, s.r]) {
        q.copy(v).sub(e); const x = q.dot(rt), y = q.dot(u), z = q.dot(f);
        if (Ma(x) < .34 * d && y > -.3 * d && y < .4 * d && z > -.25 * d) { v.addScaledVector(f, -.35 * d - z).applyMatrix4(inv); pos.setXYZ(i, v.x, v.y, v.z); ch++; break; }
      }
    }
    if (ch) pos.needsUpdate = true;
  }

  function getHairGeos(sid, hSc, did, dst, lite) {
    const k = sid + '>' + did + (lite ? '#lite' : ''), hit = lruG(hairC, k); if (hit) return hit;
    const source = hairSource(sid), sculpt = source !== sid || refit.has(sid);
    let ss = null; const list = [], out = [];
    onSk(hSc, o => { ss ||= findEyes(source, o); if (isHair(o.material?.name)) list.push(o); });
    if (ss) {
      const bas = s => M4().makeBasis(s.rt, s.u, s.f).scale(V3(s.d, s.d, s.d)).setPosition(midOf(s));
      const M = bas(dst).multiply(bas(ss).invert()), v = V3(), n = V3(), nm = new THREE.Matrix3(), mid = midOf(dst);
      for (const o of list) {
        const g = o.geometry, m = M4().multiplyMatrices(M, headSpace(o)), pos = g.attributes.position, nor = !sculpt && g.attributes.normal; nm.getNormalMatrix(m);
        const P = xfPos(pos, m, v), N = nor ? new Float32Array(pos.count * 3) : null, kp = new Uint8Array(pos.count);
        for (let i = 0; i < pos.count; i++) {
          if (nor) { n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize(); N[i * 3] = n.x; N[i * 3 + 1] = n.y; N[i * 3 + 2] = n.z; }
          v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]).sub(mid);
          kp[i] = v.dot(dst.u) < -.45 * dst.d && v.dot(dst.f) > -.1 * dst.d && Ma(v.dot(dst.rt)) < .95 * dst.d ? 0 : 1;
          if (sculpt) sculptHair(sid, dst, mid, v).toArray(P, i * 3);
        }
        const ix = [], src = g.index?.array, cnt = src ? src.length : pos.count;
        for (let t = 0; t < cnt; t += 3) { const a = src ? src[t] : t, b = src ? src[t + 1] : t + 1, c = src ? src[t + 2] : t + 2; if (kp[a] && kp[b] && kp[c]) ix.push(a, b, c); }
        if (!ix.length) continue;
        if (sid === 'm-wolf' || sid === 'f-suit-head') ix.reverse();
        let points = P, bunUV;
        if (sid === 'f-adventurer-head') {
          // Fit the knot behind the nape, sharing the hair dye and draw call.
          const centre = mid.clone().addScaledVector(dst.f, -2.77 * dst.d).addScaledVector(dst.u, -.27 * dst.d);
          const bun = new THREE.SphereGeometry(.57 * dst.d, 12, 8).scale(1.15, 1, .89).translate(...centre.toArray());
          points = new Float32Array(P.length + bun.attributes.position.array.length);
          points.set(P); points.set(bun.attributes.position.array, P.length);
          for (const i of bun.index.array) ix.push(pos.count + i);
          bunUV = bun.attributes.uv.array; bun.dispose();
        }
        const geo = makeGeo({ pos: points, norm: N, idx: new Uint32Array(ix) }); if (!nor) geo.computeVertexNormals();
        const uv = g.attributes.uv;
        if (uv) {
          const flow = new Float32Array(points.length / 3 * 2);
          for (let i = 0; i < uv.count; i++) { flow[2*i] = uv.getX(i); flow[2*i+1] = uv.getY(i); }
          if (bunUV) {
            for (let i = 0; i < bunUV.length; i += 2) bunUV[i] = .25 + bunUV[i] * .25;
            flow.set(bunUV, uv.count * 2);
          }
          geo.setAttribute('uv', new THREE.BufferAttribute(flow, 2));
        }
        smoothNormals(geo); tuckBangs({ geometry: geo }, dst, M4()); out.push({ geo, mat: toonOf(o.material) });
      }
    }
    hairC.set(k, out);
    while (hairC.size > 10) {
      const ok = [...hairC.keys()].find(x => !inUse(i => hairC.get(x).some(it => i.pc.some(p => p.m.geometry === it.geo))));
      if (!ok) break;
      for (const it of hairC.get(ok) || []) it.geo.dispose();
      hairC.delete(ok);
    }
    return out;
  }

  const listFor = (b, s) => order.map(id => parts.get(id)).filter(p => p.body === b && p.slot === s);
  const firstPre = b => [...presets.values()].find(p => !b || p.body === b);
  const hasHair = id => (sources.has(id) || UI.hairStyles.some(h => h[0] === id)) && parts.has(hairSource(id));
  const hairOptions = () => [...UI.hairStyles, ...hairCuts].filter(h => parts.has(hairSource(h[0])));
  const hairIdOf = p => p?.hair && p.hair !== p.head && UI.hairTargets.has(p.head) && hasHair(p.hair) ? p.hair : null;

  function normalize(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    let base = presets.get(raw.outfit) || presets.get(raw.preset) || null;
    const body = bodies.has(raw.body) ? raw.body : base?.body || firstPre()?.body || [...bodies.keys()][0] || 'm';
    if (!base || base.body !== body) base = firstPre(body) || {};
    const out = { version: 2, body, preset: presets.has(raw.preset) ? raw.preset : base.id || null, colors: {} };
    for (const s of PARTS) {
      const w = parts.get(raw[s]), fb = parts.get(base[s]);
      out[s] = w?.body === body && w.slot === s ? w.id : fb?.body === body && fb.slot === s ? fb.id : listFor(body, s)[0]?.id;
    }
    const trim = trimFor(out.top, raw.trim);
    if (trim) out.trim = trim;
    if (raw.sleeve === true) out.sleeve = true; // 반팔 윗옷 위에 긴소매(겨울 거리 시민, npc가 정한다). 꾸미기 화면에는 없다
    const lo = parts.get(out.legs)?.outfit;
    if (UI.lockLegs.has(body + '-' + lo) && parts.get(out.feet)?.outfit !== lo) { const mf = listFor(body, AVC[34]).find(p => p.outfit === lo); if (mf) out.feet = mf.id; }
    out.hair = typeof raw.hair === 'string' && hasHair(raw.hair) && UI.hairTargets.has(out.head) ? raw.hair : null;
    const cl = (v, a, d) => Number.isInteger(v) && v >= 0 && v < a.length ? v : d;
    Object.assign(out, eyeSettings(raw));
    out.face = cl(raw.face, UI.faces, 1); out.brow = cl(raw.brow, UI.brows, 0); out.mouth = cl(raw.mouth, UI.mouths, 1); out.cheek = cl(raw.cheek, UI.cheeks, 1);
    const SA = AM.style.acc, hx = x => typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x);
    out.acc = {};
    for (const [k, v] of Object.entries(raw.acc || {})) if (Object.hasOwn(SA, k) && Array.isArray(v) && SA[k].items.some(it => it[0] === v[0])) out.acc[k] = [v[0], hx(v[1]) ? v[1].toLowerCase() : SA[k].items.find(it => it[0] === v[0])[2]];
    const ci = v => Number.isInteger(v) && v >= -2 && v <= 2 ? v : 0; out.ht = ci(raw.ht); out.hs = ci(raw.hs); out.bw = ci(raw.bw); out.bd = Number.isInteger(raw.bd) && raw.bd >= 0 && raw.bd <= 4 ? raw.bd : 0;
    if (Number.isFinite(raw.heightM) && raw.heightM >= .8 && raw.heightM <= 2.3) {
      out.heightM = raw.heightM;
      out.ht = Mx(-2, Mn(2, Mr((LK.heightScale(out) - 1) / .04)));
    }
    out.fs = Number.isInteger(raw.fs) && raw.fs >= 0 && raw.fs < AM.style.faceShape.length ? raw.fs : 1; out.ns = Number.isInteger(raw.ns) && raw.ns >= 0 && raw.ns < AM.style.noseShape.length ? raw.ns : 1;
    for (const k of COLORS) { const x = raw.colors?.[k] ?? (raw.version !== 2 && raw.preset && base.id === raw.preset ? base.colors?.[k] : null); if (typeof x === 'string' && /^#[0-9a-f]{6}$/i.test(x)) out.colors[k] = x.toLowerCase(); }
    return out;
  }

  // 코디,부품 이름은 [한국어, 영어] 쌍: 영어 화면에선 영어를 쓴다 (로마자로 바뀌어 'Jeongjang A'가 되던 문제)
  const lbl = p => p.label?.[globalThis.__i18n?.on ? 1 : 0] || p.label?.[0] || p.id;
  const sameP = (a, b) => a && b && a.body === b.body && PARTS.every(s => a[s] === b[s]) && (hairIdOf(a) || null) === (hairIdOf(b) || null);
  const dispInst = ins => {
    if (!ins) return;
    ins.outfit?.();
    if (ins.dyes) {
      for (const k of ins.dyes) {
        const m = doubleC.get(k);
        if (!--m.dyeUsers) { doubleC.delete(k); m.dispose(); }
      }
      ins.dyes.length = 0;
    }
    if (ins.phone) { ins.phone.geometry.dispose(); ins.phone.material.dispose(); }
    ins.mx.stopAllAction(); ins.mx.uncacheRoot(ins.m); ins.w.removeFromParent();
    dispFm(ins); dispAcc(ins); releaseFT(ins)?.dispose();
    for (const pc of ins.pc) pc.m.skeleton?.dispose();
  };
  // 머리 소품 자리: 머리 뼈 공간에서 눈 사이 중점 기준, 눈 간격 단위로 잰 윗머리(머리카락 포함)와 피부 범위
  function* headExtG(pc, s) {
    const mid = midOf(s), v = V3(), pts = [], top = [], e = { x0: 9, x1: -9, y0: 9, y1: -9, z0: 9, z1: -9, sx0: 9, sx1: -9, sz0: 9, sz1: -9 };
    for (const x of pc) {
      if (x.sl !== AVC[32] || !x.m.visible) continue;
      const g = x.m.geometry, pos = g.attributes.position, ix = g.index, M = x.m.isSkinnedMesh ? headSpace(x.m) : null;
      for (const gr of grps(g)) {
        const sk = isSkin(x.src[gr.materialIndex]?.name || x.src[0]?.name);
        for (let k = gr.start, n = Mn(gr.start + gr.count, ix ? ix.count : pos.count), c = 0; k < n; k += 2) {
          if (!(++c & 511)) yield;
          v.fromBufferAttribute(pos, ix ? ix.getX(k) : k); if (M) v.applyMatrix4(M); v.sub(mid);
          const X = v.dot(s.rt) / s.d, Y = v.dot(s.u) / s.d, Z = v.dot(s.f) / s.d;
          if (sk) { e.sx0 = Mn(e.sx0, X); e.sx1 = Mx(e.sx1, X); e.sz0 = Mn(e.sz0, Z); e.sz1 = Mx(e.sz1, Z); }
          // Only hair beside the ear can push out the pads. Keep bangs,
          // ponytails and the wider crown out of this local measurement.
          if (!sk && Y > -.74 && Y < .04 && Z > -1.42 && Z < -.44) e.ear = Mx(e.ear || 0, Ma(X));
          if (Y > .3 && pts.length < 4500) pts.push(X, Y, Z);
          if (Y > .37) top.push(X, Y, Z); // 근무모와 안전모는 빠짐없이 잰다 (avatar-style.js brim)
          if (Y > -.3) { e.x0 = Mn(e.x0, X); e.x1 = Mx(e.x1, X); e.y1 = Mx(e.y1, Y); e.z0 = Mn(e.z0, Z); e.z1 = Mx(e.z1, Z); }
        }
      }
    }
    if (e.sx1 < e.sx0) return null;
    e.pts = pts; e.top = top;
    yield;
    const f1 = faceDepth(s, .5, 0) ?? -9; yield; const fz = Mx(f1, faceDepth(s, -.5, 0) ?? -9); e.fz = fz > -9 ? fz : e.sz1 * .85;
    return e;
  }
  // 가방 자리: 윗옷 중 몸통 뼈(배,몸통,가슴)에 붙은 정점을 가슴 뼈 공간으로 옮겨 잰 범위
  function chestFrame(pc, chb, top) {
    // On these CC0 tops the densest mesh is a collar or the upper half of
    // the outfit. Use the torso panel to locate both kinds of bag.
    const panel = top === 'f-medieval-top' ? 'LightBrown' : top === 'm-farmer-top' ? 'LightBlue' : null;
    const tops = pc.filter(c => c.sl === 'top' && c.m.isSkinnedMesh && c.src.some(m => !isSkin(m.name))).sort((a, b) => b.m.geometry.attributes.position.count - a.m.geometry.attributes.position.count);
    const x = (panel && tops.find(c => c.src.some(m => m.name === panel))) || tops[0];
    if (!x) return null;
    const sk = x.m.skeleton, ci = sk.bones.indexOf(chb); if (ci < 0) return null;
    // 팔,손,목,머리에 주로 붙은 정점은 빼고 남는 몸통 정점만 잰다
    const keep = new Set(sk.bones.map((b, i) => /Arm|Wrist|Index|Middle|Ring|Pinky|Thumb|Shoulder|Neck|Head|Leg|Foot|^PT/.test(b.name) ? -1 : i).filter(i => i >= 0));
    const M = M4().multiplyMatrices(sk.boneInverses[ci], x.m.bindMatrix), g = x.m.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
    const f = V3(0, 0, 1).transformDirection(M), u = V3(0, 1, 0).transformDirection(M), rt = V3().crossVectors(u, f).normalize(), v = V3();
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9, n = 0;
    for (let i = 0; i < pos.count; i++) {
      let bi = 0, bw = -1; for (let c = 0; c < 4; c++) { const w = sw.getComponent(i, c); if (w > bw) { bw = w; bi = si.getComponent(i, c); } }
      if (!keep.has(bi)) continue;
      v.fromBufferAttribute(pos, i).applyMatrix4(M); const X = v.dot(rt), Y = v.dot(u), Z = v.dot(f); n++;
      x0 = Mn(x0, X); x1 = Mx(x1, X); y0 = Mn(y0, Y); y1 = Mx(y1, Y); z0 = Mn(z0, Z); z1 = Mx(z1, Z);
    }
    if (n < 20) return null;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
    return { top, rt, u, f, o: V3().addScaledVector(rt, cx).addScaledVector(u, cy).addScaledVector(f, cz), w: (x1 - x0) / 2, h: y1 - y0, dz: z1 - cz, back: cz - z0 };
  }
  // 얼굴형과 코: 피부 정점만 머리 공간(눈 사이 중점, 눈 간격 단위)에서 옮긴 복제본. 드로콜, 텍스처 추가 없음
  const shapeC = new Map(), sstep = (a, b, x) => { const t = Mn(1, Mx(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const shapedGeo = (m, g0, s, fs, ns) => runG(shapedGeoG(m, g0, s, fs, ns));
  // The original two head meshes have an extra, open piece over the cheek.
  // Reuse its slots for a continuous bridge. The 28 control points are in
  // thousandths of the eye spacing, with a depth delta for the nose slider.
  // The two topology tables sew them to a 12 or 14 vertex loop, clockwise
  // from the forehead. Keep unknown geometry intact (including accessories).
  function fitBridge(g, X, Y, Z, size) {
    const data = AM.bridge;
    if (!data || !g.index) return;
    const use = new Uint8Array(X.length), slots = [];
    for (let i=0; i<X.length; i++) {
      if (Ma(X[i]) >= .168 || Y[i] <= -.643 || Y[i] >= .235 || Z[i] <= .06) continue;
      use[i] = 1;
      slots.push(i);
    }
    if (slots.length !== 37 && slots.length !== 125) return;
    const t = g.index.array, ring = new Set(), faces = [];
    for (let i=0; i<t.length; i+=3) {
      const a=t[i], b=t[i+1], c=t[i+2];
      if (!use[a] && !use[b] && !use[c]) continue;
      faces.push(i);
      if (!use[a]) ring.add(a);
      if (!use[b]) ring.add(b);
      if (!use[c]) ring.add(c);
    }
    const tri = data.tri[ring.size];
    if (!tri || faces.length*3 < tri.length) return;
    const order = i => Ma(X[i]) < .03 ? (Y[i]>0 ? 0 : Math.PI)
      : (Math.atan2(X[i],Y[i]+.25) + 2*Math.PI) % (2*Math.PI);
    const rim = Array.from(ring).sort((a,b)=>order(a)-order(b));
    if (Y[rim[0]] < .21 || Y[rim[ring.size/2]] > -.64) return;
    const fit = slots.slice(0,data.points.length).concat(rim);
    for (let i=0; i<data.points.length; i++) {
      const [x,y,z,d] = data.points[i], j = slots[i];
      X[j] = x/1000; Y[j] = y/1000; Z[j] = (z+d*size)/1000;
    }
    // This is a fresh clone. Move surviving runs in place and return the
    // unused tail without adding vertices, draw calls or a larger index buffer.
    let cursor = 0, w = 0;
    for (const start of faces) {
      t.copyWithin(w,cursor,start);
      w += start-cursor;
      cursor = start+3;
    }
    t.copyWithin(w,cursor);
    w += t.length-cursor;
    for (const v of tri) t[w++] = fit[v];
    g.setIndex(new THREE.BufferAttribute(t.subarray(0,w),1));
    return use;
  }
  function* shapedGeoG(m, g0, s, fs, ns) {
    const k = g0.uuid + '|' + fs + '|' + ns; let g = shapeC.get(k); if (g) return g;
    const F = AM.style.faceShape[fs] || [0, 0, 0, 0], N = AM.style.noseShape[ns] || 0, M = headSpace(m), Mi = M.clone().invert(), mid = midOf(s), v = V3();
    g = g0.clone(); const pos = g.attributes.position, n = pos.count, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
    let chin = 0, zf = -9;
    for (let i = 0; i < n; i++) {
      if (!(i & 511)) yield;
      v.fromBufferAttribute(pos, i).applyMatrix4(M).sub(mid); X[i] = v.dot(s.rt) / s.d; Y[i] = v.dot(s.u) / s.d; Z[i] = v.dot(s.f) / s.d;
      zf = Mx(zf, Z[i]);
    }
    // 턱끝: 얼굴 앞면(목은 .6 넘게 뒤에 있다)의 가장 낮은 자리. 예전에는 얼굴 조각의 열린 가장자리를 목으로 잘못 읽어,
    // 턱을 좁히는 얼굴형이 턱 대신 이마와 관자놀이를 눌러 눈가가 꺾였다
    for (let i = 0; i < n; i++) {
      if (!(i & 1023)) yield;
      if (Z[i] > zf - .5 && Ma(X[i]) < .5) chin = Mn(chin, Y[i]);
    }
    yield;
    const bridge = zf>.28 && fitBridge(g,X,Y,Z,N);
    const [slim, round, short, egg] = F;
    for (let i = 0; i < n; i++) {
      if (!(i & 511)) yield;
      let x = X[i], y = Y[i], z = Z[i];
      // 앞쪽(얼굴) 정점만, 눈 아래부터 턱까지 점점 세게. 목 아래와 뒤통수는 그대로
      const front = sstep(zf - 2, zf - .9, z), jw = chin < -.8 ? sstep(-.2, chin, y) * front * sstep(chin - .3, chin - .02, y) : 0;
      if (jw > 0) {
        const cheek = 4 * jw * (1 - jw);
        x *= 1 - slim * jw * jw - egg * jw + round * cheek;
        y += short * jw * jw - slim * .08 * jw;
        z -= short * .25 * jw * jw;
      }
      if (!bridge?.[i] && x === X[i] && y === Y[i] && z === Z[i]) continue;
      v.copy(mid).addScaledVector(s.rt, x * s.d).addScaledVector(s.u, y * s.d).addScaledVector(s.f, z * s.d).applyMatrix4(Mi);
      pos.setXYZ(i, v.x, v.y, v.z);
    }
    yield; g.computeVertexNormals();
    if (bridge) {
      // Match the soft shading of the surrounding skin.
      const dir = s.f.clone().transformDirection(Mi), normal = g.attributes.normal;
      for (let i=0; i<n; i++) if (bridge[i]) {
        v.fromBufferAttribute(normal,i).lerp(dir,.28).normalize();
        normal.setXYZ(i,v.x,v.y,v.z);
      }
    }
    yield; g.computeBoundingSphere();
    shapeC.set(k, g);
    while (shapeC.size > 12) { const old = [...shapeC.keys()].find(q => !inUse(i => i.pc.some(x => x.m.geometry === shapeC.get(q)))); if (!old) break; shapeC.get(old).dispose(); shapeC.delete(old); }
    return g;
  }
  // 가슴 틀의 (x, y)에서 옷 겉면까지의 깊이: 배지나 등판이 뜨거나 묻히지 않게 한다. side 1 앞, -1 뒤
  function topSurface(ins) {
    const { rt, u, f, o } = ins.cb, tris = [], v = V3();
    for (const { sl, m } of ins.pc) {
      if (sl !== 'top' || !m.isSkinnedMesh) continue;
      const sk = m.skeleton, ci = sk.bones.indexOf(ins.chb); if (ci < 0) continue;
      const M = M4().multiplyMatrices(sk.boneInverses[ci], m.bindMatrix), pos = m.geometry.attributes.position, ix = m.geometry.index;
      const P = Array.from({ length: pos.count }, (_, i) => { v.fromBufferAttribute(pos, i).applyMatrix4(M).sub(o); return [v.dot(rt), v.dot(u), v.dot(f)]; });
      for (let i = 0, n = ix ? ix.count : pos.count; i < n; i += 3) tris.push([0, 1, 2].map(j => P[ix ? ix.getX(i + j) : i + j]));
    }
    return (x, y, side) => {
      let z = null;
      for (const [a, b, c] of tris) {
        const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (!d) continue;
        const p = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d, q = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
        if (p < 0 || q < 0 || p + q > 1) continue;
        const h = p * a[2] + q * b[2] + (1 - p - q) * c[2];
        if (z == null || h * side > z * side) z = h;
      }
      return z;
    };
  }
  const dispAcc = ins => { for (const m of ins.am) { m.removeFromParent(); m.geometry.dispose(); } ins.am = []; ins.pack = null; ins.ak = ''; };
  function dressInst(ins, p) {
    // 체형 bw: 키는 그대로 두고 몸 너비만(대표 BMI 비의 제곱근, public/avatar/look.js WIDTH). 거리 시민도 같은 표로 넓힌다
    const k = LK.heightScale(p), hk = 1 + .07 * (p.hs | 0), wk = WIDTH[(p.bw | 0) + 2] || 1;
    ins.w.scale.set(ins.sc0 * k * wk, ins.sc0 * k, ins.sc0 * k * wk); ins.w.position.y = ins.wy = -ins.minY * ins.sc0 * k;
    ins.sh.forEach((e, i) => { e[1] = ins.sh0[i][1].clone(); if (e[0].name === AVC[23]) e[1].multiplyScalar(hk); e[0].scale.copy(e[1]); });
    const fk = (p.fs ?? 1) + '|' + (p.ns ?? 1);
    if (ins.fsk !== fk && ins.sp) {
      ins.fsk = fk;
      for (const x of ins.pc) if (x.sl === AVC[32] && x.m.isSkinnedMesh && x.src.length === 1 && isSkin(x.src[0].name) && x.m.geometry.userData.bty !== undefined || x.g0) {
        x.g0 ||= x.m.geometry; x.m.geometry = shapedGeo(x.m, x.g0, ins.sp, p.fs ?? 1, p.ns ?? 1);
      }
    }
    const field = p.trim === 'work' && p.head === 'm-suit-head' && !p.hair;
    const pack = p.acc?.back?.[0] === 'backpack';
    const ak = JSON.stringify(p.acc || {}) + +field + (pack ? wk : '') + (ins.fine ? p.colors?.shoes || '' : ''); if (ins.ak === ak) return;
    dispAcc(ins); ins.ak = ak;
    const add = (g, par) => { if (!g || !par) return; const m = Object.assign(new THREE.Mesh(g, accMat), { name: 'avatar-acc', castShadow: shCast, frustumCulled: false }); par.add(m); ins.am.push(m); return m; };
    fineMat.gradientMap = packMat.gradientMap = accMat.gradientMap ||= gradMap();
    if (ins.hx) add(buildHeadAcc(ins.sp, ins.hx, p.acc || {}, darkHex, field), ins.hb);
    const back = ins.cb && add(buildBackAcc(ins.cb, p.acc || {}, darkHex, AM.pack, wk), ins.chb);
    if (pack && back) { ins.pack = back; back.material = packMat; }
    if (ins.cb && p.acc?.chest) add(buildChestGear(ins.cb, p.acc.chest, topSurface(ins)), ins.chb);
    if (ins.fine) {
      // 시계는 열 명에 넷쯤(추정). 같은 사람은 늘 같다
      let h = 7; for (const c of [p.head, p.top, p.colors?.top, p.colors?.bottom, p.eyes].join()) h = Math.imul(h, 31) + c.charCodeAt() | 0;
      const dress = /suit|worker/.test(p.feet), k = p.colors?.shoes, pale = k && new THREE.Color(k).getHSL({}).l > .5;
      const m = ins.fine(THREE, ins.pc, p, { watch: (h >>> 3) % 10 < 4 ? [['#2a211c', '#c9ccd0'], ['#17181b', '#3a3d42'], ['#6b4a33', '#d8b765']][(h >>> 9) % 3] : null,
        sole: dress ? '#2b2b2e' : '#ddd9d0', lace: dress ? '#26262a' : pale ? '#b9b7b2' : '#e4e1da' }, fineMat);
      if (m) { localSkin(m); m.castShadow = shCast; ins.pc.find(x => x.sl === 'feet').m.parent.add(m); ins.am.push(m); }
    }
  }

  // Keep the first outfit's 4 ms slices responsive without rejoining the
  // back of the timer queue behind every other startup module.
  const nf = () => !act && globalThis.scheduler?.yield ? scheduler.yield() : new Promise(r => setTimeout(r, 0));
  // 아바타 만들기 시간 예산: 4 ms를 넘으면 다음 태스크로 넘긴다(폰에서 한 번에 수백 ms 멈추던 것). 결과는 같다
  let bT = 0;
  const gap = async () => { if (performance.now() - bT > 4) { await nf(); bT = performance.now(); } };
  const sliceG = async it => { for (;;) { await gap(); const r = it.next(); if (r.done) return r.value; } };
  // 같은 지오메트리를 두 작업이 함께 고치지 않게 진행 중 약속을 나눠 기다린다
  const inF = new WeakMap(), once = (g, k, mk) => { let m = inF.get(g); if (!m) inF.set(g, m = {}); return m[k] ||= sliceG(mk(g)); };
  // 키 재기(Box3.setFromObject(model, true)와 같은 계산, 정점 256개마다 쉬어 감)
  function* measG(model) {
    const L = []; let ok = true;
    model.traverse(o => { if (o.geometry !== undefined) { if (!o.geometry.getAttribute('position') || o.isInstancedMesh || o.isBatchedMesh) ok = false; L.push(o); } });
    if (!ok) return new THREE.Box3().setFromObject(model, true);
    const b = new THREE.Box3(), v = V3();
    for (const o of L) {
      o.updateWorldMatrix(false, false);
      const pa = o.geometry.getAttribute('position');
      for (let i = 0; i < pa.count; i++) { if (!(i & 255)) yield; if (o.isMesh === true) o.getVertexPosition(i, v); else v.fromBufferAttribute(pa, i); v.applyMatrix4(o.matrixWorld); b.expandByPoint(v); }
    }
    return b;
  }
  async function buildInst(p, stillNeeded, lite = false) {
    const body = bodies.get(p.body), hId = hairIdOf(p);
    const suit = parts.get(p.top).outfit === 'suit' || parts.get(p.legs).outfit === 'suit';
    const [base, hGltf, , ...pg] = await Promise.all([fGltf(body.url), hId ? partGltf(hairSource(hId), lite) : null,
      suit && loadSuiting(resA(ADIR+'suiting.webp')), ...PARTS.map(s => partGltf(p[s], lite))]);
    // 무거운 정점 작업은 프레임을 나눠 한다(한 프레임에 몰려 멈칫하지 않게): 머리 피부 다듬기는 부품마다 처음 한 번
    await nf(); bT = performance.now();
    // Downloads are shared. If the viewer has moved on, leave those in
    // cache and skip the private skeletons, face and mesh work altogether.
    if (stillNeeded && !stillNeeded()) return null;
    const model = base.scene.clone(true), byN = new Map(), pc = []; let sp = null;
    model.traverse(o => { if (o.name) byN.set(o.name, o); });
    for (let i = 0; i < PARTS.length; i++) {
      const sl = PARTS[i], L = []; onSk(pg[i].scene, o => L.push(o));
      for (const src of L) {
        await once(src.geometry, 'f32P', floatGeoG);
        if (sl === AVC[32] && !Array.isArray(src.material) && isSkin(src.material?.name)) await once(src.geometry, 'btyP', beautifyG);
        await once(src.geometry, 'smP', smoothNormalsG); src.material = toonAll(src.material);
        if (sl === 'top' && !Array.isArray(src.material) && isSkin(src.material?.name)) await once(src.geometry, 'slvP', g => sleeveG(g, src.skeleton.bones.map(b => b.name)));
      const m = new THREE.SkinnedMesh(src.geometry, src.material); m.name = src.name; m.position.copy(src.position); m.quaternion.copy(src.quaternion); m.scale.copy(src.scale);
      (byN.get(src.parent?.name) || model).add(m);
      const bones = src.skeleton.bones.map(b => byN.get(b.name)); if (bones.some(b => !b)) throw Error(p[sl]);
      m.bind(new THREE.Skeleton(bones, src.skeleton.boneInverses), src.bindMatrix); m.castShadow = shCast; m.receiveShadow = m.frustumCulled = false;
      localSkin(m);
      pc.push({ m, src: [].concat(src.material), sl, mn: mainMat(src) });
      if (sl === AVC[32]) sp ||= findEyes(p.head, src);
      }
    }
    await gap();
    if (sp) {
      const tb = []; onSk(pg[0].scene, src => { if (!isSkin(src.material?.name) && !isFace(src.material?.name)) tb.push(src); });
      for (const src of tb) { await gap(); tuckBangs(src, sp); }
      if (!sp.sf) {
        const list = [], v = V3();
        onSk(pg[0].scene, o => {
          if (!isSkin(o.material?.name)) return;
          const m = headSpace(o); if (!m) return;
          list.push(new THREE.Mesh(makeGeo({ pos: xfPos(o.geometry.attributes.position, m, v), idx: o.geometry.index?.array.slice() }), sideMat));
        });
        sp.sf = list; sp.dp = new Map();
      }
    }
    const hb = byN.get(AVC[23]);
    await nf();
    if (hId && sp && hb) {
      const hg = getHairGeos(hId, hGltf.scene, p.head, sp, lite);
      if (hg.length) {
        for (const x of pc) if (x.sl === AVC[32] && x.src.some(m => isHair(m.name))) x.m.visible = false;
        for (const { geo, mat } of hg) { const m = Object.assign(new THREE.Mesh(geo, mat), { name: AVC[10], castShadow: shCast }); hb.add(m); pc.push({ m, src: [mat], sl: AVC[32], mn: 0 }); }
      }
    }
    await nf();
    // 원래 옷,머리 색(평가용)
    for (const x of pc) {
      const m0 = x.src[x.mn];
      if (x.sl !== AVC[32] && m0?.color) origC.set(p[x.sl], '#' + m0.color.getHexString());
      if (x.sl === AVC[32] && x.m.visible) { const hm = x.src.find(s => isHair(s.name) && s.color); if (hm) origH.set(hId || p.head, '#' + hm.color.getHexString()); }
    }
    const hx = sp && hb ? await sliceG(headExtG(pc, sp)) : null; await gap(); if (hx) hx.lite = lite;
    // 신발 끈, 밑창, 시계 같은 세부 모듈은 디테일 버전을 쓸 때만 받는다. 못 받으면 없이 간다
    const fine = lite ? null : (await import('./fine.js').catch(() => null))?.buildFine;
    // 얼굴 그리기(buildFaceMesh)가 쓰는 피부 높이를 미리 재 둔다
    if (sp) { skinAt(sp); await gap(); faceDepth(sp, 0, -.76); }
    const chb = byN.get('Chest'), cb = chb ? chestFrame(pc, chb, p.top) : null;
    const pb = PB.map(n => byN.get(n)), ankles = bindAnkles(pb);
    const sh = []; model.traverse(o => { if (!o.isMesh) for (const [re, v] of PRULES) if (re.test(o.name)) { sh.push([o, v]); break; } });
    for (const [b, v] of sh) b.scale.copy(v);
    // 의상과 머리 높이를 포함해 같은 부품 조합은 플레이어와 시민 모두 같은 기준으로 잰다.
    const measureKey = PARTS.map(k => p[k]).join('|');
    if (!meas.has(measureKey)) {
      model.updateMatrixWorld(true);
      const b = await sliceG(measG(model));
      meas.set(measureKey, [b.max.y - b.min.y, b.min.y]);
    }
    await gap();
    // 키: 사이즈코리아 8차 20~30대 평균(남 1.74 m, 여 1.61 m, 반올림 추정). 키 옵션 ht는 단계마다 4%
    const [ht, minY] = meas.get(measureKey), sc = LK.baseHeight(p.body) / Mx(.8, ht), w = Object.assign(new THREE.Group(), { name: AVC[8] });
    w.scale.setScalar(sc); w.position.set(0, -minY * sc, 0); w.add(model);
    const mx = new THREE.AnimationMixer(model), ac = {};
    for (const [k, n] of Object.entries(clipN)) {
      const cl = base.animations.find(x => x.name === n); if (!cl) continue;
      const a = mx.clipAction(cl); if (k === AVC[24]) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } else if (reT(6, k)) a.setLoop(THREE.LoopOnce, 1);
      ac[k] = a;
    }
    return { sc0: sc, minY, hx, fine, lite, chb, cb, sh0: sh.map(([b, v]) => [b, v.clone()]), ak: '', am: [], pb, ankles, wy: w.position.y, p: { body: p.body, head: p.head, top: p.top, legs: p.legs, feet: p.feet, hair: hId }, hId: p.head, sp, hb, sh, w, m: model, mx, ac, pc, cl: null, fk: '', fm: null, lk: '' };
  }

  // Preserve the panels in the field outfit. The senior shares the same base shirt.
  const fieldColors = { Worker_Vest:'#e06d1d', Worker_Yellow:'#d8e63a', Brown2:'#222730', Black:'#1b1918' };
  function paintInst(ins, p, deferFace = false) {
    dressInst(ins, p);
    // 원래 눈썹(0)과 원래 눈(0)은 모델의 네모난 조각이라 쓰지 않고, 일자 눈썹과 차분한 눈으로 그린다
    const bw = p.brow || 1, bd = p.bd | 0;
    let hh = bw || bd ? p.colors?.hair || '' : '';
    if ((bw || bd) && !hh) {
      let b = null, bc = -1;
      for (const x of ins.pc) if (x.sl === AVC[32] && x.m.visible) { const m = x.src.find(s => isHair(s.name) && s.color), cnt = x.m.geometry.attributes.position.count; if (m && cnt > bc) { bc = cnt; b = m; } }
      hh = b ? '#' + b.color.getHexString() : AVC[29];
    }
    const sk = p.colors?.skin || DEF_SKIN, fk = `${p.face}|${p.eyeSize}|${p.eyeGap}|${p.eyeTilt}|${p.irisSize}|${p.irisColor}|${ins.hId}|${bw}|${p.mouth}|${p.cheek}|${hh}|${bd}|${sk}`;
    if (ins.fk !== fk) {
      ins.fk = fk; dispFm(ins);
      if (ins.sp && ins.hb) {
        ins.mkFace = fine => buildFaceMesh(ins.sp, p.face, { ...eyeSettings(p), brow: bw, mouth: p.mouth, cheek: p.cheek, hair: hh, beard: bd, skin: sk }, fine);
        ins.fm = ins.mkFace(ins.faceFine = !ins.lite || !deferFace && canPaint());
        if (ins.fm) ins.hb.add(ins.fm);
      }
      ins.lk = ''; ins.ftOn = 0;
    }
    const lk = `${p.sleeve ? 'L' : ''}${p.tights || ''}${p.trim || ""}|${JSON.stringify(p.colors)}|${JSON.stringify(p.gear?.dye || 0)}|${p.face}|${bw}`; if (ins.lk === lk) return; ins.lk = lk;
    const hasH = ins.pc.some(x => x.sl === AVC[32] && x.src.some(s => isHair(s.name)));
    const paintFor = dye.bind(null,ins);
    for (const x of ins.pc) {
      const hex = p.colors[COP[x.sl]], sk = p.colors.skin || DEF_SKIN;
      const field = p.trim === 'work' && p[x.sl]?.startsWith('m-worker-'), dyes = p.gear?.dye?.[x.sl];
      const ms = x.src.map((s, i) => dyes?.[s.name] ? paintFor(s, dyes[s.name], 0, '', x.sl === 'top' ? ins.padU : null) : isSkin(s.name) ? (x.sl === 'legs' && p.tights ? paintFor(s, p.tights, 0, '', null, 1) : paintFor(s, sk, reT(4, s.name)))
        : (x.sl === 'top' && p.top.endsWith('-suit-top') && (s.name === 'White' || s.name === 'Tie')) ? s
        : (x.sl === AVC[32] ? hasH && isHair(s.name) : i === x.mn || field && s.name === 'Brown') ? paintFor(s, field ? fieldColors[s.name] || hex : hex, 0, x.sl === 'top' && !field ? p.trim : '', x.sl === 'top' ? ins.padU : null)
          : (x.sl === AVC[32] && ins.sp && ((isEye(s.name) && i !== x.mn) || (bw && reT(5, s.name)))) ? hideMat : s);
      x.m.material = ms.length > 1 ? ms : ms[0];
      if (x.sl === 'top' && x.m.geometry.userData.slv && ms.length === 1 && isSkin(x.src[0].name) && p.sleeve) x.m.material = [ms[0], paintFor(x.src[0], p.gear?.sleeve || hex, 0, p.trim === 'puffer' ? p.trim : '', ins.padU, 1, ins.padU && x.m.geometry.userData.slvArm)];
    }
    if (!deferFace) faceTex(ins);
  }

  // Keep fabric and skin readable against backlight without adding a light or a render pass.
  function previewFill(ins) {
    if (act?.pack) act.pack.material = ins ? accMat : packMat;
    for (const m of previewMats) { previewMats.delete(m); nightSet(m); }
    if (!ins) return;
    for (const x of ins.pc) for (const m of [].concat(x.m.material)) {
      if (nightMats.has(m)) { previewMats.add(m); nightSet(m); }
    }
  }

  let worn = 0, raised = false;
  async function wear(p) {
    const gen = ++lGen; status = 'loading';
    try {
      const reuse = act && sameP(act.p, p) && (!act.lite || plainView()), ins = reuse ? act : await buildInst(p, () => gen === lGen, plainView());
      if (!ins) return false;
      if (!reuse) {
        // 얼굴형 다듬기는 미리 잘게 나눠 만들어 캐시에 넣고(dressInst가 같은 열쇠로 꺼내 씀), 옷 입히기와 색칠은 따로 쉬어 가며
        const fs = p.fs ?? 1, ns = p.ns ?? 1;
        if (ins.sp) for (const x of ins.pc) if (x.sl === AVC[32] && x.m.isSkinnedMesh && x.src.length === 1 && isSkin(x.src[0].name) && x.m.geometry.userData.bty !== undefined || x.g0) await sliceG(shapedGeoG(x.m, x.g0 || x.m.geometry, ins.sp, fs, ns));
        await gap(); if (gen === lGen) dressInst(ins, p); await gap();
      }
      if (gen !== lGen) { if (!reuse) dispInst(ins); return false; }
      paintInst(ins, p);
      if (!reuse) {
        playClip(ins, AVC[25], 1); ins.mx.update(0); for (const [b, v] of ins.sh) b.scale.copy(v);
        const old = act; act = ins; const host = skins.casual;
        if (host) { for (const c of host.children) if (c.name !== AVC[22] && c !== ins.w) c.visible = false; if (ins.w.parent !== host) host.add(ins.w); ins.w.visible = true; }
        if (old) dispInst(old);
      }
      if (wOpen) previewFill(ins);
      prof = p; worn = gen; status = 'ready'; if (newPeople()) wornP = wearReal(p); return true;
    } catch (e) { if (gen === lGen) { status = act ? 'ready' : 'error'; console.warn(e); } return false; }
  }

  let firstLook;
  const ensureReady = () => (readyP ||= (async () => {
    const res = await fetch(resA(MPATH)); if (!res.ok) throw Error(res.status);
    const m = await res.json(); clipN = { ...clipN, ...m.clips };
    for (const [id, b] of Object.entries(m.bodies || {})) bodies.set(id, { id, ...b, url: resA(ADIR + b.anims) });
    for (const p of m.parts || []) if (p.id && p.file && PARTS.includes(p.slot)) { if (!parts.has(p.id)) order.push(p.id); parts.set(p.id, { ...p, url: resA(ADIR + p.file) }); }
    for (const p of m.presets || []) if (p.id) presets.set(p.id, p);
    // 저장된 코디가 안 입혀지면(부품 받기 실패, 깨진 저장값) 기본 코디로, 그것도 안 되면 실패로 보고 잠시 뒤 다시 시도
    const month = new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1;
    const first = collection[month >= 5 && month <= 9 ? 2 : 0];
    // 시작할 시민이 정해졌다면 그 몸을 한 번만 만든다. 부품을 받는 동안
    // 선택이 바뀌면 이전 몸을 붙이지 않고, 실패한 경우에만 내 코디로 복구한다.
    while (!act) {
      const look = firstLook;
      if (look) {
        look.worn = await wear(normalize(look.raw));
        if (look.worn) break;
        if (look !== firstLook) continue;
      }
      if (await wear(normalize(ldJ(SKEY) || first))) break;
      if (look !== firstLook) continue;
      if (!await wear(normalize({ preset: AVC[21], face: 1, mouth: 1 })) && look === firstLook && !act) throw Error('avatar wear failed');
    }
    firstLook = null;
    fails = 0; return true;
  })().catch(e => {
    readyP = null; status = 'error'; console.warn(e);
    // 휴대폰 데이터망에서 GLB 한두 개가 끊기면 파란 기본 몸으로 굳던 문제: 간격을 늘려 가며 다시 시도
    clearTimeout(retryT); if (fails < 8) retryT = setTimeout(() => { if (!act) ensureReady(); }, 1500 * 2 ** Mn(5, fails++));
    return false;
  }));
  let fails = 0, retryT = 0;

  function saveProfile(profile) {
    const saved = globalThis.__game?.npc?.saveNamedLook?.(profile);
    if (saved === false) return false;
    if (saved == null) svJ(SKEY, profile);
    svJ(PKEY, 'avatar');
    return true;
  }
  async function apply(raw, persist = true) {
    let look;
    if (!act && raw && !persist) { look = firstLook = { raw }; ++lGen; }
    await ensureReady();
    const ok = look ? !!look.worn : await wear(normalize(raw));
    if (ok && wOpen) { draft = normalize(prof); renderWardrobe(); }
    if (ok && persist) return saveProfile(prof);
    return ok;
  }

  const c3 = h => h ? h.slice(1).match(/../g).map(x => (parseInt(x, 16) >> 4).toString(16)).join('') : 'zzz';
  const encode = (p = prof) => !p || !order.length ? [] : ['a' + p.body + PARTS.map(s => Mx(0, order.indexOf(p[s])).toString(36).padStart(2, '0')).join('') + c3(p.colors?.top) + c3(p.colors?.hair), 'aw' + (p.face | 0).toString(36) + c3(p.colors?.bottom) + c3(p.colors?.skin) + c3(p.colors?.shoes)];

  // 함께하기 외형 토큰: 서버가 look을 [a-z0-9]{2,16} 세 개까지만 받아서(자리 칸, 모드가 둘을 쓴다) 한 토큰 16자에 담는다.
  // v + 몸(남녀 x 몸집) + 머리, 상의, 하의, 신발 (부위별 순번) + 피부, 머리색, 상의색, 하의색 (2자씩, RGB 10x10x12 단계, zz는 기본색) + 얼굴 + 안경 x 수염
  const B36 = '0123456789abcdefghijklmnopqrstuvwxyz', GL = [null, 'square', 'round'];
  const slotIds = s => order.filter(id => parts.get(id)?.slot === s);
  const cq = h => { if (!/^#[0-9a-f]{6}$/i.test(h || '')) return 'zz'; const n = parseInt(h.slice(1), 16), v = ((Mr((n >> 16 & 255) / 255 * 9) * 10 + Mr((n >> 8 & 255) / 255 * 9)) * 12 + Mr((n & 255) / 255 * 11)); return B36[v / 36 | 0] + B36[v % 36]; };
  const dq = t => { const v = B36.indexOf(t[0]) * 36 + B36.indexOf(t[1]); if (v >= 1200 || v < 0) return undefined; const b = v % 12, rg = v / 12 | 0, f = (x, k) => Mr(x / k * 255).toString(16).padStart(2, '0'); return '#' + f(rg / 10 | 0, 9) + f(rg % 10, 9) + f(b, 11); };
  function tok(p = prof) {
    if (!p || !order.length) return '';
    const g = Mx(0, GL.indexOf(p.acc?.glasses?.[0] || null)), bd = Mn(4, Mx(0, p.bd | 0));
    return 'v' + B36[(p.body === 'f' ? 5 : 0) + Mn(4, Mx(0, (p.bw | 0) + 2))] + PARTS.map(s => B36[Mn(35, Mx(0, slotIds(s).indexOf(p[s])))]).join('') + ['skin', 'hair', 'top', 'bottom'].map(k => cq(p.colors?.[k])).join('') + B36[Mn(35, Mx(0, p.face | 0))] + B36[g * 5 + bd];
  }
  // Publish runs every frame. Repack only after wear replaces the profile.
  let sentProfile, sentToken;
  function onlineToken() {
    if (!prof) return '';
    if (prof !== sentProfile) {
      sentToken = collectionToken(prof, cq) || tok(prof);
      sentProfile = prof;
    }
    return sentToken;
  }
  function untok(t) {
    if (typeof t !== 'string') return null;
    if (t[0] === 'w' && order.length) return readCollectionToken(t, dq);
    if (!/^v[0-9a-z]{15}$/.test(t || '') || !order.length) return null;
    const i = k => B36.indexOf(t[k]), bb = i(1), p = { body: bb >= 5 ? 'f' : 'm', bw: bb % 5 - 2, colors: {}, acc: {} };
    PARTS.forEach((s, k) => { const L = slotIds(s); p[s] = L[i(2 + k)] ?? L[0]; });
    ['skin', 'hair', 'top', 'bottom'].forEach((k, j) => { const c = dq(t.slice(6 + j * 2, 8 + j * 2)); if (c) p.colors[k] = c; });   // zz: 고르지 않은 색(기본색)
    p.face = i(14); const gb = i(15), gl = GL[gb / 5 | 0]; p.bd = gb % 5; if (gl) p.acc.glasses = [gl, '#1d1d1d'];
    return p;
  }

  function ensureUI() {
    const tb = D.getElementById('top-extra') || D.getElementById(AVC[18]), AU = AM.ui;
    if (tb && !D.getElementById(AVC[11])) {
      topBtn = mkEl('button', { id: AVC[11], textContent: AU.btn, title: AU.title, onclick: () => { toggleWardrobe(); topBtn.blur(); } });
      tb.insertBefore(topBtn, tb.children[1] || null);
    }
    if (!D.getElementById('avatar-style-css')) mkEl('link', { id: 'avatar-style-css', rel: 'stylesheet', href: new URL('avatar-style.css', import.meta.url).href }, D.head);
    if (!panelEl) {
      panelEl = mkEl('div', { id: AVC[7], className: newPeople() ? 'glass aw-real' : 'glass', innerHTML: AU.panelHtml }, D.body);
      const $ = s => panelEl.querySelector(s); bodyEl = $(AVC[17]);
      $(AVC[12]).onclick = () => toggleWardrobe(false); $(AVC[13]).onclick = () => closeW(false); // 닫기는 지금 모습을 지키고, 취소만 되돌린다
      $(AVC[14]).onclick = () => { waveT = 1.6; };
      $(AVC[15]).onclick = () => runGen();
      $(AVC[16]).onclick = async () => { if (draft && await apply(draft, true)) { waveT = 1.6; closeW(true); onToast?.(AU.saved); } };
    }
  }

  const sCtx = () => ({
    S: AM.style, part: id => parts.get(id), list: listFor, hairTargets: UI.hairTargets, hairStyles: hairOptions(),
    orig: id => origC.get(id) || null, origHair: p => origH.get(hairIdOf(p) || p.head) || null, defSkin: DEF_SKIN, swatch: UI.swatch,
    nFace: UI.faces.length, nBrow: UI.brows.length, nMouth: UI.mouths.length, nCheek: UI.cheeks.length,
  });
  const fill = (t, ...a) => a.reduce((s, v, i) => s.replace('{' + i + '}', v), t);
  // Keep only compact profiles in the edit history, never models or materials.
  const past = [], future = [];
  function remember() {
    if (draft) past.push(draft);
    if (past.length > 32) past.shift();
    future.length = 0;
  }
  function recall(from, to) {
    if (!draft || !from.length) return;
    to.push(draft);
    draft = from.pop();
    genMsg = realMsg = critMsg = null;
    wear(draft);
    renderWardrobe();
  }
  function runGen() {
    if (!draft || !wOpen) return;
    remember();
    const r = generate(sCtx(), normalize, { vibe: genOpt.vibe, theme: genOpt.theme }), T = AM.style.txt;
    genMsg = { line: fill(T.genRes, r.n, r.avg, r.best, r.final), fixed: r.fixed }; critMsg = null;
    draft = r.p; tab = 'look'; wear(draft); renderWardrobe();
  }

  function renderWardrobe() {
    if (!bodyEl || !draft) return;
    // Restore the edited row after rebuilding, including its horizontal position.
    const rows = () => [...bodyEl.querySelectorAll('.aw-chips,.aw-sw,.aw-looks,.aw-gallery')];
    const same = bodyEl.dataset.tab === tab && !!bodyEl.firstElementChild;
    const top = same ? bodyEl.scrollTop : 0;
    const left = same ? rows().map(r => r.scrollLeft) : [];
    const buttons = () => [...bodyEl.querySelectorAll('button,input')];
    const focus = same ? buttons().indexOf(D.activeElement) : -1;
    const expanded = same && !bodyEl.querySelector('.aw-crit')?.hidden;
    bodyEl.dataset.tab = tab;
    bodyEl.replaceChildren();
    const AU = AM.ui, S = AM.style, T = S.txt, dc = draft.colors, mk = (t, c, tx, p = bodyEl) => mkEl(t, { ...(c && { className: c }), ...(tx != null && { textContent: tx }) }, p);
    const btn = (c, tx, p, on, fn) => { const b = mk('button', c, tx, p); b.type = 'button'; if (on != null) b.setAttribute(AVC[20], String(on)); b.onclick = fn; return b; };
    const setD = nx => {
      const value = normalize(nx);
      if (JSON.stringify(value) === JSON.stringify(draft)) return;
      remember(); draft = value; critMsg = null;
      wear(draft); renderWardrobe();
    };
    const sec = (l, p = bodyEl) => { const r = mk('div', 'aw-sec', null, p); mk('b', '', l, r); return mk('div', AVC[1], null, r); };
    const chips = (l, opts, cur, fn) => { const c = sec(l); for (const [v, tx] of opts) btn(AVC[2], tx, c, cur === v, () => fn(v)); return c; };
    const swRow = (l, cur, list, fn, orig) => {
      const r = mk('div', AVC[0]); mk('b', '', l, r); const sw = mk('div', AVC[5], null, r);
      const swatch = (cls, name, hex) => {
        const b = btn(cls, '', sw, hex ? cur?.toLowerCase() === hex.toLowerCase() : !cur, () => fn(hex));
        b.title = name; b.setAttribute('aria-label', name);
        if (hex) b.style.backgroundColor = hex;
      };
      if (orig) swatch(AVC[6], AU.origColor, null);
      const pc = mkEl('input', { type: 'color', value: cur || AVC[31], onchange: () => fn(pc.value.toLowerCase()) }, sw);
      pc.setAttribute('aria-label', l);
      for (const hex of list) swatch('', l + ' ' + hex, hex);
      pc.classList.toggle('aw-custom', !!cur && !sw.querySelector('[aria-pressed="true"]'));
    };
    const setC = (k, v) => { const c = { ...dc }; if (v) c[k] = v; else delete c[k]; setD({ ...draft, colors: c }); };
    // 평가 상자
    const cr = critique(draft, sCtx()), cb = mk('div', 'aw-crit');
    const header = panelEl.querySelector('.aw-hdr');
    let score = header.querySelector('.aw-summary');
    if (!score) {
      score = btn('aw-summary', '', header, null, null);
      header.insertBefore(score, header.querySelector('button'));
      score.setAttribute('aria-controls', 'aw-review');
      for (const [glyph, label, from, to] of [['↶','실행 취소',past,future], ['↷','다시 실행',future,past]]) {
        const b = btn('aw-history', glyph, header, null, () => recall(from, to));
        b.setAttribute('aria-label', label); b.title = label;
        header.insertBefore(b, score);
      }
    }
    header.querySelectorAll('.aw-history').forEach((b, i) => { b.disabled = !(i ? future : past).length; });
    cb.id = 'aw-review'; cb.hidden = !expanded;
    score.textContent = fill(T.score, cr.score);
    score.title = T.critic; score.setAttribute('aria-label', T.critic + ' ' + score.textContent);
    score.setAttribute('aria-expanded', String(expanded));
    score.onclick = () => {
      cb.hidden = !cb.hidden;
      score.setAttribute('aria-expanded', String(!cb.hidden));
      bodyEl.scrollTop = 0;
    };
    const ch = mk('div', 'aw-crit-h', null, cb); mk('b', '', T.critic, ch); mk('span', 'aw-score', fill(T.score, cr.score), ch); mk('span', 'aw-grade', cr.grade, ch);
    for (const g of cr.good) mk('div', 'aw-good', g, cb);
    for (const n of cr.notes.slice(0, 3)) mk('div', 'aw-bad', n.msg, cb);
    if (critMsg) for (const m of critMsg) mk('div', 'aw-done', m, cb);
    if (cr.notes.length) btn('aw-fix', T.fix, cb, null, () => { const r = improve(draft, sCtx(), normalize); critMsg = r.fixed.length ? r.fixed : [T.noIssue]; remember(); draft = r.p; wear(draft); renderWardrobe(); });
    mk('div', 'aw-fine', T.fiction, cb);
    // 탭
    // Keep the tabs outside the scrolling list and retain keyboard focus.
    let tb = panelEl.querySelector('.aw-tabs');
    if (!tb) {
      const icons = {
        look: 'M10 3c1 6 2 7 8 8-6 1-7 2-8 8-1-6-2-7-8-8 6-1 7-2 8-8ZM18 2v5m-2.5-2.5h5M18 16v5m-2.5-2.5h5',
        face: 'M12 2a9 9 0 0 1 9 9c0 6-5 11-9 11S3 17 3 11a9 9 0 0 1 9-9ZM8 10v1m8-1v1m-7 4q3 3 6 0',
        hair: 'M3 18V11a9 9 0 0 1 18 0v7l-4 2v-8q-4-1-6-5-1 4-5 5v8ZM10 20q2 2 4 0',
        outfit: 'M8 3q4 6 8 0l6 4-3 5-2-1v10H7V11l-2 1-3-5Z',
        acc: 'M2 12h7v3a3.5 3.5 0 0 1-7 0v-3l3-6h2m15 6h-7v3a3.5 3.5 0 0 1-7 0v-3h7l-3-6h-2M9 13q3-2 6 0',
        body: 'M15 5a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM3 9l6 2v4l-2 7m14-13-6 2v4l2 7M10 22l2-6 2 6',
      };
      tb = mk('div', 'aw-tabs', null, panelEl);
      panelEl.insertBefore(tb, bodyEl);
      for (const [id, l] of S.tabs) {
        const b = btn('aw-tab', l, tb, null, () => { tab = id; renderWardrobe(); });
        b.dataset.tab = id;
        const icon = mkEl('span', { innerHTML: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[id]}"/></svg>` }, b);
        b.prepend(icon);
      }
    }
    for (const b of tb.children) b.setAttribute(AVC[20], String(tab === b.dataset.tab));
    const fB = () => ({ ...eyeSettings(draft), face: draft.face, brow: draft.brow, mouth: draft.mouth, cheek: draft.cheek, acc: draft.acc, ht: draft.ht, hs: draft.hs, fs: draft.fs, ns: draft.ns, bw: draft.bw, bd: draft.bd });
    const partChips = (sl, l) => {
      const lo = parts.get(draft.legs)?.outfit, rawL = listFor(draft.body, sl), list = sl === AVC[34] && UI.lockLegs.has(draft.body + '-' + lo) ? rawL.filter(p => p.id === draft.feet) : rawL;
      chips(l, list.map(p => [p.id, lbl(p)]), draft[sl], v => setD({ ...draft, preset: null, [sl]: v }));
    };
    const thumbnail = (button, i, cols, rows) => {
      const tile = mk('span', 'aw-tile', null, button);
      tile.style.backgroundPosition = (i % cols * 100 / (cols - 1)) + '% ' + (Math.floor(i / cols) * 100 / (rows - 1)) + '%';
      button.prepend(tile);
    };
    if (tab === 'look') {
      const gallery = mk('div', 'aw-gallery');
      gallery.setAttribute('role', 'group');
      gallery.setAttribute('aria-label', T.presets);
      collection.forEach((pr, i) => {
        const on = PARTS.every(k => draft[k] === pr[k]) && draft.hair === pr.hair && (draft.trim || '') === pr.trim &&
          Object.keys(pr.colors).every(k => dc[k] === pr.colors[k]);
        const card = btn('aw-cover', lbl(pr), gallery, on, () => {
          genMsg = realMsg = null;
          setD({ ...fB(), ...pr, face: draft.face, mouth: draft.mouth, brow: draft.brow, cheek: draft.cheek,
            heightM: draft.heightM, colors: { ...pr.colors, ...(dc.skin && { skin: dc.skin }) } });
        });
        thumbnail(card, i, 5, 2);
      });
      const looks = mk('div', 'aw-looks');
      looks.setAttribute('role', 'group');
      looks.setAttribute('aria-label', '서울 코디');
      for (const { name, parts: outfit, colors } of seoulLooks(draft.body)) {
        const on = Object.keys(outfit).every(k => draft[k] === outfit[k]) && Object.keys(colors).every(k => dc[k] === colors[k]);
        const card = btn('aw-palette', name, looks, on, () => {
          genMsg = realMsg = null;
          setD({ ...draft, ...outfit, trim: '', preset: null, colors: { ...dc, ...colors } });
        });
        const palette = mk('span', '', null, card);
        for (const hex of Object.values(colors)) mk('i', '', null, palette).style.backgroundColor = hex;
      }
      const g = mk('div', 'aw-gen');
      chips(T.genMood, S.vibeLabel, genOpt.vibe, v => { genOpt.vibe = v; renderWardrobe(); });
      chips(T.genTheme, S.themeLabel, genOpt.theme, v => { genOpt.theme = v; renderWardrobe(); });
      bodyEl.appendChild(g);
      // 실제 같은 사람: 한국 인구 분포(피부 실측, 흰머리, 안경, 체형, 수염, 계절 옷색)에서 한 사람을 뽑아 지금 옷 부품에 입힌다
      if (LK) btn('aw-genb', T.real, g, null, () => {
        const r = LK.rngOf((Math.random() * 2 ** 32) >>> 0), age = LK.randAge(r), lk = LK.citizenLook({ uuid: 'r' + Math.random(), age, sex: draft.body }, {});
        realMsg = fill(T.realRes, age, lk.glasses ? T.yes : T.no, S.buildLabel[1][lk.bw + 2]);
        setD(LK.toAvatar(lk, { ...draft, ...LK.portraitFeatures(r), preset: null }));
      });
      if (realMsg) mk('div', 'aw-genr', realMsg, g);
      if (genMsg) { mk('div', 'aw-genr', genMsg.line, g); for (const m of genMsg.fixed) mk('div', 'aw-done', m, g); }
      const classic = mk('details', 'aw-originals');
      mk('summary', '', '원래 코디', classic);
      const pC = mk('div', AVC[1], null, classic);
      for (const pr of presets.values()) btn(AVC[2], lbl(pr), pC, draft.preset === pr.id && PARTS.every(s => draft[s] === pr[s]), () => setD({ ...pr, preset: pr.id, ...fB(), colors: { ...(pr.colors || {}), hair: dc.hair || AVC[30], ...(dc.skin && { skin: dc.skin }) } }));
      const L = ldJ(LOOKS, []), lc = sec(T.looks);
      for (let i = 0; i < 4; i++) {
        const r = mk('div', 'aw-look', null, lc), has = L[i] && typeof L[i] === 'object';
        const lb = btn(AVC[2], has ? fill(T.lookN, i + 1) : T.empty, r, null, () => has && setD(L[i])); lb.disabled = !has;
        btn('aw-save', T.save, r, null, () => { L[i] = structuredClone(draft); svJ(LOOKS, L); onToast?.(fill(T.savedLook, i + 1)); renderWardrobe(); });
      }
    } else if (tab === 'face') {
      const fA = { brow: UI.brows, mouth: UI.mouths, cheek: UI.cheeks };
      const legacy = irisAliases.includes(draft.face);
      const iris = legacy ? '#' + UI.eyeCfg[draft.face].iris.toString(16).padStart(6, '0') : null;
      const shape = legacy ? 1 : draft.face;
      const palette = irisAliases.map(i => '#' + UI.eyeCfg[i].iris.toString(16).padStart(6, '0'));
      const selectEyes = (face, color) => {
        const alias = face === 1 && irisAliases[palette.indexOf(color)];
        setD({ ...draft, face: alias || face, irisColor: alias ? null : color });
      };
      const eyes = mk('div', 'aw-gallery aw-eyes');
      eyes.setAttribute('role', 'group');
      eyes.setAttribute('aria-label', '눈매');
      for (const face of eyeChoices) {
        const card = btn('aw-cover', UI.faces[face], eyes, shape === face, () => { if (shape !== face) selectEyes(face, draft.irisColor || iris); });
        thumbnail(card, eyeChoices.indexOf(face), 5, 4);
      }
      if (shape) {
        const adjust = (k, label) => chips(label, [-2, -1, 0, 1, 2].map(v => [v, v > 0 ? '+' + v : String(v)]), draft[k],
          v => setD({ ...draft, [k]: v }));
        adjust('eyeSize', '눈 크기');
        adjust('eyeGap', '눈 간격');
        adjust('eyeTilt', '눈꼬리');
        if (UI.eyeCfg[shape] || shape === 6) {
          adjust('irisSize', '홍채 크기');
          swRow('눈동자 색', draft.irisColor || iris, [...palette, '#a36a38', '#6d4932', '#787f99', '#9565ae'],
            irisColor => selectEyes(shape, irisColor), true);
        }
        btn(AVC[2], '눈 설정 초기화', bodyEl, null, () => setD({ ...draft, ...eyeSettings({}), face: shape }));
      }
      chips(S.faceLabel, S.faceShapeLabel.map((n, i) => [i, n]), draft.fs ?? 1, v => setD({ ...draft, fs: v }));
      chips(S.noseLabel, S.noseShapeLabel.map((n, i) => [i, n]), draft.ns ?? 1, v => setD({ ...draft, ns: v }));
      for (const [k, l] of AU.faceRows) if (k !== 'face') chips(l, fA[k].map((n, i) => [i, n]), draft[k] | 0, v => setD({ ...draft, [k]: v }));
      chips(S.beardLabel[0], S.beardLabel[1].map((n, i) => [i, n]), draft.bd | 0, v => setD({ ...draft, bd: v }));
      swRow(UI.colorLabel.skin, dc.skin, UI.swatch.skin, v => setC('skin', v), true);
      if (LK) swRow(T.realSkin, dc.skin, LK.REAL_SKIN, v => setC('skin', v), true);
    } else if (tab === 'hair') {
      if (UI.hairTargets.has(draft.head)) {
        const gallery = mk('div', 'aw-gallery aw-hair');
        gallery.setAttribute('role', 'group');
        gallery.setAttribute('aria-label', AU.hair);
        const hair = [...hairCuts, ...UI.hairStyles];
        hair.forEach(([id, name], i) => {
          if (!parts.has(hairSource(id))) return;
          const card = btn('aw-cover', name, gallery, (draft.hair || draft.head) === id,
            () => setD({ ...draft, hair: id === draft.head ? null : id }));
          thumbnail(card, i, 4, 4);
        });
        btn(AVC[2], AU.origHair, gallery, !draft.hair && !hair.some(([id]) => id === draft.head), () => setD({ ...draft, hair: null }));
      }
      partChips(AVC[32], UI.slotLabel.head);
      swRow(UI.colorLabel.hair, dc.hair, UI.swatch.hair, v => setC('hair', v), true);
    } else if (tab === 'outfit') {
      for (const sl of ['top', 'legs', 'feet']) partChips(sl, UI.slotLabel[sl]);
      const designs = [['varsity', '배색 점퍼'], ['stripe', '마린 줄무늬'], ['track', '트랙 라인'], ['check', '윈도페인 체크'], ['pin', '핀스트라이프'], ['argyle', '아가일 니트']].filter(([v]) => trimFor(draft.top, v));
      if (designs.length) chips('옷 무늬', [['', '무지'], ...designs], draft.trim || '', trim => setD({ ...draft, trim }));
      for (const k of ['top', 'bottom', 'shoes']) swRow(UI.colorLabel[k], dc[k], UI.swatch[k], v => setC(k, v), true);
    } else if (tab === 'acc') {
      for (const [k, a] of Object.entries(S.acc)) {
        const cur = draft.acc?.[k];
        chips(a.label, [[null, T.none], ...a.items.map(it => [it[0], it[1]])], cur?.[0] || null, v => setD({ ...draft, acc: { ...draft.acc, [k]: v ? [v, cur?.[1] && cur[0] ? cur[1] : a.items.find(it => it[0] === v)[2]] : null } }));
        if (cur?.[0]) swRow(a.cl, cur[1], S.accSwatch, v => setD({ ...draft, acc: { ...draft.acc, [k]: [cur[0], v || a.items.find(it => it[0] === cur[0])[2]] } }));
      }
    } else if (tab === 'body') {
      chips(AU.body, [...bodies].map(([id, b]) => [id, lbl({ ...b, id })]), draft.body, v => v !== draft.body && setD({ body: v, ...fB(), colors: dc }));
      for (const [k, l] of S.shapeLabel) chips(l, S.shapeOpt.map((n, i) => [i - 2, n]), draft[k] | 0, v => setD({ ...draft, [k]: v, ...(k === 'ht' && { heightM: null }) }));
      chips(S.buildLabel[0], S.buildLabel[1].map((n, i) => [i - 2, n]), draft.bw | 0, v => setD({ ...draft, bw: v }));
    }
    bodyEl.scrollTop = top;
    if (focus >= 0) buttons()[focus]?.focus({ preventScroll: true });
    rows().forEach((r, i) => {
      if (r.scrollWidth <= r.clientWidth) return;
      r.scrollLeft = left[i] || 0;
      const active = r.querySelector('[aria-pressed="true"],.aw-custom');
      if (!active) return;
      const box = active.getBoundingClientRect(), frame = r.getBoundingClientRect();
      if (box.left < frame.left || box.right > frame.right) r.scrollLeft += box.left - frame.left - (frame.width - box.width) / 2;
    });
    frameCam();
  }

  // Use the same perspective camera, with a shifted lens so a tall panel or
  // bottom sheet cannot cover the shoes. The walk camera targets 1.6 m.
  let drag = null, closeUp = false, framedTab, controls, watchSize, oldZoom;
  // Isolate the dressing room in the existing camera, with no second render,
  // texture or shadow map. Other cameras and the city's lighting stay intact.
  let studio;
  function createStudio(host) {
    const layer = 30, mask = camera.layers.mask, original = new WeakMap();
    const rig = new THREE.Group(), key = new THREE.DirectionalLight(0xfff4e7, 1.25);
    rig.name = 'wardrobe-studio';
    // Draw before garments with depthWrite disabled (including lace and overlays).
    rig.renderOrder = -1000;
    const foot = () => ({ value: V3(0, 0, 0) });
    const root = foot(), left = foot(), right = foot();
    const mat = new THREE.ShaderMaterial({
      uniforms: { root, left, right }, depthWrite: false, toneMapped: false,
      vertexShader: `
        uniform vec3 root;
        varying vec2 p;
        void main(){
          p=(position.xy-root.xy)*root.z/vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
          gl_Position=vec4(position.xy,1.,1.);
        }`,
      fragmentShader: `
        varying vec2 p;
        uniform vec3 left,right;
        float contact(vec3 foot){
          vec2 d=(p-foot.xy)*vec2(6.5,22.);
          return foot.z*exp(-dot(d,d));
        }
        void main(){
          vec2 q=(p-vec2(-.14,1.06))*vec2(.66,.61);
          vec3 c=mix(vec3(.105,.164,.204),vec3(.49,.62,.64),exp(-dot(q,q)));
          c=mix(c,vec3(.36,.46,.495),1.-smoothstep(-.22,.36,p.y));
          vec2 d=p*vec2(2.1,7.);
          c*=1.-.25*exp(-dot(d,d))-.39*max(contact(left),contact(right));
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    });
    const bg = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    bg.frustumCulled = false;
    bg.onBeforeRender = (_, scene, cam) => {
      const origin = root.value.setFromMatrixPosition(host.matrixWorld);
      const y = origin.y, z = -origin.applyMatrix4(cam.matrixWorldInverse).z;
      origin.applyMatrix4(cam.projectionMatrix).z = z;
      // Flatten the animated soles onto the floor and fade a lifted foot.
      for (let i = 0; i < 2; i++) {
        const sock = player?.body?.person.bones[i ? 'Foot.R' : 'Foot.L'] || act?.pb[10 + i], v = (i ? right : left).value;
        if (!sock) { v.z = 0; continue; }
        v.setFromMatrixPosition(sock.matrixWorld);
        const strength = Mx(0, Mn(1, 1.6 - (v.y - y) * 5));
        v.y = y;
        v.project(cam);
        v.x = (v.x - origin.x) * z / cam.projectionMatrix.elements[0];
        v.y = (v.y - origin.y) * z / cam.projectionMatrix.elements[5];
        v.z = strength;
      }
    };
    const light = () => key.position.set(Ms(st.camYaw - .65), .9, Mc(st.camYaw - .65));
    if (newPeople()) key.intensity = 2.3;
    rig.add(bg, key, new THREE.HemisphereLight(0xf5faff, 0xd7d2ce, newPeople() ? 2.5 : 1.38));
    rig.traverse(o => o.layers.set(layer));
    // Replacing an outfit swaps the model. Accessories can also be attached
    // to bones without replacing it. Track those changes only while editing.
    const join = o => {
      original.set(o, o.layers.mask);
      o.layers.enable(layer);
      o.addEventListener('childadded', added);
      o.addEventListener('childremoved', removed);
    };
    const leave = o => {
      o.layers.mask = original.get(o);
      original.delete(o);
      o.removeEventListener('childadded', added);
      o.removeEventListener('childremoved', removed);
    };
    const added = e => e.child.traverse(join), removed = e => e.child.traverse(leave);
    host.traverse(join);
    host.parent.add(rig);
    const toggle = on => {
      camera.layers.mask = on ? rig.layers.mask : mask;
      rig.visible = on;
      light();
    };
    toggle(true);
    return { light, toggle, dispose() {
      toggle(false);
      host.traverse(leave);
      rig.removeFromParent();
      bg.geometry.dispose();
      mat.dispose();
    } };
  }

  function frameCam() {
    studio?.light();
    if (!wOpen || !camera?.setViewOffset) return;
    if (tab !== framedTab) {
      framedTab = tab;
      closeUp = tab === 'face' || tab === 'hair';
    }
    controls.children[0].setAttribute(AVC[20], String(!closeUp));
    controls.children[1].setAttribute(AVC[20], String(closeUp));
    const w = innerWidth, h = innerHeight, pan = panelEl.getBoundingClientRect();
    const sheet = pan.width >= w * .9 && pan.top > h * .2;
    const space = sheet ? w : pan.left, bottom = sheet ? pan.top : h;
    const top = controls.getBoundingClientRect().bottom + 4;
    const person = draft || prof, height = person ? LK.baseHeight(person.body) * LK.heightScale(person) : 1.74;
    // The near shoe projects below the origin even in the neutral pose.
    const centre = height * (closeUp ? .88 : .4);
    const scale = Mx(1, Mn((bottom - top) / (closeUp ? .38 : 1.31), space / (closeUp ? .41 : .7))) / height;
    st.camPitch = 0;
    st.camDist = closeUp ? 1.45 : 2.6;
    camera.zoom = scale * 2 * st.camDist * Math.tan(camera.fov * PI / 360) / h;
    camera.setViewOffset(w, h, (w - space) / 2, (h - bottom - top) / 2 + (1.6 - centre) * scale, w, h);
  }
  const onDown = e => {
    if (drag || e.target?.id !== 'c' || e.button !== 0) return;
    e.preventDefault(); // Avoid starting the normal mouse camera as well.
    e.target.setPointerCapture?.(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX };
  };
  const onMove = e => {
    if (drag?.id !== e.pointerId) return;
    st.camYaw -= (e.clientX - drag.x) * .012;
    drag.x = e.clientX;
    studio?.light();
  };
  const onUp = e => { if (drag?.id === e.pointerId) drag = null; };
  const onWheel = e => {
    if (e.target?.id !== 'c') return;
    e.stopPropagation();
    if (e.deltaY && closeUp !== (e.deltaY < 0)) { closeUp = e.deltaY < 0; frameCam(); }
  };
  const events = [['resize', frameCam], ['pointerdown', onDown], ['pointermove', onMove], ['pointerup', onUp], ['pointercancel', onUp], ['lostpointercapture', onUp], ['wheel', onWheel]];
  function openPreview() {
    controls = mkEl('div', { id: 'aw-camera', role: 'group' }, D.body);
    controls.setAttribute('aria-label', '미리보기');
    ['전신', '얼굴', '정면'].forEach((textContent, i) => mkEl('button', { type: 'button', textContent, onclick() {
      if (i === 2) st.camYaw = st.yaw;
      else closeUp = i === 1;
      frameCam();
    } }, controls));
    if (camera?.layers && skins.casual?.parent) {
      studio = createStudio(skins.casual);
      const toggle = mkEl('button', { type: 'button', textContent: '스튜디오', onclick() {
        const on = toggle.getAttribute(AVC[20]) !== 'true';
        studio.toggle(on);
        toggle.setAttribute(AVC[20], String(on));
      } }, controls);
      toggle.setAttribute(AVC[20], 'true');
    }
    oldZoom = camera?.zoom;
    framedTab = null;
    if (typeof ResizeObserver !== 'undefined') {
      watchSize = new ResizeObserver(frameCam);
      watchSize.observe(panelEl);
      watchSize.observe(controls);
    }
    for (const [event, fn] of events) addEventListener(event, fn, true);
    frameCam();
  }
  function closeW(kept) {
    past.length = future.length = 0;
    wOpen = false; if (panelEl) panelEl.style.display = 'none';
    D.body.classList.remove('aw-open'); drag = null;
    for (const [event, fn] of events) removeEventListener(event, fn, true);
    watchSize?.disconnect(); controls?.remove(); previewFill(null);
    studio?.dispose(); studio = null;
    if (camR && camera?.clearViewOffset) { camera.zoom = oldZoom; camera.clearViewOffset(); }
    for (const id of [AVC[19], 'mini']) { const j = D.getElementById(id); if (j) j.style.display = ''; }
    if (!kept && before) { wear(before); if (prevSk === 'suit') setSkinMode?.('suit', true); }
    if (camR) { Object.assign(st, camR); camR = null; }
    before = null;
  }

  async function toggleWardrobe(force) {
    ensureUI(); const nx = force != null ? !!force : !wOpen; if (nx === wOpen) return wOpen;
    // 닫기, Esc, 집이나 가게 들어가기처럼 옷장이 닫히면 보이던 새 모습을 저장한다. 예전엔 되돌려서 '들어갔다 나오니 옛날 모습'이 됐다 (취소 버튼만 되돌림)
    if (!nx) { const ch = draft && before && JSON.stringify(normalize(draft)) !== JSON.stringify(normalize(before)); if (ch && saveProfile(normalize(draft))) onToast?.(AM.ui.saved); closeW(true); return false; }
    D.pointerLockElement && D.exitPointerLock(); if (st.mode === 'drive') setMode?.(AVC[26]);
    prevSk = getPerson?.() === skins.suit ? 'suit' : 'avatar'; setSkinMode?.('avatar', true); wOpen = true;
    for (const id of [AVC[19], 'mini']) { const j = D.getElementById(id); if (j) j.style.display = 'none'; }
    panelEl.style.display = 'flex'; bodyEl.textContent = AM.ui.loading;
    D.body.classList.add('aw-open');
    camR = { camYaw: st.camYaw, camPitch: st.camPitch, camDist: st.camDist };
    const hit = coll?.push(V3(st.pos.x + Ms(st.yaw) * 2.8, st.pos.y + 1, st.pos.z + Mc(st.yaw) * 2.8), .4, st.pos.y + 1);
    st.camYaw = hit ? st.yaw + PI : st.yaw; genMsg = critMsg = null; st.lastMouse = performance.now();
    past.length = future.length = 0;
    draft = null; openPreview();
    await ensureReady(); if (!wOpen) return false;
    previewFill(act);
    before = prof ? structuredClone(prof) : null; draft = normalize(before || {}); renderWardrobe(); return true;
  }

  const motion = createMotion(THREE);
  // 눈 깜빡임: 2~6초마다 감는 데 0.05초, 뜨는 데 0.11초. 다섯 번에 한 번쯤 두 번 연달아. 눈 정점을 눈 중심 높이로 눌렀다 되돌린다
  // One 256 x 384 portrait. 224 rows for the face, 88 for lid and sclera
  // and 72 for the iris. Both eyes are painted once, even during a blink.
  // The eye line is .4/2.1 in clip space (frustum from -1.25 to .85 eye spacings).
  // Compress only the lid. Let the pupil slide underneath without resizing it.
  // 렌더러가 없거나 WebGL1이면 예전처럼 조각을 그린다
  const ftMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, forceSinglePass: true });
  const eyeRanges = new Float32Array(4), irisRanges = new Float32Array(4);
  ftMat.onBeforeCompile = sh => {
    sh.uniforms.uEyes = {value:eyeRanges};
    sh.uniforms.uIris = {value:irisRanges};
    sh.vertexShader = 'uniform vec4 uEyes,uIris;attribute vec3 whole;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=whole;').replace('#include <project_vertex>', `
      #include <project_vertex>
      float id = float(gl_VertexID);
      bool eye = (id >= uEyes.x && id < uEyes.y) || (id >= uEyes.z && id < uEyes.w);
      bool iris = (id >= uIris.x && id < uIris.y) || (id >= uIris.z && id < uIris.w);
      float y = gl_Position.y;
      gl_Position.y = iris ? (156.+84.*clamp(y-.4/2.1,-.4,.4))/192. :
        eye ? (76.+86.*clamp(y-.4/2.1,-.488,.488))/192. : (7.*y-5.)/12.;`);
  };
  function releaseFT(ins) {
    const f = ins.ft;
    if (!f) return;
    for (const m of f.mats.values()) m.dispose();
    ins.ft = null; ins.ftOn = 0;
    return f.rt;
  }
  const canPaint = () => !!globalThis.__game?.renderer?.capabilities?.isWebGL2 && !globalThis.__koopFaceDecal;
  // 일반 버전은 떨어져 있을 때 성긴 얼굴 판을, 텍스처에 찍을 때만 고운 그림을 쓴다. 깜빡이던 눈은 이어 간다
  function faceGrade(ins, fine) {
    if (!ins.lite || !ins.fm || ins.faceFine === fine) return;
    const k = ins.fm.userData.blink?.k ?? 1, next = ins.mkFace(fine); if (!next) return;
    ins.fm.geometry.dispose(); ins.fm.geometry = next.geometry; ins.fm.userData = next.userData; ins.faceFine = fine;
    if (next.userData.blink) next.userData.blink.k = k;
  }
  function faceTex(ins, reuse) {
    const fm = ins.fm;
    if (!fm || !canPaint() || !ins.sp) { if (fm) fm.visible = true; ins.ftOn = 0; return; }
    const sp = ins.sp, d = sp.d, mid = midOf(sp);
    let F = ins.ft;
    if (!F) {
      const rt = reuse?.() || new THREE.WebGLRenderTarget(256, 384, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      F = ins.ft = { rt, blink: {value:1}, gaze: {value:new Float32Array(2)}, speech: {value:new Float32Array(3)}, sc: new THREE.Scene(), px: new THREE.Mesh(fm.geometry, ftMat), cam: new THREE.OrthographicCamera(-1.1 * d, 1.1 * d, .85 * d, -1.25 * d, 0, 8 * d), mats: new Map() };
      F.sc.add(F.px); F.cam.position.copy(mid).addScaledVector(sp.f, 4 * d); F.cam.up.copy(sp.u); F.cam.lookAt(mid); F.cam.updateMatrixWorld(); F.cam.updateProjectionMatrix();
      F.pv = M4().multiplyMatrices(F.cam.projectionMatrix, F.cam.matrixWorldInverse);
    }
    const repaint = F.px.geometry !== fm.geometry || !ins.ftOn;
    F.px.geometry = fm.geometry; fm.visible = false; ins.ftOn = 1;
    faceSkin(ins);
    if (repaint) {
      const r = fm.userData.blink?.ranges;
      if (r) {
        eyeRanges.set(r[0]);
        eyeRanges.set(r[1], 2);
      } else eyeRanges.fill(0);
      if (r) irisRanges.set(fm.userData.blink.irisR);
      else irisRanges.fill(0);
      F.blink.value = 1;
      drawFT(ins);
    }
  }
  function faceSkin(ins) {
    const F = ins.ft, sp = ins.sp;
    for (const x of ins.pc) {
      if (x.sl !== AVC[32] || !x.m.isSkinnedMesh) continue;
      const hs = headSpace(x.m); if (!hs) continue;
      const ms = [].concat(x.m.material); let ch = 0;
      const out = ms.map((m, i) => {
        if (!m || m.userData.ft || !isSkin(x.src[i]?.name ?? m.name)) return m;
        const k = m.uuid + x.m.uuid; let c = F.mats.get(k); ch = 1; if (c) return c;
        c = m.clone(); c.userData.ft = 1; const fM = M4().multiplyMatrices(F.pv, hs), fF = sp.f.clone().transformDirection(hs.clone().invert());
        c.onBeforeCompile = sh => {
          Object.assign(sh.uniforms, { uFT: { value: F.rt.texture }, uFM: { value: fM }, uFF: { value: fF }, uBlink: F.blink, uGaze: F.gaze, uSpeech: F.speech });
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uFM;uniform vec3 uFF;varying vec3 vFP;varying float vFN;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 _fp=uFM*vec4(transformed,1.);vFP=_fp.xyz/_fp.w;vFN=dot(normalize(normal),uFF);');
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uFT;uniform float uBlink;uniform vec2 uGaze;uniform vec3 uSpeech;varying vec3 vFP;varying float vFN;')
            .replace('#include <map_fragment>', `#include <map_fragment>
              vec2 baseUV = vec2(.5+.5*vFP.x,(1.+vFP.y)*(112./384.));
              vec2 gradX = dFdx(baseUV)*.45, gradY = dFdy(baseUV)*.45; // sharper mip: eyes stay dark a few metres away
              if(vFN>.2&&abs(vFP.x)<1.&&abs(vFP.y)<1.){
                vec4 paint = textureGrad(uFT,baseUV,gradX,gradY);
                float dy = vFP.y-.4/2.1;
                float ry = (dy+.052*(1.-uBlink))/uBlink;
                if(abs(ry)<.47){
                  vec2 lid = vec2(baseUV.x,(268.+86.*ry)/384.);
                  vec4 ink = textureGrad(uFT,lid,gradX,gradY);
                  float iy = dy-uGaze.y;
                  if(abs(iy)<.39){
                    vec2 irisUV = vec2(baseUV.x-uGaze.x, (348.+84.*iy)/384.);
                    vec4 iris = textureGrad(uFT,irisUV,gradX,gradY);
                    ink.rgb += (iris.rgb*ink.a-iris.a*ink.rgb)*smoothstep(.05,.24,ink.r);
                  }
                  paint = ink + (1.-ink.a)*paint;
                }
                float fill = totalEmissiveRadiance.r/max(.001,diffuseColor.r);
                vec2 p = vec2(abs(vFP.x)*1.1,vFP.y*1.05-.2);
                if(uSpeech.x>0. && p.x<.27 && abs(p.y+.8)<.185){
                  float a=uSpeech.y, w=uSpeech.z;
                  float t=min(1.,p.x*p.x/(w*w));
                  float y=p.y+.804+.035*a-.034*t;
                  float h=(1.-t)*(.016+.082*a);
                  float edge=max(abs(y)-h,p.x-w);
                  float px=clamp(4.9*length(vec2(gradX.x,gradY.x)),.006,.04);
                  float coverage=1.-smoothstep(-px,px,edge);
                  vec3 inside=mix(vec3(.088,.016,.024),vec3(.42,.079,.084),1.-smoothstep(-.08,.01,y));
                  float tooth=smoothstep(.38,.78,a)*smoothstep(.018,.044,y)*(1.-smoothstep(.22,.72,t));
                  inside=mix(inside,vec3(.84,.68,.55),.82*tooth);
                  float rim=(1.-smoothstep(.0,.042,edge))*step(p.x,w*1.12);
                  vec4 mouth=vec4(mix(diffuseColor.rgb*vec3(.72,.36,.33)*.72*rim,inside,coverage),max(coverage,.72*rim));
                  float fade=(1.-smoothstep(.218,.27,p.x))*(1.-smoothstep(.124,.182,abs(p.y+.8)));
                  paint=mix(paint,mouth,uSpeech.x*fade);
                }
                vec2 q = (p-vec2(.49,.055))*vec2(2.28,3.3);
                vec2 c = (p-vec2(.60,-.325))*vec2(2.38,3.45);
                vec2 l = (p-vec2(0.,-.816))*vec2(3.5,8.5);
                float lidShade = 1.-smoothstep(.18,1.,dot(q,q));
                float cheek = 1.-smoothstep(.0,1.,dot(c,c));
                float lip = 1.-smoothstep(.0,1.,dot(l,l));
                diffuseColor.rgb *= 1.-vec3(.08,.13,.12)*lidShade-vec3(.0,.10,.08)*cheek-vec3(.03,.10,.08)*lip;
                vec2 tip = (p-vec2(.0,-.47))*vec2(9.,11.);
                vec2 base = (p-vec2(.04,-.557))*vec2(9.4,14.);
                diffuseColor.rgb *= 1.+.11*(1.-smoothstep(0.,1.,dot(tip,tip)))-
                  vec3(.175,.30,.26)*(1.-smoothstep(0.,1.,dot(base,base)));
                diffuseColor.rgb = diffuseColor.rgb*(1.-paint.a)+paint.rgb;
                totalEmissiveRadiance = diffuseColor.rgb*fill;
              }`);
        };
        c.customProgramCacheKey = () => 'koop-ft'; nightOf(c); F.mats.set(k, c); return c;
      });
      if (ch) x.m.material = out.length > 1 ? out : out[0];
    }
  }
  function drawFT(ins) {
    const F = ins.ft, R = globalThis.__game?.renderer; if (!F || !R) return;
    const rt0 = R.getRenderTarget(), cc = R.getClearColor(new THREE.Color()), ca = R.getClearAlpha(), ac = R.autoClear, sm = R.shadowMap.autoUpdate;
    R.shadowMap.autoUpdate = false; R.setRenderTarget(F.rt); R.setClearColor(0, 0); R.autoClear = true; R.clear(); R.render(F.sc, F.cam);
    R.setRenderTarget(rt0); R.setClearColor(cc, ca); R.autoClear = ac; R.shadowMap.autoUpdate = sm;
  }
  const bl = { t: 1.5, p: -1, n: 0 };
  // Move the irises ahead of the turn, then return to centre once the head
  // catches up. Read the actual handset pose, including its fade and release.
  function lookAt(ins, dt, mo, residual, pitch) {
    if (!ins.ftOn) return;
    const v = ins.ft.gaze.value, phone = ins.phone?.visible && mo?.fid?.k === 'phone';
    let x = residual || 0, y = pitch || 0;
    if (phone) {
      const k = mo.idleW * Mn(1,mo.fid.t*4);
      x = 0; y = -.052*k;
    } else if (!x && !pitch && mo?.idleW && !mo.fid) {
      x = (mo.look[0]-mo.lookC[0])*mo.idleW;
      y = (mo.lookC[1]-mo.look[1])*.076*mo.idleW;
    }
    const a = Mn(1,dt*15);
    v[0] += (Mx(-.026,Mn(.026,x*.071))-v[0])*a;
    v[1] += (y-v[1])*a;
  }
  // A short, silent approximation from the visible text, not an audio clock.
  // One Hangul block per beat. Close for bilabials, round for ㅗ/ㅜ, let
  // punctuation pause, and leave the chosen resting expression untouched.
  function speak(ins, dt, line, mouth, bite) {
    if (!ins.ftOn || !(mouth === 1 || mouth === 7 || mouth === 9)) return;
    const f = ins.ft, v = f.speech.value;
    if (!line && bite > .86) {
      f.line = '';
      v[0] = Mn(1,(bite-.86)*12); v[1] = .48; v[2] = .145;
      return;
    }
    if (!line && !v[0] && !f.line) return;
    if (f.line !== line) {
      f.line = line; f.elapsed = 0;
      f.voiced = line && /[가-힣A-Za-z0-9]/.test(line);
    }
    f.elapsed += dt;
    // Sample at the frame midpoint so low frame rates don't always hit
    // the closed end of a syllable, e.g. ten beats per second at 10 fps.
    const tick = f.voiced ? (f.elapsed - dt*.5) * Mx(5.5, Mn(10, line.length/4)) : 0;
    const i = Mf(tick), on = f.voiced && i < line.length;
    if (!on && !v[0]) return;
    let open = 0, width = mouth === 1 ? .177 : .126;
    if (on) {
      const c = line.charCodeAt(i), h = c - 44032, t = tick - i;
      if (h >= 0 && h < 11172) {
        const first = Mf(h/588), vowel = Mf(h/28)%21;
        const close = first === 6 || first === 7 || first === 8 || first === 17;
        const u = close ? Mx(0,(t-.26)/.74) : t;
        open = '968586857765656565343'[vowel] * (.094*Ms(PI*u) + (close || h%28 ? 0 : .012));
        if (vowel >= 8 && vowel <= 17) width *= .62;
        else if (vowel === 20) width *= 1.13;
      } else if (c >= 48 && c <= 57 || c >= 65 && c <= 90 || c >= 97 && c <= 122)
        open = .53*Ms(PI*t);
    }
    const k = Mn(1, dt*26);
    if (!v[0]) v[2] = width;
    v[0] = on ? Mn(1, v[0]+dt*14) : Mx(0,v[0]-dt*8);
    v[1] += (open-v[1])*k;
    v[2] += (width-v[2])*k;
  }
  function blinkI(ins, bl, dt) {
    const B = ins?.fm?.userData.blink; if (!B) return;
    if (bl.p < 0) { if ((bl.t -= dt) > 0) return; bl.p = 0; if (bl.n <= 0) bl.n = Mrnd() < .2 ? 2 : 1; }
    bl.p += dt; let c = bl.p < .05 ? bl.p / .05 : Mx(0, 1 - (bl.p - .05) / .11);
    if (bl.p > .16) { c = 0; bl.p = -1; bl.t = --bl.n > 0 ? .08 : 2 + Mrnd() * 4; }
    const k = 1 - .9 * Mx(0, c); if (Ma(k - B.k) < 1e-3) return; B.k = k;
    if (ins.ftOn) { ins.ft.blink.value = k; return; }
    lidShape(ins.fm, B);
  }
  function lidShape(fm, B) {
    const pa = fm.geometry.attributes.position, A = pa.array, bs = B.base, up = B.up, k = B.k;
    for (const { ctr, vs } of B.eyes) for (const i of vs) {
      const j = i * 3, o = (bs[j] - ctr.x) * up.x + (bs[j + 1] - ctr.y) * up.y + (bs[j + 2] - ctr.z) * up.z, m = o * (k - 1);
      A[j] = bs[j] + up.x * m; A[j + 1] = bs[j + 1] + up.y * m; A[j + 2] = bs[j + 2] + up.z * m;
    }
    pa.needsUpdate = true;
  }
  // 두 번째 몸: 플레이어와 같은 부품, 같은 툰 셰이더, 같은 얼굴 텍스처로 만든다(분신 NPC 등). 거리 시민은 플레이어의 절차 모션도 공유한다.
  // raw를 안 주면 저장된 내 꾸미기(빙의 중이어도 내 원래 모습)
  // 클립의 제 속도(디딘 발이 뒤로 밀리는 속도, 키 1.74/1.61 m 기준으로 잰 값): 남 걷기 1.34, 달리기 3.02, 여 걷기 .97, 달리기 2.23 m/s.
  // 재생 속도 = 실제 속도 / 제 속도라야 발이 미끄러지지 않는다. 너무 빠르거나 느리면 보폭을 바꾸는 게 맞으므로 범위를 둔다
  // 실사풍 인물(public/people)을 쓸지는 people/switch.js 한 줄이 정한다. 플레이어의 움직임 판단은 그대로 두고 몸만 바꾼다
  let player = null, playerP = null, wornP = null, fitP = null, fit = null, pClip = null;
  const wearReal = p => { playerP ||= import('../people/player.js').then(m => m.createPlayer(skins.casual, localSkin)); return playerP.then(x => { if (!newPeople()) return x.dispose(); player = x; return x.wear(p); }).catch(e => giveUp('player', e)); };
  const keepPeople = onGiveUp(() => { player?.dispose(); player = playerP = null; if (act) act.w.visible = true; });
  // 실사풍 몸 하나. 못 만들면 null이고, 나중에 문제가 생기면 같은 손잡이 안에서 지금 몸으로 바뀐다
  async function realDouble(p, opts) {
    const made = import('../people/stage.js').then(m => m.getStage()).then(s => s.double(p, opts)).catch(e => { trouble('double', e); return null; });
    const d = await Promise.race([made, givenUp.then(() => null)]);
    if (!d || !newPeople()) { void made.then(x => x?.dispose()); return null; }
    let here = true; const drop = d.dispose;
    const off = onGiveUp(async () => {
      const [old, { standIn }] = await Promise.all([makeDouble(p, { ...opts, stillNeeded: () => here }), import('../people/stand-in.js')]);
      if (!old) return; if (here) standIn(THREE, d, old); else old.dispose();
    });
    d.dispose = () => { here = false; off(); drop.call(d); }; return d;
  }
  // the wardrobe and the ID photo: standing still, so that nothing one picks is hidden (public/people/fitting.js)
  const fitting = () => import('../people/fitting.js').then(m => m.createFitting()).then(f => (fit = f)).catch(e => { fitP = null; trouble('fitting', e); });
  const clipRate = (ins, spd, run) => clipRateOf(ins?.p?.body, spd, run, ins?.w.scale.z / ins?.sc0);
  // 근접 시민과 함께하기 캐릭터도 플레이어와 같은 뼈 비율과 꾸미기 값을 사용한다.
  async function makeDouble(raw, { stillNeeded, carry, batchOutfit, deferFace = false, sleeve = false, pad = null, mask = null, tights = null, hat = null, scarf = null, gear = null, lite = plainView() } = {}) {
    await ensureReady();
    if (stillNeeded && !stillNeeded()) return null;
    if (newPeople()) { const d = await realDouble(normalize(raw ?? ldJ(SKEY) ?? prof), arguments[1]); if (d || (stillNeeded && !stillNeeded())) return d; }
    const p = normalize(raw ?? ldJ(SKEY) ?? prof); if (mask && !p.acc?.mask?.[0]) p.acc = { ...p.acc, mask: ['kf', mask] }; if (hat && !p.acc?.hat?.[0]) p.acc = { ...p.acc, hat: ['beanie', hat] }; if (scarf) p.acc = { ...p.acc, scarf: ['wrap', scarf] }; // 거리 시민 마스크 (npc walk-style masked, 군중과 같은 사람)
    // 근무복, 작업복 (npc/citizen-double.js가 정한다; 꾸미기 화면과 저장 값에는 없다): 재질별 색 dye, 모자 hat, 윗옷에 다는 것 chest
    if (gear) { p.gear = gear; p.acc = { ...p.acc, ...(gear.hat && { hat: gear.hat }), ...(gear.chest && { chest: gear.chest }) }; if (gear.sleeve) sleeve = true; }
    const ins = await buildInst(p, stillNeeded, lite), fs = p.fs ?? 1, ns = p.ns ?? 1;
    if (tights) p.tights = tights; // 겨울 거리 시민: 치마 아래 맨다리 대신 스타킹 색 (npc-avatars가 정한다)
    if (sleeve) p.sleeve = true; // 겨울 거리 시민: 반팔 윗옷 위에 긴소매 (npc-avatars가 정한다)
    if (!ins) return null;
    ins.padU = pad; // 겨울옷 부피 uniform {value: m} (npc walk-style PAD). 플레이어와 쌍둥이는 null
    if (ins.sp) for (const x of ins.pc) if (x.sl === AVC[32] && x.m.isSkinnedMesh && x.src.length === 1 && isSkin(x.src[0].name) && x.m.geometry.userData.bty !== undefined || x.g0) await sliceG(shapedGeoG(x.m, x.g0 || x.m.geometry, ins.sp, fs, ns));
    live.add(ins); await gap();
    if (!live.has(ins)) return null;
    ins.dyes = [];
    dressInst(ins, p); paintInst(ins, p, deferFace);
    if (batchOutfit) {
      await sliceG(batchOutfit(THREE,ins,nightOf,p));
      if (!live.has(ins)) { ins.outfit?.(); return null; }
    }
    playClip(ins, AVC[25], 1); ins.mx.update(0); for (const [b, v] of ins.sh) b.scale.copy(v);
    if (carry && ins.pb[13]) {
      ins.item = buildCarry(carry, accMat);
      ins.am.push(ins.item);
      ins.w.add(ins.item);
    }
    ins.w.traverse(o => { if (o.isMesh) o.castShadow = false; });
    const b = { t: 1 + Mrnd() * 2, p: -1, n: 0 };
    return {
      obj: ins.w, profile: p, key: JSON.stringify(p),
      // Only close views need a private multisampled face texture. Do not
      // bake a partially closed eyelid when promoted in the middle of a blink.
      detailFace(reuse) {
        if (!deferFace) return;
        deferFace = false;
        if (canPaint()) faceGrade(ins, true);
        const blink = ins.fm?.userData.blink;
        if (blink && blink.k !== 1) {
          const pos = ins.fm.geometry.attributes.position;
          pos.array.set(blink.base); pos.needsUpdate = true;
        }
        for (const x of ins.pc) if (x.sl === AVC[32]) x.plainHead = x.m.material;
        faceTex(ins, reuse);
        if (ins.ftOn && blink) ins.ft.blink.value = blink.k;
        return !!ins.ftOn;
      },
      // Return the render target independently of the outfit and the seated pose.
      releaseFace() {
        if (!ins.ftOn || !ins.fm) return;
        for (const x of ins.pc) if (x.plainHead) x.m.material = x.plainHead;
        faceGrade(ins, false);
        const blink = ins.fm.userData.blink;
        if (blink && blink.k !== 1) lidShape(ins.fm, blink);
        ins.fm.visible = deferFace = true;
        return releaseFT(ins);
      },
      // spd m/s: 0 서기, 걷기 0.1~2.6, 그 위는 뛰기. cl로 동작(Wave 등)을 직접 고를 수도 있다
      step(dt, spd = 0, cl, citizen, line) {
        const sdt = Number.isFinite(dt) && dt > 0 ? Mn(dt, .25) : 0;
        const sspd = Number.isFinite(spd) && spd >= 0 ? spd : 0;
        nightTick();
        if (cl === 'Wave') cl = AVC[28];
        if (citizen?.snack && !ins.skewer) {
          const side=ins.item?0:1, wrist=ins.pb[12+side];
          if (wrist) {
            const k=ins.skewer=buildCarry({skewer:true},accMat);
            const f=p.body==='f', roll=side?PI:-PI;
            k.position.set(0,f ? .1185 : .116,f ? -.0305 : -.0275);
            k.rotation.set(0,roll/6,roll/2,'ZXY');
            wrist.add(k);
            ins.am.push(k);
          }
        }
        if (citizen) stepCitizenMotion(THREE, ins, sdt, sspd, cl, citizen);
        else {
          if (ins.skewer) { ins.skewer.visible=false; ins.skewer.weight=0; restoreGrip(ins); }
          const run = sspd > 2.6, k = cl || (run ? AVC[27] : sspd > .1 ? AVC[26] : AVC[25]);
          playClip(ins, k, cl ? 1 : run ? clipRate(ins, sspd, 1) : sspd > .1 ? clipRate(ins, sspd, 0) : 1, sdt);
          ins.mx.update(sdt); for (const [bn, v] of ins.sh) bn.scale.copy(v);
        }
        const meal = !line && ins.mealArm?.held && (citizen?.spoon || ins.skewer?.visible && ins.skewer);
        lookAt(ins,sdt,citizen && ins.citizenMotion?.mo,citizen?.eyeYaw,citizen?.chatGaze?.eye ?? (ins.skewer?.visible ? -.026 : meal ? -.05 : 0));
        speak(ins,sdt,line,p.mouth,meal?.lift);
        blinkI(ins, b, sdt);
      },
      dispose() { live.delete(ins); dispInst(ins); },
    };
  }

  function update(dt, state, fleet, velVec) {
    const sdt = Number.isFinite(dt) && dt > 0 ? Mn(dt, .25) : 0;
    nightTick();
    if (wOpen) st.lastMouse = performance.now(); // 꾸미는 동안 카메라가 등 뒤로 자동으로 돌아가지 않게
    if (!act || getPerson?.() !== skins.casual || !skins.casual.visible) return;
    // 저화질로 시작했다가 화질이 오르면 내 캐릭터도 디테일 버전으로 한 번 바꾼다
    if (act.lite && !raised && status === 'ready' && !plainView()) { raised = true; void wear(prof); }
    const vx = Number.isFinite(velVec?.x) ? velVec.x : 0, vz = Number.isFinite(velVec?.z) ? velVec.z : 0;
    const spd = velVec ? Mh(vx, vz) : 0; let cl = AVC[25], rt = 1;
    if (waveT > 0) waveT = Mx(0, waveT - sdt);
    const ms = motion.step(sdt, state, fleet, spd, waveT > 0 || state.mode === 'fly' || state.lifeChat);
    if (player?.body && wOpen) { fitP ||= fitting(); if (fit) { act.w.visible = false; fit.update(player.body, sdt, camera.position, waveT > 0); return; } }
    if (waveT > 0) cl = AVC[28];
    else if (motion.mo.hitT > 0) cl = 'hit';
    else if (state.mode === 'fly' || ms.fly) { cl = AVC[27]; rt = .72; }
    else if (ms.hold) cl = AVC[25];
    else if (motion.mo.running) { cl = AVC[27]; rt = clipRate(act, spd, 1); }
    else if (motion.mo.moving) { cl = AVC[26]; rt = clipRate(act, spd, 0); }
    // The realistic player draws its own gait; clip still names the one it shows (window.__game.avatar.clip)
    pClip = cl;
    if (player?.body) try { act.w.visible = false; player.update(sdt, motion.mo, state, { speed: spd, gait: motion.mo.running ? 2 : motion.mo.moving ? 1 : 0, wave: waveT > 0, air: ms.fly }); return; } catch (e) { giveUp('player', e); }
    // 덧입힌 회전이 쌓이지 않게: 클립이 안 쓰는 뼈는 지난 프레임의 깨끗한 값으로 되돌린 뒤 믹서를 돌린다
    const pq = act.pq ||= act.pb.map(b => b?.quaternion.clone());
    act.pb.forEach((b, i) => b && b.quaternion.copy(pq[i]));
    restoreGrip(act);
    playClip(act, cl, rt, sdt); act.mx.update(sdt); for (const [b, v] of act.sh) b.scale.copy(v);
    act.pb.forEach((b, i) => b && pq[i].copy(b.quaternion)); motion.overlay(act);
    lookAt(act,sdt,motion.mo,state.lifeChat?.yaw,state.lifeChat?.eye);
    blinkI(act,bl,sdt);
  }
  // Render the same dressed character once, using the eye spacing to frame every head.
  let portraitProfile, portrait;
  // The same photo of the realistic body. It waits for the clothes, since some callers ask only once.
  let photoP = null;
  async function realPhoto(canvas, renderer) {
    const { photograph, warm } = await import('../ui/people-photo.js'); let p;
    do { p = prof; await wornP; await (fitP ||= fitting()); } while (p !== prof);
    if (!player?.body || !fit || !canvas.width || !renderer?.getContext) return;
    if (portraitProfile !== p || portrait?.width !== canvas.width || portrait?.height !== canvas.height) {
      await warm(THREE, renderer, player.body); if (p !== prof) return realPhoto(canvas, renderer);
      portrait = await fit.still(player.body, () => photograph(THREE, renderer, player.body, canvas, { view: 'id', background: 0xbad0df })); portraitProfile = p;
    } else canvas.getContext('2d')?.putImageData(portrait, 0, 0);
    if (portrait) canvas.hidden = false;
  }
  // early: the caller asks again in a second. The studio's lights need shaders of their own, so the first call only orders them and the
  // photo does not wait for the graphics driver in the middle of play.
  let ordered = null;
  function drawIdPhoto(canvas, renderer, early) {
    if (newPeople()) { photoP = (photoP || Promise.resolve()).then(() => realPhoto(canvas, renderer)).catch(e => console.warn('[avatar photo]', e)); return; }
    if (!act?.sp || !act.hb || !renderer?.getContext) return;
    const { w, sp, hb } = act, parent = w.parent;
    if (Object.getOwnPropertyDescriptor(w, 'visible')?.get) { delete w.visible; w.visible = true; } // 셰이더를 기다리며 가려 둔 몸(src/zero-hitch.js)이 빈 사진으로 남지 않게
    const { width, height } = canvas, ctx = canvas.getContext('2d');
    if (!parent || !ctx) return;
    if (portrait && portraitProfile === prof && portrait.width === width && portrait.height === height) {
      ctx.putImageData(portrait, 0, 0);
      canvas.hidden = false;
      return;
    }
    const scene = new THREE.Scene(), key = new THREE.DirectionalLight(0xfff4ea, 1.75);
    const target = new THREE.WebGLRenderTarget(width, height, { colorSpace: THREE.SRGBColorSpace });
    const previous = renderer.getRenderTarget(), clear = renderer.autoClear;
    try {
      scene.background = new THREE.Color(0xbad0df);
      scene.add(w, key, new THREE.HemisphereLight(0xfffaff, 0xe4d9d1, 1.85));
      scene.updateMatrixWorld(true);
      const matrix = hb.matrixWorld, eyes = midOf(sp).applyMatrix4(matrix);
      const forward = sp.f.clone().transformDirection(matrix), up = sp.u.clone().transformDirection(matrix);
      const unit = sp.l.clone().applyMatrix4(matrix).distanceTo(sp.r.clone().applyMatrix4(matrix));
      const half = unit * 3.2, side = half * width / height;
      const cam = new THREE.OrthographicCamera(-side, side, half, -half, .01, 5);
      const centre = eyes.addScaledVector(up, -unit * .68);
      cam.up.copy(up);
      cam.position.copy(centre).addScaledVector(forward, 2);
      cam.lookAt(centre);
      key.position.copy(forward).addScaledVector(up, .65).addScaledVector(sp.rt.clone().transformDirection(matrix), -.5);
      renderer.setRenderTarget(target);
      renderer.autoClear = true;
      if (early && ordered !== prof) { ordered = prof; renderer.compile(scene, cam); return; }
      renderer.render(scene, cam);
      const pixels = new Uint8Array(width * height * 4), photo = ctx.createImageData(width, height);
      const mine = prof;
      whenRead([readTarget(renderer, target, width, height, pixels)], () => {
        const stride = width * 4;
        for (let y = 0; y < height; y++)
          photo.data.set(pixels.subarray(y * stride, (y + 1) * stride), (height - y - 1) * stride);
        ctx.putImageData(photo, 0, 0);
        portraitProfile = mine;
        portrait = photo;
        canvas.hidden = false;
      });
    } finally {
      parent.add(w);
      w.updateWorldMatrix(true, true);
      renderer.setRenderTarget(previous);
      renderer.autoClear = clear;
      target.dispose();
    }
  }
  if (D) ensureUI();
  return {
    get status() { return status; }, get ready() { return status === 'ready'; }, get wardrobeOpen() { return wOpen; },
    get wornGeneration() { return worn === lGen ? worn : 0; },
    get portraitImage() { return portraitProfile === prof ? portrait : null; },
    get profile() { return prof ? structuredClone(prof) : null; },
    get presets() { return [...presets.values()].map(p => ({ id: p.id, body: p.body, label: lbl(p) })); },
    get parts() { return order.map(id => { const p = parts.get(id); return { id, body: p.body, slot: p.slot, label: lbl(p) }; }); },
    get clip() { return player?.body ? pClip : act?.cl || null; },
    setShadowCast(v) { shCast = !!v; player?.shadow(shCast); for (const x of act?.pc || []) x.m.castShadow = shCast; },
    ensureReady, apply, makeDouble, drawIdPhoto, toggleWardrobe, wave: () => { waveT = 1.6; }, encode, tok, onlineToken, untok, update, get realistic() { return newPeople(); }, gesture: name => player?.body?.acts.start(name), set motion(v) { motion.force = v; }, critiqueMotion: () => motion.critique(act), critiqueFace: () => act?.fm?.userData.face?.gap() ?? null, blinkNow() { bl.p = -1; bl.t = 0; bl.n = 1; }, get fidgets() { return motion.fidgets; }, sit: height => motion.sit(height),
    dispose() {
      if (D) closeW(true);
      keepPeople(); player?.dispose(); dispInst(act); act = null;
      for (const ins of live) dispInst(ins); live.clear();
      for (const l of hairC.values()) for (const it of l) it.geo.dispose(); hairC.clear();
      for (const m of paintC.values()) m.dispose(); paintC.clear();
      panelEl?.remove(); topBtn?.remove();
    },
  };
}
