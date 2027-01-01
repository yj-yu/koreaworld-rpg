// 우도 등대공원. The Ministry of Oceans and Fisheries' 2025 IALA Udo
// submission gives the former tower's 6.90 m height and its elevations.
// The active 16 m tower, restored pole and terrace positions are estimated
// from Visit Jeju, the two cliff views and OSM 1300180850 / 242803898.
// The listed navigation light is a chart reference for the whole station.
import { model, at, hidden } from './steel.js';

const { PI, sin, cos, hypot, min, max, abs } = Math;
const tau=2*PI, ivory=0xeeeae0, white=0xfffdf4, metal=0xe1e5e4, shade=0xb8c0c1;
const red=0xac2535, deep=0x761f2c, iron=0x515960, glass=0x395363, blue=0x425f73;
const stone=0x8b8b86, basalt=0x585654, wood=0x664332, timber=0x885c42;
const active=[3.55,-3.85], old=[11,-51.9], pole=[4.9,-25.65];
// Local metres, east across the keeper's house and south along its long
// wall. The OSM ridge path passes on the west side of all three buildings.
function frame(xz) {
  const [x,z]=xz(33.492747,126.965856), u=.953;
  return {x,z,u,v:Math.sqrt(1-u*u)};
}
function shift(f,[s,w],angle=0) {
  const [x,z]=at(f,s,w), c=cos(angle), d=sin(angle);
  return {x,z,u:f.u*c-f.v*d,v:f.u*d+f.v*c};
}
// Match the angled edge beside the 2.6 m ridge walk. Extend the lookout
// around the seaward side only, leaving both ends of the walk unobstructed.
const arc = i => {
  const a=(232+218*i/15)*PI/180;
  return [old[0]+4.04*cos(a),old[1]+4.04*sin(a)];
};
const rim = [...Array.from({length:16},(_,i)=>arc(i)),[9.9,-48.44]];
const yard = [[-1.38,-11.2],[8.35,-11.2],[8.35,-8.44],[-1.8,-8.44]];
const rooms = [[-1.8,-8.44],[8.35,-8.44],[8.35,2],[-1.8,2]];
const house = [[-3.45,1.8],[5.32,1.8],[5.32,19.1],[-4.72,19.1],[-4.72,7],[-3.45,7]];
const south = [[-4.72,19],[5.32,19],[5.32,27.9],[-4.72,27.9]];
const path = [[11.8,-42],[11.2,-36],[9.8,-30],[9.1,-24],[8.7,-18]];
const end = [rim[0],rim[16],[9.174,-51.9],arc(7),old];
const survey = [end,[[-2,-2.25],[2,-2.25],[2,2.25],[-2,2.25]],yard,rooms.slice(2),house,south,path];
function readings(xz) {
  const f=frame(xz), m=shift(f,pole,.22);
  return survey.map((row,i)=>row.map(p=>at(i===1?m:f,...p)));
}
export const samples = ({xz}) => readings(xz).flat();

export function build({THREE,x,z,xz,height}) {
  const kit=model(THREE,x,z), f=frame(xz);
  const levels=readings(xz).map(row=>row.map(p=>height(...p)));
  const deck=lookout(kit,f,levels[0],[...levels[6],levels[2][1]],(z-f.z)*f.u-(x-f.x)*f.v);
  former(kit,shift(f,old,.28),deck);
  beacon(kit,shift(f,pole,.22),levels[1]);
  const ground=station(kit,f,levels);
  light(kit,shift(f,active),ground);
  return { ...kit.finish(), axis:[-f.v,f.u] };
}

// All towers and rails feed the same indexed geometry. A ring can turn
// inwards under a cornice or terminate on the axis with a triangle fan.
function tools({face,block,solid},f,y=0) {
  const p=(s,h,w)=>[f.x+f.u*s-f.v*w,y+h,f.z+f.v*s+f.u*w];
  const point=(a,r,h)=>p(r*sin(a),h,r*cos(a));
  const box=(s,w,l,r,a,b,k,omit=0)=>block(f,s,w,l,r,y+a,y+b,k,false,l,r,false,omit);
  function wall(poly,low,top) { return solid(poly.map(q=>at(f,...q)),y+low,y+top); }
  function cylinder(r,low,top,n=12) {
    return wall(Array.from({length:n},(_,i)=>[r*cos(tau*i/n),r*sin(tau*i/n)]),low,top);
  }
  function body(n,rings,k,skip) {
    for(let i=0;i<n;i++){
      const a=tau*i/n,b=tau*(i+1)/n;
      for(let j=1;j<rings.length;j++){
        const [h,r]=rings[j-1], [t,q,color]=rings[j];
        if(skip?.(i,j))continue;
        const c=point(b,q,t);
        face(point(a,r,h),point(b,r,h),c,q?point(a,q,t):c,color??k);
      }
    }
  }
  // A horizontal beam may rise from one timber post to the next.
  function bar([s,w,h],[u,v,t],width,size,k) {
    const x=u-s,z=v-w,d=width/(2*hypot(x,z)),dx=d*z,dz=-d*x;
    const a=p(s-dx,h,w-dz),b=p(s+dx,h,w+dz),c=p(u+dx,t,v+dz),e=p(u-dx,t,v-dz);
    const up=([a,b,c])=>[a,b+size,c];
    face(a,b,c,e,k); face(up(a),up(e),up(c),up(b),k);
    face(a,e,up(e),up(a),k); face(b,up(b),up(c),c,k);
  }
  return {p,point,box,wall,cylinder,body,bar,face};
}

function lookout(kit,f,H,E,offset) {
  const {wall,p,face}=tools(kit,f);
  // Leave an open chord on the uphill side next to the existing path.
  const grade=max(-.05,min(.05,(H[1]-H[0])/(rim[16][1]-rim[0][1])));
  const base=max(...H.map((h,i)=>h-grade*(end[i][1]-old[1])))+.065;
  const top=w=>base+grade*(w-old[1]),low=min(...H)-.65;
  const floor=wall(rim,low,base+4.04*abs(grade));
  floor.walkableRoof=true;
  if(grade)floor.rise=[old[1]-4.04-offset,top(old[1]-4.04),old[1]+4.04-offset,top(old[1]+4.04)];
  const centre=p(old[0],base,old[1]);
  for(let i=0;i<rim.length;i++){
    const [u,v]=rim[i],[r,w]=rim[(i+1)%rim.length];
    const A=p(u,top(v),v),B=p(r,top(w),w);
    face(A,centre,B,B,i%2?0xa79b8c:0xafa293);
    face(A,B,p(r,low,w),p(u,low,v),shade);
  }
  const rail=rim.slice(0,-1);
  fence(kit,f,rail,rail.map(([,w])=>top(w)),false);
  fence(kit,f,[rim[15],...path,yard[1]],[top(rim[15][1]),...E],true);
  const y=base+.155;
  tools(kit,shift(f,old),y).body(24,[[-.29,1.77],[0,1.77],[0,0,stone]],basalt);
  const foot=tools(kit,shift(f,old),y).cylinder(1.75,-.29,0,24);
  foot.walkableRoof=true;
  return y;
}

function fence(kit,f,row,heights,divide) {
  const {wall,box,bar}=tools(kit,f);
  for(let j=1;j<row.length;j++){
    const [u,v]=row[j-1],[r,w]=row[j],dx=r-u,dz=w-v,D=hypot(dx,dz);
    const n=divide?Math.ceil(D/2.1):1,low=heights[j-1],high=heights[j];
    const interpolate=t=>[u+dx*t,v+dz*t,low+(high-low)*t];
    for(let i=j===1&&!divide?0:1;i<=n;i++){
      const [a,b,h]=interpolate(i/n);
      box(a-.068,a+.068,b-.068,b+.068,h-(divide ? .38 : 0),h+1.04,wood,hidden.bottom);
      if(!divide)box(a-.077,a+.077,b-.077,b+.077,h+1.035,h+1.071,iron,hidden.bottom);
    }
    if(divide)bar([u,v,low-1.75],[r,w,high-1.75],.199,1.835,stone);
    for(const h of [.42,.88])bar([u,v,low+h],[r,w,high+h],.094,.10,timber);
    const a=.067*dz/D,b=-.067*dx/D;
    wall([[u+a,v+b],[r+a,w+b],[r-a,w-b],[u-a,v-b]],min(low,high)-.32,max(low,high)+1.04);
  }
}

// The 1919 tower follows gen_hero_jeju_udo_old_lighthouse.py. Preserve the
// gallery and lantern heights, 24 posts, ten glazing bars and the spindle.
function former(kit,f,y) {
  const {box,body,cylinder}=tools(kit,f,y);
  cylinder(1.17,-.15,4.1); cylinder(1.55,4.1,4.81); cylinder(.91,4.81,6.6);
  body(24,[[0,1.22],[.13,1.22],[.18,1.17],[2.2,1.126],[3.84,1.09],[3.91,1.16],
    [4.02,1.17],[4.1,1.48],[4.19,1.59],[4.33,1.59],[4.38,1.55],[4.38,1.02],
    [4.74,1.02],[4.87,.95],[4.94,.89],[4.94,.838]],ivory,
    (i,j)=>j<=3&&(i<2||i>=22));
  entrance(kit,f,y);
  lantern(kit,f,y,10,.838,4.94,5.91,metal);
  body(24,[[5.91,.838],[5.91,.94],[5.98,.96],[6.05,.94],[6.13,.80],[6.22,.63],[6.34,.43],
    [6.46,.25],[6.50,.21],[6.55,.18],[6.60,.11]],white);
  body(24,[[6.60,.11],[6.65,.16],[6.73,.15],[6.79,.08],[6.83,.032],[6.90,.019],[7.47,.018],[7.47,0]],metal);
  balcony(kit,f,y,24,1.51,4.36,.45,metal);
  box(-.31,.31,-.013,.013,7.10,7.127,iron);
  box(-.2,.2,-.017,.017,7.305,7.335,iron);
  box(-.2,-.114,-.015,.015,7.27,7.37,iron);
}

function entrance(kit,f,y) {
  const {box,face,p,wall}=tools(kit,f,y);
  wall([[-.64,.72],[.64,.72],[.64,1.34],[-.64,1.34]],0,2.42);
  // The door sits behind the jambs and stepped entrance cornice.
  box(-.607,.607,.825,1.066,2.12,2.207,ivory);
  box(-.635,.635,.821,.884,.026,2.135,ivory);
  box(-.45,.45,.881,.935,.08,1.86,0xc4ccca);
  box(-.39,.39,.93,.96,1.87,2.13,glass);
  box(-.55,.55,.89,1.38,0,.14,stone);
  for(const s of [-.525,.525]){
    box(s-.085,s+.085,.843,1.27,.06,2.2,white);
    for(const h of [.1,2.06])box(s-.119,s+.119,.875,1.31,h,h+.18,ivory);
  }
  for(const h of [.34,.87,1.48,1.83])box(-.405,.405,.934,.961,h-.0225,h+.0225,white);
  for(const [h,w,d,t] of [[2.175,.67,1.26,.09],[2.265,.73,1.31,.0825],[2.3475,.75,1.335,.055]])
    box(-w,w,.83,d,h,h+t,ivory);
  for(let i=0;i<14;i++){
    const a=PI*i/14,b=PI*(i+1)/14;
    const arc=(q,r,d)=>p(r*cos(q),2.36+r*sin(q),d);
    for(const [r,t,d] of [[.59,.65,1.225],[.535,.562,1.17]]){
      face(arc(a,r,d),arc(a,t,d),arc(b,t,d),arc(b,r,d),white);
      for(const k of [r,t])face(arc(a,k,.83),arc(a,k,d),arc(b,k,d),arc(b,k,.83),ivory);
    }
  }
  box(-.0725,.0725,1.07,1.275,2.86,3.1,white);
  // Harbour heritage marker and tilted information board. No copied artwork.
  box(-1.13,-.73,.9,1.34,.01,.77,0x244478);
  face(p(-1.13,.77,1.34),p(-.73,.77,1.34),p(-.73,1.12,1.11),p(-1.13,1.12,1.11),shade);
  box(.71,1.20,.79,1.15,0,.46,stone);
  box(.78,1.13,1.15,1.166,.075,.4,iron);
}

function lantern(kit,f,y,n,r,a,b,k) {
  const {body,point,face}=tools(kit,f,y);
  const count=n*2, width=n===10 ? .0175 : .026;
  for(let i=0;i<count;i++) {
    const u=tau*i/count,v=tau*(i+1)/count;
    const L=point(u,r,a),R=point(v,r,a),U=point(u,r,b),V=point(v,r,b);
    face(L,R,V,U,i%4<2?0x496574:0x374e5c);
    const post=n===10 ? .84 : r;
    if(i%2===(n===10?1:0))
      tools(kit,shift(f,[post*sin(u),post*cos(u)]),y).box(-width,width,-width,width,a,b,k,hidden.top|hidden.bottom);
  }
  body(count,[[a+.004,r-.07],[a+.004,r+.032],[a+.045,r+.032]],k);
  body(count,[[b-.045,r+.032],[b-.004,r+.032],[b-.004,r-.07]],k);
}

function balcony(kit,f,y,n,r,a,h,k) {
  const {body}=tools(kit,f,y);
  for(const z of k===metal?[4.55,4.79]:[a+.42*h,a+h-.035])body(n,[[z,r+.02],[z+.035,r+.02],[z+.035,r-.022]],k);
  for(let i=0;i<n;i++){
    const q=tau*(i+.5)/n;
    const {p,face,box}=tools(kit,shift(f,[0,0],-q),y);
    face(p(-.024,a,r),p(.024,a,r),p(.024,a+h,r),p(-.024,a+h,r),k);
    face(p(0,a,r-.024),p(0,a,r+.024),p(0,a+h,r+.024),p(0,a+h,r-.024),k);
    if(k===metal)box(-.055,.055,1.03,1.22,3.91,4.06,ivory,hidden.top|hidden.left);
  }
}

// Replica of the early pole light, between the two masonry towers.
// North end of the timber hut is glazed, south end has a boarded door.
function beacon(kit,f,H) {
  const sill=(H[2]+H[3])*.5, y=max(sill,...H.map(h=>h-.4))+.035, low=min(...H)-.32-y;
  const {wall,box,face,p}=tools(kit,f,y);
  wall([[-1.52,-2],[1.52,-2],[1.52,2],[-1.52,2]],low,3);
  box(-1.52,1.52,-2,2,low,.04,shade,hidden.bottom|hidden.top);
  box(-1.5,1.5,-1.99,1.99,.04,2.38,ivory,hidden.bottom|hidden.top);
  for(const s of [-1,1]){
    const L=p(0,3.11,1.99*s);
    face(p(-1.5,2.38,1.99*s),p(1.5,2.38,1.99*s),L,L,ivory);
    for(const v of [-1.94,1.94])box(1.45*s-.08,1.45*s+.08,v-.08,v+.08,.04,2.39,white);
    const roof=(v,h)=>[p(0,3.11+h,v),p(1.72*s,2.27+h,v)];
    const [a,b]=roof(-2.21,0),[c,d]=roof(2.21,0);
    const [A,B]=roof(-2.21,.118),[C,D]=roof(2.21,.118);
    face(a,b,d,c,shade); face(A,C,D,B,white);
    face(a,A,B,b,metal); face(b,B,D,d,metal); face(c,d,D,C,metal);
    const q=(v,h)=>p(1.506*s,h,v);
    for(let i=1;i<=9;i++){
      const h=i*.235;
      face(q(-1.92,h),q(1.92,h),q(1.92,h+.012),q(-1.92,h+.012),shade);
    }
  }
  // Accommodate the cross-slope under the door with short sills only
  // where this terrain places the threshold above a single low step.
  if(y-sill>.18)for(let i=0;i<2;i++){
    const v=2+i*.64, h=.04-(y-sill+.04)*(i+1)/3+i*.042;
    box(-.53,.53,v,v+.64,low,h,stone,hidden.bottom|hidden.left);
    wall([[-.53,v],[.53,v],[.53,v+.64],[-.53,v+.64]],low,h).walkableRoof=true;
  }
  box(-.45,.45,1.99,2.013,.04,1.91,shade);
  for(let i=0;i<6;i++)box(-.425+.143*i,-.294+.143*i,2.013,2.033,.05,1.88,white,hidden.left);
  box(.27,.34,2.033,2.095,.8,.95,iron);
  box(-1.32,1.32,-2.016,-1.98,.12,2.29,glass);
  for(const u of [-1.26,-.425,.425,1.26])box(u-.036,u+.036,-2.04,-2.014,.11,2.31,metal);
  box(-1.27,1.27,-2.036,-2.011,.39,.45,metal);
  box(-.181,.181,-.174,.174,2.99,7.64,white,hidden.bottom);
  box(-.214,.214,-.197,.197,7.46,7.57,metal);
  box(-.047,.047,-.29,.36,7.61,7.77,metal);
  box(-.013,.013,-.283,-.256,5.62,7.62,iron);
  const lamp=tools(kit,shift(f,[0,-.27]),y);
  lamp.body(8,[[5.08,.14],[5.19,.15],[5.47,.15,blue],[5.51,.2],[5.62,.065],[5.62,0]],iron);
}

// White concrete, wraparound blue windows and red rails, as seen from
// the western walk. Frame +s runs down each facade, -w is outwards.
function windows(kit,f,y,n,pitch,height) {
  const {box,p,face}=tools(kit,f,y), a=n*pitch/2;
  box(-a-.07,a+.07,-.065,.01,-.05,height+.045,metal,hidden.right);
  for(let i=0;i<n;i++){
    const u=-a+i*pitch+.044,v=u+pitch-.088;
    const panel=(h,t,k)=>face(p(u,h,-.078),p(v,h,-.078),p(v,t,-.078),p(u,t,-.078),k);
    panel(.028,.494*height,blue);
    panel(.53*height,height-.018,glass);
  }
  box(-a-.14,a+.14,-.22,.006,height+.095,height+.17,white,hidden.right);
}

function rails(kit,f,y,span) {
  const {box,face,p}=tools(kit,f,y), a=span/2, n=Math.ceil(span/1.29);
  for(const h of [.31,.75])box(-a,a,-.033,.033,h,h+.052,red);
  for(let i=0;i<=n;i++){
    const u=i*span/n-a;
    face(p(u-.026,0,0),p(u+.026,0,0),p(u+.026,.777,0),p(u-.026,.777,0),deep);
    face(p(u,0,-.026),p(u,0,.026),p(u,.777,.026),p(u,.777,-.026),deep);
  }
}

function station(kit,f,H) {
  const y=max(H[2][0],H[2][3])+.07;
  const {p,face,box,wall}=tools(kit,f,y);
  const low=i=>min(...H[i])-y-.63;
  // Recessed porch on the north flank. Both it and the circular lookout
  // are supported down to the downhill edge even on coarse terrain.
  const porch=wall(yard,low(2),0);
  porch.walkableRoof=true;
  const outline=yard.map(([u,v])=>p(u,0,v));
  face(outline[0],outline[3],outline[2],outline[1],stone);
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    const b=k=>p(yard[k][0],low(2),yard[k][1]);
    face(outline[i],outline[j],b(j),b(i),shade);
  }
  rails(kit,shift(f,[3.48,-11.11]),y,9.58);
  rails(kit,shift(f,[8.28,-9.83],PI/2),y,2.57);
  wall([[-1.31,-11.18],[8.34,-11.18],[8.34,-11.06],[-1.31,-11.06]],0,.8);
  wall([[8.22,-11.07],[8.34,-11.07],[8.34,-8.44],[8.22,-8.44]],0,.8);
  const footing=min(low(2),low(3));
  wall(rooms,footing,4.16);
  box(-1.8,8.35,-8.44,2,footing,.18,shade,hidden.bottom|hidden.top);
  box(-1.8,8.35,-8.44,2,.18,3.53,ivory,hidden.bottom|hidden.top);
  box(-2.07,8.62,-8.69,2.24,3.53,3.75,shade);
  box(-2.05,8.60,-8.68,2.22,3.75,4.16,white,hidden.bottom);
  box(-1.82,8.38,-8.45,1.97,4.16,4.177,0x79938b,hidden.bottom);
  for(const u of [.27,3.62,6.8])windows(kit,shift(f,[u,-8.44]),y+.98,2,.741,1.34);
  windows(kit,shift(f,[-1.8,-6.18],-PI/2),y+.07,2,.719,2.18);
  windows(kit,shift(f,[8.35,-3.88],PI/2),y+1.09,4,1.01,1.26);
  rails(kit,shift(f,[3.27,-8.58]),y+4.16,10.53);
  rails(kit,shift(f,[8.49,-3.25],PI/2),y+4.16,10.58);
  rails(kit,shift(f,[-1.96,-3.25],PI/2),y+4.16,10.58);

  const deck=max(4.3,H[4][3]-y+1.04), top=deck+3.66;
  // The setback keeps the 2.6 m public footpath clear along the rising hill.
  wall([house[0],house[1],house[2],[-3.45,19.1]],low(4),deck);
  wall([house[4],house[5],[-3.45,19.1],house[3]],low(4),deck);
  box(-3.45,5.32,1.8,19.1,low(4),deck-.13,ivory,hidden.bottom|hidden.top);
  box(-4.72,-3.45,7,19.1,low(4),deck-.13,ivory,hidden.bottom|hidden.top|hidden.end);
  box(-3.56,5.44,1.97,19.15,deck-.13,deck,white);
  box(-4.85,-3.56,6.95,19.15,deck-.13,deck,white,hidden.end);
  for(const v of [4.75,8.53,12.31,16.09])
    windows(kit,shift(f,[5.32,v],PI/2),y+deck-2.81,2,.843,1.68);
  for(const v of [9.2,12.25,15.3])windows(kit,shift(f,[-4.72,v],-PI/2),y+deck-.94,2,.75,.521);
  wall([[-4.29,6.45],[4.74,6.45],[4.74,18.4],[-4.29,18.4]],deck,top);
  box(-4.29,4.74,6.45,18.4,deck,top-.45,ivory,hidden.top|hidden.bottom);
  box(-4.51,4.96,6.17,18.67,top-.45,top-.26,shade);
  box(-4.47,4.92,6.22,18.62,top-.26,top,white,hidden.bottom);
  box(-4.21,4.66,6.47,18.37,top,top+.024,0x77978d,hidden.bottom);
  for(const [u,a] of [[4.74,PI/2],[-4.29,-PI/2]]){
    for(const v of [9.61,14.95])windows(kit,shift(f,[u,v],a),y+deck+.9,4,1.09,1.72);
    rails(kit,shift(f,[u+.45*Math.sign(u),12.45],a),y+deck,11.74);
  }
  windows(kit,shift(f,[.451,6.45]),y+deck+.77,6,1.11,1.94);
  windows(kit,shift(f,[1.96,18.4],PI),y+deck+.09,2,.816,2.05);
  windows(kit,shift(f,[-1.16,18.4],PI),y+deck+.78,2,.62,1.36);
  rails(kit,shift(f,[.29,18.86]),y+deck,9.61);
  const rear=max(...H[5])-y+.46;
  for(const u of [-4.56,5.16]){
    box(u-.16,u+.16,19.1,27.9,low(5),rear,ivory,hidden.bottom);
    box(u-.198,u+.198,19.1,27.94,rear,rear+.105,stone,hidden.bottom);
    wall([[u-.16,19.1],[u+.16,19.1],[u+.16,27.9],[u-.16,27.9]],low(5),rear+.105);
  }
  antenna(kit,shift(f,[-2.17,15]),y+top);
  return y;
}

function antenna(kit,f,y) {
  const {box,bar}=tools(kit,f,y);
  box(-1,1,-1,1,.02,.29,shade,hidden.bottom);
  for(const a of [-.82,.82])for(const b of [-.82,.82]){
    box(a-.055,a+.055,b-.055,b+.055,.29,3.01,metal);
    for(const h of [.28,1.56]){
      bar([a,b,h],[-a,b,h+1.25],.057,.07,white);
      bar([a,b,h],[a,-b,h+1.25],.057,.07,white);
    }
  }
  box(-.96,.96,-.96,.96,2.87,3,metal);
  box(-.072,.072,-.072,.072,3,4.59,white);
  box(-.55,.55,-.34,.34,3.18,3.41,shade);
}

function light(kit,f,y) {
  const {body,box,cylinder}=tools(kit,f,y);
  cylinder(1.61,4.16,9.08,16);
  cylinder(2.55,9.08,10.94,20);
  cylinder(1.55,10.94,14.35,16);
  body(32,[[4.16,1.71],[4.51,1.71],[4.61,1.61],[8.9,1.61],[9.03,1.77],
    [9.14,2.48],[9.24,2.57],[9.32,2.52],[9.98,2.52],[10.03,2.59],[10.14,2.59],
    [10.19,2.51],[10.19,1.69],[10.61,1.69],[10.7,1.86],[10.8,1.86],[10.85,1.74],
    [10.95,1.83],[11.065,1.81],[11.1,1.39]],white);
  balcony(kit,f,y,24,2.47,10.17,.68,red);
  for(let i=0;i<20;i++){
    const side=tools(kit,shift(f,[0,0],-tau*i/20),y);
    side.box(-.065,.065,1.54,2.4,9.012,9.169,shade,hidden.top|hidden.left);
    side.box(-.11,.11,2.45,2.611,9.435,9.809,metal,hidden.bottom|hidden.left);
    side.box(-.14,.14,2.46,2.644,9.365,9.465,white,hidden.left);
  }
  lantern(kit,f,y,12,1.39,11.1,13.44,red);
  for(const h of [11.42,13.12])body(12,[[h,1.425],[h+.048,1.425]],red);
  body(24,[[13.44,1.39],[13.45,1.63,deep],[13.55,1.63],[13.63,1.34],[13.94,1.34],
    [13.99,1.43],[14.13,1.24],[14.37,.71],[14.48,.67],[14.59,.398],[14.76,.18],
    [14.89,.246],[15.025,.25],[15.19,.16],[15.26,.055],[15.29,0]],red);
  body(8,[[15.22,.049],[16,.026],[16,0]],iron);
  for(const h of [15.45,15.68])box(-.177,.177,-.02,.02,h,h+.045,deep);
  for(const u of [-.244,.244])box(u-.025,u+.025,1.819,1.869,10.19,13.75,red);
  for(let i=0;i<=11;i++)box(-.25,.25,1.828,1.871,10.275+.302*i,10.311+.302*i,red);
  for(const h of [11.01,13.47])box(-.04,.04,1.26,1.86,h,h+.045,deep);
}
