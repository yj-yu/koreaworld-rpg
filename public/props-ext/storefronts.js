// Individual shop fronts on well-known shopping streets: which bay has which front comes from public/data/storefronts/<area>.json,
//   the shapes from storefront-kit.js. So far: the streets round Seoul Nat'l Univ. station with Sharosu-gil, and Hongdae round the Red Road.
//   A front lies on the game's own shop wall. Room, glass, door and real sign stay, so every shop can still be entered.
//   shop-frames.js, shop-alley-dress.js (awnings) and shop-fronts.js (goods, bikes) leave a bay with a front of its own alone: owns().
//   Which front stands where is an estimate unless the data's note names a photograph (scripts/snu-station/FRONTS.md).
//   Drawing: one mesh for all areas (+1 draw call within RANGE of a front, no shadow pass), at most LIMIT triangles (LOW on low settings, without the
//   nearest level), nearest bays first, three levels of detail by distance. Built 1.2 ms a frame when the player has moved STEP metres. Out of the main bundle.
import { roomSlot, shopFronts, shopShut, shutterKey, stairOf, taken } from './shop-frames.js';
import { gwanakWall } from './gwanak-steps.js';
import { partsOff } from './box-set.js';
import { shortLeaf, sameLeaves, recessedSill } from './low-glass.js';
import { front, writer } from './storefront-kit.js';
import { streetsNear } from './street-areas.js';
import { STREETS } from './street-areas-list.js';
import { dropTurn, nextTurn } from '../lib/build-turn.js';

// Districts with fronts: their data files, the box round them [x0, x1, z0, z1] in metres and the 500 m tiles they touch. Only the files of the district
//   the player is near are fetched. Disjoint districts within 400 m share a group so both sides of a street can be visible.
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
  { place: 'guri', files: ['guri-doldari'], box: [14230, 14490, -3800, -3540], tiles: [28, 28, -8, -8] }, // 구리돌다리곱창골목
  { place: 'moran', files: ['moran-food'], box: [13380, 13432, 14878, 14939], tiles: [26, 26, 29, 29] }, // 성남모란역먹자골목
  { files: ['jeongja-cafe'], box: [11050, 11450, 21300, 22050], tiles: [22, 22, 42, 44] }, // 정자카페거리
  { files: ['seomyeon-youth', 'seomyeon-first', 'seomyeon-jeonpo', 'seomyeon-north'], box: [183270, 184300, 266900, 268100], tiles: [366, 368, 533, 536] }, // Seomyeon, Busan: scripts/seomyeon/README.md
  { place: 'yongin', files: ['yongin-bojeong'], box: [11530, 11820, 27070, 27340], tiles: [23, 23, 54, 54] }, // 보정동카페거리
  { place: 'pyeongchon', files: ['pyeongchon-hagwon'], box: [-1900, -1080, 19975, 20670], tiles: [-4, -3, 39, 41] }, // 평촌학원가
  { files: ['dongseongno-north', 'dongseongno-middle', 'dongseongno-south'], box: [142540, 143115, 187690, 188705], tiles: [285, 286, 375, 377] }, // Dongseongno, Daegu: scripts/dongseongno/README.md
  { place: 'paldal', files: ['paldal-tongdak'], box: [3400, 3660, 31700, 31960], tiles: [6, 7, 63, 63] }, // 수원팔달문통닭거리
  { place: 'sanbon', files: ['sanbon-rodeo'], box: [-4060, -4010, 22932, 22978], tiles: [-9, -9, 45, 45] }, // 군포산본로데오거리
  { files: ['ingye-nahye'], box: [4770, 5140, 33435, 33750], tiles: [9, 10, 66, 67] }, // 나혜석거리
  { place: 'daeheung', group: 'daejeon-centre', files: ['daeheung-culture'], box: [39285, 39495, 137510, 137685], tiles: [78, 78, 275, 275] }, // Daeheung-dong, Daejeon
  { place: 'eunhaeng', group: 'daejeon-centre', files: ['eunhaeng-skyroad'], box: [39520, 39890, 137180, 137575], tiles: [79, 79, 274, 275] }, // eunhaeng, Daejeon
  { place: 'dunsan', files: ['dunsan-timeworld'], box: [35000, 35390, 134535, 134930], tiles: [70, 70, 269, 269] }, // dunsan, Daejeon
  { place: 'bongmyeong', files: ['bongmyeong-spa'], box: [32140, 32365, 134020, 134260], tiles: [64, 64, 268, 268] }, // 봉명동, Daejeon
];
// A local module may cover just one lane. Do not reserve the entire surrounding
// block in the JSON catalogue or hide neighbouring garages and laundries.
const foodStreet = { box: [1216, 1457, 3488, 3526], tiles: [2, 2, 6, 7], estimated: true, load: () => import('./itaewon.js') };
export const AREAS = [
  ...DISTRICTS, foodStreet,
  { box: [6891, 6946, 2742, 2787], tiles: [13, 13, 5, 5], load: () => import('./seongsu.js') },
  { box: [-7449, -7286, 5793, 5894], tiles: [-15, -15, 11, 11], estimated: true, load: () => import('./mullae.js') },
];
// Upper storeys have their own, smaller catchment inside any district (including
// a JSON district). Their program exports upper = { walls, prepare, draw }.
// They never replace a shop, even on a wall that has no local ground floor.
export const UPPER_AREAS = [
  { box: [33523, 33526, 133527, 133530], load: () => import('./eoeun-upper.js') },
  { box: foodStreet.box, load: () => import('./itaewon-upper.js') },
  { box: [1159, 1244, -102, -52], load: () => import('./euljiro-upper.js') },
  { box: [-7375, -7356, 5862, 5893], load: () => import('./mullae-loft.js') },
];
export const WALL_REACH = 1.2;
// The other shopping streets (data/streets/, scripts/streets/README.md) have one file each. They may touch one another and a district above:
//   every area within PAD metres counts at once, so the fronts on both sides of a border stand together.
export const FILES = [...DISTRICTS.flatMap(d => d.files), ...Object.keys(STREETS)];
const PAD = 120, inTiles = (t, e) => e.tx >= t[0] && e.tx <= t[1] && e.tz >= t[2] && e.tz <= t[3];
/** What the player is near: files to have, and the tiles they touch */
export function around(x, z, streets = STREETS) {
  const close = ({ files, box: b, pad = PAD }) => files && x > b[0] - pad && x < b[1] + pad && z > b[2] - pad && z < b[3] + pad;
  const d = AREAS.findLast(close), near = streetsNear(x, z, PAD, streets);
  // Preserve priority for nested districts (Myeongdong inside Jongno).
  const files = d ? [...d.files] : [], tiles = d ? [d.tiles] : [];
  if (d?.group) for (const other of DISTRICTS) {
    if (other !== d && other.group === d.group && close(other)) {
      files.push(...other.files);
      tiles.push(other.tiles);
    }
  }
  // two metres more: the building of a wall at the edge of a tile may belong to the next one
  for (const k of near) {
    const b = streets[k];
    files.push(k);
    tiles.push([b[0] - 2, b[1] + 2, b[2] - 2, b[3] + 2].map(v => Math.floor(v / 500)));
  }
  return { files, tiles };
}
export const RANGE = 95, NEAR = 34, MID = 62, STEP = 7, LIMIT = 19500, LOW = 9000;
const cell = x => Math.round(x / 4);

/** Finds the entry of a wall by its middle (within 1.2 m) and the way it faces (degrees, 0 = north, 90 = east) */
export function wallIndex(files) {
  const { add, find } = wallMap();
  files.forEach(add);
  return find;
}

function wallMap() {
  const columns = new Map();
  function add({ walls }, file) {
    for (const w of walls) {
      const x = cell(w.at[0]), z = cell(w.at[1]);
      let column = columns.get(x);
      if (!column) columns.set(x, column = new Map());
      let bucket = column.get(z);
      if (!bucket) column.set(z, bucket = []);
      // Equal distances keep catalogue order even if requests finish in reverse.
      let i = bucket.length;
      while (i && bucket[i - 1].file > file) i--;
      bucket.splice(i, 0, { w, file });
    }
  }
  function find(x, z, nx, nz) {
    let best = null, bd = WALL_REACH;
    const cx = cell(x), cz = cell(z);
    for (let a = -1; a <= 1; a++) {
      const column = columns.get(cx + a);
      if (!column) continue;
      for (let b = -1; b <= 1; b++) {
        const bucket = column.get(cz + b);
        if (!bucket) continue;
        for (const { w } of bucket) {
          const d = Math.hypot(w.at[0] - x, w.at[1] - z), f = w.face * Math.PI / 180;
          if (d < bd && Math.sin(f) * nx - Math.cos(f) * nz > .8) { bd = d; best = w; }
        }
      }
    }
    return best;
  }
  return { add, find };
}

// Publish each street when it arrives. Adjacent sets share both downloads
// and their retry timers. Only a file that leaves the set is cancelled.
function streetFiles(publish) {
  const active = new Map(), pending = new Set();
  let index = wallMap(), people = null;
  async function load(file, delay = 5000) {
    const { name, controller: { signal } } = file;
    try {
      const r = await fetch(new URL(`../data/storefronts/${name}.json`, import.meta.url), { signal });
      if (!r.ok) throw Error(name);
      const data = await r.json();
      if (signal.aborted) return;
      if (!Array.isArray(data?.walls) || data.walls.some(w => !Array.isArray(w?.at) || !Array.isArray(w.bays))) throw Error(name);
      index.add(data, file.order);
      file.data = data; people = null;
    } catch {
      if (!signal.aborted) {
        file.at = performance.now() + delay;
        file.delay = Math.min(delay * 2, 60000);
        pending.add(file);
      }
      return;
    }
    publish(index.find);
  }
  return {
    loaded: name => !!active.get(name)?.data,
    keepers() { return people ||= [...active.values()].flatMap(f => f.data?.keepers || []); },
    select(files) {
      people = null;
      for (const [name, file] of active) if (!files.includes(name)) {
        active.delete(name);
        pending.delete(file);
        file.controller.abort();
      }
      // Reindex retained walls in catalogue order, independent of arrival time.
      index = wallMap();
      let ready = false;
      files.forEach((name, order) => {
        const file = active.get(name);
        if (file) {
          file.order = order;
          if (file.data) { index.add(file.data, order); ready = true; }
        } else {
          const next = { name, order, controller: new AbortController() };
          active.set(name, next);
          load(next);
        }
      });
      publish(ready ? index.find : null);
    },
    retry() {
      if (!pending.size) return;
      const now = performance.now();
      for (const file of pending) if (now >= file.at) {
        pending.delete(file);
        load(file, file.delay);
      }
    },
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
  let lane = null, detail = null, fittedAt = null, laneLoad = null, laneRetry = 0;
  // A surveyed front replaces an illustration. Keep the fitted frame at a
  // stepped entrance, where the door leaf has to reach the raised pavement.
  function wallAt(x, z, nx, nz, count, height = Infinity) {
    const row = find?.(x, z, nx, nz), wall = row?.bays;
    const fitted = height >= 2.65 ? fittedAt?.(x, z, nx, nz)?.bays : null;
    if (!fitted || count != null && count !== fitted.length || wall && wall.length !== fitted.length) return wall || null;
    if (!wall) return fitted;
    return fitted.map((b, i) => {
      if (row.surveyed && wall[i] && !b?.threshold) return wall[i];
      const c = wall[i]?.c;
      return b && c ? { ...b, c } : b || wall[i];
    });
  }
  let upperArea = null, upperLoad = null, upper = null, upperRetry = 0;
  let here = null, spots = [], find = null, mesh = null, job = null, key = '', dead = false, raf = 0, wait = 0, rev = 0;
  const listeners = globalThis.__storefrontsChanged ||= new Set(); // whoever draws things a front replaces
  let known = new Map();
  const district = streetFiles(lookup => { find = lookup; reread(); });
  const slot = (x, z) => Math.round(x / 2) + ',' + Math.round(z / 2);
  function changed() { rev++; for (const f of listeners) f(); }
  // Keep this index independent of UV/room order. Inside a streamed tile
  // the old door instances and the replacement wall may coexist briefly.
  const sillKey = (x, z) => Math.round(x * 20) + ',' + Math.round(z * 20);
  let motel = null; const floorTurn = () => scene.userData?.marketFloorTurn || 0;
  const guest = { get rev() { return (motel?.rev || 0) + floorTurn(); }, at: (x, z) => !!motel?.at(x, z) || !!globalThis.__marketFloor?.(x, z, 0) };
  const stats = globalThis.__storefronts = {
    sills: null,
    sillAt(x, z) { return this.sills?.size ? this.sills.get(sillKey(x, z)) : null; },
    // The fronts of the bays of the wall whose middle is (x, z), as in the data. null until the files of this district have come.
    get ready() { return !!(find || detail); }, wallAt, wallSet: {},
    leaves: [], thresholds: [], bays: 0, upper: 0, total: 0, triangles: 0, longest: 0, get rev() { return rev + this.guest.rev; },
    // Bays that another module fits out: a motel (motels.js sets its { rev, at(x, z) }) or a market (markets/floor.js).
    set guest(g) { motel = g; }, get guest() { return guest; },
    // Does the bay whose middle is near (x, z) have a front of its own?
    owns(x, z) { for (const a of [0, -1, 1]) for (const b of [0, -1, 1]) for (const p of known.get(Math.round(x / 2) + a + ',' + (Math.round(z / 2) + b)) || []) if (Math.hypot(p[0] - x, p[1] - z) < p[2] * .5) return true; return this.guest.at(x, z); },
  };
  const PERIOD = 12;
  let displayed = [];
  const shown = e => e?.waiting ? e.back : e;
  // Capture the visible wall and its signs together. A pending upload may
  // change twice while a reader is suspended, even without camera movement.
  function sources(tiles) {
    const all = [];
    tiles.forEach((tile, slot) => {
      if (!spots.some(box => inTiles(box, tile)) && !(detail && inTiles(lane.tiles, tile))) return;
      const e = shown(tile), geo = e?.group?.userData.shopGeo;
      if (geo) all.push([slot, geo, e.signMesh, upper?.faces?.(slot)]);
    });
    return all;
  }
  // A finished mesh retains only identifiers, never a retired scene graph.
  function current(ids, tiles) {
    for (const [slot, geo, signs] of ids) {
      const e = shown(tiles.get(slot));
      if (e?.group?.userData.shopGeo?.id !== geo || e?.signMesh?.id !== signs) return false;
    }
    return true;
  }
  // Shopkeepers beside the goods outside, only where a file of this street names them.
  let folk = null, folkLoad = null, folkRetry = 0;
  function keepers() {
    const rows = district.keepers();
    if (!rows.length) { folk?.set(rows); return; }
    if (folk) { folk.set(rows); folk.step(); return; }
    if (folkLoad || performance.now() < folkRetry) return;
    folkLoad = import('./street-keepers.js').then(m => { if (!dead) folk = m.streetKeepers(); }).catch(() => { folkRetry = performance.now() + 5000; }).finally(() => { folkLoad = null; });
  }
  // Every bay with a front: [x, z, width, the quad, index of the bay, its front]. Worked out once for each loaded wall geometry.
  let read = new WeakMap();
  // Invalidate a suspended generator too. Keep the old drawing until the
  // replacement is ready. A late arrival cannot resurrect a departed street.
  function reread() {
    // The same lookup can see more streets. Consumers compare this token
    // before checking the walls they read, independently of mesh changes.
    stats.wallSet = {};
    read = new WeakMap(); job = null; key = '';
  }
  // Loading and leaving the narrow lane must not evict the surrounding
  // district, or stall its first frame if the optional module fails.
  function useLane(area) {
    if (lane !== area) {
      detail?.dispose?.();
      lane = area; detail = fittedAt = laneLoad = null; laneRetry = 0;
      reread();
    }
    if (!lane || detail || laneLoad || performance.now() < laneRetry) return;
    const loading = laneLoad = lane.load();
    loading.then(program => {
      if (laneLoad !== loading) return;
      const part = program.create(THREE, scene);
      const walls = part.walls.map(w => ({ ...w, bays: w.bays.map(b => b && { ...b, fitted: true }) }));
      fittedAt = wallIndex([{ walls }]);
      detail = part;
      laneLoad = null;
      reread();
    }).catch(() => {
      if (laneLoad === loading) { laneLoad = null; laneRetry = performance.now() + 5000; }
    });
  }
  function useUpper(area) {
    if (area !== upperArea) {
      upperArea = area; upper = upperLoad = null; upperRetry = 0;
      reread();
    }
    if (!area || upper || upperLoad || performance.now() < upperRetry) return;
    const loading = upperLoad = area.load();
    loading.then(({ upper: program }) => {
      if (upperLoad !== loading) return;
      upper = { ...program, find: wallIndex([program]) };
      upperLoad = null; reread();
    }).catch(() => {
      if (upperLoad === loading) { upperLoad = null; upperRetry = performance.now() + 5000; }
    });
  }
  // The optional face index may finish after signs arrive. Never cache its wall buffers.
  function* baysOf(slot, geo, signs, faces) {
    const a = geo.attributes, rects = signs?.userData.rects;
    if (!a?.position?.array?.length || !a.normal?.array?.length || !a.uv?.array?.length) return [[], []];
    const was = read.get(geo); if (was && was.slot === slot && was.signs === signs?.id && was.indexed === !!faces) return was.data;
    const c = geo.boundingSphere?.center;
    const host = [slot, geo.id, signs?.id, a.position.count, c?.x, c?.z];
    const list = [], parts = [], quads = shopFronts(a.position.array, a.normal.array, a.uv.array, 0, 0, Infinity);
    yield;
    let done = 0;
    for (const f of quads) {
      if (!(++done & 63)) yield;
      const [x, z, rx, rz, nx, nz, , height, width, first, dir, n, seed, , , start] = f;
      const mx = x + rx * width * n / 2, mz = z + rz * width * n / 2, bays = wallAt(mx, mz, nx, nz, n, height);
      const box = upperArea?.box;
      const high = upper && mx > box[0] - WALL_REACH && mx < box[1] + WALL_REACH && mz > box[2] - WALL_REACH && mz < box[3] + WALL_REACH && upper.find(mx, mz, nx, nz);
      if (high) {
        // Each section is addressed in metres along the whole wall. It need
        // not line up with the shop bays or skip over a staircase.
        for (const part of upper.prepare(high, f, signs?.userData, faces)) {
          const m = (part.a + part.b) / 2;
          parts.push([x + rx * m, z + rz * m, width * n, f, part, host]);
        }
        yield;
      }
      if (!bays) continue;
      bays.forEach((o, i) => {
        if (!o || i >= n) return;
        const local = o.fitted ? detail : null;
        const bay = first + i * dir, m = (i + .5) * width;
        // A stair to the floors above keeps its open doorway, unless a real shop's sign hangs there.
        if (stairOf(width, seed, bay, height)) {
          let real = false;
          for (let k = 0; rects && k < rects.length && !real; k += 7) { const dx = rects[k] - x, dz = rects[k + 1] - z, t = dx * rx + dz * rz - i * width; real = Math.abs(dx * nx + dz * nz) < 1.2 && rects[k + 5] * nx + rects[k + 6] * nz > .9 && taken(t, width, bay - start); }
          if (!real) return;
        }
        list.push([x + rx * m, z + rz * m, width, f, i, o, geo.userData, host, local?.lintel || o.threshold ? rects : null, local]);
      });
    }
    const data = [list, parts];
    read.set(geo, { slot, signs: signs?.id, indexed: !!faces, data });
    return data;
  }
  function* build(px, pz, dark, rate, rows, shift) {
    const all = [], above = [], g = G(), coll = g.streamer.collider;
    for (const row of rows) {
      const [list, parts] = yield* baysOf(...row);
      for (const b of list) if (!guest.at(b[0], b[1])) all.push(b);
      for (const b of parts) above.push(b);
      yield;
    }
    // Only the bays that made it through the range and triangle limits
    // replace ordinary window frames. Never retain a tile in this index.
    const at = new Map(), hosts = new Set(), leaves = [], thresholds = [], sills = new Map();
    let moved = false;
    const nearest = rows => rows.map(b => [Math.hypot(b[0] - px, b[1] - pz), b]).filter(([d, b]) => d < RANGE && (px - b[0]) * b[3][4] + (pz - b[1]) * b[3][5] > -9).sort((p, q) => p[0] - q[0]);
    const W = writer(), low = partsOff(g, Q.get('relief')), limit = low ? LOW : LIMIT;
    let count = 0;
    for (const [d, [mx, mz, width, f, i, o, data, host, rects, local]] of nearest(all)) {
      const [x, z, rx, rz, nx, nz, y, height, , first, dir] = f, s = i * width, bay = first + i * dir, X = x + rx * s, Z = z + rz * s;
      // The sign stand and planter stay on the sloping pavement beside the shared steps.
      const shared = i >= 2 && gwanakWall(x, z, nx, nz, width, f[11], y), drop = shared ? 1.2 : .8;
      const entry = o.threshold && local?.threshold?.(f, i, rects, coll, g.heightAt, o.threshold);
      const ground = entry ? (u, v) => Math.max(g.heightAt(u, v), coll.roadAt(u, v, y + .8, y))
        : (u, v, overhead) => {
          // A canopy can reach a higher pavement than a door or loose prop.
          const h = g.surfaceAt?.(u, v, y + .5);
          return h > y - drop && h < y + (overhead === true ? 2.2 : .8) ? h : y;
        };
      const seed = Math.abs(Math.round(mx * 7 + mz * 13)) % 251;
      W.put({ x: X, y, z: Z, rx, rz, nx, nz, ky: local?.front ? 1 : height / 4.2, ground }, seed);
      const can = (a, e) => { const u = X + rx * a + nx * e, v = Z + rz * a + nz * e; return coll.kindAt?.(u, v) !== 1 && !(coll.roofAt?.(u, v, Infinity) > y + 2); };
      const grade = (a, e, overhead) => ground(X + rx * a + nx * e, Z + rz * a + nz * e, overhead) - y;
      const open = !shopShut(f, i, dark, rate, data?.open, data?.hours, o.k === 'workshop' ? shift : undefined);
      const short = local?.lintel && shortLeaf(f, i, local.lintel, rects, grade, g.heightAt);
      const leaf = entry || open && short;
      const base = !shared && !entry && (short || (local?.front || o.k === 'workshop') &&
        recessedSill(W, f, i, o, grade, can, g.heightAt, local, rects));
      if (base) {
        const pin = sillKey(base.x, base.z), old = stats.sills?.get(pin);
        sills.set(pin, base);
        if (!old || old.y !== base.y || old.h !== base.h) moved = true;
      }
      if (entry) thresholds.push(entry);
      if (open && leaf) {
        leaf.tenant = data?.tenants?.get(roomSlot(f[14], dir > 0 ? i : f[11] - 1 - i));
        if (stats.leaves[leaves.length]?.tenant !== leaf.tenant) moved = true;
        leaves.push(leaf);
      }
      (local?.front || front)(W, { s: seed, ...o }, width, bay, d < NEAR && !low ? 2 : d < MID ? 1 : 0, can, open, height, grade, leaf, base?.lintel);
      const k = slot(mx, mz), owned = at.get(k);
      if (!moved && !known.get(k)?.some(p => p[0] === mx && p[1] === mz && p[2] === width)) moved = true;
      if (owned) owned.push([mx, mz, width]); else at.set(k, [[mx, mz, width]]);
      hosts.add(host); count++;
      if (W.triangles > limit) break;
      if (!(count & 1)) yield;
    }
    // Give the ground floor its usual budget, then fit complete sections
    // into the remaining space. Do not change ownership, shutter or stair data.
    let sections = 0;
    for (const [d, [mx, mz, length, f, part, host]] of nearest(above)) {
      if (W.triangles >= limit) break;
      const [x, z, rx, rz, nx, nz, y] = f, n = W.P.length, k = W.I.length;
      W.put({ x, y, z, rx, rz, nx, nz, ky: 1 }, Math.abs(Math.round(mx * 7 + mz * 13)) % 251);
      W.closed = false;
      upper.draw(W, part, length, d < NEAR && !low ? 2 : d < MID ? 1 : 0);
      if (W.triangles > limit) {
        W.I.length = k; W.P.length = W.N.length = W.C.length = W.F.length = n; W.U.length = n / 3 * 2;
        break;
      }
      if (W.I.length > k) { hosts.add(host); sections++; }
      if (!(sections & 3)) yield;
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
    return { count, sections, at, leaves, thresholds, sills, hosts: [...hosts], moved: moved || sills.size !== (stats.sills?.size || 0) || count !== stats.bays || !sameLeaves(stats.leaves, leaves) || !sameLeaves(stats.thresholds, thresholds), total: all.length, triangles: W.triangles, P, N, C, U, F, I, ox, oz };
  }
  function show({ count, sections, total, triangles, P, N, C, U, F, I, ox, oz }) {
    if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    stats.bays = count; stats.upper = sections; stats.triangles = triangles; stats.total = total;
    if (!triangles) { mesh = null; return; }
    const geo = new THREE.BufferGeometry();
    for (const [k, a, s, norm] of [['position', P, 3], ['normal', N, 4, true], ['color', C, 4, true], ['aUv', U, 2], ['aSf', F, 4, true]]) geo.setAttribute(k, new THREE.BufferAttribute(a, s, !!norm));
    geo.setIndex(new THREE.BufferAttribute(I, 1)); geo.computeBoundingSphere();
    mesh = new THREE.Mesh(geo, show.m ||= material(THREE, night)); mesh.name = 'storefronts'; mesh.position.set(ox, 0, oz); mesh.receiveShadow = true; mesh.raycast = () => {};
    scene.add(mesh);
  }
  function drop() {
    if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null; }
    job = null; key = ''; wait = 0; displayed = [];
    stats.leaves = []; stats.thresholds = []; stats.sills = null;
    detail?.mount?.([]);
    stats.total = stats.bays = stats.upper = stats.triangles = 0;
    if (known.size) { known.clear(); changed(); }
  }
  function leave() {
    // A generator paused before the first mesh can still hold all the old
    // district's tiles. Also invalidate any pending wall index fetch.
    useUpper(null);
    useLane(null);
    here = null; spots = [];
    district.select([]); folk?.set([]);
    drop();
  }
  function tick(budget = 1.2) {
    const g = G(), p = g?.camera?.position;
    if (dead) return;
    const tiles = g?.streamer?.relief?.tiles;
    if (!p || !tiles) { if (here !== null) leave(); return; }
    const close = area => {
      const b = area.box, pad = area === lane ? 150 : (area.pad ?? 120);
      return p.x > b[0] - pad && p.x < b[1] + pad && p.z > b[2] - pad && p.z < b[3] + pad;
    };
    const nextLane = AREAS.find(a => a.load && close(a)) || null;
    const next = around(p.x, p.z);
    if ((!next.files.length && !nextLane) || Q.get('relief') === '0') { if (here !== null) leave(); return; }
    const want = next.files.join();
    if (want !== here) {
      // A teleport retires the old geometry immediately. At a shared
      // boundary retain the drawing until its replacement is ready.
      if (here !== null && !(detail && lane === nextLane) && !next.files.some(district.loaded)) drop();
      here = want; spots = next.tiles;
      district.select(next.files);
    }
    useLane(nextLane);
    useUpper(UPPER_AREAS.find(area => {
      const [x0, x1, z0, z1] = area.box, pad = upperArea === area ? 150 : 120;
      return p.x > x0 - pad && p.x < x1 + pad && p.z > z0 - pad && p.z < z1 + pad;
    }) || null);
    district.retry();
    keepers();
    if (!find && !detail) return;
    night.value = g.streamer.relief.night?.value ?? 0;
    // Keep the last drawing through a pending upload. Once all its walls
    // have gone, release the old bays even if a roof is taking this frame.
    const refresh = mesh && !current(displayed, tiles);
    // Keep the last fitted sills during an in-place upload. A wall that
    // actually leaves the scene must release all its doors immediately.
    if (refresh && !displayed.some(([slot, id, , n, x, z]) => {
      const wall = shown(tiles.get(slot))?.group?.userData.shopGeo;
      const c = wall?.boundingSphere?.center;
      return wall?.id === id || stats.sills?.size && c && c.x === x && c.z === z && wall.attributes.position.count === n;
    })) drop();
    // The collider already knows the next tile before its walls appear.
    // Keep the visible roof with its landings until that upload is shown.
    if (detail?.tick) {
      const tile = detail.tileKey && tiles.get(detail.tileKey);
      if (tile?.waiting && !tile.back) detail.dispose();
      else if (!tile?.waiting && detail.tick(g.streamer.collider, budget)) return;
    }
    if (!job && (++wait >= PERIOD || refresh)) {
      if (wait >= PERIOD) wait = 0;
      const dark = night.value, rate = g.streamer.windowRates?.[3] ?? 1;
      const rows = sources(tiles);
      // An unlabelled workshop follows the print trade (estimate). Any
      // actual tenant's own schedule takes precedence, including at noon.
      const api = g.interact, shift = api?.shopSchedule?.(null, 'print')?.(api.metroHour());
      const k = [Math.round(p.x / STEP), Math.round(p.z / STEP), shutterKey(dark, rate), guest.rev, g.streamer.relief.hoursRevision, shift, partsOff(g, Q.get('relief')), ...rows.map(([, geo, signs, faces]) => geo.id + '.' + (signs?.id ?? '') + (faces ? 'w' : ''))].join();
      if (k !== key) { key = k; job = { run: build(p.x, p.z, dark, rate, rows, shift), guest: guest.rev, hours: g.streamer.relief.hoursRevision }; stats.longest = 0; }
    }
    if (!job) return;
    const t0 = performance.now();
    do {
      const r = job.run.next();
      if (r.done) {
        // A distant tile loading elsewhere in this district must not
        // starve this view. Recheck only walls the result actually draws.
        if (job.guest !== guest.rev || job.hours !== g.streamer.relief.hoursRevision || !current(r.value.hosts, tiles) || Math.hypot(p.x - r.value.ox, p.z - r.value.oz) > RANGE) {
          job = null; key = ''; wait = PERIOD - 1; break;
        }
        show(r.value); displayed = r.value.hosts; job = null;
        known = r.value.at; stats.leaves = r.value.leaves; stats.thresholds = r.value.thresholds; stats.sills = r.value.sills;
        detail?.mount?.(stats.thresholds, g.streamer.collider);
        if (r.value.moved) changed();
        break;
      }
    } while (performance.now() - t0 < budget);
    stats.longest = Math.max(stats.longest, performance.now() - t0);
  }
  stats.tick = tick;
  const loop = () => { if (dead) return; raf = nextTurn(loop); tick(); };
  if (typeof requestAnimationFrame === 'function') raf = nextTurn(loop);
  return { tick, get mesh() { return mesh; }, dispose() { dead = true; dropTurn(raf); leave(); folk?.dispose(); show.m?.dispose(); delete globalThis.__storefronts; } };
}
