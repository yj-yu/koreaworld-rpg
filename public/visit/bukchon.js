// Bukchon Hanok Village: the lanes of Gahoe-dong 31 dressed from wall to wall, what stands along the walls, and what a guest does here.
//   Seen in photographs of Bukchon-ro 11-gil (Wikimedia Commons, looked at, never stored): the middle of the lane is dark asphalt between two
//   bands of pale granite slabs, a kerb stone and a stone strip run on to the walls, and a band of granite blocks crosses the lane now and
//   then. Iron covers and gratings, number plates, pots at the walls, boards that ask for quiet and give the hours.
//   Facts: visiting hours 10:00 to 17:00 on Bukchon-ro 11-gil (news.seoul.go.kr/culture/archives/526017), boards about the hours all
//   along the lanes, wardens in yellow vests who put a finger to their lips (m.seoul.co.kr 2024-12-04).
//   Estimates: size and colour of the stones, how far apart the bands are, the gentle slope (the terrain data is flatter than the real hill), every board, pot, plate number and lamp, the words on the boards, the spot of the foot marks
//   and of the workshop, the pull and price of the knot lesson. People live here: nobody is named, no door leads inside.
//   Drawing: one mesh (paving, things at the walls, foot marks), no shadow pass, hidden beyond SHOW metres of the nearest part.
import { defer, pause } from './pause.js';
import { visitor } from '../lib/visitor.js';
import { lin, newPart, shaper, smooth, solid, vert } from '../props-ext/red-road.js';
import { rows } from '../props-ext/sharosu-gil.js';
import { speak, bubble } from '../street/encounters.js';
import * as R from './bukchon-core.js';

const SHOW = 240, STEP = 1.2, COLS = 6, LIM = 4.6, LIFT = .014, NOL = [0, 0, 0, 0], { sin, cos, PI, hypot, max, min, abs } = Math;
export const SHOP = { x: 705.4, z: -1827.5, bench: [706.75, -1824.6], yaw: PI / 2 };          // a gate on the east side of Bukchon-ro (estimate)

// ---- picture sheet 1024 x 512
const CELL = { hours: [0, 0, 192, 256], quiet: [192, 0, 192, 256], lane: [384, 0, 320, 128], shop: [384, 128, 320, 128], shush: [704, 0, 128, 160], knock: [832, 0, 192, 96] };
const PLATE = i => [(i % 8) * 128, 256 + (i >> 3) * 64, 128, 64], MARK = i => [i * 128, 384, 128, 128];
function drawSheet(cv, plates) {
  cv.width = 1024; cv.height = 512; const g = cv.getContext('2d'); if (!g) return false;
  const box = (c, col, r = 10) => { g.fillStyle = col; g.fillRect(c[0], c[1], c[2], c[3]); if (r) { g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; g.strokeRect(c[0] + r / 2, c[1] + r / 2, c[2] - r, c[3] - r); } };
  const t = (s, x, y, px, col, w = 700, wide = 999, al = 'center', fam = 'sans-serif') => { g.font = `${w} ${px}px ${fam}`; g.textAlign = al; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, x, y, wide); };
  const lips = (x, y, r, col) => { g.strokeStyle = g.fillStyle = col; g.lineWidth = r * .12; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.beginPath(); g.ellipse(x, y + r * .42, r * .3, r * .1, 0, 0, 7); g.fill(); g.beginPath(); g.roundRect ? g.roundRect(x - r * .11, y - r * .12, r * .22, r * 1.25, r * .11) : g.rect(x - r * .11, y - r * .12, r * .22, r * 1.25); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * r * .36, y - r * .3, r * .09, 0, 7); g.fill(); } };
  let c = CELL.hours; box(c, '#7a1f23'); t('방문 시간', c[0] + 96, 34, 30, '#fff', 800, 170); t('제한구역', c[0] + 96, 68, 30, '#fff', 800, 170); g.fillStyle = '#fff'; g.fillRect(c[0] + 14, 92, 164, 74); t('10:00 ~ 17:00', c[0] + 96, 118, 25, '#7a1f23', 800, 154); t('방문할 수 있는 시간', c[0] + 96, 148, 16, '#333', 600, 154); t('Visiting hours', c[0] + 96, 188, 18, '#fff', 600, 160); t('주민이 사는 마을입니다', c[0] + 96, 214, 15, '#fff', 500, 166); t('Residential area', c[0] + 96, 236, 14, '#f0d9d9', 500, 160);
  c = CELL.quiet; box(c, '#f4f1e8', 0); lips(c[0] + 96, 74, 50, '#2f5b46'); t('조용히', c[0] + 96, 166, 42, '#2f5b46', 800, 170); t('Quiet, please', c[0] + 96, 202, 21, '#333', 600, 170); t('여기는 주민이 사는 집입니다', c[0] + 96, 232, 14, '#555', 500, 176);
  c = CELL.lane; box(c, '#5a3a22', 0); g.strokeStyle = '#3c2413'; g.lineWidth = 2; for (let i = 1; i < 7; i++) { g.beginPath(); g.moveTo(c[0], c[1] + i * 18 + 3 * sin(i * 5)); g.lineTo(c[0] + c[2], c[1] + i * 18 + 3 * sin(i * 9)); g.stroke(); } t('북촌한옥마을', c[0] + 160, 50, 50, '#f3ead2', 700, 290, 'center', 'serif'); t('가회동 31번지', c[0] + 160, 98, 26, '#e2d2ac', 600, 280, 'center', 'serif');
  c = CELL.shop; box(c, '#3f2a19', 0); t('매듭 공방', c[0] + 160, c[1] + 54, 58, '#f1e4c4', 700, 290, 'center', 'serif'); t('문을 두드려 주세요', c[0] + 160, c[1] + 104, 22, '#d9c79c', 500, 280, 'center', 'serif');
  c = CELL.shush; box(c, '#2f5b46', 0); lips(c[0] + 64, 62, 40, '#fff'); t('쉿', c[0] + 64, 130, 34, '#fff', 800);
  c = CELL.knock; box(c, '#efe6cf', 0); t('체험 10:00 ~ 17:00', c[0] + 96, 34, 22, '#43301d', 700, 180); t('매듭 끈 10,000원', c[0] + 96, 66, 20, '#43301d', 500, 180);
  plates.forEach((p, i) => { if (i > 15) return; const [x, y] = PLATE(i); g.fillStyle = '#1d4c9b'; g.fillRect(x, y, 128, 64); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(x + 4, y + 4, 120, 56); t(p.name, x + 64, y + 18, 15, '#fff', 600, 112); t(String(p.no), x + 64, y + 42, 30, '#fff', 800, 100); });
  for (let i = 0; i < 8; i++) { const [x, y] = MARK(i); g.fillStyle = '#8d7440'; g.beginPath(); g.arc(x + 64, y + 64, 63, 0, 7); g.fill(); g.strokeStyle = '#e0c98c'; g.lineWidth = 4; g.beginPath(); g.arc(x + 64, y + 64, 56, 0, 7); g.stroke();
    g.fillStyle = '#efe0b4'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(x + 64 + s * 16, y + 60, 9, 15, s * .12, 0, 7); g.fill(); g.beginPath(); g.ellipse(x + 64 + s * 15, y + 84, 7, 8, 0, 0, 7); g.fill(); } t(`북촌 ${i + 1}경`, x + 64, y + 28, 22, '#fff6d8', 800, 92); t('PHOTO', x + 64, y + 106, 13, '#fff6d8', 700, 80); }
  return true;
}
const uvOf = ([x, y, w, h]) => [[x, y + h], [x + w, y + h], [x + w, y], [x, y]].map(([u, v]) => [u / 1024, 1 - v / 512]);

// ---- colours and shapes at the walls. kind of a part: 0 stone, 1 plain, 2 picture, 3 lamp paper, 4 leaves
const JAR = lin(0x4a2c1c), JAR2 = lin(0x5d3a25), CLAY = lin(0x9a5638), GRAN = lin(0x9b9a94), WOOD = lin(0x6b4a2e), DARKW = lin(0x3b2616), EARTH = lin(0x3a2c22), STEEL = lin(0x9ea2a5), LEAF = lin(0x33472a), PINE = lin(0x2b4630), KALE = [lin(0x8a4a86), lin(0xd9d3c0), lin(0x6f8f66)], TWIG = lin(0x5a4634), STRAW = lin(0xb79a5e), PAPER = lin(0xf2dfb4), WHITE = [1, 1, 1];
const hash = (a, b) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
function ball(T, x, y, z, rx, ry, col, seed, kind = 4, nu = 7) {          // a clipped shrub or a lid: two rings and two caps, a little uneven
  const at = (j, i) => { const t = [0, .85, 1.75, 2.6][j], a = (i % nu) / nu * 2 * PI + j * .4, q = j ? 1 + .16 * (hash(seed + j, i % nu) - .5) : 1; return [x + sin(t) * sin(a) * rx * q, y + cos(t) * ry * q, z + sin(t) * cos(a) * rx * q]; };
  for (let j = 0; j < 3; j++) for (let i = 0; i < nu; i++) { const c = [at(j + 1, i), at(j + 1, i + 1), at(j, i + 1), at(j, i)], m = c.reduce((s, p) => s.map((v, k) => v + p[k] / 4), [0, 0, 0]), n = [(m[0] - x) / rx, (m[1] - y) / ry, (m[2] - z) / rx], l = hypot(...n) || 1; T.quad(c, n.map(v => v / l), col, kind); }
}
const pot = (T, x, z, r, h, col) => { T.cyl(x, 0, z, r * .72, r, h, 8, col, false); T.cyl(x, h - .035, z, r * 1.08, r * 1.08, .035, 8, col, false); T.cyl(x, h - .05, z, r * .95, r * .95, .02, 8, EARTH); };
function plant(T, x, y, z, seed, size = 1) {
  const u = hash(seed, 3);
  if (u < .4) ball(T, x, y + .17 * size, z, .19 * size, .2 * size, LEAF, seed);          // box or spindle
  else if (u < .65) { T.cyl(x, y, z, .016, .012, .3 * size, 5, TWIG, false); for (let i = 0; i < 3; i++) ball(T, x + (i - 1) * .1 * size, y + (.3 + .13 * (i & 1)) * size, z + .04 * sin(seed + i), .13 * size, .06 * size, PINE, seed + i, 4, 6); }          // a small trained pine
  else for (let i = 0; i < 4; i++) { const a = i * 1.7 + seed, e = [x + sin(a) * .15, y + .42 + .1 * hash(seed, i), z + cos(a) * .1]; for (const s of [1, -1]) T.quad([[x - .008 * s, y, z], [x + .008 * s, y, z], [e[0] + .003 * s, e[1], e[2]], [e[0] - .003 * s, e[1], e[2]]], [0, 0, s], TWIG); }          // bare twigs, the roots under straw
  if (u >= .65) T.cyl(x, y - .01, z, .1 * size, .07 * size, .05, 7, STRAW);
}
function kale(T, x, y, z, seed) { const c = KALE[seed % 2]; T.cyl(x, y - .02, z, .05, .13, .07, 7, KALE[2], false, 0); T.cyl(x, y, z, .04, .1, .08, 7, c, false, 0); T.cyl(x, y + .055, z, .055, .02, .035, 6, c); }

const HEAD_V = 'attribute vec4 aG;varying vec4 vG;varying vec2 vS;varying vec3 vSW;\n';
const HEAD_F = `varying vec4 vG;varying vec2 vS;varying vec3 vSW;uniform sampler2D uAtlas;uniform vec3 uFill;uniform float uGlow;
float sH(vec2 p){p=mod(p,997.);vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float sN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sH(i),sH(i+vec2(1.,0.)),f.x),mix(sH(i+vec2(0.,1.)),sH(i+1.),f.x),f.y);}
vec3 stone(out float iron){
  // vG: y, z metres from the middle to the road's edge, left and right. w: 0 middle, 1 that edge, 1.3 foot of the kerb, 2 the wall
  float s=vS.x,d=vS.y,t=vG.w,fw=max(length(fwidth(vS)),.0004),near=1.-smoothstep(.02,.09,fw),aa=clamp(fw*.7,.002,.1);
  float in_=(d<0.?vG.y:vG.z)-abs(d),big=sN(vS*.13),mid=sN(vS*vec2(.9,1.1)+7.),fine=sN(vS*5.),grit=sN(vS*70.);
  float bandS=mod(s+3.,17.),cross=step(bandS,1.76),slab=step(in_,.70),out_=step(1.,t),kerb=out_*step(t,1.3);
  vec2 id;float gap,shoulder=.5;vec3 c;
  // dark asphalt in the middle: chips, old damp, a seam along the slabs
  vec3 tar=vec3(.074,.075,.079)*(.80+.30*big+.16*mid);tar*=1.+(.55*(grit-.5)+.35*(sH(floor(vS*140.))-.5))*near+.14*(fine-.5);
  tar*=1.-.35*(1.-smoothstep(.70,.76+aa,in_));
  if(kerb>.5){float g=s/.95;id=vec2(floor(g)+900.,step(0.,d)+2.);gap=min(min(fract(g),1.-fract(g))*.95,(t-1.)*1.07);gap=min(gap,(1.3-t)*1.07);}
  else if(out_>.5){float r=s/.30,row=floor(r),jx=fract(r),len=.42,b=d/len+.5*mod(row,2.),jy=fract(b);id=vec2(row,floor(b)+400.);gap=min(min(jx,1.-jx)*.30,min(jy,1.-jy)*len);}
  else if(slab>.5){float g=s/.31;id=vec2(floor(g)+300.,step(0.,d)+7.);gap=min(min(fract(g),1.-fract(g))*.31,.70-in_);}
  else{float r=bandS/.22,row=floor(r),jx=fract(r),len=.36,b=d/len+.5*mod(row,2.),jy=fract(b);id=vec2(row+floor((s+3.)/17.)*13.,floor(b)+600.);gap=min(min(jx,1.-jx)*.22,min(jy,1.-jy)*len);}
  float tone=sH(id),warm=sH(id+31.),k=mix(.4,1.,near);
  c=mix(vec3(.265,.264,.258),vec3(.365,.360,.345),mix(.5,tone,k));c=mix(c,vec3(.350,.312,.262),step(.86,warm)*.5*k);c=mix(c,vec3(.200,.202,.206),step(warm,.10)*.6*k);
  c*=(.84+.18*big+.14*mid)*(1.-.20*kerb-.10*out_);c*=1.+.24*(grit-.5)*near+.12*(fine-.5);
  float joint=1.-smoothstep(.004,.009+fw*.7,gap);c=mix(c,vec3(.085,.082,.076),joint*mix(.18,.70,near));
  if(out_+slab+cross<.5)c=tar;
  // iron: a grating in the slabs every 17 m, a drain beside the cross band every 34 m, a round cover now and then
  iron=0.;float q=mod(s+4.,17.)-8.5,side=step(0.,d);
  if(in_>.06&&in_<.46&&abs(q)<.32&&side==mod(floor((s+4.)/17.),2.)){iron=1.;c=vec3(.10,.103,.108)*(.35+.9*smoothstep(.25,.45,abs(fract(s*22.)-.5)));}
  float u=mod(s+1.,34.)-.15;if(abs(u)<.14&&out_<.5){iron=1.;float e=smoothstep(.14,.125,abs(u));c=mix(vec3(.24),vec3(.115,.118,.12)*mix(.65,.3+1.1*smoothstep(.2,.4,abs(fract(d*28.)-.5)),near),e);}
  vec2 m=vec2(mod(s,23.)-11.5,d-(mod(floor(s/23.),2.)*1.1-.55));float mr=length(m);if(mr<.36&&in_>.75&&cross<.5){iron=1.;c=vec3(.105,.100,.095)*(.75+.5*step(.5,fract(mr*13.))*near+.3*step(.5,fract(atan(m.y,m.x)*1.9))*near);if(mr>.32)c=vec3(.20);}
  c*=1.-.45*smoothstep(1.45,2.,t+.25*(fine-.5))*(.6+.4*mid);          // damp and moss at the foot of the wall
  return c*.93;
}
`;

/** All parts of the mesh as arrays. job: gives time back. at: height of the drawn ground */
function* assemble(K, polys, top, blocked) {
  const o = newPart(), solids = [], gates = [], plates = [], lanes = []; let from = 0;
  for (const lane of R.LANES) {
    const L = rows(lane.pts, STEP), { walls, items } = yield* R.dressing(L, polys, { from, no: lane.no }); yield;
    // ---- paving: wall, foot of the kerb, edge of the drawn road, middle, and the same again. The road lies about 10 cm above the ground
    //      beside it: one kerb stone goes down (or up) that step, so the paving follows what the feet stand on
    const E = walls.map(w => smooth(w.map((d, i) => { return blocked(L[i][0], L[i][1]) ? 0 : max(0, min(LIM, d + .03)); }), 1)); yield;
    const n = L.length, w = COLS + 1, P = new Float32Array(n * w * 2), id = new Int32Array(n * w), kerb = [1.9, 1.9];
    for (let i = 0; i < n; i++) {
      const [x, z, ux, uz, s] = L[i], e = [E[0][i], E[1][i]], ds = [-e[0], 0, 0, 0, 0, 0, e[1]];
      for (const q of [0, 1]) {
        const sd = q ? 1 : -1, y = d => top(x - uz * d * sd, z + ux * d * sd); let y0 = y(.9);
        for (let d = 1.05; d < e[q]; d += .15) { const y1 = y(d); if (abs(y1 - y0) > .05) { let a = d - .15, b = d; for (let j = 0; j < 4; j++) { const m = (a + b) / 2; if (abs(y(m) - y0) > .05) b = m; else a = m; } kerb[q] = y1 > y0 ? a - .3 : a; break; } y0 = y1; }
        const k = min(kerb[q], max(0, e[q] - .2)); ds[q ? 4 : 2] = sd * k; ds[q ? 5 : 1] = sd * min(e[q], k + .32);
      }
      const kl = -ds[2], kr = ds[4];
      ds.forEach((d, k) => { const j = i * w + k, px = x - uz * d, pz = z + ux * d; P[j * 2] = px; P[j * 2 + 1] = pz; id[j] = vert(o, px, top(px, pz) + LIFT, pz, 0, 1, 0, WHITE, s + from, d, [0, kl, kr, [2, 1.3, 1, 0, 1, 1.3, 2][k]], NOL); });
      if (!(i % 3)) yield;
    }
    const up = new Float32Array(n * w);
    for (let i = 0; i + 1 < n; i++) {
      for (let k = 0; k < COLS; k++) {
        const q = [i * w + k, i * w + k + 1, (i + 1) * w + k, (i + 1) * w + k + 1], Y = q.map(j => o.P[id[j] * 3 + 1]);
        for (const [u, v] of [[.5, 0], [.5, .5], [0, .5], [.25, .5], [.75, .5]]) {
          const f = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v], at = c => q.reduce((m, j, e) => m + P[j * 2 + c] * f[e], 0), low = top(at(0), at(1)) + .018 - q.reduce((m, _, e) => m + Y[e] * f[e], 0);
          if (low > 0) q.forEach((j, e) => { if (f[e]) up[j] = max(up[j], min(.12, low)); });
        }
      }
      if (!(i % 3)) yield;
    }
    for (let j = 0; j < n * w; j++) o.P[id[j] * 3 + 1] += up[j];
    for (let i = 0; i + 1 < n; i++) if (E[0][i] + E[1][i] > 1 && E[0][i + 1] + E[1][i + 1] > 1) for (let k = 0; k < COLS; k++) { const a = id[i * w + k], b = id[i * w + k + 1], c = id[(i + 1) * w + k], d = id[(i + 1) * w + k + 1]; o.I.push(a, b, d, a, d, c); }
    lanes.push({ L, E }); yield;
    // ---- things at the walls
    for (const m of items) {
      const y = top(m.x, m.z), T = shaper(o, m.x, y + LIFT, m.z, m.yaw), h = k => hash(m.seed, k), sit = (w2, d2, t) => solids.push(solid([[-w2, -d2], [w2, -d2], [w2, d2], [-w2, d2]].map(([u, v]) => T.W(u, v)), y + t));
      if (m.kind === 'gate') { gates.push({ x: m.x, z: m.z, y, yaw: m.yaw }); continue; }
      if (m.kind === 'plate') { const i = plates.length; if (i > 15) continue; plates.push({ name: lane.name, no: m.seed }); T.box(0, 1.62, .012, .30, .16, .02, STEEL); T.quad([[-.145, 1.627, .024], [.145, 1.627, .024], [.145, 1.773, .024], [-.145, 1.773, .024]], [0, 0, 1], WHITE, 2, uvOf(PLATE(i))); if (i % 3 === 0) { T.quad([[-.14, 1.12, .02], [.14, 1.12, .02], [.14, 1.47, .02], [-.14, 1.47, .02]], [0, 0, 1], WHITE, 2, uvOf(CELL.shush)); } }
      else if (m.kind === 'lamp') { T.box(0, 2.12, .1, .03, .03, .2, DARKW); T.box(0, 1.84, .2, .15, .24, .15, PAPER, 3); T.box(0, 2.08, .2, .19, .03, .19, DARKW); T.box(0, 1.815, .2, .17, .025, .17, DARKW); }
      else if (m.kind === 'planter') { const w2 = .38 + .12 * h(1); T.box(0, 0, 0, w2 * 2, .3, .3, GRAN); T.box(0, .3, 0, w2 * 2 - .1, .006, .2, EARTH); for (let i = 0; i < 3; i++) ball(T, (i - 1) * w2 * .58, .42, 0, .17, .15, LEAF, m.seed + i, 4, 6); sit(w2, .15, .45); }
      else if (m.kind === 'pots') { for (let i = 0; i < 2 + (h(2) > .5); i++) { const r = .12 + .05 * h(i + 4), x = (i - 1) * .42, z = -.03 + .06 * h(i + 7), t = .2 + .12 * h(i + 9); pot(T, x, z, r, t, i & 1 ? CLAY : JAR2); plant(T, x, t, z, m.seed + i * 5); } sit(.56, .15, .4); }
      else if (m.kind === 'jars') { for (let i = 0; i < 2; i++) { const r = .19 - .04 * i, x = i * .42 - .2; T.cyl(x, 0, 0, r * .62, r, .22, 9, JAR, false); T.cyl(x, .22, 0, r, r * .68, .2 - .04 * i, 9, JAR, false); T.cyl(x, .42 - .04 * i, 0, r * .8, r * .72, .035, 9, JAR2); } sit(.42, .18, .45); }
      else { T.box(0, 0, 0, .9, .2, .26, WOOD); T.box(0, .2, 0, .82, .005, .19, EARTH); for (let i = 0; i < 4; i++) kale(T, (i - 1.5) * .21, .24, .02 * sin(i * 4), m.seed + i); sit(.45, .13, .3); }
    }
    yield; from += L.at(-1)[4] + 10;
  }
  // ---- boards: at the mouths of the lanes, on posts close to the wall, looking at whoever comes in
  const post = (li, i, k, cells) => {
    const { L, E } = lanes[li], [x, z, ux, uz] = L[i], sd = k ? 1 : -1, d = E[k][i] - .42; if (d < 1.6) return; const px = x - uz * d * sd, pz = z + ux * d * sd, y = top(px, pz), out = i < L.length / 2 ? -1 : 1, T = shaper(o, px, y, pz, Math.atan2(ux * out, uz * out));
    T.cyl(0, 0, 0, .025, .025, 2.05, 7, STEEL); cells.forEach((c, j) => { const w = .42, h = w * CELL[c][3] / CELL[c][2], yy = 2.0 - h - j * (h + .05); T.box(0, yy, 0, w + .02, h + .02, .022, STEEL); for (const s of [1, -1]) T.quad([[-w / 2 * s, yy + .01, s * .035], [w / 2 * s, yy + .01, s * .035], [w / 2 * s, yy + .01 + h, s * .035], [-w / 2 * s, yy + .01 + h, s * .035]], [0, 0, s], WHITE, 2, uvOf(CELL[c])); });
    solids.push(solid([[-.05, -.05], [.05, -.05], [.05, .05], [-.05, .05]].map(([u, v]) => T.W(u, v)), y + 2));
  };
  post(0, 8, 0, ['hours', 'quiet']); post(0, lanes[0].L.length - 8, 1, ['quiet']); post(1, 12, 1, ['hours']); post(1, 60, 1, ['quiet']); post(2, 14, 0, ['hours', 'quiet']); post(2, lanes[2].L.length - 6, 0, ['hours']); yield;
  { // the wooden name board at the foot of the slope
    const { L, E } = lanes[0], i = 11, [x, z, ux, uz] = L[i], d = E[1][i] - .35, px = x - uz * d, pz = z + ux * d, y = top(px, pz), T = shaper(o, px, y, pz, Math.atan2(-ux, -uz));
    for (const s of [-1, 1]) T.box(s * .5, 0, 0, .07, 1.5, .07, DARKW); T.box(0, .95, 0, 1.06, .44, .04, WOOD); T.box(0, 1.5, 0, 1.3, .05, .24, lin(0x2c3036));
    for (const s of [1, -1]) T.quad([[-.5 * s, .97, s * .024], [.5 * s, .97, s * .024], [.5 * s, 1.37, s * .024], [-.5 * s, 1.37, s * .024]], [0, 0, s], WHITE, 2, uvOf(CELL.lane));
    solids.push(solid([[-.55, -.06], [.55, -.06], [.55, .06], [-.55, .06]].map(([u, v]) => T.W(u, v)), y + 1.5));
  }
  // ---- foot marks of the eight views: thin brass discs, the writing reads for whoever stands and looks the right way
  for (const v of R.VIEWS) {
    const a = v.h * PI / 180, r = .34, Y = [0, 1, 2, 3].map(q => top(v.x + r * [1, 0, -1, 0][q], v.z + r * [0, 1, 0, -1][q])), y = max(...Y, top(v.x, v.z)) + .026, T = shaper(o, v.x, y, v.z, PI - a), [cx, cy] = MARK(v.n - 1), N = 16, c = i => [sin(i / N * 2 * PI) * r, 0, cos(i / N * 2 * PI) * r], uv = p => [(cx + 64 + (p[0] / r) * -63) / 1024, 1 - (cy + 64 + (p[2] / r) * -63) / 512];
    v.y = y; for (let i = 0; i < N; i += 2) { const p = [c(i), c(i + 1), c(i + 2), [0, 0, 0]]; T.quad(p, [0, 1, 0], WHITE, 2, p.map(uv)); }
  }
  yield;
  { // ---- the workshop: name board over the gate, price slip, low bench with a tray and spools
    const y = top(SHOP.x + 1, SHOP.z), T = shaper(o, SHOP.x + .55, y, SHOP.z, SHOP.yaw); const f = (c, x, yy, z, w) => { const h = w * CELL[c][3] / CELL[c][2]; T.box(x, yy, z - .02, w + .04, h + .04, .03, DARKW); T.quad([[x - w / 2, yy + .02, z], [x + w / 2, yy + .02, z], [x + w / 2, yy + .02 + h, z], [x - w / 2, yy + .02 + h, z]], [0, 0, 1], WHITE, 2, uvOf(CELL[c])); };
    f('shop', -1.75, 1.72, 0, .95); f('knock', -1.75, 1.36, 0, .42);
    const [bx, bz] = SHOP.bench, by = top(bx, bz), B = shaper(o, bx, by, bz, SHOP.yaw); B.box(0, .38, 0, 1.2, .05, .62, WOOD); for (const u of [-.52, .52]) for (const v of [-.25, .25]) B.box(u, 0, v, .08, .38, .08, DARKW); B.box(0, .43, .02, .62, .012, .46, lin(0xe7dcc2));
    R.CORDS.forEach(([, c], i) => { B.cyl(-.52 + .11 * (i % 2), .43, -.2 + i * .1, .035, .035, .09, 7, lin(c)); B.cyl(-.52 + .11 * (i % 2), .52, -.2 + i * .1, .042, .042, .008, 7, WOOD); });
    solids.push(solid([[-.6, -.31], [.6, -.31], [.6, .31], [-.6, .31]].map(([u, v]) => B.W(u, v)), by + .44)); SHOP.y = y; SHOP.top = by + .445;
  }
  return { o, solids, gates, plates, lanes };
}

const CSS = '.bk-vf{position:fixed;left:50%;top:50%;z-index:3;height:78vh;max-width:94vw;aspect-ratio:4/3;transform:translate(-50%,-50%);border:2px solid rgba(255,255,255,.85);border-radius:6px;box-shadow:0 0 0 100vmax rgba(0,0,0,.3);pointer-events:none}.bk-vf.ok{border-color:#ffd97a}.bk-vf b{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);padding:5px 12px;border-radius:14px;background:rgba(20,24,30,.72);color:#fff;font:600 14px/1.4 system-ui,sans-serif;white-space:nowrap}.bk-pic{position:fixed;left:50%;top:46%;z-index:6;max-width:min(300px,60vw);max-height:52vh;border:9px solid #fff;border-bottom-width:30px;border-radius:3px;box-shadow:0 8px 28px rgba(0,0,0,.45);pointer-events:none;transform:translate(-50%,-50%) rotate(-2deg)}.bk-fl{position:fixed;inset:0;z-index:5;background:#fff;pointer-events:none;animation:bk-fl .3s forwards}@keyframes bk-fl{to{opacity:0}}@media(prefers-reduced-motion:reduce){.bk-fl{background:rgba(255,255,255,.35)}}';

export function create(K) {
  const { THREE } = K, D = document, uFill = { value: new THREE.Color(0) }, uGlow = { value: 0 }, uAtlas = { value: null }, cue = (n, g = .4, x, z, o) => globalThis.__koopSfx?.cue?.(n, g, x, z, o), P = () => K.G().st.pos;
  let dead = false, mesh = null, B = null, listed = [], tex = null, job = null, tick = 0, shown = false, lamp = null, tries = 0, wait = 0;

  // ---- building, a few milliseconds at a time
  function solids() {          // outlines of houses and gates near the lanes, landmarks and ordinary buildings
    const c = K.G().streamer.collider, out = [], add = b => { if (!(b.x1 > 380 && b.x0 < 560 && b.z1 > -1910 && b.z0 < -1740 && b.pts?.length >= 6) || b.visit) return; const h = b.top - K.G().heightAt((b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2); if (h > 1.75) out.push({ pts: b.pts, x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, h }); };          // walls are 1.9 m, a parked car is no wall
    for (const b of c.extra) add(b); for (const t of ['0,-4', '1,-4']) for (const b of c.byChunk?.get(t) || []) add(b); return out;
  }
  function start() {
    const g = K.G(), st = g.streamer, coll = st?.collider; if (!coll?.roadAt || !st.isChunkLoaded?.(0, -4) || !st.isChunkLoaded?.(1, -4) || !coll.hasRoad?.(0, -4) || !coll.hasRoad?.(1, -4)) return false;
    for (const l of R.LANES) for (const [x, z] of l.pts) if (coll.warmAt?.(x, z, 1) === false) return false;
    for (const v of R.VIEWS) coll.warmAt?.(v.x, v.z, 1);
    const polys = solids(); if (polys.filter(R.isGate).length < 6 && tries++ < 20) return false;          // the houses have not arrived yet
    const top = (x, z) => { const h = g.heightAt(x, z), t = coll.roadAt(x, z, h + .6); return max(h, t > h - .2 ? t : h); };
    job = assemble(K, polys, top, (x, z) => polys.some(p => p.h > 3.4 && (p.x1 - p.x0) * (p.z1 - p.z0) > 30 && x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1 && R.inside(x, z, p.pts))); pump(); return true;
  }
  function pump() {
    if (dead || !job) return; const t = performance.now(); let r; try { do r = job.next(); while (!r.done && performance.now() - t < 4); } catch (e) { job = null; console.warn('[bukchon]', e); return; }
    if (!r.done) { defer(K.signal, 14, active => active && pump()); return; } job = null; B = r.value; make();
  }
  function make() {
    const { o } = B, nv = o.P.length / 3, geo = new THREE.BufferGeometry(), c = [480, 60, -1820], put = (k, A, a, n, norm) => geo.setAttribute(k, new THREE.BufferAttribute(new A(a), n, norm));
    put('position', Float32Array, o.P.map((v, i) => v - c[i % 3]), 3); put('normal', Int8Array, o.N.map(v => Math.round(v * 127)), 3, true); put('uv', Float32Array, o.U, 2); put('color', Uint16Array, o.C.map(v => Math.round(min(1, v) * 65535)), 3, true); put('aG', Int16Array, o.G.map(v => Math.round(max(-9, min(9, v)) * 1000)), 4);
    geo.setIndex(new THREE.BufferAttribute(nv < 65536 ? new Uint16Array(o.I) : new Uint32Array(o.I), 1)); geo.computeBoundingSphere();
    const cv = D.createElement('canvas'); if (drawSheet(cv, B.plates)) { tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; uAtlas.value = tex; }
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .86, metalness: 0, envMapIntensity: .3, polygonOffset: true, polygonOffsetFactor: -2.2, polygonOffsetUnits: -6 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uFill, uGlow, uAtlas }); s.vertexShader = HEAD_V + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=aG*.001;vS=uv;vSW=position;');
      s.fragmentShader = HEAD_F + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
float sK=floor(vG.x+.5),sI=0.;
if(sK<.5)diffuseColor.rgb=stone(sI);
else if(sK>1.5&&sK<2.5){vec4 p=texture2D(uAtlas,vS);if(p.a<.5)discard;diffuseColor.rgb=p.rgb;}
else if(sK>3.5)diffuseColor.rgb*=.45+1.1*sN(vSW.xz*38.+vSW.y*41.);
else diffuseColor.rgb*=.86+.24*sN(vSW.xz*9.+vSW.y*11.);`).replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if(sK<.5){float side=exp(-(vS.y+vG.y)*.6)+exp(-(vG.z-vS.y)*.6);totalEmissiveRadiance+=uFill*min(diffuseColor.rgb/.17,vec3(1.3))+uGlow*diffuseColor.rgb*(vec3(.13,.10,.07)+vec3(.75,.52,.29)*side*smoothstep(.45,.8,sN(vS*vec2(.12,.1)+3.)));}
else if(sK>2.5&&sK<3.5)totalEmissiveRadiance+=vec3(1.,.72,.38)*uGlow*1.5;
else totalEmissiveRadiance+=diffuseColor.rgb*uGlow*(sK>1.5&&sK<2.5?.22:.06);`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(sI>.5)roughnessFactor=.55;else if(sK<.5)roughnessFactor=.80+.14*sN(vS*3.);');
    }; m.customProgramCacheKey = () => 'bukchon-2';
    mesh = new THREE.Mesh(geo, m); mesh.position.set(...c); mesh.name = 'bukchon-lanes'; mesh.receiveShadow = true; mesh.visible = false; K.show(mesh); K.scene.userData.bukchon = { tris: o.I.length / 3, verts: nv, gates: B.gates.length, solids: B.solids.length };
    B.solids.forEach(s => { s.visit = 1; }); K.G().streamer.collider.addExtra(listed = B.solids); B.o = null; shut();
  }
  function reach() { const p = P(); let d = 1e9; for (const [x, z] of [[490, -1820], [515, -1840], [470, -1880], [SHOP.x, SHOP.z]]) d = min(d, hypot(p.x - x, p.z - z)); for (const v of R.VIEWS) d = min(d, hypot(p.x - v.x, p.z - v.z)); return d; }
  function slow() {          // once a second
    const g = K.G(); if (!mesh) { if (!job && performance.now() > wait && !start()) wait = performance.now() + 1500; return; }
    const on = reach() < SHOW; if (on !== shown) { shown = on; mesh.visible = on; }
    const e = g.streamer?.mats?.road?.emissive; if (e) uFill.value.copy(e); lamp ||= K.scene.getObjectByName('streetlight-pools') || null; uGlow.value = lamp?.material?.uniforms?.uGlow?.value || 0;
  }

  // ---- the eight views
  const spots = R.VIEWS.map(v => ({ v })), css = () => { if (!D.getElementById('bk-css')) { const s = D.createElement('style'); s.id = 'bk-css'; s.textContent = CSS; D.head.append(s); } };
  let cam = null;          // { v, el, fp, busy }
  const SAY = { left: '조금 더 왼쪽이에요', right: '조금 더 오른쪽이에요', up: '조금 더 위를 보세요', down: '조금 더 아래를 보세요', ok: '좋아요, 지금 찍으세요' };
  async function stand(v) {
    if (cam) return; const g = K.G(); css(); cam = { v, busy: true, current: visitor(K) }; const c = cam; g.hands?.stop?.();
    const cj = g.cj; if (cj?.setFp && !cj.fp) { cj.setFp(true, true); c.fp = 1; }
    c.el = D.createElement('div'); c.el.className = 'bk-vf'; c.b = D.createElement('b'); c.b.setAttribute('role', 'status'); c.b.translate = false; c.el.append(c.b); D.body.append(c.el); c.busy = false; look(); K.say('{n}경 {name}. 어느 쪽 풍경일까요?', { n: v.n, name: K.L(v.name) }); cue('switch', .2);
  }
  function aim(c) { const p = P(), st = K.G().st; return R.aim(c.v, p.x, p.z, st.camYaw, st.camPitch); }
  function look() { const c = cam, r = aim(c); if (r === 'far' || !K.onFoot() || !c.current()) { shut(); return r; } if (r !== c.r) { c.r = r; c.b.textContent = K.L(SAY[r]); c.el.classList.toggle('ok', r === 'ok'); } return r; }
  function shut() { const c = cam; cam = null; if (!c) return; c.el?.remove(); const cj = K.G()?.cj; if (c.fp && cj?.fp) cj.setFp(false, true); }
  async function shoot() {
    const c = cam; if (!c || c.busy) return; const r = look(); if (!cam) return; if (r !== 'ok') { cue('switch', .15); K.say(SAY[r]); return; }
    c.busy = true; cue('shutter', .5); const f = D.createElement('div'); f.className = 'bk-fl'; D.body.append(f); defer(K.signal, 320, () => f.remove());
    const current = () => cam === c && c.current() && K.onFoot() && aim(c) === 'ok';
    await print(current);
    if (dead || !current()) { if (cam === c) shut(); return; }
    const s = R.stamp(K.kept, c.v.n); K.save(); K.fun();
    if (s.first) K.reward(20 + (s.all ? 150 : 0));
    K.say(s.first ? '북촌 {n}경을 담았어요. {see} ({k}/8)' : '{n}경을 다시 담았어요. {see}', { n: c.v.n, see: K.L(c.v.see), k: s.n });
    dispatchEvent(new CustomEvent('koop:log', { detail: { k: 'photo' } }));
    defer(K.signal, 1600, active => {
      if (!active) return;
      if (cam === c) shut();
      if (s.all && !dead && c.current()) K.say('북촌 여덟 곳을 모두 담았어요. 조용히 걸어 주셔서 고맙습니다');
    });
  }
  async function print(current) {
    if (!await pause(K.signal) || !await pause(K.signal, 'frame') || dead || !current()) return;
    try {          // the picture is only shown, never stored
      const src = K.G().renderer.domElement, h = src.height * .78, w = min(src.width * .94, h * 4 / 3), k = 360 / max(w, h), c = D.createElement('canvas'); c.width = w * k | 0; c.height = h * k | 0; const x = c.getContext('2d'); x.drawImage(src, (src.width - w) / 2, (src.height - h) / 2, w, h, 0, 0, c.width, c.height);
      const px = x.getImageData(0, 0, c.width, c.height).data; let lit = 0; for (let i = 0; i < px.length; i += 4004) lit = max(lit, px[i]); if (lit < 8) return; c.className = 'bk-pic'; c.setAttribute('aria-hidden', 'true'); D.body.append(c); defer(K.signal, 4200, () => c.remove());
    } catch {}
  }

  // ---- quiet: a warden by day at the foot of the slope, and neighbours who come to their gate
  const quiet = R.createQuiet(), WARDEN = { x: 498.4, z: -1779.6 }; let warden = null, calling = 0, home = null, shouted = false, talkT = 0;
  const onShout = e => { if (e.target?.closest?.('[data-echo="shout"]')) shouted = true; }; D.addEventListener('click', onShout, true);
  function nearestGate(p, r = 99) { let b = null, bd = r; for (const g of B?.gates || []) { const d = hypot(g.x - p.x, g.z - p.z); if (d < bd) { bd = d; b = g; } } return b && { g: b, d: bd }; }
  /** the open gate: a lit yard behind the doorway, a papered lattice door at its far side, the two leaves turned in */
  function door(g) {
    const s = K.shapes().at(g.x + sin(g.yaw) * .03, g.y, g.z + cos(g.yaw) * .03, g.yaw).box(0x8a6238, 0, .1, 0, 1.3, 1.95, .02).box(0x5f5a52, 0, .1, .012, 1.3, .34, .004).box(0xf0d9a4, 0, .72, .012, .74, 1.02, .004).box(0x6b4526, 0, .44, .012, .74, .28, .004);
    for (const x of [-.37, -.185, 0, .185, .37]) s.box(0x4a2f1b, x, .44, .018, x % .37 ? .014 : .03, 1.3, .006); for (let i = 0; i < 6; i++) s.box(0x4a2f1b, 0, .72 + i * .2, .018, .74, .014, .006);
    for (const q of [-1, 1]) s.box(0x3b2616, q * .59, .1, .04, .14, 1.95, .06); s.box(0x3b2616, 0, 2.05, .04, 1.34, .08, .07);
    const m = s.mesh('bukchon-open-gate', { shadow: false }), k = { value: R.visitors(K.hour()) ? .05 : .62 };          // every colour shines by itself, as lit from inside
    m.material.onBeforeCompile = q => { q.uniforms.uK = k; q.fragmentShader = 'uniform float uK;\n' + q.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.8,.52)*uK;'); }; m.material.customProgramCacheKey = () => 'bukchon-gate'; return K.show(m);
  }
  const LINES = ['죄송하지만 조금만 조용히 부탁드려요. 저희가 사는 집이라서요.', '아이가 막 잠들었어요. 살살 걸어 주시면 고맙겠습니다.', '밤에는 골목 소리가 방까지 다 들려요. 조금만 부탁드릴게요.'];
  async function neighbour(g) {
    if (home) return; const me = home = { g, t: 0, s: {} }, night = !R.visitors(K.hour()), n = (K.kept.asked = (K.kept.asked || 0) + 1); K.save(); me.door = door(g); cue('door_open', .4, g.x, g.z);
    const A = await K.person({ id: 'bukchon-neighbour-' + (Math.round(g.x * 7) & 1023), age: 46 + (Math.round(g.z) & 15), body: Math.round(g.x) & 1 ? 'f' : 'm', x: g.x + sin(g.yaw) * .35, z: g.z + cos(g.yaw) * .35, y: g.y, yaw: g.yaw }).catch(() => null);
    if (dead || home !== me) { A?.leave(); return; } if (!A) { away(); return; } me.A = A; A.height = 1.75; speak(A, K.L(LINES[night ? 1 + n % 2 : 0]), 7); K.keepDoing(A, 'polite');
  }
  function away() { const h = home; if (!h) return; home = null; if (h.A) { h.A.el?.remove(); h.A.leave(); } if (h.door) { cue('door_close', .35, h.g.x, h.g.z); K.drop(h.door); } }
  function sorry() { const h = home; if (!h?.A || h.ok) return; h.ok = 1; h.t = 0; const g = K.G(); g.hands?.look?.(h.A); g.hands?.react?.('greet_bow', { seconds: 1.4 }); h.A.d?.acts?.start?.('nod', { side: 'R' }); speak(h.A, K.L('이해해 주셔서 고맙습니다. 편히 보고 가세요.'), 5); if (!K.kept.sorry) { K.kept.sorry = 1; K.save(); K.reward(15); } }

  // ---- the knot
  const shopKey = {}, benchKey = {}, HAND = { L: {}, R: {} }; let shop = null;          // { A, knot, mesh, col, t }
  const open = () => { const h = K.hour(); return h >= R.KNOT.open[0] && h < R.KNOT.open[1]; };
  async function knock() {
    const g = K.G(); if (shop || calling) return; calling = 1; const at = { x: SHOP.x + .5, y: (SHOP.y ?? P().y) + 1.35, z: SHOP.z };
    await g.hands?.do('use_at', at, { away: .5, hand: 'fist', palm: [-.4, -.1, -.9], times: 3, push: .05, hold: .9, touch: () => { for (let i = 0; i < 3; i++) cue('hit_prop', .12, SHOP.x, SHOP.z, { delay: i * .3 }); } }); calling = 0; if (dead) return;
    if (!open()) { K.say('대답이 없어요. 공방은 10시부터 17시까지 열어요'); return; }
    const me = shop = { t: 0 }; cue('door_open', .4, SHOP.x, SHOP.z);
    const A = await K.person({ id: 'bukchon-knot-maker', age: 63, body: 'f', x: SHOP.x + .75, z: SHOP.z, yaw: SHOP.yaw }).catch(() => null); if (dead || shop !== me) { A?.leave(); return; } if (!A) { shop = null; return; }
    me.A = A; A.height = 1.65; me.to = [SHOP.x + 1.0, SHOP.bench[1] - 1.05]; A.d?.acts?.start?.('bow', { side: 'R' }); speak(A, K.L('어서 오세요. 매듭 하나 지어 보실래요?'), 6);
  }
  async function learn() {
    const s = shop; if (!s?.A || s.knot || s.busy) return;
    const valid = () => !dead && shop === s && K.onFoot() && hypot(P().x - SHOP.bench[0], P().z - SHOP.bench[1]) < 1.9;
    s.busy = 1; const ok = await K.pay(R.KNOT.price, valid); s.busy = 0; if (!valid()) return; if (!ok) { K.say('돈이 모자라요. 재료비는 {w}원이에요', { w: R.KNOT.price.toLocaleString() }); return; }
    cue('card_pay', .35); s.col = R.CORDS[Math.floor(K.kst().getTime() / 864e5) % R.CORDS.length]; s.knot = R.createKnot(); draw(); watch(s); K.say('시선을 왼쪽이나 오른쪽으로 돌려 당길 끈을 고르세요');
    speak(s.A, K.L('{c} 끈이에요. 왼쪽 끈으로 먼저 고리를 지으세요.', { c: K.L(s.col[0]) }), 9);
  }
  /** a round cord along the points, six sides, one frame carried along so that it does not twist */
  function tube(Q, r, n = 6) {
    const P = [], N = [], I = []; let u = [0, 1, 0];
    Q.forEach((q, i) => {
      const a = Q[max(0, i - 1)], b = Q[min(Q.length - 1, i + 1)], t = b.map((v, k) => v - a[k]), l = hypot(...t) || 1; t.forEach((v, k) => { t[k] = v / l; });
      const f = u[0] * t[0] + u[1] * t[1] + u[2] * t[2], w = u.map((v, k) => v - f * t[k]), m = hypot(...w); u = m > 1e-4 ? w.map(v => v / m) : u; const s = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
      for (let j = 0; j < n; j++) { const c = cos(j / n * 2 * PI), e = sin(j / n * 2 * PI), d = [0, 1, 2].map(k => u[k] * c + s[k] * e); N.push(...d); P.push(...d.map((v, k) => q[k] + v * r)); if (i) { const o = (i - 1) * n, k = (j + 1) % n; I.push(o + j, o + n + j, o + n + k, o + j, o + n + k, o + k); } }
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); geo.setIndex(new THREE.BufferAttribute(new Uint16Array(I), 1)); geo.computeBoundingSphere(); return geo;
  }
  /** the camera close at the learner's left shoulder: both hands and the cord are in view. unwatch gives the old view back */
  const VIEW = { yaw: .05, pitch: .82, dist: 1.35 };
  function watch(s) { const st = K.G().st, cj = K.G().cj; s.view = [st.camYaw, st.camPitch, st.camDist, cj?.fp]; if (cj?.fp) cj.setFp?.(false, true); st.camYaw = VIEW.yaw; st.camPitch = VIEW.pitch; st.camDist = VIEW.dist; st.lastMouse = performance.now(); }
  function unwatch(s) { const v = s?.view, st = K.G()?.st; if (!v || !st) return; s.view = null; st.camYaw = v[0]; st.camPitch = v[1]; st.camDist = max(2.5, v[2]); if (v[3]) K.G().cj?.setFp?.(true, true); }
  function draw() {
    const s = shop, [bx, bz] = SHOP.bench, U = .16; if (s.mesh) { s.mesh.geometry.dispose(); } const geo = tube(R.cordLine(s.knot).map(p => [p[0] * U, p[1] * U + .014, (p[2] - .35) * U]), .0105);
    if (!s.mesh) { s.mesh = K.show(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: s.col[1], roughness: .55 }))); s.mesh.name = 'bukchon-knot'; s.mesh.position.set(bx, SHOP.top, bz); s.mesh.rotation.y = SHOP.yaw; s.mesh.castShadow = true; } else s.mesh.geometry = geo;
  }
  const TIP = { loop: ['잘했어요. 이제 오른쪽 끈을 그 고리 사이로 넣으세요.', '두 고리가 걸렸어요. 양쪽 끈을 번갈아 조금씩 당기세요.'], wrong: '순서가 바뀌면 풀려요. 다른 쪽 끈이에요.', fast: '천천히요. 한 번에 세게 당기면 틀어져요.', skew: '한쪽만 당겼어요. 반대쪽 끈도 따라오게 해 주세요.' };
  async function pull(side) {
    const s = shop; if (!s?.knot || s.busy || s.knot.done) return; s.busy = 1; const [bx, bz] = SHOP.bench, off = side === 'L' ? .066 : -.066, ends = { x: bx + .18, y: SHOP.top + .02, z: bz + off };
    let r = null; const touch = () => { if (dead || shop !== s) return; r = s.knot.hand(side, performance.now() / 1e3); draw(); cue(r === 'wrong' || r === 'skew' ? 'switch' : 'note', .14); };
    const went = await K.G().hands?.do('use_at', ends, { stand: { x: P().x, z: P().z }, side, hand: 'pinch', via: 'index', palm: [-.3, -.9, .1], reach: .16, hold: .12, back: .12, touch }); if (dead || shop !== s) return; if (!went && !r) touch(); s.busy = 0; s.t = 0;
    const say = r === 'loop' ? TIP.loop[s.knot.step - 1] : TIP[r]; if (say) speak(s.A, K.L(say), 5); if (r === 'done') finish(s);
  }
  function finish(s) {
    const n = s.knot.stars(), first = !K.kept.knot; K.kept.knot = max(K.kept.knot || 0, n); K.kept.knots = (K.kept.knots || 0) + 1; K.save(); K.fun(); K.reward([0, 25, 40, 60][n]); s.A.d?.acts?.start?.(n > 1 ? 'clap' : 'nod', { side: 'R' });
    speak(s.A, K.L(['', '조금 비뚤어도 손맛이 있어요. 다음엔 더 천천히 해 봐요.', '단단하게 잘 지었어요. 조금만 더 고르면 되겠어요.', '좌우가 꼭 같네요. 처음 하는 솜씨가 아니에요.'][n]), 8); K.say(first ? '첫 매듭을 지었어요. {c} 매듭을 가져가세요' : '{c} 매듭을 하나 더 지었어요', { c: K.L(s.col[0]) }); s.end = 9;
  }
  function closeShop() { const s = shop; if (!s) return; shop = null; unwatch(s); s.A?.el?.remove(); s.A?.leave(); if (s.mesh) K.drop(s.mesh); cue('door_close', .3, SHOP.x, SHOP.z); }

  const api = {
    destination() {
      if (dead || !mesh || calling || cam?.busy || shop?.busy) return null;
      const p = P(), h = K.hour();
      if (cam) return { x: cam.v.x, z: cam.v.z, r: R.FOOT, label: K.L('사진 찍기') };
      if (home?.A && !home.ok && hypot(home.A.x - p.x, home.A.z - p.z) < 7) return { x: p.x, z: p.z, r: 1, label: K.L('죄송하다고 인사하기') };
      if (shop && !shop.knot?.done) {
        if (!shop.A) return null;
        const [bx, z] = SHOP.bench, x = bx + .85, out = [];
        api.near(x, z, out);
        return out.length ? { x, z, r: 1, label: out[0].label } : null;
      }
      const allowed = R.VIEWS.filter(v => !v.red || R.visitors(h)), got = K.kept.views;
      const fresh = allowed.filter(v => !got?.[v.n]);
      if (!shop && open() && !K.kept.knots && (!fresh.length || hypot(p.x - SHOP.x, p.z - SHOP.z) < 10)) {
        return { x: SHOP.x + 1.2, z: SHOP.z, r: 1, label: K.L('공방 문 두드리기') };
      }
      const v = (fresh.length ? fresh : allowed).reduce((a, b) => hypot(p.x - a.x, p.z - a.z) <= hypot(p.x - b.x, p.z - b.z) ? a : b);
      return { x: v.x, z: v.z, r: R.FOOT, label: K.L('북촌 {n}경, 발자국에 서기', { n: v.n }) + (got?.[v.n] ? ' ✓' : '') };
    },
    get mesh() { return mesh; }, get built() { return B; }, knock, learn, pull, neighbour: g => neighbour(g || nearestGate(P())?.g), stand: n => stand(R.VIEWS[n - 1]), shoot, get shop() { return shop; }, get home() { return home; }, get cam() { return cam; },
    near(x, z, out) {
      if (!mesh || !K.onFoot()) return; const h = K.hour();
      if (cam) { out.push({ kind: 'visit', s: cam.v, x: cam.v.x, z: cam.v.z, d: 0, r: 2, low: -1, icon: '📷', label: K.L('사진 찍기'), run: shoot }); return; }
      if (home?.A && !home.ok) { const d = hypot(home.A.x - x, home.A.z - z); if (d < 7) { out.push({ kind: 'visit', s: home.g, x: home.A.x, z: home.A.z, d, r: 7, low: -1, icon: '🙇', label: K.L('죄송하다고 인사하기'), run: sorry }); return; } }
      for (const q of spots) { const v = q.v, d = hypot(v.x - x, v.z - z); if (d < 1.2) { const shutNow = v.red && !R.visitors(h); out.push({ kind: 'visit', s: q, x: v.x, z: v.z, d, r: 1.2, low: -1, icon: shutNow ? '🌙' : '📷', label: K.L(shutNow ? '지금은 주민의 시간이에요 (방문 10시부터 17시)' : '북촌 {n}경, 발자국에 서기', { n: v.n }) + (K.kept.views?.[v.n] ? ' ✓' : ''), run: () => shutNow ? K.say('이 골목은 17시부터 다음 날 10시까지 주민만 다녀요. 내일 낮에 다시 와 주세요') : stand(v) }); } }
      const dg = hypot(SHOP.x + .6 - x, SHOP.z - z), [bx, bz] = SHOP.bench, db = hypot(bx - x, bz - z);
      if (!shop && dg < 1.9) out.push({ kind: 'visit', s: shopKey, x: SHOP.x + .5, z: SHOP.z, d: dg, r: 1.9, low: -1, icon: '✊', label: K.L('공방 문 두드리기'), run: knock });
      if (shop?.A && db < 1.9) {
        if (!shop.knot) out.push({ kind: 'visit', s: benchKey, x: bx, z: bz, d: db, r: 1.9, low: -1, icon: '🪢', label: K.L('매듭 배우기 ({w}원)', { w: R.KNOT.price.toLocaleString() }), run: learn });
        else if (!shop.knot.done) { const a = K.G().st.camYaw, side = sin(a - VIEW.yaw) >= 0 ? 'L' : 'R', loop = shop.knot.step < 2; out.push({ kind: 'visit', s: HAND[side], x: bx, z: bz, d: db, r: 1.9, low: -1, icon: side === 'L' ? '🫲' : '🫱', label: K.L(loop ? (side === 'L' ? '왼쪽 끈으로 고리 짓기' : '오른쪽 끈으로 고리 짓기') : side === 'L' ? '왼쪽 끈 당기기' : '오른쪽 끈 당기기'), run: () => pull(side) }); }
      }
    },
    step(dt) {
      if ((tick -= dt) <= 0) { tick = 1; slow(); } if (!shown) { if (home) away(); if (shop) closeShop(); if (warden?.leave) { warden.leave(); warden = null; } return; }
      const g = K.G(), st = g.st, p = P(), h = K.hour(); if (cam && !cam.busy) look();
      // noise
      if (R.inQuarter(p.x, p.z) && st.mode !== 'fly') { const n = nearestGate(p, 20), v = g.velVec ? hypot(g.velVec.x, g.velVec.z) : 0, car = st.mode === 'drive', sp = car ? abs(st.car?.speed ?? st.speed ?? v) : v;
        if (n && quiet.step(dt, { speed: sp, car, shout: shouted, d: n.d, h })) { if (warden?.o && hypot(warden.x - p.x, warden.z - p.z) < 25) { talkT = 0; hush(); } else if (!home) neighbour(n.g); } }
      shouted = false;
      // the warden: by day only, while the player is close
      const dw = hypot(p.x - WARDEN.x, p.z - WARDEN.z), want = R.visitors(h) && dw < 34;
      if (want && warden === null) { warden = {}; K.person({ id: 'bukchon-warden', age: 58, body: 'm', outfit: VEST, x: WARDEN.x, z: WARDEN.z, yaw: 2.9 }).then(A => { if (dead || !warden) { A?.leave(); return; } warden = A || {}; if (A) { A.height = 1.75; K.keepDoing(A, 'polite'); } }).catch(() => {}); }
      else if (warden?.leave && (!R.visitors(h) || dw > 44)) { warden.el?.remove(); warden.leave(); warden = null; }
      if (warden?.step) { const A = warden; if (dw < 9) { const y = Math.atan2(p.x - A.x, p.z - A.z); A.yaw += Math.atan2(sin(y - A.yaw), cos(y - A.yaw)) * min(1, dt * 3); if ((talkT -= dt) < 0) { talkT = 45; speak(A, K.L(h >= 16.5 ? '곧 17시예요. 이제 천천히 내려가 주세요.' : '어서 오세요. 주민이 사는 골목이니 작은 소리로 걸어 주세요.'), 6); } } A.step(dt); bubble(A, dt); }
      if (home) { const q = home; q.t += dt; if (q.A) { const d = hypot(p.x - q.A.x, p.z - q.A.z), y = Math.atan2(p.x - q.A.x, p.z - q.A.z); let e = Math.atan2(sin(y - q.g.yaw), cos(y - q.g.yaw)); e = max(-.9, min(.9, e)); q.A.yaw += (q.g.yaw + e - q.A.yaw) * min(1, dt * 4); q.A.step(dt); bubble(q.A, dt); if (q.t > (q.ok ? 5 : 11) || d > 26) away(); } else if (q.t > 15) away(); }
      if (shop?.A) { const s = shop, A = s.A, d = hypot(p.x - SHOP.x, p.z - SHOP.z); s.t += dt; let v = 0; if (s.to && s.t > 2) { const dx = s.to[0] - A.x, dz = s.to[1] - A.z, l = hypot(dx, dz); if (l < .08) s.to = null; else { v = min(.9, .3 + l * 2); A.x += dx / l * v * dt; A.z += dz / l * v * dt; A.y = K.ground(A.x, A.z, A.y); A.yaw = Math.atan2(dx, dz); } } else if (!s.to) { const y = s.knot && !s.knot.done ? Math.atan2(SHOP.bench[0] - A.x, SHOP.bench[1] - A.z) : Math.atan2(p.x - A.x, p.z - A.z); A.yaw += Math.atan2(sin(y - A.yaw), cos(y - A.yaw)) * min(1, dt * 4); }
        A.step(dt, v); bubble(A, dt); if (s.view && hypot(p.x - SHOP.bench[0], p.z - SHOP.bench[1]) > 2) unwatch(s); if (s.end && (s.end -= dt) <= 0 || d > 14 || s.t > 90) closeShop(); }
    },
    dispose() { dead = true; job = null; D.removeEventListener('click', onShout, true); shut(); away(); closeShop(); warden?.el?.remove(); warden?.leave?.(); if (listed.length) K.G()?.streamer?.collider?.removeExtra?.(listed); tex?.dispose(); K.clear(); }
  };
  return api;
  function hush() { const A = warden, t = A.height * .905; K.keepDoing(A, 'touch', { arg: { point: [-.01, t, .125], palm: [.6, 0, -.8], fingers: [0, 1, .1], hand: 'point', via: 'index' } }); defer(K.signal, 2600, active => { if (active && warden === A) K.keepDoing(A, 'polite'); }); speak(A, K.L('쉿. 주민분들이 계세요. 천천히 걸어 주세요.'), 5); }
}
const VEST = { wear: ['chinos #3a3f47', 'jacket-work #55606b', 'work-vest'], shoes: 'sneakers #e9e9e6' };          // a yellow vest over a winter jacket
