import { viewRuns } from '../lib/view-runs.js';
import {buildMapo, mapoPath, mapoLanes, ROAD_UV as ROAD} from './mapo-bridge.js';
// Han River water and bridges, built once at the start. Moved out of the Vite bundle (2026-12-23, JS total guard):
// src/main.js loads it by URL while the start screen loads and calls make(dependencies). Node tests and the WebGPU
// scene get the same buildHanRiverSystem from src/han-river-build.js. River data stays in src/hanriver.js (H reads it live).
import { bridgeParts, dongjakTowers, pierStations, mapoPiers, JET, ARCH_FOOT } from './han-parts.js';
// The rainbow fountain of Banpo: 380 swinging nozzles (30 degrees up, 15 down) on both edges of the bridge.
// ESTIMATE: 16 m/s at the nozzle and the dance patterns. About 9,100 triangles, one draw, only during a show.
function jets(THREE, pt, f0, f1, half, y0) {
  const p = [], o = [], u = [], ix = [], N = 190, M = 12;
  for (const sg of [-1, 1]) {
    const bs = p.length / 3, a = pt(0, 0, 0), b = pt(0, sg, 0), ox = b[0] - a[0], oz = b[2] - a[2];
    for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { p.push(...pt(f0 + (f1 - f0) * i / N, sg * half, y0(f0 + (f1 - f0) * i / N))); o.push(ox, oz); u.push(i, j / M); }
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const k = bs + i * (M + 1) + j; ix.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('aO', new THREE.Float32BufferAttribute(o, 2)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
  g.computeBoundingSphere(); g.boundingSphere.radius += 45; return g;
}
const jetMat = (THREE, waterY) => new THREE.ShaderMaterial({
  uniforms: { uT: { value: 0 }, uA: { value: .85 }, uN: { value: 0 }, uW: { value: waterY } },
  vertexShader: `uniform float uT;attribute vec2 aO;varying vec3 v;varying float vY;
float dance(float e,float i){float k=mod(floor(e/14.),4.),f=smoothstep(0.,2.,mod(e,14.)),a=sin(e*1.5),b=sin(e*1.3-i*.07),c=sin(e*1.7)*(mod(floor(i/10.),2.)*2.-1.),d=.9;
float s=k<.5?a:k<1.5?b:k<2.5?c:d,q=k<.5?d:k<1.5?a:k<2.5?b:c;return .13+.39*mix(q,s,f);}
void main(){float t=uv.y*2.75,g=dance(uT-t,uv.x),h=16.*(t-.05*t*t);vec3 p=position;p.xz+=aO*cos(g)*h;p.y+=sin(g)*16.*t-4.905*t*t;
v=vec3(uv.x,t,uT-t);vY=p.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader: `uniform float uA,uN,uW;varying vec3 v;varying float vY;
float h(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*19.7);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){
  // Work in nozzle spacings and seconds since launch. Filter before clipping the waterline.
  float t=v.y, z=vY-uW, e=mod(v.z,512.);
  vec2 px=max(fwidth(v.xy),vec2(.0001));
  if(z<0.)discard;
  float spread=smoothstep(.23,2.32,t);
  float plume=n(vec2(v.x*3.7,e*9.));
  float grains=n(vec2(v.x*26.,e*42.));
  grains=mix(grains,.5,smoothstep(.36,1.,max(px.x*26.,px.y*42.)));
  plume=mix(plume,.5,smoothstep(.36,1.,max(px.x*3.7,px.y*9.)));
  float foam=.52*plume+.48*grains;
  // The solid core thins into filaments. Integrate its coverage when a pixel spans a row of jets.
  // The tail shears into strands. Average its coverage again when the
  // camera can no longer separate adjacent nozzles.
  float breakup=spread*smoothstep(.18,.82,foam)*(1.-smoothstep(.12,.65,px.x));
  float shift=(plume-.5)*(.025+.26*spread)+(grains-.5)*.35*breakup;
  float f=abs(fract(v.x+shift)-.5);
  float w=.043+.095*spread*(.55+.72*foam);
  float blur=sqrt(w*w+.19*px.x*px.x);
  float core=exp(-f*f/(blur*blur))*w/blur;
  float mist=exp(-f*f/(.036+.13*spread));
  float far=smoothstep(.22,.84,px.x);
  core=mix(core,1.77*w,far);
  mist=mix(mist,.34+.33*spread,far);
  float jet=core*mix(.96,.39,spread)+mist*(.08+.39*spread)*smoothstep(.19,.76,foam);
  // A broken fringe of pale spray at the river. No extra particles or transparent pass.
  float impact=1.-smoothstep(.04,.62+1.5*plume,z);
  jet*=1.-.54*breakup;
  float spray=impact*(.16+.66*foam)*mix(.38+.62*smoothstep(.26,.67,plume),1.,far);
  float a=clamp(uA*(jet*(1.-.63*impact)+spray),0.,1.);
  float hue=v.x/190.*2.+v.z*.05;
  vec3 lamp=clamp(abs(fract(hue+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);
  vec3 white=vec3(.88,.94,1.);
  vec3 day=mix(vec3(.55,.63,.70),white,clamp(.25+foam*.54+core*.4+impact*.24,0.,1.));
  vec3 lit=mix(lamp,white,.23+.27*spread+.23*impact)*(1.38*exp(-t*.59)+.2+.16*impact);
  gl_FragColor=vec4(mix(day,lit,uN)*a,a*mix(1.,.64,uN));
}`,
  transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
});
// Roadway of the decks, drawn in metres like the streets on land. Until 2026-12 it was a picture of 120 pixels across the whole deck, 25 cm
// each, so every line was a blurred band up close. A road quad carries its kind and width (cm) in the colour, see paved(), and
// metres across and along in uv, see lanes().
// Kind 9 follows the B2 survey on Seogang Bridge.
// Kinds: 0 bare asphalt, 1 the usual deck, 2 Hangang, 3 Mapo, 4 Wonhyo, 5 bare slab, 6 to 8 a roadway of 2 to 4 lanes of its own (Gangdong Bridge). These follow the A2 lane centres of the road survey
// (about 3.25 m apart, a little less here so that the edge line stays off the kerb). Lane counts of the others are estimates: as many
// lanes of about 3.5 m as fit. The carriageway takes 5/6 of the width, as the kerbs of public/nature/han-bridge.js do. Dashes, line widths and paint colours are those of the streets (road.1.1.glsl).
const paved = (kind, w) => kind << 16 | Math.round(w * 100);
const lanes = (s0, s1, h) => [ROAD + h, s0, ROAD + h, s1, ROAD - h, s1, ROAD - h, s0];
const ROADWAY = `
if(vCast.z<-.5){
  float kind=vCast.z< -1.5 ? 0. : floor(vColor.r*255.+.5), wide=floor(vColor.g*255.+.5)*2.56+floor(vColor.b*255.+.5)*.01;
  vec2 px=max(vec2(.001),fwidth(vCast.xy));
  float x=abs(vCast.x), far=max(px.x,px.y);
  // First line beside the median, lane width, lanes per direction, kerb, paved median up to here
  float first=wide<25.9 ? .145 : .42, edge=wide*.41667, n, lane, inner=0.;
  float span=edge-.52-first;
  n=max(1.,floor(span/3.5+.5)); lane=span/n;
  if(kind>1.5){ first=2.8; lane=4.18; n=4.; edge=19.93; }
  if(kind>2.5){ first=3.5; lane=3.2; n=5.; edge=19.75; inner=3.12; }
  if(kind>3.5){ first=.7; lane=3.1; n=2.; edge=7.2; inner=.36; }
  // Gangdong: a slab between the roadways, then roadways of 2, 3 or 4 lanes measured from two metres before their yellow line
  if(kind>4.5){ edge=99.; inner=98.; first=99.; }
  if(kind>5.5){ first=2.; n=kind-4.; lane=(wide-4.)/n; inner=0.; }
  if(kind>8.5){
    // Seogang: keep the B2 501 and 503 spacing until the last
    // transition to the two 11 m carriageways, each with 10 m of lanes.
    float north=smoothstep(846.,886.,vCast.y), south=1.-smoothstep(-88.,-48.,vCast.y);
    first=1.035+.22*north+.57*south; n=3.;
    lane=mix(3.48,10./3.,north+south); edge=11.67+.08*north+.44*south; inner=.74+.36*south;
  }
  if(kind<.5)edge=99.;
  float near=1.-smoothstep(.03,.2,far), mid=1.-smoothstep(.4,2.2,far);
  float patchy=castNoise(vCast.xy*vec2(.33,.045)), worn=castNoise(vCast.xy*vec2(2.1,.7)), grain=castNoise(vCast.xy*19.);
  float grit=castHash(floor(vCast.xy*90.))*(1.-smoothstep(.006,.03,far))+.5*smoothstep(.006,.03,far);
  // Asphalt: patches, wheel tracks a little paler, stones up close.
  float at=(x-first)/lane, wheel=1.-smoothstep(.05,.2,abs(abs(fract(at)-.5)-.24));
  vec3 base=vec3(.0405,.0410,.0430)*(.92+.2*(patchy-.5)+mid*.12*(worn-.5)+near*.3*(grain-.5)+.5*(grit-.5));
  if(vCast.z< -1.5){
    // Surveyed cross sections. The stripes on the road are already meshes.
    // Joint spacing and wear are visual estimates. Fade grit before it aliases.
    base=vColor.rgb*(.96+.14*(patchy-.5)+.13*mid*(worn-.5)+.22*near*(grain-.5)+.42*(grit-.5));
    if(vCast.z< -4.5){
      // Line 4. Reuse the 1.435 m gauge of the running rails above.
      // Tie pitch and concrete colour are estimates. Integrate the
      // repeats into a flat tone before the gaps fall below one pixel.
      float track=abs(x-2.);
      float stripe=castLine(abs(fract(vCast.y*1.6)-.5)*.625,.12,px.y);
      float ties=mix(stripe,.384,smoothstep(.15,.47,px.y));
      float pad=castLine(abs(track-.7175),.16,px.x);
      float strip=castLine(track,1.27,px.x);
      base*=.82+strip*(.88*ties-.2)-.53*pad*(.45+.55*ties);
    }else if(vCast.z> -2.5){
      float slot=(x-${mapoLanes.first})/${mapoLanes.step};
      float tracks=slot>0. && slot<${mapoLanes.count}. ? 1.-smoothstep(.055,.22,abs(abs(fract(slot)-.5)-.24)) : 0.;
      base*=.83+.07*mid*tracks;
    }else if(vCast.z> -3.5){
      vec2 cell=abs(fract(vCast.xy/vec2(.5,1.))-.5)*vec2(.5,1.);
      float joint=max(castLine(.25-cell.x,.005,px.x),castLine(.5-cell.y,.005,px.y));
      base*=1.-.36*joint*mid-.28*(1.-smoothstep(.18,.44,x));
    }else{
      float shoulder=smoothstep(${mapoPath.half}-.18,${mapoPath.half},x);
      base*=.91+.12*mid*worn-.19*shoulder*mid;
      castRough=.83+.08*grain*near;
    }
  }else if(kind>.5){
    // Match the worn tracks of the approach, including the average at a distance.
    if(kind>8.5)base*=vec3(3.37,3.25,3.02)*(1.-.18*mix(.54,wheel,mid));
    else base*=1.+.06*wheel*mid;
    // Footway and the paved strip of a wide median: concrete slabs.
    float path=smoothstep(-.5*px.x,.5*px.x,x-edge);
    if(inner>0.)path+=1.-smoothstep(-.5*px.x,.5*px.x,x-inner);
    if(path>.001){
      vec2 cell=abs(fract(vCast.xy/vec2(.5,1.))-.5)*vec2(.5,1.);
      float joint=max(castLine(.25-cell.x,.004,px.x),castLine(.5-cell.y,.004,px.y));
      vec3 slab=vec3(.36,.365,.375)*(.93+.14*patchy+near*.1*(grain-.5)-.35*joint*mid);
      if(kind>8.5 && x>2.)slab*=vec3(.93,.345,.252);
      base=mix(base,slab,min(1.,path));
    }
    // Paint, worn a little. A line thinner than a pixel keeps its weight.
    float wear=.9-.16*worn*mid-.25*near*smoothstep(.62,.9,.6*grain+.4*worn);
    // On the north approach the dashed lines repeat every eight metres.
    // Their phases differ on the two one-way roads.
    float phase=kind>8.5 ? (vCast.x<0. ? 1. : -3.5) : 0.;
    float k=floor(at+.5), dash=abs(fract((vCast.y+phase)/8.)-.5)*8.;
    float cut=mix(1.-smoothstep(1.5-.5*px.y,1.5+.5*px.y,dash),.375,smoothstep(2.,6.,px.y));
    float white=castLine(abs(x-first-lane*n),.075,px.x);
    if(k>.5 && k<n-.5)white=max(white,cut*castLine(abs(at-k)*lane,.075,px.x));
    float yellow=castLine(abs(x-first),.075,px.x);
    base=mix(base,vec3(.66,.65,.61),white*wear);
    base=mix(base,vec3(.70,.44,.03),yellow*wear);
    castRough=mix(.94,.77,max(white,yellow));
  }
  diffuseColor.rgb=base;
}`;
export default function make(lib) {
const { THREE, H, giveUp, spent, warmHidden, SWAY_U, waveHan, tSeoulNight, HAN_PAL, fountainOn, deckHeightAt } = lib;
const { jamsilSide, jamsilEntryDrop, inTurnGap, turnGaps, offsetAt, deckYAt } = lib.G;
const { FloatType, FramebufferTexture, OneMinusSrcAlphaFactor, SrcAlphaFactor, Vector4 } = lib.T3;
// 교량 인덱스별 야간 경관 조명 색 (상,하위 12-bit RGB 쌍, 철교 1,10,20 제외, 13 반포=무지개)
const BL = { 0: 0xf846df, 2: 0x39f7cf, 3: 0xfff8cf, 4: 0xb97654, 7: 0xf55fba, 8: 0xeff9cf, 11: 0xfc6fea, 12: 0xfb5fd9, 13: 1, 15: 0xfa4feb, 16: 0xb6f3df, 17: 0xf6afcd, 18: 0x5eacfe, 19: 0xf85fda, 21: 0xfd7ffd, 24: 0xdeffff };
const c12 = h => ((h & 0xf00) * 0x1100) | ((h & 0xf0) * 0x110) | ((h & 0xf) * 0x11);
const S = [1, -1], _lc = new THREE.Color(), _lc2 = new THREE.Color();
const brCol = (bi, s, l) => {
  const p = BL[bi];
  return p === 1 ? _lc.setHSL((s / Math.max(1, l)) * 0.85 % 1, 0.9, 0.6)
    : p ? _lc.setHex(c12(p >> 12)).lerp(_lc2.setHex(c12(p & 0xfff)), 0.5 + 0.5 * Math.sin(s * 0.02)) : _lc.setHex(0xffe3b0);
};
const X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const NV = v => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const mkGeo = (p, ix, n, c, u, tangent = false) => {
  const g = new THREE.BufferGeometry();
  for (const [k, v, s] of [['position', p, 3], [tangent ? 'axis' : 'normal', n, 3], ['color', c, 3], ['uv', u, 2]]) {
    if (v) g.setAttribute(k, new THREE.BufferAttribute(Array.isArray(v) ? new Float32Array(v) : v, s, k === 'color'));
  }
  g.setIndex(ArrayBuffer.isView(ix) ? new THREE.BufferAttribute(ix, 1) : ix);
  if (!n && !c && !u) g.computeVertexNormals();
  // Same sphere as computeBoundingSphere, straight from the array (a third of the old build time went there).
  let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2];
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
  }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, cz = (z0 + z1) / 2;
  let far = 0;
  for (let i = 0; i < p.length; i += 3) { const x = p[i] - cx, y = p[i + 1] - cy, z = p[i + 2] - cz, d = x * x + y * y + z * z; if (d > far) far = d; }
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(cx, cy, cz), Math.sqrt(far));
  return g;
};

// 경량 직접 버퍼 빌더, [quad, prism(균일/테이퍼 공용), toGeo]
const Q4 = [[-1, 1], [1, 1], [1, -1], [-1, -1]], NG = v => [-v[0], -v[1], -v[2]];
let _bp = null;
function mkBuf(hasUv, hasN, size = 8192) {
  _bp ??= new THREE.Vector3();
  // `size` is the expected vertex count. The arrays double when it is
  // exceeded and go to the GPU without another copy.
  let count = 0, p, n, c, u;
  const grow = (old, k, Type = Float32Array) => { const a = new Type(size * k); if (old) { a.set(old); spent(old); } return a; };
  const room = () => { p = grow(p, 3); c = grow(c, 3, Uint8Array); n = hasN && grow(n, 3); u = hasUv && grow(u, 2); };
  room();
  const q = (A, B, C, D, col, h, uv, soft) => {
    const i0 = count;
    if (i0 + 4 > size) { size *= 2; room(); }
    const bx = B[0] - A[0], by = B[1] - A[1], bz = B[2] - A[2];
    const dx = D[0] - A[0], dy = D[1] - A[1], dz = D[2] - A[2];
    let nx = by * dz - bz * dy, ny = bz * dx - bx * dz, nz = bx * dy - by * dx;
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= len; ny /= len; nz /= len;
    if (hasN < 0) { nx = bx; ny = by; nz = bz; } // Tangent of an illuminated edge.
    const flip = h && nx * h[0] + ny * h[1] + nz * h[2] < 0;
    if (flip) { nx = -nx; ny = -ny; nz = -nz; }
    for (let i = 0; i < 4; i++) {
      const j = flip ? (4 - i) & 3 : i, k = (i0 + i) * 3;
      const v = j === 0 ? A : j === 1 ? B : j === 2 ? C : D;
      p[k] = v[0]; p[k + 1] = v[1]; p[k + 2] = v[2];
      const tone = typeof col === 'number' ? col : col[j];
      // These three bytes also encode lane kind and width. Let the
      // normalised attribute turn them into the shader's linear RGB.
      c[k] = tone >> 16;
      c[k+1] = tone >> 8;
      c[k+2] = tone;
      if (soft) { n[k] = soft[j][0]; n[k + 1] = soft[j][1]; n[k + 2] = soft[j][2]; }
      else if (n) { n[k] = nx; n[k + 1] = ny; n[k + 2] = nz; }
      if (u) {
        const t = (i0 + i) * 2;
        u[t] = uv ? uv[j * 2] : 4 / 512;
        u[t + 1] = uv ? uv[j * 2 + 1] : .025;
      }
    }
    count += 4;
  };
  // A prism is emitted synchronously. Reuse the eight temporary corners.
  const a = Q4.map(() => [0, 0, 0]), b = Q4.map(() => [0, 0, 0]);
  const corners = (out, P, w, h, R, U) => {
    for (let i = 0; i < 4; i++) {
      const rw = w * .5 * Q4[i][0], uh = h * .5 * Q4[i][1];
      for (let j = 0; j < 3; j++) out[i][j] = P[j] + R[j] * rw + U[j] * uh;
    }
  };
  // First atlas column stays white. Mark cast faces without another material.
  const pierUV = [0,0,0,0,0,0,0,0];
  const pr = (P0, P1, w0, h0, col, caps, up, w1 = w0, h1 = h0, pier = false) => {
    const dv = [P1[0] - P0[0], P1[1] - P0[1], P1[2] - P0[2]], L = Math.sqrt(dv[0] * dv[0] + dv[1] * dv[1] + dv[2] * dv[2]);
    if (L < 1e-4) return;
    const T = [dv[0] / L, dv[1] / L, dv[2] / L], R = NV(X(T, up || (Math.abs(T[1]) > 0.96 ? [1, 0, 0] : [0, 1, 0]))), U = X(R, T);
    corners(a, P0, w0, h0, R, U);
    corners(b, P1, w1, h1, R, U);
    const H = [U, R, NG(U), NG(R)];
    for (let i = 0; i < 4; i++) q(a[i], b[i], b[(i + 1) & 3], a[(i + 1) & 3], col, H[i], pier && (pier.length ? pier : pierUV));
    if (caps) { q(a[0], a[1], a[2], a[3], col, NG(T)); q(b[0], b[3], b[2], b[1], col, T, pier && (pier.length ? pier : pierUV)); }
  };
  // Keep bounds in world axes and along the bridge. Use every emitted
  // corner, including the approach ramps, lamp heads and curved rails.
  const divided = [], bins = 32;
  const n0 = () => count, box = (first, ranges, ux, uz) => {
    if (first === count) return;
    // Mapo's two carriageways, rails, piers and lamps run the length of
    // the bridge in separate passes. Group light ribbons along the river
    // in the same way, keeping the original bank and bridge vertex order.
    const dense = hasN < 0 || ranges.bySpan || count - first >= 131072;
    const band = dense && new Uint8Array((count - first) / 4);
    const next = dense && new Uint32Array(bins);
    const groups = Array.from({ length: dense ? bins : 1 }, () => []);
    const limit = ranges.multi ? 256 * 6 : Infinity;
    let lo = Infinity, hi = -Infinity;
    if (dense) for (let j = first * 3; j < count * 3; j += 12) {
      const u = p[j] * ux + p[j + 2] * uz;
      lo = Math.min(lo, u); hi = Math.max(hi, u);
    }
    const scale = dense ? bins / (hi - lo + .01) : 0;
    for (let i = first * 3, k = 0; i < count * 3; i += 12) {
      // One corner assigns a quad to a station. All four bound its reach.
      const id = dense ? (p[i] * ux + p[i + 2] * uz - lo) * scale | 0 : 0;
      if (dense) band[k++] = id;
      const group = groups[id];
      let part = group[group.length - 1];
      if (!part || part.size === limit) {
        part = { bounds: new THREE.Box3(), along: new THREE.Box3(), size: 0 };
        group.push(part);
      }
      part.size += 6;
      for (let j = i; j < i + 12; j += 3) {
        const x = p[j], y = p[j + 1], z = p[j + 2];
        part.bounds.expandByPoint(_bp.set(x, y, z));
        part.along.expandByPoint(_bp.set(x * ux + z * uz, y, z * ux - x * uz));
      }
    }
    // Match the final index order. Multi-draw may skip short spans
    // within a station. Other renderers draw one continuous range.
    let cursor = first * 1.5;
    for (let i = 0; i < groups.length; i++) {
      if (dense) next[i] = cursor;
      for (const { bounds: { min, max }, along, size } of groups[i]) {
        ranges.cuts.push(min.x, min.y, min.z, cursor, max.x, max.y, max.z, size);
        ranges.axes.push(ux, uz, along.min.x, along.min.z, along.max.x, along.max.z);
        cursor += size;
      }
    }
    if (dense) divided.push({ first, count, band, next });
  };
  return [q, pr, (trim = false, beforeUpload) => {
    if (!count) return null;
    // Three reserves index 65535 for primitive restart.
    const Index = count >= 65536 ? Uint32Array : Uint16Array;
    const ix = new Index(count / 4 * 6);
    let i = 0;
    // Keep the construction order inside each station, including quads
    // with matching depths. Unsplit bridges use their original offsets.
    const write = (end, band, next) => {
      for (let k = 0, j = i * 1.5; i < end; i += 4) {
        if (band) {
          const id = band[k++];
          j = next[id]; next[id] = j + 6;
        }
        ix[j++] = i; ix[j++] = i + 1; ix[j++] = i + 2;
        ix[j++] = i; ix[j++] = i + 2; ix[j++] = i + 3;
      }
    };
    for (const part of divided) {
      write(part.first);
      write(part.count, part.band, part.next);
    }
    divided.length = 0;
    write(count);
    // Short-lived detail owns the entire allocation. Drop unused capacity
    // now, so discard can give the whole array back even before upload.
    const cut = (a, k) => {
      if (!a) return a;
      const n = count * k;
      if (trim && n < a.length && a.buffer.transfer) {
        return new a.constructor(a.buffer.transfer(n * a.BYTES_PER_ELEMENT));
      }
      return a.subarray(0, n);
    };
    const geo = mkGeo(cut(p, 3), ix, cut(n, 3), cut(c, 3), cut(u, 2), hasN < 0);
    beforeUpload?.(geo,u,ix);
    count = 0;
    p = n = c = u = null;
    return giveUp(geo);
  }, n0, box];
}
// The road, bank and arch share one cached shadow draw. Compact only
// their solid quads. An index into the two full meshes would need two
// draws per light and a new arch buffer whenever we returned to Mapo.
// Keep the ribs next to their own river crossing for the range culler.
function deckShadow(deck, uv, index, {cuts, axes, bankStart, bankEnd}, arch, steel) {
  const faces = [], ranges = [], spans = [];
  let from=0, to=0;
  for (let k=0; k<=cuts.length; k+=8) {
    if (k===arch?.at && steel) {
      from=faces.length;
      const bounds=new THREE.Box3();
      for (const [a,b] of arch.faces) {
        for (let i=a; i<b; i+=4) faces.push(i);
        for (let i=a; i<b; i++) bounds.expandByPoint(_bp.fromBufferAttribute(steel.attributes.position,i));
      }
      to=faces.length;
      const {min,max}=bounds;
      ranges.push(min.x,min.y+.20,min.z,from*6,max.x,max.y+.20,max.z,(to-from)*6);
      spans.push(1,0,min.x,min.z,max.x,max.z);
    }
    if (k===cuts.length) break;
    const first=faces.length*6, end=cuts[k+3]+cuts[k+7];
    for (let i=cuts[k+3]; i<end; i+=6) {
      const v=index[i], u=uv[2*v];
      // Channel 1 is ordinary paving. Channel 2 is the full slab
      // under Mapo's two carriageways, including the cycleway.
      if ((u>ROAD*.5 && u<ROAD*2.5) || (v>=bankStart && v<bankEnd)) faces.push(v);
    }
    if (faces.length*6===first) continue;
    ranges.push(cuts[k],cuts[k+1],cuts[k+2],first,cuts[k+4],cuts[k+5],cuts[k+6],faces.length*6-first);
    const a=k/8*6;
    for (let j=a;j<a+6;j++) spans.push(axes[j]);
  }
  if (!faces.length) return;
  const points=new Float32Array(faces.length*12);
  const Index=faces.length<16384 ? Uint16Array : Uint32Array;
  const indices=new Index(faces.length*6);
  // Neighbouring supports and road strips reuse corners. A short
  // backwards search keeps the packed buffer small without a city map.
  let used=0;
  const corner=(p,j,dy)=>{
    const x=p[j], y=Math.fround(p[j+1]+dy), z=p[j+2];
    for (let k=used-3, end=Math.max(0,used-72); k>=end; k-=3)
      if (x===points[k] && y===points[k+1] && z===points[k+2]) return k/3;
    points[used++]=x; points[used++]=y; points[used++]=z;
    return used/3-1;
  };
  for (let i=0; i<faces.length; i++) {
    const rib=i>=from && i<to, src=(rib ? steel : deck).attributes.position.array;
    // The shared mesh is inset by 32 cm. The steel needs only 12 cm.
    const j=faces[i]*3, o=i*6, dy=rib ? .20 : 0;
    indices[o]=indices[o+3]=corner(src,j,dy);
    indices[o+1]=corner(src,j+3,dy);
    indices[o+2]=indices[o+4]=corner(src,j+6,dy);
    indices[o+5]=corner(src,j+9,dy);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(points.slice(0,used),3));
  geometry.setIndex(new THREE.BufferAttribute(indices,1));
  geometry.boundingSphere=deck.boundingSphere;
  const material=new THREE.MeshBasicMaterial({ side:THREE.DoubleSide, colorWrite:false, depthWrite:false });
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='han-deck-shadow';
  mesh.position.y=-.32;
  mesh.castShadow=true;
  mesh.raycast=()=>{};
  // Same two light layers as lm-shadow. The main camera never sees it.
  mesh.layers.set(29);
  mesh.layers.enable(28);
  mesh.userData.still=mesh.userData.farShadow=true;
  viewRuns(THREE,mesh,new Float32Array(ranges),false,new Float32Array(spans));
  return mesh;
}

// hanWater.beam fades every vertex to black by 4900 m (bank rows by
// 3100 m), before expanding the ribbon. Keep one indexed draw, including
// the gaps between lit bands. Bounds depend on the eye, never its heading.
function limitBeams(mesh, cuts) {
  const g = mesh.geometry, local = new THREE.Matrix4();
  const before = mesh.onBeforeRender, after = mesh.onAfterRender;
  const whole = () => g.setDrawRange(0, Infinity);
  function trim(renderer, scene, camera) {
    if (camera.isArrayCamera) return whole();
    // Inverse rows give the support of the view-space sphere along each
    // local axis, even under a scaled parent. One metre for roundoff.
    const m = local.multiplyMatrices(camera.matrixWorldInverse, mesh.matrixWorld).invert().elements;
    if (!m[15]) return whole();
    const x = 4901 * Math.hypot(m[0], m[4], m[8]), y = 4901 * Math.hypot(m[1], m[5], m[9]), z = 4901 * Math.hypot(m[2], m[6], m[10]);
    let first = -1, end = 0;
    for (let i = 0; i < cuts.length; i += 8) {
      if (m[12] + x < cuts[i] || m[12] - x > cuts[i+4] ||
          m[13] + y < cuts[i+1] || m[13] - y > cuts[i+5] ||
          m[14] + z < cuts[i+2] || m[14] - z > cuts[i+6]) continue;
      if (first < 0) first = cuts[i+3];
      end = cuts[i+3] + cuts[i+7];
    }
    if (first < 0) g.setDrawRange(0, 0);
    else g.setDrawRange(first, end - first);
  }
  mesh.onBeforeRender = trim;
  mesh.onAfterRender = whole;
  g.addEventListener('dispose', function release() {
    g.removeEventListener('dispose', release);
    if (mesh.onBeforeRender === trim) mesh.onBeforeRender = before;
    if (mesh.onAfterRender === whole) mesh.onAfterRender = after;
    whole();
  });
}
// 289^2 RGBA32F texels, once per context. Keep the procedural path on
// devices without a renderable float attachment.
function cacheLattice(renderer, water, fragmentShader) {
  if (!fragmentShader || !renderer?.extensions.has('EXT_color_buffer_float')) return;
  const target = new THREE.WebGLRenderTarget(289, 289, {
    depthBuffer: false, type: FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
  });
  function bake() {
    const previous = renderer.getRenderTarget(), gl = renderer.getContext();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      vertexShader: 'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader, depthTest: false, depthWrite: false, toneMapped: false,
    }));
    quad.frustumCulled = false;
    try {
      renderer.setRenderTarget(target);
      if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
        delete water.defines.RIVER_LATTICE;
        water.needsUpdate = true;
        target.dispose();
        return;
      }
      renderer.render(quad, new THREE.OrthographicCamera());
      water.uniforms.uLattice = {value:target.texture};
      water.defines.RIVER_LATTICE = 1;
      water.needsUpdate = true;
    } finally {
      renderer.setRenderTarget(previous);
      quad.geometry.dispose();
      quad.material.dispose();
    }
  }
  bake();
  renderer.domElement.addEventListener('webglcontextrestored', bake);
  water.addEventListener('dispose', () => {
    renderer.domElement.removeEventListener('webglcontextrestored', bake);
    target.dispose();
  });
}

// The picture the river reflects. Street AO keeps the last finished frame with
// its depth in scene.userData.mirror. Without it (phones, low settings) copy
// what has been drawn so far, the water comes after every solid object.
function riverMirror(scene, renderer, water, level) {
  if (!renderer?.extensions?.has || !renderer.copyFramebufferToTexture) return null;
  const u = water.uniforms, size = new THREE.Vector2();
  let own = null, off = false;
  water.defines.RIVER_MIRROR = 1;
  u.uMirror = { value: null }; u.uMirrorDepth = { value: null };
  u.uMirrorVP = { value: new THREE.Matrix4() };
  u.uMirrorInfo = { value: new Vector4(0, 0, 0, level) };
  u.uMirrorClip = { value: new THREE.Vector2(.3, 24e3) };
  const bind = (r, s, camera) => {
    const M = scene.userData.mirror, info = u.uMirrorInfo.value;
    info.x = 0;
    // An inactive shader branch still has bound samplers in WebGL.
    u.uMirror.value = u.uMirrorDepth.value = null;
    if (off || !camera.isPerspectiveCamera || camera.position.y - level > 420) return;
    u.uMirrorClip.value.set(camera.near, camera.far);
    if (M) {
      if (!M.ready || !(M.resolved || M.target?.samples) || M.camera !== camera || r.getRenderTarget() !== M.target) return;
      u.uMirror.value = M.texture; u.uMirrorDepth.value = M.depth; u.uMirrorVP.value.copy(M.vp);
      if (M.near) u.uMirrorClip.value.x = M.near; // that picture may have had another near plane
      info.set(1, 1, M.linear ? 1 : 0, level);
      return;
    }
    if (r.getRenderTarget()) return;
    r.getDrawingBufferSize(size);
    if (!own || own.image.width !== size.x || own.image.height !== size.y) {
      own?.dispose();
      own = new FramebufferTexture(size.x, size.y);
      own.minFilter = own.magFilter = THREE.LinearFilter;
    }
    r.copyFramebufferToTexture(own);
    u.uMirror.value = own; u.uMirrorDepth.value = null;
    u.uMirrorVP.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    info.set(1, 0, 0, level);
  };
  water.addEventListener('dispose', () => { off = true; own?.dispose(); own = null; });
  return { bind };
}

// The straight chord between sections 29 and 30 cuts off the channel
// behind Seorae. Only replace its south triangle. No T junctions on the
// shared edges, no coplanar water and no second draw for the inlet.
function seoraeInlet(pos, uv, index, y) {
  const { SEORAE_REACH, inSeorae } = H;
  if (!SEORAE_REACH) return;
  const a = 58, b = 60, c = 59; // south 29, south 30, north 29
  const ax = pos[a * 3], az = pos[a * 3 + 2];
  const dx = pos[b * 3] - ax, dz = pos[b * 3 + 2] - az;
  const ux = pos[c * 3] - ax, uz = pos[c * 3 + 2] - az;
  const det = dx * uz - dz * ux;
  // Older river modules did not extend the ribbon under the banks.
  if (!(Math.abs(ax - 446) < 1 && Math.abs(az - 6767) < 1 && det < 0)) return;
  const first = 29 * 6;
  if (index[first] !== a || index[first + 1] !== b || index[first + 2] !== c) return;
  const inner = (x, z) => {
    // Interpolate the unchanged triangle at the two interior points.
    // Keep the old U coordinates across the main channel.
    const t = ((x - ax) * uz - (z - az) * ux) / det;
    const s = ((z - az) * dx - (x - ax) * dz) / det;
    pos.push(x, y, z);
    uv.push(uv[2 * a] * (1 - t - s) + uv[2 * b] * t + uv[2 * c] * s, 29 + t);
  };
  const k = pos.length / 3;
  inner(680, 6571);
  inner(1440, 6182);
  // The 1 m terrain cuts the visible water line. The fade must finish
  // under dry ground, including at both mouths of the channel.
  for (const [x, z] of SEORAE_REACH) {
    const side = x < 1100 ? a : b;
    pos.push(x, y, z);
    uv.push(uv[side * 2], uv[side * 2 + 1]);
  }
  const l = k + 1, p = l + 1, q = p + 1, r = q + 1, s = r + 1;
  index.splice(first, 3, a, k, c, k, l, c, l, b, c, a, p, k, k, p, q, k, q, l, l, q, r, l, r, s, l, s, b);
  return inSeorae;
}

function buildHanRiverSystem(scene, origin, waterY = 3.55, renderer, eye) {
  scene.userData.hanRail=H.railSpans;
  const group = new THREE.Group(); group.name = 'han-river-system';
  const beams = H._hanWater?.beam;
  const brA = [], brB = [], brC = [], isRail = i => (1 << i) & 0x100442;
  lib.G.HAN_BRIDGE_PROFILES.forEach((b, bi) => {
    if (isRail(bi) && !(beams && bi===6)) return;
    const U = b.decks[0], c = brCol(bi, (U.sa + U.sb) * 0.5, U.sB - U.sA);
    brA.push(b.x1, b.z1, b.ux, b.uz);
    // The signed half-width distinguishes the railway. A negative height
    // denotes Banpo's changing colour. Keep older shader/data pairs usable.
    const hue = BL[bi] === 1;
    brB.push(U.sa, U.sb, bi===6 ? -5 : b.w*.5, beams ? (U.D-waterY)*(hue?-1:1) : +hue);
    brC.push(c.r, c.g, c.b);
  });
  const litN = brA.length / 4;

  // 1) 한강 본류 실시간 물결 셰이더 (3옥타브 회전 가치노이즈 풍파 + 양안 알파 페더링, 1 Draw Call)
  const pts = H.HAN_RIVER_SPINE.map(([la, lo, w]) => [(lo - origin.lon) * origin.kx, -(la - origin.lat) * origin.kz, w]);
  const rPos = [], rUv = [], rIdx = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
    // The real bank bows up to 80 m past this coarse ribbon. Run the water on under the land, the terrain cuts the shoreline.
    // u keeps 0 and 1 at the ribbon's own edges, so everything measured across the river stays put.
    // An old cached bundle has no shoreReach.
    const w = pts[i][2], l = H.shoreReach?.(i, 0) || 0, r = H.shoreReach?.(i, 1) || 0, hl = w * .5 + l, hr = w * .5 + r;
    rPos.push(pts[i][0] - dz * hl, waterY, pts[i][1] + dx * hl, pts[i][0] + dz * hr, waterY, pts[i][1] - dx * hr);
    rUv.push(-l / w, i, 1 + r / w, i);
    if (i > 0) { const k = i * 2; rIdx.push(k - 2, k, k - 1, k - 1, k, k + 1); }
  }
  const inletAt = seoraeInlet(rPos, rUv, rIdx, waterY);
  const waterMat = new THREE.ShaderMaterial({
    // Three refreshes these together with the terrain as altitude and weather change.
    fog: true,
    uniforms: {
      fogColor: { value: new THREE.Color() }, fogNear: { value: 0 }, fogFar: { value: 1 },
      uF: { value: new THREE.Vector3(0, 0.85, 0) }, tSeoulNight, uWave: SWAY_U.uWave, // 바람 따라 물결 (tree-wind.js waveK)
      uL: { value: new THREE.Vector3(0.3, 0.7, 0.5).normalize() },
      uC: { value: HAN_PAL }, uRows: { value: H._hanWater?.rows },
      uBanpo: { value: new THREE.Vector3(JET[0], JET[1], 0) },
      uRiverSky: { value: null }, uRiverLight: { value: new THREE.Vector3() },
      uA: { value: new Float32Array(brA) }, uB: { value: new Float32Array(brB) }, uP: { value: new Float32Array(brC) },
    },
    defines: { NB: litN },
    vertexShader: H._hanWater?.v || 'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: H._hanWater?.f ? waveHan(H._hanWater.f) : 'void main(){gl_FragColor=vec4(.18,.38,.52,.94);}',
    // Its depth hides the bed from the contact shade (street-ao.js), else steps under water draw dark lines on the surface.
    transparent: true, depthWrite: true,
    // Street AO reads 1 - alpha as gloss. The river draws its own mirror.
    blending: THREE.CustomBlending, blendSrc: SrcAlphaFactor, blendDst: OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
  });
  cacheLattice(renderer, waterMat, H._hanWater?.lattice);
  const mirror = riverMirror(scene, renderer, waterMat, waterY);
  const riverMesh = new THREE.Mesh(mkGeo(rPos, rIdx, 0, 0, rUv), waterMat); if (mirror) riverMesh.onBeforeRender = mirror.bind; riverMesh.renderOrder = 1; riverMesh.name = 'han-water'; group.add(riverMesh);

  const C = 0x9ea4ac, CD = 0x7c828b, WD = 0x5d646d, W = 0xc3c7ca, ST = 0x375678, DK = 0x484f58, GD = 0xd9a844;
  const [Dq, Dp, Dg, Dn, Db] = mkBuf(1, 1, 408e3), [Aq, Ap, Ag, An, Ab] = mkBuf(0, 1, 148e3), [Gq, bulb, Gg, , Gb] = mkBuf(!!beams, beams ? -1 : 0, 22e3);
  // One screen-facing ribbon per source. Reuse the builder's normal slot
  // for the tangent. The vertex shader expands the two sides of the line.
  const Gp = !beams ? bulb : (a,b,w,h,c) => {
    const size = Math.min(Math.max(w,h),1.6);
    Gq(a,b,b,a,c,0,[-size,0,-size,1,size,1,size,0]);
  };
  const as = (A, B, s, c) => Ap(A, B, s, s, c), gs = (A, B, s, c) => Gp(A, B, s, s, c);
  // The beam shader expands the 1 cm marker into separate distant lamps.
  for (const [a,b] of H._hanWater?.shore || []) gs(a,b,.01,0xffc67c);
  const gl = (A, B, dy, c) => gs([A[0], A[1] + dy, A[2]], [B[0], B[1] + dy, B[2]], 0.25, c);
  const oct = (pr, x, z, y0, y1, r, c) => { const s = r * 1.84; pr([x, y0, z], [x, y1, z], s, s, c, 1, [1, 0, 0]); pr([x, y0, z], [x, y1, z], s, s, c, 1, [0.7, 0, 0.7]); };
  const run = (a, z, sp, fn) => { for (let s = a; s < z; s += sp) fn(s); };
  let fountainGeo = null;
  const near = [], lamps = scene.userData.hanLamps = [];
  let seogang;

  const build = (b, bi) => {
    const rail = isRail(bi), lights = !rail, nx = -b.uz, nz = b.ux, ax = [b.ux, 0, b.uz];
    const pt = (s, l, y) => { l += offsetAt(b.curve,s); return [b.x1 + b.ux * s + nx * l, y, b.z1 + b.uz * s + nz * l]; };
    const vp = (P, s, l, y0, y1, w0, h0, c, w1 = w0, h1 = h0) => P(pt(s, l, y0), pt(s, l, y1), w0, h0, c, 1, ax, w1, h1, P === Dp);
    const U = b.decks[0], L = b.decks[1], sm = (U.sa + U.sb) * 0.5, span = Math.max(60, U.sb - U.sa);
    const deckY = U.D, dBot = deckY - U.t, hw = U.w * 0.5, lenU = U.sB - U.sA, cS = bi === 23 ? 0xb0a99d : C;
    if (bi===8) {
      // Reuse the Han deck buffer's untextured texel and the night-light batch.
      const colors=new Map(), tone=new THREE.Color();
      // Keep thin posts in the existing near draw. Bucket by chainage so
      // distant railings don't cost tens of thousands of triangles per frame.
      const posts=new Map(), station=(x,z)=>Math.floor(((x-b.x1)*b.ux+(z-b.z1)*b.uz)/100);
      let strip;
      const flush=()=>{ if(strip) Gp(strip.a,strip.b,strip.w,strip.w,strip.color); strip=null; };
      buildMapo(lib.lamps,lib.mapoEdge,mapoPiers,pt,s=>deckYAt(U,s),s=>offsetAt(b.curve,s),(a,b,c,d,color,uv)=>{
        if(!colors.has(color)){
          tone.setHex(color);
          colors.set(color,(Math.round(tone.r*255)<<16)|(Math.round(tone.g*255)<<8)|Math.round(tone.b*255));
        }
        if(color===0x69757d) {
          const key=station(a[0],a[2]);
          if(!posts.has(key))posts.set(key,[]);
          posts.get(key).push(...a,...b,...c,...d,colors.get(color));
        } else Dq(a,b,c,d,colors.get(color),null,uv);
      },(a,b,w,color)=>{
        // Join contiguous edge lights. Lamp heads and disconnected strips stay independent.
        if(strip && strip.color===color && strip.w===w && strip.n<6 &&
          strip.b.every((v,i)=>v===a[i])) { strip.b=b; strip.n++; return; }
        flush();
        strip={a,b,w,color,n:1};
      });
      flush();
      for(const [key,values] of posts)posts.set(key,Float32Array.from(values));
      near.push([b,{station,detail(_,q,pr,center){
        for(let k=center-2;k<=center+2;k++) {
          const row=posts.get(k);
          if(!row)continue;
          for(let i=0;i<row.length;i+=13)
            q(row.subarray(i,i+3),row.subarray(i+3,i+6),row.subarray(i+6,i+9),row.subarray(i+9,i+12),row[i+12]);
        }
      }}]);
      return;
    }
    const lc = s => brCol(bi, s, lenU).getHex();
    // Only the flared shoulders move. Girders, track bed and arch ribs
    // keep their own offsets. The same profile feeds the walking surface.
    const rim = U.bays && ((s,l) => Math.abs(l) < hw-.5 ? l :
      l + Math.sign(l) * (offsetAt(U.bays[+(l>0)].edge,s)-hw));
    // Include every bend in the deck, barrier and light sweeps in station order.
    const dk = d => {
      const ways = (d.roadways || []).flatMap(r => [...r.in, ...r.out, ...r.n, ...(r.edge || [])]);
      const stations = [d.sA, d.sa, d.sb, d.sB, d.junctionEnd ?? d.sA, ...(d.exits?.flat() || []),
        ...(bi === 11 ? turnGaps.flat() : []), ...[...(d.grade || []), ...ways, ...(b.curve || [])].map(p => p[0])];
      return [...new Set(stations)].filter(s => s >= d.sA && s <= d.sB)
        .sort((a,b) => a-b).map(s => [s, deckYAt(d,s)]);
    };
    const st = (P, K, w, t, l, c, dy = 0) => {
      for (let i = 0; i + 1 < K.length; i++) P(pt(K[i][0], rim ? rim(K[i][0],l) : l, K[i][1] + dy - t * 0.5), pt(K[i + 1][0], rim ? rim(K[i+1][0],l) : l, K[i + 1][1] + dy - t * 0.5), w * 2, t, typeof c === 'function' ? c((K[i][0] + K[i + 1][0]) * 0.5) : c);
    };
    // Both the running rails and their supports follow the same endpoints.
    // Keep the full crossing in the existing river batches, independent of
    // the approach tiles and their shorter viewing radius on phones.
    const lines = H.railSpans?.[bi], iron = bi===10 && H.hangang;
    if (iron) for (const [s,l,y,w,k] of iron.rows) {
      const [v,f] = iron.forms[k];
      const p = v.map(([x,z,t]) => pt(s+x,l+z*w,waterY+(t<0 ? t : t*(y-waterY))));
      for (const [a,b,c,d,tone] of f) Dq(p[a],p[b],p[c],p[d],tone);
    }
    if (lines) for (const [j, path] of lines.entries()) {
      for (let i = 1; i < path.length; i++) {
        const [x,z,y] = path[i-1], [X,Z,Y] = path[i], dx = X-x, dz = Z-z;
        const len = Math.hypot(dx,dz), ux = dx/len, uz = dz/len;
        const pos = (s,l,h) => [x+ux*s-uz*l, y+(Y-y)*s/len+h, z+uz*s+ux*l];
        const bar = (P,l,h,w,t,col) => P(pos(-.1,l,h),pos(len+.1,l,h),w,t,col,1);
        const single = bi === 10 && j >= 4, side = j%2 ? 1 : -1;
        // The centre of a shared road bridge already has a deck.
        // On Dongjak, the Line 4 rails run on the shared bed below.
        // Leave the separate beams only on the two approaches.
        const inside = !rail && i > 1 && i < path.length-1, depth = inside ? .28 : 1.85;
        if (bi !== 12 || !inside) bar(Dp,0,.3-depth/2,single ? 5.6 : 4.5,depth,iron ? 0x182625 : DK);
        for (const s of S) bar(Ap,s*.7175,.385,.09,.17,0x87827b);
        if (rail) {
          const col = bi===10 ? (single ? 0x023c30 : j<2 ? 0x074320 : 0x545e66) : ST;
          // Build along each track in its own frame. Older profiles still
          // get the original simple supports until the next data refresh.
          const start = (x-b.x1)*b.ux+(z-b.z1)*b.uz, rate = ux*b.ux+uz*b.uz;
          const lo = Math.max(0,((bi===10 ? 145 : U.sa)-start)/rate);
          const hi = Math.min(len,((iron ? 625 : U.sb)-start)/rate);
          const lastPier = bi===10 ? Math.min(len,(1040-start)/rate) : hi;
          if (!iron) for (let s = (Math.ceil((start-U.sa)/40)*40+U.sa-start)/rate; s < lastPier; s += 40/rate) {
            if (s < lo-1e-5) continue;
            const p = pos(s,0,-1.55);
            if (beams && bi===6) {
              const q = pos(s,side*1.45,-1.7);
              Gp([q[0],waterY+.15,q[2]],q,1.25,1,0xffac47);
            }
            Dp([p[0],waterY-3,p[2]],p,2.8,2.2,C,1,[ux,0,uz]);
          }
          if (beams && bi===6 && hi>lo)
            Gp(pos(lo,side*2.34,-.44),pos(hi,side*2.34,-.44),.4,.73,0x41dffc);
          for (const l of single ? [-2.55,2.55] : [side*2.15]) {
            // The inner rails end before the two eastern girders converge.
            // The two decks are within 6 cm here, while their inside
            // railings still clear one another and the rolling stock.
            const end = single && (j===4)===(l>0) ? Math.min(len,(936-start)/rate) : len;
            if (end>0) Ap(pos(-.1,l,.7),pos(end+.1,l,.7),.28,.9,col,1);
            if (bi !== 10 && bi !== 6 || hi<=lo) continue;
            // A bend in line 5 splits a truss run. Lay out panel joints
            // in station space so its posts still coincide with the piers.
            const phase = Math.round((start+lo*rate-145)/5);
            const n = iron ? (single ? Math.round((hi-lo)*rate/5) : 48) : Math.ceil((hi-lo)/14);
            const panel = k => iron && single && k && k<n
              ? (145+5*(phase+k)-start)/rate : lo+k*(hi-lo)/n;
            const top = s => {
              // Paired high points on the continuous trusses, straight top
              // chords on the two single-track bridges facing Nodeul.
              const a = Math.min(7.5,(start+s*rate-145)/60)%3;
              const peak = Math.max(0,1-2*Math.min(Math.abs(1-a),Math.abs(2-a)));
              return pos(s,l,!iron ? 8 : single ? 9 : 9+5*peak*peak);
            };
            if (iron && single) as(top(lo),top(hi),.52,col);
            for (let k=0; k<n; k++) {
              const a = panel(k), b = panel(k+1);
              const t = top(a), u = top(b), v = pos(a,l,.4), w = pos(b,l,.4);
              if (iron) {
                // Opposed webs read on both faces. Keep full-depth chords,
                // with cross ties above the train envelope.
                const web = (p,q) => {
                  const r = [p[0],p[1]+.65,p[2]], s = [q[0],q[1]-.65,q[2]];
                  Aq(p,s,q,r,col); Aq(s,p,r,q,col);
                };
                if (single) web(k%2 ? w : v,k%2 ? t : u);
                else {
                  // Three consecutive bays under the shallow chord can
                  // share a single beam without breaking the peak profile.
                  const bay = k % 18;
                  if (bay===0 || bay===15) as(t,top(b+2*(b-a)),.6,col);
                  else if (bay>=3 && bay<15) as(t,u,.6,col);
                  web(v,u); web(w,t);
                }
                if ((single ? (phase+k)%12 : k%3)===0) {
                  // A capped post closes the mitre at each raised peak.
                  const peak = t[1]-v[1]>12;
                  Ap(v,peak ? pos(a,l,14.25) : t,.42,.42,col,peak);
                  if (l>0) {
                    const width = single ? 5.1 : j<2 ? 9.32-.001*(start+a*rate) : 8.69;
                    as(t,pos(a,l-width,t[1]-v[1]+.4),.32,col);
                  }
                }
              } else {
                as(t,u,.52,col); as(v,t,.4,col);
                as(k%2 ? v : t,k%2 ? u : w,.32,col);
              }
              if (k===n-1 && (!iron || hi<len)) as(u,w,.4,col);
            }
          }
        }
      }
    }
    if (bi === 20 && lines) {
      // Same station, offset and height as the collision surface. Keep the
      // one-way asphalt, edge lines and barriers in the river's existing batches.
      for (let i=1;i<jamsilSide.length;i++) {
        const [a,l,y]=jamsilSide[i-1], [z,r,h]=jamsilSide[i];
        const A=(o,v=0)=>pt(a,l+o,y+v-jamsilEntryDrop(a,o)), B=(o,v=0)=>pt(z,r+o,h+v-jamsilEntryDrop(z,o));
        Dq(A(-3.6),A(3.6),B(3.6),B(-3.6),paved(0,7.2),[0,1,0],[ROAD-3.6,a,ROAD+3.6,a,ROAD+3.6,z,ROAD-3.6,z]);
        Dq(A(-3.6,-1.4),A(3.6,-1.4),B(3.6,-1.4),B(-3.6,-1.4),CD,[0,-1,0]);
        for (const s of S) {
          const d=3.6*s;
          Dq(A(d),B(d),B(d,-1.4),A(d,-1.4),C,[nx*s,0,nz*s]);
          Ap(A(d*.97,.38),B(d*.97,.38),.19,.76,C);
          Ap(A(s*3,.012),B(s*3,.012),.12,.016,W);
        }
        for (let t=25+40*Math.max(0,Math.ceil((a-25)/40)); t<z && t<1190; t+=40) {
          const top=y+(h-y)*(t-a)/(z-a)-1.4;
          Dp(pt(t,l,waterY-3),pt(t,l,top),2.8,2.2,C,1,ax);
        }
      }
    }
    if (rail && lines) return;
    const railBed = (K, bw, bh, tr, color = DK) => { if (bw) st(Dp, K, bw, bh, 0, color, bh); if (lines) return; [-tr, -tr * 0.5, tr * 0.5, tr].forEach(l => st(Ap, K, 0.12, 0.16, l, DK, bh + 0.16)); };

    const arch = (s0, s1, hA, col, segs = 12, lean = 0, niel, midLane = 0, ties) => {
      const l0 = hw - 0.7 - Math.abs(midLane), rW = lean ? 1.5 : 1.2, rH = lean ? 1.8 : 1.4, mid = (s0 + s1) * 0.5;
      const ap = (sg, t) => { const p = 4 * t * (1 - t); return pt(s0 + (s1 - s0) * t, midLane + sg * (l0 - lean * p), deckYAt(U,s0+(s1-s0)*t) + hA * p); };
      for (const sg of S) {
        for (let i = 0; i < segs; i++) {
          const P0 = ap(sg, i / segs), P1 = ap(sg, (i + 1) / segs); Ap(P0, P1, rW, rH, col);
          if (lights && i && i < segs - 1) gl(P0, P1, rH * 0.55, lc(mid));
        }
        const nH = Math.max(4, (s1 - s0) / 12 | 0);
        for (let k = 1; k < nH; k++) {
          const t = k / nH, s = s0 + (s1 - s0) * t, top = ap(sg, t);
          if (niel) { if (k + 1 < nH) as(top, pt(s + 10, sg * l0, deckY), 0.2, W); if (k > 1) as(top, pt(s - 10, sg * l0, deckY), 0.2, W); }
          else as(top, pt(s, midLane + sg * l0, deckYAt(U,s)), 0.2, W);
        }
      }
      if (ties) for (const i of ties) as(ap(1, i / segs), ap(-1, i / segs), 1, col);
      else for (let i = 2; i <= segs - 2; i += 2) {
        const Lp = ap(1, i / segs), Rp = ap(-1, i / segs);
        if (Lp[1] > deckY + 8.5) {
          as(Lp, Rp, 0.7, col);
          if (i + 2 <= segs - 2) { const Lp2 = ap(1, (i + 2) / segs), Rp2 = ap(-1, (i + 2) / segs); if (Lp2[1] > deckY + 8.5) { as(Lp, Rp2, 0.35, col); as(Rp, Lp2, 0.35, col); } }
        }
      }
    };

    // Two ribs over one lane or track, leaning in, with crossed bracing between them from bay `from` on.
    const basket = (s0, s1, lane, half, rise, lean, col, segs, from, rib, y = s => deckYAt(U, s)) => {
      const at = (sg, i) => { const t = i / segs, p = 4 * t * (1 - t), s = s0 + (s1 - s0) * t; return pt(s, lane + sg * (half - lean * p), y(s) + rise * p); };
      for (let i = 0; i < segs; i++) {
        const P = S.map(sg => at(sg, i)), R = S.map(sg => at(sg, i + 1)), s = s0 + (s1 - s0) * i / segs;
        for (const k of [0, 1]) {
          Ap(P[k], R[k], rib, rib * 1.25, col);
          if (lights && i % 2 && i < segs - 1) gl(P[k], at(S[k], i + 2), rib * .8, lc(s));
          if (i) as(P[k], pt(s, lane + S[k] * half, y(s)), .18, W);
        }
        if (i >= from && i < segs - from) { as(P[0], R[1], rib * .42, col); as(P[1], R[0], rib * .42, col); }
      }
    };

    const truss = (s0, s1, yB, yT, lat, col, bay = 14, ptls, litT) => {
      const base = typeof yB === 'function' ? yB : () => yB;
      const nB = Math.max(2, Math.round((s1 - s0) / bay)), ds = (s1 - s0) / nB;
      for (const sg of S) {
        for (let i = 0; i < nB; i++) {
          const sa = s0 + i * ds, sb = sa + ds, T0 = pt(sa, sg * lat, yT(sa)), T1 = pt(sb, sg * lat, yT(sb)), B0 = pt(sa, sg * lat, base(sa)), B1 = pt(sb, sg * lat, base(sb));
          Ap(T0, T1, 0.9, 1, col); as(B0, B1, 0.85, col); as(B0, T0, 0.55, col); as(i & 1 ? T0 : B0, i & 1 ? B1 : T1, 0.5, col);
          if (litT && lights) gl(T0, T1, 0.55, lc((sa + sb) * 0.5));
        }
        as(pt(s1, sg * lat, base(s1)), pt(s1, sg * lat, yT(s1)), 0.6, col);
      }
      if (ptls) for (let i = 1; i < nB; i += 2) {
        const s = s0 + i * ds, yt = yT(s), yt2 = i + 2 < nB ? yT(s + 2 * ds) : 0;
        if (yt > base(s) + 6.5) { const Lp = pt(s, lat, yt); as(Lp, pt(s, -lat, yt), 0.6, col); if (yt2 > base(s + 2 * ds) + 6.5) as(Lp, pt(s + 2 * ds, -lat, yt2), 0.35, col); }
      }
    };

    const parts = bridgeParts({ q: Dq, pr: Dp, pt, b, bi, waterY, deckYAt, rim, offsetAt }), { pier, strip } = parts;
    near.push([b, parts, (e, d, K) => sides(e, K, d)]);
    const rPiers = (d, tw, last = -1e9) => {
      const f = s => s > last + 20 && pier(s, deckYAt(d, s) - d.t, d.w * 0.72, tw);
      // Seongsu: portals at 54, 87 and 111 m and the end of the truss at 132 m, from the photographs (to about 5 m).
      if (bi === 16) { for (const [s, n] of [[54, 4], [87, 2], [111, 2]]) parts.bent(s, deckYAt(d, s) - d.t, n); pier(132, deckYAt(d, 132) - d.t - 4.9, d.w * .72, tw); }
      else run(d.sA + 14, d.sa - 20, 42, f);
      // Leave the northbound landing clear of both riverside roads.
      run(d.sb + 40, d.sB - 12, 42, s => f(bi===4 && s===1170 ? 1159 : s));
    };

    // Cuts in the parapet where a ramp leaves the deck.
    const sides = (sg, path, d) => {
      const gap=d.exits?.[sg>0?1:0];
      if (!gap) return [path];
      const runs=[];
      for (let j=0;j<=gap.length;j+=2)
        runs.push(path.filter(([s])=>(!j || s>=gap[j-1]) && (j===gap.length || s<=gap[j])));
      return runs;
    };
    // Join a tapering outer lane to the through lanes without squeezing
    // their dash pattern. The last UV interval shrinks with that lane.
    function flaredRoad(r, e, s0, y0, s1, y1) {
      const value = (l, s) => typeof l === 'function' ? l(s) : l;
      const paint = (lo, hi, u, v, kind, width) => {
        const A = value(lo,s0), B = value(hi,s0), C = value(hi,s1), D = value(lo,s1);
        Dq(pt(s0,e*A,y0),pt(s0,e*B,y0),pt(s1,e*C,y1),pt(s1,e*D,y1),
          paved(kind,width),[0,1,0],[ROAD+value(u,s0),s0,ROAD+value(v,s0),s0,ROAD+value(v,s1),s1,ROAD+value(u,s1),s1]);
      };
      const inner = e*r.in[0][1], outer = e*r.out.at(-1)[1], main = outer-inner;
      const end = s => Math.max(outer+.04,e*offsetAt(r.out,s)), walk = s => offsetAt(r.edge,s)-2.45;
      const apron = s => 2+main+walk(s)-outer;
      // Yellow edge beside the tracks, then the white edge and the curb.
      if (s0 < r.out.at(-1)[0]) {
        const full = main*4/3;
        paint(inner-.6,outer,1.4,2+main,8,4+full);
        paint(outer,end,2+main,2+full,8,4+full);
        paint(end,walk,2+full,s=>2+full+walk(s)-end(s),8,4+full);
      } else paint(inner-.6,walk,1.4,apron,7,4+main);
      paint(walk,s=>walk(s)+2.45,0,2.45,5,8);
    }
    // Several roadways on one deck: asphalt with its own lanes for each, slab between them. The outer ones reach the parapets.
    const roadway = (d, s0, y0, s1, y1, h) => {
      const R = d.roadways, at = (line, s) => offsetAt(line, s), mid = (s0 + s1) / 2, bands = [];
      const inward = (r, s) => at(r.in, s), toward = r => at(r.out, mid) < at(r.in, mid) ? -1 : 1;
      R.forEach((r, i) => {
        const g = toward(r), lo = s => i ? at(r.in, s) - .6 : -h, hi = s => i === R.length - 1 ? h : i ? at(r.out, s) + .6 : at(r.in, s) + .6;
        const n = r.n.findLast(q => q[0] <= mid + .01)?.[1] ?? r.n[0][1], w = Math.abs(at(r.out, mid) - at(r.in, mid));
        const lines = r.n.length > 1 && n < r.n[0][1] ? n * 3.41 : w;
        if (r.edge) flaredRoad(r, g, s0, y0, s1, y1);
        else bands.push([lo, hi, n + 4, lines + 4, (s, l) => g * (l - inward(r, s)) + 2]);
        if (i + 1 < R.length) bands.push([hi, s => at(R[i + 1].in, s) - .6, 5, 8, (s, l) => l]);
      });
      for (const [lo, hi, kind, wide, x] of bands) {
        const a = hi(s0), c = hi(s1), e = lo(s1), f = lo(s0);
        Dq(pt(s0, a, y0), pt(s1, c, y1), pt(s1, e, y1), pt(s0, f, y0), paved(kind, wide), [0, 1, 0],
          [ROAD + x(s0, a), s0, ROAD + x(s1, c), s1, ROAD + x(s1, e), s1, ROAD + x(s0, f), s0]);
      }
    };
    b.decks.forEach((d, di) => {
      const K = dk(d), dhw = d.w * 0.5, road = !rail && !(bi === 18 && di), twin = d.w >= 26 || bi === 11, at = [];
      // Pier stations of the river spans, see SPANS in han-parts.js.
      if (!di && !L) at.push(...pierStations(bi, d));
      // 양 끝 8 m를 연장해 지상 도로와 상판 사이의 틈을 덮는다. 한강대교 남단은 주행면과 같은 경사를 쓴다.
      const KR = road ? [d.apron ?? [d.sA - 8, d.yA - 0.06], ...K, [d.sB + 8, d.yB - 0.06]] : K;
      for (let i = 0; i + 1 < KR.length; i++) {
        const [s0, y0] = KR[i], [s1, y1] = KR[i + 1];
        // Leave junction paint to the approaches until the median starts.
        if (d.roadways) { roadway(d, s0, y0, s1, y1, dhw); continue; }
        const kind = d.junctionEnd != null && s0 < d.junctionEnd ? 0 : bi === 11 ? 2 : bi === 8 ? 3 : bi === 9 ? 4 : bi === 7 ? 9 : 1;
        Dq(pt(s0, dhw, y0), pt(s1, dhw, y1), pt(s1, -dhw, y1), pt(s0, -dhw, y0), road ? paved(kind, d.w) : DK, [0, 1, 0], road && lanes(s0, s1, dhw));
      }
      for (const [i, dr] of [[0, -1], [KR.length - 1, 1]]) {
        const [s, y] = KR[i];
        const a = rim ? rim(s,dhw) : dhw, c = rim ? rim(s,-dhw) : -dhw;
        Dq(pt(s, a, y), pt(s, c, y), pt(s, c * .7, y - d.t), pt(s, a * .7, y - d.t), CD, [b.ux * dr, 0, b.uz * dr], Array(8).fill(0));
      }
      // The road tapers and gaps in the railing do not bend the
      // straight girders or rail bed under Line 4.
      const core = d.bays ? parts.cut(d.grade,150) : K;
      parts.deck(d, KR, at, d.bays && [KR[0], ...core, KR.at(-1)]);

      if (!road) railBed(K, 0, 0, 3.2);
      for (const sg of S) for (const path of sides(sg,K,d)) {
        // Concrete parapet with a steel railing on top.
        const l = sg * dhw, m = l - sg * .5, n = [nx * sg, 0, nz * sg], c = 0xa3a4a1;
        strip(path, l, .55, l, 0, c, n, 1); strip(path, m, .55, m, 0, c, [-n[0], 0, -n[2]], 1); strip(path, l, .55, m, .55, c, [0, 1, 0], 1, .4, .4);
        for (const y of path.length > 1 ? [1.2, .9] : []) st(Ap, parts.cut(path, 150), .045, .09, l - sg * .25, 0x9aa0a4, y);
      }
      // Concrete barriers beside the gaps between roadways.
      for (const wall of d.walls || []) for (let k = 1; k < core.length; k++) {
        const [s0, y0] = core[k - 1], [s1, y1] = core[k], l0 = offsetAt(wall, s0), l1 = offsetAt(wall, s1), q = (e, u) => [pt(s0, l0 + e, y0 + u), pt(s1, l1 + e, y1 + u)];
        for (const e of [-.14, .14]) { const [a, c] = q(e, 0), [f, g] = q(e, .85); Dq(a, c, g, f, C, [nx * Math.sign(e), 0, nz * Math.sign(e)]); }
        const [a, c] = q(.14, .85), [f, g] = q(-.14, .85); Dq(a, c, g, f, C, [0, 1, 0]);
      }
      if (road && d.med) for (let k=1;k<K.length;k++) {
        if (K[k-1][0] < (d.junctionEnd ?? d.sA)) continue;
        if (!inTurnGap(b,(K[k-1][0]+K[k][0])/2)) st(Ap, [K[k-1],K[k]], .28,.8,0,C,.8);
        else {
          // Plain asphalt, so the median opening matches the road.
          const a = K[k-1][0], z = K[k][0], h = d.D+.018;
          Dq(pt(a,4,h),pt(z,4,h),pt(z,-4,h),pt(a,-4,h),paved(0,8),[0,1,0],lanes(a,z,4));
          const dir = a < 500 ? 1 : -1;
          const turn = t => pt((a+z)/2 + dir*(9*Math.cos(t)-8),dir*9*Math.sin(t),h+.025);
          for (let t=-1.4;t<1.4;t+=.35) Dp(turn(t),turn(t+.16),.17,.02,W);
        }
      }
      if (lights && !di) {
        const post = (s, sg) => {
          const y0 = deckYAt(d, s), pl = (rim ? rim(s,sg*dhw) : sg*dhw) - sg*.35, tp = pt(s, pl - sg * 2.2, y0 + 8.3); Ap(pt(s, pl, y0 + 0.5), pt(s, pl, y0 + 7.8), 0.22, 0.22, DK, 0, 0, 0.14, 0.14); as(pt(s, pl, y0 + 7.6), tp, 0.12, DK); Gp(tp, pt(s, pl - sg * 2.8, y0 + 8.2), 0.35, 0.2, 0xffedbc);
          // Rows for the lamp map (street-glow.js). h is the spread, not the height: posts 52 m apart throw their light far along the road (estimate).
          // Weaker over Jamsu Bridge: the map knows one height for each spot, and the tubes of the lower road (public/nature/jamsu.js) need their strip of it.
          lamps.push({ hx: tp[0], hz: tp[2], y: y0, h: 14, r: 46, dim: bi === 13 ? 1.44 : 2.2 });
        };
        const from = d.sa + 18, to = (bi===18 ? d.sB - 60 : d.sb) - 14; let end = from;
        run(from, to, 52, s => { end = s; for (const sg of S) post(s, sg); });
        // Ramps at both ends: one side in turn, none where another road joins. That they stand like this is an estimate.
        const ramp = (s, k) => { const sg = bi === 13 ? 1 : S[k & 1], gap = d.exits?.[sg > 0 ? 1 : 0] || []; for (let j = 0; j < gap.length; j += 2) if (s > gap[j] - 2 && s < gap[j + 1] + 2) return; post(s, sg); };
        for (let s = from - 46, k = 0; s > Math.max(d.sA, d.junctionEnd ?? -1e9, bi===18 ? -12 : -1e9) + 8; s -= 46) ramp(s, k++);
        if (bi !== 18) for (let s = end + 46, k = 0; s < d.sB - 8; s += 46) ramp(s, k++);
      }
      if (lights && (!di || bi === 13)) {
        const fk = []; for (let i = 0; i + 1 < K.length; i++) { const [s0, y0] = K[i], [s1, y1] = K[i + 1], n = Math.max(1, Math.ceil((s1 - s0) / 45)); for (let j = 0; j < n; j++) fk.push([s0 + (s1 - s0) * j / n, y0 + (y1 - y0) * j / n]); } fk.push(K[K.length - 1]);
        if (bi === 18) fk.splice(0, fk.findIndex(([s]) => s > -12)); // south of that the slab is inside the hill
        for (const sg of S) {
          let rimPath = fk;
          if (d.bays) {
            const i=+(sg>0), {edge}=d.bays[i];
            const knots = new Set([...edge.map(p=>p[0]),...d.exits[i],d.sB]);
            rimPath=parts.cut([...knots].sort((a,b)=>a-b).map(v=>[v,deckYAt(d,v)]),45);
          }
          for (const path of sides(sg,rimPath,d)) st(Gp, path, 0.12, 0.2, sg * (dhw - 0.25), lc, 1.25);
          st(Gp, rimPath, 0.1, Math.min(0.75, d.t * 0.4), sg * (dhw + 0.1), lc, -0.25);
        }
      }
      if (at.length) {
        // The Seongsu truss hangs below the deck and stands on short wall piers.
        for (const s of at) if (bi === 4 && s >= 124) parts.archPier(s); else if (bi === 24) parts.splayed(s, s === 580 || s === 760 ? deckYAt(d,s) - 9.4 : deckYAt(d,s) - d.t, s === 580 || s === 760); else if (bi === 12) parts.columns(s, deckYAt(d,s) - d.t); else bi === 16 ? parts.wallPier(s, deckYAt(d,s) - d.t - 10.4) : pier(s, deckYAt(d,s) - d.t - parts.haunch(s), d.w * (bi === 11 ? .86 : .72), twin);
        if (!L && bi !== 8 && bi !== 9 && bi !== 11) rPiers(d, twin, at.at(-1));
      }
    });

    // 복층 교량: 13 반포,잠수교(+달빛무지개분수), 18 청담대교(+7호선 워렌 트러스)
    if (L) {
      if (bi === 13) {
        rPiers(U, 1);
        run(225.8, L.sb - 7, 29.8, s => { // 29.8 m apart (satellite)
          const yU = deckYAt(U, s) - U.t; pier(s, deckYAt(L, s) - L.t, L.w * 0.82, 1);
          for (const sg of S) vp(Dp, s, sg * L.w * 0.36, deckYAt(L, s), yU, 2, 2.4, cS, 1.8, 2.2);
          vp(Dp, s, 0, yU - 1.2, yU, L.w * 0.86, 2.2, CD, U.w * 0.86, 2.4);
        });
        fountainGeo = jets(THREE, pt, ...JET, hw + .35, s => deckYAt(U, s) - .7);
      } else {
        // Cheongdam: no truss. Steel V legs carry the road over seven river piers 90 m apart, cables hold line 7 below it, and at both ends stand portals of round
        // columns. Section, spans and photograph: news.seoul.go.kr/citybuild/archives/208956 (pier 17.3 m high, 17 m wide on top, 15 m at the foot, rail 9.5 m
        // under the road, railway deck 3.2 m deep). The lean of the legs along the bridge is read off its long section, sizes of the portals are estimates.
        const yR = s => deckYAt(U, s), low = s => deckYAt(L, s) - L.t, leg = 0xb9c2c4, foot = 0xb9ad93;
        for (const s of pierStations(bi, U)) {
          if (s < 280 || s > 830) {
            for (const e of S) oct(Dp, ...(([x, , z]) => [x, z])(pt(s, e * 8, 0)), waterY - 4, yR(s) - U.t, 1.5, W);
            vp(Dp, s, 0, low(s) - 1.8, low(s), 15, 2.2, W); vp(Dp, s, 0, waterY - 4, waterY + 2.4, 21, 5, cS);
            continue;
          }
          const top = yR(s) - 17.1; oct(Dp, ...(([x, , z]) => [x, z])(pt(s, 0, 0)), waterY - 4, waterY + .3, 9, WD);
          vp(Dp, s, 0, waterY, top, 15, 6, foot, 17, 7); vp(Dp, s, 0, top, low(s), 8, 3.4, foot);
          for (const e of S) for (const k of S) {
            Ap(pt(s + k * 1.2, e * 7.1, top + .2), pt(s + k * 25, e * 7.1, yR(s + k * 25) - U.t), 2, 2, leg, 1, 0, 3, 2.6);
            as(pt(s + k * 30, e * 5, low(s + k * 30) + L.t), pt(s + k * 30, e * 5, yR(s + k * 30) - U.t), .22, W);
          }
        }
        run(-6, 60, 30, s => { for (const e of S) oct(Dp, ...(([x, , z]) => [x, z])(pt(s, e * 6.5, 0)), waterY - 4, low(s), 1.3, W); vp(Dp, s, 0, low(s) - 1.6, low(s), 14, 2, W); });
      }
    }

    // 27개 교량 고유 상징 구조물
    if (bi === 3) {
      // World Cup Bridge: one 100 m pylon tilted to 78 degrees (mediahub.seoul.go.kr/archives/2002118) in the median.
      // Station, footing and both cable rows from satellite pictures: one plane of cables, 12 close together behind
      // the pylon and 12 far apart over the 225 m main span. The side it leans to and its section are estimates.
      const sp = 413, H = 96, lS = -H / Math.tan(1.361), yp = deckYAt(U, sp), wp = (t, l = 0, dy = 0) => pt(sp + lS * t, l, yp + H * t + dy);
      oct(Dp, ...(([x, , z]) => [x, z])(pt(sp, 0, 0)), waterY - 4, waterY + 2.2, 15, WD);
      // Proportions of the shaft on the pier: commons.wikimedia.org/wiki/File:World_Cup_Bridge.jpg.
      vp(Dp, sp, 0, waterY + 2.2, yp - U.t, 15, 10, cS, 11, 9);
      for (let i = 0; i < 6; i++) {
        const t0 = i / 6, t1 = (i + 1) / 6;
        Ap(wp(t0, 0, -1), wp(t1, 0, -1), 3.6 - 1.2 * t0, 8.4 - 4.4 * t0, W, 1, ax, 3.6 - 1.2 * t1, 8.4 - 4.4 * t1);
        for (const sg of S) gs(wp(t0, sg * (1.85 - 0.6 * t0)), wp(t1, sg * (1.85 - 0.6 * t1)), 0.25, lc(sp));
      }
      gs(wp(1, 0, -1), pt(sp + lS - 0.6, 0, yp + H + 3), 1.4, 0xffffff);
      for (const [d0, d1] of [[-51, -105], [27, 196]]) for (let k = 0; k < 12; k++) {
        const f = k / 11;
        as(wp(.4 + f * .54), pt(sp + d0 + (d1 - d0) * f, 0, deckYAt(U, sp + d0 + (d1 - d0) * f) + 0.9), 0.3, W);
      }
    } else if (bi === 21) { // 올림픽대교: 88m 4각 성화 주탑. 케이블은 중앙 한 줄, 양쪽 12개씩 (encykorea.aks.ac.kr/Article/E0038883), 주탑 위치는 위성 사진
      // The four legs run past the deck straight down to the river, bare concrete, with a block on top that carries the sculpture.
      // Proportions from a photograph of October 2022: commons.wikimedia.org/wiki/File:Olympic_Bridge2.jpg.
      const sm = 552, y0 = waterY, LG = 0x857a68, yd = deckYAt(U, sm);
      vp(Dp, sm, 0, yd - U.t - 3.2, yd - U.t, U.w + 8, 5, LG); // cross beam between the legs
      for (const sx of S) for (const sl of S) {
        const foot = pt(sm + sx * 21, sl * (hw + 6), y0 - 4), head = pt(sm + sx * 3.4, sl * 3.4, y0 + 66), rest = pt(sm + sx * 21, sl * (hw + 6), y0 + 1.6);
        vp(Dp, sm + sx * 21, sl * (hw + 6), y0 - 4, y0 + 1.6, 9, 9, WD);
        Ap(rest, head, 4.4, 4.4, LG, 1, 0, 3, 3); gs(rest, head, 0.25, 0xffdb85);
      }
      vp(Ap, sm, 0, y0 + 63, y0 + 76, 8.4, 8.4, LG, 11, 11);
      vp(Ap, sm, 0, y0 + 76, y0 + 88, 6.2, 6.2, GD, 1.4, 1.4);
      vp(Gp, sm, 0, y0 + 76.5, y0 + 89, 5.6, 5.6, 0xffe073, 1.6, 1.6);
      for (const dir of S) for (let k = 0; k < 12; k++) {
        const f = k / 11, s = sm + dir * (20 + f * 112); as(pt(sm + dir * 3.6, 0, y0 + 60 + f * 14), pt(s, 0, deckYAt(U, s) + 0.9), 0.32, W);
      }
    } else if (bi === 0) { // 방화대교: 540m 오렌지레드 3경간 연속 아치 트러스
      const y = s => deckYAt(U, s);
      truss(sm - 270, sm + 270, s => y(s) + 0.3, s => { const d = Math.abs(s - sm); return d <= 90 ? y(s) + 16 + 32 * Math.cos(d / 90 * 1.57) : y(s) + 6 + 10 * (0.5 + 0.5 * Math.cos(Math.min(1, (d - 90) / 180) * 3.14)); }, hw - 0.7, 0xa02a10, 15, 1, 1);
    } else if (bi === 4) { // 성산대교: 다경간 반달(초승달) 강철 아치 리브 + 방사형 브레이싱. 리브는 주황빛 붉은색 (2022년 10월 사진)
      const RD = 0xa03a20; // repainted, photograph of October 2022: commons.wikimedia.org/wiki/File:Seongsan_Bridge1.jpg
      const bot = s => deckYAt(U, s) - U.t, foot = waterY + ARCH_FOOT, yl = (p, s) => foot + (bot(s) - foot - .7) * (p ** 0.72), yu = (p, s) => bot(s) - 4.2 + 3.2 * p;
      run(124, 900, 120, s0 => { // on the real piers
        for (const sg of S) for (let i = 0; i < 12; i++) {
          const t0 = i / 12, t1 = (i + 1) / 12, sa = s0 + 120 * t0, sb = s0 + 120 * t1, lt = sg * (hw - 1.2), p0 = 4 * t0 * (1 - t0), p1 = 4 * t1 * (1 - t1);
          const L0 = pt(sa, lt, yl(p0, sa)), L1 = pt(sb, lt, yl(p1, sb)), U0 = pt(sa, lt, yu(p0, sa)), U1 = pt(sb, lt, yu(p1, sb));
          Ap(L0, L1, 1.3, 1.7, RD); Ap(U0, U1, 0.65, 0.7, RD); as(L0, pt(sa, lt, bot(sa)), 0.4, RD); as(i & 1 ? U0 : L0, i & 1 ? L1 : U1, 0.35, RD);
          // Estimated amber wash on the ribs and their adjoining braces.
          const edge = lt + sg * .7, l = pt(sa,edge,yl(p0, sa)), r = pt(sb,edge,yl(p1, sb));
          const u = pt(sa,edge,yu(p0, sa)), v = pt(sb,edge,yu(p1, sb));
          gs(l,r,.72,0x953518);
          gs(u,v,.5,0xb35011);
          if (i<4 || i>7) {
            gs(l,pt(sa,edge,bot(sa)),.33,0xd7650c);
            gs(i&1 ? u : l,i&1 ? r : v,.3,0xeb7419);
          }
          if (i === 2 || i === 10) vp(Gp, sa, edge, yu(p0, sa)-.23, yu(p0, sa)+.23, .42, .42, 0xffd389);
        }
      });
    } else if (bi === 7) {
      // Seogang Bridge over the northern channel. The approaches carry
      // their own road surfaces. Follow the midpoint of both 501 lines
      // (NGII, data-hdmap) across the six lanes. The 150 m span
      // (news.seoul.go.kr/safe/archives/744). Springings from aerial
      // images, rise, profiles and colours estimated from photographs
      // (Commons: Seogang_Bridge_Seoul.jpg, Seoul-3215895.jpg).
      const start = 949, y = 24.04, red = 0xb3241e;
      const centre = s => -1.2 - .0008 * (s - start) - offsetAt(b.curve,s);
      const spring = (s, g, h) => pt(s, centre(s) + 16.2 * g, h);
      const rib = (t, g, l = 0, h = 0) => {
        const s = start + 150 * t, p = 4 * t * (1 - t);
        return pt(s, centre(s) + g * (16.2 - 14.2 * p) + l, y + 34 * p + h);
      };
      seogang = { at:decks.cuts.length, faces:[] };
      // Shared sections close the wedges left by separate straight beams.
      for (const g of S) {
        const first = An();
        let prev;
        for (let i = 0; i <= 24; i++) {
          const t = i / 24, h = .88 * Math.hypot(1, (1 - 2 * t) * 136 / 150);
          const ring = [rib(t,g,.74,h), rib(t,g,-.74,h), rib(t,g,-.74,-h), rib(t,g,.74,-h)];
          if (prev) for (let k = 0; k < 4; k++) {
            const j = (k + 1) % 4;
            Aq(prev[k], ring[k], ring[j], prev[j], k === 0 ? 0xc73524 : k === 2 ? 0x821719 : red);
          }
          prev = ring;
        }
        seogang.faces.push([first,An()]);
        // The crossed hangers end on the pale outer tie, beyond the walk.
        Ap(spring(start,g,y-.53), spring(start+150,g,y-.53), 1.64, 2.22, 0xd3d1c8, 1);
        for (let i = 2; i <= 14; i++) for (const dir of S) {
          const t = i / 16;
          as(rib(t,g), spring(start + 150*t + dir*12, g, y+.5), .13, 0x4a4242);
        }
        const seat = s => pt(s, centre(s) + 13.76*g, y-1.04);
        Dp(seat(start), seat(start+150), 3.62, 1.38, C, 1);
      }
      const crown = An();
      for (const i of [6, 9, 15, 18]) Ap(rib(i/24,1), rib(i/24,-1), 1.38, 1.15, red);
      seogang.faces.push([crown,An()]);
      // Two piers at each springing leave the water clear between them.
      for (const s of [start, start+150]) {
        const mid = centre(s);
        for (const g of S) {
          const l = mid + 10.6*g;
          vp(Dp,s,l,waterY-.3,waterY+1.1,5.2,5.3,CD);
          vp(Dp,s,l,waterY+1.1,y-4.4,3.45,3.2,C);
          vp(Dp,s,l,y-4.4,y-2.82,3.45,3.2,C,9.2,3.85);
        }
        Dp(pt(s,mid-16.89,y-2.26), pt(s,mid+16.89,y-2.26), 3.85, 1.12, CD, 1);
      }
      // Close the narrow slot between the independently streamed halves.
      const sill = s => pt(s,centre(s),y-.45);
      Dp(sill(U.sB),sill(1139),3.1,.55,CD,1);
    }
    // Yanghwa: one white lattice arch over each carriageway, north of Seonyudo where 112 m of the old bridge and two piers
    // were taken out in 2010 and 2011 (encykorea.aks.ac.kr/Article/E0035875). Place and lattice from satellite pictures, rise estimated.
    else if (bi === 5) for (const sg of S) basket(565, 720, sg * 6.9, 6.5, 17, 1.6, W, 20, 4, 1.1);
    // Guri Amsa: half through arch. Two white ribs spring from the river piers 9 m below the road, pass its edges and lean in over it with
    // five cross beams. The part over the road is 157 m long and 28 m high, the span 180 m (news.seoul.go.kr/safe/archives/29932,
    // photographs /citybuild/archives/220557 and 216332). From the same piers struts rise outwards to the girders. Sections estimated.
    else if (bi === 24) {
      const y = s => deckYAt(U, s), rib = (g, i) => { const t = i / 20, p = 4 * t * (1 - t); return pt(580 + 180 * t, g * (hw + 1.4 - 8.6 * p), y(580 + 180 * t) - 8.8 + 36.8 * p); };
      for (const g of S) {
        for (let i = 0; i < 20; i++) {
          Ap(rib(g, i), rib(g, i + 1), 1.7, 2.4, W);
          if (lights && i > 1 && i < 18) gl(rib(g, i), rib(g, i + 1), 1, lc(580 + 9 * i));
          if (i > 2 && i < 18) as(rib(g, i), pt(580 + 9 * i, g * (hw - .3), y(580 + 9 * i)), .2, W);
        }
        for (const [s, k] of [[580, -1], [760, 1]]) for (let i = 0; i < 6; i++) {
          const at = j => pt(s + k * 38 * j / 6, g * (hw + 1.4 - 2.6 * j / 6), y(s + k * 38 * j / 6) - U.t + .4 - 7 * (1 - j / 6) ** 1.8);
          Ap(at(i), at(i + 1), 1.7, 2.2 - .14 * i, W);
        }
      }
      for (const i of [5, 7, 10, 13, 15]) as(rib(1, i), rib(-1, i), 1.2, W);
    }
    // 노들섬 남쪽 수로에만 백색 아치. 공식 전경 nodeul.org/about/ 및 지형 기준, 간격과 높이는 추정.
    else if (bi === 11) { for (const sg of S) run(16, 400, 64, s => arch(s, s + 64, 12, W, 10, 0, false, sg*13.6)); }
    else if (bi === 12) { // 동작대교: 4호선 위 하늘색 80 m 아치 12개 (위치, 폭, 색은 위성 사진, 높이는 추정) + 남단 노을,구름카페
      // Pale blue arches on sky blue girders: commons.wikimedia.org/wiki/File:Dongjak_Bridge2.jpg.
      const rail = s => deckYAt(U, s) + .6, sky = 0x6fa6bd;
      const bed = parts.cut(U.grade,150);
      if (U.bays && lines) {
        // Shared steel and concrete bed. Its top has metre coordinates
        // along Line 4 for the fastenings and ties. No coincident faces.
        const w = 4.4, col = 0x1b1c1d;
        const P = ([s,y],l,h=.85) => pt(s,l,y+h);
        for (let i=1; i<bed.length; i++) {
          const a=bed[i-1], z=bed[i];
          Dq(P(a,w),P(z,w),P(z,-w),P(a,-w),col,[0,1,0],
            [5*ROAD+w,a[0],5*ROAD+w,z[0],5*ROAD-w,z[0],5*ROAD-w,a[0]]);
          for (const e of S) Dq(P(a,w*e),P(a,w*e,0),P(z,w*e,0),P(z,w*e),col,[nx*e,0,nz*e]);
        }
        for (const e of S) {
          const end = e<0 ? bed[0] : bed.at(-1);
          Dq(P(end,w),P(end,-w),P(end,-w,0),P(end,w,0),col,[b.ux*e,0,b.uz*e]);
        }
      } else railBed(bed, 4.4, .85, 2.4, 0x1b1c1d);
      for (let k = 0; k < 12; k++) {
        const a = 117 + 80 * k, z = a + 80;
        basket(a + 1, z - 1, 0, 5.2, 13, .5, sky, 10, 1, .8, rail);
        for (const sg of S) Ap(pt(a, sg * 5.2, rail(a) - .1), pt(z, sg * 5.2, rail(z) - .1), .6, 1.3, sky);
      }
      if (U.bays) {
        // These large concrete parts stand beyond the deck shadow.
        // Keep them together so the sun sees them without a new draw.
        decks.bankStart = Dn();
        parts.bankPiers(U);
        dongjakTowers({ pt, deck: U, deckYAt, offsetAt, quad: Dq, bar: Dp, glazing: Aq, glow: Gp, ax });
        decks.bankEnd = Dn();
      }
    } else if (bi === 16) {
      // Deck truss: the road runs on top, 120 m spans, an arched lower chord. Depths of 12.6 m over the piers and 6 to 7 m
      // in the span were measured on a 2022 photograph (commons.wikimedia.org/wiki/File:Seongsu_Bridge3.jpg, Glabb, CC BY-SA 4.0), to about 1 m.
      const p0 = U.sa + 40, a = 132, z = p0 + 600, y = s => deckYAt(U, s) - U.t - .35;
      const foot = s => { const p = Math.abs(((s - p0) / 120 + .5) % 1 - .5) * 2; return y(s) - 4 - 6 * (1 - p) ** 4; };
      truss(a, z, foot, y, hw - .7, 0x93360a, 6);
      for (let s = p0; s < z; s += 120) for (const e of S) { const v = Math.max(s, a), q = s + 120; gl(pt(v, e * (hw - .1), y(v)), pt(q, e * (hw - .1), y(q)), -.6, lc(s)); }
      for (let s = a; s <= z; s += 12) as(pt(s, hw - .7, y(s)), pt(s, .7 - hw, y(s)), .4, 0x6e2210);
      for (let s = p0 + 48; s < z; s += 24) for (const e of S) as(pt(s, e * (hw - .7), foot(s)), pt(s + 24, -e * (hw - .7), foot(s + 24)), .28, 0x6e2210);
    }
    else if (bi === 15) { // 동호대교: 3호선 위 주황색 80 m 트러스 6개 (위치와 색은 위성 사진, 높이는 추정)
      railBed(dk(U), 5.4, 0.45, 2.8);
      for (let k = 0; k < 6; k++) {
        const a = 387.5 + 80 * k, z = a + 79; // Slanted end posts, one bay long.
        truss(a, z, deckY + 0.5, s => Math.min(s - a, z - s) < 1 ? deckY + 0.6 : deckY + 10.5, 5.5, 0x9b4310, 13.2, 1, 1);
      }
    }
    else if (bi === 10) run(U.sa + 30, U.sb - 132, 112, s0 => truss(s0, s0 + 112, deckY + 0.2, s => deckY + 7.5 + 6.5 * Math.cos((s - s0 - 56) / 56 * 1.45), hw - 0.6, WD, 14, 1));
    else if (bi === 6 || bi === 1) truss(U.sa + 26, U.sb - 26, deckY + 0.2, () => deckY + 10, hw - 0.6, bi === 6 ? ST : C, 15, 1);
    else if (bi === 23) for (const sg of S) vp(Dp, sm, sg * (hw + 2.2), deckY - 1.2, deckY, 5, 26, cS, 5.2, 26);
  };
  // Deck and steel share one draw apiece, with independent extents.
  const multi = !!(renderer?.isWebGLRenderer && renderer.extensions?.has?.('WEBGL_multi_draw'));
  const decks = { cuts: [], axes: [], multi, bankStart:0, bankEnd:0 }, trusses = { cuts: [], axes: [], multi };
  lib.G.HAN_BRIDGE_PROFILES.forEach((b, bi) => {
    const d = Dn(), a = An(), len = Math.hypot(b.ux, b.uz), ux = b.ux / len, uz = b.uz / len;
    build(b, bi);
    Db(d, decks, ux, uz);
    Ab(a, trusses, ux, uz);
  });

  const deckMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.02, envMapIntensity: 0.25 }); // 청크 도로 mats.road와 같은 반사(r .94, mt .02, ev .25)
  if (H._hanWater?.concrete) {
    const concrete = H._hanWater.concrete;
    deckMat.onBeforeCompile = shader => {
      shader.uniforms.riverLevel = { value: waterY };
      shader.uniforms.riverClock = waterMat.uniforms.uF;
      // uv.x above ROAD / 2 is a roadway, path or track bed. Small positive values give plain colour. Everything else is a wall, a soffit or a cap, see han-parts.js.
      shader.vertexShader = 'varying vec3 vCast;\n' + shader.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>\nbool plan=abs(normal.y)>.7;\nvCast=vec3(uv.x<0. ? -uv.x : plan ? position.x : dot(position.xz,vec2(-normal.z,normal.x)),plan ? position.z : position.y,uv.x>0. ? 0. : 1.+uv.y+(plan ? 8. : 0.));\nif(uv.x>${ROAD / 2}.){float channel=floor(uv.x/${ROAD}.+.5);vCast=vec3(uv.x-channel*${ROAD}.,uv.y,-channel);} else if(uv.x<0. && uv.y<0.)vCast=vec3(-uv.x,position.y,-uv.y);`);
      shader.fragmentShader = concrete[0] + shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\n' + concrete[1] + ROADWAY).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + concrete[2]);
    };
    deckMat.customProgramCacheKey = () => 'cast-concrete';
  }
  const accentMat = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: new THREE.Color(0xffe4b8), emissiveIntensity: 0, roughness: 0.5, metalness: 0 });
  // Paint is a dielectric. Fading, streaks and rust come from the shader.
  if (H._hanWater?.concrete?.[3]) {
    const [head, , rough, paint] = H._hanWater.concrete;
    accentMat.onBeforeCompile = shader => {
      shader.uniforms.riverLevel = { value: waterY };
      shader.uniforms.riverClock = waterMat.uniforms.uF;
      shader.vertexShader = 'varying vec3 vCast;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCast=position;');
      shader.fragmentShader = head + shader.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nfloat castRough=.5;' + paint)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + rough);
    };
    accentMat.customProgramCacheKey = () => 'painted-steel';
  }
  const lightMat = beams ? new THREE.ShaderMaterial({
    uniforms:{uF:waterMat.uniforms.uF}, vertexShader:beams[0], fragmentShader:beams[1],
    vertexColors:true, transparent:true, side:THREE.DoubleSide, forceSinglePass:true,
    blending:THREE.AdditiveBlending, depthWrite:false
  }) : new THREE.MeshBasicMaterial({ vertexColors: true });
  const fountainMat = jetMat(THREE, waterY);

  const addM = (g, m, o) => { if (!g) return null; const x = Object.assign(new THREE.Mesh(g, m), o); group.add(x); return x; };
  let shade;
  const steel = Ag();
  const surface = Dg(false,(deck,uv,ix) => { shade=deckShadow(deck,uv,ix,decks,seogang,steel); });
  const deckMesh = addM(surface, deckMat, { receiveShadow: true, name: 'han-bridge-decks' });
  if (shade) group.add(shade);
  // Cross beams, brackets, bearings, railing posts and pipes of the two nearest bridges. One draw call, and none away from the river.
  const emptyNear = new THREE.BufferGeometry();
  const nearMesh = addM(emptyNear, deckMat, { receiveShadow: true, name: 'han-bridge-near', visible: false });
  let nearKey = '', nx0 = 1e9, nz0 = 1e9;
  // The brackets and railings here are built for one pair of bridges.
  // They share no attributes with the permanent deck. Never read their
  // arrays back from storage after leaving this stretch.
  const retireNear = g => {
    if (g === emptyNear) return;
    globalThis.__koopRest?.discard?.(g);
    g.dispose();
  };
  const nearAt = (x, z) => {
    if (disposed) return;
    if (Math.hypot(x - nx0, z - nz0) < 15) return;
    nx0 = x; nz0 = z;
    const list = near.map(([b, p], i) => {
      const d = b.decks[0], s = Math.min(d.sB, Math.max(d.sA, (x - b.x1) * b.ux + (z - b.z1) * b.uz));
      return [Math.hypot(b.x1 + b.ux * s - x, b.z1 + b.uz * s - z), i, p, p.station?.(x,z)];
    }).filter(v => v[0] < 900).sort((a, z) => a[0] - z[0]).slice(0, 2), key = list.map(v => v[1]+':'+(v[3]??'')).sort().join();
    if (key === nearKey) return;
    let g = null;
    const spans = { cuts: [], axes: [], bySpan: true };
    if (list.length) {
      const [q, pr, geo, n, box] = mkBuf(1, 1, 36e3);
      for (const [,i,parts,station] of list) {
        const [b,,sides] = near[i], start = n();
        parts.detail(sides, q, pr, station);
        const len = Math.hypot(b.ux,b.uz);
        box(start, spans, b.ux/len, b.uz/len);
      }
      g = geo(true);
    }
    const previous = nearMesh.geometry;
    nearMesh.geometry = g || emptyNear;
    nearMesh.visible = !!g;
    nearKey = key;
    retireNear(previous);
    // Only submit the visible length of the railing and brackets.
    // One continuous range keeps picking intact and needs no batch textures.
    if (g) viewRuns(THREE, nearMesh, new Float32Array(spans.cuts), false, new Float32Array(spans.axes));
  };
  const steelMesh = addM(steel, accentMat, { receiveShadow: true });
  function clip(mesh, ranges) {
    viewRuns(THREE, mesh, new Float32Array(ranges.cuts), multi, new Float32Array(ranges.axes));
  }
  clip(deckMesh, decks);
  if (steelMesh) clip(steelMesh, trusses);
  const ribbons = { cuts: [], axes: [] };
  if (beams) Gb(0, ribbons, 1, 0);
  const lightMesh = addM(Gg(), lightMat, { name: 'han-bridge-lights', visible: false, renderOrder: 2 });
  if (beams && lightMesh) limitBeams(lightMesh, new Float32Array(ribbons.cuts));
  const fountainMesh = addM(fountainGeo, fountainMat, { name: 'banpo-rainbow-fountain', visible: false, renderOrder: 2 });
  scene.add(group); warmHidden(lightMesh); warmHidden(fountainMesh);

  let disposed = false;
  return {
    group, nearAt, inletAt, bridgeCount: H.HAN_BRIDGES.length, litBridgeCount: litN, lightMesh, fountainMesh, deckHeightAt, spine: pts, waterY, // spine [x, z, 폭]: public/swim 한강 판정
    dispose() {
      if (disposed) return;
      disposed = true;
      retireNear(nearMesh.geometry);
      nearMesh.geometry = emptyNear;
      nearMesh.visible = false;
      shade?.material.dispose();
      group.traverse(o => { if (o.isMesh) o.geometry.dispose(); });
      [waterMat, deckMat, accentMat, lightMat, fountainMat].forEach(x => x?.dispose());
      scene.remove(group);
    },
    update(elapsed, sunDir, todId, lowSpec = false, weather, shade = 0) {
      if (disposed) return;
      // Three collects visible meshes before any mesh's onBeforeRender.
      // Pick the local railings here so the first frame has the right
      // geometry and a reflection cannot replace it during a draw.
      if (eye) nearAt(eye.x, eye.z);
      const t = Number.isFinite(elapsed) ? elapsed : 0;
      const u = waterMat.uniforms, night = todId === 'night', dusk = todId === 'sunset', lv = lowSpec && !beams ? 0 : night ? 1 : dusk ? 0.55 : 0;
      // The sky probe is replaced on time, weather and quality transitions.
      const probe = scene.environment, rain = weather?.wet || 0;
      u.uRiverSky.value = probe?.isPMREMTexture && probe.isCubeTexture ? probe : null;
      u.uRiverLight.value.set(+!!u.uRiverSky.value, lowSpec ? 0 : rain, Math.max(rain, weather?.snow || 0, weather?.cloudO || 0));
      u.uF.value.set(t, (dusk ? 1.85 : night ? .6 : 1.05) * (1 - .43 * shade), lv);
      fountainMat.uniforms.uT.value = t;
      if (lightMesh) { lightMesh.visible = lv > 0; lightMat.color?.setScalar(night ? 1 : 0.72); }
      if (fountainMesh) {
        const G = globalThis.__game, on = fountainOn(Date.now(), G?.hour ?? G?.clockH?.(), /rain|snow/.test(G?.weather?.mode));
        fountainMesh.visible = !lowSpec && (on < 0 ? lv > 0 : on > 0);
        u.uBanpo.value.z = Number(fountainMesh.visible);
        fountainMat.uniforms.uA.value = .9; fountainMat.uniforms.uN.value = night ? 1 : dusk ? .6 : 0;
      }
      if (sunDir) u.uL.value.copy(sunDir);
      const pal = night ? [0x071324, 0x102542, 0x1c365c, 0x8ab2eb, 0.14] : dusk ? [0x2c3644, 0x41505f, 0xa9b0bc, 0xffd280, 0.08] : [0x3a5f62, 0x52787a, 0xb3c8d2, 0xfff7e2, 0]; // 낮: 실제 한강처럼 탁한 청회녹색(예전 남색은 바다 같았음)
      for (let i = 0; i < 4; i++) u.uC.value[i].setHex(pal[i]);
      accentMat.emissiveIntensity = pal[4];
    },
  };
}
return { buildHanRiverSystem };
}
