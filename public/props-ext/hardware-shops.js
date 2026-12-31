// Hardware and building supply shops (철물점, 건재상, 공구상, 페인트): the crammed open front. They stood behind the same glass front,
//   waiting room and pot plants as an office. Now the whole width is open under a rolled up shutter: shelves to the ceiling on three sides
//   with paint cans, boxes, hoses and tools, a rack in the middle, cement sacks, big square tins, a bundle of pipes, buckets and coils
//   hanging from the ceiling. On the pavement, where it leaves room: a stand with pipes, brooms and shovels, a ladder on the pier with
//   stacked pails, sacks on a pallet, a pile of paint cans, and pails, coils and dustpans hanging under the shutter housing.
//   After dark six in seven have the shutter down and everything taken in.
//   Who: real shops of the map whose sign hangs over a bay on the ground floor and whose name says the trade. The sign stays as it is.
//   Estimates (추정): that such a shop is one open bay, everything in it and before it, colours, sizes, amounts and the hours.
//   Drawing: garages.js does all the work, this file holds what is of this trade: the names, what is seen inside (shader, kind HARDWARE of
//   workshop-fronts.js) and the shapes outside (paint of the parked motorbikes). +0 draw calls, +0 textures.
const HARD = /철물|건재|공구|페인트/;
// dealers in dried herbs are called 건재 too; group buying is 공구; and the rest only sounds like it
const NOT = /GS25|편의점|운수|한약|약업|약초|한방|인삼|약재|제약|한의|일공구|공구[:우]|플레이|면세|과일|[슈수]퍼|카페|커피|네일|학원|교습|인테리어디자인|바디|페이스|사무|협회|조합|주차|현장|게임|아트센|자동차|카페인트|오토/;
/** A real shop of this trade by name and sign category (1 retail, 4 services)? */
export const hardwareOf = (name, cat) => (cat === 1 || cat === 4) && HARD.test(name) && !NOT.test(name);

// Helpers for the view into the shop. p in metres along a wall and up from the floor, s a number of the wall, wide the size of a pixel.
export const HARDWARE = `
const vec3 HW_TONE[8]=vec3[8](vec3(.27,.20,.125),vec3(.36,.36,.34),vec3(.045,.10,.22),vec3(.30,.045,.03),vec3(.36,.25,.035),vec3(.05,.16,.10),vec3(.36,.13,.03),vec3(.045,.047,.05));
vec3 hwTone(float k){return HW_TONE[int(dot(step(vec4(.17,.32,.46,.60),vec4(k)),vec4(1.))+dot(step(vec3(.70,.82,.91),vec3(k)),vec3(1.)))];}
vec3 hwShelf(vec2 p,float s,float wide){
float y=(p.y-.05)/.40,row=floor(y),f=fract(y)*.40,b=floor(p.x/.92+s*7.),k=trH(vec2(b+s*13.,row+3.)),near=1.-smoothstep(.02,.09,wide);
vec3 m=vec3(.035,.034,.032),mean=mix(vec3(.13,.11,.09),hwTone(fract(k*17.)),.35);
if(k<.33){
// paint cans: tin with a coloured paper band
float c=p.x/.185,x=fract(c)-.5,h=trH(vec2(floor(c)+s*5.,row)),r=.46-abs(x);
float in_=step(0.,r)*step(f,.27);
m=mix(m,mix(vec3(.34,.345,.35),hwTone(h),jIn(.095-abs(f-.13),wide))*(1.15-2.6*x*x),in_);
}else if(k<.52){
// cartons and small parts boxes, not all of one height
float c=p.x/.25,x=abs(fract(c)-.5),h=trH(vec2(floor(c)+s*3.,row+9.));
vec3 t=mix(vec3(.25,.185,.115),hwTone(fract(h*7.)),step(.62,h));
t=mix(t,vec3(.42,.41,.38),jIn(.028-abs(f-.09),wide)*step(x,.26)*step(.3,h));
t*=1.-.4*jIn(.005-abs(f-.13),wide);
m=mix(m,t,step(x,.48)*step(f,.16+.15*fract(h*5.)));
}else if(k<.73){
// coiled hose and cable
float c=p.x/.31;vec2 q=vec2((fract(c)-.5)*.31,f-.16);
float h=trH(vec2(floor(c)+s,row+5.)),r=length(q);
vec3 t=h<.3?vec3(.03,.16,.07):h<.5?vec3(.38,.13,.02):h<.7?vec3(.05,.12,.27):h<.85?vec3(.33,.31,.27):vec3(.03);
m=mix(m,t*(.72+.5*abs(sin(r*170.))*near),jIn(.145-r,wide)*jIn(r-.055,wide));
}else if(k<.94){
// tools on a board: handles and heads
float c=p.x/.085,x=abs(fract(c)-.5)*.085,h=trH(vec2(floor(c),row+s*9.));
m=vec3(.21,.18,.13);
m=mix(m,h<.4?vec3(.32,.035,.025):h<.6?vec3(.36,.26,.03):h<.8?vec3(.17,.10,.05):vec3(.03),step(x,.013)*step(.05,f)*step(f,.23));
m=mix(m,vec3(.30,.31,.32),step(x,.030)*step(.23,f)*step(f,.27+.05*h));
}else{
// bottles and spray cans
float c=p.x/.068,x=fract(c)-.5,h=trH(vec2(floor(c)+s*2.,row+1.));
m=mix(m,hwTone(fract(h*3.))*(1.1-2.4*x*x),step(abs(x),.42)*step(f,.21));
m=mix(m,vec3(.40),step(abs(x),.2)*step(.21,f)*step(f,.25));
}
m=mix(mean,m,near);
m*=1.-.55*smoothstep(.24,.40,f);
m=mix(m,vec3(.30,.31,.30),jIn(.016-abs(f-.012),wide));
float up=fract(p.x/.92+s*7.);
m=mix(m,vec3(.24,.25,.25),jIn(.014-min(up,1.-up)*.92,wide));
return m;
}
bool hwBox(int i,float s,float hw,out vec3 c,out vec3 h){
if(i==0){c=vec3(-s*.12,.78,3.0);h=vec3(.36,.78,1.15);}
else if(i==1){c=vec3(s*(hw-.36),.42,1.0);h=vec3(.33,.42,.48);}
else if(i==2){c=vec3(-s*(hw-.30),.54,.95);h=vec3(.27,.54,.42);}
else if(i==3){c=vec3(s*(hw-.62),.24,1.95);h=vec3(.30,.24,.38);}
else if(i==4){c=vec3(-s*(hw-.50),1.12,1.72);h=vec3(.13,1.12,.14);}
else {c=vec3(s*(hw-.85),.5,4.1);h=vec3(.55,.5,.26);}
return i<6;
}
vec3 hwSkin(int i,vec3 b,vec3 bs,vec3 nn,float sd,float wide,out vec4 shelf){
shelf=vec4(0.);
float side=abs(nn.x)>.5?b.z:b.x,y=b.y+bs.y;
if(i==0){if(nn.y>.5)return hwTone(trH(floor(b.xz*vec2(6.,5.))+sd*40.))*.8;shelf=vec4(side+3.,y,sd*3.+abs(nn.x),1.);return vec3(0.);}
if(i==1||i==3){
// cement, mortar and plaster in paper sacks, each layer a little out of line
float l=y/.125,n=floor(l),u=(side+.07*sin(n*2.4+sd*9.))/.62+.5*mod(n,2.),e=min(fract(l),1.-fract(l))*.125;
vec3 m=i==1?vec3(.36,.335,.285):vec3(.42,.415,.39);
m=mix(m,trH(vec2(n,sd*50.))<.5?vec3(.05,.12,.26):vec3(.30,.05,.035),jIn(.026-abs(fract(l)-.5)*.125,wide)*step(abs(fract(u)-.5),.22)*step(.4,trH(vec2(n+7.,floor(u)+sd*70.)))*.55);
m*=(.55+.45*smoothstep(0.,.045,min(e,(.5-abs(fract(u)-.5))*.62)))*vec3(.86,.83,.78);
return nn.y>.5?vec3(.36,.335,.285)*(.8+.3*trN(b.xz*9.)):m*(.8+.3*trN(vec2(side,y)*7.));
}
if(i==2){
// 18 litre square tins, two and a half high
vec2 g=vec2(side/.26,y/.36);float h=trH(floor(g)+floor(sd*90.));vec2 f=(.5-abs(fract(g)-.5))*vec2(.26,.36);
vec3 m=mix(vec3(.37,.375,.37),h<.5?vec3(.06,.13,.25):h<.75?vec3(.30,.30,.28):vec3(.34,.10,.04),jIn(min(f.x-.022,f.y-.055),wide));
m*=1.-.7*jIn(.007-min(f.x,f.y),wide);
return nn.y>.5?vec3(.33,.335,.33)*(1.-.6*jIn(.03-abs(length(fract(b.xz/.26)-.5)*.26-.05),wide)):m;
}
if(i==4){float x=abs(fract(side/.052)-.5);return mix(vec3(.24,.25,.26),trH(vec2(floor(side/.052),sd*30.))<.3?vec3(.36,.36,.33):vec3(.20,.215,.23),.7)*(1.1-1.9*x*(1.-smoothstep(.01,.04,wide)));}
if(y<=.94)shelf=vec4(side+7.,y*.9,sd*11.,.8);
return vec3(.29,.22,.15);
}
// What hangs in one sheet across the shop: x along, y down from the rail. a = covered
vec4 hwHang(vec2 q,float s,float wide){
float c=q.x/.34+s,n=floor(c),k=trH(vec2(n,s*31.)),x=(fract(c)-.5)*.34,y=q.y-.10-.12*fract(k*9.),a;
vec3 m=hwTone(.32+.6*fract(k*5.));
if(k<.38){float w=.125-.10*y;a=jIn(min(w-abs(x),min(y,.23-y)),wide);m*=(1.2-34.*x*x)*(1.-.4*jIn(.012-abs(y-.03),wide));}
else if(k<.68){float r=length(vec2(x,y-.14));a=jIn(min(.135-r,r-.07),wide);m*=.75+.4*abs(sin(r*160.))*(1.-smoothstep(.01,.03,wide));}
else if(k<.86){a=max(jIn(min(.018-abs(x),min(y,.16-y)),wide),jIn(min(.12-abs(x),min(y-.16,.34-y)),wide));}
else a=0.;
a=max(a,step(k,.86)*jIn(.006-abs(x),wide)*step(q.y,.2)*step(0.,q.y)*min(1.,.012/wide));
a=max(a,jIn(.014-abs(q.y),wide));
if(q.y<.02)m=vec3(.10);
return vec4(m,a);
}
`;

// Outside. Local x along the wall, z out of it, metres. Faces of colour 1 take the instance colour.
const PAINT = [1, 1, 1], STEEL = [.25, .255, .26], ZINC = [.40, .41, .41], DARK = [.04, .042, .045], WOOD = [.27, .18, .10], PVC = [.22, .235, .245], PALE = [.42, .41, .37], PAPER = [.36, .33, .28], GREEN = [.035, .16, .06], BLUE = [.05, .11, .25], RED = [.30, .04, .028], YELLOW = [.36, .24, .04];
const sides = lv => [6, 10, 12][lv];
// Coiled hose standing upright, r to the middle of the bundle, t half its thickness
const coil = (k, x, y, z, r, t, n, c) => k.lathe(x, y, z, [[r - t, 0], [r, -t], [r + t, 0], [r, t], [r - t, 0]], n, c, { axis: 'z', caps: '', smooth: false });
// Stand of angle steel with pipes, rods, brooms and shovels, leaning back a little
export function stand(k) {
  const w = .38, d = [.16, .54], n = k.lv ? 5 : 4;
  for (const s of [-1, 1]) for (const z of d) k.box(s * w - .015, s * w + .015, 0, z === d[0] ? 1.02 : .66, z - .015, z + .015, STEEL, 'b');
  for (const [y, z] of [[.64, d[1]], [.98, d[0]], [.10, d[1]]]) k.box(-w, w, y, y + .03, z - .012, z + .012, STEEL, 'lr');
  if (k.lv) for (const s of [-1, 1]) k.box(s * w - .012, s * w + .012, .64, .67, d[0], d[1], STEEL, 'kf');
  k.box(-w, w, .07, .10, d[0], d[1], DARK, k.lv ? '' : 'b');
  const P = [[-.31, .035, 1.86, PVC], [-.25, .024, 2.02, PVC], [-.185, .035, 1.78, PALE], [-.12, .017, 2.08, STEEL], [-.07, .024, 1.92, PVC]];
  for (const [x, r, h, c] of P) k.rod([x, .1, .47], [x + (x + .2) * .12, h, .25], r, n, c, { smooth: k.lv > 1, caps: k.lv > 0 });
  if (k.lv) for (const [x, r, h, c] of [[-.28, .02, 1.7, STEEL], [-.21, .017, 1.95, PALE], [-.15, .03, 1.62, PVC]]) k.rod([x, .1, .34], [x, h, .2], r, n, c, { caps: true });
  // two brooms and two shovels, heads up
  [[.03, 1.32, 0], [.13, 1.40, 1], [.22, 1.30, 0], [.32, 1.36, 1]].forEach(([x, h, shovel], i) => {
    k.rod([x, .1, .46], [x, h, .3], .014, n, WOOD);
    if (shovel) k.at(x, h, .3, k => { k.face([[-.03, 0, .01], [.03, 0, .01], [.105, .07, .0], [.105, .24, .0], [0, .31, .02], [-.105, .24, .0], [-.105, .07, .0]], i > 1 ? [.05, .055, .06] : RED); k.face([[-.03, 0, .0], [-.105, .07, -.01], [-.105, .24, -.01], [0, .31, .01], [.105, .24, -.01], [.105, .07, -.01], [.03, 0, .0]], DARK); }, { rx: -.14 });
    else k.at(x, h, .3, k => { k.box(-.10, .10, 0, .05, -.02, .02, PAINT); k.prism([[-.10, .05], [.10, .05], [.135, .22], [-.135, .22]], 'z', -.022, .022, i ? GREEN : YELLOW); }, { rx: -.14, ry: .5 - i * .3 });
  });
}
// Pails or basins stacked upside down: each shows its rim and a strip of its side. prof: rim radius, foot radius, height of the last
function stack(k, x, z, r, r1, h, n, step, y = 0) {
  const m = sides(k.lv), slope = (r - r1) / h;
  if (!k.lv) { k.lathe(x, y, z, [[r, 0], [r, step * (n - 1)], [r1, step * (n - 1) + h]], m, PAINT); return; }
  for (let i = 0; i < n; i++) { const b = y + i * step, t = i < n - 1 ? step : h; k.lathe(x, b, z, [[r + .012, 0], [r + .012, .018], [r, .018], [r - slope * t, t]], m, PAINT, { caps: i === n - 1 ? '1' : '' }); }
  if (k.lv > 1) k.lathe(x, y + (n - 1) * step + h, z, [[r1 - .012, 0], [r1 - .012, .006]], m, DARK);
}
// Aluminium ladder against the pier, pails and basins before it
export function ladder(k) {
  const foot = .36, top = .09, H = 1.98, n = k.lv ? 7 : 5;
  for (const s of [-1, 1]) k.at(-.12 + s * .19, 0, foot, k => k.box(-.012, .012, 0, H, -.03, .03, ZINC, 'b'), { rx: -Math.atan((foot - top) / H) });
  for (let i = 1; i <= n; i++) { const y = H * i / (n + .6), z = foot + (top - foot) * y / H; k.box(-.30, .06, y - .012, y + .012, z - .022, z + .022, ZINC, k.lv ? 'lr' : 'lrk'); }
  stack(k, .25, .46, .15, .105, .26, 5, .062);
  stack(k, -.16, .56, .20, .145, .15, 6, .035);
}
// Sacks of cement on a pallet, a few tins on top
export function sacks(k) {
  const w = .40, z0 = .10, z1 = .64;
  for (const x of [-.36, 0, .36]) k.box(x - .045, x + .045, 0, .09, z0, z1, WOOD, 'b');
  k.box(-w - .02, w + .02, .09, .115, z0 - .02, z1 + .02, WOOD);
  const L = k.lv ? 5 : 1, h = .12;
  for (let i = 0; i < L; i++) {
    const y = .115 + i * h, H = k.lv ? h : h * 5, o = k.lv ? Math.sin(i * 2.4) * .012 : 0, b = k.lv ? .028 : .02;
    for (const s of [-1, 1]) {
      const x = s * .2 + o, a = .197;
      // rounded edges all round: a waist band and two sloping rims
      const ring = (q, yy) => [[x - a + q, yy, z1 - q], [x + a - q, yy, z1 - q], [x + a - q, yy, z0 + q], [x - a + q, yy, z0 + q]];
      const R = [ring(b, y), ring(0, y + b), ring(0, y + H - b), ring(b, y + H)];
      for (let j = 0; j < 3; j++) for (let e = 0; e < 3; e++) { const f = e === 2 ? 3 : e; k.face([R[j][f], R[j][(f + 1) % 4], R[j + 1][(f + 1) % 4], R[j + 1][f]], j === 1 ? PAPER : PAPER.map(v => v * (j ? .92 : .55))); }
      if (i === L - 1) k.face(R[3], PAPER);
      if (k.lv) k.plate(x - .12, x + .12, y + .038, y + .082, z1 + .002, i % 2 ? BLUE : RED);
    }
  }
  const top = .115 + 5 * h;
  for (const [x, z, c] of [[-.22, .28, 0], [.03, .24, 1], [.25, .30, 0]]) { k.box(x - .115, x + .115, top, top + .34, z - .115, z + .115, ZINC, 'b'); if (k.lv) { k.box(x - .117, x + .117, top + .05, top + .27, z - .1, z + .117, c ? PAINT : BLUE, 'tbk'); k.rod([x - .06, top + .355, z], [x + .06, top + .355, z], .008, 4, DARK); } }
}
// Paint cans piled up, a coil of hose leaning on them
export function cans(k) {
  const m = sides(k.lv), C = [PALE, PAINT, PALE, ZINC, BLUE, PALE, RED];
  const can = (x, y, z, i) => k.lathe(x, y, z, k.lv > 1 ? [[.088, 0], [.088, .05], [.088, .14], [.088, .172], [.092, .19], [.08, .184]] : k.lv ? [[.09, 0], [.09, .05], [.09, .14], [.09, .19]] : [[.09, 0], [.09, .19]], k.lv ? m - 2 : m, k.lv ? [ZINC, C[i % 7], ZINC, ZINC, STEEL].slice(0, k.lv > 1 ? 5 : 3) : C[i % 7]);
  let i = 0;
  for (let y = 0; y < 3; y++) for (let x = 0; x < 4 - (y > 1); x++) can((x - (3 - (y > 1)) / 2) * .19, y * .192, y < 2 ? .36 : .30, i++ * 3 + y);
  k.box(-.35, .35, 0, .38, .08, .27, ZINC, 'bk');
  k.at(.16, .235, .565, k => {
    if (k.lv > 1) { coil(k, 0, 0, -.02, .19, .025, 20, GREEN); coil(k, 0, 0, .02, .175, .025, 20, GREEN); } else coil(k, 0, 0, 0, .18, .04, [7, 12][k.lv], GREEN);
  }, { rx: -.22 });
}
// What hangs from a bar under the shutter housing. y = 0 is the bar, everything ends DROP below it
export const DROP = .46, HANG = 1.2;
export function hanging(k) {
  const m = [6, 8, 12][k.lv], z = .30;
  k.rod([-HANG / 2, 0, z], [HANG / 2, 0, z], .012, 4, STEEL);
  for (const s of [-1, 1]) k.box(s * .5 - .01, s * .5 + .01, -.01, .012, .03, z, STEEL, 'k');
  const pail = (x, r, h, c, d) => {
    k.lathe(x, -d - h, z, k.lv ? [[r * .74, 0], [r, h - .02], [r + .012, h - .02], [r + .012, h]] : [[r * .74, 0], [r, h]], m, c, { caps: '0' });
    k.down(x, -d - .03, z, r * .96, m, DARK);
    if (k.lv) k.pipe([[x - r, -d, z], [x - r * .5, -d * .3, z], [x, 0, z], [x + r * .5, -d * .3, z], [x + r, -d, z]], .005, 3, DARK);
  };
  pail(-.45, .13, .24, PAINT, .14); pail(.12, .115, .21, BLUE, .15);
  // coil of hose
  if (k.lv > 1) { coil(k, -.17, -.15, z - .015, .125, .02, 18, YELLOW); coil(k, -.17, -.155, z + .015, .11, .018, 18, YELLOW); } else coil(k, -.17, -.15, z, .115, .03, [6, 10][k.lv], YELLOW);
  // dustpan with a long handle, watering can
  k.rod([.33, -.01, z], [.33, -.25, z], .009, 4, DARK); k.box(.22, .44, -.44, -.25, z - .012, z + .012, RED);
  if (k.lv) { k.box(.22, .235, -.44, -.27, z, z + .05, RED); k.box(.425, .44, -.44, -.27, z, z + .05, RED); }
  k.lathe(.53, -.34, z, [[.06, 0], [.06, .16], [.035, .18]], m, GREEN, { caps: '01' });
  if (k.lv) k.pipe([[.50, -.2, z], [.53, -.02, z], [.56, -.2, z]], .006, 3, DARK);
}
export const SHAPES = [[stand], [ladder], [sacks], [cans], [hanging]];
// Half width, depth and height of each
export const SIZE = [[.42, .58, 1.3], [.42, .78, .9], [.44, .68, 1.05], [.39, .68, .58], [HANG / 2, .46, 0]];
export const WAY = 1.5; // metres of the opening that always stay free
/** What stands before a shop w metres wide: [shape, middle along the wall, side], from the piers inwards. q: the shop's own number */
export function layout(w, q) {
  const out = [], edge = .08, order = [[0, 1], [2, 3], [3, 1], [0, 2]][Math.floor(q * 97) % 4], more = [0, 1, 2, 3].filter(i => !order.includes(i)), used = [edge, edge];
  if (q * 5 % 1 < .5) order.reverse();
  for (const [i, k] of [...order, ...more].entries()) {
    const s = i % 2, h = SIZE[k][0];
    if (w - used[0] - used[1] - h * 2 < WAY) continue;
    out.push([k, s ? w - used[1] - h : used[0] + h, s ? 1 : -1]); used[s] += h * 2 + .06;
  }
  const n = Math.floor((w - .5) / HANG);
  for (let i = 0; i < n; i++) out.push([4, w / 2 + (i - (n - 1) / 2) * HANG, 0]);
  return out;
}
