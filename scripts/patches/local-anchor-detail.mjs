// public/data/streamer-shaders.json (one-line JSON): every fine world-space texture and noise lookup reads the camera anchor local position.
// Usage: node scripts/patches/local-anchor-detail.mjs (base: main 881ab2de7, after scripts/patches/facade-pbr.mjs). Test: tests/local-anchor-textures.mjs.
// Why: about 300 km from the Seoul origin (Busan, Gwangju, Jeju) a float32 world position only resolves to about 3 cm, so photo tiles,
// noise and fwidth() derivatives built from it turn blocky. facade-pbr.mjs added uR01O (8192 m grid anchor near the camera, moved only when
// the camera is more than 6 km away, src/streamer.js) and vR01L = world - uR01O for the new facade maps. This patch moves the rest:
//   wall: hanok giwa roof (3 m tile), wet streaks and snow noise; wall brick bands and granite plinth (wall tangent coordinate)
//   road: sidewalk granite (2.3 m tile), asphalt grit, macro, curb, crosswalk wear, manhole, puddle ripples and reflections, fwidth fades
//   plaza: station plaza sidewalk granite; terrain: all detail noise, rice field joints, water waves, rock bump; ground: grain, cracks, puddles
//   shop: per tile dark floor hash and the screen space direction derivative.
// Phase rule, so the Seoul look stays and nothing jumps when the anchor moves: horizontal lookups use r03(l, f, P) = l*f + (anchor*f mod P),
// with P = 1 for texture UVs and P = 1024 for the trH/trN lattice hash (mod 1024). Since the anchor is a multiple of 8192 m, the result
// differs from the old absolute coordinate by a whole number of periods, so textures and noise are the same pattern within float error
// for any anchor, also for tiles that do not divide 8192 (giwa 3 m, granite 2.3 m). Multi-octave helpers (trFL, trH2L, trWvL) apply the
// phase per octave, including the rotated water octaves (rotation 0.8/0.6 maps the integer anchor index to integer / 5 and / 25 lattices).
// Coarse per block hashes (floor(world/140), /400, *.045, *.065, *.24 m cells), zone tests (rdSZ, rdYellow, uHo, uPlazaOrigin), camera vectors and
// heights (y is never anchored) keep absolute coordinates: they need no sub-metre precision and must stay keyed to real places.
// One-time shifts (documented): wall tangent coordinates (dot(world, wall tangent): brick bands, 0.2 m brick hash, granite plinth 1.8 m)
// cannot carry an exact phase for walls at any angle, so they shift once when the anchor moves (beyond 6 km); in Seoul they read local
// once the camera is more than 6 km from the station anchor. Ground grain hash gdH gains the same mod 1024 as trH, so the procedural
// cracks and grain in Seoul are a new random draw of the same statistics (once, at deploy), then fixed for every anchor.
// Hanriver water (Seoul only, under 30 km from the origin) and lake ripples keep absolute coordinates. No new uniforms, textures or draws.
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/data/streamer-shaders.json', import.meta.url);
const d = JSON.parse(readFileSync(P, 'utf8'));
if (d.misc.r03u) { console.error('local-anchor-detail: already applied'); process.exit(1); }
const hook = (sec, k) => { const p = d[sec].find(([n]) => n === k); if (!p) throw new Error(`missing ${sec}:${k}`); return p; };
let n = 0;
const fail = m => { console.error('local-anchor-detail: ' + m); process.exit(1); };
// replace in an object slot (array pair [k, src] -> index 1, plain array -> index i), expecting exactly `want` matches
const rep = (arr, i, a, b, want = 1) => { const c = arr[i].split(a).length - 1; if (c !== want) fail(`${c} matches (expected ${want}): ${a.slice(0, 80)}`); arr[i] = arr[i].split(a).join(b); n += c; };

// Shared GLSL, guarded so terrain + ground in one program declare it once
const U = '\n#ifndef R03U\n#define R03U\nuniform vec3 uR01O;\n#endif\n';
const F = '\n#ifndef R03F\n#define R03F\nvec2 r03(vec2 l,vec2 f,float P){return l*f+mod(floor(uR01O.xz/8192.+.5)*mod(8192.*f,P),P);}vec2 r03(vec2 l,float f,float P){return r03(l,vec2(f),P);}\n#endif\n';
d.misc.r03u = U; // vertex side, read by wvV in src/streamer.js

// Paren aware call rewrite: NAME(vXW.xz[*f][+rest]) -> emit(f, rest); returns count
function calls(src, name, W, emit) {
  const head = `${name}(${W}.xz`; let out = '', i = 0, c = 0;
  for (;;) {
    const j = src.indexOf(head, i); if (j < 0) break;
    const prev = src[j - 1]; if (prev && /\w/.test(prev)) { out += src.slice(i, j + 1); i = j + 1; continue; }
    let k = j + name.length + 1, dep = 1; while (dep) { const ch = src[++k]; if (ch === '(') dep++; else if (ch === ')') dep--; if (k > src.length) fail('unbalanced ' + name); }
    const arg = src.slice(j + name.length + 1 + W.length + 3, k); // after "vXW.xz"
    const m = /^(?:\*([\d.]+))?(?:\+(.*))?$/.exec(arg); if (!m) fail(`cannot parse ${name}(${W}.xz${arg})`);
    out += src.slice(i, j) + emit(m[1] || '1.', m[2]); i = k + 1; c++;
  }
  return [out + src.slice(i), c];
}
const callAll = (arr, i, name, W, emit, want) => { const [s, c] = calls(arr[i], name, W, emit); if (c !== want) fail(`${name}(${W}: ${c} calls (expected ${want})`); arr[i] = s; n += c; };
const trNL = L => (f, r) => `trN(r03(${L}.xz,${f},1024.)${r ? '+' + r : ''})`;

// ---- wall (r01v vertex already writes vR01L)
const wC = hook('wall', 'common'), wCol = hook('wall', 'color_fragment');
rep(wC, 1, 'varying vec3 vR01L;', 'varying vec3 vR01L;' + U + F);
rep(wCol, 1, 'rfU=vec2(vR01W.x,-vR01W.z)/3.00,', 'rfU=r03(vR01L.xz,1./3.,1.)*vec2(1.,-1.),');
rep(wCol, 1, 'wlU=vec2(dot(vR01W,wT),vR01W.y)/1.80,', 'wlU=vec2(dot(vR01L,wT),vR01W.y)/1.80,');
rep(wCol, 1, 'float wU=dot(vR01W,wT)', 'float wU=dot(vR01L,wT)');
rep(wCol, 1, 'trN(vR01L.xz*.06+3.7)', 'trN(r03(vR01L.xz,.06,1024.)+3.7)');
for (const p of d.wall) { const c = calls(p[1], 'trN', 'vR01W', trNL('vR01L')); p[1] = c[0]; n += c[1]; }
if (d.wall.some(p => /trN\(vR01W/.test(p[1]))) fail('wall trN left');

// ---- road (shared vertex: declare the local varying in the fragment)
const rC = hook('road', 'common'), rCol = hook('road', 'color_fragment'), rNm = hook('road', 'normal_fragment_maps'), rEm = hook('road', 'emissivemap_fragment');
rep(rC, 1, 'varying float vR01D;', 'varying float vR01D;varying vec3 vR01L;' + U + F);
rep(rCol, 1, 'r01WalkUv=vec2(vR01W.x,-vR01W.z)/2.30,', 'r01WalkUv=r03(vR01L.xz,1./2.3,1.)*vec2(1.,-1.),');
for (const p of d.road) { p[1] = p[1].split('fwidth(vR01W.xz)').join('fwidth(vR01L.xz)'); const c = calls(p[1], 'trN', 'vR01W', trNL('vR01L')); p[1] = c[0]; n += c[1]; }
rep(rNm, 1, 'vec2 ep=vR01W.xz*6.5;', 'vec2 ep=r03(vR01L.xz,6.5,1024.);');
// puddle streaks: cell lattice on the 1024 phase (precise); the light colour hash trH(c0*1.7+...) needs c0 on a 10240 period
// (1.7 * 10240 = 17 * 1024), so the cell index gets the whole difference between the 10240 and 1024 phases added back
rep(rEm, 1, 'wP=vR01W.xz;', 'wP=vR01L.xz;');
rep(rEm, 1, 'trN(wP*1.35)', 'trN(r03(wP,1.35,1024.))');
rep(rEm, 1, 'trN(wP*4.2)', 'trN(r03(wP,4.2,1024.))');
rep(rEm, 1, 'gv=(wP+off)/sp;', 'gv=r03(wP+off,1./sp,1024.);');
rep(rEm, 1, 'float ch=trH(c0*1.7+off+7.3);', 'vec2 cK=r03(vec2(0.),1./sp,10240.)-r03(vec2(0.),1./sp,1024.);float ch=trH((c0+1024.*floor(cK/1024.+.5))*1.7+off+7.3);');
rep(rEm, 1, '))*sp-off;', '));');
rep(rEm, 1, 'vec2 dL=wP-lp;', 'vec2 dL=(gv-lp)*sp;');
rep(rEm, 1, 'trN(wP*.06)', 'trN(r03(wP,.06,1024.))');
if (d.road.some(p => /(trN|trH|fwidth|dFd[xy])\(vR01W/.test(p[1]))) fail('road fine lookup left');

// ---- shop (wvV writes vShL)
const sC = hook('shop', 'common'), sCol = hook('shop', 'color_fragment');
rep(sC, 1, 'varying vec3 vShW,vShN;', 'varying vec3 vShW,vShN,vShL;' + U + F);
rep(sCol, 1, 'dot(dFdx(vShW),sR0)', 'dot(dFdx(vShL),sR0)');
rep(sCol, 1, 'dot(dFdy(vShW),sR0)', 'dot(dFdy(vShL),sR0)');
rep(sCol, 1, 'trH(floor(vShW.xz*4.))', 'trH(floor(r03(vShL.xz,4.,1024.)))');

// ---- terrain (wvV writes vTrL) + plaza
const T = d.terrain;
rep(T, 0, 'varying vec3 vTrW,vTrN;', 'varying vec3 vTrW,vTrN,vTrL;' + U + F);
rep(T, 0, 'return w+.14*trN(p+vec2(t*.38,-t*.28));}', 'return w+.14*trN(p+vec2(t*.38,-t*.28));}'
  + 'float trFL(vec2 l,float f,vec2 c){return .55*trN(r03(l,f,1024.)+c)+.3*trN(r03(l,f*2.13,1024.)+c*2.13+7.1)+.15*trN(r03(l,f*4.47,1024.)+c*4.47+19.3);}\n'
  + 'float trH2L(vec2 l,float f,vec2 c){return trN(r03(l,f*.55,1024.)+c*.55)*.55+trN(r03(l,f*1.75,1024.)+c*1.75)*.45;}\n'
  // trWv on the local position: octave 1 phase = anchor*.085; octave 2 R*anchor*.1785 with R*n = m/5; octave 3 R*R*anchor*.37485 with R*R*n = m/25
  + 'float trWvL(vec2 l,float t){mat2 R=mat2(.8,-.6,.6,.8);vec2 a=floor(uR01O.xz/8192.+.5),p=l*.085;float w=.52*trN(p+mod(a*mod(8192.*.085,1024.),1024.)+vec2(t*.38,t*.24));'
  + 'p=R*p*2.1;w+=.27*trN(p+mod(vec2(4.*a.x+3.*a.y,-3.*a.x+4.*a.y)*292.4544,1024.)+17.3+vec2(-t*.34,t*.24));'
  + 'p=R*p*2.1;return w+.14*trN(p+mod(vec2(7.*a.x+24.*a.y,-24.*a.x+7.*a.y)*122.830848,1024.)+R*vec2(17.3)*2.1+17.3+vec2(t*.38,-t*.28));}\n');
for (const i of [1, 3]) {
  T[i] = T[i].split('fwidth(vTrW.xz').join('fwidth(vTrL.xz');
  const a = calls(T[i], 'trN', 'vTrW', trNL('vTrL')); T[i] = a[0]; n += a[1];
  const b = calls(T[i], 'trF', 'vTrW', (f, r) => `trFL(vTrL.xz,${f},vec2(${r || '0.'}))`); T[i] = b[0]; n += b[1];
}
callAll(T, 3, 'trH2', 'vTrW', (f, r) => `trH2L(vTrL.xz,${f},vec2(${r || '0.'}))`, 6);
rep(T, 1, 'trWv(vTrW.xz,uTime)', 'trWvL(vTrL.xz,uTime)');
rep(T, 1, 'trWv(vTrW.xz+vec2(.45,0.),uTime)', 'trWvL(vTrL.xz+vec2(.45,0.),uTime)');
rep(T, 1, 'trWv(vTrW.xz+vec2(0.,.45),uTime)', 'trWvL(vTrL.xz+vec2(0.,.45),uTime)');
rep(T, 1, 'vec2 uQ=vTrW.xz/vec2(3.,1.5),', 'vec2 uQ=r03(vTrL.xz,1./vec2(3.,1.5),1024.),');
if (T.some(s => /(trN|trF|trH2|trWv|fwidth)\(vTrW/.test(s))) fail('terrain fine lookup left');
rep(d.plaza, 1, 'wkU=vec2(vTrW.x,-vTrW.z)/2.30,', 'wkU=r03(vTrL.xz,1./2.3,1.)*vec2(1.,-1.),');

// ---- ground detail (vGdW becomes local in the vertex: misc.gl 2, 3)
const gl = d.misc.gl;
if (gl[2] !== 'varying vec2 vGdW;' || gl[3] !== 'vGdW=(modelMatrix*vec4(transformed,1.)).xz;') fail('misc.gl ground slots moved');
gl[2] = 'varying vec2 vGdW;' + U; gl[3] = 'vGdW=(mat3(modelMatrix)*transformed).xz+(modelMatrix[3].xz-uR01O.xz);'; n += 2;
const G = d.ground;
rep(G, 0, 'varying vec2 vGdW;', 'varying vec2 vGdW;' + U + F);
rep(G, 0, 'float gdH(vec2 p){p=fract(p*vec2(127.1,311.7));', 'float gdH(vec2 p){p=fract(mod(p,1024.)*vec2(127.1,311.7));');
rep(G, 1, 'gdN(p/6.)', 'gdN(r03(p,1./6.,1024.))');
rep(G, 1, 'gdN(p/1.4+17.)', 'gdN(r03(p,1./1.4,1024.)+17.)');
rep(G, 1, 'gdN(p/2.6+5.3+(gdN(p*1.3)-.5)*.35+(gdN(p*7.)-.5)*.05)', 'gdN(r03(p,1./2.6,1024.)+5.3+(gdN(r03(p,1.3,1024.))-.5)*.35+(gdN(r03(p,7.,1024.))-.5)*.05)');
rep(G, 1, 'gdN(p/15.+2.)', 'gdN(r03(p,1./15.,1024.)+2.)');
rep(G, 1, 'gdH(floor(p*5.))', 'gdH(floor(r03(p,5.,1024.)))');

writeFileSync(P, JSON.stringify(d));
console.log(`local-anchor-detail: streamer-shaders.json ${n} edits`);
