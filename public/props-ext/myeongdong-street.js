// Shopping streets with walls full of signs, one entry of AREAS each: Myeongdong (Seoul Jung-gu), Hongdae (Mapo-gu), Sharosu-gil (Gwanak-gu).
//   Hongdae: signs only, along the Red Road north of Jandari-ro and Hongik-ro 2, 3, 5, 5an and 6-gil. Tenants come from the data, the
//   look of the signs is an estimate (STYLES in myeongdong-signs.js), film posters are made up. Never near Myeongdong, so one mesh at a time.
// Myeongdong: the layer over the modelled stalls, paving and shop fronts that makes the place readable.
//   Dense projecting signs and posters on the walls (myeongdong-signs.js), the media poles, the two four-sided displays,
//   tables and chairs in front of the theater, planters and the tourist map boards.
//   Sources: Seoul Jung-gu notice of 2026-03-11 (junggu.seoul.kr cid=1432688149, also m.seoul.co.kr 2026-03-11): 22 media poles, 12 on
//   Myeongdong Jungang-gil and 10 on Myeongdong 8na-gil, a street light with a screen, CCTV, emergency bell and public Wi-Fi,
//   showing weather, fine dust, media art, local events and tourist information. Two "following media" with four screens, a street
//   light and CCTV, by the Myeongdong Arts Theater and by Myeongdong Station exit 6. hankooki.com idxno=7177344: the theater
//   plaza was repaved with tables and chairs. Street lines and map board spots: Overture Maps (OpenStreetMap contributors, ODbL).
//   Reading of the map: the notice lists Myeongdong 8-gil separately as the next street to get poles, so Jungang-gil is taken to be the
//   north south line at lon 126.9835 to 126.9841, which the map data tags Myeongdong 4-gil (8-gil for one block). Not confirmed.
//   Estimates: pole spots, sizes, spacing and looks, what the screens show (own drawings, no real weather or advert), furniture counts, planters.
//   Drawing: one mesh (+1 draw call on PC and phones, no shadow pass) for signs, posters and screens. Pole bodies and furniture are
//   boxes in the shared box pool. Built once within RANGE of the area, 4 ms per frame, hidden beyond it.
import { bandsOf, windowRows } from './window-words.js';
import { boxPool } from './box-pool.js';
import { hash, inside, streetWall } from './floor-signs.js';
import { createRays } from './ray-cells.js';
import { buffers, FIELDS, signWriter, tenants, wallPlan, artSteps, ART, STYLES } from './myeongdong-signs.js';
import { posterSteps } from './red-road.js';
import { inTurns } from '../lib/paint-turns.js';

const RANGE = 480, FAR = 620, STEP = 4;
// reach: how far from a street line a wall may stand (18 m).
// turn: how squarely a far wall must face the street, walls: how many walls of a building carry signs, longest first (all).
// plain: name signs only. No posters and no picture sheet for them (5.6 MB).
// at: middle of the area, box: x0, x1, z0, z1 of the buildings, tiles: 500 m chunks it needs, art: own drawings over some poster cells.
export const AREAS = [
  { id: 'myeongdong', load: () => fetch(new URL('data/myeongdong-street.json', document.baseURI)), at: [545, 450], box: [445, 690, 262, 632], tiles: [[0, 0], [1, 0], [0, 1], [1, 1]], style: STYLES.myeongdong },
  { id: 'hongdae', load: () => fetch(new URL('data/hongdae-street.json', document.baseURI)), turn: .9, each: true, walls: 3, at: [-4870, 1390], box: [-5110, -4590, 1080, 1745], tiles: [[-11, 2], [-10, 2], [-11, 3], [-10, 3]], reach: 22, style: STYLES.hongdae,
    // Gig posters pasted side by side, two by three.
    art: function* (g, cell) { for (const [n, c] of [3, 6, 7].entries()) yield* cell(c, '#3a3632', function* () { for (let i = 0; i < 6; i++) yield* posterSteps(g, (i * 3 + n * 5) % 8, (i & 1) * 128 + 1, (i >> 1) * 170 + 1, 126, 168); }); } },
  // Sharosu-gil by Seoul Nat'l Univ. station: signs only, over the paving of sharosu-gil.js.
  { id: 'sharosu', load: () => fetch(new URL('data/sharosu-street.json', document.baseURI)), turn: .9, walls: 2, at: [-1975, 9760], box: [-2255, -1700, 9670, 9865], tiles: [[-5, 19], [-4, 19]], reach: 12, style: STYLES.sharosu, plain: true },
];

// Distance from a point to the nearest street line: lines are [name, x, z, x, z, ...].
export function streetDistance(lines, x, z) {
  let best = 1e9;
  for (const l of lines) for (let i = 1; i + 3 < l.length; i += 2) {
    const dx = l[i + 2] - l[i], dz = l[i + 3] - l[i + 1], t = Math.max(0, Math.min(1, ((x - l[i]) * dx + (z - l[i + 1]) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(l[i] + dx * t - x, l[i + 1] + dz * t - z));
  }
  return best;
}
// Every wall of an outline that looks onto one of the streets, in the form streetWall() returns.
//   side: also walls round the corner that start near a street, marked side.
export function facingWalls(p, lines, side = false, reach = 18, turn = 1.3, each = false) {
  const out = [], n = p.length;
  for (let i = 0; i < n; i += 2) {
    const j = (i + 2) % n;
    let ax = p[i], az = p[i + 1], bx = p[j], bz = p[j + 1];
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 3.4) continue;
    let nx = (bz - az) / len, nz = (ax - bx) / len;
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    if (inside(mx + nx * .3, mz + nz * .3, p)) { nx = -nx; nz = -nz; }
    const d = streetDistance(lines, mx, mz);
    // The mapped line can run right along a generalised outline: both sides count then.
    let away = d > reach || (d > 4 && streetDistance(lines, mx + nx * 2, mz + nz * 2) > d - turn);
    // each: a wall may also face a street that is not its nearest one.
    if (away && each && d <= reach) away = !lines.some(l => { const e = streetDistance([l], mx, mz); return e <= reach && streetDistance([l], mx + nx * 2, mz + nz * 2) < e - turn; });
    if (away && !(side && Math.min(streetDistance(lines, ax, az), streetDistance(lines, bx, bz)) < 10)) continue;
    if ((bx - ax) * nz - (bz - az) * nx < 0) [ax, az, bx, bz] = [bx, bz, ax, az];
    out.push({ ax, az, rx: (bx - ax) / len, rz: (bz - az) / len, nx, nz, len, side: away });
  }
  return out;
}

// Whether the wall drawer gives this wall a shop front: a road of the same chunk under or close to its middle
//   (same reach as src/chunk-worker.js).
export function hasShopfront(wall, segs) {
  const x = wall.ax + wall.rx * wall.len / 2, z = wall.az + wall.rz * wall.len / 2;
  return [[4, 2], [10, 2], [16, 1]].some(([d, p]) => segs.some(q => streetDistance([[0, q.ax, q.az, q.bx, q.bz]], x + wall.nx * d, z + wall.nz * d) < q.w / 2 + p));
}

const VERT = [['#include <common>', '#include <common>\nattribute vec3 aArt;varying vec3 vMd;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvMd=aArt;']];
const FRAG_HEAD = `#include <common>
varying vec3 vMd;uniform sampler2D uMdA;uniform float uMdT;
vec3 mdCell(float c,vec2 u){u=clamp(u,.004,.996);return texture2D(uMdA,vec2((mod(c,4.)+u.x)*.25,1.-(floor(c*.25)+1.-u.y)*.5)).rgb;}
float mdH(float n){return fract(sin(n*91.37)*43758.55);}
// slow made-up media art: folds of coloured light
vec3 mdWave(float s,vec2 u,float t){
 vec2 p=u*vec2(2.2,4.4)+s;for(int i=0;i<4;i++)p+=vec2(sin(p.y*1.3+t*.31+float(i)),cos(p.x*1.5-t*.27+float(i)*1.7))*.55;
 vec3 a=mix(vec3(.02,.10,.55),vec3(.75,.05,.42),.5+.5*sin(p.x+s*3.)),b=mix(vec3(.02,.62,.60),vec3(1.,.42,.08),.5+.5*cos(p.y*.8+s));
 return mix(a,b,smoothstep(-.6,.9,sin(p.x*1.6+p.y)))*(.55+.6*pow(.5+.5*sin(p.y*2.+p.x),3.));}
vec3 mdSlide(float s,float k,vec2 u,float t){
 float r=mod(k+s,8.);
 if(r<.5||(r>3.5&&r<4.5))return mdWave(mdH(k+s*7.)*9.,u,t);
 if(r<1.5)return mdCell(0.,u);if(r<2.5)return mdCell(3.+floor(mdH(k*3.+s)*4.99),u);if(r<3.5)return mdCell(1.,u);
 if(r<5.5)return mdCell(2.,u);if(r<6.5)return mdCell(3.+floor(mdH(k*5.+s+2.)*4.99),u);return mdCell(k*.5-floor(k*.5)<.4?1.:0.,u);}`;
// After the sign colour and gloss are known: posters replace the paint, screens also give light by day.
const FRAG_ART = `
if(vMd.z>8.){
 float nt=smoothstep(.12,.79,emissive.r);
 if(vMd.z<24.){vec3 c=mdCell(floor(vMd.z-15.5),vMd.xy)*vColor.rgb;diffuseColor.rgb=c*mix(.92,.3,nt);totalEmissiveRadiance=c*mix(.10,.82,nt);roughnessFactor=.32;}
 else{float s=floor(vMd.z-31.5),q=uMdT/7.+mdH(s),k=floor(q),f=smoothstep(.93,1.,fract(q));vec2 u=vMd.xy;
  float y=u.y+f;vec3 c=y>1.?mdSlide(s,k+1.,vec2(u.x,y-1.),uMdT):mdSlide(s,k,vec2(u.x,y),uMdT);
  vec2 g=abs(fract(u*vec2(150.,300.))-.5);float n=1.-smoothstep(.05,.4,fwidth(u.x*150.));c*=1.-.4*n*smoothstep(.3,.48,max(g.x,g.y));
  diffuseColor.rgb=vec3(.012);totalEmissiveRadiance=c*mix(1.12,.92,nt);roughnessFactor=.24;}
}
#include <lights_physical_fragment>`;

const DARK = [.035, .037, .042], STEEL = [.32, .33, .35], PALE = [.62, .63, .62], WOOD = [.30, .16, .07], LAMP = [.86, .84, .74], STONE = [.36, .35, .33], RED = [.55, .02, .015];

// Boxes of one media pole in its own frame: [x, y, z, sx, sy, sz, colour]. x along the slab, z along the street.
export const SLAB = { w: .74, d: .16, h: 2.75, screenW: .66, screenY: .98, screenH: 1.68 };
export function poleParts() {
  const { w, d, h } = SLAB;
  return [
    [0, .04, 0, w + .22, .08, d + .24, STONE], [0, .08 + h / 2, 0, w, h, d, DARK], [0, .1 + h, 0, w + .02, .04, d + .02, STEEL],
    [-w / 2 - .055, 2.75, 0, .11, 5.5, .13, DARK], // mast on one edge
    [.32, 5.44, 0, .95, .07, .16, DARK], [.5, 5.395, 0, .56, .025, .12, LAMP], // light arm
    [-w / 2 - .055, 4.3, .2, .05, .05, .3, STEEL], [-w / 2 - .055, 4.24, .42, .12, .12, .26, PALE], [-w / 2 - .055, 4.24, .556, .08, .08, .015, DARK], // cameras
    [-w / 2 - .055, 4.3, -.2, .05, .05, .3, STEEL], [-w / 2 - .055, 4.24, -.42, .12, .12, .26, PALE],
    [-w / 2 - .055, 5.62, 0, .2, .1, .2, PALE], // radio unit
    ...[-1, 1].flatMap(e => [[.16, .62, e * (d / 2 + .008), .2, .26, .016, [.75, .55, .02]], [.16, .6, e * (d / 2 + .022), .08, .08, .02, RED]]),
  ];
}
export function followParts() {
  return [
    [0, .15, 0, .8, .3, .8, STONE], [0, 1.45, 0, .26, 2.4, .26, DARK], [0, 2.6, 0, .7, .12, .7, STEEL], [0, 3.7, 0, 1.06, 2.16, 1.06, DARK], [0, 4.82, 0, 1.14, .08, 1.14, STEEL],
    [0, 5.35, 0, .16, 1.05, .16, DARK], [0, 5.86, .42, .16, .07, 1.1, DARK], [0, 5.815, .62, .13, .025, .6, LAMP], [0, 5.3, -.2, .05, .05, .32, STEEL], [0, 5.24, -.44, .13, .13, .28, PALE], [.22, 5.24, 0, .28, .13, .13, PALE],
  ];
}
export function tableParts(seed = 0) {
  const out = [[0, .73, 0, .72, .035, .72, PALE], [0, .37, 0, .06, .7, .06, STEEL], [0, .02, 0, .44, .03, .44, STEEL]];
  const chair = seed & 1 ? WOOD : [.12, .22, .2];
  for (const [ux, uz] of [[1, 0], [-1, 0], [0, 1], [0, -1]].slice(0, 3 + (seed & 1))) {
    const q = .72, at = (a, b) => [ux * a - uz * b, uz * a + ux * b], put = (a, b, y, la, h, lb, c) => { const [x, z] = at(a, b); out.push([x, y, z, ux ? la : lb, h, ux ? lb : la, c]); };
    put(q, 0, .45, .4, .035, .4, chair); put(q + .19, 0, .72, .03, .24, .38, chair);
    for (const a of [-.17, .17]) for (const b of [-.17, .17]) put(q + a, b, a > 0 ? .42 : .22, .025, a > 0 ? .84 : .44, .025, STEEL);
  }
  return out;
}

// The modelled blocks that can stand in front of a wall of this building.
export const modelsBy = (models, b) => models.filter(m => Math.hypot(Math.max(b.x0 - m.x, 0, m.x - b.x1), Math.max(b.z0 - m.z, 0, m.z - b.z1)) < m.r);

// All parts as one mesh, a few thousand corners at a time, with the bounds. Asking three for the bounds of the finished
// street took one long frame. plain: the numbers in smaller types (36 bytes a corner instead of 60).
const NAMES = { pos: ['position', 3], nor: ['normal', 3], uv: ['uv', 2], col: ['color', 3], em: ['aSgEm', 1], art: ['aArt', 3] }, PIECE = 4096;
export function* joinParts(parts, plain) {
  let verts = 0, corners = 0;
  for (const p of parts) { verts += p.em.length; corners += p.idx.length; }
  const out = {}, fields = FIELDS.map(f => {
    const [name, size] = NAMES[f];
    if (plain && f === 'art') return [name, new Int8Array(verts * 4), 4, false];
    if (plain && f === 'nor') return [name, out[f] = new Int8Array(verts * 4), 4, true];
    if (plain && f === 'col') return [name, out[f] = new Uint16Array(verts * 3), 3, true]; // four would mean transparency
    return [name, out[f] = new Float32Array(verts * size), size, false];
  });
  yield;
  const index = plain && verts < 65536 ? new Uint16Array(corners) : new Uint32Array(corners);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let v = 0, i = 0;
  for (const p of parts) {
    const n = p.em.length;
    for (let from = 0; from < n; from += PIECE) {
      const to = Math.min(n, from + PIECE);
      for (const f of FIELDS) {
        const a = out[f], src = p[f], size = NAMES[f][1];
        if (!a) continue;
        if (!plain || (f !== 'nor' && f !== 'col')) { for (let k = from * size, at = v * size + k, end = to * size; k < end; k++) a[at++] = src[k]; continue; }
        const [low, top, w] = f === 'nor' ? [-1, 127, 4] : [0, 65535, 3];
        for (let k = from; k < to; k++) for (let j = 0; j < 3; j++) a[(v + k) * w + j] = Math.round(Math.max(low, Math.min(1, src[k * 3 + j])) * top);
      }
      for (let k = (v + from) * 3, end = (v + to) * 3; k < end; k++) { const q = out.pos[k], j = k % 3; if (q < min[j]) min[j] = q; if (q > max[j]) max[j] = q; }
      yield;
    }
    for (const k of p.idx) index[i++] = k + v;
    v += n;
    yield;
  }
  if (!verts) min.fill(0), max.fill(0);
  const mid = min.map((q, j) => (q + max[j]) / 2);
  let far = 0;
  for (let k = 0; k < verts; k++) {
    const x = out.pos[k * 3] - mid[0], y = out.pos[k * 3 + 1] - mid[1], z = out.pos[k * 3 + 2] - mid[2], d = x * x + y * y + z * z;
    if (d > far) far = d;
    if (k % (PIECE * 4) === PIECE * 4 - 1) yield;
  }
  return { fields, index, min, max, radius: Math.sqrt(far) };
}

export function createSignStreet({ atlas, THREE }, scene, area) {
  const { id: KEY, at: [CX, CZ], box: [X0, X1, Z0, Z1], style } = area;
  const G = () => globalThis.__game, houses = new Map();
  const stats = globalThis['__' + KEY] = { signs: 0, triangles: 0, poles: 0, longest: 0, busy: false, budget: STEP };
  let data = null, asked = false, mesh = null, material = null, base = null, artMap = null, pool = null, W = null, key = '', job = false, dead = false, raf = 0, solids = [], waited = 0, fronts = [], boards = [];
  const ray = new THREE.Raycaster(), rays = createRays(THREE), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), EU = new THREE.Euler();

  async function makeMaterial(shop) {
    const cv = document.createElement('canvas');
    if (area.plain) cv.width = cv.height = 1; else await inTurns(artSteps(cv, data.lines, area.art), { stop: () => dead });
    if (dead) return;
    base = shop; material = shop.clone();
    artMap = new THREE.CanvasTexture(cv); artMap.colorSpace = THREE.SRGBColorSpace; artMap.anisotropy = 4;
    const uT = { value: 0 };
    material.onBeforeCompile = (s, r) => {
      shop.onBeforeCompile(s, r);
      s.uniforms.uMdA = { value: artMap }; s.uniforms.uMdT = uT;
      for (const [a, b] of VERT) s.vertexShader = s.vertexShader.replace(a, b);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', FRAG_HEAD).replace('#include <lights_physical_fragment>', FRAG_ART);
    };
    material.customProgramCacheKey = () => 'myeongdong-1';
    // The shop signs set the night glow, the letter texture and its uploads. Follow them.
    material.onBeforeRender = (...a) => {
      base.onBeforeRender(...a);
      uT.value = performance.now() / 1000 % 5040;
      material.emissiveIntensity = base.emissiveIntensity;
      if (material.alphaToCoverage !== base.alphaToCoverage) { material.alphaToCoverage = base.alphaToCoverage; material.needsUpdate = true; }
    };
  }

  function* wallOffset(models, wall, t, y) {
    let far = 7;
    ray.ray.origin.set(wall.ax + wall.rx * t + wall.nx * 3.5, y, wall.az + wall.rz * t + wall.nz * 3.5);
    ray.ray.direction.set(-wall.nx, 0, -wall.nz);
    for (const o of models) { while (!(globalThis.__koopRest?.whole(o.geometry) ?? true)) yield; ray.far = far; const hit = yield* rays.first(ray, o); if (hit) far = hit.distance; yield; }
    return models.length && far < 7 ? 3.5 - far : 0;
  }
  function* house(b, shops, info, all, models, panels, air, roads, faces) {
    const st = G().streamer, B = buffers(), main = streetWall(b, info.signInfo || []), list = tenants(shops, style), r = info.rects || [], v = info.blades || [];
    const glow = [], shine = [];
    let count = 0, turn = 0;
    const walls = facingWalls(b.pts, data.lines, b.fl === false, area.reach, area.turn, area.each), signed = walls.filter(w => !w.side).sort((p, q) => q.len - p.len).slice(0, area.walls);
    for (const wall of walls) {
      const ground = st.terrainHeightAt(wall.ax + wall.rx * wall.len / 2, wall.az + wall.rz * wall.len / 2), height = b.top - (b.ridge ? b.ridge[4] : 0) - ground;
      if (!(height > 4)) continue;
      const along = (x, z) => Math.abs((x - wall.ax) * wall.nx + (z - wall.az) * wall.nz) < 2 ? (x - wall.ax) * wall.rx + (z - wall.az) * wall.rz : NaN;
      const taken = [], put = (a, c, y0, y1) => { if (a === a && c === c) taken.push([Math.min(a, c), Math.max(a, c), y0 - ground, y1 - ground]); };
      const low = [];
      for (let i = 0; i < r.length; i += 7) {
        const t = along(r[i], r[i + 1]), down = r[i + 2] - ground < 4.4;
        if (t === t && t > -1 && t < wall.len + 1) { put(t - r[i + 4], t + r[i + 4], down ? ground : r[i + 2], r[i + 3]); }
      }
      for (const q of info.signInfo || []) { const t = along(q[0], q[1]); if (t > -1 && t < wall.len + 1 && q[2] - ground < 4.4) low.push(q[3]); }
      for (let i = 0; i < v.length; i += 4) { const t = along(v[i], v[i + 1]); put(t - .12, t + .12, v[i + 2], v[i + 3]); }
      for (const q of panels) { const t = along(q[0], q[1]); put(t - q[4], t + q[4], q[2], q[3]); }
      for (const a of air) { const t = along(a.x, a.z); put(t - .45, t + .45, a.y - .4, a.y + .75); }
      yield;
      const near = all.filter(o => o !== b && o.pts && o.k !== undefined && o.top > ground + 4 && o.x1 > b.x0 - 3 && o.x0 < b.x1 + 3 && o.z1 > b.z0 - 3 && o.z0 < b.z1 + 3);
      const open = t => ![[-1, .4], [1, .4], [0, 1.5]].some(([side, depth]) => {
        const x = wall.ax + wall.rx * (t + side) + wall.nx * depth, z = wall.az + wall.rz * (t + side) + wall.nz * depth;
        return (wall.side && streetDistance(data.lines, wall.ax + wall.rx * t, wall.az + wall.rz * t) > 16) || near.some(o => x > o.x0 && x < o.x1 && z > o.z0 && z < o.z1 && inside(x, z, o.pts));
      });
      const hero = models.filter(m => Math.hypot(m.x - wall.ax, m.z - wall.az) < m.r).flatMap(m => m.walls);
      const own = main && Math.abs(main.ax - wall.ax) + Math.abs(main.az - wall.az) < .1, more = signed.includes(wall), names = wall.side || !more ? [] : own ? list.filter(q => !q[2]) : list;
      const rot = names.length ? turn++ % names.length : 0, seed = hash(wall.ax.toFixed(1) + wall.az.toFixed(1));
      // A modelled front has its own windows and boards.
      const mid = hero.length ? yield* wallOffset(hero, wall, wall.len / 2, ground + 2) : 0, plain = Math.abs(mid) < .03;
      const front = hasShopfront(wall, roads);
      const bands = faces && !hero.length && names.length ? bandsOf(windowRows(faces, wall), ground + 3.5).map(y => y - ground) : [];
      const plan = wallPlan(wall.len, height, [...names.slice(rot), ...names.slice(0, rot)], taken, { open, glass: !area.plain && plain && !front && b.fl === false, seed, low, front: plain && front, trade: !wall.side && more, style, bands });
      const probed = new Map();
      let lamps = 0;
      for (const s of plan) {
        if (globalThis.__realWall?.(wall.ax + wall.rx * s.t, wall.az + wall.rz * s.t, wall.nx, wall.nz)) continue; // recorded one by one (street-signs.js)
        const wide = s.form === 'flat' || s.form === 'film' || s.form === 'window', at = wide ? s : s.t.toFixed(1) + '|' + Math.floor(s.y / 7.2);
        if (!probed.has(at)) probed.set(at, yield* wallOffset(hero, wall, s.t, ground + s.y + s.h / 2));
        const off = probed.get(at);
        // No wall in reach, or a modelled front.
        if (Math.abs(off) > 1.4 || (hero.length && Math.abs(off) > .02 && (s.form === 'window' || s.form === 'film'))) continue;
        W.sign(B, wall, ground, off + .03, s); count++;
        // The lowest lit boxes of a wall also light the pavement a little (street-glow.js row, share of a shop front's light).
        if (!wide && s.look !== 'paint' && s.y < 6 && lamps < 2) { lamps++; glow.push([wall.ax + wall.rx * s.t, wall.az + wall.rz * s.t, ground + 2.9, '', 0, wall.nx, wall.nz, 1, .45]); }
        // Every lit board, as in userData.rects of src/signs.js, for the light of the upper signs (signGroups in street-glow.js).
        // A box shines from both faces, a neon board only from its letters and tubes: .3 of its face (estimate).
        if (s.look !== 'paint') shine.push(wall.ax + wall.rx * s.t, wall.az + wall.rz * s.t, ground + s.y, ground + s.y + s.h, s.w * (wide ? .5 : 1) * (s.look === 'neon' ? .3 : 1), wall.nx, wall.nz);
        yield;
      }
    }
    return { B, count, glow, shine };
  }

  const groundAt = (x, z) => { const st = G().streamer, w = st.collider.sidewalkAt?.(x, z), t = st.terrainHeightAt(x, z); return w > t - .4 && w < t + 1 ? w : t; };
  function* furniture() {
    const B = buffers(), boxes = [], solid = [], glow = [];
    const place = (parts, x, y, z, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); for (const p of parts) boxes.push([x + p[0] * c + p[2] * s, y + p[1], z - p[0] * s + p[2] * c, p[3], p[4], p[5], yaw, p[6]]); };
    const block = (x, y, z, yaw, hw, hd, h) => {
      const c = Math.cos(yaw), s = Math.sin(yaw), pts = new Float32Array(8);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, d], i) => { pts[i * 2] = x + a * hw * c + d * hd * s; pts[i * 2 + 1] = z - a * hw * s + d * hd * c; });
      const xs = [pts[0], pts[2], pts[4], pts[6]], zs = [pts[1], pts[3], pts[5], pts[7]];
      solid.push({ pts, x0: Math.min(...xs), z0: Math.min(...zs), x1: Math.max(...xs), z1: Math.max(...zs), top: y + h, myeongdong: 1 });
    };
    const ink = W.rgb('#f4f6f8');
    if (!data.poles) return { B, boxes, solid, glow };
    for (const [i, [x, z, yaw]] of data.poles.entries()) {
      const y = groundAt(x, z), nx = Math.sin(yaw), nz = Math.cos(yaw);
      place(poleParts(), x, y, z, yaw); block(x, y, z, yaw, .45, .16, 2.9);
      for (const e of [-1, 1]) {
        glow.push([x, z, y + 2.9, '', 0, nx * e, nz * e, 1, .5]);
        W.art(B, x, z, nx * e, nz * e, SLAB.d / 2 + .012, SLAB.screenW, y + SLAB.screenY, SLAB.screenH, ART.screen + (i * 3 + (e > 0 ? 5 : 0)) % 23);
        W.text(B, x + nz * e * -.02, z - nx * e * -.02, nx * e, nz * e, SLAB.d / 2 + .014, '명동', .3, y + .84, .1, ink, .9);
        W.text(B, x, z, nx * e, nz * e, SLAB.d / 2 + .014, '비상벨  공공 와이파이', .6, y + .32, .062, ink, .9);
      }
      yield;
    }
    for (const [i, [x, z, yaw]] of data.follow.entries()) {
      const y = groundAt(x, z);
      place(followParts(), x, y, z, yaw); block(x, y, z, yaw, .4, .4, 2.6);
      for (let k = 0; k < 4; k++) {
        const nx = Math.sin(yaw + k * Math.PI / 2), nz = Math.cos(yaw + k * Math.PI / 2);
        W.art(B, x, z, nx, nz, .545, .98, y + 2.7, 1.98, ART.screen + 24 + i); glow.push([x, z, y + 2.9, '', 0, nx, nz, 1, .4]);
      }
      yield;
    }
    for (const [i, [x, z, yaw]] of data.tables.entries()) { const y = groundAt(x, z); place(tableParts(i), x, y, z, yaw); block(x, y, z, yaw, .36, .36, .75); }
    for (const [i, [x, z, yaw]] of data.planters.entries()) {
      const y = groundAt(x, z), h = k => (hash(i + '/' + k) % 1000) / 1000, body = i % 3 ? STONE : [.09, .1, .11];
      place([[0, .24, 0, 1.15, .48, .44, body], [0, .485, 0, 1.03, .02, .32, [.05, .035, .02]], [0, .03, 0, 1.0, .06, .3, DARK]], x, y, z, yaw);
      const c = Math.cos(yaw), s = Math.sin(yaw);
      for (let k = 0; k < 46; k++) {
        const u = (h(k) - .5) * 1.02, w = (h(k + 50) - .5) * .32, top = .2 + .2 * h(9) * (1 - Math.abs(u)), g = .5 + h(k + 150) * .7;
        boxes.push([x + u * c + w * s, y + .5 + h(k + 100) * top, z - u * s + w * c, .15, .02, .085, h(k + 200) * 6.28, [.045 * g, .115 * g, .03 * g], h(k + 250) * 1.8 - .9, h(k + 300) * 1.6 - .8]);
      }
      block(x, y, z, yaw, .57, .22, .9);
      if (!(i & 3)) yield;
    }
    for (const [x, z, yaw] of data.boards) {
      const y = groundAt(x, z), nx = Math.sin(yaw), nz = Math.cos(yaw);
      place([[-.52, 1.1, 0, .07, 2.2, .09, STEEL], [.52, 1.1, 0, .07, 2.2, .09, STEEL], [0, 1.3, 0, .98, 1.72, .07, DARK], [0, 2.2, 0, 1.16, .16, .12, [.02, .09, .3]]], x, y, z, yaw); block(x, y, z, yaw, .58, .08, 2.2);
      for (const e of [-1, 1]) { W.art(B, x, z, nx * e, nz * e, .042, .86, y + .5, 1.6, ART.poster + 1); W.text(B, x, z, nx * e, nz * e, .066, '관광안내 INFORMATION', 1.05, y + 2.2, .1, ink, .9); }
    }
    return { B, boxes, solid, glow };
  }
  function fillPool(boxes) {
    const m = new Float32Array(boxes.length * 16), c = new Float32Array(boxes.length * 3);
    boxes.forEach(([x, y, z, sx, sy, sz, yaw, col, pitch = 0, roll = 0], i) => {
      M.compose(P3.set(x, y, z), Q.setFromEuler(EU.set(pitch, yaw, roll, 'YXZ')), S3.set(sx, sy, sz)).toArray(m, i * 16);
      c.set(col, i * 3);
    });
    (pool ||= boxPool(THREE, scene)).set(KEY, m, c, boxes.length);
  }
  const drop = () => { const ex = G()?.streamer?.collider; if (ex && solids.length) ex.removeExtra(solids); solids = []; };
  function hide() {
    if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null; }
    pool?.clear(KEY); drop(); houses.clear(); key = ''; fronts = []; boards = []; G()?.streetlights?.areaFronts?.delete(KEY); G()?.streetlights?.areaSigns?.delete(KEY);
  }

  function* build(tiles, all, models, floor, air) {
    // Boards and window words of the floor signs already drawn: [x, z, y0, y1, half width]
    const panels = [], R = floor && globalThis.__floorSigns?.rects || [];
    for (let i = 0; i < R.length; i += 7) if (R[i] > X0 && R[i] < X1 && R[i + 1] > Z0 && R[i + 1] < Z1) panels.push(R.slice(i, i + 5));
    yield;
    let changed = !mesh, count = 0;
    const live = new Set();
    for (const { shops, blds, info, id, ways, faces } of tiles) {
      const of = new Map(), roads = [];
      let n = 0;
      for (const r of ways) if (r.c <= 6) for (let i = 0; i + 1 < r.pts.length; i++) {
        const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1];
        if (Math.max(ax, bx) > X0 - 30 && Math.min(ax, bx) < X1 + 30 && Math.max(az, bz) > Z0 - 30 && Math.min(az, bz) < Z1 + 30) roads.push({ ax, az, bx, bz, w: r.w });
      }
      yield;
      const lots = blds.filter(b => b.k !== undefined && b.pts?.length >= 6 && b.x1 > X0 && b.x0 < X1 && b.z1 > Z0 && b.z0 < Z1);
      for (const b of lots) of.set(b, []);
      for (const s of shops) {
        if (s[0] < X0 - 20 || s[0] > X1 + 20 || s[1] < Z0 - 20 || s[1] > Z1 + 20) continue;
        // Some points sit a few metres outside the generalised outlines: they go to the nearest one.
        let b = lots.find(b => s[0] >= b.x0 && s[0] <= b.x1 && s[1] >= b.z0 && s[1] <= b.z1 && inside(s[0], s[1], b.pts)), far = 5;
        if (!b) for (const q of lots) { const d = Math.hypot(Math.max(q.x0 - s[0], 0, s[0] - q.x1), Math.max(q.z0 - s[1], 0, s[1] - q.z1)); if (d < far) { far = d; b = q; } }
        if (b) of.get(b).push(s);
        if (!(++n & 15)) yield;
      }
      for (const [b, names] of of) {
        live.add(b);
        const close = panels.filter(q => q[0] > b.x0 - 2 && q[0] < b.x1 + 2 && q[1] > b.z0 - 2 && q[1] < b.z1 + 2), old = houses.get(b);
        // Signs stay where they are when the floor signs go out of range again.
        // A model that comes or goes at the other end of the street is no reason to measure this building again.
        const by = modelsBy(models, b);
        const seen = Math.max(old?.seen || 0, close.length), sig = [id, names.length, seen, by.map(m => m.id).join('.'), !!faces || !!old?.faces].join();
        if (old?.sig !== sig) {
          const cold = air.filter(a => a.x > b.x0 - 2 && a.x < b.x1 + 2 && a.z > b.z0 - 2 && a.z < b.z1 + 2);
          houses.set(b, { sig, seen, faces: !!faces || !!old?.faces, ...yield* house(b, names, info, all, by, close, cold, roads, faces) }); changed = true;
        }
        yield;
      }
    }
    for (const b of houses.keys()) if (!live.has(b)) { houses.delete(b); changed = true; }
    if (!changed) return null;
    const F = yield* furniture(), parts = [F.B, ...[...houses.values()].filter(h => h.count).map(h => { count += h.count; return h.B; })];
    const joined = yield* joinParts(parts, area.plain);
    fronts = [...F.glow, ...[...houses.values()].flatMap(h => h.glow)]; boards = [...houses.values()].flatMap(h => h.shine);
    stats.signs = count; stats.triangles = joined.index.length / 3; stats.poles = data.poles?.length || 0;
    return { joined, F };
  }
  function show(R) {
    mesh?.removeFromParent(); mesh?.geometry.dispose();
    atlas.flush();
    const g = new THREE.BufferGeometry(), { fields, index, min, max, radius } = R.joined;
    for (const [name, array, size, normalized] of fields) g.setAttribute(name, new THREE.BufferAttribute(array, size, normalized));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    g.boundingBox = new THREE.Box3(new THREE.Vector3(...min), new THREE.Vector3(...max));
    g.boundingSphere = new THREE.Sphere(g.boundingBox.getCenter(new THREE.Vector3()), radius);
    mesh = new THREE.Mesh(g, material); mesh.name = KEY + '-street';
    scene.add(mesh);
    if (R.F.boxes.length) fillPool(R.F.boxes);
    const lights = G().streetlights;
    if (lights) { (lights.areaFronts ||= new Map()).set(KEY, fronts); (lights.areaSigns ||= new Map()).set(KEY, boards); }
    drop(); solids = R.F.solid; G().streamer.collider.addExtra(solids);
  }

  async function tick() {
    const g = G(), st = g?.streamer, P = g?.st?.pos;
    if (dead || job || !P || !st?.shopsAt || !st.collider?.byChunk) return;
    const d = Math.hypot(P.x - CX, P.z - CZ);
    if (d > FAR && mesh) hide();
    if (d > RANGE) { waited = 0; return; }
    if (!data) {
      if (!asked) { asked = true; area.load().then(r => r.json()).then(j => { data = j; }, () => { asked = false; }); }
      return;
    }
    const near = [];
    for (const [tx, tz] of area.tiles) {
      const e = st.relief?.tiles.get(tx + ',' + tz);
      if (e?.signMesh) near.push([tx, tz, e]);
    }
    // Start when all chunks of the area and the floor signs stand (or after a few seconds without them).
    const floor = scene.getObjectByName('floor-signs'), quiet = !globalThis.__floorSigns?.busy && (floor || ++waited > 8);
    if (near.length < area.tiles.length || !quiet) return;
    const heroes = (scene.getObjectByName('seoul-hero-landmarks')?.children || []).filter(o => o.visible && /^lm-near-/.test(o.name) && !/street$/.test(o.name));
    const box = new THREE.Box3(), models = [];
    for (const o of heroes) {
      box.setFromObject(o);
      const x = (box.min.x + box.max.x) / 2, z = (box.min.z + box.max.z) / 2;
      if (box.max.x < X0 || box.min.x > X1 || box.max.z < Z0 || box.min.z > Z1) continue;
      const walls = [];
      o.traverse(m => { if (m.isMesh) walls.push(m); });
      models.push({ id: o.id, walls, x, z, r: Math.hypot(box.max.x - box.min.x, box.max.z - box.min.z) / 2 + 2 });
    }
    const tag = models.map(m => m.id).join('.'), next = [...near.map(n => n[2].signMesh.id), tag, floor?.id].join();
    if (next === key) return;
    job = stats.busy = true; stats.longest = 0;
    try {
      if (!material) { const shop = near[0][2].signMesh.material; await makeMaterial(shop.userData?.plain || shop); if (dead) return; W = signWriter(THREE, atlas); }
      const tiles = [];
      for (const [tx, tz, e] of near) tiles.push({ id: e.signMesh.id, shops: await st.shopsAt(tx, tz) || [], blds: st.collider.byChunk.get(tx + ',' + tz) || [], info: e.signMesh.userData, ways: st.roadsOfChunk(tx, tz) || [], faces: globalThis.__reliefStats?.of?.(tx + ',' + tz) });
      const run = build(tiles, tiles.flatMap(t => t.blds), models, floor, g.wallUnits?.items || []);
      await new Promise((done, fail) => {
        const step = () => {
          if (dead) return done();
          try {
            const t0 = performance.now();
            let r;
            do r = run.next(); while (!r.done && performance.now() - t0 < stats.budget);
            stats.longest = Math.max(stats.longest, performance.now() - t0);
            if (!r.done) { raf = requestAnimationFrame(step); return; }
            if (r.value) show(r.value);
            key = next; done();
          } catch (e) { fail(e); }
        };
        step();
      });
    } finally { job = stats.busy = false; rays.endBatch(1024 * 1024); }
  }
  const timer = setInterval(() => tick().catch(e => { clearInterval(timer); console.warn(KEY + ' street', e); }), 1200);
  return {
    get mesh() { return mesh; },
    dispose() { dead = true; clearInterval(timer); cancelAnimationFrame(raf); hide(); pool?.release(); pool = null; material?.dispose(); artMap?.dispose(); },
  };
}
