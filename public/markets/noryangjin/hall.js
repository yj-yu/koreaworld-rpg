// The inside of the fish market as ONE mesh and one draw call. The rooms are fixed; the stalls, tables, boxes and signs near the
// player are copied into it from pieces.js, the nearest in full detail, so 488 stalls cost what forty would. Glass comes last.
import { atlas } from './atlas.js';
import { piece, stock, LAMP, WET, WATER, STEP, ROOF, LED, TANK, TONE, WORD, BOARDS, rgb } from './pieces.js';
import { HANG } from '../noryangjin-signs.js';
import * as M from './plan.js';
const { min, max, hypot, abs, round, sin, cos, PI } = Math;
const K = 150, VERTS = 36000, FACES = 76000; // metres that a full 16 bit number stands for, room in the buffers
const FEET = 12;
const SIGNS = 12, PX = 3.6, PZ = 3; // lit signs that the floor mirrors, metres between the light panels of the ceiling
const FAR = 64, FARTHER = 24, MID = 10, CLOSE = 5.5, HAND = 2.6; // metres: further off only a block with a picture is left, then more, then everything

const VERT = `varying vec3 vP;varying vec3 vE;attribute float aK;varying float vK;`;
const VERT2 = `vP=position*${K}.;vE=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz)/${K}.;vK=aK*255.;if(vK>149.5&&vK<165.||vK>240.5&&vK<243.5)gl_Position.z-=.0001*gl_Position.w;`; // letters lie closer to their board than the steps of the 16 bit places
const FRAG = `varying vec3 vP;varying vec3 vE;varying float vK;uniform float uT;uniform vec3 uFeet[${FEET}];uniform vec4 uSign[${SIGNS}];
float nH(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float nN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(nH(i),nH(i+vec2(1,0)),f.x),mix(nH(i+vec2(0,1)),nH(i+1.),f.x),f.y);}
float lamps(vec2 q,float soft){vec2 a=abs(fract(q/vec2(${PX.toFixed(1)},${PZ.toFixed(1)}))-.5)*vec2(${PX.toFixed(1)},${PZ.toFixed(1)});return smoothstep(.62+soft,.5-soft*.3,a.x)*smoothstep(.32+soft*1.3,.2-soft*.2,a.y);}`;
// wet floor: the light panels of the ceiling and the lit signs in it, long and soft the flatter one looks; puddles; a soft shadow under everybody
const FLOOR = `if(vK>225.&&vK<235.){vec3 d=normalize(vP-vE);bool up=vP.y>5.;float c=up?${M.C2.toFixed(1)}:${M.C1.toFixed(1)};float wear=nN(vP.xz*.55)*.6+nN(vP.xz*2.7)*.4,fine=nN(vP.xz*19.);
  if(up){vec2 t=abs(fract(vP.xz/.6)-.5);float w=fwidth(vP.x)+fwidth(vP.z);diffuseColor.rgb*=(.93+.1*nH(floor(vP.xz/.6)))*(1.-.35*smoothstep(.488-w,.5,max(t.x,t.y))*(1.-smoothstep(.05,.3,w)));}
  float pud=smoothstep(.50,.66,nN(vP.xz*.33+7.)*.7+nN(vP.xz*1.3)*.3)*(up?0.:1.);
  diffuseColor.rgb*=.78+.30*wear+.10*fine-.20*pud;float foot=0.;if(!up){float e=abs(mod(vP.z+8.2,8.)-4.);foot=vP.x>31.?smoothstep(.7,1.7,e)*step(vP.z,23.):.3;float st=nN(vP.xz*vec2(.9,2.3)+31.),tr=nN(vP.xz*vec2(.35,7.));diffuseColor.rgb*=(1.-.30*foot)*(.70+.34*smoothstep(.25,.7,st))*(.90+.14*tr);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.085,.065),.42*smoothstep(.62,.80,nN(vP.xz*1.7+50.))*(.4+.6*foot));diffuseColor.rgb+=vec3(.34)*smoothstep(.90,.96,nH(floor(vP.xz*42.)))*foot*.35*smoothstep(9.,3.,distance(vP,vE));pud=max(pud,.75*foot*smoothstep(.36,.54,nN(vP.xz*vec2(.8,1.6)+90.)));}vec2 j=(vec2(nN(vP.xz*3.),nN(vP.zx*3.+3.))-.5)*mix(.30,.07,pud);
  vec2 hit=vP.xz+d.xz/max(.04,-d.y)*(c-vP.y)*.94+j*2.;float f=pow(1.-abs(d.y),3.),far=1.-smoothstep(16.,50.,distance(vP,vE)),gl=.35+.9*nN(vP.xz*.45+20.);
  vec2 g=normalize(d.xz+1e-4)*mix(1.1,.25,pud);float lm=(lamps(hit-g*1.9,.9)+lamps(hit-g*.9,.6)*1.3+lamps(hit,mix(.55,.08,pud))*1.5+lamps(hit+g*.9,.6)*1.3+lamps(hit+g*1.9,.9))*.17;if(vP.x<31.)lm*=.6;
  diffuseColor.rgb+=vec3(1.,.97,.90)*lm*(.55+.6*gl)*(.05+.85*f)*(up?.3:.26+2.4*pud)*far;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.46,.45,.43),f*(up?.12:.38));
  if(!up){vec3 e=vec3(d.x,-d.y,d.z);float l2=dot(e.xz,e.xz);for(int i=0;i<${SIGNS};i++){vec4 q=uSign[i];vec2 o=q.xy-vP.xz+j*.8;float t=dot(o,e.xz)/l2;if(t<=0.)continue;vec2 m=o-e.xz*t;float h=vP.y+e.y*t-${(M.F1 + 2.85).toFixed(2)};
    diffuseColor.rgb+=(q.w>2.5?vec3(1.,.42,.05):q.w>1.5?vec3(.35,.95,.12):q.w>.5?vec3(.10,.16,1.):vec3(.95,.10,.85))*exp(-dot(m,m)*9.)*smoothstep(1.1,.1,abs(h))*(.22+1.6*f)*(.7+.7*pud)*gl*q.z;}}
  for(int i=0;i<${FEET};i++){vec3 q=uFeet[i];if(abs(q.y-vP.y)<1.){vec2 e=vP.xz-q.xz;diffuseColor.rgb*=1.-.55*exp(-dot(e,e)*9.);}}}
else if(vK>215.&&vK<225.){float w=nN(vP.xz*7.+vec2(uT*.6,-uT*.4))*nN(vP.xz*11.-uT*.5);diffuseColor.rgb*=.82+.6*w;diffuseColor.rgb+=vec3(.75,.92,1.)*smoothstep(.40,.60,w)*.45;}
else if(vK>195.&&vK<205.){vec2 q=vec2(vP.x+vP.z,vP.y);float w=nN(q*vec2(5.,9.)+vec2(uT*.35,uT*.2))*nN(q*vec2(9.,4.)-uT*.3);diffuseColor.rgb*=.85+.7*w;vec3 d=normalize(vP-vE);diffuseColor.rgb+=vec3(.5,.62,.68)*pow(1.-min(1.,max(abs(d.x),abs(d.z))),2.)*.35+vec3(.8,.95,1.)*smoothstep(.985,1.,sin(q.x*1.7+q.y*.9))*.10;}
else if(vK>185.&&vK<195.){vec2 a=abs(fract(vP.xz/vec2(${PX.toFixed(1)},${PZ.toFixed(1)}))-.5)*vec2(${PX.toFixed(1)},${PZ.toFixed(1)});float p=step(a.x,.6)*step(a.y,.3),fr=step(a.x,.64)*step(a.y,.34);vec2 t=abs(fract(vP.xz/.6)-.5);float w=fwidth(vP.x)+fwidth(vP.z),ln=smoothstep(.485-w,.5,max(t.x,t.y))*(1.-smoothstep(.05,.3,w));
  float glow=exp(-dot(a,a)*.55);diffuseColor.rgb*=(.80+.34*glow)*(1.-.28*ln)*(.96+.08*nH(floor(vP.xz/.6)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72),fr);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.35,1.36,1.32),p);}
else if(vK>205.&&vK<215.){float s=fract(vP.x*2.5-uT*.5*2.5*(vP.z<17.85?1.:-1.));diffuseColor.rgb*=.55+.6*smoothstep(.05,.2,s)*smoothstep(1.,.9,s);}
else if(vK>239.5&&vK<240.5)diffuseColor.rgb*=1.9;
else if(vK>250.&&vP.y<5.)diffuseColor.rgb*=.66+.34*smoothstep(${M.F1.toFixed(1)},${(M.F1 + 1.1).toFixed(1)},vP.y);
if(vK<128.)diffuseColor.a=vK/255.;else if(vK<165.){if(ta<.02)discard;diffuseColor.a=ta;}else diffuseColor.a=1.;`;

function material(T, tex, U) {
  const m = new T.MeshBasicMaterial({ map: tex, vertexColors: true, side: T.DoubleSide, transparent: true, forceSinglePass: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = VERT + '\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + VERT2);
    s.fragmentShader = FRAG + '\n' + s.fragmentShader
      .replace('#include <map_fragment>', 'vec3 tx=texture2D(map,vMapUv).rgb;float tw=clamp(fwidth(tx.r)*.7,.015,.4),ts=smoothstep(.5-tw,.5+tw,tx.r),ta=ts;')
      .replace('#include <color_fragment>', `{vec3 v=vColor.rgb*vColor.rgb;if(vK>149.5&&vK<165.){float k=floor((vK-150.)*.5+.1),lo=mod(vK-150.+.1,2.);if(k>1.5){vec3 e=k<2.5?vec3(.004,.003,.22):k<3.5||k>5.5?vec3(.9,1.,.87):k<4.5?vec3(.042,.018,.55):vec3(.145,.003,.168);ta=smoothstep(.355-tw,.355+tw,tx.r);v=mix(e*(lo>.9?.25:1.),v,ts);}v*=k<.5?1.32:2.4;}
else if(vK>240.5&&vK<241.5)v=mix(v*1.1,vec3(1.5),ts);else if(vK>241.5&&vK<242.5)v=mix(vec3(.74),v,ts);else if(vK>242.5&&vK<243.5)v=mix(vec3(.012,.014,.05),v*1.9,ts);else v*=tx*tx*(tx*.31+.69)*1.32;diffuseColor.rgb*=v;}\n${FLOOR}`);
  };
  m.customProgramCacheKey = () => 'market-noryangjin-3'; return m;
}

// ---- the rooms themselves
function rooms(cells) {
  const R = {}, H = M.HALL, A = M.ATRIUM, { F1, F2, C1, C2 } = M, part = n => R[n] ||= piece(cells);
  /** a wall from a to b (its front to the left of the way, looking down on it), pieces of 6 m, darker at the foot and under the ceiling */
  const wall = (T, x0, z0, x1, z1, y0, y1, hex, low = null) => { const L = hypot(x1 - x0, z1 - z0), n = max(1, round(L / 7)); for (let i = 0; i < n; i++) { const p = [x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n], q = [x0 + (x1 - x0) * (i + 1) / n, z0 + (z1 - z0) * (i + 1) / n], m = low ? y0 + 1.3 : y0; if (low) T.quad([p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], m, q[1]], [p[0], m, p[1]], low, [.62, .62, .82, .82]); T.quad([p[0], m, p[1]], [q[0], m, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], hex, [.8, .8, .9, .9]); } };
  const floor = (T, x0, x1, z0, z1, y, hex, step = 8) => { const n = max(1, round((x1 - x0) / step)), m = max(1, round((z1 - z0) / step)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, c = z0 + (z1 - z0) * j / m, d = z0 + (z1 - z0) * (j + 1) / m; T.quad([a, y, d], [b, y, d], [b, y, c], [a, y, c], hex, .94 + .1 * M.chance('f', i, j), null, WET); } };
  const under = (T, x0, x1, z0, z1, y, hex, shade = .5) => T.quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], hex, shade);
  const roof = (T, x0, x1, z0, z1, y, hex = 0xdcdbd4) => { const n = max(1, round((x1 - x0) / 16)), m = max(1, round((z1 - z0) / 16)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, c = z0 + (z1 - z0) * j / m, d = z0 + (z1 - z0) * (j + 1) / m; T.quad([a, y, c], [b, y, c], [b, y, d], [a, y, d], hex, .62, null, ROOF); } };
  const beams = (T, x0, x1, z0, z1) => { for (const z of [-20.2, -12.2, -4.2, 3.8, 11.8, 19.8, 27.8]) if (z > z0 + .5 && z < z1) T.box(0x8f9698, (x0 + x1) / 2, C1 - .45, z, x1 - x0, .14, .1, { skip: 'lrt' }); };
  const OCHRE = 0xc27f36, NAVY = 0x27375a, CREAM = 0xe9e7e0;
  // ground floor with the stalls
  { const T = part('hall'); floor(T, H.x0, H.x1, H.z0, 24, F1, OCHRE); floor(T, 36.4, H.x1, 24, 33.6, F1, OCHRE);
    wall(T, H.x0, H.z0, H.x1, H.z0, F1, C1, CREAM, 0x8d9aa8); wall(T, H.x1, H.z0, H.x1, 33.1, F1, C1, NAVY, 0x1f2b46);
    { let x = 36.4; for (const g of [...M.GATES, null]) { const e = g ? g.x - M.GW : H.x1; wall(T, e, 33.1, x, 33.1, F1, C1, CREAM, 0x8d9aa8); if (g) { wall(T, g.x + M.GW, 33.1, g.x - M.GW, 33.1, F1 + 2.75, C1, CREAM); x = g.x + M.GW; } } }
    { let z = 24.2; for (const [a, b] of [...M.PASS].reverse()) { wall(T, H.x0, z, H.x0, b, F1, C1, NAVY, 0x1f2b46); wall(T, H.x0, b, H.x0, a, F1 + 3.6, C1, NAVY); z = a; } wall(T, H.x0, z, H.x0, H.z0, F1, C1, NAVY, 0x1f2b46); }
    wall(T, 36.4, 33.1, 36.4, 24.6, F1, C1, NAVY); wall(T, 36.4, 24.6, 31, 24.6, F1, C1, NAVY);
    for (const q of [[H.x0, A.x0, H.z0, H.z1], [A.x1, H.x1, H.z0, H.z1], [A.x0, A.x1, H.z0, A.z0]]) { roof(T, ...q, C1); }
    for (const [x, z] of M.COLUMNS) if (x > 31) column(T, x, z);
    // the sheets over the seaward aisle, the direction boards, the big picture by the gate
    for (const x of [58, 88, 116]) { T.box(0x17335f, x, 4.5, 29.4, 3.1, .7, .1, { kind: LAMP }); for (const o of [1, -1]) T.pic(x === 58 ? 'sale' : x === 116 ? 'zone-live' : 'up2', x, 4.85, 29.4 + o * .06, 3 * o, x === 88 ? .64 : .4, { tilt: PI / 2, kind: LAMP }); }
  }
  { const T = part('hall'); for (const [x, z, k] of [[37.2, 11.8, 'zone-live'], [62.5, 19.8, 'zone-live'], [90.2, 3.8, 'zone-live'], [37.2, 3.8, 'sale']]) { T.box(0x15171a, x, 3.72, z, .12, .44, 3.1, { skip: '' }); for (const o of [1, -1]) { const X = x + o * .066; T.quad([X, 3.75, z + o * 1.52], [X, 3.75, z - o * 1.52], [X, 4.13, z - o * 1.52], [X, 4.13, z + o * 1.52], 0xffffff, 1, k, LAMP); T.box(0x15171a, x, 4.16, z + o * 1.1, .03, 2.04, .03, { skip: 'tb' }); } } } // sky blue plates across the aisles
  function column(T, x, z) { T.box(0xe4e2da, x, F1, z, .9, C1 - F1, .9, { skip: 'tb' }); T.box(0x3b5f9a, x, F1, z, .92, 1.3, .92, { skip: 'tb', shade: .8 }); const s = M.columnName(x, z); for (const o of [1, -1]) T.digits(s, x, F1 + 3.6, z + o * .47, .2, .32, 0x1d3f78, o < 0, 242); }
  // void with the escalators
  { const T = part('atrium'), { x0, x1, lanes, w } = M.RISE; for (const q of [[A.x0, A.z0, A.x0, 33.1], [A.x1, 33.1, A.x1, A.z0], [A.x1, A.z0, A.x0, A.z0]]) wall(T, ...q.slice(0, 4), C1, F2, 0xf1efe9); roof(T, A.x0, A.x1, A.z0, A.z1, C2, 0xd8c3a2); wall(T, A.x1, 33.1, A.x0, 33.1, C1, C2, 0xf1efe9);
    for (const [x, o, k] of [[A.x0 + .05, 1, 'poster0'], [A.x1 - .05, -1, 'poster0']]) { const y0 = 6.5, y1 = 8.05, a = o > 0 ? 29.2 : 25.2, b = o > 0 ? 25.2 : 29.2; T.quad([x, y0, a], [x, y0, b], [x, y1, b], [x, y1, a], 0xffffff, 1, k, LAMP); }
    T.pic('screen', 100.3, 7.2, A.z0 + .06, 2.9, 1.6, { tilt: PI / 2, kind: LAMP }); for (const o of [-1, 1]) T.box(0x101214, 100.3 + o * 1.85, 6.4, A.z0 + .04, .8, 1.6, .05, { skip: 'kb' });
    for (let x = A.x0 + 2.4; x < A.x1; x += 2.4) T.box(0xc9c7c0, x, C1, 33.06, .02, C2 - C1, .02, { skip: 'tbk' });
    for (const l of lanes) { const a = l.z - w / 2, b = l.z + w / 2;
      for (const [p, q] of [[x0 - 1.2, x0], [x0, x1], [x1, A.x1 + .1]]) T.quad([p, M.risen(p) + .01, b], [q, M.risen(q) + .01, b], [q, M.risen(q) + .01, a], [p, M.risen(p) + .01, a], 0x6d7376, 1, null, STEP);
      for (const z of [a - .12, b + .12]) { const f = z < l.z ? -.1 : .1;
        for (const e of [f, -f]) T.quad([x0 - .5, F1, z + e], [x1, F2 - .9, z + e], [x1, F2 + .1, z + e], [x0 - .5, F1 + .12, z + e], 0xb9bfc2, .85); T.quad([x0 - .5, F1 + .12, z - .1], [x1, F2 + .1, z - .1], [x1, F2 + .1, z + .1], [x0 - .5, F1 + .12, z + .1], 0xc9ced0, 1);
        T.quad([x0 - .5, F1 + .12, z], [x1, F2 + .1, z], [x1, F2 + .98, z], [x0 - .5, F1 + 1.0, z], 0xcfe8f2, 1, null, 50); T.quad([x0 - .7, F1 + 1.0, z - .05], [x1 + 1, F2 + .98, z - .05], [x1 + 1, F2 + 1.02, z + .05], [x0 - .7, F1 + 1.04, z + .05], 0x1c1d1f, 1); } }
    T.quad([x0 + 3, F1, 19.5], [x1, F1, 19.5], [x1, F2 - .5, 19.5], [x0 + 3, M.risen(x0 + 3) - .5, 19.5], 0xdfe1df, .8); T.quad([x1, F1, 16.2], [x0 + 3, F1, 16.2], [x0 + 3, M.risen(x0 + 3) - .5, 16.2], [x1, F2 - .5, 16.2], 0xdfe1df, .75);
    for (let x = x0 + 5; x < x1; x += 1.8) for (const [z, o] of [[19.51, 1], [16.19, -1]]) T.box(0xb9bdbd, x, F1, z, .025, M.risen(x) - .55 - F1, .02, { skip: o > 0 ? 'tbk' : 'tbf' }); T.box(0x27375a, (x0 + 3.4 + x1) / 2, F1, 19.51, x1 - x0 - 3.4, .5, .02, { skip: 'tbk' }).box(0x27375a, (x0 + 3.4 + x1) / 2, F1, 16.19, x1 - x0 - 3.4, .5, .02, { skip: 'tbf' });
    // glass rail of the second floor
    for (const [a, b, c, d] of [[A.x0, A.z0, A.x0, A.z1], [A.x0, A.z0, A.x1, A.z0], [A.x1, A.z0, A.x1, 16.2], [A.x1, 19.5, A.x1, A.z1]]) { T.quad([a, F2, b], [c, F2, d], [c, F2 + 1.05, d], [a, F2 + 1.05, b], 0xcfe8f2, 1, null, 46); T.box(0xc3c9cc, (a + c) / 2, F2 + 1.05, (b + d) / 2, abs(c - a) + .06, .05, abs(d - b) + .06); }
  }
  // auction hall and the loading deck
  { const T = part('sale'), S = M.SALE, N = M.NICHE; floor(T, S.x0, S.x1, S.z0, S.z1, F1, 0x9a9c98); floor(T, N.x0, N.x1, N.z0, N.z1, F1, 0x9a9c98);
    wall(T, S.x0, S.z1, S.x0, S.z0, F1, C1, CREAM, 0x5f7f9a); wall(T, S.x0, S.z0, N.x0, S.z0, F1, C1, CREAM, 0x5f7f9a); wall(T, N.x0, S.z0, N.x0, N.z0, F1, C1, CREAM); wall(T, N.x0, N.z0, N.x1, N.z0, F1, C1, CREAM, 0x5f7f9a);
    { let z = N.z0; for (const [a, b] of [...M.PASS, [24.2, 24.2]]) { wall(T, 30.6, z, 30.6, a, F1, C1, CREAM, 0x5f7f9a); if (b > a) wall(T, 30.6, a, 30.6, b, F1 + 3.6, C1, CREAM); z = b; } }
    roof(T, S.x0, S.x1, S.z0, S.z1, C1, 0xc2c6c6); roof(T, N.x0, N.x1, N.z0, N.z1, C1, 0xc2c6c6); beams(T, S.x0, S.x1, S.z0, S.z1);
    for (const [x, z] of M.COLUMNS) if (x < 31) column(T, x, z);
    for (let x = -56; x < 28; x += 14) for (const z of [-7.4, 7]) T.box(0xe2c93a, x + 6, F1 + .006, z, 13, .004, .1, { skip: 'fklrb' }); // painted lanes
    wall(T, M.DOCK.x0, 24.2, S.x0, 24.2, -.4, C1, 0xb9bdbd, 0x8a8d8c); for (let k = 0; k < 9; k++) T.box(0x6f777c, -94.6 + k * 4, F1, 24.24, 3.3, 2.5, .06, { skip: 'kb' });
    for (const q of M.TONGUES) { T.box(0x83827c, q.x, -.6, 26.9, 2.6, F1 + .6, 5.4, { skip: 'kb' }); T.box(0x3a3835, q.x, .3, 29.64, 2.6, .6, .1, { skip: 'kb' }); for (let i = 0; i < 6; i++) T.box(0x9b9a94, q.x + 2, -.6, 24.4 + i * .4, 1.4, .6 + F1 - .2 * (i + 1) + .0, .4, { skip: 'kb', shade: .9 + .1 * (i % 2) }); }
    wall(T, S.x0, 24.2, S.x1, 24.2, -.6, F1, 0x77766f); // edge of the deck
    // bay numbers on the beam, letters on the columns, notices
    for (let i = 0; i < 36; i++) { const x = -95 + i * 3.6; T.pic('nam', x - .3, 4.45, 24.03, .3, .34, { tilt: PI / 2, hex: 0x20242a, kind: 242 }); for (const [k, q] of [...String(i + 1).padStart(2, '0')].entries()) T.pic('d' + q, x + .02 + k * .24, 4.45, 24.03, .24, .34, { tilt: PI / 2, hex: 0x20242a, kind: 242 }); }
    for (let n = 2; n < 16; n++) { const x = 23 + (n - 14) * 10; T.digits('A' + String(n).padStart(2, '0'), x, 3.3, 33.33, .27, .42, 0x1d4f9f, false, 242); T.pic('notice', x, 2.5, 33.34, .62, .86, { tilt: PI / 2, hex: 0xdadada }); }
  }
  /** tanks that the restaurants keep in front of their windows */
  const GLASS = 0xcfe8f2; function tankOut(T, x, z, w, s, i) { if (i % 3 === 2) return; const k = ['sidemix', 'sideflat', 'sidecrab', 'sidebig'][(i + (x | 0)) & 3], a = x - w / 2, b = x + w / 2, f = z + s * .22, P = s > 0 ? [a, b] : [b, a], F = F2 + .45, U = F2 + 1.0; T.box(0x8d9599, x, F2, z, w, .45, .44, { skip: 'b' }); T.quad([P[0], F, f], [P[1], F, f], [P[1], U, f], [P[0], U, f], 0xffffff, 1, k, TANK); T.box(0x2b5f78, x, F, z, w - .02, .54, .42, { skip: s > 0 ? 'bf' : 'bk' }); T.box(0xe9edee, x, U, z, w + .02, .04, .46); }
  // second floor
  { let T = part('shell'); for (const q of [[H.x0, A.x0, H.z0, H.z1], [A.x1, H.x1, H.z0, H.z1], [A.x0, A.x1, H.z0, A.z0]]) { floor(T, ...q, F2, 0xb9b3a8, 10); roof(T, ...q, C2, 0xe6e6e1); }
    wall(T, H.x0, H.z0, H.x1, H.z0, F2, C2, CREAM); wall(T, H.x1, H.z0, H.x1, H.z1, F2, C2, CREAM); wall(T, H.x0, H.z1, H.x0, H.z0, F2, C2, CREAM); wall(T, H.x1, H.z1, A.x1, H.z1, F2, C2, CREAM); wall(T, A.x0, H.z1, H.x0, H.z1, F2, C2, CREAM); T = part('up');
    for (const r of M.ROOMS) { const f = r.front > 0 ? r.z1 : r.z0, b = r.front > 0 ? r.z0 : r.z1, s = r.front, m = (r.x0 + r.x1) / 2, w = r.x1 - r.x0, tone = [0xe9dcc4, 0xd9e2df, 0xe8d3c0][r.i % 3];
      for (const x of [r.x0, r.x1]) { wall(T, x + .06, r.z1, x + .06, r.z0, F2, C2, tone, 0x7a5a3e); wall(T, x - .06, r.z0, x - .06, r.z1, F2, C2, tone, 0x7a5a3e); T.box(tone, x, F2, f, .2, C2 - F2, .14, { skip: 'tb' }); }
      wall(T, s > 0 ? r.x0 : r.x1, b + s * .1, s > 0 ? r.x1 : r.x0, b + s * .1, F2, C2, tone, 0x7a5a3e);
      for (const [x, o] of [[r.x0 + .075, 1], [r.x1 - .075, -1]]) { const zm = (r.z0 + r.z1) / 2, on = (k, dz, y, w, h, kind = 255, hex = 0xffffff) => { const z = zm + dz; T.quad([x, F2 + y, z + o * w / 2], [x, F2 + y, z - o * w / 2], [x, F2 + y + h, z - o * w / 2], [x, F2 + y + h, z + o * w / 2], hex, .95, k, kind); };
        const T = part('near' + r.i); for (let q = -3; q < 4; q++) T.box(0x5a3d28, x + o * .02, F2, zm + q * (r.z1 - r.z0 - .4) / 6, .05, C2 - F2 - .02, .09, { skip: 'tb' }); T.box(0x5a3d28, x + o * .03, F2 + 1.3, zm, .06, .05, r.z1 - r.z0 - .2);
        on('poster0', -2.6, 1.62, 1.9, .74, LAMP, 0xb0b0b0); on('sashimi', 0, 1.6, 1.4, .7); { const k = 'menu' + r.i % 2, [g, i] = BOARDS[k]; on('foam2', 1.75, 1.95, 1.3, .33, 255, g); T.quad([x + o * .008, F2 + 1.955, zm + 1.75 + o * .63], [x + o * .008, F2 + 1.955, zm + 1.75 - o * .63], [x + o * .008, F2 + 2.275, zm + 1.75 - o * .63], [x + o * .008, F2 + 2.275, zm + 1.75 + o * .63], i, .95, 'm-' + k, WORD); } for (let q = 0; q < 4; q++) on('hand' + (r.i * 3 + q * 3 + (o > 0 ? 0 : 5)) % 10, 1.35 + q % 2 * .85, 1.42 + (q >> 1) * -0 + (q > 1 ? .95 : 0), .66, .3); { const [w, g, i] = HANG[(r.i + (o > 0 ? 0 : 1)) % 4]; on('foam2', 3.2, 1.4, .3, 1.32, 255, rgb(g)); T.word(w, (a, b) => [x + o * .006, F2 + 2.06 + b, zm + 3.2 - o * a], -.13, .13, -.62, .62, rgb(i), WORD, { across: false, fill: 1 }); } }
      for (const [p, q] of [[r.x0 + .1, m - 1.1], [m + 1.1, r.x1 - .1]]) { T.box(0x8a5f38, (p + q) / 2, F2, f, q - p, .8, .12, { skip: 'b' }); T.box(0x5a3d28, (p + q) / 2, F2 + .8, f, q - p, .06, .2); T.quad([p, F2 + .86, f], [q, F2 + .86, f], [q, F2 + 2.15, f], [p, F2 + 2.15, f], GLASS, 1, null, 34); for (let k = 0; k <= 3; k++) part('near' + r.i).box(0x5a3d28, p + (q - p) * k / 3, F2 + .86, f, .07, 1.29, .1, { skip: 'tb' });
        tankOut(part('near' + r.i), (p + q) / 2, f + s * .42, min(2.4, q - p - .4), s, r.i); }
      T = part('shell'); T.box([0x2a2d33, 0xe9e6dc, 0x5a3d28, 0x1c2f55, 0xd9d4c6][r.i % 5], m, F2 + 2.15, f + s * .08, w - .2, .72, .16, {}); T.board('menu' + r.i % 2, m - s * w * .32, F2 + 2.51, f + s * .17, 1.7, .43, s); T.board('fee', m + s * w * .32, F2 + 2.51, f + s * .17, 1.5, .37, s); T = part('up'); }
  }
  // what hangs outside: names of the gates, ramps to the pavement, open glass doors, the long banner in the east
  { const T = part('out'); for (const g of M.GATES) { T.pic('gate', g.x, 4.62, 35.12, 2.3, .5, { tilt: PI / 2, hex: 0xd9d9d9 }).box(0xe9e0c4, g.x, 4.34, 35.06, 2.4, .56, .1, { skip: '' }); T.pic('south' + g.n, g.x, 4.3, 34.17, .9, .3, { tilt: PI / 2 }); T.pic('nosmoke', g.x + 2.9, 3.2, 33.72, .5, .5, { tilt: PI / 2 });
      for (const s of [-1, 1]) { T.box(0xcfe8f2, g.x + s * (M.GW - .42), F1 + .03, 33.35, .8, 2.6, .03, { kind: 60, skip: 'tb' }); T.box(0x2b6fb3, g.x + s * (M.GW - .42), F1 + 1.0, 33.37, .8, .1, .035, { skip: 'tb' }); } }
    T.quad([142.55, 35.2, 22], [142.55, 35.2, -2], [142.55, 38.6, -2], [142.55, 38.6, 22], 0xffffff, 1.0, 'banner1'); T.quad([142.55, 35.2, -3], [142.55, 35.2, -23], [142.55, 38.6, -23], [142.55, 38.6, -3], 0xffffff, 1.0, 'banner2'); }
  return R;
}

/** ground(x, z): height of the ground in the plan */
export function buildHall(T, ground, gl = null) {
  const A = atlas(T, gl, t => { mat.map = t; }), S = stock(A.cells), R = rooms(A.cells), U = { uT: { value: 0 }, uSign: { value: new Float32Array(SIGNS * 4) }, uFeet: { value: Array.from({ length: FEET }, () => new T.Vector3(0, -99, 0)) } };
  for (const g of M.GATES) { const y = ground(g.x, 38.8), Q = R.out; if (y < M.F1) { Q.quad([g.x - 2.6, y + .02, 38.8], [g.x + 2.6, y + .02, 38.8], [g.x + 2.6, M.F1 + .01, 33.6], [g.x - 2.6, M.F1 + .01, 33.6], 0x9d9b95, .9); for (const s of [-1, 1]) Q.quad([g.x + s * 2.6, y - .6, 38.8], [g.x + s * 2.6, y - .6, 33.6], [g.x + s * 2.6, M.F1, 33.6], [g.x + s * 2.6, y + .02, 38.8], 0x77756f, .8); } }
  const mat = material(T, A.tex, U), geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(new Int16Array(VERTS * 4), 4, true), col = new T.BufferAttribute(new Uint8Array(VERTS * 3), 3, true), kind = new T.BufferAttribute(new Uint8Array(VERTS), 1, true), uv = new T.BufferAttribute(new Uint16Array(VERTS * 2), 2, true), idx = new T.BufferAttribute(new Uint16Array(FACES), 1);
  for (const [k, a] of [['position', pos], ['color', col], ['aK', kind], ['uv', uv]]) { a.setUsage(35048); geo.setAttribute(k, a); } idx.setUsage(35048); geo.setIndex(idx);
  // places go through a matrix of one row of four, so the fourth number must be one
  for (let i = 3; i < pos.array.length; i += 4) pos.array[i] = 32767;
  geo.boundingSphere = new T.Sphere(new T.Vector3(20 / K, 8 / K, 4 / K), 190 / K);
  const mesh = new T.Mesh(geo, mat); mesh.name = 'market-noryangjin'; mesh.scale.setScalar(K); mesh.visible = false; mesh.renderOrder = -1;
  // everything that stands somewhere: piece, place, half its width, floor, where it belongs
  const list = [], put = (k, x, y, z, yaw = 0, r = 1.3, where = 'hall', when = null) => { if (!S[k]) throw new Error('no piece ' + k); list.push({ p: S[k], k, x, y, z, c: cos(yaw), s: sin(yaw), r, where, when, d: 0 }); };
  for (const s of M.STALLS) { put(s.trade + M.variant(s), s.x, s.y, s.z, s.yaw); list[list.length - 1].stall = true; // from the next aisle the wall of boxes hides it
    if (s.trade === 'fresh' || s.trade === 'shell') { const bay = M.hash('bay' + round(s.x / 2.4) + '/' + round(M.at(s, 0, -2.3)[1])) % 5 === 0, h = M.hash('wall' + s.i); put((s.trade === 'fresh' ? 'wall' : 'back') + (bay ? 7 + h % 3 : h % 7), s.x, s.y, s.z, s.yaw); list[list.length - 1].stall = true; } // an open bay is open on both sides
    if (s.trade !== 'frozen' && M.hash('hose' + s.i) % 5 === 0) put('hose' + s.i % 3, s.x, s.y, s.z, s.yaw);
    const two = typeof s.no === 'string'; put('s-' + s.trade + (two ? 1 : 0) + s.name, s.x, s.y, s.z, s.yaw); const o = list[list.length - 1]; o.no = M.signNo(s); o.lit = two ? 1 : 0; o.trade = s.trade; o.tone = ['frozen', 'live', 'fresh', 'shell'].indexOf(s.trade); }
  for (const r of M.ROOMS) put('kitchen', (r.x0 + r.x1) / 2 - .9 * r.front, r.y, r.front > 0 ? r.z0 + 2.2 : r.z1 - 2.2, r.front > 0 ? 0 : PI, 4.5, 'up');
  for (const r of M.ROOMS) put('eat-' + r.name, (r.x0 + r.x1) / 2, r.y + 2.51, (r.front > 0 ? r.z1 : r.z0) + r.front * .17, r.front > 0 ? 0 : PI, 1.1, 'up');
  for (const t of M.TABLES) put('table', t.x, t.y, t.z, 0, 1.2, 'up'); for (const t of M.PARTIES) put('feast', t.x, t.y, t.z, 0, 1.2, 'up', 'eat'); for (const s of M.SHOPS) put(s.kind, s.x, s.y, s.z, s.yaw, 1.5, 'up');
  for (const [k, a] of [['common', -57], ['choice', -35], ['shell', -13], ['live', 9]]) for (const z of [-12, -9.4, -6.8, -4.2, 1.9, 4.5]) for (let j = 0; j < 5; j++) if (M.chance('lot', k, z, j) < .9) put('lot-' + k, a + 2 + j * 4 + .3 * M.chance(j, z), M.F1, z, 0, 2, 'sale', 'lots');
  for (const [k, x, z, a, r] of [['stand', M.SITES.live, 12.6, 0, 1.4], ['stand', M.SITES.fresh, 12.6, 0, 1.4], ['pallets', -57, -14, 0], ['pallets', -54, -15, .2], ['crates', -44, -16.4, 0], ['crates', -41.8, -16.4, 0], ['foams', -30, -22, 0], ['foams', -26, -22.4, 0], ['foams', -8, -22.6, 0], ['pallets', 6, -22, 0], ['pallets', 9, -22.2, 0], ['crates', 14, -22.6, 0], ['fork', -48, 19, 1.9, 1.6], ['fork', 20, -20.6, .3, 1.6], ['cart', 26, 14, .4], ['cart', -10, 20, 1.2], ['foams', 24, 21.6, 0], ['pallets', -26, 20.6, 0]]) put(k, x, M.F1, z, a, r || 1.5, 'sale');
  for (const [k, x, z, a] of [['cart', 45, 27.6, .3], ['cart', 72, 31.9, 1.5], ['foams', 62, 32.4, PI], ['crates', 90, 32.4, PI], ['cart', 118, 27.5, 1.3], ['foams', 125, 32.3, PI], ['crates', 38, 30, PI / 2]]) put(k, x, M.F1, z, a, 1.5);
  for (const [k, x, z, a, r] of [['pallets', -32, 27, .1], ['pallets', -30, 29.4, 0], ['fork', -34, 30.6, 2.6, 1.6], ['crates', -92, 29, 0], ['crates', -92, 27, 0], ['foams', 8, 27.4, 0], ['pallets', 12, 29, 0], ['crates', -52, 26.6, PI / 2]]) put(k, x, ground(x, z) + .02, z, a, r || 1.5, 'dock');
  put('board', M.SITES.live, 4.0, 16.2, PI, 2.8, 'sale'); put('board', M.SITES.fresh, 4.0, 16.2, PI, 2.8, 'sale');

  /** people whom the crowd of the street may be too small for: whoever is not there as a real body stands there as a plain figure, but never close by */
  const FIGURE = 4.5, FIGURES = 16; let folk = 0; const cast = (rows, sell, where = 'hall') => rows.forEach(q => { const [x, z] = M.toPlan(q.x, q.z); put('far' + (q.h % 6 + (sell ? 0 : 6)), x, q.floorY, z, q.yaw - M.CENTRE.ry, .3, where); list[list.length - 1].who = q; });
  const api = { eat: true, cast, /** somebody came or went */ moved() { folk++; } }, seen = { x: 1e9, y: 0, z: 0, key: '' }, stat = { verts: 0, faces: 0, near: 0, full: 0 };
  let n = 0, m = 0, lateFaces = 0; const glass = [], f = 32767 / K;
  function copy(p, o) {
    const N = p.N ||= p.pos.length / 3, I = p.I ||= Uint32Array.from(p.idx), L = I.length; if (n + N > VERTS || m + lateFaces + L + p.late.length > FACES) { stat.full++; return false; }
    const P = p.P ||= Float32Array.from(p.pos, v => v * f), a = pos.array, b = idx.array; let j = n * 4;
    if (!o) for (let i = 0; i < P.length; i += 3, j += 4) { a[j] = P[i]; a[j + 1] = P[i + 1]; a[j + 2] = P[i + 2]; }
    else { const ox = o.x * f, oy = o.y * f, oz = o.z * f, c = o.c, s = o.s; for (let i = 0; i < P.length; i += 3, j += 4) { const x = P[i], z = P[i + 2]; a[j] = ox + x * c + z * s; a[j + 1] = oy + P[i + 1]; a[j + 2] = oz - x * s + z * c; } }
    p.C ||= Uint8Array.from({ length: N * 3 }, (_, i) => p.col[(i / 3 | 0) * 4 + i % 3]); p.D ||= Uint8Array.from({ length: N }, (_, i) => p.col[i * 4 + 3]); p.V ||= Uint16Array.from(p.uv, v => round(v * 65535));
    col.array.set(p.C, n * 3); kind.array.set(p.D, n); uv.array.set(p.V, n * 2); for (let i = 0; i < L; i++) b[m + i] = I[i] + n; m += L; if (p.late.length) { glass.push(p, n); lateFaces += p.late.length; } n += N; return true;
  }
  const digit = {}, spot = { x: 0, y: 0, z: 0, c: 1, s: 0 }, glyph = (c, trade, lit) => digit[c + trade + lit] ||= (t => t.pic('g-' + c, 0, 0, 0, c === '-' ? .1 : .108, .19, { tilt: PI / 2, hex: TONE[trade][lit], kind: lit ? LAMP + 1 : LED }))(piece(A.cells));
  /** the number of the place in lit digits: after the word in front and behind, alone on both sides of the box */
  function numbers(o, all) { for (const [t, out, side] of all ? [[0, .236, 0], [PI, .236, 0], [PI / 2, .476, 1], [-PI / 2, .476, 1]] : [[0, .236, 0]]) { const c = o.c * cos(t) - o.s * sin(t), s = o.s * cos(t) + o.c * sin(t), cx = o.x - .3 * o.s, cz = o.z - .3 * o.c, no = side ? o.no.split('-').pop() : o.lit ? o.no : '-' + o.no, from = side ? -(no.length - 1) * .0425 : .02; spot.c = c; spot.s = s; spot.y = o.y + 2.4 + .84 - .12; for (let i = 0; i < no.length; i++) { const a = from + i * .085 + (!side && !o.lit && i ? .03 : 0); spot.x = cx + a * c + out * s; spot.z = cz - a * s + out * c; copy(glyph(no[i], o.trade, side ? 0 : o.lit), spot); } } }
  const size = (o, l) => (o.size ||= [0, 1, 2, 3, 4].map(q => o.p[q] ? o.p[q].pos.length / 3 + (!o.no || q > 3 || !q ? 0 : q > 1 ? 56 : 20) : 0))[l]; // with the digits
  /** fills the mesh for somebody at x, y, z of the plan. lots: boxes are out in the auction hall */
  function aim(x, y, z, lots, force) {
    const place = M.placeAt(x, y, z), up = place === 'up', key = place + (lots ? 1 : 0) + (api.eat ? 2 : 0) + '/' + folk; if (!force && key === seen.key && hypot(x - seen.x, z - seen.z) < 2.5 && abs(y - seen.y) < 1.5) return false;
    Object.assign(seen, { x, y, z, key }); n = m = lateFaces = 0; glass.length = 0; stat.full = 0; stat.near = 0;
    const V = M.ATRIUM, void_ = x > V.x0 - 14 && x < V.x1 + 14 && z > V.z0 - 12, moving = place === 'hall' && y > M.F1 + 1.2;
    const show = { hall: !up || void_, sale: !up && (place !== 'hall' || x < 56), dock: !up, up: up || moving, shell: up || moving || place === 'hall' && void_, atrium: up || place === 'hall' || z > 33, out: true };
    for (const k in R) if (k.startsWith('near')) { if (show.up && y > M.F1 + 4) { const q = M.ROOMS[+k.slice(4)]; if (hypot(max(q.x0 - x, 0, x - q.x1), max(q.z0 - z, 0, z - q.z1)) < 20) copy(R[k], null); } } else if (show[k]) copy(R[k], null);
    const near = []; for (const o of list) { if (!show[o.where] || (o.when === 'eat' ? !api.eat : o.when && !lots)) continue; if (o.who && (o.who.y > -1e3 && o.who.lk || o.who.shut || hypot(o.x - x, o.z - z) < FIGURE || abs(o.y - y) > 3 || abs(o.z - z) > 5.4)) continue; const d = max(0, hypot(o.x - x, o.z - z) - o.r + abs(o.y - y) * (abs(o.y - y) > 3 ? 1.4 : 0)); if (d > FAR || up && o.where !== 'up' && d > 42 || o.where === 'up' && d > (up ? 40 : 14) || o.no && d > 15 && (z - o.z) * o.c < -.5) continue; if (place === 'hall' && !moving && abs(o.z - z) > 6 && d > (o.no ? 40 : o.stall ? 34 : 1e9)) continue; o.d = d; near.push(o); } // beyond the next aisles the walls of boxes hide them
    near.sort((a, b) => a.d - b.d); let men = 0; for (let i = 0; i < near.length; i++) if (near[i].who && ++men > FIGURES) near.splice(i--, 1); let rest = 0; for (const o of near) { o.behind = place === 'hall' && !moving && o.stall && o.d > 6 && abs(o.z - z) > 6; o.f = o.d > (o.no && abs(o.z - z) > 6 ? 15 : FARTHER) || o.behind ? 4 : o.d < MID && !o.who ? 1 : 0; rest += size(o, o.f); } for (let i = near.length - 1; i >= 0 && rest + n + 300 > VERTS; i--) { const o = near[i]; if (o.f !== 1) continue; rest -= size(o, 1) - size(o, 0); o.f = 0; } // what is near keeps at least its shape, the nearest get the rest
    for (const o of near) { let l = o.behind ? 0 : o.who ? o.d < 22 ? 1 : 0 : o.d < HAND ? 3 : o.d < CLOSE ? 2 : o.d < (up && o.where === 'hall' ? 42 : MID) ? 1 : 0; if (l && o.no && (z - o.z) * o.c < -.5) l--; rest -= size(o, o.f); while (l > (o.f === 1 ? 1 : 0) && (n + size(o, l) + 40 + rest > VERTS || m + lateFaces + o.p[l].idx.length + o.p[l].late.length + 120 + rest * 1.7 > FACES)) l--; // from behind another stall hides it; room is kept for all that is further off
      if (l > 1) stat.near++; if (!copy(o.p[l || o.f], o)) copy(o.p[0], o); if (l && o.no) numbers(o, l > 1); }
    let g = 0; for (const o of near) { if (g >= SIGNS) break; if (o.no) U.uSign.value.set([o.x - .3 * o.s, o.z - .3 * o.c, 1, o.tone], 4 * g++); } U.uSign.value.fill(0, g * 4);
    for (let i = 0; i < glass.length; i += 2) { const p = glass[i], b = glass[i + 1]; for (let k = 0; k < p.late.length; k++) idx.array[m + k] = p.late[k] + b; m += p.late.length; }
    stat.verts = n; stat.faces = m / 3; for (const [a, w] of [[pos, n * 4], [col, n * 3], [kind, n], [uv, n * 2], [idx, m]]) { a.clearUpdateRanges(); a.addUpdateRange(0, w); a.needsUpdate = true; } geo.setDrawRange(0, m); return true;
  }
  return Object.assign(api, { mesh, aim, U, stat, list, cells: A.cells, pictures: () => A.tex, stock: S, rooms: R, feet(i, x, y, z) { if (i < FEET) U.uFeet.value[i].set(x, y, z); }, FEET, dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); A.dispose(); } });
}
