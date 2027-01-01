// The seaward end of Pohang Plaza, Chongjin. Paired pale rounded ends
// with salmon wings and an open, stepped sun screen above each leading
// roof. Only the three cells containing these footprints use this worker.
import homes from './north-homes.js';
export default Object.assign(draw,homes);

const {hypot,abs,min,max,round,fround}=Math;
const angle=-23.22*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
const both=[-1,1];
const linear=hex=>[hex>>16,hex>>8&255,hex&255].map(v=>(v/255)**2.2);
const cream=linear(0xf1e9d8),pale=linear(0xe4decf),ivory=linear(0xf8f6eb);
const terra=linear(0xcd7149),peach=linear(0xe29265),ochre=linear(0xd7865c);
const buff=linear(0xd1ad83),basecoat=linear(0xa77757),shadow=linear(0x735342);
const roof=linear(0x968e83),cement=linear(0xbebab0),metal=linear(0x586569);
const glass=linear(0x344956),stone=linear(0xb3a28b),brass=linear(0xc59b6f);

// Centres of packed bounding boxes, west to east within each group.
// The low sinuous structure on the west stays independent. A footprint
// that changes shape or position returns to the common rendering path.
const sites=[
  [248713,-467920,11,1], [248684,-467908,14,0],
  [248738,-467853,11,2], [248709,-467840,14,0],
  [248770,-467790,11,3], [248741,-467777,14,0],
  [248930,-468014,11,1], [248957,-468025,4,0], [248985,-468037,13,3],
  [248965,-467951,11,2], [248992,-467961,4,0], [249020,-467973,13,3],
  [248991,-467886,11,3], [249018,-467896,4,0], [249046,-467908,13,3],
];

function draw(...args){
  const [b,wall,detail,coll,base,top,height,box,quad,earcut]=args;
  if(b.k!==1 || b.flags&194 || b.h<25 || b.h>47)return homes(...args);
  const {pts}=b,n=pts.length/2;
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
  for(let i=0;i<pts.length;i+=2){
    x0=min(x0,pts[i]); x1=max(x1,pts[i]);
    z0=min(z0,pts[i+1]); z1=max(z1,pts[i+1]);
  }
  const x=(x0+x1)/2,z=(z0+z1)/2;
  const here=sites.find(([a,b,k])=>k===n && abs(x-a)<.82 && abs(z-b)<.82);
  if(!here)return homes(...args);
  const edges=[];
  let area=0;
  for(let i=0;i<n;i++){
    const j=(i+1)%n,a=pts[2*i],b=pts[2*i+1],dx=pts[2*j]-a,dz=pts[2*j+1]-b;
    const len=hypot(dx,dz);
    if(len<.5)return homes(...args);
    area+=(a-x)*dz-(b-z)*dx;
    edges.push({a,b,tx:dx/len,tz:dz/len,len});
  }
  if(abs(area)<10)return homes(...args);
  const type=here[3],drum=type!==0,side=x<248850 ? 1 : -1;
  const orient=area>0?1:-1;
  let gate,score=-Infinity;
  for(const e of edges){
    e.nx=e.tz*orient;e.nz=-e.tx*orient;
    const across=(c*e.nx+s*e.nz)*side;
    const plaza=s*e.nx-c*e.nz;
    const rank=plaza*.71+across*.56+min(e.len,8)*.017;
    if(e.len>4.5 && rank>score){score=rank;gate=e;}
    e.visible=across>-.44||plaza>.26;
    e.strip=drum && type!==3 && ((plaza>.75&&across<.27)||(plaza<-.67&&across<.4));
  }
  // One bisector per corner and one shared displacement on both
  // adjoining elevations, including the shallow bows on the west side.
  for(let i=0;i<n;i++){
    const a=edges[(i+n-1)%n],b=edges[i],d=max(.37,1+a.nx*b.nx+a.nz*b.nz);
    b.dx=(a.nx+b.nx)/d;b.dz=(a.nz+b.nz)/d;
    const l=hypot(b.dx,b.dz);
    b.px=b.dx/l;b.pz=b.dz/l;
  }
  const rows=round(b.h/3.1),entry=top-b.h+4.19,step=(top-entry)/(rows-1);
  const slot=(round(x*2+z)&15)*2048+1024;
  const at=(a,y,d=0)=>[fround(a.a+d*a.dx),fround(y),fround(a.b+d*a.dz)];
  const R=earcut(pts),lid=edges.map(a=>wall.v(a.a,top,a.b,0,1,0,roof));
  for(let i=0;i<R.length;i+=3)wall.t(lid[R[i]],lid[R[i+1]],lid[R[i+2]]);
  let win=0;
  for(let i=0;i<n;i++){
    const a=edges[i],b=edges[(i+1)%n];
    const {nx,nz,tx,tz,len}=a;
    const count=max(1,round(len/(drum ? 2.42 : 2.97)));
    const tone=a.strip?terra:drum?(type===3?peach:cream):(i%3===1?ochre:peach);
    const V=(q,y,u,v)=>wall.v(q.a,y,q.b,drum?q.px:nx,0,drum?q.pz:nz,tone,drum?7010:7020,u,slot+v);
    wall.q(V(a,entry,0,0),V(b,entry,count,0),V(b,top,count,rows-1),V(a,top,0,rows-1));
    win+=count*(rows-1);
    const glazing=max(1,round(len/4.1));
    const glassV=(q,y,u)=>wall.v(q.a,y,q.b,nx,0,nz,basecoat,7010,u,slot-1+(y-entry+4.19)/4.19);
    wall.q(glassV(a,base,0),glassV(b,base,glazing),glassV(b,entry,glazing),glassV(a,entry,0));
    // Keep the crown and shop cornice when the projecting balcony
    // edges give way to the window shader in the middle distance.
    const band=(B,y,h,d,col)=>{
      const cap=(q,Y)=>B.v(...at(q,Y,d),drum?q.px:nx,0,drum?q.pz:nz,col,7000);
      B.q(cap(a,y),cap(b,y),cap(b,y+h),cap(a,y+h));
      quad(B,[at(a,y),at(b,y),at(b,y,d),at(a,y,d)],0,-1,0,shadow);
      quad(B,[at(a,y+h),at(b,y+h),at(b,y+h,d),at(a,y+h,d)],0,1,0,cement);
    };
    band(wall,top-.32,.57,.36,drum?ivory:cream);
    band(wall,entry-.39,.48,.56,pale);
    if(!detail)continue;
    for(let r=1;r<rows-1;r++){
      const y=entry+step*r;
      const accent=a.strip?terra:drum?(type===1?ivory:cream):a.visible?peach:ochre;
      band(detail,y-.17,drum ? .74 : .49,drum ? .43 : .31,accent);
    }
    // The tiled ground storey and inset panels under the canopy.
    const point=(u,y,d)=>[fround(a.a+u*tx+d*nx),fround(y),fround(a.b+u*tz+d*nz)];
    const face=(l,r,y,Y,d,col)=>quad(detail,[point(l,y,d),point(r,y,d),point(r,Y,d),point(l,Y,d)],nx,0,nz,col,7000);
    const low=entry-3.62;
    face(0,len,base,low,.048,stone);
    if(!a.visible)continue;
    for(let j=0;j<glazing;j++){
      const u=j*len/glazing;
      face(u,u+.29,low,entry-.39,.073,buff);
      face(u+.29,u+.37,low,entry-.39,.092,cream);
    }
    if(a===gate){
      const m=len*.5,[X,,Z]=point(m,base,0);
      const y=height(X,Z),lintel=min(y+2.8,entry-.73);
      if(lintel-y>1.96){
        const part=(u,h,d,w,H,D,t)=>box(detail,...point(u,h,d),w,H,D,t,tx,tz,7000,true);
        face(m-1.84,m+1.84,base,lintel+.22,.106,metal);
        face(m-1.57,m+1.57,y,lintel,.14,glass);
        for(const j of [-1,0,1])face(m+1.42*j-.07,m+1.42*j+.07,y,lintel,.185,cement);
        face(m-1.52,m+1.52,lintel-.43,lintel-.33,.185,pale);
        for(const sign of both)part(m+sign*.215,y+.91,.263,.08,.45,.084,brass);
        part(m,lintel+.064,.68,4.23,.18,1.59,pale);
        part(m,lintel+.16,1.45,4.24,.145,.102,terra);
        part(m,y-.32,.35,3.88,.39,1.01,stone);
      }
    }
  }
  if(detail){
    roofline(detail,box,quad,x,z,top,drum,type,side);
    coll.push({pts,x0,z0,x1,z1,top,k:b.k,gw:false,win,proceduralFacade:0});
  }
  return true;
}

// A ventilated lantern inside two open frames. The angled outriggers
// leave space and sky between the rails, as in the construction view.
function roofline(B,box,quad,x,z,top,drum,type,side){
  const at=(u,y,v)=>[x+u*c-v*s,top+y,z+u*s+v*c];
  const block=(u,y,v,w,h,d,col)=>box(B,...at(u,y,v),w,h,d,col,c,s,7000,true);
  if(!drum){
    block(0,-.06,0,8.7,2.46,5.1,ochre);
    block(0,2.4,0,9.18,.22,5.6,pale);
    for(const i of both){
      block(0,.39,i*2.584,6.14,1.68,.093,metal);
      for(let j=0;j<4;j++)block(0,.54+.385*j,i*2.636,6.24,.105,.18,cement);
    }
    return;
  }
  const main=type===1;
  block(0,-.04,0,10.3,1.74,7.2,terra);
  block(0,1.7,0,10.84,.24,7.72,pale);
  if(main){
    block(0,1.94,0,6.3,1.31,4.1,cement);
    for(const i of both)block(0,.46,i*3.62,8.4,.84,.074,metal);
  }
  // Fin side faces are tapered. Their top and underside close onto
  // the front rails so the silhouette also reads looking down.
  const strut=(u,y,v,d)=>{
    const pt=(a,k,h)=>at(u+a,y+.88*k+h,v+d*1.45*k);
    for(const a of both){
      const q=(k,h)=>pt(a*.094,k,h);
      quad(B,[q(0,0),q(1,0),q(1,.17),q(0,.23)],a*c,0,a*s,cement);
      const b=a>0?.23:0,t=a>0?.17:0;
      quad(B,[pt(-.094,0,b),pt(.094,0,b),pt(.094,1,t),pt(-.094,1,t)],a*s*d*.52,a*.854,-a*c*d*.52,pale);
    }
  };
  for(let tier=0;tier<(main?2:1);tier++){
    const y=tier?2.62:.8,r=tier?2.62:4.25,h=tier?6.5:8.03;
    for(const d of both){
      block(0,y+.83,d*(r+1.43),h*2+.3,.21,.24,ivory);
      block(0,y+.21,d*r,h*2+.3,.17,.27,cement);
      block(h*d,y+.83,0,.24,.21,2*r+2.72,pale);
      for(let j=-4;j<=4;j++)strut(h*j/4,y,d*r,d);
    }
    for(const j of [-1,0,1])block(j*(tier?2.91:4.93),y+.23,0,.19,.16,r*2,pale);
  }
  if(main)for(const d of both){
    // Support the lower ring from the mechanical room at each end.
    block(6.52*d,0,side*1.65,.32,1.18,.36,cement);
    block(6.52*d,0,-side*1.65,.32,1.18,.36,cement);
    block(d*6.52,1,0,.32,.21,8.7,pale);
    block(d*4.02,1.91,0,.26,.91,.26,metal);
    block(d*4.02,2.73,0,.26,.23,5.52,pale);
  }
}
