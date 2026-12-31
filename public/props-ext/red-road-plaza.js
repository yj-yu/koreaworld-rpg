// The wide north end of Hongdae Red Road (R1 and R2, from the station to 홍익로): a plaza of pinkish grey and salmon blocks with one narrow lane
//   painted red along its south east side, the round stage with its steps, pink lamp posts, lettered red bollards, benches, trees and the
//   tourist information booth. Drawn by red-road.js in its own mesh and material (no draw call of its own).
//   Seen in photographs of September 2024 (Seoul city news mediahub.seoul.go.kr 2012146 and 2012308; looked at, not stored): a red coated lane with broken
//   yellow lines, a concrete gutter and a pale kerb; large sharp salmon patches in the plaza; pink posts with an arm to each side; round
//   topped red bollards with 레드로드, Red Road, 赤い路, 红路; a round stage floor of salmon blocks with a cream leaf and red lettering, dark timber
//   steps on one side, pale stone steps with timber seats and a steel rail on the other. The shops behind the stage in those pictures stand in
//   the game too (37.5566, 126.9258), which gives its place to about 3 m.
//   The middle of the plaza follows the building rows on both sides (public/chunks), the lane in it the rows on the
//   south east side and the street line of Overture Maps (red-road-line.js).
//   Simplified: the real floor lies lower than the plaza. The game's ground cannot be dug here, so the steps rise round the floor instead.
//   Estimates: lane width 4.2 m, the lane's exact line, patch shapes, every furniture spot and size, the booth's look.
import { lin, shaper, solid, vert } from './red-road.js';
import { hash } from './alley-life.js';
import { KERB, LANE } from './red-road-line.js';

// the stage: middle of the floor, bearing of the audience (away from the shops), floor radius, steps as [inner, outer, height]
export const FLOOR = { x: -4603.6, z: 1122.4, yaw: .3, r: 5.2, steps: [[5.2, 6, .2], [6, 6.9, .4], [6.9, 7.8, .6]], out: 8.2, back: 2.3 };
// bearings the steps cover, clockwise from the audience side: timber towards the audience, stone towards the shops; both ends stay open
export const TIERS = [[-66, 66, 0], [118, 242, 1]];
export const BOOTH = { x: -4887, z: 1345, yaw: 2.27, w: 6, d: 3.2, h: 2.9 };
const D = Math.PI / 180;
// outline of a piece of ring, [side, ahead] in the stage's own frame, from bearing a to b in n parts
const arc = (r0, r1, a, b, n) => { const P = [], put = (r, i) => { const t = (a + (b - a) * i / n) * D; P.push([Math.sin(t) * r, Math.cos(t) * r]); }; for (let i = 0; i <= n; i++) put(r1, i); for (let i = n; i >= 0; i--) put(r0, i); return P; };
/** the steps as footing for moving-solids.js: convex wedges, each with its height */
export function stepParts() {
  const S = [...FLOOR.steps, [FLOOR.steps.at(-1)[1], FLOOR.out, .3]], out = [];
  for (const [a, b] of TIERS) { const n = Math.round((b - a) / 9); for (const [r0, r1, h] of S) for (let i = 0; i < n; i++) out.push({ low: -.5, top: h, see: true, pts: arc(r0, r1, a + (b - a) * i / n, a + (b - a) * (i + 1) / n, 1).reverse() }); }
  return out;
}

// ---- letters: free colour channels of the ground cells of red-road.js (red is theirs). Cell 0 green = stage, blue = bollard; cell 7 green = booth
export function* drawMasks(g) { // in steps, as drawAtlas
  const T = (s, font, x, y, w, col, skew = 0) => { g.save(); g.translate(x, y); g.transform(1, 0, skew, 1, 0, 0); g.fillStyle = col; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 0, 0, w); g.restore(); };
  g.globalCompositeOperation = 'lighter';
  T('Red Road', 'italic 900 118px sans-serif', 256, 90, 470, '#0f0', -.18); yield;
  T('레드로드', 'italic 900 66px sans-serif', 128, 60, 236, '#00f', -.12); yield; T('Red Road', 'italic 900 50px sans-serif', 128, 126, 210, '#00f', -.12); yield; T('赤い路', '700 52px serif', 128, 188, 200, '#00f'); yield; T('红路', '700 52px serif', 128, 246, 200, '#00f'); yield;
  T('관광안내소', '900 46px sans-serif', 640, 590, 236, '#0f0'); yield; T('TOURIST INFORMATION', '700 26px sans-serif', 640, 640, 236, '#0f0');
  g.globalCompositeOperation = 'source-over';
}
const STAGE_UV = [16, 28, 480, 124], POST_UV = [0, 16, 256, 262], BOOTH_UV = [512, 556, 256, 106];

// ---- ground shader: aG = (6, left edge, right edge, driveway), aL = (lane middle, letter start, cell or -1, facing)
export const GLSL = `
vec4 rCell(float k){return k<.5?vec4(0.,0.,512.,512.):k<1.5?vec4(512.,0.,256.,256.):vec4(768.,0.,256.,256.);}
// 300 x 150 mm blocks in running bond: x = tone of the block, y = joint
vec2 rBlock(vec2 p,float near,float fw){
  float row=floor(p.y/.15),jy=fract(p.y/.15),bx=p.x/.3+.5*mod(row,2.),jx=fract(bx);
  float gap=min(min(jy,1.-jy)*.15,min(jx,1.-jx)*.3);
  return vec2(rH(vec2(row+90.,floor(bx)+300.)),(1.-smoothstep(.002,.0045+fw*.6,gap))*near);
}
vec3 redPlaza(){
  if(vG.w<0.)discard;
  float s=vR.x,d=vR.y,fw=max(length(fwidth(vR)),.0005),near=1.-smoothstep(.015,.06,fw),mid=1.-smoothstep(.05,.3,fw),aa=clamp(fw*.6,.004,.12);
  float big=rN(vR*.13),pat=rN(vR*vec2(.42,.7)+7.),fine=rN(vR*3.1),grit=rN(vR*46.),q=d-vL.x,edge=min(d+vG.y,vG.z-d);
  // plaza blocks: pinkish grey with large sharp salmon patches, cut by slanting lines
  vec2 b=rBlock(vR,near,fw);
  vec2 k=vec2(s*.92+d*.38,d*.95-s*.30)/vec2(8.5,5.2);k.x+=.5*mod(floor(k.y),2.);vec2 c0=floor(k),f0=k-c0;float h0=rH(c0+11.);
  float slant=h0>.5?f0.x*1.25-f0.y*.55:f0.x*1.1+f0.y*.6-.35,salmon=step(.50,rH(c0+37.))*step(.12,slant)*step(slant,.82);
  vec3 c=mix(vec3(.300,.240,.218),vec3(.440,.195,.150),salmon)*(1.+(b.x-.5)*mix(.10,.30,near));
  vec2 g=vRW.xz-uStage.xy;float r=length(g);
  if(r<uFloor+.35){
    // the stage floor: salmon blocks, a dark part to one side, a cream leaf with the red words, a pale rim with a drain
    vec2 e=vec2(g.x*uStage.z-g.y*uStage.w,-(g.x*uStage.w+g.y*uStage.z)); // right and up as the audience sees it
    vec2 bb=rBlock(e.yx,near,fw);b.y=bb.y;
    c=mix(vec3(.430,.180,.145),vec3(.190,.165,.170),step(e.x*.9+e.y*.35,-2.55))*(1.+(bb.x-.5)*mix(.10,.30,near));
    vec2 l=vec2(e.x*.985+(e.y+.75)*.174,(e.y+.75)*.985-e.x*.174)-vec2(.45,0.);
    float lens=1.62*(1.-pow(abs(l.x)/4.35,2.))-abs(l.y),in0=smoothstep(-aa,aa,lens);
    c=mix(c,vec3(.150,.040,.036),smoothstep(-aa,aa,lens+.07)*(1.-in0));
    vec3 cream=vec3(.52,.43,.295)*(.9+.2*rN(e*30.)*near+.06*fine);b.y*=1.-in0;
    vec2 t=l/vec2(5.4,1.42)+.5;
    vec2 u=vec2(${STAGE_UV[0]}.+t.x*${STAGE_UV[2]}.,1024.-(${STAGE_UV[1]}.+(1.-t.y)*${STAGE_UV[3]}.))/1024.;
    float word=all(greaterThan(t,vec2(0.)))&&all(lessThan(t,vec2(1.)))?smoothstep(.3,.62,textureGrad(uAtlas,u,dFdx(l)*.08,dFdy(l)*.08).g):0.;
    c=mix(c,mix(cream,vec3(.235,.022,.036),word),in0);
    c=mix(c,vec3(.40,.395,.375)*(.86+.2*fine),smoothstep(uFloor-.36-aa,uFloor-.36+aa,r));
    c=mix(c,vec3(.05),rAA(.05,r-uFloor+.2,aa)*.8);edge=9.;salmon=0.;
  }else if(abs(q)<${KERB.toFixed(2)}+.02&&vL.x<-.5){
    float a=abs(q),in1=smoothstep(-aa,aa,${LANE.toFixed(2)}-a);
    // the plaza side: concrete gutter and pale kerb; the shop side: blocks right up to the paint
    float side=step(0.,q);
    vec3 gut=vec3(.215,.205,.188)*(.72+.4*rN(vR*9.)+.12*grit),kerb=vec3(.42,.415,.395)*(.88+.14*grit)*(1.-.5*rAA(.004,(fract(s)-.5),aa)*near);
    vec3 rim=mix(gut,kerb,smoothstep(-aa,aa,q-${(LANE + .45).toFixed(2)}));
    c=mix(c,rim,side*smoothstep(-aa,aa,${KERB.toFixed(2)}-q)*(1.-in1));
    // the lane: red coating over asphalt, darker where tyres and feet go, cracks and patches
    vec3 coat=mix(vec3(.205,.044,.036),vec3(.150,.035,.031),big)*(.92+.16*pat+.14*(grit-.5)*near);
    float track=exp(-pow((abs(q)-.85)/.45,2.));coat*=1.-.13*track;
    coat=mix(coat,vec3(.115,.085,.078),smoothstep(.66,.9,.5*fine+.3*pat+.3*grit)*.55);
    float yl=rAA(.075,a-${(LANE - .16).toFixed(2)},aa)*smoothstep(-.02,.02,.31-abs(fract(s/5.5)-.5));
    float chip=smoothstep(.30,.52,.45*fine+.25*pat+.3*grit);
    coat=mix(coat,vec3(.56,.33,.035)*(.85+.25*fine),yl*mix(.8,chip,mix(.4,1.,mid)));
    if(vL.z>-.5){
      vec2 sz=vL.z<.5?vec2(4.6,3.1):vec2(2.9,2.1),t=vec2(q*vL.w,(s-vL.y)*vL.w)/vec2(sz.y,sz.x)+.5,gx=dFdx(t),gy=dFdy(t);
      if(all(greaterThan(t,vec2(0.)))&&all(lessThan(t,vec2(1.)))){vec4 r=rCell(vL.z);vec2 w=vec2(r.z,r.w)/1024.;
        float m=smoothstep(.3,.62,textureGrad(uAtlas,vec2(r.x+t.x*r.z,1024.-(r.y+(1.-t.y)*r.w))/1024.,gx*w,gy*w).r);
        coat=mix(coat,vec3(.58,.55,.51)*(.86+.2*fine),m*mix(.75,chip,mix(.4,1.,mid))*.85);}
    }
    c=mix(c,coat,in1);b.y*=1.-in1;b.y*=1.-side*smoothstep(-aa,aa,${KERB.toFixed(2)}-q);
  }
  c*=1.+.15*(grit-.5)*near;c*=1.-.28*b.y;
  c=mix(c,c*vec3(.72,.70,.70),smoothstep(.55,.95,.5*pat+.35*fine+.25*big)*.55);
  c=mix(c,vec3(.105,.092,.085),(1.-smoothstep(0.,.9,edge+.55*(fine-.5)))*.5);
  c*=1.-smoothstep(.70,.86,rN(vR*vec2(.9,1.1)+41.))*.22;
  if(fw<.02){vec2 w=vR*1.6,gi=floor(w);float a=length(fract(w)-.2-.6*vec2(rH(gi+5.),rH(gi+13.)))/1.6;c*=1.-.35*step(.55,rH(gi+29.))*(1.-smoothstep(.012,.02+fw,a));}
  return c*(.92+.16*big);
}
`;

// a flat face whose letters are white where the channel of the atlas cell is lit: kind 7, aL.x = channel
const word = (o, T, p, n, col, [ax, ay, aw, ah], ch, py) => {
  const uv = [[0, 1], [1, 1], [1, 0], [0, 0]], [x0, z0] = T.W(0, 0), [nx, nz] = T.W(n[0], n[2]).map((v, i) => v - [x0, z0][i]);
  const id = p.map(([x, y, z], i) => { const [wx, wz] = T.W(x, z); return vert(o, wx, py + y, wz, nx, n[1], nz, col, (ax + uv[i][0] * aw) / 1024, 1 - (ay + uv[i][1] * ah) / 1024, [7, y, 0, 9], [ch, -1, 1, 1]); });
  o.I.push(id[0], id[1], id[2], id[0], id[2], id[3]);
};

// a bent tube along points [x, y, z] with a radius at each
function tube(T, P, R, sides, col) {
  for (let i = 1; i < P.length; i++) for (let k = 0; k < sides; k++) {
    const [a, b] = [k, k + 1].map(q => q / sides * 6.28318), f = (p, r, t) => [p[0] + Math.sin(t) * r, p[1], p[2] + Math.cos(t) * r], m = (a + b) / 2, v = .8 + .4 * hash(k + i * 5, 81);
    T.quad([f(P[i - 1], R[i - 1], a), f(P[i - 1], R[i - 1], b), f(P[i], R[i], b), f(P[i], R[i], a)], [Math.sin(m), 0, Math.cos(m)], col.map(c => c * v));
  }
}
const mix3 = (a, b, t) => a.map((v, k) => v + (b[k] - v) * t);
// a leaning red pine of about 5 m: bare stem below, flat pads of needles above (about 600 triangles). Kept in this mesh: the streets' own trees
//   would cost ten draw calls here, where no others stand
function pineTree(T, i) {
  const H = 4.6 + 1.4 * hash(i, 64), lean = .5 + .5 * hash(i, 82), stem = [[0, -.05, 0], [lean * .25, H * .3, .1], [lean * .8, H * .6, -.12], [lean * .7, H * .93, .05]], BARK = lin(0x7a4a36);
  tube(T, stem, [.15, .12, .085, .03], 6, BARK);
  for (let k = 0; k < 7; k++) {
    const t = k / 6, at = mix3(stem[t < .35 ? 1 : 2], stem[t < .35 ? 2 : 3], t < .35 ? .45 + t * 1.5 : (t - .35) / .65), a = k * 2.4 + i, r = k === 6 ? 0 : (1.35 - .8 * t) * (.8 + .4 * hash(i + k, 83)), to = [at[0] + Math.sin(a) * r, at[1] + .25, at[2] + Math.cos(a) * r], w = (1.02 - .3 * t) * (.85 + .3 * hash(i + k, 84));
    if (r) tube(T, [at, to], [.045, .018], 3, BARK);
    T.bush(to[0], to[1] + .06, to[2], w, .3, w, [.052, .092, .036].map(v => v * (.85 + .3 * hash(i + k, 85))), i * 11 + k, .34, 1);
  }
}
// a young zelkova of 6 m or so: stem, rising limbs and twigs, crowned with leaves outside winter
function streetTree(T, i, bare) {
  const H = 5.4 + 1.6 * hash(i, 64), fork = H * .36, top = [], BARK = lin(0x5b463a);
  tube(T, [[0, -.05, 0], [.04, fork * .5, .03], [0, fork, 0]], [.13, .1, .085], 6, BARK);
  for (let k = 0; k < 6; k++) {
    const a = k * 1.047 + hash(i, k + 70) * .6, r = 1.1 + .7 * hash(i + k, 71), mid = [Math.sin(a) * r * .4, fork + H * .24, Math.cos(a) * r * .4], end = [Math.sin(a) * r, H * (.78 + .2 * hash(i + k, 72)), Math.cos(a) * r];
    tube(T, [[0, fork - .1, 0], mid, end], [.06, .036, .012], 3, BARK); top.push(end, mid);
    if (bare) for (let q = 0; q < 6; q++) { const from = mix3(mid, end, q / 6), b = a + (q % 2 ? 1 : -1) * (.5 + .6 * hash(i + k, q + 73)), l = .55 + .5 * hash(i * 3 + k, q + 74), to = [from[0] + Math.sin(b) * l, from[1] + l * 1.05, from[2] + Math.cos(b) * l]; tube(T, [from, to], [.016, .005], 3, BARK); }
  }
  if (!bare) for (let k = 0; k < 9; k++) { const p = k < 8 ? mix3(top[k], [0, H * .8, 0], .25) : [0, H * .97, 0], w = .95 + .35 * hash(i + k, 75); T.bush(p[0], p[1], p[2], w, w * .72, w, [.085, .125, .034].map(v => v * (.85 + .3 * hash(i + k, 76))), i * 13 + k, .36); }
}

/** Furniture of one plaza piece. c = what red-road.js knows there: rows R, piece p, at(row) side widths, pos(row, d), top(x, z), free(x, z, r), shade and block helpers, lists o, C, glow, bare = trees without leaves */
export function* furnishPlaza(c) {
  const { o, p, R, at, pos, top, free, shade, block, used, C, glow, bare } = c;
  const PINK = lin(0xd9718f), RED = lin(0xb3201f), DARK = lin(0x33343a), GLASS = lin(0xb9c0c4), STONE = lin(0xb3afa6), STONE2 = lin(0x9a968d), WOOD = lin(0x8d7263), WOOD2 = lin(0x87604b), STEEL = lin(0x54585c), LAMP = lin(0xf3ead6), BARK = lin(0x5b463a);
  const every = (m, f) => { const out = []; for (let i = p.a; i < p.b; i++) if (Math.floor(R[i][4] / m + f) !== Math.floor(R[i + 1][4] / m + f)) out.push(i); return out; };
  const stage = (x, z, m) => Math.hypot(x - FLOOR.x, z - FLOOR.z) < FLOOR.out + m;
  // pink posts with an arm to each side, on the plaza side of the kerb
  for (const i of every(24, .3)) {
    const [x, z, yaw] = pos(i, R[i][6] + KERB + .55); if (stage(x, z, .4) || !free(x, z, .35)) continue;
    const y = top(x, z), T = shaper(o, x, y, z, yaw);
    T.cyl(0, 0, 0, .13, .12, .5, 10, PINK); T.cyl(0, .5, 0, .075, .055, 6.1, 8, PINK, false);
    for (const q of [-1, 1]) {
      const a = [[0, 5.75], [q * .55, 6.32], [q * 1.65, 6.5]], n = [0, 0, 1];
      for (let k = 0; k < 2; k++) { const [x0, y0] = a[k], [x1, y1] = a[k + 1]; for (const f of [-1, 1]) T.quad(f * q > 0 ? [[x0, y0 - .04, f * .03], [x1, y1 - .04, f * .03], [x1, y1 + .04, f * .03], [x0, y0 + .04, f * .03]] : [[x1, y1 - .04, f * .03], [x0, y0 - .04, f * .03], [x0, y0 + .04, f * .03], [x1, y1 + .04, f * .03]], n.map(v => v * f), PINK); T.quad(q > 0 ? [[x0, y0 + .04, .03], [x1, y1 + .04, .03], [x1, y1 + .04, -.03], [x0, y0 + .04, -.03]] : [[x1, y1 + .04, .03], [x0, y0 + .04, .03], [x0, y0 + .04, -.03], [x1, y1 + .04, -.03]], [0, 1, 0], PINK); }
      T.box(q * 1.95, 6.47, 0, .66, .07, .2, PINK); T.quad([[q * 1.95 - .26, 6.465, -.08], [q * 1.95 + .26, 6.465, -.08], [q * 1.95 + .26, 6.465, .08], [q * 1.95 - .26, 6.465, .08]], [0, -1, 0], LAMP, 8);
      const [gx, gz] = T.W(q * 1.95, 0); glow.push([gx, gz, y + 4.6, '', 0, 0, 1, 1, 1.9]);
    }
    shade(x, y, z, yaw, .11, 6.3, .11, PINK);
    block(T, 0, 0, .26, .26, y + 6.5); used.push([x, z, .5]);
  }
  yield;
  // lettered bollards along the kerb
  for (const i of every(7.5, .7)) {
    const [x, z, yaw] = pos(i, R[i][6] + KERB + .3); if (stage(x, z, .3) || !free(x, z, .2)) continue;
    const y = top(x, z), T = shaper(o, x, y, z, yaw + Math.PI / 2 * (hash(i, 61) < .5 ? 1 : -1)), n = 10, r = .15;
    for (let k = 0; k < n; k++) {
      const a = (k - .5) / n * 6.28318, b = (k + .5) / n * 6.28318, m = (a + b) / 2, f = (t, h, q = r) => [Math.sin(t) * q, h, Math.cos(t) * q], N = [Math.sin(m), 0, Math.cos(m)], j = (k + 1) % n;
      T.quad([f(a, 0), f(b, 0), f(b, .2), f(a, .2)], N, k % 5 < 1 ? RED : GLASS);
      if (j < 3 || j > 4 && j < 8) { const u = (j % 5) / 3, w = 1 / 3; word(o, T, [f(a, .2), f(b, .2), f(b, .84), f(a, .84)], N, RED, [POST_UV[0] + u * POST_UV[2], POST_UV[1], w * POST_UV[2], POST_UV[3]], 2, y); } else T.quad([f(a, .2), f(b, .2), f(b, .84), f(a, .84)], N, RED);
      T.quad([f(a, .84), f(b, .84), f(b, .92, .11), f(a, .92, .11)], [N[0] * .7, .7, N[2] * .7], RED);
      T.quad([f(a, .92, .11), f(b, .92, .11), [0, .945, 0], [0, .945, 0]], [0, 1, 0], RED);
    }
    shade(x, y, z, yaw, .19, .86, .19, RED); block(T, 0, 0, .26, .26, y + .94); used.push([x, z, .25]);
  }
  yield;
  // trees in square pits, two loose rows; every third one stands in a low stone bench
  for (const [m, f, off] of [[15, .2, .78], [21, .55, .36]]) for (const i of every(m, f)) {
    const e = at(i)[1], open = e - R[i][6] - KERB; if (open < 9) continue;
    const [x, z, yaw] = pos(i, R[i][6] + KERB + open * off); if (stage(x, z, 1.6) || !free(x, z, 1)) continue;
    const y = top(x, z), T = shaper(o, x, y, z, yaw), pine = hash(i, 62) < .42, seat = hash(i, 63) < .4;
    if (seat) { for (const [a, b, w, d] of [[0, .95, 2.3, .4], [0, -.95, 2.3, .4], [.95, 0, .4, 1.5], [-.95, 0, .4, 1.5]]) { T.box(a, 0, b, w, .38, d, STONE); T.box(a, .38, b, w - .06, .05, d - .06, WOOD2); } T.box(0, 0, 0, 1.5, .3, 1.5, lin(0x3a2c22)); shade(x, y, z, yaw, 2.1, .28, 2.1, STONE); block(T, 0, 0, 2.3, 2.3, y + .43); }
    else { T.box(0, 0, 0, 1.3, .035, 1.3, DARK); T.box(0, .035, 0, .8, .01, .8, lin(0x3a2c22)); block(T, 0, 0, .3, .3, y + 3); }
    (pine ? pineTree : streetTree)(shaper(o, x, y + (seat ? .28 : .03), z, hash(i, 65) * 6.283), i, bare); shade(x, y, z, yaw, .14, pine ? 2.4 : 2.8, .14, BARK);
    used.push([x, z, seat ? 2 : 1.3]);
  }
  yield;
  // long benches: timber on stone blocks, along the plaza
  for (const i of every(17, .05)) {
    const [x, z, yaw] = pos(i, R[i][6] + KERB + 2.6); if (stage(x, z, 1.4) || !free(x, z, 1.3) || R[i][6] + KERB + 4 > at(i)[1]) continue;
    const y = top(x, z), T = shaper(o, x, y, z, yaw), L = hash(i, 66) < .5 ? 2.4 : 3.2;
    for (const q of [-1, 1]) T.box(0, 0, q * (L / 2 - .3), .42, .36, .3, STONE); T.box(0, .36, 0, .5, .07, L, WOOD2);
    if (hash(i, 67) < .5) { T.box(-.2, .43, 0, .05, .36, L, WOOD2); }
    shade(x, y + .3, z, yaw, .44, .12, L - .1, WOOD2); block(T, 0, 0, .5, L, y + .43); used.push([x, z, 1.6]);
  }
  yield;
  if (p.stage) {
    const y = top(FLOOR.x, FLOOR.z), T = shaper(o, FLOOR.x, y, FLOOR.z, FLOOR.yaw), f = (r, t, h) => [Math.sin(t) * r, h, Math.cos(t) * r];
    for (const [a, b, stone] of TIERS) {
      const n = Math.round((b - a) / 9), S = [...FLOOR.steps, [FLOOR.steps.at(-1)[1], FLOOR.out, .3]];
      S.forEach(([r0, r1, h], k) => {
        const under = k === 3 ? .6 : k ? S[k - 1][2] : 0;
        for (let i = 0; i < n; i++) {
          const t0 = (a + (b - a) * i / n) * D, t1 = (a + (b - a) * (i + 1) / n) * D, m = (t0 + t1) / 2, N = [Math.sin(m), 0, Math.cos(m)], v = .9 + .18 * hash(i * 7 + k, stone + 70);
          const seat = stone && k < 3 && (i + k * 3) % 5 < 2, col = (stone ? STONE : WOOD).map(q => q * v), rise = (stone ? STONE2 : WOOD).map(q => q * .72 * v);
          T.quad([f(r1, t0, h), f(r1, t1, h), f(r0, t1, h), f(r0, t0, h)], [0, 1, 0], col, stone ? 1 : 9);
          if (k < 3) T.quad([f(r0, t1, under), f(r0, t0, under), f(r0, t0, h), f(r0, t1, h)], N.map(q => -q), rise);
          if (k >= 2) T.quad([f(r1, t0, k === 3 ? -.05 : .3), f(r1, t1, k === 3 ? -.05 : .3), f(r1, t1, h), f(r1, t0, h)], N, rise);
          if (seat) { const h1 = h + .06, q0 = r0 + .08, q1 = r0 + .55, w = WOOD2.map(q => q * v); T.quad([f(q1, t0, h1), f(q1, t1, h1), f(q0, t1, h1), f(q0, t0, h1)], [0, 1, 0], w); T.quad([f(q0, t1, h), f(q0, t0, h), f(q0, t0, h1), f(q0, t1, h1)], N.map(q => -q), w); }
        }
        // both ends of the steps
        for (const [t, s] of [[a * D, -1], [b * D, 1]]) { const q = [f(r0, t, -.05), f(r1, t, -.05), f(r1, t, h), f(r0, t, h)]; T.quad(s > 0 ? q : q.reverse(), [s * Math.cos(t), 0, -s * Math.sin(t)], (stone ? STONE2 : WOOD).map(v => v * .8)); }
      });
      for (let i = 1; i < n; i += 2) { const t = (a + (b - a) * i / n) * D, [x, z] = T.W(Math.sin(t) * 7.32, Math.cos(t) * 7.32); shade(x, y, z, FLOOR.yaw + t, 2 * 7 * Math.sin((b - a) / n * D), .52, .44, stone ? STONE : WOOD); }
      // citizens and furniture keep off the steps. Lower than a walker's knee, so it never pushes the player, who walks up (stepParts)
      C.push(solid(arc(FLOOR.steps[0][0], FLOOR.out, a, b, n).map(q => T.W(...q)), y + .45));
      yield;
    }
    p.stageY = y;
    // steel rail on the shop side, down one flight and along the top
    const rail = [[5.4, 150, .2], [6.4, 150, .4], [7.5, 150, .6], [7.5, 163, .6], [7.5, 176, .6], [7.5, 189, .6]].map(([r, t, h]) => f(r, t * D, h));
    rail.forEach(([x, h, z], i) => {
      T.box(x, h, z, .045, .95, .045, STEEL); if (!i) return;
      const [x0, h0, z0] = rail[i - 1], L = Math.hypot(x - x0, z - z0), nx = (z - z0) / L, nz = -(x - x0) / L;
      for (const v of [.42, .68, .92]) for (const q of [-1, 1]) { const e = [[x0, h0 + v, z0], [x, h + v, z], [x, h + v + .04, z], [x0, h0 + v + .04, z0]]; T.quad(q > 0 ? e.reverse() : e, [nx * -q, 0, nz * -q], STEEL); }
    });
    for (let k = 0; k < 3; k++) glow.push([FLOOR.x, FLOOR.z, y + 2.9, '', 0, Math.sin(k * 2.094) * 1.6, Math.cos(k * 2.094) * 1.6, 1, .7]);
  }
  if (p.booth) {
    // 마포관광안내소 (Overture Maps place): a small glazed booth, its look is an estimate
    const { x, z, yaw, w, d, h } = BOOTH, y = top(x, z), T = shaper(o, x, y, z, yaw), WHITE = lin(0xe6e2da), PANE = lin(0x2c3a42);
    T.box(0, 0, 0, w, .12, d, STONE2); T.box(0, .12, 0, w - .2, h - .12, d - .2, WHITE); T.box(0, h, 0, w + .5, .5, d + .6, RED); T.box(0, h + .5, 0, w + .1, .06, d + .2, DARK);
    for (const q of [-1, 1]) {
      const zf = q * (d / 2 - .1 + .012), face = (x0, x1, y0, y1, col, dz = 0) => T.quad(q > 0 ? [[x0, y0, zf + dz], [x1, y0, zf + dz], [x1, y1, zf + dz], [x0, y1, zf + dz]] : [[x1, y0, zf - dz], [x0, y0, zf - dz], [x0, y1, zf - dz], [x1, y1, zf - dz]], [0, 0, q], col);
      if (q > 0) { face(-2.6, .9, .85, 2.5, PANE); face(1.2, 2.3, .14, 2.45, PANE); for (const v of [-1.45, -.3]) face(v - .03, v + .03, .85, 2.5, WHITE, .01); T.box(-.85, .78, zf + .15, 3.6, .06, .3, STONE); } else face(-1.5, 1.5, 1.2, 2.4, PANE);
      const zs = q * (d / 2 + .3 + .012), a = 1.35 * q; word(o, T, [[-a, h + .02, zs], [a, h + .02, zs], [a, h + .48, zs], [-a, h + .48, zs]], [0, 0, q], RED, BOOTH_UV, 1, y);
    }
    for (const q of [-1, 1]) { const xs = q * (w / 2 - .1 + .012), e = [[xs, 1.1, .9], [xs, 1.1, -.9], [xs, 2.4, -.9], [xs, 2.4, .9]]; T.quad(q > 0 ? e : e.reverse(), [q, 0, 0], PANE); }
    shade(x, y, z, yaw, w - .3, h + .4, d - .3, WHITE); block(T, 0, 0, w, d, y + h + .56); used.push([x, z, 4]);
  }
}
