// Individual shop fronts on well-known shopping streets: which bay has which front comes from public/data/storefronts/<area>.json,
//   the shapes from storefront-kit.js. So far: the streets round Seoul Nat'l Univ. station with Sharosu-gil, and Hongdae round the Red Road.
//   A front lies on the game's own shop wall. Room, glass, door and real sign stay, so every shop can still be entered.
//   shop-frames.js, shop-alley-dress.js (awnings) and shop-fronts.js (goods, bikes) leave a bay with a front of its own alone: owns().
//   Which front stands where is an estimate unless the data's note names a photograph (scripts/snu-station/FRONTS.md).
//   Drawing: one mesh for all areas (+1 draw call within RANGE of a front, no shadow pass), at most LIMIT triangles (LOW on low settings, without the
//   nearest level), nearest bays first, three levels of detail by distance. Built 1.2 ms a frame when the player has moved STEP metres. Out of the main bundle.
import { shopFronts, shopShut, shutterKey, stairOf, taken } from './shop-frames.js';
import { partsOff } from './box-set.js';
import { front, writer } from './storefront-kit.js';
import { streetsNear } from './street-areas.js';
import { STREETS } from './street-areas-list.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';

// Districts with fronts: their data files, the box round them [x0, x1, z0, z1] in metres and the 500 m tiles they touch. Only the files of the district
//   the player is in are fetched. Another district is one more line here (at least 400 m from the others) and its areas in fronts.mjs.
export const DISTRICTS = [
  { files: ['sharosu', 'station-back', 'gwanak-west', 'north', 'nakseongdae'], box: [-2760, -1480, 9120, 9960], tiles: [-6, -3, 18, 19] },
  { files: ['hongdae-red-road', 'hongdae-station', 'hongdae-club'], box: [-5300, -4400, 850, 2250], tiles: [-11, -9, 1, 4] },
  { files: ['jongno-nakwon', 'jongno-insadong', 'jongno-donhwamun', 'jongno-avenue', 'jongno-samga', 'jongno-euljiro'], box: [380, 2060, -1250, 330], tiles: [0, 4, -3, 0] },
  { place: 'ansan', files: ['ansan-rodeo'], box: [-12630, -12150, 27320, 27725], tiles: [-26, -25, 54, 55] }, // 안산중앙역로데오거리
  { files: ['gangnam-east', 'gangnam-west', 'gangnam-south'], box: [4060, 4800, 6940, 8000], tiles: [8, 9, 13, 16] }, // round Gangnam Station: scripts/gangnam/README.md
  // Myeongdong lies inside the south west corner of the Jongno box, which has no fronts there: the last district that fits counts, up to pad metres outside its box.
  { place: 'pyeongtaek', files: ['pyeongtaek-sinjang'], box: [6340, 6700, 53780, 54035], tiles: [12, 13, 107, 108] }, // 송탄신장쇼핑몰
  { files: ['myeongdong'], box: [345, 735, 180, 690], pad: 95, tiles: [0, 1, 0, 1] },
  { place: 'goyang', files: ['goyang-lafesta'], box: [-18600, -18110, -10740, -10230], tiles: [-38, -37, -22, -21] }, // 일산라페스타
  { files: ['sinchon-yonsei', 'sinchon-myeongmul', 'sinchon-south'], box: [-3990, -3040, 720, 1480], tiles: [-8, -7, 1, 2] },
  { place: 'bucheon', files: ['bucheon-rodeo'], box: [-17470, -17120, 8800, 9110], tiles: [-35, -35, 17, 18] }, // 부천역북부로데오거리
  { files: ['konkuk-food', 'konkuk-rodeo', 'konkuk-lamb'], box: [7690, 8340, 2440, 3200], tiles: [15, 16, 4, 6] }, // round Konkuk Univ. Station: scripts/konkuk/README.md
  { place: 'uijeongbu', files: ['uijeongbu-budae'], box: [6100, 6510, -19900, -19510], tiles: [12, 13, -40, -40] }, // 부대찌개거리
  { files: ['seongsu-station', 'seongsu-yeonmu', 'seongsu-east'], box: [6600, 7285, 2370, 2880], tiles: [13, 14, 4, 5] }, // round Seongsu Station: scripts/seongsu/README.md
  { place: 'anyang', files: ['anyang-first'], box: [-5200, -4730, 18315, 18740], tiles: [-11, -10, 36, 37] }, // 안양일번가
  { files: ['itaewon-north', 'itaewon-west', 'itaewon-east'], box: [1040, 1780, 3410, 3850], tiles: [2, 3, 6, 7] }, // round Itaewon Station: scripts/itaewon/README.md
  { files: ['jeongja-cafe'], box: [11050, 11450, 21300, 22050], tiles: [22, 22, 42, 44] }, // 정자카페거리
  { files: ['seomyeon-youth', 'seomyeon-first', 'seomyeon-jeonpo', 'seomyeon-north'], box: [183270, 184300, 266900, 268100], tiles: [366, 368, 533, 536] }, // Seomyeon, Busan: scripts/seomyeon/README.md
  { place: 'yongin', files: ['yongin-bojeong'], box: [11530, 11820, 27070, 27340], tiles: [23, 23, 54, 54] }, // 보정동카페거리
  { files: ['dongseongno-north', 'dongseongno-middle', 'dongseongno-south'], box: [142540, 143115, 187690, 188705], tiles: [285, 286, 375, 377] }, // Dongseongno, Daegu: scripts/dongseongno/README.md
  { files: ['ingye-nahye'], box: [4770, 5140, 33435, 33750], tiles: [9, 10, 66, 67] }, // 나혜석거리
  { place: 'eunhaeng', files: ['eunhaeng-skyroad'], box: [39520, 39890, 137180, 137575], tiles: [79, 79, 274, 275] }, // eunhaeng, Daejeon
  { place: 'dunsan', files: ['dunsan-timeworld'], box: [35000, 35390, 134535, 134930], tiles: [70, 70, 269, 269] }, // dunsan, Daejeon
];
// The other shopping streets (data/streets/, scripts/streets/README.md) have one file each. They may touch one another and a district above:
//   every area within PAD metres counts at once, so the fronts on both sides of a border stand together.
export const FILES = [...DISTRICTS.flatMap(d => d.files), ...Object.keys(STREETS)];
const PAD = 120, inTiles = (t, e) => e.tx >= t[0] && e.tx <= t[1] && e.tz >= t[2] && e.tz <= t[3];
/** What the player is near: files to have, and the tiles they touch */
export function around(x, z, streets = STREETS) {
  const d = DISTRICTS.findLast(({ box: b, pad = PAD }) => x > b[0] - pad && x < b[1] + pad && z > b[2] - pad && z < b[3] + pad), near = streetsNear(x, z, PAD, streets);
  // two metres more: the building of a wall at the edge of a tile may belong to the next one
  return { files: [...d ? d.files : [], ...near], tiles: [...d ? [d.tiles] : [], ...near.map(k => { const b = streets[k]; return [b[0] - 2, b[1] + 2, b[2] - 2, b[3] + 2].map(v => Math.floor(v / 500)); })] };
}
export const RANGE = 95, NEAR = 34, MID = 62, STEP = 7, LIMIT = 19500, LOW = 9000;
const cell = (x, z) => Math.round(x / 4) + ',' + Math.round(z / 4);

/** Finds the entry of a wall by its middle (within 1.2 m) and the way it faces (degrees, 0 = north, 90 = east) */
export function wallIndex(files) {
  const M = new Map();
  for (const j of files) for (const w of j.walls) { const k = cell(...w.at); M.has(k) ? M.get(k).push(w) : M.set(k, [w]); }
  return (x, z, nx, nz) => {
    let best = null, bd = 1.2;
    for (const a of [-4, 0, 4]) for (const b of [-4, 0, 4]) for (const w of M.get(cell(x + a, z + b)) || []) {
      const d = Math.hypot(w.at[0] - x, w.at[1] - z), f = w.face * Math.PI / 180;
      if (d < bd && Math.sin(f) * nx - Math.cos(f) * nz > .8) { bd = d; best = w; }
    }
    return best;
  };
}

const HEAD = 'attribute vec2 aUv;attribute vec4 aSf;varying vec2 vQ;flat varying vec4 vF;\n';
const SURFACE = `
float sfC=floor(vF.x*255.+.5),sfS=vF.y*255.,sfGlow=0.,sfR=.8,sfM=0.;
vec2 q=vQ,fw=max(vec2(.0004),fwidth(q));float fa=max(fw.x,fw.y);
vec3 c=diffuseColor.rgb;
#define LN(d,r,w) ((1.-smoothstep(max(0.,(r)-(w)),(r)+(w),abs(d)))*min(1.,(r)/(w)))
float blot=sfN(q*1.7+sfS),fine=sfN(q*vec2(23.,17.));
if(sfC<.5){c*=.93+.1*blot+.04*fine*step(fa,.05);sfR=.62;}
else if(sfC<2.5){
 // wood: upright boards (1) or boards lying (2)
 vec2 p=sfC<1.5?q:q.yx;float b=sfC<1.5?.11:.13,i=floor(p.x/b),x=(fract(p.x/b)-.5)*b,g=sfH(i+sfS);
 float grain=sfN(vec2(p.x*90.,p.y*3.+g*50.));grain=mix(grain,.5,smoothstep(.004,.015,fa));
 c*=(.78+.36*g)*(.82+.34*grain);c*=1.-.7*LN(abs(x)-b*.5,.004,fa);sfR=.7;}
else if(sfC<3.5){
 float r=floor(q.y/.067),k=(q.x+mod(r,2.)*.1)/.2;vec2 e=vec2((fract(k)-.5)*.2,(fract(q.y/.067)-.5)*.067);float g=sfH(floor(k)+r*17.);
 float j=max(LN(abs(e.x)-.1,.005,fa),LN(abs(e.y)-.0335,.005,fa));c=mix(c*(.72+.5*g),vec3(.42,.39,.35),j*.8);c*=1.-.35*smoothstep(.7,0.,q.y)*blot;sfR=.9;}
else if(sfC<4.5){vec2 t=q/.1,e=(fract(t)-.5)*.1;float j=max(LN(abs(e.x)-.05,.003,fa),LN(abs(e.y)-.05,.003,fa));c*=.93+.12*sfH(floor(t.x)+floor(t.y)*31.);c=mix(c,vec3(.36,.35,.33),j*.75);c*=1.-.3*smoothstep(.6,0.,q.y)*blot;sfR=.22;}
else if(sfC<5.5){float s=sin(q.x*78.);c*=1.+.28*s*(1.-smoothstep(.012,.04,fw.x));c=mix(c,vec3(.23,.1,.05),.35*smoothstep(.62,.9,sfN(q*vec2(3.,1.2)+sfS)));sfR=.5;}
else if(sfC<6.5){sfR=.07;sfGlow=.55;}
else if(sfC<7.5){float s=smoothstep(-.5-fw.x*4.,.5+fw.x*4.,sin(q.x*13.)*2.);c=mix(c,vec3(.72,.69,.62),s);c*=.9+.14*blot;sfR=.9;sfGlow=.06;}
else if(sfC<8.5){
 // menu or poster: blocks of pictures and rows of lines, never letters
 vec2 u=q;float dark=step(dot(c,vec3(.33)),.16);vec3 ink=mix(vec3(.05),vec3(.8),dark),h=vec3(sfH(sfS),sfH(sfS+3.),sfH(sfS+5.));
 float v=fract(u.y*.999),row=floor(v*14.);float line=step(.35,fract(v*14.))*step(.12,u.x)*step(u.x,.35+.5*sfH(row+sfS));
 float pic=step(.52,v)*step(.1,u.x)*step(u.x,.9)*step(v,.92);vec2 d=fract(vec2(u.x*2.,v*4.6))-.5;
 vec3 food=mix(c*.8,mix(vec3(.5,.2,.07),h*.5,.3),1.-smoothstep(.3,.36,length(d)));
 c=mix(c,ink,line*(1.-pic)*.75);c=mix(c,food,pic*step(sfH(sfS+9.),.7));sfR=.6;sfGlow=.12;}
else if(sfC<9.5){sfGlow=1.;}
else if(sfC<10.5){c*=.85+.3*fine;sfR=.75;}
else if(sfC<11.5){c*=.86+.2*blot+.06*(fine-.5);c*=1.-.25*smoothstep(.35,0.,q.y)*blot;sfR=.95;}
else if(sfC<12.5){vec2 t=q/vec2(.6,.4),e=(fract(t)-.5)*vec2(.6,.4);c*=.88+.2*sfH(floor(t.x)+floor(t.y)*13.)+.1*(fine-.5);c*=1.-.5*max(LN(abs(e.x)-.3,.003,fa),LN(abs(e.y)-.2,.003,fa));sfR=.55;}
else if(sfC<13.5){float r=floor(q.y/.16),k=q.x/.2+mod(r,2.)*.5;c*=.7+.5*sfH(floor(k)+r*7.);float y=fract(q.y/.16);c*=1.-.55*smoothstep(.75,1.,y)*(1.-smoothstep(.03,.1,fa));c*=1.-.4*LN((fract(k)-.5)*.2,.004,fa);sfR=.85;}
else if(sfC<14.5){c*=.86+.2*blot;c*=1.-.12*LN((fract(q.x/.9)-.5)*.9,.008,fa);sfR=.92;sfGlow=.06;}
else{c*=.92+.1*sfN(q*vec2(2.,60.));sfR=.36;sfM=.6;}
c*=vF.z;diffuseColor.rgb=c;`;

export function material(THREE, night) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0, envMapIntensity: .7 });
  m.onBeforeCompile = s => {
    s.uniforms.uSfN = night;
    s.vertexShader = HEAD + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=aUv*.01;vF=aSf;');
    s.fragmentShader = `uniform float uSfN;varying vec2 vQ;flat varying vec4 vF;
float sfH(float n){return fract(sin(mod(n,289.)*12.9898)*4375.5453);}
float sfN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.;return mix(mix(sfH(n),sfH(n+1.),f.x),mix(sfH(n+57.),sfH(n+58.),f.x),f.y);}
` + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + SURFACE)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=sfR;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=sfM;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
// After dark: lamps shine, dark glass shows the warm room, the rest takes the light of the shop and of the street (estimates).
if(sfC>8.5&&sfC<9.5)totalEmissiveRadiance+=diffuseColor.rgb*(.25+uSfN*2.6);
else if(sfC>5.5&&sfC<6.5)totalEmissiveRadiance+=uSfN*vec3(.30,.17,.07)*(.35+.65*sfN(q*vec2(2.3,1.4)+sfS));
else totalEmissiveRadiance+=uSfN*diffuseColor.rgb*vec3(1.,.86,.68)*(.10+sfGlow);`);
  };
  m.customProgramCacheKey = () => 'storefronts-3';
  return m;
}

export function createStorefronts({ THREE }, scene) {
  const G = () => globalThis.__game, Q = new URLSearchParams(globalThis.location?.search), night = { value: 0 };
  let here = '', spots = [], find = null, request = null, mesh = null, job = null, key = '', dead = false, raf = 0, wait = 0, rev = 0;
  const listeners = globalThis.__storefrontsChanged ||= new Set(); // whoever draws things a front replaces
  let known = new Map();
  const have = new Map(); // file -> its walls, of the set that stands
  const slot = (x, z) => Math.round(x / 2) + ',' + Math.round(z / 2);
  function changed() { rev++; for (const f of listeners) f(); }
  let motel = null; const floorTurn = () => scene.userData.marketFloorTurn || 0;
  const guest = { get rev() { return (motel?.rev || 0) + floorTurn(); }, at: (x, z) => !!motel?.at(x, z) || !!globalThis.__marketFloor?.(x, z, 0) };
  const stats = globalThis.__storefronts = {
    // The fronts of the bays of the wall whose middle is (x, z), as in the data. null until the files of this district have come.
    get ready() { return !!find; }, wallAt: (x, z, nx, nz) => find?.(x, z, nx, nz)?.bays || null,
    bays: 0, total: 0, triangles: 0, longest: 0, get rev() { return rev + this.guest.rev; },
    // Bays that another module fits out: a motel (motels.js sets its { rev, at(x, z) }) or a market (markets/floor.js).
    set guest(g) { motel = g; }, get guest() { return guest; },
    // Does the bay whose middle is near (x, z) have a front of its own?
    owns(x, z) { for (const a of [0, -1, 1]) for (const b of [0, -1, 1]) for (const p of known.get(Math.round(x / 2) + a + ',' + (Math.round(z / 2) + b)) || []) if (Math.hypot(p[0] - x, p[1] - z) < p[2] * .5) return true; return this.guest.at(x, z); },
  };
  const tiles = () => { const t = G().streamer.relief?.tiles; return t ? [...t.values()].filter(e => spots.some(b => inTiles(b, e))) : []; };
  // Every bay with a front: [x, z, width, the quad, index of the bay, its front]. Worked out once for each loaded wall geometry.
  let read = new WeakMap();
  function* baysOf(e) {
    const geo = (e.waiting ? e.back : e)?.group?.userData.shopGeo, a = geo?.attributes, rects = e.signMesh?.userData.rects;
    if (!a?.position?.array?.length || !a.normal?.array?.length || !a.uv?.array?.length) return [];
    const was = read.get(geo); if (was && was.signs === e.signMesh?.id) return was.list;
    const list = [], quads = shopFronts(a.position.array, a.normal.array, a.uv.array, 0, 0, Infinity);
    yield;
    let done = 0;
    for (const f of quads) {
      if (!(++done & 63)) yield;
      const [x, z, rx, rz, nx, nz, , height, width, first, dir, n, seed, , , start] = f, w = find(x + rx * width * n / 2, z + rz * width * n / 2, nx, nz);
      if (!w) continue;
      w.bays.forEach((o, i) => {
        if (!o || i >= n) return;
        const bay = first + i * dir, m = (i + .5) * width;
        // A stair to the floors above keeps its open doorway, unless a real shop's sign hangs there.
        if (stairOf(width, seed, bay, height)) {
          let real = false;
          for (let k = 0; rects && k < rects.length && !real; k += 7) { const dx = rects[k] - x, dz = rects[k + 1] - z, t = dx * rx + dz * rz - i * width; real = Math.abs(dx * nx + dz * nz) < 1.2 && rects[k + 5] * nx + rects[k + 6] * nz > .9 && taken(t, width, bay - start); }
          if (!real) return;
        }
        list.push([x + rx * m, z + rz * m, width, f, i, o, geo.userData]);
      });
    }
    read.set(geo, { signs: e.signMesh?.id, list });
    return list;
  }
  function* build(px, pz, dark, rate) {
    const all = [], g = G(), coll = g.streamer.collider;
    for (const e of tiles()) { for (const b of yield* baysOf(e)) if (!guest.at(b[0], b[1])) all.push(b); yield; }
    // Only the bays that made it through the range and triangle limits
    // replace ordinary window frames. Never retain a tile in this index.
    const at = new Map();
    let moved = false;
    const near = all.map(b => [Math.hypot(b[0] - px, b[1] - pz), b]).filter(([d, b]) => d < RANGE && (px - b[0]) * b[3][4] + (pz - b[1]) * b[3][5] > -9).sort((p, q) => p[0] - q[0]);
    const W = writer(), low = partsOff(g, Q.get('relief')), limit = low ? LOW : LIMIT;
    let count = 0;
    for (const [d, [mx, mz, width, f, i, o, data]] of near) {
      const [x, z, rx, rz, nx, nz, y, height, , first, dir] = f, s = i * width, bay = first + i * dir, X = x + rx * s, Z = z + rz * s;
      const ground = (u, v) => { const h = g.surfaceAt?.(u, v, y + .5); return h > y - .8 && h < y + .8 ? h : y; };
      W.put({ x: X, y, z: Z, rx, rz, nx, nz, ky: height / 4.2, ground }, Math.abs(Math.round(mx * 7 + mz * 13)) % 251);
      const can = (a, e) => { const u = X + rx * a + nx * e, v = Z + rz * a + nz * e; return coll.kindAt?.(u, v) !== 1 && !(coll.roofAt?.(u, v, Infinity) > y + 2); };
      front(W, { s: Math.abs(Math.round(mx * 7 + mz * 13)) % 251, ...o }, width, bay, d < NEAR && !low ? 2 : d < MID ? 1 : 0, can, !shopShut(f, i, dark, rate, data?.open));
      const k = slot(mx, mz), owned = at.get(k);
      if (!moved && !known.get(k)?.some(p => p[0] === mx && p[1] === mz && p[2] === width)) moved = true;
      if (owned) owned.push([mx, mz, width]); else at.set(k, [[mx, mz, width]]);
      count++;
      if (W.triangles > limit) break;
      if (!(count & 1)) yield;
    }
    // Packed into small number types: 32 bytes a corner.
    const n = W.P.length / 3, ox = Math.round(px), oz = Math.round(pz), P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint16Array(n * 4), U = new Int16Array(n * 2), F = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      if (!(i % 1500)) yield;
      P[i * 3] = W.P[i * 3] - ox; P[i * 3 + 1] = W.P[i * 3 + 1]; P[i * 3 + 2] = W.P[i * 3 + 2] - oz;
      for (let k = 0; k < 3; k++) { N[i * 4 + k] = Math.round(W.N[i * 3 + k] * 127); C[i * 4 + k] = Math.round(Math.max(0, Math.min(1, W.C[i * 3 + k])) * 65535); }
      C[i * 4 + 3] = 65535; U[i * 2] = Math.round(W.U[i * 2] * 100); U[i * 2 + 1] = Math.round(W.U[i * 2 + 1] * 100);
      F[i * 4] = W.F[i * 3]; F[i * 4 + 1] = W.F[i * 3 + 1]; F[i * 4 + 2] = Math.round(W.F[i * 3 + 2] * 255);
    }
    yield;
    const I = n < 65536 ? new Uint16Array(W.I) : new Uint32Array(W.I);
    return { count, at, moved: moved || count !== stats.bays, total: all.length, triangles: W.triangles, P, N, C, U, F, I, ox, oz };
  }
  function show({ count, total, triangles, P, N, C, U, F, I, ox, oz }) {
    if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    stats.bays = count; stats.triangles = triangles; stats.total = total;
    if (!count) { mesh = null; return; }
    const geo = new THREE.BufferGeometry();
    for (const [k, a, s, norm] of [['position', P, 3], ['normal', N, 4, true], ['color', C, 4, true], ['aUv', U, 2], ['aSf', F, 4, true]]) geo.setAttribute(k, new THREE.BufferAttribute(a, s, !!norm));
    geo.setIndex(new THREE.BufferAttribute(I, 1)); geo.computeBoundingSphere();
    mesh = new THREE.Mesh(geo, show.m ||= material(THREE, night)); mesh.name = 'storefronts'; mesh.position.set(ox, 0, oz); mesh.receiveShadow = true; mesh.raycast = () => {};
    scene.add(mesh);
  }
  function drop() {
    if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null; }
    job = null; key = ''; wait = 0;
    stats.total = stats.bays = stats.triangles = 0;
    if (known.size) { known.clear(); changed(); }
  }
  function leave() {
    // A generator paused before the first mesh can still hold all the old
    // district's tiles. Also invalidate any pending wall index fetch.
    here = ''; spots = []; find = request = null; have.clear();
    read = new WeakMap();
    drop();
  }
  function tick(budget = 1.2) {
    const g = G(), p = g?.camera?.position;
    if (dead || !p || !g.streamer?.relief?.tiles) return;
    const next = around(p.x, p.z), want = next.files.join();
    if (!want || Q.get('relief') === '0') { if (here) leave(); return; }
    // Walking from one area into the next: the fronts that stand stay until the files of the next set are here.
    //   A set that shares no file with the last one (a teleport) starts empty.
    if (want !== here && !(find && next.files.some(f => have.has(f)))) { if (here) leave(); here = want; spots = next.tiles; }
    if (want === here && find) request = null; // also when the player turned back before the next set had come
    else if (request?.want !== want) {
      const loading = request = { want };
      Promise.all(next.files.map(async f => [f, have.get(f) || await fetch(new URL(`../data/storefronts/${f}.json`, import.meta.url)).then(r => r.ok ? r.json() : { walls: [] })])).then(l => {
        if (request !== loading) return;
        request = null; here = want; spots = next.tiles;
        have.clear(); for (const [f, j] of l) have.set(f, j);
        find = wallIndex(l.map(e => e[1])); read = new WeakMap(); job = null; key = '';
      }, () => { if (request === loading) request = null; });
    }
    if (!find) return;
    night.value = g.streamer.relief.night?.value ?? 0;
    if (!job && ++wait >= 12) {
      wait = 0;
      const dark = night.value, rate = g.streamer.windowRates?.[3] ?? 1;
      const k = [Math.round(p.x / STEP), Math.round(p.z / STEP), shutterKey(dark, rate), floorTurn(), ...tiles().map(e => ((e.waiting ? e.back : e)?.group?.userData.shopGeo?.id || 0) + '.' + (e.signMesh?.id || 0))].join();
      if (k !== key) { key = k; job = { run: build(p.x, p.z, dark, rate) }; stats.longest = 0; }
    }
    if (!job) return;
    const t0 = performance.now();
    do {
      const r = job.run.next();
      if (r.done) {
        show(r.value); job = null;
        known = r.value.at;
        if (r.value.moved) changed();
        break;
      }
    } while (performance.now() - t0 < budget);
    stats.longest = Math.max(stats.longest, performance.now() - t0);
  }
  stats.tick = tick;
  const loop = () => { if (dead) return; raf = nextTurn(loop); tick(); };
  if (typeof requestAnimationFrame === 'function') raf = nextTurn(loop);
  return { tick, get mesh() { return mesh; }, dispose() { dead = true; dropTurn(raf); leave(); show.m?.dispose(); delete globalThis.__storefronts; } };
}
