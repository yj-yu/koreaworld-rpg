// Sharosu-gil (샤로수길, Gwanak-ro 14-gil by Seoul Nat'l Univ. station): one shared paving from wall to wall with crossing stripes, yellow
//   edge lines and road lettering, the gate signs at its ends and strings of coloured lights over the alley.
//   Facts: about 600 m of alley from Gwanak-ro (m.seoul.co.kr 2024-07-12), entrance 170 m from station exit 2 toward the district office
//   (mediahub.seoul.go.kr 2014073), string lights hung over about 500 m in April 2025 (m.seoul.co.kr 2026-01-14).
//   Seen in photographs, never stored: grey paving with white and salmon stripes that cross at a slant, yellow edge lines, no kerbs,
//   lettering 천천히, 30 and 보행 전용거리 (weekly.khan.co.kr 202107231503081, mediahub 2014073); the gate sign, a dark square pillar with a
//   bent arm, a slanted name board with a star and a glass globe, marked GATE A on Gwanak-ro and GATE C elsewhere (mediahub 2014073).
//   Street line: the Gwanak-ro 14-gil segments of the game's road chunks -5_19 and -4_19 (OpenStreetMap contributors, ODbL).
//   Estimates: stripe spacing, letter spots, sizes of the gate, the spot of GATE C (put at the east end), the way the lights are strung and
//   their colours. The helicopter in the globe and the district's slogan are left out. GATE B was not seen and is not built.
//   Drawing: one mesh (+1 draw call within SHOW metres, no shadow pass). Gate shadows come from the shared street box pool.
//   Out of the main bundle (loaded by area-streets.js). Built once in steps of at most 4 ms, given back 45 s after the player has left.
import { hash, isBldg, pip } from './alley-life.js';
import { boxPool } from './box-pool.js';
import { lin, newPart, shaper, smooth, solid, vert } from './red-road.js';
import { nextTurn } from '../lib/build-turn.js';

// world metres (x east, z south), west to east
export const LINE = [[-2251, 9685], [-2203, 9691], [-2156, 9696], [-2039, 9735], [-1978, 9755], [-1921, 9773], [-1864, 9791], [-1806, 9816], [-1755, 9841], [-1738, 9843], [-1706, 9833]];
export const LIM = 4.1, SHOW = 420, TILES = [[-5, 19], [-4, 19]];
const STEP = 1.6, COLS = 6, LIFT = .015, NOL = [0, 0, 0, 0];

// rows every step metres with rounded bends: [x, z, ux, uz, s]
export function rows(line = LINE, step = STEP) {
  const out = []; let s0 = 0, next = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], dx = line[i][0] - ax, dz = line[i][1] - az, L = Math.hypot(dx, dz);
    for (; next < s0 + L; next += step) { const t = (next - s0) / L; out.push([ax + dx * t, az + dz * t, 0, 0, next]); }
    s0 += L;
  }
  const n = out.length, S = out.map((_, i) => { const m = Math.min(4, i, n - 1 - i); let x = 0, z = 0; for (let j = i - m; j <= i + m; j++) { x += out[j][0]; z += out[j][1]; } return [x / (2 * m + 1), z / (2 * m + 1)]; });
  for (let i = 0; i < n; i++) { const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; out[i] = [...S[i], (b[0] - a[0]) / L, (b[1] - a[1]) / L, out[i][4]]; }
  return out;
}

// ---- atlas, drawn on a 1024 x 512 plan: road lettering (white on black) above, the name board (cut out by alpha) and the pillar's lettering below
const CELL = { slow: [0, 0, 384, 256], limit: [384, 0, 256, 256], walk: [640, 0, 384, 256], board: [0, 256, 640, 256], a: [640, 256, 192, 256], c: [832, 256, 192, 256] };
export function drawAtlas(cv) {
  cv.width = 512; cv.height = 256; const g = cv.getContext('2d'); if (!g) return false;
  g.scale(.5, .5); // 0.7 MB with its smaller copies
  const fit = (s, x, y, w, h, col, font = '900 100px sans-serif') => { g.save(); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; const m = g.measureText(s).width || 100; g.translate(x + w / 2, y + h / 2); g.scale(w / m, h / 78); g.fillText(s, 0, 5); g.restore(); };
  g.clearRect(0, 0, 1024, 512); g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 256);
  fit('천천히', 24, 24, 336, 208, '#fff');
  g.strokeStyle = '#fff'; g.lineWidth = 16; g.beginPath(); g.ellipse(512, 128, 106, 112, 0, 0, 7); g.stroke(); fit('30', 442, 66, 140, 128, '#fff');
  fit('보행', 740, 12, 184, 106, '#fff'); fit('전용거리', 656, 134, 352, 110, '#fff');
  // the board: a slanted dark shape that follows the letters, a shell at its left shoulder, a yellow star
  const shape = () => { g.beginPath(); [[52, 344], [128, 326], [150, 300], [330, 292], [350, 272], [600, 262], [630, 284], [600, 498], [120, 498], [96, 452], [70, 440]].forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); };
  g.fillStyle = '#20242a'; shape(); g.fill(); g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = '#3a4048'; g.stroke();
  for (let i = 0; i < 4; i++) { g.save(); g.translate(62, 344); g.rotate(-.9 + i * .42); g.fillStyle = '#20242a'; g.fillRect(-9, -66, 18, 70); g.fillStyle = '#aeb6bf'; g.fillRect(-2, -58, 4, 50); g.restore(); }
  g.fillStyle = '#f2b91d'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i & 1 ? 15 : 36, a = -Math.PI / 2 + i * Math.PI / 5; g.lineTo(122 + Math.cos(a) * r, 384 + Math.sin(a) * r); } g.closePath(); g.fill();
  g.save(); g.transform(1, -.05, -.16, 1, 72, 18); [...'샤로수길'].forEach((c, i) => fit(c, 172 + i * 103, 292 - i * 3, 96, 116 + i * 5, '#f4f4f1')); g.restore();
  g.save(); g.translate(0, 0); g.font = 'italic 700 58px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = '#f4f4f1'; g.fillText('Sharosu-gil', 350, 476); g.restore();
  for (const [k, l] of [['a', 'A'], ['c', 'C']]) { const [x, y, w, h] = CELL[k]; g.fillStyle = '#2b3033'; g.fillRect(x, y, w, h); fit('GATE', x + 22, y + 40, 148, 62, '#b8962e', '700 100px sans-serif'); fit(l, x + 72, y + 128, 48, 68, '#b8962e', '700 100px sans-serif'); }
  return true;
}
const uvOf = ([x, y, w, h]) => [[x, y + h], [x + w, y + h], [x + w, y], [x, y]].map(([u, v]) => [u / 1024, 1 - v / 512]);

// ---- parts: aG = (kind, left edge, right edge, distance to the nearest driveway). kind 0 paving, 1 plain colour, 2 picture, 3 light bulb, 4 glass globe
const DARK = lin(0x3a4043), STEEL = lin(0x8b8f94), ARM = lin(0x3d4349), CABLE = lin(0x17181a), GLOBE = lin(0xd9ddd6);
const BULBS = [0xffc36b, 0xff6a4d, 0x6fd0ff, 0xffd98a, 0x8be07a, 0xff8fc0].map(lin);

// The gate in its own frame: x points where the arm points, both faces read left to right. top = height of the pillar.
export function gate(T, cell, top = 4.3) {
  const w = .72;
  T.box(0, 0, 0, w + .1, .1, w + .1, STEEL); T.box(0, .1, 0, w, top - .1, w, DARK);
  for (const dir of [1, -1]) T.quad([[-.33 * dir, top - 1.35, dir * (w / 2 + .012)], [.33 * dir, top - 1.35, dir * (w / 2 + .012)], [.33 * dir, top - .47, dir * (w / 2 + .012)], [-.33 * dir, top - .47, dir * (w / 2 + .012)]], [0, 0, dir], [1, 1, 1], 2, uvOf(cell));
  // bent arm: up out of the pillar, round the corner, then level
  const P = [[-.12, top], [-.12, top + .42], [.02, top + .62], [.3, top + .68], [3, top + .68]], h = [.36, .36, .34, .3, .3], d = .3;
  for (let i = 1; i < P.length; i++) {
    const [ax, ay] = P[i - 1], [bx, by] = P[i], L = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / L, ny = (bx - ax) / L, a = h[i - 1] / 2, b = h[i] / 2;
    const u0 = [ax + nx * a, ay + ny * a], u1 = [bx + nx * b, by + ny * b], l0 = [ax - nx * a, ay - ny * a], l1 = [bx - nx * b, by - ny * b], q = (p, z) => [p[0], p[1], z];
    T.quad([q(l0, d), q(l1, d), q(u1, d), q(u0, d)], [0, 0, 1], STEEL); T.quad([q(l1, -d), q(l0, -d), q(u0, -d), q(u1, -d)], [0, 0, -1], STEEL);
    T.quad([q(u0, d), q(u1, d), q(u1, -d), q(u0, -d)], [nx, ny, 0], STEEL); T.quad([q(l1, d), q(l0, d), q(l0, -d), q(l1, -d)], [-nx, -ny, 0], ARM);
  }
  T.box(3, top + .53, 0, .02, .3, .6, STEEL);
  // name board, one picture for each side, and the globe over the bend
  for (const dir of [1, -1]) { const uv = uvOf(CELL.board), a = 1.24 * dir; T.quad([[1.72 - a, top + .8, dir * .05], [1.72 + a, top + .8, dir * .05], [1.72 + a, top + 1.8, dir * .05], [1.72 - a, top + 1.8, dir * .05]], [0, 0, dir], [1, 1, 1], 2, uv); }
  const n = 10, r = .4, at = (j, i) => { const t = Math.PI * j / 6, a = i / n * 6.28318; return [Math.sin(t) * Math.sin(a), Math.cos(t), Math.sin(t) * Math.cos(a)]; };
  for (let j = 0; j < 6; j++) for (let i = 0; i < n; i++) { const c = [at(j + 1, i), at(j + 1, i + 1), at(j, i + 1), at(j, i)], m = c.reduce((s, p) => s.map((v, k) => v + p[k] / 4), [0, 0, 0]); T.quad(c.map(p => [p[0] * r + .1, p[1] * r + top + 1.2, p[2] * r]), m, GLOBE, 4); }
}

const HEAD_V = 'attribute vec4 aG;varying vec4 vG;varying vec2 vS;varying vec3 vSW;\n';
const HEAD_F = `varying vec4 vG;varying vec2 vS;varying vec3 vSW;uniform sampler2D uAtlas;uniform vec3 uFill;uniform float uGlow;
float sH(vec2 p){p=mod(p,997.);vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float sN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sH(i),sH(i+vec2(1.,0.)),f.x),mix(sH(i+vec2(0.,1.)),sH(i+1.),f.x),f.y);}
float sL(float w,float d,float f){return 1.-smoothstep(w-f,w+f,abs(d));}
vec3 sharosu(){
  if(vG.w<0.)discard;
  float s=vS.x,d=vS.y,fw=max(length(fwidth(vS)),.0005),near=1.-smoothstep(.015,.07,fw),aa=clamp(fw*.6,.004,.14);
  float edge=min(d+vG.y,vG.z-d),big=sN(vS*.11),pat=sN(vS*vec2(.5,.8)+9.),fine=sN(vS*3.3),grit=sN(vS*44.);
  // stamped blocks 200 x 100 mm, laid across the alley
  float row=floor(s*10.),jx=fract(s*10.),bx=d*5.+.5*mod(row,2.),jy=fract(bx);
  float tone=sH(vec2(row,floor(bx)+300.)),gap=min(min(jx,1.-jx)*.1,min(jy,1.-jy)*.2),joint=(1.-smoothstep(.0022,.0045+fw*.6,gap))*near;
  vec3 c=mix(vec3(.150,.153,.160),vec3(.190,.190,.192),big);
  c*=(.93+.14*pat)*(1.+(tone-.5)*mix(.05,.16,near))*(1.+.14*(grit-.5)*near);
  // two families of slanted stripes that cross on the alley, white and salmon in turn
  float wear=mix(.8,smoothstep(.25,.55,.45*fine+.3*pat+.25*grit),.75);
  float a=s+d*1.55,b=s-d*1.9,ka=floor(a/5.2),kb=floor(b/7.4),wa=.5+.9*sH(vec2(ka,3.)),wb=.5+1.3*sH(vec2(kb,8.));
  float la=sL(.17,(fract(a/5.2)-.5)*5.2-wa,aa*2.),lb=sL(.19,(fract(b/7.4)-.5)*7.4-wb,aa*2.);
  vec3 white=vec3(.47,.47,.46),salmon=vec3(.40,.165,.105);
  c=mix(c,mod(ka,2.)<.5?salmon:white,la*wear*.72);c=mix(c,mod(kb,3.)<1.?salmon:white,lb*wear*.72);
  // yellow edge lines with gaps, lettering every 46 m in turn
  c=mix(c,vec3(.60,.36,.045),sL(.07,edge-.42,aa)*step(.16,fract(s/17.+step(0.,d)*.4))*(.55+.4*fine));
  float cell=floor(s/46.),kind=mod(cell,3.),t=s-cell*46.-23.;vec2 size=kind<.5?vec2(3.0,3.4):kind<1.5?vec2(2.1,2.9):vec2(3.6,3.6);
  vec2 q=vec2(d,t)/size;if(mod(cell,2.)<.5)q=-q;q+=.5;vec2 gx=dFdx(vec2(d,s))/size,gy=dFdy(vec2(d,s))/size;
  if(vG.w>1.5&&vG.y+vG.z>size.x+1.&&all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.)))){
    vec4 r=kind<.5?vec4(0.,0.,384.,256.):kind<1.5?vec4(384.,0.,256.,256.):vec4(640.,0.,384.,256.);vec2 k=r.zw/vec2(1024.,512.);
    c=mix(c,vec3(.62,.62,.60)*(.88+.2*fine),smoothstep(.3,.62,textureGrad(uAtlas,vec2(r.x+q.x*r.z,512.-(r.y+(1.-q.y)*r.w))/vec2(1024.,512.),gx*k,gy*k).r)*wear*.92);
  }
  c*=1.-.28*joint;
  c=mix(c,vec3(.075,.072,.068),(1.-smoothstep(0.,.8,edge+.5*(fine-.5)))*.5);c*=1.-smoothstep(.70,.88,sN(vS*vec2(.8,1.2)+51.))*.28;
  return c*(.9+.2*big);
}
`;

export function createSharosu({ THREE }, scene) {
  const G = () => globalThis.__game, pool = boxPool(THREE, scene), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S3 = new THREE.Vector3();
  const uFill = { value: new THREE.Color(0) }, uGlow = { value: 0 }, uAtlas = { value: null }, R = rows(), MID = R[R.length >> 1], REACH = SHOW + 320;
  let mesh = null, tex = null, job = null, built = null, listed = [], shown = false, dead = false, lamp = null, away = 0, wait = 0, maxMs = 0;

  function material() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88, metalness: 0, envMapIntensity: .25, side: THREE.FrontSide, polygonOffset: true, polygonOffsetFactor: -2.2, polygonOffsetUnits: -6 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uFill, uGlow, uAtlas });
      s.vertexShader = HEAD_V + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=aG*.001;vS=uv;vSW=position;');
      s.fragmentShader = HEAD_F + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
float sK=floor(vG.x+.5);
if(sK<.5)diffuseColor.rgb=sharosu();
else if(sK>1.5&&sK<2.5){vec4 p=texture2D(uAtlas,vS);if(p.a<.5)discard;diffuseColor.rgb=p.rgb;}
else if(sK<1.5)diffuseColor.rgb*=.9+.16*sN(vSW.xz*9.+vSW.y*11.);`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if(sK<.5){
  // the same night floor light as the road around it, light falling in from the shops on both sides
  float side=exp(-(vS.y+vG.y)*.45)+exp(-(vG.z-vS.y)*.45);
  totalEmissiveRadiance+=uFill*min(diffuseColor.rgb/.17,vec3(1.3))+uGlow*diffuseColor.rgb*(vec3(.30,.25,.19)+vec3(.55,.42,.27)*side*(.45+.8*sN(vS*vec2(.16,.1)+3.)));
}else if(sK>3.5)totalEmissiveRadiance+=vec3(1.,.86,.62)*uGlow*.7;
else if(sK>2.5)totalEmissiveRadiance+=diffuseColor.rgb*(.10+uGlow*4.5);
else totalEmissiveRadiance+=diffuseColor.rgb*uGlow*(sK>1.5?.55:.10);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(sK>3.5)roughnessFactor=.18;else if(sK<.5)roughnessFactor=.82+.12*sN(vS*2.);');
    };
    m.customProgramCacheKey = () => 'sharosu-1';
    return m;
  }

  function* build() {
    const g = G(), st = g.streamer, coll = st.collider, B = [], W = [], o = newPart(), boxes = [], solids = [];
    for (const [tx, tz] of TILES) {
      if (!st.isChunkLoaded?.(tx, tz) || !coll.hasRoad?.(tx, tz)) return null;
      for (const b of coll.byChunk?.get(tx + ',' + tz) || []) if (isBldg(b) && b.x1 > -2275 && b.x0 < -1680 && b.z1 > 9660 && b.z0 < 9870) B.push(b);
      // the paving stops at the main roads and their pavements, not at the lanes that open on the alley
      for (const w of st.roadsOfChunk(tx, tz, true) || []) if (w.c < 4 && w.pts) for (let k = 1; k < w.pts.length; k++) W.push([...w.pts[k - 1], ...w.pts[k], w.w / 2 + 3.2]);
      yield;
    }
    if (coll.warmAt) for (let i = 0; i < R.length; i += 20) { if (coll.warmAt(R[i][0], R[i][1], 1) === false) return null; yield; }
    yield;
    const near = new Map(), key = (x, z) => Math.floor(x / 20) + ',' + Math.floor(z / 20);
    for (const b of B) for (let x = Math.floor(b.x0 / 20); x <= Math.floor(b.x1 / 20); x++) for (let z = Math.floor(b.z0 / 20); z <= Math.floor(b.z1 / 20); z++) { const k = x + ',' + z; if (!near.has(k)) near.set(k, []); near.get(k).push(b); }
    const inB = (x, z) => (near.get(key(x, z)) || []).some(b => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pip(x, z, b.pts));
    const segs = W.filter(w => R.some((r, i) => !(i % 6) && Math.min(Math.hypot(w[0] - r[0], w[1] - r[1]), Math.hypot(w[2] - r[0], w[3] - r[1])) < 90));
    const drive = (x, z) => { let m = 9; for (const [ax, az, bx, bz, h] of segs) { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(ax + dx * t - x, az + dz * t - z) - h); } return m; };
    const top = (x, z) => { const h = g.heightAt(x, z), t = coll.roadAt(x, z, h + .6); return Math.max(h, t > h - .2 ? t : h); };
    // clear width of each row: up to LIM a side, walls (free distance up to 9 m) are kept for the lights
    const E = [[], []], wall = [[], []];
    for (let i = 0; i < R.length; i++) {
      const [x, z, ux, uz] = R[i];
      for (const s of [0, 1]) { const sd = s ? 1 : -1; let e = 9; for (let d = .6; d < 9; d += .3) if (inB(x - uz * d * sd, z + ux * d * sd)) { e = d - .3; break; } wall[s].push(e); e = Math.min(LIM, Math.max(0, e - .12));
        // the paving ends where the drawn pavement ends, not on the lower ground behind it
        const Y = []; for (let d = 2.4; d < e + .15; d += .15) { Y.push(top(x - uz * d * sd, z + ux * d * sd)); if (Math.max(...Y.slice(-4)) - Y.at(-1) > .07) { e = d - .2; break; } }
        E[s].push(e); }
      yield;
    }
    // columns of a row: edge, both sides of the kerb, middle, both sides of the kerb, edge. So the paving steps up where the drawn
    //   pavement does and lies on the ground that feet and wheels use. A row without a kerb (a lane opens there) keeps its neighbour's.
    const L = smooth(E[0], 1), Rr = smooth(E[1], 1), n = R.length, w = COLS + 1, P = new Float32Array(n * w * 2), D = new Float32Array(n * w), id = new Int32Array(n * w), kerb = [2.4, 2.4];
    for (let i = 0; i < n; i++) {
      const [x, z, ux, uz, s] = R[i], e = [L[i], Rr[i]], ds = [-e[0], 0, 0, 0, 0, 0, e[1]];
      for (const q of [0, 1]) {
        const sd = q ? 1 : -1, y = d => top(x - uz * d * sd, z + ux * d * sd); let y0 = y(1.2);
        for (let d = 1.35; d < e[q]; d += .15) { const y1 = y(d); if (y1 - y0 > .06) { kerb[q] = d - .07; break; } y0 = y1; }
        const k = Math.min(kerb[q], e[q] - .2); ds[q ? 4 : 2] = sd * Math.max(0, k - .15); ds[q ? 5 : 1] = sd * Math.max(0, k + .09);
      }
      ds.forEach((d, k) => { const j = i * w + k, px = x - uz * d, pz = z + ux * d; P[j * 2] = px; P[j * 2 + 1] = pz; D[j] = drive(px, pz); id[j] = vert(o, px, top(px, pz) + LIFT, pz, 0, 1, 0, [1, 1, 1], s, d, [0, e[0], e[1], D[j]], NOL); });
      yield;
    }
    // Where the drawn ground still comes through inside a cell (a kerb end, the crown of a side lane), its corners go up, 12 cm at most.
    const up = new Float32Array(n * w);
    for (let i = 0; i + 1 < n; i++) {
      for (let k = 0; k < COLS; k++) {
        const q = [i * w + k, i * w + k + 1, (i + 1) * w + k, (i + 1) * w + k + 1], Y = q.map(j => o.P[id[j] * 3 + 1]);
        for (const [u, v] of [[.5, 0], [.5, .5], [0, .5], [.25, .5], [.75, .5]]) {
          const f = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v], at = c => q.reduce((m, j, e) => m + P[j * 2 + c] * f[e], 0), low = top(at(0), at(1)) + .018 - q.reduce((m, _, e) => m + Y[e] * f[e], 0);
          if (low > 0) q.forEach((j, e) => { if (f[e]) up[j] = Math.max(up[j], Math.min(.12, low)); });
        }
      }
      yield;
    }
    for (let j = 0; j < n * w; j++) o.P[id[j] * 3 + 1] += up[j];
    for (let i = 0; i + 1 < n; i++) for (let k = 0; k < COLS; k++) { const a = id[i * w + k], b = id[i * w + k + 1], c = id[(i + 1) * w + k], d = id[(i + 1) * w + k + 1]; if (Math.max(D[i * w + k], D[i * w + k + 1], D[(i + 1) * w + k], D[(i + 1) * w + k + 1]) > 0 && L[i] + Rr[i] > 1.2) o.I.push(a, b, d, a, d, c); }
    yield;
    // strings of lights: from wall to wall in a zigzag, 5 to 5.6 m up, sagging. No wall within 7 m on a side: a slim pole at the edge.
    const F = shaper(o, 0, 0, 0, 0), stop = R.findIndex(r => r[4] > 505); let last = null, strings = 0;
    for (let i = 7, side = 0; i < stop; i += 5, side ^= 1) {
      const [x, z, ux, uz] = R[i], sd = side ? 1 : -1, free = wall[side][i], pole = free > 7, d = (pole ? LIM + .2 : free) * sd, ax = x - uz * d, az = z + ux * d, y = top(ax, az);
      if (drive(x, z) < 1) { last = null; continue; }
      const p = [ax, y + 5 + .6 * hash(i, 2), az];
      if (pole) { if (coll.hits?.({ x: ax, z: az }, .25)) { last = null; continue; } F.cyl(ax, y, az, .045, .035, p[1] - y + .05, 6, STEEL); solids.push(solid([[ax - .06, az - .06], [ax + .06, az - .06], [ax + .06, az + .06], [ax - .06, az + .06]], y + 5)); }
      if (last) {
        const N = 5, sag = .45, len = Math.hypot(p[0] - last[0], p[2] - last[2]), nx = -(p[2] - last[2]) / len, nz = (p[0] - last[0]) / len, at = t => [0, 1, 2].map(k => last[k] + (p[k] - last[k]) * t - (k === 1 ? sag * 4 * t * (1 - t) : 0));
        for (let k = 0; k < N; k++) { const a = at(k / N), b = at((k + 1) / N), q = .011; // a flat cable seen from both sides
          for (const v of [1, -1]) { const e = v > 0 ? [a, b] : [b, a]; F.quad([[e[0][0], e[0][1] - q, e[0][2]], [e[1][0], e[1][1] - q, e[1][2]], [e[1][0], e[1][1] + q, e[1][2]], [e[0][0], e[0][1] + q, e[0][2]]], [nx * -v, 0, nz * -v], CABLE); } }
        for (let k = 0, m = Math.round(len / 1.05); k < m; k++) { const [bx, by, bz] = at((k + .5) / m), r = .09, c = BULBS[Math.floor(hash(i, k) * BULBS.length)], v = [[r, 0, 0], [-r / 2, 0, r * .87], [-r / 2, 0, -r * .87]].map(([u, , q]) => vert(o, bx + u, by - .12, bz + q, u / r, 0, q / r, c, 0, 0, [3, 0, 0, 9], NOL)), t = vert(o, bx, by - .01, bz, 0, 1, 0, c, 0, 0, [3, 0, 0, 9], NOL), l = vert(o, bx, by - .25, bz, 0, -1, 0, c, 0, 0, [3, 0, 0, 9], NOL); for (let e = 0; e < 3; e++) o.I.push(v[e], t, v[(e + 1) % 3], v[(e + 1) % 3], l, v[e]); }
        strings++;
      }
      last = p; yield;
    }
    // gate signs: on the pavement at each mouth, the arm along it, so the name reads from the main road
    const gates = [];
    for (const [name, end, dir] of [['a', 0, 1], ['c', n - 1, -1]]) {
      let best = null;
      for (let k = 0; k < 12; k++) for (const sd of [-1, 1]) for (const d of [3.4, 4, 4.6, 5.2, 5.8]) {
        const [x, z, ux, uz] = R[end + k * dir], px = x - uz * d * sd, pz = z + ux * d * sd, m = drive(px, pz);
        if (m < -2.4 || inB(px, pz) || [[.6, 0], [-.6, 0], [0, .6], [0, -.6]].some(([a, b]) => inB(px + a, pz + b)) || coll.hits?.({ x: px, z: pz }, .6)) continue;
        const cost = Math.abs(m + 1.4) + d * .2 + k * .1; if (!best || cost < best[0]) best = [cost, px, pz, ux * dir, uz * dir];
      }
      yield;
      if (!best) continue;
      const [, x, z, ax, az] = best, y = top(x, z), T = shaper(o, x, y, z, Math.atan2(-az, ax)); // the arm points into the alley
      gate(T, CELL[name]); gates.push([+x.toFixed(1), +z.toFixed(1), name]);
      const yaw = Math.atan2(-az, ax), [mx, mz] = T.W(1.5, 0);
      boxes.push([x, y + 2.15, z, yaw, .66, 4.2, .66, DARK], [mx, y + 5.2, mz, yaw, 2.8, .7, .1, DARK]);
      solids.push(solid([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => T.W(u * .38, v * .38)), y + 4.3));
    }
    const geo = new THREE.BufferGeometry();
    const put = (k, A, a, c, norm) => geo.setAttribute(k, new THREE.BufferAttribute(new A(a), c, norm)), nv = o.P.length / 3;
    // small number types: 42 bytes a corner instead of 60. aG is in thousandths.
    const N8 = new Int8Array(nv * 4); for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) N8[i * 4 + k] = Math.round(o.N[i * 3 + k] * 127);
    put('position', Float32Array, o.P, 3); yield; put('normal', Int8Array, N8, 4, true); yield; put('uv', Float32Array, o.U, 2); yield;
    put('color', Uint16Array, o.C.map(v => Math.round(Math.min(1, v) * 65535)), 3, true); yield; put('aG', Int16Array, o.G.map(v => Math.round(Math.max(-9, Math.min(9, v)) * 1000)), 4); yield;
    geo.setIndex(new THREE.BufferAttribute(nv < 65536 ? new Uint16Array(o.I) : new Uint32Array(o.I), 1)); yield; geo.computeBoundingSphere();
    return { geo, boxes, solids, stats: { tris: o.I.length / 3, verts: o.P.length / 3, strings, gates, paved: +(L.reduce((a, b) => a + b, 0) / n + Rr.reduce((a, b) => a + b, 0) / n).toFixed(1) } };
  }

  const unlist = () => { const ex = G()?.streamer?.collider?.extra; if (ex) for (const c of listed) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); } listed = []; };
  function show(on) {
    if (on === shown || on && !built) return;
    shown = on; unlist();
    if (!on) { mesh.removeFromParent(); pool.clear('sharosu'); return; }
    if (!mesh) {
      const cv = document.createElement('canvas');
      if (drawAtlas(cv)) { tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; uAtlas.value = tex; }
      mesh = new THREE.Mesh(built.geo, material()); mesh.name = 'sharosu-gil'; mesh.receiveShadow = true;
    } else mesh.geometry = built.geo;
    scene.add(mesh);
    const m = new Float32Array(built.boxes.length * 16), c = new Float32Array(built.boxes.length * 3);
    built.boxes.forEach(([x, y, z, yaw, w, h, d, col], i) => { M4.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, yaw), S3.set(w, h, d)).toArray(m, i * 16); c.set(col, i * 3); });
    if (built.boxes.length) pool.set('sharosu', m, c, built.boxes.length);
    G().streamer.collider.extra.push(...listed = built.solids.slice());
  }
  function release() { job = null; show(false); if (built) { built.geo.dispose(); built = null; } }
  function pump() {
    if (dead || !job) return;
    const t0 = performance.now(); let r;
    do r = job.next(); while (!r.done && performance.now() - t0 < 4);
    maxMs = Math.max(maxMs, performance.now() - t0);
    if (!r.done) { nextTurn(pump); return; }
    job = null; built = r.value || null;
    if (built) scene.userData.sharosu = { ...built.stats, maxMs }; else wait = performance.now() + 1500;
  }
  const tick = setInterval(() => {
    const g = G(), p = g?.st?.pos, sr = g?.streamer;
    if (dead || !p || !sr?.collider?.roadAt || !sr.roadsOfChunk || !g.heightAt) return;
    if (Math.hypot(p.x - MID[0], p.z - MID[1]) > REACH) { show(false); if ((built || job) && ++away > 45) release(); return; }
    away = 0;
    if (!built && !job && performance.now() > wait) { job = build(); nextTurn(pump); }
    show(!!built);
    if (sr.mats?.road?.emissive) uFill.value.copy(sr.mats.road.emissive);
    lamp ||= scene.getObjectByName?.('streetlight-pools') || null; uGlow.value = lamp?.material?.uniforms?.uGlow?.value || 0;
  }, 1000);
  return { get mesh() { return mesh; }, dispose() { dead = true; clearInterval(tick); release(); mesh?.material.dispose(); tex?.dispose(); pool.clear('sharosu'); pool.release(); } };
}
