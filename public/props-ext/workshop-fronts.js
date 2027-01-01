// Ground floors of old workshops and small factories (공장, 창고: Seongsu, Mullae, Euljiro).
//   The chunk worker leaves their street side as three flat colours: bays, a band and thin posts. Up to here a whole front was one
//   endless roller shutter or one grey sheet. Near the camera each bay now gets its own opening between piers of the wall's own
//   brick, tile or render: a closed or half raised shutter with a lit workshop behind it, a steel window with small panes over a
//   dado, a steel double door, a steel framed cafe front, or an opening that was bricked up. Some have a folded steel canopy.
//   Estimates (추정): which bay has what, the shares, sizes, paints, rust, patches and everything inside. No public data lists them,
//   and nothing here is a real shop. Buildings with a registered shop keep their shop front.
//   Drawing: one instance per bay in the instanced meshes of facade-relief.js, +0 draw calls, +0 textures. The sheet lies 6 cm in
//   front of the flat wall. The openings are drawn into it with the view ray, as in the parking bays of the villas.
//   Beyond the reach of that module the wall shader's plain shutters remain.
//   Kind 6 is the open bay of a real car repair or tyre shop (garages.js): two post lift, car, tool chest, tyre racks, workbench. Which has a
//   car on the lift, on the floor or none, and all sizes and colours in it are estimates (추정). No car is a real make.
//   Kind 7 is the open front of a real hardware shop (hardware-shops.js). It shares the shutter and the lamps with kind 6.
import { HARDWARE } from './hardware-shops.js';
export const WORK = 13, FRONT = .06, FACE_CODE = 64; // code of a bay: FACE_CODE + kind + a number of its own below 1
// Helpers of the garage bay. car: 1 raised on the lift, 0 on the floor, -1 none
export const GARAGE = HARDWARE + `
float garCar(float sd){float k=fract(sd*47.);return k<.56?1.:k<.80?0.:-1.;}
// tyres side by side on racks, their treads to the viewer
vec3 garTyres(vec2 p,float on,float wide,vec3 m){
vec2 g=vec2(p.x/.235,(p.y-.16)/.74),f=(fract(g)-.5)*vec2(.235,.74)+vec2(0.,.05);
float in_=on*step(0.,g.y)*step(g.y,3.),e=length(max(abs(f)-vec2(.052,.262),0.))-.05,near=1.-smoothstep(.03,.09,wide);
vec3 c=vec3(.021,.0215,.023)*mix(1.,(.6+1.5*smoothstep(.1,0.,abs(f.x)))*(1.-.5*step(.7,abs(sin(f.x*105.)))*(1.-smoothstep(.004,.02,wide))),near);
float h=trH(floor(g)+3.);
c=mix(c,vec3(.42,.42,.39),step(h,.4)*step(abs(f.y-.02),.05)*step(abs(f.x),.07)*near);
vec3 r=mix(m*.32,c,jIn(-e,wide));
r=mix(r,vec3(.05,.10,.20),jIn(.02-abs(f.y+.335),wide));
return mix(m,r,in_);
}
vec3 garWall(vec2 h,float sd,float wide,float rn){
vec3 m=mix(vec3(.09,.15,.22),vec3(.47,.465,.44),smoothstep(1.25-wide,1.25+wide,h.y))*(.65+.45*rn);
float s=sd<.5?1.:-1.,x=h.x*s;
m=garTyres(vec2(x+2.6,h.y),step(x,-.35),wide,m);
// a board with hanging tools over the bench: outlines of spanners, each its own length
vec2 k=vec2(x-1.25,h.y-1.85);
float bd=jIn(min(.95-abs(k.x),.42-abs(k.y)),wide),n=floor(k.x/.11),l=.07+.24*trH(vec2(n,sd*9.));
m=mix(m,vec3(.20,.17,.12),bd);
m=mix(m,vec3(.34,.35,.35),bd*step(abs(fract(k.x/.11)-.5)*.11,.017)*step(abs(k.y-.33+l),l)*(1.-smoothstep(.02,.08,wide)));
return m;
}
bool garBox(int i,float s,float sd,float hi,out vec3 c,out vec3 h){
float car=garCar(sd),y=car>.5?1.22+.2*fract(sd*61.):0.;
c=vec3(0.);h=vec3(1.);
if(i<6&&car<-.5)return false;
if(i==0){c=vec3(0.,y+.60,3.25);h=vec3(.88,.31,2.05);}
else if(i==1){c=vec3(0.,y+1.16,3.2);h=vec3(.70,.27,1.35);}
else if(i<6){c=vec3(i==2||i==4?-.76:.76,y+.315,i<4?1.95:4.55);h=vec3(.11,.316,.316);}
else if(i<8){c=vec3(i==6?-1.46:1.46,1.5,3.1);h=vec3(.12,1.5,.16);}
else if(i==8){c=vec3(0.,car<0.?.10:y+.25,3.1);h=vec3(1.4,.05,.07);}
else if(i==9){c=vec3(s*1.78,.47,1.35);h=vec3(.33,.45,.23);}
else if(i==10){c=vec3(0.,min(3.05,hi-.12),3.1);h=vec3(1.56,.06,.09);}
else{c=vec3(s*1.25,.44,5.95);h=vec3(1.0,.44,.34);}
return true;
}
vec3 garSkin(int i,vec3 b,vec3 bs,vec3 nn,float sd,float ws,float wide,float s){
float k=fract(sd*83.),near=1.-smoothstep(.01,.04,wide);
vec3 car=k<.34?vec3(.46,.465,.46):k<.56?vec3(.055,.058,.063):k<.76?vec3(.24,.245,.25):k<.88?vec3(.045,.08,.15):vec3(.26,.03,.025),m=vec3(.05);
if(i==0){
if(nn.y<-.5){m=vec3(.045,.043,.04)*(.7+.6*trN(b.xz*3.));m=mix(m,vec3(.17,.155,.14),jIn(.045-abs(b.x-.25),wide));m=mix(m,vec3(.13,.12,.11),jIn(min(.30-abs(b.x+.3),.20-abs(b.z+1.35)),wide));}
else if(nn.z<-.5){
m=car*mix(.62,1.,smoothstep(-.31,.05,b.y));
m=mix(m,vec3(.035),jIn(-.17-b.y,wide));
m*=1.-.6*jIn(.008-abs(b.y+.07),wide);
m=mix(m,vec3(.30,.018,.012),jIn(min(abs(b.x)-.56,min(.84-abs(b.x),.085-abs(b.y-.15))),wide));
m=mix(m,vec3(.60,.60,.57),jIn(min(.25-abs(b.x),.055-abs(b.y-.05)),wide));
m*=mix(.5,1.,smoothstep(0.,.05,.88-abs(b.x)));
}else{
m=car*mix(.7,1.,smoothstep(-.31,.1,b.y));
float w=length(vec2(b.y+.285,abs(b.z)-1.3));
m=mix(m,vec3(.02),jIn(.37-w,wide));m*=1.-.5*jIn(.007-min(abs(b.z+.55),abs(b.z-.4)),wide);
}
}else if(i==1){
m=car;
vec2 g=nn.z<-.5?vec2(.60-.27*(b.y+.27)-abs(b.x),.19-abs(b.y+.01)):abs(nn.x)>.5?vec2(1.22-.75*(b.y+.27)-abs(b.z),.18-abs(b.y+.01)):vec2(-1.);
m=mix(m,vec3(.032,.04,.045)*(.8+1.6*smoothstep(-.2,.25,b.y)),jIn(min(g.x,g.y),wide));
if(abs(nn.x)>.5)m=mix(m,car*.4,jIn(.03-abs(b.z-.1),wide));
}else if(i<6){
float r=length(b.yz);
m=abs(nn.x)>.5?mix(vec3(.025),vec3(.30,.305,.31)*(.45+.55*step(.35,fract(atan(b.y,b.z)*.796))),jIn(.205-r,wide)):vec3(.02)*(.7+.6*step(.3,fract(b.x*24.)));
}else if(i<8||i==8||i==10){
m=ws<.35?vec3(.028,.085,.27):ws<.6?vec3(.36,.028,.02):ws<.8?vec3(.46,.29,.02):vec3(.16,.17,.17);
m*=.75+.4*trN(b.xy*vec2(6.,2.));
if(i<8&&nn.z<-.5){m*=1.-.75*jIn(.025-abs(b.x),wide);if(b.y>-1.45&&b.y<-1.05)m=mix(m,mix(vec3(.02),vec3(.5,.34,.03),step(.5,fract((b.y+b.x)*4.5))),near);m=mix(m,vec3(.42,.42,.40),jIn(min(.08-abs(b.x),.11-abs(b.y-.1)),wide));}
if(i==8)m=mix(m,vec3(.05),.5);
}else if(i==9){
// roller cabinet with seven drawers and a mat of tools on top
m=ws<.6?vec3(.33,.026,.018):vec3(.035,.075,.21);
if(nn.z<-.5){float dy=fract((b.y+.40)/.118),in2=step(-.40,b.y)*step(b.y,.42);m*=1.-.75*in2*jIn(.007-min(dy,1.-dy)*.118,wide);m=mix(m,vec3(.42),in2*jIn(min(.24-abs(b.x),.011-abs(dy-.78)*.118),wide));}
if(nn.y>.5)m=mix(vec3(.03),vec3(.36),step(.72,trN(b.xz*vec2(26.,9.))));
m=mix(m,vec3(.02),jIn(-.41-b.y,wide));
}else{
m=nn.y>.5?mix(vec3(.17,.15,.12),vec3(.03),step(.66,trN(b.xz*vec2(7.,9.)))):b.y>.38?vec3(.21,.17,.11):mix(vec3(.028,.03,.032),vec3(.12,.15,.18),step(.55,trH(floor(vec2(b.x*3.3,b.y*2.4)+sd*50.))));
}
return m;
}
`;
const RENDER = [.42, .40, .37], GRANITE = [.335, .33, .32], BRICK = [[.40, .133, .076], [.30, .09, .055], [.279, .071, .043]], rnd = (a, b, c = 0) => { const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return v - Math.floor(v); };

// the flat colour of a workshop's bays (PALETTE[7] of src/worker-tables.js)
export const isBay = (r, b, u0, u1, d) => Math.abs(r - .2) < .003 && Math.abs(b - .22) < .003 && u0 === u1 && d > 9000;

// Workshop fronts of one tile. Each waits for the wall above it, which has the colour of the building.
//   record: x0 z0 x1 z1 | y0, top of the bays, top of the storey | nx nz | colour | 1 = workshop, 2 = tall block, 0 = glass above
export function collector() {
  const out = [];
  return {
    bay(x0, z0, x1, z1, y0, y1, nx, nz) { out.push([x0, z0, x1, z1, y0, y1, y1 + 1.1, nx, nz, ...GRANITE, 0]); },
    wall(x0, z0, x1, z1, y0, y1, r, g, b) {
      const w = out[out.length - 1];
      if (!w || w[12] || Math.abs(w[6] - y0) > .02 || Math.abs(w[0] - x0) + Math.abs(w[1] - z0) + Math.abs(w[2] - x1) + Math.abs(w[3] - z1) > .02) return;
      // Bluish walls stand for cladding. The workshop floor under it is red brick in three buildings out of five, else plain render.
      // Walls of one building share the height of their foot, so that height picks the finish.
      const k = rnd(Math.round(w[4] * 100), 1);
      if (r > b) { w[9] = r; w[10] = g; w[11] = b; } else if (k < .6) [w[9], w[10], w[11]] = BRICK[Math.floor(k * 5)];
      w[12] = y1 - y0 > 17 ? 2 : 1;
      if (w[12] > 1) [w[9], w[10], w[11]] = GRANITE;
    },
    done() { const W = new Float32Array(out.length * WORK); out.forEach((w, i) => W.set(w, i * WORK)); return W; },
  };
}

// Knowledge industry blocks (지식산업센터) are factories by use, but new and tall: glass fronts, no rusty shutters.
// 0 shutter, 1 half raised shutter, 2 steel window, 3 steel door, 4 cafe front, 5 bricked up
export function bayKind(wall, k, last) {
  if (wall > .86) return k < .7 || last ? 4 : 2; // the whole front was opened up
  if (wall < .22) return k < .52 ? 0 : k < .92 ? 1 : 3; // a store with shutters only; by day about two in five are up (after dark four fifths of those come down, the rest have the lamp on)
  // No front is one bricked up opening from end to end: its only bay has a window instead.
  return k < .20 ? 0 : k < .46 ? 1 : k < .76 ? 2 : k < .91 ? 3 : last ? 2 : 5;
}

// Bays of one front whose middle lies in the square [cx, cx + size). emit takes the 24 numbers of a facade-relief instance.
export function workBays(W, o, cx, cz, size, ground, emit) {
  const x0 = W[o], z0 = W[o + 1], dx = W[o + 2] - x0, dz = W[o + 3] - z0, L = Math.hypot(dx, dz), y0 = W[o + 4], top = W[o + 6];
  if (L < 2.2) return;
  const nx = W[o + 7], nz = W[o + 8], n = Math.max(1, Math.round(L / 4.2)), ax = dx / n, az = dz / n;
  const sx = Math.round(x0 * 2), sz = Math.round(z0 * 2), tall = W[o + 12] !== 1, wall = rnd(sx, sz), paint = tall ? .1 : rnd(Math.round(y0 * 100), 3);
  for (let i = 0; i < n; i++) {
    const k = rnd(sx + i * 7, sz, 5), kind = tall ? k < .85 ? 4 : 0 : bayKind(wall, k, n === 1);
    const x = x0 + ax * i, z = z0 + az * i, mx = x + ax / 2, mz = z + az / 2;
    if (mx < cx || mx >= cx + size || mz < cz || mz >= cz + size) continue;
    const gl = ground(x + nx * .3, z + nz * .3), gr = ground(x + ax + nx * .3, z + az + nz * .3), floor = Math.max(gl, gr) + .05;
    const lo = Math.max(y0, Math.min(gl, gr) - .3);
    if (!(top - floor > 2.75) || Math.min(gl, gr) - lo < .01) continue;
    const seed = rnd(sx + i * 3, sz, 9), hood = !tall && kind < 5 && kind !== 2 && rnd(sx + i, sz, 11) < (kind === 4 ? .2 : .34), head = headOf(top - floor);
    emit(x, z, ax, az, lo, top, -FRONT, 1e4, .06, .5, .06, .5, W[o + 9], W[o + 10], W[o + 11], 0, W[o + 9] * .6, W[o + 10] * .6, W[o + 11] * .6,
      64 + kind + (hood ? 8 : 0) + Math.min(.98, seed), -(gl - lo), -(gr - lo), -1 - Math.min(.98, paint), 1);
    if (hood) {
      const t = .22 / (L / n), c = paint < .5 ? [.075, .08, .08] : paint < .8 ? [.13, .095, .075] : [.25, .27, .27], y = floor + head + .3;
      emit(x + ax * t, z + az * t, ax * (1 - 2 * t), az * (1 - 2 * t), y, y, 0, 1e4, .06, .5, .06, .5, 0, 0, 0, .75 + .35 * seed, ...c, 0, -1, -1, -1, 1.5);
    }
  }
}
export const headOf = h => Math.min(3.05, h - .55);

// Fragment part. It runs in the pane material of facade-relief.js after the wall's own finish, so diffuseColor holds the building's
// brick, tile or render here. Metres: p from the lower left corner of the sheet, u from the middle of the bay and the floor.
export const WORKS = `
if(vJoin.w>63.5){
float code=vJoin.w-64.,hood=step(8.,code),kd=floor(mod(code,8.)),sd=fract(code),ws=-vJoin.z-1.;
if(kd>6.5)sd=(floor(sd*512.)+.5)/512.; // exactly one number for all pixels, the goods are picked by it
vec2 p=vPane.xy,q=vPane.zw,a=max(fwidth(p),vec2(.0008));
float px=max(a.x,a.y),gr=mix(-vJoin.x,-vJoin.y,p.x/q.x),fl=max(-vJoin.x,-vJoin.y)+.05,H=q.y-fl,head=floor(mod(code,8.))>5.5?H-.14:min(3.05,H-.55);
vec2 u=vec2(p.x-q.x*.5,p.y-fl),at=vec2(dot(vR01L,wT),vR01W.y);
bool gar=kd>5.5,hdw=kd>6.5,shut=kd<1.5||gar,brick=wQb>.5;
float hw=min(q.x*.5-.28,kd==3.?1.55:kd==4.?9.:kd==2.?1.85:2.3),lo=kd==2.||kd==5.?.95:0.;
if(gar)hw=q.x*.5-.17;
if(kd==5.){hw=min(hw,1.2);head=min(head,2.5);}
float n1=trN(at*vec2(1.3,.9)+sd*31.),n2=trN(at*vec2(7.,2.1)+5.),n3=trN(at*vec2(23.,17.)),fine=1.-smoothstep(.004,.03,px);
vec3 w=diffuseColor.rgb,cem=vec3(.33,.325,.305)*(.72+.34*n1+.18*n3);
float above=p.y-gr,flat_=0.;
// Bricks replaced later, in a slightly different firing: whole patches, cut along the courses.
if(brick){
vec2 c=vec2((sd-.5)*(q.x-1.),head+.62),e=vec2(.35+.5*fract(sd*17.),.16+.2*fract(sd*29.));
if(fract(sd*5.)<.5){c=vec2((fract(sd*7.)<.5?-1.:1.)*(q.x*.5-.1),.9+.8*fract(sd*11.));e=vec2(.42,.45+.4*fract(sd*19.));}
vec2 k=vec2(u.x+.06*step(.5,fract(at.y*7.45)),u.y)-c;
k=e-abs(k);
w*=mix(vec3(1.),fract(sd*3.)<.6?vec3(.58,.55,.56):vec3(1.32,1.22,1.12),jIn(min(k.x,k.y),px));
if(kd==5.){float b=jIn(min(hw-abs(u.x),min(u.y-lo,head-u.y)),px);w*=mix(vec3(1.),vec3(.74,.77,.82),b);}
}else if(kd==5.){float b=jIn(min(hw-abs(u.x),min(u.y-lo,head-u.y)),px);w=mix(w,mix(cem,w*.86,.6),b);flat_=b;} // the filling was painted over with the wall
// Soot and rain dirt: under the head of the storey, beside the openings, and splashed up from the pavement.
w*=1.-vec3(.40,.42,.45)*smoothstep(.42,.85,n2*.55+n1*.45)*(1.-smoothstep(.1,1.3,q.y-p.y));
w*=1.-vec3(.30,.31,.33)*smoothstep(.35,.8,n1)*(1.-smoothstep(0.,.35,abs(abs(u.x)-hw)));
w*=1.-vec3(.52,.53,.56)*(1.-smoothstep(.05,.35+.5*n1,above));
// Concrete head over the opening, a rendered plinth, sill.
float beam=jIn(min(hw+.2-abs(u.x),min(u.y-head,head+.24-u.y)),px),sill=lo>0.?jIn(min(hw+.08-abs(u.x),min(u.y-lo+.10,lo-u.y)),px):0.;
float foot=jIn((fract(ws*7.)<.6?.0:.42)-above,px);
float conc=max(max(beam,sill),max(foot,jIn(-u.y,px)));
w=mix(w,cem*(1.-.35*smoothstep(.5,.8,n2)*beam),conc);
w*=1.-.45*(1.-smoothstep(0.,.09+px,abs(u.y-lo+.13)))*step(.5,lo)*step(abs(u.x),hw+.08);
flat_=max(flat_,conc);
// Worn yellow and black guard on the edge of a loading door.
if((shut||kd==3.)&&fract(sd*23.)<(hdw?0.:gar?.5:.22)){
float g=jIn(.055-abs(abs(u.x)-hw-.05),px)*jIn(1.1-u.y,px)*jIn(u.y-.03,px);
w=mix(w,mix(vec3(.03),vec3(.50,.33,.03),smoothstep(.5-px*4.,.5+px*4.,abs(fract((u.y+abs(u.x))*3.2)-.5)*2.))*(.6+.5*n2),g*(.45+.55*step(.35,n3)));
flat_=max(flat_,g);
}
float open=kd==5.?0.:jIn(hw-abs(u.x),a.x)*jIn(u.y-lo,a.y)*jIn(head-u.y,a.y),mt=0.,ro=.8;
wTrim=max(wTrim,max(open,flat_));
if(open>.001){
vec3 e=normalize(cameraPosition-vR01W);
float en=max(.10,dot(e,rN));
vec2 sl=vec2(dot(e,wT),e.y)/en,r=u-sl*(kd==4.?.10:.17);
float side=hw-abs(r.x),jam=min(side,min(r.y-lo,head-r.y));
vec3 c=w*.62,lit=vec3(0.);
// Paint of the steel parts, one per building: galvanised, cream, green, blue, red lead.
vec3 paint=ws<.30?vec3(.36,.365,.355):ws<.50?vec3(.43,.405,.33):ws<.72?vec3(.115,.19,.155):ws<.90?vec3(.13,.18,.235):vec3(.22,.085,.06);
float rust=smoothstep(.55,.82,n1*.35+n2*.4+n3*.25);
float room=0.,glass=0.;
if(jam<0.){
c=r.y>head?w*.30:r.y<lo?cem*1.15:cem*.62;
}else if(shut){
float up=gar?(1.-step(.6,uNight)*step(.14,fract(sd*13.)))*9.:kd<.5?0.:mix(1.35,2.35,fract(sd*7.))*(1.-step(.6,uNight)*step(.22,fract(sd*13.)));
if(r.y>head-.34){
c=paint*(.72+.2*n1)*(.75+.35*smoothstep(head-.34,head,r.y));
c*=1.-.6*(1.-smoothstep(0.,.02+px,abs(r.y-head+.33)));
c=mix(c,vec3(.10,.055,.032),rust*.5);mt=.2;ro=.55;
}else if(side<.075){
c=vec3(.24,.245,.24)*(.6+.6*smoothstep(.0,.05,side))*(1.-.5*rust);mt=.3;ro=.5;
}else if(r.y>up){
// Slats of 75 mm: a rounded face and a dark lap under each. They melt into their mean before they alias.
float s=fract(r.y/.075),f=a.y/.075,nr=1.-smoothstep(.30,.75,f),lap=1.-smoothstep(.10,.16+f,min(s,1.-s));
slatN=(s-.5)*.9*nr*(1.-lap);
c=paint*mix(.86,(.82+.30*s)*(1.-.52*lap),nr)*(.84+.26*n1);
float worn=clamp(rust*(.55+.45*lap)+.4*smoothstep(.45,.05,r.y-up)*n2,0.,1.);
c=mix(c,vec3(.105,.058,.034)*(.7+.6*n3),worn*.55);
// dents where goods were pushed against it, a notice taped on
c*=1.-.16*smoothstep(.6,.75,trN(r*vec2(2.1,1.6)+sd*53.));
if(kd<.5&&fract(sd*31.)<.4){vec2 k=vec2(.105,.148)-abs(r-vec2((fract(sd*71.)-.5)*2.,1.5));c=mix(c,vec3(.60,.59,.54)*(1.-.5*step(.4,fract(r.y*38.))*step(abs(r.x-(fract(sd*71.)-.5)*2.),.08)*fine),jIn(min(k.x,k.y),px));}
float bar=jIn(up+.09-r.y,px);
c=mix(c,vec3(.17,.17,.165)*(.7+.5*smoothstep(up,up+.06,r.y)),bar);
mt=.28*(1.-worn);ro=mix(.5,.86,worn);
}else room=1.;
c*=.62+.38*smoothstep(0.,.32,head-r.y);
c*=.75+.25*smoothstep(0.,.18,side);
}else if(kd==2.){
// Steel window: small panes in thin T bars, one tilting section in the middle.
vec2 o=vec2(r.x+hw,r.y-lo),z=vec2(hw*2.,head-lo),cn=max(vec2(2.),floor(z/vec2(.40,.46)+.5)),cs=z/cn,id=floor(o/cs),f=abs(fract(o/cs)-.5)*cs;
float h=trH(id+floor(sd*977.)),h2=trH(id*3.+7.+floor(sd*431.));
vec2 bar=cs*.5-f;
float thin=jIn(.013-min(bar.x,bar.y),px)*min(1.,.03/px),rim=jIn(.04-jam,px);
vec2 mid=abs(o-(floor(cn*.5)+vec2(0.,.0))*cs)-cs;
float vent=jIn(.024-abs(max(mid.x,mid.y)),px);
vec3 steel=(ws<.35?vec3(.055,.085,.068):ws<.7?vec3(.075,.05,.038):vec3(.30,.31,.30))*(.75+.5*n1);
steel=mix(steel,vec3(.13,.06,.03),rust*.6);
float fr=max(max(thin,rim),vent),edge=1.-smoothstep(0.,.10,min(bar.x,bar.y));
glass=1.;
c=vec3(.045,.053,.052)*(.8+.5*h2);
// what stands inside against the panes: shelves and stacked stock, dim
c=mix(c,vec3(.10,.085,.065)*(.6+.8*h2),smoothstep(.55,.6,trN(vec2(o.x*2.2-sl.x*.6,sd*9.))+.35-o.y*.32)*.8);
c=mix(c,vec3(.20,.195,.175),(.16+.34*edge)*(.5+.8*n2));
c=mix(c,vec3(.27,.29,.275)*(.85+.25*h2)*(.8+.3*n1),.85*step(fract(sd*43.),.35));
if(h<.05){c=vec3(.40,.41,.38)*(.8+.3*n2);glass=.25;}
else if(h<.065){c=vec3(.27,.20,.125)*(.8+.3*n2);glass=0.;}
else if(h<.10&&id.y>cn.y-1.5){float d=length((fract(o/cs)-.5)*cs);c=mix(vec3(.26,.265,.26),vec3(.03)+.05*step(.5,fract(atan(o.y-(id.y+.5)*cs.y,o.x-(id.x+.5)*cs.x)*.955)),jIn(.15-d,px));glass=0.;}
c*=.55+.45*smoothstep(0.,.25,head-r.y);
c=mix(c,steel,fr);
// a third of them are still at work after dark: tube light through dusty panes
lit=vec3(.80,.92,.88)*(c+.12)*.55*uNight*step(fract(sd*57.),.3)*(1.-fr)*glass*(.6+.6*smoothstep(lo,head,r.y));
glass*=(1.-fr)*(.55+.6*h2);
mt=.1*fr;ro=.55;
}else if(kd==3.){
// Two leaves of sheet steel on an angle frame, small panes on top, a wicket in the right leaf.
float leaf=abs(r.x),hh=head-.62,x=r.x>0.?r.x:-r.x;
float fr=min(min(side,x),min(r.y,abs(r.y-hh)));
float rib=abs(fract(leaf/.21)-.5)*.21;
c=paint*(.80+.28*n1);
c*=1.-.32*(1.-smoothstep(.008,.02+px,rib))*min(1.,.03/px);
c*=1.+.22*jIn(.055-min(fr,abs(r.y-hh*.5)),px);
c*=1.-.72*(1.-smoothstep(.006,.012+px,min(x,abs(r.y-.025))))*min(1.,.03/px);
if(r.x>0.){vec2 k=vec2(.38,.95)-abs(vec2(r.x-hw*.5,r.y-1.12));float d=abs(min(k.x,k.y));c*=1.-.7*(1.-smoothstep(.005,.011+px,d))*min(1.,.03/px);}
c=mix(c,vec3(.06),jIn(.075-abs(r.y-1.08),px)*jIn(.016-abs(x-.11),px));
c=mix(c,vec3(.105,.055,.032)*(.7+.6*n3),clamp(rust*.7+.75*smoothstep(.45,.0,r.y+.25*n2),0.,.85));
mt=.15;ro=.62;
if(r.y>hh+.05){
vec2 g=vec2(abs(fract(r.x/.36)-.5)*.36,min(r.y-hh-.05,head-r.y));
float b=max(jIn(.022-(.18-g.x),px),jIn(.03-g.y,px));
c=mix(vec3(.05,.057,.055)*(.8+.6*n2),c,b);glass=(1.-b)*.8;
}
c*=.60+.40*smoothstep(0.,.35,head-r.y);
}else{
// Cafe front: black steel frame down to the floor, a transom, one door.
float cw=hw*2./max(2.,floor(hw*2./1.05+.5)),k=(r.x+hw)/cw,b=abs(fract(k)-.5)*cw,door=step(abs(floor(k)-1.),.5);
float fr=max(jIn(.024-(cw*.5-b),px),max(jIn(.045-jam,px),jIn(.026-abs(r.y-2.2),px)));
fr=max(fr,jIn(.17-r.y,px)*(1.-door));
fr=max(fr,door*jIn(.05-min(cw*.5-b,2.2-r.y),px)*step(r.y,2.2));
c=vec3(.030,.031,.033)*(.8+.4*n1);
c=mix(c,vec3(.45,.40,.30),door*jIn(.16-abs(r.y-1.08),px)*jIn(.014-abs((fract(k)-.5)*cw-cw*.5+.12),px));
if(fr<.99)room=1.-fr;
glass=1.-fr;mt=.1*fr;ro=.45;
}
if(room>0.){
// Look into the room: floor, ceiling, back and side walls, then a few solid blocks.
bool cafe=kd==4.;
float hi=max(head+.25,gar?3.4:3.1),Z=cafe?5.2:hdw?5.:6.4,rw=hdw?hw+.03:max(hw+.5,2.);
vec3 o=vec3(r.x,max(r.y,.01),0.),d=vec3(-sl.x,-sl.y,1.);
float tx=((d.x>0.?rw:-rw)-o.x)/(abs(d.x)<1e-4?1e-4:d.x),ty=d.y<0.?-o.y/min(d.y,-1e-4):(hi-o.y)/max(d.y,1e-4),t=min(Z,min(tx,ty)),em=0.;
vec3 h=o+d*t,nn=vec3(0.,0.,-1.),m;
vec4 shelf=vec4(0.); // the shelf of a hardware shop that is seen: place, number, brightness. Painted once, below
float rn=trN(h.xy*vec2(1.7,1.1)+sd*77.),wide=px*(1.+t*.2);
if(t==Z){
if(cafe){
m=fract(ws*41.)<.5?vec3(.42,.39,.34):vec3(.20,.105,.075);
m*=.85+.25*rn;
// two shelves with cups and jars
float sh=abs(fract((h.y-1.45)/.42)-.5)*.42;
if(h.y>1.4&&h.y<2.3&&abs(h.x)<1.3){float k=trH(vec2(floor(h.x*9.),floor((h.y-1.45)/.42)));m=mix(m,k<.6?vec3(.5,.46,.4)*(.4+k):m*.7,step(fract((h.y-1.45)/.42),.35+.3*k));m=mix(m,vec3(.17,.10,.055),jIn(.02-(.21-sh),wide));}
}else{
// painted dado, racks of bar stock and tins
if(hdw)shelf=vec4(h.xy+9.,sd,1.);
else if(gar)m=garWall(h.xy,sd,wide,rn);
else{
m=mix(vec3(.17,.23,.20),vec3(.40,.395,.36),smoothstep(1.2-wide,1.2+wide,h.y))*(.65+.45*rn);
vec2 g=vec2(h.x*3.1+sd*5.,h.y/.46);
float k=trH(floor(g)+floor(sd*61.));
if(h.y<2.4&&h.x*(sd<.5?1.:-1.)>-.5){m=mix(m,k<.25?vec3(.03):k<.5?vec3(.24,.13,.07):k<.7?vec3(.10,.15,.22):k<.85?vec3(.34,.33,.30):vec3(.36,.25,.05),step(fract(g.y),.3+.55*fract(k*9.)));m=mix(m,vec3(.09,.10,.10),jIn(.022-min(fract(g.y),1.-fract(g.y))*.46,wide));}
}
}
}else if(t==ty){
nn=vec3(0.,d.y<0.?1.:-1.,0.);
if(d.y<0.){
float gn=trN(h.xz*1.4+sd*19.);
m=cafe?vec3(.30,.29,.27)*(.85+.2*gn):vec3(.21,.205,.19)*(.65+.5*gn)*(1.-.55*smoothstep(.55,.8,trN(h.xz*vec2(1.9,1.2)+sd*7.)));
if(hdw)m=vec3(.235,.225,.205)*(.7+.4*gn)*(1.-.4*smoothstep(.6,.9,trN(h.xz*3.1+sd*7.)));
else if(gar){
// painted floor worn to the concrete, wheel tracks, oil under the lift
m=mix(vec3(.19,.19,.175),fract(ws*7.)<.45?vec3(.115,.155,.13):vec3(.15,.155,.155),smoothstep(.30,.75,gn))*(.78+.34*gn);
m*=1.-.45*(1.-smoothstep(.10,.17,abs(abs(h.x)-.76)))*(.5+.6*trN(h.xz*vec2(9.,1.1)));
m*=1.-.62*smoothstep(.52,.86,trN(h.xz*1.9+sd*23.)+.25*(1.-smoothstep(.3,1.3,length(h.xz-vec2(.1,2.6)))));
m=mix(m,vec3(.46,.31,.03),jIn(.045-abs(abs(h.x)-1.72),wide)*step(.35,trN(h.xz*6.))*.7);
}
}else{
m=cafe?vec3(.10):gar?vec3(.30,.30,.29):vec3(.20,.195,.18);
m*=1.-.4*step(abs(fract(h.z*.8)-.5),.06);
em=jIn(.045-abs(abs(h.x)-rw*.45),wide)*step(abs(fract(h.z*.42)-.5),.34);
}
}else{
nn=vec3(-sign(d.x),0.,0.);
m=(cafe?vec3(.40,.38,.34):mix(vec3(.135,.175,.155),gar?vec3(.40,.395,.37):vec3(.29,.28,.25),smoothstep(1.2-wide,1.2+wide,h.y)))*(.7+.4*trN(h.zy*vec2(1.6,1.1)));
if(hdw)shelf=vec4(h.zy+vec2(sign(d.x)*5.,0.),sd*3.,1.);
else if(gar&&d.x*(sd-.5)>0.)m=garTyres(vec2(h.z-.9,h.y),step(.9,h.z)*step(h.z,3.7),wide,m);
else if(!cafe){
// Seen from the pavement at a slant this wall is most of the room: soot and oil, bar stock leaning on it, a shelf of tins, a cable.
float w0=sign(d.x)+sd*37.,oil=trN(h.zy*vec2(3.1,1.7)+w0),near=1.-smoothstep(.02,.07,wide);
m*=(1.-(gar?.22:.55)*smoothstep(.42,.75,oil))*(.62+.38*smoothstep(0.,.8,h.y+.4*oil-.2));
float bz=h.z-.10*h.y,bi=floor(bz/.085),bk=trH(vec2(bi,floor(w0))),bt=1.5+1.25*bk,bf=abs(fract(bz/.085)-.5);
float in_=step(.5,bz)*step(bz,2.3)*step(bk,.8)*jIn(bt-h.y,wide);
vec3 bar=(bk<.3?vec3(.105,.062,.042):bk<.55?vec3(.22,.225,.225):vec3(.12,.10,.085))*mix(.8,1.15-1.9*bf*bf*2.,near);
if(!gar)m=mix(m*(1.-.35*step(.4,bz)*step(bz,2.45)*step(h.y,2.2)),bar,in_*mix(.7,smoothstep(.46,.40,bf),near));
float sy=(h.y-1.35)/.5,tin=trH(vec2(floor(h.z/.17),floor(sy)+floor(w0)));
if(h.z>2.7&&h.z<5.2&&sy>0.&&sy<2.){
m=mix(m*.5,(tin<.3?vec3(.21,.055,.035):tin<.55?vec3(.07,.11,.17):tin<.8?vec3(.23,.21,.17):vec3(.06))*(.7+.5*fract(tin*13.)),step(fract(sy),.35+.4*fract(tin*7.)));
m=mix(m,vec3(.10,.10,.095),jIn(.025-fract(sy)*.5,wide));
}
m=mix(m,vec3(.03),jIn(.012-abs(h.y-2.62+.05*sin(h.z*2.3)),wide)*min(1.,.024/wide));
}
}
if(em<.5)for(int i=0;i<12;i++){
if(!gar&&(i>5||i>3&&!cafe))break;
// centre and half size of each block: lathe bed, its head, a drill press, a stack of steel; or counter, machine, two tables on a post
float s=sd<.5?1.:-1.;
vec3 bc,bs;
if(gar){if(!(hdw?hwBox(i,s,hw,bc,bs):garBox(i,s,sd,hi,bc,bs)))continue;}
else if(cafe){bc=i==0?vec3(s*.5,.54,3.7):i==1?vec3(s*.9,1.28,3.7):vec3(i==2||i==4?-s*.95:s*.8,i<4?.73:.36,i==2||i==4?1.5:1.9);bs=i==0?vec3(1.3,.54,.32):i==1?vec3(.32,.2,.24):i<4?vec3(.32,.02,.32):vec3(.03,.355,.03);}
else{bc=i==0?vec3(-s*.35,.62,1.9):i==1?vec3(-s*.95,1.0,1.9):i==2?vec3(s*.95,.9,2.9):vec3(s*1.1,.22,1.2);bs=i==0?vec3(.95,.24,.26):i==1?vec3(.32,.98,.32):i==2?vec3(.22,.9,.28):vec3(.42,.20,.85);}
vec3 iv=1./(abs(d)+1e-4)*sign(d+1e-6),x0=(bc-bs*sign(iv)-o)*iv,x1=(bc+bs*sign(iv)-o)*iv;
float t0=max(x0.x,max(x0.y,x0.z)),t1=min(x1.x,min(x1.y,x1.z));
vec3 sn=vec3(0.);
if(gar&&!hdw&&i==1)for(int j=0;j<4;j++){
// the sides, the rear window and the windscreen lean in
vec4 pl=j<2?vec4(j==0?1.:-1.,.30,0.,.619):j==2?vec4(0.,.85,-1.,1.12):vec4(0.,1.3,1.,.999);
float pd=dot(pl.xyz,d),pt=(pl.w-dot(pl.xyz,o-bc))/(abs(pd)<1e-5?1e-5:pd);
if(pd<0.){if(pt>t0){t0=pt;sn=normalize(pl.xyz);}}else t1=min(t1,pt);
}
if(t0>0.&&t0<t1&&t0<t){
if(gar&&!hdw&&i>1&&i<6&&length((o+d*t0-bc).yz)>.32){
// a wheel is round: past its rim the ray goes on
vec2 w0=(o+d*t0-bc).yz,w1=(o+d*t1-bc).yz,wd=w1-w0;float wa=dot(wd,wd),wb=dot(w0,wd),wc=dot(w0,w0)-.1,wq=wb*wb-wa*wc;
if(wa<1e-6||wq<0.||(-wb-sqrt(max(wq,0.)))<0.)continue;
t0+=(t1-t0)*(-wb-sqrt(wq))/wa;
}
t=t0;h=o+d*t;em=0.;
nn=sn.y>0.?sn:t0==x0.z?vec3(0.,0.,-1.):t0==x0.y?vec3(0.,-sign(d.y),0.):vec3(-sign(d.x),0.,0.);
vec3 b=h-bc;
if(hdw)m=hwSkin(i,b,bs,nn,sd,wide,shelf);
else if(gar)m=garSkin(i,b,bs,nn,sd,ws,wide,sd<.5?1.:-1.);
else if(cafe)m=i==0?mix(vec3(.23,.13,.075)*(.85+.3*step(.5,fract(b.x*5.))),vec3(.42,.41,.38),step(.5,b.y)):i==1?vec3(.40,.41,.41):i<4?vec3(.30,.185,.105):vec3(.04);
else if(i==3){
// Round bars in rows, each row in the dips of the one below. Sawn ends are grey, older ones brown with rust.
vec2 g=vec2(b.x,b.y+.2)/vec2(.066,.057);g.x+=.5*mod(floor(g.y),2.);
float q=trH(floor(g)+floor(sd*83.)),f=length((fract(g)-.5)*vec2(1.,.9)),n=1.-smoothstep(.2,.7,wide/.066);
vec3 end=q<.8?vec3(.150,.155,.158)*(.7+.6*q):vec3(.095,.060,.045);
m=nn.z<-.5?mix(vec3(.105,.102,.098),mix(vec3(.018),end,1.-smoothstep(.40,.50,f)),n):mix(vec3(.10,.07,.05),vec3(.14,.085,.055)*(1.25-1.8*abs(fract(g.x)-.5)),n*step(.5,nn.y));
}
else{
// Cast machines: enamel with oil run down it, a bright slide on the lathe, a dial plate on its head.
m=fract(ws*19.)<.6?vec3(.21,.255,.24):vec3(.16,.22,.27);
m*=(1.-.5*jIn(.03-abs(b.y+.08),wide))*(1.-.45*smoothstep(.45,.75,trN(h.xy*vec2(5.,1.6)+sd*11.)));
if(i==0&&b.y>.13)m=vec3(.30,.30,.29);
if(i==1){vec2 k=vec2(.17,.10)-abs(b.xy-vec2(0.,.45));m=mix(m,vec3(.045),jIn(min(k.x,k.y),wide)*step(nn.z,-.5));}
}
m*=.75+.4*trN(h.xy*5.);
}
}
if(shelf.w>0.)m=hwShelf(shelf.xy,shelf.z,wide)*shelf.w;
// Goods on hooks: three rows, the last one first
if(hdw)for(int j=2;j>=0;j--){
float zl=.45+float(j)*1.1,tl=zl;vec3 l=o+d*tl;
if(tl<t&&abs(l.x)<rw){vec4 g=hwHang(vec2(l.x,2.72-l.y),sd*5.+float(j)*.37,px*(1.+tl*.2));m=mix(m,g.rgb,g.a);if(g.a>.5){t=tl;h=l;nn=vec3(0.,0.,-1.);em=0.;}}
}
// Daylight comes through the opening only. Lamps: tubes in the workshop, small pendants in the cafe.
float zz=h.z+.7,sky=.13+.87*(nn.z<-.5?1.1/(1.+.32*zz*zz):nn.y>.5?1.05/(1.+.30*zz*zz):.75/(1.+.40*zz*zz));
sky*=.6+.4*smoothstep(0.,.5,min(h.y,4.));
vec3 lamp=cafe?vec3(1.,.72,.42):vec3(.92,1.,.98);
float on=1.,fall=(nn.y>.5?1.:nn.y<-.5?.35:.8)*(.75+.35*trN(h.xz*.8+3.));
lit=lamp*m*fall*on*mix(cafe?.62:gar?.50:.30,.95,uNight)+lamp*em*on*mix(.55,1.2,uNight);
if(cafe){
// pendants in a row over the counter
float tl=(3.35-o.z)/d.z;vec3 l=o+d*tl;
if(tl<t+.2){vec2 k=vec2(abs(fract(l.x/.8)-.5)*.8,l.y-2.05);float b=jIn(.085-length(k),px*1.6)*step(abs(l.x),1.7);lit+=vec3(1.,.80,.52)*b*mix(.55,1.1,uNight);m*=1.-b*.5;m=mix(m,vec3(.02),jIn(.008-k.x,px)*step(.08,k.y)*step(abs(l.x),1.7)*min(1.,.016/px));}
}
else if(!gar){
// one enamel lamp on its cable over the machine
float tl=(1.9-o.z)/d.z;vec3 l=o+d*tl;
if(tl<t+.1){vec2 k=vec2(abs(l.x),l.y-2.02);float sh=jIn(.05+.55*(.2-k.y)-k.x,px*1.6)*step(0.,k.y)*step(k.y,.2),b=jIn(.055-length(k),px*1.6);m=mix(m,vec3(.045,.07,.06),max(sh,jIn(.008-k.x,px)*step(.2,k.y)*min(1.,.016/px)));lit=lit*(1.-sh)+vec3(1.,.86,.62)*b*on*mix(.6,1.1,uNight);}
}
vec3 rc=min(m*sky,vec3(.7));
c=cafe?mix(c,rc*.82,room):rc;
lit*=cafe?room*.85:1.;
if(!cafe||room>.5){wBn=nn;wBh=vec3(h.x,h.y+2.35-head,h.z-.8);}
ro=mix(ro,.9,cafe?0.:1.);mt*=1.-room;
}
wLight=lit*open;
if(glass>.001){
float f=1.-clamp(en,0.,1.);f=.04+.96*f*f*f*f*f;
vec3 g=skyGlass(e,rN,vR01W,vec3(.4,.46,.5),f,fine,1.+u.y/3.4);
if(uCladding>.5)g=streetReflection(tR01BrickA,g,vR01W,rN,fine);
wLight+=g*glass*open*(kd==4.?.75:1.);
ro=mix(ro,.2,glass);
}
c*=1.-hood*.38*smoothstep(head-1.1,head,u.y);
diffuseColor.rgb=mix(w,c,open);
wRg=mix(wRg,ro,open);wMt=mix(wMt,mt,open);
}else diffuseColor.rgb=w;
diffuseColor.rgb*=1.-hood*(1.-open)*.45*smoothstep(head-.6,head+.1,u.y)*(1.-smoothstep(head+.24,head+.3,u.y))*step(abs(u.x),hw+.1);
float own=max(open,flat_);
stMix*=1.-own;wQb*=1.-own;wQt*=1.-own;wallSlope*=1.-own;stRelief*=1.-own;stRough=mix(stRough,.8,flat_);sillProfile=vec3(0.);
slatN*=open;
}else `;
