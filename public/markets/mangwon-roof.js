// The covered streets of Mangwon market and World Cup market: roof, posts, crossings, side walls over the shops, painted floor. One mesh for the street the player is near.
//   Looked at (not copied): Kakao Map road view inside both markets, 2026-06-26, 2026-07-13 and 2026-07-24. Mangwon: yellow-green steel, a milky barrel vault over the middle and flat cream slats
//   to both sides, a round glass dome where 포은로6길 and 포은로8길 cross, louvres and flower panels over the mouths, green floor with a winding orange band. World Cup: sky blue arches under clear
//   and milky sheets, louvre walls with blue stripes, tall eight sided crossings, large fans, green block paving with footballs. Heights and spacings are judged by eye (추정).
import { DOMES, MOUTHS, SHOPS, frame, shops } from './mangwon-plan.js';
import { cheer, dark, plate, screen, welcome } from './mangwon-signs.js';
const { PI, sin, cos, hypot, min, max, abs, round, ceil } = Math;
const lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
// what a face is: the painter in the shader
export const KIND = { plain: 0, lawn: 1, block: 2, slats: 3, glass: 4, louvre: 5, flower: 6, wood: 7, ball: 8, clear: 9, lamp: 10, corrugated: 11, duct: 12, brick: 13, field: 14 };
const LIME = lin(0xa3a448), LIME_D = lin(0x878c38), CREAM = lin(0xe6e0cc), WHITE = lin(0xf2f0ea), SKY = lin(0x4f93b4), SKY_D = lin(0x2f6f92), GREY = lin(0xb9bcb8), DARK = lin(0x2c2e30), IVORY = lin(0xded6bf), GLOW = [1, .97, .88];

/** Collects faces. P: position from O, uv in metres, k: kind, c: linear colour */
export function mesher(O) {
  const P = [], N = [], C = [], U = [], K = [], I = [], v = (p, n, c, u, w, k) => { P.push(p[0] - O[0], p[1] - O[1], p[2] - O[2]); N.push(n[0] * 127, n[1] * 127, n[2] * 127); C.push(min(255, c[0] * 255), min(255, c[1] * 255), min(255, c[2] * 255)); U.push(u, w); K.push(k); return P.length / 3 - 1; };
  const nrm = (a, b, c) => { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], p = c[0] - a[0], q = c[1] - a[1], r = c[2] - a[2], n = [y * r - z * q, z * p - x * r, x * q - y * p], l = hypot(...n) || 1; return n.map(t => t / l); };
  const M = {
    get triangles() { return I.length / 3; },
    /** four corners in a ring. uv: [u0, v0, u1, v1] metres, or by itself */
    quad(a, b, c, d, col, k = 0, uv) { const n = nrm(a, b, d), w = hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), h = hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]), q = uv ? uv.length > 4 ? uv : [uv[0], uv[1], uv[2], uv[1], uv[2], uv[3], uv[0], uv[3]] : [0, 0, w, 0, w, h, 0, h], i = v(a, n, col, q[0], q[1], k); v(b, n, col, q[2], q[3], k); v(c, n, col, q[4], q[5], k); v(d, n, col, q[6], q[7], k); I.push(i, i + 1, i + 2, i, i + 2, i + 3); },
    tri(a, b, c, col, k = 0, uv = [[0, 0], [1, 0], [0, 1]]) { const n = nrm(a, b, c), i = v(a, n, col, ...uv[0], k); v(b, n, col, ...uv[1], k); v(c, n, col, ...uv[2], k); I.push(i, i + 1, i + 2); },
    /** a round or square bar between two points */
    bar(a, b, r, col, k = 0, seg = 4, r2 = r) {
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = hypot(...d), t = d.map(q => q / L), h = abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0], e = [t[1] * h[2] - t[2] * h[1], t[2] * h[0] - t[0] * h[2], t[0] * h[1] - t[1] * h[0]], l = hypot(...e); e.forEach((q, i) => { e[i] = q / l; }); const f = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]];
      if (seg === 4) { const q = PI / 4, W = r * 1.4142; for (let i = 0; i < 4; i++) { const p = (s, o) => o.map((g, j) => g + W * (cos(q + s * PI / 2) * e[j] + sin(q + s * PI / 2) * f[j])); M.quad(p(i, a), p(i + 1, a), p(i + 1, b), p(i, b), col, k, [0, 0, 2 * r, L]); } return; }
      const base = P.length / 3; for (let i = 0; i <= seg; i++) { const g = i / seg * 2 * PI, n = e.map((q, j) => cos(g) * q + sin(g) * f[j]); v(a.map((q, j) => q + n[j] * r), n, col, i / seg * 2 * PI * r, 0, k); v(b.map((q, j) => q + n[j] * r2), n, col, i / seg * 2 * PI * r, L, k); }
      for (let i = 0; i < seg; i++) { const o = base + i * 2; I.push(o, o + 2, o + 3, o, o + 3, o + 1); }
    },
    /** any box: middle of its foot, turned by yaw (0 looks to +z). w along, d deep. skip: 'b' no bottom */
    box(x, y, z, yaw, w, h, d, col, k = 0, skip = '') {
      const s = sin(yaw), c = cos(yaw), p = (a, b, e) => [x + c * a + s * e, y + b, z - s * a + c * e], a = w / 2, e = d / 2;
      M.quad(p(-a, 0, e), p(a, 0, e), p(a, h, e), p(-a, h, e), col, k, [0, 0, w, h]); if (!skip.includes('k')) M.quad(p(a, 0, -e), p(-a, 0, -e), p(-a, h, -e), p(a, h, -e), col, k, [0, 0, w, h]);
      M.quad(p(a, 0, e), p(a, 0, -e), p(a, h, -e), p(a, h, e), col, k, [0, 0, d, h]); M.quad(p(-a, 0, -e), p(-a, 0, e), p(-a, h, e), p(-a, h, -e), col, k, [0, 0, d, h]);
      if (!skip.includes('t')) M.quad(p(-a, h, e), p(a, h, e), p(a, h, -e), p(-a, h, -e), col, k, [0, 0, w, d]); if (!skip.includes('b')) M.quad(p(-a, 0, -e), p(a, 0, -e), p(a, 0, e), p(-a, 0, e), col, k, [0, 0, w, d]);
    },
    geometry(THREE) {
      const g = new THREE.BufferGeometry(), n = P.length / 3, N4 = new Int8Array(n * 4), C4 = new Uint8Array(n * 4); for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { N4[i * 4 + j] = round(N[i * 3 + j]); C4[i * 4 + j] = round(C[i * 3 + j]); } C4[i * 4 + 3] = K[i] * 10; }
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N4, 4, true)); g.setAttribute('aLook', new THREE.BufferAttribute(C4, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(U), 2)); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.computeBoundingSphere(); return g;
    },
  };
  return M;
}

const PAINT = `
varying vec4 vLook; uniform float uDay, uLit;
float mgH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float mgN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mgH(i),mgH(i+vec2(1,0)),f.x),mix(mgH(i+vec2(0,1)),mgH(i+1.),f.x),f.y);}
float mgL(float d,float w,float a){return 1.-smoothstep(w-a,w+a,abs(d));}
float mgGlow=0.; float mgAlpha=1.;
float mgBar(vec2 p,vec2 a,vec2 b,float w){vec2 q=p-a,d=b-a;float t=clamp(dot(q,d)/dot(d,d),0.,1.);return length(q-d*t)-w;}
// a football lying flat, seen from above; p in radii
vec3 mgBall(vec2 p,float a,out float m){
  float r=length(p);m=1.-smoothstep(1.-a,1.+a,r);float t=atan(p.x,p.y),s=6.2832/5.;float q=mod(t+s*.5,s)-s*.5;
  float pent=r*cos(q)-.27;float ink=1.-smoothstep(-a,a,pent);
  float q2=mod(t,s)-s*.5;vec2 c=vec2(sin(q2),cos(q2))*r;vec2 d=vec2(sin(q),cos(q))*r;
  float out5=max(.80-d.y*1.,abs(d.x)-.30+(1.-d.y)*.25);ink=max(ink,1.-smoothstep(-a,a,max(.74-d.y,abs(d.x)-.27)));
  float seam=mgBar(d,vec2(0.,.33),vec2(0.,.74),.012);seam=min(seam,mgBar(c,vec2(0.,.60),vec2(sin(s*.5)*.74,cos(s*.5)*.74)*vec2(.62,1.),.012));seam=min(seam,mgBar(c,vec2(0.,.60),vec2(-sin(s*.5)*.74,cos(s*.5)*.74)*vec2(.62,1.),.012));
  ink=max(ink,(1.-smoothstep(-a,a,seam)));ink=max(ink,smoothstep(.95-a,.95+a,r));
  return mix(vec3(.80,.81,.78),vec3(.022,.026,.024),ink);}
vec3 mgPaint(vec3 c,vec2 u,float k){
  vec2 w2=fwidth(u);float a=max(max(w2.x,w2.y),.0008)*.75;float far=smoothstep(.02,.12,a);
  float n=mgN(u*3.1)*.5+mgN(u*11.)*.3+mgN(u*37.)*.2,big=mgN(u*.45);
  if(k<.5)return c*(.93+.14*n);
  if(k<1.5){ // u.x: across from the middle, u.y: along. Green coat, orange band, arrows
    vec3 g=vec3(.038,.140,.085)*(.80+.34*big+.22*n);float mid=1.15*sin(u.y*.092)+.55*sin(u.y*.21+1.);float e=abs(u.x-mid)-(.92+.12*sin(u.y*.13));
    vec3 o=vec3(.42,.165,.045)*(.80+.30*big+.2*n);c=mix(o,g,smoothstep(-a,a,e+.02*(n-.5)));
    float cell=floor(u.y/14.);float ly=u.y-(cell+.5)*14.,lx=u.x-mid-.05;vec3 cream=vec3(.62,.60,.47)*(.82+.28*n);
    if(mod(cell,2.)<.5){float d=mgBar(vec2(lx,ly),vec2(0.,-.75),vec2(0.,.45),.07);d=min(d,mgBar(vec2(abs(lx),ly),vec2(0.,.75),vec2(.36,.32),.07));c=mix(c,cream,(1.-smoothstep(-a,a,d))*.85);}
    else{float sx=u.x-(mid>0.?-1.9:1.9);float d=mgBar(vec2(abs(sx),ly),vec2(0.,0.),vec2(.38,.38),.06);d=min(d,mgBar(vec2(abs(sx),-ly),vec2(0.,0.),vec2(.38,.38),.06));d=min(d,mgBar(vec2(sx,ly),vec2(0.,.55),vec2(0.,1.5),.06));c=mix(c,cream,(1.-smoothstep(-a,a,d))*.8);}
    // a worn track where people walk, wet and dirty at the counters, scuffs through to the grey ground
    float worn=smoothstep(.62,.86,mgN(u*vec2(4.6,1.7)+7.)*.5+mgN(u*17.)*.5)*(1.-smoothstep(1.4,2.6,abs(u.x)));c=mix(c,vec3(.13,.135,.12),worn*.4);
    c*=mix(1.,.62,smoothstep(2.1,3.1,abs(u.x))*(.6+.4*mgN(u*2.)));float seam=mgL(mod(u.y,6.),.006,a);return c*(1.-.35*seam);}
  if(k<2.5){ // blocks of 200 x 100 mm in green, laid in a basket weave with pale ones between
    vec2 q=u/.2,cell=floor(q),f=fract(q);float turn=mod(cell.x+cell.y,2.);vec2 b=turn<.5?vec2(f.x,fract(f.y*2.)):vec2(f.y,fract(f.x*2.));vec2 id=cell+vec2(0.,turn<.5?floor(f.y*2.)*.5:floor(f.x*2.)*.5+.25);
    float h=mgH(id*7.3),j=min(min(b.x,1.-b.x)*.2,min(b.y,1.-b.y)*.1);float joint=(1.-smoothstep(.003-a*.4,.004+a,j))*(1.-far);
    vec3 g=mix(vec3(.075,.20,.075),vec3(.15,.29,.125),h)*(.82+.3*n);g=mix(g,vec3(.10,.225,.09),far);g=mix(g,vec3(.40,.44,.33),step(.93,h)*.4*(1.-far));c=mix(g,vec3(.07,.085,.055),joint*.75);
    c*=mix(1.,.66,smoothstep(2.2,3.3,abs(u.x))*(.6+.4*mgN(u*2.)));return c*(.86+.28*big);}
  if(k<3.5){float f=fract(u.x/.115);float gap=mgL(f-.5,.075,a/.115)*(1.-smoothstep(.02,.06,a));c*=(.90+.12*mgH(vec2(floor(u.x/.115),3.)))*(.95+.1*n);c*=1.-.55*gap;c*=1.-.30*mgL(mod(u.y+floor(u.x/.115)*1.7,4.),.006,a);return c*(1.-.16*smoothstep(.55,.8,big));}
  if(k<4.5){float fr=max(mgL(mod(u.x+.6,1.2)-.6,.012,a),mgL(mod(u.y+.5,1.)-.5,.012,a));float dirt=.86+.10*big+.06*n;mgGlow=dirt*(1.-.45*fr);return c*dirt*(1.-.5*fr);}
  if(k<5.5){float f=fract(u.y/.15);float s=mix(smoothstep(0.,.75,f)*(1.-smoothstep(.86,.97,f)),.62,smoothstep(.04,.12,a));float bar=mgL(mod(u.x+.75,1.5)-.75,.022,a);c*=.42+.68*s;c=mix(c,c*.72,bar);mgGlow=.16*s;return c*(.90+.16*n);}
  if(k<6.5){float h=u.x/1.5,id=floor(h);vec2 q=vec2((fract(h)-.5)*1.5,u.y-.75);float t=mod(id,3.);vec3 b=t<.5?vec3(.50,.56,.03):t<1.5?vec3(.03,.33,.34):vec3(.18,.42,.05);b=mix(b,b*1.7,smoothstep(.1,.5,sin(u.y*5.+u.x*1.3)*.5+.5)*.5);
    vec2 o=q-vec2(.12*sin(id*3.),.1*cos(id*5.));float r=length(o),p=atan(o.x,o.y),pet=.42*(.55+.45*abs(cos(p*4.)));b=mix(b,vec3(.78,.80,.55),(1.-smoothstep(pet-a-.02,pet+a,r))*.8);b=mix(b,vec3(.7,.45,.03),1.-smoothstep(.09-a,.09+a,r));mgGlow=.5;return mix(b,vec3(.35,.36,.36),mgL(q.x-.75*sign(q.x),.03,a));}
  if(k<7.5){float f=fract(u.x/.09);float g=mgL(f-.5,.14,a/.09);c*=.80+.36*mgH(vec2(floor(u.x/.09),1.));c*=.86+.24*mgN(vec2(u.x*60.,u.y*2.));return c*(1.-.72*g*(1.-smoothstep(.03,.08,a)));}
  if(k<8.5){float m;vec3 b=mgBall(u,a,m);if(m<.5)discard;return b*(.78+.3*n);}
  if(k<9.5){mgAlpha=.30+.12*n;mgGlow=.35;return c;}
  if(k<10.5){mgGlow=2.;return c;}
  if(k<11.5){float s=.5+.5*sin(u.x*6.2832/.12);c*=mix(.70+.36*s,.88,smoothstep(.03,.07,a));return c*(.92+.12*n-.14*smoothstep(.6,.85,big));}
  if(k<12.5){float s=.5+.5*sin(u.y*6.2832/.035);c*=mix(.55+.6*s,.85,smoothstep(.006,.02,a));return c*(.86+.3*mgN(vec2(u.x*9.,floor(u.y/.035))));}
  if(k>13.5){vec3 g=mix(vec3(.012,.19,.075),vec3(.03,.10,.03),smoothstep(-.1,.1,sin(u.x*.9+u.y*.55)));float l=min(min(abs(dot(u-vec2(1.6,4.4),normalize(vec2(.55,1.)))),abs(dot(u-vec2(6.3,2.),normalize(vec2(-.5,1.))))),abs(dot(u-vec2(7.4,3.2),normalize(vec2(1.,.62)))));mgGlow=.2;return mix(vec3(.42,.55,.40),g,smoothstep(.05-a,.06+a,l));}
  {vec2 q=u/vec2(.2,.067);float row=floor(q.y);q.x+=.5*mod(row,2.);vec2 f=fract(q);float j=max(mgL(f.x-.5+.5*sign(.5-f.x),.0,.0),0.);float e=min(min(f.x,1.-f.x)*.2,min(f.y,1.-f.y)*.067);float h=mgH(vec2(floor(q.x),row));c*=.70+.5*h;return mix(c*(.9+.2*n),vec3(.33,.30,.27),(1.-smoothstep(.004-a*.4,.005+a,e))*(1.-far)*.8);}
}`;
const MAIN = /void\s+main\s*\(\s*\)\s*\{/; // the build writes three's own shaders without the blanks
export function roofMaterial(THREE) {
  const U = { uDay: { value: 1 }, uLit: { value: 0 } }, m = new THREE.MeshStandardMaterial({ roughness: .78, metalness: 0, envMapIntensity: .55, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -60 });
  m.defines = { USE_UV: '' };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = 'attribute vec4 aLook;\nvarying vec4 vLook;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLook=aLook;');
    s.fragmentShader = s.fragmentShader.replace(MAIN, PAINT + '\nvoid main() {')
      .replace('#include <color_fragment>', 'float mgK=floor(vLook.a*25.5+.5);diffuseColor.rgb=mgPaint(vLook.rgb,vUv,mgK);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {vec3 al=diffuseColor.rgb;bool sheet=mgK>3.5&&mgK<4.5;float up=normalize(vNormal).y;
        if(mgK>9.5&&mgK<10.5)totalEmissiveRadiance+=al*mix(.55,3.2,uLit);
        else if(sheet)totalEmissiveRadiance+=al*mgGlow*(uDay*1.15+.05*uLit);
        else totalEmissiveRadiance+=al*(uDay*(mgK>.5&&mgK<2.5?.16:.24)+uLit*.8*vec3(1.,.90,.74))+al*mgGlow*uDay*.6;}`);
  };
  m.customProgramCacheKey = () => 'mangwon-roof-2';
  // the sun comes through the milky sheets, only what is solid throws a shadow
  const depth = new THREE.MeshDepthMaterial({ depthPacking: 3201, side: THREE.DoubleSide });
  depth.onBeforeCompile = s => { s.vertexShader = 'attribute vec4 aLook;\nvarying float vK;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvK=aLook.a;'); s.fragmentShader = 'varying float vK;\n' + s.fragmentShader.replace(MAIN, 'void main() {\nif(abs(vK*25.5-4.)<.4)discard;'); };
  depth.customProgramCacheKey = () => 'mangwon-roof-depth'; return { m, U, depth };
}

// ---- the two streets
const SPAN = 1.65;
export function buildRoof(M, id, y0) {
  const F = frame(id), L = F.length, W = id === 'mangwon', V = (s, off, y) => { const q = F.at(s, off); return [q.x, y0(q.x, q.z) + y, q.z]; }, H = s => { let t = 0; for (const k of [-6, -3, 0, 3, 6]) { const q = F.at(max(0, min(L, s + k))); t += y0(q.x, q.z) / 5; } return t; }, A = (s, off, y) => { const q = F.at(s, off); return [q.x, H(s) + y, q.z]; };
  const posts = [], solid = (s, off, r, h) => { const q = F.at(s, off); posts.push([q.x, q.z, r, H(s) + h]); };
  const inMouth = (s, side, pad = 0) => MOUTHS[id][side > 0 ? 0 : 1].some(([a, b]) => s > a + pad && s < b - pad), domes = DOMES[id], inDome = (s, r) => domes.some(d => abs(s - d) < r);
  // ribbon: a strip along the street between two (off, y) pairs
  const ribbon = (s0, s1, o0, h0, o1, h1, col, k, step = 3.3, flip, across) => { const n = max(1, ceil((s1 - s0) / step)); for (let i = 0; i < n; i++) { const a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n, w = hypot(o1 - o0, h1 - h0), p = [A(a, o0, h0), A(b, o0, h0), A(b, o1, h1), A(a, o1, h1)]; across ? M.quad(...p, col, k, [o0, a, o0, b, o1, b, o1, a]) : flip ? M.quad(p[1], p[0], p[3], p[2], col, k, [b, 0, a, w]) : M.quad(...p, col, k, [a, 0, b, w]); } };
  const beam = (s0, s1, off, y, w, h, col, step = 6.6) => { for (const [a, b, c, d] of [[off - w / 2, y, off + w / 2, y], [off + w / 2, y, off + w / 2, y + h], [off - w / 2, y + h, off - w / 2, y]]) ribbon(s0, s1, a, b, c, d, col, 0, step); };
  // ---- floor: 30 mm over the paving, following it
  for (let s = 0; s < L - .5; s += 2) { const e = min(L, s + 2), w = [-4.25, -1.4, 1.4, 4.25]; for (let i = 0; i < 3; i++) { const p = (t, o) => { const q = V(t, o, .03); return q; }; M.quad(p(s, w[i]), p(s, w[i + 1]), p(e, w[i + 1]), p(e, w[i]), WHITE, W ? KIND.lawn : KIND.block, [w[i], s, w[i + 1], e]); } }
  if (!W) for (const s of [5, 30, 50, 61.5, 80, 100.2, 118, 145]) { const r = s === 61.5 || s === 100.2 ? 1.35 : .85, y = .042; M.quad(V(s - r, -r, y), V(s - r, r, y), V(s + r, r, y), V(s + r, -r, y), WHITE, KIND.ball, [-1, -1, 1, 1]); }

  if (W) {
    const EV = 7.0, HW = 1.95, SP = 7.75, TOP = 9.05, OUT = 5.0, arc = q => { const t = PI * q; return [-cos(t) * HW, SP + sin(t) * (TOP - SP)]; }, R = 3.0;
    const runs = []; { let a = 0; for (const d of [...domes, L + R]) { runs.push([a, min(L, d - R)]); a = d + R; } }
    for (const [a, b] of runs) {
      const n = round((b - a) / SPAN), w = (b - a) / n;
      for (const q of [-1, 1]) {
        ribbon(a, b, q * HW * 1.12, EV, q * OUT, EV, CREAM, KIND.slats, 6.6, 0, 1);                        // flat cream slats to the house walls
        ribbon(a, b, q * HW * 1.12, EV, q * HW, SP, LIME, 0, 6.6); beam(a, b, q * HW * 1.12, EV - .14, .16, .2, LIME_D);   // the sloped yellow-green side of the light well
        ribbon(a, b, q * OUT, EV + .28, q * HW, EV + .4, GREY, 0, 12);                                // the roof sheets above, seen from outside
      }
      for (let i = 0; i < n; i++) { const s = a + i * w, e = s + w; for (let k = 0; k < 6; k++) { const [o0, h0] = arc(k / 6), [o1, h1] = arc((k + 1) / 6); M.quad(A(s, o0, h0), A(e, o0, h0), A(e, o1, h1), A(s, o1, h1), WHITE, KIND.glass, [s, k * .55, e, k * .55 + .55]); } }
      for (let i = 0; i <= n; i++) { const s = a + i * w; for (let k = 0; k < 8; k++) { const [o0, h0] = arc(k / 8), [o1, h1] = arc((k + 1) / 8); M.bar(A(s, o0, h0 - .05), A(s, o1, h1 - .05), i % 2 ? .032 : .05, LIME); } }
      for (const s of [a, b]) for (let k = 0; k < 6; k++) { const [o0, h0] = arc(k / 6), [o1, h1] = arc((k + 1) / 6); M.quad(A(s, o0, EV), A(s, o1, EV), A(s, o1, h1), A(s, o0, h0), IVORY, KIND.louvre, [o0, 0, o1, h1 - EV]); }   // the closed end of the vault
      for (const k of [.18, .36, .64, .82]) { const [o, h] = arc(k); beam(a, b, o, h - .06, .045, .045, LIME, 6.6); }
    }
    // the round dome in a flat eight cornered ceiling
    for (const d of domes) {
      const N = 32, RI = 2.65, RO = 7.2, at = (t, r, y) => { const x = cos(t) * r, z = sin(t) * r; return A(d + z, x, y); }, oct = t => RO * cos(PI / 8) / cos(((t % (PI / 4)) + PI / 4) % (PI / 4) - PI / 8), lim = t => min(oct(t + PI / 8), abs(sin(t)) > .01 ? 6.4 / max(.35, abs(sin(t))) : 99);
      const S = A(d, 0, 0)[1] - H(d);
      for (let i = 0; i < N; i++) {
        const a = i / N * 2 * PI, b = (i + 1) / N * 2 * PI, ra = abs(cos(a)) * 9 < 5 ? min(lim(a), 9) : lim(a), rb = abs(cos(b)) * 9 < 5 ? min(lim(b), 9) : lim(b);
        M.quad(at(a, RI, EV), at(b, RI, EV), at(b, rb, EV + .001), at(a, ra, EV + .001), CREAM, KIND.slats, [[a, RI], [b, RI], [b, rb], [a, ra]].flatMap(([t, r]) => [cos(t) * r, sin(t) * r]));
        M.quad(at(a, RI, EV), at(b, RI, EV), at(b, RI, EV + .45), at(a, RI, EV + .45), LIME_D, 0);
        for (let k = 0; k < 4; k++) { const f = k / 4 * PI / 2, g = (k + 1) / 4 * PI / 2; M.quad(at(a, RI * cos(f), EV + .45 + 1.5 * sin(f)), at(b, RI * cos(f), EV + .45 + 1.5 * sin(f)), at(b, RI * cos(g), EV + .45 + 1.5 * sin(g)), at(a, RI * cos(g), EV + .45 + 1.5 * sin(g)), k ? WHITE : IVORY, KIND.glass, [a * 2, k, b * 2, k + 1]); }
        if (i % 2 === 0) for (let k = 0; k < 4; k++) { const f = k / 4 * PI / 2, g = (k + 1) / 4 * PI / 2; M.bar(at(a, RI * cos(f), EV + .40 + 1.5 * sin(f)), at(a, max(.05, RI * cos(g)), EV + .40 + 1.5 * sin(g)), .028, IVORY); }
      }
      for (const r of [RI * cos(PI / 8), RI * cos(PI / 4)]) for (let i = 0; i < N; i++) { const h = EV + .4 + 1.5 * Math.sqrt(1 - (r / RI) ** 2); M.bar(at(i / N * 2 * PI, r, h), at((i + 1) / N * 2 * PI, r, h), .025, IVORY); }
    }
    // posts between the shops, every second one
    for (const q of [-1, 1]) { let last = -9; for (const [ss, w, b] of SHOPS[id]) if (Math.sign(ss) === q) { const s = abs(ss) - w / 2; if (s - last < 5.5) continue; last = s; const o = q * (b - 1.22); M.bar(V(s, o, 0), A(s, o, EV), .09, LIME, 0, 10); M.bar(A(s, o, EV - .5), A(s, q * 2.2, EV - .02), .05, LIME); solid(s, o, .1, EV); } }
  } else {
    // World Cup: arches of two tubes with struts, clear and milky sheets on purlins
    const HW = 4.5, SP = 6.3, TOP = 8.7, arc = (q, r = 0) => { const t = PI * (.12 + .76 * q), c = cos(PI * .12), s0 = sin(PI * .12); return [-cos(t) / c * (HW - r), SP + (sin(t) - s0) / (1 - s0) * (TOP - SP) - r]; }, R = 5.4, N = 8, runs = [];
    { let a = 0; for (const d of [...domes, L + R]) { runs.push([a, min(L, d - R)]); a = d + R; } }
    for (const [a, b] of runs) {
      const n = round((b - a) / 3.3), w = (b - a) / n;
      for (let i = 0; i < n; i++) { const s = a + i * w, e = s + w; for (let k = 0; k < N; k++) { const [o0, h0] = arc(k / N), [o1, h1] = arc((k + 1) / N); M.quad(A(s, o0, h0), A(e, o0, h0), A(e, o1, h1), A(s, o1, h1), k === 3 || k === 4 ? WHITE : [.62, .74, .80], KIND.glass, [s, k * 1.2, e, k * 1.2 + 1.2]); } }
      for (let i = 0; i <= n; i++) {
        const s = a + i * w; let p = null; for (let k = 0; k <= N; k++) { const [o, h] = arc(k / N, .06), [u, g] = arc(k / N, .46), q = [A(s, o, h), A(s, u, g)]; if (p) { M.bar(p[0], q[0], .042, SKY); M.bar(p[1], q[1], .036, SKY); M.bar(k % 2 ? p[1] : p[0], k % 2 ? q[0] : q[1], .02, SKY_D); } p = q; }
        for (const q of [-1, 1]) { const o = q * 3.35; if (!inMouth(s, q, .4) || s < 5 || s > L - 3) { M.bar(V(s, o, 0), A(s, o, SP + .55), .075, SKY); solid(s, o, .1, SP); } M.bar(A(s, q * 3.35, SP - .02), A(s, q * HW, SP - .02), .05, SKY); }
      }
      for (const k of [.125, .25, .375, .5, .625, .75, .875]) { const [o, h] = arc(k, .1); beam(a, b, o, h - .04, .05, .07, SKY, 6.6); }
      for (const q of [-1, 1]) { beam(a, b, q * HW, SP - .1, .12, .2, SKY_D); beam(a, b, q * 3.35, SP + .1, .09, .14, SKY); }
      // the large wall fans
      for (let i = 1; i < n; i += 4) for (const q of [-1, 1]) { const s = a + (i + .5) * w, c = A(s, q * 3.2, 5.2), t = A(s + 1, q * 3.2, 5.2), u = [t[0] - c[0], 0, t[2] - c[2]]; ring(M, c, u, .42, .05, DARK); for (let k = 0; k < 5; k++) { const g = k * 2 * PI / 5 + i, h = g + .55, e = (x, r) => [c[0] + u[0] * cos(x) * r, c[1] + sin(x) * r, c[2] + u[2] * cos(x) * r]; M.tri(c, e(g, .37), e(h, .37), GREY); } M.bar(c, A(s, q * 3.2, 5.75), .03, DARK); M.bar(A(s, q * 3.2, 5.75), A(s, q * HW, 5.75), .03, DARK); }
    }
    // the tall eight sided crossings: posts, louvres with a blue stripe, a tent of milky sheets
    for (const d of domes) {
      const RR = 6.1, B = 4.9, T = 9.6, P = t => [cos(t) * RR, sin(t) * RR], at = (t, r, y) => A(d + sin(t) * r, cos(t) * r * .92, y);
      for (let i = 0; i < 8; i++) {
        const a = PI / 8 + i * PI / 4, b = a + PI / 4, end = i === 1 || i === 5;                       // the two sides the street runs through
        const lo = end ? 8.3 : B; for (const [h0, h1, c, k] of [[lo, end ? 9.0 : 6.4, IVORY, end ? KIND.glass : KIND.louvre], ...(end ? [[9.0, T, IVORY, KIND.louvre]] : [[6.4, 6.62, SKY_D, 0], [6.62, 8.0, IVORY, KIND.louvre], [8.0, 8.2, lin(0x7db4e0), 0], [8.2, T, IVORY, KIND.louvre]])]) M.quad(at(a, RR, h0), at(b, RR, h0), at(b, RR, h1), at(a, RR, h1), c, k, [0, h0, 4.6, h1]);
        for (const h of [lo, end ? 9 : 6.5, T]) M.bar(at(a, RR, h), at(b, RR, h), .07, SKY);
        const q = at(a, RR, 0); M.bar([q[0], q[1], q[2]], at(a, RR, T), .11, lin(0x6f9fb4)); posts.push([q[0], q[2], .12, H(d) + T]);
        M.tri(at(a, RR + .3, T), at(b, RR + .3, T), at(a, 0, T + 1.7), [.70, .78, .80], KIND.glass, [[0, 0], [4.8, 0], [2.4, 6]]); M.bar(at(a, RR, T), at(a, .1, T + 1.66), .05, SKY);
        M.bar(at((a + b) / 2, RR * .924, T), at((a + b) / 2, .1, T + 1.66), .03, SKY);
      }
    }
  }
  // ---- the corrugated canopy that runs over all shop signs, a shop at a time, with its front edge
  for (const [ss, w, b] of SHOPS[id]) { const s = abs(ss), q = Math.sign(ss), a = s - w / 2 - .02, e = s + w / 2 + .02, o = q * (b - 1.42), c = (round(ss) % 5 || W) ? CREAM : lin(0xc9b58a); ribbon(a, e, o, 3.42, q * (b + .1), 3.72, c, KIND.corrugated); ribbon(a, e, o, 3.33, o, 3.44, W ? lin(0xd3cbb4) : WHITE, 0); ribbon(a, e, o + q * .1, 3.40, q * b, 3.42, IVORY, 0); if (b > 3.6) ribbon(a, e, q * (b + .05), 3.72, q * (b + 1.1), 3.76, GREY, 0); }
  // ---- walls over the shops where no tall house stands, and over the mouths of side streets
  const up = (s0, s1, off, lo, hi, k, col) => { ribbon(s0, s1, off, lo, off, hi, col, k, 6.6); const n = max(1, round((s1 - s0) / 3.3)); for (let i = 0; i <= n; i++) M.bar(A(s0 + (s1 - s0) * i / n, off - Math.sign(off) * .05, lo), A(s0 + (s1 - s0) * i / n, off - Math.sign(off) * .05, hi), .04, W ? GREY : SKY); };
  const TOPW = W ? 7.0 : 6.3;
  for (const [ss, w, b, open] of SHOPS[id]) if (open) { const s = abs(ss), q = Math.sign(ss); if (W || !inDome(s, 4.5)) { up(s - w / 2, s + w / 2, q * (b + .35), 3.75, TOPW, KIND.louvre, IVORY); if (!W) ribbon(s - w / 2, s + w / 2, q * (b + .32), 4.9, q * (b + .32), 5.12, SKY_D, 0); } }
  for (const q of [1, -1]) for (const [a, b] of MOUTHS[id][q > 0 ? 0 : 1]) {
    if (b - a > 30) { for (const [x, y] of [[a, 72], [72, 90], [90, b - 5]]) if (y > x) { up(x, y, q * 4.55, 4.4, TOPW, KIND.louvre, IVORY); ribbon(x, y, q * 4.52, 4.9, q * 4.52, 5.12, SKY_D, 0); } continue; }
    if (inDome((a + b) / 2, 5) && !W) continue; const big = inDome((a + b) / 2, 5), o = q * (big ? 5.6 : 4.4), lo = 4.25; if (a < .5 || b > L - .5) continue;
    up(a, b, o, big ? 5.55 : lo, TOPW, KIND.louvre, IVORY); if (big) { up(a, b, o, lo, 5.55, KIND.flower, WHITE); for (const e of [a, b]) M.quad(A(e, q * 4.2, lo), A(e, o, lo), A(e, o, TOPW), A(e, q * 4.2, TOPW), IVORY, KIND.louvre); } beam(a, b, o, lo - .22, .2, .24, W ? LIME_D : SKY_D);
  }
  // ---- silver flexible ducts over the grills, up past the canopy and back to the wall
  for (const q of shops()) if (q.lane === id && /섬수산|망원틈새전|망원떡갈비/.test(q.name)) for (const k of [-.9, 0, .9]) { const b = q.side, S0 = q.s + k * min(1, q.w / 3), f = q.back, P0 = A(S0, b * (f - 1.52), 2.05), P1 = A(S0 + .05, b * (f - 1.55), 3.9), P2 = A(S0 + .1, b * (f - 1.2), 4.35), P3 = A(S0 + .1, b * (f + .1), 4.5); M.bar(P0, P1, .1, GREY, KIND.duct, 10); M.bar(P1, P2, .1, GREY, KIND.duct, 10); M.bar(P2, P3, .1, GREY, KIND.duct, 10); M.bar(A(S0, b * (f - 1.52), 1.86), P0, .3, lin(0x6d6a62), 0, 12, .1); }
  // ---- boards of the market itself, words as on the spot but no names of shops
  const signs = [], along = s => F.at(s).yaw, board = (s, off, y, yaw, o) => { const [x, h, z] = A(s, off, y); signs.push({ x, y: h, z, yaw, face: 2, ...o }); };
  for (const d of domes) {
    if (W && d < 150) for (const [e, q, ko, en, dir] of [[-1, -1, '비상시 탈출로', 'Escape route', -1], [-1, 1, '화장실', 'Restroom', 1], [1, -1, '비상시 탈출로', 'Escape route', 1], [1, 1, '주차장', 'Parking', -1]]) { const s = d + e * 5.2; board(s, q * 3.3, 3.95, along(s) + (e < 0 ? 0 : PI), { w: 1.2, h: .42, kind: 'flex', parts: plate(ko, en, dir) }); }
    const list = W ? d < 150 ? [] : [[1, '주차장'], [-1, '화장실'], [-1, '상인회'], [1, '팝업스토어']] : [[-1, '배송센터'], [1, '화장실'], [-1, '주차장'], [1, '상인회']];
    list.forEach(([q, text], i) => { const s = d + (i < 2 ? -5.4 : 5.4) * (W ? 1 : 1.1), o = q * 2.02, y = 5.0; board(s, o, y, along(s), { w: 1.25, h: .42, text, kind: 'hang', bg: W ? '#2b2826' : '#1f5f86', ink: '#f4f2ec' }); for (const e of [-.5, .5]) M.bar(A(s, o + e, y + .2), A(s, o + e, (W ? 7.0 : 7.4)), .012, DARK); });
    const t = d - (W ? 3.4 : 5.6), yaw = along(t), q = A(t, 0, W ? 5.05 : 5.9), wide = W ? 2.1 : 2.6; for (const e of [0, PI]) { signs.push({ x: q[0], y: q[1] + wide * .28, z: q[2], yaw: yaw + e, w: wide + .2, h: wide * .7, kind: 'flex', parts: (W ? screen : dark)(wide + .2, wide * .7) }); } for (const e of [-.8, .8]) M.bar(A(t, e, (W ? 5.05 : 5.9) + wide * .56), A(t, e, W ? 7 : 9.6), .02, DARK);
  }
  // round coloured lamps under the vault of Mangwon
  if (W) { const C = [0x3a62d8, 0x8a4ad0, 0xd83a4a, 0x2aa86a, 0xe8b62a].map(lin); let i = 0; for (let s = 5; s < L - 3; s += 5.4) if (!inDome(s, 4)) { const o = i % 2 ? 1.25 : -1.25, y = 5.55, c = C[i++ % 5]; M.bar(A(s, o, y), A(s, o, 7.4), .008, DARK); M.bar(A(s - .15, o, y - .12), A(s + .11, o, y - .12), .1, DARK, KIND.duct, 14); M.bar(A(s + .1, o, y - .12), A(s + .15, o, y - .12), .095, c, KIND.lamp, 14, .02); M.bar(A(s - .14, o, y - .12), A(s - .19, o, y - .12), .095, c, KIND.lamp, 14, .02); M.bar(A(s, o, y - .3), A(s, o, y - .22), .07, lin(0xffffff), KIND.lamp, 12, .04); } }

  // ---- a gate at each end, the same at both; first: the one on 망원로
  for (const first of [true, false]) {
  const north = W === first, g = north ? -.35 : L + .35, out = north ? PI : 0, gy = along(north ? 0 : L) + out, fw = [sin(gy), cos(gy)], rt = [cos(gy), -sin(gy)], O = A(g, 0, 0), at = (r, y, f) => [O[0] + rt[0] * r + fw[0] * f, O[1] + y, O[2] + rt[1] * r + fw[1] * f], face = (r0, y0_, r1, y1, f, c, k, uv) => M.quad(at(r0, y0_, f), at(r1, y0_, f), at(r1, y1, f), at(r0, y1, f), c, k, uv || [0, 0, r1 - r0, y1 - y0_]), gb = (r, y, f, w, h, d, c, k, sk) => { const q = at(r, y, f); M.box(q[0], q[1], q[2], gy, w, h, d, c, k, sk); }, gs = (r, y, f, o) => { const q = at(r, y, f); signs.push({ x: q[0], y: q[1], z: q[2], yaw: gy, ...o }); };
  if (W) {
    const wood = lin(0x8a5630), orange = lin(0xe0651a), green = lin(0x27a257); gb(0, 5.15, 0, 9.0, 4.5, .24, wood, KIND.wood); face(-4.5, 5.15, 4.5, 9.65, .125, wood, KIND.wood); gb(0, 9.6, .35, 9.3, .95, 1.0, orange, 0); for (const e of [-1, 1]) gb(e * 4.55, 5.1, .06, .1, 4.6, .34, lin(0xd9d6cf), 0);
    gb(-.75, 5.2, .16, 3.3, 4.4, .12, green, 0); gs(-.75, 8.72, .235, { w: 2.7, h: 1.35, text: '망원', kind: 'letters', ink: '#ffffff', face: 12 }); gs(-.75, 7.32, .235, { w: 2.7, h: 1.35, text: '시장', kind: 'letters', ink: '#ffffff', face: 12 }); gs(-.75, 5.6, .235, { w: 2.6, h: .34, text: 'mangwon k-market', kind: 'letters', ink: '#ffffff', face: 2 });
    for (let i = 0; i < 12; i++) M.bar(at(-1.9 + i * .19, 6.35 + (i % 2) * .1, .24), at(-1.71 + i * .19, 6.45 - (i % 2) * .1, .24), .018, lin(0xffffff)); gs(1.9, 10.08, .87, { w: 4.6, h: .42, text: 'Welcome to mangwon k-market', kind: 'letters', ink: '#ffffff', face: 2 });
    for (const y of [0, -.24]) M.bar(at(2.88, 6.95 + y, .17), at(3.42, 6.95 + y, .17), .065, orange); for (let i = 0; i < 6; i++) { const a = PI + i * PI / 6, b = a + PI / 6; M.bar(at(3.15 + cos(a) * .25, 6.5 + sin(a) * .25, .17), at(3.15 + cos(b) * .25, 6.5 + sin(b) * .25, .17), .065, orange); } M.bar(at(2.9, 6.5, .17), at(3.4, 6.5, .17), .065, orange); for (const e of [-1, 1]) M.bar(at(3.15 - .2 * e, 7.2, .15), at(3.15 + .2 * e, 7.62, .15), .06, orange);
    for (let i = 0; i < 9; i++) gb(-4.1, 5.6 + i * .38, .14, .16, .26, .05, orange, 0);
    M.quad(at(-5.0, 4.35, 1.5), at(5.0, 4.35, 1.5), at(4.6, 5.12, .1), at(-4.6, 5.12, .1), lin(0x4a3228), KIND.corrugated); face(-5.0, 4.13, 5.0, 4.36, 1.5, lin(0x3f2a22), 0); if (!first) { for (let i = 0; i < 7; i++) gb(0, 5.2 + i * .11, .3, 9.6, .07, .3, lin(0x24272b), 0); gs(2.7, 5.4, .53, { w: 3, h: .34, text: 'mangwon k-market', kind: 'letters', ink: '#f4f4f2', face: 2 }); gs(0, 3.72, .5, { w: 6.6, h: .72, kind: 'flex', parts: welcome(6.6, .72) }); }
  } else {
    const white = lin(0xf1f1ec); gb(0, 4.95, 0, 9.4, 4.9, .3, white, 0); face(-4.5, 5.15, 4.5, 9.65, .16, white, KIND.field, [0, 0, 9, 4.5]); gb(-1.35, 6.05, .2, 4.3, 3.0, .12, lin(0xe6b81c), 0); gb(-1.35, 6.17, .22, 4.06, 2.76, .12, lin(0x1c3a22), 0);
    { const c = at(-1.05, 8.2, .29), u = .52; M.quad([c[0] - rt[0] * u, c[1] - u, c[2] - rt[1] * u], [c[0] + rt[0] * u, c[1] - u, c[2] + rt[1] * u], [c[0] + rt[0] * u, c[1] + u, c[2] + rt[1] * u], [c[0] - rt[0] * u, c[1] + u, c[2] - rt[1] * u], white, KIND.ball, [-1, -1, 1, 1]); for (const e of [0, .22, .44]) M.bar(at(-1.62, 8.42 - e, .3), at(-2.9 + e * 1.4, 7.75 - e * .6, .3), .045, white); }
    gs(-1.35, 7.18, .30, { w: 3.7, h: .78, text: '월드컵시장', kind: 'letters', ink: '#ffffff', face: 12 }); gs(-.1, 7.72, .30, { w: .9, h: .3, text: '망원동', kind: 'letters', ink: '#ffffff', face: 12 }); gs(-1.35, 6.52, .30, { w: 3.4, h: .3, text: 'Mangwondong Worldcup Market', kind: 'letters', ink: '#ffffff', face: 2 }); ['망원동', '월드컵', '시 장'].forEach((text, i) => gs(2.85, 7.72 - i * .5, .19, { w: 1.3, h: .46, text, kind: 'letters', ink: '#e8f0e0', face: 2 })); for (const [a, b, c, d] of [[2.05, 6.38, 3.65, 6.38], [2.05, 8.08, 3.65, 8.08], [2.05, 6.38, 2.05, 8.08], [3.65, 6.38, 3.65, 8.08]]) M.bar(at(a, b, .19), at(c, d, .19), .022, lin(0xdfe8d8));
    M.quad(at(-5.0, 4.3, 1.1), at(5.0, 4.3, 1.1), at(4.7, 4.95, .1), at(-4.7, 4.95, .1), lin(0x51453c), KIND.corrugated); if (first) gs(0, 3.5, 1.0, { w: 8.8, h: 1.35, kind: 'flex', parts: cheer(8.8, 1.35) });
    for (const e of [-3.7, 3.7]) { gb(e, 0, .5, .26, 4.4, .26, lin(0x8f8a80), 0); gb(e, 1.5, .66, .3, .95, .05, lin(0x2a5cab), 0); const q = at(e, 0, .5); posts.push([q[0], q[2], .15, O[1] + 4.4]); }
  }
  }
  return { posts, signs, y: s => H(s) };
}
function ring(M, c, u, r, t, col) { const n = 14; for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, p = x => [c[0] + u[0] * cos(x) * r, c[1] + sin(x) * r, c[2] + u[2] * cos(x) * r]; M.bar(p(a), p(b), t, col); } for (const q of [.14, .28]) for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI, b = (i + 1) / 10 * 2 * PI, p = x => [c[0] + u[0] * cos(x) * q, c[1] + sin(x) * q, c[2] + u[2] * cos(x) * q]; M.bar(p(a), p(b), .006, col); } }
