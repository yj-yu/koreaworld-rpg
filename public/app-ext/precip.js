// 내리는 비와 눈 (weather.js가 처음 비나 눈이 올 때만 불러옴)
// 방울과 눈송이 자리는 정점 셰이더가 씨앗에서 셈한다. 세계에 고정된 상자를 카메라 둘레로 되풀이해, 달리면 빗속을 지나간다.
//   JS가 프레임마다 하는 일은 유니폼 몇 개뿐. 그리기 호출: 비 1, 튀는 물 1, 눈 1. 맑으면 만들지도 그리지도 않음.
// 층(position.z): 0 가까운 8 m 상자, 1 24 m, 2 72 m(한 장에 여러 줄기), 3 144 m(먼 장막).
//   상자 크기가 모두 144의 약수라 카메라 자리를 144로 나눈 나머지 하나로 네 층이 세계에 고정되고, 서울에서 300 km 떨어져도 떨리지 않는다.
// 개수, 굵기, 불투명도는 사진처럼 보이게 맞춘 추정값이다. 진짜 1/60초 사진의 빗줄기는 이보다 훨씬 옅고 훨씬 많다.
export const PERIOD = 144, WRAP = 2304; /* WRAP: 떨어진 거리를 되감는 주기. 방울마다 다른 빠르기 k(1/16 단위)를 곱해도 모든 상자로 나누어떨어짐 */
export const BOXES = [[8, 8], [24, 12], [72, 36], [144, 72]]; /* [가로, 세로] m */
export const COUNT = { rain: 12000, snow: 16000, splash: 640 }, PHONE = .5, LOW_PHONE = .3;
export const RAIN_FALL = 7.2, SNOW_FALL = 1.2, EXPOSURE = 1 / 60, SNOW_EXP = 1 / 220; /* m/s 가운데 값: 방울은 k배(.75~1.25)라 비 5.4~9, 눈 0.9~1.5. 셔터 비 1/60초, 눈 1/220초(송이가 점으로 보이는 빠르기) */
const SPLASH_BOX = 16, SPLASH_T = .36, LAMPS = 8, MAX_SMEAR = 2.2;
export const wrap = (v, m) => ((v % m) + m) % m;
// 셰이더 자리 셈의 JS 쌍둥이(시험용): 카메라에서 본 방울 자리(한 축)
export const dropAt = (seed, off, drift, k, box) => wrap(seed * box + drift * k - off, box) - box / 2;

const HEAD = `attribute vec4 aSeed;
uniform vec3 uOff;
uniform vec3 uDrift;
uniform vec3 uVel;
uniform vec3 uEye;
uniform float uPx;
uniform float uTime;
uniform float uCover;
uniform float uAmt;
uniform float uGlow;
uniform float uCity;
uniform float uUnder;
uniform float uDense;
uniform float uWhite;
uniform float uRadius;
uniform vec3 uBeamOrigin,uBeamDir;
uniform vec4 uLamp[${LAMPS}];
varying vec4 vUv;
varying vec4 vInfo;
varying vec3 vLight;
varying float vShade;
// 가로등 등기구 가까이, 그 아래쪽을 지나는 방울만 밝다
vec3 lampLight(vec3 p) {
  float sum = 0.;
  if (uGlow > .01) for (int i = 0; i < ${LAMPS}; i++) {
    vec3 d = uLamp[i].xyz - p;
    sum += uLamp[i].w * smoothstep(-1.5, 1.5, d.y) / (1. + dot(d, d) * .06);
  }
  return vec3(1., .82, .6) * (sum * 3. + uCity) * uGlow;
}
void main() {
  float layer = position.z;
  vec3 box = vec3(8.);
  if (layer > .5) box = vec3(24., 12., 24.);
  if (layer > 1.5) box = vec3(72., 36., 72.);
  if (layer > 2.5) box = vec3(144., 72., 144.);
  float card = step(1.5, layer);
  float rnd = fract(aSeed.w * 57.31);
  float k = (12. + floor(aSeed.w * 8.99)) / 16.;
  vec3 p = mod(aSeed.xyz * box + uDrift * vec3(1., k, 1.) - uOff, box) - box * .5;
  p.y += box.y * .2;
  // 잔바람: 방울마다 방향이 조금씩 다르다
  vec3 v = vec3(uVel.x, uVel.y * k, uVel.z) - uEye + vec3(aSeed.z - .5, 0., rnd - .5) * uVel.y * .11;
  float speed = max(length(v), .001);
  vec3 dir = v / speed;
  float edge = length(p.xz) / (box.x * .5);
  float fade = 1. - smoothstep(.72, 1., edge);
  // 올려다보는 송이는 그늘진 아랫면이라 하늘보다 어둡다
  vShade = 1. - uUnder * smoothstep(.05, .5, p.y / max(length(p), .1));
`;
const FOOT = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
const RAIN_V = HEAD + `
  float len = mix(min(speed * ${EXPOSURE.toFixed(5)}, ${MAX_SMEAR.toFixed(1)}), box.y * mix(.12, .2, rnd), card);
  vec3 a = (viewMatrix * vec4(p, 0.)).xyz;
  vec3 t = (viewMatrix * vec4(dir * len, 0.)).xyz;
  vec3 mid = a - t * .5;
  float z = max(-mid.z, .05);
  vec3 side = cross(t, mid);
  float across = length(side);
  // 줄기를 끝에서 들여다보면 점이 된다: 넓은 장은 지운다
  float sine = across / max(length(t) * length(mid), .0001);
  side /= max(across, .0001);
  float real = mix(.0007, .0016, rnd) * (k + .1);
  float w = max(real + .0011 * max(0., 1.2 - z), .62 * uPx * z);
  float thin = min(1., real / w);
  float cards = box.y * mix(.07, .11, rnd);
  w = mix(w, cards, card);
  vec3 c = a - t * position.y + side * w * position.x;
  // Fix streak spacing in metres. Quantising columns as the camera moves
  // made a whole sheet slide sideways each time it gained a column.
  float trail = clamp(speed * ${EXPOSURE.toFixed(5)}, .085, .54);
  // A streak covers ~4% of the tile height at half intensity.
  vec2 sheetUV = vec2(position.x * cards * .21, (position.y - .5) * len * (.040 / trail)) + aSeed.xy;
  float far = length(p);
  float near = smoothstep(.35, .8, z);
  float alpha = mix(near * mix(.26, .6, rnd) * pow(thin, .55), smoothstep(box.x * .13, box.x * .24, far) * smoothstep(.25, .6, sine) * mix(.54, .36, step(2.5, layer)) * uDense, card);
  // 빠르게 달리면 같은 물이 더 긴 줄기로 퍼져 옅어진다
  alpha *= inversesqrt(max(1., speed * ${EXPOSURE.toFixed(5)} / .16));
  alpha *= fade * uAmt * mix(1., smoothstep(9., 16., far), uCover);
  vUv = vec4(position.xy, sheetUV);
  vInfo = vec4(card, alpha, len / (cards * 2.) , 0.);
  // Sample light at each corner of a large sheet, in camera-relative
  // world coordinates. A single bright centre would illuminate every drop.
  vec3 lightPos = mix(p, c * mat3(viewMatrix), card);
  vLight = lampLight(lightPos) * uWhite * mix(1., .58, card);
  gl_Position = projectionMatrix * vec4(c, 1.);
  if (max(a.z, a.z - t.z) > -.2 || alpha < .004) gl_Position = vec4(0., 0., 2., 1.);
}`;
const COLOR = `uniform vec3 uSky;
uniform sampler2D uSheet;
varying float vShade;
uniform float uBright;
varying vec4 vUv;
varying vec4 vInfo;
varying vec3 vLight;
float hash(float n) { return fract(sin(n) * 43758.547); }
`;
const RAIN_F = COLOR + `void main() {
  float x = vUv.x;
  float y = vUv.y;
  float a = (1. - x * x) * smoothstep(0., .22, y) * (1. - smoothstep(.55, 1., y));
  if (vInfo.x > .5) {
    // Many streaks on one sheet: one read of the prepared picture
    float rim = (1. - x * x) * smoothstep(0., .25, y) * (1. - smoothstep(.75, 1., y));
    a = rim * texture2D(uSheet, vUv.zw).g;
  }
  gl_FragColor = vec4(uSky * uBright * vShade + vLight, min(1., a * vInfo.y));` + FOOT;

const SNOW_V = HEAD + `
  float ph = aSeed.w * 311.;
  // 흔들림 빠르기는 1/8 단위: uTime을 16 pi에서 되감아도 이어진다
  float w1 = (6. + floor(rnd * 9.)) / 8.;
  p.x += sin(uTime * w1 + ph) * .16;
  p.z += cos(uTime * (w1 + .125) + ph * 1.7) * .16;
  vec3 a = (viewMatrix * vec4(p, 0.)).xyz;
  vec3 t = (viewMatrix * vec4(dir * min(speed * ${SNOW_EXP.toFixed(5)}, ${MAX_SMEAR.toFixed(1)}) * (1. - card), 0.)).xyz;
  vec3 mid = a - t * .5;
  float z = max(-mid.z, .05);
  // 크고 작은 송이: 작은 것이 대부분, 뭉친 큰 송이는 드묾
  float real = uRadius * mix(.0028, .0115, rnd * rnd * rnd) * (.7 + .4 * k);
  // 초점 밖(코앞)은 크고 흐리게
  float blur = .0042 * max(0., 1.7 - z);
  float r = max(real + blur, .72 * uPx * z);
  float thin = min(1., real / r);
  float cards = box.y * mix(.07, .12, rnd);
  r = mix(r, cards, card);
  vec3 view = normalize(mid);
  vec3 along = t - view * dot(t, view);
  float al = length(along);
  along = al > .0005 ? along / al : normalize(cross(view, vec3(1., 0., 0.)));
  vec3 side = cross(along, view);
  float h = al * .5 / r;
  float yy = position.y * 2. - 1.;
  vec3 c = mid + side * r * position.x + along * r * yy * (1. + h);
  float far = length(p);
  // Use a fixed four-metre repeat. Rounding a projected size to whole rows
  // rearranged all the flakes on a sheet whenever the camera moved.
  float grain = cards * 8.;
  float alpha = mix(smoothstep(.25, .6, z) * pow(thin, .95) * 1.25 / (1. + h * .55), smoothstep(box.x * .14, box.x * .26, far) * mix(.66, .5, step(2.5, layer)) * uDense, card);
  alpha = min(alpha, .95) * fade * uAmt * mix(1., smoothstep(9., 16., far), uCover);
  float turn = aSeed.w * 91.7 + rnd * 13.;
  vUv = vec4(position.x, yy * (1. + h), 0., turn);
  // A sheet of flakes: turn and shift the picture for every sheet
  if (card > .5) vUv.zw = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * vUv.xy * grain / 32. + aSeed.xy;
  vInfo = vec4(card, alpha, h, mix(.75, .1, max(smoothstep(.0, .004, blur), smoothstep(.4, 2.5, h))));
  // The corners of a large sheet do not all pass under the same lamp.
  vec3 samplePos = mix(p, (vec4(c, 0.) * viewMatrix).xyz, card);
  vLight = lampLight(samplePos) * uWhite;
  if(uGlow>.02 && card<.5 && uBeamDir.y>0.){
    vec3 beam=samplePos-uBeamOrigin;
    float reach=dot(beam.xz,uBeamDir.xz);
    if(reach>0. && reach<29.){
      float sideD=abs(dot(beam.xz,vec2(uBeamDir.z,-uBeamDir.x)));
      float d=length(vec2(sideD-.69,2.2*(beam.y+.027*reach)));
      float beamK=(1.-smoothstep(.21+.045*reach,.38+.19*reach,d))*(1.-smoothstep(8.,29.,reach));
      vLight+=vec3(.91,.96,1.)*(2.1*beamK*uGlow);
    }
  }
  gl_Position = projectionMatrix * vec4(c, 1.);
  if (z < .2 || alpha < .004) gl_Position = vec4(0., 0., 2., 1.);
}`;
const SNOW_F = COLOR + `void main() {
  float a = 0.;
  if (vInfo.x > .5) {
    a = texture2D(uSheet, vUv.zw).r * (1. - smoothstep(.6, 1., length(vUv.xy)));
  } else {
    // 둥근 점이 아니라 뭉친 송이: 가장자리를 씨앗마다 다르게 우그린다
    float y = max(abs(vUv.y) - vInfo.z, 0.) * sign(vUv.y);
    float d = length(vec2(vUv.x, y));
    d += .20 * vInfo.w * 1.33 * sin(vUv.x * 4.6 + vUv.w) * sin(y * 5.3 + vUv.w * 2.3);
    a = 1. - smoothstep(vInfo.w * .6, 1., d);
  }
  gl_FragColor = vec4(uSky * uBright * vShade + vLight, min(1., a * vInfo.y));` + FOOT;

// 튀는 물: 한 점이 SPLASH_T초마다 옆으로 조금 옮겨 다시 튄다. aCell = (땅 높이, 그 높이를 잰 상자 칸 x, z).
//   카메라가 움직여 칸이 바뀌면 새 높이를 잴 때까지 그리지 않는다(허공에 뜨지 않게).
const SPLASH_V = `attribute vec4 aSeed;
attribute vec3 aCell;
uniform vec3 uCam;
uniform vec3 uBase;
uniform float uPx;
uniform float uTime;
uniform float uAmt;
uniform float uGlow;
uniform float uCity;
uniform vec4 uLamp[${LAMPS}];
varying vec4 vUv;
varying vec4 vInfo;
varying vec3 vLight;
varying float vShade;
float hash(float n) { return fract(sin(n) * 43758.547); }
void main() {
  vShade = 1.;
  float b = ${SPLASH_BOX.toFixed(1)};
  vec2 s = aSeed.xy * b - uCam.xz;
  vec2 turn = -floor(s / b + .5);
  vec2 cell = uBase.xz + turn;
  float at = uTime + aSeed.z;
  float n = floor(at);
  float t = (at - n) * 2.6;
  float h = hash(n * 1.37 + aSeed.w * 71.);
  vec3 p = vec3(s.x + turn.x * b, aCell.x - uCam.y, s.y + turn.y * b);
  p.x += (h - .5) * .24;
  p.z += (fract(h * 17.) - .5) * .24;
  float size = mix(.016, .042, h * h);
  float far = length(p);
  size = max(size, uPx * far * 1.6);
  vec3 q = (viewMatrix * vec4(p, 0.)).xyz;
  vec3 up = (viewMatrix * vec4(0., 1., 0., 0.)).xyz;
  vec3 side = normalize(cross(up, q));
  q += side * size * 1.5 * position.x + up * size * 2. * position.y;
  float alpha = uAmt * (1. - smoothstep(4.5, 7.8, far)) * smoothstep(.5, 1.1, far) * .6;
  vUv = vec4(position.x, position.y, t, aSeed.w * 40. + n);
  vInfo = vec4(0., alpha, 0., 0.);
  float sum = 0.;
  for (int i = 0; i < ${LAMPS}; i++) {
    vec3 d = uLamp[i].xyz - p;
    sum += uLamp[i].w / (1. + dot(d, d) * .05);
  }
  vLight = vec3(1., .82, .6) * (sum * 3. + uCity) * uGlow;
  gl_Position = projectionMatrix * vec4(q, 1.);
  if (t > 1. || q.z > -.2 || distance(cell, aCell.yz) > .1) gl_Position = vec4(0., 0., 2., 1.);
}`;
const SPLASH_F = COLOR + `void main() {
  // 퍼지며 오르는 작은 왕관과 포물선으로 튀는 물방울 다섯
  float t = vUv.z;
  float a = 0.;
  for (int i = 0; i < 5; i++) {
    float h = hash(float(i) * 5.3 + vUv.w);
    float g = hash(float(i) * 9.7 + vUv.w * 1.9);
    float dx = (h - .5) * 1.7;
    float top = .25 + .7 * g;
    vec2 d = vUv.xy - vec2(dx * (.35 + t), top * 4. * t * (1. - t) * .95);
    d.x *= .75;
    a += max(0., 1. - length(d) * mix(8., 15., h));
  }
  float r = .18 + .5 * t;
  float wall = .3 * (1. - t);
  a += .55 * (1. - t) * smoothstep(r, r * .8, abs(vUv.x)) * smoothstep(wall, 0., vUv.y) * (.35 + .65 * smoothstep(r * .4, r, abs(vUv.x)));
  gl_FragColor = vec4(uSky * uBright * vShade + vLight, min(1., a * vInfo.y));` + FOOT;

// 네모 n개: 정점 넷이 씨앗을 함께 씀. pick(i)는 층
function quads(THREE, n, pick, rnd) {
  const pos = new Float32Array(n * 12), seed = new Float32Array(n * 16), ix = new Uint32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const s = [rnd(), rnd(), rnd(), rnd()], z = pick(i);
    for (let j = 0; j < 4; j++) { const v = i * 4 + j; pos[v * 3] = j & 1 ? 1 : -1; pos[v * 3 + 1] = j >> 1; pos[v * 3 + 2] = z; seed.set(s, v * 4); }
    ix.set([0, 1, 2, 2, 1, 3].map(k => k + i * 4), i * 6);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4)); g.setIndex(new THREE.BufferAttribute(ix, 1));
  return g;
}
// 먼 비와 눈은 한 장에 여러 줄기나 송이를 담은 넓은 장으로 그린다. 장이 화면을 여러 번 덮으므로 무늬를 미리 그려 두고 픽셀마다 한 번만 읽는다.
//   빨강은 눈송이(네 변이 이어짐), 초록은 빗줄기(네 변을 넘어가는 짧은 궤적)
const SHEET = 256;
export function sheetPixels(rnd) {
  const n = SHEET, snow = new Float32Array(n * n), data = new Uint8Array(n * n * 4), wall = x => Math.min(1, Math.max(0, x)), ease = x => (x = wall(x)) * x * (3 - 2 * x);
  for (const [flakes, cell] of [[320, 16], [100, 28]]) for (let i = 0; i < flakes; i++) {
    const cx = rnd() * n, cy = rnd() * n, r = cell / (4.6 + 4.4 * rnd()), a = .35 + .65 * rnd(), k = Math.ceil(r);
    for (let y = -k; y <= k; y++) for (let x = -k; x <= k; x++) {
      const px = Math.floor(cx) + x, py = Math.floor(cy) + y, d = Math.hypot(px + .5 - cx, py + .5 - cy);
      if (d < r) snow[(py & n - 1) * n + (px & n - 1)] += a * (1 - d / r);
    }
  }
  for (let i = 0; i < snow.length; i++) {
    data[i * 4] = 255 * wall(snow[i]);
    data[i * 4 + 3] = 255;
  }
  // Transparent air between drops. Wrap footprints at all four edges for
  // mipmaps. One seed per stroke keeps the shared snow/splash stream in step.
  for (let i = 0; i < 352; i++) {
    const seed = rnd() * 0x100000000 >>> 0;
    const cx = (seed & 1023) * n / 1024, cy = (seed >>> 10 & 1023) * n / 1024;
    const len = 9 + (seed >>> 20 & 15) * .85, tilt = (seed >>> 24 & 15) * .08 - .6;
    const gain = (seed >>> 28) / 15, width = 1.1 + .66 * gain;
    for (let y = Math.floor(cy); y < cy + len; y++) {
      const t = (y + .5 - cy) / len;
      const x0 = cx + tilt * t;
      const alpha = (.35 + .65 * gain) * ease(t / .18) * ease((1 - t) / .42);
      for (let x = Math.floor(x0) - 2; x <= Math.floor(x0) + 2; x++) {
        const at = ((y & n - 1) * n + (x & n - 1)) * 4 + 1;
        const amount = alpha * ease(1 - Math.abs(x + .5 - x0) / width);
        data[at] = Math.min(255, data[at] + 255 * amount);
      }
    }
  }
  return data;
}
// 스물넷마다 가까운 층 6, 가운데 17, 넓은 장 1(다섯에 하나는 먼 장막): 앞에서부터 잘라도(약한 비) 층 비율이 그대로
export const layerOf = i => i % 24 === 23 ? ((i / 24 | 0) % 5 === 4 ? 3 : 2) : i % 4 === 1 ? 0 : 1;

export function flakeType(temp=-3){
  if(!Number.isFinite(temp))temp=-3;
  const powder=Math.min(1,Math.max(0,(-temp-3)/6));
  const sleet=Math.min(1,Math.max(0,(temp+.7)/2.3));
  return {fall:SNOW_FALL*(1-.3*powder+1.55*sleet),
    radius:1+.34*Math.max(0,1-Math.abs(temp+1)/2)-.27*powder-.36*sleet,
    drift:.45+.14*powder-.24*sleet};
}
export function createPrecip({ THREE, scene, root }) {
  let seed = 7; const rnd = () => { seed = Math.imul(seed ^ (seed >>> 15), 0x2c1b3c6d) + 0x9e3779b9 | 0; let t = Math.imul(seed ^ (seed >>> 12), 0x297a2d39); return ((t ^ (t >>> 15)) >>> 0) / 4294967296; };
  const V = () => new THREE.Vector3(), sky = { get value() { return scene.fog?.color || white; } }, white = new THREE.Color(.6, .62, .65);
  const lamp = new Float32Array(LAMPS * 4), shared = { uBeamOrigin:{value:V()},uBeamDir:{value:V()},uRadius: {value:1}, uOff: { value: V() }, uEye: { value: V() }, uPx: { value: .002 }, uCover: { value: 0 }, uGlow: { value: 0 }, uCity: { value: 0 }, uLamp: { value: lamp }, uSky: sky, uSheet: { value: null } };
  const sets = {}, cur = V(), last = V(), eye = V(), size = new THREE.Vector2();
  let seen = false, under = 0, underT = 0, lampT = 0, lamps = [], indoor = false, time = 0, cursor = 0;
  const G = () => globalThis.__game;
  // 보는 카메라에 맞춘 값은 그리기 직전에: 한 프레임 늦은 자리로 떨리지 않게
  const aim = (renderer, _s, camera) => {
    const p = cur.setFromMatrixPosition(camera.matrixWorld), rt = renderer.getRenderTarget?.();
    shared.uOff.value.set(wrap(p.x, PERIOD), wrap(p.y, PERIOD), wrap(p.z, PERIOD));
    shared.uPx.value = 2 / (camera.projectionMatrix.elements[5] * Math.max(1, rt?.height || renderer.getDrawingBufferSize(size).y));
    const f = sets.splash?.mesh; if (f) { const b = SPLASH_BOX, bx = Math.floor(p.x / b), bz = Math.floor(p.z / b), u = f.material.uniforms; u.uBase.value.set(bx, 0, bz); u.uCam.value.set(p.x - bx * b, p.y, p.z - bz * b); }
  };
  const sheet = () => {
    const t = new THREE.DataTexture(sheetPixels(rnd), SHEET, SHEET);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
    return t;
  };
  const make = (key, geo, vertexShader, fragmentShader, extra) => {
    shared.uSheet.value ||= sheet();
    const uniforms = { ...shared, uAmt: { value: 0 }, uTime: { value: 0 }, uBright: { value: 1 }, ...extra };
    const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    mesh.name = 'precip-' + key; mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.onBeforeRender = aim; mesh.visible = false;
    mesh.matrixAutoUpdate = false; root.add(mesh); // 장면에 붙이면 zero-hitch가 셰이더를 뒤에서 컴파일하고 끝나면 보여 줌
    return (sets[key] = { mesh, u: uniforms, n: 0 });
  };
  const ensure = key => sets[key] || (key === 'splash' ? splash() : make(key, quads(THREE, COUNT[key], layerOf, rnd), key === 'rain' ? RAIN_V : SNOW_V, key === 'rain' ? RAIN_F : SNOW_F, { uDrift: { value: V() }, uVel: { value: V() }, uUnder: { value: key === 'snow' ? .3 : .1 }, uDense: { value: 1 }, uWhite: { value: key === 'snow' ? 2.4 : 1 } }));
  function splash() {
    const g = quads(THREE, COUNT.splash, () => 0, rnd), cell = new THREE.BufferAttribute(new Float32Array(COUNT.splash * 12).fill(NaN), 3).setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < cell.array.length; i++) cell.array[i] = -1e6;
    g.setAttribute('aCell', cell);
    return make('splash', g, SPLASH_V, SPLASH_F, { uCam: { value: V() }, uBase: { value: V() } });
  }
  // 머리 위가 막혔는지: 2 실내(궁궐 안, 지하철), 1 건물 처마나 필로티, 고가와 다리 밑, 터널
  function overhead(p) {
    const g = G(), c = g?.streamer?.collider; if (g?.st?.hallEye || g?.st?.metro || g?.st?.airView?.roof && g.st.airView.inside) return 2;
    if (!c) return 0;
    if (c.onTunnelFloor && [0, 2, 4].some(d => c.onTunnelFloor(p.x, p.z, p.y - d))) return 1; // 노면 2 m 안만 참이라 카메라 높이만큼 내려 봄
    return c.roofAt?.(p.x, p.z, Infinity) > p.y + .5 || c.roadCeilAt?.(p.x, p.z, p.y - .5, p.y + 60) < Infinity || g.streamer.deckHeightAt?.(p.x, p.z, Infinity) > p.y + 2 ? 1 : 0;
  }
  // 튀는 물 자리의 땅 높이를 프레임마다 몇 개씩 잰다. 지붕, 다리 밑이면 건너뜀(칸을 틀린 값으로 둠)
  function ground(p, budget) {
    const g = G(), at = g?.surfaceAt, c = g?.streamer?.collider, S = sets.splash; if (!at) return;
    const geo = S.mesh.geometry, cell = geo.attributes.aCell, sd = geo.attributes.aSeed.array, b = SPLASH_BOX;
    let first = cell.array.length, end = 0;
    for (let tried = 0; tried < 160 && budget > 0; tried++) {
      const i = cursor = (cursor + 1) % Math.max(1, S.n), sx = sd[i * 16], sz = sd[i * 16 + 1], ix = Math.round(p.x / b - sx), iz = Math.round(p.z / b - sz), o = i * 12;
      if (cell.array[o + 1] === ix && cell.array[o + 2] === iz && tried > 2) continue; // 그대로인 칸은 프레임마다 셋만 다시 잰다(늦게 받은 길)
      const x = (ix + sx) * b, z = (iz + sz) * b; budget--;
      const y = at(x, z, p.y - .3), dry = !(y < p.y) || g.streamer?.terrainHeightAt?.(x, z) > y + 2.5 /* 터널 안 */ || c?.roofAt?.(x, z, Infinity) > y + .4 || c?.roadCeilAt?.(x, z, y + .2, y + 60) < Infinity;
      // Keep sampling late roads and roofs. All four vertices share one Float32 cell.
      const height = dry ? -1e6 : Math.fround(y);
      if (cell.array[o] === height && cell.array[o + 1] === ix && cell.array[o + 2] === iz) continue;
      for (let j = o; j < o + 12; j += 3) {
        cell.array[j] = height;
        cell.array[j + 1] = ix;
        cell.array[j + 2] = iz;
      }
      first = Math.min(first, o);
      end = Math.max(end, o + 12);
    }
    if (end) {
      // Indoor frames can advance without a draw. Keep one span until three consumes it.
      const pending = cell.updateRanges[0];
      if (pending) {
        end = Math.max(end, pending.start + pending.count);
        pending.start = Math.min(first, pending.start);
        pending.count = end - pending.start;
      } else cell.addUpdateRange(first, end - first);
      cell.needsUpdate = true;
    }
  }
  function light(p) {
    const s = G()?.streetlights, glow = shared.uGlow.value = Math.min(1, s?.glow || 0);
    if (glow > .01 && lampT <= 0) {
      lampT = .5; const near = []; const e = G().camera?.matrixWorld.elements, fx = e ? p.x - e[8] * 14 : p.x, fz = e ? p.z - e[10] * 14 : p.z;
      for (const l of [s.lamps, ...(s.lowLamps || [])]) for (const a of l || []) { const x = a.tee ? a.x : a.hx, z = a.tee ? a.z : a.hz, d = Math.hypot(x - fx, z - fz); if (d < 70) near.push([d, x, a.y + (a.h ?? 8.6), z, (a.dim || 1) * Math.min(1, (70 - d) / 15)]); }
      lamps = near.sort((a, b) => a[0] - b[0]).slice(0, LAMPS);
    }
    // 도시 불빛에 물든 밤공기(추정): 가로등이 많은 거리일수록 밝고, 등이 없는 시골은 어둡다
    shared.uCity.value += (.02 + .2 * Math.min(1, lamps.length / 6) - shared.uCity.value) * .1;
    lamp.fill(0); if (glow > .01) lamps.forEach(([, x, y, z, w], i) => { lamp[i * 4] = x - p.x; lamp[i * 4 + 1] = y - p.y; lamp[i * 4 + 2] = z - p.z; lamp[i * 4 + 3] = w; });
  }
  // rain, snow: { k: 세기 0~1(방울 수), amt: 켜짐 0~1(서서히) }. wind: 바람 벡터 m/s
  function update(dt, focus, rain, snow, wind) {
    const on = { rain: rain.amt > .02, snow: snow.amt > .02 };
    for (const key of ['rain', 'snow']) { if (on[key]) ensure(key); else if (sets[key]) sets[key].mesh.visible = false; }
    if (!on.rain && sets.splash) sets.splash.mesh.visible = false;
    if (!on.rain && !on.snow) { seen = false; return; }
    const g = G(), p = g?.camera?.position || focus, low = g?.env?.quality === 'low';
    // Keep the same interleaved layers and drift when the preset changes mid-storm.
    const coarse = globalThis.matchMedia?.('(pointer: coarse)')?.matches;
    const few = low && (g?.mobile?.enabled ?? coarse) ? LOW_PHONE : low || coarse ? PHONE : 1;
    // 보는 이의 속도: 순간이동이나 시점 바꿈(400 m/s 넘게 튐)은 0
    if (seen && dt > 1e-4) { cur.copy(p).sub(last).multiplyScalar(1 / dt); if (cur.length() > 400) cur.set(0, 0, 0); eye.lerp(cur, Math.min(1, dt * 12)); } else if (!seen) eye.set(0, 0, 0);
    last.copy(p); seen = true; shared.uEye.value.copy(eye);
    time += dt; lampT -= dt;
    if ((underT -= dt) <= 0) { underT = .3; const o = overhead(p); indoor = o === 2; under = o ? 1 : 0; }
    const cov = shared.uCover; cov.value += (under - cov.value) * Math.min(1, dt * 4); if (Math.abs(under - cov.value) < .01) cov.value = under;
    light(p);
    const night = shared.uGlow.value;
    const car=g?.st?.car,dir=shared.uBeamDir.value;
    dir.set(0,0,0);
    if(on.snow&&night>.02&&g?.st?.mode==='drive'&&car?.pos&&Number.isFinite(car.yaw)&&!g.fleet?.isAircraft&&!g.fleet?.isBoat){
      dir.set(-Math.sin(car.yaw),1,-Math.cos(car.yaw));
      const reach=(g.fleet?.currentSpec?.length||4.5)*.46;
      shared.uBeamOrigin.value.copy(car.pos).sub(p);
      const b=shared.uBeamOrigin.value;
      b.x+=dir.x*reach;b.z+=dir.z*reach;b.y+=.68;
    }
    const run = (key, { k, amt }, fall, blow, bright) => {
      const S = sets[key], d = S.u.uDrift.value, v = S.u.uVel.value.set(wind.x * blow, -fall, wind.z * blow);
      d.set(wrap(d.x + v.x * dt, WRAP), wrap(d.y + v.y * dt, WRAP), wrap(d.z + v.z * dt, WRAP));
      S.u.uTime.value = time % (Math.PI * 16); S.u.uAmt.value = amt * (key === 'rain' ? .7 + .3 * k : 1); S.u.uBright.value = bright; S.u.uDense.value = .35 + .65 * k; /* 약한 비: 먼 장이 듬성한 뭉치로 보이지 않게 옅게 */
      S.n = Math.round(COUNT[key] * k * few); S.mesh.geometry.setDrawRange(0, S.n * 6); S.mesh.visible = !indoor;
    };
    if (on.rain) {
      run('rain', rain, RAIN_FALL, .72, 1.25);
      const S = ensure('splash'); S.n = Math.round(COUNT.splash * rain.k * few); S.mesh.geometry.setDrawRange(0, S.n * 6);
      S.u.uTime.value = (time / SPLASH_T) % 4096; S.u.uAmt.value = rain.amt; S.u.uBright.value = 1.1;
      ground(p, 10); S.mesh.visible = !indoor;
    }
    if (on.snow) {
      const type = flakeType(g?.weather?.liveData?.tempC);
      shared.uRadius.value=type.radius;
      run('snow',snow,type.fall,type.drift,1.5-.3*night);
    }
  }
  return { get on() { return seen; }, update, sets, uniforms: shared, dispose() { shared.uSheet.value?.dispose(); for (const { mesh } of Object.values(sets)) { root.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); } } };
}
