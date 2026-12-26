// Sihwa Tidal Power Culture Center. K-water's opening notice (60401): 75 m.
// Local +u follows the service road NE, +v points towards the seawall road.
// Estimate the other dimensions from the three old outlines, the architecture
// article (a-news.kr 1634) and the 2023 aerial photos of the two buildings.
import { shapes } from '../places/shapes.js';

const { atan2, cos, sin, PI, min, max } = Math;
const yaw = atan2(34,76.6), c = cos(yaw), s = sin(yaw);
const site = (x,z,u,v) => [x+c*u+s*v,z-s*u+c*v];
// Survey the paving joints as well as the tower, wing and pier footings.
const pierSite=[-18,37];
const guide = [[-39.45,17.82],[-23.5,17.82],[-12.4,17.82],[5.7,17.82],
  [-26.9,24.77],[-31.2,33.37],[-33.85,38.67]];
const survey = (x,z) => [[-3,17],[0,17],[0,0],[1,-27],[15,-23],
  pierSite,[7,31],[39,12],[29,32],...guide].map(p=>site(x,z,...p));
export function samples({xz}) { return survey(...xz(37.312811,126.609269)); }

const rect = (a,b,r,t) => [[a,r],[b,r],[b,t],[a,t]];
const ring = (u,v,r,n) => Array.from({length:n},(_,i)=>[u+r*cos(i*2*PI/n),v+r*sin(i*2*PI/n)]);
const at = ([u,v],y) => [u,y,v];
const mix = ([x,z],[u,v],t) => [x+(u-x)*t,z+(v-z)*t];
const caps=(_,z,ny)=>ny!==0;
const frost=0x7596a0, frame=0x303942;
const zinc=0xbabdc1, trim=0xe3e1db, slate=0x565963, steel=0x8c969d, glass=0x345365, blue=0x223a51, gold=0xb59355;

export function build({THREE,x,z,height}) {
  const S=shapes(THREE).move(0,0,0,yaw), solids=[];
  const ground=survey(x,z).map(p=>height(...p)), base=max(ground[0],ground[1])+.024;
  const foot=min(...ground)-base-.32;
  function solid(P,low,high,walkableRoof=false) {
    const pts=P.map(p=>site(x,z,...p)), X=pts.map(p=>p[0]), Z=pts.map(p=>p[1]);
    solids.push({pts,x0:min(...X),x1:max(...X),z0:min(...Z),z1:max(...Z),
      top:base+high,bottom:base+low,walkableRoof});
  }
  // Reuse one block and one steel section in the single vertex-colour mesh.
  const block=new THREE.BoxGeometry(), pane=new THREE.PlaneGeometry(), section=new THREE.CylinderGeometry(1,1,1,4,1,true);
  const M=new THREE.Matrix4(), q=new THREE.Quaternion(), up=new THREE.Vector3(0,1,0);
  const d=new THREE.Vector3(), scale=new THREE.Vector3(), p=new THREE.Vector3();
  // S.geo copies every face immediately. Reuse the four corners for all
  // the crown, curtain wall and paving faces, including non-planar ones.
  const panel=new THREE.BufferGeometry(), points=new THREE.Float32BufferAttribute(12,3);
  panel.setAttribute('position',points);
  panel.setIndex([0,1,2,0,2,3]);
  S.quad = (a,b,c,d,k) => {
    points.array.set(a); points.array.set(b,3); points.array.set(c,6); points.array.set(d,9);
    panel.computeVertexNormals();
    S.geo(panel,k);
  };
  S.box = (u,h,v,w,t,b,k,a=0) => S.geo(block,k,M.makeRotationY(a).scale(scale.set(w,t,b)).setPosition(u,h+t/2,v));
  S.strip = (u,h,v,w,t,k,a) => S.geo(pane,k,M.makeRotationY(a).scale(scale.set(w,t,1)).setPosition(u,h+t/2,v));
  S.bar = (a,b,r,color=steel) => {
    d.set(...b).sub(p.set(...a));
    p.addScaledVector(d,.5);
    scale.set(r,d.length(),r);
    S.geo(section,color,M.compose(p,q.setFromUnitVectors(up,d.normalize()),scale));
  };
  tower(S,solid,foot);
  wing(S,solid,foot);
  crossing(S,solid,foot);
  hall(S,solid,foot);
  plaza(S,ground.slice(-guide.length),base);
  benches(S,solid,ground[5]-base,ground[9]-base,ground[12]-base);
  block.dispose(); pane.dispose(); section.dispose(); panel.dispose();
  const mesh=S.mesh(undefined,'sihwa');
  mesh.position.set(x,base,z);
  mesh.geometry.deleteAttribute('uv');
  mesh.castShadow=false;
  return {mesh,solids};
}

// The concrete core is off-centre. The exposed steel braces support the seaward overhang.
function tower(S,solid,foot) {
  const core=0xd6cfc1, n=40;
  S.box(0,foot,2,7.2,66.3-foot,7.2,core);
  solid(rect(-3.6,3.6,-1.6,5.6),foot,66.3);
  for(const side of [-1,1]){
    S.box(side*3.6,.05,1,.08,65.9,1.06,blue);
    S.box(.75,1,2+side*3.6,1.05,65,.1,glass);
    for(let j=0;j<18;j++) S.strip(side*3.66,2+3.5*j,1,1.08,.12,steel,side*PI/2);
  }
  for(let i=0;i<18;i++){
    const v=-1.25+i*.38;
    if(v<.45 || v>1.55) S.strip(-3.62,16,v,.18,47,steel,-PI/2);
  }
  const polar=(j,r,y)=>[r*cos(j*2*PI/n),y,r*sin(j*2*PI/n)];
  // Annular soffit, bowed dark glass, narrow cap and the open maintenance ring.
  const bands=[[6.9,65.6,slate],[7.3,63.9,slate],[11.2,64,0x818489],[12.38,64.94,slate],
    [12.9,66.45,blue],[12.8,68.64,glass],[12.1,70.15,0x4a6678],[11.8,70.44,zinc]];
  for(let j=0;j<n;j++){
    for(let i=1;i<bands.length;i++){
      const [r,y]=bands[i-1], [R,Y,color]=bands[i];
      S.quad(polar(j,r,y),polar(j,R,Y),polar(j+1,R,Y),polar(j+1,r,y),color);
    }
    S.quad(polar(j,6.8,62.3),polar(j,8.45,62.3),polar(j+1,8.45,62.3),polar(j+1,6.8,62.3),steel);
    for(let i=3;i<6;i++){
      const [r,y]=bands[i], [R,Y]=bands[i+1];
      S.quad(polar(j,r+.04,y),polar(j,R+.04,Y),polar(j+.05,R+.04,Y),polar(j+.05,r+.04,y),steel);
    }
    S.quad(polar(j,8.45,62.3),polar(j,8.45,62.46),polar(j+1,8.45,62.46),polar(j+1,8.45,62.3),slate);
    S.quad(polar(j,8.45,63.28),polar(j,8.45,63.38),polar(j+1,8.45,63.38),polar(j+1,8.45,63.28),zinc);
    if(!(j%2)) S.bar(polar(j,8.4,62.28),polar(j,8.4,64.1),.062,zinc);
    if(!(j%4)) S.bar(polar(j,3.2,62.32),polar(j,8.42,62.32),.14,steel);
  }
  S.unseen=(_,z,ny)=>ny>0; // The cap is entirely inside the wider roof above.
  S.tube(0,65.54,0,7.1,7.1,4.69,slate,n);
  S.unseen=null;
  S.tube(0,70.2,0,11.86,11.8,.26,zinc,n);

  // Both web frames rise outwards at the sea-facing corner of the core.
  for(const side of [-1,1]){
    const leg=(r,y)=>[(r+side*2.15)*Math.SQRT1_2,y,2+(side*2.15-r)*Math.SQRT1_2];
    const root=leg(2.77,50.5), end=leg(12,64.08), inner=leg(9.13,64.08);
    S.bar(root,end,.225,zinc);
    S.bar(root,inner,.15,steel);
    for(let j=1;j<=4;j++){
      const web=p=>p.map((d,i)=>root[i]+(d-root[i])*j/5);
      S.bar(web(end),web(inner),.115,slate);
    }
  }
  // Inclined cover on the flat roof.
  const Q=rect(-3.2,3.2,-3.1,3.1), h=[74.96,74.96,71.25,71.25];
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    S.quad(at(Q[j],70.4),at(Q[i],70.4),at(Q[i],h[i]),at(Q[j],h[j]),core);
  }
  S.quad(...[3,2,1,0].map(i=>at(Q[i],h[i])),slate);
  S.bar([-3.2,74.96,-3.1],[3.2,74.96,-3.1],.04,steel);
  solid(ring(0,0,8.5,20),62.3,64);
  solid(ring(0,0,12.9,n),64,68.64);
  solid(ring(0,0,11.8,n),68.64,70.46,true);
  solid(Q,70.46,75);
}

// A clockwise perimeter from the ground, viewed from the sea. Each quad
// has a cap and soffit. Adjacent bays share the edge without an inner wall.
function slab(S,P,y,h,color) {
  S.quad(...P.map(p=>at(p,y)),slate);
  S.quad(...P.slice().reverse().map(p=>at(p,h)),color);
}
function facade(S,a,b,y,h,color,count=0) {
  S.quad(at(b,y),at(a,y),at(a,h),at(b,h),color);
  if(!count) return;
  const angle=atan2(b[1]-a[1],a[0]-b[0]), screen=color===gold||color===zinc;
  const mullion=color===frost ? frame : steel;
  if(!screen){
    const [u,v]=mix(a,b,.5), w=Math.hypot(b[0]-a[0],b[1]-a[1]);
    S.strip(u+.045*sin(angle),color===frost ? 2.65 : (y+h)/2,v+.045*cos(angle),w,.093,mullion,angle);
    if(color===frost) S.strip(u+.04*sin(angle),y,v+.04*cos(angle),w,.34-y,frame,angle);
  }
  for(let j=0;j<count;j++){
    const [u,v]=mix(a,b,(j+.5)/count);
    const depth=screen ? .06 : .04, x=u+depth*sin(angle), z=v+depth*cos(angle);
    if(screen){
      S.strip(x,y,z,.26,h-y,color===gold ? (j%3?0xd2b36b:0x9f7c45) : trim,angle+.8);
      S.strip(x+.17*cos(angle),y,z-.17*sin(angle),.26,h-y,color===gold ? 0x99753a : steel,angle-.8);
    }else {
      const sill=color===frost ? .34 : y;
      S.strip(x,sill,z,.092,h-sill,mullion,angle);
    }
  }
}
function volume(S,solid,P,y,h,color,count=0) {
  slab(S,P,y,h,zinc);
  P.forEach((a,i)=>facade(S,a,P[(i+1)%4],y,h,color,count));
  solid(P,y,h,true);
}

function wing(S,solid,foot) {
  // Two floors of glazing with a projecting fascia on the sea side.
  const P=[[-5,-4],[.1,-27.1],[15.4,-22.5],[9.6,-1.4]];
  const inset=P.map(p=>mix(p,[5,-13],.14));
  volume(S,solid,inset,foot,4.47,glass,9);
  volume(S,solid,P,4.47,4.94,zinc);
  volume(S,solid,inset,4.94,9.39,blue,10);
  volume(S,solid,P,9.39,10.03,trim);
  // Balcony along the outside faces of the sea wing. The bridge meets
  // the gap in the fourth side. Its handrails return to the glass wall.
  const returnAt=u=>mix(P[3],P[0],(u-P[3][0])/(P[0][0]-P[3][0]));
  const perimeter=[returnAt(-3.52),...P,returnAt(7.34)];
  for(let j=1;j<perimeter.length;j++){
    const a=perimeter[j-1], b=perimeter[j];
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.ceil(len/2.3);
    const inner=p=>[p[0]-.09*(b[1]-a[1])/len,p[1]+.09*(b[0]-a[0])/len];
    solid([a,b,inner(b),inner(a)],4.94,5.96);
    for(const h of [5.34,5.91]) S.bar(at(a,h),at(b,h),.048,zinc);
    for(let i=0;i<n;i++){
      const p=mix(a,b,i/n);
      S.bar(at(p,4.93),at(p,5.92),.055,steel);
    }
  }
  S.box(0,foot,-3.41,7.16,9.72-foot,4.1,glass);
  solid(rect(-3.58,3.58,-5.46,-1.36),foot,9.72,true);
}

function crossing(S,solid,foot) {
  // From the plaza up to the outdoor landing. Keep the rest of the
  // passage beneath the bridge open at walking height.
  const deck=4.86, steps=26, rise=deck/steps, pitch=.35;
  function span(a,b,r,t) {
    S.box((a+b)/2,4.47,(r+t)/2,b-a,.39,t-r,zinc);
    solid(rect(a,b,r,t),4.47,deck,true);
  }
  span(-3.3,3.65,5.6,7.9);
  span(3.65,7.4,-4.5,13.3);
  // The exposed stair has a sloping soffit. The upper twelve treads leave
  // over 2.2 m of headroom for the path between the tower and the court.
  const left=-3.31, right=.41;
  S.quad([left,4.47,7.9],[right,4.47,7.9],[right,-.39,17],[left,-.39,17],steel);
  // The stringers and continuous soffit hide the undersides of all treads.
  S.unseen=(_,z,ny,nz)=>ny<0 || nz<0;
  for(let j=0;j<steps;j++){
    const h=deck-j*rise, r=7.9+j*pitch;
    S.box(-1.45,h-.36,r+pitch/2,3.7,.36,pitch,0x886952);
    solid(rect(-3.3,.4,r,r+pitch),j<12 ? h-.39-rise : foot,h,true);
  }
  S.unseen=null;
  for(const u of [-3.25,.35]){
    const edge=u<0 ? left : right;
    const cheek=[[edge,4.47,7.9],[edge,-.39,17],[edge,0,17],[edge,deck,7.9]];
    S.quad(...(u<0 ? cheek : cheek.reverse()),steel);
    for(let i=0;i<steps;i+=4){
      const low=i<12 ? deck-.39-(i+4)*rise : foot;
      solid(rect(u-.06,u+.06,7.9+i*pitch,7.9+min(i+4,steps)*pitch),low,deck+.84-i*rise);
    }
    S.bar([u,deck+1.08,7.9],[u,1.08,17],.078,trim);
    for(let j=0;j<=steps;j+=2) S.box(u,deck-j*rise-.08,7.9+j*pitch,.086,1.16,.086,steel);
  }
  for (const [u,v,w,d] of [[-3.25,6.75,.1,2.3],[7.34,4.98,.1,16.76],[3.71,10.6,.1,5.55],[2,7.85,3.3,.1],[3.71,.78,.1,9.6]]){
    S.box(u,deck,v,w,.12,d,steel);
    S.box(u,deck+.94,v,w,.08,d,trim);
    const count=Math.ceil((w+d)/1.3);
    // Only the first post projects past the end of each rail.
    for(let j=0;j<count;j++){
      S.unseen=j ? caps : null;
      S.box(u+(w>.1?w*(j/count-.5):0),deck,v+(d>.1?d*(j/count-.5):0),.06,.98,.06,steel);
    }
    S.unseen=null;
    solid(rect(u-w/2,u+w/2,v-d/2,v+d/2),deck,deck+1.02);
  }
  S.box(-1.28,deck,5.62,3.12,2.54,.13,blue);
  S.box(-1.28,deck,5.7,.07,2.52,.07,zinc);
  S.box(-1.28,deck+2.5,5.96,3.52,.12,.85,zinc);
  S.bar([-3.33,.1,17],[-3.33,deck-.18,7.9],.145,steel);
  S.bar([.43,.1,17],[.43,deck-.18,7.9],.145,steel);
}

function hall(S,solid,foot) {
  // The folded galleries overhang a glazed lobby and two round masonry piers.
  const A=[-20.6,39.85], B=[-18.66,25.35], C=[.15,25.1], D=[13.98,3.72], E=[41.52,2.46],
    F=[49.7,18.67], G=[31.8,29.26], H=[27.5,38.82], I=[18.95,34.9],
    K=[26.5,22.5], L=[21.49,13.59], M=[5.1,39.85];
  S.unseen=caps; // Pier caps sit inside the slab and below ground.
  for(const [u,v,r] of [[-10,32,5.03],[-1.2,31.6,3.61],[-17.5,36.78,.34]]){
    S.tube(u,foot,v,r,r,5.24-foot,r>1 ? 0x3a393e : slate,20);
    solid(ring(u,v,r,20),foot,5.24);
  }
  S.unseen=null;
  // Set the corner back along the old return to clear the right jamb
  // and preserve the path around the back.
  volume(S,solid,[[1.77,26.5],[11.92,13.52],[22,17.8],[6.8,31.2]],foot,5.27,frost,8);
  volume(S,solid,[[22,7],[38,6],[41,17],[26,22]],foot,5.25,slate);
  volume(S,solid,[K,G,H,I],foot,5.23,zinc);
  for(const P of [[A,B,C,M],[C,D,L,M],[D,E,F,L],[L,F,G,K],[K,G,H,I]]){
    slab(S,P,5.2,13.46,0xb2aba1);
    solid(P,5.2,13.46,true);
  }
  // The road-facing stair core has a single tall recess in the metal cladding.
  const [u,v]=mix(H,I,.31);
  S.strip(u+.03,.24,v+.05,.84,6.12,slate,atan2(I[1]-H[1],H[0]-I[0]));
  const T=mix(C,D,.06), U=mix(C,D,.68);
  const P=[A,B,C,U,D,E,F,G,H,I,K,L,M];
  const panels=[glass,gold,gold,blue,gold,zinc,gold,glass,zinc,zinc,gold,gold,zinc];
  P.forEach((a,j)=>{
    const b=P[(j+1)%P.length], length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    facade(S,a,b,5.2,5.99,steel);
    facade(S,a,b,5.99,12.72,panels[j],Math.ceil(length/(panels[j]===gold ? .73 : 1.16)));
    facade(S,a,b,12.72,13.46,trim);
  });
  // Low silver canopy above the glazed entry, rising along the diagonal crease.
  const V=[U[0]-4.9,U[1]], W=[T[0]-3.9,T[1]];
  S.quad(at(T,6.56),at(U,12.84),at(V,12.84),at(W,6.56),zinc);
  S.quad(at(T,6.08),at(W,6.08),at(V,12.36),at(U,12.36),slate);
  S.quad(at(W,6.08),at(W,6.56),at(V,12.84),at(V,12.36),trim);
  S.quad(at(W,6.08),at(T,6.08),at(T,6.56),at(W,6.56),trim);
  S.quad(at(U,12.36),at(V,12.36),at(V,12.84),at(U,12.84),steel);
  // A single prism for the full incline would cut through the bridge below.
  for(let i=0;i<3;i++){
    const a=i/3,b=(i+1)/3;
    solid([mix(W,V,a),mix(W,V,b),mix(T,U,b),mix(T,U,a)],6.08+6.28*a,6.56+6.28*b);
  }
  entry(S,solid,foot,T,U);
  // Grass roof in the inner fold, climbing from the lower level to the eastern gallery.
  const P0=[5.05,39.7], Q0=[19,34.85];
  S.quad(at(P0,5.8),at(Q0,9.92),at(K,12.1),at(L,12.1),0x70875d);
  S.quad(at(P0,5.8),at(P0,5.04),at(Q0,9.4),at(Q0,9.92),trim);
  S.quad(at(P0,5.04),at(L,11.58),at(K,11.58),at(Q0,9.4),steel);
  S.quad(at(P0,5.04),at(P0,5.8),at(L,12.1),at(L,11.58),trim);
  S.quad(at(Q0,9.4),at(K,11.58),at(K,12.1),at(Q0,9.92),trim);
  solid([P0,L,K,Q0],5.04,12.1);
}

// The article's courtyard and lobby views show the glass rising all the way
// to the sloping fascia. The footbridge meets its short, high end.
function entry(S,solid,foot,T,U) {
  const a=[-.8,T[1]], b=[3.65,13.3], t=(T[1]-b[1])/(T[1]-U[1]);
  const r=mix(T,U,t), peak=6.08+6.28*t;
  const P=[a,b,r,T];
  S.quad(...P.map(p=>at(p,4.47)),slate);
  P.forEach((p,j)=>facade(S,p,P[(j+1)%4],4.47,4.86,steel));
  facade(S,r,T,4.86,5.2,glass);
  facade(S,T,a,4.86,6.08,glass);
  facade(S,b,r,4.86,peak,glass);
  S.quad(at(b,4.86),at(a,4.86),at(a,6.08),at(b,peak),frost);
  for(let j=0;j<=8;j++){
    const p=mix(a,b,j/8);
    S.bar(at(p,4.86),at(p,6.08+(peak-6.08)*j/8),.07,frame);
  }
  for(const h of [7.45,9.62]){
    S.bar(at(mix(a,b,(h-6.08)/(peak-6.08)),h),at(b,h),.074,frame);
    S.bar(at(b,h),at(r,h),.074,frame);
  }
  for(const u of [4.26,5.525,6.79,7.4]) S.bar([u,4.86,13.3],[u,peak,13.3],.07,frame);
  for(const m of [-1,1]){
    S.strip(5.525+m*.63,4.93,13.28,1.14,2.44,blue,PI);
    S.box(5.525+m*.13,5.62,13.23,.05,1.02,.12,zinc);
  }
  // Keep the wall prisms within the same three slices as the roof above.
  for(let j=0;j<3*t;j++){
    const p=j/(3*t), q=min(1,(j+1)/(3*t));
    solid([mix(a,b,p),mix(a,b,q),mix(T,r,q),mix(T,r,p)],4.47,6.08+(peak-6.08)*q);
  }
  const lobby=rect(6.39,12.42,14.72,20.43);
  volume(S,solid,lobby,foot,5.23,frost);
  S.box(6.13,3.44,17.82,1.34,.23,5.36,trim);
  for(const v of [15.32,20.32]){
    S.box(6,foot,v,.93,3.44-foot,.35,trim);
    solid(rect(5.535,6.465,v-.175,v+.175),foot,3.44);
  }
  S.strip(6.37,.02,17.82,4.66,5.18,frame,-PI/2);
  for(let j=0;j<4;j++){
    const v=16.08+j*1.16;
    S.strip(6.35,.1,v,1.07,2.55,j===1||j===2 ? blue : frost,-PI/2);
    S.strip(6.35,2.76,v,1.07,.6,glass,-PI/2);
    S.strip(6.35,3.7,v,1.07,1.48,frost,-PI/2);
  }
  for(const v of [17.71,17.93]) S.box(6.31,.92,v,.14,1.15,.046,trim);
}

// A flush yellow tactile path across the existing plaza paving. Follow
// the measured ground at each joint, including the spur to the roadside.
function plaza(S,levels,base) {
  const [a,b,c,d,e,f,g]=guide.map((p,i)=>at(p,levels[i]-base+.016));
  function run(p,q) {
    const skew=q[2]===p[2] ? 0 : Math.hypot(1,(q[0]-p[0])/(q[2]-p[2]));
    const side=([x,y,z],w)=>skew ? [x-w*skew,y,z] : [x,y,z+w];
    for(let i=0;i<5;i++){
      const l=-.15+.06*i, r=l+.06;
      S.quad(side(p,l),side(p,r),side(q,r),side(q,l),i%2 ? 0xd9a442 : 0xefbf54);
    }
  }
  run(a,b);
  run(b,c);
  run(c,d);
  run([b[0],b[1],b[2]+.15],e);
  run(e,f);
  run(f,g);
}

// Two timber benches at the edge of the planting in the architect's plaza
// photo (a-news.kr 1634, image 1830). Their sizes and angle are estimates.
function benches(S,solid,pier,west,door) {
  const point=(t,d)=>[-20.35+.6*t+.8*d,24.85-.8*t+.6*d];
  // The pier and both ends of the tactile strip enclose this patch of lawn.
  const [x,z]=guide[0], du=(door-west)/(guide[3][0]-x);
  const dv=(pier-west-du*(pierSite[0]-x))/(pierSite[1]-z);
  const level=([u,v])=>west+(u-x)*du+(v-z)*dv;
  const angle=atan2(.8,.6), wood=0x955331;
  for(const t of [-1.04,1.04]){
    const y=level(point(t,0));
    const box=(a,d,h,w,r,b,k)=>{
      const [u,v]=point(t+a,d);
      S.box(u,y+h,v,w,r,b,k,angle);
    };
    for(const a of [-.86,.86]){
      S.unseen=caps;
      box(a,-.18,-.14,.066,.52,.068,frame);
      S.unseen=(_,z,ny)=>ny<0;
      box(a,.22,-.14,.066,1,.073,frame);
      S.unseen=null;
    }
    box(0,-.036,.37,1.81,.079,.44,wood);
    for(const d of [-.105,.035])
      S.quad(...rect(t-.9,t+.9,d,d+.009).reverse().map(p=>at(point(...p),y+.452)),frame);
    // The rear posts hide the ends of the three slats.
    S.unseen=(_,z,ny,nz)=>Math.abs(nz)>.7;
    for(const h of [.54,.67,.8])
      box(0,.22,h-.055,1.72,.11,.051,wood);
    S.unseen=null;
  }
  // A continuous hedge backs the seats. Keep one outline away from the paths.
  const row=rect(-1.95,1.95,-.26,1.7).map(p=>point(...p));
  solid(row,min(...row.map(level))-.2,max(...row.map(level))+.89);
  const bed=[point(-2.1,.27),point(2.1,.27),[-10.1,25.55],[-18.75,35.8]];
  const turf=bed.map(p=>at(p,level(p)+.019));
  S.quad(...turf.slice().reverse(),0x70854b);
  bed.forEach((p,j)=>{
    const k=(j+1)%4;
    S.quad(turf[j],turf[k],at(bed[k],level(bed[k])-.16),at(p,level(p)-.16),0x4f603a);
  });
  for(const t of [-1.25,0,1.25]){
    const p=point(t,1.08), y=level(p);
    S.unseen=h=>h<y-.05;
    S.ball(p[0],y+.27,p[1],t ? .7 : .77,t ? 0x61783b : 0x485e32,7,t ? .8 : .88);
    S.unseen=null;
  }
}
