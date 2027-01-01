// Laundries: what is seen through their shop window. They showed a waiting room with a desk, chairs and pot plants, or a cafe.
//   Cleaners (세탁소): rows of clothes in clear plastic on rails under the ceiling, a second lot on the back wall, an ironing table with the
//   iron on its steam hose, a sewing machine on a small table at the window, a counter.
//   Coin laundries (빨래방): white rooms with two storeys of round machine doors along the back and one side, a folding table and a bench.
//   They are lit all night and never have the shutter down.
//   Who: real shops of the map whose sign hangs over a bay on the ground floor and whose name says the trade. Names are never written here.
//   Estimates (추정): which of the two a name stands for, everything in the room, its sizes, colours and light, and that all coin laundries
//   are open at night.
//   Drawing: the shop front stays as it is, with its door, frames, awning, sign and letters. Only the room behind the glass is new: one
//   instance in the mesh of facade-relief.js, OFF in front of the painted glass and behind the door leaf, drawn with the view ray. Beyond
//   the reach of that module the painted room remains. +0 draw calls, +0 textures, 10 triangles a shop.
import { sample } from './facade-relief.js';
import { bayKey } from './cafe-fronts.js';
import { HEIGHT, shopFronts } from './shop-frames.js';
import { DISTRICTS } from './storefronts.js';

const WASH = /세탁|[크클]리닝|크리닝|크린토피아|빨래|런드리|런드렛|코인워시|^워시|워시(큐|팡팡|엔조이|피플|프렌즈|쿱|앤|테리아|존|24|365)/;
const COIN = /빨래|코인|셀프|무인|런드리|런드렛|^워시|워시(큐|팡팡|엔조이|피플|프렌즈|쿱|앤|테리아|존|24|365)/;
// car washes, house cleaning, wholesale plants, machines
const NOT = /카워시|세차|불스원|왁스|버블워시|카시트|유모차|중개|오피스|전문|청소|에어컨|세탁기|계단|실내|홈크리닝|건물|입주|피자|학원|카페|커피|공장|부품|기계|노래|게임|워시(룸|드|콤)|치과|피부|스케일링|네일/;
/** 0 cleaner, 1 coin laundry, -1 neither. By name and sign category (1 retail, 4 services, 5 other) */
export function laundryOf(name, cat) {
  if (cat !== 1 && cat !== 4 && cat !== 5 || !WASH.test(name) || NOT.test(name)) return -1;
  return COIN.test(name) ? 1 : 0;
}

export const OFF = .006, CODE = 80, SIDE = .205, TOP = 3.045; // metres: before the wall, edge of the stone jamb, upper edge of the glass
/** Windows of one tile that are a laundry's. The arguments are those of garageFronts, taken: bays with a front of another kind (Maps by bayKey) */
export function* laundryFronts(geometry, signs, tx, tz, porches = [], taken = []) {
  const out = new Map(), { position, normal, uv } = geometry?.attributes || {};
  const mine = (signs || []).filter(s => s[7] === 1 && laundryOf(s[3], s[4]) >= 0 && !DISTRICTS.some(({ box: b }) => s[0] > b[0] && s[0] < b[1] && s[1] > b[2] && s[1] < b[3]));
  if (!mine.length || !position?.array?.length || !normal?.array?.length || !uv?.array?.length) return out;
  yield;
  let n = 0;
  for (const f of shopFronts(position.array, normal.array, uv.array, (tx + .5) * 500, (tz + .5) * 500, 400)) {
    if (!(++n & 63)) yield;
    const [x, z, rx, rz, nx, nz, y, height, width, first, dir, bays, seed, row, quad] = f, ky = height / HEIGHT;
    if (width < 2.4) continue;
    for (const s of mine) {
      const dx = s[0] - x, dz = s[1] - z, i = Math.floor((dx * rx + dz * rz) / width), key = bayKey(f, i);
      if (i < 0 || i >= bays || out.has(key) || Math.abs(dx * nx + dz * nz) > 1.2 || s[5] * nx + s[6] * nz < .9 || s[2] < y + 2 || s[2] > y + height || taken.some(m => m?.has(key))) continue;
      const cx = x + rx * width * (i + .5), cz = z + rz * width * (i + .5), bay = first + i * dir, coin = laundryOf(s[3], s[4]);
      if (porches.some(p => Math.hypot(p[0] - cx, p[1] - cz) < p[2] + width / 2)) continue;
      const day = sample(seed, bay, 29);
      if (!coin && day <= .05) continue; // closed today, see shuttered() in shop-frames.js
      out.set(key, { x: x + rx * (width * i + SIDE), z: z + rz * (width * i + SIDE), rx, rz, nx, nz, w: width - SIDE * 2, cx, cz, y, ky, coin, odd: ((bay % 2) + 2) % 2, light: sample(seed, bay, 31) >= .61 ? 1 : 0,
        day: Math.min(.98, day), lit: Math.min(.98, sample(seed, bay, row)), q: (Math.floor(sample(seed, bay, 151) * 497) + .5) / 512, open: quad * 4 + (dir > 0 ? i : bays - 1 - i) });
    }
  }
  return out;
}
/** Windows whose middle lies in the square [cx, cx + size), as instances of facade-relief.js (nx, nz and 24 numbers) */
export function laundryPieces(bays, cx, cz, size, emit) {
  for (const g of bays.values()) {
    if (g.cx < cx || g.cx >= cx + size || g.cz < cz || g.cz >= cz + size) continue;
    emit(g.nx, g.nz, g.x, g.z, g.rx * g.w, g.rz * g.w, g.y, g.y + TOP * g.ky, -OFF, 1e4, .06, .5, .06, .5, .4, .4, .38, 0, .2, .2, .2, CODE + g.coin + g.q, -1 - g.odd - g.light * 2, -1 - g.lit, -1 - g.day, 1);
  }
}
// Middles of the coin laundries of all loaded tiles, for the shutters of props/shop-fronts.js
export const coins = { rev: 0, on: false, tiles: new Map(),
  show(on) { if (on !== this.on) { this.on = on; if (this.tiles.size) this.rev++; } },
  set(tile, bays) { const l = [...bays?.values() || []].filter(g => g.coin); if (!l.length && !this.tiles.has(tile)) return; if (l.length) this.tiles.set(tile, l); else this.tiles.delete(tile); this.rev++; },
  at(x, z) { if (this.on) for (const t of this.tiles.values()) for (const g of t) { const u = x - g.cx, v = z - g.cz; if (Math.abs(u * g.rx + v * g.rz) < g.w / 2 + .2 && Math.abs(u * g.nx + v * g.nz) < 1.2) return true; } return false; },
};

// Helpers, metres. A row of clothes on a rail seen from the side of the shoulders: x along the rail, y down from it. a = covered
export const LAUNDRY_KIT = `
vec4 laRow(vec2 q,float s,float wide){
float c=q.x/.125+s*7.,n=floor(c),x=(fract(c)-.5)*.125,h=trH(vec2(n,s*37.)),h2=trH(vec2(n+3.,s*11.));
float len=.72+.42*h2+(h>.9?.25:0.),near=1.-smoothstep(.012,.05,wide),y=q.y-.10;
vec3 m=h<.20?vec3(.035,.04,.06):h<.34?vec3(.30,.30,.29):h<.46?vec3(.045,.045,.047):h<.58?vec3(.12,.125,.135):h<.68?vec3(.27,.21,.14):h<.76?vec3(.16,.035,.04):h<.86?vec3(.09,.15,.24):vec3(.36,.355,.33);
// the shoulder slopes away, the sleeve hangs before the body
float w=.060-.034*smoothstep(.13,0.,y)-.008*h2;
float a=mix(.9,jIn(w-abs(x),wide),near)*jIn(y,wide)*jIn(len+.07-y,wide);
m*=1.-(.55*smoothstep(.016,.058,abs(x))+.18*step(.0,x)*step(x,.008))*near;
m=mix(m,vec3(.15,.15,.15),(1.-near)*.35);
// clear plastic over most of them: a milky veil, bright folds, and a hem below the cloth
float film=step(.22,fract(h*13.));
m=mix(m,vec3(.42,.44,.45),film*(.10+.36*near*smoothstep(.62,.95,trN(vec2(n*5.+x*38.,y*2.+h*9.)))));
m=mix(m,vec3(.33,.35,.355),film*step(len,y)*.75);
m=mix(m,vec3(.02),(1.-jIn(w-.004-abs(x),wide))*near*.5);
// wire hook
a=max(a,jIn(.004-abs(x),wide)*step(0.,q.y)*step(q.y,.12)*min(1.,.008/wide));
float rail=jIn(.015-abs(q.y),wide);
return vec4(mix(m,vec3(.42,.43,.43),rail),max(a,rail));
}
// One finished garment facing the street. q: x from its middle, y down from the hook. Jacket with lapels, shirt or dress, in plastic
vec4 laFront(vec2 q,float k,float wide){
float y=q.y-.13,ax=abs(q.x),L=k<.4?.80:k<.75?.74:1.05,sh=.235-.0*y,body=.185+(k<.75?.0:.09*smoothstep(.3,1.,y))-.02*sin(y*5.);
float slope=y-.32*max(ax-.045,0.);
float a=jIn(min(sh-ax,min(slope,body-ax+.06*step(ax,sh)*step(y,.62))),wide)*jIn(L-y,wide);
vec3 m=k<.2?vec3(.035,.045,.085):k<.4?vec3(.10,.10,.11):k<.6?vec3(.40,.40,.395):k<.75?vec3(.20,.27,.36):vec3(.23,.055,.07);
m*=1.-.45*jIn(.006-abs(ax-.165-.02*y),wide)*step(.10,y); // sleeve before the body
m*=.82+.3*trN(vec2(q.x*14.,y*2.5+k*40.));
if(k<.4){float v=.075*(1.-y/.34);m=mix(m,vec3(.42,.42,.41),jIn(v-ax,wide)*step(y,.34));m=mix(m,m*.45,jIn(.006-abs(ax-v-.03*step(y,.3)),wide)*step(y,.36));}
else if(k<.75){m*=1.-.4*jIn(.004-ax,wide);m=mix(m,vec3(.02),jIn(.03*(1.-y/.06)-ax,wide)*step(y,.06));}
// the bag: wider than the garment, longer, open at the foot, with a few long folds
float bag=jIn(min(.262-ax,min(slope+.02,L+.16-y)),wide),fold=smoothstep(.60,.9,trN(vec2(q.x*21.+k*30.,y*1.3)));
m=mix(mix(vec3(.30,.315,.32),m,a),vec3(.46,.48,.49),(.10+.38*fold)*bag);
float hook=max(jIn(.005-abs(length(q-vec2(.0,.03))-.028),wide),jIn(.004-ax,wide)*step(.055,q.y)*step(q.y,.14));
return vec4(m,max(max(a,bag*(.30+.4*fold)),hook));
}
// Round doors of washers below and dryers above. p along the wall and up. em = light of the displays
vec3 laDoors(vec2 p,float s,float wide,out float em){
vec2 c=vec2(p.x/.70+s,(p.y-.08)/.98),n=floor(c),f=(fract(c)-.5)*vec2(.70,.98);
float up=step(.5,n.y),h=trH(n+floor(s*90.)),r=length(f-vec2(0.,mix(.02,-.03,up)));
em=0.;
if(p.y>2.04||p.y<.08){return p.y<.08?vec3(.06):s<.35?vec3(.045,.16,.30):s<.65?vec3(.05,.26,.24):vec3(.42,.30,.04);}
vec3 m=s*7.-floor(s*7.)<.6?vec3(.44,.45,.455):vec3(.30,.31,.32);
m*=1.-.75*jIn(.006-min(.35-abs(f.x),.49-abs(f.y)),wide);
// control panel over the door, small lit display
float pn=jIn(min(.31-abs(f.x),.055-abs(f.y-.40)),wide);
m=mix(m,vec3(.05,.06,.075),pn);
float dp=jIn(min(.055-abs(f.x-.16),.022-abs(f.y-.40)),wide);
em=dp*.8;m=mix(m,h<.6?vec3(.05,.35,.40):vec3(.45,.10,.04),dp);
m=mix(m,vec3(.40,.35,.10),jIn(.018-length(f-vec2(-.17,.40)),wide));
// ring, seal, glass, and the washing behind it
float R=mix(.245,.27,up);
m=mix(m,vec3(.50,.51,.515)*(.7+.5*smoothstep(-.2,.25,f.y)),jIn(R-r,wide));
m=mix(m,vec3(.03),jIn(R-.045-r,wide));
vec3 in_=vec3(.055,.06,.065)+vec3(.10)*smoothstep(-.05,.2,f.y-f.x*.6)*step(.5,fract(r*19.));
if(h>.45){float w=trN(f*9.+h*50.);in_=mix(in_,w<.45?vec3(.07,.12,.24):w<.6?vec3(.42,.41,.38):vec3(.30,.09,.08),jIn(-.02+.10*w-f.y,wide));}
m=mix(m,in_,jIn(R-.065-r,wide));
m+=vec3(.16)*jIn(.022-abs(length(f-vec2(.05,-.06))-R*.98),wide*3.)*step(r,R-.07);
return m;
}
`;
// Fragment part, before the workshops' (WORKS). p: metres from the lower left corner of the bay, in the numbers of the shop shader.
export const LAUNDRY = `
if(vJoin.w>79.5){
float code=vJoin.w-80.,coin=step(1.,code),sd=(floor(fract(code)*512.)+.5)/512.,fl=floor(-vJoin.x-.5),odd=mod(fl,2.),pale=step(1.5,fl),ky=vPane.w/3.045,rate=uWindowRates.w;
float kd0=smoothstep(.2,.92,uNight);
if(coin<.5&&uNight>.85&&(-vJoin.z-1.<=.22-.17*smoothstep(.8,.92,rate)||-vJoin.y-1.>rate*(.26+.74*kd0*kd0)))discard; // the painted shutter
vec2 a=max(fwidth(vPane.xy),vec2(.0008)),p=vec2(vPane.x+.205,vPane.y/ky);
float px=max(a.x,a.y),bw=vPane.z+.41,edge=min(p.x,bw-p.x),fine=1.-smoothstep(.004,.03,px);
// the same frame as painted under it
float dx=mix(bw-1.275,.325,odd),door=step(dx,p.x)*step(p.x,dx+.95),skirt=mix(.295,.026,door);
float fr=jIn(.020-abs(abs(p.x-dx-.475)-.475),px);
fr=max(fr,step(3.65,bw)*jIn(.024-abs(p.x-(bw-1.05)*.5-odd*1.05),px));
fr=max(fr,jIn(.03-abs(p.y-mix(2.355,2.09,door)),px));
fr=max(fr,max(jIn(.026-abs(p.y-skirt-.024),px),jIn(.03-min(edge-.205,3.045-p.y),px)));
float low=jIn(skirt-p.y,px);
vec3 metal=mix(vec3(.046,.053,.058),vec3(.26,.25,.233),pale)*(.75+.3*smoothstep(.1,2.9,p.y)),lit=vec3(0.),m;
vec3 e=normalize(cameraPosition-vR01W);
float en=max(.10,dot(e,rN)),W=bw*.5-.08,Z=coin>.5?2.7:3.9,hi=2.98,em=0.,s=odd>.5?1.:-1.;
vec3 o=vec3(p.x-bw*.5,max(p.y,.01),0.),d=vec3(-dot(e,wT)/en,-e.y/en,1.);
float tx=((d.x>0.?W:-W)-o.x)/(abs(d.x)<1e-4?1e-4:d.x),ty=d.y<0.?-o.y/min(d.y,-1e-4):(hi-o.y)/max(d.y,1e-4),t=min(Z,min(tx,ty));
vec3 h=o+d*t,nn=vec3(0.,0.,-1.);
float wide=px*(1.+t*.25);
if(coin>.5){
vec3 wash=vec3(0.); // the machines that are seen, at the back or along the side: painted once
if(t==Z)wash=vec3(h.xy+vec2(9.,0.),1.);
else if(t==ty){
nn=vec3(0.,d.y<0.?1.:-1.,0.);
vec2 g=(.5-abs(fract(h.xz/.6)-.5))*.6;
m=d.y<0.?vec3(.36,.355,.34)*(1.-.35*jIn(.005-min(g.x,g.y),wide)*min(1.,.01/wide)):vec3(.46);
if(d.y>0.)em=jIn(min(.10-abs(abs(h.x)-W*.45),1.-abs(h.z-1.3)),wide)*2.;
}else{
nn=vec3(-sign(d.x),0.,0.);
if(d.x*s>0.)wash=vec3(h.zy+vec2(4.3,0.),1.);
else{
// price board without a word on it, a change machine
m=mix(vec3(.46,.46,.445),sd<.35?vec3(.045,.16,.30):sd<.65?vec3(.05,.26,.24):vec3(.42,.30,.04),jIn(.10-abs(h.y-1.05),wide));
m=mix(m,vec3(.05,.10,.22)*(1.+2.5*step(.5,fract(h.y*9.))*step(abs(h.z-1.5),.28)),jIn(min(.36-abs(h.z-1.5),.30-abs(h.y-1.75)),wide));
m=mix(m,vec3(.20,.21,.22),jIn(min(.26-abs(h.z-.75),1.55-h.y),wide));
em=jIn(min(.13-abs(h.z-.75),.08-abs(h.y-1.35)),wide)*.6;
}
}
if(wash.z>0.)m=laDoors(wash.xy,sd,wide,em);
}else{
vec3 wall=mix(vec3(.40,.385,.345),vec3(.36,.385,.375),step(.5,fract(sd*3.)));
if(t==ty){
nn=vec3(0.,d.y<0.?1.:-1.,0.);
m=d.y<0.?vec3(.235,.215,.18)*(.8+.3*trN(h.xz*3.)):vec3(.36);
if(d.y>0.)em=jIn(min(.045-abs(h.x),.6-abs(h.z-1.9)),wide)*1.6;
}else{
if(t!=Z)nn=vec3(-sign(d.x),0.,0.);
m=wall*(.8+.25*trN(h.xy*2.));
// clothes along the walls as well: two storeys at the back, one at the sides behind the tables
vec2 q=t==Z?vec2(h.x,h.y>1.42?2.62-h.y:1.36-h.y):vec2(h.z,h.z>1.25?2.42-h.y:-9.);
vec4 g=laRow(q,sd+(t==Z?h.y>1.42?.1:.3:.6),wide);
m=mix(m*(1.-.35*step(0.,q.y)),g.rgb,g.a);
}
}
// Blocks. Cleaner: ironing board, its leg, iron, table, machine foot, pillar, arm, needle head, counter, bundles. Coin: table top, its foot, bench, basket.
for(int i=0;i<10;i++){
vec3 c,b;
if(coin>.5){
if(i>3)break;
c=i==0?vec3(-s*.25,.80,1.25):i==1?vec3(-s*.25,.39,1.25):i==2?vec3(-s*(W-.55),.42,.42):vec3(-s*.05,.92,1.2);
b=i==0?vec3(.55,.025,.33):i==1?vec3(.42,.38,.20):i==2?vec3(.45,.03,.17):vec3(.19,.09,.14);
}else{
float x1=-s*(W-.62),x2=s*(W-1.45);if(bw<3.6)x2=s*.10;
c=i==0?vec3(x1,.84,1.05):i==1?vec3(x1,.40,1.05):i==2?vec3(x1+.18,.915,1.0):i==3?vec3(x2,.72,.55):i==4?vec3(x2,.775,.52):i==5?vec3(x2+.17,.90,.52):i==6?vec3(x2+.02,1.0,.52):i==7?vec3(x2-.14,.92,.52):i==8?vec3(s*.55,.50,2.35):vec3(s*.45,1.10,2.35);
b=i==0?vec3(.56,.045,.19):i==1?vec3(.05,.40,.12):i==2?vec3(.115,.04,.05):i==3?vec3(.42,.02,.24):i==4?vec3(.21,.03,.085):i==5?vec3(.035,.10,.05):i==6?vec3(.18,.04,.045):i==7?vec3(.028,.075,.035):i==8?vec3(.75,.50,.22):vec3(.30,.10,.17);
}
vec3 iv=1./(abs(d)+1e-4)*sign(d+1e-6),x0=(c-b*sign(iv)-o)*iv,x1_=(c+b*sign(iv)-o)*iv;
float t0=max(x0.x,max(x0.y,x0.z)),t1=min(x1_.x,min(x1_.y,x1_.z));
if(t0>0.&&t0<t1&&t0<t){
t=t0;h=o+d*t;em=0.;nn=t0==x0.z?vec3(0.,0.,-1.):t0==x0.y?vec3(0.,-sign(d.y),0.):vec3(-sign(d.x),0.,0.);
vec3 k=h-c;
if(coin>.5)m=i==0?vec3(.46,.455,.44):i==1?vec3(.30,.31,.31):i==2?vec3(.33,.22,.12):mix(vec3(.05,.14,.27),vec3(.42,.41,.39),step(.02,k.y+.03*sin(k.x*30.)));
else m=i==0?mix(vec3(.10,.17,.25),vec3(.42,.42,.40),step(-.005,k.y)):i==1?vec3(.16,.165,.17):i==2?mix(vec3(.38,.385,.39),vec3(.035),step(.004,k.y)):i==3?(nn.y>.5?vec3(.33,.24,.15):vec3(.22,.15,.09)):
i<8?(fract(sd*9.)<.55?vec3(.42,.415,.385):vec3(.03,.032,.034))*(1.-.4*step(.6,abs(k.x)/b.x)*step(float(i),4.5)):i==8?(nn.y>.5?vec3(.35,.30,.24):vec3(.24,.17,.105)*(1.-.4*jIn(.006-abs(fract(k.x/.5)-.5)*.5,wide))):mix(vec3(.42,.43,.43),vec3(.09,.14,.24),step(.4,trH(floor(vec2(k.x*7.,k.y*16.))+sd*20.)));
}
}
if(coin<.5){
// Rails across the shop, the far one first, a way through on the side of the door. Then the steam hose from the ceiling to the iron.
for(int j=1;j>=0;j--){
float z=j==1?2.9:1.75;vec3 l=o+d*z;
if(z<t&&abs(l.x)<W&&l.x*s<(j==1?W*.62:W*.34)){vec4 g=laRow(vec2(l.x,2.60-l.y),sd+float(j)*.37,px*(1.+z*.25));if(g.a>.02){m=mix(m,g.rgb,g.a);if(g.a>.5){t=z;h=l;nn=vec3(0.,0.,-1.);em=0.;}}}
}
// two finished pieces on a short rail at the window, over the sewing machine
vec3 v=o+d*.38;
if(.38<t){
float kx=v.x*s-(W-.34),kn=floor(-kx/.56+.5);
if(kn>=0.&&kn<(bw<3.6?1.5:2.5)&&v.y<2.75){
vec4 g=laFront(vec2(kx+kn*.56,2.42-v.y),fract(sd*7.+kn*.37),px*1.1);
m=mix(m,g.rgb,g.a);if(g.a>.6){t=.38;h=v;nn=vec3(0.,0.,-1.);em=0.;}
}
m=mix(m,vec3(.40,.41,.41),jIn(.011-abs(v.y-2.42),px)*step(-.35-.56*(bw<3.6?1.:2.),kx));
}
vec3 l=o+d*1.;
if(1.<t){
float hx=-s*(W-.62)+.27+.10*sin((l.y-.92)*2.1),ho=jIn(.013-abs(l.x-hx)*.95,px*1.2)*step(.93,l.y);
m=mix(m,vec3(.045,.047,.05),ho*min(1.,.026/px));
// a steam boiler's lamp and the bright plastic bags waiting on the near end of the rail stay out: only what reads from the street
}
}
float zz=h.z+.5,sky=.16+.84*(nn.z<-.5?1.1/(1.+.32*zz*zz):nn.y>.5?1.05/(1.+.30*zz*zz):.75/(1.+.36*zz*zz));
vec3 lamp=coin>.5?vec3(.97,1.,1.):vec3(1.,.97,.88);
float fall=nn.y>.5?1.:nn.y<-.5?.7:.85;
lit=lamp*m*fall*mix(coin>.5?.62:.40,coin>.5?1.05:.85,uNight)+lamp*em*mix(.45,.9,uNight);
vec3 c=min(m*sky,vec3(.7))*.86;
// the pane in front
float g0=(1.-fr)*(1.-low),f=1.-clamp(en,0.,1.);f=.04+.96*f*f*f*f*f;
vec3 gl=skyGlass(e,rN,vR01W,vec3(.4,.46,.5),f,fine,1.+p.y/3.4);
if(uCladding>.5)gl=streetReflection(tR01BrickA,gl,vR01W,rN,fine);
wLight=(lit+gl*.8)*g0;
vec3 stone=vec3(.33,.315,.28)*(.9+.2*trN(p*vec2(5.,9.)));
c=mix(c,stone*.6,low*(1.-door));
c=mix(c,metal,fr);
diffuseColor.rgb=c;
if(g0>.5){wBn=nn;wBh=vec3(h.x,h.y+2.35-3.,h.z-.8);}
wTrim=1.;wRg=mix(.55,.2,g0);wMt=.1*(1.-g0);
stMix=wQb=wQt=0.;wallSlope=vec2(0.);stRelief=0.;stRough=.5;sillProfile=vec3(0.);slatN=0.;
}else `;
