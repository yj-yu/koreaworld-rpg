// Designated banner boards (현수막 지정게시대) on the pavements of Seoul's main roads. Korean districts may only hang street banners
//   on these registered steel frames: two posts about 6.5 m apart on the pavement, parallel to the kerb, with four stacked 5 m x 0.8 m
//   banner slots from about 2.2 m up (people walk under them) and banners on both faces. Contents here are made up generic public
//   campaigns and small local business adverts (no names, brands, phone numbers or politicians), drawn into one canvas atlas.
//   Where: class 1 to 3 roads at least 8 m wide, 30 or 60 m back from a way end (boards stand near junctions), on free pavement
//   with no building, tree trunk, lamp or bus stop in the span; about 12 % of such ends, at least 180 m apart. Counts and spots are
//   estimates: districts publish board counts (tens per district), not coordinates in a form used here.
//   Drawing: frames in the shared street box pool (box-pool.js), banners one textured instanced mesh (+1 draw call). Posts are solid.
//   Also (2026-12-19) public notice banners tied between two street trees 5 to 16 m apart beside the road, about 2.9 m up, facing traffic:
//   about 10 % of tree pairs, at least 120 m apart (estimate), notices only (no ads).
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js).
import { uploadTransforms } from '../npc/instance-uploads.js';
import { restCanvas } from '../lib/canvas-rest.js';
import { sendInStrips } from '../lib/strip-upload.js';
import { streetLit } from '../app-ext/prop-wear.js';
import { keepClear } from '../app-ext/keep-clear.js';
import { boxPool } from './box-pool.js';

const R = 320, RLOW = 160, MAXB = 120, ROWS = 4, SPAN = 6.5, BW = 5.6, BH = .78, Y0 = 2.25, P_END = .12, MIN_D = 180;
const forceLow = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
export const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// [headline, background, ink, tag on the left end, small line under the headline, key word (from, to: letters of the headline), its colour]
//   Printed banners (실사 출력 현수막) are seldom one line in one ink: a tag, a key word in a second colour and a small line with the terms. Layouts are estimates.
export const BANNERS = [
  ['겨울철 한파 대비 건강수칙을 지켜 주세요', '#1f5fae', '#fff', '안내', '외출 전 체감온도 확인   따뜻한 물 자주 마시기', 10, 14, '#ffe14d'],
  ['어린이 보호구역 시속 30km 서행', '#f4c400', '#111', '주의', '아이들이 다니는 길입니다', 12, 16, '#c8161d'],
  ['불법 주정차 단속 구간입니다', '#c8231e', '#fff', '단속', '횡단보도   소화전   버스정류소   교차로 모퉁이', 0, 6, '#ffe14d'],
  ['쓰레기 무단투기 금지 적발 시 과태료 부과', '#fff', '#222', '경고', '종량제 봉투에 담아 정해진 시간에 내놓아 주세요', 4, 11, '#d0201c'],
  ['음주운전 한 잔도 안 됩니다', '#18324f', '#fff', '단속', '술자리에는 대중교통이나 대리운전을 이용합시다', 0, 4, '#ffd400'],
  ['보이스피싱 의심되면 바로 112', '#fff', '#1b3f7a', '예방', '돈을 보내라는 전화는 먼저 끊고 확인하세요', 14, 17, '#d0201c'],
  ['자전거 탈 때는 안전모 착용', '#2f8f4e', '#fff', '안전', '밤에는 전조등과 후미등을 켜 주세요', 9, 12, '#ffe14d'],
  ['주민센터 겨울 문화강좌 수강생 모집', '#fff7e0', '#5a2c00', '모집', '서예   노래   요가   컴퓨터   선착순 접수', 13, 19, '#d0201c'],
  ['수학 전문 학원 겨울방학 특강 모집', '#ffffff', '#0b3d91', '특강', '초등   중등   고등   소수 정예', 9, 13, '#d0201c'],
  ['헬스 PT 신규 등록 상담 환영', '#111', '#fff', '모집', '연중무휴   샤워실   주차 가능', 3, 5, '#ffd400'],
  ['영어 회화 초급반 새로 개강', '#e8f4ff', '#004c97', '개강', '직장인 저녁반   주말반', 6, 9, '#e0561b'],
  ['태권도 신입 관원 모집 차량 운행', '#fff', '#1a1a1a', '모집', '유치부   초등부   중고등부', 0, 3, '#c8231e'],
  ['어린이 수영 교실 신규 모집', '#0a8fc9', '#fff', '모집', '반별 6명   온수 수영장', 4, 9, '#ffee5a'],
  ['요가 필라테스 신규 회원 모집', '#f3e6f7', '#5a2168', '모집', '새벽반   오전반   저녁반', 3, 7, '#c2307c'],
  ['중고 가전 가구 매입 출장 상담', '#ffe600', '#111', '매입', '냉장고   세탁기   에어컨   사무용 가구', 9, 11, '#d0201c'],
  ['에어컨 냉장고 수리 출장 서비스', '#fff', '#1d4f8f', '수리', '설치   이전   청소   가스 충전', 8, 10, '#d0201c'],
  ['피아노 학원 원생 모집 체험 수업', '#fff', '#333', '모집', '유아   초등   성인 취미반', 0, 3, '#a0175a'],
  ['재활용품 분리배출 요일을 지켜 주세요', '#3c8d3a', '#fff', '안내', '투명 페트병은 따로   상자는 펼쳐서', 5, 9, '#fff04a'],
  ['겨울철 빙판길 미끄럼 주의', '#fff', '#18324f', '주의', '내 집 앞 눈은 내가 치웁시다', 4, 7, '#1673c4'],
  ['공사 중 보행자 우회 안내', '#ff8c1a', '#111', '공사', '통행에 불편을 드려 죄송합니다', 9, 11, '#a30f0f'],
];
const CELLS = BANNERS.length, CW = 512, CH = 72;

// Cloth in the wind (uWind is the bend of the street trees: direction the wind blows to, length 4e-4 x speed squared; uSwayT
//   seconds). A banner is tied at both ends: it bellies out on the lee side and ripples travel along it downwind, up to three
//   across the span. Depth, ripple length and pace are estimates by eye, not measured. Both faces of one banner are separate
//   instances turned back to back, so every term is written to move them the same way in the world. The z scale of an
//   instance carries its atlas cell: depths are divided by it to stay in metres (the fixed sag used to grow with the cell).
export const FLUTTER = [`uniform vec2 uWind;uniform float uSwayT;
#ifdef USE_INSTANCING
float clothZ(float x,float v,mat4 im,out float slope){
  vec3 ax=im[0].xyz,az=normalize(im[2].xyz),w=vec3(uWind.x,0.,uWind.y);
  float wl=length(ax),push=dot(w,az),gust=length(uWind),run=dot(w,ax)<0.?-1.:1.,face=az.x+az.z*1.618<0.?-1.:1.;
  float k=6.2832*clamp(wl/2.4,1.5,3.),env=cos(x*3.14159),amp=min(.12,6.*abs(push)+3.*gust);
  float ph=k*x*run-uSwayT*(4.+60.*sqrt(gust))+abs(dot(im[3].xyz,ax))/wl*1.3+im[3].y*3.1+v*.9;
  float d=sign(push)*min(.09,8.*abs(push))+face*(.04+amp*(.6*sin(ph)+.4*sin(1.9*ph+1.3)));
  slope=(-3.14159*sin(x*3.14159)*d+env*face*amp*k*run*(.6*cos(ph)+.76*cos(1.9*ph+1.3)))/wl;
  return env*d;
}
#endif`, `#ifdef USE_INSTANCING
float clothS,clothD=clothZ(position.x,uv.y,instanceMatrix,clothS);
objectNormal=vec3(-clothS*length(instanceMatrix[0].xyz),0.,length(instanceMatrix[2].xyz));
#endif`, `#ifdef USE_INSTANCING
transformed.z=clothD/length(instanceMatrix[2].xyz);
#endif`];
export const flutter = v => v.replace('#include <common>', '#include <common>\n' + FLUTTER[0])
  .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + FLUTTER[1])
  .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + FLUTTER[2]);

// public notices a district office ties between two street trees by a junction (no ads: those go on the designated boards only)
export const PUBLIC = [0, 1, 2, 3, 4, 5, 6, 17, 18, 19];
const T_P = .1, T_MIN = 120, T_H = .9, T_Y = 2.9;

// a lamp post stands in the line of a banner: no banner is hung through a post
export const crosses = (l, x, z, ux, uz, half) => Math.abs((l.x - x) * ux + (l.z - z) * uz) < half && Math.abs((l.z - z) * ux - (l.x - x) * uz) < .5;
// banners tied between two street trees 5 to 16 m apart, facing the road: [x, z, ux, uz, span, cell] (u along the banner, its front
//   normal (-uz, ux) looks at the road), plus the trunk distance. trees: [{x, z}], isRoad(x, z). About 10 % of such pairs, at least T_MIN apart (estimate).
export function treeBanners(trees, isRoad) {
  const G = new Map(), out = [];
  trees.forEach((t, i) => { const k = Math.floor(t.x / 10) + ',' + Math.floor(t.z / 10); (G.get(k) || G.set(k, []).get(k)).push(i); });
  trees.forEach((a, i) => {
    if (hash(Math.round(a.x * 3), Math.round(a.z * 3)) >= T_P) return;
    let bj = -1, bd = 1e9;
    for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (const j of G.get((Math.floor(a.x / 10) + p) + ',' + (Math.floor(a.z / 10) + q)) || []) {
      if (j === i) continue;
      const d = Math.hypot(trees[j].x - a.x, trees[j].z - a.z);
      if (d >= 5 && d <= 16 && d < bd) { bd = d; bj = j; }
    }
    if (bj < 0) return;
    const b = trees[bj], mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
    let ux = (b.x - a.x) / bd, uz = (b.z - a.z) / bd;
    if (isRoad(mx - uz * 2.5, mz + ux * 2.5)) { /* front already faces the road */ } else if (isRoad(mx + uz * 2.5, mz - ux * 2.5)) { ux = -ux; uz = -uz; } else return;
    // the banner hangs over the pavement, not the road
    if (isRoad(mx, mz)) return;
    if (out.some(o => (o[0] - mx) ** 2 + (o[1] - mz) ** 2 < T_MIN * T_MIN)) return;
    out.push([mx, mz, ux, uz, Math.min(6, bd - 1.1), PUBLIC[Math.floor(hash(Math.round(mx * 7), 53) * PUBLIC.length)], bd]);
  });
  return out;
}

// candidate boards of one way: [x, z, ux, uz, side] (centre on the road line, along unit vector, side +1/-1); the caller offsets and checks
export function boardSpots(w, seed) {
  const out = [], P = w.pts;
  if (!P || P.length < 2 || w.bridge || w.ys || !(w.c >= 1 && w.c <= 3) || (w.w || 0) < 8) return out;
  // cumulative lengths
  const L = [0];
  for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const T = L[L.length - 1];
  if (T < 50) return out;
  const at = s => { let i = 1; while (i < P.length - 1 && L[i] < s) i++; const a = P[i - 1], b = P[i], l = L[i] - L[i - 1] || 1, t = (s - L[i - 1]) / l; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  for (const end of [0, 1]) {
    if (hash(seed, 41 + end) >= P_END) continue;
    for (const d of hash(seed, 43 + end) < .5 ? [30, 60] : [60, 30]) {
      if (d > T / 2) continue;
      const [x, z, ux, uz] = at(end ? T - d : d);
      out.push([x, z, ux, uz, hash(seed, 45 + end) < .5 ? 1 : -1]);
    }
  }
  return out;
}

function atlasTexture(THREE) {
  const cv = document.createElement('canvas'); cv.width = CW * 2; cv.height = CH * Math.ceil(CELLS / 2);
  const x = cv.getContext('2d'), F = '"Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  BANNERS.forEach(([t, bg, ink, tag, sub, from, to, hue], k) => {
    const ox = (k & 1) * CW, oy = (k >> 1) * CH;
    x.fillStyle = bg; x.fillRect(ox, oy, CW, CH);
    // the tag: a block in the ink of the banner at its left end
    const pale = bg === '#fff' || bg === '#ffffff', tagInk = pale ? '#fff' : bg, tagBg = pale ? hue : ink;
    x.fillStyle = tagBg; x.fillRect(ox + 16, oy + 8, 74, CH - 16);
    x.fillStyle = tagInk; x.font = '900 30px ' + F; x.fillText(tag, ox + 53, oy + CH / 2 + 2, 66);
    // headline with the key word in the second colour, set as one line, narrowed to fit like the print is
    x.font = '900 35px ' + F; x.textAlign = 'left';
    const run = [[t.slice(0, from), ink], [t.slice(from, to), hue], [t.slice(to), ink]], wide = run.reduce((n, [q]) => n + x.measureText(q).width, 0), room = CW - 116, k1 = Math.min(1.12, room / wide);
    x.save(); x.translate(ox + 98 + (room - wide * k1) / 2, oy + 27); x.scale(k1, 1);
    let at = 0; for (const [q, f] of run) { x.fillStyle = f; x.fillText(q, at, 0); at += x.measureText(q).width; }
    x.restore(); x.textAlign = 'center';
    x.fillStyle = ink; x.font = 'bold 16px ' + F; x.fillText(sub, ox + 98 + room / 2, oy + 57, room);
    // the sticks sewn into both ends, a hem, and the eyelets the ropes go through
    for (const e of [0, CW - 11]) { x.fillStyle = 'rgba(0,0,0,.16)'; x.fillRect(ox + e, oy, 11, CH); x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(ox + e + 3, oy, 3, CH); }
    x.fillStyle = 'rgba(0,0,0,.14)'; x.fillRect(ox, oy + 3, CW, 1); x.fillRect(ox, oy + CH - 4, CW, 1);
    x.fillStyle = '#777'; for (const [a, b] of [[6, 7], [CW - 6, 7], [6, CH - 7], [CW - 6, CH - 7]]) { x.beginPath(); x.arc(ox + a, oy + b, 3, 0, 7); x.fill(); }
  });
  const tex = restCanvas(new THREE.CanvasTexture(cv)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}

export function createBannerBoards({ THREE }, scene) {
  const clearAt = (coll, x, z, r) => (clear ||= keepClear(scene, coll)).stairs(x, z, r);
  let clear = null;
  const G = () => globalThis.__game, per = new Map(), o3 = new THREE.Object3D(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), Yax = new THREE.Vector3(0, 1, 0);
  const BM = new Float32Array(MAXB * 16 * 12), BC = new Float32Array(MAXB * 3 * 12);
  let mesh = null, boxes = null, key = '', dead = 0, colls = [], sent = false;
  // boards of one chunk: [[x, y, z, yaw, cells[8]]] or null while the chunk is cold
  function chunkBoards(tx, tz) {
    if (G().streamer.korea?.north?.owns(tx, tz)) return [];
    const k = tx + ',' + tz;
    if (per.has(k)) return per.get(k);
    const g = G(), st = g.streamer, coll = st.collider, H = g.heightAt;
    if (!st.isChunkLoaded?.(tx, tz) || !coll.byChunk?.get(k)) return null;
    const out = [];
    for (const w of st.roadsOfChunk(tx, tz) || []) {
      const p0 = w.pts?.[0];
      if (!p0) continue;
      const seed = Math.round(p0[0] * 4) * 7919 + Math.round(p0[1] * 4);
      for (const [cx, cz, ux, uz, sd] of boardSpots(w, seed)) {
        if (cx < tx * 500 || cx >= tx * 500 + 500 || cz < tz * 500 || cz >= tz * 500 + 500) continue;
        if (coll.warmAt && coll.warmAt(cx, cz, .3) === false) return null;
        const nx = -uz * sd, nz = ux * sd, hw = w.w / 2;
        let spot = null;
        // the first offset out from the kerb where the whole span is pavement (not road, not building, nothing solid)
        for (const d of [hw + 1.6, hw + 2.2, hw + 3]) {
          const x = cx + nx * d, z = cz + nz * d;
          let ok = true;
          for (let a = -SPAN / 2 - .3; a <= SPAN / 2 + .31 && ok; a += .5) for (const b of [-.4, 0, .4]) {
            const px = x + ux * a + nx * b, pz = z + uz * a + nz * b;
            if (coll.kindAt(px, pz) === 1 || coll.inBuilding?.(px, pz) || coll.hits?.({ x: px, z: pz }, .2)) { ok = false; break; }
          }
          // a road must still be in front (the board faces traffic), and the ground must be near level along the span
          if (ok && coll.kindAt(x - nx * (d - hw + .5), z - nz * (d - hw + .5)) !== 1) ok = false;
          if (ok) { const ya = H(x - ux * SPAN / 2, z - uz * SPAN / 2), yb = H(x + ux * SPAN / 2, z + uz * SPAN / 2); if (!(Math.abs(ya - yb) < .8)) ok = false; else spot = [x, Math.min(ya, yb), z]; }
          if (spot) break;
        }
        if (!spot) continue;
        // eight different banners per board (a partial shuffle of the atlas)
        const pool = [...Array(CELLS).keys()], cells = [];
        for (let i = 0; i < ROWS * 2; i++) { const j = i + Math.floor(hash(Math.round(cx * 7) + i * 7919, Math.round(cz * 7) + 47) * (CELLS - i)); [pool[i], pool[j]] = [pool[j], pool[i]]; cells.push(pool[i]); }
        out.push([spot[0], spot[1], spot[2], Math.atan2(ux, uz), cells]);
      }
    }
    per.set(k, out);
    return out;
  }
  function make() {
    boxes = boxPool(THREE, scene);
    const tex = atlasTexture(THREE), rows = Math.ceil(CELLS / 2);
    // the atlas goes to the card in bands over a few frames (whole it held a phone frame for about 5 ms); the banners hang once it is there
    sendInStrips(tex, { renderer: G()?.renderer }).then(() => { sent = true; if (!dead && mesh?.count && !mesh.parent) scene.add(mesh); });
    const mat = new THREE.MeshLambertMaterial({ map: tex });
    const sway = G().streamer.sway;
    mat.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#if defined(USE_MAP) && defined(USE_INSTANCING)\nfloat cI = floor(length(instanceMatrix[2].xyz) - .5);\nvMapUv = vec2((mod(cI, 2.) + uv.x) * .5, 1. - (floor(cI / 2.) + 1. - uv.y) / ' + rows.toFixed(1) + ');\n#endif');
      if (!sway) return;
      s.uniforms.uWind = sway.uWind; s.uniforms.uSwayT = sway.uSwayT;
      s.vertexShader = flutter(s.vertexShader);
    };
    mat.customProgramCacheKey = () => 'banner-boards';
    streetLit(mat);
    // a banner sags a little between its ties, middle 4 cm out. 24 segments across carry up to three ripples
    const pg = new THREE.PlaneGeometry(1, 1, 24, 2), pp = pg.attributes.position;
    for (let i = 0; i < pp.count; i++) pp.setZ(i, .04 * Math.cos(pp.getX(i) * Math.PI));
    pg.computeVertexNormals();
    mesh = new THREE.InstancedMesh(pg, mat, MAXB * ROWS * 2); mesh.name = 'banner-boards'; mesh.frustumCulled = false;
  }
  const FR = [.36, .39, .4];
  function rebuild(px, pz) {
    const g = G(), coll = g.streamer.collider, ex = coll.extra;
    if (!mesh) make();
    for (const c of colls) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
    colls = [];
    // street trees, lamps and bus stops follow the player: keep their trunks out of the span
    const avoid = [];
    for (const t of g.streamer.boulevardTrees || []) avoid.push([t.x, t.z, .9]);
    for (const l of g.streetlights?.lamps || []) avoid.push([l.x, l.z, .6]);
    for (const s of g.busStops?.stops || []) avoid.push([s.x, s.z, 6]);
    const RR = forceLow || g.mobile?.lowSpecActive ? RLOW : R, placed = [];
    let n = 0, nb = 0, cold = false;
    const box = (x, y, z, yaw, sx, sy, sz) => { q.setFromAxisAngle(Yax, yaw); m4.compose(o3.position.set(x, y, z), q, o3.scale.set(sx, sy, sz)).toArray(BM, nb * 16); BC.set(FR, nb * 3); nb++; };
    for (let tx = Math.floor((px - RR) / 500); tx <= Math.floor((px + RR) / 500); tx++) for (let tz = Math.floor((pz - RR) / 500); tz <= Math.floor((pz + RR) / 500); tz++) {
      const U = chunkBoards(tx, tz);
      if (!U) { cold = true; continue; }
      for (const [x, y, z, yaw, cells] of U) {
        if ((x - px) ** 2 + (z - pz) ** 2 > RR * RR || n + ROWS * 2 > MAXB * ROWS * 2) continue;
        if (placed.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < MIN_D * MIN_D)) continue;
        const ux = Math.sin(yaw), uz = Math.cos(yaw);
        let blocked = !!globalThis.__marketFloor?.(x, z, 0); // not in the booths of a market (markets/floor.js)
        for (const [ax, az, r] of avoid) {
          const dx = ax - x, dz = az - z, a = dx * ux + dz * uz, b = -dx * uz + dz * ux;
          if (Math.abs(a) < SPAN / 2 + r && Math.abs(b) < r + .3) { blocked = true; break; }
        }
        // nor over the stairs of a subway exit
        for (let a = -SPAN / 2; a <= SPAN / 2 && !blocked; a += SPAN / 4) blocked = clearAt(coll, x + ux * a, z + uz * a, .5);
        if (blocked) continue;
        placed.push([x, z]);
        const top = Y0 + ROWS * (BH + .1) + .15;
        // frame: two posts, rails between the slots, a cap
        for (const s of [-1, 1]) {
          const fx = x + ux * s * SPAN / 2, fz = z + uz * s * SPAN / 2;
          box(fx, y + top / 2, fz, yaw, .14, top, .14);
          const h = .12, pts = new Float32Array([fx - h, fz - h, fx + h, fz - h, fx + h, fz + h, fx - h, fz + h]);
          colls.push({ pts, x0: fx - h, z0: fz - h, x1: fx + h, z1: fz + h, top: y + top, abanner: 1 });
        }
        // rails and cap run along the kerb (box local x turned onto the road direction)
        for (let r = 0; r <= ROWS; r++) box(x, y + Y0 - .05 + r * (BH + .1), z, yaw - Math.PI / 2, SPAN, .06, .08);
        box(x, y + top, z, yaw - Math.PI / 2, SPAN + .3, .1, .22);
        // banners on both faces (local +z faces one way; the back face turns the plane around)
        for (let r = 0; r < ROWS; r++) for (const f of [1, -1]) {
          const cy = y + Y0 + r * (BH + .1) + BH / 2, c = cells[r * 2 + (f > 0 ? 0 : 1)];
          // 6 cm off the rail plane on the side that face looks to: normal (-uz, ux) for the front
          o3.position.set(x - uz * .06 * f, cy, z + ux * .06 * f);
          o3.rotation.set(0, yaw - Math.PI / 2 + (f > 0 ? 0 : Math.PI), 0); o3.scale.set(BW, BH, 1 + c); o3.updateMatrix();
          mesh.setMatrixAt(n++, o3.matrix);
        }
      }
    }
    // banners tied between street trees (trees near the player; the tree list follows the player like the avoid list)
    const north = g.streamer.korea?.north;
    const near = (g.streamer.boulevardTrees || []).filter(t => (t.x - px) ** 2 + (t.z - pz) ** 2 < RR * RR &&
      !north?.owns(Math.floor(t.x / 500), Math.floor(t.z / 500)));
    let nt = 0;
    for (const [x, z, ux, uz, span, c, bd] of treeBanners(near, (a, b) => coll.kindAt(a, b) === 1 && !(coll.sidewalkAt(a, b) > -1e8))) {
      if (placed.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < 3600) || (g.streetlights?.lamps || []).some(l => crosses(l, x, z, ux, uz, bd / 2)) || n + 2 > MAXB * ROWS * 2 || nb + 4 > MAXB * 12) continue;
      const y = g.heightAt(x, z), cy = y + T_Y, yaw = Math.atan2(ux, uz);
      if (!(y > -1e3)) continue;
      for (const f of [1, -1]) {
        o3.position.set(x - uz * .01 * f, cy, z + ux * .01 * f);
        o3.rotation.set(0, yaw - Math.PI / 2 + (f > 0 ? 0 : Math.PI), 0); o3.scale.set(span, T_H, 1 + c); o3.updateMatrix();
        mesh.setMatrixAt(n++, o3.matrix);
      }
      // ties from the banner's corners to the two trunks (0.15 m trunk radius)
      const half = span / 2, gap = Math.max(.1, bd / 2 - half - .15);
      for (const s of [-1, 1]) for (const dy of [T_H / 2 - .05, -T_H / 2 + .05]) {
        const rx = x + ux * s * (half + gap / 2), rz = z + uz * s * (half + gap / 2);
        q.setFromAxisAngle(Yax, yaw - Math.PI / 2); m4.compose(o3.position.set(rx, cy + dy, rz), q, o3.scale.set(gap, .015, .015)).toArray(BM, nb * 16); BC.set([.75, .75, .72], nb * 3); nb++;
      }
      nt++;
    }
    if (colls.length) ex.push(...colls);
    boxes.set('banner-boards', BM, BC, nb);
    mesh.count = n;
    if (n) uploadTransforms(mesh, n);
    if (n && !mesh.parent && sent) scene.add(mesh); else if (!n && mesh.parent) mesh.removeFromParent();
    scene.userData.bannerBoards = { boards: placed.length, trees: nt, last: placed.slice(0, 6),
      posts: colls.map(c => ({ x: (c.x0 + c.x1) / 2, z: (c.z0 + c.z1) / 2 })) }; // kerb planters keep clear of them (app-ext/rooftops.js)
    return !cold;
  }
  const tick = setInterval(() => {
    if (dead) return;
    const g = G(), P = g?.st?.pos, sr = g?.streamer;
    if (!P || !sr?.roadsOfChunk || !sr.collider?.kindAt || !g.heightAt) return;
    for (const k of per.keys()) { const [a, b] = k.split(',').map(Number); if (!sr.isChunkLoaded?.(a, b)) per.delete(k); }
    const k = Math.round(P.x / 60) + ',' + Math.round(P.z / 60) + ',' + (sr.committedCount >> 3) + ',' + (g.streetlights?.version || 0) + ',' + (scene.userData.marketFloorTurn || 0); // the posts, a market come or gone
    if (k === key) return;
    key = k;
    if (!rebuild(P.x, P.z)) key = '';
  }, 1000);
  return {
    get count() { return mesh ? mesh.count : 0; },
    dispose() {
      dead = 1; clearInterval(tick);
      const ex = G()?.streamer?.collider?.extra;
      if (ex) for (const c of colls) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
      if (boxes) { boxes.clear('banner-boards'); boxes.release(); }
      if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.map?.dispose(); mesh.material.dispose(); mesh.dispose?.(); }
    },
  };
}
